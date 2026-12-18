import { getAccessToken, googleSignIn, logout, initAuth, auth, YOUTUBE_SCOPES } from './googleDriveService';

const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

export interface YouTubeChannel {
  id: string;
  title: string;
  description: string;
  customUrl?: string;
  thumbnailUrl: string;
  subscriberCount?: string;
  videoCount?: string;
  viewCount?: string;
  uploadsPlaylistId?: string;
  likesPlaylistId?: string;
}

export interface YouTubeVideoItem {
  id: string;
  title: string;
  description: string;
  channelId: string;
  channelTitle: string;
  publishedAt: string;
  thumbnailUrl: string;
  duration?: string;
  viewCount?: string;
  likeCount?: string;
}

export interface YouTubePlaylist {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  itemCount: number;
  publishedAt?: string;
  privacyStatus?: string;
}

export interface YouTubeSubscription {
  id: string;
  channelId: string;
  title: string;
  description: string;
  thumbnailUrl: string;
}

export class YouTubeApiError extends Error {
  status: number;
  reason?: string;

  constructor(message: string, status: number, reason?: string) {
    super(message);
    this.name = 'YouTubeApiError';
    this.status = status;
    this.reason = reason;
  }
}

export function isValidYouTubeId(id: string): boolean {
  return /^[A-Za-z0-9_-]{6,32}$/.test(id);
}

