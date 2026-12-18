import React, { useState, useEffect, useCallback, useMemo } from 'react';
import QRCode from 'qrcode';
import {
  X,
  QrCode,
  Smartphone,
  Copy,
  Check,
  Download,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Save,
  ArrowRightLeft,
  Clock,
  AlertCircle,
  CheckCircle2,
  Users,
  User,
  KeyRound,
  Link2,
} from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { UserAccount } from '../../types';
import { GameSprite } from '../games/GameSprites';

export const OPEN_ACCOUNT_SYNC_EVENT = 'sone-plays:open-account-sync';

export interface OpenAccountSyncDetail {
  accountId?: string | 'all';
  tab?: 'share' | 'receive';
}

export function openAccountSyncModal(accountId: string | 'all' = 'all', tab: 'share' | 'receive' = 'share') {
  window.dispatchEvent(
    new CustomEvent<OpenAccountSyncDetail>(OPEN_ACCOUNT_SYNC_EVENT, {
      detail: { accountId, tab },
    })
  );
}

interface SyncSessionState {
  token: string;
  code: string;
  mode: 'single' | 'all';
  accountCount: number;
  expiresAt: number;
  qrDataUrl: string;
  syncUrl: string;
}

function extractTokenOrCode(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // Try parsing as a full URL first (http/https only)
  try {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        const syncParam = parsed.searchParams.get('sync');
        if (syncParam) return syncParam.trim();
      }
    }
  } catch {
    // Treat as raw code/token
  }

  return trimmed.replace(/\s+/g, '');
}

