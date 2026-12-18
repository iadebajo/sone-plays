import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react';
import confetti from 'canvas-confetti';
import {
  GamerProfile,
  GameStats,
  Achievement,
  GameItem,
  ToastNotification,
  UserWallet,
  CashRewardTransaction,
  WithdrawalRequest,
  PayoutMethod,
  NavigationTab,
  Friend,
  GameInvite,
  UserAccount,
  ThemeMode,
  GameComment,
  FollowRelation,
  ExistingPlayer,
  AppNotification,
  NotificationCategory,
} from '../types';
import { INITIAL_ACHIEVEMENTS, GAMES_CATALOG, INITIAL_LEADERBOARDS } from '../data/games';
import { DEFAULT_CUSTOM_GAMES } from '../data/customGames';
import { INITIAL_FRIENDS, SUGGESTED_FRIENDS } from '../data/friends';
import { INITIAL_FOLLOW_RELATIONS, INITIAL_GAME_COMMENTS, KNOWN_CREATORS } from '../data/social';
import { soundManager } from '../utils/audio';
import {
  sqlSyncProfile,
  sqlSyncSavedAccount,
  sqlDeleteSavedAccount,
  sqlRecordScore,
  sqlRecordTransaction,
  sqlRecordWithdrawal,
  sqlPostComment,
  sqlPostCommentReply,
  sqlDeleteComment,
  sqlToggleFollow,
  sqlSaveCustomGame,
  sqlDeleteCustomGame,
} from '../services/sqlSyncService';

export interface ScoreRewardResult {
  isNewHigh: boolean;
  xpEarned: number;
  cashEarned: number;
  coinsEarned: number;
}

interface GameContextType {
  profile: GamerProfile;
  stats: GameStats;
  achievements: Achievement[];
  wallet: UserWallet;
  transactions: CashRewardTransaction[];
  withdrawals: WithdrawalRequest[];
  friends: Friend[];
  invites: GameInvite[];
  compareFriend: Friend | null;
  inviteModalGame: GameItem | null;
  isInviteModalOpen: boolean;
  activeGame: GameItem | null;
  viewingGame: GameItem | null;
  viewingGameFocusSection: 'overview' | 'comments';
  activeTab: NavigationTab;
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  soundEnabled: boolean;
  searchQuery: string;
  toasts: ToastNotification[];
  newLevelUnlocked: number | null;
  isOnline: boolean;
  isCached: boolean;
  lastCachedTime: string;
  isSimulatedOffline: boolean;
  toggleOfflineSimulation: () => void;
  setActiveTab: (tab: NavigationTab) => void;
  setSearchQuery: (query: string) => void;
  launchGame: (game: GameItem) => void;
  closeGame: () => void;
  viewGameDetails: (game: GameItem | null, initialSection?: 'overview' | 'comments') => void;
  recordScore: (gameId: string, score: number) => ScoreRewardResult;
  unlockAchievement: (achievementId: string) => void;
  addXP: (amount: number, reason?: string) => void;
  addCashReward: (amount: number, coins: number, description: string, type: CashRewardTransaction['type']) => void;
  convertCoinsToCash: (coinsAmount: number) => { success: boolean; cashAdded: number; message: string };
  requestCashout: (amount: number, payoutMethod: PayoutMethod, recipientAccount: string) => { success: boolean; referenceCode?: string; message: string };
  claimDailyStreakReward: () => { success: boolean; cash: number; coins: number; message: string };
  spinDailyWheel: () => { cash: number; coins: number; label: string };
  updateProfile: (tag: string, avatar: string) => void;
  toggleSound: () => void;
  addToast: (toast: Omit<ToastNotification, 'id'>) => void;
  dismissToast: (id: string) => void;
  closeLevelUpModal: () => void;
  resetAllProgress: () => void;
  sendGameInvite: (friendId: string, gameId: string) => void;
  acceptGameInvite: (inviteId: string) => void;
  declineGameInvite: (inviteId: string) => void;
  addFriend: (gamerTag: string) => { success: boolean; message: string };
  removeFriend: (friendId: string) => void;
  openCompareModal: (friend: Friend) => void;
  closeCompareModal: () => void;
  openInviteModal: (game?: GameItem) => void;
  closeInviteModal: () => void;
  getXPProgress: () => { currentLevelXP: number; nextLevelXPRequired: number; percentage: number };
  currentUser: UserAccount | null;
  savedAccounts: UserAccount[];
  isAuthModalOpen: boolean;
  authModalTab: 'login' | 'signup';
  openAuthModal: (tab?: 'login' | 'signup') => void;
  closeAuthModal: () => void;
  login: (emailOrTag: string, password?: string) => { success: boolean; message?: string };
  signup: (data: { email: string; gamerTag: string; password?: string; avatar: string }) => { success: boolean; message?: string };
  loginWithGoogle: () => { success: boolean; message?: string };
  loginAsGuest: () => void;
  logout: () => void;
  switchAccount: (accountId: string) => { success: boolean; message?: string };
  saveCurrentAccountSnapshot: () => { success: boolean; message: string };
  deleteSavedAccount: (accountId: string) => { success: boolean; message: string };
  importSyncedAccounts: (
    incomingAccounts: UserAccount[],
    switchToFirst?: boolean
  ) => { importedCount: number; updatedCount: number };
  getSanitizedAccountsForSync: (accountId?: string | 'all') => UserAccount[];
  customGames: GameItem[];
  allGames: GameItem[];
  createCustomGame: (gameData: GameItem) => GameItem;
  updateCustomGame: (id: string, gameData: Partial<GameItem>) => void;
  deleteCustomGame: (id: string) => void;
  isCreateGameModalOpen: boolean;
  editingGame: GameItem | null;
  createModalInitialStep: 'ai' | 'template' | 'identity' | 'mechanics' | 'playtest';
  createModalInitialPrompt: string;
  openCreateGameModal: (
    gameToEditOrStep?: GameItem | 'ai' | 'template' | 'identity' | 'mechanics' | 'playtest',
    initialStepOrPrompt?: 'ai' | 'template' | 'identity' | 'mechanics' | 'playtest' | string,
    initialPrompt?: string
  ) => void;
  closeCreateGameModal: () => void;
  getMasterSnapshot: () => MasterCacheSnapshot & { customGames: GameItem[] };
  restoreFromSnapshot: (snapshot: Partial<MasterCacheSnapshot & { customGames?: GameItem[] }>) => boolean;
  followRelations: FollowRelation[];
  existingPlayers: ExistingPlayer[];
  isFollowingPlayer: (gamerTag: string) => boolean;
  toggleFollowPlayer: (gamerTag: string) => void;
  getPlayerFollowerCount: (gamerTag: string) => number;
  getPlayerFollowingCount: (gamerTag: string) => number;
  gameComments: GameComment[];
  getCommentsForGame: (gameId: string) => GameComment[];
  addGameComment: (gameId: string, text: string, rating?: number) => { success: boolean; message?: string };
  replyToGameComment: (commentId: string, text: string) => { success: boolean; message?: string };
  toggleLikeGameComment: (commentId: string) => void;
  deleteGameComment: (commentId: string) => void;
  notifications: AppNotification[];
  unreadNotificationsCount: number;
  isNotificationBarVisible: boolean;
  setNotificationBarVisible: (visible: boolean) => void;
  toggleNotificationBar: () => void;
  addNotification: (notif: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  dismissNotification: (id: string) => void;
  clearAllNotifications: () => void;
}

export interface MasterCacheSnapshot {
  version: string;
  timestamp: number;
  profile: GamerProfile;
  stats: GameStats;
  achievements: Achievement[];
  wallet: UserWallet;
  transactions: CashRewardTransaction[];
  withdrawals: WithdrawalRequest[];
  friends: Friend[];
  followRelations?: FollowRelation[];
  gameComments?: GameComment[];
  notifications?: AppNotification[];
}

const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-welcome-1',
    category: 'reward',
    title: 'Daily Lucky Cash Wheel Ready',
    message: 'Spin the Lucky Wheel in Rewards & Cash for a chance at up to $5.00 USD.',
    createdAt: 'Just now',
    read: false,
    actionLabel: 'Spin Wheel',
    targetTab: 'rewards',
  },
  {
    id: 'notif-mission-2',
    category: 'mission',
    title: 'Sync Daily Gaming Missions',
    message: 'Connect Google Tasks on the Home tab to track daily goals and bonus XP.',
    createdAt: '5m ago',
    read: false,
    actionLabel: 'View Missions',
    targetTab: 'home',
  },
  {
    id: 'notif-social-3',
    category: 'social',
    title: 'RetroArcadeQueen commented on Sone Snake 3D',
    message: 'Join the comment thread or follow existing players across the leaderboard.',
    createdAt: '18m ago',
    read: false,
    actionLabel: 'View Comment',
    gameId: 'sone-snake',
    focusSection: 'comments',
  },
  {
    id: 'notif-system-4',
    category: 'system',
    title: 'Sone Plays™ by Sone AI™',
    message: 'All 3D WebGL instant games, achievements, and Google Drive saves are active.',
    createdAt: '1h ago',
    read: true,
    actionLabel: 'Browse 3D Games',
    targetTab: 'playstore',
  },
];

const STORAGE_KEY = 'sone_plays_storage_v1';
const SNAPSHOT_KEY = `${STORAGE_KEY}_master_snapshot`;

// Multi-tier storage fallback: checks localStorage, then sessionStorage
export function safeGetStorage(key: string): string | null {
  try {
    const val = localStorage.getItem(key);
    if (val !== null) return val;
  } catch {
    // localStorage may be blocked or restricted
  }
  try {
    const val = sessionStorage.getItem(key);
    if (val !== null) return val;
  } catch {
    // sessionStorage fallback
  }
  return null;
}

export function safeSetStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // localStorage quota or access error
  }
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // sessionStorage fallback
  }
}

export function safeRemoveStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {}
  try {
    sessionStorage.removeItem(key);
  } catch {}
}

