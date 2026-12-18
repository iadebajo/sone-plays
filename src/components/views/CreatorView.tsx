import React, { useState } from 'react';
import {
  Wand2,
  Plus,
  Sparkles,
  Play,
  Edit3,
  Trash2,
  Share2,
  Trophy,
  Gamepad2,
  Flame,
  Zap,
  Banknote,
  Coins,
  ArrowUpRight,
  Eye,
  Bot,
  ArrowRight,
  MessageSquare,
  UserPlus,
  UserCheck,
} from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { GameItem } from '../../types';
import { TEMPLATE_PRESETS } from '../../data/customGames';
import { GameArtworkIcon, GameSprite } from '../games/GameSprites';

export const CreatorView: React.FC = () => {
  const {
    customGames,
    openCreateGameModal,
    launchGame,
    viewGameDetails,
    deleteCustomGame,
    profile,
    stats,
    isFollowingPlayer,
    toggleFollowPlayer,
    getCommentsForGame,
  } = useGame();

  const [quickAiPrompt, setQuickAiPrompt] = useState('');

  const userMadeGames = customGames.filter(g => g.customConfig?.creatorTag === profile.gamerTag || g.id.startsWith('custom-user-'));
  const communityGames = customGames.filter(g => !userMadeGames.some(ug => ug.id === g.id));

  const handleLaunchAiWithPrompt = (promptText?: string) => {
    const p = (promptText || quickAiPrompt).trim();
    openCreateGameModal('ai', p);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8 animate-in fade-in duration-300">
      {/* Studio Header Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-neutral-900 via-[#1b1c24] to-[#12221b] border border-neutral-800 p-6 sm:p-10 shadow-2xl">
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00875a]/20 border border-[#00875a]/30 text-[#34a853] text-xs font-bold font-mono">
            <Wand2 className="w-3.5 h-3.5" />
            <span>SONE GAME CREATOR STUDIO</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-tight">
            Create Your Own Game. <br />
            <span className="bg-gradient-to-r from-[#34a853] via-emerald-300 to-cyan-400 bg-clip-text text-transparent">
              Play, Share & Earn Cash.
            </span>
          </h1>

          <p className="text-sm text-neutral-300 leading-relaxed">
            No coding required. Use our AI Game Architect to craft balanced games in seconds, or customize manual templates, vector sprites, obstacles, hazards, and reward rates.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              id="create-game-with-ai-btn"
              type="button"
              onClick={() => openCreateGameModal('ai')}
              className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-[#00875a] hover:opacity-95 text-white font-extrabold text-sm shadow-xl shadow-purple-950/40 transition-all active:scale-95 flex items-center gap-2.5"
            >
              <MessageSquare className="w-5 h-5" />
              <span>Chat with AI to Create</span>
            </button>

            <button
              id="create-game-banner-btn"
              type="button"
              onClick={() => openCreateGameModal('template')}
              className="px-5 py-3.5 rounded-2xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-bold text-sm border border-neutral-700 transition-all active:scale-95 flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Manual Builder</span>
            </button>

            <div className="flex items-center gap-4 px-4 py-3 rounded-2xl bg-black/40 border border-white/10 text-xs">
              <div className="flex items-center gap-1.5 text-emerald-300 font-mono font-bold">
                <Banknote className="w-4 h-4 text-emerald-400" />
                <span>Earn Cash/Play</span>
              </div>
              <span className="text-neutral-600">•</span>
              <div className="flex items-center gap-1.5 text-amber-300 font-mono font-bold">
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>Leaderboards</span>
              </div>
            </div>
          </div>
        </div>

        {/* Ambient Decorative elements */}
        <div className="absolute right-6 top-1/2 -translate-y-1/2 hidden lg:flex items-center gap-4 opacity-75 pointer-events-none">
          <div className="w-24 h-24 rounded-3xl bg-[#00875a]/20 border border-[#00875a]/40 backdrop-blur-md flex items-center justify-center text-[#34a853] shadow-2xl rotate-6 animate-pulse">
            <Gamepad2 className="w-12 h-12" />
          </div>
          <div className="w-28 h-28 rounded-3xl bg-purple-500/20 border border-purple-500/40 backdrop-blur-md flex items-center justify-center text-purple-300 shadow-2xl -rotate-12">
            <Bot className="w-14 h-14" />
          </div>
        </div>
      </div>

      {/* Instant AI Game Prompt Quick-Creator */}
      <div className="rounded-3xl bg-gradient-to-br from-purple-950/40 via-[#181818] to-neutral-900 border border-purple-500/30 p-5 sm:p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-purple-600/30 border border-purple-500/40 flex items-center justify-center text-purple-300">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                <span>Chat with AI to Create Your Game</span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  Gemini 3.8 Flash
                </span>
              </h2>
              <p className="text-xs text-neutral-400">Chat interactively with the AI Architect to brainstorm characters, tune physics, and test custom arcade games</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
          <input
            type="text"
            value={quickAiPrompt}
            onChange={e => setQuickAiPrompt(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') handleLaunchAiWithPrompt();
            }}
            placeholder="Tell AI: 'Make a ninja cat game dodging sushi wasabi bombs'..."
            className="flex-1 px-4 py-3 bg-neutral-950 border border-neutral-700 focus:border-purple-500 rounded-2xl text-xs sm:text-sm text-white focus:outline-none transition-colors"
          />
          <button
            type="button"
            onClick={() => handleLaunchAiWithPrompt()}
            className="px-6 py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-[#00875a] hover:opacity-95 text-white text-xs sm:text-sm font-bold shadow-lg shadow-purple-950/30 flex items-center justify-center gap-2 transition-all active:scale-95 shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            <span>Chat & Build with AI</span>
          </button>
        </div>

        {/* Quick Suggestion Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-[11px]">
          <span className="text-neutral-500 shrink-0 font-medium">Try these:</span>
          {[
            { token: 'pizza', label: 'Cyberpunk Pizza', prompt: 'Cyberpunk pizza delivery catcher with neon hoverboard' },
            { token: 'rocket', label: 'Zero-G Void Dodger', prompt: 'Quantum starship flappy flight dodging cosmic plasma' },
            { token: 'wizard', label: 'Wizard Trivia', prompt: 'Mythical spellcraft trivia quiz of arcane potions' },
            { token: 'alien', label: '80s Alien Tap', prompt: 'Retro arcade reflex whacker with neon alien invaders' },
            { token: 'apple', label: 'Fruit Dash', prompt: 'Cute farm animal catching juicy fruits and honeycombs' },
          ].map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleLaunchAiWithPrompt(item.prompt)}
              className="px-3 py-1.5 rounded-xl bg-neutral-800/80 hover:bg-neutral-700 text-neutral-300 hover:text-white border border-neutral-700 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <GameSprite token={item.token} className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Quick-Start Engine Templates */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Quick-Start Engine Blueprints</span>
            </h2>
            <p className="text-xs text-neutral-400">Click any engine to customize and launch immediately</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {TEMPLATE_PRESETS.map(preset => (
            <div
              key={preset.id}
              onClick={() => openCreateGameModal()}
              className="p-5 rounded-2xl bg-[#181818] border border-neutral-800 hover:border-neutral-700 transition-all hover:-translate-y-1 cursor-pointer group shadow-lg flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-md p-2"
                    style={{ background: preset.themeColor }}
                  >
                    <GameArtworkIcon customToken={preset.icon} engine={preset.engine} className="w-8 h-8" />
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-300 border border-neutral-700">
                    {preset.badge}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-white group-hover:text-[#34a853] transition-colors">
                  {preset.name}
                </h3>
                <p className="text-xs text-neutral-400 mt-1 line-clamp-2">
                  {preset.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-neutral-800 flex items-center justify-between text-xs text-[#34a853] font-semibold">
                <span>Start from this</span>
                <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Your Created Games Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Gamepad2 className="w-5 h-5 text-[#34a853]" />
              <span>Your Created Games ({userMadeGames.length})</span>
            </h2>
            <p className="text-xs text-neutral-400">Games created by you that are live in your arcade</p>
          </div>

          <button
            type="button"
            onClick={() => openCreateGameModal()}
            className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-750 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5 text-[#34a853]" />
            <span>New Game</span>
          </button>
        </div>

        {userMadeGames.length === 0 ? (
          <div className="p-8 rounded-3xl bg-neutral-900/40 border border-neutral-800 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-neutral-800 border border-neutral-700 flex items-center justify-center mx-auto text-neutral-400">
              <Gamepad2 className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-white">No games created yet</h3>
            <p className="text-xs text-neutral-400 max-w-sm mx-auto">
              You haven't designed any custom games yet. Pick a template above or click below to build your first game!
            </p>
            <button
              type="button"
              onClick={() => openCreateGameModal()}
              className="px-5 py-2.5 rounded-xl bg-[#00875a] text-white text-xs font-bold shadow-md hover:bg-[#00875a]/90 transition-all"
            >
              Build My First Game
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {userMadeGames.map(game => {
              const gameStat = stats[game.id] || { highScore: 0, timesPlayed: 0 };
              return (
                <div
                  key={game.id}
                  className="p-5 rounded-3xl bg-[#161616] border border-neutral-800 shadow-xl flex flex-col justify-between relative overflow-hidden group"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-md p-2"
                        style={{ background: game.themeColor }}
                      >
                        <GameArtworkIcon
                          gameId={game.id}
                          engine={game.customConfig?.engine}
                          customToken={
                            game.customConfig?.catcherConfig?.playerEmoji ||
                            game.customConfig?.flappyConfig?.characterEmoji ||
                            game.customConfig?.whackConfig?.targetEmoji
                          }
                          className="w-8 h-8"
                        />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-950/70 text-emerald-400 border border-emerald-500/30">
                          {game.badge || 'Created by You'}
                        </span>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-white">{game.title}</h3>
                      <p className="text-xs text-neutral-400 mt-0.5">{game.subtitle}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 py-2 px-3 rounded-xl bg-neutral-900/80 text-xs font-mono">
                      <div>
                        <span className="text-neutral-500 block text-[10px]">High Score</span>
                        <span className="font-bold text-emerald-400">{gameStat.highScore}</span>
                      </div>
                      <div>
                        <span className="text-neutral-500 block text-[10px]">Times Played</span>
                        <span className="font-bold text-white">{gameStat.timesPlayed}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-neutral-800 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => launchGame(game)}
                      className="flex-1 py-2 px-3 rounded-xl bg-[#00875a] hover:bg-[#00875a]/90 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shadow-md shadow-[#00875a]/20"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" />
                      <span>Play</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => viewGameDetails(game, 'comments')}
                      className="px-2.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white text-xs font-semibold flex items-center gap-1 transition-colors"
                      title="View Comments on Your Game"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-[#34a853]" />
                      <span>{getCommentsForGame(game.id).length}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openCreateGameModal(game)}
                      className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-colors"
                      title="Edit Game"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteCustomGame(game.id)}
                      className="p-2 rounded-xl bg-neutral-800 hover:bg-red-950/60 text-neutral-400 hover:text-red-400 transition-colors"
                      title="Delete Game"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Featured Community & Studio Catalog */}
      <div className="space-y-4 pt-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Flame className="w-5 h-5 text-amber-400" />
            <span>Featured Community Games</span>
          </h2>
          <p className="text-xs text-neutral-400">Play games crafted by fellow creators with the Sone Studio Engine</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {communityGames.map(game => {
            const creatorTag = game.customConfig?.creatorTag || 'Creator';
            const followingCreator = isFollowingPlayer(creatorTag);
            const commentsCount = getCommentsForGame(game.id).length;

            return (
              <div
                key={game.id}
                className="p-5 rounded-3xl bg-[#161616] border border-neutral-800 shadow-xl flex flex-col justify-between hover:border-neutral-700 transition-all group"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-md p-2"
                      style={{ background: game.themeColor }}
                    >
                      <GameArtworkIcon
                        gameId={game.id}
                        engine={game.customConfig?.engine}
                        customToken={
                          game.customConfig?.catcherConfig?.playerEmoji ||
                          game.customConfig?.flappyConfig?.characterEmoji ||
                          game.customConfig?.whackConfig?.targetEmoji
                        }
                        className="w-8 h-8"
                      />
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-300 border border-neutral-700">
                      {game.badge || 'Community Hit'}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-white group-hover:text-[#34a853] transition-colors">
                      {game.title}
                    </h3>
                    <p className="text-xs text-neutral-400 mt-0.5 line-clamp-2">{game.description}</p>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs text-neutral-400 pt-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="truncate">
                        By <strong className="text-neutral-200">{creatorTag}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleFollowPlayer(creatorTag)}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border inline-flex items-center gap-1 transition-colors shrink-0 ${
                          followingCreator
                            ? 'bg-[#00875a]/20 border-[#00875a]/40 text-[#34a853]'
                            : 'bg-neutral-800 hover:bg-[#00875a] border-neutral-700 text-neutral-300 hover:text-white'
                        }`}
                      >
                        {followingCreator ? (
                          <>
                            <UserCheck className="w-3 h-3" />
                            <span>Following</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-3 h-3" />
                            <span>Follow</span>
                          </>
                        )}
                      </button>
                    </div>
                    <span className="text-emerald-400 font-mono text-[11px] shrink-0">{game.rewardRate}</span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-neutral-800 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => launchGame(game)}
                    className="flex-1 py-2 px-3 rounded-xl bg-neutral-800 hover:bg-[#00875a] text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Play Game</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => viewGameDetails(game, 'comments')}
                    className="px-3 py-2 rounded-xl bg-neutral-800/80 hover:bg-neutral-700 text-neutral-200 text-xs font-bold flex items-center gap-1.5 border border-neutral-700/70 transition-colors"
                    title="View & Post Comments"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-[#34a853]" />
                    <span>{commentsCount}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openCreateGameModal(game)}
                    className="p-2 rounded-xl bg-neutral-800/60 hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors"
                    title="Clone / Remix in Studio"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
