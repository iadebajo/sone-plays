import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Mail,
  Inbox,
  Send,
  Star,
  FileText,
  Trash2,
  Archive,
  Search,
  RefreshCw,
  LogOut,
  Reply,
  PenSquare,
  X,
  AlertTriangle,
  CheckCircle2,
  Paperclip,
  MailOpen,
  Tag,
  Gamepad2,
  Trophy,
  Loader2,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { useGame } from '../../context/GameContext';
import {
  initAuth,
  googleSignIn,
  logout,
  getGmailProfile,
  listGmailLabels,
  listGmailMessages,
  getGmailMessage,
  sendGmailMessage,
  saveGmailDraft,
  modifyGmailMessageLabels,
  trashGmailMessage,
  deleteGmailMessagePermanently,
  GmailProfile,
  GmailLabel,
  GmailMessageSummary,
  GmailMessageDetail,
  GmailApiError,
} from '../../services/gmailService';

interface PendingConfirmation {
  title: string;
  description: string;
  confirmLabel: string;
  variant: 'primary' | 'warning' | 'danger';
  details?: string[];
  onConfirm: () => Promise<void>;
}

const SYSTEM_FOLDERS = [
  { id: 'INBOX', label: 'Inbox', icon: Inbox },
  { id: 'STARRED', label: 'Starred', icon: Star },
  { id: 'SENT', label: 'Sent', icon: Send },
  { id: 'DRAFT', label: 'Drafts', icon: FileText },
  { id: 'TRASH', label: 'Trash', icon: Trash2 },
  { id: 'ALL', label: 'All Mail', icon: Mail },
] as const;

function extractSenderName(fromHeader: string): string {
  if (!fromHeader) return 'Unknown';
  const match = fromHeader.match(/^"?([^"<]+)"?\s*<.+>$/);
  if (match && match[1].trim()) return match[1].trim();
  return fromHeader.replace(/[<>]/g, '').trim();
}

