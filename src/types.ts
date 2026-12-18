export type GameCategory = 'Arcade' | 'Puzzle' | 'Action' | 'Retro' | 'Strategy' | 'Fashion & Casual' | 'Casual' | 'Sports' | 'Racing';

export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'diamond';

export type NavigationTab = 'home' | 'playstore' | 'arcade' | 'creator' | 'rewards' | 'achievements' | 'leaderboards' | 'profile' | 'drive' | 'gmail' | 'youtube' | 'database';

export type ThemeMode = 'dark' | 'light';

export type PayoutMethod = 'paypal' | 'google_play' | 'amazon' | 'bank_transfer' | 'apple_gift' | 'visa_card';

export interface CashRewardTransaction {
  id: string;
  amount: number; // in USD ($)
  coins: number;
  type: 'gameplay' | 'highscore' | 'achievement' | 'daily_quest' | 'spin_wheel' | 'scratch_card' | 'withdrawal' | 'signup_bonus';
  description: string;
  timestamp: string;
  createdAt?: string;
  status: 'completed' | 'processing';
  payoutMethod?: PayoutMethod;
  recipientAccount?: string;
  referenceCode?: string;
  gameTitle?: string;
}

export interface WithdrawalRequest {
  id: string;
  amount: number;
  payoutMethod: PayoutMethod;
  recipientAccount: string;
  status: 'completed' | 'processing';
  referenceCode: string;
  createdAt: string;
}

export interface UserWallet {
  cashBalance: number; // e.g. 12.50 ($12.50)
  coinsBalance: number; // e.g. 2500
  totalEarnedCash: number;
  totalWithdrawnCash: number;
  lastDailySpinDate?: string;
  dailyStreak: number;
  lastStreakClaimDate?: string;
}

export interface Achievement {
  id: string;
  gameId: string;
  gameTitle: string;
  title: string;
  description: string;
  xp: number;
  cashBonus?: number;
  coinsBonus?: number;
  tier: AchievementTier;
  iconName: string;
  unlocked: boolean;
  unlockedAt?: string;
  progress?: number;
  maxProgress?: number;
}

export interface LeaderboardEntry {
  id: string;
  rank: number;
  gamerTag: string;
  avatar: string;
  score: number;
  date: string;
  isUser?: boolean;
  level: number;
}

export type CustomGameEngine = 'catcher' | 'flappy' | 'whack' | 'trivia' | 'memory' | 'breaker';

export interface CatcherEngineConfig {
  playerEmoji: string; // e.g. 'cart', 'saucer', 'basket', 'wizard', 'cat'
  playerSpeed: number; // 1 to 5
  goodItems: { emoji: string; points: number; label: string }[];
  hazardItems: { emoji: string; penalty: number; label: string }[];
  fallingSpeed: number; // 1 to 5
  spawnInterval: number; // ms (e.g. 700 - 1500)
  initialLives: number; // 1 to 5
  backgroundStyle: 'space' | 'neon' | 'sunset' | 'retro' | 'forest';
}

export interface FlappyEngineConfig {
  characterEmoji: string; // e.g. 'rocket', 'bird', 'dragon', 'saucer', 'hero'
  gravity: number; // 1 to 5
  jumpStrength: number; // 1 to 5
  obstacleEmoji: string; // e.g. 'wall', 'bolt', 'cactus', 'totem', 'flame'
  gapSize: number; // 100 to 180
  gameSpeed: number; // 1 to 5
  backgroundStyle: 'space' | 'clouds' | 'cyber' | 'sunset';
}

export interface WhackEngineConfig {
  gridSize: 3 | 4;
  targetEmoji: string; // e.g. 'alien', 'mole', 'zombie', 'target', 'coin'
  decoyEmoji?: string; // e.g. 'bomb', 'skull'
  roundSeconds: number; // 30, 45, 60
  popDurationMs: number; // 600 to 1400
}

export interface TriviaQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number; // 0, 1, 2, 3
  explanation?: string;
}

export interface TriviaEngineConfig {
  questions: TriviaQuestion[];
  secondsPerQuestion: number;
}

export interface MemoryEngineConfig {
  cardPairs: string[]; // array of 6 to 8 vector sprite tokens
  cardBackEmoji: string;
  gridCols: 3 | 4;
}

export interface BreakerEngineConfig {
  paddleEmoji?: string;
  paddleWidth: number; // 60 to 120
  ballSpeed: number; // 2 to 6
  brickPattern: 'pyramid' | 'rainbow' | 'fortress' | 'checkerboard' | 'compact';
  ballEmoji?: string;
}

