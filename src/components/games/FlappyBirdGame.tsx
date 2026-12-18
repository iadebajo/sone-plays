import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { RotateCcw, Trophy, Coins, Medal, ArrowUp } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { createGameStage, BurstSystem } from './three/threeUtils';
import { createBird3D, createCoin3D } from './three/models3D';

interface Pipe3D {
  x: number;
  gapY: number;
  gapH: number;
  passed: boolean;
  coinCollected: boolean;
  group: THREE.Group;
  coinMesh: THREE.Group | null;
}

export const FlappyBirdGame: React.FC = () => {
  const { recordScore, unlockAchievement, stats } = useGame();
  const currentHighScore = stats['sone-flappy']?.highScore || 0;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'gameover'>('idle');
  const [score, setScore] = useState(0);
  const [cashDrop, setCashDrop] = useState(0);
  const [coinsGathered, setCoinsGathered] = useState(0);

  const simRef = useRef({
    status: 'idle' as 'idle' | 'playing' | 'gameover',
    birdY: 0,
    birdVy: 0,
    spawnTimer: 0,
    score: 0,
    coins: 0,
    pipes: [] as Pipe3D[],
  });

  const sceneActionsRef = useRef<{
    clearPipes: () => void;
    burst: BurstSystem | null;
  }>({ clearPipes: () => {}, burst: null });

  const handleFlap = useCallback(() => {
    const s = simRef.current;
    if (s.status === 'idle') {
      s.status = 'playing';
      s.birdVy = 7.4;
      setGameState('playing');
      soundManager.playFlap();
    } else if (s.status === 'playing') {
      s.birdVy = 7.4;
      soundManager.playFlap();
    }
  }, []);

  const restartGame = useCallback(() => {
    soundManager.playClick();
    sceneActionsRef.current.clearPipes();
    simRef.current = {
      status: 'idle',
      birdY: 0,
      birdVy: 0,
      spawnTimer: 0.8,
      score: 0,
      coins: 0,
      pipes: [],
    };
    setScore(0);
    setCashDrop(0);
    setCoinsGathered(0);
    setGameState('idle');
  }, []);

  const triggerGameOver = useCallback(() => {
    if (simRef.current.status === 'gameover') return;
    simRef.current.status = 'gameover';
    soundManager.playExplosion();
    setGameState('gameover');

    const finalScore = simRef.current.score;
    const result = recordScore('sone-flappy', finalScore);
    if (finalScore >= 1) unlockAchievement('flappy-first-flight');
    if (finalScore >= 10) unlockAchievement('flappy-bronze-pilot');
    if (finalScore >= 25) unlockAchievement('flappy-ace-aviator');
    setCashDrop(result.cashEarned);
  }, [recordScore, unlockAchievement]);

  const cbRef = useRef({ triggerGameOver });
  cbRef.current = { triggerGameOver };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        handleFlap();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleFlap]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const stage = createGameStage(container, {
      background: 0x0e2a38,
      fogColor: 0x0e2a38,
      fogDensity: 0.015,
      cameraPos: [0.5, 0.8, 12.5],
      lookAt: [0, 0, 0],
      rimLightColor: 0x34d399,
    });
    const burst = new BurstSystem(stage.scene);

    // 3D Ground & grass strip
    const ground = new THREE.Mesh(
      new THREE.BoxGeometry(34, 2, 10),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
    );
    ground.position.set(0, -5.8, 0);
    ground.receiveShadow = true;
    stage.scene.add(ground);

    const grass = new THREE.Mesh(
      new THREE.BoxGeometry(34, 0.35, 10.1),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 })
    );
    grass.position.set(0, -4.65, 0);
    stage.scene.add(grass);

    // Drifting 3D cloud clusters
    const clouds: THREE.Group[] = [];
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 });
    for (let i = 0; i < 6; i++) {
      const cGrp = new THREE.Group();
      for (let j = 0; j < 3; j++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.55 - j * 0.08, 10, 8), cloudMat);
        puff.position.set((j - 1) * 0.65, j === 1 ? 0.2 : 0, 0);
        cGrp.add(puff);
      }
      cGrp.position.set(-10 + i * 4.5, 2.5 + (i % 2) * 1.1, -4.5);
      stage.scene.add(cGrp);
      clouds.push(cGrp);
    }

    // 3D Composite Bird
    const bird = createBird3D(0xf59e0b, 0xfbbf24);
    bird.scale.setScalar(0.88);
    bird.position.set(-2.6, 0, 0);
    stage.scene.add(bird);

    const pipesGroup = new THREE.Group();
    stage.scene.add(pipesGroup);

    const pipeMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.32, metalness: 0.25 });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.28, metalness: 0.35 });

    const spawnPipe3D = () => {
      const gapH = 3.2;
      const gapY = (Math.random() - 0.5) * 3.6;
      const grp = new THREE.Group();
      grp.position.set(8.5, 0, 0);

      // Top cylinder pipe + flange
      const topBottomY = gapY + gapH / 2;
      const topLen = 10;
      const topCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, topLen, 18), pipeMat);
      topCyl.position.y = topBottomY + topLen / 2;
      topCyl.castShadow = true;
      const topRim = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.4, 18), collarMat);
      topRim.position.y = topBottomY + 0.2;
      grp.add(topCyl, topRim);

      // Bottom cylinder pipe + flange
      const botTopY = gapY - gapH / 2;
      const botLen = 10;
      const botCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, botLen, 18), pipeMat);
      botCyl.position.y = botTopY - botLen / 2;
      botCyl.castShadow = true;
      const botRim = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.4, 18), collarMat);
      botRim.position.y = botTopY - 0.2;
      grp.add(botCyl, botRim);

      let coinMesh: THREE.Group | null = null;
      if (Math.random() < 0.65) {
        coinMesh = createCoin3D(0xfacc15);
        coinMesh.position.set(0, gapY, 0);
        grp.add(coinMesh);
      }

      pipesGroup.add(grp);
      simRef.current.pipes.push({
        x: 8.5,
        gapY,
        gapH,
        passed: false,
        coinCollected: false,
        group: grp,
        coinMesh,
      });
    };

    const clearPipes = () => {
      for (const p of simRef.current.pipes) {
        pipesGroup.remove(p.group);
      }
      simRef.current.pipes = [];
    };
    sceneActionsRef.current = { clearPipes, burst };

    const leftWing = bird.getObjectByName('leftWing');
    const rightWing = bird.getObjectByName('rightWing');

    stage.setOnFrame((dt, elapsed) => {
      const s = simRef.current;

      // Animate clouds
      for (const c of clouds) {
        c.position.x -= dt * 0.9;
        if (c.position.x < -14) c.position.x = 14;
      }

      // Wing flap animation
      const wingAmp = s.status === 'playing' ? Math.sin(elapsed * 20) * 0.65 : Math.sin(elapsed * 6) * 0.3;
      if (leftWing) leftWing.rotation.x = wingAmp;
      if (rightWing) rightWing.rotation.x = -wingAmp;

      if (s.status === 'idle') {
        bird.position.y = Math.sin(elapsed * 3.5) * 0.25;
        bird.rotation.z = 0;
      } else if (s.status === 'playing') {
        s.birdVy -= 19.5 * dt;
        s.birdY += s.birdVy * dt;
        bird.position.y = s.birdY;
        bird.rotation.z = Math.max(-0.85, Math.min(0.65, s.birdVy * 0.08));

        s.spawnTimer += dt;
        if (s.spawnTimer >= 1.75) {
          s.spawnTimer = 0;
          spawnPipe3D();
        }

        const birdX = -2.6;
        const birdR = 0.36;

        for (let i = s.pipes.length - 1; i >= 0; i--) {
          const p = s.pipes[i];
          p.x -= 4.1 * dt;
          p.group.position.x = p.x;
          if (p.coinMesh && !p.coinCollected) {
            p.coinMesh.rotation.y = elapsed * 4;
          }

          if (!p.passed && p.x + 0.68 < birdX) {
            p.passed = true;
            s.score += 1;
            setScore(s.score);
            soundManager.playCollect();
          }

          if (p.coinMesh && !p.coinCollected) {
            const dist = Math.hypot(birdX - p.x, s.birdY - p.gapY);
            if (dist < 0.85) {
              p.coinCollected = true;
              p.group.remove(p.coinMesh);
              burst.emit([birdX, s.birdY, 0], 0xfacc15, 14, 5);
              s.coins += 1;
              setCoinsGathered(s.coins);
              soundManager.playCashChime();
            }
          }

          // Pipe collision
          if (birdX + birdR > p.x - 0.68 && birdX - birdR < p.x + 0.68) {
            if (s.birdY + birdR > p.gapY + p.gapH / 2 || s.birdY - birdR < p.gapY - p.gapH / 2) {
              burst.emit([birdX, s.birdY, 0], 0xf97316, 20, 6);
              cbRef.current.triggerGameOver();
              break;
            }
          }

          if (p.x < -10) {
            pipesGroup.remove(p.group);
            s.pipes.splice(i, 1);
          }
        }

        if (s.birdY > 4.4) {
          s.birdY = 4.4;
          s.birdVy = 0;
        }
        if (s.birdY < -4.15) {
          s.birdY = -4.15;
          burst.emit([birdX, s.birdY, 0], 0xf97316, 20, 6);
          cbRef.current.triggerGameOver();
        }
      }

      burst.update(dt);
    });

    return () => {
      burst.dispose();
      stage.dispose();
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-md mx-auto p-2 select-none text-white">
      <div className="w-full flex items-center justify-between gap-2 mb-2.5 bg-neutral-900 border border-neutral-800 rounded-2xl p-2.5 shadow-md">
        <div className="flex items-center gap-2 font-mono text-xs">
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 font-bold">
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            <span>Coins: {coinsGathered}</span>
          </div>
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-bold">
            <Trophy className="w-3.5 h-3.5 text-emerald-400" />
            <span>Best: {currentHighScore}</span>
          </div>
        </div>
        <button
          onClick={restartGame}
          className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-colors border border-neutral-700"
          title="Restart Flight"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 3D Flappy Stage */}
      <div
        onClick={handleFlap}
        className="relative w-full h-[380px] sm:h-[420px] rounded-3xl overflow-hidden border-2 border-neutral-700/80 shadow-2xl cursor-pointer bg-[#0e2a38]"
      >
        <div ref={containerRef} className="w-full h-full" />

        {gameState === 'playing' && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 pointer-events-none px-4 py-1 rounded-full bg-black/70 border border-white/15 font-mono font-black text-2xl text-white">
            {score}
          </div>
        )}

        {gameState === 'idle' && (
          <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center p-6 text-center pointer-events-none">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mb-3 shadow-lg">
              <ArrowUp className="w-7 h-7" />
            </div>
            <h3 className="text-2xl font-black text-white font-display">Tap To Fly 3D</h3>
            <p className="text-xs text-neutral-200 mt-1 max-w-[220px]">
              Tap screen or press Spacebar to flap wings, clear 3D pipes, and grab spinning coins!
            </p>
            <span className="mt-4 px-3 py-1 rounded-full bg-emerald-950/90 text-emerald-300 border border-emerald-500/40 text-[11px] font-mono font-bold">
              +$0.02 / pipe cleared
            </span>
          </div>
        )}

        {gameState === 'gameover' && (
          <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-500/50 text-amber-400 flex items-center justify-center mb-2 shadow-lg">
              <Medal className="w-7 h-7" />
            </div>
            <h3 className="text-2xl font-black text-white font-display">Flight Terminated!</h3>
            <div className="w-full max-w-[220px] bg-neutral-900 border border-neutral-800 rounded-2xl p-3 my-3">
              <div className="flex justify-between items-center text-xs mb-1">
                <span className="text-neutral-400">Pipes Cleared:</span>
                <span className="font-mono font-bold text-white text-base">{score}</span>
              </div>
              <div className="flex justify-between items-center text-xs mb-1">
                <span className="text-neutral-400">Coins Grabbed:</span>
                <span className="font-mono font-bold text-amber-300 text-sm">+{coinsGathered}</span>
              </div>
              <div className="flex justify-between items-center text-xs pt-1.5 border-t border-neutral-800">
                <span className="text-emerald-400 font-bold">Cash Earned:</span>
                <span className="font-mono font-bold text-emerald-400 text-sm">+${cashDrop.toFixed(2)}</span>
              </div>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                restartGame();
              }}
              className="py-2.5 px-6 rounded-xl bg-[#00875a] hover:bg-[#00734c] text-white font-bold text-xs shadow-lg active:scale-95 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Fly Again
            </button>
          </div>
        )}
      </div>

      <div className="w-full mt-2 text-center text-[11px] text-neutral-400">
        Controls: Click, Tap, or Press <kbd className="px-1.5 py-0.5 rounded bg-neutral-800 font-mono text-neutral-300">Space</kbd>
      </div>
    </div>
  );
};
