import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { Play, ArrowLeft, ArrowRight, Flame } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { GameArtworkIcon } from './GameSprites';
import { createGameStage, BurstSystem } from './three/threeUtils';

interface FloorData {
  level: number;
  y: number;
  gapStart: number; // radians
  gapWidth: number; // radians
  hazardStart: number; // radians
  hazardWidth: number; // radians
  color: number;
  group: THREE.Group;
}

const FLOOR_SPACING = 2.6;
const TOWER_COLORS = [0xf59e0b, 0x3b82f6, 0x10b981, 0x8b5cf6, 0xec4899, 0x06b6d4];

function buildHelixDisc(
  gapStart: number,
  gapWidth: number,
  hazardStart: number,
  hazardWidth: number,
  color: number
): THREE.Group {
  const grp = new THREE.Group();
  const segments = 16;
  const arcStep = (Math.PI * 2) / segments;
  const safeMat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.2 });
  const hazardMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xb91c1c,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.3,
  });

  const angleDist = (a: number, b: number) => {
    const d = ((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return Math.abs(d);
  };

  for (let i = 0; i < segments; i++) {
    const a0 = i * arcStep;
    const mid = a0 + arcStep / 2;
    if (angleDist(mid, gapStart) < gapWidth / 2) continue;

    const isHazard = angleDist(mid, hazardStart) < hazardWidth / 2;
    const shape = new THREE.Shape();
    const rIn = 0.72;
    const rOut = 2.35;
    shape.absarc(0, 0, rOut, a0 + 0.02, a0 + arcStep - 0.02, false);
    shape.absarc(0, 0, rIn, a0 + arcStep - 0.02, a0 + 0.02, true);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 2 });
    geo.rotateX(Math.PI / 2);
    const mesh = new THREE.Mesh(geo, isHazard ? hazardMat : safeMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    grp.add(mesh);
  }
  return grp;
}

