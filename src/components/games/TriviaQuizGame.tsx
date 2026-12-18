import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { Trophy, Clock, Brain, Lightbulb } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { createGameStage, makeTextTexture, BurstSystem } from './three/threeUtils';

interface TriviaQuestion {
  q: string;
  category: string;
  options: string[];
  correct: number;
}

const QUESTIONS: TriviaQuestion[] = [
  {
    q: 'In the game Minecraft, which mineral is required to craft the Nether Portal frame?',
    category: 'Gaming',
    options: ['Diamond', 'Obsidian', 'Bedrock', 'Netherite'],
    correct: 1,
  },
  {
    q: 'What year was the original Super Mario Bros released on NES?',
    category: 'Retro Gaming',
    options: ['1983', '1985', '1988', '1990'],
    correct: 1,
  },
  {
    q: 'Which space telescope launched on Christmas Day 2021 as successor to Hubble?',
    category: 'Science',
    options: ['James Webb', 'Kepler', 'Spitzer', 'Chandra'],
    correct: 0,
  },
  {
    q: 'What is the fastest land animal in the world?',
    category: 'Nature',
    options: ['Pronghorn', 'Cheetah', 'Falcon', 'Lion'],
    correct: 1,
  },
  {
    q: 'Which company created the Android operating system before Google acquired it?',
    category: 'Tech',
    options: ['Motorola', 'Android Inc.', 'Nokia', 'Sun Microsystems'],
    correct: 1,
  },
  {
    q: 'In Pac-Man, which ghost is colored red and known as the chaser?',
    category: 'Arcade',
    options: ['Inky', 'Pinky', 'Blinky', 'Clyde'],
    correct: 2,
  },
  {
    q: 'Which continent is the Sahara Desert located on?',
    category: 'Geography',
    options: ['Asia', 'Africa', 'Australia', 'South America'],
    correct: 1,
  },
  {
    q: 'In chess, which piece can leap over other pieces?',
    category: 'Strategy',
    options: ['Knight', 'Bishop', 'Rook', 'Queen'],
    correct: 0,
  },
];

