import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Wand2,
  Play,
  RotateCcw,
  Sliders,
  Bot,
  Loader2,
  Send,
  MessageSquare,
  Volume2,
  VolumeX,
  Trophy,
  Heart,
  User,
  Lightbulb,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { CustomGameEngine, GameItem } from '../../types';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { GameSprite, GameArtworkIcon } from '../games/GameSprites';

export interface AiGameGeneratorTabProps {
  onGameGenerated: (gameData: any) => void;
  onNavigateToPlaytest: () => void;
  onNavigateToCustomize: () => void;
  onSaveAndPublish?: () => void;
  currentGame?: GameItem;
  initialPrompt?: string;
  currentTitle?: string;
  currentEngine?: CustomGameEngine;
  currentDifficulty?: 'Easy' | 'Medium' | 'Hard' | 'Extreme';
}

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  content: string;
  timestamp: string;
  gameSnapshot?: any;
  suggestedFollowUps?: string[];
}

const AI_QUICK_PRESETS = [
  {
    token: 'pizza',
    title: 'Cyberpunk Pizza Courier',
    prompt: 'A fast-paced cyberpunk pizza delivery catcher where Chef Luigi glides on a neon hoverboard catching flying pizza slices and avoiding toxic pests',
    engine: 'catcher' as const,
  },
  {
    token: 'ninja',
    title: 'Ninja Dojo Sushi Dodge',
    prompt: 'A stealth shinobi catcher game where a ninja leaps across rooftop tiles collecting golden stars and gems while dodging explosive bombs',
    engine: 'catcher' as const,
  },
  {
    token: 'rocket',
    title: 'Zero-G Void Dodger',
    prompt: 'Pilot a quantum star-fighter through high-voltage plasma barrier columns and volatile asteroid rings in deep outer space with snappy jump physics',
    engine: 'flappy' as const,
  },
  {
    token: 'zombie',
    title: 'Midnight Graveyard Tap',
    prompt: 'Rapid reflex arcade tap game where spooky graveyard ghouls pop up from misty tombs and you must tap them fast while dodging iron bombs',
    engine: 'whack' as const,
  },
  {
    token: 'wizard',
    title: 'Wizard Arcane Quiz',
    prompt: 'High stakes arcane academy trivia testing knowledge of legendary beasts, mythical spells, and enchanted potions with 15 second timers',
    engine: 'trivia' as const,
  },
  {
    token: 'fox',
    title: 'Cyber Beasts Memory',
    prompt: 'Memory card matching puzzle pairing up woodland and cyber creatures under the pressure of a ticking clock',
    engine: 'memory' as const,
  },
];

const LOADING_THOUGHTS = [
  'Designing game mechanics & narrative lore...',
  'Curating custom vector character sprites & item rules...',
  'Calibrating speed, hazard penalties & collision hitboxes...',
  'Composing arcade audio theme & visual color palette...',
  'Balancing coin multipliers & reward payout rates...',
];

