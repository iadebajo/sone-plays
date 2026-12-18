import React, { useState, useEffect, useCallback } from 'react';
import {
  Youtube,
  Search,
  RefreshCw,
  LogOut,
  Play,
  ThumbsUp,
  ListVideo,
  Users,
  Flame,
  Gamepad2,
  Upload,
  Loader2,
  AlertTriangle,
  ExternalLink,
  X,
  ArrowLeft,
  Eye,
  Clock,
  ShieldCheck,
  Tv,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { useGame } from '../../context/GameContext';
import {
  initAuth,
  googleSignIn,
  logout,
  getMyYouTubeChannel,
  listPopularVideos,
  searchYouTubeVideos,
  listMyLikedVideos,
  listMyPlaylists,
  listPlaylistVideos,
  listMySubscriptions,
  getChannelUploads,
  formatYouTubeCount,
  formatIsoDuration,
  formatYouTubeDate,
  isValidYouTubeId,
  YouTubeChannel,
  YouTubeVideoItem,
  YouTubePlaylist,
  YouTubeSubscription,
  YouTubeApiError,
} from '../../services/youtubeService';

type YouTubeTab = 'discover' | 'gaming' | 'search' | 'likes' | 'playlists' | 'subscriptions' | 'uploads';

const GoogleLogoIcon: React.FC = () => (
  <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-5 h-5 shrink-0">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    <path fill="none" d="M0 0h48v48H0z" />
  </svg>
);

export const YouTubeView: React.FC = () => {
  const { theme, addToast } = useGame();
  const isLight = theme === 'light';

  // Auth gate state (always starts checking & requiring auth; zero mock data)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Connected YouTube channel
  const [channel, setChannel] = useState<YouTubeChannel | null>(null);
  const [channelLoaded, setChannelLoaded] = useState(false);

  // Navigation & search state
  const [activeTab, setActiveTab] = useState<YouTubeTab>('discover');
  const [searchInput, setSearchInput] = useState('');
  const [activeSearchQuery, setActiveSearchQuery] = useState('');

  // Live data lists
  const [videos, setVideos] = useState<YouTubeVideoItem[]>([]);
  const [playlists, setPlaylists] = useState<YouTubePlaylist[]>([]);
  const [subscriptions, setSubscriptions] = useState<YouTubeSubscription[]>([]);
  const [selectedPlaylist, setSelectedPlaylist] = useState<YouTubePlaylist | null>(null);
  const [selectedSubChannel, setSelectedSubChannel] = useState<YouTubeSubscription | null>(null);
  const [nextPageToken, setNextPageToken] = useState<string | undefined>(undefined);

  // Loading & error state
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [apiError, setApiError] = useState<{ message: string; isScopeOrApiIssue?: boolean } | null>(null);

  // Player modal state
  const [playingVideo, setPlayingVideo] = useState<YouTubeVideoItem | null>(null);

  const resetAllData = useCallback(() => {
    setChannel(null);
    setChannelLoaded(false);
    setVideos([]);
    setPlaylists([]);
    setSubscriptions([]);
    setSelectedPlaylist(null);
    setSelectedSubChannel(null);
    setNextPageToken(undefined);
    setPlayingVideo(null);
    setApiError(null);
  }, []);

  const handleApiError = useCallback(
    (err: unknown, fallback: string) => {
      if (err instanceof YouTubeApiError) {
        if (err.status === 401) {
          resetAllData();
          setNeedsAuth(true);
          setAuthNotice('Your Google session expired. Please sign in again to access YouTube.');
          return;
        }
        const isScopeOrApiIssue =
          err.status === 403 &&
          (err.reason === 'accessNotConfigured' ||
            err.reason === 'insufficientPermissions' ||
            err.message.toLowerCase().includes('insufficient') ||
            err.message.toLowerCase().includes('youtube data api') ||
            err.message.toLowerCase().includes('has not been used'));
        setApiError({ message: err.message, isScopeOrApiIssue });
        return;
      }
      setApiError({ message: err instanceof Error ? err.message : fallback });
    },
    [resetAllData]
  );

  // Initialize Firebase auth listener (in-memory token only)
  useEffect(() => {
    const unsubscribe = initAuth(
      signedInUser => {
        setGoogleUser(signedInUser);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setGoogleUser(null);
        resetAllData();
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, [resetAllData]);

  // Load connected channel metadata once signed in
  const loadChannel = useCallback(async () => {
    try {
      const ch = await getMyYouTubeChannel();
      setChannel(ch);
    } catch (err) {
      // Allow browsing Discover if user simply has no channel yet, otherwise surface error
      if (err instanceof YouTubeApiError && (err.status === 401 || err.status === 403)) {
        handleApiError(err, 'Unable to load your YouTube channel.');
      }
    } finally {
      setChannelLoaded(true);
    }
  }, [handleApiError]);

  useEffect(() => {
    if (!needsAuth && !isCheckingAuth && !channelLoaded) {
      void loadChannel();
    }
  }, [needsAuth, isCheckingAuth, channelLoaded, loadChannel]);

  const loadTabData = useCallback(
    async (opts?: { pageToken?: string; append?: boolean }) => {
      if (needsAuth || isCheckingAuth) return;
      const append = Boolean(opts?.append);
      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
        setApiError(null);
      }

      try {
        if (activeTab === 'discover') {
          const res = await listPopularVideos({ gamingOnly: false, pageToken: opts?.pageToken });
          setVideos(prev => (append ? [...prev, ...res.videos] : res.videos));
          setNextPageToken(res.nextPageToken);
        } else if (activeTab === 'gaming') {
          const res = await listPopularVideos({ gamingOnly: true, pageToken: opts?.pageToken });
          setVideos(prev => (append ? [...prev, ...res.videos] : res.videos));
          setNextPageToken(res.nextPageToken);
        } else if (activeTab === 'search') {
          if (!activeSearchQuery.trim()) {
            setVideos([]);
            setNextPageToken(undefined);
            return;
          }
          const res = await searchYouTubeVideos(activeSearchQuery, opts?.pageToken);
          setVideos(prev => (append ? [...prev, ...res.videos] : res.videos));
          setNextPageToken(res.nextPageToken);
        } else if (activeTab === 'likes') {
          const res = await listMyLikedVideos(opts?.pageToken);
          setVideos(prev => (append ? [...prev, ...res.videos] : res.videos));
          setNextPageToken(res.nextPageToken);
        } else if (activeTab === 'uploads') {
          if (!channel?.uploadsPlaylistId) {
            setVideos([]);
            setNextPageToken(undefined);
            return;
          }
          const res = await listPlaylistVideos(channel.uploadsPlaylistId, opts?.pageToken);
          setVideos(prev => (append ? [...prev, ...res.videos] : res.videos));
          setNextPageToken(res.nextPageToken);
        } else if (activeTab === 'playlists') {
          if (selectedPlaylist) {
            const res = await listPlaylistVideos(selectedPlaylist.id, opts?.pageToken);
            setVideos(prev => (append ? [...prev, ...res.videos] : res.videos));
            setNextPageToken(res.nextPageToken);
          } else {
            const res = await listMyPlaylists(opts?.pageToken);
            setPlaylists(prev => (append ? [...prev, ...res.playlists] : res.playlists));
            setNextPageToken(res.nextPageToken);
          }
        } else if (activeTab === 'subscriptions') {
          if (selectedSubChannel) {
            const res = await getChannelUploads(selectedSubChannel.channelId, opts?.pageToken);
            setVideos(prev => (append ? [...prev, ...res.videos] : res.videos));
            setNextPageToken(res.nextPageToken);
          } else {
            const res = await listMySubscriptions(opts?.pageToken);
            setSubscriptions(prev => (append ? [...prev, ...res.subscriptions] : res.subscriptions));
            setNextPageToken(res.nextPageToken);
          }
        }
      } catch (err) {
        handleApiError(err, 'Unable to load YouTube content.');
      } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [
      needsAuth,
      isCheckingAuth,
      activeTab,
      activeSearchQuery,
      selectedPlaylist,
      selectedSubChannel,
      channel?.uploadsPlaylistId,
      handleApiError,
    ]
  );

  useEffect(() => {
    if (!needsAuth && !isCheckingAuth) {
      void loadTabData();
    }
  }, [needsAuth, isCheckingAuth, loadTabData]);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    setApiError(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setGoogleUser(result.user);
        setChannelLoaded(false);
        setNeedsAuth(false);
        addToast({
          type: 'quest',
          title: 'YouTube Connected',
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
    resetAllData();
    setNeedsAuth(true);
  };

  const handleTabSwitch = (tab: YouTubeTab) => {
    setActiveTab(tab);
    setSelectedPlaylist(null);
    setSelectedSubChannel(null);
    setVideos([]);
    setNextPageToken(undefined);
    setApiError(null);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (!q) return;
    setSelectedPlaylist(null);
    setSelectedSubChannel(null);
    setActiveSearchQuery(q);
    setActiveTab('search');
  };

  // Loading spinner while checking initial auth state
  if (isCheckingAuth) {
    return (
      <div className="max-w-4xl mx-auto py-20 flex flex-col items-center justify-center gap-3 text-neutral-400">
        <Loader2 className="w-8 h-8 animate-spin text-red-500" />
        <p className="text-sm font-medium">Checking YouTube connection...</p>
      </div>
    );
  }

  // Signed-out connect screen (no fake/seeded videos!)
  if (needsAuth) {
    return (
      <div className="max-w-2xl mx-auto py-10 px-4">
        <div
          className={`rounded-3xl border p-8 sm:p-10 text-center shadow-2xl space-y-6 ${
            isLight
              ? 'bg-white border-slate-300 text-slate-900'
              : 'bg-gradient-to-br from-[#211516] via-[#151515] to-[#111512] border-neutral-800 text-white'
          }`}
        >
          <div className="w-16 h-16 mx-auto rounded-2xl bg-red-600/20 border border-red-500/40 flex items-center justify-center">
            <Youtube className="w-9 h-9 text-red-500" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight">
              Connect YouTube to Sone Plays
            </h1>
            <p className={`text-sm leading-relaxed max-w-lg mx-auto ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>
              Sign in with your Google account to view your YouTube channel, subscriptions, playlists, and liked videos, and search and watch videos right inside Sone Plays.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
            <div className={`p-3.5 rounded-2xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-neutral-900/70 border-neutral-800'}`}>
              <Tv className="w-4 h-4 text-red-400 mb-1.5" />
              <div className="text-xs font-bold">Watch Inside the App</div>
              <div className={`text-[11px] mt-0.5 ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                Stream popular, gaming, and searched videos with an embedded player.
              </div>
            </div>
            <div className={`p-3.5 rounded-2xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-neutral-900/70 border-neutral-800'}`}>
              <ListVideo className="w-4 h-4 text-amber-400 mb-1.5" />
              <div className="text-xs font-bold">Playlists & Likes</div>
              <div className={`text-[11px] mt-0.5 ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                Browse your saved playlists, liked videos, and channel uploads.
              </div>
            </div>
            <div className={`p-3.5 rounded-2xl border ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-neutral-900/70 border-neutral-800'}`}>
              <Users className="w-4 h-4 text-emerald-400 mb-1.5" />
              <div className="text-xs font-bold">Subscriptions</div>
              <div className={`text-[11px] mt-0.5 ${isLight ? 'text-slate-500' : 'text-neutral-400'}`}>
                Open any channel you subscribe to and watch their latest videos.
              </div>
            </div>
          </div>

          {authNotice && (
            <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs flex items-center justify-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{authNotice}</span>
            </div>
          )}

          <div className="flex flex-col items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleSignIn}
              disabled={isSigningIn}
              className="inline-flex items-center justify-center gap-3 px-6 py-3 rounded-full bg-white hover:bg-neutral-100 text-[#1f1f1f] border border-[#747775] font-semibold text-sm shadow-md transition-all active:scale-95 disabled:opacity-60"
            >
              {isSigningIn ? <Loader2 className="w-5 h-5 animate-spin text-neutral-600" /> : <GoogleLogoIcon />}
              <span>{isSigningIn ? 'Connecting...' : 'Sign in with Google'}</span>
            </button>
            <div className={`flex items-center gap-1.5 text-[11px] ${isLight ? 'text-slate-500' : 'text-neutral-500'}`}>
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Read-only access to your YouTube account with your permission.</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const tabs: { id: YouTubeTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'discover', label: 'Discover', icon: Flame },
    { id: 'gaming', label: 'Gaming', icon: Gamepad2 },
    { id: 'search', label: 'Search', icon: Search },
    { id: 'likes', label: 'Liked', icon: ThumbsUp },
    { id: 'playlists', label: 'Playlists', icon: ListVideo },
    { id: 'subscriptions', label: 'Subscriptions', icon: Users },
    { id: 'uploads', label: 'My Uploads', icon: Upload },
  ];

  const renderVideoGrid = (items: YouTubeVideoItem[]) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {items.map(video => {
        const dur = formatIsoDuration(video.duration);
        return (
          <div
            key={video.id}
            className={`group rounded-2xl border overflow-hidden shadow-md transition-all flex flex-col ${
              isLight
                ? 'bg-white border-slate-200 hover:border-red-400'
                : 'bg-[#181818] border-neutral-800 hover:border-red-500/50'
            }`}
          >
            <button
              type="button"
              onClick={() => setPlayingVideo(video)}
              className="relative aspect-video w-full overflow-hidden bg-black text-left"
            >
              {video.thumbnailUrl ? (
                <img
                  src={video.thumbnailUrl}
                  alt={video.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-neutral-900">
                  <Youtube className="w-10 h-10 text-red-500" />
                </div>
              )}
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/35 transition-colors flex items-center justify-center">
                <span className="w-12 h-12 rounded-full bg-red-600/95 text-white flex items-center justify-center shadow-lg opacity-90 group-hover:opacity-100 group-hover:scale-110 transition-all">
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                </span>
              </div>
              {dur && (
                <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/85 text-white text-[10px] font-mono font-bold">
                  {dur}
                </span>
              )}
            </button>

            <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setPlayingVideo(video)}
                  className={`text-sm font-bold leading-snug line-clamp-2 text-left hover:text-red-400 transition-colors ${
                    isLight ? 'text-slate-900' : 'text-white'
                  }`}
                >
                  {video.title}
                </button>
                <p className={`text-xs truncate ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>
                  {video.channelTitle}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-400 pt-1 border-t border-neutral-800/40">
                <div className="flex items-center gap-3 min-w-0">
                  {video.viewCount && (
                    <span className="flex items-center gap-1 font-mono">
                      <Eye className="w-3 h-3" />
                      {formatYouTubeCount(video.viewCount)}
                    </span>
                  )}
                  {video.publishedAt && (
                    <span className="flex items-center gap-1 truncate">
                      <Clock className="w-3 h-3 shrink-0" />
                      {formatYouTubeDate(video.publishedAt)}
                    </span>
                  )}
                </div>
                <a
                  href={`https://www.youtube.com/watch?v=${encodeURIComponent(video.id)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-red-400 hover:text-red-300 shrink-0"
                  title="Open on YouTube"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  const showVideosMode =
    activeTab === 'discover' ||
    activeTab === 'gaming' ||
    activeTab === 'search' ||
    activeTab === 'likes' ||
    activeTab === 'uploads' ||
    (activeTab === 'playlists' && selectedPlaylist !== null) ||
    (activeTab === 'subscriptions' && selectedSubChannel !== null);

  return (
    <div className="space-y-6 pb-16">
      {/* Connected Channel Header */}
      <div
        className={`rounded-3xl border p-5 sm:p-6 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-5 ${
          isLight
            ? 'bg-white border-slate-200'
            : 'bg-gradient-to-r from-[#241315] via-[#171717] to-[#15181c] border-neutral-800'
        }`}
      >
        <div className="flex items-center gap-4 min-w-0">
          {channel?.thumbnailUrl ? (
            <img
              src={channel.thumbnailUrl}
              alt={channel.title}
              className="w-14 h-14 rounded-2xl object-cover border border-red-500/40 shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-red-600/20 border border-red-500/40 flex items-center justify-center shrink-0">
              <Youtube className="w-8 h-8 text-red-500" />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className={`text-xl sm:text-2xl font-black font-display truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {channel?.title || 'YouTube'}
              </h1>
              {channel?.customUrl && (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/30">
                  {channel.customUrl}
                </span>
              )}
            </div>
            <div className={`text-xs mt-1 flex items-center gap-3 flex-wrap ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>
              {channel?.subscriberCount !== undefined && (
                <span>
                  <strong className={isLight ? 'text-slate-900' : 'text-white'}>
                    {formatYouTubeCount(channel.subscriberCount)}
                  </strong>{' '}
                  subscribers
                </span>
              )}
              {channel?.videoCount !== undefined && (
                <span>
                  <strong className={isLight ? 'text-slate-900' : 'text-white'}>
                    {formatYouTubeCount(channel.videoCount)}
                  </strong>{' '}
                  videos
                </span>
              )}
              {channel?.viewCount !== undefined && (
                <span>
                  <strong className={isLight ? 'text-slate-900' : 'text-white'}>
                    {formatYouTubeCount(channel.viewCount)}
                  </strong>{' '}
                  views
                </span>
              )}
              {!channel && googleUser?.email && <span>Connected as {googleUser.email}</span>}
            </div>
          </div>
        </div>

        {/* Search + Refresh + Disconnect */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              placeholder="Search YouTube videos..."
              className={`pl-10 pr-20 py-2.5 rounded-xl border text-xs w-full sm:w-64 outline-none focus:border-red-500 ${
                isLight
                  ? 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400'
                  : 'bg-black/50 border-neutral-700 text-white placeholder:text-neutral-500'
              }`}
            />
            <button
              type="submit"
              className="absolute right-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold transition-colors"
            >
              Search
            </button>
          </form>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadTabData()}
              disabled={isLoading}
              className={`px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                isLight
                  ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700'
                  : 'bg-neutral-900 hover:bg-neutral-800 border-neutral-700 text-neutral-200'
              }`}
              title="Refresh YouTube feed"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-3 py-2.5 rounded-xl bg-neutral-900 hover:bg-red-950/70 text-neutral-300 hover:text-red-300 border border-neutral-700 hover:border-red-500/40 text-xs font-bold flex items-center gap-1.5 transition-colors"
              title="Disconnect Google / YouTube"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {tabs.map(t => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => handleTabSwitch(t.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all shrink-0 ${
                active
                  ? 'bg-red-600 text-white border-red-600 shadow-md shadow-red-600/20'
                  : isLight
                  ? 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  : 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:text-white hover:bg-neutral-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Drill-down Back Breadcrumb */}
      {activeTab === 'playlists' && selectedPlaylist && (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setSelectedPlaylist(null);
              setVideos([]);
              setNextPageToken(undefined);
            }}
            className="px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All Playlists</span>
          </button>
          <span className={`text-sm font-bold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
            {selectedPlaylist.title} ({selectedPlaylist.itemCount})
          </span>
        </div>
      )}

      {activeTab === 'subscriptions' && selectedSubChannel && (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setSelectedSubChannel(null);
              setVideos([]);
              setNextPageToken(undefined);
            }}
            className="px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All Subscriptions</span>
          </button>
          <span className={`text-sm font-bold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
            {selectedSubChannel.title}
          </span>
        </div>
      )}

      {/* Error State with Retry / Re-auth */}
      {apiError && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-950/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="text-sm font-bold text-amber-200">
                {apiError.isScopeOrApiIssue
                  ? 'YouTube permission or API access needed'
                  : 'Unable to load YouTube data'}
              </div>
              <p className="text-xs text-amber-100/80 leading-relaxed">{apiError.message}</p>
              {apiError.isScopeOrApiIssue && (
                <p className="text-[11px] text-amber-200/70">
                  If you signed in before connecting YouTube, click Re-authorize below to grant YouTube access. Also make sure the YouTube Data API v3 is enabled in your Google Cloud project.
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadTabData()}
              className="px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-bold"
            >
              Retry
            </button>
            {apiError.isScopeOrApiIssue && (
              <button
                type="button"
                onClick={handleSignIn}
                className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold"
              >
                Re-authorize
              </button>
            )}
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className={`rounded-2xl border overflow-hidden animate-pulse ${
                isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#181818] border-neutral-800'
              }`}
            >
              <div className="aspect-video bg-neutral-800/70" />
              <div className="p-4 space-y-2.5">
                <div className="h-4 bg-neutral-800/70 rounded w-5/6" />
                <div className="h-3 bg-neutral-800/50 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Live Content Area */}
      {!isLoading && !apiError && showVideosMode && (
        <>
          {videos.length > 0 ? (
            renderVideoGrid(videos)
          ) : (
            <div
              className={`rounded-2xl border p-12 text-center space-y-2 ${
                isLight ? 'bg-white border-slate-200 text-slate-600' : 'bg-[#181818] border-neutral-800 text-neutral-400'
              }`}
            >
              <Youtube className="w-10 h-10 mx-auto text-neutral-600" />
              <div className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {activeTab === 'search' && !activeSearchQuery.trim()
                  ? 'Search YouTube above'
                  : 'No videos found'}
              </div>
              <p className="text-xs">
                {activeTab === 'search' && !activeSearchQuery.trim()
                  ? 'Enter a game, creator, song, or topic to search live YouTube videos.'
                  : activeTab === 'uploads' && !channel?.uploadsPlaylistId
                  ? 'No uploads playlist found on this YouTube account.'
                  : 'This feed is currently empty.'}
              </p>
            </div>
          )}
        </>
      )}

      {/* Playlists Grid */}
      {!isLoading && !apiError && activeTab === 'playlists' && !selectedPlaylist && (
        playlists.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {playlists.map(pl => (
              <button
                key={pl.id}
                type="button"
                onClick={() => {
                  setSelectedPlaylist(pl);
                  setVideos([]);
                  setNextPageToken(undefined);
                }}
                className={`text-left rounded-2xl border overflow-hidden shadow-md transition-all group ${
                  isLight
                    ? 'bg-white border-slate-200 hover:border-red-400'
                    : 'bg-[#181818] border-neutral-800 hover:border-red-500/50'
                }`}
              >
                <div className="relative aspect-video bg-black overflow-hidden">
                  {pl.thumbnailUrl ? (
                    <img
                      src={pl.thumbnailUrl}
                      alt={pl.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-neutral-900">
                      <ListVideo className="w-10 h-10 text-neutral-600" />
                    </div>
                  )}
                  <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/85 text-white text-[10px] font-mono font-bold flex items-center gap-1">
                    <ListVideo className="w-3 h-3" />
                    {pl.itemCount} videos
                  </span>
                </div>
                <div className="p-4 space-y-1">
                  <div className={`text-sm font-bold line-clamp-1 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    {pl.title}
                  </div>
                  <div className="text-[11px] text-neutral-400 line-clamp-2">
                    {pl.description || pl.privacyStatus || 'YouTube Playlist'}
                  </div>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-neutral-800 bg-[#181818] p-12 text-center space-y-2 text-neutral-400">
            <ListVideo className="w-10 h-10 mx-auto text-neutral-600" />
            <div className="text-sm font-bold text-white">No playlists found</div>
            <p className="text-xs">Your YouTube account does not have any playlists yet.</p>
          </div>
        )
      )}

      {/* Subscriptions Grid */}
      {!isLoading && !apiError && activeTab === 'subscriptions' && !selectedSubChannel && (
        subscriptions.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {subscriptions.map(sub => (
              <button
                key={sub.id}
                type="button"
                onClick={() => {
                  setSelectedSubChannel(sub);
                  setVideos([]);
                  setNextPageToken(undefined);
                }}
                className={`text-left p-4 rounded-2xl border flex items-center gap-3.5 transition-all ${
                  isLight
                    ? 'bg-white border-slate-200 hover:border-red-400'
                    : 'bg-[#181818] border-neutral-800 hover:border-red-500/50'
                }`}
              >
                {sub.thumbnailUrl ? (
                  <img
                    src={sub.thumbnailUrl}
                    alt={sub.title}
                    className="w-12 h-12 rounded-full object-cover border border-neutral-700 shrink-0"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-neutral-800 flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5 text-neutral-400" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className={`text-sm font-bold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
                    {sub.title}
                  </div>
                  <div className="text-[11px] text-neutral-400 line-clamp-2 mt-0.5">
                    {sub.description || 'Tap to view latest videos'}
                  </div>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-neutral-800 bg-[#181818] p-12 text-center space-y-2 text-neutral-400">
            <Users className="w-10 h-10 mx-auto text-neutral-600" />
            <div className="text-sm font-bold text-white">No subscriptions found</div>
            <p className="text-xs">Channels you subscribe to on YouTube will appear here.</p>
          </div>
        )
      )}

      {/* Load More Pagination */}
      {!isLoading && !apiError && nextPageToken && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => void loadTabData({ pageToken: nextPageToken, append: true })}
            disabled={isLoadingMore}
            className="px-6 py-3 rounded-2xl bg-red-600 hover:bg-red-500 disabled:opacity-60 text-white text-xs font-bold shadow-lg flex items-center gap-2 transition-colors"
          >
            {isLoadingMore && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{isLoadingMore ? 'Loading more...' : 'Load More'}</span>
          </button>
        </div>
      )}

      {/* Embedded YouTube Player Modal */}
      {playingVideo && isValidYouTubeId(playingVideo.id) && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPlayingVideo(null)}
        >
          <div
            className="w-full max-w-4xl rounded-3xl bg-[#121212] border border-neutral-800 overflow-hidden shadow-2xl max-h-[92vh] flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-neutral-800">
              <div className="flex items-center gap-2 min-w-0">
                <Youtube className="w-5 h-5 text-red-500 shrink-0" />
                <span className="text-sm font-bold text-white truncate">{playingVideo.title}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={`https://www.youtube.com/watch?v=${encodeURIComponent(playingVideo.id)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-bold flex items-center gap-1"
                >
                  <span>Open on YouTube</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={() => setPlayingVideo(null)}
                  className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white"
                  aria-label="Close player"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="aspect-video w-full bg-black shrink-0">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(playingVideo.id)}?autoplay=1&rel=0`}
                title={playingVideo.title}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>

            <div className="p-5 overflow-y-auto space-y-2">
              <h2 className="text-base font-black text-white">{playingVideo.title}</h2>
              <div className="flex items-center gap-4 text-xs text-neutral-400 flex-wrap">
                <span className="font-semibold text-neutral-200">{playingVideo.channelTitle}</span>
                {playingVideo.viewCount && <span>{formatYouTubeCount(playingVideo.viewCount)} views</span>}
                {playingVideo.likeCount && <span>{formatYouTubeCount(playingVideo.likeCount)} likes</span>}
                {playingVideo.publishedAt && <span>{formatYouTubeDate(playingVideo.publishedAt)}</span>}
              </div>
              {playingVideo.description && (
                <p className="text-xs text-neutral-400 whitespace-pre-line leading-relaxed pt-2 border-t border-neutral-800">
                  {playingVideo.description}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
