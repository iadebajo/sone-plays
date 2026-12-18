import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { Play, Sparkles, Flame } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { GameArtworkIcon } from './GameSprites';
import { createGameStage, BurstSystem } from './three/threeUtils';

const COLOR_PALETTE = [
  0xf43f5e, 0xfb7185, 0xec4899, 0xd946ef, 0xa855f7,
  0x8b5cf6, 0x6366f1, 0x3b82f6, 0x0ea5e9, 0x06b6d4,
  0x14b8a6, 0x10b981, 0x22c55e, 0x84cc16, 0xeab308,
  0xf97316, 0xef4444,
];

const SLAB_H = 0.55;

interface FallingDebris {
  mesh: THREE.Mesh;
  vy: number;
  vx: number;
  vz: number;
  vr: number;
  life: number;
}

export const StackTowerGame: React.FC = () => {
  const { recordScore, addToast, stats } = useGame();
  const gameStats = stats['stack-tower'] || { highScore: 0, timesPlayed: 0 };

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [perfectNotice, setPerfectNotice] = useState(false);

  const simRef = useRef({
    playing: false,
    over: false,
    score: 0,
    combo: 0,
    axis: 'x' as 'x' | 'z',
    topX: 0,
    topZ: 0,
    topW: 3.4,
    topD: 3.4,
    moverPos: -4.2,
    moverDir: 1,
    activeMesh: null as THREE.Mesh | null,
    towerMeshes: [] as THREE.Mesh[],
    debris: [] as FallingDebris[],
  });

  const sceneActionsRef = useRef<{
    resetTower: () => void;
    dropBlock: () => void;
  }>({ resetTower: () => {}, dropBlock: () => {} });

  const finishTower = useCallback(
    (finalScore: number) => {
      if (simRef.current.over) return;
      simRef.current.over = true;
      simRef.current.playing = false;
      setGameOver(true);
      setIsPlaying(false);
      soundManager.playGameOver();
      recordScore('stack-tower', finalScore);
      addToast({
        type: 'cash_reward',
        title: 'Stack Skyscraper Complete!',
        subtitle: `Built ${finalScore} floors high! Real cash bounty added.`,
        cash: finalScore >= 25 ? 0.5 : finalScore >= 12 ? 0.3 : 0.15,
        coins: finalScore * 10,
      });
    },
    [addToast, recordScore]
  );

  const cbRef = useRef({ finishTower });
  cbRef.current = { finishTower };

  const startGame = useCallback(() => {
    soundManager.playClick();
    sceneActionsRef.current.resetTower();
    setScore(0);
    setCombo(0);
    setPerfectNotice(false);
    setGameOver(false);
    setIsPlaying(true);
  }, []);

  const dropBlock = useCallback(() => {
    if (!simRef.current.playing || simRef.current.over) return;
    sceneActionsRef.current.dropBlock();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        if (!simRef.current.playing) startGame();
        else dropBlock();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dropBlock, startGame]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const stage = createGameStage(container, {
      background: 0x160826,
      fogColor: 0x160826,
      fogDensity: 0.016,
      cameraPos: [7.2, 7.2, 7.2],
      lookAt: [0, 1.5, 0],
      rimLightColor: 0xf43f5e,
    });
    const burst = new BurstSystem(stage.scene);

    // Base pedestal
    const pedestal = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 2.5, 4.2),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.35 })
    );
    pedestal.position.y = -1.25;
    pedestal.receiveShadow = true;
    stage.scene.add(pedestal);

    const towerGroup = new THREE.Group();
    stage.scene.add(towerGroup);

    const makeSlab = (w: number, d: number, colorHex: number): THREE.Mesh => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w, SLAB_H, d),
        new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.28, metalness: 0.18 })
      );
      m.castShadow = true;
      m.receiveShadow = true;
      return m;
    };

    const spawnNextMover = () => {
      const s = simRef.current;
      const idx = s.towerMeshes.length;
      const col = COLOR_PALETTE[idx % COLOR_PALETTE.length];
      const mover = makeSlab(s.topW, s.topD, col);
      s.axis = idx % 2 === 1 ? 'z' : 'x';
      s.moverPos = -4.5;
      s.moverDir = 1;
      const y = idx * SLAB_H + SLAB_H / 2;
      mover.position.set(s.axis === 'x' ? s.moverPos : s.topX, y, s.axis === 'z' ? s.moverPos : s.topZ);
      towerGroup.add(mover);
      s.activeMesh = mover;
    };

    const resetTower = () => {
      const s = simRef.current;
      for (const m of s.towerMeshes) {
        towerGroup.remove(m);
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
      if (s.activeMesh) {
        towerGroup.remove(s.activeMesh);
        s.activeMesh.geometry.dispose();
        (s.activeMesh.material as THREE.Material).dispose();
      }
      for (const deb of s.debris) {
        towerGroup.remove(deb.mesh);
        deb.mesh.geometry.dispose();
        (deb.mesh.material as THREE.Material).dispose();
      }

      s.towerMeshes = [];
      s.debris = [];
      s.activeMesh = null;
      s.playing = true;
      s.over = false;
      s.score = 0;
      s.combo = 0;
      s.topX = 0;
      s.topZ = 0;
      s.topW = 3.4;
      s.topD = 3.4;

      const base = makeSlab(3.4, 3.4, COLOR_PALETTE[0]);
      base.position.set(0, SLAB_H / 2, 0);
      towerGroup.add(base);
      s.towerMeshes.push(base);
      spawnNextMover();
    };

    const dropAction = () => {
      const s = simRef.current;
      if (!s.activeMesh) return;

      const level = s.towerMeshes.length;
      const y = level * SLAB_H + SLAB_H / 2;
      const delta = s.axis === 'x' ? s.moverPos - s.topX : s.moverPos - s.topZ;
      const absDelta = Math.abs(delta);
      const limit = s.axis === 'x' ? s.topW : s.topD;

      if (absDelta >= limit) {
        // Missed completely
        const fallMesh = s.activeMesh;
        s.activeMesh = null;
        s.debris.push({
          mesh: fallMesh,
          vy: -1,
          vx: s.axis === 'x' ? Math.sign(delta) * 1.5 : 0,
          vz: s.axis === 'z' ? Math.sign(delta) * 1.5 : 0,
          vr: 3,
          life: 1.5,
        });
        cbRef.current.finishTower(s.score);
        return;
      }

      const col = COLOR_PALETTE[level % COLOR_PALETTE.length];
      towerGroup.remove(s.activeMesh);
      s.activeMesh.geometry.dispose();
      (s.activeMesh.material as THREE.Material).dispose();
      s.activeMesh = null;

      if (absDelta < 0.16) {
        // Perfect snap!
        soundManager.playCashChime();
        s.combo += 1;
        setCombo(s.combo);
        setPerfectNotice(true);
        setTimeout(() => setPerfectNotice(false), 600);
        if (s.combo >= 4) {
          s.topW = Math.min(3.6, s.topW + 0.18);
          s.topD = Math.min(3.6, s.topD + 0.18);
        }
        const placed = makeSlab(s.topW, s.topD, col);
        placed.position.set(s.topX, y, s.topZ);
        towerGroup.add(placed);
        s.towerMeshes.push(placed);
        burst.emit([s.topX, y, s.topZ], 0xfacc15, 16, 4.5);
      } else {
        // Trim overhanging piece into falling 3D debris
        soundManager.playMove();
        s.combo = 0;
        setCombo(0);

        if (s.axis === 'x') {
          const newW = s.topW - absDelta;
          const newX = s.topX + delta / 2;
          const placed = makeSlab(newW, s.topD, col);
          placed.position.set(newX, y, s.topZ);
          towerGroup.add(placed);
          s.towerMeshes.push(placed);

          const cutMesh = makeSlab(absDelta, s.topD, col);
          const cutX = delta > 0 ? newX + newW / 2 + absDelta / 2 : newX - newW / 2 - absDelta / 2;
          cutMesh.position.set(cutX, y, s.topZ);
          towerGroup.add(cutMesh);
          s.debris.push({ mesh: cutMesh, vy: 0, vx: Math.sign(delta) * 2.2, vz: 0, vr: Math.sign(delta) * 4, life: 1.5 });

          s.topW = newW;
          s.topX = newX;
        } else {
          const newD = s.topD - absDelta;
          const newZ = s.topZ + delta / 2;
          const placed = makeSlab(s.topW, newD, col);
          placed.position.set(s.topX, y, newZ);
          towerGroup.add(placed);
          s.towerMeshes.push(placed);

          const cutMesh = makeSlab(s.topW, absDelta, col);
          const cutZ = delta > 0 ? newZ + newD / 2 + absDelta / 2 : newZ - newD / 2 - absDelta / 2;
          cutMesh.position.set(s.topX, y, cutZ);
          towerGroup.add(cutMesh);
          s.debris.push({ mesh: cutMesh, vy: 0, vx: 0, vz: Math.sign(delta) * 2.2, vr: Math.sign(delta) * 4, life: 1.5 });

          s.topD = newD;
          s.topZ = newZ;
        }
      }

      s.score += 1;
      setScore(s.score);
      spawnNextMover();
    };

    sceneActionsRef.current = { resetTower, dropBlock: dropAction };

    let camHeight = 7.2;
    let lookY = 1.5;

    stage.setOnFrame((dt, elapsed) => {
      const s = simRef.current;

      if (s.playing && !s.over && s.activeMesh) {
        const speed = 5.2 + Math.min(4.5, s.score * 0.14);
        s.moverPos += s.moverDir * speed * dt;
        if (s.moverPos > 4.5) {
          s.moverPos = 4.5;
          s.moverDir = -1;
        } else if (s.moverPos < -4.5) {
          s.moverPos = -4.5;
          s.moverDir = 1;
        }
        if (s.axis === 'x') s.activeMesh.position.x = s.moverPos;
        else s.activeMesh.position.z = s.moverPos;
      }

      // Falling trimmed debris physics
      for (let i = s.debris.length - 1; i >= 0; i--) {
        const d = s.debris[i];
        d.life -= dt;
        d.vy -= 18 * dt;
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        d.mesh.rotation.x += d.vr * dt;
        d.mesh.rotation.z += d.vr * 0.6 * dt;
        if (d.life <= 0) {
          towerGroup.remove(d.mesh);
          d.mesh.geometry.dispose();
          (d.mesh.material as THREE.Material).dispose();
          s.debris.splice(i, 1);
        }
      }

      // Smoothly elevate isometric camera as tower grows
      const desiredY = Math.max(7.2, s.towerMeshes.length * SLAB_H + 5.6);
      const desiredLookY = Math.max(1.5, s.towerMeshes.length * SLAB_H - 0.8);
      camHeight += (desiredY - camHeight) * Math.min(1, dt * 5);
      lookY += (desiredLookY - lookY) * Math.min(1, dt * 5);
      stage.camera.position.set(
        7.2 + Math.sin(elapsed * 0.25) * 0.5,
        camHeight,
        7.2 + Math.cos(elapsed * 0.25) * 0.5
      );
      stage.camera.lookAt(0, lookY, 0);

      burst.update(dt);
    });

    return () => {
      burst.dispose();
      stage.dispose();
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-md mx-auto p-2 sm:p-3 select-none">
      <div className="w-full flex items-center justify-between mb-3 bg-neutral-900 border border-neutral-800 p-3 rounded-2xl">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-rose-500/15 border border-rose-500/30 p-1 flex items-center justify-center">
            <GameArtworkIcon gameId="stack-tower" className="w-full h-full" />
          </div>
          <div>
            <span className="text-[10px] text-neutral-400 font-bold uppercase block leading-tight">Floors</span>
            <span className="text-base font-black text-rose-400 font-mono tabular-nums">{score}</span>
          </div>
        </div>

        {combo > 1 && (
          <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-300 text-xs font-bold">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span>{combo}x Perfect!</span>
          </div>
        )}

        <div className="text-right">
          <span className="text-[10px] text-neutral-400 block leading-tight">Best Tower</span>
          <span className="text-xs font-black text-emerald-400 font-mono">{gameStats.highScore}</span>
        </div>
      </div>

      {perfectNotice && (
        <div className="mb-2 px-4 py-1 rounded-full bg-gradient-to-r from-amber-400 to-rose-500 text-white text-xs font-black shadow-md flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          <span>PERFECT DROP!</span>
        </div>
      )}

      {/* Isometric 3D Stage */}
      <div
        onClick={() => {
          if (!isPlaying) startGame();
          else dropBlock();
        }}
        className="relative w-full h-[380px] sm:h-[410px] bg-[#160826] rounded-3xl border-2 border-purple-500/30 overflow-hidden shadow-2xl cursor-pointer"
      >
        <div ref={containerRef} className="w-full h-full" />

        {(!isPlaying || gameOver) && (
          <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 text-center z-20">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-rose-500 to-purple-600 flex items-center justify-center shadow-xl mb-3 p-2.5">
              <GameArtworkIcon gameId="stack-tower" className="w-full h-full" />
            </div>
            <h2 className="text-2xl font-black text-white font-display">Stack Skyscraper 3D</h2>
            <span className="text-xs text-rose-300 font-semibold mb-2">True Isometric 3D Tower Stacker</span>
            <p className="text-xs text-neutral-300 max-w-xs mb-4">
              Tap to drop alternating X/Z 3D slabs. Trim overhangs cleanly and chain perfect drops!
            </p>
            {gameOver && (
              <div className="bg-neutral-900 border border-neutral-800 p-3 rounded-xl mb-4 w-full max-w-xs">
                <span className="text-xs text-neutral-400 block">Height Achieved</span>
                <span className="text-2xl font-black text-rose-400 font-mono">{score} Floors</span>
              </div>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                startGame();
              }}
              className="px-8 py-3 bg-gradient-to-r from-rose-500 to-purple-600 hover:from-rose-400 hover:to-purple-500 active:scale-95 text-white font-black text-sm rounded-2xl shadow-xl flex items-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              {gameOver ? 'Build Again' : 'Start Stacking'}
            </button>
          </div>
        )}
      </div>

      {isPlaying && (
        <button
          onClick={dropBlock}
          className="w-full mt-3 py-4 bg-gradient-to-r from-rose-600 to-purple-600 active:scale-95 text-white font-black text-sm rounded-2xl shadow-lg border border-rose-400/30 flex items-center justify-center gap-2"
        >
          <span>TAP TO DROP SLAB (Spacebar)</span>
        </button>
      )}
    </div>
  );
};