export const HelixJumpGame: React.FC = () => {
  const { recordScore, addToast, stats } = useGame();
  const gameStats = stats['helix-jump'] || { highScore: 0, timesPlayed: 0 };

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [floorsCleared, setFloorsCleared] = useState(0);
  const [isFireball, setIsFireball] = useState(false);

  const simRef = useRef({
    playing: false,
    over: false,
    towerRot: 0,
    targetRot: 0,
    ballY: 1.4,
    ballVy: 0,
    currentFloor: 0,
    dropStreak: 0,
    score: 0,
    floorsCleared: 0,
    floors: [] as FloorData[],
    rotDir: 0,
  });

  const sceneActionsRef = useRef<{ rebuildTower: () => void }>({ rebuildTower: () => {} });

  const endGame = useCallback(
    (cleared: number, finalScore: number) => {
      if (simRef.current.over) return;
      simRef.current.over = true;
      simRef.current.playing = false;
      soundManager.playGameOver();
      setGameOver(true);
      setIsPlaying(false);
      recordScore('helix-jump', finalScore);
      addToast({
        type: 'cash_reward',
        title: 'Helix Jump Ended',
        subtitle: `Landed on hazard sector! Cleared ${cleared} floors. Score: ${finalScore}`,
        cash: finalScore >= 400 ? 0.4 : 0.2,
        coins: Math.floor(finalScore / 5),
      });
    },
    [addToast, recordScore]
  );

  const cbRef = useRef({ endGame });
  cbRef.current = { endGame };

  const startGame = useCallback(() => {
    soundManager.playClick();
    simRef.current.towerRot = 0;
    simRef.current.targetRot = 0;
    simRef.current.ballY = 1.4;
    simRef.current.ballVy = 0;
    simRef.current.currentFloor = 0;
    simRef.current.dropStreak = 0;
    simRef.current.score = 0;
    simRef.current.floorsCleared = 0;
    simRef.current.over = false;
    simRef.current.playing = true;
    sceneActionsRef.current.rebuildTower();
    setScore(0);
    setFloorsCleared(0);
    setIsFireball(false);
    setGameOver(false);
    setIsPlaying(true);
  }, []);

  const rotateLeft = useCallback(() => {
    if (!simRef.current.playing) return;
    simRef.current.targetRot -= 0.48;
  }, []);

  const rotateRight = useCallback(() => {
    if (!simRef.current.playing) return;
    simRef.current.targetRot += 0.48;
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!simRef.current.playing) {
        if (e.code === 'Space' || e.key === 'Enter') startGame();
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') simRef.current.rotDir = -1;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') simRef.current.rotDir = 1;
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'a', 'A', 'ArrowRight', 'd', 'D'].includes(e.key)) {
        simRef.current.rotDir = 0;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [startGame]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const stage = createGameStage(container, {
      background: 0x0b1024,
      fogColor: 0x0b1024,
      fogDensity: 0.018,
      cameraPos: [0, 3.6, 8.2],
      lookAt: [0, 0, 0],
      rimLightColor: 0x22d3ee,
    });
    const burst = new BurstSystem(stage.scene);

    // Central cylinder shaft
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 0.7, 160, 20),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.7 })
    );
    shaft.position.y = -60;
    shaft.receiveShadow = true;
    stage.scene.add(shaft);

    const towerGroup = new THREE.Group();
    stage.scene.add(towerGroup);

    // 3D Composite Bouncing Ball + Fireball Ring
    const ballGroup = new THREE.Group();
    const ballMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.12,
      clearcoat: 1,
    });
    const ballSphere = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), ballMat);
    ballSphere.castShadow = true;
    const fireRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.06, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 1.4 })
    );
    fireRing.rotation.x = Math.PI / 2;
    fireRing.visible = false;
    ballGroup.add(ballSphere, fireRing);
    ballGroup.position.set(0, 1.4, 1.55);
    stage.scene.add(ballGroup);

    const rebuildTower = () => {
      for (const f of simRef.current.floors) towerGroup.remove(f.group);
      simRef.current.floors = [];
      for (let i = 0; i < 45; i++) {
        const y = -i * FLOOR_SPACING;
        const gapStart = Math.random() * Math.PI * 2;
        const gapWidth = 1.25;
        let hazardStart = (gapStart + Math.PI * 0.8 + Math.random() * 1.4) % (Math.PI * 2);
        const hazardWidth = 0.85;
        const color = TOWER_COLORS[i % TOWER_COLORS.length];
        const group = buildHelixDisc(gapStart, gapWidth, hazardStart, hazardWidth, color);
        group.position.y = y;
        towerGroup.add(group);
        simRef.current.floors.push({
          level: i,
          y,
          gapStart,
          gapWidth,
          hazardStart,
          hazardWidth,
          color,
          group,
        });
      }
      towerGroup.rotation.y = 0;
    };
    rebuildTower();
    sceneActionsRef.current = { rebuildTower };

    // Drag to rotate tower smoothly
    let dragging = false;
    let lastClientX = 0;
    const onPointerDown = (e: PointerEvent) => {
      if (!simRef.current.playing) return;
      dragging = true;
      lastClientX = e.clientX;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging || !simRef.current.playing) return;
      const dx = e.clientX - lastClientX;
      lastClientX = e.clientX;
      simRef.current.targetRot += dx * 0.012;
    };
    const onPointerUp = () => {
      dragging = false;
    };
    const dom = stage.renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const angleDist = (a: number, b: number) => {
      const d = ((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      return Math.abs(d);
    };

    let camY = 3.2;

    stage.setOnFrame((dt, elapsed) => {
      const s = simRef.current;
      if (s.playing && !s.over) {
        if (s.rotDir !== 0) s.targetRot += s.rotDir * 3.4 * dt;
        s.towerRot += (s.targetRot - s.towerRot) * Math.min(1, dt * 14);
        towerGroup.rotation.y = s.towerRot;

        s.ballVy -= 21 * dt;
        s.ballY += s.ballVy * dt;

        const floor = s.floors[s.currentFloor];
        if (floor && s.ballY <= floor.y + 0.34 && s.ballVy < 0) {
          // Ball is at +Z (theta = Math.PI / 2 in local disc XY-rotated space)
          // Because disc was rotated +PI/2 around X, shape angle alpha maps to world angle = Math.PI/2 - s.towerRot
          const localAngle = Math.PI / 2 + s.towerRot;
          const inGap = angleDist(localAngle, floor.gapStart) < floor.gapWidth / 2;

          if (inGap) {
            soundManager.playCashChime();
            burst.emit([0, floor.y + 0.2, 1.55], floor.color, 12, 4.5);
            s.currentFloor += 1;
            s.dropStreak += 1;
            const pts = 50 * s.dropStreak;
            s.score += pts;
            s.floorsCleared += 1;
            setScore(s.score);
            setFloorsCleared(s.floorsCleared);
            const fireball = s.dropStreak >= 3;
            setIsFireball(fireball);
            fireRing.visible = fireball;
            ballMat.color.setHex(fireball ? 0xf97316 : 0x38bdf8);
            ballMat.emissive.setHex(fireball ? 0xea580c : 0x0284c7);
          } else {
            const inHazard = angleDist(localAngle, floor.hazardStart) < floor.hazardWidth / 2;
            if (inHazard && s.dropStreak < 3) {
              burst.emit([0, floor.y + 0.3, 1.55], 0xef4444, 24, 6);
              cbRef.current.endGame(s.floorsCleared, s.score);
              return;
            }
            if (s.dropStreak >= 3) {
              // Fireball shatters disc and bounces cleanly!
              burst.emit([0, floor.y, 1.55], 0xf97316, 20, 6);
              towerGroup.remove(floor.group);
              s.currentFloor += 1;
              s.floorsCleared += 1;
              s.score += 100;
              setScore(s.score);
              setFloorsCleared(s.floorsCleared);
            }
            soundManager.playMove();
            s.ballY = floor.y + 0.34;
            s.ballVy = 7.4;
            s.dropStreak = 0;
            setIsFireball(false);
            fireRing.visible = false;
            ballMat.color.setHex(0x38bdf8);
            ballMat.emissive.setHex(0x0284c7);
          }
        }

        // Smooth camera follow
        const targetCamY = (s.floors[s.currentFloor]?.y ?? 0) + 3.4;
        camY += (targetCamY - camY) * Math.min(1, dt * 6);
        stage.camera.position.y = camY;
        stage.camera.lookAt(0, camY - 2.6, 0);
      } else if (!s.over) {
        towerGroup.rotation.y = elapsed * 0.4;
        ballGroup.position.y = 1.0 + Math.abs(Math.sin(elapsed * 3.5)) * 1.1;
      }

      if (s.playing) {
        ballGroup.position.y = s.ballY;
        fireRing.rotation.z = elapsed * 8;
      }
      burst.update(dt);
    });

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      burst.dispose();
      stage.dispose();
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-md mx-auto p-2 sm:p-3 select-none">
      <div className="w-full flex items-center justify-between mb-3 bg-neutral-900 border border-neutral-800 p-3 rounded-2xl">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/30 p-1 flex items-center justify-center">
            <GameArtworkIcon gameId="helix-jump" className="w-full h-full" />
          </div>
          <div>
            <span className="text-[10px] text-neutral-400 font-bold uppercase block leading-tight">Score</span>
            <span className="text-base font-black text-cyan-400 font-mono tabular-nums">{score}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-cyan-500/10 border border-cyan-500/20 px-3 py-1 rounded-xl">
          {isFireball && <Flame className="w-3.5 h-3.5 text-amber-400" />}
          <span className="text-xs text-neutral-400">Floors:</span>
          <span className="text-sm font-black text-cyan-300 font-mono tabular-nums">{floorsCleared}</span>
        </div>
        <div className="text-right">
          <span className="text-[10px] text-neutral-400 block leading-tight">Best</span>
          <span className="text-xs font-black text-emerald-400 font-mono tabular-nums">{gameStats.highScore}</span>
        </div>
      </div>

      {/* 3D Helix Stage */}
      <div className="relative w-full h-[380px] sm:h-[410px] bg-[#0b1024] rounded-3xl border-2 border-neutral-700 overflow-hidden shadow-2xl">
        <div ref={containerRef} className="w-full h-full" />

        {(!isPlaying || gameOver) && (
          <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 text-center z-20">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-xl mb-3 p-2.5">
              <GameArtworkIcon gameId="helix-jump" className="w-full h-full" />
            </div>
            <h2 className="text-2xl font-black text-white font-display">Helix Spiral Drop 3D</h2>
            <span className="text-xs text-cyan-300 font-semibold mb-2">Drag, Arrow Keys, or Tap Buttons</span>
            <p className="text-xs text-neutral-300 max-w-xs mb-4">
              Rotate the 3D helix column to guide the bouncing sphere through open gaps. Chain 3+ drops for Fireball mode!
            </p>
            {gameOver && (
              <div className="bg-neutral-900 border border-neutral-800 p-3 rounded-xl mb-4 w-full max-w-xs">
                <span className="text-xs text-neutral-400 block">Floors Dropped</span>
                <span className="text-2xl font-black text-cyan-400 font-mono tabular-nums">{floorsCleared}</span>
                <span className="text-xs text-amber-300 block mt-1">Score: {score} pts</span>
              </div>
            )}
            <button
              onClick={startGame}
              className="px-8 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 active:scale-95 text-white font-black text-sm rounded-2xl shadow-xl flex items-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              {gameOver ? 'Play Again' : 'Start 3D Drop'}
            </button>
          </div>
        )}
      </div>

      <div className="w-full mt-3 grid grid-cols-2 gap-3">
        <button
          onClick={rotateLeft}
          className="py-3.5 bg-neutral-900 hover:bg-neutral-800 active:bg-cyan-600 border border-neutral-700 rounded-2xl flex items-center justify-center gap-2 font-bold text-xs text-white"
        >
          <ArrowLeft className="w-4 h-4 text-cyan-400" />
          <span>Rotate Left (A)</span>
        </button>
        <button
          onClick={rotateRight}
          className="py-3.5 bg-neutral-900 hover:bg-neutral-800 active:bg-cyan-600 border border-neutral-700 rounded-2xl flex items-center justify-center gap-2 font-bold text-xs text-white"
        >
          <span>Rotate Right (D)</span>
          <ArrowRight className="w-4 h-4 text-cyan-400" />
        </button>
      </div>
    </div>
  );
};