function formatCountdown(msRemaining: number): string {
  if (msRemaining <= 0) return 'Expired';
  const totalSec = Math.floor(msRemaining / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const AccountSyncModal: React.FC = () => {
  const {
    savedAccounts,
    currentUser,
    wallet,
    profile,
    saveCurrentAccountSnapshot,
    getSanitizedAccountsForSync,
    importSyncedAccounts,
  } = useGame();

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'share' | 'receive'>('share');
  const [selectedScope, setSelectedScope] = useState<string | 'all'>('all');

  // Share tab state
  const [session, setSession] = useState<SyncSessionState | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [shareError, setShareError] = useState('');
  const [copiedField, setCopiedField] = useState<'link' | 'code' | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [savedFeedback, setSavedFeedback] = useState(false);

  // Receive tab state
  const [codeInput, setCodeInput] = useState('');
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [receiveError, setReceiveError] = useState('');
  const [pendingAccounts, setPendingAccounts] = useState<UserAccount[] | null>(null);
  const [pendingExpiresAt, setPendingExpiresAt] = useState<number | null>(null);
  const [importSuccess, setImportSuccess] = useState<string>('');

  // Generate a server-backed QR sync session
  const generateQrSession = useCallback(async (scope: string | 'all') => {
    setIsGenerating(true);
    setShareError('');
    setCopiedField(null);

    try {
      const payloadAccounts = getSanitizedAccountsForSync(scope);
      if (payloadAccounts.length === 0) {
        setShareError('No saved accounts found to share. Save your current account first.');
        setIsGenerating(false);
        return;
      }

      const response = await fetch('/api/account-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: scope === 'all' && payloadAccounts.length > 1 ? 'all' : 'single',
          accounts: payloadAccounts,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data?.token) {
        throw new Error(data?.error || 'Could not create QR sync link.');
      }

      const origin = window.location.origin;
      const syncUrl = `${origin}/?sync=${encodeURIComponent(data.token)}`;
      const qrDataUrl = await QRCode.toDataURL(syncUrl, {
        width: 240,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#0f172a',
          light: '#ffffff',
        },
      });

      if (!qrDataUrl.startsWith('data:image/png;base64,')) {
        throw new Error('Failed to render QR code image.');
      }

      setSession({
        token: data.token,
        code: data.code,
        mode: data.mode,
        accountCount: data.accountCount,
        expiresAt: data.expiresAt,
        qrDataUrl,
        syncUrl,
      });
      setNowMs(Date.now());
    } catch (err: any) {
      setShareError(err?.message || 'Unable to generate QR code right now. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  }, [getSanitizedAccountsForSync]);

  // Revoke active QR session on the server
  const revokeCurrentSession = useCallback(async () => {
    if (!session?.token) return;
    const tokenToRevoke = session.token;
    setSession(null);
    try {
      await fetch(`/api/account-sync/${encodeURIComponent(tokenToRevoke)}`, {
        method: 'DELETE',
      });
    } catch {
      // Ignore network errors when clearing locally
    }
  }, [session]);

  // Fetch accounts for a scanned QR token or entered pairing code
  const lookupSyncSession = useCallback(async (rawInput: string) => {
    const tokenOrCode = extractTokenOrCode(rawInput);
    if (!tokenOrCode) {
      setReceiveError('Enter an 8-character sync code or paste a sync link.');
      return;
    }

    setIsLookingUp(true);
    setReceiveError('');
    setPendingAccounts(null);
    setImportSuccess('');

    try {
      const response = await fetch(`/api/account-sync/${encodeURIComponent(tokenOrCode)}`);
      const data = await response.json();
      if (!response.ok || !Array.isArray(data?.accounts)) {
        throw new Error(data?.error || 'Sync code not found or expired.');
      }
      setPendingAccounts(data.accounts);
      setPendingExpiresAt(data.expiresAt || null);
    } catch (err: any) {
      setReceiveError(err?.message || 'Could not load accounts for that code.');
    } finally {
      setIsLookingUp(false);
    }
  }, []);

  // Listen for custom open events across the app
  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<OpenAccountSyncDetail>).detail || {};
      const nextTab = detail.tab || 'share';
      const nextScope = detail.accountId || 'all';
      setActiveTab(nextTab);
      setSelectedScope(nextScope);
      setImportSuccess('');
      setReceiveError('');
      setIsOpen(true);

      if (nextTab === 'share') {
        void generateQrSession(nextScope);
      }
    };
    window.addEventListener(OPEN_ACCOUNT_SYNC_EVENT, handler);
    return () => window.removeEventListener(OPEN_ACCOUNT_SYNC_EVENT, handler);
  }, [generateQrSession]);

  // Auto-handle QR scan landing URL (`?sync=<token>`)
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      const syncToken = url.searchParams.get('sync');
      if (syncToken && syncToken.trim().length > 0) {
        url.searchParams.delete('sync');
        window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
        setActiveTab('receive');
        setCodeInput(syncToken.trim());
        setIsOpen(true);
        void lookupSyncSession(syncToken.trim());
      }
    } catch {
      // Ignore URL parsing issues
    }
  }, [lookupSyncSession]);

  // Live countdown ticker while modal is open with an active session
  useEffect(() => {
    if (!isOpen || !session) return;
    const interval = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [isOpen, session]);

  const timeRemaining = session ? Math.max(0, session.expiresAt - nowMs) : 0;
  const isExpired = Boolean(session && timeRemaining <= 0);

  const selectedLabel = useMemo(() => {
    if (selectedScope === 'all') {
      return `All Saved Accounts (${savedAccounts.length})`;
    }
    const found = savedAccounts.find(a => a.id === selectedScope);
    return found ? found.gamerTag : 'Selected Account';
  }, [selectedScope, savedAccounts]);

  if (!isOpen) return null;

  const handleCopy = async (value: string, field: 'link' | 'code') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 2000);
    } catch {
      setShareError('Clipboard permission blocked. You can highlight and copy the code manually.');
    }
  };

  const handleDownloadQr = () => {
    if (!session?.qrDataUrl) return;
    const link = document.createElement('a');
    link.href = session.qrDataUrl;
    link.download = `sone-plays-qr-${session.code}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSaveProgressAndRefresh = () => {
    saveCurrentAccountSnapshot();
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2000);
    void generateQrSession(selectedScope);
  };

  const handleImport = (switchToFirst: boolean) => {
    if (!pendingAccounts || pendingAccounts.length === 0) return;
    const { importedCount, updatedCount } = importSyncedAccounts(pendingAccounts, switchToFirst);
    setImportSuccess(
      switchToFirst
        ? `Saved & switched to ${pendingAccounts[0].gamerTag} (${importedCount} added, ${updatedCount} updated).`
        : `Saved ${pendingAccounts.length} account(s) to this device (${importedCount} added, ${updatedCount} updated).`
    );
    setPendingAccounts(null);
    setCodeInput('');
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-sync-modal-title"
    >
      <div className="relative w-full max-w-xl bg-[#16181a] border border-neutral-800 rounded-3xl shadow-2xl overflow-hidden text-neutral-100 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#0e291f] via-[#151e1b] to-[#16181a] border-b border-neutral-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#00875a]/20 border border-[#00875a]/40 flex items-center justify-center text-[#34a853]">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2 id="account-sync-modal-title" className="text-base font-bold text-white font-display">
                Save & Sync Accounts via QR Code
              </h2>
              <p className="text-[11px] text-neutral-400">
                Scan on your phone, tablet, or second device to open your saved accounts
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="w-8 h-8 rounded-full bg-neutral-800/80 hover:bg-neutral-700 flex items-center justify-center text-neutral-400 hover:text-white transition-colors"
            aria-label="Close account sync modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 gap-1.5 bg-neutral-900/90 p-1 rounded-2xl border border-neutral-800">
            <button
              type="button"
              onClick={() => {
                setActiveTab('share');
                if (!session) void generateQrSession(selectedScope);
              }}
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'share'
                  ? 'bg-[#00875a] text-white shadow-sm'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-800/70'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Show QR Code</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('receive')}
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'receive'
                  ? 'bg-[#00875a] text-white shadow-sm'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-800/70'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Enter Sync Code</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          {activeTab === 'share' ? (
            <>
              {/* Account Scope Selector & Quick Save */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-neutral-900/70 border border-neutral-800 rounded-2xl p-3">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  {selectedScope === 'all' ? (
                    <Users className="w-4 h-4 text-[#34a853] shrink-0" />
                  ) : (
                    <User className="w-4 h-4 text-[#34a853] shrink-0" />
                  )}
                  <label htmlFor="sync-account-scope" className="sr-only">
                    Choose account to sync
                  </label>
                  <select
                    id="sync-account-scope"
                    value={selectedScope}
                    onChange={e => {
                      const nextScope = e.target.value;
                      setSelectedScope(nextScope);
                      void generateQrSession(nextScope);
                    }}
                    className="w-full bg-neutral-950 border border-neutral-700 focus:border-[#00875a] text-xs font-semibold text-white rounded-xl px-3 py-2 outline-none"
                  >
                    <option value="all">All Saved Accounts ({savedAccounts.length})</option>
                    {savedAccounts.map(acc => (
                      <option key={acc.id} value={acc.id}>
                        {acc.gamerTag} {currentUser?.id === acc.id ? `(Current • $${wallet.cashBalance.toFixed(2)})` : `(${acc.email || 'Local'})`}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleSaveProgressAndRefresh}
                  disabled={isGenerating}
                  className="px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold text-emerald-300 flex items-center justify-center gap-1.5 shrink-0 transition-colors"
                >
                  {savedFeedback ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Saved!</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Now & Update</span>
                    </>
                  )}
                </button>
              </div>

              {shareError && (
                <div className="p-3 rounded-2xl bg-red-950/40 border border-red-800/60 text-xs text-red-200 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{shareError}</span>
                </div>
              )}

              {/* QR Display Card */}
              <div className="bg-neutral-900/70 border border-neutral-800 rounded-3xl p-5 flex flex-col items-center text-center gap-4">
                {isGenerating ? (
                  <div className="w-56 h-56 rounded-2xl bg-neutral-950 border border-neutral-800 flex flex-col items-center justify-center gap-3">
                    <RefreshCw className="w-7 h-7 text-[#34a853] animate-spin" />
                    <span className="text-xs text-neutral-400 font-medium">Generating secure QR code...</span>
                  </div>
                ) : session && !isExpired ? (
                  <>
                    <div className="p-3.5 rounded-2xl bg-white shadow-xl border-4 border-emerald-500/20">
                      <img
                        src={session.qrDataUrl}
                        alt={`QR code to sync ${selectedLabel}`}
                        className="w-48 h-48 sm:w-52 sm:h-52 object-contain block"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-xs font-bold text-white flex items-center justify-center gap-1.5">
                        <ArrowRightLeft className="w-3.5 h-3.5 text-[#34a853]" />
                        <span>
                          Ready to transfer {session.accountCount} account{session.accountCount === 1 ? '' : 's'}
                        </span>
                      </div>
                      <div className="inline-flex items-center gap-1.5 text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/25 px-2.5 py-1 rounded-lg font-mono">
                        <Clock className="w-3 h-3" />
                        <span>Expires in {formatCountdown(timeRemaining)}</span>
                      </div>
                    </div>

                    {/* Manual Code & Actions */}
                    <div className="w-full bg-neutral-950/90 border border-neutral-800 rounded-2xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="text-left">
                        <div className="text-[10px] uppercase tracking-wider font-bold text-neutral-500">
                          Or Enter Code on Other Device
                        </div>
                        <div className="text-lg font-black tracking-[0.22em] text-emerald-400 font-mono">
                          {session.code}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopy(session.code, 'code')}
                          className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-white flex items-center gap-1 transition-colors"
                        >
                          {copiedField === 'code' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedField === 'code' ? 'Copied' : 'Code'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopy(session.syncUrl, 'link')}
                          className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-white flex items-center gap-1 transition-colors"
                        >
                          {copiedField === 'link' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Link2 className="w-3.5 h-3.5" />}
                          <span>{copiedField === 'link' ? 'Copied' : 'Link'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadQr}
                          className="px-2.5 py-1.5 rounded-xl bg-[#00875a] hover:bg-[#00754a] text-xs font-semibold text-white flex items-center gap-1 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>PNG</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-[11px]">
                      <button
                        type="button"
                        onClick={() => generateQrSession(selectedScope)}
                        className="text-neutral-300 hover:text-white flex items-center gap-1 font-semibold transition-colors"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>New QR Code</span>
                      </button>
                      <span className="text-neutral-700">|</span>
                      <button
                        type="button"
                        onClick={revokeCurrentSession}
                        className="text-red-400 hover:text-red-300 flex items-center gap-1 font-semibold transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Revoke Code</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="py-8 flex flex-col items-center gap-3">
                    <QrCode className="w-10 h-10 text-neutral-600" />
                    <p className="text-xs text-neutral-400 max-w-xs">
                      {isExpired
                        ? 'This QR code expired for your protection. Generate a fresh code to continue syncing.'
                        : 'Generate a scannable QR code to open your saved accounts on another device.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => generateQrSession(selectedScope)}
                      className="px-4 py-2 rounded-xl bg-[#00875a] hover:bg-[#00754a] text-xs font-bold text-white flex items-center gap-1.5 transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Generate QR Code</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Privacy & Security Note */}
              <div className="p-3 rounded-2xl bg-emerald-950/25 border border-emerald-500/25 flex items-start gap-2.5 text-[11px] text-neutral-300 leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-[#34a853] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-emerald-300">Safe Transfer:</strong> Passwords are never included in QR codes. Each sync code uses a random link that expires after 15 minutes and can be revoked anytime.
                </span>
              </div>
            </>
          ) : (
            <>
              {/* Receive Tab: Paste Code or Sync Link */}
              <div className="space-y-3">
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Already scanned a QR code? Your accounts appear here automatically. You can also enter the 8-character sync code or paste the full sync link from your other device.
                </p>

                <form
                  onSubmit={e => {
                    e.preventDefault();
                    void lookupSyncSession(codeInput);
                  }}
                  className="flex flex-col sm:flex-row gap-2"
                >
                  <div className="relative flex-1">
                    <KeyRound className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={codeInput}
                      onChange={e => setCodeInput(e.target.value)}
                      placeholder="Enter 8-char code (e.g. A7K9P2QX) or paste link"
                      className="w-full bg-neutral-950 border border-neutral-700 focus:border-[#00875a] rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-neutral-500 outline-none font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isLookingUp}
                    className="px-4 py-2.5 rounded-xl bg-[#00875a] hover:bg-[#00754a] disabled:opacity-60 text-xs font-bold text-white shrink-0 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {isLookingUp ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Finding...</span>
                      </>
                    ) : (
                      <span>Load Accounts</span>
                    )}
                  </button>
                </form>

                {receiveError && (
                  <div className="p-3 rounded-2xl bg-red-950/40 border border-red-800/60 text-xs text-red-200 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <span>{receiveError}</span>
                  </div>
                )}

                {importSuccess && (
                  <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 text-xs text-emerald-200 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#34a853] shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="font-bold text-white">Accounts Saved on This Device!</div>
                      <p>{importSuccess}</p>
                    </div>
                  </div>
                )}

                {/* Pending Import Preview Card */}
                {pendingAccounts && pendingAccounts.length > 0 && (
                  <div className="bg-neutral-900/80 border border-[#00875a]/40 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-bold text-white">
                        Found {pendingAccounts.length} Account{pendingAccounts.length === 1 ? '' : 's'} Ready to Import
                      </div>
                      {pendingExpiresAt && (
                        <span className="text-[10px] font-mono text-amber-300">
                          Valid until {new Date(pendingExpiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>

                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {pendingAccounts.map(acc => {
                        const snapProfile = acc.dataSnapshot?.profile;
                        const snapWallet = acc.dataSnapshot?.wallet;
                        return (
                          <div
                            key={acc.id}
                            className="p-3 rounded-xl bg-neutral-950/90 border border-neutral-800 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-xl bg-neutral-800 border border-neutral-700 flex items-center justify-center shrink-0">
                                <GameSprite token={acc.avatar} className="w-6 h-6" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-white truncate">{acc.gamerTag}</div>
                                <div className="text-[11px] text-neutral-400 truncate">
                                  {acc.email || 'Saved Sone Plays Account'}
                                </div>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="text-xs font-mono font-bold text-emerald-400">
                                ${(snapWallet?.cashBalance ?? (acc.id === currentUser?.id ? wallet.cashBalance : 0)).toFixed(2)}
                              </div>
                              <div className="text-[10px] text-neutral-400">
                                Lv.{snapProfile?.level ?? (acc.id === currentUser?.id ? profile.level : 1)} • {(snapWallet?.coinsBalance ?? 0).toLocaleString()} coins
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleImport(true)}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-[#00875a] hover:bg-[#00754a] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Save & Switch Now</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleImport(false)}
                        className="py-2.5 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Save Only</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
