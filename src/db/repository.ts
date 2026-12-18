import { and, avg, count, desc, eq, gte, lt, or, sql, sum } from 'drizzle-orm';
import { db, getPoolStats, pool } from './index.ts';
import {
  users,
  savedAccounts,
  gameScores,
  walletTransactions,
  withdrawals,
  gameComments,
  playerFollows,
  customGames,
  accountSyncSessions,
} from './schema.ts';

function toSafeDbError(label: string, error: unknown): never {
  console.error(`${label}:`, error);
  throw new Error('Database operation failed. Please try again later.', { cause: error });
}

export async function getOrCreateUser(uid: string, email: string) {
  try {
    const result = await db
      .insert(users)
      .values({ uid, email })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, updatedAt: new Date() },
      })
      .returning();
    return result[0];
  } catch (error) {
    toSafeDbError('Database user upsert failed', error);
  }
}

export async function upsertUserProfile(
  uid: string,
  email: string,
  data: {
    gamerTag: string;
    avatar: string;
    title: string;
    xp: number;
    level: number;
    gamesPlayedCount: number;
    totalPlayTimeSeconds: number;
    cashBalance: number;
    coinsBalance: number;
    totalEarnedCash: number;
    totalWithdrawnCash: number;
    dailyStreak: number;
    lastDailySpinDate: string;
    lastStreakClaimDate: string;
  }
) {
  try {
    const result = await db
      .insert(users)
      .values({ uid, email, ...data, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, ...data, updatedAt: new Date() },
      })
      .returning();
    return result[0];
  } catch (error) {
    toSafeDbError('Database profile upsert failed', error);
  }
}