function formatMessageDate(rawDate: string): string {
  if (!rawDate) return '';
  const d = new Date(rawDate);
  if (Number.isNaN(d.getTime())) return rawDate;
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const GmailView: React.FC = () => {
  const { theme, profile: gamerProfile, wallet, stats, addToast } = useGame();
  const isLight = theme === 'light';

  // Auth gate state (always starts checking & requiring auth)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Live Gmail data state
  const [gmailProfile, setGmailProfile] = useState<GmailProfile | null>(null);
  const [labels, setLabels] = useState<GmailLabel[]>([]);
  const [activeFolder, setActiveFolder] = useState<string>('INBOX');
  const [searchInput, setSearchInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [messages, setMessages] = useState<GmailMessageSummary[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | undefined>(undefined);
  const [isLoadingList, setIsLoadingList] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Selected email state
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<GmailMessageDetail | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [isMutating, setIsMutating] = useState(false);

  // Compose modal state
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [composeTo, setComposeTo] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');
  const [replyContext, setReplyContext] = useState<{
    threadId: string;
    inReplyTo?: string;
    references?: string;
  } | null>(null);
  const [composeError, setComposeError] = useState<string | null>(null);

  // Mandatory explicit confirmation dialog state
  const [confirmation, setConfirmation] = useState<PendingConfirmation | null>(null);

  const handleApiError = useCallback((err: unknown, fallbackMessage: string) => {
    if (err instanceof GmailApiError && err.status === 401) {
      setNeedsAuth(true);
      setGmailProfile(null);
      setMessages([]);
      setSelectedDetail(null);
      setSelectedId(null);
      setAuthNotice('Your Gmail session expired. Please sign in with Google again.');
      return;
    }
    const msg = err instanceof Error ? err.message : fallbackMessage;
    setApiError(msg);
  }, []);

  const fetchMailboxMeta = useCallback(async () => {
    try {
      const [prof, labelList] = await Promise.all([getGmailProfile(), listGmailLabels()]);
      setGmailProfile(prof);
      setLabels(labelList);
    } catch (err) {
      handleApiError(err, 'Unable to load Gmail account details.');
    }
  }, [handleApiError]);

  const fetchMessages = useCallback(
    async (opts?: { folder?: string; query?: string; pageToken?: string; append?: boolean }) => {
      const targetFolder = opts?.folder ?? activeFolder;
      const targetQuery = opts?.query ?? activeQuery;
      const append = Boolean(opts?.append);

      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoadingList(true);
        setApiError(null);
      }

      try {
        const res = await listGmailMessages({
          labelIds: targetFolder === 'ALL' ? undefined : [targetFolder],
          q: targetQuery || undefined,
          maxResults: 20,
          pageToken: opts?.pageToken,
        });
        setMessages(prev => (append ? [...prev, ...res.messages] : res.messages));
        setNextPageToken(res.nextPageToken);
      } catch (err) {
        handleApiError(err, 'Unable to load emails from Gmail.');
      } finally {
        setIsLoadingList(false);
        setIsLoadingMore(false);
      }
    },
    [activeFolder, activeQuery, handleApiError]
  );

  // Initialize Firebase Auth listener
  useEffect(() => {
    const unsubscribe = initAuth(
      signedInUser => {
        setGoogleUser(signedInUser);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setGoogleUser(null);
        setGmailProfile(null);
        setLabels([]);
        setMessages([]);
        setSelectedId(null);
        setSelectedDetail(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  // Load live mailbox data once authenticated
  useEffect(() => {
    if (!needsAuth && !isCheckingAuth) {
      void fetchMailboxMeta();
      void fetchMessages({ folder: activeFolder, query: activeQuery });
    }
  }, [needsAuth, isCheckingAuth, activeFolder, activeQuery, fetchMailboxMeta, fetchMessages]);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    setApiError(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setGoogleUser(result.user);
        setNeedsAuth(false);
        addToast({
          type: 'quest',
          title: 'Gmail Connected',
          subtitle: `Signed in as ${result.user.email || 'Google Account'}`,
        });
      }
    } catch {
      setAuthNotice('Sign-in was cancelled or blocked. Please allow pop-ups and try again.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    setGoogleUser(null);
    setGmailProfile(null);
    setLabels([]);
    setMessages([]);
    setSelectedId(null);
    setSelectedDetail(null);
    setNeedsAuth(true);
  };

  const handleSelectMessage = async (summary: GmailMessageSummary) => {
    setSelectedId(summary.id);
    setIsLoadingDetail(true);
    setApiError(null);
    try {
      const detail = await getGmailMessage(summary.id);
      setSelectedDetail(detail);
    } catch (err) {
      handleApiError(err, 'Unable to load message contents.');
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const openCompose = (opts?: {
    to?: string;
    subject?: string;
    body?: string;
    reply?: { threadId: string; inReplyTo?: string; references?: string };
  }) => {
    setComposeTo(opts?.to || '');
    setComposeSubject(opts?.subject || '');
    setComposeBody(opts?.body || '');
    setReplyContext(opts?.reply || null);
    setComposeError(null);
    setIsComposeOpen(true);
  };

  const handleReply = () => {
    if (!selectedDetail) return;
    const replySubject = selectedDetail.subject.toLowerCase().startsWith('re:')
      ? selectedDetail.subject
      : `Re: ${selectedDetail.subject}`;
    const emailMatch = selectedDetail.from.match(/<([^>]+)>/);
    const replyTo = emailMatch ? emailMatch[1] : selectedDetail.from;
    const quotedHeader = `\n\n--- On ${selectedDetail.date}, ${selectedDetail.from} wrote ---\n`;
    const quotedBody = selectedDetail.bodyText
      .split('\n')
      .slice(0, 12)
      .map(line => `> ${line}`)
      .join('\n');

    openCompose({
      to: replyTo,
      subject: replySubject,
      body: `${quotedHeader}${quotedBody}`,
      reply: {
        threadId: selectedDetail.threadId,
        inReplyTo: selectedDetail.messageIdHeader,
        references: selectedDetail.messageIdHeader,
      },
    });
  };

  const requestSendEmail = () => {
    const cleanTo = composeTo.trim();
    const cleanSubject = composeSubject.trim() || '(No subject)';
    if (!cleanTo || !cleanTo.includes('@')) {
      setComposeError('Please enter a valid recipient email address.');
      return;
    }
    setComposeError(null);
    setConfirmation({
      title: 'Send this email?',
      description: 'Confirm sending this message from your connected Gmail account.',
      confirmLabel: 'Send Email',
      variant: 'primary',
      details: [`To: ${cleanTo}`, `Subject: ${cleanSubject}`],
      onConfirm: async () => {
        await sendGmailMessage({
          to: cleanTo,
          subject: cleanSubject,
          body: composeBody,
          threadId: replyContext?.threadId,
          inReplyTo: replyContext?.inReplyTo,
          references: replyContext?.references,
        });
        setIsComposeOpen(false);
        addToast({
          type: 'quest',
          title: 'Email Sent',
          subtitle: `Sent "${cleanSubject}" to ${cleanTo}`,
        });
        if (activeFolder === 'SENT' || activeFolder === 'ALL') {
          void fetchMessages({ folder: activeFolder, query: activeQuery });
        }
      },
    });
  };

  const requestSaveDraft = () => {
    const cleanTo = composeTo.trim();
    const cleanSubject = composeSubject.trim() || '(No subject)';
    setConfirmation({
      title: 'Save this email as a draft?',
      description: 'This will create a new draft in your Gmail Drafts folder.',
      confirmLabel: 'Save Draft',
      variant: 'primary',
      details: [cleanTo ? `To: ${cleanTo}` : 'To: (empty)', `Subject: ${cleanSubject}`],
      onConfirm: async () => {
        await saveGmailDraft({
          to: cleanTo,
          subject: cleanSubject,
          body: composeBody,
        });
        setIsComposeOpen(false);
        addToast({
          type: 'quest',
          title: 'Draft Saved',
          subtitle: `Saved "${cleanSubject}" to Gmail Drafts.`,
        });
        if (activeFolder === 'DRAFT' || activeFolder === 'ALL') {
          void fetchMessages({ folder: activeFolder, query: activeQuery });
        }
      },
    });
  };

  const handleToggleStar = async (msg: GmailMessageSummary, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const add = msg.isStarred ? [] : ['STARRED'];
    const remove = msg.isStarred ? ['STARRED'] : [];
    try {
      await modifyGmailMessageLabels(msg.id, add, remove);
      setMessages(prev =>
        prev.map(m =>
          m.id === msg.id
            ? {
                ...m,
                isStarred: !msg.isStarred,
                labelIds: msg.isStarred
                  ? m.labelIds.filter(l => l !== 'STARRED')
                  : [...m.labelIds, 'STARRED'],
              }
            : m
        )
      );
      if (selectedDetail?.id === msg.id) {
        setSelectedDetail(prev => (prev ? { ...prev, isStarred: !prev.isStarred } : null));
      }
    } catch (err) {
      handleApiError(err, 'Could not update star status.');
    }
  };

  const handleToggleRead = async (msg: GmailMessageDetail) => {
    const add = msg.isUnread ? [] : ['UNREAD'];
    const remove = msg.isUnread ? ['UNREAD'] : [];
    try {
      await modifyGmailMessageLabels(msg.id, add, remove);
      setMessages(prev => prev.map(m => (m.id === msg.id ? { ...m, isUnread: !msg.isUnread } : m)));
      setSelectedDetail(prev => (prev ? { ...prev, isUnread: !prev.isUnread } : null));
    } catch (err) {
      handleApiError(err, 'Could not update read status.');
    }
  };

  const requestArchive = (msg: GmailMessageDetail) => {
    setConfirmation({
      title: 'Archive this email?',
      description: 'This removes the message from your Inbox. You can still find it in All Mail.',
      confirmLabel: 'Archive Email',
      variant: 'warning',
      details: [`Subject: ${msg.subject}`, `From: ${extractSenderName(msg.from)}`],
      onConfirm: async () => {
        await modifyGmailMessageLabels(msg.id, [], ['INBOX']);
        setMessages(prev => prev.filter(m => m.id !== msg.id));
        setSelectedId(null);
        setSelectedDetail(null);
        addToast({
          type: 'quest',
          title: 'Email Archived',
          subtitle: `Archived "${msg.subject}"`,
        });
      },
    });
  };

  const requestTrash = (msg: GmailMessageDetail) => {
    setConfirmation({
      title: 'Move this email to Trash?',
      description: 'The message will be moved to your Gmail Trash folder.',
      confirmLabel: 'Move to Trash',
      variant: 'warning',
      details: [`Subject: ${msg.subject}`, `From: ${extractSenderName(msg.from)}`],
      onConfirm: async () => {
        await trashGmailMessage(msg.id);
        setMessages(prev => prev.filter(m => m.id !== msg.id));
        setSelectedId(null);
        setSelectedDetail(null);
        addToast({
          type: 'quest',
          title: 'Moved to Trash',
          subtitle: `Moved "${msg.subject}" to Trash`,
        });
      },
    });
  };

  const requestPermanentDelete = (msg: GmailMessageDetail) => {
    setConfirmation({
      title: 'Permanently delete this email?',
      description: 'This permanently deletes the email from Gmail and cannot be undone.',
      confirmLabel: 'Delete Permanently',
      variant: 'danger',
      details: [`Subject: ${msg.subject}`, `From: ${extractSenderName(msg.from)}`],
      onConfirm: async () => {
        await deleteGmailMessagePermanently(msg.id);
        setMessages(prev => prev.filter(m => m.id !== msg.id));
        setSelectedId(null);
        setSelectedDetail(null);
        addToast({
          type: 'quest',
          title: 'Email Deleted',
          subtitle: `Permanently removed "${msg.subject}"`,
        });
      },
    });
  };

  const runConfirmedAction = async () => {
    if (!confirmation) return;
    setIsMutating(true);
    try {
      await confirmation.onConfirm();
      setConfirmation(null);
    } catch (err) {
      setConfirmation(null);
      handleApiError(err, 'Action could not be completed.');
    } finally {
      setIsMutating(false);
    }
  };

  const customLabels = useMemo(
    () => labels.filter(l => l.type === 'user').slice(0, 12),
    [labels]
  );

  const handleInsertInviteTemplate = () => {
    setComposeSubject(`Play with me on Sone Plays (${gamerProfile.gamerTag})`);
    setComposeBody(
      `Hey!\n\nCome play instant 3D games with me on Sone Plays by Sone AI.\nMy Gamer Tag is ${gamerProfile.gamerTag} (Level ${gamerProfile.level}).\n\nOpen the app: ${window.location.origin}\n\nSee you on the leaderboards!`
    );
  };

  const handleInsertStatsTemplate = () => {
    const gamesPlayed = Object.values(stats).reduce((sum, item) => sum + item.timesPlayed, 0);
    setComposeSubject(`My Sone Plays Progress Report - ${gamerProfile.gamerTag}`);
    setComposeBody(
      `Sone Plays Player Summary\n------------------------\nGamer Tag: ${gamerProfile.gamerTag}\nLevel: ${gamerProfile.level} (${gamerProfile.xp.toLocaleString()} XP)\nGames Played: ${gamesPlayed}\nWallet Balance: $${wallet.cashBalance.toFixed(2)} USD\nPlay Coins: ${wallet.coinsBalance.toLocaleString()}\n\nSent from Sone Plays by Sone AI.`
    );
  };

  // Loading spinner while checking initial auth state
  if (isCheckingAuth) {
    return (
      <div className="max-w-4xl mx-auto py-20 flex flex-col items-center justify-center gap-3 text-neutral-400">
        <Loader2 className="w-8 h-8 animate-spin text-[#00875a]" />
        <p className="text-sm font-medium">Checking Gmail connection...</p>
      </div>
    );
  }

  // Signed-out landing / connect screen (no fake/seeded messages!)
  if (needsAuth) {
    return (
      <div className="max-w-2xl mx-auto py-10 px-4">
        <div
          className={`rounded-3xl border p-8 sm:p-10 text-center shadow-2xl space-y-6 ${
            isLight
              ? 'bg-white border-slate-300 text-slate-900'
              : 'bg-gradient-to-br from-[#191d22] via-[#151515] to-[#111512] border-neutral-800 text-white'
          }`}
        >
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-red-500/20 to-amber-500/15 border border-red-500/30 flex items-center justify-center">
            <Mail className="w-8 h-8 text-red-400" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight">
              Connect Gmail to Sone Plays
            </h1>
            <p className={`text-sm leading-relaxed max-w-lg mx-auto ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>
              Sign in with your Google account to read your inbox, search messages, organize labels, draft invites, and send replies right inside Sone Plays.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
            <div className={`p-3.5 rounded-2xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-neutral-900/70 border-neutral-800'}`}>
              <Inbox className="w-4 h-4 text-[#34a853] mb-1.5" />
              <div className="text-xs font-bold">Live Inbox & Labels</div>
              <div className={`text-[11px] mt-0.5 ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                Browse Inbox, Starred, Sent, Drafts, Trash, and custom labels.
              </div>
            </div>
            <div className={`p-3.5 rounded-2xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-neutral-900/70 border-neutral-800'}`}>
              <Send className="w-4 h-4 text-sky-400 mb-1.5" />
              <div className="text-xs font-bold">Compose & Reply</div>
              <div className={`text-[11px] mt-0.5 ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                Send emails, save drafts, or share game invites with confirmation.
              </div>
            </div>
            <div className={`p-3.5 rounded-2xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-neutral-900/70 border-neutral-800'}`}>
              <ShieldCheck className="w-4 h-4 text-amber-400 mb-1.5" />
              <div className="text-xs font-bold">Confirmed Actions</div>
              <div className={`text-[11px] mt-0.5 ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                Always asks before sending, archiving, trashing, or deleting mail.
              </div>
            </div>
          </div>

          {authNotice && (
            <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 flex items-center justify-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{authNotice}</span>
            </div>
          )}

          {/* Official-style Sign in with Google button */}
          <div className="pt-1 flex justify-center">
            <button
              id="gmail-google-signin-btn"
              type="button"
              onClick={handleSignIn}
              disabled={isSigningIn}
              className="inline-flex items-center justify-center gap-3 px-6 py-3 rounded-full bg-white hover:bg-slate-50 text-[#1f1f1f] border border-[#dadce0] shadow-md hover:shadow-lg transition-all font-semibold text-sm disabled:opacity-60"
            >
              {isSigningIn ? (
                <Loader2 className="w-5 h-5 animate-spin text-[#4285F4]" />
              ) : (
                <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-5 h-5 block shrink-0">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                  <path fill="none" d="M0 0h48v48H0z" />
                </svg>
              )}
              <span>{isSigningIn ? 'Connecting...' : 'Sign in with Google'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-16">
      {/* Header Bar */}
      <div
        className={`rounded-3xl border p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
          isLight
            ? 'bg-white border-slate-300 text-slate-900 shadow-sm'
            : 'bg-gradient-to-r from-[#1c1b1e] via-[#171717] to-[#131a16] border-neutral-800 text-white shadow-xl'
        }`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-red-500/15 border border-red-500/30 flex items-center justify-center shrink-0">
            <Mail className="w-5 h-5 text-red-400" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-extrabold font-display tracking-tight">Gmail</h1>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/15 text-[#34a853] border border-emerald-500/30">
                Connected
              </span>
            </div>
            <p className={`text-xs truncate ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>
              {gmailProfile?.emailAddress || googleUser?.email || 'Google Account'}
              {gmailProfile
                ? ` • ${gmailProfile.messagesTotal.toLocaleString()} messages • ${gmailProfile.threadsTotal.toLocaleString()} threads`
                : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="gmail-compose-btn"
            type="button"
            onClick={() => openCompose()}
            className="px-4 py-2 rounded-xl bg-[#00875a] hover:bg-[#00754a] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <PenSquare className="w-3.5 h-3.5" />
            <span>Compose</span>
          </button>

          <button
            type="button"
            onClick={() => {
              void fetchMailboxMeta();
              void fetchMessages({ folder: activeFolder, query: activeQuery });
            }}
            disabled={isLoadingList}
            className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              isLight
                ? 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100'
                : 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:text-white hover:bg-neutral-800'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingList ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              isLight
                ? 'bg-red-50 border-red-200 text-red-700 hover:bg-red-100'
                : 'bg-red-950/30 border-red-900/50 text-red-300 hover:bg-red-950/60'
            }`}
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Disconnect</span>
          </button>
        </div>
      </div>

      {/* Inline API Error Banner with Retry */}
      {apiError && (
        <div className="p-3.5 rounded-2xl bg-red-950/40 border border-red-800/60 text-xs text-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{apiError}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void fetchMessages({ folder: activeFolder, query: activeQuery })}
              className="px-3 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-white font-semibold"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => setApiError(null)}
              className="text-red-300 hover:text-white"
              aria-label="Dismiss error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main 3-Column Mailbox Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Sidebar Labels */}
        <aside
          className={`lg:col-span-2 rounded-3xl border p-3 space-y-1 ${
            isLight ? 'bg-white border-slate-300' : 'bg-[#161616] border-neutral-800'
          }`}
        >
          {SYSTEM_FOLDERS.map(folder => {
            const Icon = folder.icon;
            const active = activeFolder === folder.id;
            return (
              <button
                key={folder.id}
                type="button"
                onClick={() => {
                  setActiveFolder(folder.id);
                  setSelectedId(null);
                  setSelectedDetail(null);
                }}
                className={`w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition-colors ${
                  active
                    ? 'bg-[#00875a] text-white shadow-sm'
                    : isLight
                    ? 'text-slate-700 hover:bg-slate-100'
                    : 'text-neutral-300 hover:bg-neutral-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{folder.label}</span>
              </button>
            );
          })}

          {customLabels.length > 0 && (
            <div className={`pt-2 mt-2 border-t space-y-1 ${isLight ? 'border-slate-200' : 'border-neutral-800'}`}>
              <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1">
                <Tag className="w-3 h-3" />
                <span>Labels</span>
              </div>
              {customLabels.map(label => {
                const active = activeFolder === label.id;
                return (
                  <button
                    key={label.id}
                    type="button"
                    onClick={() => {
                      setActiveFolder(label.id);
                      setSelectedId(null);
                      setSelectedDetail(null);
                    }}
                    className={`w-full px-3 py-1.5 rounded-xl text-[11px] font-medium flex items-center justify-between gap-2 transition-colors ${
                      active
                        ? 'bg-[#00875a]/20 text-[#34a853] border border-[#00875a]/40'
                        : isLight
                        ? 'text-slate-600 hover:bg-slate-100'
                        : 'text-neutral-400 hover:bg-neutral-800 hover:text-white'
                    }`}
                  >
                    <span className="truncate">{label.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Message List */}
        <section
          className={`lg:col-span-4 rounded-3xl border overflow-hidden flex flex-col max-h-[70vh] ${
            isLight ? 'bg-white border-slate-300' : 'bg-[#161616] border-neutral-800'
          }`}
        >
          <form
            onSubmit={e => {
              e.preventDefault();
              setActiveQuery(searchInput.trim());
              setSelectedId(null);
              setSelectedDetail(null);
            }}
            className={`p-3 border-b flex items-center gap-2 ${isLight ? 'border-slate-200' : 'border-neutral-800'}`}
          >
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
                placeholder="Search Gmail (e.g. from:alex)..."
                className={`w-full rounded-xl pl-8 pr-3 py-2 text-xs outline-none border ${
                  isLight
                    ? 'bg-slate-50 border-slate-300 text-slate-900 focus:border-[#00875a]'
                    : 'bg-neutral-950 border-neutral-800 text-white focus:border-[#00875a]'
                }`}
              />
            </div>
            {activeQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setActiveQuery('');
                }}
                className="text-xs text-neutral-400 hover:text-white px-2 py-1"
              >
                Clear
              </button>
            )}
          </form>

          <div className="flex-1 overflow-y-auto divide-y divide-neutral-800/60">
            {isLoadingList ? (
              <div className="p-3 space-y-2.5">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className={`h-16 rounded-2xl animate-pulse ${isLight ? 'bg-slate-100' : 'bg-neutral-900'}`}
                  />
                ))}
              </div>
            ) : messages.length === 0 ? (
              <div className="py-16 px-6 text-center space-y-2">
                <MailOpen className="w-8 h-8 text-neutral-500 mx-auto" />
                <div className={`text-sm font-bold ${isLight ? 'text-slate-700' : 'text-neutral-200'}`}>
                  No messages found
                </div>
                <p className="text-xs text-neutral-500">
                  {activeQuery
                    ? `No emails matched "${activeQuery}".`
                    : 'This folder is currently empty.'}
                </p>
              </div>
            ) : (
              <>
                {messages.map(msg => {
                  const isSelected = selectedId === msg.id;
                  return (
                    <div
                      key={msg.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => void handleSelectMessage(msg)}
                      onKeyDown={e => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          void handleSelectMessage(msg);
                        }
                      }}
                      className={`p-3.5 cursor-pointer transition-colors flex items-start gap-2.5 ${
                        isSelected
                          ? 'bg-[#00875a]/15 border-l-2 border-[#00875a]'
                          : isLight
                          ? 'hover:bg-slate-50'
                          : 'hover:bg-neutral-900/70'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={e => void handleToggleStar(msg, e)}
                        aria-label={msg.isStarred ? 'Unstar email' : 'Star email'}
                        className="mt-0.5 shrink-0 text-neutral-500 hover:text-amber-400"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            msg.isStarred ? 'fill-amber-400 text-amber-400' : ''
                          }`}
                        />
                      </button>

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs truncate flex items-center gap-1.5 ${
                              msg.isUnread
                                ? isLight
                                  ? 'font-extrabold text-slate-950'
                                  : 'font-extrabold text-white'
                                : isLight
                                ? 'font-medium text-slate-700'
                                : 'font-medium text-neutral-300'
                            }`}
                          >
                            {msg.isUnread && (
                              <span className="w-2 h-2 rounded-full bg-[#34a853] shrink-0" />
                            )}
                            <span className="truncate">{extractSenderName(msg.from)}</span>
                          </span>
                          <span className="text-[10px] text-neutral-500 shrink-0">
                            {formatMessageDate(msg.date)}
                          </span>
                        </div>
                        <div
                          className={`text-xs truncate ${
                            msg.isUnread
                              ? isLight
                                ? 'font-bold text-slate-900'
                                : 'font-bold text-neutral-100'
                              : isLight
                              ? 'text-slate-600'
                              : 'text-neutral-300'
                          }`}
                        >
                          {msg.subject}
                        </div>
                        <div className="text-[11px] text-neutral-500 line-clamp-1">
                          {msg.snippet}
                        </div>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-neutral-600 shrink-0 mt-1 lg:hidden" />
                    </div>
                  );
                })}

                {nextPageToken && (
                  <div className="p-3 text-center">
                    <button
                      type="button"
                      disabled={isLoadingMore}
                      onClick={() =>
                        void fetchMessages({
                          folder: activeFolder,
                          query: activeQuery,
                          pageToken: nextPageToken,
                          append: true,
                        })
                      }
                      className="px-4 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-white disabled:opacity-60"
                    >
                      {isLoadingMore ? 'Loading...' : 'Load More Messages'}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* Message Reading Pane */}
        <section
          className={`lg:col-span-6 rounded-3xl border min-h-[420px] max-h-[70vh] flex flex-col overflow-hidden ${
            isLight ? 'bg-white border-slate-300' : 'bg-[#161616] border-neutral-800'
          }`}
        >
          {isLoadingDetail ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-2 text-neutral-400 p-8">
              <Loader2 className="w-6 h-6 animate-spin text-[#00875a]" />
              <span className="text-xs font-medium">Loading message...</span>
            </div>
          ) : !selectedDetail ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center p-10 text-neutral-500">
              <Mail className="w-10 h-10 opacity-40" />
              <div className={`text-sm font-bold ${isLight ? 'text-slate-700' : 'text-neutral-300'}`}>
                Select an email to read
              </div>
              <p className="text-xs max-w-xs">
                Messages are rendered safely as clean text. Reply, star, archive, or move emails to Trash anytime.
              </p>
            </div>
          ) : (
            <>
              {/* Toolbar */}
              <div
                className={`p-3.5 border-b flex flex-wrap items-center justify-between gap-2 ${
                  isLight ? 'border-slate-200 bg-slate-50' : 'border-neutral-800 bg-neutral-900/60'
                }`}
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleReply}
                    className="px-3 py-1.5 rounded-xl bg-[#00875a] hover:bg-[#00754a] text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Reply className="w-3.5 h-3.5" />
                    <span>Reply</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleRead(selectedDetail)}
                    className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 ${
                      isLight
                        ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                        : 'bg-neutral-800 border-neutral-700 text-neutral-200 hover:bg-neutral-700'
                    }`}
                  >
                    <MailOpen className="w-3.5 h-3.5" />
                    <span>{selectedDetail.isUnread ? 'Mark Read' : 'Mark Unread'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleStar(selectedDetail)}
                    className={`p-1.5 rounded-xl border ${
                      isLight
                        ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                        : 'bg-neutral-800 border-neutral-700 text-neutral-200 hover:bg-neutral-700'
                    }`}
                    aria-label={selectedDetail.isStarred ? 'Unstar message' : 'Star message'}
                  >
                    <Star
                      className={`w-3.5 h-3.5 ${
                        selectedDetail.isStarred ? 'fill-amber-400 text-amber-400' : ''
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {activeFolder !== 'TRASH' && (
                    <button
                      type="button"
                      onClick={() => requestArchive(selectedDetail)}
                      className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 ${
                        isLight
                          ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                          : 'bg-neutral-800 border-neutral-700 text-neutral-200 hover:bg-neutral-700'
                      }`}
                    >
                      <Archive className="w-3.5 h-3.5" />
                      <span>Archive</span>
                    </button>
                  )}
                  {activeFolder === 'TRASH' ? (
                    <button
                      type="button"
                      onClick={() => requestPermanentDelete(selectedDetail)}
                      className="px-2.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Forever</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => requestTrash(selectedDetail)}
                      className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 ${
                        isLight
                          ? 'bg-red-50 border-red-200 text-red-700 hover:bg-red-100'
                          : 'bg-red-950/30 border-red-900/50 text-red-300 hover:bg-red-950/60'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Trash</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Message Header & Safe Plain-Text Body */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                <div className="space-y-2 border-b border-neutral-800/60 pb-4">
                  <h2 className={`text-lg font-bold leading-snug ${isLight ? 'text-slate-950' : 'text-white'}`}>
                    {selectedDetail.subject}
                  </h2>
                  <div className={`text-xs space-y-1 ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>
                    <div>
                      <strong className={isLight ? 'text-slate-800' : 'text-neutral-200'}>From:</strong>{' '}
                      {selectedDetail.from}
                    </div>
                    {selectedDetail.to && (
                      <div>
                        <strong className={isLight ? 'text-slate-800' : 'text-neutral-200'}>To:</strong>{' '}
                        {selectedDetail.to}
                      </div>
                    )}
                    {selectedDetail.cc && (
                      <div>
                        <strong className={isLight ? 'text-slate-800' : 'text-neutral-200'}>Cc:</strong>{' '}
                        {selectedDetail.cc}
                      </div>
                    )}
                    <div>
                      <strong className={isLight ? 'text-slate-800' : 'text-neutral-200'}>Date:</strong>{' '}
                      {selectedDetail.date}
                    </div>
                  </div>
                </div>

                {selectedDetail.attachments.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {selectedDetail.attachments.map((att, idx) => (
                      <div
                        key={`${att.filename}-${idx}`}
                        className={`px-3 py-1.5 rounded-xl border text-xs flex items-center gap-1.5 ${
                          isLight
                            ? 'bg-slate-50 border-slate-300 text-slate-700'
                            : 'bg-neutral-900 border-neutral-700 text-neutral-300'
                        }`}
                      >
                        <Paperclip className="w-3.5 h-3.5 text-[#34a853]" />
                        <span className="font-medium truncate max-w-[180px]">{att.filename}</span>
                        <span className="text-[10px] text-neutral-500">({formatBytes(att.size)})</span>
                      </div>
                    ))}
                  </div>
                )}

                <div
                  className={`text-sm leading-relaxed whitespace-pre-wrap break-words font-sans ${
                    isLight ? 'text-slate-800' : 'text-neutral-200'
                  }`}
                >
                  {selectedDetail.bodyText}
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Compose Email Modal */}
      {isComposeOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Compose Gmail message"
        >
          <div className="w-full max-w-xl bg-[#16181a] border border-neutral-800 rounded-3xl shadow-2xl overflow-hidden text-white">
            <div className="px-5 py-4 bg-neutral-900/90 border-b border-neutral-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PenSquare className="w-4 h-4 text-[#34a853]" />
                <h2 className="text-sm font-bold">{replyContext ? 'Reply to Email' : 'New Email'}</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsComposeOpen(false)}
                className="w-8 h-8 rounded-full bg-neutral-800 hover:bg-neutral-700 flex items-center justify-center text-neutral-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              {/* Quick Sone Plays templates */}
              {!replyContext && (
                <div className="flex flex-wrap items-center gap-2 pb-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                    Quick Fill:
                  </span>
                  <button
                    type="button"
                    onClick={handleInsertInviteTemplate}
                    className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-[11px] font-semibold text-emerald-300 flex items-center gap-1"
                  >
                    <Gamepad2 className="w-3 h-3" />
                    <span>Invite Friend</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleInsertStatsTemplate}
                    className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-[11px] font-semibold text-amber-300 flex items-center gap-1"
                  >
                    <Trophy className="w-3 h-3" />
                    <span>My Game Stats</span>
                  </button>
                </div>
              )}

              <div>
                <label htmlFor="gmail-compose-to" className="text-[11px] font-semibold text-neutral-400 block mb-1">
                  To
                </label>
                <input
                  id="gmail-compose-to"
                  type="email"
                  value={composeTo}
                  onChange={e => setComposeTo(e.target.value)}
                  placeholder="recipient@example.com"
                  className="w-full bg-neutral-950 border border-neutral-700 focus:border-[#00875a] rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <div>
                <label htmlFor="gmail-compose-subject" className="text-[11px] font-semibold text-neutral-400 block mb-1">
                  Subject
                </label>
                <input
                  id="gmail-compose-subject"
                  type="text"
                  value={composeSubject}
                  onChange={e => setComposeSubject(e.target.value)}
                  placeholder="Subject"
                  className="w-full bg-neutral-950 border border-neutral-700 focus:border-[#00875a] rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <div>
                <label htmlFor="gmail-compose-body" className="text-[11px] font-semibold text-neutral-400 block mb-1">
                  Message
                </label>
                <textarea
                  id="gmail-compose-body"
                  rows={8}
                  value={composeBody}
                  onChange={e => setComposeBody(e.target.value)}
                  placeholder="Write your email..."
                  className="w-full bg-neutral-950 border border-neutral-700 focus:border-[#00875a] rounded-xl px-3 py-2.5 text-xs text-white outline-none resize-y"
                />
              </div>

              {composeError && (
                <div className="p-2.5 rounded-xl bg-red-950/50 border border-red-800/60 text-xs text-red-200 flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                  <span>{composeError}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={requestSaveDraft}
                  className="px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold text-neutral-200"
                >
                  Save Draft
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsComposeOpen(false)}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold text-neutral-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    id="gmail-compose-send-btn"
                    type="button"
                    onClick={requestSendEmail}
                    className="px-4 py-2 rounded-xl bg-[#00875a] hover:bg-[#00754a] text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Review & Send</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mandatory Explicit Confirmation Dialog */}
      {confirmation && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={confirmation.title}
        >
          <div className="w-full max-w-md bg-[#181a1c] border border-neutral-700 rounded-3xl p-6 shadow-2xl space-y-4 text-white">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                  confirmation.variant === 'danger'
                    ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                    : confirmation.variant === 'warning'
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    : 'bg-emerald-500/20 text-[#34a853] border border-emerald-500/30'
                }`}
              >
                {confirmation.variant === 'primary' ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <AlertTriangle className="w-5 h-5" />
                )}
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold">{confirmation.title}</h3>
                <p className="text-xs text-neutral-400 leading-relaxed">{confirmation.description}</p>
              </div>
            </div>

            {confirmation.details && confirmation.details.length > 0 && (
              <div className="p-3 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-1 text-xs text-neutral-300">
                {confirmation.details.map((line, i) => (
                  <div key={i} className="truncate">
                    {line}
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={isMutating}
                onClick={() => setConfirmation(null)}
                className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-neutral-200 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                id="gmail-confirm-action-btn"
                type="button"
                disabled={isMutating}
                onClick={() => void runConfirmedAction()}
                className={`px-4 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 disabled:opacity-50 ${
                  confirmation.variant === 'danger'
                    ? 'bg-red-600 hover:bg-red-700'
                    : confirmation.variant === 'warning'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-[#00875a] hover:bg-[#00754a]'
                }`}
              >
                {isMutating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{confirmation.confirmLabel}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
