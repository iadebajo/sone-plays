import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
  RefreshCw,
  Search,
  ShieldCheck,
  Terminal,
  Trophy,
  UploadCloud,
  Users,
  Wallet,
} from 'lucide-react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { auth, googleSignIn } from '../../services/googleDriveService';
import {
  downloadSqlBackup,
  fetchSqlAccountInspection,
  fetchSqlHealth,
  fetchSqlMetrics,
  SQL_EXPORT_TABLES,
  sqlSyncProfile,
  sqlSyncSavedAccount,
  type SqlAccountInspection,
  type SqlExportFormat,
  type SqlExportTable,
  type SqlHealthSnapshot,
  type SqlMetricsSnapshot,
} from '../../services/sqlSyncService';
import { useGame } from '../../context/GameContext';
import { GameSprite } from '../games/GameSprites';
import { SqlQueryConsole } from '../database/SqlQueryConsole';

type InspectorTab = 'overview' | 'accounts' | 'leaderboards' | 'wallets' | 'export' | 'console';

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(2)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

function formatCurrency(val: number): string {
  return `$${(Number.isFinite(val) ? val : 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatDayLabel(ymd: string): string {
  const parts = ymd.split('-').map(Number);
  if (parts.length !== 3) return ymd;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function formatTxType(type: string): string {
  return type
    .replace(/_/g, ' ')
    .replace(/\b\w/g, ch => ch.toUpperCase());
}

export const DatabaseDashboardView: React.FC = () => {
  const {
    profile,
    wallet,
    stats,
    achievements,
    transactions,
    withdrawals,
    currentUser,
    setActiveTab,
    addToast,
  } = useGame();

  const [activeSection, setActiveSection] = useState<InspectorTab>('overview');
  const [health, setHealth] = useState<SqlHealthSnapshot | null>(null);
  const [metrics, setMetrics] = useState<SqlMetricsSnapshot | null>(null);
  const [inspection, setInspection] = useState<SqlAccountInspection | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(auth.currentUser);

  const [isLoading, setIsLoading] = useState(true);
  const [isCheckingHealth, setIsCheckingHealth] = useState(false);
  const [isSyncingProfile, setIsSyncingProfile] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGameFilter, setSelectedGameFilter] = useState<string>('all');

  const [exportTable, setExportTable] = useState<SqlExportTable>('all');
  const [exportFormat, setExportFormat] = useState<SqlExportFormat>('json');
  const [isExporting, setIsExporting] = useState(false);
  const [exportingKey, setExportingKey] = useState<string | null>(null);
  const [lastExportResult, setLastExportResult] = useState<{
    filename: string;
    rowCount: number;
    bytes: number;
    scope: string;
    format: SqlExportFormat;
    table: SqlExportTable;
  } | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const handleExportBackup = useCallback(
    async (tableOverride?: SqlExportTable, formatOverride?: SqlExportFormat) => {
      const targetTable = tableOverride ?? exportTable;
      const targetFormat = formatOverride ?? exportFormat;
      setIsExporting(true);
      setExportingKey(`${targetTable}:${targetFormat}`);
      setExportError(null);
      try {
        const result = await downloadSqlBackup({
          format: targetFormat,
          table: targetTable,
        });
        setLastExportResult({
          ...result,
          format: targetFormat,
          table: targetTable,
        });
        addToast({
          type: 'quest',
          title: 'Backup Downloaded',
          subtitle: `${result.filename} (${result.rowCount.toLocaleString()} rows · ${formatBytes(result.bytes)})`,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to export backup right now.';
        setExportError(message);
        addToast({
          type: 'quest',
          title: 'Export Failed',
          subtitle: message,
        });
      } finally {
        setIsExporting(false);
        setExportingKey(null);
      }
    },
    [exportTable, exportFormat, addToast]
  );

  const loadAllData = useCallback(async (quiet = false) => {
    if (!quiet) setIsLoading(true);
    setErrorMsg(null);
    try {
      const [{ health: nextHealth, metrics: nextMetrics }, nextInspection] = await Promise.all([
        fetchSqlMetrics(),
        fetchSqlAccountInspection().catch(() => null),
      ]);
      setHealth(nextHealth);
      setMetrics(nextMetrics);
      setInspection(nextInspection);
      setLastUpdated(new Date().toISOString());
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load PostgreSQL dashboard metrics.');
      try {
        const fallbackHealth = await fetchSqlHealth();
        setHealth(fallbackHealth);
      } catch {
        setHealth(null);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, user => {
      setFirebaseUser(user);
      if (user) {
        fetchSqlAccountInspection()
          .then(data => setInspection(data))
          .catch(() => setInspection(null));
      } else {
        setInspection(null);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    void loadAllData(false);
  }, [loadAllData]);

  const handleRunHealthCheck = useCallback(async () => {
    setIsCheckingHealth(true);
    setErrorMsg(null);
    try {
      const [{ health: nextHealth, metrics: nextMetrics }, nextInspection] = await Promise.all([
        fetchSqlMetrics(),
        fetchSqlAccountInspection().catch(() => null),
      ]);
      setHealth(nextHealth);
      setMetrics(nextMetrics);
      setInspection(nextInspection);
      setLastUpdated(new Date().toISOString());
      addToast({
        type: 'quest',
        title: nextHealth.healthy ? 'Health Check Passed' : 'Database Unreachable',
        subtitle: nextHealth.healthy
          ? `PostgreSQL responded in ${nextHealth.latencyMs.toFixed(1)} ms.`
          : 'Could not reach PostgreSQL. Try again shortly.',
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Health check failed.');
    } finally {
      setIsCheckingHealth(false);
    }
  }, [addToast]);

  const handleSignIn = useCallback(async () => {
    setIsSigningIn(true);
    try {
      await googleSignIn();
      await loadAllData(true);
    } catch (err) {
      console.error('Sign-in cancelled or failed:', err);
      addToast({
        type: 'quest',
        title: 'Sign-In Not Completed',
        subtitle: 'Sign in with Google to inspect connected accounts and wallet ledgers.',
      });
    } finally {
      setIsSigningIn(false);
    }
  }, [addToast, loadAllData]);

  const handleSyncNow = useCallback(async () => {
    if (!firebaseUser) return;
    setIsSyncingProfile(true);
    try {
      await sqlSyncProfile(profile, wallet);
      await sqlSyncSavedAccount({
        id: currentUser?.id || firebaseUser.uid,
        email: firebaseUser.email || profile.email || '',
        gamerTag: profile.gamerTag || 'SonePlayerOne',
        avatar: profile.avatar || 'controller',
        isGuest: false,
        provider: 'google',
        createdAt: currentUser?.createdAt || new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
        dataSnapshot: {
          profile,
          stats,
          achievements,
          wallet,
          transactions,
          withdrawals,
        },
      });
      await loadAllData(true);
      addToast({
        type: 'quest',
        title: 'Synced to PostgreSQL',
        subtitle: `Saved ${profile.gamerTag} profile and wallet snapshot.`,
      });
    } catch {
      addToast({
        type: 'quest',
        title: 'Sync Failed',
        subtitle: 'Could not write your current profile right now.',
      });
    } finally {
      setIsSyncingProfile(false);
    }
  }, [
    firebaseUser,
    profile,
    wallet,
    currentUser,
    stats,
    achievements,
    transactions,
    withdrawals,
    loadAllData,
    addToast,
  ]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredAccounts = useMemo(() => {
    const list = inspection?.accounts || [];
    if (!normalizedQuery) return list;
    return list.filter(
      a =>
        a.gamerTag.toLowerCase().includes(normalizedQuery) ||
        a.maskedEmail.toLowerCase().includes(normalizedQuery) ||
        a.title.toLowerCase().includes(normalizedQuery)
    );
  }, [inspection?.accounts, normalizedQuery]);

  const filteredSavedAccounts = useMemo(() => {
    const list = inspection?.savedAccounts || [];
    if (!normalizedQuery) return list;
    return list.filter(
      s =>
        s.gamerTag.toLowerCase().includes(normalizedQuery) ||
        s.maskedEmail.toLowerCase().includes(normalizedQuery) ||
        s.provider.toLowerCase().includes(normalizedQuery)
    );
  }, [inspection?.savedAccounts, normalizedQuery]);

  const filteredScores = useMemo(() => {
    const list = metrics?.topScores || [];
    return list.filter(s => {
      if (selectedGameFilter !== 'all' && s.gameId !== selectedGameFilter) return false;
      if (!normalizedQuery) return true;
      return (
        s.gamerTag.toLowerCase().includes(normalizedQuery) ||
        s.gameTitle.toLowerCase().includes(normalizedQuery) ||
        s.gameId.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [metrics?.topScores, selectedGameFilter, normalizedQuery]);

  const filteredWallets = useMemo(() => {
    const list = metrics?.walletOverview || [];
    if (!normalizedQuery) return list;
    return list.filter(w => w.gamerTag.toLowerCase().includes(normalizedQuery));
  }, [metrics?.walletOverview, normalizedQuery]);

  const maxTableRows = useMemo(() => {
    return Math.max(1, ...(metrics?.tableCounts || []).map(t => t.rows));
  }, [metrics?.tableCounts]);

  const maxDailyActivity = useMemo(() => {
    const days = metrics?.activityLast7Days || [];
    return Math.max(1, ...days.map(d => Math.max(d.scores, d.transactions)));
  }, [metrics?.activityLast7Days]);

  const poolUsagePct = health
    ? Math.min(100, Math.round((health.pool.totalCount / Math.max(1, health.pool.maxCount)) * 100))
    : 0;

  return (
    <div id="database-dashboard-view" className="space-y-6 pb-20">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-neutral-800 pb-5">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2 text-xs text-neutral-400">
            <span>Cloud SQL for PostgreSQL</span>
            <span aria-hidden="true">·</span>
            <span>Read-Only Inspector</span>
            {lastUpdated && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">Updated {formatShortDate(lastUpdated)}</span>
              </>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white font-display">
            Database Health &amp; Metrics
          </h1>
          <p className="text-sm text-neutral-400 max-w-2xl">
            Monitor live PostgreSQL connectivity, table row counts, connected player accounts, global leaderboard records, and wallet balances.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            id="db-open-export-btn"
            type="button"
            onClick={() => setActiveSection('export')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-neutral-700 text-neutral-200 hover:text-white hover:bg-neutral-800 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Export Backup</span>
          </button>
          {firebaseUser && (
            <button
              id="db-sync-profile-btn"
              type="button"
              onClick={handleSyncNow}
              disabled={isSyncingProfile}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-neutral-700 text-neutral-200 hover:text-white hover:bg-neutral-800 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              <UploadCloud className={`w-4 h-4 ${isSyncingProfile ? 'animate-spin' : ''}`} />
              <span>{isSyncingProfile ? 'Syncing...' : 'Sync My Account'}</span>
            </button>
          )}
          <button
            id="db-health-refresh-btn"
            type="button"
            onClick={handleRunHealthCheck}
            disabled={isCheckingHealth || isLoading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#00875a] hover:bg-[#00754a] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${isCheckingHealth ? 'animate-spin' : ''}`} />
            <span>{isCheckingHealth ? 'Checking...' : 'Run Health Check'}</span>
          </button>
        </div>
      </header>

      {/* Error Alert */}
      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/40 bg-red-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-red-200">Unable to refresh database metrics</p>
              <p className="text-red-300/90 text-xs mt-0.5">{errorMsg}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadAllData(false)}
            className="px-3.5 py-1.5 rounded-lg border border-red-400/40 text-xs font-semibold text-red-100 hover:bg-red-900/40 whitespace-nowrap shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Live Health Summary Strip (Single Elevation) */}
      <section
        aria-label="PostgreSQL Health Summary"
        className="rounded-xl border border-neutral-800 bg-[#181818] grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-neutral-800"
      >
        <div className="p-4 sm:p-5 flex flex-col justify-between gap-1.5">
          <span className="text-xs font-medium text-neutral-400">Connection Status</span>
          {isLoading ? (
            <div className="h-7 w-28 rounded bg-neutral-800 animate-pulse" />
          ) : health?.healthy ? (
            <div className="flex items-center gap-2 text-emerald-400 font-semibold text-lg font-display">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>Connected</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-red-400 font-semibold text-lg font-display">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>Unreachable</span>
            </div>
          )}
          <span className="text-xs text-neutral-400 font-mono tabular-nums truncate">
            {health?.engineVersion || 'PostgreSQL'}
          </span>
        </div>

        <div className="p-4 sm:p-5 flex flex-col justify-between gap-1.5">
          <span className="text-xs font-medium text-neutral-400">Query Latency</span>
          {isLoading ? (
            <div className="h-7 w-24 rounded bg-neutral-800 animate-pulse" />
          ) : (
            <p className="text-2xl font-bold text-white font-mono tabular-nums">
              {health ? `${health.latencyMs.toFixed(1)} ms` : '—'}
            </p>
          )}
          <span className="text-xs text-neutral-400">Round-trip health probe</span>
        </div>

        <div className="p-4 sm:p-5 flex flex-col justify-between gap-1.5">
          <span className="text-xs font-medium text-neutral-400">Database Size</span>
          {isLoading ? (
            <div className="h-7 w-24 rounded bg-neutral-800 animate-pulse" />
          ) : (
            <p className="text-2xl font-bold text-white font-mono tabular-nums">
              {health ? formatBytes(health.databaseSizeBytes) : '—'}
            </p>
          )}
          <span className="text-xs text-neutral-400 font-mono tabular-nums">
            {metrics ? `${metrics.totalRows.toLocaleString()} total rows` : '9 schema tables'}
          </span>
        </div>

        <div className="p-4 sm:p-5 flex flex-col justify-between gap-1.5">
          <span className="text-xs font-medium text-neutral-400">Active DB Sessions</span>
          {isLoading ? (
            <div className="h-7 w-20 rounded bg-neutral-800 animate-pulse" />
          ) : (
            <p className="text-2xl font-bold text-white font-mono tabular-nums">
              {health ? health.activeConnections : '—'}
            </p>
          )}
          <span className="text-xs text-neutral-400 font-mono tabular-nums">
            Pool {health ? `${health.pool.totalCount}/${health.pool.maxCount} (${poolUsagePct}%)` : '—'}
          </span>
        </div>

        <div className="p-4 sm:p-5 flex flex-col justify-between gap-1.5">
          <span className="text-xs font-medium text-neutral-400">Active QR Sync Links</span>
          {isLoading ? (
            <div className="h-7 w-20 rounded bg-neutral-800 animate-pulse" />
          ) : (
            <p className="text-2xl font-bold text-white font-mono tabular-nums">
              {metrics ? metrics.syncSessions.active : '—'}
            </p>
          )}
          <span className="text-xs text-neutral-400 font-mono tabular-nums">
            {metrics ? `${metrics.syncSessions.expiredPendingCleanup} expired queued` : '15-minute TTL'}
          </span>
        </div>
      </section>

      {/* Section Tabs + Search Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Database inspection sections"
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#181818] border border-neutral-800 overflow-x-auto max-w-full"
        >
          {(
            [
              { id: 'overview', label: 'Overview', icon: Activity },
              { id: 'accounts', label: 'Accounts', icon: Users },
              { id: 'leaderboards', label: 'Leaderboards', icon: Trophy },
              { id: 'wallets', label: 'Wallets', icon: Wallet },
              { id: 'export', label: 'Export', icon: Download },
              { id: 'console', label: 'SQL Console', icon: Terminal },
            ] as const
          ).map(tab => {
            const Icon = tab.icon;
            const isSelected = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isSelected}
                id={`db-tab-${tab.id}`}
                onClick={() => {
                  setActiveSection(tab.id);
                  setSearchQuery('');
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-[#00875a] text-white'
                    : 'text-neutral-400 hover:text-white hover:bg-neutral-800/70'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeSection !== 'overview' && activeSection !== 'export' && activeSection !== 'console' && (
          <div className="flex items-center gap-2 w-full md:w-auto">
            {activeSection === 'leaderboards' && (metrics?.gameLeaderboards?.length || 0) > 0 && (
              <select
                aria-label="Filter leaderboard by game"
                value={selectedGameFilter}
                onChange={e => setSelectedGameFilter(e.target.value)}
                className="h-9 px-3 rounded-lg bg-[#181818] border border-neutral-800 text-xs text-neutral-200 focus:outline-none focus:border-[#00875a]"
              >
                <option value="all">All Games</option>
                {(metrics?.gameLeaderboards || []).map(g => (
                  <option key={g.gameId} value={g.gameId}>
                    {g.gameTitle}
                  </option>
                ))}
              </select>
            )}
            <div className="relative flex-1 md:w-64">
              <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={
                  activeSection === 'accounts'
                    ? 'Search gamer tags or emails...'
                    : activeSection === 'leaderboards'
                    ? 'Search player or game...'
                    : 'Search player wallets...'
                }
                className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#181818] border border-neutral-800 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#00875a]"
              />
            </div>
          </div>
        )}
      </div>

      {/* ======================== OVERVIEW TAB ======================== */}
      {activeSection === 'overview' && (
        <div className="space-y-6">
          {/* 4-Column KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: 'Player Profiles',
                value: metrics ? metrics.tableCounts[0]?.rows.toLocaleString() : '—',
                sub: metrics ? `Avg Level ${metrics.walletTotals.averageLevel || 1}` : 'Synced accounts',
              },
              {
                label: 'Leaderboard Scores',
                value: metrics ? metrics.tableCounts[2]?.rows.toLocaleString() : '—',
                sub: metrics ? `${metrics.gameLeaderboards.length} tracked games` : 'Recorded runs',
              },
              {
                label: 'Total Earned Cash',
                value: metrics ? formatCurrency(metrics.walletTotals.totalEarnedCash) : '—',
                sub: metrics ? `${metrics.walletTotals.coinsBalance.toLocaleString()} coins live` : 'Across all wallets',
              },
              {
                label: 'Games Played (Synced)',
                value: metrics ? metrics.walletTotals.totalGamesPlayed.toLocaleString() : '—',
                sub: metrics ? `${metrics.tableCounts[7]?.rows || 0} custom games` : 'Player totals',
              },
            ].map(kpi => (
              <div
                key={kpi.label}
                className="rounded-xl border border-neutral-800 bg-[#181818] p-4 sm:p-5 space-y-1"
              >
                <p className="text-xs font-medium text-neutral-400">{kpi.label}</p>
                {isLoading ? (
                  <div className="h-7 w-24 rounded bg-neutral-800 animate-pulse my-1" />
                ) : (
                  <p className="text-2xl font-bold text-white font-mono tabular-nums">{kpi.value}</p>
                )}
                <p className="text-xs text-neutral-400 tabular-nums">{kpi.sub}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Table Row Footprint */}
            <section className="lg:col-span-7 rounded-xl border border-neutral-800 bg-[#181818] overflow-hidden">
              <div className="px-5 py-4 border-b border-neutral-800 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-white font-display">Table Row Counts</h2>
                  <p className="text-xs text-neutral-400 mt-0.5">Live counts across all 9 PostgreSQL tables</p>
                </div>
                <span className="text-xs font-mono tabular-nums text-neutral-400">
                  {metrics ? `${metrics.totalRows.toLocaleString()} rows` : '—'}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-neutral-800 text-neutral-400">
                      <th className="py-2.5 px-5 font-medium">Table</th>
                      <th className="py-2.5 px-3 font-medium">Domain</th>
                      <th className="py-2.5 px-3 font-medium w-36 hidden sm:table-cell">Distribution</th>
                      <th className="py-2.5 px-5 font-medium text-right">Rows</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800/80">
                    {isLoading
                      ? Array.from({ length: 6 }).map((_, idx) => (
                          <tr key={idx}>
                            <td colSpan={4} className="py-3 px-5">
                              <div className="h-4 w-full rounded bg-neutral-800 animate-pulse" />
                            </td>
                          </tr>
                        ))
                      : (metrics?.tableCounts || []).map(row => {
                          const pct = row.rows === 0 ? 0 : Math.max(4, Math.round((row.rows / maxTableRows) * 100));
                          return (
                            <tr key={row.table} className="hover:bg-neutral-800/40 transition-colors">
                              <td className="py-3 px-5">
                                <p className="font-mono text-white text-xs">{row.table}</p>
                                <p className="text-[11px] text-neutral-400">{row.label}</p>
                              </td>
                              <td className="py-3 px-3 text-neutral-300">{row.domain}</td>
                              <td className="py-3 px-3 hidden sm:table-cell">
                                <div className="h-1.5 w-full rounded-full bg-neutral-800 overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[#00875a]"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </td>
                              <td className="py-3 px-5 text-right font-mono tabular-nums font-semibold text-white">
                                {row.rows.toLocaleString()}
                              </td>
                            </tr>
                          );
                        })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Right Column: 7-Day Activity + Pool Health */}
            <div className="lg:col-span-5 space-y-6">
              <section className="rounded-xl border border-neutral-800 bg-[#181818] p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-white font-display">7-Day Write Activity</h2>
                    <p className="text-xs text-neutral-400 mt-0.5">Scores and wallet transactions recorded daily</p>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-neutral-400 shrink-0">
                    <span>Scores</span>
                    <span aria-hidden="true">/</span>
                    <span>Tx</span>
                  </div>
                </div>

                {isLoading ? (
                  <div className="h-44 rounded-lg bg-neutral-800/60 animate-pulse" />
                ) : (metrics?.activityLast7Days || []).every(d => d.scores === 0 && d.transactions === 0) ? (
                  <div className="py-8 text-center space-y-2">
                    <Database className="w-6 h-6 text-neutral-500 mx-auto" />
                    <p className="text-xs text-neutral-300 font-medium">No score or wallet writes in the last 7 days</p>
                    <p className="text-xs text-neutral-400">
                      Sign in and finish a game or sync your account to populate live activity.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {(metrics?.activityLast7Days || []).map(day => {
                      const scorePct = day.scores === 0 ? 0 : Math.max(4, Math.round((day.scores / maxDailyActivity) * 100));
                      const txPct = day.transactions === 0 ? 0 : Math.max(4, Math.round((day.transactions / maxDailyActivity) * 100));
                      return (
                        <div key={day.date} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-neutral-300">{formatDayLabel(day.date)}</span>
                            <span className="font-mono tabular-nums text-neutral-400">
                              {day.scores} scores · {day.transactions} tx
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <div className="h-2 rounded-full bg-neutral-800 overflow-hidden">
                              <div className="h-full rounded-full bg-[#00875a]" style={{ width: `${scorePct}%` }} />
                            </div>
                            <div className="h-2 rounded-full bg-neutral-800 overflow-hidden">
                              <div className="h-full rounded-full bg-amber-500" style={{ width: `${txPct}%` }} />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="rounded-xl border border-neutral-800 bg-[#181818] p-5 space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-white font-display">Connection Pool</h2>
                  <p className="text-xs text-neutral-400 mt-0.5">Server pool counters (max 10 clients)</p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-neutral-400">Pool Allocation</span>
                    <span className="font-mono tabular-nums text-white font-semibold">
                      {health ? `${health.pool.totalCount} of ${health.pool.maxCount} (${poolUsagePct}%)` : '—'}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-neutral-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        poolUsagePct >= 85 ? 'bg-red-500' : poolUsagePct >= 60 ? 'bg-amber-500' : 'bg-[#00875a]'
                      }`}
                      style={{ width: `${poolUsagePct}%` }}
                    />
                  </div>
                </div>

                <dl className="grid grid-cols-3 gap-3 pt-2 border-t border-neutral-800 text-xs">
                  <div>
                    <dt className="text-neutral-400">Idle</dt>
                    <dd className="text-base font-bold text-white font-mono tabular-nums mt-0.5">
                      {health ? health.pool.idleCount : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-neutral-400">Waiting</dt>
                    <dd className="text-base font-bold text-white font-mono tabular-nums mt-0.5">
                      {health ? health.pool.waitingCount : '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-neutral-400">DB Sessions</dt>
                    <dd className="text-base font-bold text-white font-mono tabular-nums mt-0.5">
                      {health ? health.activeConnections : '—'}
                    </dd>
                  </div>
                </dl>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* ======================== ACCOUNTS TAB ======================== */}
      {activeSection === 'accounts' && (
        <div className="space-y-6">
          {!firebaseUser ? (
            <section className="rounded-xl border border-neutral-800 bg-[#181818] p-8 text-center space-y-4">
              <div className="w-11 h-11 rounded-xl bg-[#00875a]/15 border border-[#00875a]/30 flex items-center justify-center mx-auto text-[#34a853]">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h2 className="text-lg font-bold text-white font-display">Sign in to inspect connected accounts</h2>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  To protect player privacy, detailed account rows and saved snapshots are only returned after verifying your Google sign-in. Aggregate row counts remain available in Overview.
                </p>
              </div>
              <div className="flex items-center justify-center pt-1">
                <button
                  type="button"
                  onClick={handleSignIn}
                  disabled={isSigningIn}
                  className="gsi-material-button"
                >
                  <span className="gsi-material-button-state" />
                  <span className="gsi-material-button-content-wrapper">
                    <span className="gsi-material-button-icon">
                      <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                      </svg>
                    </span>
                    <span className="gsi-material-button-contents">
                      {isSigningIn ? 'Signing in...' : 'Sign in with Google'}
                    </span>
                  </span>
                </button>
              </div>
            </section>
          ) : (
            <>
              {/* Connected Player Profiles */}
              <section className="rounded-xl border border-neutral-800 bg-[#181818] overflow-hidden">
                <div className="px-5 py-4 border-b border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-white font-display">Connected Player Profiles</h2>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      {inspection?.scope === 'admin'
                        ? 'Administrator view across all profiles · emails are masked for privacy'
                        : 'Showing your verified account record · emails are masked for privacy'}
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-neutral-400">
                    {filteredAccounts.length} {filteredAccounts.length === 1 ? 'account' : 'accounts'}
                  </span>
                </div>

                {filteredAccounts.length === 0 ? (
                  <div className="py-10 px-5 text-center space-y-3">
                    <Users className="w-6 h-6 text-neutral-500 mx-auto" />
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-neutral-200">No connected profiles synced yet</p>
                      <p className="text-xs text-neutral-400">
                        Sync your active gamer profile to store it in PostgreSQL and inspect it here.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleSyncNow}
                      disabled={isSyncingProfile}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#00875a] hover:bg-[#00754a] text-white text-xs font-semibold transition-colors"
                    >
                      <UploadCloud className="w-4 h-4" />
                      <span>{isSyncingProfile ? 'Syncing...' : 'Sync My Account'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-neutral-800 text-neutral-400">
                          <th className="py-2.5 px-5 font-medium">Player</th>
                          <th className="py-2.5 px-3 font-medium">Masked Email</th>
                          <th className="py-2.5 px-3 font-medium text-right">Level / XP</th>
                          <th className="py-2.5 px-3 font-medium text-right">Games</th>
                          <th className="py-2.5 px-3 font-medium text-right">Wallet Cash</th>
                          <th className="py-2.5 px-5 font-medium text-right">Last Synced</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-800/80">
                        {filteredAccounts.map(acc => (
                          <tr key={acc.id} className="hover:bg-neutral-800/40 transition-colors">
                            <td className="py-3 px-5">
                              <div className="flex items-center gap-2.5">
                                <span className="w-7 h-7 rounded-lg bg-neutral-800 flex items-center justify-center shrink-0">
                                  <GameSprite token={acc.avatar} className="w-[18px] h-[18px]" />
                                </span>
                                <div className="min-w-0">
                                  <p className="font-semibold text-white truncate">{acc.gamerTag}</p>
                                  <p className="text-[11px] text-neutral-400 truncate">{acc.title}</p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-3 font-mono text-neutral-300">{acc.maskedEmail}</td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-white">
                              Lv.{acc.level} <span className="text-neutral-400">· {acc.xp.toLocaleString()} XP</span>
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-neutral-200">
                              {acc.gamesPlayedCount.toLocaleString()}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-emerald-400">
                              {formatCurrency(acc.cashBalance)}
                            </td>
                            <td className="py-3 px-5 text-right font-mono tabular-nums text-neutral-400 whitespace-nowrap">
                              {formatShortDate(acc.updatedAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* Saved Account Snapshots */}
              <section className="rounded-xl border border-neutral-800 bg-[#181818] overflow-hidden">
                <div className="px-5 py-4 border-b border-neutral-800 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-white font-display">Saved Device Account Snapshots</h2>
                    <p className="text-xs text-neutral-400 mt-0.5">Multi-account entries backed up for cross-device sync</p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-neutral-400">
                    {filteredSavedAccounts.length} saved
                  </span>
                </div>

                {filteredSavedAccounts.length === 0 ? (
                  <p className="py-8 px-5 text-center text-xs text-neutral-400">
                    No saved account snapshots match your current filter.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-neutral-800 text-neutral-400">
                          <th className="py-2.5 px-5 font-medium">Gamer Tag</th>
                          <th className="py-2.5 px-3 font-medium">Provider</th>
                          <th className="py-2.5 px-3 font-medium">Masked Email</th>
                          <th className="py-2.5 px-5 font-medium text-right">Last Login</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-800/80">
                        {filteredSavedAccounts.map(s => (
                          <tr key={s.id} className="hover:bg-neutral-800/40 transition-colors">
                            <td className="py-3 px-5 font-semibold text-white">{s.gamerTag}</td>
                            <td className="py-3 px-3 text-neutral-300 capitalize">{s.provider}</td>
                            <td className="py-3 px-3 font-mono text-neutral-300">{s.maskedEmail}</td>
                            <td className="py-3 px-5 text-right font-mono tabular-nums text-neutral-400 whitespace-nowrap">
                              {formatShortDate(s.lastLoginAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      )}

      {/* ======================== LEADERBOARDS TAB ======================== */}
      {activeSection === 'leaderboards' && (
        <div className="space-y-6">
          {/* Per-Game Rollup */}
          <section className="rounded-xl border border-neutral-800 bg-[#181818] overflow-hidden">
            <div className="px-5 py-4 border-b border-neutral-800 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-white font-display">Tracked Game Leaderboards</h2>
                <p className="text-xs text-neutral-400 mt-0.5">Aggregated highs, averages, and rewards per game</p>
              </div>
              <span className="text-xs font-mono tabular-nums text-neutral-400">
                {metrics?.gameLeaderboards.length || 0} games
              </span>
            </div>

            {(metrics?.gameLeaderboards || []).length === 0 ? (
              <div className="py-10 px-5 text-center space-y-3">
                <Trophy className="w-6 h-6 text-neutral-500 mx-auto" />
                <div className="space-y-1">
                  <p className="text-sm font-medium text-neutral-200">No PostgreSQL leaderboard entries yet</p>
                  <p className="text-xs text-neutral-400">
                    Complete a match while signed in to record your first global score row.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('arcade')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#00875a] hover:bg-[#00754a] text-white text-xs font-semibold transition-colors"
                >
                  <span>Open Arcade</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-neutral-800 text-neutral-400">
                      <th className="py-2.5 px-5 font-medium">Game</th>
                      <th className="py-2.5 px-3 font-medium text-right">Entries</th>
                      <th className="py-2.5 px-3 font-medium text-right">Top Score</th>
                      <th className="py-2.5 px-3 font-medium text-right">Avg Score</th>
                      <th className="py-2.5 px-5 font-medium text-right">Cash Awarded</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800/80">
                    {(metrics?.gameLeaderboards || []).map(g => (
                      <tr
                        key={g.gameId}
                        onClick={() => setSelectedGameFilter(prev => (prev === g.gameId ? 'all' : g.gameId))}
                        className={`cursor-pointer transition-colors ${
                          selectedGameFilter === g.gameId ? 'bg-[#00875a]/15' : 'hover:bg-neutral-800/40'
                        }`}
                      >
                        <td className="py-3 px-5">
                          <p className="font-semibold text-white">{g.gameTitle}</p>
                          <p className="text-[11px] font-mono text-neutral-400">{g.gameId}</p>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-neutral-200">
                          {g.entries.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-white">
                          {g.topScore.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-neutral-300">
                          {g.avgScore.toLocaleString()}
                        </td>
                        <td className="py-3 px-5 text-right font-mono tabular-nums text-emerald-400">
                          {formatCurrency(g.totalCashAwarded)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Individual Score Rows */}
          <section className="rounded-xl border border-neutral-800 bg-[#181818] overflow-hidden">
            <div className="px-5 py-4 border-b border-neutral-800 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-white font-display">Top Recorded Scores</h2>
                <p className="text-xs text-neutral-400 mt-0.5">
                  {selectedGameFilter === 'all' ? 'Top 50 global entries' : `Filtered by ${selectedGameFilter}`}
                </p>
              </div>
              {selectedGameFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedGameFilter('all')}
                  className="text-xs font-semibold text-emerald-400 hover:underline"
                >
                  Clear filter
                </button>
              )}
            </div>

            {filteredScores.length === 0 ? (
              <p className="py-8 px-5 text-center text-xs text-neutral-400">
                No leaderboard scores match the current filter.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-neutral-800 text-neutral-400">
                      <th className="py-2.5 px-5 font-medium w-16">Rank</th>
                      <th className="py-2.5 px-3 font-medium">Player</th>
                      <th className="py-2.5 px-3 font-medium">Game</th>
                      <th className="py-2.5 px-3 font-medium text-right">Score</th>
                      <th className="py-2.5 px-3 font-medium text-right">Cash</th>
                      <th className="py-2.5 px-5 font-medium text-right">Recorded</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800/80">
                    {filteredScores.map((row, idx) => (
                      <tr key={row.id} className="hover:bg-neutral-800/40 transition-colors">
                        <td className="py-3 px-5 font-mono tabular-nums text-neutral-400">#{idx + 1}</td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded bg-neutral-800 flex items-center justify-center shrink-0">
                              <GameSprite token={row.avatar} className="w-4 h-4" />
                            </span>
                            <span className="font-semibold text-white">{row.gamerTag}</span>
                            <span className="text-[11px] font-mono text-neutral-400">Lv.{row.level}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-neutral-300">{row.gameTitle || row.gameId}</td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-white">
                          {row.score.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-400">
                          {formatCurrency(row.cashEarned)}
                        </td>
                        <td className="py-3 px-5 text-right font-mono tabular-nums text-neutral-400 whitespace-nowrap">
                          {formatShortDate(row.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ======================== WALLETS TAB ======================== */}
      {activeSection === 'wallets' && (
        <div className="space-y-6">
          {/* Aggregate Wallet Totals */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: 'Available Cash',
                value: metrics ? formatCurrency(metrics.walletTotals.cashBalance) : '—',
                sub: 'Combined live balances',
              },
              {
                label: 'Play Coins',
                value: metrics ? metrics.walletTotals.coinsBalance.toLocaleString() : '—',
                sub: '1,000 coins = $1.00',
              },
              {
                label: 'Total Earned',
                value: metrics ? formatCurrency(metrics.walletTotals.totalEarnedCash) : '—',
                sub: 'Cumulative rewards',
              },
              {
                label: 'Total Withdrawn',
                value: metrics ? formatCurrency(metrics.walletTotals.totalWithdrawnCash) : '—',
                sub: `${metrics?.tableCounts[4]?.rows || 0} payouts recorded`,
              },
            ].map(item => (
              <div key={item.label} className="rounded-xl border border-neutral-800 bg-[#181818] p-4 sm:p-5 space-y-1">
                <p className="text-xs font-medium text-neutral-400">{item.label}</p>
                <p className="text-2xl font-bold text-white font-mono tabular-nums">{item.value}</p>
                <p className="text-xs text-neutral-400">{item.sub}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Wallet Balance Leaderboard (non-PII gamerTags) */}
            <section className="lg:col-span-7 rounded-xl border border-neutral-800 bg-[#181818] overflow-hidden">
              <div className="px-5 py-4 border-b border-neutral-800 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-white font-display">Player Wallet Balances</h2>
                  <p className="text-xs text-neutral-400 mt-0.5">Public balance overview by gamer tag</p>
                </div>
                <span className="text-xs font-mono tabular-nums text-neutral-400">
                  {filteredWallets.length} wallets
                </span>
              </div>

              {filteredWallets.length === 0 ? (
                <div className="py-10 px-5 text-center space-y-2">
                  <Banknote className="w-6 h-6 text-neutral-500 mx-auto" />
                  <p className="text-xs text-neutral-300 font-medium">No wallet records found</p>
                  <p className="text-xs text-neutral-400">
                    Sync your account or earn rewards while signed in to populate PostgreSQL wallets.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-neutral-800 text-neutral-400">
                        <th className="py-2.5 px-5 font-medium">Player</th>
                        <th className="py-2.5 px-3 font-medium text-right">Cash</th>
                        <th className="py-2.5 px-3 font-medium text-right">Coins</th>
                        <th className="py-2.5 px-3 font-medium text-right">Earned</th>
                        <th className="py-2.5 px-5 font-medium text-right">Streak</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-800/80">
                      {filteredWallets.map(w => (
                        <tr key={w.id} className="hover:bg-neutral-800/40 transition-colors">
                          <td className="py-3 px-5">
                            <div className="flex items-center gap-2">
                              <span className="w-6 h-6 rounded bg-neutral-800 flex items-center justify-center shrink-0">
                                <GameSprite token={w.avatar} className="w-4 h-4" />
                              </span>
                              <span className="font-semibold text-white">{w.gamerTag}</span>
                              <span className="text-[11px] font-mono text-neutral-400">Lv.{w.level}</span>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-emerald-400">
                            {formatCurrency(w.cashBalance)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-neutral-200">
                            {w.coinsBalance.toLocaleString()}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-neutral-300">
                            {formatCurrency(w.totalEarnedCash)}
                          </td>
                          <td className="py-3 px-5 text-right font-mono tabular-nums text-neutral-400">
                            {w.dailyStreak}d
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Transaction Breakdown */}
            <section className="lg:col-span-5 rounded-xl border border-neutral-800 bg-[#181818] overflow-hidden">
              <div className="px-5 py-4 border-b border-neutral-800">
                <h2 className="text-base font-semibold text-white font-display">Ledger Breakdown by Type</h2>
                <p className="text-xs text-neutral-400 mt-0.5">Aggregated transaction totals across categories</p>
              </div>

              {(metrics?.transactionBreakdown || []).length === 0 ? (
                <p className="py-8 px-5 text-center text-xs text-neutral-400">
                  No wallet transactions recorded yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-neutral-800 text-neutral-400">
                        <th className="py-2.5 px-5 font-medium">Type</th>
                        <th className="py-2.5 px-3 font-medium text-right">Count</th>
                        <th className="py-2.5 px-5 font-medium text-right">Net Cash</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-800/80">
                      {(metrics?.transactionBreakdown || []).map(item => (
                        <tr key={item.type} className="hover:bg-neutral-800/40 transition-colors">
                          <td className="py-3 px-5 font-medium text-white">{formatTxType(item.type)}</td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-neutral-300">
                            {item.count.toLocaleString()}
                          </td>
                          <td
                            className={`py-3 px-5 text-right font-mono tabular-nums font-semibold ${
                              item.totalAmount >= 0 ? 'text-emerald-400' : 'text-amber-400'
                            }`}
                          >
                            {item.totalAmount >= 0 ? '+' : ''}
                            {formatCurrency(item.totalAmount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          {/* Authenticated Transaction & Withdrawal History */}
          {firebaseUser && inspection && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <section className="lg:col-span-7 rounded-xl border border-neutral-800 bg-[#181818] overflow-hidden">
                <div className="px-5 py-4 border-b border-neutral-800 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-white font-display">Recent Wallet Transactions</h2>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      {inspection.scope === 'admin' ? 'Latest ledger entries across accounts' : 'Your recent synced ledger entries'}
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-neutral-400">
                    {inspection.transactions.length} rows
                  </span>
                </div>

                {inspection.transactions.length === 0 ? (
                  <p className="py-8 px-5 text-center text-xs text-neutral-400">
                    No synced transactions yet for this scope.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-neutral-800 text-neutral-400">
                          <th className="py-2.5 px-5 font-medium">Description</th>
                          <th className="py-2.5 px-3 font-medium">Status</th>
                          <th className="py-2.5 px-3 font-medium text-right">Amount</th>
                          <th className="py-2.5 px-5 font-medium text-right">Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-800/80">
                        {inspection.transactions.slice(0, 25).map(tx => (
                          <tr key={tx.txKey} className="hover:bg-neutral-800/40 transition-colors">
                            <td className="py-3 px-5">
                              <p className="text-white font-medium truncate max-w-[240px]">{tx.description}</p>
                              <p className="text-[11px] text-neutral-400">{formatTxType(tx.type)}</p>
                            </td>
                            <td className="py-3 px-3 text-neutral-300 capitalize">{tx.status}</td>
                            <td
                              className={`py-3 px-3 text-right font-mono tabular-nums font-semibold ${
                                tx.amount >= 0 ? 'text-emerald-400' : 'text-amber-400'
                              }`}
                            >
                              {tx.amount >= 0 ? '+' : ''}
                              {formatCurrency(tx.amount)}
                            </td>
                            <td className="py-3 px-5 text-right font-mono tabular-nums text-neutral-400 whitespace-nowrap">
                              {formatShortDate(tx.createdAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="lg:col-span-5 rounded-xl border border-neutral-800 bg-[#181818] overflow-hidden">
                <div className="px-5 py-4 border-b border-neutral-800">
                  <h2 className="text-base font-semibold text-white font-display">Payout Withdrawals</h2>
                  <p className="text-xs text-neutral-400 mt-0.5">Destination accounts are masked</p>
                </div>

                {inspection.withdrawals.length === 0 ? (
                  <p className="py-8 px-5 text-center text-xs text-neutral-400">
                    No withdrawals recorded yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-neutral-800 text-neutral-400">
                          <th className="py-2.5 px-5 font-medium">Method / Dest</th>
                          <th className="py-2.5 px-3 font-medium">Ref</th>
                          <th className="py-2.5 px-5 font-medium text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-800/80">
                        {inspection.withdrawals.map(w => (
                          <tr key={w.withdrawalKey} className="hover:bg-neutral-800/40 transition-colors">
                            <td className="py-3 px-5">
                              <p className="text-white font-medium capitalize">{w.payoutMethod.replace(/_/g, ' ')}</p>
                              <p className="text-[11px] font-mono text-neutral-400">{w.maskedRecipient}</p>
                            </td>
                            <td className="py-3 px-3 font-mono text-neutral-400">{w.referenceCode}</td>
                            <td className="py-3 px-5 text-right font-mono tabular-nums font-semibold text-white">
                              {formatCurrency(w.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      )}

      {/* ======================== EXPORT TAB ======================== */}
      {activeSection === 'export' && (
        <div className="space-y-6">
          {!firebaseUser ? (
            <section className="rounded-xl border border-neutral-800 bg-[#181818] p-8 text-center space-y-4">
              <div className="w-11 h-11 rounded-xl bg-[#00875a]/15 border border-[#00875a]/30 flex items-center justify-center mx-auto text-[#34a853]">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h2 className="text-lg font-bold text-white font-display">Sign in to export database backups</h2>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Backups are scoped to your verified Google sign-in. Administrators receive all records across the 8 persistent tables; players receive their own saved records only.
                </p>
              </div>
              <div className="flex items-center justify-center pt-1">
                <button
                  type="button"
                  onClick={handleSignIn}
                  disabled={isSigningIn}
                  className="gsi-material-button"
                >
                  <span className="gsi-material-button-state" />
                  <span className="gsi-material-button-content-wrapper">
                    <span className="gsi-material-button-icon">
                      <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                      </svg>
                    </span>
                    <span className="gsi-material-button-contents">
                      {isSigningIn ? 'Signing in...' : 'Sign in with Google'}
                    </span>
                  </span>
                </button>
              </div>
            </section>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Primary Export Builder */}
              <section className="lg:col-span-5 rounded-xl border border-neutral-800 bg-[#181818] p-5 sm:p-6 space-y-5">
                <div className="space-y-1">
                  <h2 className="text-base font-semibold text-white font-display">Download Database Backup</h2>
                  <p className="text-xs text-neutral-400">
                    {inspection?.scope === 'admin'
                      ? 'Administrator scope · exports all persistent records across tables'
                      : 'Personal scope · exports only records owned by your signed-in account'}
                  </p>
                </div>

                {/* Scope / Table Dropdown */}
                <div className="space-y-1.5">
                  <label htmlFor="db-export-table-select" className="block text-xs font-medium text-neutral-300">
                    Data Scope
                  </label>
                  <select
                    id="db-export-table-select"
                    value={exportTable}
                    onChange={e => setExportTable(e.target.value as SqlExportTable)}
                    className="w-full h-10 px-3 rounded-lg bg-[#121212] border border-neutral-700 text-xs text-white focus:outline-none focus:border-[#00875a]"
                  >
                    {SQL_EXPORT_TABLES.map(option => {
                      const liveCount =
                        option.id === 'all'
                          ? (metrics?.tableCounts || [])
                              .filter(t => t.table !== 'account_sync_sessions')
                              .reduce((sumRows, t) => sumRows + t.rows, 0)
                          : metrics?.tableCounts.find(t => t.table === option.id)?.rows;
                      return (
                        <option key={option.id} value={option.id}>
                          {option.label}
                          {liveCount !== undefined ? ` (${liveCount.toLocaleString()} rows)` : ''}
                        </option>
                      );
                    })}
                  </select>
                  <p className="text-[11px] text-neutral-400">
                    {SQL_EXPORT_TABLES.find(t => t.id === exportTable)?.description}
                  </p>
                </div>

                {/* Format Selector */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-neutral-300">File Format</span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      id="db-export-format-json"
                      type="button"
                      onClick={() => setExportFormat('json')}
                      className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                        exportFormat === 'json'
                          ? 'bg-[#00875a] border-[#00875a] text-white'
                          : 'border-neutral-700 text-neutral-300 hover:text-white hover:bg-neutral-800'
                      }`}
                    >
                      <FileJson className="w-4 h-4" />
                      <span>JSON (.json)</span>
                    </button>
                    <button
                      id="db-export-format-csv"
                      type="button"
                      onClick={() => setExportFormat('csv')}
                      className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                        exportFormat === 'csv'
                          ? 'bg-[#00875a] border-[#00875a] text-white'
                          : 'border-neutral-700 text-neutral-300 hover:text-white hover:bg-neutral-800'
                      }`}
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      <span>CSV (.csv)</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-neutral-400">
                    {exportFormat === 'json'
                      ? 'Structured backup archive preserving nested game payloads and timestamps.'
                      : 'Spreadsheet-ready UTF-8 CSV with formula-safe escaping.'}
                  </p>
                </div>

                {exportError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200 flex items-start gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <span>{exportError}</span>
                  </div>
                )}

                <button
                  id="db-download-backup-btn"
                  type="button"
                  onClick={() => void handleExportBackup()}
                  disabled={isExporting}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#00875a] hover:bg-[#00754a] text-white text-xs font-semibold transition-colors disabled:opacity-60"
                >
                  <Download className={`w-4 h-4 ${isExporting ? 'animate-pulse' : ''}`} />
                  <span>
                    {isExporting
                      ? 'Preparing Backup...'
                      : `Download ${exportFormat.toUpperCase()} Backup`}
                  </span>
                </button>

                {lastExportResult && (
                  <div className="rounded-lg border border-neutral-800 bg-[#121212] p-3.5 text-xs space-y-1">
                    <div className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Last backup downloaded</span>
                    </div>
                    <p className="font-mono text-white truncate">{lastExportResult.filename}</p>
                    <p className="text-neutral-400 font-mono tabular-nums">
                      {lastExportResult.rowCount.toLocaleString()} rows · {formatBytes(lastExportResult.bytes)} · {lastExportResult.scope} scope
                    </p>
                  </div>
                )}

                <div className="pt-3 border-t border-neutral-800 text-[11px] text-neutral-400 space-y-1 leading-relaxed">
                  <p>Passwords, auth tokens, and temporary QR sync links are automatically excluded.</p>
                  <p>Up to 5,000 rows per table are included in each download.</p>
                </div>
              </section>

              {/* Quick Per-Table Export Matrix */}
              <section className="lg:col-span-7 rounded-xl border border-neutral-800 bg-[#181818] overflow-hidden">
                <div className="px-5 py-4 border-b border-neutral-800 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-white font-display">Quick Table Exports</h2>
                    <p className="text-xs text-neutral-400 mt-0.5">Download any individual table directly as JSON or CSV</p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-neutral-400">
                    8 tables
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-neutral-800 text-neutral-400">
                        <th className="py-2.5 px-5 font-medium">Table</th>
                        <th className="py-2.5 px-3 font-medium text-right">Rows</th>
                        <th className="py-2.5 px-5 font-medium text-right">Download</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-800/80">
                      {SQL_EXPORT_TABLES.filter(t => t.id !== 'all').map(tbl => {
                        const liveRow = metrics?.tableCounts.find(c => c.table === tbl.id);
                        const isJsonLoading = exportingKey === `${tbl.id}:json`;
                        const isCsvLoading = exportingKey === `${tbl.id}:csv`;
                        return (
                          <tr key={tbl.id} className="hover:bg-neutral-800/40 transition-colors">
                            <td className="py-3 px-5">
                              <p className="font-mono text-white text-xs">{tbl.id}</p>
                              <p className="text-[11px] text-neutral-400">{tbl.label}</p>
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-neutral-200">
                              {liveRow ? liveRow.rows.toLocaleString() : '—'}
                            </td>
                            <td className="py-3 px-5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isExporting}
                                  onClick={() => void handleExportBackup(tbl.id, 'json')}
                                  className="px-2.5 py-1 rounded-md border border-neutral-700 text-neutral-200 hover:text-white hover:bg-neutral-800 text-[11px] font-semibold transition-colors disabled:opacity-50"
                                >
                                  {isJsonLoading ? '...' : 'JSON'}
                                </button>
                                <button
                                  type="button"
                                  disabled={isExporting}
                                  onClick={() => void handleExportBackup(tbl.id, 'csv')}
                                  className="px-2.5 py-1 rounded-md border border-neutral-700 text-neutral-200 hover:text-white hover:bg-neutral-800 text-[11px] font-semibold transition-colors disabled:opacity-50"
                                >
                                  {isCsvLoading ? '...' : 'CSV'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}
        </div>
      )}

      {/* ======================== SQL CONSOLE TAB ======================== */}
      {activeSection === 'console' && (
        <SqlQueryConsole
          isSignedIn={Boolean(firebaseUser)}
          isAdmin={inspection?.scope === 'admin'}
          isSigningIn={isSigningIn}
          onSignIn={() => void handleSignIn()}
          onNotify={(title, subtitle) => addToast({ type: 'quest', title, subtitle })}
          onAfterWrite={() => void loadAllData(true)}
        />
      )}
    </div>
  );
};
