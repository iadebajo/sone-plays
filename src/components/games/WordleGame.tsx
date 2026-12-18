import React, { useState, useEffect, useCallback, useRef } from 'react';
import * as THREE from 'three';
import {
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Delete,
  Banknote,
  Flame,
  Lightbulb,
} from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { createGameStage, makeTextTexture, BurstSystem } from './three/threeUtils';

const WORD_LIST = [
  'PIXEL', 'GAMES', 'QUEST', 'CROWN', 'CHESS', 'CYBER', 'SHINE', 'FLASH',
  'SMART', 'MAGIC', 'BLADE', 'CLOUD', 'GHOST', 'LUCKY', 'MONEY', 'COINS',
  'PRIZE', 'TIGER', 'EAGLE', 'FLAME', 'POWER', 'DREAM', 'SPACE', 'SOLAR',
  'AUDIO', 'MUSIC', 'TITAN', 'OASIS', 'RADAR', 'STORM', 'VALOR', 'VIPER',
  'ALPHA', 'BRAVO', 'DELTA', 'OMEGA', 'RAVEN', 'SWORD', 'ARENA',
  'BLOCK', 'BRICK', 'BONUS', 'COACH', 'CRANE', 'DRIFT', 'FORCE', 'FROST',
  'GLORY', 'GRAIL', 'HAVEN', 'HYDRA', 'LASER', 'LEVEL', 'MATCH', 'NINJA',
  'ORBIT', 'PULSE', 'ROBOT', 'SCORE', 'SHOCK', 'SONIC', 'STEEL', 'TRACK',
];

type TileState = 'empty' | 'tbd' | 'correct' | 'present' | 'absent';

