import React, { useState, useMemo } from 'react';
import { Trophy, CheckCircle2, Lock, Sparkles, Filter, Play, Award, Flame, Database, WifiOff } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { GAMES_CATALOG } from '../../data/games';
import { AchievementTier } from '../../types';

export const AchievementsView: React.FC = () => {
  const { achievements, launchGame, profile, isOnline, lastCachedTime } = useGame();
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [selectedGameId, setSelectedGameId] = useState<string>('all');

  const unlockedCount = achievements.filter(a => a.unlocked).length;
  const totalCount = achievements.length;
  const completionPercent = Math.round((unlockedCount / totalCount) * 100);

  const totalPossibleXP = achievements.reduce((acc, a) => acc + a.xp, 0);
  const earnedXP = achievements.filter(a => a.unlocked).reduce((acc, a) => acc + a.xp, 0);

  const achievementGames = useMemo(() => {
    const ids = new Set(achievements.map(a => a.gameId));
    return GAMES_CATALOG.filter(g => ids.has(g.id));
  }, [achievements]);

  const filteredAchievements = achievements.filter(a => {
    const matchesStatus =
      filter === 'all' ? true : filter === 'unlocked' ? a.unlocked : !a.unlocked;
    const matchesGame = selectedGameId === 'all' || a.gameId === selectedGameId;
    return matchesStatus && matchesGame;
  });

  const getTierColor = (tier: AchievementTier) => {
    switch (tier) {
      case 'bronze':
        return { bg: 'bg-amber-900/20', text: 'text-amber-600', border: 'border-amber-800/40', badge: 'Bronze' };
      case 'silver':
        return { bg: 'bg-slate-800/40', text: 'text-slate-300', border: 'border-slate-700/60', badge: 'Silver' };
      case 'gold':
        return { bg: 'bg-amber-500/20', text: 'text-amber-400', border: 'border-amber-500/50', badge: 'Gold' };
      case 'diamond':
        return { bg: 'bg-cyan-500/20', text: 'text-cyan-400', border: 'border-cyan-500/50', badge: 'Diamond' };
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header Trophy Hero */}
      <div className="bg-gradient-to-r from-[#17231c] via-[#1a1a1a] to-[#171f28] border border-neutral-800 rounded-3xl p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-500 to-yellow-300 flex items-center justify-center shadow-[0_0_25px_rgba(245,158,11,0.4)] text-neutral-950 shrink-0">
              <Trophy className="w-8 h-8 text-neutral-950" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-[#34a853] block">
                Google Play Games Showcase
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-white font-display">Trophy & Achievement Hall</h1>
              <p className="text-xs sm:text-sm text-neutral-400 mt-1">
                Unlock milestones across all instant games to level up your Gamer Profile.
              </p>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-black/40 border border-neutral-800/80 rounded-2xl p-3 text-center">
              <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider block">Unlocked</span>
              <span className="text-xl font-black text-white font-mono">{unlockedCount} / {totalCount}</span>
            </div>
            <div className="bg-black/40 border border-neutral-800/80 rounded-2xl p-3 text-center">
              <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider block">XP Earned</span>
              <span className="text-xl font-black text-[#34a853] font-mono">{earnedXP.toLocaleString()}</span>
            </div>
            <div className="bg-black/40 border border-neutral-800/80 rounded-2xl p-3 text-center">
              <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider block">Cash Bounties</span>
              <span className="text-xl font-black text-emerald-400 font-mono">
                ${achievements.filter(a => a.unlocked).reduce((acc, a) => acc + (a.cashBonus || 0.25), 0).toFixed(2)}
              </span>
            </div>
            <div className="col-span-2 sm:col-span-1 bg-black/40 border border-neutral-800/80 rounded-2xl p-3 text-center">
              <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider block">Completion</span>
              <span className="text-xl font-black text-amber-400 font-mono">{completionPercent}%</span>
            </div>
          </div>
        </div>

        {/* Global Progress Bar */}
        <div className="mt-6 pt-4 border-t border-neutral-800">
          <div className="w-full bg-neutral-900 h-2.5 rounded-full overflow-hidden">
            <div
              className="bg-gradient-to-r from-[#00875a] via-amber-400 to-[#34a853] h-full rounded-full transition-all duration-500"
              style={{ width: `${completionPercent}%` }}
            />
          </div>
        </div>

        {/* Offline Cache Status Callout */}
        {!isOnline && (
          <div className="mt-4 pt-3 border-t border-neutral-800/80 flex items-center justify-between gap-3 text-xs text-amber-300/90">
            <div className="flex items-center gap-2">
              <Database className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span><strong>Offline Mode:</strong> Showing {unlockedCount} unlocked trophies and {earnedXP.toLocaleString()} XP from local device cache.</span>
            </div>
            <span className="text-[10px] font-mono text-amber-400/70 hidden sm:inline">Cached: {lastCachedTime}</span>
          </div>
        )}
      </div>

      {/* Filter and selector pills */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-[#181818] p-3 rounded-2xl border border-neutral-800">
        {/* Status filters */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
              filter === 'all' ? 'bg-[#00875a] text-white shadow-sm' : 'text-neutral-400 hover:text-white'
            }`}
          >
            All ({totalCount})
          </button>
          <button
            onClick={() => setFilter('unlocked')}
            className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
              filter === 'unlocked' ? 'bg-[#00875a] text-white shadow-sm' : 'text-neutral-400 hover:text-white'
            }`}
          >
            Unlocked ({unlockedCount})
          </button>
          <button
            onClick={() => setFilter('locked')}
            className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
              filter === 'locked' ? 'bg-[#00875a] text-white shadow-sm' : 'text-neutral-400 hover:text-white'
            }`}
          >
            Locked ({totalCount - unlockedCount})
          </button>
        </div>

        {/* Game Filter */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-neutral-400">Game:</span>
          <select
            value={selectedGameId}
            onChange={e => setSelectedGameId(e.target.value)}
            className="bg-neutral-900 border border-neutral-700 text-xs text-white rounded-xl px-3 py-1.5 outline-none"
          >
            <option value="all">All Games</option>
            {achievementGames.map(g => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Achievement Cards List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredAchievements.map(ach => {
          const tier = getTierColor(ach.tier);
          const game = GAMES_CATALOG.find(g => g.id === ach.gameId);

          return (
            <div
              key={ach.id}
              className={`rounded-2xl p-4 sm:p-5 border transition-all flex items-start justify-between gap-4 ${
                ach.unlocked
                  ? 'bg-neutral-900/90 border-[#00875a]/50 shadow-[0_0_15px_rgba(0,135,90,0.15)]'
                  : 'bg-neutral-900/40 border-neutral-800/80 opacity-70'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl shrink-0 mt-0.5 border ${
                    ach.unlocked
                      ? 'bg-gradient-to-br from-[#00875a] to-[#34a853] text-white border-emerald-400/30 shadow-md'
                      : 'bg-neutral-800 text-neutral-500 border-neutral-700'
                  }`}
                >
                  {ach.unlocked ? <CheckCircle2 className="w-6 h-6 text-white" /> : <Lock className="w-5 h-5" />}
                </div>

                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${tier.bg} ${tier.text} ${tier.border}`}>
                      {tier.badge}
                    </span>
                    <span className="text-xs text-neutral-400 font-semibold">{ach.gameTitle}</span>
                  </div>

                  <h3 className="text-base font-bold text-white font-display leading-tight">{ach.title}</h3>
                  <p className="text-xs text-neutral-400 mt-1 leading-relaxed">{ach.description}</p>

                  {ach.unlocked && (
                    <span className="text-[11px] text-[#34a853] font-semibold mt-2 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Unlocked {ach.unlockedAt || 'recently'}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-end gap-2 shrink-0">
                <span className="px-2.5 py-1 rounded-full bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 font-bold text-xs font-mono shadow-sm">
                  +${ach.cashBonus ? ach.cashBonus.toFixed(2) : '0.25'} Cash
                </span>
                <span className="text-[11px] text-neutral-400 font-mono font-semibold">
                  +{ach.xp} XP
                </span>

                {!ach.unlocked && game && (
                  <button
                    onClick={() => launchGame(game)}
                    className="text-xs text-neutral-400 hover:text-white flex items-center gap-1 bg-neutral-800/60 hover:bg-neutral-700 px-2.5 py-1.5 rounded-lg border border-neutral-700 transition-colors"
                  >
                    <Play className="w-3 h-3" /> Play
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
