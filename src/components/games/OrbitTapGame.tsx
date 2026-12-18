import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { Play, RotateCcw, Trophy, Zap, ShieldAlert } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { GameArtworkIcon } from './GameSprites';
import { createGameStage, BurstSystem } from './three/threeUtils';

interface Barrier {
  angle: number;
  track: 0 | 1;
  width: number;
  mesh: THREE.Mesh;
}

interface Crystal {
  angle: number;
  track: 0 | 1;
  collected: boolean;
  mesh: THREE.Group;
}

const INNER_R = 2.6;
const OUTER_R = 4.3;

export const OrbitTapGame: React.FC = () => {
  const { recordScore, unlockAchievement, stats } = useGame();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [crystalsCount, setCrystalsCount] = useState(0);
  const [highScore, setHighScore] = useState(stats['orbit-tap']?.highScore || 0);

  const gameState = useRef({
    playerTrack: 0 as 0 | 1,
    currentRadius: INNER_R,
    targetRadius: INNER_R,
    barriers: [] as Barrier[],
    crystals: [] as Crystal[],
    rotSpeed: 2.1,
    worldAngle: 0,
    score: 0,
    collectedCrystals: 0,
    alive: false,
    spawnTimer: 0,
  });

  const sceneHelpersRef = useRef<{
    spawnInitial: () => void;
    clearDynamic: () => void;
    burst: BurstSystem | null;
  }>({
    spawnInitial: () => {},
    clearDynamic: () => {},
    burst: null,
  });

  const startGame = useCallback(() => {
    sceneHelpersRef.current.clearDynamic();
    gameState.current = {
      playerTrack: 0,
      currentRadius: INNER_R,
      targetRadius: INNER_R,
      barriers: [],
      crystals: [],
      rotSpeed: 2.1,
      worldAngle: 0,
      score: 0,
      collectedCrystals: 0,
      alive: true,
      spawnTimer: 0,
    };
    sceneHelpersRef.current.spawnInitial();
    setScore(0);
    setCrystalsCount(0);
    setIsGameOver(false);
    setIsPlaying(true);
  }, []);

  const flipTrack = useCallback(() => {
    if (!gameState.current.alive) {
      startGame();
      return;
    }
    soundManager.playClick();
    unlockAchievement('orbit-first-flip');
    const next = gameState.current.playerTrack === 0 ? 1 : 0;
    gameState.current.playerTrack = next;
    gameState.current.targetRadius = next === 0 ? INNER_R : OUTER_R;
  }, [startGame, unlockAchievement]);

  const handleGameOver = useCallback(
    (finalScore: number) => {
      gameState.current.alive = false;
      setIsGameOver(true);
      setIsPlaying(false);
      soundManager.playGameOver();
      const { isNewHigh } = recordScore('orbit-tap', finalScore);
      if (isNewHigh && finalScore > highScore) {
        setHighScore(finalScore);
      }
    },
    [highScore, recordScore]
  );

  const cbRef = useRef({ handleGameOver, unlockAchievement });
  cbRef.current = { handleGameOver, unlockAchievement };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ([' ', 'ArrowUp', 'ArrowDown', 'Enter'].includes(e.key)) {
        e.preventDefault();
        flipTrack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flipTrack]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const stage = createGameStage(container, {
      background: 0x070b16,
      fogColor: 0x070b16,
      fogDensity: 0.02,
      cameraPos: [0, 10.5, 7.2],
      lookAt: [0, 0, 0],
      rimLightColor: 0x38bdf8,
    });

    const burst = new BurstSystem(stage.scene);
    const orbitGroup = new THREE.Group();
    stage.scene.add(orbitGroup);

    // Base plate + Dual glowing 3D orbital rings
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(5.6, 6.0, 0.3, 40),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.4 })
    );
    plate.position.y = -0.35;
    plate.receiveShadow = true;
    stage.scene.add(plate);

    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.75,
    });
    for (const r of [INNER_R, OUTER_R]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.06, 10, 64), ringMat);
      ring.rotation.x = Math.PI / 2;
      stage.scene.add(ring);
    }

    // Composite central star reactor core (5 parts)
    const coreGroup = new THREE.Group();
    const coreSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 24, 18),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 1.1,
        roughness: 0.15,
        metalness: 0.3,
      })
    );
    coreGroup.add(coreSphere);
    const gyroMat = new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.5,
      metalness: 0.85,
      roughness: 0.2,
    });
    const gyroA = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.05, 8, 36), gyroMat);
    const gyroB = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.04, 8, 36), gyroMat);
    gyroB.rotation.x = Math.PI / 2;
    coreGroup.add(gyroA, gyroB);
    stage.scene.add(coreGroup);

    // Composite Player Orb Probe (4 parts)
    const playerGroup = new THREE.Group();
    const orbCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 18, 14),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x60a5fa,
        emissiveIntensity: 1.2,
        roughness: 0.1,
      })
    );
    const orbRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.04, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.8 })
    );
    orbRing.rotation.x = Math.PI / 2;
    playerGroup.add(orbCore, orbRing);
    stage.scene.add(playerGroup);

    const barrierMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.4,
    });
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.75,
      roughness: 0.12,
      clearcoat: 1,
    });

    const addBarrierMesh = (angle: number, track: 0 | 1, width: number): Barrier => {
      const r = track === 0 ? INNER_R : OUTER_R;
      const geo = new THREE.TorusGeometry(r, 0.18, 10, 20, width);
      const mesh = new THREE.Mesh(geo, barrierMat);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.y = 0.12;
      orbitGroup.add(mesh);
      return { angle, track, width, mesh };
    };

    const addCrystalMesh = (angle: number, track: 0 | 1): Crystal => {
      const grp = new THREE.Group();
      const oct = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), crystalMat);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 6, 16), crystalMat);
      collar.rotation.x = Math.PI / 2;
      grp.add(oct, collar);
      const r = track === 0 ? INNER_R : OUTER_R;
      grp.position.set(Math.cos(angle) * r, 0.25, Math.sin(angle) * r);
      orbitGroup.add(grp);
      return { angle, track, collected: false, mesh: grp };
    };

    const clearDynamic = () => {
      for (const b of gameState.current.barriers) {
        orbitGroup.remove(b.mesh);
        b.mesh.geometry.dispose();
      }
      for (const c of gameState.current.crystals) {
        orbitGroup.remove(c.mesh);
      }
      gameState.current.barriers = [];
      gameState.current.crystals = [];
    };

    const spawnInitial = () => {
      gameState.current.barriers.push(
        addBarrierMesh(Math.PI * 0.7, 1, 0.32),
        addBarrierMesh(Math.PI * 1.35, 0, 0.32)
      );
      gameState.current.crystals.push(
        addCrystalMesh(Math.PI * 0.45, 0),
        addCrystalMesh(Math.PI * 1.05, 1)
      );
    };

    sceneHelpersRef.current = { spawnInitial, clearDynamic, burst };

    stage.setOnFrame((dt, elapsed) => {
      const s = gameState.current;
      gyroA.rotation.x = elapsed * 1.1;
      gyroA.rotation.y = elapsed * 0.8;
      gyroB.rotation.z = elapsed * 1.4;
      orbRing.rotation.z = elapsed * 4;

      if (s.alive) {
        s.worldAngle += s.rotSpeed * dt;
        s.currentRadius += (s.targetRadius - s.currentRadius) * Math.min(1, dt * 15);
        s.spawnTimer += dt;

        if (s.spawnTimer >= 1.35) {
          s.spawnTimer = 0;
          const nextTrack = Math.random() > 0.5 ? 0 : 1;
          const spawnAngle = -s.worldAngle + Math.PI * 1.75;
          s.barriers.push(addBarrierMesh(spawnAngle, nextTrack, 0.3));
          if (Math.random() < 0.72) {
            s.crystals.push(addCrystalMesh(spawnAngle - 0.28, nextTrack === 0 ? 1 : 0));
          }
          if (s.score % 5 === 0) {
            s.rotSpeed = Math.min(3.8, s.rotSpeed + 0.12);
          }
        }

        // Update barriers & collision at screenAngle = 0
        for (let i = s.barriers.length - 1; i >= 0; i--) {
          const b = s.barriers[i];
          const rad = b.track === 0 ? INNER_R : OUTER_R;
          const screenAngle = b.angle + s.worldAngle;
          b.mesh.rotation.z = -(screenAngle - b.width / 2);

          const normAngle = ((screenAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
          const diff = Math.min(normAngle, Math.PI * 2 - normAngle);
          if (diff < b.width * 0.58 && s.playerTrack === b.track && Math.abs(s.currentRadius - rad) < 0.65) {
            burst.emit([s.currentRadius, 0.3, 0], 0xef4444, 24, 7);
            cbRef.current.handleGameOver(s.score);
            break;
          }

          if (screenAngle > Math.PI * 2.4) {
            orbitGroup.remove(b.mesh);
            b.mesh.geometry.dispose();
            s.barriers.splice(i, 1);
            s.score += 1;
            setScore(s.score);
            if (s.score >= 25) cbRef.current.unlockAchievement('orbit-high-velocity');
          }
        }

        // Update crystals
        for (let i = s.crystals.length - 1; i >= 0; i--) {
          const c = s.crystals[i];
          if (c.collected) continue;
          const rad = c.track === 0 ? INNER_R : OUTER_R;
          const screenAngle = c.angle + s.worldAngle;
          c.mesh.position.set(Math.cos(screenAngle) * rad, 0.28 + Math.sin(elapsed * 5 + i) * 0.08, Math.sin(screenAngle) * rad);
          c.mesh.rotation.y = elapsed * 3;

          const normAngle = ((screenAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
          const diff = Math.min(normAngle, Math.PI * 2 - normAngle);
          if (diff < 0.24 && s.playerTrack === c.track && Math.abs(s.currentRadius - rad) < 0.75) {
            c.collected = true;
            orbitGroup.remove(c.mesh);
            burst.emit([c.mesh.position.x, 0.3, c.mesh.position.z], 0x38bdf8, 12, 5);
            soundManager.playCollect();
            s.score += 2;
            s.collectedCrystals += 1;
            setScore(s.score);
            setCrystalsCount(s.collectedCrystals);
            if (s.collectedCrystals >= 10) {
              cbRef.current.unlockAchievement('orbit-crystal-collector');
            }
          } else if (screenAngle > Math.PI * 2.4) {
            orbitGroup.remove(c.mesh);
            s.crystals.splice(i, 1);
          }
        }
      }

      playerGroup.position.set(s.currentRadius, 0.28, 0);
      burst.update(dt);
    });

    return () => {
      burst.dispose();
      stage.dispose();
    };
  }, []);

  return (
    <div id="orbit-tap-container" className="flex flex-col items-center justify-center w-full max-w-xl mx-auto select-none">
      {/* Top Bar */}
      <div className="flex items-center justify-between w-full mb-3 px-2">
        <div className="flex items-center gap-2">
          <div className="bg-blue-950/60 text-blue-400 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border border-blue-800/40">
            <Zap className="w-3.5 h-3.5 text-blue-400" />
            3D Orbit Reflex
          </div>
          <div className="text-xs text-neutral-400 bg-neutral-800/70 px-2.5 py-1 rounded-md border border-neutral-700/60">
            Shards: <span className="text-cyan-400 font-bold">{crystalsCount}</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <span className="text-[10px] text-neutral-400 uppercase tracking-wider font-semibold block">Score</span>
            <span className="text-xl font-black text-white font-mono">{score}</span>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-neutral-400 uppercase tracking-wider font-semibold flex items-center gap-1 justify-end">
              <Trophy className="w-2.5 h-2.5 text-amber-400" /> Best
            </span>
            <span className="text-xl font-black text-amber-400 font-mono">{highScore}</span>
          </div>
        </div>
      </div>

      {/* 3D WebGL Stage */}
      <div
        id="orbit-canvas-wrapper"
        onClick={flipTrack}
        className="relative w-full h-[360px] sm:h-[400px] bg-[#070b16] rounded-2xl border-2 border-neutral-800 shadow-2xl overflow-hidden cursor-pointer"
      >
        <div ref={containerRef} className="w-full h-full" />

        {!isPlaying && !isGameOver && (
          <div className="absolute inset-0 bg-neutral-950/85 flex flex-col items-center justify-center p-6 text-center z-20">
            <div className="w-16 h-16 rounded-2xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center p-2.5 mb-4">
              <GameArtworkIcon gameId="orbit-tap" className="w-full h-full" />
            </div>
            <h3 className="text-2xl font-bold font-display text-white mb-2">Orbit Pulse 3D</h3>
            <p className="text-neutral-400 text-sm max-w-xs mb-6">
              Tap or press Space to flip orbits! Dodge red laser arcs and collect cyan energy crystals.
            </p>
            <button
              id="start-orbit-btn"
              onClick={(e) => {
                e.stopPropagation();
                startGame();
              }}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-lg flex items-center gap-2 transition-all active:scale-95"
            >
              <Play className="w-5 h-5 fill-current" />
              Tap to Launch
            </button>
          </div>
        )}

        {isGameOver && (
          <div className="absolute inset-0 bg-neutral-950/90 flex flex-col items-center justify-center p-6 text-center z-20">
            <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center mb-2">
              <ShieldAlert className="w-7 h-7 text-rose-400" />
            </div>
            <h3 className="text-2xl font-bold text-white font-display mb-1">Orbit Collapsed</h3>
            <p className="text-neutral-400 text-xs mb-4">Gamer XP has been credited to your profile!</p>

            <div className="flex items-center gap-6 bg-neutral-900 border border-neutral-800 rounded-xl px-5 py-3 mb-6">
              <div>
                <span className="text-[10px] text-neutral-400 uppercase tracking-wider block">Barriers Passed</span>
                <span className="text-2xl font-bold text-white font-mono">{score}</span>
              </div>
              <div className="w-[1px] h-8 bg-neutral-800" />
              <div>
                <span className="text-[10px] text-neutral-400 uppercase tracking-wider block">Best Score</span>
                <span className="text-2xl font-bold text-amber-400 font-mono">{highScore}</span>
              </div>
            </div>

            <button
              id="replay-orbit-btn"
              onClick={(e) => {
                e.stopPropagation();
                startGame();
              }}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-lg flex items-center gap-2 transition-all active:scale-95"
            >
              <RotateCcw className="w-4 h-4" />
              Try Again
            </button>
          </div>
        )}
      </div>

      <button
        id="tap-action-btn"
        onClick={flipTrack}
        className="w-full max-w-xl mt-3 py-3.5 bg-neutral-800/80 hover:bg-neutral-700 active:bg-blue-600 border border-neutral-700 rounded-xl font-bold text-sm tracking-wide text-white transition-all shadow-md flex items-center justify-center gap-2"
      >
        <Zap className="w-4 h-4 text-blue-400" />
        TAP OR SPACE TO FLIP ORBIT
      </button>
    </div>
  );
};
