import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { Play, RotateCcw, Trophy, Zap } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { GameArtworkIcon } from './GameSprites';
import { createGameStage, BurstSystem } from './three/threeUtils';

interface Ball3D {
  x: number;
  z: number;
  vx: number;
  vz: number;
  mesh: THREE.Mesh;
}

interface Brick3D {
  x: number;
  z: number;
  w: number;
  d: number;
  color: number;
  points: number;
  alive: boolean;
  mesh: THREE.Mesh;
}

interface PowerUp3D {
  x: number;
  z: number;
  type: 'wide' | 'multi' | 'bonus';
  alive: boolean;
  mesh: THREE.Mesh;
}

const ARENA_W = 10;
const ARENA_D = 12;

export const BrickBreakerGame: React.FC = () => {
  const { recordScore, unlockAchievement, stats } = useGame();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(stats['brick-breaker']?.highScore || 0);

  const keysRef = useRef({ left: false, right: false });
  const simRef = useRef({
    alive: false,
    paddleX: 0,
    paddleW: 2.4,
    score: 0,
    balls: [] as Ball3D[],
    bricks: [] as Brick3D[],
    powerUps: [] as PowerUp3D[],
  });

  const sceneActionsRef = useRef<{ initLevel: () => void }>({ initLevel: () => {} });

  const handleGameOver = useCallback(
    (finalScore: number) => {
      if (!simRef.current.alive) return;
      simRef.current.alive = false;
      setIsGameOver(true);
      setIsPlaying(false);
      soundManager.playGameOver();
      const { isNewHigh } = recordScore('brick-breaker', finalScore);
      if (isNewHigh && finalScore > highScore) {
        setHighScore(finalScore);
      }
    },
    [highScore, recordScore]
  );

  const cbRef = useRef({ handleGameOver, unlockAchievement });
  cbRef.current = { handleGameOver, unlockAchievement };

  const startGame = useCallback(() => {
    soundManager.playClick();
    sceneActionsRef.current.initLevel();
    setScore(0);
    setIsGameOver(false);
    setIsPlaying(true);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = true;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const stage = createGameStage(container, {
      background: 0x0b081c,
      fogColor: 0x0b081c,
      fogDensity: 0.015,
      cameraPos: [0, 12.5, 9.8],
      lookAt: [0, 0, 0.5],
      rimLightColor: 0xc084fc,
    });
    const burst = new BurstSystem(stage.scene);

    // 3D Arena Floor + Neon Side Walls
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(ARENA_W + 0.6, 0.4, ARENA_D + 0.8),
      new THREE.MeshStandardMaterial({ color: 0x131129, roughness: 0.5, metalness: 0.35 })
    );
    floor.position.y = -0.25;
    floor.receiveShadow = true;
    stage.scene.add(floor);

    const railMat = new THREE.MeshStandardMaterial({
      color: 0x6366f1,
      emissive: 0x4338ca,
      emissiveIntensity: 0.5,
      roughness: 0.25,
      metalness: 0.8,
    });
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.65, ARENA_D + 0.8), railMat);
    leftWall.position.set(-(ARENA_W / 2 + 0.18), 0.15, 0);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.65, ARENA_D + 0.8), railMat);
    rightWall.position.set(ARENA_W / 2 + 0.18, 0.15, 0);
    const topWall = new THREE.Mesh(new THREE.BoxGeometry(ARENA_W + 0.7, 0.65, 0.35), railMat);
    topWall.position.set(0, 0.15, -(ARENA_D / 2 + 0.2));
    stage.scene.add(leftWall, rightWall, topWall);

    // 3D Composite Paddle
    const paddleGroup = new THREE.Group();
    const paddleCore = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.35, 0.45),
      new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0x9333ea,
        emissiveIntensity: 0.5,
        roughness: 0.2,
        metalness: 0.65,
      })
    );
    paddleCore.castShadow = true;
    paddleGroup.add(paddleCore);
    paddleGroup.position.set(0, 0.22, ARENA_D / 2 - 0.8);
    stage.scene.add(paddleGroup);

    const dynGroup = new THREE.Group();
    stage.scene.add(dynGroup);

    const ballGeo = new THREE.SphereGeometry(0.24, 16, 12);
    const ballMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xe2e8f0,
      emissiveIntensity: 0.65,
      roughness: 0.1,
    });
    const brickGeo = new THREE.BoxGeometry(1.18, 0.42, 0.55);
    const capGeo = new THREE.CapsuleGeometry(0.18, 0.32, 4, 8);

    const spawnBall = (x: number, z: number, vx: number, vz: number) => {
      const mesh = new THREE.Mesh(ballGeo, ballMat);
      mesh.castShadow = true;
      mesh.position.set(x, 0.26, z);
      dynGroup.add(mesh);
      simRef.current.balls.push({ x, z, vx, vz, mesh });
    };

    const spawnBricks = () => {
      const colors = [0xf43f5e, 0xfb923c, 0xeab308, 0x22c55e, 0x06b6d4];
      const pts = [50, 40, 30, 20, 10];
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 7; c++) {
          const x = -3.9 + c * 1.3;
          const z = -4.6 + r * 0.78;
          const mesh = new THREE.Mesh(
            brickGeo,
            new THREE.MeshStandardMaterial({
              color: colors[r],
              emissive: colors[r],
              emissiveIntensity: 0.25,
              roughness: 0.28,
              metalness: 0.35,
            })
          );
          mesh.position.set(x, 0.24, z);
          mesh.castShadow = true;
          dynGroup.add(mesh);
          simRef.current.bricks.push({ x, z, w: 1.18, d: 0.55, color: colors[r], points: pts[r], alive: true, mesh });
        }
      }
    };

    const initLevel = () => {
      const s = simRef.current;
      for (const b of s.balls) dynGroup.remove(b.mesh);
      for (const br of s.bricks) {
        dynGroup.remove(br.mesh);
        (br.mesh.material as THREE.Material).dispose();
      }
      for (const p of s.powerUps) {
        dynGroup.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
      }
      s.balls = [];
      s.bricks = [];
      s.powerUps = [];
      s.paddleX = 0;
      s.paddleW = 2.4;
      s.score = 0;
      s.alive = true;
      paddleGroup.scale.x = 1;
      spawnBricks();
      spawnBall(0, 3.6, (Math.random() > 0.5 ? 1 : -1) * 4.5, -6.2);
    };

    sceneActionsRef.current = { initLevel };

    // Pointer raycast onto Y=0.22 plane
    const tablePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.22);
    const hitPt = new THREE.Vector3();
    const onPointerMove = (e: PointerEvent) => {
      if (!simRef.current.alive) return;
      stage.raycaster.setFromCamera(stage.getPointerNdc(e.clientX, e.clientY), stage.camera);
      if (stage.raycaster.ray.intersectPlane(tablePlane, hitPt)) {
        const half = simRef.current.paddleW / 2;
        simRef.current.paddleX = Math.max(-ARENA_W / 2 + half, Math.min(ARENA_W / 2 - half, hitPt.x));
      }
    };
    const dom = stage.renderer.domElement;
    dom.addEventListener('pointermove', onPointerMove);

    const paddleZ = ARENA_D / 2 - 0.8;

    stage.setOnFrame((dt) => {
      const st = simRef.current;
      const halfPad = st.paddleW / 2;
      if (keysRef.current.left) st.paddleX = Math.max(-ARENA_W / 2 + halfPad, st.paddleX - 9.5 * dt);
      if (keysRef.current.right) st.paddleX = Math.min(ARENA_W / 2 - halfPad, st.paddleX + 9.5 * dt);

      paddleGroup.position.x = st.paddleX;
      paddleGroup.scale.x = st.paddleW / 2.4;

      if (st.alive) {
        // Powerups
        for (let i = st.powerUps.length - 1; i >= 0; i--) {
          const p = st.powerUps[i];
          p.z += 3.6 * dt;
          p.mesh.position.z = p.z;
          p.mesh.rotation.y += 4 * dt;

          if (Math.abs(p.z - paddleZ) < 0.45 && Math.abs(p.x - st.paddleX) < halfPad + 0.3) {
            p.alive = false;
            dynGroup.remove(p.mesh);
            (p.mesh.material as THREE.Material).dispose();
            st.powerUps.splice(i, 1);
            soundManager.playCollect();
            cbRef.current.unlockAchievement('brick-power-up');
            burst.emit([p.x, 0.4, paddleZ], 0x38bdf8, 12, 4);
            if (p.type === 'wide') {
              st.paddleW = Math.min(4.0, st.paddleW + 0.7);
            } else if (p.type === 'multi') {
              const refBall = st.balls[0];
              spawnBall(refBall?.x ?? 0, refBall?.z ?? 2, -4.6, -5.8);
            } else {
              st.score += 100;
              setScore(st.score);
            }
          } else if (p.z > ARENA_D / 2 + 1) {
            dynGroup.remove(p.mesh);
            (p.mesh.material as THREE.Material).dispose();
            st.powerUps.splice(i, 1);
          }
        }

        // Balls
        for (let bi = st.balls.length - 1; bi >= 0; bi--) {
          const ball = st.balls[bi];
          ball.x += ball.vx * dt;
          ball.z += ball.vz * dt;
          ball.mesh.position.set(ball.x, 0.26, ball.z);

          if (ball.x - 0.24 <= -ARENA_W / 2) {
            ball.x = -ARENA_W / 2 + 0.24;
            ball.vx = Math.abs(ball.vx);
          }
          if (ball.x + 0.24 >= ARENA_W / 2) {
            ball.x = ARENA_W / 2 - 0.24;
            ball.vx = -Math.abs(ball.vx);
          }
          if (ball.z - 0.24 <= -ARENA_D / 2) {
            ball.z = -ARENA_D / 2 + 0.24;
            ball.vz = Math.abs(ball.vz);
          }

          // Paddle bounce
          if (ball.vz > 0 && Math.abs(ball.z - paddleZ) < 0.42 && Math.abs(ball.x - st.paddleX) <= halfPad + 0.2) {
            soundManager.playClick();
            ball.vz = -Math.abs(ball.vz);
            const hitOffset = (ball.x - st.paddleX) / halfPad;
            ball.vx = hitOffset * 7.2;
          }

          // Brick hits
          for (const br of st.bricks) {
            if (!br.alive) continue;
            if (Math.abs(ball.x - br.x) < br.w / 2 + 0.24 && Math.abs(ball.z - br.z) < br.d / 2 + 0.24) {
              br.alive = false;
              dynGroup.remove(br.mesh);
              (br.mesh.material as THREE.Material).dispose();
              ball.vz *= -1;
              burst.emit([br.x, 0.35, br.z], br.color, 12, 5);
              soundManager.playCollect();

              st.score += br.points;
              setScore(st.score);
              cbRef.current.unlockAchievement('brick-first-hit');
              if (st.score >= 500) cbRef.current.unlockAchievement('brick-score-500');

              if (Math.random() < 0.25) {
                const pType = Math.random() < 0.4 ? 'wide' : Math.random() < 0.7 ? 'multi' : 'bonus';
                const col = pType === 'wide' ? 0x38bdf8 : pType === 'multi' ? 0xf59e0b : 0x10b981;
                const mesh = new THREE.Mesh(
                  capGeo,
                  new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.7 })
                );
                mesh.rotation.z = Math.PI / 2;
                mesh.position.set(br.x, 0.28, br.z);
                dynGroup.add(mesh);
                st.powerUps.push({ x: br.x, z: br.z, type: pType, alive: true, mesh });
              }
              break;
            }
          }

          if (ball.z > ARENA_D / 2 + 0.8) {
            dynGroup.remove(ball.mesh);
            st.balls.splice(bi, 1);
          }
        }

        if (st.bricks.every((b) => !b.alive)) {
          spawnBricks();
        }
        if (st.balls.length === 0) {
          cbRef.current.handleGameOver(st.score);
        }
      }

      burst.update(dt);
    });

    return () => {
      dom.removeEventListener('pointermove', onPointerMove);
      ballGeo.dispose();
      ballMat.dispose();
      brickGeo.dispose();
      capGeo.dispose();
      burst.dispose();
      stage.dispose();
    };
  }, []);

  return (
    <div id="brick-breaker-container" className="flex flex-col items-center justify-center w-full max-w-xl mx-auto select-none">
      <div className="flex items-center justify-between w-full mb-3 px-2">
        <div className="bg-purple-950/60 text-purple-400 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border border-purple-800/40">
          <Zap className="w-3.5 h-3.5" />
          3D Cosmic Breaker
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

      {/* 3D Breakout Arena */}
      <div className="relative w-full h-[360px] sm:h-[400px] bg-[#0b081c] rounded-2xl border-2 border-neutral-800 shadow-2xl overflow-hidden">
        <div ref={containerRef} className="w-full h-full cursor-ew-resize" />

        {!isPlaying && !isGameOver && (
          <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 text-center z-20">
            <div className="w-16 h-16 rounded-2xl bg-purple-600/20 border border-purple-500/40 flex items-center justify-center p-2.5 mb-4">
              <GameArtworkIcon gameId="brick-breaker" className="w-full h-full" />
            </div>
            <h3 className="text-2xl font-bold font-display text-white mb-2">Cosmic Breaker 3D</h3>
            <p className="text-neutral-400 text-sm max-w-xs mb-6">
              Slide the 3D paddle with your pointer or arrow keys to shatter neon bricks and catch power-ups!
            </p>
            <button
              onClick={startGame}
              className="px-6 py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl shadow-lg flex items-center gap-2 transition-transform hover:scale-105"
            >
              <Play className="w-5 h-5 fill-current" />
              Launch Game
            </button>
          </div>
        )}

        {isGameOver && (
          <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center p-6 text-center z-20">
            <h3 className="text-3xl font-black text-white font-display mb-1">Game Over</h3>
            <div className="text-xl font-bold font-mono text-purple-400 mb-6">Score: {score}</div>
            <button
              onClick={startGame}
              className="px-6 py-3 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl shadow-lg flex items-center gap-2 transition-transform hover:scale-105"
            >
              <RotateCcw className="w-4 h-4" />
              Play Again
            </button>
          </div>
        )}
      </div>

      <div className="text-xs text-neutral-500 mt-3 text-center">
        Use Left / Right Arrows, Mouse or Touch Drag to slide the paddle. Catch glowing capsules!
      </div>
    </div>
  );
};
