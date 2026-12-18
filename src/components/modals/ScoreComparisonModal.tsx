import React, { useMemo } from 'react';
import { X, Swords, Flame, ArrowUpRight, Crown } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { GAMES_CATALOG } from '../../data/games';
import { soundManager } from '../../utils/audio';
import { GameArtworkIcon } from '../games/GameSprites';

export const ScoreComparisonModal: React.FC = () => {
  const { compareFriend, closeCompareModal, stats, launchGame, openInviteModal } = useGame();

  const { comparisons, userWins, friendWins, ties } = useMemo(() => {
    if (!compareFriend) {
      return { comparisons: [], userWins: 0, friendWins: 0, ties: 0 };
    }

    let uWins = 0;
    let fWins = 0;
    let tCount = 0;

    const relevantGames = GAMES_CATALOG.filter(
      (game, idx) =>
        idx < 52 ||
        (stats[game.id]?.highScore || 0) > 0 ||
        (compareFriend.highScores[game.id] || 0) > 0
    );

    const rows = relevantGames.map(game => {
      const userHighScore = stats[game.id]?.highScore || 0;
      const friendHighScore = compareFriend.highScores[game.id] || 0;

      let status: 'win' | 'lose' | 'tie' = 'tie';
      if (userHighScore > friendHighScore) {
        status = 'win';
        uWins++;
      } else if (userHighScore < friendHighScore) {
        status = 'lose';
        fWins++;
      } else {
        tCount++;
      }

      return {
        game,
        userHighScore,
        friendHighScore,
        status,
        diff: Math.abs(userHighScore - friendHighScore),
      };
    });

    return { comparisons: rows, userWins: uWins, friendWins: fWins, ties: tCount };
  }, [compareFriend, stats]);

  if (!compareFriend) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl max-h-[92vh] bg-[#161616] border border-neutral-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-white">
        {/* Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-neutral-900 via-[#16221b] to-neutral-900 border-b border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#00875a]/20 border border-[#00875a]/40 flex items-center justify-center text-2xl shadow-md">
              <Swords className="w-6 h-6 text-[#34a853]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black font-display">Head-to-Head Rivalry</h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-bold">
                  {compareFriend.gamerTag} vs You
                </span>
              </div>
              <p className="text-xs text-neutral-400">Comparing high scores across all Sone Play arcade titles</p>
            </div>
          </div>

          <button
            onClick={() => {
              soundManager.playClick();
              closeCompareModal();
            }}
            className="w-9 h-9 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Rival Summary Banner */}
        <div className="grid grid-cols-3 gap-3 p-4 bg-neutral-900/90 border-b border-neutral-800 text-center">
          <div className="bg-black/40 border border-emerald-500/30 rounded-2xl p-3">
            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">Your Lead Wins</span>
            <span className="text-2xl font-black text-emerald-400 font-mono mt-0.5 block">{userWins}</span>
          </div>
          <div className="bg-black/40 border border-neutral-800 rounded-2xl p-3">
            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">Ties</span>
            <span className="text-2xl font-black text-amber-400 font-mono mt-0.5 block">{ties}</span>
          </div>
          <div className="bg-black/40 border border-rose-500/30 rounded-2xl p-3">
            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">{compareFriend.gamerTag} Leads</span>
            <span className="text-2xl font-black text-rose-400 font-mono mt-0.5 block">{friendWins}</span>
          </div>
        </div>

        {/* Comparison List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {comparisons.map(({ game, userHighScore, friendHighScore, status, diff }) => (
            <div
              key={game.id}
              className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-all ${
                status === 'win'
                  ? 'bg-emerald-950/20 border-emerald-500/30'
                  : status === 'lose'
                  ? 'bg-rose-950/20 border-rose-500/30'
                  : 'bg-neutral-900/60 border-neutral-800'
              }`}
            >
              {/* Game Info */}
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm p-1.5"
                  style={{ background: game.themeColor }}
                >
                  <GameArtworkIcon gameId={game.id} className="w-7 h-7" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-white truncate">{game.title}</h4>
                  <div className="flex items-center gap-2 text-xs font-mono mt-0.5">
                    <span className="text-emerald-400">You: {userHighScore}</span>
                    <span className="text-neutral-500">•</span>
                    <span className="text-rose-400">{compareFriend.gamerTag}: {friendHighScore}</span>
                  </div>
                </div>
              </div>

              {/* Status Badge & Action */}
              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  {status === 'win' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/30">
                      <Crown className="w-3 h-3" /> Winning (+{diff})
                    </span>
                  )}
                  {status === 'lose' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-400 bg-rose-500/10 px-2.5 py-1 rounded-full border border-rose-500/30">
                      <Flame className="w-3 h-3" /> Trailing (-{diff})
                    </span>
                  )}
                  {status === 'tie' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/30">
                      <Swords className="w-3 h-3" /> Tied
                    </span>
                  )}
                </div>

                <button
                  onClick={() => {
                    soundManager.playClick();
                    closeCompareModal();
                    launchGame(game);
                  }}
                  className="px-3 py-1.5 bg-neutral-800 hover:bg-[#00875a] text-neutral-200 hover:text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1"
                  title="Play Game"
                >
                  Play <ArrowUpRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-neutral-950 border-t border-neutral-800 flex items-center justify-between gap-3">
          <div className="text-xs text-neutral-400">
            Invite <strong className="text-white">{compareFriend.gamerTag}</strong> to a live match challenge!
          </div>
          <button
            onClick={() => {
              soundManager.playClick();
              closeCompareModal();
              openInviteModal();
            }}
            className="py-2.5 px-5 bg-[#00875a] hover:bg-[#00734c] text-white font-bold rounded-xl text-xs shadow-lg transition-transform active:scale-95 flex items-center gap-1.5"
          >
            <Swords className="w-4 h-4" /> Challenge Friend
          </button>
        </div>
      </div>
    </div>
  );
};
