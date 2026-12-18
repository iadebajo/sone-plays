import React, { useState, useEffect } from 'react';
import {
  X,
  ExternalLink,
  Handshake,
  Gamepad2,
  Sparkles,
  Copy,
  Check,
  Globe,
  Gift,
  Coins,
  Banknote,
  Layers,
  Wand2,
  ArrowUpRight,
} from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';

export const SAYGAMES_COLLAB_URL = 'https://say0gamesio.base44.app';
export const OPEN_COLLAB_EVENT = 'sone:open-collab-modal';

export function openCollabModal(initialTab: 'overview' | 'portal' = 'overview') {
  window.dispatchEvent(new CustomEvent(OPEN_COLLAB_EVENT, { detail: { tab: initialTab } }));
}

const COLLAB_CLAIM_STORAGE_KEY = 'sone_plays_saygames_collab_claimed_v1';

export const CollabModal: React.FC = () => {
  const { addCashReward, addXP, addNotification, openCreateGameModal, setActiveTab, theme } = useGame();
  const [isOpen, setIsOpen] = useState(false);
  const [activeView, setActiveView] = useState<'overview' | 'portal'>('overview');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [collabClaimed, setCollabClaimed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(COLLAB_CLAIM_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const handleOpen = (event: Event) => {
      const custom = event as CustomEvent<{ tab?: 'overview' | 'portal' }>;
      if (custom.detail?.tab) {
        setActiveView(custom.detail.tab);
      }
      setIsOpen(true);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };

    window.addEventListener(OPEN_COLLAB_EVENT, handleOpen);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener(OPEN_COLLAB_EVENT, handleOpen);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const triggerCollabBonus = () => {
    if (collabClaimed) return;
    setCollabClaimed(true);
    try {
      localStorage.setItem(COLLAB_CLAIM_STORAGE_KEY, 'true');
    } catch {
      // ignore storage failure
    }
    soundManager.playCashChime();
    addXP(500, 'Sone Plays x SayGames Collab Activated');
    addCashReward(0.50, 250, 'Partner Bonus: SayGames (say0gamesio.base44.app)', 'daily_quest');
    addNotification({
      category: 'reward',
      title: 'SayGames Collab Connected!',
      message: 'Earned +$0.50 cash, 250 coins, and +500 XP via say0gamesio.base44.app.',
      actionLabel: 'Explore Arcade',
      targetTab: 'arcade',
      cash: 0.50,
      coins: 250,
      xp: 500,
    });
  };

  const handleCopyUrl = () => {
    soundManager.playClick();
    navigator.clipboard?.writeText(SAYGAMES_COLLAB_URL);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const isLight = theme === 'light';

  return (
    <div
      id="collab-modal-backdrop"
      onClick={e => {
        if (e.target === e.currentTarget) setIsOpen(false);
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div
        className={`relative w-full max-w-4xl max-h-[92vh] rounded-3xl border shadow-2xl flex flex-col overflow-hidden ${
          isLight ? 'bg-white border-slate-300 text-slate-900' : 'bg-[#151515] border-neutral-800 text-white'
        }`}
      >
        {/* Header */}
        <div
          className={`p-5 sm:p-6 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            isLight
              ? 'bg-gradient-to-r from-emerald-50 via-white to-sky-50 border-slate-200'
              : 'bg-gradient-to-r from-[#0e261b] via-[#171717] to-[#111b2a] border-neutral-800'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#00875a] to-cyan-600 flex items-center justify-center text-white shadow-lg shadow-[#00875a]/25 shrink-0">
              <Handshake className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-black font-display tracking-tight">
                  Sone Plays™ × SayGames Collab
                </h2>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#00875a]/20 text-[#34a853] border border-[#00875a]/40">
                  Official Partner Arcade
                </span>
              </div>
              <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>
                Connected browser-play alliance with{' '}
                <span className="font-mono text-emerald-400 font-semibold">say0gamesio.base44.app</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <div className={`flex items-center p-1 rounded-xl border ${isLight ? 'bg-slate-100 border-slate-300' : 'bg-black/40 border-neutral-800'}`}>
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  setActiveView('overview');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  activeView === 'overview'
                    ? 'bg-[#00875a] text-white shadow'
                    : isLight
                    ? 'text-slate-600 hover:text-slate-900'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Collab Hub
              </button>
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  setActiveView('portal');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeView === 'portal'
                    ? 'bg-[#00875a] text-white shadow'
                    : isLight
                    ? 'text-slate-600 hover:text-slate-900'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Live Portal</span>
              </button>
            </div>

            <button
              type="button"
              id="collab-modal-close-btn"
              onClick={() => setIsOpen(false)}
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                isLight ? 'bg-slate-100 hover:bg-slate-200 text-slate-600' : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white'
              }`}
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        {activeView === 'overview' ? (
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
            {/* Partner Banner Card */}
            <div
              className={`rounded-2xl p-5 border flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                isLight
                  ? 'bg-slate-50 border-slate-200'
                  : 'bg-gradient-to-br from-[#16271f] via-[#181818] to-[#131d2c] border-emerald-500/30'
              }`}
            >
              <div className="space-y-2 max-w-xl">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
                  <Sparkles className="w-4 h-4" />
                  <span>Cross-Platform Instant Arcade Partnership</span>
                </div>
                <h3 className="text-lg sm:text-2xl font-black font-display leading-tight">
                  Play SayGames &amp; Sone Plays™ Together
                </h3>
                <p className={`text-xs sm:text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-neutral-300'}`}>
                  Explore instant zero-download browser games curated on{' '}
                  <strong className="text-emerald-400 font-mono">say0gamesio.base44.app</strong> alongside Sone Plays™'s 7,000+ 3D arcade titles and Play-to-Earn rewards.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row md:flex-col gap-2 shrink-0">
                <a
                  id="collab-visit-saygames-link"
                  href={SAYGAMES_COLLAB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={triggerCollabBonus}
                  className="px-5 py-3 rounded-2xl bg-[#00875a] hover:bg-[#00734c] text-white font-extrabold text-xs shadow-lg shadow-[#00875a]/25 flex items-center justify-center gap-2 transition-all active:scale-95"
                >
                  <span>Visit say0gamesio.base44.app</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playClick();
                    setActiveView('portal');
                  }}
                  className={`px-5 py-2.5 rounded-2xl font-bold text-xs border flex items-center justify-center gap-2 transition-colors ${
                    isLight
                      ? 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                      : 'bg-neutral-900 hover:bg-neutral-800 text-neutral-200 border-neutral-700'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Open Embedded Portal</span>
                </button>
              </div>
            </div>

            {/* Collab Link Copy Bar */}
            <div
              className={`rounded-2xl p-3.5 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                isLight ? 'bg-slate-50 border-slate-200' : 'bg-neutral-900/80 border-neutral-800'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Globe className="w-4 h-4 text-[#34a853] shrink-0" />
                <span className="text-xs font-mono truncate text-emerald-400 font-semibold">
                  {SAYGAMES_COLLAB_URL}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyUrl}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors shrink-0 ${
                  isLight
                    ? 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                    : 'bg-neutral-800 hover:bg-neutral-700 border-neutral-700 text-neutral-200'
                }`}
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedUrl ? 'Copied Partner URL' : 'Copy Collab URL'}</span>
              </button>
            </div>

            {/* 3 Collab Pillars */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className={`rounded-2xl p-4 border space-y-2 ${isLight ? 'bg-white border-slate-200' : 'bg-neutral-900/60 border-neutral-800'}`}>
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Gift className="w-4 h-4" />
                </div>
                <h4 className="text-sm font-bold">Partner Launch Bounty</h4>
                <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>
                  Activate the SayGames alliance to claim a one-time partner reward in your Sone Plays™ wallet.
                </p>
                <button
                  type="button"
                  onClick={triggerCollabBonus}
                  disabled={collabClaimed}
                  className={`w-full mt-2 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    collabClaimed
                      ? 'bg-emerald-950/70 text-emerald-400 border border-emerald-500/30 cursor-default'
                      : 'bg-[#00875a] hover:bg-[#00734c] text-white shadow'
                  }`}
                >
                  {collabClaimed ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>+$0.50 &amp; +500 XP Claimed</span>
                    </>
                  ) : (
                    <>
                      <Banknote className="w-3.5 h-3.5" />
                      <span>Claim $0.50 + 250 Coins</span>
                    </>
                  )}
                </button>
              </div>

              <div className={`rounded-2xl p-4 border space-y-2 ${isLight ? 'bg-white border-slate-200' : 'bg-neutral-900/60 border-neutral-800'}`}>
                <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                  <Layers className="w-4 h-4" />
                </div>
                <h4 className="text-sm font-bold">7,000+ 3D Arcade Bridge</h4>
                <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>
                  Switch seamlessly between SayGames' curated browser lineup and Sone Plays™ 3D action, puzzle, and racing stages.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    setActiveTab('arcade');
                  }}
                  className={`w-full mt-2 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition-colors ${
                    isLight
                      ? 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
                      : 'bg-neutral-800 hover:bg-neutral-700 border-neutral-700 text-neutral-200'
                  }`}
                >
                  <Gamepad2 className="w-3.5 h-3.5 text-[#34a853]" />
                  <span>Browse 7,000+ 3D Games</span>
                </button>
              </div>

              <div className={`rounded-2xl p-4 border space-y-2 ${isLight ? 'bg-white border-slate-200' : 'bg-neutral-900/60 border-neutral-800'}`}>
                <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
                  <Wand2 className="w-4 h-4" />
                </div>
                <h4 className="text-sm font-bold">Co-Creator Studio Sync</h4>
                <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>
                  Inspired by a SayGames title? Open Sone Game Creator Studio to build your own remix and share with friends.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    openCreateGameModal('ai');
                  }}
                  className={`w-full mt-2 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition-colors ${
                    isLight
                      ? 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
                      : 'bg-neutral-800 hover:bg-neutral-700 border-neutral-700 text-neutral-200'
                  }`}
                >
                  <ArrowUpRight className="w-3.5 h-3.5 text-purple-400" />
                  <span>Launch Creator Studio</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-[480px] bg-black">
            <div className="px-4 py-2.5 bg-neutral-900 border-b border-neutral-800 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-neutral-300 truncate">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span className="font-mono truncate">{SAYGAMES_COLLAB_URL}</span>
              </div>
              <a
                href={SAYGAMES_COLLAB_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={triggerCollabBonus}
                className="px-3 py-1.5 rounded-lg bg-[#00875a] hover:bg-[#00734c] text-white font-bold flex items-center gap-1.5 shrink-0 transition-colors"
              >
                <span>Open Full Site</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            <iframe
              src={SAYGAMES_COLLAB_URL}
              title="SayGames Partner Portal"
              className="w-full flex-1 min-h-[430px] border-0 bg-[#08090c]"
              sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
            />
          </div>
        )}
      </div>
    </div>
  );
};
