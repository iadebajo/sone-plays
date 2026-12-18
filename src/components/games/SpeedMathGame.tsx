import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Zap, Flame, Clock } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { GameArtworkIcon } from './GameSprites';
import { createGameStage, BurstSystem } from './three/threeUtils';

interface Question {
  text: string;
  answer: number;
  options: number[];
}

export const SpeedMathGame: React.FC = () => {
  const { stats, recordScore, addToast } = useGame();
  const gameStats = stats['speed-math'] || { highScore: 0, timesPlayed: 0 };

  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const burstsRef = useRef<BurstSystem | null>(null);
  const fxStateRef = useRef({ streak: 0, pulse: 0, wrongShake: 0 });
  const scoreRef = useRef(0);
  const streakRef = useRef(0);
  const endedRef = useRef(false);

  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  useEffect(() => {
    streakRef.current = streak;
    fxStateRef.current.streak = streak;
  }, [streak]);

  useEffect(() => {
    if (!containerRef.current) return;

    const stage = createGameStage(containerRef.current, {
      background: 0x060b16,
      fogDensity: 0.04,
      cameraPos: [0, 1.4, 5.2],
      fov: 42,
      orbitControls: false,
    });

    // Quantum Math Core & Gyroscope Rings
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.75,
    });
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 0), coreMat);
    stage.scene.add(core);

    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.38, 0.055, 10, 36),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.6, metalness: 0.8 })
    );
    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.72, 0.045, 10, 36),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.6, metalness: 0.8 })
    );
    stage.scene.add(ring1, ring2);

    const sats: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const sat = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.2, 0),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x38bdf8, emissiveIntensity: 0.5, metalness: 0.6 })
      );
      sats.push(sat);
      stage.scene.add(sat);
    }

    const bursts = new BurstSystem(stage.scene);
    burstsRef.current = bursts;

    stage.setOnFrame((dt, elapsed) => {
      const { streak: st, pulse, wrongShake } = fxStateRef.current;
      const speedMult = 1 + Math.min(st * 0.25, 3);
      core.rotation.y += dt * 1.1 * speedMult;
      core.rotation.x += dt * 0.6 * speedMult;

      ring1.rotation.x += dt * 1.3 * speedMult;
      ring1.rotation.y += dt * 0.7 * speedMult;
      ring2.rotation.y -= dt * 1.5 * speedMult;
      ring2.rotation.z += dt * 0.9 * speedMult;

      sats.forEach((sat, idx) => {
        const angle = elapsed * 1.6 * speedMult + (idx * Math.PI) / 2;
        sat.position.set(Math.cos(angle) * 2.1, Math.sin(angle * 1.5) * 0.45, Math.sin(angle) * 1.2);
        sat.rotation.y += dt * 2.5;
      });

      if (pulse > 0) {
        fxStateRef.current.pulse = Math.max(0, pulse - dt * 2.5);
        coreMat.emissive.setHex(0x10b981);
        core.scale.setScalar(1 + fxStateRef.current.pulse * 0.28);
      } else if (wrongShake > 0) {
        fxStateRef.current.wrongShake = Math.max(0, wrongShake - dt * 3);
        coreMat.emissive.setHex(0xf43f5e);
        core.position.x = Math.sin(elapsed * 50) * 0.2 * fxStateRef.current.wrongShake;
      } else {
        coreMat.emissive.setHex(0x0284c7);
        core.scale.setScalar(1);
        core.position.x = 0;
      }

      bursts.update(dt);
    });

    return () => {
      stage.dispose();
    };
  }, []);

  const generateQuestion = (): Question => {
    const ops = ['+', '-', '×'];
    const op = ops[Math.floor(Math.random() * ops.length)];
    let a = Math.floor(Math.random() * 20) + 2;
    let b = Math.floor(Math.random() * 15) + 2;
    let ans = 0;

    if (op === '+') ans = a + b;
    else if (op === '-') {
      if (a < b) [a, b] = [b, a];
      ans = a - b;
    } else {
      a = Math.floor(Math.random() * 12) + 2;
      b = Math.floor(Math.random() * 10) + 2;
      ans = a * b;
    }

    const wrong1 = ans + (Math.random() > 0.5 ? 1 : -1) * (Math.floor(Math.random() * 5) + 1);
    let wrong2 = ans + (Math.random() > 0.5 ? 2 : -2) * (Math.floor(Math.random() * 4) + 2);
    if (wrong2 === wrong1) wrong2 += 3;
    const wrong3 = ans + 10;

    const options = [ans, wrong1, wrong2, wrong3].sort(() => Math.random() - 0.5);

    return {
      text: `${a} ${op} ${b} = ?`,
      answer: ans,
      options,
    };
  };

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isPlaying]);

  useEffect(() => {
    if (isPlaying && timeLeft <= 0 && !endedRef.current) {
      endedRef.current = true;
      setIsPlaying(false);
      soundManager.playLevelUp();
      const finalScore = scoreRef.current;
      recordScore('speed-math', finalScore);
      addToast({
        type: 'cash_reward',
        title: 'Speed Math Match Complete!',
        subtitle: `Score: ${finalScore} points! Streak: ${streakRef.current}`,
        cash: finalScore >= 500 ? 0.45 : 0.25,
        xp: finalScore,
      });
    }
  }, [isPlaying, timeLeft, recordScore, addToast]);

  const startGame = () => {
    soundManager.playClick();
    endedRef.current = false;
    scoreRef.current = 0;
    streakRef.current = 0;
    setIsPlaying(true);
    setScore(0);
    setStreak(0);
    setTimeLeft(30);
    setFeedback(null);
    setCurrentQuestion(generateQuestion());
  };

  const handleAnswer = (choice: number) => {
    if (!isPlaying || !currentQuestion) return;

    if (choice === currentQuestion.answer) {
      soundManager.playMove();
      const points = 50 + streak * 10;
      setScore((prev) => prev + points);
      setStreak((prev) => prev + 1);
      setFeedback('correct');
      setTimeLeft((prev) => Math.min(prev + 1, 45));
      fxStateRef.current.pulse = 1;
      burstsRef.current?.emit(new THREE.Vector3(0, 0, 0), 0x10b981, 20, 4.5);
    } else {
      soundManager.playClick();
      setStreak(0);
      setFeedback('wrong');
      fxStateRef.current.wrongShake = 1;
      burstsRef.current?.emit(new THREE.Vector3(0, 0, 0), 0xf43f5e, 14, 3.5);
    }

    setTimeout(() => {
      setFeedback(null);
      setCurrentQuestion(generateQuestion());
    }, 220);
  };

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-md mx-auto p-3 select-none">
      {/* HUD Header */}
      <div className="w-full flex items-center justify-between mb-3 bg-neutral-900/80 border border-neutral-800 p-3 rounded-2xl">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-amber-400" />
          <span className="text-sm font-bold text-white font-mono tabular-nums">{timeLeft}s</span>
        </div>

        <div className="flex items-center gap-1 text-xs font-bold text-amber-400 font-mono tabular-nums">
          <Flame className="w-4 h-4 text-amber-500" />
          <span>{streak}x Streak</span>
        </div>

        <div className="text-right">
          <span className="text-xs text-neutral-400 block">Score</span>
          <span className="text-base font-black text-[#34a853] font-mono tabular-nums">{score}</span>
        </div>
      </div>

      {/* 3D Quantum Math Core Stage */}
      <div className="relative w-full h-44 rounded-3xl overflow-hidden border border-sky-500/30 bg-[#060b16] mb-3 shadow-xl">
        <div ref={containerRef} className="w-full h-full" />
        {isPlaying && currentQuestion && (
          <div className="absolute inset-x-4 bottom-3 py-2 px-4 rounded-2xl bg-black/80 border border-white/15 text-center pointer-events-none">
            <span className="text-2xl sm:text-3xl font-black text-white font-mono tracking-wider">
              {currentQuestion.text}
            </span>
          </div>
        )}
      </div>

      {!isPlaying ? (
        <div className="w-full bg-[#181818] border border-neutral-800 rounded-3xl p-5 text-center shadow-xl">
          <div className="w-12 h-12 mx-auto mb-2.5 rounded-2xl bg-sky-500/15 border border-sky-500/30 p-2 flex items-center justify-center">
            <GameArtworkIcon gameId="speed-math" className="w-full h-full" />
          </div>
          <h3 className="text-lg font-black text-white font-display flex items-center justify-center gap-1.5">
            <Zap className="w-4 h-4 text-amber-400" /> Speed Math 3D Duel
          </h3>
          <p className="text-xs text-neutral-400 mt-1 mb-4">
            Charge the 3D math core by solving equations before time runs out!
          </p>

          <button
            onClick={startGame}
            className="w-full py-3 bg-gradient-to-r from-emerald-600 to-[#34a853] hover:from-emerald-500 hover:to-emerald-400 text-white font-bold rounded-2xl text-sm shadow-lg shadow-emerald-600/30 active:scale-95 transition-all"
          >
            Start Fast Math ({gameStats.highScore > 0 ? `Best: ${gameStats.highScore}` : '30s Round'})
          </button>
        </div>
      ) : (
        <div className="w-full flex flex-col items-center gap-3">
          <div className="grid grid-cols-2 gap-3 w-full">
            {currentQuestion?.options.map((opt, idx) => (
              <button
                key={idx}
                onClick={() => handleAnswer(opt)}
                className={`py-4 rounded-2xl border text-xl font-bold font-mono text-white active:scale-95 transition-all shadow-md ${
                  feedback === 'correct'
                    ? 'bg-emerald-950/70 border-emerald-500/60'
                    : feedback === 'wrong'
                    ? 'bg-rose-950/70 border-rose-500/60'
                    : 'bg-neutral-900 hover:bg-neutral-800 border-neutral-700/80 hover:border-emerald-500'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
