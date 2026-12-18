import React, { useState, useEffect, useCallback } from 'react';
import {
  Cloud,
  HardDrive,
  UploadCloud,
  Download,
  Trash2,
  ExternalLink,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertTriangle,
  FileJson,
  FileText,
  LogOut,
  ShieldCheck,
  Sparkles,
  Database,
  ArrowUpDown,
  Clock,
  Check,
  X,
  Laptop,
  Gamepad2,
  Folder,
  Coins,
} from 'lucide-react';
import { useGame } from '../../context/GameContext';
import {
  initAuth,
  googleSignIn,
  logout,
  listDriveFiles,
  downloadDriveFile,
  uploadSaveToDrive,
  deleteDriveFile,
  getDriveAbout,
  DriveFile,
  DriveStorageQuota,
  DriveUserInfo,
  GOOGLE_DRIVE_SCOPES,
} from '../../services/googleDriveService';
import { User } from 'firebase/auth';

export const GoogleDriveView: React.FC = () => {
  const {
    theme,
    profile,
    stats,
    achievements,
    wallet,
    customGames,
    getMasterSnapshot,
    restoreFromSnapshot,
    addToast,
  } = useGame();

  // Auth state
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Drive state
  const [driveUserInfo, setDriveUserInfo] = useState<DriveUserInfo | null>(null);
  const [storageQuota, setStorageQuota] = useState<DriveStorageQuota | null>(null);
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<'backups' | 'all'>('backups');

  // Operation states
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [customBackupNote, setCustomBackupNote] = useState<string>('');

  // Confirmation Modals (Mandatory for destructive/mutating actions)
  const [fileToDelete, setFileToDelete] = useState<DriveFile | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const [previewBackupData, setPreviewBackupData] = useState<{
    file: DriveFile;
    snapshot: any;
  } | null>(null);
  const [isRestoring, setIsRestoring] = useState<boolean>(false);

  // Initialize auth listener on mount
  useEffect(() => {
    const unsubscribe = initAuth(
      (user) => {
        setGoogleUser(user);
        setAuthError(null);
      },
      () => {
        setGoogleUser(null);
      }
    );
    return () => unsubscribe();
  }, []);

  // Fetch Drive data when authenticated
  const refreshDriveData = useCallback(async () => {
    if (!googleUser) return;
    setIsLoadingFiles(true);
    setAuthError(null);
    try {
      const [aboutData, filesList] = await Promise.all([
        getDriveAbout().catch(() => ({ user: undefined, storageQuota: undefined })),
        listDriveFiles(searchQuery),
      ]);

      if (aboutData.user) setDriveUserInfo(aboutData.user);
      if (aboutData.storageQuota) setStorageQuota(aboutData.storageQuota);
      setFiles(filesList);
    } catch (err: any) {
      console.error('Failed to load Google Drive files:', err);
      setAuthError(err.message || 'Failed to connect to Google Drive.');
    } finally {
      setIsLoadingFiles(false);
    }
  }, [googleUser, searchQuery]);

  useEffect(() => {
    if (googleUser) {
      refreshDriveData();
    }
  }, [googleUser, refreshDriveData]);

  // Handle Google Sign In
  const handleSignIn = async () => {
    setIsAuthenticating(true);
    setAuthError(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setGoogleUser(result.user);
        addToast({
          type: 'quest',
          title: 'Connected to Google Drive!',
          subtitle: `Signed in as ${result.user.displayName || result.user.email}`,
        });
      }
    } catch (err: any) {
      console.error('Sign-in error:', err);
      setAuthError(err.message || 'Google Drive authentication was cancelled or failed.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  // Handle Google Sign Out
  const handleSignOut = async () => {
    try {
      await logout();
      setGoogleUser(null);
      setDriveUserInfo(null);
      setStorageQuota(null);
      setFiles([]);
      addToast({
        type: 'quest',
        title: 'Disconnected from Google Drive',
        subtitle: 'OAuth access token cleared from memory.',
      });
    } catch (err: any) {
      console.error('Sign out error:', err);
    }
  };

  // Upload current game save
  const handleBackupNow = async () => {
    if (!googleUser) {
      await handleSignIn();
      return;
    }

    setIsUploading(true);
    try {
      const snapshot = getMasterSnapshot();
      const dateStr = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const filename = `sone-plays-backup-${profile.gamerTag.toLowerCase().replace(/[^a-z0-9]/g, '_')}-${dateStr}.json`;
      const description = `Sone Plays Cloud Save - Level ${profile.level} (${profile.gamerTag}), $${wallet.cashBalance.toFixed(2)} Cash, ${wallet.coinsBalance} Coins, ${achievements.filter(a => a.unlocked).length} Achievements. ${customBackupNote ? `Note: ${customBackupNote}` : ''}`;

      const content = JSON.stringify(snapshot, null, 2);
      const uploadedFile = await uploadSaveToDrive(filename, content, description);

      addToast({
        type: 'achievement',
        title: 'Cloud Backup Created in Google Drive!',
        subtitle: `Saved as ${uploadedFile.name}`,
      });

      setCustomBackupNote('');
      await refreshDriveData();
    } catch (err: any) {
      console.error('Backup error:', err);
      alert(`Failed to back up to Google Drive: ${err.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  // Prepare restore: fetch and preview snapshot
  const handleInspectBackupForRestore = async (file: DriveFile) => {
    setIsRestoring(true);
    try {
      const content = await downloadDriveFile(file.id);
      const snapshot = JSON.parse(content);
      if (!snapshot || typeof snapshot !== 'object') {
        throw new Error('File is not a valid JSON save snapshot.');
      }
      setPreviewBackupData({ file, snapshot });
    } catch (err: any) {
      console.error('Restore preview error:', err);
      alert(`Could not load save preview: ${err.message}`);
    } finally {
      setIsRestoring(false);
    }
  };

  // Execute restore after user confirmation
  const handleConfirmRestore = () => {
    if (!previewBackupData) return;
    const success = restoreFromSnapshot(previewBackupData.snapshot);
    if (success) {
      setPreviewBackupData(null);
    } else {
      alert('Failed to apply snapshot to current game.');
    }
  };

  // Execute file deletion after user confirmation
  const handleConfirmDelete = async () => {
    if (!fileToDelete) return;
    setIsDeleting(true);
    try {
      await deleteDriveFile(fileToDelete.id);
      addToast({
        type: 'quest',
        title: 'File Deleted from Google Drive',
        subtitle: fileToDelete.name,
      });
      setFileToDelete(null);
      setFiles(prev => prev.filter(f => f.id !== fileToDelete.id));
    } catch (err: any) {
      console.error('Delete error:', err);
      alert(`Failed to delete file from Google Drive: ${err.message}`);
    } finally {
      setIsDeleting(false);
    }
  };

  // Format bytes into readable format
  const formatBytes = (bytesStr?: string | number) => {
    if (!bytesStr) return 'Unknown size';
    const bytes = typeof bytesStr === 'string' ? parseInt(bytesStr, 10) : bytesStr;
    if (isNaN(bytes)) return 'Unknown size';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  };

  // Filtered files
  const displayedFiles = files.filter(f => {
    if (activeFilter === 'backups') {
      return f.isGameBackup || f.name.toLowerCase().endsWith('.json') || (f.description && f.description.includes('Sone Plays'));
    }
    return true;
  });

  const quotaLimit = storageQuota?.limit ? parseInt(storageQuota.limit, 10) : 15 * 1024 * 1024 * 1024;
  const quotaUsed = storageQuota?.usage ? parseInt(storageQuota.usage, 10) : 0;
  const quotaPercent = Math.min(100, Math.round((quotaUsed / (quotaLimit || 1)) * 100));

  return (
    <div id="google-drive-view-container" className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Header Banner */}
      <div
        className={`rounded-3xl p-6 sm:p-8 border shadow-lg relative overflow-hidden transition-colors ${
          theme === 'light'
            ? 'bg-gradient-to-r from-emerald-50 via-teal-50 to-sky-50 border-emerald-200 text-slate-900'
            : 'bg-gradient-to-r from-[#14231b] via-[#161f28] to-[#1a1829] border-emerald-500/20 text-white'
        }`}
      >
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white shadow-md flex items-center justify-center p-2.5 shrink-0 border border-slate-200">
              {/* Google Drive Logo SVG */}
              <svg viewBox="0 0 87.3 78" className="w-full h-full">
                <path d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8h-27.5c0 1.55.4 3.1 1.2 4.5z" fill="#0066da"/>
                <path d="m43.65 25-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44c-.8 1.4-1.2 2.95-1.2 4.5h27.5z" fill="#00ac47"/>
                <path d="m73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5h-27.5l5.85 10.15z" fill="#ea4335"/>
                <path d="m43.65 25 13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2h-18.5c-1.6 0-3.15.45-4.5 1.2z" fill="#00832d"/>
                <path d="m59.8 53h-32.3l-13.75 23.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z" fill="#2684fc"/>
                <path d="m73.4 26.5-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8 16.15 28h27.45c0-1.55-.4-3.1-1.2-4.5z" fill="#ffba00"/>
              </svg>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h1 className="text-2xl sm:text-3xl font-black font-display tracking-tight">
                  Google Drive Cloud Save
                </h1>
                {googleUser ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Connected
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                    <AlertTriangle className="w-3.5 h-3.5" /> Not Connected
                  </span>
                )}
              </div>
              <p className={`text-xs sm:text-sm max-w-2xl ${theme === 'light' ? 'text-slate-600' : 'text-neutral-300'}`}>
                Seamlessly back up your entire gamer profile, cash wallet balance, mini-game high scores, unlocked achievements, and custom AI Studio games to your personal Google Drive account with your permission.
              </p>
            </div>
          </div>

          {/* Quick Action Button in Hero */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto shrink-0">
            {googleUser ? (
              <button
                id="hero-backup-now-btn"
                type="button"
                onClick={handleBackupNow}
                disabled={isUploading}
                className="px-5 py-3 rounded-2xl bg-[#00875a] hover:bg-[#00754a] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
              >
                {isUploading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Backing Up to Drive...</span>
                  </>
                ) : (
                  <>
                    <UploadCloud className="w-4 h-4" />
                    <span>Back Up Now to Drive</span>
                  </>
                )}
              </button>
            ) : (
              <button
                id="hero-signin-btn"
                type="button"
                onClick={handleSignIn}
                disabled={isAuthenticating}
                className="px-5 py-3 rounded-2xl bg-white text-slate-900 hover:bg-slate-100 font-bold text-xs sm:text-sm flex items-center justify-center gap-2.5 shadow-md border border-slate-300 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
              >
                {/* Official Google 'G' Logo */}
                <svg className="w-4 h-4" viewBox="0 0 48 48">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                </svg>
                <span>{isAuthenticating ? 'Connecting...' : 'Sign in with Google'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {authError && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{authError}</span>
          </div>
          <button
            onClick={() => setAuthError(null)}
            className="text-rose-500 hover:text-rose-400 text-xs underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Account Status Card or Official Google Sign-In Card */}
      {!googleUser ? (
        <div
          id="google-signin-prompt-card"
          className={`rounded-3xl p-8 border text-center transition-colors shadow-md ${
            theme === 'light' ? 'bg-white border-slate-300' : 'bg-[#181818] border-neutral-800'
          }`}
        >
          <div className="w-16 h-16 rounded-3xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center mb-4">
            <HardDrive className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold font-display mb-2">
            Connect Your Google Drive Account
          </h2>
          <p className={`text-xs sm:text-sm max-w-lg mx-auto mb-6 ${theme === 'light' ? 'text-slate-600' : 'text-neutral-400'}`}>
            Authorize this application to read and write your Sone Plays game saves and backups directly in your personal Google Drive storage with your permission.
          </p>

          {/* Official Google Sign-In Button as required by Workspace integration guidelines */}
          <div className="flex justify-center">
            <button
              id="gsi-drive-signin-btn"
              type="button"
              onClick={handleSignIn}
              disabled={isAuthenticating}
              className={`inline-flex items-center gap-3 px-6 py-3.5 rounded-2xl font-bold text-sm border shadow-md transition-all hover:scale-105 active:scale-95 disabled:opacity-50 ${
                theme === 'light'
                  ? 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300'
                  : 'bg-white hover:bg-slate-100 text-slate-900 border-transparent'
              }`}
            >
              <div className="w-5 h-5 flex items-center justify-center">
                <svg viewBox="0 0 48 48" className="w-5 h-5">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
                </svg>
              </div>
              <span>{isAuthenticating ? 'Authorizing Google Drive...' : 'Sign in with Google'}</span>
            </button>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-[11px] text-neutral-500 dark:text-neutral-400">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Direct Client-Side Token Authentication
            </span>
            <span>•</span>
            <span>No Server-Side Token Storage</span>
            <span>•</span>
            <span>End-to-End Game State Preservation</span>
          </div>
        </div>
      ) : (
        /* Connected Google Drive User Details & Quota Bar */
        <div
          id="connected-drive-account-card"
          className={`rounded-3xl p-6 border shadow-md transition-colors ${
            theme === 'light' ? 'bg-white border-slate-300' : 'bg-[#181818] border-neutral-800'
          }`}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-neutral-200 dark:border-neutral-800">
            <div className="flex items-center gap-3.5">
              {googleUser.photoURL ? (
                <img
                  src={googleUser.photoURL}
                  alt={googleUser.displayName || 'Google User'}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-2xl border-2 border-[#00875a] object-cover shadow-sm"
                />
              ) : (
                <div className="w-12 h-12 rounded-2xl bg-[#00875a] text-white font-bold flex items-center justify-center text-lg shadow-sm">
                  {googleUser.displayName ? googleUser.displayName[0] : 'G'}
                </div>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {googleUser.displayName || 'Google Drive User'}
                  </h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                    Active Session
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-neutral-400">
                  {googleUser.email}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                id="refresh-drive-data-btn"
                onClick={refreshDriveData}
                disabled={isLoadingFiles}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                  theme === 'light'
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
                    : 'bg-neutral-900 hover:bg-neutral-800 text-neutral-200 border-neutral-700'
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingFiles ? 'animate-spin' : ''}`} />
                <span>Sync Files</span>
              </button>

              <button
                type="button"
                id="disconnect-drive-btn"
                onClick={handleSignOut}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 flex items-center gap-1.5 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Disconnect</span>
              </button>
            </div>
          </div>

          {/* Drive Storage Quota bar */}
          <div className="pt-4">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-slate-700 dark:text-neutral-300 flex items-center gap-1.5">
                <HardDrive className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Google Drive Storage
              </span>
              <span className="text-slate-500 dark:text-neutral-400 font-mono text-[11px]">
                {formatBytes(quotaUsed)} of {formatBytes(quotaLimit)} used ({quotaPercent}%)
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-neutral-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
                style={{ width: `${Math.max(2, quotaPercent)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Cloud Save / Backup Creator Bar */}
      {googleUser && (
        <div
          id="backup-creator-card"
          className={`rounded-3xl p-6 border shadow-md transition-colors ${
            theme === 'light' ? 'bg-white border-slate-300' : 'bg-[#181818] border-neutral-800'
          }`}
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <UploadCloud className="w-4 h-4 text-[#00875a]" />
                <span>Create New Google Drive Save Point</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                Captures your current live profile (Level {profile.level}), ${wallet.cashBalance.toFixed(2)} cash, {wallet.coinsBalance} coins, and {achievements.filter(a => a.unlocked).length} achievements.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3">
            <input
              type="text"
              id="backup-note-input"
              value={customBackupNote}
              onChange={(e) => setCustomBackupNote(e.target.value)}
              placeholder="Optional backup note (e.g. 'Before Subway Surfers marathon', 'Unlocked Diamond')"
              className={`w-full px-4 py-2.5 rounded-xl border text-xs outline-none transition-colors ${
                theme === 'light'
                  ? 'bg-slate-50 border-slate-300 text-slate-900 focus:border-[#00754a]'
                  : 'bg-neutral-900 border-neutral-700 text-white focus:border-[#00875a]'
              }`}
            />
            <button
              id="create-backup-btn"
              type="button"
              onClick={handleBackupNow}
              disabled={isUploading}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#00875a] hover:bg-[#00754a] text-white font-bold text-xs flex items-center justify-center gap-2 shrink-0 shadow-md transition-all disabled:opacity-60"
            >
              {isUploading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-4 h-4" />
                  <span>Upload Backup</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Google Drive Files Explorer */}
      {googleUser && (
        <div
          id="drive-files-explorer-card"
          className={`rounded-3xl border shadow-md overflow-hidden transition-colors ${
            theme === 'light' ? 'bg-white border-slate-300' : 'bg-[#181818] border-neutral-800'
          }`}
        >
          {/* Controls Bar */}
          <div className="p-4 sm:p-6 border-b border-neutral-200 dark:border-neutral-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Filter tabs */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                id="filter-backups-tab"
                onClick={() => setActiveFilter('backups')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5 ${
                  activeFilter === 'backups'
                    ? 'bg-[#00875a] text-white shadow-sm'
                    : theme === 'light'
                    ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
                }`}
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>Sone Plays Backups ({files.filter(f => f.isGameBackup || f.name.endsWith('.json')).length})</span>
              </button>
              <button
                type="button"
                id="filter-all-files-tab"
                onClick={() => setActiveFilter('all')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5 ${
                  activeFilter === 'all'
                    ? 'bg-[#00875a] text-white shadow-sm'
                    : theme === 'light'
                    ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
                }`}
              >
                <Folder className="w-3.5 h-3.5" />
                <span>All Drive Files ({files.length})</span>
              </button>
            </div>

            {/* Search Input */}
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                id="search-drive-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && refreshDriveData()}
                placeholder="Search Google Drive files..."
                className={`w-full pl-9 pr-4 py-2 rounded-xl border text-xs outline-none transition-colors ${
                  theme === 'light'
                    ? 'bg-slate-50 border-slate-300 text-slate-900 focus:border-[#00754a]'
                    : 'bg-neutral-900 border-neutral-700 text-white focus:border-[#00875a]'
                }`}
              />
            </div>
          </div>

          {/* Files List */}
          {isLoadingFiles ? (
            <div className="py-16 text-center">
              <RefreshCw className="w-8 h-8 text-[#00875a] animate-spin mx-auto mb-3" />
              <p className="text-xs text-slate-500 dark:text-neutral-400">Loading files from Google Drive...</p>
            </div>
          ) : displayedFiles.length === 0 ? (
            <div className="py-16 text-center px-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center mb-3">
                <FileJson className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-slate-800 dark:text-white mb-1">
                {activeFilter === 'backups' ? 'No Game Backups Found' : 'No Files Found in Google Drive'}
              </h4>
              <p className="text-xs text-slate-500 dark:text-neutral-400 max-w-sm mx-auto mb-4">
                {activeFilter === 'backups'
                  ? 'Click "Back Up Now to Drive" above to create your first cloud save snapshot in your Google Drive.'
                  : 'No files match your query in your Google Drive.'}
              </p>
              {activeFilter === 'backups' && (
                <button
                  type="button"
                  onClick={handleBackupNow}
                  className="px-4 py-2 rounded-xl bg-[#00875a] text-white text-xs font-bold inline-flex items-center gap-2 shadow-sm"
                >
                  <UploadCloud className="w-4 h-4" />
                  Create First Backup
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {displayedFiles.map(file => (
                <div
                  key={file.id}
                  id={`drive-file-${file.id}`}
                  className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                    theme === 'light' ? 'hover:bg-slate-50' : 'hover:bg-neutral-900/60'
                  }`}
                >
                  {/* File Metadata */}
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                        file.isGameBackup
                          ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                          : 'bg-slate-100 dark:bg-neutral-800 border-slate-200 dark:border-neutral-700 text-slate-600 dark:text-neutral-300'
                      }`}
                    >
                      {file.isGameBackup ? <FileJson className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate max-w-md">
                          {file.name}
                        </span>
                        {file.isGameBackup && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#00875a]/15 text-[#00875a] dark:text-emerald-300 border border-[#00875a]/30 shrink-0">
                            Sone Save
                          </span>
                        )}
                      </div>

                      {file.description && (
                        <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5 line-clamp-1">
                          {file.description}
                        </p>
                      )}

                      <div className="flex items-center gap-3 text-[11px] text-slate-400 dark:text-neutral-500 mt-1">
                        <span>{formatBytes(file.size)}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {file.modifiedTime ? new Date(file.modifiedTime).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : 'Unknown date'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                    {/* Restore Action */}
                    {file.isGameBackup && (
                      <button
                        type="button"
                        id={`restore-file-btn-${file.id}`}
                        onClick={() => handleInspectBackupForRestore(file)}
                        disabled={isRestoring}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm"
                        title="Inspect and restore save from this backup"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Restore Save</span>
                      </button>
                    )}

                    {/* Open in Drive Link */}
                    {file.webViewLink && (
                      <a
                        href={file.webViewLink}
                        target="_blank"
                        rel="noreferrer noopener"
                        id={`open-in-drive-link-${file.id}`}
                        className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${
                          theme === 'light'
                            ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                            : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border-neutral-700'
                        }`}
                        title="View in Google Drive web"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}

                    {/* Mandatory Confirmation Trigger for Deletion */}
                    <button
                      type="button"
                      id={`delete-file-btn-${file.id}`}
                      onClick={() => setFileToDelete(file)}
                      className="w-8 h-8 rounded-xl flex items-center justify-center border border-rose-500/20 text-rose-500 hover:bg-rose-500/10 transition-colors"
                      title="Delete from Google Drive"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MANDATORY USER CONFIRMATION DIALOG: FILE DELETION (WORKSPACE GUIDELINE)   */}
      {/* ========================================================================= */}
      {fileToDelete && (
        <div
          id="confirm-delete-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
        >
          <div
            id="confirm-delete-modal"
            className={`w-full max-w-md rounded-3xl p-6 border shadow-2xl transition-colors ${
              theme === 'light' ? 'bg-white border-slate-300 text-slate-900' : 'bg-[#181818] border-neutral-800 text-white'
            }`}
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-500 flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-bold font-display mb-1 text-rose-600 dark:text-rose-400">
              Delete File from Google Drive?
            </h3>

            <p className={`text-xs sm:text-sm mb-4 ${theme === 'light' ? 'text-slate-600' : 'text-neutral-300'}`}>
              Are you sure you want to permanently delete this file from your Google Drive account? This action cannot be undone.
            </p>

            <div
              className={`p-3.5 rounded-2xl border mb-6 text-xs ${
                theme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-neutral-900 border-neutral-800'
              }`}
            >
              <div className="font-bold truncate text-slate-900 dark:text-white mb-1">
                {fileToDelete.name}
              </div>
              <div className="flex items-center gap-3 text-slate-500 dark:text-neutral-400 text-[11px]">
                <span>Size: {formatBytes(fileToDelete.size)}</span>
                <span>•</span>
                <span className="font-mono truncate">ID: {fileToDelete.id.slice(0, 12)}...</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                id="cancel-delete-btn"
                onClick={() => setFileToDelete(null)}
                disabled={isDeleting}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition-colors ${
                  theme === 'light'
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
                    : 'bg-neutral-900 hover:bg-neutral-800 text-neutral-200 border-neutral-700'
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                id="confirm-delete-btn"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-2 shadow-md transition-all disabled:opacity-60"
              >
                {isDeleting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete File</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* USER CONFIRMATION DIALOG: RESTORE GAME PROGRESS (MUTATING ACTION)        */}
      {/* ========================================================================= */}
      {previewBackupData && (
        <div
          id="confirm-restore-modal-backdrop"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
        >
          <div
            id="confirm-restore-modal"
            className={`w-full max-w-lg rounded-3xl p-6 border shadow-2xl transition-colors ${
              theme === 'light' ? 'bg-white border-slate-300 text-slate-900' : 'bg-[#181818] border-neutral-800 text-white'
            }`}
          >
            <div className="w-12 h-12 rounded-2xl bg-[#00875a]/15 border border-[#00875a]/30 text-[#00875a] flex items-center justify-center mb-4">
              <Download className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-bold font-display mb-1 text-slate-900 dark:text-white">
              Restore Save from Google Drive?
            </h3>

            <p className={`text-xs sm:text-sm mb-4 ${theme === 'light' ? 'text-slate-600' : 'text-neutral-300'}`}>
              Restoring this save snapshot will update your active gamer profile, wallet coins & cash balance, achievements, and custom games to match this backup.
            </p>

            {/* Preview of data inside backup */}
            <div
              className={`p-4 rounded-2xl border mb-6 space-y-3 ${
                theme === 'light' ? 'bg-slate-50 border-slate-200' : 'bg-neutral-900 border-neutral-800'
              }`}
            >
              <div className="flex items-center justify-between text-xs pb-2 border-b border-neutral-200 dark:border-neutral-800">
                <span className="text-slate-500 dark:text-neutral-400">File Name:</span>
                <span className="font-bold truncate max-w-xs">{previewBackupData.file.name}</span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-2.5 rounded-xl bg-white dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700">
                  <div className="text-[10px] text-slate-400 dark:text-neutral-400">Gamer Profile</div>
                  <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                    {previewBackupData.snapshot.profile?.gamerTag || 'Player'} (Lvl {previewBackupData.snapshot.profile?.level || 1})
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700">
                  <div className="text-[10px] text-slate-400 dark:text-neutral-400">Cash & Coins</div>
                  <div className="font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 flex items-center gap-1">
                    <span>${(previewBackupData.snapshot.wallet?.cashBalance ?? 0).toFixed(2)} • {previewBackupData.snapshot.wallet?.coinsBalance ?? previewBackupData.snapshot.wallet?.coins ?? 0}</span>
                    <Coins className="w-3.5 h-3.5 text-amber-400" />
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700">
                  <div className="text-[10px] text-slate-400 dark:text-neutral-400">Achievements Unlocked</div>
                  <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                    {Array.isArray(previewBackupData.snapshot.achievements)
                      ? previewBackupData.snapshot.achievements.filter((a: any) => a.unlocked).length
                      : 0} / 12
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-white dark:bg-neutral-800/80 border border-neutral-200 dark:border-neutral-700">
                  <div className="text-[10px] text-slate-400 dark:text-neutral-400">Custom AI Games</div>
                  <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                    {Array.isArray(previewBackupData.snapshot.customGames)
                      ? previewBackupData.snapshot.customGames.length
                      : 0} games
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                id="cancel-restore-btn"
                onClick={() => setPreviewBackupData(null)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition-colors ${
                  theme === 'light'
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
                    : 'bg-neutral-900 hover:bg-neutral-800 text-neutral-200 border-neutral-700'
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                id="confirm-restore-btn"
                onClick={handleConfirmRestore}
                className="px-5 py-2.5 rounded-xl bg-[#00875a] hover:bg-[#00754a] text-white text-xs font-bold flex items-center gap-2 shadow-md transition-all"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Confirm & Restore Progress</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
