import React, { useState, useEffect, useCallback } from 'react';
import {
  Database,
  CloudUpload,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  LogOut,
  ShieldCheck,
  Loader2,
  BookmarkPlus,
  Clock,
} from 'lucide-react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { useGame } from '../context/GameContext';
import { auth, googleSignIn, logout } from '../services/googleDriveService';
import {
  syncSavedAccountsToCloud,
  listCloudSavedAccounts,
  createCloudSaveCheckpoint,
  listCloudSaveCheckpoints,
  deleteCloudSaveCheckpoint,
  CloudSavedAccountDoc,
  CloudSaveDoc,
} from '../services/firebaseService';

export const FirebaseCloudSyncCard: React.FC = () => {
  const {
    theme,
    profile,
    stats,
    achievements,
    wallet,
    savedAccounts,
    currentUser,
    getSanitizedAccountsForSync,
    addToast,
  } = useGame();
  const isLight = theme === 'light';

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isSavingCheckpoint, setIsSavingCheckpoint] = useState(false);
  const [isLoadingCloud, setIsLoadingCloud] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [cloudAccounts, setCloudAccounts] = useState<CloudSavedAccountDoc[]>([]);
  const [checkpoints, setCheckpoints] = useState<CloudSaveDoc[]>([]);
  const [checkpointLabel, setCheckpointLabel] = useState('');
  const [checkpointNote, setCheckpointNote] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, user => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadCloudData = useCallback(async () => {
    if (!auth.currentUser) return;
    setIsLoadingCloud(true);
    setErrorMsg(null);
    try {
      const [accs, saves] = await Promise.all([
        listCloudSavedAccounts(),
        listCloudSaveCheckpoints(),
      ]);
      setCloudAccounts(accs);
      setCheckpoints(saves);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load Firebase cloud data.');
    } finally {
      setIsLoadingCloud(false);
    }
  }, []);

  useEffect(() => {
    if (authReady && firebaseUser) {
      void loadCloudData();
    } else if (authReady && !firebaseUser) {
      setCloudAccounts([]);
      setCheckpoints([]);
    }
  }, [authReady, firebaseUser, loadCloudData]);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setErrorMsg(null);
    try {
      await googleSignIn();
      addToast({
        type: 'quest',
        title: 'Firebase Connected',
        subtitle: 'Signed in for permanent cloud account storage.',
      });
    } catch {
      setErrorMsg('Sign-in was cancelled or blocked. Please allow pop-ups and try again.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    setCloudAccounts([]);
    setCheckpoints([]);
  };

  const handleSyncAccounts = async () => {
    if (!firebaseUser) return;
    setIsSyncing(true);
    setErrorMsg(null);
    try {
      const totalGamesPlayed = Object.values(stats).reduce((sum, s) => sum + s.timesPlayed, 0);
      const sanitized = getSanitizedAccountsForSync('all');
      const count = await syncSavedAccountsToCloud(
        sanitized.length > 0 ? sanitized : savedAccounts,
        currentUser?.id,
        profile,
        wallet,
        totalGamesPlayed
      );
      await loadCloudData();
      addToast({
        type: 'achievement',
        title: 'Synced to Firebase Cloud',
        subtitle: `Saved ${count} account slot(s) permanently to Firestore.`,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to sync accounts to Firebase.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleCreateCheckpoint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    const label = checkpointLabel.trim() || `${profile.gamerTag} Lv.${profile.level}`;
    setIsSavingCheckpoint(true);
    setErrorMsg(null);
    try {
      const totalGamesPlayed = Object.values(stats).reduce((sum, s) => sum + s.timesPlayed, 0);
      const unlockedCount = achievements.filter(a => a.unlocked).length;
      await createCloudSaveCheckpoint({
        label,
        note: checkpointNote,
        profile,
        wallet,
        gamesPlayed: totalGamesPlayed,
        unlockedAchievements: unlockedCount,
      });
      setCheckpointLabel('');
      setCheckpointNote('');
      await loadCloudData();
      addToast({
        type: 'quest',
        title: 'Cloud Checkpoint Saved',
        subtitle: `Stored "${label}" permanently in Firebase Firestore.`,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not create cloud checkpoint.');
    } finally {
      setIsSavingCheckpoint(false);
    }
  };

  const handleConfirmDeleteCheckpoint = async (saveId: string) => {
    setErrorMsg(null);
    try {
      await deleteCloudSaveCheckpoint(saveId);
      setCheckpoints(prev => prev.filter(c => c.id !== saveId));
      setConfirmDeleteId(null);
      addToast({
        type: 'quest',
        title: 'Checkpoint Deleted',
        subtitle: 'Removed cloud checkpoint from Firebase Firestore.',
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete checkpoint.');
      setConfirmDeleteId(null);
    }
  };

  return (
    <div
      id="firebase-cloud-sync-card"
      className={`rounded-3xl border p-6 sm:p-7 shadow-xl space-y-5 ${
        isLight
          ? 'bg-white border-amber-300/80 text-slate-900'
          : 'bg-gradient-to-br from-[#231d12] via-[#171614] to-[#121212] border-amber-500/35 text-white'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-500/20 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/35 flex items-center justify-center text-amber-400 shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold font-display">Firebase Cloud Database</h3>
              {firebaseUser && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/15 text-[#34a853] border border-emerald-500/30">
                  Connected
                </span>
              )}
            </div>
            <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>
              Permanent owner-protected Firestore storage for your saved accounts and checkpoints
            </p>
          </div>
        </div>

        {firebaseUser && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadCloudData()}
              disabled={isLoadingCloud}
              className="px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold text-neutral-200 flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingCloud ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="px-3 py-1.5 rounded-xl bg-neutral-900 hover:bg-red-950/50 border border-neutral-700 text-xs font-semibold text-red-300 flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        )}
      </div>

      {!authReady ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs text-neutral-400">
          <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
          <span>Checking Firebase connection...</span>
        </div>
      ) : !firebaseUser ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2">
          <div className="space-y-1 max-w-lg">
            <div className="text-xs font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#34a853]" />
              <span>Keep your saved accounts safe across every device</span>
            </div>
            <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>
              Sign in with Google to save your gamer profile, account slots, and checkpoints directly to Firebase Firestore. Your email stays isolated in a private owner-only document, and passwords are never uploaded.
            </p>
          </div>
          <button
            id="firebase-google-signin-btn"
            type="button"
            onClick={() => void handleSignIn()}
            disabled={isSigningIn}
            className="inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-full bg-white hover:bg-slate-50 text-[#1f1f1f] border border-[#dadce0] shadow-md text-xs font-semibold shrink-0 disabled:opacity-60"
          >
            {isSigningIn ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#4285F4]" />
            ) : (
              <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-4 h-4 block shrink-0">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                <path fill="none" d="M0 0h48v48H0z" />
              </svg>
            )}
            <span>{isSigningIn ? 'Connecting...' : 'Sign in with Google'}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-red-950/40 border border-red-800/60 text-xs text-red-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span className="break-words min-w-0 flex-1">{errorMsg}</span>
            </div>
          )}

          {/* Sync Saved Accounts Action Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-black/30 border border-amber-500/20">
            <div className="space-y-0.5">
              <div className="text-xs font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#34a853]" />
                <span>Signed in as {firebaseUser.email || firebaseUser.displayName || 'Google User'}</span>
              </div>
              <div className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>
                {cloudAccounts.length} saved account slot{cloudAccounts.length === 1 ? '' : 's'} &bull; {checkpoints.length} cloud checkpoint{checkpoints.length === 1 ? '' : 's'} stored in Firestore
              </div>
            </div>
            <button
              id="firebase-sync-accounts-btn"
              type="button"
              disabled={isSyncing}
              onClick={() => void handleSyncAccounts()}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-black text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-60 transition-colors"
            >
              {isSyncing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CloudUpload className="w-3.5 h-3.5" />}
              <span>{isSyncing ? 'Syncing...' : 'Sync All Accounts to Cloud'}</span>
            </button>
          </div>

          {/* Create Named Checkpoint Form */}
          <form onSubmit={e => void handleCreateCheckpoint(e)} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              maxLength={100}
              value={checkpointLabel}
              onChange={e => setCheckpointLabel(e.target.value)}
              placeholder={`Checkpoint label (e.g. ${profile.gamerTag} Lv.${profile.level})`}
              className="sm:col-span-5 bg-neutral-950 border border-neutral-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-500 outline-none"
            />
            <input
              type="text"
              maxLength={240}
              value={checkpointNote}
              onChange={e => setCheckpointNote(e.target.value)}
              placeholder="Optional note..."
              className="sm:col-span-4 bg-neutral-950 border border-neutral-700 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-500 outline-none"
            />
            <button
              type="submit"
              disabled={isSavingCheckpoint}
              className="sm:col-span-3 px-3 py-2 rounded-xl bg-[#00875a] hover:bg-[#00754a] text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {isSavingCheckpoint ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
              <span>Save Checkpoint</span>
            </button>
          </form>

          {/* Live Checkpoints List */}
          {checkpoints.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                <Clock className="w-3 h-3" />
                <span>Saved Cloud Checkpoints</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {checkpoints.map(cp => (
                  <div
                    key={cp.id}
                    className="p-3 rounded-2xl bg-neutral-900/80 border border-neutral-800 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{cp.label}</div>
                      <div className="text-[11px] text-emerald-400 font-mono">
                        Lv.{cp.level} &bull; ${cp.cashBalance.toFixed(2)} &bull; {cp.coinsBalance.toLocaleString()} coins
                      </div>
                      {cp.note && (
                        <div className="text-[11px] text-neutral-400 truncate mt-0.5">{cp.note}</div>
                      )}
                    </div>
                    {confirmDeleteId === cp.id ? (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleConfirmDeleteCheckpoint(cp.id)}
                          className="px-2 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 rounded-lg bg-neutral-800 text-neutral-300 text-[10px] font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(cp.id)}
                        aria-label={`Delete checkpoint ${cp.label}`}
                        className="p-1.5 rounded-lg bg-neutral-800 hover:bg-red-950/60 text-neutral-400 hover:text-red-300 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