export const WordleGame: React.FC = () => {
  const { recordScore, unlockAchievement, stats } = useGame();
  const currentHighScore = stats['sone-wordle']?.highScore || 0;

  const [targetWord, setTargetWord] = useState<string>('');
  const [guesses, setGuesses] = useState<string[]>([]);
  const [currentGuess, setCurrentGuess] = useState<string>('');
  const [gameStatus, setGameStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [message, setMessage] = useState<string | null>(null);
  const [hintLetter, setHintLetter] = useState<string | null>(null);
  const [streak, setStreak] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem('sone_wordle_streak') || '0', 10);
    } catch {
      return 0;
    }
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const syncBoardRef = useRef<((guesses: string[], current: string, target: string) => void) | null>(null);
  const burstsRef = useRef<BurstSystem | null>(null);

  const initNewGame = useCallback(() => {
    soundManager.playClick();
    const chosen = WORD_LIST[Math.floor(Math.random() * WORD_LIST.length)];
    setTargetWord(chosen);
    setGuesses([]);
    setCurrentGuess('');
    setGameStatus('playing');
    setMessage(null);
    setHintLetter(null);
  }, []);

  useEffect(() => {
    initNewGame();
  }, [initNewGame]);

  const showToast = (msg: string) => {
    setMessage(msg);
    setTimeout(() => {
      setMessage(null);
    }, 2000);
  };

  const getLetterState = useCallback((guess: string, index: number, target: string): TileState => {
    const letter = guess[index];
    if (letter === target[index]) return 'correct';
    if (target.includes(letter)) {
      const targetCharCount = target.split('').filter((c) => c === letter).length;
      const correctEarlierCount = guess
        .split('')
        .slice(0, index)
        .filter((c, i) => c === letter && target[i] === letter).length;
      const presentEarlierCount = guess
        .split('')
        .slice(0, index)
        .filter((c, i) => c === letter && target[i] !== letter && target.includes(c)).length;

      if (correctEarlierCount + presentEarlierCount < targetCharCount) {
        return 'present';
      }
    }
    return 'absent';
  }, []);

  const submitGuess = useCallback(() => {
    if (gameStatus !== 'playing') return;

    if (currentGuess.length < 5) {
      showToast('Need 5 letters!');
      soundManager.playClick();
      return;
    }

    const newGuesses = [...guesses, currentGuess];
    setGuesses(newGuesses);
    setCurrentGuess('');
    soundManager.playLetterFlip();

    if (currentGuess === targetWord) {
      setGameStatus('won');
      soundManager.playVictory();
      burstsRef.current?.emit(new THREE.Vector3(0, 0.2, 0.8), 0x10b981, 32, 5.5);

      const newStreak = streak + 1;
      setStreak(newStreak);
      try {
        localStorage.setItem('sone_wordle_streak', newStreak.toString());
      } catch {
        // ignore
      }

      const rowScores = [1000, 800, 600, 450, 350, 250];
      const attemptIdx = newGuesses.length - 1;
      const scoreAwarded = rowScores[attemptIdx] || 200;

      const res = recordScore('sone-wordle', scoreAwarded);
      unlockAchievement('wordle-first-solve');
      if (attemptIdx === 0) unlockAchievement('wordle-hole-in-one');
      if (newStreak >= 3) unlockAchievement('wordle-triple-streak');

      showToast(`Splendid! +$${res.cashEarned.toFixed(2)} Cash Won!`);
    } else if (newGuesses.length >= 6) {
      setGameStatus('lost');
      soundManager.playGameOver();
      setStreak(0);
      try {
        localStorage.setItem('sone_wordle_streak', '0');
      } catch {
        // ignore
      }
      showToast(`Word was: ${targetWord}`);
      recordScore('sone-wordle', 50);
    }
  }, [gameStatus, currentGuess, targetWord, guesses, streak, recordScore, unlockAchievement]);

  const handleKey = useCallback(
    (key: string) => {
      if (gameStatus !== 'playing') return;

      if (key === 'ENTER') {
        submitGuess();
      } else if (key === 'BACKSPACE' || key === 'DEL') {
        setCurrentGuess((prev) => prev.slice(0, -1));
        soundManager.playClick();
      } else if (/^[A-Z]$/.test(key)) {
        if (currentGuess.length < 5) {
          setCurrentGuess((prev) => prev + key);
          soundManager.playClick();
        }
      }
    },
    [gameStatus, currentGuess, submitGuess]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key.toUpperCase();
      if (key === 'ENTER') handleKey('ENTER');
      else if (key === 'BACKSPACE') handleKey('BACKSPACE');
      else if (/^[A-Z]$/.test(key)) handleKey(key);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleKey]);

  const giveHint = () => {
    if (hintLetter || gameStatus !== 'playing') return;
    soundManager.playCollect();
    for (const char of targetWord) {
      if (!guesses.some((g) => g.includes(char))) {
        setHintLetter(char);
        showToast(`Clue: The word contains '${char}'`);
        return;
      }
    }
    setHintLetter(targetWord[0]);
    showToast(`Clue: The word starts with '${targetWord[0]}'`);
  };

  useEffect(() => {
    if (!containerRef.current) return;

    const stage = createGameStage(containerRef.current, {
      background: 0x070a14,
      fogDensity: 0.025,
      cameraPos: [0, 0.25, 8.8],
      fov: 40,
      orbitControls: false,
    });

    // Architectural Tower Frame
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(5.35, 6.25, 0.4),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.45 })
    );
    frame.position.z = -0.45;
    stage.scene.add(frame);

    const sideMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 });
    const cubeGeo = new THREE.BoxGeometry(0.84, 0.84, 0.42);
    const cubes: THREE.Mesh[][] = [];
    const targetRotY: number[][] = Array.from({ length: 6 }, () => Array(5).fill(0));
    const flipDelay: number[][] = Array.from({ length: 6 }, () => Array(5).fill(0));
    const texCache = new Map<string, THREE.CanvasTexture>();

    const getCubeTex = (char: string, bg: string, border: string, textColor: string) => {
      const k = `${char}-${bg}-${border}`;
      if (!texCache.has(k)) {
        texCache.set(
          k,
          makeTextTexture(char || ' ', {
            size: 160,
            bg,
            border,
            fg: textColor,
            fontSize: 92,
          })
        );
      }
      return texCache.get(k)!;
    };

    for (let r = 0; r < 6; r++) {
      const rowMeshes: THREE.Mesh[] = [];
      for (let c = 0; c < 5; c++) {
        const frontMat = new THREE.MeshStandardMaterial({
          map: getCubeTex(' ', '#111827', '#334155', '#f8fafc'),
          roughness: 0.35,
          metalness: 0.2,
        });
        const backMat = new THREE.MeshStandardMaterial({
          map: getCubeTex(' ', '#1f2937', '#334155', '#9ca3af'),
          roughness: 0.35,
          metalness: 0.2,
        });
        // +x, -x, +y, -y, +z (front), -z (back when rotated Y by Math.PI)
        const mesh = new THREE.Mesh(cubeGeo, [sideMat, sideMat, sideMat, sideMat, frontMat, backMat]);
        mesh.position.set((c - 2) * 0.96, (2.5 - r) * 0.96, 0);
        mesh.castShadow = true;
        stage.scene.add(mesh);
        rowMeshes.push(mesh);
      }
      cubes.push(rowMeshes);
    }

    const bursts = new BurstSystem(stage.scene);
    burstsRef.current = bursts;

    syncBoardRef.current = (gList: string[], cur: string, target: string) => {
      for (let r = 0; r < 6; r++) {
        const isSubmitted = r < gList.length;
        const isCur = r === gList.length;
        const word = gList[r] || (isCur ? cur : '');

        for (let c = 0; c < 5; c++) {
          const ch = word[c] || '';
          const cube = cubes[r][c];
          const mats = cube.material as THREE.MeshStandardMaterial[];

          if (isSubmitted) {
            const st = getLetterState(word, c, target);
            const bg = st === 'correct' ? '#00875a' : st === 'present' ? '#d97706' : '#1f2937';
            const border = st === 'correct' ? '#34d399' : st === 'present' ? '#fbbf24' : '#4b5563';
            const backTex = getCubeTex(ch, bg, border, '#ffffff');
            if (mats[5].map !== backTex) {
              mats[5].map = backTex;
              mats[5].needsUpdate = true;
            }
            if (targetRotY[r][c] === 0) {
              flipDelay[r][c] = c * 0.1;
            }
            targetRotY[r][c] = Math.PI;
          } else {
            const frontTex = getCubeTex(ch, isCur && ch ? '#1e293b' : '#111827', isCur && ch ? '#94a3b8' : '#334155', '#ffffff');
            if (mats[4].map !== frontTex) {
              mats[4].map = frontTex;
              mats[4].needsUpdate = true;
              if (isCur && ch) cube.scale.setScalar(1.14);
            }
            targetRotY[r][c] = 0;
            flipDelay[r][c] = 0;
          }
        }
      }
    };

    stage.setOnFrame((dt, elapsed) => {
      // Subtle ambient sway of the 3D tower
      stage.camera.position.x = Math.sin(elapsed * 0.5) * 0.28;
      stage.camera.lookAt(0, 0, 0);

      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 5; c++) {
          const cube = cubes[r][c];
          if (flipDelay[r][c] > 0) {
            flipDelay[r][c] = Math.max(0, flipDelay[r][c] - dt);
          } else {
            cube.rotation.y += (targetRotY[r][c] - cube.rotation.y) * Math.min(1, dt * 11);
          }
          cube.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 12));
        }
      }
      bursts.update(dt);
    });

    return () => {
      texCache.forEach((t) => t.dispose());
      stage.dispose();
    };
  }, [getLetterState]);

  useEffect(() => {
    syncBoardRef.current?.(guesses, currentGuess, targetWord);
  }, [guesses, currentGuess, targetWord]);

  const getKeyStatuses = () => {
    const statuses: Record<string, TileState> = {};
    guesses.forEach((guess) => {
      guess.split('').forEach((letter, index) => {
        const state = getLetterState(guess, index, targetWord);
        const current = statuses[letter];
        if (state === 'correct') statuses[letter] = 'correct';
        else if (state === 'present' && current !== 'correct') statuses[letter] = 'present';
        else if (state === 'absent' && !current) statuses[letter] = 'absent';
      });
    });
    return statuses;
  };

  const keyStatuses = getKeyStatuses();

  const KEYBOARD_ROWS = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'DEL'],
  ];

  return (
    <div className="flex flex-col items-center justify-between w-full max-w-md mx-auto p-2 sm:p-3 text-white select-none">
      {/* Top Header & Streak Stats */}
      <div className="w-full flex items-center justify-between gap-2 mb-2 bg-neutral-900/90 border border-neutral-800/90 rounded-2xl p-2.5 shadow-md">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold font-mono">
            <Flame className="w-3.5 h-3.5 text-amber-400 fill-current" />
            <span>Streak: {streak}</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold font-mono">
            <Banknote className="w-3.5 h-3.5" />
            <span>Best: {currentHighScore}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={giveHint}
            disabled={guesses.length < 3 || !!hintLetter || gameStatus !== 'playing'}
            title={guesses.length < 3 ? 'Unlocks after 3 guesses' : 'Get a Letter Clue'}
            className="p-2 rounded-xl bg-neutral-800/80 hover:bg-neutral-700 text-neutral-300 hover:text-amber-300 transition-colors border border-neutral-700 disabled:opacity-40"
          >
            <Lightbulb className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={initNewGame}
            title="New Game"
            className="p-2 rounded-xl bg-neutral-800/80 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-colors border border-neutral-700"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {message && (
        <div className="fixed top-20 z-50 bg-neutral-900 border border-[#34a853] text-white px-4 py-2 rounded-xl shadow-2xl text-xs sm:text-sm font-bold font-mono">
          {message}
        </div>
      )}

      {/* 3D Wordle Cube Rack */}
      <div className="relative w-full max-w-[330px] aspect-[5/6] rounded-3xl overflow-hidden border-2 border-neutral-800 bg-[#070a14] shadow-2xl">
        <div ref={containerRef} className="w-full h-full" />

        {gameStatus !== 'playing' && (
          <div className="absolute inset-x-3 bottom-3 p-3 bg-neutral-950/92 border border-neutral-700 rounded-2xl text-center z-20">
            <div className="flex items-center justify-center gap-2 mb-1">
              {gameStatus === 'won' ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="font-bold text-emerald-400 text-xs">Solved in {guesses.length}/6 Guesses!</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 text-rose-400" />
                  <span className="font-bold text-rose-400 text-xs">Word was: {targetWord}</span>
                </>
              )}
            </div>
            <button
              onClick={initNewGame}
              className="mt-1.5 py-1.5 px-4 rounded-xl bg-[#00875a] hover:bg-[#00734c] text-white font-bold text-xs shadow-md inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Next Word
            </button>
          </div>
        )}
      </div>

      {/* Virtual QWERTY Keyboard */}
      <div className="w-full max-w-md mt-2.5 space-y-1.5 px-1">
        {KEYBOARD_ROWS.map((row, rIdx) => (
          <div key={rIdx} className="flex justify-center gap-1">
            {row.map((key) => {
              const status = keyStatuses[key];
              let keyBg = 'bg-neutral-800 hover:bg-neutral-700 text-white border-neutral-700';
              if (status === 'correct') keyBg = 'bg-[#00875a] text-white border-[#00875a]';
              else if (status === 'present') keyBg = 'bg-amber-600 text-white border-amber-600';
              else if (status === 'absent') keyBg = 'bg-neutral-950/90 text-neutral-600 border-neutral-900';

              const isWide = key === 'ENTER' || key === 'DEL';
              return (
                <button
                  key={key}
                  onClick={() => handleKey(key)}
                  className={`h-10 rounded-xl font-bold font-mono transition-all active:scale-95 border flex items-center justify-center ${
                    isWide ? 'px-2.5 text-[11px] flex-1 max-w-[60px]' : 'w-8 sm:w-9 text-xs sm:text-sm'
                  } ${keyBg}`}
                >
                  {key === 'DEL' ? <Delete className="w-4 h-4" /> : key}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};
