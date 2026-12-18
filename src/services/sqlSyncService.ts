import { auth } from './googleDriveService';
import type {
  CashRewardTransaction,
  GameComment,
  GameItem,
  GamerProfile,
  UserAccount,
  UserWallet,
  WithdrawalRequest,
} from '../types';

/**
 * Sends an authenticated request using a short-lived Firebase ID token fetched on demand.
 * Never persists raw ID tokens in localStorage or sessionStorage.
 */
async function authFetch(input: string, init: RequestInit = {}): Promise<Response | null> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) return null;

  const token = await user.getIdToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}

export async function sqlSyncProfile(profile: GamerProfile, wallet: UserWallet): Promise<void> {
  try {
    await authFetch('/api/sql/profile', {
      method: 'PUT',
      body: JSON.stringify({
        gamerTag: profile.gamerTag,
        avatar: profile.avatar,
        title: profile.title,
        xp: profile.xp,
        level: profile.level,
        gamesPlayedCount: profile.gamesPlayedCount,
        totalPlayTimeSeconds: profile.totalPlayTimeSeconds,
        cashBalance: wallet.cashBalance,
        coinsBalance: wallet.coinsBalance,
        totalEarnedCash: wallet.totalEarnedCash,
        totalWithdrawnCash: wallet.totalWithdrawnCash,
        dailyStreak: wallet.dailyStreak,
        lastDailySpinDate: wallet.lastDailySpinDate || '',
        lastStreakClaimDate: wallet.lastStreakClaimDate || '',
      }),
    });
  } catch (err) {
    console.error('SQL profile sync skipped:', err);
  }
}

export async function sqlSyncSavedAccount(account: UserAccount): Promise<void> {
  try {
    const sanitized = {
      id: account.id,
      email: account.email,
      gamerTag: account.gamerTag,
      avatar: account.avatar,
      isGuest: account.isGuest,
      provider: account.provider,
      createdAt: account.createdAt,
      lastLoginAt: account.lastLoginAt,
      ...(account.dataSnapshot ? { dataSnapshot: account.dataSnapshot } : {}),
    };
    await authFetch('/api/sql/saved-accounts', {
      method: 'POST',
      body: JSON.stringify(sanitized),
    });
  } catch (err) {
    console.error('SQL saved account sync skipped:', err);
  }
}

export async function sqlDeleteSavedAccount(accountKey: string): Promise<void> {
  try {
    await authFetch(`/api/sql/saved-accounts/${encodeURIComponent(accountKey)}`, {
      method: 'DELETE',
    });
  } catch (err) {
    console.error('SQL saved account delete skipped:', err);
  }
}

export async function sqlRecordScore(params: {
  gameId: string;
  gameTitle: string;
  gamerTag: string;
  avatar: string;
  level: number;
  score: number;
  cashEarned: number;
}): Promise<void> {
  try {
    await authFetch('/api/sql/scores', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  } catch (err) {
    console.error('SQL score sync skipped:', err);
  }
}

export async function sqlRecordTransaction(tx: CashRewardTransaction): Promise<void> {
  try {
    await authFetch('/api/sql/transactions', {
      method: 'POST',
      body: JSON.stringify({
        id: tx.id,
        amount: tx.amount,
        coins: tx.coins,
        type: tx.type,
        description: tx.description,
        gameTitle: tx.gameTitle,
        status: tx.status,
        payoutMethod: tx.payoutMethod,
        referenceCode: tx.referenceCode,
      }),
    });
  } catch (err) {
    console.error('SQL transaction sync skipped:', err);
  }
}

export async function sqlRecordWithdrawal(w: WithdrawalRequest): Promise<void> {
  try {
    await authFetch('/api/sql/withdrawals', {
      method: 'POST',
      body: JSON.stringify(w),
    });
  } catch (err) {
    console.error('SQL withdrawal sync skipped:', err);
  }
}

export async function sqlPostComment(comment: GameComment): Promise<void> {
  try {
    await authFetch('/api/sql/comments', {
      method: 'POST',
      body: JSON.stringify({
        id: comment.id,
        gameId: comment.gameId,
        authorTag: comment.authorTag,
        authorAvatar: comment.authorAvatar,
        authorLevel: comment.authorLevel,
        text: comment.text,
        rating: comment.rating,
      }),
    });
  } catch (err) {
    console.error('SQL comment sync skipped:', err);
  }
}

export async function sqlPostCommentReply(
  commentKey: string,
  reply: { authorTag: string; authorAvatar: string; authorLevel: number; text: string }
): Promise<void> {
  try {
    await authFetch(`/api/sql/comments/${encodeURIComponent(commentKey)}/replies`, {
      method: 'POST',
      body: JSON.stringify(reply),
    });
  } catch (err) {
    console.error('SQL comment reply sync skipped:', err);
  }
}

export async function sqlDeleteComment(commentKey: string): Promise<void> {
  try {
    await authFetch(`/api/sql/comments/${encodeURIComponent(commentKey)}`, {
      method: 'DELETE',
    });
  } catch (err) {
    console.error('SQL comment delete skipped:', err);
  }
}

export async function sqlToggleFollow(followerTag: string, targetTag: string): Promise<void> {
  try {
    await authFetch('/api/sql/follows/toggle', {
      method: 'POST',
      body: JSON.stringify({ followerTag, targetTag }),
    });
  } catch (err) {
    console.error('SQL follow toggle sync skipped:', err);
  }
}

export async function sqlSaveCustomGame(game: GameItem): Promise<void> {
  try {
    await authFetch('/api/sql/custom-games', {
      method: 'POST',
      body: JSON.stringify(game),
    });
  } catch (err) {
    console.error('SQL custom game sync skipped:', err);
  }
}

export async function sqlDeleteCustomGame(gameKey: string): Promise<void> {
  try {
    await authFetch(`/api/sql/custom-games/${encodeURIComponent(gameKey)}`, {
      method: 'DELETE',
    });
  } catch (err) {
    console.error('SQL custom game delete skipped:', err);
  }
}

export async function fetchGlobalSqlLeaderboard(gameId?: string, limit = 25) {
  const params = new URLSearchParams();
  if (gameId) params.set('gameId', gameId);
  params.set('limit', String(limit));
  const res = await fetch(`/api/sql/leaderboards?${params.toString()}`);
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data?.scores) ? data.scores : [];
}