export const TriviaQuizGame: React.FC = () => {
  const { recordScore, addToast } = useGame();
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(15);
  const [isPlaying, setIsPlaying] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const burstsRef = useRef<BurstSystem | null>(null);
  const pillarSyncRef = useRef<((sel: number | null, correctIdx: number) => void) | null>(null);
  const scoreRef = useRef(0);
  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  const finishGame = useCallback(
    (finalScore: number) => {
      setIsFinished(true);
      soundManager.playLevelUp();
      burstsRef.current?.emit(new THREE.Vector3(0, 1.4, 0), 0xfacc15, 36, 5.5);
      recordScore('quiz-trivia', finalScore);
      addToast({
        type: 'cash_reward',
        title: 'Trivia Round Cleared!',
        subtitle: `Final Quiz Score: ${finalScore} pts!`,
        cash: finalScore >= 400 ? 0.40 : 0.20,
        xp: finalScore,
      });
    },
    [recordScore, addToast]
  );

  const handleAnswer = useCallback(
    (idx: number) => {
      if (selectedOpt !== null) return;
      setSelectedOpt(idx);

      const isCorrect = idx === QUESTIONS[currentIdx].correct;
      const gained = isCorrect ? 100 + timeLeft * 5 : 0;
      const updatedScore = scoreRef.current + gained;
      if (isCorrect) {
        soundManager.playMove();
        setScore(updatedScore);
        burstsRef.current?.emit(new THREE.Vector3(0, 1.4, 0), 0x10b981, 24, 4.5);
      } else {
        soundManager.playClick();
        burstsRef.current?.emit(new THREE.Vector3(0, 1.2, 0), 0xf43f5e, 14, 3.5);
      }

      setTimeout(() => {
        const nextIdx = currentIdx + 1;
        if (nextIdx < 5) {
          setCurrentIdx(nextIdx);
          setSelectedOpt(null);
          setTimeLeft(15);
        } else {
          finishGame(updatedScore);
        }
      }, 1100);
    },
    [selectedOpt, currentIdx, timeLeft, finishGame]
  );

  useEffect(() => {
    if (!isPlaying || isFinished || selectedOpt !== null) return;
    const timer = setInterval(() => {
      setTimeLeft((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isPlaying, isFinished, selectedOpt]);

  useEffect(() => {
    if (isPlaying && !isFinished && selectedOpt === null && timeLeft <= 0) {
      handleAnswer(-1);
    }
  }, [isPlaying, isFinished, selectedOpt, timeLeft, handleAnswer]);

  useEffect(() => {
    if (!containerRef.current) return;

    const stage = createGameStage(containerRef.current, {
      background: 0x09081b,
      fogDensity: 0.038,
      cameraPos: [0, 2.2, 5.8],
      fov: 40,
      orbitControls: false,
    });

    // Quiz Show Stage Disc
    const stageDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(2.8, 3.0, 0.25, 36),
      new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.3, metalness: 0.65 })
    );
    stageDisc.position.y = -0.15;
    stageDisc.receiveShadow = true;
    stage.scene.add(stageDisc);

    const stageTrim = new THREE.Mesh(
      new THREE.TorusGeometry(2.82, 0.05, 10, 42),
      new THREE.MeshStandardMaterial({ color: 0x6366f1, emissive: 0x4f46e5, emissiveIntensity: 0.8 })
    );
    stageTrim.rotation.x = Math.PI / 2;
    stageTrim.position.y = -0.02;
    stage.scene.add(stageTrim);

    // Floating Spinning Holocube
    const qTex = makeTextTexture('?', { size: 192, bg: '#1e1b4b', border: '#38bdf8', fg: '#38bdf8', fontSize: 110 });
    const cubeMat = new THREE.MeshStandardMaterial({ map: qTex, roughness: 0.25, metalness: 0.35 });
    const holoCube = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), cubeMat);
    holoCube.position.y = 1.45;
    holoCube.castShadow = true;
    stage.scene.add(holoCube);

    // 4 Podium Pillars A-D
    const pillars: THREE.Mesh[] = [];
    const pillarLabels = ['A', 'B', 'C', 'D'];
    const pTexs = pillarLabels.map((lbl) =>
      makeTextTexture(lbl, { size: 128, bg: '#0f172a', border: '#475569', fg: '#e2e8f0', fontSize: 70 })
    );
    pillarLabels.forEach((_, idx) => {
      const mat = new THREE.MeshStandardMaterial({ map: pTexs[idx], roughness: 0.3, metalness: 0.45 });
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.72, 0.65), mat);
      p.position.set((idx - 1.5) * 1.18, 0.34, 1.05);
      p.castShadow = true;
      pillars.push(p);
      stage.scene.add(p);
    });

    const bursts = new BurstSystem(stage.scene);
    burstsRef.current = bursts;

    pillarSyncRef.current = (sel: number | null, correctIdx: number) => {
      pillars.forEach((p, idx) => {
        const mat = p.material as THREE.MeshStandardMaterial;
        if (sel === null) {
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
          p.position.y = 0.34;
        } else if (idx === correctIdx) {
          mat.emissive.setHex(0x10b981);
          mat.emissiveIntensity = 0.85;
          p.position.y = 0.56;
        } else if (idx === sel) {
          mat.emissive.setHex(0xf43f5e);
          mat.emissiveIntensity = 0.85;
          p.position.y = 0.22;
        } else {
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        }
      });
    };

    stage.setOnFrame((dt, elapsed) => {
      holoCube.rotation.y += dt * 1.25;
      holoCube.rotation.x = Math.sin(elapsed * 1.5) * 0.16;
      holoCube.position.y = 1.48 + Math.sin(elapsed * 2.4) * 0.1;
      bursts.update(dt);
    });

    return () => {
      qTex.dispose();
      pTexs.forEach((t) => t.dispose());
      stage.dispose();
    };
  }, []);

  useEffect(() => {
    pillarSyncRef.current?.(selectedOpt, QUESTIONS[currentIdx].correct);
  }, [selectedOpt, currentIdx]);

  const startGame = () => {
    soundManager.playClick();
    scoreRef.current = 0;
    setIsPlaying(true);
    setCurrentIdx(0);
    setScore(0);
    setSelectedOpt(null);
    setIsFinished(false);
    setTimeLeft(15);
  };

  const currentQ = QUESTIONS[currentIdx];

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-md mx-auto p-3 select-none">
      {/* Header HUD */}
      <div className="w-full flex items-center justify-between mb-3 bg-neutral-900/80 border border-neutral-800 p-3 rounded-2xl">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-amber-400" />
          <span className="text-sm font-bold text-white font-mono tabular-nums">{timeLeft}s</span>
        </div>

        <div className="text-xs font-bold text-neutral-300 font-mono tabular-nums">
          Question: <span className="text-cyan-400">{currentIdx + 1} / 5</span>
        </div>

        <div className="text-right">
          <span className="text-xs text-neutral-400 block">Score</span>
          <span className="text-base font-black text-emerald-400 font-mono tabular-nums">{score}</span>
        </div>
      </div>

      {/* 3D Quiz Show Stage */}
      <div className="w-full h-40 rounded-3xl overflow-hidden border border-indigo-500/30 bg-[#09081b] mb-3 shadow-xl">
        <div ref={containerRef} className="w-full h-full" />
      </div>

      {!isPlaying ? (
        <div className="w-full bg-[#181818] border border-neutral-800 rounded-3xl p-5 text-center shadow-xl">
          <div className="flex items-center justify-center gap-2.5 mb-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
              <Brain className="w-5 h-5 text-indigo-400" />
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center">
              <Lightbulb className="w-5 h-5 text-amber-400" />
            </div>
          </div>
          <h3 className="text-lg font-black text-white font-display">Trivia Master 3D Arena</h3>
          <p className="text-xs text-neutral-400 mt-1 mb-4">
            Test your knowledge on the 3D studio stage! Answer fast for speed bonuses.
          </p>

          <button
            onClick={startGame}
            className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black rounded-2xl text-sm shadow-lg active:scale-95 transition-all"
          >
            Start Quiz (5 Questions)
          </button>
        </div>
      ) : isFinished ? (
        <div className="w-full bg-[#181818] border border-neutral-800 rounded-3xl p-5 text-center shadow-xl">
          <div className="w-12 h-12 mx-auto mb-2.5 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center">
            <Trophy className="w-6 h-6 text-amber-400" />
          </div>
          <h3 className="text-xl font-black text-white font-display">Quiz Complete!</h3>
          <p className="text-sm text-neutral-300 mt-1">
            Final Score: <strong className="text-emerald-400 font-mono tabular-nums">{score} pts</strong>
          </p>
          <button
            onClick={startGame}
            className="mt-4 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-md"
          >
            Play Again
          </button>
        </div>
      ) : (
        <div className="w-full flex flex-col gap-3">
          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-2xl text-center shadow-xl">
            <span className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider block mb-1">
              Category: {currentQ.category}
            </span>
            <h3 className="text-sm sm:text-base font-bold text-white">{currentQ.q}</h3>
          </div>

          <div className="flex flex-col gap-2">
            {currentQ.options.map((opt, idx) => {
              let btnStyle = 'bg-neutral-900/90 hover:bg-neutral-800 border-neutral-800 text-white';

              if (selectedOpt !== null) {
                if (idx === currentQ.correct) {
                  btnStyle = 'bg-emerald-950/90 border-emerald-500 text-emerald-300 ring-2 ring-emerald-500/20';
                } else if (idx === selectedOpt) {
                  btnStyle = 'bg-rose-950/90 border-rose-500 text-rose-300';
                }
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleAnswer(idx)}
                  disabled={selectedOpt !== null}
                  className={`p-3 rounded-xl border text-sm font-semibold text-left transition-all ${btnStyle}`}
                >
                  <span className="font-mono text-neutral-500 mr-2">{String.fromCharCode(65 + idx)}.</span>
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
