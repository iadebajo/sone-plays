import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Sparkles,
  Gamepad2,
  Wand2,
  Play,
  Palette,
  Sliders,
  Check,
  Plus,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Share2,
  MessageSquare,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { GameItem, CustomGameConfig, CustomGameEngine, GameCategory, TriviaQuestion } from '../../types';
import { useGame } from '../../context/GameContext';
import { TEMPLATE_PRESETS } from '../../data/customGames';
import { CustomGamePlayer } from '../games/CustomGamePlayer';
import { AiGameGeneratorTab } from './AiGameGeneratorTab';
import {
  GameSprite,
  GameArtworkIcon,
  PLAYER_SPRITE_OPTIONS,
  ITEM_SPRITE_OPTIONS,
  HAZARD_SPRITE_OPTIONS,
  TARGET_SPRITE_OPTIONS,
  MEMORY_DECK_PRESETS,
  resolveSpriteKey,
} from '../games/GameSprites';

const PRESET_COLORS = [
  { name: 'Emerald', primary: '#00875a', accent: '#34a853', bg: 'linear-gradient(135deg, #064e3b 0%, #00875a 100%)' },
  { name: 'Purple', primary: '#8b5cf6', accent: '#a78bfa', bg: 'linear-gradient(135deg, #3b0764 0%, #8b5cf6 100%)' },
  { name: 'Cyan', primary: '#06b6d4', accent: '#22d3ee', bg: 'linear-gradient(135deg, #083344 0%, #06b6d4 100%)' },
  { name: 'Pink', primary: '#ec4899', accent: '#f472b6', bg: 'linear-gradient(135deg, #500724 0%, #ec4899 100%)' },
  { name: 'Amber', primary: '#f59e0b', accent: '#fbbf24', bg: 'linear-gradient(135deg, #451a03 0%, #f59e0b 100%)' },
  { name: 'Rose', primary: '#f43f5e', accent: '#fb7185', bg: 'linear-gradient(135deg, #4c0519 0%, #f43f5e 100%)' },
  { name: 'Blue', primary: '#3b82f6', accent: '#60a5fa', bg: 'linear-gradient(135deg, #172554 0%, #3b82f6 100%)' },
];

const CATEGORIES: GameCategory[] = ['Arcade', 'Action', 'Puzzle', 'Casual', 'Retro', 'Strategy', 'Sports'];

const FLAPPY_HERO_TOKENS = ['rocket', 'bird', 'dragon', 'saucer', 'hero', 'bat', 'ghost', 'eagle'];
const FLAPPY_OBSTACLE_TOKENS = ['bolt', 'wall', 'cactus', 'totem', 'flame', 'castle', 'baguette'];
const WHACK_DECOY_TOKENS = ['bomb', 'skull', 'flame', 'spider'];
const MEMORY_ALL_TOKENS = ['fox', 'panda', 'lion', 'frog', 'unicorn', 'tiger', 'rocket', 'gem', 'crown', 'sword', 'bolt', 'trophy', 'saucer', 'alien', 'star', 'orb', 'dragon'];

