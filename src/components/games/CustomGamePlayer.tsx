import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import {
  Trophy,
  RotateCcw,
  Heart,
  Volume2,
  VolumeX,
  Play,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Coins,
  Banknote,
  Clock,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { GameItem } from '../../types';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { GameArtworkIcon, resolveSpriteKey } from './GameSprites';
import { createGameStage, makeTextTexture, BurstSystem } from './three/threeUtils';
import { createCoin3D, createStarfighter3D } from './three/models3D';

interface CustomGamePlayerProps {
  game: GameItem;
  previewMode?: boolean;
  onPreviewScore?: (score: number) => void;
}

const TOKEN_COLORS: Record<string, { bg: string; border: string; fg: string; label: string }> = {
  cart: { bg: '#064e3b', border: '#34d399', fg: '#ecfdf5', label: 'CART' },
  gem: { bg: '#4c1d95', border: '#c084fc', fg: '#f3e8ff', label: 'GEM' },
  star: { bg: '#78350f', border: '#fbbf24', fg: '#fef3c7', label: 'STAR' },
  coin: { bg: '#713f12', border: '#facc15', fg: '#fef9c3', label: 'COIN' },
  bomb: { bg: '#450a0a', border: '#f43f5e', fg: '#ffe4e6', label: 'BOMB' },
  rocket: { bg: '#0c4a6e', border: '#38bdf8', fg: '#e0f2fe', label: 'JET' },
  bolt: { bg: '#78350f', border: '#f59e0b', fg: '#fef3c7', label: 'BOLT' },
  alien: { bg: '#14532d', border: '#4ade80', fg: '#dcfce7', label: 'UFO' },
  fox: { bg: '#7c2d12', border: '#fb923c', fg: '#ffedd5', label: 'FOX' },
  panda: { bg: '#1e293b', border: '#e2e8f0', fg: '#ffffff', label: 'PND' },
  lion: { bg: '#713f12', border: '#facc15', fg: '#fef9c3', label: 'LION' },
  frog: { bg: '#14532d', border: '#22c55e', fg: '#dcfce7', label: 'FROG' },
  unicorn: { bg: '#4a044e', border: '#e879f9', fg: '#fae8ff', label: 'UNI' },
  tiger: { bg: '#7c2d12', border: '#f97316', fg: '#ffedd5', label: 'TGR' },
};

function getTokenLabel(raw: string): { bg: string; border: string; fg: string; label: string } {
  const key = resolveSpriteKey(raw);
  if (TOKEN_COLORS[key]) return TOKEN_COLORS[key];
  const ascii = key.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4) || 'ITEM';
  return { bg: '#1e293b', border: '#38bdf8', fg: '#f8fafc', label: ascii };
}

