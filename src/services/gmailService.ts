import { getAccessToken, googleSignIn, logout, initAuth, auth, GMAIL_SCOPES } from './googleDriveService';

const GMAIL_API_BASE = 'https://gmail.googleapis.com/gmail/v1/users/me';

export interface GmailProfile {
  emailAddress: string;
  messagesTotal: number;
  threadsTotal: number;
  historyId: string;
}

export interface GmailLabel {
  id: string;
  name: string;
  type?: 'system' | 'user';
  messagesTotal?: number;
  messagesUnread?: number;
}

export interface GmailMessageHeader {
  name: string;
  value: string;
}

export interface GmailMessagePart {
  partId?: string;
  mimeType?: string;
  filename?: string;
  headers?: GmailMessageHeader[];
  body?: {
    size?: number;
    data?: string;
    attachmentId?: string;
  };
  parts?: GmailMessagePart[];
}

export interface GmailMessageSummary {
  id: string;
  threadId: string;
  labelIds: string[];
  snippet: string;
  internalDate?: string;
  from: string;
  to: string;
  subject: string;
  date: string;
  messageIdHeader?: string;
  isUnread: boolean;
  isStarred: boolean;
}

export interface GmailMessageDetail extends GmailMessageSummary {
  bodyText: string;
  cc?: string;
  attachments: { filename: string; mimeType: string; size: number }[];
}

export class GmailApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'GmailApiError';
    this.status = status;
  }
}

async function gmailFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await getAccessToken();
  if (!token) {
    throw new GmailApiError('Please sign in with Google to access Gmail.', 401);
  }

  const res = await fetch(`${GMAIL_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers || {}),
    },
  });

  if (res.status === 204) {
    return undefined as unknown as T;
  }

  if (!res.ok) {
    let message = `Gmail API error (${res.status})`;
    try {
      const errJson = await res.json();
      if (errJson?.error?.message) {
        message = errJson.error.message;
      }
    } catch {
      // Fallback to status message
    }
    throw new GmailApiError(message, res.status);
  }

  return (await res.json()) as T;
}

function getHeaderValue(headers: GmailMessageHeader[] | undefined, name: string): string {
  if (!headers) return '';
  const target = name.toLowerCase();
  const found = headers.find(h => h.name?.toLowerCase() === target);
  return found?.value || '';
}

function decodeBase64UrlUtf8(base64Url: string): string {
  try {
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  } catch {
    return '';
  }
}

function encodeBase64UrlUtf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Converts HTML email content into clean plain text safely using DOMParser
 * without inserting raw HTML into the live document.
 */
export function stripHtmlToSafeText(html: string): string {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    doc.querySelectorAll('script, style, head, iframe, object, embed, noscript').forEach(el => el.remove());
    doc.querySelectorAll('br').forEach(br => br.replaceWith('\n'));
    doc.querySelectorAll('p, div, li, tr, h1, h2, h3, h4, h5, h6').forEach(block => {
      block.append('\n');
    });
    const text = doc.body?.textContent || '';
    return text.replace(/\n{3,}/g, '\n\n').trim();
  } catch {
    return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
}

/**
 * Strips CR/LF characters from email header fields to prevent header injection.
 */
function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function buildRawMimeMessage(params: {
  to: string;
  subject: string;
  body: string;
  inReplyTo?: string;
  references?: string;
}): string {
  const safeTo = sanitizeHeaderValue(params.to);
  const safeSubject = sanitizeHeaderValue(params.subject);

  // Encode non-ASCII subjects with RFC 2047 UTF-8 Base64 header encoding
  const needsEncodedWord = /[^\x20-\x7E]/.test(safeSubject);
  const subjectHeader = needsEncodedWord
    ? `=?UTF-8?B?${btoa(String.fromCharCode(...new TextEncoder().encode(safeSubject)))}?=`
    : safeSubject;

  const lines = [
    `To: ${safeTo}`,
    `Subject: ${subjectHeader}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
  ];

  if (params.inReplyTo) {
    lines.push(`In-Reply-To: ${sanitizeHeaderValue(params.inReplyTo)}`);
  }
  if (params.references) {
    lines.push(`References: ${sanitizeHeaderValue(params.references)}`);
  }

  lines.push('', params.body.replace(/\r?\n/g, '\r\n'));
  return encodeBase64UrlUtf8(lines.join('\r\n'));
}

function extractBodyAndAttachments(payload: GmailMessagePart | undefined): {
  bodyText: string;
  attachments: { filename: string; mimeType: string; size: number }[];
} {
  let plainPart = '';
  let htmlPart = '';
  const attachments: { filename: string; mimeType: string; size: number }[] = [];

  const walk = (part: GmailMessagePart | undefined) => {
    if (!part) return;
    if (part.filename && part.body?.attachmentId) {
      attachments.push({
        filename: part.filename,
        mimeType: part.mimeType || 'application/octet-stream',
        size: part.body.size || 0,
      });
    }
    if (part.body?.data && part.mimeType === 'text/plain' && !plainPart) {
      plainPart = decodeBase64UrlUtf8(part.body.data);
    } else if (part.body?.data && part.mimeType === 'text/html' && !htmlPart) {
      htmlPart = decodeBase64UrlUtf8(part.body.data);
    }
    if (Array.isArray(part.parts)) {
      part.parts.forEach(walk);
    }
  };

  walk(payload);

  if (plainPart.trim()) {
    return { bodyText: plainPart.trim(), attachments };
  }
  if (htmlPart.trim()) {
    return { bodyText: stripHtmlToSafeText(htmlPart), attachments };
  }
  return { bodyText: '', attachments };
}

