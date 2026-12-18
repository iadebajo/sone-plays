import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { Trophy, Play, RotateCcw } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { GameArtworkIcon } from './GameSprites';
import { createGameStage, BurstSystem } from './three/threeUtils';
import { createBuggy3D, createCoin3D, createRunnerAvatar3D } from './three/models3D';

interface GenericArcadeGameProps {
  gameId: string;
  gameTitle: string;
  icon?: string;
  actionVerb: string;
  scoreLabel: string;
}

export const GenericArcadeGame: React.FC<GenericArcadeGameProps> = ({
  gameId,
  gameTitle,
  actionVerb,
  scoreLabel,
}) => {
  const { stats, recordScore, addToast } = useGame();
  const gameStats = stats[gameId] || { highScore: 0, timesPlayed: 0 };

  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [actionCount, setActionCount] = useState(0);
  const [combo, setCombo] = useState(1);

  const containerRef = useRef<HTMLDivElement>(null);
  const burstsRef = useRef<BurstSystem | null>(null);
  const actionPulseRef = useRef(0);
  const comboRef = useRef(1);
  comboRef.current = combo;
  const isPlayingRef = useRef(false);
  isPlayingRef.current = isPlaying;

  const scoreRef = useRef(0);
  const actionCountRef = useRef(0);
  const endedRef = useRef(false);

  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  useEffect(() => {
    actionCountRef.current = actionCount;
  }, [actionCount]);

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
      soundManager.playCashChime();
      const finalScore = scoreRef.current + actionCountRef.current * 15;
      recordScore(gameId, finalScore);
      addToast({
        type: 'cash_reward',
        title: `${gameTitle} Completed!`,
        subtitle: `Score: ${finalScore} ${scoreLabel}. Cash reward added!`,
        cash: 0.35,
        xp: 50,
      });
    }
  }, [isPlaying, timeLeft, gameId, gameTitle, scoreLabel, recordScore, addToast]);

  const handleAction = useCallback(() => {
    if (!isPlayingRef.current) return;
    soundManager.playClick();
    actionPulseRef.current = 1;
    setActionCount((prev) => prev + 1);
    const activeCombo = comboRef.current;
    setScore((prev) => prev + 25 * activeCombo);
    if (Math.random() > 0.7) {
      setCombo((prev) => Math.min(prev + 1, 5));
    }
    burstsRef.current?.emit(new THREE.Vector3(0, 1.1, 0), 0x10b981, 18, 4.5);
  }, []);

  const handleActionRef = useRef(handleAction);
  handleActionRef.current = handleAction;

  useEffect(() => {
    if (!containerRef.current) return;

    const stage = createGameStage(containerRef.current, {
      background: 0x060b14,
      fogDensity: 0.035,
      cameraPos: [0, 2.5, 5.4],
      fov: 42,
      orbitControls: false,
    });

    // Arena Pedestal
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(2.3, 2.6, 0.25, 32),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.55 })
    );
    disc.position.y = -0.15;
    disc.receiveShadow = true;
    stage.scene.add(disc);

    const glowRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.25, 0.055, 10, 36),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.75 })
    );
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.y = -0.02;
    stage.scene.add(glowRing);

    // Custom 3D Centerpiece based on gameId
    const hero = new THREE.Group();
    let projectile: THREE.Mesh | null = null;
    if (gameId === 'basketball-hoops') {
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 0.12), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 }));
      board.position.set(0, 1.85, -0.7);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 10, 24), new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.3 }));
      rim.rotation.x = Math.PI / 2;
      rim.position.set(0, 1.45, -0.3);
      projectile = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 18), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 }));
      projectile.position.set(0, 0.35, 1.1);
      hero.add(board, rim, projectile);
    } else if (gameId === 'asphalt-drift') {
      const car = createBuggy3D();
      car.scale.setScalar(1.3);
      hero.add(car);
    } else if (gameId === 'tower-defense' || gameId === 'clash-royale' || gameId === 'plants-zombies') {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 1.6, 12), new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4, metalness: 0.4 }));
      tower.position.y = 0.8;
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.75, 12), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.25 }));
      crown.position.y = 1.95;
      projectile = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.9 }));
      projectile.position.set(0, 1.4, 0.5);
      hero.add(tower, crown, projectile);
    } else if (gameId === 'bubble-shooter' || gameId === 'match-3') {
      const colors = [0xec4899, 0x38bdf8, 0xa855f7, 0x22c55e, 0xfacc15];
      colors.forEach((col, i) => {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 16), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.3, roughness: 0.15 }));
        const a = (i * Math.PI * 2) / colors.length;
        orb.position.set(Math.cos(a) * 0.75, 0.9 + (i % 2) * 0.35, Math.sin(a) * 0.75);
        hero.add(orb);
      });
    } else if (gameId === 'solitaire') {
      [-0.6, 0, 0.6].forEach((x, idx) => {
        const card = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.25, 0.08), new THREE.MeshStandardMaterial({ color: idx === 1 ? 0xef4444 : 0xf8fafc, roughness: 0.3 }));
        card.position.set(x, 0.9 + (idx === 1 ? 0.15 : 0), idx * 0.15);
        card.rotation.z = (idx - 1) * -0.18;
        hero.add(card);
      });
    } else if (gameId === 'jetpack-runner' || gameId === 'brawl-stars' || gameId === 'pubg-survival' || gameId === 'talking-tom') {
      const runner = createRunnerAvatar3D(0x10b981, 0x38bdf8);
      runner.scale.setScalar(1.35);
      hero.add(runner);
    } else {
      const coin = createCoin3D(0xfacc15);
      coin.scale.setScalar(2.4);
      coin.position.y = 1.05;
      hero.add(coin);
    }

    stage.scene.add(hero);
    const bursts = new BurstSystem(stage.scene);
    burstsRef.current = bursts;

    const dom = stage.renderer.domElement;
    const onPointerDown = () => {
      handleActionRef.current();
    };
    dom.addEventListener('pointerdown', onPointerDown);

    stage.setOnFrame((dt, elapsed) => {
      const c = comboRef.current;
      hero.rotation.y += dt * (0.8 + c * 0.35);
      if (actionPulseRef.current > 0) {
        actionPulseRef.current = Math.max(0, actionPulseRef.current - dt * 4);
        const s = 1 + Math.sin(actionPulseRef.current * Math.PI) * 0.25;
        hero.scale.setScalar(s);
        if (projectile) {
          const p = 1 - actionPulseRef.current;
          projectile.position.set(0, 0.35 + Math.sin(p * Math.PI) * 1.65, 1.1 - p * 1.45);
        }
      } else {
        hero.scale.setScalar(1);
        hero.position.y = Math.sin(elapsed * 2.5) * 0.08;
      }
      bursts.update(dt);
    });

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      stage.dispose();
    };
  }, [gameId]);

  const startGame = () => {
    soundManager.playClick();
    endedRef.current = false;
    scoreRef.current = 0;
    actionCountRef.current = 0;
    setIsPlaying(true);
    setScore(0);
    setTimeLeft(30);
    setActionCount(0);
    setCombo(1);
  };

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-md mx-auto p-3 text-center select-none">
      {/* Game Title & Header */}
      <div className="mb-3 flex items-center justify-between w-full bg-neutral-900/90 border border-neutral-800 px-3.5 py-2.5 rounded-2xl">
        <div className="flex items-center gap-2.5 text-left">
          <div className="w-9 h-9 rounded-xl bg-neutral-950 border border-neutral-700 p-1.5 flex items-center justify-center">
            <GameArtworkIcon gameId={gameId} className="w-full h-full" />
          </div>
          <div>
            <h3 className="text-sm font-black text-white font-display leading-tight">{gameTitle} 3D</h3>
            <p className="text-[11px] text-neutral-400">
              Best: <strong className="text-amber-400 font-mono tabular-nums">{gameStats.highScore}</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono font-bold tabular-nums">
          <span className="text-rose-400">{timeLeft}s</span>
          <span className="text-amber-400">x{combo}</span>
          <span className="text-emerald-400">{score}</span>
        </div>
      </div>

      {/* 3D Interactive Arcade Arena */}
      <div className="relative w-full h-64 rounded-3xl overflow-hidden border-2 border-emerald-500/30 bg-[#060b14] mb-3 shadow-2xl">
        <div ref={containerRef} className="w-full h-full cursor-pointer" />

        {!isPlaying && timeLeft === 30 && (
          <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 text-center z-20">
            <p className="text-xs text-neutral-300 max-w-xs mb-4">
              Tap the 3D arena or trigger button rapidly to build combo multipliers before the 30-second timer runs out!
            </p>
            <button
              onClick={startGame}
              className="px-6 py-3 bg-[#00875a] hover:bg-[#00734c] text-white font-bold rounded-2xl shadow-lg transition-transform active:scale-95 flex items-center justify-center gap-2 text-sm"
            >
              <Play className="w-4 h-4 fill-current" /> Start {gameTitle}
            </button>
          </div>
        )}

        {!isPlaying && timeLeft === 0 && (
          <div className="absolute inset-0 bg-black/88 flex flex-col items-center justify-center p-6 text-center z-20">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 mx-auto flex items-center justify-center mb-2">
              <Trophy className="w-6 h-6 text-amber-400" />
            </div>
            <h4 className="text-lg font-black text-white">Match Complete!</h4>
            <p className="text-xs text-neutral-300 mt-1 mb-4">
              Final Score: <strong className="text-emerald-400 font-mono tabular-nums text-sm">{score + actionCount * 15}</strong>
            </p>
            <button
              onClick={startGame}
              className="px-6 py-2.5 bg-[#00875a] hover:bg-[#00734c] text-white font-bold rounded-xl shadow-md transition-transform active:scale-95 flex items-center justify-center gap-2 text-xs"
            >
              <RotateCcw className="w-4 h-4" /> Play Again
            </button>
          </div>
        )}
      </div>

      {isPlaying && (
        <button
          onClick={handleAction}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-[#00875a] hover:from-emerald-400 hover:to-[#00734c] text-white font-black text-sm shadow-xl transition-transform active:scale-95 uppercase tracking-wider font-display"
        >
          {actionVerb} (+{25 * combo} pts)
        </button>
      )}
    </div>
  );
};