export async function fetchSqlMeSummary() {
  const res = await authFetch('/api/sql/me');
  if (!res || !res.ok) return null;
  return res.json();
}

export interface SqlHealthSnapshot {
  healthy: boolean;
  status: 'connected' | 'unreachable';
  latencyMs: number;
  checkedAt: string;
  serverTime: string | null;
  engineVersion: string;
  databaseSizeBytes: number;
  activeConnections: number;
  pool: {
    totalCount: number;
    idleCount: number;
    waitingCount: number;
    maxCount: number;
  };
  error?: string;
}

export interface SqlTableCount {
  table: string;
  label: string;
  domain: string;
  rows: number;
}

export interface SqlGameLeaderboardSummary {
  gameId: string;
  gameTitle: string;
  entries: number;
  topScore: number;
  avgScore: number;
  totalCashAwarded: number;
}

export interface SqlScoreRow {
  id: number;
  gameId: string;
  gameTitle: string;
  gamerTag: string;
  avatar: string;
  level: number;
  score: number;
  cashEarned: number;
  createdAt: string;
}

export interface SqlWalletOverviewRow {
  id: number;
  gamerTag: string;
  avatar: string;
  level: number;
  cashBalance: number;
  coinsBalance: number;
  totalEarnedCash: number;
  totalWithdrawnCash: number;
  dailyStreak: number;
  updatedAt: string;
}

export interface SqlMetricsSnapshot {
  generatedAt: string;
  totalRows: number;
  tableCounts: SqlTableCount[];
  syncSessions: {
    active: number;
    expiredPendingCleanup: number;
  };
  walletTotals: {
    cashBalance: number;
    coinsBalance: number;
    totalEarnedCash: number;
    totalWithdrawnCash: number;
    averageLevel: number;
    totalGamesPlayed: number;
  };
  transactionBreakdown: Array<{
    type: string;
    count: number;
    totalAmount: number;
    totalCoins: number;
  }>;
  walletOverview: SqlWalletOverviewRow[];
  gameLeaderboards: SqlGameLeaderboardSummary[];
  topScores: SqlScoreRow[];
  customGames: Array<{
    gameKey: string;
    title: string;
    category: string;
    creatorTag: string;
    playsCount: number;
    updatedAt: string;
  }>;
  activityLast7Days: Array<{
    date: string;
    scores: number;
    transactions: number;
  }>;
}

export interface SqlAccountInspection {
  scope: 'admin' | 'self';
  accounts: Array<{
    id: number;
    maskedEmail: string;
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
    createdAt: string;
    updatedAt: string;
  }>;
  savedAccounts: Array<{
    id: number;
    userId: number;
    accountKey: string;
    gamerTag: string;
    maskedEmail: string;
    avatar: string;
    provider: string;
    isGuest: boolean;
    lastLoginAt: string;
    createdAt: string;
  }>;
  transactions: Array<{
    txKey: string;
    userId: number;
    amount: number;
    coins: number;
    type: string;
    description: string;
    gameTitle: string | null;
    status: string;
    payoutMethod: string | null;
    referenceCode: string | null;
    createdAt: string;
  }>;
  withdrawals: Array<{
    withdrawalKey: string;
    userId: number;
    amount: number;
    payoutMethod: string;
    maskedRecipient: string;
    status: string;
    referenceCode: string;
    createdAt: string;
  }>;
}

