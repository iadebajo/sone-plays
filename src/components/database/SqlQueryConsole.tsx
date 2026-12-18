import React, { useCallback, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Lock,
  Play,
  ShieldCheck,
  Terminal,
  Trash2,
} from 'lucide-react';
import {
  runAdminSqlQuery,
  type SqlQueryResult,
} from '../../services/sqlSyncService';

interface SqlQueryConsoleProps {
  isSignedIn: boolean;
  isAdmin: boolean;
  isSigningIn: boolean;
  onSignIn: () => void;
  onNotify: (title: string, subtitle: string) => void;
  onAfterWrite?: () => void;
}

interface QueryHistoryItem {
  id: string;
  query: string;
  mode: 'read' | 'write';
  command?: string;
  rowCount?: number;
  durationMs?: number;
  ok: boolean;
  error?: string;
  executedAt: string;
}

const MAX_QUERY_CHARS = 8000;

const PRESET_QUERIES: Array<{ label: string; sql: string }> = [
  {
    label: 'Table Sizes',
    sql: `SELECT relname AS table_name, n_live_tup AS est_rows, pg_size_pretty(pg_total_relation_size(relid)) AS total_size\nFROM pg_stat_user_tables\nORDER BY pg_total_relation_size(relid) DESC;`,
  },
  {
    label: 'Recent Players',
    sql: `SELECT id, gamer_tag, level, xp, cash_balance, coins_balance, games_played_count, updated_at\nFROM users\nORDER BY updated_at DESC\nLIMIT 25;`,
  },
  {
    label: 'Top Scores',
    sql: `SELECT game_title, gamer_tag, level, score, cash_earned, created_at\nFROM game_scores\nORDER BY score DESC\nLIMIT 25;`,
  },
  {
    label: 'Wallet Ledger',
    sql: `SELECT type, count(*)::int AS entries, round(sum(amount)::numeric, 2) AS net_cash, sum(coins)::bigint AS net_coins\nFROM wallet_transactions\nGROUP BY type\nORDER BY entries DESC;`,
  },
  {
    label: 'Custom Games',
    sql: `SELECT game_key, title, category, creator_tag, plays_count, updated_at\nFROM custom_games\nORDER BY updated_at DESC\nLIMIT 25;`,
  },
  {
    label: 'Active Sessions',
    sql: `SELECT pid, state, usename, application_name, query_start\nFROM pg_stat_activity\nWHERE datname = current_database()\nORDER BY query_start DESC NULLS LAST;`,
  },
];

const SCHEMA_TABLES: Array<{ name: string; columns: string }> = [
  { name: 'users', columns: 'id, uid, email, gamer_tag, level, xp, cash_balance, coins_balance, daily_streak' },
  { name: 'saved_accounts', columns: 'id, user_id, account_key, gamer_tag, provider, is_guest, last_login_at' },
  { name: 'game_scores', columns: 'id, user_id, game_id, game_title, gamer_tag, score, cash_earned, created_at' },
  { name: 'wallet_transactions', columns: 'id, user_id, tx_key, amount, coins, type, description, status' },
  { name: 'withdrawals', columns: 'id, user_id, amount, payout_method, status, reference_code, created_at' },
  { name: 'game_comments', columns: 'id, comment_key, game_id, author_tag, text, rating, likes, created_at' },
  { name: 'player_follows', columns: 'id, user_id, follower_tag, target_tag, created_at' },
  { name: 'custom_games', columns: 'id, game_key, title, category, creator_tag, plays_count, updated_at' },
  { name: 'account_sync_sessions', columns: 'id, code, mode, created_at, expires_at (tokens masked)' },
];