export const AiGameGeneratorTab: React.FC<AiGameGeneratorTabProps> = ({
  onGameGenerated,
  onNavigateToPlaytest,
  onNavigateToCustomize,
  onSaveAndPublish,
  currentGame,
  initialPrompt = '',
  currentEngine,
  currentDifficulty = 'Medium',
}) => {
  const { profile } = useGame();

  const [activeMode, setActiveMode] = useState<'chat' | 'prompt'>('chat');

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome-msg',
      role: 'assistant',
      content: `Hey ${profile.gamerTag || 'gamer'}! I'm your AI Arcade Game Architect.\n\nDescribe any game concept, theme, or character you'd like to build, and we'll craft, tune, and test it in real time. You can tell me what to change anytime—like "make it faster", "change player to a dragon", or "add plasma bomb hazards".`,
      timestamp: 'Just now',
      suggestedFollowUps: [
        'Ninja catching stars & dodging bombs',
        'Zero-G rocket dodger through plasma beams',
        'Cyberpunk pizza courier catching slices',
        'Spooky graveyard reflex tap against ghouls',
      ],
    },
  ]);

  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [loadingThoughtIndex, setLoadingThoughtIndex] = useState(0);
  const [soundFxEnabled, setSoundFxEnabled] = useState(true);

  const [liveGame, setLiveGame] = useState<any>(() => {
    if (currentGame) {
      return {
        title: currentGame.title,
        subtitle: currentGame.subtitle,
        description: currentGame.description,
        category: currentGame.category,
        themeColor: currentGame.themeColor,
        accentColor: currentGame.accentColor,
        bannerBg: currentGame.bannerBg,
        iconName: currentGame.iconName,
        difficulty: currentGame.customConfig?.difficulty || currentDifficulty,
        engine: currentGame.customConfig?.engine || currentEngine || 'catcher',
        instructions: currentGame.instructions,
        catcherConfig: currentGame.customConfig?.catcherConfig,
        flappyConfig: currentGame.customConfig?.flappyConfig,
        whackConfig: currentGame.customConfig?.whackConfig,
        triviaConfig: currentGame.customConfig?.triviaConfig,
        memoryConfig: currentGame.customConfig?.memoryConfig,
      };
    }
    return null;
  });

  const [lastSource, setLastSource] = useState<'gemini' | 'algorithmic' | null>(null);

  const [promptInput, setPromptInput] = useState(initialPrompt);
  const [preferredEngine, setPreferredEngine] = useState<'auto' | CustomGameEngine>('auto');
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard' | 'Extreme'>(currentDifficulty);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const chatInputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (activeMode === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isChatLoading, activeMode]);

  useEffect(() => {
    if (!isChatLoading) return;
    const interval = setInterval(() => {
      setLoadingThoughtIndex(prev => (prev + 1) % LOADING_THOUGHTS.length);
    }, 1100);
    return () => clearInterval(interval);
  }, [isChatLoading]);

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim().length > 0 && messages.length === 1) {
      handleSendMessage(initialPrompt.trim());
    }
  }, []);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend !== undefined ? textToSend : chatInput).trim();
    if (!text || isChatLoading) return;

    if (soundFxEnabled) soundManager.playClick();

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setChatInput('');
    setIsChatLoading(true);
    setLoadingThoughtIndex(0);

    try {
      const response = await fetch('/api/ai/chat-game', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedMessages.map(m => ({ role: m.role, content: m.content })),
          currentGame: liveGame,
          creatorTag: profile.gamerTag || 'Creator',
        }),
      });

      const data = await response.json();

      if (data && data.success && data.game) {
        setLiveGame(data.game);
        setLastSource(data.source || 'gemini');
        onGameGenerated(data.game);

        if (soundFxEnabled) soundManager.playLevelUp();
        confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });

        const assistantMessage: ChatMessage = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: data.reply || "I've crafted your game blueprint! Check out the live preview on the right.",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          gameSnapshot: data.game,
          suggestedFollowUps:
            Array.isArray(data.suggestedFollowUps) && data.suggestedFollowUps.length > 0
              ? data.suggestedFollowUps
              : ['Make it faster', 'Add plasma bomb hazards', 'Change theme color to neon purple'],
        };

        setMessages(prev => [...prev, assistantMessage]);
      } else {
        throw new Error(data?.error || 'Failed to generate response');
      }
    } catch (err: any) {
      console.error('Chat error:', err);
      const errorMessage: ChatMessage = {
        id: `assistant-err-${Date.now()}`,
        role: 'assistant',
        content: `I hit a small glitch communicating with the game engine. Let me know what you'd like to try again!`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsChatLoading(false);
      setTimeout(() => chatInputRef.current?.focus(), 100);
    }
  };

  const handleClearChat = () => {
    if (soundFxEnabled) soundManager.playClick();
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        content: `Ready for a fresh canvas! What type of arcade game shall we create together?`,
        timestamp: 'Just now',
        suggestedFollowUps: [
          'Ninja catching stars & dodging bombs',
          'Zero-G rocket dodger through plasma beams',
          'Cyberpunk pizza courier catching slices',
          'Mythical arcane spellcraft trivia quiz',
        ],
      },
    ]);
  };

  const handleOneShotGenerate = async (presetPrompt?: string, presetEngine?: CustomGameEngine) => {
    const p = (presetPrompt || promptInput).trim();
    if (!p) return;

    if (soundFxEnabled) soundManager.playClick();
    setIsChatLoading(true);

    try {
      const response = await fetch('/api/ai/generate-game', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: p,
          preferredEngine: presetEngine || preferredEngine,
          difficulty,
          creatorTag: profile.gamerTag || 'Creator',
        }),
      });

      const data = await response.json();
      if (data && data.success && data.game) {
        setLiveGame(data.game);
        setLastSource(data.source || 'gemini');
        onGameGenerated(data.game);
        if (soundFxEnabled) soundManager.playLevelUp();
        confetti({ particleCount: 70, spread: 80, origin: { y: 0.55 } });
      }
    } catch (err) {
      console.error('One-shot generate error:', err);
    } finally {
      setIsChatLoading(false);
    }
  };

  const getGameHeroToken = (g: any): string | undefined =>
    g?.catcherConfig?.playerEmoji ||
    g?.flappyConfig?.characterEmoji ||
    g?.whackConfig?.targetEmoji ||
    g?.memoryConfig?.cardPairs?.[0];

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      {/* Top Header Mode Switcher Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-purple-950/40 via-[#181a24] to-[#12221b] border border-purple-500/25 rounded-2xl p-3 sm:p-4 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-600/30 border border-purple-500/40 flex items-center justify-center text-purple-300 shadow-inner shrink-0">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-extrabold text-white tracking-tight flex items-center gap-1.5">
                <span>Arcade AI Architect</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/30 text-[10px] font-bold text-emerald-300">
                  Gemini Helium
                </span>
              </h3>
            </div>
            <p className="text-xs text-neutral-300">
              Co-create, balance, and iterate your dream arcade game through live conversation
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-black/40 p-1 rounded-xl border border-white/10 shrink-0">
          <button
            type="button"
            id="ai-tab-mode-chat"
            onClick={() => {
              setActiveMode('chat');
              if (soundFxEnabled) soundManager.playClick();
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeMode === 'chat'
                ? 'bg-purple-600 text-white shadow-sm shadow-purple-600/40'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Chat Co-Creator</span>
            <span className="text-[9px] px-1 rounded bg-purple-400/30 text-purple-200 uppercase font-black">Live</span>
          </button>

          <button
            type="button"
            id="ai-tab-mode-prompt"
            onClick={() => {
              setActiveMode('prompt');
              if (soundFxEnabled) soundManager.playClick();
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeMode === 'prompt'
                ? 'bg-neutral-800 text-white shadow-sm border border-neutral-700'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Quick Prompt</span>
          </button>
        </div>
      </div>

      {/* MODE 1: CHAT CO-CREATOR */}
      {activeMode === 'chat' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-7 bg-[#141414] border border-neutral-800 rounded-2xl flex flex-col h-[560px] overflow-hidden shadow-2xl relative">
            <div className="px-4 py-2.5 bg-neutral-900/90 border-b border-neutral-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-purple-400 font-bold flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Creative Session</span>
                </span>
                <span className="text-neutral-600">•</span>
                <span className="text-neutral-400 text-[11px] tabular-nums">
                  {messages.filter(m => m.role === 'user').length} prompt changes made
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title={soundFxEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                  onClick={() => setSoundFxEnabled(!soundFxEnabled)}
                  className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
                >
                  {soundFxEnabled ? (
                    <Volume2 className="w-3.5 h-3.5 text-purple-400" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  title="Clear conversation"
                  onClick={handleClearChat}
                  className="px-2 py-1 rounded-lg text-[11px] font-semibold text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Restart</span>
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
              {messages.map((msg, idx) => {
                const isUser = msg.role === 'user';
                return (
                  <div key={msg.id || idx} className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}>
                    {!isUser && (
                      <div className="w-7 h-7 rounded-xl bg-purple-600/30 border border-purple-500/40 flex items-center justify-center text-purple-300 shrink-0 shadow-sm mt-0.5">
                        <Bot className="w-4 h-4" />
                      </div>
                    )}

                    <div
                      className={`max-w-[85%] sm:max-w-[78%] rounded-2xl p-3.5 space-y-2 shadow-md ${
                        isUser
                          ? 'bg-gradient-to-r from-purple-600 to-[#00875a] text-white rounded-br-none'
                          : 'bg-[#1e1e1e] border border-neutral-800 text-neutral-200 rounded-bl-none'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 text-[10px] opacity-70">
                        <span className="font-bold">{isUser ? profile.gamerTag || 'You' : 'Arcade AI Architect'}</span>
                        <span>{msg.timestamp}</span>
                      </div>

                      <div className="whitespace-pre-line leading-relaxed text-xs sm:text-[13px]">{msg.content}</div>

                      {msg.gameSnapshot && (
                        <div className="mt-2 p-2.5 rounded-xl bg-black/50 border border-white/10 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-lg bg-neutral-900 border border-white/10 flex items-center justify-center shrink-0">
                                <GameArtworkIcon
                                  customToken={getGameHeroToken(msg.gameSnapshot)}
                                  engine={msg.gameSnapshot.engine}
                                  className="w-6 h-6"
                                />
                              </div>
                              <div>
                                <div className="font-bold text-white text-xs">{msg.gameSnapshot.title}</div>
                                <div className="text-[10px] text-neutral-400 capitalize">
                                  {msg.gameSnapshot.engine} Engine • {msg.gameSnapshot.difficulty}
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={onNavigateToPlaytest}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] flex items-center gap-1 shadow transition-colors shrink-0"
                            >
                              <Play className="w-2.5 h-2.5 fill-current" />
                              <span>Playtest</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {!isUser &&
                        msg.suggestedFollowUps &&
                        msg.suggestedFollowUps.length > 0 &&
                        idx === messages.length - 1 && (
                          <div className="pt-2 border-t border-white/5 space-y-1.5">
                            <span className="text-[10px] font-bold text-purple-300 uppercase tracking-wider flex items-center gap-1">
                              <Lightbulb className="w-3 h-3" />
                              <span>Quick Actions to Try:</span>
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {msg.suggestedFollowUps.map((suggestion, sIdx) => (
                                <button
                                  key={sIdx}
                                  type="button"
                                  onClick={() => handleSendMessage(suggestion)}
                                  className="px-2.5 py-1 rounded-lg bg-purple-950/60 hover:bg-purple-900 border border-purple-500/30 text-purple-200 text-[11px] font-medium transition-all active:scale-95 text-left"
                                >
                                  {suggestion}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                    </div>

                    {isUser && (
                      <div className="w-7 h-7 rounded-xl bg-neutral-800 border border-neutral-700 flex items-center justify-center text-neutral-300 shrink-0 shadow-sm mt-0.5">
                        <User className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                );
              })}

              {isChatLoading && (
                <div className="flex gap-2.5 justify-start">
                  <div className="w-7 h-7 rounded-xl bg-purple-600/30 border border-purple-500/40 flex items-center justify-center text-purple-300 shrink-0 mt-0.5 animate-pulse">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="bg-[#1e1e1e] border border-purple-500/30 rounded-2xl rounded-bl-none p-3.5 space-y-1.5 shadow-md">
                    <div className="flex items-center gap-2 text-purple-400 font-bold text-xs">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{LOADING_THOUGHTS[loadingThoughtIndex]}</span>
                    </div>
                  </div>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            <div className="p-3 bg-neutral-900/95 border-t border-neutral-800 shrink-0 space-y-2">
              <div className="relative flex items-center gap-2">
                <textarea
                  ref={chatInputRef}
                  rows={2}
                  id="ai-chat-text-input"
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  disabled={isChatLoading}
                  placeholder="Tell AI what to build or modify... (e.g. 'Make obstacles faster', 'Add a ninja hero', 'Change theme to retro space')"
                  className="flex-1 bg-neutral-950 border border-neutral-700 focus:border-purple-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-neutral-500 focus:outline-none resize-none transition-colors"
                />

                <button
                  type="button"
                  id="ai-chat-send-btn"
                  onClick={() => handleSendMessage()}
                  disabled={!chatInput.trim() || isChatLoading}
                  className="px-4 py-3 bg-gradient-to-r from-purple-600 to-[#00875a] hover:opacity-95 disabled:opacity-40 disabled:cursor-not-allowed text-white font-extrabold text-xs rounded-xl shadow-lg shadow-purple-950/40 transition-all flex items-center justify-center gap-1.5 shrink-0 self-stretch"
                >
                  {isChatLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <span>Send</span>
                      <Send className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between text-[10px] text-neutral-500 px-1">
                <span>
                  Press <strong>Enter</strong> to send • <strong>Shift+Enter</strong> for newline
                </span>
                <span>You can ask to tweak colors, sprites, speeds, or switch engines</span>
              </div>
            </div>
          </div>

          {/* RIGHT: Live Game Blueprint & Instant Playtest Panel */}
          <div className="lg:col-span-5 space-y-4">
            {liveGame ? (
              <div className="bg-[#141414] border border-neutral-800 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-purple-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Live Game Blueprint</span>
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-neutral-800 text-neutral-300 border border-neutral-700">
                    {lastSource === 'gemini' ? 'Gemini Crafted' : 'Smart Procedural'}
                  </span>
                </div>

                <div
                  className="relative rounded-xl p-4 text-white overflow-hidden shadow-lg border border-white/15"
                  style={{
                    background:
                      liveGame.bannerBg ||
                      `linear-gradient(135deg, ${liveGame.themeColor || '#8b5cf6'} 0%, #171717 100%)`,
                  }}
                >
                  <div className="flex items-start justify-between gap-3 relative z-10">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-black/30 border border-white/15 flex items-center justify-center shrink-0">
                          <GameArtworkIcon
                            customToken={getGameHeroToken(liveGame)}
                            engine={liveGame.engine}
                            className="w-6 h-6"
                          />
                        </div>
                        <h4 className="font-black text-base tracking-tight drop-shadow">
                          {liveGame.title || 'Custom Arcade Game'}
                        </h4>
                      </div>
                      <p className="text-xs text-white/90 drop-shadow line-clamp-1">
                        {liveGame.subtitle || 'Built with AI Studio'}
                      </p>
                    </div>

                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-black/40 backdrop-blur-md border border-white/20">
                      {liveGame.difficulty || 'Medium'}
                    </span>
                  </div>

                  <p className="text-[11px] text-white/80 mt-2.5 line-clamp-2 leading-relaxed relative z-10">
                    {liveGame.description}
                  </p>
                </div>

                {/* Mechanics Overview */}
                <div className="bg-neutral-900/80 rounded-xl p-3 border border-neutral-800 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between text-[11px] font-bold text-neutral-400 border-b border-neutral-800 pb-1.5">
                    <span>ENGINE & SPRITES</span>
                    <span className="capitalize text-emerald-400">{liveGame.engine} Engine</span>
                  </div>

                  {liveGame.engine === 'catcher' && liveGame.catcherConfig && (
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2 rounded-lg bg-black/40 border border-white/5 space-y-1">
                        <span className="text-neutral-400 text-[10px]">Player Craft:</span>
                        <div className="font-bold text-white text-sm flex items-center gap-2">
                          <GameSprite token={liveGame.catcherConfig.playerEmoji || 'robot'} className="w-6 h-6" />
                          <span className="text-[10px] text-neutral-400 font-normal">
                            Speed {liveGame.catcherConfig.playerSpeed || 3}/5
                          </span>
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-black/40 border border-white/5 space-y-1">
                        <span className="text-neutral-400 text-[10px]">Collectibles:</span>
                        <div className="flex items-center gap-1.5">
                          {liveGame.catcherConfig.goodItems?.slice(0, 3).map((g: any, i: number) => (
                            <span key={i} title={`${g.label} (+${g.points} pts)`}>
                              <GameSprite token={g.emoji} className="w-6 h-6" />
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-black/40 border border-white/5 space-y-1">
                        <span className="text-neutral-400 text-[10px]">Hazards:</span>
                        <div className="flex items-center gap-1.5">
                          {liveGame.catcherConfig.hazardItems?.slice(0, 3).map((h: any, i: number) => (
                            <span key={i} title={`${h.label} (-${h.penalty} lives)`}>
                              <GameSprite token={h.emoji} className="w-6 h-6" />
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-black/40 border border-white/5 space-y-1">
                        <span className="text-neutral-400 text-[10px]">Initial Lives:</span>
                        <div className="flex items-center gap-1">
                          {Array.from({ length: liveGame.catcherConfig.initialLives || 3 }).map((_, i) => (
                            <Heart key={i} className="w-4 h-4 fill-red-500 text-red-500" />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {liveGame.engine === 'flappy' && liveGame.flappyConfig && (
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2 rounded-lg bg-black/40 border border-white/5 space-y-1">
                        <span className="text-neutral-400 text-[10px]">Flying Hero:</span>
                        <GameSprite token={liveGame.flappyConfig.characterEmoji} className="w-7 h-7" />
                      </div>
                      <div className="p-2 rounded-lg bg-black/40 border border-white/5 space-y-1">
                        <span className="text-neutral-400 text-[10px]">Obstacle Gate:</span>
                        <GameSprite token={liveGame.flappyConfig.obstacleEmoji} className="w-7 h-7" />
                      </div>
                    </div>
                  )}

                  {liveGame.engine === 'whack' && liveGame.whackConfig && (
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2 rounded-lg bg-black/40 border border-white/5 space-y-1">
                        <span className="text-neutral-400 text-[10px]">Tap Target:</span>
                        <GameSprite token={liveGame.whackConfig.targetEmoji} className="w-7 h-7" />
                      </div>
                      <div className="p-2 rounded-lg bg-black/40 border border-white/5 space-y-1">
                        <span className="text-neutral-400 text-[10px]">Decoy Hazard:</span>
                        <GameSprite token={liveGame.whackConfig.decoyEmoji || 'bomb'} className="w-7 h-7" />
                      </div>
                    </div>
                  )}

                  {liveGame.engine === 'trivia' && liveGame.triviaConfig && (
                    <div className="p-2 rounded-lg bg-black/40 border border-white/5 text-[11px]">
                      <span className="text-neutral-400 text-[10px]">Quiz Questions:</span>
                      <div className="font-bold text-white mt-1 tabular-nums">
                        {liveGame.triviaConfig.questions?.length || 0} questions generated •{' '}
                        {liveGame.triviaConfig.secondsPerQuestion || 15}s timer
                      </div>
                    </div>
                  )}

                  {liveGame.engine === 'memory' && liveGame.memoryConfig && (
                    <div className="p-2 rounded-lg bg-black/40 border border-white/5 text-[11px]">
                      <span className="text-neutral-400 text-[10px]">Matching Pairs:</span>
                      <div className="flex gap-1.5 mt-1">
                        {liveGame.memoryConfig.cardPairs?.slice(0, 6).map((tok: string, i: number) => (
                          <GameSprite key={i} token={tok} className="w-6 h-6" />
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Primary Action Buttons */}
                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    id="ai-chat-playtest-btn"
                    onClick={() => {
                      if (soundFxEnabled) soundManager.playClick();
                      onNavigateToPlaytest();
                    }}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-[#00875a] hover:opacity-95 text-white font-extrabold text-sm shadow-xl shadow-emerald-950/40 transition-all active:scale-95 flex items-center justify-center gap-2"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Playtest Game Live</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      id="ai-chat-customize-btn"
                      onClick={() => {
                        if (soundFxEnabled) soundManager.playClick();
                        onNavigateToCustomize();
                      }}
                      className="py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-bold text-xs border border-neutral-700 transition-all active:scale-95 flex items-center justify-center gap-1.5"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      <span>Manual Studio</span>
                    </button>

                    {onSaveAndPublish && (
                      <button
                        type="button"
                        id="ai-chat-publish-btn"
                        onClick={() => {
                          if (soundFxEnabled) soundManager.playClick();
                          onSaveAndPublish();
                        }}
                        className="py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md shadow-purple-950/40 transition-all active:scale-95 flex items-center justify-center gap-1.5"
                      >
                        <Trophy className="w-3.5 h-3.5" />
                        <span>Publish Now</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-[#141414] border border-neutral-800 rounded-2xl p-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center mx-auto">
                  <GameSprite token="controller" className="w-8 h-8" />
                </div>
                <h4 className="font-extrabold text-white text-sm">No Game Blueprint Yet</h4>
                <p className="text-xs text-neutral-400">
                  Send a message in the chat on the left to brainstorm and generate your first arcade game!
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODE 2: ONE-SHOT QUICK PROMPT BUILDER */}
      {activeMode === 'prompt' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-white flex items-center gap-1.5">
              <Wand2 className="w-3.5 h-3.5 text-purple-400" />
              <span>Prompt / Game Idea</span>
            </label>
            <div className="relative">
              <textarea
                id="ai-quick-prompt-input"
                rows={3}
                value={promptInput}
                onChange={e => setPromptInput(e.target.value)}
                placeholder="e.g. A fast cyberpunk pizza delivery catcher where chef Luigi rides a neon hoverboard catching flying pizza slices..."
                className="w-full px-4 py-3 bg-neutral-950 border border-neutral-700 focus:border-purple-500 rounded-2xl text-xs sm:text-sm text-white placeholder-neutral-500 focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-300">Target Engine</label>
              <select
                value={preferredEngine}
                onChange={e => setPreferredEngine(e.target.value as any)}
                className="w-full px-3 py-2.5 bg-neutral-900 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-purple-500"
              >
                <option value="auto">Auto (AI decides based on prompt)</option>
                <option value="catcher">Item Catcher (Catch & Dodge)</option>
                <option value="flappy">Sky Dodger (Flappy Physics)</option>
                <option value="whack">Reflex Whack (Tap Grid)</option>
                <option value="trivia">Trivia Quiz (Speed Knowledge)</option>
                <option value="memory">Memory Match (Card Pairs)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-neutral-300">Difficulty</label>
              <div className="grid grid-cols-4 gap-1.5">
                {(['Easy', 'Medium', 'Hard', 'Extreme'] as const).map(d => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    className={`py-2 rounded-xl text-xs font-bold transition-all ${
                      difficulty === d
                        ? 'bg-purple-600 text-white shadow'
                        : 'bg-neutral-900 text-neutral-400 hover:text-white border border-neutral-800'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleOneShotGenerate()}
            disabled={!promptInput.trim() || isChatLoading}
            className="w-full py-3.5 bg-gradient-to-r from-purple-600 to-[#00875a] hover:opacity-95 disabled:opacity-40 text-white font-extrabold text-sm rounded-2xl shadow-xl transition-all flex items-center justify-center gap-2"
          >
            {isChatLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating Game...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate Game Instantly</span>
              </>
            )}
          </button>

          <div className="space-y-2 pt-2">
            <span className="text-xs font-bold text-neutral-400 block">Or choose an inspiration template:</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {AI_QUICK_PRESETS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setPromptInput(preset.prompt);
                    handleOneShotGenerate(preset.prompt, preset.engine);
                  }}
                  className="p-3 bg-neutral-900/60 hover:bg-neutral-800 border border-neutral-800 hover:border-purple-500/50 rounded-xl text-left transition-all group"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <GameSprite token={preset.token} className="w-6 h-6 shrink-0" />
                    <span className="font-bold text-xs text-white group-hover:text-purple-300 transition-colors">
                      {preset.title}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-400 line-clamp-2 leading-relaxed">{preset.prompt}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