function readMasterSnapshotFromStorage(): MasterCacheSnapshot | null {
  const raw = safeGetStorage(SNAPSHOT_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

// Calculate required cumulative XP to reach level L
export function getXPForLevel(level: number): number {
  if (level <= 1) return 0;
  let total = 0;
  for (let i = 1; i < level; i++) {
    total += 500 + i * 500;
  }
  return total;
}

export function calculateLevelFromXP(xp: number): number {
  let lvl = 1;
  while (getXPForLevel(lvl + 1) <= xp) {
    lvl++;
  }
  return lvl;
}

export const DEFAULT_ACCOUNTS: UserAccount[] = [
  {
    id: 'usr_player_one',
    email: 'playerone@gmail.com',
    gamerTag: 'SonePlayerOne',
    avatar: 'controller',
    isGuest: false,
    provider: 'google',
    createdAt: '2026-09-15T12:00:00.000Z',
    lastLoginAt: '2026-09-19T10:00:00.000Z',
    password: 'password123',
  },
  {
    id: 'usr_retro_queen',
    email: 'retroqueen@gmail.com',
    gamerTag: 'RetroArcadeQueen',
    avatar: 'alien',
    isGuest: false,
    provider: 'local',
    createdAt: '2026-09-16T14:30:00.000Z',
    lastLoginAt: '2026-09-18T18:00:00.000Z',
    password: 'password123',
  },
];

const DEFAULT_PROFILE: GamerProfile = {
  id: 'usr_player_one',
  email: 'playerone@gmail.com',
  isLoggedIn: true,
  isGuest: false,
  gamerTag: 'SonePlayerOne',
  avatar: 'controller',
  title: 'Novice Gamer',
  xp: 1250,
  level: 2,
  joinedDate: 'Sep 15, 2026',
  totalPlayTimeSeconds: 180,
  gamesPlayedCount: 3,
};

const DEFAULT_WALLET: UserWallet = {
  cashBalance: 6.45,
  coinsBalance: 1250,
  totalEarnedCash: 16.45,
  totalWithdrawnCash: 10.00,
  dailyStreak: 3,
  lastDailySpinDate: '',
  lastStreakClaimDate: '',
};

function formatCurrentTimestamp(): string {
  const now = new Date();
  return now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ', ' + now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
}

const DEFAULT_TRANSACTIONS: CashRewardTransaction[] = [
  {
    id: 'tx-init-1',
    amount: 1.00,
    coins: 200,
    type: 'signup_bonus',
    description: 'Welcome Sign-up Bonus',
    timestamp: 'Sep 17, 2026, 02:30 PM',
    createdAt: '2026-09-17T14:30:00.000Z',
    status: 'completed',
  },
  {
    id: 'tx-init-2',
    amount: 0.35,
    coins: 75,
    type: 'gameplay',
    description: 'Match Reward: Sone Snake',
    timestamp: 'Sep 18, 2026, 10:15 AM',
    createdAt: '2026-09-18T10:15:00.000Z',
    gameTitle: 'Sone Snake',
    status: 'completed',
  },
  {
    id: 'tx-init-3',
    amount: 0.50,
    coins: 150,
    type: 'highscore',
    description: 'Personal Record Bounty: Orbit Pulse',
    timestamp: 'Sep 18, 2026, 03:45 PM',
    createdAt: '2026-09-18T15:45:00.000Z',
    gameTitle: 'Orbit Pulse',
    status: 'completed',
  },
  {
    id: 'tx-init-4',
    amount: -10.00,
    coins: 0,
    type: 'withdrawal',
    description: 'Cashout to Google Play Balance',
    timestamp: 'Sep 18, 2026, 06:00 PM',
    createdAt: '2026-09-18T18:00:00.000Z',
    payoutMethod: 'google_play',
    recipientAccount: 'playerone@gmail.com',
    referenceCode: 'SP-PLAY-948271',
    status: 'completed',
  },
  {
    id: 'tx-init-5',
    amount: 0.60,
    coins: 120,
    type: 'daily_quest',
    description: 'Daily Gaming Streak Day 3',
    timestamp: 'Sep 19, 2026, 09:20 AM',
    createdAt: '2026-09-19T09:20:00.000Z',
    status: 'completed',
  },
];

const DEFAULT_WITHDRAWALS: WithdrawalRequest[] = [
  {
    id: 'wdr-1',
    amount: 10.00,
    payoutMethod: 'google_play',
    recipientAccount: 'playerone@gmail.com',
    status: 'completed',
    referenceCode: 'SP-PLAY-948271',
    createdAt: 'Yesterday',
  },
];

const DEFAULT_STATS: GameStats = {
  'sone-snake': { highScore: 12, timesPlayed: 2, lastPlayed: 'Today', cashEarned: 1.15 },
  'orbit-tap': { highScore: 15, timesPlayed: 1, lastPlayed: 'Today', cashEarned: 0.85 },
};

const GameContext = createContext<GameContextType | undefined>(undefined);

export const GameProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const initialSnapshot = readMasterSnapshotFromStorage();

  const [profile, setProfile] = useState<GamerProfile>(() => {
    try {
      const saved = safeGetStorage(`${STORAGE_KEY}_profile`);
      if (saved) return JSON.parse(saved);
      if (initialSnapshot?.profile) return initialSnapshot.profile;
    } catch {
      // Fallback
    }
    return DEFAULT_PROFILE;
  });

  const [savedAccounts, setSavedAccounts] = useState<UserAccount[]>(() => {
    try {
      const saved = safeGetStorage(`${STORAGE_KEY}_accounts`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return DEFAULT_ACCOUNTS;
  });

  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    try {
      const saved = safeGetStorage(`${STORAGE_KEY}_current_user`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return DEFAULT_ACCOUNTS[0];
  });

  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'signup'>('login');

  const [customGames, setCustomGames] = useState<GameItem[]>(() => {
    try {
      const saved = safeGetStorage(`${STORAGE_KEY}_custom_games`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return DEFAULT_CUSTOM_GAMES;
  });

  const [isCreateGameModalOpen, setIsCreateGameModalOpen] = useState<boolean>(false);
  const [editingGame, setEditingGame] = useState<GameItem | null>(null);
  const [createModalInitialStep, setCreateModalInitialStep] = useState<'ai' | 'template' | 'identity' | 'mechanics' | 'playtest'>('ai');
  const [createModalInitialPrompt, setCreateModalInitialPrompt] = useState<string>('');

  const [stats, setStats] = useState<GameStats>(() => {
    try {
      const saved = safeGetStorage(`${STORAGE_KEY}_stats`);
      if (saved) return JSON.parse(saved);
      if (initialSnapshot?.stats) return initialSnapshot.stats;
    } catch {
      // Fallback
    }
    return DEFAULT_STATS;
  });

  const [wallet, setWallet] = useState<UserWallet>(() => {
    try {
      const saved = safeGetStorage(`${STORAGE_KEY}_wallet`);
      if (saved) return JSON.parse(saved);
      if (initialSnapshot?.wallet) return initialSnapshot.wallet;
    } catch {
      // Fallback
    }
    return DEFAULT_WALLET;
  });

  const [transactions, setTransactions] = useState<CashRewardTransaction[]>(() => {
    try {
      const saved = safeGetStorage(`${STORAGE_KEY}_transactions`);
      if (saved) return JSON.parse(saved);
      if (initialSnapshot?.transactions) return initialSnapshot.transactions;
    } catch {
      // Fallback
    }
    return DEFAULT_TRANSACTIONS;
  });

  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>(() => {
    try {
      const saved = safeGetStorage(`${STORAGE_KEY}_withdrawals`);
      if (saved) return JSON.parse(saved);
      if (initialSnapshot?.withdrawals) return initialSnapshot.withdrawals;
    } catch {
      // Fallback
    }
    return DEFAULT_WITHDRAWALS;
  });

  const [achievements, setAchievements] = useState<Achievement[]>(() => {
    try {
      const saved = safeGetStorage(`${STORAGE_KEY}_achievements`);
      const parsed: Achievement[] = saved ? JSON.parse(saved) : (initialSnapshot?.achievements || []);
      if (parsed && parsed.length > 0) {
        return INITIAL_ACHIEVEMENTS.map(initial => {
          const match = parsed.find(p => p.id === initial.id);
          return match ? { ...initial, ...match } : initial;
        });
      }
    } catch {
      // Fallback
    }
    return INITIAL_ACHIEVEMENTS.map(ach => {
      if (ach.id === 'snake-first-bite' || ach.id === 'orbit-first-flip') {
        return { ...ach, unlocked: true, unlockedAt: 'Recently' };
      }
      return ach;
    });
  });

  const [activeGame, setActiveGame] = useState<GameItem | null>(null);
  const [viewingGame, setViewingGame] = useState<GameItem | null>(null);
  const [viewingGameFocusSection, setViewingGameFocusSection] = useState<'overview' | 'comments'>('overview');
  const [activeTab, setActiveTab] = useState<NavigationTab>('home');
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const saved = safeGetStorage(`${STORAGE_KEY}_theme`);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {}
    return 'dark';
  });

  useEffect(() => {
    try {
      safeSetStorage(`${STORAGE_KEY}_theme`, theme);
    } catch {}
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      if (theme === 'light') {
        root.classList.add('theme-light');
        root.classList.remove('theme-dark');
        root.setAttribute('data-theme', 'light');
      } else {
        root.classList.remove('theme-light');
        root.classList.add('theme-dark');
        root.setAttribute('data-theme', 'dark');
      }
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setThemeState(prev => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      soundManager.playClick();
      return next;
    });
  }, []);

  const setTheme = useCallback((newTheme: ThemeMode) => {
    setThemeState(newTheme);
    soundManager.playClick();
  }, []);

  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => !soundManager.isMuted());
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [newLevelUnlocked, setNewLevelUnlocked] = useState<number | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    try {
      const saved = safeGetStorage(`${STORAGE_KEY}_notifications`);
      if (saved) return JSON.parse(saved);
      if (initialSnapshot?.notifications) return initialSnapshot.notifications;
    } catch {}
    return INITIAL_NOTIFICATIONS;
  });
  const [isNotificationBarVisible, setIsNotificationBarVisible] = useState<boolean>(() => {
    try {
      const saved = safeGetStorage(`${STORAGE_KEY}_notif_bar_visible`);
      if (saved !== null) return saved === 'true';
    } catch {}
    return true;
  });

  const [friends, setFriends] = useState<Friend[]>(() => {
    try {
      const saved = safeGetStorage(`${STORAGE_KEY}_friends`);
      if (saved) return JSON.parse(saved);
      if (initialSnapshot?.friends) return initialSnapshot.friends;
    } catch {}
    return INITIAL_FRIENDS;
  });

  const [invites, setInvites] = useState<GameInvite[]>([]);
  const [compareFriend, setCompareFriend] = useState<Friend | null>(null);
  const [inviteModalGame, setInviteModalGame] = useState<GameItem | null>(null);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState<boolean>(false);

  const [followRelations, setFollowRelations] = useState<FollowRelation[]>(() => {
    try {
      const saved = safeGetStorage(`${STORAGE_KEY}_follows`);
      if (saved) return JSON.parse(saved);
      if (initialSnapshot?.followRelations) return initialSnapshot.followRelations;
    } catch {}
    return INITIAL_FOLLOW_RELATIONS;
  });

  const [gameComments, setGameComments] = useState<GameComment[]>(() => {
    try {
      const saved = safeGetStorage(`${STORAGE_KEY}_comments`);
      if (saved) return JSON.parse(saved);
      if (initialSnapshot?.gameComments) return initialSnapshot.gameComments;
    } catch {}
    return INITIAL_GAME_COMMENTS;
  });

  // Network and cached status handling
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    if (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') {
      return navigator.onLine;
    }
    return true;
  });
  const [isCached, setIsCached] = useState<boolean>(true);
  const [isSimulatedOffline, setIsSimulatedOffline] = useState<boolean>(false);
  const [lastCachedTime, setLastCachedTime] = useState<string>(() => {
    const ts = safeGetStorage(`${STORAGE_KEY}_last_cached_timestamp`);
    if (ts) {
      try {
        const d = new Date(parseInt(ts, 10));
        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      } catch {
        return 'Just now';
      }
    }
    return 'Just now';
  });

  // Master Cache Synchronization: Save all entities and a complete master snapshot
  useEffect(() => {
    const now = Date.now();
    try {
      safeSetStorage(`${STORAGE_KEY}_profile`, JSON.stringify(profile));
      safeSetStorage(`${STORAGE_KEY}_stats`, JSON.stringify(stats));
      safeSetStorage(`${STORAGE_KEY}_achievements`, JSON.stringify(achievements));
      safeSetStorage(`${STORAGE_KEY}_wallet`, JSON.stringify(wallet));
      safeSetStorage(`${STORAGE_KEY}_transactions`, JSON.stringify(transactions));
      safeSetStorage(`${STORAGE_KEY}_withdrawals`, JSON.stringify(withdrawals));
      safeSetStorage(`${STORAGE_KEY}_friends`, JSON.stringify(friends));
      safeSetStorage(`${STORAGE_KEY}_follows`, JSON.stringify(followRelations));
      safeSetStorage(`${STORAGE_KEY}_comments`, JSON.stringify(gameComments));
      safeSetStorage(`${STORAGE_KEY}_notifications`, JSON.stringify(notifications));
      safeSetStorage(`${STORAGE_KEY}_notif_bar_visible`, String(isNotificationBarVisible));
      safeSetStorage(`${STORAGE_KEY}_last_cached_timestamp`, now.toString());

      const snapshot: MasterCacheSnapshot = {
        version: '1.4',
        timestamp: now,
        profile,
        stats,
        achievements,
        wallet,
        transactions,
        withdrawals,
        friends,
        followRelations,
        gameComments,
        notifications,
      };
      safeSetStorage(SNAPSHOT_KEY, JSON.stringify(snapshot));
      setIsCached(true);
      const timeStr = new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setLastCachedTime(timeStr);
    } catch {
      // Gracefully handle storage errors
    }
  }, [profile, stats, achievements, wallet, transactions, withdrawals, friends, followRelations, gameComments, notifications, isNotificationBarVisible]);

  // Persist accounts list
  useEffect(() => {
    try {
      safeSetStorage(`${STORAGE_KEY}_accounts`, JSON.stringify(savedAccounts));
    } catch {}
  }, [savedAccounts]);

  // Persist active logged-in user
  useEffect(() => {
    try {
      if (currentUser) {
        safeSetStorage(`${STORAGE_KEY}_current_user`, JSON.stringify(currentUser));
      } else {
        safeRemoveStorage(`${STORAGE_KEY}_current_user`);
      }
    } catch {}
  }, [currentUser]);

  const addNotification = useCallback((notif: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => {
    const id = `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const created: AppNotification = {
      ...notif,
      id,
      createdAt: timestamp,
      read: false,
    };
    setNotifications(prev => [created, ...prev.slice(0, 39)]);
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications(prev => prev.map(n => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, []);

  const dismissNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const setNotificationBarVisible = useCallback((visible: boolean) => {
    setIsNotificationBarVisible(visible);
  }, []);

  const toggleNotificationBar = useCallback(() => {
    soundManager.playClick();
    setIsNotificationBarVisible(prev => !prev);
  }, []);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter(n => !n.read).length,
    [notifications]
  );

  const addToast = useCallback((toast: Omit<ToastNotification, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
    const newToast: ToastNotification = { ...toast, id };
    setToasts(prev => [newToast, ...prev.slice(0, 3)]);

    // Mirror activity events into the persistent Notification Bar & Inbox
    const categoryMap: Record<ToastNotification['type'], NotificationCategory> = {
      cash_reward: 'reward',
      achievement: 'achievement',
      level_up: 'achievement',
      social_invite: 'social',
      quest: 'mission',
    };
    const targetMap: Partial<Record<ToastNotification['type'], NavigationTab>> = {
      cash_reward: 'rewards',
      achievement: 'achievements',
      level_up: 'profile',
      social_invite: 'profile',
    };
    addNotification({
      category: categoryMap[toast.type] || 'system',
      title: toast.title,
      message: toast.subtitle,
      targetTab: targetMap[toast.type],
      actionLabel:
        toast.type === 'cash_reward'
          ? 'Open Rewards'
          : toast.type === 'achievement'
          ? 'View Trophies'
          : toast.type === 'social_invite'
          ? 'View Players'
          : undefined,
      cash: toast.cash,
      coins: toast.coins,
      xp: toast.xp,
    });

    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  }, [addNotification]);

  // Listen to network online and offline events
  useEffect(() => {
    const handleOnline = () => {
      if (!isSimulatedOffline) {
        setIsOnline(true);
        addToast({
          type: 'quest',
          title: 'Connection Restored',
          subtitle: 'Back online! Progress, scores, and trophies are fully synced.',
        });
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
      addToast({
        type: 'quest',
        title: 'Offline Mode Active',
        subtitle: 'Viewing cached progress & achievements. All games remain fully playable offline!',
      });
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [addToast, isSimulatedOffline]);

  // Offline Simulation toggle for manual testing and verification
  const toggleOfflineSimulation = useCallback(() => {
    setIsSimulatedOffline(prev => {
      const next = !prev;
      if (next) {
        setIsOnline(false);
        addToast({
          type: 'quest',
          title: 'Simulating Offline Mode',
          subtitle: 'Disconnected from network. Viewing cached progress & achievements.',
        });
      } else {
        const realOnline = typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean' ? navigator.onLine : true;
        setIsOnline(realOnline);
        addToast({
          type: 'quest',
          title: 'Offline Simulation Ended',
          subtitle: realOnline ? 'Reconnected to network.' : 'Still physically offline.',
        });
      }
      return next;
    });
  }, [addToast]);

  const dismissToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const triggerConfetti = useCallback((customColors?: string[]) => {
    try {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.15, x: 0.5 },
        colors: customColors || ['#00875a', '#34a853', '#fbbc04', '#4285f4', '#ea4335'],
      });
    } catch {
      // confetti fallback
    }
  }, []);

  // Play-to-Earn Cash Reward function
  const addCashReward = useCallback((
    amount: number,
    coins: number,
    description: string,
    type: CashRewardTransaction['type']
  ) => {
    const cleanAmount = Math.round(amount * 100) / 100;
    if (cleanAmount <= 0 && coins <= 0) return;

    setWallet(prev => ({
      ...prev,
      cashBalance: Math.round((prev.cashBalance + cleanAmount) * 100) / 100,
      coinsBalance: prev.coinsBalance + coins,
      totalEarnedCash: Math.round((prev.totalEarnedCash + cleanAmount) * 100) / 100,
    }));

    const newTx: CashRewardTransaction = {
      id: `tx-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      amount: cleanAmount,
      coins,
      type,
      description,
      timestamp: formatCurrentTimestamp(),
      createdAt: new Date().toISOString(),
      status: 'completed',
    };

    setTransactions(prev => [newTx, ...prev.slice(0, 49)]);

    void sqlRecordTransaction(newTx);
    void sqlSyncProfile(profile, {
      ...wallet,
      cashBalance: Math.round((wallet.cashBalance + cleanAmount) * 100) / 100,
      coinsBalance: wallet.coinsBalance + coins,
      totalEarnedCash: Math.round((wallet.totalEarnedCash + cleanAmount) * 100) / 100,
    });

    soundManager.playCashChime();
    triggerConfetti(['#10b981', '#34d399', '#fbbf24', '#ffffff']);

    addToast({
      type: 'cash_reward',
      title: `+$${cleanAmount.toFixed(2)} Cash Won!`,
      subtitle: `${description} (+${coins} Coins)`,
      cash: cleanAmount,
      coins,
    });
  }, [addToast, triggerConfetti, profile, wallet]);

  const addXP = useCallback((amount: number, reason?: string) => {
    setProfile(prev => {
      const newXP = prev.xp + amount;
      const currentLevel = prev.level;
      const calculatedLevel = calculateLevelFromXP(newXP);

      if (calculatedLevel > currentLevel) {
        soundManager.playLevelUp();
        setNewLevelUnlocked(calculatedLevel);
        triggerConfetti();
        addToast({
          type: 'level_up',
          title: `Gamer Level Up!`,
          subtitle: `Reached Level ${calculatedLevel}! +${amount} XP ${reason ? `(${reason})` : ''}`,
          xp: amount,
        });
      }

      return {
        ...prev,
        xp: newXP,
        level: calculatedLevel,
      };
    });
  }, [addToast, triggerConfetti]);

  const unlockAchievement = useCallback((achievementId: string) => {
    setAchievements(prev => {
      const itemIndex = prev.findIndex(a => a.id === achievementId);
      if (itemIndex === -1 || prev[itemIndex].unlocked) {
        return prev;
      }

      const achievement = prev[itemIndex];
      const updated = [...prev];
      updated[itemIndex] = {
        ...achievement,
        unlocked: true,
        unlockedAt: 'Just now',
      };

      // Sound and toast
      soundManager.playAchievement();
      triggerConfetti();

      const cashBonus = achievement.cashBonus || 0.25;
      const coinsBonus = achievement.coinsBonus || 75;

      addToast({
        type: 'achievement',
        title: `Achievement: ${achievement.title}`,
        subtitle: `Earned +$${cashBonus.toFixed(2)} Cash & +${coinsBonus} Coins!`,
        xp: achievement.xp,
        cash: cashBonus,
        coins: coinsBonus,
      });

      // Award XP
      addXP(achievement.xp, achievement.title);

      // Award Cash & Coins
      addCashReward(cashBonus, coinsBonus, `Achievement: ${achievement.title}`, 'achievement');

      return updated;
    });
  }, [addToast, addXP, addCashReward, triggerConfetti]);

  // Record game score and award XP, Cash & Coins
  const recordScore = useCallback((gameId: string, score: number): ScoreRewardResult => {
    let isNewHigh = false;
    let xpEarned = Math.max(50, Math.floor(score * 10));

    // Calculate dynamic Play-to-Earn Cash and Coins
    // Every game awards cash: minimum $0.05, scaling with score up to $0.45 per run
    let cashEarned = Math.min(0.45, Math.max(0.05, Math.round((0.05 + score * 0.008) * 100) / 100));
    let coinsEarned = Math.min(100, Math.max(20, Math.floor(20 + score * 1.5)));

    setStats(prev => {
      const current = prev[gameId] || { highScore: 0, timesPlayed: 0, cashEarned: 0 };
      if (score > current.highScore) {
        isNewHigh = true;
        xpEarned += 150; // Bonus XP for new high score
        cashEarned += 0.50; // High score cash bounty bonus!
        coinsEarned += 100;
      }
      return {
        ...prev,
        [gameId]: {
          highScore: Math.max(current.highScore, score),
          timesPlayed: current.timesPlayed + 1,
          lastPlayed: 'Just now',
          cashEarned: Math.round(((current.cashEarned || 0) + cashEarned) * 100) / 100,
        },
      };
    });

    setProfile(prev => ({
      ...prev,
      gamesPlayedCount: prev.gamesPlayedCount + 1,
      totalPlayTimeSeconds: prev.totalPlayTimeSeconds + 45,
    }));

    addXP(xpEarned, isNewHigh ? 'New High Score!' : 'Game Completed');
    addCashReward(
      cashEarned,
      coinsEarned,
      isNewHigh ? 'High Score Bounty Won!' : 'Match Play Reward',
      isNewHigh ? 'highscore' : 'gameplay'
    );

    const matchedGame =
      customGames.find(g => g.id === gameId) ||
      GAMES_CATALOG.find(g => g.id === gameId);
    void sqlRecordScore({
      gameId,
      gameTitle: matchedGame?.title || gameId,
      gamerTag: profile.gamerTag,
      avatar: profile.avatar,
      level: profile.level,
      score,
      cashEarned,
    });

    if (isNewHigh) {
      soundManager.playCollect();
      addToast({
        type: 'quest',
        title: 'New High Score Bounty!',
        subtitle: `High score: ${score}! +$${cashEarned.toFixed(2)} Cash & +${xpEarned} XP`,
        xp: xpEarned,
        cash: cashEarned,
      });
    }

    return { isNewHigh, xpEarned, cashEarned, coinsEarned };
  }, [addXP, addCashReward, addToast, customGames, profile.gamerTag, profile.avatar, profile.level]);

  // Convert Play Coins into Cash: 1,000 Coins = $1.00 USD
  const convertCoinsToCash = useCallback((coinsAmount: number) => {
    if (coinsAmount <= 0) {
      return { success: false, cashAdded: 0, message: 'Invalid coins amount' };
    }
    if (wallet.coinsBalance < coinsAmount) {
      return { success: false, cashAdded: 0, message: 'Insufficient Play Coins' };
    }

    const cashEquivalent = Math.round((coinsAmount / 1000) * 100) / 100;

    setWallet(prev => ({
      ...prev,
      coinsBalance: prev.coinsBalance - coinsAmount,
      cashBalance: Math.round((prev.cashBalance + cashEquivalent) * 100) / 100,
      totalEarnedCash: Math.round((prev.totalEarnedCash + cashEquivalent) * 100) / 100,
    }));

    const newTx: CashRewardTransaction = {
      id: `tx-convert-${Date.now()}`,
      amount: cashEquivalent,
      coins: -coinsAmount,
      type: 'gameplay',
      description: `Converted ${coinsAmount.toLocaleString()} Coins to $${cashEquivalent.toFixed(2)} Cash`,
      timestamp: formatCurrentTimestamp(),
      createdAt: new Date().toISOString(),
      status: 'completed',
    };

    setTransactions(prev => [newTx, ...prev]);

    soundManager.playCashChime();
    triggerConfetti(['#10b981', '#f59e0b', '#3b82f6']);

    addToast({
      type: 'cash_reward',
      title: 'Coins Converted to Cash!',
      subtitle: `+$${cashEquivalent.toFixed(2)} added to cash balance`,
      cash: cashEquivalent,
    });

    return {
      success: true,
      cashAdded: cashEquivalent,
      message: `Successfully converted ${coinsAmount} coins to $${cashEquivalent.toFixed(2)}!`,
    };
  }, [wallet.coinsBalance, addToast, triggerConfetti]);

  // Cash Out / Payout Request
  const requestCashout = useCallback((amount: number, payoutMethod: PayoutMethod, recipientAccount: string) => {
    if (amount <= 0) {
      return { success: false, message: 'Please select a valid cashout amount' };
    }
    if (amount > wallet.cashBalance) {
      return { success: false, message: 'Insufficient cash balance for this withdrawal' };
    }
    if (!recipientAccount.trim()) {
      return { success: false, message: 'Please provide your account details or email' };
    }

    const refCode = `SP-PAY-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    // Deduct cash from wallet
    setWallet(prev => ({
      ...prev,
      cashBalance: Math.round((prev.cashBalance - amount) * 100) / 100,
      totalWithdrawnCash: Math.round((prev.totalWithdrawnCash + amount) * 100) / 100,
    }));

    const newWithdrawal: WithdrawalRequest = {
      id: `wdr-${Date.now()}`,
      amount,
      payoutMethod,
      recipientAccount: recipientAccount.trim(),
      status: 'completed',
      referenceCode: refCode,
      createdAt: 'Just now',
    };

    setWithdrawals(prev => [newWithdrawal, ...prev]);

    const newTx: CashRewardTransaction = {
      id: `tx-wdr-${Date.now()}`,
      amount: -amount,
      coins: 0,
      type: 'withdrawal',
      description: `Cashout via ${payoutMethod.replace('_', ' ').toUpperCase()} (${refCode})`,
      timestamp: formatCurrentTimestamp(),
      createdAt: new Date().toISOString(),
      status: 'completed',
      payoutMethod,
      recipientAccount: recipientAccount.trim(),
      referenceCode: refCode,
    };

    setTransactions(prev => [newTx, ...prev]);

    void sqlRecordWithdrawal(newWithdrawal);
    void sqlRecordTransaction(newTx);
    void sqlSyncProfile(profile, {
      ...wallet,
      cashBalance: Math.round((wallet.cashBalance - amount) * 100) / 100,
      totalWithdrawnCash: Math.round((wallet.totalWithdrawnCash + amount) * 100) / 100,
    });

    soundManager.playAchievement();
    triggerConfetti(['#10b981', '#34d399', '#f59e0b', '#3b82f6', '#ec4899']);

    addToast({
      type: 'cash_reward',
      title: 'Withdrawal Successful!',
      subtitle: `$${amount.toFixed(2)} sent via ${payoutMethod.replace('_', ' ')} (${refCode})`,
      cash: -amount,
    });

    return {
      success: true,
      referenceCode: refCode,
      message: `Successfully processed withdrawal of $${amount.toFixed(2)} to ${recipientAccount}!`,
    };
  }, [wallet, profile, addToast, triggerConfetti]);

  // Claim Daily Gaming Streak Cash & Coins
  const claimDailyStreakReward = useCallback(() => {
    const today = new Date().toISOString().split('T')[0];
    if (wallet.lastStreakClaimDate === today) {
      return { success: false, cash: 0, coins: 0, message: 'Streak reward already claimed today! Check back tomorrow.' };
    }

    const nextStreak = wallet.dailyStreak + 1;
    // Streak reward escalates: Day 1: $0.25, Day 2: $0.35, Day 3: $0.50, Day 7: $2.50
    const cashReward = nextStreak % 7 === 0 ? 2.50 : Math.round((0.25 + (nextStreak % 7) * 0.10) * 100) / 100;
    const coinsReward = 100 + (nextStreak % 7) * 50;

    setWallet(prev => ({
      ...prev,
      dailyStreak: nextStreak,
      lastStreakClaimDate: today,
      cashBalance: Math.round((prev.cashBalance + cashReward) * 100) / 100,
      coinsBalance: prev.coinsBalance + coinsReward,
      totalEarnedCash: Math.round((prev.totalEarnedCash + cashReward) * 100) / 100,
    }));

    const newTx: CashRewardTransaction = {
      id: `tx-streak-${Date.now()}`,
      amount: cashReward,
      coins: coinsReward,
      type: 'daily_quest',
      description: `Daily Gaming Streak Bonus (Day ${nextStreak})`,
      timestamp: formatCurrentTimestamp(),
      createdAt: new Date().toISOString(),
      status: 'completed',
    };

    setTransactions(prev => [newTx, ...prev]);

    soundManager.playCashChime();
    triggerConfetti(['#10b981', '#fbbf24', '#60a5fa']);

    addToast({
      type: 'cash_reward',
      title: `Day ${nextStreak} Streak Claimed!`,
      subtitle: `+$${cashReward.toFixed(2)} Cash & +${coinsReward} Coins added!`,
      cash: cashReward,
      coins: coinsReward,
    });

    return {
      success: true,
      cash: cashReward,
      coins: coinsReward,
      message: `Claimed Day ${nextStreak} reward: +$${cashReward.toFixed(2)} and +${coinsReward} Coins!`,
    };
  }, [wallet.lastStreakClaimDate, wallet.dailyStreak, addToast, triggerConfetti]);

  // Spin Daily Lucky Cash Wheel
  const spinDailyWheel = useCallback(() => {
    const prizes = [
      { cash: 0.25, coins: 50, label: '$0.25 Cash' },
      { cash: 0.50, coins: 100, label: '$0.50 Cash' },
      { cash: 0.75, coins: 150, label: '$0.75 Cash' },
      { cash: 1.00, coins: 250, label: '$1.00 Big Win' },
      { cash: 2.00, coins: 500, label: '$2.00 Mega Win' },
      { cash: 5.00, coins: 1000, label: '$5.00 JACKPOT' },
    ];
    // Weighted random selection: lower cash prizes more common, jackpot rare
    const weights = [35, 30, 18, 10, 5, 2];
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let rand = Math.random() * totalWeight;
    let chosenIdx = 0;
    for (let i = 0; i < weights.length; i++) {
      if (rand < weights[i]) {
        chosenIdx = i;
        break;
      }
      rand -= weights[i];
    }

    const prize = prizes[chosenIdx];

    setWallet(prev => ({
      ...prev,
      cashBalance: Math.round((prev.cashBalance + prize.cash) * 100) / 100,
      coinsBalance: prev.coinsBalance + prize.coins,
      totalEarnedCash: Math.round((prev.totalEarnedCash + prize.cash) * 100) / 100,
      lastDailySpinDate: new Date().toISOString().split('T')[0],
    }));

    const newTx: CashRewardTransaction = {
      id: `tx-spin-${Date.now()}`,
      amount: prize.cash,
      coins: prize.coins,
      type: 'spin_wheel',
      description: `Daily Lucky Cash Wheel: ${prize.label}`,
      timestamp: formatCurrentTimestamp(),
      createdAt: new Date().toISOString(),
      status: 'completed',
    };

    setTransactions(prev => [newTx, ...prev]);

    soundManager.playCashChime();
    triggerConfetti(['#10b981', '#f59e0b', '#ec4899', '#8b5cf6']);

    addToast({
      type: 'cash_reward',
      title: `Lucky Wheel: ${prize.label}!`,
      subtitle: `Won +$${prize.cash.toFixed(2)} Cash & +${prize.coins} Coins!`,
      cash: prize.cash,
      coins: prize.coins,
    });

    return prize;
  }, [addToast, triggerConfetti]);

  const launchGame = useCallback((game: GameItem) => {
    soundManager.playClick();
    setActiveGame(game);
  }, []);

  const closeGame = useCallback(() => {
    soundManager.playClick();
    setActiveGame(null);
  }, []);

  const viewGameDetails = useCallback((game: GameItem | null, initialSection: 'overview' | 'comments' = 'overview') => {
    soundManager.playClick();
    setViewingGameFocusSection(initialSection);
    setViewingGame(game);
  }, []);

  const updateProfile = useCallback((tag: string, avatar: string) => {
    soundManager.playClick();
    setProfile(prev => ({
      ...prev,
      gamerTag: tag.trim() || prev.gamerTag,
      avatar: avatar || prev.avatar,
    }));
    addToast({
      type: 'quest',
      title: 'Profile Updated',
      subtitle: `Gamer ID updated to ${tag}`,
    });
  }, [addToast]);

  const toggleSound = useCallback(() => {
    const nextState = !soundEnabled;
    setSoundEnabled(nextState);
    soundManager.setMuted(!nextState);
    if (nextState) {
      soundManager.playClick();
    }
  }, [soundEnabled]);

  const closeLevelUpModal = useCallback(() => {
    soundManager.playClick();
    setNewLevelUnlocked(null);
  }, []);

  const resetAllProgress = useCallback(() => {
    safeRemoveStorage(`${STORAGE_KEY}_profile`);
    safeRemoveStorage(`${STORAGE_KEY}_wallet`);
    safeRemoveStorage(`${STORAGE_KEY}_transactions`);
    safeRemoveStorage(`${STORAGE_KEY}_withdrawals`);
    safeRemoveStorage(`${STORAGE_KEY}_stats`);
    safeRemoveStorage(`${STORAGE_KEY}_achievements`);
    safeRemoveStorage(`${STORAGE_KEY}_friends`);
    safeRemoveStorage(`${STORAGE_KEY}_follows`);
    safeRemoveStorage(`${STORAGE_KEY}_comments`);
    safeRemoveStorage(`${STORAGE_KEY}_notifications`);
    safeRemoveStorage(SNAPSHOT_KEY);
    safeRemoveStorage(`${STORAGE_KEY}_last_cached_timestamp`);
    setProfile(DEFAULT_PROFILE);
    setWallet(DEFAULT_WALLET);
    setTransactions(DEFAULT_TRANSACTIONS);
    setWithdrawals(DEFAULT_WITHDRAWALS);
    setStats(DEFAULT_STATS);
    setAchievements(INITIAL_ACHIEVEMENTS);
    setFollowRelations(INITIAL_FOLLOW_RELATIONS);
    setGameComments(INITIAL_GAME_COMMENTS);
    setNotifications(INITIAL_NOTIFICATIONS);
    addToast({
      type: 'quest',
      title: 'Data Reset',
      subtitle: 'Sone Plays game & money stats have been reset.',
    });
  }, [addToast]);

  const openCreateGameModal = useCallback((
    gameToEditOrStep?: GameItem | 'ai' | 'template' | 'identity' | 'mechanics' | 'playtest',
    initialStepOrPrompt?: 'ai' | 'template' | 'identity' | 'mechanics' | 'playtest' | string,
    initialPrompt?: string
  ) => {
    soundManager.playClick();
    
    // Check if first arg is a step string
    if (typeof gameToEditOrStep === 'string') {
      setEditingGame(null);
      setCreateModalInitialStep(gameToEditOrStep);
      setCreateModalInitialPrompt(typeof initialStepOrPrompt === 'string' ? initialStepOrPrompt : '');
    } else {
      // First arg is GameItem or undefined
      const item = gameToEditOrStep || null;
      setEditingGame(item);
      const step = typeof initialStepOrPrompt === 'string' && ['ai', 'template', 'identity', 'mechanics', 'playtest'].includes(initialStepOrPrompt)
        ? (initialStepOrPrompt as 'ai' | 'template' | 'identity' | 'mechanics' | 'playtest')
        : (item ? 'identity' : 'ai');
      setCreateModalInitialStep(step);
      setCreateModalInitialPrompt(initialPrompt || '');
    }
    
    setIsCreateGameModalOpen(true);
  }, []);

  const closeCreateGameModal = useCallback(() => {
    soundManager.playClick();
    setIsCreateGameModalOpen(false);
    setEditingGame(null);
  }, []);

  const createCustomGame = useCallback((gameData: GameItem) => {
    soundManager.playLevelUp();
    setCustomGames(prev => {
      const updated = [gameData, ...prev];
      safeSetStorage(`${STORAGE_KEY}_custom_games`, JSON.stringify(updated));
      return updated;
    });
    void sqlSaveCustomGame(gameData);
    addXP(150, 'Created Custom Game');
    addToast({
      type: 'achievement',
      title: 'Game Published!',
      subtitle: `"${gameData.title}" is now playable in the arcade (+150 XP)`,
    });
    return gameData;
  }, [addXP, addToast]);

  const updateCustomGame = useCallback((id: string, gameData: Partial<GameItem>) => {
    soundManager.playClick();
    const existing = customGames.find(g => g.id === id);
    const mergedGame = existing ? { ...existing, ...gameData } : undefined;
    setCustomGames(prev => {
      const updated = prev.map(g => (g.id === id ? { ...g, ...gameData } : g));
      safeSetStorage(`${STORAGE_KEY}_custom_games`, JSON.stringify(updated));
      return updated;
    });
    if (mergedGame) {
      void sqlSaveCustomGame(mergedGame);
    }
    addToast({
      type: 'quest',
      title: 'Game Updated!',
      subtitle: `Changes to your game have been saved.`,
    });
  }, [addToast, customGames]);

  const deleteCustomGame = useCallback((id: string) => {
    soundManager.playClick();
    setCustomGames(prev => {
      const updated = prev.filter(g => g.id !== id);
      safeSetStorage(`${STORAGE_KEY}_custom_games`, JSON.stringify(updated));
      return updated;
    });
    void sqlDeleteCustomGame(id);
    addToast({
      type: 'quest',
      title: 'Game Removed',
      subtitle: 'The custom game was deleted from your library.',
    });
  }, [addToast]);

  const allGames = useMemo(() => {
    return [...customGames, ...GAMES_CATALOG];
  }, [customGames]);

  const sendGameInvite = useCallback((friendId: string, gameId: string) => {
    const friend = friends.find(f => f.id === friendId);
    if (!friend) return;
    const newInvite: GameInvite = {
      id: `inv-${Date.now()}`,
      friendId,
      friendTag: friend.gamerTag,
      friendAvatar: friend.avatar,
      gameId,
      gameTitle: gameId,
      timestamp: 'Just now',
      status: 'sent',
    };
    setInvites(prev => [newInvite, ...prev]);
  }, [friends]);

  const acceptGameInvite = useCallback((inviteId: string) => {
    setInvites(prev => prev.map(inv => inv.id === inviteId ? { ...inv, status: 'accepted' } : inv));
  }, []);

  const declineGameInvite = useCallback((inviteId: string) => {
    setInvites(prev => prev.map(inv => inv.id === inviteId ? { ...inv, status: 'declined' } : inv));
  }, []);

  const addFriend = useCallback((tag: string) => {
    const cleanTag = tag.trim();
    if (!cleanTag) return { success: false, message: 'GamerTag cannot be empty' };
    if (friends.some(f => f.gamerTag.toLowerCase() === cleanTag.toLowerCase())) {
      return { success: false, message: 'You are already friends with this gamer!' };
    }
    const avatars = ['fox', 'cat', 'panda', 'unicorn', 'dragon', 'bolt', 'star', 'target'];
    const randomAvatar = avatars[Math.floor(Math.random() * avatars.length)];
    const newFriend: Friend = {
      id: `friend-${Date.now()}`,
      gamerTag: cleanTag,
      avatar: randomAvatar,
      title: 'Challenger',
      level: Math.floor(Math.random() * 20) + 10,
      status: 'online',
      lastSeen: 'Just now',
      bio: 'Ready for high-score duels and instant arcade matches!',
      relation: 'friend',
      mutualGamesCount: 5,
      highScores: {
        'sone-snake': Math.floor(Math.random() * 400) + 200,
        'orbit-tap': Math.floor(Math.random() * 150) + 50,
        'sone-2048': Math.floor(Math.random() * 3000) + 1000,
        'minesweeper': Math.floor(Math.random() * 800) + 300,
        'brick-breaker': Math.floor(Math.random() * 2500) + 800,
        'sone-chess': Math.floor(Math.random() * 250) + 120,
        'sone-wordle': Math.floor(Math.random() * 700) + 400,
        'sone-flappy': Math.floor(Math.random() * 30) + 10,
        'galaxy-defender': Math.floor(Math.random() * 1200) + 400,
      },
    };
    setFriends(prev => [newFriend, ...prev]);
    return { success: true, message: `Successfully added ${cleanTag} to your friends list!` };
  }, [friends]);

  const removeFriend = useCallback((friendId: string) => {
    setFriends(prev => prev.filter(f => f.id !== friendId));
    soundManager.playClick();
  }, []);

  const openCompareModal = useCallback((friend: Friend) => {
    soundManager.playClick();
    setCompareFriend(friend);
  }, []);

  const closeCompareModal = useCallback(() => {
    soundManager.playClick();
    setCompareFriend(null);
  }, []);

  const openInviteModal = useCallback((game?: GameItem) => {
    soundManager.playClick();
    setInviteModalGame(game || null);
    setIsInviteModalOpen(true);
  }, []);

  const closeInviteModal = useCallback(() => {
    soundManager.playClick();
    setIsInviteModalOpen(false);
    setInviteModalGame(null);
  }, []);

  const isFollowingPlayer = useCallback(
    (gamerTag: string): boolean => {
      const target = gamerTag.trim().toLowerCase();
      const me = profile.gamerTag.trim().toLowerCase();
      if (!target || target === me) return false;
      return followRelations.some(
        rel => rel.followerTag.toLowerCase() === me && rel.targetTag.toLowerCase() === target
      );
    },
    [followRelations, profile.gamerTag]
  );

  const toggleFollowPlayer = useCallback(
    (gamerTag: string) => {
      const cleanTarget = gamerTag.trim();
      const me = profile.gamerTag.trim();
      if (!cleanTarget || cleanTarget.toLowerCase() === me.toLowerCase()) return;

      const currentlyFollowing = followRelations.some(
        rel =>
          rel.followerTag.toLowerCase() === me.toLowerCase() &&
          rel.targetTag.toLowerCase() === cleanTarget.toLowerCase()
      );

      if (currentlyFollowing) {
        soundManager.playClick();
        setFollowRelations(prev =>
          prev.filter(
            rel =>
              !(
                rel.followerTag.toLowerCase() === me.toLowerCase() &&
                rel.targetTag.toLowerCase() === cleanTarget.toLowerCase()
              )
          )
        );
        addToast({
          type: 'quest',
          title: `Unfollowed ${cleanTarget}`,
          subtitle: `You are no longer following ${cleanTarget}.`,
        });
      } else {
        soundManager.playCashChime();
        setFollowRelations(prev => [
          {
            followerTag: me,
            targetTag: cleanTarget,
            createdAt: 'Just now',
          },
          ...prev,
        ]);
        addToast({
          type: 'social_invite',
          title: `Following ${cleanTarget}!`,
          subtitle: `You will see updates and creations from ${cleanTarget}.`,
        });
      }
      void sqlToggleFollow(me, cleanTarget);
    },
    [followRelations, profile.gamerTag, addToast]
  );

  const getPlayerFollowerCount = useCallback(
    (gamerTag: string): number => {
      const target = gamerTag.trim().toLowerCase();
      return followRelations.filter(rel => rel.targetTag.toLowerCase() === target).length;
    },
    [followRelations]
  );

  const getPlayerFollowingCount = useCallback(
    (gamerTag: string): number => {
      const follower = gamerTag.trim().toLowerCase();
      return followRelations.filter(rel => rel.followerTag.toLowerCase() === follower).length;
    },
    [followRelations]
  );

  const existingPlayers = useMemo<ExistingPlayer[]>(() => {
    const meLower = profile.gamerTag.trim().toLowerCase();
    const map = new Map<string, Omit<ExistingPlayer, 'followersCount' | 'followingCount' | 'gamesCreatedCount' | 'isFollowedByUser' | 'followsUser'>>();

    // 1. Registered & saved accounts
    for (const acc of savedAccounts) {
      if (acc.isGuest) continue;
      const key = acc.gamerTag.trim().toLowerCase();
      if (!key || key === meLower) continue;
      map.set(key, {
        id: acc.id,
        gamerTag: acc.gamerTag,
        avatar: acc.avatar,
        title: acc.gamerTag === 'RetroArcadeQueen' ? 'Arcade Champion' : 'Sone Plays Member',
        level: acc.gamerTag === 'RetroArcadeQueen' ? 5 : 4,
        status: 'online',
        bio: 'Active Sone Plays community gamer & challenge contender.',
        source: 'account',
      });
    }

    // 2. Friends list
    for (const f of friends) {
      const key = f.gamerTag.trim().toLowerCase();
      if (!key || key === meLower) continue;
      map.set(key, {
        id: f.id,
        gamerTag: f.gamerTag,
        avatar: f.avatar,
        title: f.title,
        level: f.level,
        status: f.status,
        bio: f.bio,
        currentGameTitle: f.currentGameTitle,
        source: 'friend',
      });
    }

    // 3. Suggested players
    for (const s of SUGGESTED_FRIENDS) {
      const key = s.gamerTag.trim().toLowerCase();
      if (!key || key === meLower || map.has(key)) continue;
      map.set(key, {
        id: s.id,
        gamerTag: s.gamerTag,
        avatar: s.avatar,
        title: s.title,
        level: s.level,
        status: s.status,
        bio: s.bio,
        currentGameTitle: s.currentGameTitle,
        source: 'friend',
      });
    }

    // 4. Known creators & any custom game creators
    for (const kc of KNOWN_CREATORS) {
      const key = kc.gamerTag.trim().toLowerCase();
      if (!key || key === meLower || map.has(key)) continue;
      map.set(key, {
        id: `creator-${key}`,
        gamerTag: kc.gamerTag,
        avatar: kc.avatar,
        title: kc.title,
        level: kc.level,
        status: kc.status,
        bio: kc.bio,
        source: 'creator',
      });
    }

    for (const g of customGames) {
      const cTag = g.customConfig?.creatorTag?.trim();
      if (!cTag) continue;
      const key = cTag.toLowerCase();
      if (key === meLower || map.has(key)) continue;
      map.set(key, {
        id: `creator-${key}`,
        gamerTag: cTag,
        avatar: g.customConfig?.creatorAvatar || 'wand',
        title: 'Game Studio Creator',
        level: 12,
        status: 'online',
        bio: `Creator of ${g.title} on Sone Plays Studio.`,
        source: 'creator',
      });
    }

    // 5. Leaderboard players
    for (const entries of Object.values(INITIAL_LEADERBOARDS)) {
      for (const entry of entries) {
        const key = entry.gamerTag.trim().toLowerCase();
        if (!key || key === meLower || map.has(key)) continue;
        map.set(key, {
          id: entry.id,
          gamerTag: entry.gamerTag,
          avatar: entry.avatar,
          title: 'Leaderboard Competitor',
          level: entry.level,
          status: 'online',
          bio: 'Climbing the global Sone Plays score rankings.',
          source: 'leaderboard',
        });
      }
    }

    const result: ExistingPlayer[] = [];
    for (const [key, base] of map.entries()) {
      const followersCount = followRelations.filter(r => r.targetTag.toLowerCase() === key).length;
      const followingCount = followRelations.filter(r => r.followerTag.toLowerCase() === key).length;
      const gamesCreatedCount = customGames.filter(
        g => g.customConfig?.creatorTag?.trim().toLowerCase() === key
      ).length;
      const isFollowedByUser = followRelations.some(
        r => r.followerTag.toLowerCase() === meLower && r.targetTag.toLowerCase() === key
      );
      const followsUser = followRelations.some(
        r => r.followerTag.toLowerCase() === key && r.targetTag.toLowerCase() === meLower
      );

      result.push({
        ...base,
        followersCount,
        followingCount,
        gamesCreatedCount,
        isFollowedByUser,
        followsUser,
      });
    }

    return result.sort((a, b) => Number(b.isFollowedByUser) - Number(a.isFollowedByUser) || b.level - a.level);
  }, [profile.gamerTag, savedAccounts, friends, customGames, followRelations]);

  const getCommentsForGame = useCallback(
    (gameId: string): GameComment[] => {
      return gameComments.filter(c => c.gameId === gameId);
    },
    [gameComments]
  );

  const addGameComment = useCallback(
    (gameId: string, text: string, rating?: number): { success: boolean; message?: string } => {
      const clean = text.trim();
      if (!clean) {
        return { success: false, message: 'Please enter a comment before posting.' };
      }
      if (clean.length > 500) {
        return { success: false, message: 'Comment must be 500 characters or fewer.' };
      }

      const newComment: GameComment = {
        id: `cmt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        gameId,
        authorId: profile.id || 'user',
        authorTag: profile.gamerTag,
        authorAvatar: profile.avatar,
        authorLevel: profile.level,
        text: clean,
        rating: rating && rating >= 1 && rating <= 5 ? rating : undefined,
        createdAt: 'Just now',
        likes: 0,
        likedByTags: [],
        replies: [],
      };

      setGameComments(prev => [newComment, ...prev]);
      void sqlPostComment(newComment);
      soundManager.playCashChime();
      addToast({
        type: 'quest',
        title: 'Comment Posted!',
        subtitle: 'Your comment is now live on this game.',
      });
      return { success: true };
    },
    [profile.id, profile.gamerTag, profile.avatar, profile.level, addToast]
  );

  const replyToGameComment = useCallback(
    (commentId: string, text: string): { success: boolean; message?: string } => {
      const clean = text.trim();
      if (!clean) {
        return { success: false, message: 'Reply cannot be empty.' };
      }

      setGameComments(prev =>
        prev.map(c =>
          c.id === commentId
            ? {
                ...c,
                replies: [
                  ...c.replies,
                  {
                    id: `rep-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
                    authorTag: profile.gamerTag,
                    authorAvatar: profile.avatar,
                    authorLevel: profile.level,
                    text: clean,
                    createdAt: 'Just now',
                  },
                ],
              }
            : c
        )
      );
      void sqlPostCommentReply(commentId, {
        authorTag: profile.gamerTag,
        authorAvatar: profile.avatar,
        authorLevel: profile.level,
        text: clean,
      });
      soundManager.playClick();
      addToast({
        type: 'quest',
        title: 'Reply Sent',
        subtitle: 'Your reply was added to the discussion.',
      });
      return { success: true };
    },
    [profile.gamerTag, profile.avatar, profile.level, addToast]
  );

  const toggleLikeGameComment = useCallback(
    (commentId: string) => {
      const me = profile.gamerTag;
      soundManager.playClick();
      setGameComments(prev =>
        prev.map(c => {
          if (c.id !== commentId) return c;
          const alreadyLiked = c.likedByTags.some(t => t.toLowerCase() === me.toLowerCase());
          const updatedLikedTags = alreadyLiked
            ? c.likedByTags.filter(t => t.toLowerCase() !== me.toLowerCase())
            : [...c.likedByTags, me];
          return {
            ...c,
            likes: Math.max(0, alreadyLiked ? c.likes - 1 : c.likes + 1),
            likedByTags: updatedLikedTags,
          };
        })
      );
    },
    [profile.gamerTag]
  );

  const deleteGameComment = useCallback(
    (commentId: string) => {
      soundManager.playClick();
      setGameComments(prev => prev.filter(c => c.id !== commentId));
      void sqlDeleteComment(commentId);
    },
    []
  );

  const getXPProgress = useCallback(() => {
    const currentBaseXP = getXPForLevel(profile.level);
    const nextBaseXP = getXPForLevel(profile.level + 1);
    const neededInCurrentLevel = nextBaseXP - currentBaseXP;
    const progressInCurrentLevel = Math.max(0, profile.xp - currentBaseXP);
    const percentage = Math.min(100, Math.round((progressInCurrentLevel / neededInCurrentLevel) * 100));

    return {
      currentLevelXP: progressInCurrentLevel,
      nextLevelXPRequired: neededInCurrentLevel,
      percentage,
    };
  }, [profile.level, profile.xp]);

  const saveSnapshotForAccount = useCallback((accId: string) => {
    try {
      const snapshot = {
        profile,
        stats,
        achievements,
        wallet,
        transactions,
        withdrawals,
      };
      safeSetStorage(`${STORAGE_KEY}_acc_snapshot_${accId}`, JSON.stringify(snapshot));
    } catch {}
  }, [profile, stats, achievements, wallet, transactions, withdrawals]);

  const loadSnapshotForAccount = useCallback((acc: UserAccount) => {
    try {
      const saved = safeGetStorage(`${STORAGE_KEY}_acc_snapshot_${acc.id}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.profile) setProfile(parsed.profile);
        if (parsed.stats) setStats(parsed.stats);
        if (parsed.achievements) setAchievements(parsed.achievements);
        if (parsed.wallet) setWallet(parsed.wallet);
        if (parsed.transactions) setTransactions(parsed.transactions);
        if (parsed.withdrawals) setWithdrawals(parsed.withdrawals);
        return;
      }
    } catch {}

    // Special preset for RetroArcadeQueen if no snapshot exists yet
    if (acc.id === 'usr_retro_queen') {
      const rqProfile: GamerProfile = {
        id: 'usr_retro_queen',
        email: 'retroqueen@gmail.com',
        isLoggedIn: true,
        isGuest: false,
        gamerTag: 'RetroArcadeQueen',
        avatar: 'alien',
        title: 'Arcade Champion',
        xp: 6850,
        level: 5,
        joinedDate: 'Sep 16, 2026',
        totalPlayTimeSeconds: 1240,
        gamesPlayedCount: 28,
      };
      const rqWallet: UserWallet = {
        cashBalance: 18.20,
        coinsBalance: 4200,
        totalEarnedCash: 38.20,
        totalWithdrawnCash: 20.00,
        dailyStreak: 7,
        lastDailySpinDate: '',
        lastStreakClaimDate: '',
      };
      const rqTransactions: CashRewardTransaction[] = [
        {
          id: 'tx-rq-1',
          amount: 2.00,
          coins: 500,
          type: 'signup_bonus',
          description: 'Welcome Sign-up Bonus',
          timestamp: 'Sep 16, 2026, 02:30 PM',
          createdAt: '2026-09-16T14:30:00.000Z',
          status: 'completed',
        },
        {
          id: 'tx-rq-2',
          amount: 15.00,
          coins: 1500,
          type: 'highscore',
          description: 'Weekly Grand Champion Bounty: Orbit Pulse',
          timestamp: 'Sep 17, 2026, 08:15 PM',
          createdAt: '2026-09-17T20:15:00.000Z',
          gameTitle: 'Orbit Pulse',
          status: 'completed',
        },
        {
          id: 'tx-rq-3',
          amount: -20.00,
          coins: 0,
          type: 'withdrawal',
          description: 'Cashout to PayPal (SP-PAY-88219)',
          timestamp: 'Sep 18, 2026, 01:20 PM',
          createdAt: '2026-09-18T13:20:00.000Z',
          payoutMethod: 'paypal',
          recipientAccount: 'retroqueen@gmail.com',
          referenceCode: 'SP-PAY-88219',
          status: 'completed',
        },
      ];
      setProfile(rqProfile);
      setWallet(rqWallet);
      setTransactions(rqTransactions);
      setStats({
        'sone-snake': { highScore: 48, timesPlayed: 14, lastPlayed: 'Today', cashEarned: 12.50 },
        'orbit-tap': { highScore: 62, timesPlayed: 12, lastPlayed: 'Today', cashEarned: 14.80 },
        'brick-break': { highScore: 320, timesPlayed: 2, lastPlayed: 'Yesterday', cashEarned: 3.20 },
      });
      return;
    }

    // Default playerone profile
    if (acc.id === 'usr_player_one') {
      setProfile(DEFAULT_PROFILE);
      setWallet(DEFAULT_WALLET);
      setTransactions(DEFAULT_TRANSACTIONS);
      setWithdrawals(DEFAULT_WITHDRAWALS);
      setStats(DEFAULT_STATS);
      return;
    }

    // Generic fallback for any other account
    setProfile({
      id: acc.id,
      email: acc.email,
      isLoggedIn: true,
      isGuest: acc.isGuest,
      gamerTag: acc.gamerTag,
      avatar: acc.avatar,
      title: 'Active Gamer',
      xp: 500,
      level: 1,
      joinedDate: 'Joined recently',
      totalPlayTimeSeconds: 60,
      gamesPlayedCount: 1,
    });
  }, []);

  const openAuthModal = useCallback((tab: 'login' | 'signup' = 'login') => {
    soundManager.playClick();
    setAuthModalTab(tab);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    soundManager.playClick();
    setIsAuthModalOpen(false);
  }, []);

  const login = useCallback((emailOrTag: string, password?: string): { success: boolean; message?: string } => {
    const query = emailOrTag.trim().toLowerCase();
    if (!query) {
      return { success: false, message: 'Please enter your email or gamer tag.' };
    }

    const account = savedAccounts.find(
      acc => acc.email.toLowerCase() === query || acc.gamerTag.toLowerCase() === query
    );

    if (!account) {
      return { success: false, message: 'Account not found. Please verify your credentials or sign up!' };
    }

    if (account.password && password && account.password !== password) {
      return { success: false, message: 'Incorrect password. Please try again.' };
    }

    if (currentUser) {
      saveSnapshotForAccount(currentUser.id);
    }

    const updatedAcc: UserAccount = {
      ...account,
      lastLoginAt: new Date().toISOString(),
    };

    setSavedAccounts(prev => prev.map(a => (a.id === updatedAcc.id ? updatedAcc : a)));
    setCurrentUser(updatedAcc);
    loadSnapshotForAccount(updatedAcc);

    setIsAuthModalOpen(false);
    soundManager.playLevelUp();
    triggerConfetti(['#00875a', '#34a853', '#fbbf24', '#3b82f6']);

    addToast({
      type: 'quest',
      title: `Welcome back, ${account.gamerTag}!`,
      subtitle: `Logged in as ${account.email}`,
    });

    return { success: true, message: `Welcome back, ${account.gamerTag}!` };
  }, [savedAccounts, currentUser, saveSnapshotForAccount, loadSnapshotForAccount, triggerConfetti, addToast]);

  const signup = useCallback((data: {
    email: string;
    gamerTag: string;
    password?: string;
    avatar: string;
  }): { success: boolean; message?: string } => {
    const cleanEmail = data.email.trim().toLowerCase();
    const cleanTag = data.gamerTag.trim();

    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { success: false, message: 'Please enter a valid email address.' };
    }
    if (!cleanTag || cleanTag.length < 3) {
      return { success: false, message: 'Gamer tag must be at least 3 characters long.' };
    }

    const existing = savedAccounts.find(
      acc => acc.email.toLowerCase() === cleanEmail || acc.gamerTag.toLowerCase() === cleanTag.toLowerCase()
    );
    if (existing) {
      if (existing.email.toLowerCase() === cleanEmail) {
        return { success: false, message: 'An account with this email already exists. Please log in.' };
      }
      return { success: false, message: 'This Gamer Tag is already taken. Please choose another.' };
    }

    if (currentUser) {
      saveSnapshotForAccount(currentUser.id);
    }

    const newUserId = `usr_${Date.now()}`;
    const newAccount: UserAccount = {
      id: newUserId,
      email: cleanEmail,
      gamerTag: cleanTag,
      avatar: data.avatar || 'controller',
      isGuest: false,
      provider: 'local',
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
      password: data.password || 'password123',
    };

    const freshProfile: GamerProfile = {
      id: newUserId,
      email: cleanEmail,
      isLoggedIn: true,
      isGuest: false,
      gamerTag: cleanTag,
      avatar: data.avatar || 'controller',
      title: 'Novice Challenger',
      xp: 0,
      level: 1,
      joinedDate: 'Joined Today',
      totalPlayTimeSeconds: 0,
      gamesPlayedCount: 0,
    };

    // Welcome Sign-up Bonus: $2.00 Cash + 500 Coins!
    const freshWallet: UserWallet = {
      cashBalance: 2.00,
      coinsBalance: 500,
      totalEarnedCash: 2.00,
      totalWithdrawnCash: 0,
      dailyStreak: 1,
      lastDailySpinDate: '',
      lastStreakClaimDate: new Date().toISOString().split('T')[0],
    };

    const welcomeTx: CashRewardTransaction = {
      id: `tx-welcome-${Date.now()}`,
      amount: 2.00,
      coins: 500,
      type: 'signup_bonus',
      description: 'Welcome Sign-up Bonus ($2.00 Cash + 500 Coins)',
      timestamp: formatCurrentTimestamp(),
      createdAt: new Date().toISOString(),
      status: 'completed',
    };

    setProfile(freshProfile);
    setWallet(freshWallet);
    setTransactions([welcomeTx]);
    setWithdrawals([]);
    setStats({});

    setSavedAccounts(prev => [newAccount, ...prev]);
    setCurrentUser(newAccount);

    setIsAuthModalOpen(false);
    soundManager.playLevelUp();
    triggerConfetti(['#10b981', '#f59e0b', '#3b82f6', '#ec4899']);

    addToast({
      type: 'cash_reward',
      title: `Welcome to Sone Plays, ${cleanTag}!`,
      subtitle: 'Claimed +$2.00 Cash & +500 Coins Starter Bonus!',
      cash: 2.00,
      coins: 500,
    });

    return { success: true, message: 'Account created with $2.00 Welcome Bonus!' };
  }, [savedAccounts, currentUser, saveSnapshotForAccount, triggerConfetti, addToast]);

  const loginWithGoogle = useCallback((): { success: boolean; message?: string } => {
    const existingGoogle = savedAccounts.find(a => a.provider === 'google') || savedAccounts[0];

    if (currentUser) {
      saveSnapshotForAccount(currentUser.id);
    }

    if (existingGoogle) {
      setCurrentUser(existingGoogle);
      loadSnapshotForAccount(existingGoogle);
    } else {
      const googleId = `usr_google_${Date.now()}`;
      const newGoogleAcc: UserAccount = {
        id: googleId,
        email: 'google_gamer@gmail.com',
        gamerTag: 'GoogleGamer#99',
        avatar: 'robot',
        isGuest: false,
        provider: 'google',
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
      };
      setSavedAccounts(prev => [newGoogleAcc, ...prev]);
      setCurrentUser(newGoogleAcc);
    }

    setIsAuthModalOpen(false);
    soundManager.playLevelUp();
    triggerConfetti(['#4285F4', '#EA4335', '#FBBC05', '#34A853']);

    addToast({
      type: 'quest',
      title: 'Google Play Games Connected!',
      subtitle: 'Authenticated with Google Play Games account',
    });

    return { success: true, message: 'Connected with Google Play Games' };
  }, [savedAccounts, currentUser, saveSnapshotForAccount, loadSnapshotForAccount, triggerConfetti, addToast]);

  const loginAsGuest = useCallback(() => {
    if (currentUser) {
      saveSnapshotForAccount(currentUser.id);
    }
    const guestTag = `Guest#${Math.floor(1000 + Math.random() * 9000)}`;
    const guestAcc: UserAccount = {
      id: `guest_${Date.now()}`,
      email: 'guest@soneplays.local',
      gamerTag: guestTag,
      avatar: 'user',
      isGuest: true,
      provider: 'guest',
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
    };

    setCurrentUser(guestAcc);
    setProfile(prev => ({
      ...prev,
      id: guestAcc.id,
      email: '',
      isLoggedIn: false,
      isGuest: true,
      gamerTag: guestTag,
      avatar: 'user',
      title: 'Guest Player',
    }));

    setIsAuthModalOpen(false);
    soundManager.playClick();

    addToast({
      type: 'quest',
      title: `Playing as ${guestTag}`,
      subtitle: 'Sign up anytime to preserve cash and sync across devices',
    });
  }, [currentUser, saveSnapshotForAccount, addToast]);

  const logout = useCallback(() => {
    if (currentUser) {
      saveSnapshotForAccount(currentUser.id);
    }
    const guestTag = `Guest#${Math.floor(1000 + Math.random() * 9000)}`;
    const guestAcc: UserAccount = {
      id: `guest_${Date.now()}`,
      email: '',
      gamerTag: guestTag,
      avatar: 'user',
      isGuest: true,
      provider: 'guest',
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
    };

    setCurrentUser(guestAcc);
    setProfile(prev => ({
      ...prev,
      id: guestAcc.id,
      email: '',
      isLoggedIn: false,
      isGuest: true,
      gamerTag: guestTag,
      avatar: 'user',
      title: 'Guest Player',
    }));

    soundManager.playClick();

    addToast({
      type: 'quest',
      title: 'Logged Out',
      subtitle: 'Switched to guest mode. Log in anytime to restore your account balance.',
    });
  }, [currentUser, saveSnapshotForAccount, addToast]);

  const switchAccount = useCallback((accountId: string): { success: boolean; message?: string } => {
    const target = savedAccounts.find(a => a.id === accountId);
    if (!target) return { success: false, message: 'Account not found.' };

    if (currentUser) {
      saveSnapshotForAccount(currentUser.id);
    }

    setCurrentUser(target);
    loadSnapshotForAccount(target);

    soundManager.playLevelUp();
    triggerConfetti(['#00875a', '#34a853', '#fbbf24']);

    addToast({
      type: 'quest',
      title: `Switched to ${target.gamerTag}`,
      subtitle: `Logged in as ${target.email}`,
    });

    return { success: true, message: `Switched to ${target.gamerTag}` };
  }, [savedAccounts, currentUser, saveSnapshotForAccount, loadSnapshotForAccount, triggerConfetti, addToast]);

  const saveCurrentAccountSnapshot = useCallback((): { success: boolean; message: string } => {
    const nowIso = new Date().toISOString();
    const liveSnapshot = {
      profile,
      stats,
      achievements,
      wallet,
      transactions,
      withdrawals,
    };

    const existing = currentUser
      ? savedAccounts.find(a => a.id === currentUser.id)
      : undefined;

    if (existing) {
      const updatedAccount: UserAccount = {
        ...existing,
        gamerTag: profile.gamerTag || existing.gamerTag,
        avatar: profile.avatar || existing.avatar,
        email: profile.email || existing.email,
        lastLoginAt: nowIso,
      };
      safeSetStorage(`${STORAGE_KEY}_acc_snapshot_${existing.id}`, JSON.stringify(liveSnapshot));
      setSavedAccounts(prev => prev.map(a => (a.id === existing.id ? updatedAccount : a)));
      setCurrentUser(updatedAccount);
      void sqlSyncProfile(profile, wallet);
      void sqlSyncSavedAccount({ ...updatedAccount, dataSnapshot: liveSnapshot });

      soundManager.playClick();
      addToast({
        type: 'quest',
        title: 'Account Progress Saved',
        subtitle: `Saved ${updatedAccount.gamerTag} ($${wallet.cashBalance.toFixed(2)} • Lv.${profile.level}) on this device.`,
      });
      return { success: true, message: `Saved ${updatedAccount.gamerTag} progress.` };
    }

    const newId = currentUser?.id || `usr_${Date.now()}`;
    const safeEmail = (currentUser?.email || profile.email || `${profile.gamerTag.toLowerCase().replace(/[^a-z0-9]/g, '')}@soneplays.local`).slice(0, 200);
    const newAccount: UserAccount = {
      id: newId,
      email: safeEmail,
      gamerTag: profile.gamerTag || 'SavedPlayer',
      avatar: profile.avatar || 'controller',
      isGuest: false,
      provider: currentUser?.provider === 'google' ? 'google' : 'local',
      createdAt: currentUser?.createdAt || nowIso,
      lastLoginAt: nowIso,
    };

    safeSetStorage(`${STORAGE_KEY}_acc_snapshot_${newAccount.id}`, JSON.stringify(liveSnapshot));
    setSavedAccounts(prev => [newAccount, ...prev.filter(a => a.id !== newAccount.id)]);
    setCurrentUser(newAccount);
    setProfile(prev => ({ ...prev, id: newAccount.id, email: newAccount.email, isLoggedIn: true, isGuest: false }));
    void sqlSyncProfile(profile, wallet);
    void sqlSyncSavedAccount({ ...newAccount, dataSnapshot: liveSnapshot });

    soundManager.playLevelUp();
    addToast({
      type: 'quest',
      title: 'Account Saved to Device',
      subtitle: `${newAccount.gamerTag} is now saved and ready for QR sync.`,
    });
    return { success: true, message: `Saved new account ${newAccount.gamerTag}.` };
  }, [currentUser, savedAccounts, profile, stats, achievements, wallet, transactions, withdrawals, addToast]);

  const deleteSavedAccount = useCallback((accountId: string): { success: boolean; message: string } => {
    if (savedAccounts.length <= 1) {
      return { success: false, message: 'Keep at least one saved account on this device.' };
    }
    const target = savedAccounts.find(a => a.id === accountId);
    if (!target) {
      return { success: false, message: 'Account not found.' };
    }

    const remaining = savedAccounts.filter(a => a.id !== accountId);
    setSavedAccounts(remaining);
    safeRemoveStorage(`${STORAGE_KEY}_acc_snapshot_${accountId}`);
    void sqlDeleteSavedAccount(accountId);

    if (currentUser?.id === accountId && remaining.length > 0) {
      const next = remaining[0];
      setCurrentUser(next);
      loadSnapshotForAccount(next);
    }

    soundManager.playClick();
    addToast({
      type: 'quest',
      title: `Removed ${target.gamerTag}`,
      subtitle: 'Deleted saved account from this device.',
    });
    return { success: true, message: `Removed ${target.gamerTag}.` };
  }, [savedAccounts, currentUser, loadSnapshotForAccount, addToast]);

  const getSanitizedAccountsForSync = useCallback((accountId: string | 'all' = 'all'): UserAccount[] => {
    const targets =
      accountId === 'all'
        ? savedAccounts
        : savedAccounts.filter(a => a.id === accountId);

    const sourceList = targets.length > 0 ? targets : currentUser ? [currentUser] : [];

    return sourceList.map(acc => {
      let snapshotData: UserAccount['dataSnapshot'] | undefined;
      if (currentUser?.id === acc.id) {
        snapshotData = {
          profile,
          stats,
          achievements,
          wallet,
          transactions,
          withdrawals,
        };
      } else {
        try {
          const raw = safeGetStorage(`${STORAGE_KEY}_acc_snapshot_${acc.id}`);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') {
              snapshotData = parsed;
            }
          }
        } catch {}
      }

      // Omit password and auth tokens for safe cross-device QR transfer
      const sanitized: UserAccount = {
        id: acc.id,
        email: acc.email,
        gamerTag: acc.gamerTag,
        avatar: acc.avatar,
        isGuest: acc.isGuest,
        provider: acc.provider,
        createdAt: acc.createdAt,
        lastLoginAt: acc.lastLoginAt,
        ...(snapshotData ? { dataSnapshot: snapshotData } : {}),
      };
      return sanitized;
    });
  }, [savedAccounts, currentUser, profile, stats, achievements, wallet, transactions, withdrawals]);

  const importSyncedAccounts = useCallback((
    incomingAccounts: UserAccount[],
    switchToFirst = false
  ): { importedCount: number; updatedCount: number } => {
    let importedCount = 0;
    let updatedCount = 0;
    const nowIso = new Date().toISOString();

    const nextAccounts = [...savedAccounts];
    let firstImported: UserAccount | null = null;

    for (const raw of incomingAccounts) {
      if (!raw || !raw.id || !raw.gamerTag) continue;
      const cleanEmail = (raw.email || '').trim().toLowerCase();
      const existingIdx = nextAccounts.findIndex(
        a => a.id === raw.id || (cleanEmail && a.email.trim().toLowerCase() === cleanEmail)
      );

      const cleanAccount: UserAccount = {
        id: existingIdx >= 0 ? nextAccounts[existingIdx].id : raw.id,
        email: raw.email || '',
        gamerTag: raw.gamerTag,
        avatar: raw.avatar || 'controller',
        isGuest: Boolean(raw.isGuest),
        provider: raw.provider === 'google' || raw.provider === 'guest' ? raw.provider : 'local',
        createdAt: raw.createdAt || nowIso,
        lastLoginAt: raw.lastLoginAt || nowIso,
      };

      // Persist incoming snapshot to device storage (preserving local password if updating existing account)
      if (raw.dataSnapshot) {
        safeSetStorage(
          `${STORAGE_KEY}_acc_snapshot_${cleanAccount.id}`,
          JSON.stringify(raw.dataSnapshot)
        );
      }

      if (existingIdx >= 0) {
        nextAccounts[existingIdx] = {
          ...nextAccounts[existingIdx],
          ...cleanAccount,
          password: nextAccounts[existingIdx].password,
        };
        updatedCount += 1;
      } else {
        nextAccounts.unshift(cleanAccount);
        importedCount += 1;
      }

      if (!firstImported) {
        firstImported = existingIdx >= 0 ? nextAccounts[existingIdx] : cleanAccount;
      }
    }

    setSavedAccounts(nextAccounts);
    safeSetStorage(`${STORAGE_KEY}_accounts`, JSON.stringify(nextAccounts));

    if (switchToFirst && firstImported) {
      setCurrentUser(firstImported);
      loadSnapshotForAccount(firstImported);
    }

    soundManager.playLevelUp();
    triggerConfetti(['#00875a', '#34a853', '#3b82f6', '#fbbf24']);
    addToast({
      type: 'achievement',
      title: 'Accounts Synced from QR Code!',
      subtitle: `${importedCount} added, ${updatedCount} updated on this device.`,
    });

    return { importedCount, updatedCount };
  }, [savedAccounts, loadSnapshotForAccount, triggerConfetti, addToast]);

  const getMasterSnapshot = useCallback((): MasterCacheSnapshot & { customGames: GameItem[] } => {
    return {
      version: '1.3',
      timestamp: Date.now(),
      profile,
      stats,
      achievements,
      wallet,
      transactions,
      withdrawals,
      friends,
      followRelations,
      gameComments,
      customGames,
      notifications,
    };
  }, [profile, stats, achievements, wallet, transactions, withdrawals, friends, followRelations, gameComments, customGames, notifications]);

  const restoreFromSnapshot = useCallback((snapshot: Partial<MasterCacheSnapshot & { customGames?: GameItem[] }>): boolean => {
    try {
      if (snapshot.profile) setProfile(snapshot.profile);
      if (snapshot.stats) setStats(snapshot.stats);
      if (snapshot.achievements) setAchievements(snapshot.achievements);
      if (snapshot.wallet) setWallet(snapshot.wallet);
      if (snapshot.transactions) setTransactions(snapshot.transactions);
      if (snapshot.withdrawals) setWithdrawals(snapshot.withdrawals);
      if (snapshot.friends) setFriends(snapshot.friends);
      if (snapshot.followRelations && Array.isArray(snapshot.followRelations)) {
        setFollowRelations(snapshot.followRelations);
      }
      if (snapshot.gameComments && Array.isArray(snapshot.gameComments)) {
        setGameComments(snapshot.gameComments);
      }
      if (snapshot.customGames && Array.isArray(snapshot.customGames)) {
        setCustomGames(snapshot.customGames);
      }
      if (snapshot.notifications && Array.isArray(snapshot.notifications)) {
        setNotifications(snapshot.notifications);
      }
      soundManager.playLevelUp();
      triggerConfetti(['#00875a', '#34a853', '#fbbf24']);
      addToast({
        type: 'achievement',
        title: 'Save Restored from Google Drive!',
        subtitle: 'Game progress, wallet balance, and achievements loaded.',
      });
      return true;
    } catch (err) {
      console.error('Failed to restore snapshot:', err);
      return false;
    }
  }, [triggerConfetti, addToast]);

  return (
    <GameContext.Provider
      value={{
        profile,
        stats,
        achievements,
        wallet,
        transactions,
        withdrawals,
        friends,
        invites,
        compareFriend,
        inviteModalGame,
        isInviteModalOpen,
        activeGame,
        viewingGame,
        viewingGameFocusSection,
        activeTab,
        theme,
        toggleTheme,
        setTheme,
        soundEnabled,
        searchQuery,
        toasts,
        newLevelUnlocked,
        isOnline,
        isCached,
        lastCachedTime,
        isSimulatedOffline,
        toggleOfflineSimulation,
        setActiveTab,
        setSearchQuery,
        launchGame,
        closeGame,
        viewGameDetails,
        recordScore,
        unlockAchievement,
        addXP,
        addCashReward,
        convertCoinsToCash,
        requestCashout,
        claimDailyStreakReward,
        spinDailyWheel,
        updateProfile,
        toggleSound,
        addToast,
        dismissToast,
        closeLevelUpModal,
        resetAllProgress,
        sendGameInvite,
        acceptGameInvite,
        declineGameInvite,
        addFriend,
        removeFriend,
        openCompareModal,
        closeCompareModal,
        openInviteModal,
        closeInviteModal,
        getXPProgress,
        currentUser,
        savedAccounts,
        isAuthModalOpen,
        authModalTab,
        openAuthModal,
        closeAuthModal,
        login,
        signup,
        loginWithGoogle,
        loginAsGuest,
        logout,
        switchAccount,
        saveCurrentAccountSnapshot,
        deleteSavedAccount,
        importSyncedAccounts,
        getSanitizedAccountsForSync,
        customGames,
        allGames,
        createCustomGame,
        updateCustomGame,
        deleteCustomGame,
        isCreateGameModalOpen,
        editingGame,
        createModalInitialStep,
        createModalInitialPrompt,
        openCreateGameModal,
        closeCreateGameModal,
        getMasterSnapshot,
        restoreFromSnapshot,
        followRelations,
        existingPlayers,
        isFollowingPlayer,
        toggleFollowPlayer,
        getPlayerFollowerCount,
        getPlayerFollowingCount,
        gameComments,
        getCommentsForGame,
        addGameComment,
        replyToGameComment,
        toggleLikeGameComment,
        deleteGameComment,
        notifications,
        unreadNotificationsCount,
        isNotificationBarVisible,
        setNotificationBarVisible,
        toggleNotificationBar,
        addNotification,
        markNotificationRead,
        markAllNotificationsRead,
        dismissNotification,
        clearAllNotifications,
      }}
    >
      {children}
    </GameContext.Provider>
  );

};

export const useGame = () => {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
};