export const CustomGamePlayer: React.FC<CustomGamePlayerProps> = ({
  game,
  previewMode = false,
  onPreviewScore,
}) => {
  const { recordScore, soundEnabled, toggleSound } = useGame();

  const config = game.customConfig || {
    engine: 'catcher' as const,
    creatorTag: 'Creator',
    createdDate: 'Recently',
    difficulty: 'Medium' as const,
    shareCode: 'SONE-GAME',
    soundTheme: 'arcade' as const,
  };

  const [gameState, setGameState] = useState<'idle' | 'playing' | 'paused' | 'gameover' | 'completed'>('idle');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [combo, setCombo] = useState(1);
  const [lives, setLives] = useState(3);
  const [floatingTexts, setFloatingTexts] = useState<
    { id: number; text: string; color: string; x: number; y: number }[]
  >([]);
  const [lastReward, setLastReward] = useState<{ cash: number; coins: number; isNewHigh: boolean } | null>(null);

  const stage3DRef = useRef<HTMLDivElement>(null);
  const trivia3DRef = useRef<HTMLDivElement>(null);
  const burstsRef = useRef<BurstSystem | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const scoreRef = useRef(0);
  scoreRef.current = score;
  const comboRef = useRef(1);
  comboRef.current = combo;
  const highScoreRef = useRef(0);
  highScoreRef.current = highScore;

  const addFloatingText = useCallback((text: string, color: string, x: number, y: number) => {
    const id = Date.now() + Math.random();
    setFloatingTexts((prev) => [...prev.slice(-6), { id, text, color, x, y }]);
    setTimeout(() => {
      setFloatingTexts((prev) => prev.filter((t) => t.id !== id));
    }, 900);
  }, []);

  const handleGameOver = useCallback(
    (finalScore: number) => {
      setGameState('gameover');
      if (finalScore > highScoreRef.current) {
        setHighScore(finalScore);
      }
      soundManager.playGameOver();

      if (!previewMode) {
        const reward = recordScore(game.id, finalScore);
        setLastReward({
          cash: reward.cashEarned,
          coins: reward.coinsEarned,
          isNewHigh: reward.isNewHigh,
        });
        if (reward.isNewHigh) {
          confetti({ particleCount: 60, spread: 70, origin: { y: 0.6 } });
        }
      } else if (onPreviewScore) {
        onPreviewScore(finalScore);
      }
    },
    [game.id, previewMode, onPreviewScore, recordScore]
  );

  // ==========================================
  // ENGINE 1: CATCHER (Sky Catch / Gem Drop)
  // ==========================================
  const catcherConfig = config.catcherConfig || {
    playerEmoji: 'cart',
    playerSpeed: 3,
    goodItems: [
      { emoji: 'gem', points: 20, label: 'Gem' },
      { emoji: 'star', points: 50, label: 'Star' },
      { emoji: 'coin', points: 10, label: 'Coin' },
    ],
    hazardItems: [{ emoji: 'bomb', penalty: 1, label: 'Bomb' }],
    fallingSpeed: 3,
    spawnInterval: 850,
    initialLives: 3,
    backgroundStyle: 'space' as const,
  };

  const [catcherPlayerX, setCatcherPlayerX] = useState(50);
  const [catcherItems, setCatcherItems] = useState<
    { id: number; emoji: string; x: number; y: number; isHazard: boolean; points: number }[]
  >([]);
  const catcherPlayerXRef = useRef(50);
  catcherPlayerXRef.current = catcherPlayerX;
  const catcherItemsRef = useRef(catcherItems);
  catcherItemsRef.current = catcherItems;

  const startCatcherGame = () => {
    setLastReward(null);
    setScore(0);
    scoreRef.current = 0;
    setCombo(1);
    comboRef.current = 1;
    setLives(catcherConfig.initialLives || 3);
    setCatcherItems([]);
    setCatcherPlayerX(50);
    setGameState('playing');
    soundManager.playStart();
  };

  useEffect(() => {
    if (config.engine === 'catcher' && gameState === 'playing' && lives <= 0) {
      handleGameOver(scoreRef.current);
    }
  }, [config.engine, gameState, lives, handleGameOver]);

  useEffect(() => {
    if (config.engine !== 'catcher' || gameState !== 'playing') return;

    let lastSpawn = Date.now();
    let isMounted = true;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        setCatcherPlayerX((prev) => Math.max(8, prev - catcherConfig.playerSpeed * 2.5));
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        setCatcherPlayerX((prev) => Math.min(92, prev + catcherConfig.playerSpeed * 2.5));
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    const loop = () => {
      if (!isMounted) return;
      const now = Date.now();
      const currentScore = scoreRef.current;

      if (now - lastSpawn > Math.max(450, catcherConfig.spawnInterval - Math.floor(currentScore / 150) * 40)) {
        lastSpawn = now;
        const isHazard = Math.random() < 0.28 && catcherConfig.hazardItems.length > 0;
        let spriteToken = 'star';
        let points = 20;

        if (isHazard) {
          const h = catcherConfig.hazardItems[Math.floor(Math.random() * catcherConfig.hazardItems.length)];
          spriteToken = h.emoji;
          points = h.penalty;
        } else if (catcherConfig.goodItems.length > 0) {
          const g = catcherConfig.goodItems[Math.floor(Math.random() * catcherConfig.goodItems.length)];
          spriteToken = g.emoji;
          points = g.points;
        }

        setCatcherItems((prev) => [
          ...prev,
          { id: now + Math.random(), emoji: spriteToken, x: Math.random() * 84 + 8, y: 0, isHazard, points },
        ]);
      }

      setCatcherItems((prevItems) => {
        const nextItems: typeof prevItems = [];
        const speed = catcherConfig.fallingSpeed * 0.4 + Math.min(2.5, currentScore / 600);

        for (const item of prevItems) {
          const nextY = item.y + speed;
          if (nextY >= 82 && nextY <= 93 && Math.abs(item.x - catcherPlayerXRef.current) < 14) {
            const worldX = ((item.x - 50) / 50) * 3.6;
            if (item.isHazard) {
              soundManager.playHit();
              addFloatingText(`-${item.points} LIFE!`, '#ef4444', item.x, 82);
              burstsRef.current?.emit(new THREE.Vector3(worldX, -2.0, 0), 0xef4444, 18, 4);
              setLives((l) => Math.max(0, l - 1));
              setCombo(1);
              comboRef.current = 1;
            } else {
              soundManager.playScore();
              const activeCombo = comboRef.current;
              const earned = item.points * activeCombo;
              scoreRef.current += earned;
              setScore(scoreRef.current);
              const nextCombo = Math.min(5, activeCombo + 1);
              comboRef.current = nextCombo;
              setCombo(nextCombo);
              addFloatingText(`+${earned} ${activeCombo > 1 ? `(${activeCombo}x)` : ''}`, '#34d399', item.x, 82);
              burstsRef.current?.emit(new THREE.Vector3(worldX, -2.0, 0), 0x34d399, 16, 4);
            }
            continue;
          }
          if (nextY > 102) continue;
          nextItems.push({ ...item, y: nextY });
        }
        return nextItems;
      });

      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);
    return () => {
      isMounted = false;
      window.removeEventListener('keydown', handleKeyDown);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [config.engine, gameState, catcherConfig, addFloatingText]);

  // ==========================================
  // ENGINE 2: FLAPPY SKY DODGER
  // ==========================================
  const flappyConfig = config.flappyConfig || {
    characterEmoji: 'rocket',
    gravity: 3,
    jumpStrength: 3,
    obstacleEmoji: 'bolt',
    gapSize: 140,
    gameSpeed: 3,
    backgroundStyle: 'space' as const,
  };

  const [flappyY, setFlappyY] = useState(50);
  const [flappyVelocity, setFlappyVelocity] = useState(0);
  const [flappyObstacles, setFlappyObstacles] = useState<
    { id: number; x: number; topHeight: number; passed: boolean }[]
  >([]);
  const [flappyCrashed, setFlappyCrashed] = useState(false);

  const flappyYRef = useRef(45);
  const flappyVelocityRef = useRef(0);
  const flappyObstaclesRef = useRef(flappyObstacles);
  flappyObstaclesRef.current = flappyObstacles;

  const startFlappyGame = useCallback(() => {
    setLastReward(null);
    setScore(0);
    scoreRef.current = 0;
    flappyYRef.current = 45;
    flappyVelocityRef.current = 0;
    setFlappyY(45);
    setFlappyVelocity(0);
    setFlappyObstacles([]);
    setFlappyCrashed(false);
    setGameState('playing');
    soundManager.playStart();
  }, []);

  const handleFlap = useCallback(() => {
    if (gameState === 'playing') {
      soundManager.playJump();
      const boost = -(flappyConfig.jumpStrength * 1.5 + 2.5);
      flappyVelocityRef.current = boost;
      setFlappyVelocity(boost);
      burstsRef.current?.emit(new THREE.Vector3(-2.3, ((50 - flappyYRef.current) / 50) * 2.6, 0), 0x38bdf8, 8, 2.5);
    } else if (gameState === 'idle' || gameState === 'gameover') {
      startFlappyGame();
    }
  }, [gameState, flappyConfig.jumpStrength, startFlappyGame]);

  useEffect(() => {
    if (config.engine === 'flappy' && gameState === 'playing' && flappyCrashed) {
      handleGameOver(scoreRef.current);
    }
  }, [config.engine, gameState, flappyCrashed, handleGameOver]);

  useEffect(() => {
    if (config.engine !== 'flappy' || gameState !== 'playing' || flappyCrashed) return;

    let isMounted = true;
    let lastObsSpawn = Date.now();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp') {
        e.preventDefault();
        handleFlap();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    const loop = () => {
      if (!isMounted) return;
      const nextY = flappyYRef.current + flappyVelocityRef.current * 0.38;
      flappyVelocityRef.current += flappyConfig.gravity * 0.16;

      if (nextY >= 94 || nextY <= 4) {
        flappyYRef.current = Math.max(4, Math.min(94, nextY));
        setFlappyY(flappyYRef.current);
        setFlappyVelocity(flappyVelocityRef.current);
        setFlappyCrashed(true);
        return;
      }

      flappyYRef.current = nextY;
      setFlappyY(nextY);
      setFlappyVelocity(flappyVelocityRef.current);

      const now = Date.now();
      if (now - lastObsSpawn > 1800 - flappyConfig.gameSpeed * 120) {
        lastObsSpawn = now;
        setFlappyObstacles((prev) => [
          ...prev,
          { id: now, x: 105, topHeight: Math.floor(Math.random() * 40) + 15, passed: false },
        ]);
      }

      let hitObstacle = false;
      setFlappyObstacles((prevObs) => {
        const nextObs: typeof prevObs = [];
        const speed = flappyConfig.gameSpeed * 0.45;
        const gapPct = (flappyConfig.gapSize / 400) * 100;

        for (const obs of prevObs) {
          const nextX = obs.x - speed;
          if (nextX <= 28 && nextX >= 18) {
            const bottomStart = obs.topHeight + gapPct;
            if (flappyYRef.current < obs.topHeight || flappyYRef.current > bottomStart) {
              hitObstacle = true;
            }
          }

          let passed = obs.passed;
          if (!passed && nextX < 20) {
            soundManager.playScore();
            scoreRef.current += 10;
            setScore(scoreRef.current);
            addFloatingText('+10', '#34d399', 30, flappyYRef.current);
            burstsRef.current?.emit(new THREE.Vector3(-2.1, ((50 - flappyYRef.current) / 50) * 2.6, 0), 0x34d399, 12, 3.5);
            passed = true;
          }

          if (nextX > -25) nextObs.push({ ...obs, x: nextX, passed });
        }
        return nextObs;
      });

      if (hitObstacle) {
        setFlappyCrashed(true);
        return;
      }

      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);
    return () => {
      isMounted = false;
      window.removeEventListener('keydown', handleKeyDown);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [config.engine, gameState, flappyCrashed, flappyConfig, handleFlap, addFloatingText]);

  // ==========================================
  // ENGINE 3: WHACK-A-TARGET
  // ==========================================
  const whackConfig = config.whackConfig || {
    gridSize: 3 as const,
    targetEmoji: 'alien',
    decoyEmoji: 'bomb',
    roundSeconds: 45,
    popDurationMs: 900,
  };

  const totalHoles = whackConfig.gridSize * whackConfig.gridSize;
  const [activeHoles, setActiveHoles] = useState<{ [index: number]: { emoji: string; isDecoy: boolean; key: number } }>(
    {}
  );
  const [whackTimeRemaining, setWhackTimeRemaining] = useState(whackConfig.roundSeconds);
  const activeHolesRef = useRef(activeHoles);
  activeHolesRef.current = activeHoles;

  const startWhackGame = () => {
    setLastReward(null);
    setScore(0);
    scoreRef.current = 0;
    setCombo(1);
    comboRef.current = 1;
    setActiveHoles({});
    setWhackTimeRemaining(whackConfig.roundSeconds);
    setGameState('playing');
    soundManager.playStart();
  };

  useEffect(() => {
    if (config.engine === 'whack' && gameState === 'playing' && whackTimeRemaining <= 0) {
      handleGameOver(scoreRef.current);
    }
  }, [config.engine, gameState, whackTimeRemaining, handleGameOver]);

  useEffect(() => {
    if (config.engine !== 'whack' || gameState !== 'playing') return;

    const timerInterval = setInterval(() => {
      setWhackTimeRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    const popInterval = setInterval(() => {
      const randomHole = Math.floor(Math.random() * totalHoles);
      const isDecoy = Math.random() < 0.22 && !!whackConfig.decoyEmoji;
      const token = isDecoy ? whackConfig.decoyEmoji || 'bomb' : whackConfig.targetEmoji;

      setActiveHoles((prev) => ({
        ...prev,
        [randomHole]: { emoji: token, isDecoy, key: Date.now() },
      }));

      setTimeout(() => {
        setActiveHoles((prev) => {
          const next = { ...prev };
          delete next[randomHole];
          return next;
        });
      }, whackConfig.popDurationMs);
    }, Math.max(500, whackConfig.popDurationMs * 0.7));

    return () => {
      clearInterval(timerInterval);
      clearInterval(popInterval);
    };
  }, [config.engine, gameState, whackConfig, totalHoles]);

  const handleWhackHole = useCallback(
    (index: number) => {
      if (gameState !== 'playing') return;
      const hole = activeHolesRef.current[index];
      if (!hole) return;

      setActiveHoles((prev) => {
        const next = { ...prev };
        delete next[index];
        return next;
      });

      const cols = whackConfig.gridSize;
      const r = Math.floor(index / cols);
      const c = index % cols;
      const wx = (c - (cols - 1) / 2) * 1.65;
      const wz = (r - (cols - 1) / 2) * 1.65;

      if (hole.isDecoy) {
        soundManager.playHit();
        scoreRef.current = Math.max(0, scoreRef.current - 30);
        setScore(scoreRef.current);
        setCombo(1);
        comboRef.current = 1;
        addFloatingText('-30 BOMB!', '#ef4444', 50, 50);
        burstsRef.current?.emit(new THREE.Vector3(wx, 0.5, wz), 0xef4444, 18, 4);
      } else {
        soundManager.playScore();
        const activeCombo = comboRef.current;
        const earned = 15 * activeCombo;
        scoreRef.current += earned;
        setScore(scoreRef.current);
        const nextCombo = Math.min(6, activeCombo + 1);
        comboRef.current = nextCombo;
        setCombo(nextCombo);
        addFloatingText(`+${earned} ${activeCombo > 1 ? `(${activeCombo}x)` : ''}`, '#34d399', 50, 50);
        burstsRef.current?.emit(new THREE.Vector3(wx, 0.5, wz), 0x34d399, 18, 4);
      }
    },
    [gameState, whackConfig.gridSize, addFloatingText]
  );
  const handleWhackHoleRef = useRef(handleWhackHole);
  handleWhackHoleRef.current = handleWhackHole;

  // ==========================================
  // ENGINE 4: TRIVIA QUIZ
  // ==========================================
  const triviaConfig = config.triviaConfig || {
    secondsPerQuestion: 15,
    questions: [
      {
        id: 'q1',
        question: 'Which game features the phrase "The cake is a lie"?',
        options: ['Portal', 'Half-Life 2', 'BioShock', 'Fallout 3'],
        correctIndex: 0,
        explanation: 'Written in hidden dens across Aperture Science by Doug Rattmann in Portal (2007).',
      },
      {
        id: 'q2',
        question: 'What is the highest achievable rank in Sone Plays Gamer Pass?',
        options: ['Legendary Champion', 'Diamond Master', 'Grand Apex', 'Gold Sovereign'],
        correctIndex: 0,
        explanation: 'Reach Level 50 to earn the Legendary Champion status and max cash bonuses.',
      },
    ],
  };

  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizTimeRemaining, setQuizTimeRemaining] = useState(triviaConfig.secondsPerQuestion);
  const [showExplanation, setShowExplanation] = useState(false);

  const startTriviaGame = () => {
    setLastReward(null);
    setScore(0);
    scoreRef.current = 0;
    setCurrentQIndex(0);
    setSelectedOption(null);
    setShowExplanation(false);
    setQuizTimeRemaining(triviaConfig.secondsPerQuestion);
    setGameState('playing');
    soundManager.playStart();
  };

  const handleSelectOption = useCallback(
    (idx: number) => {
      if (showExplanation) return;
      setSelectedOption(idx);
      setShowExplanation(true);

      const q = triviaConfig.questions[currentQIndex];
      if (!q) return;

      const isCorrect = idx === q.correctIndex;
      if (isCorrect) {
        soundManager.playScore();
        const earned = 100 + quizTimeRemaining * 10;
        scoreRef.current += earned;
        setScore(scoreRef.current);
        addFloatingText(`+${earned} pts!`, '#34d399', 50, 40);
        burstsRef.current?.emit(new THREE.Vector3(0, 0.8, 0), 0x34d399, 20, 4);
      } else {
        soundManager.playHit();
        addFloatingText('Missed!', '#ef4444', 50, 40);
        burstsRef.current?.emit(new THREE.Vector3(0, 0.8, 0), 0xef4444, 14, 3);
      }
    },
    [showExplanation, triviaConfig.questions, currentQIndex, quizTimeRemaining, addFloatingText]
  );

  useEffect(() => {
    if (config.engine === 'trivia' && gameState === 'playing' && !showExplanation && quizTimeRemaining <= 0) {
      handleSelectOption(-1);
    }
  }, [config.engine, gameState, showExplanation, quizTimeRemaining, handleSelectOption]);

  useEffect(() => {
    if (config.engine !== 'trivia' || gameState !== 'playing' || showExplanation) return;
    const timer = setInterval(() => {
      setQuizTimeRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [config.engine, gameState, showExplanation, currentQIndex]);

  const handleNextQuestion = () => {
    if (currentQIndex + 1 < triviaConfig.questions.length) {
      setCurrentQIndex((prev) => prev + 1);
      setSelectedOption(null);
      setShowExplanation(false);
      setQuizTimeRemaining(triviaConfig.secondsPerQuestion);
    } else {
      handleGameOver(scoreRef.current);
    }
  };

  // ==========================================
  // ENGINE 5: MEMORY MATCH
  // ==========================================
  const memoryConfig = config.memoryConfig || {
    cardPairs: ['fox', 'panda', 'lion', 'frog', 'unicorn', 'tiger'],
    cardBackEmoji: 'cardback',
    gridCols: 3 as const,
  };

  interface MemoryCard {
    id: number;
    emoji: string;
    isFlipped: boolean;
    isMatched: boolean;
  }

  const [memoryCards, setMemoryCards] = useState<MemoryCard[]>([]);
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [memoryMoves, setMemoryMoves] = useState(0);
  const memoryCardsRef = useRef(memoryCards);
  memoryCardsRef.current = memoryCards;
  const flippedIndicesRef = useRef(flippedIndices);
  flippedIndicesRef.current = flippedIndices;

  const startMemoryGame = () => {
    setLastReward(null);
    const rawPairs = [...memoryConfig.cardPairs, ...memoryConfig.cardPairs];
    const shuffled = rawPairs
      .sort(() => Math.random() - 0.5)
      .map((token, id) => ({ id, emoji: token, isFlipped: false, isMatched: false }));

    setMemoryCards(shuffled);
    setFlippedIndices([]);
    setMemoryMoves(0);
    setScore(0);
    scoreRef.current = 0;
    setGameState('playing');
    soundManager.playStart();
  };

  useEffect(() => {
    if (
      config.engine === 'memory' &&
      gameState === 'playing' &&
      memoryCards.length > 0 &&
      memoryCards.every((c) => c.isMatched)
    ) {
      const timer = setTimeout(() => {
        handleGameOver(scoreRef.current + 100);
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [config.engine, gameState, memoryCards, handleGameOver]);

  const handleFlipCard = useCallback(
    (index: number) => {
      if (gameState !== 'playing' || flippedIndicesRef.current.length >= 2) return;
      const curCards = memoryCardsRef.current;
      const card = curCards[index];
      if (!card || card.isFlipped || card.isMatched) return;

      soundManager.playClick();
      const newFlipped = [...flippedIndicesRef.current, index];
      setFlippedIndices(newFlipped);
      setMemoryCards((prev) => prev.map((c, i) => (i === index ? { ...c, isFlipped: true } : c)));

      if (newFlipped.length === 2) {
        setMemoryMoves((m) => m + 1);
        const [firstIdx, secondIdx] = newFlipped;
        const firstCard = curCards[firstIdx];
        const secondCard = card;

        if (resolveSpriteKey(firstCard.emoji) === resolveSpriteKey(secondCard.emoji)) {
          soundManager.playScore();
          scoreRef.current += 50;
          setScore(scoreRef.current);
          addFloatingText('+50 MATCH!', '#34d399', 50, 50);
          burstsRef.current?.emit(new THREE.Vector3(0, 0.5, 0), 0x34d399, 20, 4);
          setTimeout(() => {
            setMemoryCards((prev) =>
              prev.map((c, i) => (i === firstIdx || i === secondIdx ? { ...c, isMatched: true } : c))
            );
            setFlippedIndices([]);
          }, 450);
        } else {
          setTimeout(() => {
            setMemoryCards((prev) =>
              prev.map((c, i) => (i === firstIdx || i === secondIdx ? { ...c, isFlipped: false } : c))
            );
            setFlippedIndices([]);
          }, 750);
        }
      }
    },
    [gameState, addFloatingText]
  );
  const handleFlipCardRef = useRef(handleFlipCard);
  handleFlipCardRef.current = handleFlipCard;

  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;
  const handleFlapRef = useRef(handleFlap);
  handleFlapRef.current = handleFlap;

  // ==========================================
  // UNIFIED 3D THREE.JS RENDERER FOR CUSTOM ENGINES
  // ==========================================
  useEffect(() => {
    const targetEl = config.engine === 'trivia' ? trivia3DRef.current : stage3DRef.current;
    if (!targetEl) return;

    const camPos: [number, number, number] =
      config.engine === 'whack'
        ? [0, 5.8, 4.4]
        : config.engine === 'memory'
        ? [0, 7.2, 4.2]
        : config.engine === 'trivia'
        ? [0, 1.5, 4.6]
        : [0, 0.4, 7.2];

    const stage = createGameStage(targetEl, {
      background: config.engine === 'flappy' ? 0x061f2e : config.engine === 'whack' ? 0x200712 : 0x0c0820,
      fogDensity: 0.025,
      cameraPos: camPos,
      fov: 44,
      orbitControls: false,
    });

    const bursts = new BurstSystem(stage.scene);
    burstsRef.current = bursts;
    const texCache = new Map<string, THREE.CanvasTexture>();
    const getTokenTex = (token: string, bgOverride?: string) => {
      const meta = getTokenLabel(token);
      const k = `${meta.label}-${bgOverride || meta.bg}`;
      if (!texCache.has(k)) {
        texCache.set(
          k,
          makeTextTexture(meta.label, {
            size: 160,
            bg: bgOverride || meta.bg,
            border: meta.border,
            fg: meta.fg,
            fontSize: 44,
          })
        );
      }
      return texCache.get(k)!;
    };

    // ENGINE-SPECIFIC SCENE GRAPH
    // A. Catcher
    const playerCart = new THREE.Group();
    const fallingMeshes: THREE.Mesh[] = [];
    if (config.engine === 'catcher') {
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(9, 0.25, 3),
        new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.5 })
      );
      floor.position.set(0, -2.55, 0);
      stage.scene.add(floor);

      const cartBar = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.24, 0.7),
        new THREE.MeshStandardMaterial({ color: 0x00875a, emissive: 0x059669, emissiveIntensity: 0.55, roughness: 0.3 })
      );
      const badge = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.7, 0.35),
        new THREE.MeshStandardMaterial({ map: getTokenTex(catcherConfig.playerEmoji), roughness: 0.3 })
      );
      badge.position.y = 0.48;
      playerCart.add(cartBar, badge);
      playerCart.position.set(0, -2.2, 0);
      stage.scene.add(playerCart);

      for (let i = 0; i < 20; i++) {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(0.62, 0.62, 0.35),
          new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
        );
        m.visible = false;
        fallingMeshes.push(m);
        stage.scene.add(m);
      }
    }

    // B. Flappy
    const flappyHero = new THREE.Group();
    const pipePool: Array<{ top: THREE.Mesh; bot: THREE.Mesh }> = [];
    if (config.engine === 'flappy') {
      const heroShip = createStarfighter3D();
      heroShip.rotation.y = Math.PI / 2;
      heroShip.scale.setScalar(0.85);
      flappyHero.add(heroShip);
      flappyHero.position.set(-2.3, 0, 0);
      stage.scene.add(flappyHero);

      const pMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.35, roughness: 0.35 });
      for (let i = 0; i < 8; i++) {
        const top = new THREE.Mesh(new THREE.BoxGeometry(0.85, 6, 0.85), pMat);
        const bot = new THREE.Mesh(new THREE.BoxGeometry(0.85, 6, 0.85), pMat);
        top.visible = false;
        bot.visible = false;
        pipePool.push({ top, bot });
        stage.scene.add(top, bot);
      }
    }

    // C. Whack-a-Target
    const whackPads: THREE.Mesh[] = [];
    const whackTargets: THREE.Mesh[] = [];
    if (config.engine === 'whack') {
      const cols = whackConfig.gridSize;
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(cols * 1.7 + 0.6, 0.35, cols * 1.7 + 0.6),
        new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.55 })
      );
      board.position.y = -0.22;
      stage.scene.add(board);

      for (let i = 0; i < totalHoles; i++) {
        const r = Math.floor(i / cols);
        const c = i % cols;
        const px = (c - (cols - 1) / 2) * 1.65;
        const pz = (r - (cols - 1) / 2) * 1.65;

        const pad = new THREE.Mesh(
          new THREE.CylinderGeometry(0.62, 0.68, 0.16, 20),
          new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.6 })
        );
        pad.position.set(px, 0.02, pz);
        pad.userData.holeIdx = i;
        whackPads.push(pad);
        stage.scene.add(pad);

        const tgt = new THREE.Mesh(
          new THREE.BoxGeometry(0.82, 0.82, 0.82),
          new THREE.MeshStandardMaterial({ map: getTokenTex(whackConfig.targetEmoji), roughness: 0.3 })
        );
        tgt.position.set(px, 0.45, pz);
        tgt.visible = false;
        tgt.userData.holeIdx = i;
        whackTargets.push(tgt);
        stage.scene.add(tgt);
      }
    }

    // D. Trivia Holocube
    let triviaCube: THREE.Mesh | null = null;
    if (config.engine === 'trivia') {
      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(1.6, 1.8, 0.25, 28),
        new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.35 })
      );
      pedestal.position.y = -0.7;
      triviaCube = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.9, 0.9),
        new THREE.MeshStandardMaterial({
          map: makeTextTexture('QUIZ', { size: 160, bg: '#1e3a8a', border: '#38bdf8', fg: '#ffffff', fontSize: 44 }),
          roughness: 0.25,
        })
      );
      triviaCube.position.y = 0.55;
      stage.scene.add(pedestal, triviaCube);
    }

    // E. Memory 3D Table
    const memMeshes: THREE.Mesh[] = [];
    const memBackTex = makeTextTexture('?', { size: 160, bg: '#111827', border: '#334155', fg: '#38bdf8', fontSize: 68 });
    const memSideMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 });
    const memBackMat = new THREE.MeshStandardMaterial({ map: memBackTex, roughness: 0.35 });
    const memCols = memoryConfig.gridCols || 3;
    const totalMem = memoryConfig.cardPairs.length * 2;
    if (config.engine === 'memory') {
      const table = new THREE.Mesh(
        new THREE.BoxGeometry(memCols * 1.45 + 0.8, 0.3, Math.ceil(totalMem / memCols) * 1.45 + 0.8),
        new THREE.MeshStandardMaterial({ color: 0x0b3b2c, roughness: 0.85 })
      );
      table.position.y = -0.2;
      stage.scene.add(table);

      const rows = Math.ceil(totalMem / memCols);
      for (let i = 0; i < totalMem; i++) {
        const r = Math.floor(i / memCols);
        const c = i % memCols;
        const frontMat = new THREE.MeshStandardMaterial({ map: memBackTex, roughness: 0.3 });
        const card = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 1.12), [
          memSideMat,
          memSideMat,
          memBackMat,
          frontMat,
          memSideMat,
          memSideMat,
        ]);
        card.position.set((c - (memCols - 1) / 2) * 1.38, 0.12, (r - (rows - 1) / 2) * 1.38);
        card.castShadow = true;
        card.userData.cardIdx = i;
        memMeshes.push(card);
        stage.scene.add(card);
      }
    }

    const dom = stage.renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      if (config.engine === 'catcher' && gameStateRef.current === 'playing') {
        const rect = dom.getBoundingClientRect();
        const pct = ((e.clientX - rect.left) / rect.width) * 100;
        setCatcherPlayerX(Math.max(8, Math.min(92, pct)));
      } else if (config.engine === 'flappy') {
        handleFlapRef.current();
      } else if (config.engine === 'whack') {
        const hits = stage.pick(e.clientX, e.clientY, [...whackTargets, ...whackPads]);
        const hit = hits[0];
        if (hit && typeof hit.object.userData.holeIdx === 'number') {
          handleWhackHoleRef.current(hit.object.userData.holeIdx);
        }
      } else if (config.engine === 'memory') {
        const hits = stage.pick(e.clientX, e.clientY, memMeshes);
        const hit = hits[0];
        if (hit && typeof hit.object.userData.cardIdx === 'number') {
          handleFlipCardRef.current(hit.object.userData.cardIdx);
        }
      }
    };
    dom.addEventListener('pointerdown', onPointerDown);

    const idleCoin = config.engine === 'trivia' ? null : createCoin3D(0xfacc15);
    if (idleCoin && config.engine === 'catcher') {
      idleCoin.position.set(0, 2.2, -1);
      idleCoin.visible = false;
      stage.scene.add(idleCoin);
    }

    stage.setOnFrame((dt, elapsed) => {
      if (config.engine === 'catcher') {
        playerCart.position.x = ((catcherPlayerXRef.current - 50) / 50) * 3.6;
        const items = catcherItemsRef.current;
        fallingMeshes.forEach((mesh, idx) => {
          const item = items[idx];
          if (item) {
            mesh.visible = true;
            mesh.position.set(((item.x - 50) / 50) * 3.6, 2.6 - (item.y / 100) * 5.0, 0);
            mesh.rotation.y += dt * 2.4;
            const tex = getTokenTex(item.emoji, item.isHazard ? '#7f1d1d' : undefined);
            const mat = mesh.material as THREE.MeshStandardMaterial;
            if (mat.map !== tex) {
              mat.map = tex;
              mat.needsUpdate = true;
            }
          } else {
            mesh.visible = false;
          }
        });
      }

      if (config.engine === 'flappy') {
        flappyHero.position.y = ((50 - flappyYRef.current) / 50) * 2.55;
        flappyHero.rotation.z = THREE.MathUtils.clamp(-flappyVelocityRef.current * 0.08, -0.5, 0.5);
        const obsList = flappyObstaclesRef.current;
        const gapPct = (flappyConfig.gapSize / 400) * 100;
        pipePool.forEach((pair, i) => {
          const obs = obsList[i];
          if (obs) {
            pair.top.visible = true;
            pair.bot.visible = true;
            const wx = ((obs.x - 50) / 50) * 4.2;
            const topY = 2.8 - (obs.topHeight / 100) * 5.6 + 3.0;
            const botY = 2.8 - ((obs.topHeight + gapPct) / 100) * 5.6 - 3.0;
            pair.top.position.set(wx, topY, 0);
            pair.bot.position.set(wx, botY, 0);
          } else {
            pair.top.visible = false;
            pair.bot.visible = false;
          }
        });
      }

      if (config.engine === 'whack') {
        const curHoles = activeHolesRef.current;
        whackTargets.forEach((tgt, i) => {
          const active = curHoles[i];
          if (active) {
            tgt.visible = true;
            const tex = getTokenTex(active.emoji, active.isDecoy ? '#7f1d1d' : undefined);
            const mat = tgt.material as THREE.MeshStandardMaterial;
            if (mat.map !== tex) {
              mat.map = tex;
              mat.needsUpdate = true;
            }
            tgt.rotation.y += dt * 3;
            tgt.position.y = 0.5 + Math.sin(elapsed * 10 + i) * 0.06;
          } else {
            tgt.visible = false;
          }
        });
      }

      if (config.engine === 'trivia' && triviaCube) {
        triviaCube.rotation.y += dt * 1.2;
        triviaCube.position.y = 0.55 + Math.sin(elapsed * 2.2) * 0.1;
      }

      if (config.engine === 'memory') {
        const curMem = memoryCardsRef.current;
        memMeshes.forEach((mesh, i) => {
          const cData = curMem[i];
          if (!cData) return;
          const mats = mesh.material as THREE.MeshStandardMaterial[];
          const frontTex = getTokenTex(cData.emoji);
          if (mats[3].map !== frontTex) {
            mats[3].map = frontTex;
            mats[3].needsUpdate = true;
          }
          mats[3].emissive.setHex(cData.isMatched ? 0x059669 : 0x000000);
          mats[3].emissiveIntensity = cData.isMatched ? 0.35 : 0;
          const targetZ = cData.isFlipped || cData.isMatched ? Math.PI : 0;
          mesh.rotation.z += (targetZ - mesh.rotation.z) * Math.min(1, dt * 12);
          mesh.position.y = 0.12 + Math.max(0, Math.sin(mesh.rotation.z) * 0.45);
        });
      }

      bursts.update(dt);
    });

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      memBackTex.dispose();
      texCache.forEach((t) => t.dispose());
      stage.dispose();
    };
  }, [config.engine, catcherConfig.playerEmoji, whackConfig.gridSize, whackConfig.targetEmoji, totalHoles, flappyConfig.gapSize, memoryConfig.gridCols, memoryConfig.cardPairs.length]);

  const handleStartGame = () => {
    switch (config.engine) {
      case 'catcher':
        startCatcherGame();
        break;
      case 'flappy':
        startFlappyGame();
        break;
      case 'whack':
        startWhackGame();
        break;
      case 'trivia':
        startTriviaGame();
        break;
      case 'memory':
        startMemoryGame();
        break;
      default:
        startCatcherGame();
        break;
    }
  };

  const heroToken =
    config.catcherConfig?.playerEmoji ||
    config.flappyConfig?.characterEmoji ||
    config.whackConfig?.targetEmoji ||
    config.memoryConfig?.cardPairs?.[0];

  return (
    <div className="relative w-full h-[520px] sm:h-[580px] bg-neutral-950 rounded-2xl overflow-hidden flex flex-col select-none border border-neutral-800">
      {/* Floating points popups */}
      {floatingTexts.map((item) => (
        <div
          key={item.id}
          className="absolute font-black text-sm pointer-events-none z-30 tabular-nums"
          style={{
            left: `${item.x}%`,
            top: `${item.y}%`,
            color: item.color,
            textShadow: '0 2px 8px rgba(0,0,0,0.8)',
          }}
        >
          {item.text}
        </div>
      ))}

      {/* Top HUD Bar (Solid dark without backdrop-blur over WebGL) */}
      <div className="relative z-20 flex items-center justify-between px-4 py-2.5 bg-neutral-900 border-b border-neutral-800">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 font-mono tabular-nums">
            <Trophy className="w-4 h-4 text-amber-400" />
            <span className="text-sm font-bold text-white tracking-wider">{score}</span>
          </div>

          {config.engine === 'catcher' && (
            <div className="flex items-center gap-1 text-red-500">
              {Array.from({ length: 3 }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-3.5 h-3.5 transition-all ${
                    i < lives ? 'fill-red-500 text-red-500 scale-100' : 'text-neutral-700 scale-75'
                  }`}
                />
              ))}
            </div>
          )}

          {combo > 1 && (
            <div className="px-2 py-0.5 rounded-md bg-[#00875a]/20 border border-[#00875a]/40 text-[#34a853] text-[10px] font-bold font-mono tabular-nums">
              {combo}x STREAK
            </div>
          )}

          {config.engine === 'whack' && gameState === 'playing' && (
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-mono text-xs font-bold tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              <span>{whackTimeRemaining}s</span>
            </div>
          )}

          {config.engine === 'trivia' && gameState === 'playing' && (
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-300 font-mono text-xs font-bold tabular-nums">
              <span>Q{currentQIndex + 1}/{triviaConfig.questions.length}</span>
              <Clock className="w-3.5 h-3.5" />
              <span>{quizTimeRemaining}s</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1 text-[11px] text-neutral-400 bg-neutral-800/60 px-2.5 py-1 rounded-lg border border-neutral-700/60">
            <span>By {config.creatorTag}</span>
            <span className="text-amber-400 font-semibold">• {config.difficulty}</span>
          </div>

          <button
            type="button"
            onClick={toggleSound}
            className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white transition-colors"
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-red-400" />
            )}
          </button>
        </div>
      </div>

      {/* Main 3D Stage Container */}
      <div className="relative flex-1 overflow-hidden">
        {config.engine !== 'trivia' ? (
          <div ref={stage3DRef} className="w-full h-full cursor-pointer" />
        ) : (
          <div className="w-full h-full flex flex-col justify-between p-4 max-w-lg mx-auto overflow-y-auto">
            <div ref={trivia3DRef} className="w-full h-32 rounded-2xl overflow-hidden border border-indigo-500/30 mb-3 shrink-0" />
            {triviaConfig.questions[currentQIndex] && (
              <div className="space-y-3 flex-1 flex flex-col justify-center">
                <div className="p-3.5 rounded-2xl bg-neutral-900 border border-neutral-800 text-center shadow-lg">
                  <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider block mb-1">
                    Question {currentQIndex + 1} of {triviaConfig.questions.length}
                  </span>
                  <h4 className="text-sm sm:text-base font-bold text-white">
                    {triviaConfig.questions[currentQIndex].question}
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {triviaConfig.questions[currentQIndex].options.map((opt, idx) => {
                    const q = triviaConfig.questions[currentQIndex];
                    let btnStyle = 'bg-neutral-900 hover:bg-neutral-800 border-neutral-800 text-neutral-200';
                    if (showExplanation) {
                      if (idx === q.correctIndex) {
                        btnStyle = 'bg-emerald-950/80 border-emerald-500 text-emerald-200 ring-2 ring-emerald-500/50';
                      } else if (idx === selectedOption) {
                        btnStyle = 'bg-red-950/80 border-red-500 text-red-200';
                      }
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectOption(idx)}
                        disabled={showExplanation}
                        className={`p-3 rounded-xl border text-left text-xs sm:text-sm font-medium transition-all flex items-center justify-between ${btnStyle}`}
                      >
                        <span>{opt}</span>
                        {showExplanation && idx === q.correctIndex && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        )}
                        {showExplanation && idx === selectedOption && idx !== q.correctIndex && (
                          <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {showExplanation && (
                  <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-neutral-300 space-y-2">
                    <div className="font-semibold text-white flex items-center gap-1.5">
                      {selectedOption === triviaConfig.questions[currentQIndex].correctIndex ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          <span>Correct!</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 text-red-400" />
                          <span>Incorrect</span>
                        </>
                      )}
                    </div>
                    <p className="text-neutral-400">{triviaConfig.questions[currentQIndex].explanation}</p>
                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="w-full py-2 bg-[#00875a] hover:bg-[#00875a]/90 text-white font-semibold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5"
                    >
                      {currentQIndex + 1 < triviaConfig.questions.length ? (
                        <>
                          <span>Next Question</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      ) : (
                        <>
                          <Trophy className="w-3.5 h-3.5" />
                          <span>View Results</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Mobile Catcher Controls */}
        {config.engine === 'catcher' && gameState === 'playing' && (
          <div className="absolute bottom-3 inset-x-0 flex justify-between px-6 sm:hidden pointer-events-auto z-20">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setCatcherPlayerX((p) => Math.max(8, p - 12));
              }}
              className="w-12 h-12 rounded-full bg-neutral-900 border border-neutral-700 flex items-center justify-center text-white active:scale-90 shadow-lg"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setCatcherPlayerX((p) => Math.min(92, p + 12));
              }}
              className="w-12 h-12 rounded-full bg-neutral-900 border border-neutral-700 flex items-center justify-center text-white active:scale-90 shadow-lg"
            >
              <ArrowRight className="w-6 h-6" />
            </button>
          </div>
        )}

        {config.engine === 'memory' && gameState === 'playing' && (
          <div className="absolute top-2.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-neutral-950/90 border border-neutral-800 text-xs text-neutral-300 font-mono tabular-nums pointer-events-none z-20">
            Moves: <strong className="text-white">{memoryMoves}</strong> • Score:{' '}
            <strong className="text-emerald-400">{score}</strong>
          </div>
        )}

        {/* OVERLAYS: Idle / Game Over (solid overlay over WebGL) */}
        {gameState === 'idle' && (
          <div className="absolute inset-0 z-30 bg-black/82 flex flex-col items-center justify-center p-6 text-center">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-xl mb-3 border border-white/10"
              style={{ background: game.themeColor || '#00875a' }}
            >
              <GameArtworkIcon
                gameId={game.id}
                customToken={heroToken}
                engine={config.engine}
                className="w-11 h-11"
              />
            </div>
            <h3 className="text-xl font-extrabold text-white">{game.title} (3D)</h3>
            <p className="text-xs text-neutral-300 max-w-xs mt-1 mb-4">{game.subtitle || game.description}</p>

            <button
              id="custom-game-start-btn"
              type="button"
              onClick={handleStartGame}
              className="px-6 py-3 rounded-2xl bg-[#00875a] hover:bg-[#00875a]/90 text-white font-bold text-sm shadow-xl shadow-[#00875a]/30 active:scale-95 transition-all flex items-center gap-2"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Start 3D Game</span>
            </button>
          </div>
        )}

        {gameState === 'gameover' && (
          <div className="absolute inset-0 z-30 bg-black/88 flex flex-col items-center justify-center p-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-neutral-800 border border-neutral-700 flex items-center justify-center mb-2">
              <Trophy className="w-8 h-8 text-amber-400" />
            </div>
            <h3 className="text-xl font-black text-white">Match Finished!</h3>
            <p className="text-xs text-neutral-400">
              Final Score:{' '}
              <span className="font-mono font-bold text-emerald-400 text-sm tabular-nums">{score}</span>
            </p>

            {lastReward && (
              <div className="my-3 p-3 rounded-xl bg-gradient-to-r from-emerald-950/60 via-neutral-900 to-amber-950/40 border border-emerald-500/40 flex items-center gap-4 text-left shadow-lg">
                <div className="flex items-center gap-2">
                  <Banknote className="w-5 h-5 text-emerald-400" />
                  <div>
                    <div className="text-xs font-bold text-white tabular-nums">+${lastReward.cash.toFixed(2)} USD</div>
                    <div className="text-[10px] text-neutral-400">Cash Won</div>
                  </div>
                </div>
                <div className="h-6 w-px bg-neutral-800" />
                <div className="flex items-center gap-2">
                  <Coins className="w-5 h-5 text-amber-400" />
                  <div>
                    <div className="text-xs font-bold text-white tabular-nums">+{lastReward.coins} Coins</div>
                    <div className="text-[10px] text-neutral-400">XP & Coins</div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center gap-3 mt-3">
              <button
                type="button"
                onClick={handleStartGame}
                className="px-5 py-2.5 rounded-xl bg-[#00875a] hover:bg-[#00875a]/90 text-white font-bold text-xs shadow-md shadow-[#00875a]/30 transition-all flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Play Again</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