export async function listSavedAccountsForUid(uid: string) {
  try {
    return await db
      .select({
        accountKey: savedAccounts.accountKey,
        gamerTag: savedAccounts.gamerTag,
        email: savedAccounts.email,
        avatar: savedAccounts.avatar,
        provider: savedAccounts.provider,
        isGuest: savedAccounts.isGuest,
        snapshot: savedAccounts.snapshot,
        lastLoginAt: savedAccounts.lastLoginAt,
        createdAt: savedAccounts.createdAt,
      })
      .from(savedAccounts)
      .innerJoin(users, eq(savedAccounts.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(savedAccounts.lastLoginAt))
      .limit(50);
  } catch (error) {
    toSafeDbError('Database list saved accounts failed', error);
  }
}

export async function upsertSavedAccount(
  userId: number,
  data: {
    accountKey: string;
    gamerTag: string;
    email: string;
    avatar: string;
    provider: string;
    isGuest: boolean;
    snapshot?: Record<string, unknown>;
  }
) {
  try {
    const result = await db
      .insert(savedAccounts)
      .values({
        userId,
        ...data,
        lastLoginAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [savedAccounts.userId, savedAccounts.accountKey],
        set: {
          gamerTag: data.gamerTag,
          email: data.email,
          avatar: data.avatar,
          provider: data.provider,
          isGuest: data.isGuest,
          snapshot: data.snapshot ?? null,
          lastLoginAt: new Date(),
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    toSafeDbError('Database upsert saved account failed', error);
  }
}

export async function deleteSavedAccountByKey(userId: number, accountKey: string) {
  try {
    await db
      .delete(savedAccounts)
      .where(and(eq(savedAccounts.userId, userId), eq(savedAccounts.accountKey, accountKey)));
  } catch (error) {
    toSafeDbError('Database delete saved account failed', error);
  }
}

export async function insertGameScore(
  userId: number,
  data: {
    gameId: string;
    gameTitle: string;
    gamerTag: string;
    avatar: string;
    level: number;
    score: number;
    cashEarned: number;
  }
) {
  try {
    const result = await db.insert(gameScores).values({ userId, ...data }).returning();
    return result[0];
  } catch (error) {
    toSafeDbError('Database insert game score failed', error);
  }
}

export async function getLeaderboard(gameId?: string, limitCount = 50) {
  try {
    const baseQuery = db
      .select({
        id: gameScores.id,
        gameId: gameScores.gameId,
        gameTitle: gameScores.gameTitle,
        gamerTag: gameScores.gamerTag,
        avatar: gameScores.avatar,
        level: gameScores.level,
        score: gameScores.score,
        cashEarned: gameScores.cashEarned,
        createdAt: gameScores.createdAt,
      })
      .from(gameScores);

    const rows = gameId
      ? await baseQuery
          .where(eq(gameScores.gameId, gameId))
          .orderBy(desc(gameScores.score))
          .limit(Math.min(100, Math.max(1, limitCount)))
      : await baseQuery
          .orderBy(desc(gameScores.score))
          .limit(Math.min(100, Math.max(1, limitCount)));

    return rows;
  } catch (error) {
    toSafeDbError('Database leaderboard query failed', error);
  }
}

export async function upsertWalletTransaction(
  userId: number,
  data: {
    txKey: string;
    amount: number;
    coins: number;
    type: string;
    description: string;
    gameTitle?: string;
    status: string;
    payoutMethod?: string;
    referenceCode?: string;
  }
) {
  try {
    const result = await db
      .insert(walletTransactions)
      .values({ userId, ...data })
      .onConflictDoUpdate({
        target: [walletTransactions.userId, walletTransactions.txKey],
        set: {
          amount: data.amount,
          coins: data.coins,
          status: data.status,
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    toSafeDbError('Database transaction upsert failed', error);
  }
}

export async function listWalletTransactionsForUid(uid: string) {
  try {
    return await db
      .select({
        txKey: walletTransactions.txKey,
        amount: walletTransactions.amount,
        coins: walletTransactions.coins,
        type: walletTransactions.type,
        description: walletTransactions.description,
        gameTitle: walletTransactions.gameTitle,
        status: walletTransactions.status,
        payoutMethod: walletTransactions.payoutMethod,
        referenceCode: walletTransactions.referenceCode,
        createdAt: walletTransactions.createdAt,
      })
      .from(walletTransactions)
      .innerJoin(users, eq(walletTransactions.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(walletTransactions.createdAt))
      .limit(100);
  } catch (error) {
    toSafeDbError('Database list transactions failed', error);
  }
}

export async function upsertWithdrawal(
  userId: number,
  data: {
    withdrawalKey: string;
    amount: number;
    payoutMethod: string;
    recipientAccount: string;
    status: string;
    referenceCode: string;
  }
) {
  try {
    const result = await db
      .insert(withdrawals)
      .values({ userId, ...data })
      .onConflictDoUpdate({
        target: [withdrawals.userId, withdrawals.withdrawalKey],
        set: { status: data.status },
      })
      .returning();
    return result[0];
  } catch (error) {
    toSafeDbError('Database withdrawal upsert failed', error);
  }
}

export async function listWithdrawalsForUid(uid: string) {
  try {
    return await db
      .select({
        withdrawalKey: withdrawals.withdrawalKey,
        amount: withdrawals.amount,
        payoutMethod: withdrawals.payoutMethod,
        recipientAccount: withdrawals.recipientAccount,
        status: withdrawals.status,
        referenceCode: withdrawals.referenceCode,
        createdAt: withdrawals.createdAt,
      })
      .from(withdrawals)
      .innerJoin(users, eq(withdrawals.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(withdrawals.createdAt))
      .limit(50);
  } catch (error) {
    toSafeDbError('Database list withdrawals failed', error);
  }
}

export async function listGameComments(gameId?: string) {
  try {
    const base = db.select().from(gameComments);
    return gameId
      ? await base.where(eq(gameComments.gameId, gameId)).orderBy(desc(gameComments.createdAt)).limit(100)
      : await base.orderBy(desc(gameComments.createdAt)).limit(100);
  } catch (error) {
    toSafeDbError('Database list comments failed', error);
  }
}

export async function upsertGameComment(
  userId: number,
  data: {
    commentKey: string;
    gameId: string;
    authorTag: string;
    authorAvatar: string;
    authorLevel: number;
    text: string;
    rating?: number;
  }
) {
  try {
    const result = await db
      .insert(gameComments)
      .values({
        userId,
        ...data,
        likes: 0,
        likedByTags: [],
        replies: [],
      })
      .onConflictDoUpdate({
        target: gameComments.commentKey,
        set: { text: data.text, rating: data.rating ?? null },
      })
      .returning();
    return result[0];
  } catch (error) {
    toSafeDbError('Database upsert comment failed', error);
  }
}

export async function addCommentReply(
  commentKey: string,
  reply: {
    id: string;
    authorTag: string;
    authorAvatar: string;
    authorLevel: number;
    text: string;
    createdAt: string;
  }
) {
  try {
    const existingRows = await db
      .select()
      .from(gameComments)
      .where(eq(gameComments.commentKey, commentKey))
      .limit(1);
    const existing = existingRows[0];
    if (!existing) return null;

    const nextReplies = [...(existing.replies || []), reply].slice(-100);
    const updated = await db
      .update(gameComments)
      .set({ replies: nextReplies })
      .where(eq(gameComments.commentKey, commentKey))
      .returning();
    return updated[0];
  } catch (error) {
    toSafeDbError('Database add comment reply failed', error);
  }
}

export async function deleteGameCommentByOwner(userId: number, commentKey: string) {
  try {
    const deleted = await db
      .delete(gameComments)
      .where(and(eq(gameComments.commentKey, commentKey), eq(gameComments.userId, userId)))
      .returning();
    return deleted.length > 0;
  } catch (error) {
    toSafeDbError('Database delete comment failed', error);
  }
}

export async function listFollowsForUid(uid: string) {
  try {
    return await db
      .select({
        followerTag: playerFollows.followerTag,
        targetTag: playerFollows.targetTag,
        createdAt: playerFollows.createdAt,
      })
      .from(playerFollows)
      .innerJoin(users, eq(playerFollows.userId, users.id))
      .where(eq(users.uid, uid))
      .limit(200);
  } catch (error) {
    toSafeDbError('Database list follows failed', error);
  }
}

export async function toggleFollowRecord(userId: number, followerTag: string, targetTag: string) {
  try {
    const existing = await db
      .select()
      .from(playerFollows)
      .where(and(eq(playerFollows.userId, userId), eq(playerFollows.targetTag, targetTag)))
      .limit(1);

    if (existing.length > 0) {
      await db
        .delete(playerFollows)
        .where(and(eq(playerFollows.userId, userId), eq(playerFollows.targetTag, targetTag)));
      return { following: false };
    }

    await db.insert(playerFollows).values({ userId, followerTag, targetTag });
    return { following: true };
  } catch (error) {
    toSafeDbError('Database toggle follow failed', error);
  }
}

export async function listAllCustomGames(limitCount = 100) {
  try {
    return await db
      .select({
        gameKey: customGames.gameKey,
        title: customGames.title,
        subtitle: customGames.subtitle,
        category: customGames.category,
        creatorTag: customGames.creatorTag,
        payload: customGames.payload,
        playsCount: customGames.playsCount,
        createdAt: customGames.createdAt,
        updatedAt: customGames.updatedAt,
      })
      .from(customGames)
      .orderBy(desc(customGames.updatedAt))
      .limit(Math.min(200, Math.max(1, limitCount)));
  } catch (error) {
    toSafeDbError('Database list custom games failed', error);
  }
}

export async function upsertCustomGame(
  userId: number,
  data: {
    gameKey: string;
    title: string;
    subtitle: string;
    category: string;
    creatorTag: string;
    payload: Record<string, unknown>;
    playsCount: number;
  }
) {
  try {
    const existing = await db
      .select({ userId: customGames.userId })
      .from(customGames)
      .where(eq(customGames.gameKey, data.gameKey))
      .limit(1);
    if (existing.length > 0 && existing[0].userId !== userId) {
      return null;
    }

    const result = await db
      .insert(customGames)
      .values({ userId, ...data, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: customGames.gameKey,
        set: {
          title: data.title,
          subtitle: data.subtitle,
          category: data.category,
          creatorTag: data.creatorTag,
          payload: data.payload,
          playsCount: data.playsCount,
          updatedAt: new Date(),
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    toSafeDbError('Database upsert custom game failed', error);
  }
}

export async function deleteCustomGameByOwner(userId: number, gameKey: string) {
  try {
    const deleted = await db
      .delete(customGames)
      .where(and(eq(customGames.gameKey, gameKey), eq(customGames.userId, userId)))
      .returning();
    return deleted.length > 0;
  } catch (error) {
    toSafeDbError('Database delete custom game failed', error);
  }
}

// =========================================================================
// Durable PostgreSQL QR Account Sync Sessions (replaces in-memory Map)
// =========================================================================
export async function purgeExpiredSyncSessions() {
  try {
    await db.delete(accountSyncSessions).where(lt(accountSyncSessions.expiresAt, new Date()));
  } catch (error) {
    console.error('Failed to purge expired sync sessions:', error);
  }
}

export async function createAccountSyncSession(data: {
  token: string;
  code: string;
  mode: 'single' | 'all';
  accountsPayload: Record<string, unknown>[];
  expiresAt: Date;
}) {
  try {
    await purgeExpiredSyncSessions();
    const result = await db.insert(accountSyncSessions).values(data).returning();
    return result[0];
  } catch (error) {
    toSafeDbError('Database create sync session failed', error);
  }
}

export async function findAccountSyncSession(tokenOrCode: string) {
  try {
    await purgeExpiredSyncSessions();
    const normalizedCode = tokenOrCode.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const rows = await db
      .select()
      .from(accountSyncSessions)
      .where(
        or(
          eq(accountSyncSessions.token, tokenOrCode),
          eq(accountSyncSessions.code, normalizedCode)
        )
      )
      .limit(1);
    const session = rows[0];
    if (!session || session.expiresAt.getTime() <= Date.now()) {
      return null;
    }
    return session;
  } catch (error) {
    toSafeDbError('Database lookup sync session failed', error);
  }
}

export async function deleteAccountSyncSession(token: string) {
  try {
    await db.delete(accountSyncSessions).where(eq(accountSyncSessions.token, token));
  } catch (error) {
    toSafeDbError('Database delete sync session failed', error);
  }
}

// =========================================================================
// Cloud SQL Health Check & Database Metrics Dashboard Queries
// Uses strictly parameterized Drizzle queries and never exposes credentials.
// =========================================================================
export function maskEmail(email: string): string {
  const clean = email.trim();
  const atIndex = clean.indexOf('@');
  if (atIndex <= 0) return clean ? '***' : 'Not linked';
  const local = clean.slice(0, atIndex);
  const domain = clean.slice(atIndex + 1);
  if (local.length <= 2) return `${local[0]}***@${domain}`;
  return `${local.slice(0, 2)}***@${domain}`;
}

export function maskRecipient(recipient: string): string {
  const clean = recipient.trim();
  if (!clean) return '—';
  if (clean.includes('@')) return maskEmail(clean);
  if (clean.length <= 4) return '****';
  return `••••${clean.slice(-4)}`;
}

export async function getDatabaseHealth() {
  const startedAt = performance.now();
  const checkedAt = new Date().toISOString();
  try {
    const pingResult = await db.execute<{
      ok: number;
      server_time: string;
      pg_version: string;
      db_size_bytes: string;
      active_connections: number;
    }>(sql`
      SELECT
        1 AS ok,
        NOW()::text AS server_time,
        split_part(version(), ' ', 1) || ' ' || split_part(version(), ' ', 2) AS pg_version,
        pg_database_size(current_database())::text AS db_size_bytes,
        (SELECT count(*)::int FROM pg_stat_activity WHERE datname = current_database()) AS active_connections
    `);
    const latencyMs = Math.max(0, Math.round((performance.now() - startedAt) * 100) / 100);
    const row = pingResult.rows[0];

    return {
      healthy: true,
      status: 'connected' as const,
      latencyMs,
      checkedAt,
      serverTime: row?.server_time || checkedAt,
      engineVersion: row?.pg_version || 'PostgreSQL',
      databaseSizeBytes: Number(row?.db_size_bytes || 0),
      activeConnections: Number(row?.active_connections || 0),
      pool: getPoolStats(),
    };
  } catch (error) {
    console.error('Database health probe failed:', error);
    const latencyMs = Math.max(0, Math.round((performance.now() - startedAt) * 100) / 100);
    return {
      healthy: false,
      status: 'unreachable' as const,
      latencyMs,
      checkedAt,
      serverTime: null,
      engineVersion: 'PostgreSQL',
      databaseSizeBytes: 0,
      activeConnections: 0,
      pool: getPoolStats(),
      error: 'Unable to reach PostgreSQL right now.',
    };
  }
}

export async function getDatabaseMetrics() {
  try {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [
      usersCountRes,
      savedAccountsCountRes,
      scoresCountRes,
      txCountRes,
      withdrawalsCountRes,
      commentsCountRes,
      followsCountRes,
      customGamesCountRes,
      activeSyncRes,
      expiredSyncRes,
      walletAggRes,
      leaderboardAggRes,
      topScoresRows,
      recentGamesRows,
      recentTxCountsByDay,
      recentScoreCountsByDay,
      walletLeadersRows,
      txTypeAggRows,
    ] = await Promise.all([
      db.select({ value: count() }).from(users),
      db.select({ value: count() }).from(savedAccounts),
      db.select({ value: count() }).from(gameScores),
      db.select({ value: count() }).from(walletTransactions),
      db.select({ value: count() }).from(withdrawals),
      db.select({ value: count() }).from(gameComments),
      db.select({ value: count() }).from(playerFollows),
      db.select({ value: count() }).from(customGames),
      db.select({ value: count() }).from(accountSyncSessions).where(gte(accountSyncSessions.expiresAt, now)),
      db.select({ value: count() }).from(accountSyncSessions).where(lt(accountSyncSessions.expiresAt, now)),
      db
        .select({
          totalCashBalance: sum(users.cashBalance),
          totalCoinsBalance: sum(users.coinsBalance),
          totalEarnedCash: sum(users.totalEarnedCash),
          totalWithdrawnCash: sum(users.totalWithdrawnCash),
          avgLevel: avg(users.level),
          totalGamesPlayed: sum(users.gamesPlayedCount),
        })
        .from(users),
      db
        .select({
          gameId: gameScores.gameId,
          gameTitle: gameScores.gameTitle,
          entries: count(),
          topScore: sql<number>`max(${gameScores.score})::int`,
          avgScore: sql<number>`round(avg(${gameScores.score}))::int`,
          totalCashAwarded: sum(gameScores.cashEarned),
        })
        .from(gameScores)
        .groupBy(gameScores.gameId, gameScores.gameTitle)
        .orderBy(desc(count()))
        .limit(25),
      db
        .select({
          id: gameScores.id,
          gameId: gameScores.gameId,
          gameTitle: gameScores.gameTitle,
          gamerTag: gameScores.gamerTag,
          avatar: gameScores.avatar,
          level: gameScores.level,
          score: gameScores.score,
          cashEarned: gameScores.cashEarned,
          createdAt: gameScores.createdAt,
        })
        .from(gameScores)
        .orderBy(desc(gameScores.score), desc(gameScores.createdAt))
        .limit(50),
      db
        .select({
          gameKey: customGames.gameKey,
          title: customGames.title,
          category: customGames.category,
          creatorTag: customGames.creatorTag,
          playsCount: customGames.playsCount,
          updatedAt: customGames.updatedAt,
        })
        .from(customGames)
        .orderBy(desc(customGames.updatedAt))
        .limit(20),
      db
        .select({
          day: sql<string>`to_char(${walletTransactions.createdAt}, 'YYYY-MM-DD')`,
          count: count(),
        })
        .from(walletTransactions)
        .where(gte(walletTransactions.createdAt, sevenDaysAgo))
        .groupBy(sql`to_char(${walletTransactions.createdAt}, 'YYYY-MM-DD')`),
      db
        .select({
          day: sql<string>`to_char(${gameScores.createdAt}, 'YYYY-MM-DD')`,
          count: count(),
        })
        .from(gameScores)
        .where(gte(gameScores.createdAt, sevenDaysAgo))
        .groupBy(sql`to_char(${gameScores.createdAt}, 'YYYY-MM-DD')`),
      // Public non-PII wallet leaderboard aggregates (gamerTag + balances only, no email/uid)
      db
        .select({
          id: users.id,
          gamerTag: users.gamerTag,
          avatar: users.avatar,
          level: users.level,
          cashBalance: users.cashBalance,
          coinsBalance: users.coinsBalance,
          totalEarnedCash: users.totalEarnedCash,
          totalWithdrawnCash: users.totalWithdrawnCash,
          dailyStreak: users.dailyStreak,
          updatedAt: users.updatedAt,
        })
        .from(users)
        .orderBy(desc(users.totalEarnedCash), desc(users.cashBalance))
        .limit(25),
      db
        .select({
          type: walletTransactions.type,
          count: count(),
          totalAmount: sum(walletTransactions.amount),
          totalCoins: sum(walletTransactions.coins),
        })
        .from(walletTransactions)
        .groupBy(walletTransactions.type)
        .orderBy(desc(count())),
    ]);

    const txByDayMap = new Map(recentTxCountsByDay.map(r => [r.day, Number(r.count)]));
    const scoreByDayMap = new Map(recentScoreCountsByDay.map(r => [r.day, Number(r.count)]));
    const activityLast7Days: Array<{ date: string; scores: number; transactions: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().slice(0, 10);
      activityLast7Days.push({
        date: key,
        scores: scoreByDayMap.get(key) || 0,
        transactions: txByDayMap.get(key) || 0,
      });
    }

    const walletAgg = walletAggRes[0];
    const tableCounts = [
      { table: 'users', label: 'Player Profiles', domain: 'Accounts', rows: Number(usersCountRes[0]?.value || 0) },
      { table: 'saved_accounts', label: 'Saved Account Snapshots', domain: 'Accounts', rows: Number(savedAccountsCountRes[0]?.value || 0) },
      { table: 'game_scores', label: 'Leaderboard Scores', domain: 'Leaderboards', rows: Number(scoresCountRes[0]?.value || 0) },
      { table: 'wallet_transactions', label: 'Wallet Transactions', domain: 'Wallets', rows: Number(txCountRes[0]?.value || 0) },
      { table: 'withdrawals', label: 'Payout Withdrawals', domain: 'Wallets', rows: Number(withdrawalsCountRes[0]?.value || 0) },
      { table: 'game_comments', label: 'Game Comments', domain: 'Community', rows: Number(commentsCountRes[0]?.value || 0) },
      { table: 'player_follows', label: 'Player Follows', domain: 'Community', rows: Number(followsCountRes[0]?.value || 0) },
      { table: 'custom_games', label: 'Creator Studio Games', domain: 'Creator', rows: Number(customGamesCountRes[0]?.value || 0) },
      { table: 'account_sync_sessions', label: 'Active QR Sync Links', domain: 'Sync', rows: Number(activeSyncRes[0]?.value || 0) },
    ];

    const totalRows = tableCounts.reduce((acc, item) => acc + item.rows, 0);

    return {
      generatedAt: now.toISOString(),
      totalRows,
      tableCounts,
      syncSessions: {
        active: Number(activeSyncRes[0]?.value || 0),
        expiredPendingCleanup: Number(expiredSyncRes[0]?.value || 0),
      },
      walletTotals: {
        cashBalance: Number(walletAgg?.totalCashBalance || 0),
        coinsBalance: Number(walletAgg?.totalCoinsBalance || 0),
        totalEarnedCash: Number(walletAgg?.totalEarnedCash || 0),
        totalWithdrawnCash: Number(walletAgg?.totalWithdrawnCash || 0),
        averageLevel: Math.round((Number(walletAgg?.avgLevel || 0) + Number.EPSILON) * 10) / 10,
        totalGamesPlayed: Number(walletAgg?.totalGamesPlayed || 0),
      },
      transactionBreakdown: txTypeAggRows.map(r => ({
        type: r.type,
        count: Number(r.count || 0),
        totalAmount: Number(r.totalAmount || 0),
        totalCoins: Number(r.totalCoins || 0),
      })),
      walletOverview: walletLeadersRows,
      gameLeaderboards: leaderboardAggRes.map(g => ({
        gameId: g.gameId,
        gameTitle: g.gameTitle || g.gameId,
        entries: Number(g.entries || 0),
        topScore: Number(g.topScore || 0),
        avgScore: Number(g.avgScore || 0),
        totalCashAwarded: Number(g.totalCashAwarded || 0),
      })),
      topScores: topScoresRows,
      customGames: recentGamesRows,
      activityLast7Days,
    };
  } catch (error) {
    toSafeDbError('Database metrics query failed', error);
  }
}

export async function getScopedAccountInspection(uid: string, isAdmin: boolean) {
  try {
    if (isAdmin) {
      const [accountRows, savedRows, txRows, withdrawalRows] = await Promise.all([
        db
          .select({
            id: users.id,
            email: users.email,
            gamerTag: users.gamerTag,
            avatar: users.avatar,
            title: users.title,
            xp: users.xp,
            level: users.level,
            gamesPlayedCount: users.gamesPlayedCount,
            totalPlayTimeSeconds: users.totalPlayTimeSeconds,
            cashBalance: users.cashBalance,
            coinsBalance: users.coinsBalance,
            totalEarnedCash: users.totalEarnedCash,
            totalWithdrawnCash: users.totalWithdrawnCash,
            dailyStreak: users.dailyStreak,
            createdAt: users.createdAt,
            updatedAt: users.updatedAt,
          })
          .from(users)
          .orderBy(desc(users.updatedAt))
          .limit(100),
        db
          .select({
            id: savedAccounts.id,
            userId: savedAccounts.userId,
            accountKey: savedAccounts.accountKey,
            gamerTag: savedAccounts.gamerTag,
            email: savedAccounts.email,
            avatar: savedAccounts.avatar,
            provider: savedAccounts.provider,
            isGuest: savedAccounts.isGuest,
            lastLoginAt: savedAccounts.lastLoginAt,
            createdAt: savedAccounts.createdAt,
          })
          .from(savedAccounts)
          .orderBy(desc(savedAccounts.lastLoginAt))
          .limit(100),
        db
          .select({
            txKey: walletTransactions.txKey,
            userId: walletTransactions.userId,
            amount: walletTransactions.amount,
            coins: walletTransactions.coins,
            type: walletTransactions.type,
            description: walletTransactions.description,
            gameTitle: walletTransactions.gameTitle,
            status: walletTransactions.status,
            payoutMethod: walletTransactions.payoutMethod,
            referenceCode: walletTransactions.referenceCode,
            createdAt: walletTransactions.createdAt,
          })
          .from(walletTransactions)
          .orderBy(desc(walletTransactions.createdAt))
          .limit(100),
        db
          .select({
            withdrawalKey: withdrawals.withdrawalKey,
            userId: withdrawals.userId,
            amount: withdrawals.amount,
            payoutMethod: withdrawals.payoutMethod,
            recipientAccount: withdrawals.recipientAccount,
            status: withdrawals.status,
            referenceCode: withdrawals.referenceCode,
            createdAt: withdrawals.createdAt,
          })
          .from(withdrawals)
          .orderBy(desc(withdrawals.createdAt))
          .limit(50),
      ]);

      return {
        scope: 'admin' as const,
        accounts: accountRows.map(a => ({ ...a, maskedEmail: maskEmail(a.email), email: undefined })),
        savedAccounts: savedRows.map(s => ({ ...s, maskedEmail: maskEmail(s.email), email: undefined })),
        transactions: txRows,
        withdrawals: withdrawalRows.map(w => ({
          ...w,
          maskedRecipient: maskRecipient(w.recipientAccount),
          recipientAccount: undefined,
        })),
      };
    }

    const userRows = await db
      .select({
        id: users.id,
        email: users.email,
        gamerTag: users.gamerTag,
        avatar: users.avatar,
        title: users.title,
        xp: users.xp,
        level: users.level,
        gamesPlayedCount: users.gamesPlayedCount,
        totalPlayTimeSeconds: users.totalPlayTimeSeconds,
        cashBalance: users.cashBalance,
        coinsBalance: users.coinsBalance,
        totalEarnedCash: users.totalEarnedCash,
        totalWithdrawnCash: users.totalWithdrawnCash,
        dailyStreak: users.dailyStreak,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    const own = userRows[0];
    if (!own) {
      return {
        scope: 'self' as const,
        accounts: [],
        savedAccounts: [],
        transactions: [],
        withdrawals: [],
      };
    }

    const [savedRows, txRows, withdrawalRows] = await Promise.all([
      db
        .select({
          id: savedAccounts.id,
          userId: savedAccounts.userId,
          accountKey: savedAccounts.accountKey,
          gamerTag: savedAccounts.gamerTag,
          email: savedAccounts.email,
          avatar: savedAccounts.avatar,
          provider: savedAccounts.provider,
          isGuest: savedAccounts.isGuest,
          lastLoginAt: savedAccounts.lastLoginAt,
          createdAt: savedAccounts.createdAt,
        })
        .from(savedAccounts)
        .where(eq(savedAccounts.userId, own.id))
        .orderBy(desc(savedAccounts.lastLoginAt))
        .limit(50),
      db
        .select({
          txKey: walletTransactions.txKey,
          userId: walletTransactions.userId,
          amount: walletTransactions.amount,
          coins: walletTransactions.coins,
          type: walletTransactions.type,
          description: walletTransactions.description,
          gameTitle: walletTransactions.gameTitle,
          status: walletTransactions.status,
          payoutMethod: walletTransactions.payoutMethod,
          referenceCode: walletTransactions.referenceCode,
          createdAt: walletTransactions.createdAt,
        })
        .from(walletTransactions)
        .where(eq(walletTransactions.userId, own.id))
        .orderBy(desc(walletTransactions.createdAt))
        .limit(100),
      db
        .select({
          withdrawalKey: withdrawals.withdrawalKey,
          userId: withdrawals.userId,
          amount: withdrawals.amount,
          payoutMethod: withdrawals.payoutMethod,
          recipientAccount: withdrawals.recipientAccount,
          status: withdrawals.status,
          referenceCode: withdrawals.referenceCode,
          createdAt: withdrawals.createdAt,
        })
        .from(withdrawals)
        .where(eq(withdrawals.userId, own.id))
        .orderBy(desc(withdrawals.createdAt))
        .limit(50),
    ]);

    return {
      scope: 'self' as const,
      accounts: [{ ...own, maskedEmail: maskEmail(own.email), email: undefined }],
      savedAccounts: savedRows.map(s => ({ ...s, maskedEmail: maskEmail(s.email), email: undefined })),
      transactions: txRows,
      withdrawals: withdrawalRows.map(w => ({
        ...w,
        maskedRecipient: maskRecipient(w.recipientAccount),
        recipientAccount: undefined,
      })),
    };
  } catch (error) {
    toSafeDbError('Database scoped account inspection failed', error);
  }
}

export const EXPORTABLE_TABLES = [
  'users',
  'saved_accounts',
  'game_scores',
  'wallet_transactions',
  'withdrawals',
  'game_comments',
  'player_follows',
  'custom_games',
] as const;

export type ExportableTable = (typeof EXPORTABLE_TABLES)[number];
export type ExportTableSelection = 'all' | ExportableTable;

const EXPORT_ROW_LIMIT = 5000;

function stripSensitiveKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stripSensitiveKeys);
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const lower = k.toLowerCase();
      if (lower === 'password' || lower === 'token' || lower === 'accesstoken' || lower === 'refreshtoken') {
        continue;
      }
      out[k] = stripSensitiveKeys(v);
    }
    return out;
  }
  return value;
}

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let str: string;
  if (value instanceof Date) {
    str = value.toISOString();
  } else if (typeof value === 'object') {
    str = JSON.stringify(stripSensitiveKeys(value));
  } else {
    str = String(value);
  }

  // Prevent spreadsheet formula injection when opened in Excel or Google Sheets
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }

  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function serializeRowsToCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return '';
  const columnSet = new Set<string>();
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      columnSet.add(key);
    }
  }
  const columns = Array.from(columnSet);
  const headerLine = columns.map(escapeCsvCell).join(',');
  const dataLines = rows.map(row => columns.map(col => escapeCsvCell(row[col])).join(','));
  return [headerLine, ...dataLines].join('\r\n');
}

export async function exportDatabaseData(
  uid: string,
  isAdmin: boolean,
  selection: ExportTableSelection
) {
  try {
    const requestedTables: ExportableTable[] =
      selection === 'all' ? [...EXPORTABLE_TABLES] : [selection];

    let scopedUserId: number | null = null;
    if (!isAdmin) {
      const userRows = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.uid, uid))
        .limit(1);
      scopedUserId = userRows[0]?.id ?? null;
    }

    const tables: Record<string, Record<string, unknown>[]> = {};
    const rowCounts: Record<string, number> = {};

    const shouldExport = (t: ExportableTable) => requestedTables.includes(t);

    if (shouldExport('users')) {
      const rows = isAdmin
        ? await db.select().from(users).orderBy(desc(users.updatedAt)).limit(EXPORT_ROW_LIMIT)
        : scopedUserId !== null
        ? await db.select().from(users).where(eq(users.id, scopedUserId)).limit(1)
        : [];
      tables.users = rows.map(r => stripSensitiveKeys(r) as Record<string, unknown>);
      rowCounts.users = tables.users.length;
    }

    if (shouldExport('saved_accounts')) {
      const rows = isAdmin
        ? await db.select().from(savedAccounts).orderBy(desc(savedAccounts.lastLoginAt)).limit(EXPORT_ROW_LIMIT)
        : scopedUserId !== null
        ? await db
            .select()
            .from(savedAccounts)
            .where(eq(savedAccounts.userId, scopedUserId))
            .orderBy(desc(savedAccounts.lastLoginAt))
            .limit(EXPORT_ROW_LIMIT)
        : [];
      tables.saved_accounts = rows.map(r => stripSensitiveKeys(r) as Record<string, unknown>);
      rowCounts.saved_accounts = tables.saved_accounts.length;
    }

    if (shouldExport('game_scores')) {
      const rows = isAdmin
        ? await db.select().from(gameScores).orderBy(desc(gameScores.createdAt)).limit(EXPORT_ROW_LIMIT)
        : scopedUserId !== null
        ? await db
            .select()
            .from(gameScores)
            .where(eq(gameScores.userId, scopedUserId))
            .orderBy(desc(gameScores.createdAt))
            .limit(EXPORT_ROW_LIMIT)
        : [];
      tables.game_scores = rows.map(r => stripSensitiveKeys(r) as Record<string, unknown>);
      rowCounts.game_scores = tables.game_scores.length;
    }

    if (shouldExport('wallet_transactions')) {
      const rows = isAdmin
        ? await db
            .select()
            .from(walletTransactions)
            .orderBy(desc(walletTransactions.createdAt))
            .limit(EXPORT_ROW_LIMIT)
        : scopedUserId !== null
        ? await db
            .select()
            .from(walletTransactions)
            .where(eq(walletTransactions.userId, scopedUserId))
            .orderBy(desc(walletTransactions.createdAt))
            .limit(EXPORT_ROW_LIMIT)
        : [];
      tables.wallet_transactions = rows.map(r => stripSensitiveKeys(r) as Record<string, unknown>);
      rowCounts.wallet_transactions = tables.wallet_transactions.length;
    }

    if (shouldExport('withdrawals')) {
      const rows = isAdmin
        ? await db.select().from(withdrawals).orderBy(desc(withdrawals.createdAt)).limit(EXPORT_ROW_LIMIT)
        : scopedUserId !== null
        ? await db
            .select()
            .from(withdrawals)
            .where(eq(withdrawals.userId, scopedUserId))
            .orderBy(desc(withdrawals.createdAt))
            .limit(EXPORT_ROW_LIMIT)
        : [];
      tables.withdrawals = rows.map(r => stripSensitiveKeys(r) as Record<string, unknown>);
      rowCounts.withdrawals = tables.withdrawals.length;
    }

    if (shouldExport('game_comments')) {
      const rows = isAdmin
        ? await db.select().from(gameComments).orderBy(desc(gameComments.createdAt)).limit(EXPORT_ROW_LIMIT)
        : scopedUserId !== null
        ? await db
            .select()
            .from(gameComments)
            .where(eq(gameComments.userId, scopedUserId))
            .orderBy(desc(gameComments.createdAt))
            .limit(EXPORT_ROW_LIMIT)
        : [];
      tables.game_comments = rows.map(r => stripSensitiveKeys(r) as Record<string, unknown>);
      rowCounts.game_comments = tables.game_comments.length;
    }

    if (shouldExport('player_follows')) {
      const rows = isAdmin
        ? await db.select().from(playerFollows).orderBy(desc(playerFollows.createdAt)).limit(EXPORT_ROW_LIMIT)
        : scopedUserId !== null
        ? await db
            .select()
            .from(playerFollows)
            .where(eq(playerFollows.userId, scopedUserId))
            .orderBy(desc(playerFollows.createdAt))
            .limit(EXPORT_ROW_LIMIT)
        : [];
      tables.player_follows = rows.map(r => stripSensitiveKeys(r) as Record<string, unknown>);
      rowCounts.player_follows = tables.player_follows.length;
    }

    if (shouldExport('custom_games')) {
      const rows = isAdmin
        ? await db.select().from(customGames).orderBy(desc(customGames.updatedAt)).limit(EXPORT_ROW_LIMIT)
        : scopedUserId !== null
        ? await db
            .select()
            .from(customGames)
            .where(eq(customGames.userId, scopedUserId))
            .orderBy(desc(customGames.updatedAt))
            .limit(EXPORT_ROW_LIMIT)
        : [];
      tables.custom_games = rows.map(r => stripSensitiveKeys(r) as Record<string, unknown>);
      rowCounts.custom_games = tables.custom_games.length;
    }

    const totalRows = Object.values(rowCounts).reduce((sumRows, n) => sumRows + n, 0);

    return {
      exportedAt: new Date().toISOString(),
      engine: 'PostgreSQL',
      scope: isAdmin ? ('admin' as const) : ('self' as const),
      selection,
      rowLimitPerTable: EXPORT_ROW_LIMIT,
      totalRows,
      rowCounts,
      tables,
    };
  } catch (error) {
    toSafeDbError('Database backup export failed', error);
  }
}

// =========================================================================
// Admin Raw SQL Query Execution Console
// Enforces verified admin role upstream, single-statement validation,
// DDL/system blocklist, 5s PostgreSQL statement_timeout, and READ ONLY
// transactions by default.
// =========================================================================
const MAX_SQL_LENGTH = 8000;
const MAX_SQL_ROWS = 500;
const SQL_STATEMENT_TIMEOUT_MS = 5000;

const BLOCKED_SQL_KEYWORDS = [
  'DROP',
  'TRUNCATE',
  'ALTER',
  'CREATE',
  'GRANT',
  'REVOKE',
  'COPY',
  'VACUUM',
  'ANALYZE',
  'CLUSTER',
  'REINDEX',
  'COMMENT',
  'SECURITY',
  'LOCK',
  'LISTEN',
  'NOTIFY',
  'UNLISTEN',
  'LOAD',
  'CHECKPOINT',
  'DISCARD',
  'PREPARE',
  'EXECUTE',
  'DEALLOCATE',
  'DO',
  'CALL',
  'RESET',
  'SET_CONFIG',
  'PG_SLEEP',
  'PG_READ_FILE',
  'PG_READ_BINARY_FILE',
  'PG_WRITE_FILE',
  'PG_LS_DIR',
  'PG_STAT_FILE',
  'PG_TERMINATE_BACKEND',
  'PG_CANCEL_BACKEND',
  'PG_RELOAD_CONF',
  'PG_ROTATE_LOGFILE',
  'LO_IMPORT',
  'LO_EXPORT',
  'DBLINK',
];

const BLOCKED_SQL_REGEX = new RegExp(`\\b(${Array.from(new Set(BLOCKED_SQL_KEYWORDS)).join('|')})\\b`, 'i');

function stripCommentsAndStringsForValidation(raw: string): string {
  // Replace single-quoted strings, dollar-quoted strings, and SQL comments with spaces
  // so validation checks SQL keywords accurately without triggering on literal text values.
  return raw
    .replace(/--[^\n]*/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' __DOLLAR_STR__ ')
    .replace(/'(?:''|[^'])*'/g, " '' ");
}

function hasMultipleStatements(stripped: string): boolean {
  const trimmed = stripped.trim();
  const withoutTrailingSemi = trimmed.replace(/;+\s*$/, '');
  return withoutTrailingSemi.includes(';');
}

function sanitizeSqlConsoleError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  // Strip any accidental connection strings or host/port hints
  return raw
    .replace(/postgres(?:ql)?:\/\/\S+/gi, '[redacted]')
    .replace(/(password|pwd)\s*=\s*\S+/gi, '$1=[redacted]')
    .slice(0, 400);
}

function sanitizeConsoleCell(colName: string, value: unknown): unknown {
  const lower = colName.toLowerCase();
  if (lower === 'password' || lower === 'token' || lower === 'accesstoken' || lower === 'refreshtoken') {
    return '[redacted]';
  }
  return stripSensitiveKeys(value);
}

export async function executeAdminSqlQuery(
  rawQuery: string,
  mode: 'read' | 'write' = 'read'
): Promise<{
  columns: string[];
  rows: Record<string, unknown>[];
  rowCount: number;
  returnedRows: number;
  truncated: boolean;
  command: string;
  durationMs: number;
  mode: 'read' | 'write';
  executedAt: string;
}> {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    throw new Error('Please enter a SQL query to run.');
  }
  if (trimmed.length > MAX_SQL_LENGTH) {
    throw new Error(`Query exceeds the ${MAX_SQL_LENGTH.toLocaleString()} character limit.`);
  }

  const stripped = stripCommentsAndStringsForValidation(trimmed);
  if (hasMultipleStatements(stripped)) {
    throw new Error('Only a single SQL statement is allowed per execution.');
  }

  const normalizedSql = trimmed.replace(/;+\s*$/, '').trim();
  const strippedNormalized = stripped.replace(/;+\s*$/, '').trim();
  if (!strippedNormalized) {
    throw new Error('Query contains no executable SQL.');
  }

  const blockedMatch = strippedNormalized.match(BLOCKED_SQL_REGEX);
  if (blockedMatch) {
    throw new Error(
      `Statement keyword "${blockedMatch[1].toUpperCase()}" is disabled in the query console for safety.`
    );
  }

  // Disallow dollar-quoted blocks that could obfuscate PL/pgSQL
  if (strippedNormalized.includes('__DOLLAR_STR__')) {
    throw new Error('Dollar-quoted SQL blocks are not allowed in the query console.');
  }

  const firstKeywordMatch = strippedNormalized.match(/^([a-zA-Z]+)/);
  const firstKeyword = (firstKeywordMatch?.[1] || '').toUpperCase();

  if (mode === 'read') {
    const allowedReadStarters = new Set(['SELECT', 'WITH', 'EXPLAIN', 'SHOW', 'VALUES', 'TABLE']);
    if (!allowedReadStarters.has(firstKeyword)) {
      throw new Error(
        `Read-only mode only permits SELECT, WITH, EXPLAIN, SHOW, VALUES, or TABLE queries. Switch to Write (DML) mode to run ${firstKeyword || 'modifying'} statements.`
      );
    }
    if (/\b(INSERT|UPDATE|DELETE)\b/i.test(strippedNormalized)) {
      throw new Error('Read-only mode cannot execute INSERT, UPDATE, or DELETE statements.');
    }
  } else {
    const allowedWriteStarters = new Set([
      'SELECT',
      'WITH',
      'EXPLAIN',
      'INSERT',
      'UPDATE',
      'DELETE',
    ]);
    if (!allowedWriteStarters.has(firstKeyword)) {
      throw new Error(
        `Write (DML) mode only permits SELECT, WITH, EXPLAIN, INSERT, UPDATE, or DELETE statements.`
      );
    }
  }

  const client = await pool.connect();
  const startedAt = performance.now();
  const executedAt = new Date().toISOString();

  try {
    await client.query(mode === 'read' ? 'BEGIN READ ONLY' : 'BEGIN');
    await client.query(`SET LOCAL statement_timeout = '${SQL_STATEMENT_TIMEOUT_MS}'`);

    const result = await client.query(normalizedSql);

    await client.query(mode === 'read' ? 'ROLLBACK' : 'COMMIT');

    const durationMs = Math.max(0, Math.round((performance.now() - startedAt) * 100) / 100);
    const columns = (result.fields || []).map(f => f.name);
    const allRows = Array.isArray(result.rows) ? result.rows : [];
    const truncated = allRows.length > MAX_SQL_ROWS;
    const slicedRows = allRows.slice(0, MAX_SQL_ROWS).map(row => {
      const clean: Record<string, unknown> = {};
      for (const col of columns) {
        clean[col] = sanitizeConsoleCell(col, row[col]);
      }
      return clean;
    });

    return {
      columns,
      rows: slicedRows,
      rowCount: typeof result.rowCount === 'number' ? result.rowCount : allRows.length,
      returnedRows: slicedRows.length,
      truncated,
      command: result.command || firstKeyword,
      durationMs,
      mode,
      executedAt,
    };
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // ignore rollback error after failed query
    }
    const err = new Error(sanitizeSqlConsoleError(error), { cause: error });
    (err as Error & { isQueryError?: boolean }).isQueryError = true;
    throw err;
  } finally {
    client.release();
  }
}
