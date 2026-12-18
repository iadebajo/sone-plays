import React from 'react';
import { Sparkles, Trophy, ArrowRight, Check } from 'lucide-react';
import { useGame } from '../context/GameContext';

export const LevelUpModal: React.FC = () => {
  const { newLevelUnlocked, closeLevelUpModal, profile, setActiveTab } = useGame();

  if (!newLevelUnlocked) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-sm bg-gradient-to-b from-[#1c241e] to-[#121212] border-2 border-[#00875a]/70 rounded-3xl p-6 text-center shadow-[0_0_50px_rgba(0,135,90,0.4)]">
        {/* Glowing badge */}
        <div className="mx-auto w-24 h-24 rounded-3xl bg-gradient-to-tr from-[#00875a] to-[#34a853] flex flex-col items-center justify-center shadow-[0_0_30px_rgba(52,168,83,0.6)] mb-4 border-2 border-white/20">
          <Sparkles className="w-8 h-8 text-amber-300 animate-pulse mb-1" />
          <span className="text-3xl font-black text-white font-mono leading-none">Lv.{newLevelUnlocked}</span>
        </div>

        <span className="text-xs uppercase font-extrabold tracking-widest text-[#34a853] block mb-1">
          Google Play Gamer Progression
        </span>
        <h2 className="text-2xl font-black text-white font-display mb-2">Level Up Achieved!</h2>
        <p className="text-neutral-300 text-sm mb-6">
          Congratulations, <span className="text-white font-bold">{profile.gamerTag}</span>! Your gaming dedication unlocked Level {newLevelUnlocked}.
        </p>

        <div className="bg-neutral-900/80 border border-neutral-800 rounded-2xl p-4 mb-6 text-left space-y-2 text-xs">
          <div className="flex items-center gap-2 text-neutral-300">
            <Check className="w-4 h-4 text-[#34a853]" />
            <span>Enhanced Gamer Profile Badge</span>
          </div>
          <div className="flex items-center gap-2 text-neutral-300">
            <Check className="w-4 h-4 text-[#34a853]" />
            <span>Higher placement on Sone Plays leaderboards</span>
          </div>
          <div className="flex items-center gap-2 text-neutral-300">
            <Check className="w-4 h-4 text-[#34a853]" />
            <span>Unlocks new Gamer Tag prestige titles</span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button
            id="levelup-continue-btn"
            onClick={closeLevelUpModal}
            className="w-full py-3.5 bg-[#00875a] hover:bg-[#00734c] text-white font-bold rounded-xl shadow-lg transition-transform active:scale-95 flex items-center justify-center gap-2"
          >
            Continue Playing
          </button>
          <button
            onClick={() => {
              closeLevelUpModal();
              setActiveTab('profile');
            }}
            className="w-full py-2.5 bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white text-xs font-semibold rounded-xl transition-colors"
          >
            View Gamer Profile
          </button>
        </div>
      </div>
    </div>
  );
};