export const GameCreatorModal: React.FC = () => {
  const {
    isCreateGameModalOpen,
    editingGame,
    createModalInitialStep,
    createModalInitialPrompt,
    closeCreateGameModal,
    createCustomGame,
    updateCustomGame,
    profile,
    launchGame,
  } = useGame();

  const [activeStep, setActiveStep] = useState<'ai' | 'template' | 'identity' | 'mechanics' | 'playtest'>('ai');

  // Form State
  const [engine, setEngine] = useState<CustomGameEngine>('catcher');
  const [title, setTitle] = useState('Cosmic Gem Catcher');
  const [subtitle, setSubtitle] = useState('Galactic Sky Catch Challenge');
  const [category, setCategory] = useState<GameCategory>('Arcade');
  const [description, setDescription] = useState('Catch precious cosmic crystals while avoiding hazardous plasma bombs!');
  const [iconName, setIconName] = useState('Sparkles');
  const [selectedColor, setSelectedColor] = useState(PRESET_COLORS[1]);
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard' | 'Extreme'>('Medium');
  const [rewardRate, setRewardRate] = useState('Earn up to $0.45 / match');

  // Catcher Config (vector sprite tokens)
  const [catcherPlayerSprite, setCatcherPlayerSprite] = useState('saucer');
  const [catcherSpeed, setCatcherSpeed] = useState(3);
  const [catcherGoodTokens, setCatcherGoodTokens] = useState<string[]>(['gem', 'star', 'coin']);
  const [catcherHazardTokens, setCatcherHazardTokens] = useState<string[]>(['bomb', 'bolt']);

  // Flappy Config
  const [flappyCharacterSprite, setFlappyCharacterSprite] = useState('rocket');
  const [flappyObstacleSprite, setFlappyObstacleSprite] = useState('bolt');
  const [flappyGravity, setFlappyGravity] = useState(3);
  const [flappySpeed, setFlappySpeed] = useState(3);

  // Whack Config
  const [whackTargetSprite, setWhackTargetSprite] = useState('alien');
  const [whackDecoySprite, setWhackDecoySprite] = useState('bomb');
  const [whackRoundSeconds, setWhackRoundSeconds] = useState(45);
  const [whackGridSize, setWhackGridSize] = useState<3 | 4>(3);

  // Memory Config
  const [memoryTokens, setMemoryTokens] = useState<string[]>(['fox', 'panda', 'lion', 'frog', 'unicorn', 'tiger']);
  const [memoryBackToken, setMemoryBackToken] = useState('cardback');

  // Trivia Config
  const [triviaQuestions, setTriviaQuestions] = useState<TriviaQuestion[]>([
    {
      id: '1',
      question: 'Which game character has a pet dinosaur named Yoshi?',
      options: ['Mario', 'Sonic', 'Crash', 'Rayman'] as [string, string, string, string],
      correctIndex: 0,
      explanation: 'Yoshi first debuted in Super Mario World (1990) as Mario’s faithful companion.',
    },
    {
      id: '2',
      question: 'In what year was the original Game Boy released?',
      options: ['1989', '1992', '1985', '1995'] as [string, string, string, string],
      correctIndex: 0,
      explanation: 'Nintendo launched the revolutionary 8-bit Game Boy in Japan and North America in 1989.',
    },
  ]);

  const [shareCode, setShareCode] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  const toggleToken = (list: string[], token: string, setter: React.Dispatch<React.SetStateAction<string[]>>, minCount = 1) => {
    const resolved = resolveSpriteKey(token);
    const exists = list.some(t => resolveSpriteKey(t) === resolved);
    if (exists) {
      if (list.length <= minCount) return;
      setter(list.filter(t => resolveSpriteKey(t) !== resolved));
    } else {
      setter([...list, resolved]);
    }
  };

  const applyTemplate = useCallback(
    (templateId: string) => {
      const t = TEMPLATE_PRESETS.find(p => p.id === templateId);
      if (!t) return;
      setEngine(t.engine);
      setTitle(`${profile.gamerTag}'s ${t.name}`);
      setSubtitle(t.badge);
      setDescription(t.description);
      const color = PRESET_COLORS.find(c => c.primary === t.themeColor) || PRESET_COLORS[0];
      setSelectedColor(color);

      if (t.engine === 'catcher' && t.defaultConfig.catcherConfig) {
        setCatcherPlayerSprite(resolveSpriteKey(t.defaultConfig.catcherConfig.playerEmoji));
        setCatcherGoodTokens(t.defaultConfig.catcherConfig.goodItems.map(g => resolveSpriteKey(g.emoji)));
        setCatcherHazardTokens(t.defaultConfig.catcherConfig.hazardItems.map(h => resolveSpriteKey(h.emoji)));
      } else if (t.engine === 'flappy' && t.defaultConfig.flappyConfig) {
        setFlappyCharacterSprite(resolveSpriteKey(t.defaultConfig.flappyConfig.characterEmoji));
        setFlappyObstacleSprite(resolveSpriteKey(t.defaultConfig.flappyConfig.obstacleEmoji));
      } else if (t.engine === 'whack' && t.defaultConfig.whackConfig) {
        setWhackTargetSprite(resolveSpriteKey(t.defaultConfig.whackConfig.targetEmoji));
        setWhackDecoySprite(resolveSpriteKey(t.defaultConfig.whackConfig.decoyEmoji || 'bomb'));
        setWhackRoundSeconds(t.defaultConfig.whackConfig.roundSeconds);
      } else if (t.engine === 'trivia' && t.defaultConfig.triviaConfig) {
        setTriviaQuestions(t.defaultConfig.triviaConfig.questions);
      } else if (t.engine === 'memory' && t.defaultConfig.memoryConfig) {
        setMemoryTokens(t.defaultConfig.memoryConfig.cardPairs.map(resolveSpriteKey));
        setMemoryBackToken(resolveSpriteKey(t.defaultConfig.memoryConfig.cardBackEmoji));
      }
    },
    [profile.gamerTag]
  );

  // Apply AI Generated Game Result
  const applyAiGeneratedGame = useCallback((g: any) => {
    if (!g) return;
    if (g.title) setTitle(g.title);
    if (g.subtitle) setSubtitle(g.subtitle);
    if (g.description) setDescription(g.description);
    if (g.category) setCategory(g.category);
    if (g.difficulty) setDifficulty(g.difficulty);
    if (g.iconName) setIconName(g.iconName);

    if (g.themeColor) {
      const found = PRESET_COLORS.find(c => c.primary.toLowerCase() === g.themeColor.toLowerCase());
      setSelectedColor(
        found || {
          name: 'Custom',
          primary: g.themeColor,
          accent: g.accentColor || '#34a853',
          bg: g.bannerBg || `linear-gradient(135deg, ${g.themeColor} 0%, #171717 100%)`,
        }
      );
    }

    if (g.engine) {
      setEngine(g.engine);
      if (g.engine === 'catcher' && g.catcherConfig) {
        if (g.catcherConfig.playerEmoji) setCatcherPlayerSprite(resolveSpriteKey(g.catcherConfig.playerEmoji));
        if (g.catcherConfig.playerSpeed) setCatcherSpeed(g.catcherConfig.playerSpeed);
        if (Array.isArray(g.catcherConfig.goodItems) && g.catcherConfig.goodItems.length > 0) {
          setCatcherGoodTokens(g.catcherConfig.goodItems.map((item: any) => resolveSpriteKey(item.emoji)));
        }
        if (Array.isArray(g.catcherConfig.hazardItems) && g.catcherConfig.hazardItems.length > 0) {
          setCatcherHazardTokens(g.catcherConfig.hazardItems.map((item: any) => resolveSpriteKey(item.emoji)));
        }
      } else if (g.engine === 'flappy' && g.flappyConfig) {
        if (g.flappyConfig.characterEmoji) setFlappyCharacterSprite(resolveSpriteKey(g.flappyConfig.characterEmoji));
        if (g.flappyConfig.obstacleEmoji) setFlappyObstacleSprite(resolveSpriteKey(g.flappyConfig.obstacleEmoji));
        if (g.flappyConfig.gravity) setFlappyGravity(g.flappyConfig.gravity);
        if (g.flappyConfig.gameSpeed) setFlappySpeed(g.flappyConfig.gameSpeed);
      } else if (g.engine === 'whack' && g.whackConfig) {
        if (g.whackConfig.targetEmoji) setWhackTargetSprite(resolveSpriteKey(g.whackConfig.targetEmoji));
        if (g.whackConfig.decoyEmoji) setWhackDecoySprite(resolveSpriteKey(g.whackConfig.decoyEmoji));
        if (g.whackConfig.roundSeconds) setWhackRoundSeconds(g.whackConfig.roundSeconds);
        if (g.whackConfig.gridSize) setWhackGridSize(g.whackConfig.gridSize);
      } else if (g.engine === 'trivia' && g.triviaConfig && Array.isArray(g.triviaConfig.questions)) {
        setTriviaQuestions(g.triviaConfig.questions);
      } else if (g.engine === 'memory' && g.memoryConfig && Array.isArray(g.memoryConfig.cardPairs)) {
        setMemoryTokens(g.memoryConfig.cardPairs.map(resolveSpriteKey));
        if (g.memoryConfig.cardBackEmoji) setMemoryBackToken(resolveSpriteKey(g.memoryConfig.cardBackEmoji));
      }
    }
  }, []);

  // Initialize or load existing game to edit
  useEffect(() => {
    if (!isCreateGameModalOpen) return;

    if (editingGame && editingGame.customConfig) {
      const cfg = editingGame.customConfig;
      setEngine(cfg.engine);
      setTitle(editingGame.title);
      setSubtitle(editingGame.subtitle);
      setCategory(editingGame.category);
      setDescription(editingGame.description);
      setIconName(editingGame.iconName);
      setDifficulty(cfg.difficulty);
      setRewardRate(editingGame.rewardRate || 'Earn up to $0.45 / match');
      setShareCode(cfg.shareCode);

      if (cfg.catcherConfig) {
        setCatcherPlayerSprite(resolveSpriteKey(cfg.catcherConfig.playerEmoji));
        setCatcherSpeed(cfg.catcherConfig.playerSpeed);
        setCatcherGoodTokens(cfg.catcherConfig.goodItems.map(g => resolveSpriteKey(g.emoji)));
        setCatcherHazardTokens(cfg.catcherConfig.hazardItems.map(h => resolveSpriteKey(h.emoji)));
      }
      if (cfg.flappyConfig) {
        setFlappyCharacterSprite(resolveSpriteKey(cfg.flappyConfig.characterEmoji));
        setFlappyObstacleSprite(resolveSpriteKey(cfg.flappyConfig.obstacleEmoji));
        setFlappyGravity(cfg.flappyConfig.gravity);
        setFlappySpeed(cfg.flappyConfig.gameSpeed);
      }
      if (cfg.whackConfig) {
        setWhackTargetSprite(resolveSpriteKey(cfg.whackConfig.targetEmoji));
        setWhackDecoySprite(resolveSpriteKey(cfg.whackConfig.decoyEmoji || 'bomb'));
        setWhackRoundSeconds(cfg.whackConfig.roundSeconds);
        setWhackGridSize(cfg.whackConfig.gridSize);
      }
      if (cfg.triviaConfig) {
        setTriviaQuestions(cfg.triviaConfig.questions);
      }
      if (cfg.memoryConfig) {
        setMemoryTokens(cfg.memoryConfig.cardPairs.map(resolveSpriteKey));
        setMemoryBackToken(resolveSpriteKey(cfg.memoryConfig.cardBackEmoji));
      }
      setActiveStep('identity');
    } else {
      const code = `SONE-${Math.floor(1000 + Math.random() * 9000)}`;
      setShareCode(code);
      applyTemplate('preset-catcher');
      setActiveStep(createModalInitialStep || 'ai');
    }
  }, [editingGame, isCreateGameModalOpen, applyTemplate, createModalInitialStep]);

  const buildCurrentGameItem = (): GameItem => {
    const customConfig: CustomGameConfig = {
      engine,
      creatorTag: profile.gamerTag || 'SoneCreator',
      creatorAvatar: resolveSpriteKey(profile.avatar || 'controller'),
      createdDate: 'Just now',
      difficulty,
      shareCode,
      soundTheme: 'arcade',
      catcherConfig: {
        playerEmoji: catcherPlayerSprite,
        playerSpeed: catcherSpeed,
        goodItems: catcherGoodTokens.map(token => ({ emoji: token, points: 25, label: 'Bonus' })),
        hazardItems: catcherHazardTokens.map(token => ({ emoji: token, penalty: 1, label: 'Hazard' })),
        fallingSpeed: catcherSpeed,
        spawnInterval: 850,
        initialLives: 3,
        backgroundStyle: 'space',
      },
      flappyConfig: {
        characterEmoji: flappyCharacterSprite,
        gravity: flappyGravity,
        jumpStrength: 3,
        obstacleEmoji: flappyObstacleSprite,
        gapSize: 140,
        gameSpeed: flappySpeed,
        backgroundStyle: 'space',
      },
      whackConfig: {
        gridSize: whackGridSize,
        targetEmoji: whackTargetSprite,
        decoyEmoji: whackDecoySprite,
        roundSeconds: whackRoundSeconds,
        popDurationMs: 900,
      },
      triviaConfig: {
        secondsPerQuestion: 15,
        questions: triviaQuestions,
      },
      memoryConfig: {
        cardPairs: memoryTokens,
        cardBackEmoji: memoryBackToken,
        gridCols: 3,
      },
    };

    return {
      id: editingGame ? editingGame.id : `custom-${Date.now()}`,
      title: title.trim() || 'Untitled Game',
      subtitle: subtitle.trim() || 'Custom Arcade Creation',
      category,
      description: description.trim() || 'A user-crafted game on Sone Plays.',
      instructions: [
        'Control with keyboard, mouse, or tap.',
        'Score points and build your combo multiplier.',
        'Complete matches to earn Play-to-Earn cash rewards!',
      ],
      iconName,
      themeColor: selectedColor.primary,
      accentColor: selectedColor.accent,
      badge: 'Creator Studio',
      rating: 5.0,
      playsCount: editingGame ? editingGame.playsCount : 0,
      bannerBg: selectedColor.bg,
      featured: true,
      rewardRate,
      isCustom: true,
      customConfig,
    };
  };

  const handleSaveAndPublish = () => {
    const gameItem = buildCurrentGameItem();
    if (editingGame) {
      updateCustomGame(editingGame.id, gameItem);
    } else {
      createCustomGame(gameItem);
    }

    confetti({ particleCount: 100, spread: 80, origin: { y: 0.5 } });
    closeCreateGameModal();
    setTimeout(() => {
      launchGame(gameItem);
    }, 200);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(`soneplays.app/g/${shareCode}`);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const previewGame = buildCurrentGameItem();

  return (
    <AnimatePresence>
      {isCreateGameModalOpen && (
        <div
          id="game-creator-modal-overlay"
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto"
          onClick={closeCreateGameModal}
        >
          <motion.div
            id="game-creator-dialog"
            initial={{ opacity: 0, scale: 0.96, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 15 }}
            transition={{ duration: 0.2 }}
            className="relative w-full max-w-4xl bg-[#161616] border border-neutral-800 rounded-3xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            {/* Top Banner */}
            <div className="relative bg-gradient-to-r from-neutral-900 via-[#1c1c1c] to-neutral-900 px-6 py-4 border-b border-neutral-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#00875a] to-[#34a853] flex items-center justify-center text-white shadow-lg shadow-[#00875a]/20">
                  <Wand2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-extrabold text-white tracking-tight">
                      {editingGame ? 'Edit Custom Game' : 'Sone Game Creator Studio'}
                    </h2>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#00875a]/20 text-[#34a853] border border-[#00875a]/30">
                      Vector Engine
                    </span>
                  </div>
                  <p className="text-xs text-neutral-400">
                    Design, customize, and publish your own vector arcade game in minutes
                  </p>
                </div>
              </div>

              <button
                id="game-creator-close-btn"
                onClick={closeCreateGameModal}
                className="p-2 text-neutral-400 hover:text-white rounded-xl hover:bg-neutral-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Stepper Tabs Bar */}
            <div className="flex bg-[#121212] px-4 sm:px-6 py-2 border-b border-neutral-800 gap-2 overflow-x-auto shrink-0">
              <button
                type="button"
                id="step-tab-ai"
                onClick={() => setActiveStep('ai')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap border ${
                  activeStep === 'ai'
                    ? 'bg-gradient-to-r from-purple-600/30 to-emerald-600/30 text-white border-purple-500/60 shadow-sm shadow-purple-500/20'
                    : 'text-purple-300 hover:text-white border-purple-500/20 hover:border-purple-500/40 bg-purple-950/20'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5 text-purple-400" />
                <span>Chat with AI</span>
                <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-purple-500 text-white">
                  Co-Creator
                </span>
              </button>

              <button
                type="button"
                id="step-tab-template"
                onClick={() => setActiveStep('template')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  activeStep === 'template'
                    ? 'bg-neutral-800 text-white shadow-sm border border-neutral-700'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>1. Manual Template</span>
              </button>

              <button
                type="button"
                id="step-tab-identity"
                onClick={() => setActiveStep('identity')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  activeStep === 'identity'
                    ? 'bg-neutral-800 text-white shadow-sm border border-neutral-700'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>2. Theme & Identity</span>
              </button>

              <button
                type="button"
                id="step-tab-mechanics"
                onClick={() => setActiveStep('mechanics')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  activeStep === 'mechanics'
                    ? 'bg-neutral-800 text-white shadow-sm border border-neutral-700'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>3. Sprites & Rules</span>
              </button>

              <button
                type="button"
                id="step-tab-playtest"
                onClick={() => setActiveStep('playtest')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  activeStep === 'playtest'
                    ? 'bg-[#00875a] text-white shadow-sm shadow-[#00875a]/25'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Play className="w-3.5 h-3.5" />
                <span>4. Live Playtest & Publish</span>
              </button>
            </div>

            {/* Body Content by Step */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
              {/* STEP 0: AI GAME GENERATOR */}
              {activeStep === 'ai' && (
                <AiGameGeneratorTab
                  initialPrompt={createModalInitialPrompt}
                  currentTitle={title}
                  currentEngine={engine}
                  currentDifficulty={difficulty}
                  currentGame={previewGame}
                  onGameGenerated={applyAiGeneratedGame}
                  onNavigateToPlaytest={() => setActiveStep('playtest')}
                  onNavigateToCustomize={() => setActiveStep('mechanics')}
                  onSaveAndPublish={handleSaveAndPublish}
                />
              )}

              {/* STEP 1: TEMPLATE & GENRE */}
              {activeStep === 'template' && (
                <div className="space-y-4">
                  <div
                    onClick={() => setActiveStep('ai')}
                    className="p-3.5 rounded-2xl bg-gradient-to-r from-purple-950/40 via-neutral-900 to-emerald-950/30 border border-purple-500/30 hover:border-purple-500/60 transition-all cursor-pointer flex items-center justify-between gap-3 group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-300">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs sm:text-sm font-bold text-white group-hover:text-purple-300 transition-colors flex items-center gap-1.5">
                          <span>Have an idea? Let AI create this game for you</span>
                          <ArrowRight className="w-3.5 h-3.5 text-purple-400 group-hover:translate-x-0.5 transition-transform" />
                        </h4>
                        <p className="text-[11px] text-neutral-400">
                          Type any prompt to auto-generate gameplay rules, custom vector sprites, hazards, and balance.
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-purple-300 px-2.5 py-1 rounded-lg bg-purple-950/80 border border-purple-500/40 shrink-0 flex items-center gap-1">
                      <Wand2 className="w-3 h-3" />
                      <span>Try AI Mode</span>
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-white">Choose Your Base Game Engine</h3>
                    <p className="text-xs text-neutral-400">Pick a game genre template to build upon.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {TEMPLATE_PRESETS.map(preset => {
                      const isSelected = engine === preset.engine;
                      return (
                        <div
                          key={preset.id}
                          onClick={() => applyTemplate(preset.id)}
                          className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between ${
                            isSelected
                              ? 'bg-[#00875a]/15 border-[#00875a] ring-1 ring-[#00875a]'
                              : 'bg-neutral-900/80 hover:bg-neutral-900 border-neutral-800'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-neutral-800 border border-neutral-700">
                              <GameArtworkIcon
                                customToken={preset.icon}
                                engine={preset.engine}
                                className="w-7 h-7"
                              />
                            </div>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-neutral-800 text-neutral-300 border border-neutral-700">
                              {preset.badge}
                            </span>
                          </div>
                          <div className="mt-3">
                            <h4 className="text-sm font-bold text-white">{preset.name}</h4>
                            <p className="text-xs text-neutral-400 mt-0.5">{preset.description}</p>
                          </div>
                          <div className="mt-3 pt-2 border-t border-neutral-800 flex items-center justify-between text-xs">
                            <span className="text-[11px] text-neutral-500 font-mono capitalize">
                              Engine: {preset.engine}
                            </span>
                            {isSelected && (
                              <span className="text-xs font-bold text-[#34a853] flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" /> Selected
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 2: THEME & IDENTITY */}
              {activeStep === 'identity' && (
                <div className="space-y-4 max-w-2xl">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-300 mb-1">Game Title</label>
                    <input
                      id="game-title-input"
                      type="text"
                      value={title}
                      onChange={e => setTitle(e.target.value)}
                      placeholder="e.g. Neon Cosmic Odyssey"
                      className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-700 rounded-xl text-white text-xs sm:text-sm focus:outline-none focus:border-[#00875a]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-neutral-300 mb-1">Tagline / Subtitle</label>
                      <input
                        type="text"
                        value={subtitle}
                        onChange={e => setSubtitle(e.target.value)}
                        placeholder="e.g. High-Speed Reflex Dodge"
                        className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-700 rounded-xl text-white text-xs focus:outline-none focus:border-[#00875a]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-neutral-300 mb-1">Category</label>
                      <select
                        value={category}
                        onChange={e => setCategory(e.target.value as GameCategory)}
                        className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-700 rounded-xl text-white text-xs focus:outline-none focus:border-[#00875a]"
                      >
                        {CATEGORIES.map(cat => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Color Palette Selector */}
                  <div>
                    <label className="block text-xs font-semibold text-neutral-300 mb-1.5">Game Theme Color</label>
                    <div className="flex flex-wrap gap-2">
                      {PRESET_COLORS.map(c => (
                        <button
                          key={c.name}
                          type="button"
                          onClick={() => setSelectedColor(c)}
                          className={`px-3 py-1.5 rounded-xl border flex items-center gap-2 text-xs transition-all ${
                            selectedColor.name === c.name
                              ? 'bg-neutral-800 border-white text-white shadow-md'
                              : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                          }`}
                        >
                          <span className="w-3.5 h-3.5 rounded-full" style={{ background: c.primary }} />
                          <span>{c.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block text-xs font-semibold text-neutral-300 mb-1">Description & Lore</label>
                    <textarea
                      rows={2}
                      value={description}
                      onChange={e => setDescription(e.target.value)}
                      placeholder="Short summary of what makes your game exciting..."
                      className="w-full px-3.5 py-2 bg-neutral-900 border border-neutral-700 rounded-xl text-white text-xs focus:outline-none focus:border-[#00875a]"
                    />
                  </div>

                  {/* Difficulty & Rewards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-semibold text-neutral-300 mb-1">Difficulty Level</label>
                      <select
                        value={difficulty}
                        onChange={e => setDifficulty(e.target.value as any)}
                        className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-700 rounded-xl text-white text-xs focus:outline-none focus:border-[#00875a]"
                      >
                        <option value="Easy">Easy (Casual Fun)</option>
                        <option value="Medium">Medium (Balanced)</option>
                        <option value="Hard">Hard (Competitive)</option>
                        <option value="Extreme">Extreme (Hardcore)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-neutral-300 mb-1">Play-to-Earn Reward</label>
                      <input
                        type="text"
                        value={rewardRate}
                        onChange={e => setRewardRate(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-700 rounded-xl text-white text-xs focus:outline-none focus:border-[#00875a]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: SPRITES & MECHANICS */}
              {activeStep === 'mechanics' && (
                <div className="space-y-5 max-w-2xl">
                  {/* Catcher Engine Controls */}
                  {engine === 'catcher' && (
                    <div className="space-y-4">
                      <div className="p-3 bg-neutral-900/60 rounded-xl border border-neutral-800 text-xs text-neutral-400">
                        Configure your falling-item collector sprites, reward items, and hazards.
                      </div>

                      <div className="space-y-2">
                        <label className="block text-xs font-semibold text-neutral-300">Player Craft Sprite</label>
                        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                          {PLAYER_SPRITE_OPTIONS.slice(0, 7).map(opt => {
                            const active = resolveSpriteKey(catcherPlayerSprite) === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setCatcherPlayerSprite(opt.id)}
                                title={opt.label}
                                className={`p-2 rounded-xl flex flex-col items-center gap-1 border transition-all ${
                                  active
                                    ? 'bg-[#00875a]/25 border-[#00875a] text-white scale-105'
                                    : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                                }`}
                              >
                                <GameSprite token={opt.id} className="w-7 h-7" />
                                <span className="text-[10px] font-medium truncate w-full text-center">
                                  {opt.label.split(' ').pop()}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-neutral-300 mb-1">
                          Player Speed ({catcherSpeed} / 5)
                        </label>
                        <input
                          type="range"
                          min={1}
                          max={5}
                          value={catcherSpeed}
                          onChange={e => setCatcherSpeed(Number(e.target.value))}
                          className="w-full accent-[#00875a]"
                        />
                        <div className="flex justify-between text-[10px] text-neutral-500">
                          <span>Slow</span>
                          <span>Normal</span>
                          <span>Fast</span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                          Collectible Sprites (select 1 or more)
                        </label>
                        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                          {ITEM_SPRITE_OPTIONS.map(opt => {
                            const active = catcherGoodTokens.some(t => resolveSpriteKey(t) === opt.id);
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => toggleToken(catcherGoodTokens, opt.id, setCatcherGoodTokens, 1)}
                                className={`p-2 rounded-xl flex flex-col items-center gap-1 border transition-all ${
                                  active
                                    ? 'bg-emerald-950/60 border-emerald-500 text-emerald-200'
                                    : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                                }`}
                              >
                                <GameSprite token={opt.id} className="w-6 h-6" />
                                <span className="text-[10px] truncate w-full text-center">
                                  {opt.label.split(' ').pop()}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                          Hazard Sprites (select 1 or more)
                        </label>
                        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                          {HAZARD_SPRITE_OPTIONS.slice(0, 6).map(opt => {
                            const active = catcherHazardTokens.some(t => resolveSpriteKey(t) === opt.id);
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => toggleToken(catcherHazardTokens, opt.id, setCatcherHazardTokens, 1)}
                                className={`p-2 rounded-xl flex flex-col items-center gap-1 border transition-all ${
                                  active
                                    ? 'bg-red-950/60 border-red-500 text-red-200'
                                    : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                                }`}
                              >
                                <GameSprite token={opt.id} className="w-6 h-6" />
                                <span className="text-[10px] truncate w-full text-center">
                                  {opt.label.split(' ').pop()}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Flappy Engine Controls */}
                  {engine === 'flappy' && (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-neutral-300 mb-1.5">Hero Character Sprite</label>
                        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                          {FLAPPY_HERO_TOKENS.map(tok => {
                            const active = resolveSpriteKey(flappyCharacterSprite) === tok;
                            return (
                              <button
                                key={tok}
                                type="button"
                                onClick={() => setFlappyCharacterSprite(tok)}
                                className={`p-2 rounded-xl flex flex-col items-center gap-1 border transition-all ${
                                  active
                                    ? 'bg-[#00875a]/25 border-[#00875a] text-white scale-105'
                                    : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                                }`}
                              >
                                <GameSprite token={tok} className="w-7 h-7" />
                                <span className="text-[10px] capitalize">{tok}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-neutral-300 mb-1.5">Obstacle Barrier Sprite</label>
                        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                          {FLAPPY_OBSTACLE_TOKENS.map(tok => {
                            const active = resolveSpriteKey(flappyObstacleSprite) === tok;
                            return (
                              <button
                                key={tok}
                                type="button"
                                onClick={() => setFlappyObstacleSprite(tok)}
                                className={`p-2 rounded-xl flex flex-col items-center gap-1 border transition-all ${
                                  active
                                    ? 'bg-[#00875a]/25 border-[#00875a] text-white scale-105'
                                    : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                                }`}
                              >
                                <GameSprite token={tok} className="w-7 h-7" />
                                <span className="text-[10px] capitalize">{tok}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-neutral-300 mb-1">Gravity (1 to 5)</label>
                          <input
                            type="range"
                            min={1}
                            max={5}
                            value={flappyGravity}
                            onChange={e => setFlappyGravity(Number(e.target.value))}
                            className="w-full accent-[#00875a]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-neutral-300 mb-1">Obstacle Scroll Speed</label>
                          <input
                            type="range"
                            min={1}
                            max={5}
                            value={flappySpeed}
                            onChange={e => setFlappySpeed(Number(e.target.value))}
                            className="w-full accent-[#00875a]"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Whack Engine Controls */}
                  {engine === 'whack' && (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-neutral-300 mb-1.5">Target Sprite to Smash</label>
                        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                          {TARGET_SPRITE_OPTIONS.map(opt => {
                            const active = resolveSpriteKey(whackTargetSprite) === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setWhackTargetSprite(opt.id)}
                                className={`p-2 rounded-xl flex flex-col items-center gap-1 border transition-all ${
                                  active
                                    ? 'bg-[#00875a]/25 border-[#00875a] text-white scale-105'
                                    : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                                }`}
                              >
                                <GameSprite token={opt.id} className="w-7 h-7" />
                                <span className="text-[10px] capitalize truncate w-full text-center">{opt.id}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-neutral-300 mb-1.5">Decoy / Hazard Sprite</label>
                        <div className="grid grid-cols-4 gap-2 max-w-sm">
                          {WHACK_DECOY_TOKENS.map(tok => {
                            const active = resolveSpriteKey(whackDecoySprite) === tok;
                            return (
                              <button
                                key={tok}
                                type="button"
                                onClick={() => setWhackDecoySprite(tok)}
                                className={`p-2 rounded-xl flex flex-col items-center gap-1 border transition-all ${
                                  active
                                    ? 'bg-red-950/60 border-red-500 text-red-200 scale-105'
                                    : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                                }`}
                              >
                                <GameSprite token={tok} className="w-7 h-7" />
                                <span className="text-[10px] capitalize">{tok}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-neutral-300 mb-1">Grid Size</label>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setWhackGridSize(3)}
                              className={`flex-1 py-2 rounded-xl text-xs font-semibold border ${
                                whackGridSize === 3
                                  ? 'bg-[#00875a] border-[#00875a] text-white'
                                  : 'bg-neutral-900 border-neutral-800 text-neutral-300'
                              }`}
                            >
                              3x3 Grid (9 Holes)
                            </button>
                            <button
                              type="button"
                              onClick={() => setWhackGridSize(4)}
                              className={`flex-1 py-2 rounded-xl text-xs font-semibold border ${
                                whackGridSize === 4
                                  ? 'bg-[#00875a] border-[#00875a] text-white'
                                  : 'bg-neutral-900 border-neutral-800 text-neutral-300'
                              }`}
                            >
                              4x4 Grid (16 Holes)
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-neutral-300 mb-1">Round Timer (Seconds)</label>
                          <select
                            value={whackRoundSeconds}
                            onChange={e => setWhackRoundSeconds(Number(e.target.value))}
                            className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-700 rounded-xl text-white text-xs"
                          >
                            <option value={30}>30 Seconds (Blitz)</option>
                            <option value={45}>45 Seconds (Standard)</option>
                            <option value={60}>60 Seconds (Endurance)</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Trivia Engine Controls */}
                  {engine === 'trivia' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white">Questions List ({triviaQuestions.length})</span>
                        <button
                          type="button"
                          onClick={() =>
                            setTriviaQuestions(prev => [
                              ...prev,
                              {
                                id: String(Date.now()),
                                question: 'New custom trivia question?',
                                options: ['Option A', 'Option B', 'Option C', 'Option D'],
                                correctIndex: 0,
                                explanation: 'Explanation why this is correct.',
                              },
                            ])
                          }
                          className="px-2.5 py-1 rounded-lg bg-[#00875a] text-white text-xs font-semibold flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Question</span>
                        </button>
                      </div>

                      {triviaQuestions.map((q, qIdx) => (
                        <div key={q.id} className="p-3 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono text-amber-400 font-bold">Question #{qIdx + 1}</span>
                            {triviaQuestions.length > 1 && (
                              <button
                                type="button"
                                onClick={() => setTriviaQuestions(prev => prev.filter((_, i) => i !== qIdx))}
                                className="text-red-400 hover:text-red-300 p-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <input
                            type="text"
                            value={q.question}
                            onChange={e => {
                              const val = e.target.value;
                              setTriviaQuestions(prev =>
                                prev.map((item, i) => (i === qIdx ? { ...item, question: val } : item))
                              );
                            }}
                            className="w-full px-3 py-1.5 bg-neutral-950 border border-neutral-800 rounded-lg text-xs text-white"
                          />
                          <div className="grid grid-cols-2 gap-2 pt-1">
                            {q.options.map((opt, optIdx) => (
                              <div key={optIdx} className="flex items-center gap-1.5">
                                <input
                                  type="radio"
                                  name={`correct-${q.id}`}
                                  checked={q.correctIndex === optIdx}
                                  onChange={() => {
                                    setTriviaQuestions(prev =>
                                      prev.map((item, i) => (i === qIdx ? { ...item, correctIndex: optIdx } : item))
                                    );
                                  }}
                                  className="accent-[#00875a]"
                                />
                                <input
                                  type="text"
                                  value={opt}
                                  onChange={e => {
                                    const val = e.target.value;
                                    setTriviaQuestions(prev =>
                                      prev.map((item, i) => {
                                        if (i !== qIdx) return item;
                                        const newOpts = [...item.options] as [string, string, string, string];
                                        newOpts[optIdx] = val;
                                        return { ...item, options: newOpts };
                                      })
                                    );
                                  }}
                                  className="flex-1 px-2 py-1 bg-neutral-950 border border-neutral-800 rounded text-[11px] text-white"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Memory Engine Controls */}
                  {engine === 'memory' && (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-white mb-1.5">Deck Presets</label>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {MEMORY_DECK_PRESETS.map(deck => (
                            <button
                              key={deck.id}
                              type="button"
                              onClick={() => {
                                setMemoryTokens(deck.cards);
                                setMemoryBackToken(deck.back);
                              }}
                              className="p-3 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-left space-y-2 transition-colors"
                            >
                              <div className="text-xs font-bold text-white">{deck.label}</div>
                              <div className="flex items-center gap-1">
                                {deck.cards.slice(0, 5).map(tok => (
                                  <GameSprite key={tok} token={tok} className="w-5 h-5" />
                                ))}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="p-4 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-2.5">
                        <label className="block text-xs font-bold text-white">
                          Card Pair Sprites ({memoryTokens.length} selected — choose 4 to 8)
                        </label>
                        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                          {MEMORY_ALL_TOKENS.map(tok => {
                            const active = memoryTokens.some(t => resolveSpriteKey(t) === tok);
                            return (
                              <button
                                key={tok}
                                type="button"
                                onClick={() => {
                                  if (!active && memoryTokens.length >= 8) return;
                                  toggleToken(memoryTokens, tok, setMemoryTokens, 4);
                                }}
                                className={`p-2 rounded-xl flex flex-col items-center gap-1 border transition-all ${
                                  active
                                    ? 'bg-emerald-950/60 border-emerald-500 text-emerald-200'
                                    : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                                }`}
                              >
                                <GameSprite token={tok} className="w-6 h-6" />
                                <span className="text-[10px] capitalize">{tok}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* STEP 4: LIVE PLAYTEST & PUBLISH */}
              {activeStep === 'playtest' && (
                <div className="space-y-4">
                  <div className="p-3 rounded-2xl bg-gradient-to-r from-emerald-950/40 via-neutral-900 to-amber-950/30 border border-[#00875a]/30 flex items-center justify-between gap-3">
                    <div>
                      <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                        <span>Live Playtest Sandbox</span>
                      </h4>
                      <p className="text-[11px] text-neutral-400">
                        Test the mechanics directly below! Adjust rules if needed before sharing with the community.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-neutral-200 flex items-center gap-1.5 transition-colors shrink-0"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>{copiedCode ? 'Link Copied!' : `Code: ${shareCode}`}</span>
                    </button>
                  </div>

                  <div className="border border-neutral-800 rounded-3xl overflow-hidden shadow-2xl">
                    <CustomGamePlayer game={previewGame} previewMode={true} />
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Footer Actions */}
            <div className="p-4 sm:p-5 bg-neutral-900 border-t border-neutral-800 flex items-center justify-between shrink-0">
              <div>
                {activeStep !== 'ai' && activeStep !== 'template' ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (activeStep === 'playtest') setActiveStep('mechanics');
                      else if (activeStep === 'mechanics') setActiveStep('identity');
                      else if (activeStep === 'identity') setActiveStep('template');
                    }}
                    className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white text-xs font-semibold transition-colors flex items-center gap-1.5"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Previous Step</span>
                  </button>
                ) : activeStep === 'template' ? (
                  <button
                    type="button"
                    onClick={() => setActiveStep('ai')}
                    className="px-4 py-2 rounded-xl bg-purple-950/60 hover:bg-purple-900/60 border border-purple-500/40 text-purple-300 hover:text-white text-xs font-semibold transition-colors flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Switch to AI Creator</span>
                  </button>
                ) : (
                  <div className="text-[11px] text-neutral-500 font-mono">
                    Creator: <span className="text-neutral-300 font-semibold">{profile.gamerTag}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                {activeStep === 'ai' ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveStep('template')}
                      className="px-4 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white text-xs font-semibold transition-colors flex items-center gap-1.5"
                    >
                      <span>Manual Blueprint</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveStep('playtest')}
                      className="px-5 py-2.5 rounded-xl bg-[#00875a] hover:bg-[#00875a]/90 text-white text-xs font-bold transition-all shadow-md shadow-[#00875a]/25 flex items-center gap-1.5"
                    >
                      <span>Playtest & Publish</span>
                      <Play className="w-4 h-4 fill-current" />
                    </button>
                  </div>
                ) : activeStep !== 'playtest' ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (activeStep === 'template') setActiveStep('identity');
                      else if (activeStep === 'identity') setActiveStep('mechanics');
                      else if (activeStep === 'mechanics') setActiveStep('playtest');
                    }}
                    className="px-5 py-2.5 rounded-xl bg-[#00875a] hover:bg-[#00875a]/90 text-white text-xs font-bold transition-all shadow-md shadow-[#00875a]/25 flex items-center gap-1.5"
                  >
                    <span>Next Step</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    id="publish-custom-game-btn"
                    type="button"
                    onClick={handleSaveAndPublish}
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#00875a] to-[#34a853] hover:opacity-95 text-white text-xs sm:text-sm font-black transition-all shadow-lg shadow-[#00875a]/30 flex items-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{editingGame ? 'Save Changes & Play' : 'Publish to Arcade & Play Now!'}</span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
