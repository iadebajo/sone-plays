import React from 'react';
import { Trophy, X, Sparkles, Banknote, Coins } from 'lucide-react';
import { useGame } from '../context/GameContext';

export const AchievementToast: React.FC = () => {
  const { toasts, dismissToast, setActiveTab } = useGame();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 inset-x-0 z-50 flex flex-col items-center pointer-events-none px-4 space-y-2">
      {toasts.map(toast => {
        const isAchievement = toast.type === 'achievement';
        const isLevelUp = toast.type === 'level_up';
        const isCashReward = toast.type === 'cash_reward';

        return (
          <div
            key={toast.id}
            onClick={() => {
              if (isCashReward) setActiveTab('rewards');
              else if (isAchievement) setActiveTab('achievements');
            }}
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl shadow-2xl border transition-all transform animate-in slide-in-from-top duration-300 max-w-md w-full cursor-pointer hover:scale-[1.02] ${
              isCashReward
                ? 'bg-gradient-to-r from-[#0c2a1e] via-[#103828] to-[#0a2016] border-emerald-500 shadow-[0_0_25px_rgba(16,185,129,0.4)]'
                : isLevelUp
                ? 'bg-gradient-to-r from-amber-950/90 via-amber-900/90 to-yellow-950/90 border-amber-500/60 shadow-[0_0_25px_rgba(245,158,11,0.4)]'
                : 'bg-neutral-900/95 border-[#00875a]/70 shadow-[0_0_20px_rgba(0,135,90,0.35)]'
            }`}
          >
            {/* Badge Icon */}
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0 ${
                isCashReward
                  ? 'bg-gradient-to-br from-emerald-400 to-emerald-600 text-neutral-950 shadow-md font-bold'
                  : isLevelUp
                  ? 'bg-gradient-to-br from-amber-400 to-yellow-600 text-neutral-950 shadow-md'
                  : 'bg-gradient-to-br from-[#34a853] to-[#00875a] text-white shadow-md'
              }`}
            >
              {isCashReward ? (
                <Banknote className="w-6 h-6 text-neutral-950" />
              ) : isLevelUp ? (
                <Sparkles className="w-6 h-6 text-neutral-950" />
              ) : (
                <Trophy className="w-5 h-5 text-white" />
              )}
            </div>

            {/* Message Body */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                    isCashReward ? 'text-emerald-300' : 'text-[#34a853]'
                  }`}
                >
                  {isCashReward ? 'Cash Reward Won' : isLevelUp ? 'Level Unlocked' : 'Achievement Unlocked'}
                </span>
                {toast.cash && (
                  <span className="text-[11px] font-black px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono">
                    +${toast.cash.toFixed(2)} USD
                  </span>
                )}
                {toast.coins && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono inline-flex items-center gap-0.5">
                    +{toast.coins} <Coins className="w-3 h-3 text-amber-400" />
                  </span>
                )}
                {toast.xp && !toast.cash && (
                  <span className="text-[11px] font-black px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono">
                    +{toast.xp} XP
                  </span>
                )}
              </div>
              <div className="text-sm font-bold text-white truncate font-display">{toast.title}</div>
              <div className="text-xs text-neutral-400 truncate">{toast.subtitle}</div>
            </div>

            {/* Dismiss Button */}
            <button
              onClick={e => {
                e.stopPropagation();
                dismissToast(toast.id);
              }}
              className="text-neutral-500 hover:text-white p-1 rounded-full transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
