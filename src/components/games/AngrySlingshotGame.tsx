import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { Play } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { GameArtworkIcon, GameSprite } from './GameSprites';
import { createGameStage, makeWoodTexture, BurstSystem } from './three/threeUtils';
import { createBird3D } from './three/models3D';

interface Block3D {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  destroyed: boolean;
  type: 'wood' | 'pig';
  mesh: THREE.Object3D;
}

const SLING_ORIGIN = new THREE.Vector3(-4.2, -0.3, 0);

function createPig3D(): THREE.Group {
  const g = new THREE.Group();
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.35 });
  const darkGreenMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), greenMat);
  body.castShadow = true;
  g.add(body);
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.14, 12), darkGreenMat);
  snout.rotation.z = Math.PI / 2;
  snout.position.set(-0.36, -0.02, 0.1);
  g.add(snout);
  for (const z of [-0.15, 0.15]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), greenMat);
    ear.position.set(0.05, 0.38, z);
    g.add(ear);
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), eyeMat);
    ew.position.set(-0.3, 0.12, z);
    const ep = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), pupilMat);
    ep.position.set(-0.37, 0.12, z);
    g.add(ew, ep);
  }
  return g;
}

export const AngrySlingshotGame: React.FC = () => {
  const { recordScore, addToast, stats } = useGame();
  const gameStats = stats['angry-slingshot'] || { highScore: 0, timesPlayed: 0 };

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [shotsLeft, setShotsLeft] = useState(4);
  const [score, setScore] = useState(0);

  const simRef = useRef({
    playing: false,
    over: false,
    shotsLeft: 4,
    score: 0,
    birdActive: false,
    birdPos: SLING_ORIGIN.clone(),
    birdVel: new THREE.Vector3(),
    dragging: false,
    pullPos: SLING_ORIGIN.clone(),
    blocks: [] as Block3D[],
  });

  const sceneActionsRef = useRef<{ rebuildFortress: () => void }>({ rebuildFortress: () => {} });

  const finishGame = useCallback(
    (victory: boolean) => {
      if (simRef.current.over) return;
      simRef.current.over = true;
      simRef.current.playing = false;
      setGameOver(true);
      setIsPlaying(false);
      if (victory) soundManager.playLevelUp();
      else soundManager.playGameOver();

      const finalScore = simRef.current.score + (victory ? 1000 : 0);
      setScore(finalScore);
      recordScore('angry-slingshot', finalScore);
      addToast({
        type: 'cash_reward',
        title: victory ? 'Target Fortress Demolished!' : 'Fortress Slingshot Over',
        subtitle: `Score: ${finalScore} pts · ${victory ? '3-Star Clear!' : 'Try another angle!'}`,
        cash: victory ? 0.6 : 0.25,
        coins: Math.floor(finalScore / 10),
      });
    },
    [addToast, recordScore]
  );

  const cbRef = useRef({ finishGame });
  cbRef.current = { finishGame };

  const startGame = useCallback(() => {
    soundManager.playClick();
    simRef.current.playing = true;
    simRef.current.over = false;
    simRef.current.shotsLeft = 4;
    simRef.current.score = 0;
    simRef.current.birdActive = false;
    simRef.current.birdPos.copy(SLING_ORIGIN);
    simRef.current.pullPos.copy(SLING_ORIGIN);
    simRef.current.dragging = false;
    sceneActionsRef.current.rebuildFortress();
    setShotsLeft(4);
    setScore(0);
    setGameOver(false);
    setIsPlaying(true);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const stage = createGameStage(container, {
      background: 0x1e3a5f,
      fogColor: 0x1e3a5f,
      fogDensity: 0.012,
      cameraPos: [0, 1.4, 13.5],
      lookAt: [0, -0.3, 0],
      rimLightColor: 0x38bdf8,
    });
    const burst = new BurstSystem(stage.scene);

    // 3D Grass Meadow Diorama
    const meadow = new THREE.Mesh(
      new THREE.BoxGeometry(28, 2, 10),
      new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.85 })
    );
    meadow.position.set(0, -3.5, 0);
    meadow.receiveShadow = true;
    stage.scene.add(meadow);

    const grassTop = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.25, 10.1),
      new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.75 })
    );
    grassTop.position.set(0, -2.4, 0);
    grassTop.receiveShadow = true;
    stage.scene.add(grassTop);

    // 3D Wooden Y-Slingshot
    const woodTex = makeWoodTexture('#78350f', '#451a03');
    const slingMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.75 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.8, 10), slingMat);
    post.position.set(SLING_ORIGIN.x, -1.5, 0);
    post.castShadow = true;
    stage.scene.add(post);

    for (const z of [-0.36, 0.36]) {
      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.9, 8), slingMat);
      fork.position.set(SLING_ORIGIN.x, -0.45, z);
      fork.rotation.x = z < 0 ? -0.38 : 0.38;
      stage.scene.add(fork);
    }

    // Elastic slingshot bands
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
    const bandL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 6), bandMat);
    const bandR = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 6), bandMat);
    stage.scene.add(bandL, bandR);

    // 3D Projectile Bird
    const bird = createBird3D(0xef4444, 0xdc2626);
    bird.scale.setScalar(0.8);
    stage.scene.add(bird);

    // 3D Trajectory preview dots
    const dotGroup = new THREE.Group();
    const dotMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.5 });
    const dotGeo = new THREE.SphereGeometry(0.08, 8, 8);
    const dots: THREE.Mesh[] = [];
    for (let i = 0; i < 14; i++) {
      const d = new THREE.Mesh(dotGeo, dotMat);
      d.visible = false;
      dotGroup.add(d);
      dots.push(d);
    }
    stage.scene.add(dotGroup);

    // Fortress blocks group
    const fortGroup = new THREE.Group();
    stage.scene.add(fortGroup);
    const plankMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.7 });

    const addWood = (x: number, y: number, w: number, h: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.85), plankMat);
      mesh.position.set(x, y, 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      fortGroup.add(mesh);
      simRef.current.blocks.push({ x, y, w, h, hp: 2, destroyed: false, type: 'wood', mesh });
    };
    const addPig = (x: number, y: number) => {
      const mesh = createPig3D();
      mesh.position.set(x, y, 0);
      fortGroup.add(mesh);
      simRef.current.blocks.push({ x, y, w: 0.8, h: 0.8, hp: 1, destroyed: false, type: 'pig', mesh });
    };

    const rebuildFortress = () => {
      for (const b of simRef.current.blocks) fortGroup.remove(b.mesh);
      simRef.current.blocks = [];
      addWood(1.8, -1.4, 0.42, 1.8);
      addWood(3.8, -1.4, 0.42, 1.8);
      addWood(2.8, -0.35, 2.7, 0.34);
      addPig(2.8, -1.85);
      addWood(2.1, 0.6, 0.38, 1.55);
      addWood(3.5, 0.6, 0.38, 1.55);
      addWood(2.8, 1.52, 2.0, 0.32);
      addPig(2.8, 2.08);
    };
    rebuildFortress();
    sceneActionsRef.current = { rebuildFortress };

    // Raycast onto Z=0 plane for smooth 3D slingshot pulling
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const intersectPt = new THREE.Vector3();

    const getPlanePoint = (clientX: number, clientY: number): THREE.Vector3 => {
      stage.raycaster.setFromCamera(stage.getPointerNdc(clientX, clientY), stage.camera);
      stage.raycaster.ray.intersectPlane(dragPlane, intersectPt);
      return intersectPt.clone();
    };

    const onDown = (e: PointerEvent) => {
      const s = simRef.current;
      if (!s.playing || s.over || s.birdActive) return;
      const pt = getPlanePoint(e.clientX, e.clientY);
      if (pt.distanceTo(SLING_ORIGIN) < 2.4) {
        s.dragging = true;
        s.pullPos.copy(pt);
      }
    };
    const onMove = (e: PointerEvent) => {
      const s = simRef.current;
      if (!s.dragging) return;
      const pt = getPlanePoint(e.clientX, e.clientY);
      const delta = pt.sub(SLING_ORIGIN);
      const maxPull = 2.4;
      if (delta.length() > maxPull) delta.setLength(maxPull);
      s.pullPos.copy(SLING_ORIGIN).add(delta);
    };
    const onUp = () => {
      const s = simRef.current;
      if (!s.dragging) return;
      s.dragging = false;
      const launch = SLING_ORIGIN.clone().sub(s.pullPos);
      if (launch.length() < 0.25) {
        s.pullPos.copy(SLING_ORIGIN);
        return;
      }
      soundManager.playMove();
      s.birdActive = true;
      s.birdPos.copy(s.pullPos);
      s.birdVel.copy(launch.multiplyScalar(7.6));
      s.pullPos.copy(SLING_ORIGIN);
    };

    const dom = stage.renderer.domElement;
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const alignBand = (band: THREE.Mesh, from: THREE.Vector3, to: THREE.Vector3) => {
      const mid = from.clone().add(to).multiplyScalar(0.5);
      band.position.copy(mid);
      const dist = Math.max(0.01, from.distanceTo(to));
      band.scale.set(1, dist, 1);
      band.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
    };

    stage.setOnFrame((dt) => {
      const s = simRef.current;

      if (s.birdActive) {
        s.birdPos.addScaledVector(s.birdVel, dt);
        s.birdVel.y -= 13.5 * dt;

        // Check block hits
        for (const b of s.blocks) {
          if (b.destroyed) continue;
          if (
            Math.abs(s.birdPos.x - b.x) < b.w / 2 + 0.38 &&
            Math.abs(s.birdPos.y - b.y) < b.h / 2 + 0.38
          ) {
            b.hp -= 1;
            if (b.hp <= 0) {
              b.destroyed = true;
              fortGroup.remove(b.mesh);
              burst.emit([b.x, b.y, 0], b.type === 'pig' ? 0x22c55e : 0xb45309, 16, 6);
              soundManager.playCashChime();
              s.score += b.type === 'pig' ? 500 : 150;
              setScore(s.score);
            } else {
              soundManager.playMove();
            }
            s.birdVel.multiplyScalar(0.55);
          }
        }

        if (s.birdPos.y <= -2.05 || s.birdPos.x > 9.5 || s.birdPos.x < -9.5) {
          s.birdActive = false;
          s.birdPos.copy(SLING_ORIGIN);
          const pigsLeft = s.blocks.some((b) => b.type === 'pig' && !b.destroyed);
          if (!pigsLeft) {
            cbRef.current.finishGame(true);
          } else {
            s.shotsLeft -= 1;
            setShotsLeft(s.shotsLeft);
            if (s.shotsLeft <= 0) cbRef.current.finishGame(false);
          }
        }
      }

      const displayPos = s.birdActive ? s.birdPos : s.dragging ? s.pullPos : SLING_ORIGIN;
      bird.position.copy(displayPos);
      bird.rotation.z = s.birdActive ? Math.atan2(s.birdVel.y, s.birdVel.x) : 0;

      const anchorL = new THREE.Vector3(SLING_ORIGIN.x, -0.08, -0.46);
      const anchorR = new THREE.Vector3(SLING_ORIGIN.x, -0.08, 0.46);
      const bandTarget = s.birdActive ? SLING_ORIGIN : displayPos;
      alignBand(bandL, anchorL, bandTarget);
      alignBand(bandR, anchorR, bandTarget);

      if (s.dragging) {
        const simV = SLING_ORIGIN.clone().sub(s.pullPos).multiplyScalar(7.6);
        const simP = s.pullPos.clone();
        for (let i = 0; i < dots.length; i++) {
          const t = (i + 1) * 0.08;
          dots[i].visible = true;
          dots[i].position.set(
            simP.x + simV.x * t,
            simP.y + simV.y * t - 0.5 * 13.5 * t * t,
            0
          );
        }
      } else {
        for (const d of dots) d.visible = false;
      }

      burst.update(dt);
    });

    return () => {
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      burst.dispose();
      stage.dispose();
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-lg mx-auto p-2 sm:p-3 select-none">
      <div className="w-full flex items-center justify-between mb-3 bg-neutral-900 border border-neutral-800 p-3 rounded-2xl">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-red-500/15 border border-red-500/30 p-1 flex items-center justify-center">
            <GameArtworkIcon gameId="angry-slingshot" className="w-full h-full" />
          </div>
          <div>
            <span className="text-[10px] text-neutral-400 font-bold uppercase block leading-tight">Score</span>
            <span className="text-base font-black text-red-400 font-mono tabular-nums">{score}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 border border-amber-500/20 rounded-xl">
          <span className="text-xs text-neutral-400">Shots:</span>
          <div className="flex items-center gap-0.5">
            {Array.from({ length: shotsLeft }).map((_, i) => (
              <GameSprite key={i} token="bird" className="w-4 h-4" />
            ))}
          </div>
        </div>

        <div className="text-right">
          <span className="text-[10px] text-neutral-400 block leading-tight">Best</span>
          <span className="text-xs font-black text-emerald-400 font-mono tabular-nums">{gameStats.highScore}</span>
        </div>
      </div>

      {/* 3D Diorama Slingshot Stage */}
      <div className="relative w-full h-[350px] sm:h-[380px] rounded-3xl border-2 border-neutral-700 overflow-hidden shadow-2xl bg-[#1e3a5f]">
        <div ref={containerRef} className="w-full h-full cursor-crosshair" />

        {(!isPlaying || gameOver) && (
          <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 text-center z-20">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-red-600 to-amber-500 flex items-center justify-center shadow-xl mb-3 p-2.5">
              <GameArtworkIcon gameId="angry-slingshot" className="w-full h-full" />
            </div>
            <h2 className="text-2xl font-black text-white font-display">Angry Fortress Slingshot 3D</h2>
            <span className="text-xs text-red-300 font-semibold mb-2">3D Physics Demolition Diorama</span>
            <p className="text-xs text-neutral-300 max-w-xs mb-4">
              Drag the 3D bird back in the wooden slingshot to aim your trajectory, then release to shatter the fortress!
            </p>
            {gameOver && (
              <div className="bg-neutral-900 border border-neutral-800 p-3 rounded-xl mb-4 w-full max-w-xs">
                <span className="text-xs text-neutral-400 block">Total Score</span>
                <span className="text-2xl font-black text-red-400 font-mono tabular-nums">{score}</span>
              </div>
            )}
            <button
              onClick={startGame}
              className="px-8 py-3 bg-gradient-to-r from-red-600 to-amber-500 hover:from-red-500 hover:to-amber-400 active:scale-95 text-white font-black text-sm rounded-2xl shadow-xl flex items-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              {gameOver ? 'Try Again' : 'Pull Slingshot'}
            </button>
          </div>
        )}
      </div>

      <p className="text-[11px] text-neutral-400 text-center mt-3">
        Drag the bird backward on the 3D slingshot to aim your trajectory dots, then release to launch!
      </p>
    </div>
  );
};
