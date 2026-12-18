import {
  pgTable,
  serial,
  text,
  integer,
  doublePrecision,
  boolean,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().default(''),
  gamerTag: text('gamer_tag').notNull().default('SonePlayerOne'),
  avatar: text('avatar').notNull().default('controller'),
  title: text('title').notNull().default('Novice Gamer'),
  xp: integer('xp').notNull().default(0),
  level: integer('level').notNull().default(1),
  gamesPlayedCount: integer('games_played_count').notNull().default(0),
  totalPlayTimeSeconds: integer('total_play_time_seconds').notNull().default(0),
  cashBalance: doublePrecision('cash_balance').notNull().default(0),
  coinsBalance: integer('coins_balance').notNull().default(0),
  totalEarnedCash: doublePrecision('total_earned_cash').notNull().default(0),
  totalWithdrawnCash: doublePrecision('total_withdrawn_cash').notNull().default(0),
  dailyStreak: integer('daily_streak').notNull().default(0),
  lastDailySpinDate: text('last_daily_spin_date').notNull().default(''),
  lastStreakClaimDate: text('last_streak_claim_date').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const savedAccounts = pgTable(
  'saved_accounts',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    accountKey: text('account_key').notNull(),
    gamerTag: text('gamer_tag').notNull(),
    email: text('email').notNull().default(''),
    avatar: text('avatar').notNull().default('controller'),
    provider: text('provider').notNull().default('local'),
    isGuest: boolean('is_guest').notNull().default(false),
    snapshot: jsonb('snapshot').$type<Record<string, unknown>>(),
    lastLoginAt: timestamp('last_login_at').defaultNow().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  table => [uniqueIndex('saved_accounts_user_key_idx').on(table.userId, table.accountKey)]
);

export const gameScores = pgTable(
  'game_scores',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    gameId: text('game_id').notNull(),
    gameTitle: text('game_title').notNull().default(''),
    gamerTag: text('gamer_tag').notNull(),
    avatar: text('avatar').notNull().default('controller'),
    level: integer('level').notNull().default(1),
    score: integer('score').notNull(),
    cashEarned: doublePrecision('cash_earned').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  table => [index('game_scores_game_score_idx').on(table.gameId, table.score)]
);

export const walletTransactions = pgTable(
  'wallet_transactions',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    txKey: text('tx_key').notNull(),
    amount: doublePrecision('amount').notNull(),
    coins: integer('coins').notNull().default(0),
    type: text('type').notNull(),
    description: text('description').notNull(),
    gameTitle: text('game_title'),
    status: text('status').notNull().default('completed'),
    payoutMethod: text('payout_method'),
    referenceCode: text('reference_code'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  table => [uniqueIndex('wallet_tx_user_key_idx').on(table.userId, table.txKey)]
);

export const withdrawals = pgTable(
  'withdrawals',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    withdrawalKey: text('withdrawal_key').notNull(),
    amount: doublePrecision('amount').notNull(),
    payoutMethod: text('payout_method').notNull(),
    recipientAccount: text('recipient_account').notNull(),
    status: text('status').notNull().default('completed'),
    referenceCode: text('reference_code').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  table => [uniqueIndex('withdrawals_user_key_idx').on(table.userId, table.withdrawalKey)]
);

export const gameComments = pgTable(
  'game_comments',
  {
    id: serial('id').primaryKey(),
    commentKey: text('comment_key').notNull().unique(),
    gameId: text('game_id').notNull(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    authorTag: text('author_tag').notNull(),
    authorAvatar: text('author_avatar').notNull().default('controller'),
    authorLevel: integer('author_level').notNull().default(1),
    text: text('text').notNull(),
    rating: integer('rating'),
    likes: integer('likes').notNull().default(0),
    likedByTags: jsonb('liked_by_tags').$type<string[]>().notNull().default([]),
    replies: jsonb('replies')
      .$type<
        Array<{
          id: string;
          authorTag: string;
          authorAvatar: string;
          authorLevel: number;
          text: string;
          createdAt: string;
        }>
      >()
      .notNull()
      .default([]),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  table => [index('game_comments_game_idx').on(table.gameId)]
);

export const playerFollows = pgTable(
  'player_follows',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    followerTag: text('follower_tag').notNull(),
    targetTag: text('target_tag').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  table => [uniqueIndex('player_follows_user_target_idx').on(table.userId, table.targetTag)]
);

export const customGames = pgTable('custom_games', {
  id: serial('id').primaryKey(),
  gameKey: text('game_key').notNull().unique(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  subtitle: text('subtitle').notNull().default(''),
  category: text('category').notNull().default('Arcade'),
  creatorTag: text('creator_tag').notNull(),
  payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
  playsCount: integer('plays_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const accountSyncSessions = pgTable(
  'account_sync_sessions',
  {
    id: serial('id').primaryKey(),
    token: text('token').notNull().unique(),
    code: text('code').notNull().unique(),
    mode: text('mode').notNull().default('single'),
    accountsPayload: jsonb('accounts_payload').$type<Record<string, unknown>[]>().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    expiresAt: timestamp('expires_at').notNull(),
  },
  table => [index('account_sync_expires_idx').on(table.expiresAt)]
);
