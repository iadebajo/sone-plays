import React, { useState, useMemo } from 'react';
import { BarChart3, Trophy, Medal, Play, Users, Globe, Calendar, UserPlus, UserCheck, Search } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { GAMES_CATALOG, INITIAL_LEADERBOARDS } from '../../data/games';
import { LeaderboardEntry } from '../../types';
import { GameArtworkIcon, GameSprite } from '../games/GameSprites';

const RIVAL_HANDLES = [
  'ApexVortex', 'PixelStriker', 'NeonNova', 'TurboKitsune', 'CyberDrifter',
  'EmeraldAce', 'ShadowBlitz', 'PrismPulse', 'MetroKnight', 'QuantumFox',
];
const RIVAL_AVATARS = ['rocket', 'fox', 'dragon', 'ninja', 'robot', 'wizard', 'bolt', 'owl', 'crown', 'flame'];

export const LeaderboardsView: React.FC = () => {
  const { stats, profile, launchGame, isFollowingPlayer, toggleFollowPlayer } = useGame();
  const [selectedGameId, setSelectedGameId] = useState<string>('sone-snake');
  const [scope, setScope] = useState<'global' | 'friends' | 'weekly'>('global');
  const [gameQuery, setGameQuery] = useState('');

  const selectedGame = useMemo(
    () => GAMES_CATALOG.find(g => g.id === selectedGameId) || GAMES_CATALOG[0],
    [selectedGameId]
  );
  const userHighScore = stats[selectedGameId]?.highScore || 0;

  const selectorGames = useMemo(() => {
    const q = gameQuery.trim().toLowerCase();
    if (q) {
      const matches = GAMES_CATALOG.filter(
        g => g.title.toLowerCase().includes(q) || g.category.toLowerCase().includes(q)
      ).slice(0, 24);
      if (selectedGame && !matches.some(m => m.id === selectedGame.id)) {
        return [selectedGame, ...matches];
      }
      return matches;
    }
    const flagship = GAMES_CATALOG.slice(0, 52);
    if (selectedGame && !flagship.some(g => g.id === selectedGame.id)) {
      return [selectedGame, ...flagship];
    }
    return flagship;
  }, [gameQuery, selectedGame]);

  // Build the dynamic leaderboard combining mock or deterministic rivals with the user's actual high score
  const baseEntries = useMemo<LeaderboardEntry[]>(() => {
    const existing = INITIAL_LEADERBOARDS[selectedGameId];
    if (existing && existing.length > 0) return existing;

    let h = 2166136261;
    for (let i = 0; i < selectedGameId.length; i++) {
      h ^= selectedGameId.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const seed = h >>> 0;
    return [0, 1, 2, 3].map(idx => {
      const handleIdx = (seed + idx * 3) % RIVAL_HANDLES.length;
      const topScore = 2400 + (seed % 4500) - idx * (420 + (seed % 180));
      return {
        id: `${selectedGameId}-r-${idx}`,
        rank: idx + 1,
        gamerTag: RIVAL_HANDLES[handleIdx],
        avatar: RIVAL_AVATARS[(seed + idx) % RIVAL_AVATARS.length],
        score: Math.max(250, topScore),
        date: idx === 0 ? 'Today' : `${idx + 1}h ago`,
        level: 18 + ((seed + idx * 5) % 28),
      };
    });
  }, [selectedGameId]);

  const userEntry: LeaderboardEntry = {
    id: 'user-player',
    rank: 0,
    gamerTag: `${profile.gamerTag} (You)`,
    avatar: profile.avatar,
    score: userHighScore,
    date: 'Current Record',
    isUser: true,
    level: profile.level,
  };

  // Merge and sort
  const combinedList = [...baseEntries, userEntry]
    .sort((a, b) => b.score - a.score)
    .map((entry, index) => ({
      ...entry,
      rank: index + 1,
    }));

  const top3 = combinedList.slice(0, 3);
  const rest = combinedList.slice(3);

  return (
    <div className="space-y-6 pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white font-display flex items-center gap-2.5">
            <Trophy className="w-7 h-7 text-amber-400" />
            Gamer Leaderboards
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
            Rank against global players and friends in Google Play Games ecosystem.
          </p>
        </div>

        {/* Scope selector */}
        <div className="flex items-center gap-1.5 bg-neutral-900 p-1 rounded-2xl border border-neutral-800">
          <button
            onClick={() => setScope('global')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              scope === 'global' ? 'bg-[#00875a] text-white shadow-sm' : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Globe className="w-3.5 h-3.5" /> Global
          </button>
          <button
            onClick={() => setScope('friends')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              scope === 'friends' ? 'bg-[#00875a] text-white shadow-sm' : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" /> Friends
          </button>
          <button
            onClick={() => setScope('weekly')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              scope === 'weekly' ? 'bg-[#00875a] text-white shadow-sm' : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" /> Weekly
          </button>
        </div>
      </div>

      {/* Game Search & Selector Tabs */}
      <div className="space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="relative max-w-xs w-full">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={gameQuery}
              onChange={e => setGameQuery(e.target.value)}
              placeholder={`Search all ${GAMES_CATALOG.length.toLocaleString()} games...`}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-neutral-900 border border-neutral-800 focus:border-[#00875a] text-xs text-white placeholder:text-neutral-500 outline-none"
            />
          </div>
          <span className="text-[11px] text-neutral-500 font-mono">
            Viewing board for: <strong className="text-neutral-200">{selectedGame.title}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {selectorGames.map(game => (
            <button
              key={game.id}
              onClick={() => setSelectedGameId(game.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-bold transition-all whitespace-nowrap border ${
                selectedGameId === game.id
                  ? 'bg-[#1e2a22] text-[#34a853] border-[#00875a] shadow-sm'
                  : 'bg-[#181818] text-neutral-400 border-neutral-800 hover:text-white hover:bg-neutral-800'
              }`}
            >
              <GameArtworkIcon gameId={game.id} className="w-4 h-4" />
              <span>{game.title}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Podium for Top 3 */}
      <div className="bg-gradient-to-b from-[#191919] to-[#121212] border border-neutral-800 rounded-3xl p-6 sm:p-8">
        <div className="flex items-end justify-center gap-3 sm:gap-6 pt-4 pb-2">
          {/* #2 Silver */}
          {top3[1] && (
            <div className="flex flex-col items-center flex-1 max-w-[150px]">
              <div className="relative mb-2">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-slate-800 border-2 border-slate-400 flex items-center justify-center shadow-lg p-2.5">
                  <GameSprite token={top3[1].avatar} className="w-9 h-9" />
                </div>
                <div className="absolute -bottom-2 -right-1 w-6 h-6 rounded-full bg-slate-300 text-neutral-950 font-black text-xs flex items-center justify-center shadow">
                  2
                </div>
              </div>
              <div className="text-xs sm:text-sm font-bold text-white truncate max-w-full text-center">
                {top3[1].gamerTag}
              </div>
              <div className="text-xs font-mono font-bold text-slate-300 mt-0.5">{top3[1].score} pts</div>
              <div className="w-full bg-slate-800/60 border-t-2 border-slate-500 rounded-t-xl h-20 sm:h-24 mt-3 flex items-center justify-center text-slate-400 font-bold text-sm">
                Silver
              </div>
            </div>
          )}

          {/* #1 Gold */}
          {top3[0] && (
            <div className="flex flex-col items-center flex-1 max-w-[170px] -translate-y-3">
              <div className="relative mb-2">
                <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-300 border-2 border-amber-300 flex items-center justify-center shadow-[0_0_20px_rgba(245,158,11,0.5)] p-3">
                  <GameSprite token={top3[0].avatar} className="w-11 h-11" />
                </div>
                <div className="absolute -bottom-2 -right-1 w-7 h-7 rounded-full bg-amber-400 text-neutral-950 font-black text-sm flex items-center justify-center shadow-lg border border-white">
                  1
                </div>
              </div>
              <div className="text-xs sm:text-base font-black text-white truncate max-w-full text-center font-display">
                {top3[0].gamerTag}
              </div>
              <div className="text-sm font-mono font-black text-amber-400 mt-0.5">{top3[0].score} pts</div>
              <div className="w-full bg-amber-950/40 border-t-2 border-amber-400 rounded-t-2xl h-28 sm:h-32 mt-3 flex items-center justify-center text-amber-400 font-black text-base shadow-inner">
                Champion
              </div>
            </div>
          )}

          {/* #3 Bronze */}
          {top3[2] && (
            <div className="flex flex-col items-center flex-1 max-w-[150px]">
              <div className="relative mb-2">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-amber-950 border-2 border-amber-700 flex items-center justify-center shadow-lg p-2.5">
                  <GameSprite token={top3[2].avatar} className="w-9 h-9" />
                </div>
                <div className="absolute -bottom-2 -right-1 w-6 h-6 rounded-full bg-amber-700 text-white font-black text-xs flex items-center justify-center shadow">
                  3
                </div>
              </div>
              <div className="text-xs sm:text-sm font-bold text-white truncate max-w-full text-center">
                {top3[2].gamerTag}
              </div>
              <div className="text-xs font-mono font-bold text-amber-600 mt-0.5">{top3[2].score} pts</div>
              <div className="w-full bg-amber-950/30 border-t-2 border-amber-700 rounded-t-xl h-16 sm:h-18 mt-3 flex items-center justify-center text-amber-600 font-bold text-sm">
                Bronze
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Full Leaderboard Table */}
      <div className="bg-[#181818] border border-neutral-800 rounded-3xl overflow-hidden shadow-lg">
        <div className="p-4 sm:p-5 border-b border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#34a853]" />
            <span className="text-sm font-bold text-white font-display">Player Standings</span>
          </div>
          <button
            onClick={() => launchGame(selectedGame)}
            className="text-xs bg-[#00875a] hover:bg-[#00734c] text-white font-bold px-4 py-2 rounded-xl flex items-center gap-1.5 transition-transform active:scale-95 shadow"
          >
            <Play className="w-3.5 h-3.5 fill-current" /> Play to Climb
          </button>
        </div>

        <div className="divide-y divide-neutral-800/80">
          {combinedList.map(entry => {
            const isUser = entry.isUser;
            const following = !isUser && isFollowingPlayer(entry.gamerTag);
            return (
              <div
                key={entry.id}
                className={`flex items-center justify-between p-3.5 sm:p-4 transition-colors gap-3 ${
                  isUser
                    ? 'bg-[#00875a]/15 border-l-4 border-[#00875a]'
                    : 'hover:bg-neutral-800/40'
                }`}
              >
                <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                  <span
                    className={`w-7 text-center font-black font-mono text-sm shrink-0 ${
                      entry.rank === 1
                        ? 'text-amber-400'
                        : entry.rank === 2
                        ? 'text-slate-300'
                        : entry.rank === 3
                        ? 'text-amber-600'
                        : 'text-neutral-500'
                    }`}
                  >
                    #{entry.rank}
                  </span>

                  <div className="w-9 h-9 rounded-full bg-neutral-800 border border-neutral-700 flex items-center justify-center p-1.5 shrink-0">
                    <GameSprite token={entry.avatar} className="w-6 h-6" />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-bold truncate ${isUser ? 'text-[#34a853]' : 'text-white'}`}>
                        {entry.gamerTag}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-neutral-800 text-neutral-400 font-mono font-semibold shrink-0">
                        Lv.{entry.level}
                      </span>
                    </div>
                    <span className="text-[11px] text-neutral-500">{entry.date}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {!isUser && (
                    <button
                      type="button"
                      onClick={() => toggleFollowPlayer(entry.gamerTag)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1 transition-colors ${
                        following
                          ? 'bg-[#00875a]/20 border-[#00875a]/40 text-[#34a853]'
                          : 'bg-neutral-900 hover:bg-[#00875a] border-neutral-700 text-neutral-300 hover:text-white'
                      }`}
                    >
                      {following ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Following</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Follow</span>
                        </>
                      )}
                    </button>
                  )}

                  <div className="text-right">
                    <span className="text-base sm:text-lg font-black font-mono text-white block">
                      {entry.score.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-neutral-400 uppercase tracking-wider">Points</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