export interface CustomGameConfig {
  engine: CustomGameEngine;
  creatorTag: string;
  creatorAvatar?: string;
  createdDate: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Extreme';
  shareCode: string;
  soundTheme: 'arcade' | 'retro' | 'sci-fi' | 'cheerful';
  catcherConfig?: CatcherEngineConfig;
  flappyConfig?: FlappyEngineConfig;
  whackConfig?: WhackEngineConfig;
  triviaConfig?: TriviaEngineConfig;
  memoryConfig?: MemoryEngineConfig;
  breakerConfig?: BreakerEngineConfig;
}

export interface GameItem {
  id: string;
  title: string;
  subtitle: string;
  category: GameCategory;
  description: string;
  instructions: string[];
  iconName: string;
  themeColor: string;
  accentColor: string;
  badge?: string;
  rating: number;
  playsCount: number;
  bannerBg: string;
  featured?: boolean;
  rewardRate?: string; // e.g. "Earn up to $0.40 / match"
  isCustom?: boolean;
  customConfig?: CustomGameConfig;
  playStoreDownloads?: string; // e.g. "1B+", "500M+", "100M+"
  playStoreRank?: number; // e.g. 1, 2, 3
  isEditorsChoice?: boolean;
  contentRating?: string; // e.g. "Everyone 3+", "Teen 12+"
  packageSize?: string; // e.g. "Instant Play (18 MB)"
}

export interface UserAccount {
  id: string;
  email: string;
  gamerTag: string;
  avatar: string;
  isGuest: boolean;
  provider: 'local' | 'google' | 'guest';
  createdAt: string;
  lastLoginAt: string;
  password?: string;
  token?: string;
  dataSnapshot?: {
    profile: GamerProfile;
    stats: GameStats;
    achievements: Achievement[];
    wallet: UserWallet;
    transactions: CashRewardTransaction[];
    withdrawals: WithdrawalRequest[];
  };
}

export interface GamerProfile {
  id?: string;
  email?: string;
  isLoggedIn?: boolean;
  isGuest?: boolean;
  gamerTag: string;
  avatar: string;
  title: string;
  xp: number;
  level: number;
  joinedDate: string;
  totalPlayTimeSeconds: number;
  gamesPlayedCount: number;
}

export interface GameStats {
  [gameId: string]: {
    highScore: number;
    timesPlayed: number;
    lastPlayed?: string;
    cashEarned?: number;
  };
}

export interface ToastNotification {
  id: string;
  type: 'achievement' | 'level_up' | 'quest' | 'cash_reward' | 'social_invite';
  title: string;
  subtitle: string;
  xp?: number;
  cash?: number;
  coins?: number;
  icon?: string;
}

export type NotificationCategory = 'reward' | 'achievement' | 'mission' | 'social' | 'system';

export interface AppNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  actionLabel?: string;
  targetTab?: NavigationTab;
  gameId?: string;
  focusSection?: 'overview' | 'comments';
  cash?: number;
  coins?: number;
  xp?: number;
}

export type FriendStatus = 'online' | 'in-game' | 'offline';

export interface Friend {
  id: string;
  gamerTag: string;
  avatar: string;
  title: string;
  level: number;
  status: FriendStatus;
  currentGameId?: string;
  currentGameTitle?: string;
  lastSeen: string;
  highScores: Record<string, number>;
  bio: string;
  relation: 'friend' | 'pending_sent' | 'pending_received';
  mutualGamesCount: number;
}

export interface GameInvite {
  id: string;
  friendId: string;
  friendTag: string;
  friendAvatar: string;
  gameId: string;
  gameTitle: string;
  timestamp: string;
  status: 'sent' | 'accepted' | 'declined';
  message?: string;
}

export interface GameCommentReply {
  id: string;
  authorTag: string;
  authorAvatar: string;
  authorLevel: number;
  text: string;
  createdAt: string;
}

export interface GameComment {
  id: string;
  gameId: string;
  authorId: string;
  authorTag: string;
  authorAvatar: string;
  authorLevel: number;
  text: string;
  rating?: number;
  createdAt: string;
  likes: number;
  likedByTags: string[];
  replies: GameCommentReply[];
}

export interface FollowRelation {
  followerTag: string;
  targetTag: string;
  createdAt: string;
}

export interface ExistingPlayer {
  id: string;
  gamerTag: string;
  avatar: string;
  title: string;
  level: number;
  status: FriendStatus;
  bio: string;
  currentGameTitle?: string;
  followersCount: number;
  followingCount: number;
  gamesCreatedCount: number;
  isFollowedByUser: boolean;
  followsUser: boolean;
  source: 'account' | 'friend' | 'creator' | 'leaderboard';
}

