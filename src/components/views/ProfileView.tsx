import React, { useState } from 'react';
import {
  User,
  Sparkles,
  Trophy,
  Gamepad2,
  Clock,
  Edit2,
  Check,
  RotateCcw,
  Volume2,
  VolumeX,
  Shield,
  Award,
  Banknote,
  Coins,
  ArrowUpRight,
  WifiOff,
  Wifi,
  Database,
  LogIn,
  UserPlus,
  LogOut,
  ShieldCheck,
  KeyRound,
  RefreshCw,
  CheckCircle2,
  Sun,
  Moon,
  Contrast,
  Eye,
  Cloud,
  UploadCloud,
  Gift,
  Scale,
  Copyright,
  BadgeCheck,
  Mail,
  EyeOff,
  FileCheck2,
  ShieldAlert,
  QrCode,
  Save,
  Trash2,
  Smartphone,
} from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { AVATAR_OPTIONS } from '../../data/games';
import { FriendsSection } from '../friends/FriendsSection';
import { GameSprite } from '../games/GameSprites';
import { openLegalModal } from '../modals/LegalModal';
import { openAccountSyncModal } from '../modals/AccountSyncModal';
import { FirebaseCloudSyncCard } from '../FirebaseCloudSyncCard';

export const ProfileView: React.FC = () => {
  const {
    profile,
    stats,
    achievements,
    wallet,
    updateProfile,
    getXPProgress,
    resetAllProgress,
    soundEnabled,
    toggleSound,
    theme,
    toggleTheme,
    setTheme,
    setActiveTab,
    isOnline,
    isCached,
    lastCachedTime,
    isSimulatedOffline,
    toggleOfflineSimulation,
    currentUser,
    savedAccounts,
    openAuthModal,
    logout,
    switchAccount,
    saveCurrentAccountSnapshot,
    deleteSavedAccount,
    getPlayerFollowerCount,
    getPlayerFollowingCount,
  } = useGame();
  const [isEditingTag, setIsEditingTag] = useState(false);
  const [newTag, setNewTag] = useState(profile.gamerTag);
  const [selectedAvatar, setSelectedAvatar] = useState(profile.avatar);
  const [showConfirmReset, setShowConfirmReset] = useState(false);

  const { currentLevelXP, nextLevelXPRequired, percentage } = getXPProgress();

  const unlockedAchievementsCount = achievements.filter(a => a.unlocked).length;
  const totalGamesPlayed = Object.values(stats).reduce((acc, s) => acc + s.timesPlayed, 0);

  const handleSaveProfile = () => {
    updateProfile(newTag, selectedAvatar);
    setIsEditingTag(false);
  };

  const formatPlayTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    if (mins < 60) return `${mins}m`;
    const hours = Math.floor(mins / 60);
    return `${hours}h ${mins % 60}m`;
  };

  return (
    <div className="space-y-6 pb-16 max-w-4xl mx-auto">
      {/* Gamer Profile Card */}
      <div className="bg-gradient-to-br from-[#1c241e] via-[#181818] to-[#121212] border border-[#00875a]/40 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 relative z-10">
          {/* Avatar with level badge */}
          <div className="relative group">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-gradient-to-tr from-[#00875a] to-[#34a853] flex items-center justify-center shadow-[0_0_30px_rgba(0,135,90,0.5)] border-2 border-emerald-400/40">
              <GameSprite token={selectedAvatar} className="w-16 h-16" />
            </div>
            <div className="absolute -bottom-2 -right-2 px-2.5 py-0.5 rounded-full bg-neutral-900 border border-emerald-500/60 text-[#34a853] text-xs font-black font-mono shadow-md flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-[#34a853]" />
              Lv.{profile.level}
            </div>
          </div>

          {/* Profile Details */}
          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
              {isEditingTag ? (
                <div className="flex items-center gap-2 max-w-xs">
                  <input
                    type="text"
                    value={newTag}
                    onChange={e => setNewTag(e.target.value)}
                    maxLength={20}
                    className="bg-neutral-900 border border-[#00875a] text-white text-lg font-bold rounded-xl px-3 py-1 outline-none w-full"
                  />
                  <button
                    onClick={handleSaveProfile}
                    className="p-2 bg-[#00875a] hover:bg-[#00734c] text-white rounded-xl"
                    title="Save"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-center sm:justify-start gap-2">
                  <h1 className="text-2xl sm:text-3xl font-black text-white font-display">
                    {profile.gamerTag}
                  </h1>
                  <button
                    onClick={() => setIsEditingTag(true)}
                    className="text-neutral-400 hover:text-white p-1"
                    title="Edit Gamer Tag"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>
              )}

              <span className="text-xs font-mono font-bold text-neutral-400 bg-neutral-900/80 px-3 py-1.5 rounded-full border border-neutral-800">
                Google Gamer ID: #SP-8349
              </span>
            </div>

            <p className="text-xs text-neutral-400 mb-4">
              {profile.joinedDate} • Sone Plays Member •{' '}
              <strong className="text-white font-mono">{getPlayerFollowerCount(profile.gamerTag)}</strong> Followers •{' '}
              <strong className="text-white font-mono">{getPlayerFollowingCount(profile.gamerTag)}</strong> Following
            </p>

            {/* XP Progress Bar */}
            <div className="bg-neutral-900/80 p-3.5 rounded-2xl border border-neutral-800">
              <div className="flex items-center justify-between text-xs mb-1.5 font-mono">
                <span className="text-neutral-400">Level {profile.level} Progression</span>
                <span className="text-[#34a853] font-bold">
                  {currentLevelXP.toLocaleString()} / {nextLevelXPRequired.toLocaleString()} XP
                </span>
              </div>
              <div className="w-full bg-neutral-800 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-[#00875a] to-[#34a853] h-full rounded-full transition-all duration-500"
                  style={{ width: `${percentage}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-neutral-500 mt-1.5">
                <span>Total XP Earned: <strong className="text-white font-mono">{profile.xp.toLocaleString()} XP</strong></span>
                <span>{nextLevelXPRequired - currentLevelXP} XP to Level {profile.level + 1}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Account & Authentication Pass Card */}
      <div id="profile-account-auth-card" className="bg-[#181818] border border-neutral-800 rounded-3xl p-6 sm:p-7 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-800">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
              !currentUser || currentUser.isGuest
                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                : 'bg-[#00875a]/20 text-[#34a853] border border-[#00875a]/30'
            }`}>
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white font-display">Gamer Account & Cloud Pass</h3>
                {!currentUser || currentUser.isGuest ? (
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    Guest Mode
                  </span>
                ) : (
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#00875a]/20 text-[#34a853] border border-[#00875a]/30">
                    Verified Account
                  </span>
                )}
              </div>
              <p className="text-xs text-neutral-400 mt-0.5">
                {!currentUser || currentUser.isGuest
                  ? 'Sign up or log in to secure your real cash winnings, track leaderboards, and claim bonuses.'
                  : `Signed in as ${currentUser.email} (${currentUser.provider === 'google' ? 'Google Play Games' : 'Sone Plays Pass'})`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {!currentUser || currentUser.isGuest ? (
              <>
                <button
                  id="profile-login-btn"
                  onClick={() => openAuthModal('login')}
                  className="px-3.5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-white font-semibold text-xs transition-colors flex items-center gap-1.5"
                >
                  <LogIn className="w-3.5 h-3.5 text-neutral-400" />
                  <span>Log In</span>
                </button>
                <button
                  id="profile-signup-btn"
                  onClick={() => openAuthModal('signup')}
                  className="px-4 py-2 rounded-xl bg-[#00875a] hover:bg-[#00875a]/90 text-white font-semibold text-xs shadow-md shadow-[#00875a]/20 transition-all flex items-center gap-1.5"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Sign Up (+$2 Bonus)</span>
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  id="profile-add-account-btn"
                  onClick={() => openAuthModal('signup')}
                  className="px-3 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 text-xs font-semibold transition-colors flex items-center gap-1.5"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Add Account</span>
                </button>
                <button
                  id="profile-logout-btn"
                  onClick={logout}
                  className="px-3 py-2 rounded-xl bg-red-950/30 hover:bg-red-900/40 border border-red-800/50 text-red-400 text-xs font-semibold transition-colors flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Log Out</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Guest conversion banner if playing as guest */}
        {(!currentUser || currentUser.isGuest) && (
          <div className="mt-4 p-4 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-neutral-900 to-amber-950/20 border border-[#00875a]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-400/20 text-amber-400 flex items-center justify-center shrink-0">
                <Gift className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  <span>Sign up now & get instant $2.00 Starter Cash Bonus!</span>
                </div>
                <div className="text-[11px] text-neutral-400">
                  Guest accounts do not preserve cash out permissions if browser cache is cleared.
                </div>
              </div>
            </div>
            <button
              onClick={() => openAuthModal('signup')}
              className="px-3.5 py-1.5 rounded-xl bg-[#00875a] hover:bg-[#00875a]/90 text-white text-xs font-bold shrink-0 shadow-sm"
            >
              Claim $2.00 & Register
            </button>
          </div>
        )}

        {/* Saved Browser Accounts Quick Switcher & Cross-Device QR Sync */}
        <div className="mt-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <span className="text-xs font-semibold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
              <RefreshCw className="w-3.5 h-3.5 text-neutral-500" />
              <span>Saved Accounts on this Device ({savedAccounts.length})</span>
            </span>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                id="profile-save-account-btn"
                type="button"
                onClick={() => saveCurrentAccountSnapshot()}
                className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-emerald-300 border border-neutral-700 text-[11px] font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Progress</span>
              </button>
              <button
                id="profile-add-account-btn"
                type="button"
                onClick={() => openAuthModal('signup')}
                className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 text-[11px] font-semibold flex items-center gap-1.5 transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Add Account</span>
              </button>
              <button
                id="profile-enter-sync-code-btn"
                type="button"
                onClick={() => openAccountSyncModal('all', 'receive')}
                className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-cyan-300 border border-cyan-500/30 text-[11px] font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Enter Code</span>
              </button>
              <button
                id="profile-sync-all-qr-btn"
                type="button"
                onClick={() => openAccountSyncModal('all', 'share')}
                className="px-3 py-1.5 rounded-xl bg-[#00875a] hover:bg-[#00754a] text-white text-[11px] font-bold flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Show QR (Sync All)</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {savedAccounts.map(acc => {
              const isActive = currentUser?.id === acc.id;
              return (
                <div
                  key={acc.id}
                  className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-2.5 ${
                    isActive
                      ? 'bg-[#00875a]/15 border-[#00875a]/50 ring-1 ring-[#00875a]/30'
                      : 'bg-neutral-900/70 hover:bg-neutral-900 border-neutral-800'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-neutral-800 flex items-center justify-center shrink-0 border border-neutral-700">
                      <GameSprite token={acc.avatar} className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-white truncate">{acc.gamerTag}</span>
                        {isActive && (
                          <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded bg-[#00875a] text-white">
                            Current
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-neutral-400 truncate">{acc.email || 'Saved locally'}</div>
                      {isActive && (
                        <div className="text-[10px] font-mono text-emerald-400 font-semibold">
                          ${wallet.cashBalance.toFixed(2)} • Lv.{profile.level}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openAccountSyncModal(acc.id, 'share')}
                      title={`Show QR code for ${acc.gamerTag}`}
                      aria-label={`Show QR code for ${acc.gamerTag}`}
                      className="p-1.5 rounded-xl bg-neutral-800 hover:bg-[#00875a] text-emerald-300 hover:text-white border border-neutral-700 hover:border-[#00875a] transition-all"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                    </button>

                    {!isActive && (
                      <button
                        type="button"
                        onClick={() => switchAccount(acc.id)}
                        className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-[#00875a] text-neutral-300 hover:text-white text-xs font-semibold border border-neutral-700 hover:border-[#00875a] transition-all"
                      >
                        Switch
                      </button>
                    )}

                    {savedAccounts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => deleteSavedAccount(acc.id)}
                        title={`Remove ${acc.gamerTag}`}
                        aria-label={`Remove ${acc.gamerTag}`}
                        className="p-1.5 rounded-xl bg-neutral-800/80 hover:bg-red-950/70 text-neutral-400 hover:text-red-300 border border-neutral-700/80 hover:border-red-800/60 transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Permanent Firebase Firestore Cloud Database */}
      <FirebaseCloudSyncCard />

      <div className="bg-gradient-to-br from-[#12281e] via-[#161f1a] to-[#121212] border border-emerald-500/40 rounded-3xl p-6 sm:p-7 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 pb-4 border-b border-emerald-900/40">
          <div>
            <div className="flex items-center gap-2">
              <Banknote className="w-5 h-5 text-emerald-400" />
              <h3 className="text-base font-bold text-white font-display">Play-to-Earn Cash Wallet</h3>
            </div>
            <p className="text-xs text-neutral-400 mt-0.5">Your accumulated game winnings, bounties, and coin stash</p>
          </div>
          <button
            onClick={() => setActiveTab('rewards')}
            className="py-2 px-4 rounded-xl bg-[#00875a] hover:bg-[#00734c] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md transition-all self-start sm:self-auto"
          >
            Manage Wallet & Cash Out <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div className="bg-black/40 border border-emerald-500/20 rounded-2xl p-3.5 text-center">
            <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider block">Available Cash</span>
            <span className="text-2xl font-black text-emerald-400 font-mono mt-1 block">
              ${wallet.cashBalance.toFixed(2)}
            </span>
          </div>

          <div className="bg-black/40 border border-neutral-800 rounded-2xl p-3.5 text-center">
            <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider block">Play Coins</span>
            <span className="text-2xl font-black text-amber-300 font-mono mt-1 block">
              {wallet.coinsBalance.toLocaleString()}
            </span>
          </div>

          <div className="bg-black/40 border border-neutral-800 rounded-2xl p-3.5 text-center">
            <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider block">Lifetime Earned</span>
            <span className="text-2xl font-black text-white font-mono mt-1 block">
              ${wallet.totalEarnedCash.toFixed(2)}
            </span>
          </div>

          <div className="bg-black/40 border border-neutral-800 rounded-2xl p-3.5 text-center">
            <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider block">Total Cashed Out</span>
            <span className="text-2xl font-black text-emerald-400 font-mono mt-1 block">
              ${wallet.totalWithdrawnCash.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* Avatar Customizer Shelf */}
      <div className="bg-[#181818] border border-neutral-800 rounded-3xl p-6 shadow-md">
        <h3 className="text-base font-bold text-white font-display mb-1 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          Choose Your Gamer Avatar
        </h3>
        <p className="text-xs text-neutral-400 mb-4">
          Select from classic Google Play Games inspired gamer avatars.
        </p>

        <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
          {AVATAR_OPTIONS.map(av => {
            const isSelected = selectedAvatar === av.emoji;
            return (
              <button
                key={av.name}
                onClick={() => {
                  setSelectedAvatar(av.emoji);
                  updateProfile(profile.gamerTag, av.emoji);
                }}
                className={`flex flex-col items-center p-3 rounded-2xl border transition-all ${
                  isSelected
                    ? 'bg-[#00875a]/20 border-[#00875a] shadow-[0_0_15px_rgba(0,135,90,0.3)] scale-105'
                    : 'bg-neutral-900 border-neutral-800 hover:border-neutral-700 hover:bg-neutral-850'
                }`}
              >
                <div className="mb-1.5">
                  <GameSprite token={av.emoji} className="w-9 h-9" />
                </div>
                <span className="text-[10px] text-neutral-400 font-semibold truncate max-w-full">
                  {av.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Career Gameplay Statistics */}
      <div className="bg-[#181818] border border-neutral-800 rounded-3xl p-6 shadow-md">
        <h3 className="text-base font-bold text-white font-display mb-4 flex items-center gap-2">
          <Award className="w-4 h-4 text-amber-400" />
          Career Gaming Stats
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-neutral-900/80 border border-neutral-800 rounded-2xl p-4 text-center">
            <span className="text-[10px] text-neutral-400 uppercase tracking-wider font-semibold block">
              Trophies Unlocked
            </span>
            <span className="text-2xl font-black text-white font-mono mt-1 block">
              {unlockedAchievementsCount} / {achievements.length}
            </span>
          </div>

          <div className="bg-neutral-900/80 border border-neutral-800 rounded-2xl p-4 text-center">
            <span className="text-[10px] text-neutral-400 uppercase tracking-wider font-semibold block">
              Games Played
            </span>
            <span className="text-2xl font-black text-white font-mono mt-1 block">
              {totalGamesPlayed}
            </span>
          </div>

          <div className="bg-neutral-900/80 border border-neutral-800 rounded-2xl p-4 text-center">
            <span className="text-[10px] text-neutral-400 uppercase tracking-wider font-semibold block">
              Time Played
            </span>
            <span className="text-2xl font-black text-[#34a853] font-mono mt-1 block">
              {formatPlayTime(profile.totalPlayTimeSeconds)}
            </span>
          </div>

          <div className="bg-neutral-900/80 border border-neutral-800 rounded-2xl p-4 text-center">
            <span className="text-[10px] text-neutral-400 uppercase tracking-wider font-semibold block">
              Gamer Rank
            </span>
            <span className="text-2xl font-black text-amber-400 font-mono mt-1 block">
              Veteran
            </span>
          </div>
        </div>
      </div>

      {/* Friends & Social Rivals Section */}
      <FriendsSection />

      {/* Offline Caching & Network Status */}
      <div className="bg-[#181818] border border-neutral-800 rounded-3xl p-6 shadow-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center border shrink-0 ${
              isOnline
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-amber-500/15 border-amber-500/30 text-amber-400'
            }`}>
              {isOnline ? <Wifi className="w-5 h-5" /> : <WifiOff className="w-5 h-5 animate-pulse" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-bold text-white font-display">Offline Cache & Connectivity</h4>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider border ${
                  isOnline
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                    : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                }`}>
                  {isOnline ? 'Online (Synced)' : 'Offline (Cached)'}
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-0.5">
                All gamer stats, {unlockedAchievementsCount} unlocked trophies, high scores, and ${wallet.cashBalance.toFixed(2)} cash balance are safely stored locally so you can play without internet.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto shrink-0">
            <div className="text-right text-[11px] text-neutral-500 font-mono hidden md:block">
              <div>Cached: <span className="text-neutral-300 font-semibold">{lastCachedTime}</span></div>
              <div className="text-[10px] text-emerald-400 flex items-center gap-1 justify-end">
                <Database className="w-3 h-3" /> Multi-Tier Cache Active
              </div>
            </div>

            <button
              onClick={toggleOfflineSimulation}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 transition-all active:scale-95 ${
                isSimulatedOffline
                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-200 hover:bg-amber-500/30'
                  : 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:text-white hover:border-neutral-700'
              }`}
              title="Toggle simulated offline mode to test cached states without disconnecting your physical network"
            >
              {isSimulatedOffline ? <Wifi className="w-3.5 h-3.5 text-amber-400" /> : <WifiOff className="w-3.5 h-3.5 text-neutral-400" />}
              <span>{isSimulatedOffline ? 'Exit Offline Sim' : 'Simulate Offline'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Accessibility & Display Theme Switcher Card */}
      <div id="theme-settings-section" className="bg-[#181818] border border-neutral-800 rounded-3xl p-6 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center border shrink-0 ${
              theme === 'light'
                ? 'bg-amber-100 border-amber-300 text-amber-900'
                : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
            }`}>
              {theme === 'light' ? <Sun className="w-5 h-5 text-amber-600" /> : <Contrast className="w-5 h-5 text-emerald-400" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-bold text-white font-display">Accessibility & Display Theme</h4>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  WCAG AAA Ready
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-0.5">
                Toggle between default dark mode and high-contrast light mode for enhanced legibility, sunlight reading, and low-vision accessibility.
              </p>
            </div>
          </div>

          <button
            id="theme-quick-toggle-btn"
            type="button"
            onClick={toggleTheme}
            className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 self-start sm:self-auto transition-all shadow-sm ${
              theme === 'light'
                ? 'bg-amber-100 hover:bg-amber-200 border-amber-300 text-amber-950'
                : 'bg-neutral-900 hover:bg-neutral-800 border-neutral-700 text-neutral-200'
            }`}
          >
            {theme === 'light' ? <Moon className="w-4 h-4 text-slate-800" /> : <Sun className="w-4 h-4 text-amber-400" />}
            <span>Switch to {theme === 'light' ? 'Default Dark' : 'High-Contrast Light'}</span>
          </button>
        </div>

        {/* Theme Options Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
          {/* Default Dark Mode Option */}
          <div
            id="theme-option-dark"
            onClick={() => setTheme('dark')}
            className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
              theme === 'dark'
                ? 'border-[#00875a] bg-[#141414] ring-2 ring-[#00875a]/30 shadow-lg'
                : 'border-neutral-800 bg-neutral-900/60 hover:border-neutral-700 opacity-70 hover:opacity-100'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-neutral-950 border border-neutral-800 flex items-center justify-center">
                  <Moon className="w-3.5 h-3.5 text-emerald-400" />
                </div>
                <span className="text-xs font-bold text-white">Default Dark Mode</span>
              </div>
              {theme === 'dark' && (
                <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/20 border border-emerald-500/40 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Active
                </span>
              )}
            </div>
            <p className="text-[11px] text-neutral-400 mb-3">
              Iconic midnight dark arcade aesthetic. Tailored for OLED screens, dim environments, and long immersive gaming sessions.
            </p>
            {/* Visual preview pill */}
            <div className="h-6 rounded-lg bg-[#0d0d0d] border border-neutral-800 flex items-center px-2 gap-1.5">
              <div className="w-2 h-2 rounded-full bg-[#00875a]" />
              <div className="w-8 h-1.5 rounded bg-neutral-700" />
              <div className="w-12 h-1.5 rounded bg-neutral-800" />
            </div>
          </div>

          {/* High-Contrast Light Mode Option */}
          <div
            id="theme-option-light"
            onClick={() => setTheme('light')}
            className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
              theme === 'light'
                ? 'border-[#00754a] bg-white ring-2 ring-[#00754a]/30 shadow-lg'
                : 'border-neutral-800 bg-neutral-900/60 hover:border-neutral-700 opacity-70 hover:opacity-100'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-amber-100 border border-amber-300 flex items-center justify-center">
                  <Sun className="w-3.5 h-3.5 text-amber-600" />
                </div>
                <span className={`text-xs font-bold ${theme === 'light' ? 'text-slate-950' : 'text-white'}`}>
                  High-Contrast Light Mode
                </span>
              </div>
              {theme === 'light' && (
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Active
                </span>
              )}
            </div>
            <p className={`text-[11px] mb-3 ${theme === 'light' ? 'text-slate-600' : 'text-neutral-400'}`}>
              High-contrast light surfaces with deep black text, strengthened borders, and high-visibility focus indicators meeting WCAG AAA guidelines.
            </p>
            {/* Visual preview pill */}
            <div className="h-6 rounded-lg bg-slate-100 border border-slate-300 flex items-center px-2 gap-1.5">
              <div className="w-2 h-2 rounded-full bg-[#00754a]" />
              <div className="w-8 h-1.5 rounded bg-slate-900" />
              <div className="w-12 h-1.5 rounded bg-slate-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Google Drive Cloud Backup & Save Sync Section */}
      <div
        id="profile-google-drive-card"
        className={`rounded-3xl p-6 border shadow-md transition-colors ${
          theme === 'light' ? 'bg-white border-slate-300' : 'bg-[#181818] border-neutral-800'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white shadow-sm border border-slate-200 flex items-center justify-center p-2 shrink-0">
              <svg viewBox="0 0 87.3 78" className="w-7 h-7">
                <path d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8h-27.5c0 1.55.4 3.1 1.2 4.5z" fill="#0066da"/>
                <path d="m43.65 25-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44c-.8 1.4-1.2 2.95-1.2 4.5h27.5z" fill="#00ac47"/>
                <path d="m73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5h-27.5l5.85 10.15z" fill="#ea4335"/>
                <path d="m43.65 25 13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2h-18.5c-1.6 0-3.15.45-4.5 1.2z" fill="#00832d"/>
                <path d="m59.8 53h-32.3l-13.75 23.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z" fill="#2684fc"/>
                <path d="m73.4 26.5-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8 16.15 28h27.45c0-1.55-.4-3.1-1.2-4.5z" fill="#ffba00"/>
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className={`text-sm font-bold font-display ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>
                  Google Drive Cloud Save
                </h4>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-500/30">
                  Google Workspace
                </span>
              </div>
              <p className={`text-xs mt-0.5 max-w-xl ${theme === 'light' ? 'text-slate-600' : 'text-neutral-400'}`}>
                Preserve your full game state, unlocked trophies, cash wallet, and custom games in your personal Google Drive storage with your permission.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
            <button
              id="profile-open-drive-btn"
              type="button"
              onClick={() => setActiveTab('drive')}
              className="px-4 py-2 rounded-xl bg-[#00875a] hover:bg-[#00754a] text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-all"
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>Open Google Drive</span>
            </button>
          </div>
        </div>
      </div>

      {/* Legal & Intellectual Property Protection */}
      <div
        id="profile-legal-ip-card"
        className={`rounded-3xl p-6 border shadow-md transition-colors ${
          theme === 'light' ? 'bg-white border-slate-300' : 'bg-[#181818] border-neutral-800'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-800/60">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#00875a]/15 border border-[#00875a]/30 text-[#34a853] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h4 className={`text-sm font-bold font-display ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>
                  Copyright, Terms &amp; Trademark Protection
                </h4>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#00875a]/15 text-[#34a853] border border-[#00875a]/30">
                  Protected IP
                </span>
              </div>
              <p className={`text-xs mt-0.5 ${theme === 'light' ? 'text-slate-600' : 'text-neutral-400'}`}>
                Copyright © 2026 Sone AI™. All Rights Reserved. Sone Plays™ is operated by Sone AI™. Protected trademarks: Sone AI™, Sone Plays™, Sone Plays Gamer Pass™, and Sone Plays Studio™.
              </p>
            </div>
          </div>

          <div className={`flex items-center gap-1.5 text-[11px] shrink-0 ${theme === 'light' ? 'text-slate-600' : 'text-neutral-400'}`}>
            <Mail className="w-3.5 h-3.5 text-[#34a853]" />
            <span>adebajoadeolu@gmail.com</span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            id="profile-legal-copyright-btn"
            type="button"
            onClick={() => openLegalModal('copyright')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-colors ${
              theme === 'light'
                ? 'bg-slate-50 hover:bg-slate-100 border-slate-300 text-slate-800'
                : 'bg-neutral-900 hover:bg-neutral-800 border-neutral-800 text-neutral-200'
            }`}
          >
            <Copyright className="w-3.5 h-3.5 text-[#34a853]" />
            <span>View Copyright Notice</span>
          </button>

          <button
            id="profile-legal-terms-btn"
            type="button"
            onClick={() => openLegalModal('terms')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-colors ${
              theme === 'light'
                ? 'bg-slate-50 hover:bg-slate-100 border-slate-300 text-slate-800'
                : 'bg-neutral-900 hover:bg-neutral-800 border-neutral-800 text-neutral-200'
            }`}
          >
            <Scale className="w-3.5 h-3.5 text-[#34a853]" />
            <span>View Terms of Use</span>
          </button>

          <button
            id="profile-legal-trademark-btn"
            type="button"
            onClick={() => openLegalModal('trademark')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-colors ${
              theme === 'light'
                ? 'bg-slate-50 hover:bg-slate-100 border-slate-300 text-slate-800'
                : 'bg-neutral-900 hover:bg-neutral-800 border-neutral-800 text-neutral-200'
            }`}
          >
            <BadgeCheck className="w-3.5 h-3.5 text-[#34a853]" />
            <span>View Trademark Guidelines</span>
          </button>

          <button
            id="profile-legal-privacy-btn"
            type="button"
            onClick={() => openLegalModal('privacy')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-colors ${
              theme === 'light'
                ? 'bg-slate-50 hover:bg-slate-100 border-slate-300 text-slate-800'
                : 'bg-neutral-900 hover:bg-neutral-800 border-neutral-800 text-neutral-200'
            }`}
          >
            <EyeOff className="w-3.5 h-3.5 text-[#34a853]" />
            <span>Privacy Policy</span>
          </button>

          <button
            id="profile-legal-eula-btn"
            type="button"
            onClick={() => openLegalModal('eula')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-colors ${
              theme === 'light'
                ? 'bg-slate-50 hover:bg-slate-100 border-slate-300 text-slate-800'
                : 'bg-neutral-900 hover:bg-neutral-800 border-neutral-800 text-neutral-200'
            }`}
          >
            <FileCheck2 className="w-3.5 h-3.5 text-[#34a853]" />
            <span>EULA</span>
          </button>

          <button
            id="profile-legal-security-btn"
            type="button"
            onClick={() => openLegalModal('security')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-colors ${
              theme === 'light'
                ? 'bg-slate-50 hover:bg-slate-100 border-slate-300 text-slate-800'
                : 'bg-neutral-900 hover:bg-neutral-800 border-neutral-800 text-neutral-200'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 text-[#34a853]" />
            <span>Security &amp; Protection Docs</span>
          </button>
        </div>
      </div>

      {/* Preferences & Reset */}
      <div className="bg-[#181818] border border-neutral-800 rounded-3xl p-6 shadow-md flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h4 className="text-sm font-bold text-white font-display">Audio & System Settings</h4>
          <p className="text-xs text-neutral-400">Synthesized retro 8-bit sound effects and fanfare</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={toggleSound}
            className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 transition-colors ${
              soundEnabled
                ? 'bg-neutral-900 border-emerald-800 text-emerald-300'
                : 'bg-neutral-900 border-neutral-800 text-neutral-400'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-[#34a853]" /> : <VolumeX className="w-4 h-4 text-red-400" />}
            <span>Sound Effects: {soundEnabled ? 'Enabled' : 'Muted'}</span>
          </button>

          {showConfirmReset ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  resetAllProgress();
                  setShowConfirmReset(false);
                }}
                className="px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold"
              >
                Confirm Reset
              </button>
              <button
                onClick={() => setShowConfirmReset(false)}
                className="px-3 py-2 bg-neutral-800 text-neutral-300 rounded-xl text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowConfirmReset(true)}
              className="px-3 py-2 bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-red-400 border border-neutral-800 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Stats
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