export async function fetchSqlHealth(): Promise<SqlHealthSnapshot> {
  const res = await fetch('/api/sql/health');
  const data = await res.json();
  return data as SqlHealthSnapshot;
}

export async function fetchSqlMetrics(): Promise<{
  health: SqlHealthSnapshot;
  metrics: SqlMetricsSnapshot;
}> {
  const res = await fetch('/api/sql/metrics');
  if (!res.ok) {
    throw new Error('Could not load PostgreSQL metrics right now.');
  }
  return res.json();
}

export async function fetchSqlAccountInspection(): Promise<SqlAccountInspection | null> {
  const res = await authFetch('/api/sql/inspect');
  if (!res) return null;
  if (!res.ok) {
    throw new Error('Could not load connected account details.');
  }
  return res.json();
}

export type SqlExportFormat = 'json' | 'csv';
export type SqlExportTable =
  | 'all'
  | 'users'
  | 'saved_accounts'
  | 'game_scores'
  | 'wallet_transactions'
  | 'withdrawals'
  | 'game_comments'
  | 'player_follows'
  | 'custom_games';

export const SQL_EXPORT_TABLES: Array<{ id: SqlExportTable; label: string; description: string }> = [
  { id: 'all', label: 'Full Database Backup', description: 'All 8 persistent tables in one download (QR sync tokens excluded).' },
  { id: 'users', label: 'Player Profiles', description: 'Gamer tags, XP, levels, and wallet totals.' },
  { id: 'saved_accounts', label: 'Saved Account Snapshots', description: 'Multi-account records linked to player profiles.' },
  { id: 'game_scores', label: 'Leaderboard Scores', description: 'Submitted match scores, levels, and rewards earned.' },
  { id: 'wallet_transactions', label: 'Wallet Transactions', description: 'Gameplay rewards, bonuses, and cashout ledger entries.' },
  { id: 'withdrawals', label: 'Payout Withdrawals', description: 'Withdrawal requests, methods, and reference codes.' },
  { id: 'game_comments', label: 'Game Comments', description: 'Player reviews, ratings, and threaded replies.' },
  { id: 'player_follows', label: 'Player Follows', description: 'Follower relationships between player tags.' },
  { id: 'custom_games', label: 'Creator Studio Games', description: 'Published custom game configs and metadata.' },
];

export async function downloadSqlBackup(params: {
  format: SqlExportFormat;
  table: SqlExportTable;
}): Promise<{ filename: string; rowCount: number; bytes: number; scope: string }> {
  const query = new URLSearchParams({
    format: params.format,
    table: params.table,
  });
  const res = await authFetch(`/api/sql/export?${query.toString()}`);
  if (!res) {
    throw new Error('Please sign in with Google to download database backups.');
  }
  if (!res.ok) {
    const errPayload = await res.json().catch(() => null);
    throw new Error(errPayload?.error || 'Could not generate database backup.');
  }

  const blob = await res.blob();
  const disposition = res.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="([^"]+)"/i);
  const safeFallbackName = `soneplays-pg-backup-${params.table}.${params.format}`;
  const rawName = match?.[1] || safeFallbackName;
  const filename = rawName.replace(/[^a-zA-Z0-9._-]/g, '_');

  const rowCount = Number(res.headers.get('X-Export-Row-Count') || 0);
  const scope = res.headers.get('X-Export-Scope') || 'self';

  const objectUrl = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }

  return {
    filename,
    rowCount: Number.isFinite(rowCount) ? rowCount : 0,
    bytes: blob.size,
    scope,
  };
}

export interface SqlQueryResult {
  columns: string[];
  rows: Record<string, unknown>[];
  rowCount: number;
  returnedRows: number;
  truncated: boolean;
  command: string;
  durationMs: number;
  mode: 'read' | 'write';
  executedAt: string;
}

export async function runAdminSqlQuery(params: {
  query: string;
  mode: 'read' | 'write';
}): Promise<SqlQueryResult> {
  const res = await authFetch('/api/sql/query', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  if (!res) {
    throw new Error('Please sign in with an administrator Google account.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error || 'Could not execute SQL query.');
  }
  return data as SqlQueryResult;
}