async function youtubeFetch<T>(path: string, params: Record<string, string | number | undefined>): Promise<T> {
  const token = await getAccessToken();
  if (!token) {
    throw new YouTubeApiError('Please sign in with Google to access YouTube.', 401);
  }

  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      query.set(key, String(value));
    }
  });

  const res = await fetch(`${YOUTUBE_API_BASE}${path}?${query.toString()}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    let message = `YouTube API error (${res.status})`;
    let reason: string | undefined;
    try {
      const errJson = await res.json();
      if (errJson?.error?.message) {
        message = errJson.error.message;
      }
      if (Array.isArray(errJson?.error?.errors) && errJson.error.errors[0]?.reason) {
        reason = String(errJson.error.errors[0].reason);
      }
    } catch {
      // Fallback to HTTP status message
    }
    throw new YouTubeApiError(message, res.status, reason);
  }

  return (await res.json()) as T;
}

function pickThumbnail(thumbnails: any): string {
  return (
    thumbnails?.high?.url ||
    thumbnails?.medium?.url ||
    thumbnails?.standard?.url ||
    thumbnails?.default?.url ||
    ''
  );
}

function mapVideoResource(item: any): YouTubeVideoItem | null {
  const id = typeof item?.id === 'string' ? item.id : item?.id?.videoId;
  if (!id || !isValidYouTubeId(id)) return null;
  const snippet = item?.snippet || {};
  return {
    id,
    title: snippet.title || 'Untitled video',
    description: snippet.description || '',
    channelId: snippet.channelId || '',
    channelTitle: snippet.channelTitle || 'YouTube Channel',
    publishedAt: snippet.publishedAt || '',
    thumbnailUrl: pickThumbnail(snippet.thumbnails),
    duration: item?.contentDetails?.duration,
    viewCount: item?.statistics?.viewCount,
    likeCount: item?.statistics?.likeCount,
  };
}

async function enrichVideosById(videoIds: string[]): Promise<Map<string, { duration?: string; viewCount?: string; likeCount?: string }>> {
  const map = new Map<string, { duration?: string; viewCount?: string; likeCount?: string }>();
  const validIds = videoIds.filter(isValidYouTubeId).slice(0, 50);
  if (validIds.length === 0) return map;

  try {
    const data = await youtubeFetch<{ items?: any[] }>('/videos', {
      part: 'contentDetails,statistics',
      id: validIds.join(','),
      maxResults: 50,
    });
    for (const item of data.items || []) {
      if (item?.id) {
        map.set(item.id, {
          duration: item?.contentDetails?.duration,
          viewCount: item?.statistics?.viewCount,
          likeCount: item?.statistics?.likeCount,
        });
      }
    }
  } catch {
    // Enrichment is optional; return empty metadata if unavailable
  }

  return map;
}

export async function getMyYouTubeChannel(): Promise<YouTubeChannel | null> {
  const data = await youtubeFetch<{ items?: any[] }>('/channels', {
    part: 'snippet,statistics,contentDetails',
    mine: 'true',
  });
  const ch = data.items?.[0];
  if (!ch) return null;
  return {
    id: ch.id,
    title: ch.snippet?.title || 'My YouTube Channel',
    description: ch.snippet?.description || '',
    customUrl: ch.snippet?.customUrl,
    thumbnailUrl: pickThumbnail(ch.snippet?.thumbnails),
    subscriberCount: ch.statistics?.hiddenSubscriberCount ? undefined : ch.statistics?.subscriberCount,
    videoCount: ch.statistics?.videoCount,
    viewCount: ch.statistics?.viewCount,
    uploadsPlaylistId: ch.contentDetails?.relatedPlaylists?.uploads,
    likesPlaylistId: ch.contentDetails?.relatedPlaylists?.likes,
  };
}

export async function listPopularVideos(options: {
  gamingOnly?: boolean;
  pageToken?: string;
  regionCode?: string;
} = {}): Promise<{ videos: YouTubeVideoItem[]; nextPageToken?: string }> {
  const data = await youtubeFetch<{ items?: any[]; nextPageToken?: string }>('/videos', {
    part: 'snippet,contentDetails,statistics',
    chart: 'mostPopular',
    regionCode: options.regionCode || 'US',
    videoCategoryId: options.gamingOnly ? '20' : undefined,
    maxResults: 24,
    pageToken: options.pageToken,
  });

  const videos = (data.items || [])
    .map(mapVideoResource)
    .filter((v): v is YouTubeVideoItem => v !== null);

  return { videos, nextPageToken: data.nextPageToken };
}

export async function searchYouTubeVideos(
  query: string,
  pageToken?: string
): Promise<{ videos: YouTubeVideoItem[]; nextPageToken?: string }> {
  const trimmed = query.trim();
  if (!trimmed) return { videos: [] };

  const data = await youtubeFetch<{ items?: any[]; nextPageToken?: string }>('/search', {
    part: 'snippet',
    type: 'video',
    q: trimmed,
    maxResults: 24,
    pageToken,
  });

  const baseVideos = (data.items || [])
    .map(mapVideoResource)
    .filter((v): v is YouTubeVideoItem => v !== null);

  const meta = await enrichVideosById(baseVideos.map(v => v.id));
  const videos = baseVideos.map(v => ({
    ...v,
    ...(meta.get(v.id) || {}),
  }));

  return { videos, nextPageToken: data.nextPageToken };
}

export async function listMyLikedVideos(
  pageToken?: string
): Promise<{ videos: YouTubeVideoItem[]; nextPageToken?: string }> {
  const data = await youtubeFetch<{ items?: any[]; nextPageToken?: string }>('/videos', {
    part: 'snippet,contentDetails,statistics',
    myRating: 'like',
    maxResults: 24,
    pageToken,
  });

  const videos = (data.items || [])
    .map(mapVideoResource)
    .filter((v): v is YouTubeVideoItem => v !== null);

  return { videos, nextPageToken: data.nextPageToken };
}

export async function listMyPlaylists(
  pageToken?: string
): Promise<{ playlists: YouTubePlaylist[]; nextPageToken?: string }> {
  const data = await youtubeFetch<{ items?: any[]; nextPageToken?: string }>('/playlists', {
    part: 'snippet,contentDetails,status',
    mine: 'true',
    maxResults: 24,
    pageToken,
  });

  const playlists: YouTubePlaylist[] = (data.items || []).map((pl: any) => ({
    id: pl.id,
    title: pl.snippet?.title || 'Untitled playlist',
    description: pl.snippet?.description || '',
    thumbnailUrl: pickThumbnail(pl.snippet?.thumbnails),
    itemCount: Number(pl.contentDetails?.itemCount || 0),
    publishedAt: pl.snippet?.publishedAt,
    privacyStatus: pl.status?.privacyStatus,
  }));

  return { playlists, nextPageToken: data.nextPageToken };
}

export async function listPlaylistVideos(
  playlistId: string,
  pageToken?: string
): Promise<{ videos: YouTubeVideoItem[]; nextPageToken?: string }> {
  const data = await youtubeFetch<{ items?: any[]; nextPageToken?: string }>('/playlistItems', {
    part: 'snippet,contentDetails',
    playlistId,
    maxResults: 24,
    pageToken,
  });

  const baseVideos: YouTubeVideoItem[] = [];
  for (const item of data.items || []) {
    const videoId = item?.contentDetails?.videoId || item?.snippet?.resourceId?.videoId;
    if (!videoId || !isValidYouTubeId(videoId)) continue;
    const title = item?.snippet?.title || 'Untitled video';
    if (title === 'Deleted video' || title === 'Private video') continue;
    baseVideos.push({
      id: videoId,
      title,
      description: item?.snippet?.description || '',
      channelId: item?.snippet?.videoOwnerChannelId || item?.snippet?.channelId || '',
      channelTitle: item?.snippet?.videoOwnerChannelTitle || item?.snippet?.channelTitle || 'YouTube Channel',
      publishedAt: item?.contentDetails?.videoPublishedAt || item?.snippet?.publishedAt || '',
      thumbnailUrl: pickThumbnail(item?.snippet?.thumbnails),
    });
  }

  const meta = await enrichVideosById(baseVideos.map(v => v.id));
  const videos = baseVideos.map(v => ({
    ...v,
    ...(meta.get(v.id) || {}),
  }));

  return { videos, nextPageToken: data.nextPageToken };
}

export async function listMySubscriptions(
  pageToken?: string
): Promise<{ subscriptions: YouTubeSubscription[]; nextPageToken?: string }> {
  const data = await youtubeFetch<{ items?: any[]; nextPageToken?: string }>('/subscriptions', {
    part: 'snippet',
    mine: 'true',
    order: 'alphabetical',
    maxResults: 24,
    pageToken,
  });

  const subscriptions: YouTubeSubscription[] = (data.items || [])
    .map((sub: any) => ({
      id: sub.id,
      channelId: sub.snippet?.resourceId?.channelId || '',
      title: sub.snippet?.title || 'Channel',
      description: sub.snippet?.description || '',
      thumbnailUrl: pickThumbnail(sub.snippet?.thumbnails),
    }))
    .filter((s: YouTubeSubscription) => Boolean(s.channelId));

  return { subscriptions, nextPageToken: data.nextPageToken };
}

export async function getChannelUploads(
  channelId: string,
  pageToken?: string
): Promise<{ videos: YouTubeVideoItem[]; nextPageToken?: string; uploadsPlaylistId?: string }> {
  const chData = await youtubeFetch<{ items?: any[] }>('/channels', {
    part: 'contentDetails',
    id: channelId,
  });
  const uploadsPlaylistId = chData.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
  if (!uploadsPlaylistId) {
    return { videos: [] };
  }
  const res = await listPlaylistVideos(uploadsPlaylistId, pageToken);
  return { ...res, uploadsPlaylistId };
}

export function formatYouTubeCount(raw?: string): string {
  if (!raw) return '0';
  const num = Number(raw);
  if (!Number.isFinite(num)) return raw;
  if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return num.toLocaleString();
}

export function formatIsoDuration(iso?: string): string {
  if (!iso) return '';
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return '';
  const hours = Number(match[1] || 0);
  const minutes = Number(match[2] || 0);
  const seconds = Number(match[3] || 0);
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function formatYouTubeDate(rawDate?: string): string {
  if (!rawDate) return '';
  const d = new Date(rawDate);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' });
}

export { getAccessToken, googleSignIn, logout, initAuth, auth, YOUTUBE_SCOPES };
