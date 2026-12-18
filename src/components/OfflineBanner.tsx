import React, { useState } from 'react';
import { WifiOff, Database, CheckCircle2, RefreshCw, X, Sparkles } from 'lucide-react';
import { useGame } from '../context/GameContext';

export const OfflineBanner: React.FC = () => {
  const { isOnline, lastCachedTime, achievements, stats, profile, toggleOfflineSimulation, isSimulatedOffline } = useGame();
  const [dismissed, setDismissed] = useState(false);
  const [isChecking, setIsChecking] = useState(false);

  // If online, don't show the banner (reset dismissal state when back online)
  if (isOnline) {
    if (dismissed) setDismissed(false);
    return null;
  }

  if (dismissed) return null;

  const unlockedCount = achievements.filter(a => a.unlocked).length;
  const gamesPlayed = Object.keys(stats).length;

  const handleCheckConnection = () => {
    setIsChecking(true);
    setTimeout(() => {
      setIsChecking(false);
      if (isSimulatedOffline) {
        toggleOfflineSimulation();
      } else if (typeof navigator !== 'undefined' && navigator.onLine) {
        window.location.reload();
      }
    }, 600);
  };

  return (
    <div
      id="offline-cache-banner"
      className="w-full bg-gradient-to-r from-amber-950/90 via-neutral-900 to-amber-950/80 border-b border-amber-500/30 text-xs px-4 py-2.5 transition-all shadow-lg animate-in slide-in-from-top-2 duration-200"
    >
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-amber-200">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center shrink-0 text-amber-400">
            <WifiOff className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-white flex items-center gap-1">
                Offline Mode Active
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                <Database className="w-3 h-3" /> Cached State
              </span>
              {isSimulatedOffline && (
                <span className="text-[10px] text-amber-400/80 italic">
                  (Simulated)
                </span>
              )}
            </div>
            <p className="text-[11px] text-amber-200/80 mt-0.5">
              Viewing cached gamer profile (Lv.{profile.level}), {unlockedCount} unlocked trophies, and stats for {gamesPlayed} games. All games remain fully playable offline!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-auto text-xs">
          <span className="text-[10px] text-amber-400/70 font-mono hidden md:inline">
            Saved: {lastCachedTime}
          </span>

          <button
            id="offline-reconnect-btn"
            onClick={handleCheckConnection}
            disabled={isChecking}
            className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 text-[11px] font-semibold transition-all active:scale-95 disabled:opacity-50"
            title="Check connection"
          >
            <RefreshCw className={`w-3 h-3 ${isChecking ? 'animate-spin' : ''}`} />
            {isChecking ? 'Checking...' : isSimulatedOffline ? 'End Offline Sim' : 'Recheck'}
          </button>

          <button
            onClick={() => setDismissed(true)}
            className="w-7 h-7 rounded-lg hover:bg-white/10 text-amber-300/70 hover:text-amber-200 flex items-center justify-center transition-colors"
            title="Dismiss notice"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
