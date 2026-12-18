import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  Volume2,
  VolumeX,
  Sparkles,
  Gamepad2,
  Coins,
  ArrowUpRight,
  Banknote,
  WifiOff,
  Wifi,
  LogIn,
  UserPlus,
  LogOut,
  ChevronDown,
  User,
  ShieldCheck,
  RefreshCw,
  Sun,
  Moon,
  Cloud,
  Play,
  Bell,
  Trophy,
  Target,
  MessageSquare,
  Info,
  Check,
  CheckCheck,
  Trash2,
  X,
  QrCode,
} from 'lucide-react';
import { useGame } from '../context/GameContext';
import { GameSprite } from './games/GameSprites';
import { OPEN_NOTIFICATIONS_EVENT } from './NotificationBar';
import { openAccountSyncModal } from './modals/AccountSyncModal';
import { AppNotification, NotificationCategory } from '../types';

export const Navbar: React.FC = () => {
  const {
    profile,
    wallet,
    soundEnabled,
    toggleSound,
    theme,
    toggleTheme,
    searchQuery,
    setSearchQuery,
    setActiveTab,
    activeTab,
    getXPProgress,
    isOnline,
    toggleOfflineSimulation,
    isSimulatedOffline,
    currentUser,
    savedAccounts,
    openAuthModal,
    logout,
    switchAccount,
    notifications,
    unreadNotificationsCount,
    isNotificationBarVisible,
    toggleNotificationBar,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
    clearAllNotifications,
    allGames,
    viewGameDetails,
  } = useGame();

  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread' | 'reward' | 'social'>('all');
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const notificationsMenuRef = useRef<HTMLDivElement>(null);

  const { currentLevelXP, nextLevelXPRequired, percentage } = getXPProgress();
  const isGuest = !currentUser || currentUser.isGuest;

  // Close dropdowns when clicking outside or pressing Escape, and listen for inbox open event
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
        setIsAccountMenuOpen(false);
      }
      if (notificationsMenuRef.current && !notificationsMenuRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsAccountMenuOpen(false);
        setIsNotificationsOpen(false);
      }
    };
    const handleOpenNotifications = () => {
      setIsAccountMenuOpen(false);
      setIsNotificationsOpen(true);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener(OPEN_NOTIFICATIONS_EVENT, handleOpenNotifications);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener(OPEN_NOTIFICATIONS_EVENT, handleOpenNotifications);
    };
  }, []);

  const filteredNotifications = notifications.filter(n => {
    if (notifFilter === 'unread') return !n.read;
    if (notifFilter === 'reward') return n.category === 'reward' || n.category === 'achievement';
    if (notifFilter === 'social') return n.category === 'social';
    return true;
  });

  const handleNotificationItemClick = (item: AppNotification) => {
    markNotificationRead(item.id);
    if (item.gameId) {
      const targetGame = allGames.find(g => g.id === item.gameId);
      if (targetGame) {
        viewGameDetails(targetGame, item.focusSection || 'overview');
        setIsNotificationsOpen(false);
        return;
      }
    }
    if (item.targetTab) {
      setActiveTab(item.targetTab);
      setIsNotificationsOpen(false);
    }
  };

  const renderNotificationIcon = (category: NotificationCategory) => {
    switch (category) {
      case 'reward':
        return <Banknote className="w-4 h-4 text-emerald-400" />;
      case 'achievement':
        return <Trophy className="w-4 h-4 text-amber-400" />;
      case 'mission':
        return <Target className="w-4 h-4 text-sky-400" />;
      case 'social':
        return <MessageSquare className="w-4 h-4 text-violet-400" />;
      default:
        return <Info className="w-4 h-4 text-[#34a853]" />;
    }
  };

  return (
    <header className="sticky top-0 z-30 w-full bg-[#141414]/95 backdrop-blur-md border-b border-neutral-800/80 px-4 lg:px-8 py-2.5 transition-all">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        {/* Brand Logo */}
        <div
          id="sone-plays-logo"
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-2.5 cursor-pointer select-none group shrink-0"
        >
          {/* Google Play Games style 3D controller emblem */}
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#00875a] via-[#0f9d58] to-[#34a853] flex items-center justify-center shadow-[0_0_18px_rgba(0,135,90,0.4)] border border-emerald-400/30 group-hover:scale-105 transition-transform">
            <Gamepad2 className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 leading-none">
              <span className="text-xl font-black tracking-tight text-white font-display">
                Sone<span className="text-[#34a853] ml-0.5">Plays</span>
                <sup className="text-[10px] font-bold text-neutral-400 ml-0.5">™</sup>
              </span>
            </div>
            <span className="text-[10px] text-emerald-400/90 tracking-wider font-semibold uppercase block leading-tight">
              Play & Win Cash
            </span>
          </div>
        </div>

        {/* Search Bar */}
        <div className="flex-1 max-w-sm mx-2 hidden md:block">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="game-search-input"
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search instant games, win cash..."
              className="w-full bg-[#1c1c1c] hover:bg-[#222222] focus:bg-[#222222] border border-neutral-800 focus:border-[#00875a] text-xs text-white placeholder-neutral-500 rounded-full pl-9 pr-4 py-2 outline-none transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-neutral-400 hover:text-white"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Right Section: Real Cash Wallet Pill, Sound, XP Level pill & Profile */}
        <div className="flex items-center gap-2">
          {/* Quick Play Store Hub Link */}
          <button
            onClick={() => setActiveTab('playstore')}
            className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-all text-xs font-bold ${
              activeTab === 'playstore'
                ? 'bg-[#00875a] text-white border-emerald-400 shadow-md'
                : 'bg-neutral-900/80 hover:bg-neutral-800 text-neutral-300 border-neutral-800'
            }`}
          >
            <Play className="w-3.5 h-3.5 text-emerald-400 fill-current" />
            <span>Play Store</span>
          </button>

          {/* PLAY-TO-EARN REAL CASH WALLET PILL */}
          <button
            id="navbar-cash-wallet-btn"
            onClick={() => setActiveTab('rewards')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all shadow-md group ${
              activeTab === 'rewards'
                ? 'bg-emerald-950/60 border-emerald-500 text-emerald-300 ring-2 ring-emerald-500/20'
                : 'bg-[#18231c] hover:bg-[#1f3025] border-emerald-600/40 hover:border-emerald-500 text-emerald-400'
            }`}
            title="Sone Plays Cash Wallet - Click to Cash Out or View Rewards"
          >
            <div className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 border border-emerald-500/30 group-hover:scale-110 transition-transform">
              <Banknote className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="text-left">
              <div className="flex items-center gap-1">
                <span className="text-xs sm:text-sm font-black text-white font-mono tracking-tight">
                  ${wallet.cashBalance.toFixed(2)}
                </span>
                <span className="text-[10px] font-bold text-emerald-400 hidden sm:inline uppercase tracking-wider bg-emerald-500/20 px-1.5 py-0.2 rounded">
                  Cash
                </span>
              </div>
            </div>
            <div className="hidden lg:flex items-center gap-1 pl-1.5 border-l border-emerald-800/60 text-[11px] text-amber-400 font-mono">
              <Coins className="w-3 h-3 text-amber-400" />
              <span>{wallet.coinsBalance.toLocaleString()}</span>
            </div>
          </button>

          {/* Offline Cached Indicator */}
          {!isOnline && (
            <div
              id="navbar-offline-badge"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[11px] font-bold select-none"
              title="Internet connection is temporarily lost. Progress, statistics, and unlocked achievements are served from offline cache."
            >
              <WifiOff className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
              <span className="hidden sm:inline">Offline (Cached)</span>
            </div>
          )}

          {/* Theme Switcher Toggle (High-Contrast Light Mode / Default Dark Mode) */}
          <button
            id="navbar-theme-toggle-btn"
            type="button"
            onClick={toggleTheme}
            className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-all shrink-0 ${
              theme === 'light'
                ? 'bg-amber-100 hover:bg-amber-200 border-amber-300 text-amber-900 shadow-sm'
                : 'bg-neutral-900 hover:bg-neutral-800 border-neutral-800 text-neutral-300 hover:text-white'
            }`}
            title={
              theme === 'dark'
                ? 'Switch to High-Contrast Light Mode (Accessibility: WCAG AAA Contrast)'
                : 'Switch to Default Dark Mode'
            }
            aria-label={
              theme === 'dark'
                ? 'Switch to High-Contrast Light Mode'
                : 'Switch to Default Dark Mode'
            }
            aria-pressed={theme === 'light'}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400 hover:rotate-45 transition-transform" />
            ) : (
              <Moon className="w-4 h-4 text-slate-800 hover:-rotate-12 transition-transform" />
            )}
          </button>

          {/* Google Drive Cloud Save Sync Button */}
          <button
            id="navbar-drive-btn"
            onClick={() => setActiveTab('drive')}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-all shrink-0 ${
              activeTab === 'drive'
                ? 'bg-[#00875a] text-white border-emerald-400/30 shadow-sm'
                : theme === 'light'
                ? 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                : 'bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white border-neutral-800'
            }`}
            title="Google Drive Cloud Save & Backups"
          >
            <Cloud className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden lg:inline text-[11px]">Drive</span>
          </button>

          {/* Sound Mute Toggle */}
          <button
            id="navbar-sound-toggle-btn"
            onClick={toggleSound}
            className="w-9 h-9 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white flex items-center justify-center border border-neutral-800 transition-colors shrink-0"
            title={soundEnabled ? 'Mute Game Sounds' : 'Unmute Game Sounds'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-[#34a853]" /> : <VolumeX className="w-4 h-4 text-red-400" />}
          </button>

          {/* Notification Bell & Inbox Dropdown */}
          <div className="relative" ref={notificationsMenuRef}>
            <button
              id="navbar-notifications-btn"
              type="button"
              onClick={() => {
                setIsAccountMenuOpen(false);
                setIsNotificationsOpen(prev => !prev);
              }}
              className={`relative w-9 h-9 rounded-xl flex items-center justify-center border transition-colors shrink-0 ${
                isNotificationsOpen
                  ? 'bg-[#00875a] text-white border-emerald-400/40 shadow-sm'
                  : 'bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white border-neutral-800'
              }`}
              title="Notifications & Activity Inbox"
              aria-label="Notifications"
              aria-expanded={isNotificationsOpen}
            >
              <Bell className="w-4 h-4" />
              {unreadNotificationsCount > 0 && (
                <span
                  id="navbar-notifications-badge"
                  className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#00875a] text-white text-[10px] font-bold font-mono tabular-nums flex items-center justify-center border border-[#141414]"
                >
                  {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                </span>
              )}
            </button>

            {isNotificationsOpen && (
              <div
                id="navbar-notifications-panel"
                className={`fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-16 sm:top-auto sm:mt-2 sm:w-96 border rounded-2xl shadow-2xl overflow-hidden z-50 ${
                  theme === 'light'
                    ? 'bg-white border-slate-300 text-slate-900'
                    : 'bg-[#1a1a1a] border-neutral-800 text-neutral-100'
                }`}
              >
                {/* Header */}
                <div
                  className={`px-4 py-3 border-b flex items-center justify-between gap-2 ${
                    theme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-neutral-900/90 border-neutral-800'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#34a853]" />
                    <span className={`text-sm font-bold font-display ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>
                      Notifications
                    </span>
                    <span className={`text-[11px] font-mono tabular-nums ${theme === 'light' ? 'text-slate-600' : 'text-neutral-400'}`}>
                      ({unreadNotificationsCount} unread)
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      id="notif-toggle-bar-btn"
                      type="button"
                      onClick={toggleNotificationBar}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors whitespace-nowrap ${
                        isNotificationBarVisible
                          ? 'bg-[#00875a]/20 text-[#34a853] border-[#00875a]/40'
                          : theme === 'light'
                          ? 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                          : 'bg-neutral-800 text-neutral-300 border-neutral-700 hover:text-white'
                      }`}
                      title="Show or hide the top notification bar"
                    >
                      Bar: {isNotificationBarVisible ? 'On' : 'Off'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsNotificationsOpen(false)}
                      className={`p-1 rounded-lg transition-colors ${
                        theme === 'light'
                          ? 'text-slate-500 hover:text-slate-900 hover:bg-slate-200'
                          : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
                      }`}
                      aria-label="Close notifications"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Filter Tabs & Quick Actions */}
                <div
                  className={`px-3 py-2 border-b flex items-center justify-between gap-2 ${
                    theme === 'light' ? 'bg-slate-50/70 border-slate-200' : 'bg-[#141414] border-neutral-800/80'
                  }`}
                >
                  <div className="flex items-center gap-1">
                    {(['all', 'unread', 'reward', 'social'] as const).map(tab => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setNotifFilter(tab)}
                        className={`px-2 py-1 rounded-lg text-[11px] font-semibold capitalize transition-colors ${
                          notifFilter === tab
                            ? 'bg-[#00875a] text-white'
                            : theme === 'light'
                            ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                            : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
                        }`}
                      >
                        {tab === 'reward' ? 'Rewards' : tab}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1">
                    {unreadNotificationsCount > 0 && (
                      <button
                        id="notif-mark-all-read-btn"
                        type="button"
                        onClick={markAllNotificationsRead}
                        className={`p-1.5 rounded-lg transition-colors ${
                          theme === 'light'
                            ? 'text-slate-500 hover:text-[#00754a] hover:bg-slate-200'
                            : 'text-neutral-400 hover:text-[#34a853] hover:bg-neutral-800'
                        }`}
                        title="Mark all as read"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {notifications.length > 0 && (
                      <button
                        id="notif-clear-all-btn"
                        type="button"
                        onClick={clearAllNotifications}
                        className={`p-1.5 rounded-lg transition-colors ${
                          theme === 'light'
                            ? 'text-slate-500 hover:text-red-600 hover:bg-slate-200'
                            : 'text-neutral-400 hover:text-red-400 hover:bg-neutral-800'
                        }`}
                        title="Clear all notifications"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Notification List */}
                <div
                  className={`max-h-80 overflow-y-auto divide-y ${
                    theme === 'light' ? 'divide-slate-200' : 'divide-neutral-800/70'
                  }`}
                >
                  {filteredNotifications.length === 0 ? (
                    <div className="py-10 px-4 text-center space-y-2">
                      <Bell className="w-6 h-6 text-neutral-500 mx-auto" />
                      <div className={`text-xs font-semibold ${theme === 'light' ? 'text-slate-800' : 'text-neutral-300'}`}>
                        No notifications to show
                      </div>
                      <p className={`text-[11px] ${theme === 'light' ? 'text-slate-500' : 'text-neutral-500'}`}>
                        Rewards, mission updates, comments, and follows will appear here.
                      </p>
                    </div>
                  ) : (
                    filteredNotifications.map(item => (
                      <div
                        key={item.id}
                        className={`p-3 flex items-start gap-2.5 transition-colors ${
                          item.read
                            ? theme === 'light'
                              ? 'bg-white hover:bg-slate-50'
                              : 'bg-transparent hover:bg-neutral-900/60'
                            : theme === 'light'
                            ? 'bg-emerald-50/70 hover:bg-emerald-50'
                            : 'bg-[#00875a]/10 hover:bg-[#00875a]/15'
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${
                            theme === 'light'
                              ? 'bg-slate-100 border-slate-300'
                              : 'bg-neutral-900 border-neutral-800'
                          }`}
                        >
                          {renderNotificationIcon(item.category)}
                        </div>

                        <div
                          onClick={() => handleNotificationItemClick(item)}
                          className={`flex-1 min-w-0 ${
                            item.targetTab || item.gameId ? 'cursor-pointer' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className={`text-xs font-bold truncate ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>
                              {item.title}
                            </span>
                            <span className="text-[10px] font-mono tabular-nums text-neutral-500 shrink-0">
                              {item.createdAt}
                            </span>
                          </div>
                          <p className={`text-[11px] leading-snug mt-0.5 line-clamp-2 ${theme === 'light' ? 'text-slate-600' : 'text-neutral-400'}`}>
                            {item.message}
                          </p>
                          <div className="flex items-center gap-2 mt-1.5">
                            {!item.read && (
                              <span className="text-[10px] font-bold text-[#34a853]">Unread</span>
                            )}
                            {item.actionLabel && (item.targetTab || item.gameId) && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#34a853] hover:underline">
                                <span>{item.actionLabel}</span>
                                <ArrowUpRight className="w-3 h-3" />
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col gap-1 shrink-0">
                          {!item.read && (
                            <button
                              type="button"
                              onClick={() => markNotificationRead(item.id)}
                              className={`p-1 rounded-lg transition-colors ${
                                theme === 'light'
                                  ? 'text-slate-500 hover:text-[#00754a] hover:bg-slate-200'
                                  : 'text-neutral-400 hover:text-[#34a853] hover:bg-neutral-800'
                              }`}
                              title="Mark as read"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => dismissNotification(item.id)}
                            className={`p-1 rounded-lg transition-colors ${
                              theme === 'light'
                                ? 'text-slate-500 hover:text-red-600 hover:bg-slate-200'
                                : 'text-neutral-500 hover:text-red-400 hover:bg-neutral-800'
                            }`}
                            title="Dismiss"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Log In & Sign Up buttons for guest, or Account Menu for logged-in user */}
          {isGuest ? (
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                id="navbar-login-btn"
                type="button"
                onClick={() => openAuthModal('login')}
                className="px-3 py-1.5 rounded-full bg-neutral-800/80 hover:bg-neutral-800 text-neutral-200 hover:text-white border border-neutral-700/80 text-xs font-semibold transition-all flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5 text-neutral-400" />
                <span>Log In</span>
              </button>

              <button
                id="navbar-signup-btn"
                type="button"
                onClick={() => openAuthModal('signup')}
                className="px-3 py-1.5 rounded-full bg-[#00875a] hover:bg-[#00875a]/90 text-white text-xs font-semibold transition-all shadow-sm shadow-[#00875a]/30 flex items-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Up</span>
                <span className="text-[10px] font-bold bg-amber-400 text-black px-1.5 py-0.2 rounded-full">
                  +$2
                </span>
              </button>
            </div>
          ) : null}

          {/* Gamer Profile & Level Pill with Dropdown */}
          <div className="relative" ref={accountMenuRef}>
            <button
              id="navbar-profile-pill-btn"
              onClick={() => setIsAccountMenuOpen(!isAccountMenuOpen)}
              className="flex items-center gap-2 bg-[#1c1c1c] hover:bg-[#242424] border border-neutral-800 hover:border-neutral-700 rounded-full p-1 pl-2.5 pr-2 transition-all shadow-sm group shrink-0"
              title="Account & Profile Menu"
            >
              {/* Level badge */}
              <div className="flex items-center gap-1 bg-[#00875a]/20 border border-[#00875a]/40 px-2 py-0.5 rounded-full text-[11px] font-black text-[#34a853] font-mono">
                <Sparkles className="w-3 h-3 text-[#34a853]" />
                Lv.{profile.level}
              </div>

              {/* Gamer tag & XP Progress */}
              <div className="text-left hidden xl:block">
                <div className="text-xs font-bold text-white group-hover:text-emerald-300 transition-colors leading-tight">
                  {profile.gamerTag}
                </div>
                <div className="w-16 bg-neutral-800 h-1.5 rounded-full overflow-hidden mt-0.5">
                  <div
                    className="bg-gradient-to-r from-[#00875a] to-[#34a853] h-full rounded-full transition-all duration-300"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>

              {/* Avatar */}
              <div className="w-7 h-7 rounded-full bg-neutral-800 flex items-center justify-center border border-neutral-700 overflow-hidden">
                <GameSprite token={profile.avatar} className="w-5 h-5" />
              </div>

              <ChevronDown className={`w-3.5 h-3.5 text-neutral-400 transition-transform ${isAccountMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Account Dropdown Menu */}
            {isAccountMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-[#1a1a1a] border border-neutral-800 rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150">
                {/* Account Header */}
                <div className="p-4 bg-gradient-to-b from-neutral-900 to-[#1a1a1a] border-b border-neutral-800">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-neutral-800 flex items-center justify-center border border-neutral-700 shadow-inner">
                      <GameSprite token={profile.avatar} className="w-7 h-7" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-white truncate">{profile.gamerTag}</span>
                        {!isGuest && (
                          <span title="Verified Gamer" className="inline-flex">
                            <ShieldCheck className="w-3.5 h-3.5 text-[#34a853] shrink-0" />
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-neutral-400 truncate">
                        {currentUser?.email || (isGuest ? 'Guest Player' : 'gamer@soneplays.local')}
                      </div>
                      <div className="text-[10px] font-mono text-emerald-400 font-semibold mt-0.5">
                        ${wallet.cashBalance.toFixed(2)} Cash • Lv.{profile.level}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Switch Accounts Section */}
                <div className="p-2 border-b border-neutral-800/80">
                  <div className="px-2 py-1 text-[10px] font-bold text-neutral-500 uppercase tracking-wider flex items-center justify-between">
                    <span>Saved Accounts</span>
                    <RefreshCw className="w-2.5 h-2.5" />
                  </div>
                  <div className="space-y-1 mt-1">
                    {savedAccounts.map(acc => {
                      const isActive = currentUser?.id === acc.id;
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => {
                            switchAccount(acc.id);
                            setIsAccountMenuOpen(false);
                          }}
                          className={`w-full p-2 rounded-xl text-left flex items-center justify-between text-xs transition-colors ${
                            isActive
                              ? 'bg-[#00875a]/20 border border-[#00875a]/40 text-white'
                              : 'hover:bg-neutral-800 text-neutral-300'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <GameSprite token={acc.avatar} className="w-5 h-5 shrink-0" />
                            <div className="truncate">
                              <div className="font-semibold text-white truncate">{acc.gamerTag}</div>
                              <div className="text-[10px] text-neutral-400 truncate">{acc.email}</div>
                            </div>
                          </div>
                          {isActive && (
                            <span className="text-[10px] font-bold text-[#34a853] bg-[#00875a]/30 px-1.5 py-0.5 rounded">
                              Active
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    id="navbar-sync-accounts-qr-btn"
                    type="button"
                    onClick={() => {
                      setIsAccountMenuOpen(false);
                      openAccountSyncModal('all', 'share');
                    }}
                    className="w-full mt-2 px-3 py-2 rounded-xl bg-[#00875a]/15 hover:bg-[#00875a]/25 border border-[#00875a]/40 text-emerald-300 hover:text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Sync Accounts via QR Code</span>
                  </button>
                </div>

                {/* Actions */}
                <div className="p-2 space-y-1">
                  {/* Theme Switcher in Dropdown */}
                  <button
                    type="button"
                    id="dropdown-theme-toggle-btn"
                    onClick={() => {
                      toggleTheme();
                    }}
                    className="w-full px-3 py-2 text-xs font-semibold text-neutral-200 hover:text-white hover:bg-neutral-800/80 rounded-xl flex items-center justify-between transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      {theme === 'dark' ? (
                        <Sun className="w-4 h-4 text-amber-400" />
                      ) : (
                        <Moon className="w-4 h-4 text-slate-700" />
                      )}
                      <span>Theme: {theme === 'dark' ? 'High-Contrast Light' : 'Default Dark'}</span>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      theme === 'light'
                        ? 'bg-amber-100 text-amber-900 border-amber-300'
                        : 'bg-neutral-800 text-neutral-300 border-neutral-700'
                    }`}>
                      {theme === 'dark' ? 'Switch to Light' : 'Active (Light)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('profile');
                      setIsAccountMenuOpen(false);
                    }}
                    className="w-full px-3 py-2 text-xs font-semibold text-neutral-200 hover:text-white hover:bg-neutral-800/80 rounded-xl flex items-center gap-2.5 transition-colors"
                  >
                    <User className="w-4 h-4 text-neutral-400" />
                    <span>View Gamer Profile</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsAccountMenuOpen(false);
                      openAuthModal('signup');
                    }}
                    className="w-full px-3 py-2 text-xs font-semibold text-[#34a853] hover:bg-[#00875a]/10 rounded-xl flex items-center justify-between transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <UserPlus className="w-4 h-4" />
                      <span>Create Another Account</span>
                    </div>
                    <span className="text-[10px] bg-amber-400 text-black font-bold px-1.5 py-0.2 rounded-full">
                      +$2
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsAccountMenuOpen(false);
                      openAuthModal('login');
                    }}
                    className="w-full px-3 py-2 text-xs font-semibold text-neutral-300 hover:text-white hover:bg-neutral-800/80 rounded-xl flex items-center gap-2.5 transition-colors"
                  >
                    <LogIn className="w-4 h-4 text-neutral-400" />
                    <span>Log In to Another Account</span>
                  </button>

                  {!isGuest ? (
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setIsAccountMenuOpen(false);
                      }}
                      className="w-full px-3 py-2 text-xs font-semibold text-red-400 hover:bg-red-950/40 rounded-xl flex items-center gap-2.5 transition-colors border-t border-neutral-800/80 mt-1 pt-2"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Log Out (Play as Guest)</span>
                    </button>
                  ) : null}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile search bar visible on small screens */}
      <div className="mt-2 block md:hidden">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search instant games, win cash..."
            className="w-full bg-[#1c1c1c] border border-neutral-800 focus:border-[#00875a] text-xs text-white placeholder-neutral-500 rounded-full pl-8 pr-3 py-1.5 outline-none"
          />
        </div>
      </div>
    </header>
  );
};