function parseSummary(msg: any): GmailMessageSummary {
  const headers: GmailMessageHeader[] = msg?.payload?.headers || [];
  const labelIds: string[] = Array.isArray(msg?.labelIds) ? msg.labelIds : [];
  return {
    id: msg.id,
    threadId: msg.threadId || msg.id,
    labelIds,
    snippet: msg.snippet || '',
    internalDate: msg.internalDate,
    from: getHeaderValue(headers, 'From') || 'Unknown sender',
    to: getHeaderValue(headers, 'To'),
    subject: getHeaderValue(headers, 'Subject') || '(No subject)',
    date: getHeaderValue(headers, 'Date'),
    messageIdHeader: getHeaderValue(headers, 'Message-ID') || undefined,
    isUnread: labelIds.includes('UNREAD'),
    isStarred: labelIds.includes('STARRED'),
  };
}

export async function getGmailProfile(): Promise<GmailProfile> {
  return gmailFetch<GmailProfile>('/profile');
}

export async function listGmailLabels(): Promise<GmailLabel[]> {
  const data = await gmailFetch<{ labels?: GmailLabel[] }>('/labels');
  return data.labels || [];
}

export async function listGmailMessages(options: {
  labelIds?: string[];
  q?: string;
  maxResults?: number;
  pageToken?: string;
} = {}): Promise<{ messages: GmailMessageSummary[]; nextPageToken?: string; resultSizeEstimate?: number }> {
  const params = new URLSearchParams();
  params.set('maxResults', String(Math.min(50, Math.max(1, options.maxResults ?? 20))));
  if (options.q?.trim()) {
    params.set('q', options.q.trim());
  }
  if (options.pageToken) {
    params.set('pageToken', options.pageToken);
  }
  if (options.labelIds && options.labelIds.length > 0) {
    options.labelIds.forEach(id => params.append('labelIds', id));
  }

  const listData = await gmailFetch<{
    messages?: { id: string; threadId: string }[];
    nextPageToken?: string;
    resultSizeEstimate?: number;
  }>(`/messages?${params.toString()}`);

  const ids = listData.messages || [];
  if (ids.length === 0) {
    return { messages: [], nextPageToken: listData.nextPageToken, resultSizeEstimate: 0 };
  }

  // Fetch metadata in bounded parallel batches of 8 to respect Gmail quotas
  const summaries: GmailMessageSummary[] = [];
  const metaQuery =
    'format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Date&metadataHeaders=Message-ID';
  for (let i = 0; i < ids.length; i += 8) {
    const chunk = ids.slice(i, i + 8);
    const settled = await Promise.allSettled(
      chunk.map(item => gmailFetch<any>(`/messages/${encodeURIComponent(item.id)}?${metaQuery}`))
    );
    for (const res of settled) {
      if (res.status === 'fulfilled' && res.value?.id) {
        summaries.push(parseSummary(res.value));
      }
    }
  }

  return {
    messages: summaries,
    nextPageToken: listData.nextPageToken,
    resultSizeEstimate: listData.resultSizeEstimate,
  };
}

export async function getGmailMessage(messageId: string): Promise<GmailMessageDetail> {
  const msg = await gmailFetch<any>(`/messages/${encodeURIComponent(messageId)}?format=full`);
  const summary = parseSummary(msg);
  const { bodyText, attachments } = extractBodyAndAttachments(msg?.payload);
  return {
    ...summary,
    cc: getHeaderValue(msg?.payload?.headers, 'Cc') || undefined,
    bodyText: bodyText || summary.snippet || '(Empty message)',
    attachments,
  };
}

export async function sendGmailMessage(params: {
  to: string;
  subject: string;
  body: string;
  threadId?: string;
  inReplyTo?: string;
  references?: string;
}): Promise<{ id: string; threadId: string }> {
  const raw = buildRawMimeMessage(params);
  const payload: Record<string, string> = { raw };
  if (params.threadId) {
    payload.threadId = params.threadId;
  }
  return gmailFetch<{ id: string; threadId: string }>('/messages/send', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function saveGmailDraft(params: {
  to: string;
  subject: string;
  body: string;
}): Promise<{ id: string }> {
  const raw = buildRawMimeMessage(params);
  return gmailFetch<{ id: string }>('/drafts', {
    method: 'POST',
    body: JSON.stringify({ message: { raw } }),
  });
}

export async function modifyGmailMessageLabels(
  messageId: string,
  addLabelIds: string[],
  removeLabelIds: string[]
): Promise<{ id: string; labelIds: string[] }> {
  return gmailFetch<{ id: string; labelIds: string[] }>(`/messages/${encodeURIComponent(messageId)}/modify`, {
    method: 'POST',
    body: JSON.stringify({ addLabelIds, removeLabelIds }),
  });
}

export async function trashGmailMessage(messageId: string): Promise<{ id: string }> {
  return gmailFetch<{ id: string }>(`/messages/${encodeURIComponent(messageId)}/trash`, {
    method: 'POST',
  });
}

export async function deleteGmailMessagePermanently(messageId: string): Promise<void> {
  await gmailFetch<void>(`/messages/${encodeURIComponent(messageId)}`, {
    method: 'DELETE',
  });
}

export { getAccessToken, googleSignIn, logout, initAuth, auth, GMAIL_SCOPES };