function formatCellValue(value: unknown): string {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function csvSafeCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let str = typeof value === 'object' ? JSON.stringify(value) : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export const SqlQueryConsole: React.FC<SqlQueryConsoleProps> = ({
  isSignedIn,
  isAdmin,
  isSigningIn,
  onSignIn,
  onNotify,
  onAfterWrite,
}) => {
  const [queryText, setQueryText] = useState<string>(PRESET_QUERIES[0].sql);
  const [mode, setMode] = useState<'read' | 'write'>('read');
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<SqlQueryResult | null>(null);
  const [queryError, setQueryError] = useState<string | null>(null);
  const [history, setHistory] = useState<QueryHistoryItem[]>([]);
  const [pendingWriteConfirm, setPendingWriteConfirm] = useState(false);

  const executeNow = useCallback(async () => {
    const trimmed = queryText.trim();
    if (!trimmed) {
      setQueryError('Please enter a SQL query to run.');
      return;
    }

    setPendingWriteConfirm(false);
    setIsRunning(true);
    setQueryError(null);

    try {
      const res = await runAdminSqlQuery({ query: trimmed, mode });
      setResult(res);
      setHistory(prev => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          query: trimmed,
          mode,
          command: res.command,
          rowCount: res.rowCount,
          durationMs: res.durationMs,
          ok: true,
          executedAt: res.executedAt,
        },
        ...prev.slice(0, 14),
      ]);
      onNotify(
        `${res.command} Completed`,
        `${res.rowCount.toLocaleString()} ${res.rowCount === 1 ? 'row' : 'rows'} in ${res.durationMs.toFixed(1)} ms.`
      );
      if (mode === 'write' && onAfterWrite) {
        onAfterWrite();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Query execution failed.';
      setQueryError(msg);
      setHistory(prev => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          query: trimmed,
          mode,
          ok: false,
          error: msg,
          executedAt: new Date().toISOString(),
        },
        ...prev.slice(0, 14),
      ]);
    } finally {
      setIsRunning(false);
    }
  }, [queryText, mode, onNotify, onAfterWrite]);

  const handleRunClick = useCallback(() => {
    const trimmed = queryText.trim();
    if (!trimmed) {
      setQueryError('Please enter a SQL query to run.');
      return;
    }
    if (mode === 'write') {
      setPendingWriteConfirm(true);
      return;
    }
    void executeNow();
  }, [queryText, mode, executeNow]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleRunClick();
    }
  };

  const handleDownloadResultJson = () => {
    if (!result) return;
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    triggerDownload(
      JSON.stringify(
        {
          executedAt: result.executedAt,
          command: result.command,
          rowCount: result.rowCount,
          truncated: result.truncated,
          columns: result.columns,
          rows: result.rows,
        },
        null,
        2
      ),
      `soneplays-query-result-${stamp}.json`,
      'application/json; charset=utf-8'
    );
  };

  const handleDownloadResultCsv = () => {
    if (!result || result.columns.length === 0) return;
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const header = result.columns.map(csvSafeCell).join(',');
    const body = result.rows.map(r => result.columns.map(c => csvSafeCell(r[c])).join(','));
    triggerDownload(
      [header, ...body].join('\r\n'),
      `soneplays-query-result-${stamp}.csv`,
      'text/csv; charset=utf-8'
    );
  };

  if (!isSignedIn) {
    return (
      <section className="rounded-xl border border-neutral-800 bg-[#181818] p-8 text-center space-y-4">
        <div className="w-11 h-11 rounded-xl bg-[#00875a]/15 border border-[#00875a]/30 flex items-center justify-center mx-auto text-[#34a853]">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div className="space-y-1.5 max-w-md mx-auto">
          <h2 className="text-lg font-bold text-white font-display">Administrator sign-in required</h2>
          <p className="text-xs text-neutral-400 leading-relaxed">
            The SQL query console runs directly against PostgreSQL and is restricted to verified administrator accounts.
          </p>
        </div>
        <div className="flex items-center justify-center pt-1">
          <button
            type="button"
            onClick={onSignIn}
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
    );
  }

  if (!isAdmin) {
    return (
      <section className="rounded-xl border border-neutral-800 bg-[#181818] p-8 text-center space-y-3">
        <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400">
          <Lock className="w-5 h-5" />
        </div>
        <h2 className="text-lg font-bold text-white font-display">Administrator access required</h2>
        <p className="text-xs text-neutral-400 max-w-md mx-auto leading-relaxed">
          Your signed-in account does not have administrator permissions for raw SQL execution. You can still inspect your own records under Accounts and download personal backups under Export.
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Write Confirmation Modal */}
      {pendingWriteConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sql-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-lg rounded-xl border border-amber-500/40 bg-[#181818] p-6 space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 id="sql-confirm-title" className="text-base font-bold text-white font-display">
                  Confirm Write (DML) Execution
                </h3>
                <p className="text-xs text-neutral-300 leading-relaxed">
                  This query will run inside a writable transaction and commit changes directly to PostgreSQL. Double-check any WHERE clauses before proceeding.
                </p>
              </div>
            </div>
            <pre className="rounded-lg border border-neutral-800 bg-[#121212] p-3 text-xs font-mono text-neutral-200 overflow-x-auto max-h-40 whitespace-pre-wrap">
              {queryText.trim()}
            </pre>
            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setPendingWriteConfirm(false)}
                className="px-4 py-2 rounded-lg border border-neutral-700 text-xs font-semibold text-neutral-200 hover:bg-neutral-800 transition-colors"
              >
                Cancel
              </button>
              <button
                id="sql-confirm-write-btn"
                type="button"
                onClick={() => void executeNow()}
                className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-colors"
              >
                Execute &amp; Commit
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Main Editor & Results */}
        <div className="xl:col-span-8 space-y-6">
          <section className="rounded-xl border border-neutral-800 bg-[#181818] overflow-hidden">
            {/* Toolbar */}
            <div className="px-5 py-3.5 border-b border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Terminal className="w-4 h-4 text-[#34a853] shrink-0" />
                <h2 className="text-sm font-semibold text-white font-display">SQL Query Console</h2>
                <span className="text-xs text-neutral-400 hidden sm:inline">· 5s timeout · 500-row cap</span>
              </div>

              {/* Read-Only vs Write Toggle */}
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#121212] border border-neutral-800 shrink-0">
                <button
                  id="sql-mode-read"
                  type="button"
                  onClick={() => setMode('read')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    mode === 'read'
                      ? 'bg-[#00875a] text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Read-Only
                </button>
                <button
                  id="sql-mode-write"
                  type="button"
                  onClick={() => setMode('write')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                    mode === 'write'
                      ? 'bg-amber-600 text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Write (DML)
                </button>
              </div>
            </div>

            {/* Preset Bar */}
            <div className="px-5 py-2.5 border-b border-neutral-800/80 flex items-center gap-1.5 overflow-x-auto">
              <span className="text-[11px] text-neutral-400 mr-1 shrink-0">Presets:</span>
              {PRESET_QUERIES.map(preset => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setQueryText(preset.sql);
                    setMode('read');
                    setQueryError(null);
                  }}
                  className="px-2.5 py-1 rounded-md border border-neutral-800 text-[11px] font-medium text-neutral-300 hover:text-white hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Write Warning Strip */}
            {mode === 'write' && (
              <div className="px-5 py-2.5 border-b border-amber-500/30 bg-amber-950/25 flex items-center gap-2 text-xs text-amber-200">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  Write mode allows single-statement INSERT, UPDATE, and DELETE queries with confirmation. DDL statements remain blocked.
                </span>
              </div>
            )}

            {/* Textarea Editor */}
            <div className="p-4">
              <textarea
                id="sql-query-textarea"
                value={queryText}
                onChange={e => setQueryText(e.target.value)}
                onKeyDown={handleKeyDown}
                spellCheck={false}
                maxLength={MAX_QUERY_CHARS}
                rows={7}
                aria-label="PostgreSQL query editor"
                placeholder="SELECT * FROM users ORDER BY updated_at DESC LIMIT 25;"
                className="w-full rounded-lg bg-[#121212] border border-neutral-700 p-3.5 font-mono text-xs leading-relaxed text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-[#00875a] resize-y"
              />
            </div>

            {/* Footer Controls */}
            <div className="px-5 py-3 border-t border-neutral-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-[11px] text-neutral-400 font-mono tabular-nums">
                <span>{queryText.length.toLocaleString()} / {MAX_QUERY_CHARS.toLocaleString()} chars</span>
                <span aria-hidden="true">·</span>
                <span>Ctrl/Cmd + Enter to run</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setQueryText('');
                    setQueryError(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-700 text-xs font-semibold text-neutral-300 hover:text-white hover:bg-neutral-800 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
                <button
                  id="sql-run-query-btn"
                  type="button"
                  onClick={handleRunClick}
                  disabled={isRunning}
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-white text-xs font-semibold transition-colors disabled:opacity-60 ${
                    mode === 'write'
                      ? 'bg-amber-600 hover:bg-amber-500'
                      : 'bg-[#00875a] hover:bg-[#00754a]'
                  }`}
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{isRunning ? 'Running...' : 'Run Query'}</span>
                </button>
              </div>
            </div>
          </section>

          {/* Query Error */}
          {queryError && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/40 bg-red-950/30 p-4 flex items-start gap-2.5 text-xs"
            >
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div className="space-y-1 min-w-0">
                <p className="font-semibold text-red-200">Query failed</p>
                <p className="font-mono text-red-300 break-words whitespace-pre-wrap">{queryError}</p>
              </div>
            </div>
          )}

          {/* Results Section */}
          <section className="rounded-xl border border-neutral-800 bg-[#181818] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-neutral-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <h3 className="text-sm font-semibold text-white font-display">Query Results</h3>
                {result && (
                  <>
                    <span aria-hidden="true" className="text-neutral-500">·</span>
                    <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {result.command}
                    </span>
                    <span aria-hidden="true" className="text-neutral-500">·</span>
                    <span className="font-mono tabular-nums text-neutral-300">
                      {result.rowCount.toLocaleString()} {result.rowCount === 1 ? 'row' : 'rows'}
                    </span>
                    <span aria-hidden="true" className="text-neutral-500">·</span>
                    <span className="font-mono tabular-nums text-neutral-400">
                      {result.durationMs.toFixed(1)} ms
                    </span>
                    {result.truncated && (
                      <>
                        <span aria-hidden="true" className="text-neutral-500">·</span>
                        <span className="text-amber-400">Showing first {result.returnedRows}</span>
                      </>
                    )}
                  </>
                )}
              </div>

              {result && result.columns.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleDownloadResultJson}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-neutral-700 text-[11px] font-semibold text-neutral-200 hover:text-white hover:bg-neutral-800 transition-colors"
                  >
                    <Download className="w-3 h-3" />
                    <span>JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadResultCsv}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-neutral-700 text-[11px] font-semibold text-neutral-200 hover:text-white hover:bg-neutral-800 transition-colors"
                  >
                    <Download className="w-3 h-3" />
                    <span>CSV</span>
                  </button>
                </div>
              )}
            </div>

            {!result ? (
              <div className="py-12 px-5 text-center space-y-2">
                <Terminal className="w-6 h-6 text-neutral-500 mx-auto" />
                <p className="text-xs font-medium text-neutral-300">Run a query to inspect live PostgreSQL rows</p>
                <p className="text-xs text-neutral-400">
                  Read-only queries execute inside a rolled-back transaction so data stays safe while exploring.
                </p>
              </div>
            ) : result.columns.length === 0 ? (
              <div className="py-10 px-5 text-center space-y-1">
                <p className="text-sm font-semibold text-emerald-400">
                  {result.command} executed successfully
                </p>
                <p className="text-xs text-neutral-400 font-mono tabular-nums">
                  {result.rowCount.toLocaleString()} {result.rowCount === 1 ? 'row' : 'rows'} affected in {result.durationMs.toFixed(1)} ms.
                </p>
              </div>
            ) : result.rows.length === 0 ? (
              <p className="py-10 px-5 text-center text-xs text-neutral-400">
                Query returned 0 rows ({result.columns.length} columns).
              </p>
            ) : (
              <div className="overflow-x-auto max-h-[460px]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-[#141414] z-10">
                    <tr className="border-b border-neutral-800 text-neutral-300">
                      {result.columns.map(col => (
                        <th key={col} className="py-2.5 px-4 font-mono font-semibold whitespace-nowrap">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800/70">
                    {result.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-neutral-800/40 transition-colors">
                        {result.columns.map(col => {
                          const rawVal = row[col];
                          const isNull = rawVal === null || rawVal === undefined;
                          const isNum = typeof rawVal === 'number';
                          return (
                            <td
                              key={col}
                              className={`py-2.5 px-4 font-mono whitespace-nowrap max-w-[320px] truncate ${
                                isNull
                                  ? 'text-neutral-500 italic'
                                  : isNum
                                  ? 'text-emerald-300 tabular-nums'
                                  : 'text-neutral-200'
                              }`}
                              title={isNull ? 'NULL' : formatCellValue(rawVal)}
                            >
                              {formatCellValue(rawVal)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* Right Schema Reference & Session History */}
        <div className="xl:col-span-4 space-y-6">
          <section className="rounded-xl border border-neutral-800 bg-[#181818] overflow-hidden">
            <div className="px-4 py-3 border-b border-neutral-800">
              <h3 className="text-sm font-semibold text-white font-display">Schema Reference</h3>
              <p className="text-[11px] text-neutral-400 mt-0.5">Click a table to load a starter SELECT query</p>
            </div>
            <ul className="divide-y divide-neutral-800/80">
              {SCHEMA_TABLES.map(tbl => (
                <li key={tbl.name}>
                  <button
                    type="button"
                    onClick={() => {
                      setQueryText(`SELECT * FROM ${tbl.name} LIMIT 25;`);
                      setMode('read');
                      setQueryError(null);
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-neutral-800/50 transition-colors"
                  >
                    <p className="font-mono text-xs font-semibold text-white">{tbl.name}</p>
                    <p className="text-[11px] text-neutral-400 truncate mt-0.5">{tbl.columns}</p>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border border-neutral-800 bg-[#181818] overflow-hidden">
            <div className="px-4 py-3 border-b border-neutral-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-neutral-400" />
                <h3 className="text-sm font-semibold text-white font-display">Session History</h3>
              </div>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="text-[11px] text-neutral-400 hover:text-white transition-colors"
                >
                  Clear
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <p className="py-6 px-4 text-center text-xs text-neutral-400">
                Queries run during this session appear here.
              </p>
            ) : (
              <ul className="divide-y divide-neutral-800/80 max-h-72 overflow-y-auto">
                {history.map(item => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setQueryText(item.query);
                        setMode(item.mode);
                        setQueryError(null);
                      }}
                      className="w-full text-left px-4 py-2.5 hover:bg-neutral-800/50 transition-colors space-y-1"
                    >
                      <p className="font-mono text-[11px] text-neutral-200 truncate">{item.query}</p>
                      <div className="flex items-center gap-2 text-[10px] font-mono tabular-nums text-neutral-400">
                        <span className={item.ok ? 'text-emerald-400' : 'text-red-400'}>
                          {item.ok ? `${item.command || 'OK'}` : 'ERROR'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.mode === 'write' ? 'write' : 'read'}</span>
                        {item.durationMs !== undefined && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{item.durationMs.toFixed(1)} ms</span>
                          </>
                        )}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
