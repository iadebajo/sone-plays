import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as THREE from 'three';
import { RotateCcw, Play, Trophy, Zap, Heart, ChevronLeft, ChevronRight, Crosshair } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { createGameStage, BurstSystem } from './three/threeUtils';
import { createStarfighter3D } from './three/models3D';

interface Alien3D {
  x: number;
  y: number;
  type: 1 | 2 | 3;
  alive: boolean;
  scoreVal: number;
  group: THREE.Group;
}

interface Bullet3D {
  x: number;
  y: number;
  vy: number;
  isAlien: boolean;
  mesh: THREE.Mesh;
}

function createAlien3D(type: 1 | 2 | 3): THREE.Group {
  const g = new THREE.Group();
  const color = type === 3 ? 0xc084fc : type === 2 ? 0x38bdf8 : 0x34d399;
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.45,
  });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.8 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 0.5), mat);
  hull.castShadow = true;
  g.add(hull);
  const crown = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.4), mat);
  crown.position.y = 0.28;
  g.add(crown);
  for (const sx of [-0.32, 0.32]) {
    const ant = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.3, 6), mat);
    ant.position.set(sx, 0.34, 0);
    ant.rotation.z = sx < 0 ? 0.4 : -0.4;
    g.add(ant);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), eyeMat);
    eye.position.set(sx * 0.55, 0.04, 0.25);
    g.add(eye);
  }
  return g;
}

export const GalaxyDefenderGame: React.FC = () => {
  const { recordScore, unlockAchievement } = useGame();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [gameState, setGameState] = useState<'idle' | 'playing' | 'gameover'>('idle');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [wave, setWave] = useState(1);
  const [cashEarned, setCashEarned] = useState(0);

  const keysRef = useRef({ left: false, right: false, shoot: false });
  const simRef = useRef({
    status: 'idle' as 'idle' | 'playing' | 'gameover',
    playerX: 0,
    tripleShot: false,
    tripleTimer: 0,
    alienDir: 1,
    alienSpeed: 1.6,
    aliens: [] as Alien3D[],
    bullets: [] as Bullet3D[],
    mothership: null as { x: number; alive: boolean; group: THREE.Group } | null,
    mothershipTimer: 0,
    alienShootTimer: 0,
    lastShotTime: 0,
    score: 0,
    lives: 3,
    wave: 1,
  });

  const sceneRef = useRef<{
    initWave: (w: number) => void;
    firePlayer: () => void;
    clearAll: () => void;
  }>({ initWave: () => {}, firePlayer: () => {}, clearAll: () => {} });

  const triggerGameOver = useCallback(() => {
    if (simRef.current.status === 'gameover') return;
    simRef.current.status = 'gameover';
    soundManager.playExplosion();
    setGameState('gameover');
    const finalScore = simRef.current.score;
    const res = recordScore('galaxy-defender', finalScore);
    if (finalScore >= 100) unlockAchievement('galaxy-first-kill');
    if (simRef.current.wave >= 3) unlockAchievement('galaxy-wave-survivor');
    if (finalScore >= 1000) unlockAchievement('galaxy-defender-ace');
    setCashEarned(res.cashEarned);
  }, [recordScore, unlockAchievement]);

  const restartGame = useCallback(() => {
    soundManager.playClick();
    sceneRef.current.clearAll();
    simRef.current.playerX = 0;
    simRef.current.tripleShot = false;
    simRef.current.tripleTimer = 0;
    simRef.current.score = 0;
    simRef.current.lives = 3;
    simRef.current.wave = 1;
    simRef.current.mothershipTimer = 0;
    simRef.current.status = 'playing';
    setScore(0);
    setLives(3);
    setWave(1);
    setCashEarned(0);
    setGameState('playing');
    sceneRef.current.initWave(1);
  }, []);

  const shootBullet = useCallback(() => {
    if (simRef.current.status !== 'playing') return;
    sceneRef.current.firePlayer();
  }, []);

  const cbRef = useRef({ triggerGameOver, unlockAchievement });
  cbRef.current = { triggerGameOver, unlockAchievement };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keysRef.current.left = true;
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') keysRef.current.right = true;
      else if (e.code === 'Space') {
        e.preventDefault();
        keysRef.current.shoot = true;
        shootBullet();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keysRef.current.left = false;
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') keysRef.current.right = false;
      else if (e.code === 'Space') keysRef.current.shoot = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [shootBullet]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const stage = createGameStage(container, {
      background: 0x040714,
      fogColor: 0x040714,
      fogDensity: 0.015,
      cameraPos: [0, -1.5, 13.5],
      lookAt: [0, 0.2, 0],
      rimLightColor: 0x818cf8,
    });
    const burst = new BurstSystem(stage.scene);

    // 3D Starfield points
    const starPositions: number[] = [];
    for (let i = 0; i < 240; i++) {
      starPositions.push((Math.random() - 0.5) * 32, (Math.random() - 0.5) * 26, -3 - Math.random() * 14);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
    const starPoints = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xe2e8f0, size: 0.12 })
    );
    stage.scene.add(starPoints);

    // Player 3D Starfighter oriented up (+Y)
    const playerShip = createStarfighter3D(0x10b981);
    playerShip.rotation.x = Math.PI / 2;
    playerShip.scale.setScalar(0.85);
    playerShip.position.set(0, -4.4, 0);
    stage.scene.add(playerShip);

    const dynamicGroup = new THREE.Group();
    stage.scene.add(dynamicGroup);

    const bulletGeo = new THREE.CapsuleGeometry(0.08, 0.32, 4, 8);
    const playerBulletMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.4,
    });
    const alienBulletMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xf43f5e,
      emissiveIntensity: 1.4,
    });

    const clearAll = () => {
      for (const a of simRef.current.aliens) dynamicGroup.remove(a.group);
      for (const b of simRef.current.bullets) dynamicGroup.remove(b.mesh);
      if (simRef.current.mothership) dynamicGroup.remove(simRef.current.mothership.group);
      simRef.current.aliens = [];
      simRef.current.bullets = [];
      simRef.current.mothership = null;
    };

    const initWave = (w: number) => {
      for (const a of simRef.current.aliens) dynamicGroup.remove(a.group);
      for (const b of simRef.current.bullets) dynamicGroup.remove(b.mesh);
      simRef.current.aliens = [];
      simRef.current.bullets = [];
      const rows = 4;
      const cols = 7;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const type: 1 | 2 | 3 = r === 0 ? 3 : r < 3 ? 2 : 1;
          const scoreVal = r === 0 ? 30 : r < 3 ? 20 : 10;
          const group = createAlien3D(type);
          const x = -3.9 + c * 1.3;
          const y = 3.8 - r * 1.05;
          group.position.set(x, y, 0);
          dynamicGroup.add(group);
          simRef.current.aliens.push({ x, y, type, alive: true, scoreVal, group });
        }
      }
      simRef.current.alienDir = 1;
      simRef.current.alienSpeed = 1.6 + Math.min(2.5, (w - 1) * 0.45);
    };

    const spawnBullet = (x: number, y: number, vy: number, isAlien: boolean) => {
      const mesh = new THREE.Mesh(bulletGeo, isAlien ? alienBulletMat : playerBulletMat);
      mesh.position.set(x, y, 0);
      dynamicGroup.add(mesh);
      simRef.current.bullets.push({ x, y, vy, isAlien, mesh });
    };

    const firePlayer = () => {
      const now = performance.now();
      if (now - simRef.current.lastShotTime < 220) return;
      simRef.current.lastShotTime = now;
      soundManager.playLaser();
      const px = simRef.current.playerX;
      if (simRef.current.tripleShot) {
        spawnBullet(px, -3.7, 13, false);
        spawnBullet(px - 0.55, -3.9, 12.2, false);
        spawnBullet(px + 0.55, -3.9, 12.2, false);
      } else {
        spawnBullet(px, -3.7, 13, false);
      }
    };

    const createMothership3D = (): THREE.Group => {
      const g = new THREE.Group();
      const saucerMat = new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xe11d48,
        emissiveIntensity: 0.7,
        metalness: 0.7,
        roughness: 0.25,
      });
      const domeMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 0.9,
      });
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.24, 18), saucerMat);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 10), domeMat);
      dome.position.y = 0.16;
      g.add(disc, dome);
      return g;
    };

    sceneRef.current = { initWave, firePlayer, clearAll };

    stage.setOnFrame((dt, elapsed) => {
      const s = simRef.current;
      starPoints.rotation.y = Math.sin(elapsed * 0.1) * 0.05;

      if (s.status === 'playing') {
        if (keysRef.current.left) s.playerX = Math.max(-4.6, s.playerX - 7.5 * dt);
        if (keysRef.current.right) s.playerX = Math.min(4.6, s.playerX + 7.5 * dt);
        if (keysRef.current.shoot) firePlayer();

        // Smooth bank tilt on starfighter
        const targetBank = keysRef.current.left ? 0.35 : keysRef.current.right ? -0.35 : 0;
        playerShip.position.x = s.playerX;
        playerShip.rotation.y += (targetBank - playerShip.rotation.y) * Math.min(1, dt * 12);

        if (s.tripleShot) {
          s.tripleTimer -= dt;
          if (s.tripleTimer <= 0) s.tripleShot = false;
        }

        const liveAliens = s.aliens.filter((a) => a.alive);
        if (liveAliens.length === 0) {
          soundManager.playVictory();
          s.wave += 1;
          s.score += 200;
          setWave(s.wave);
          setScore(s.score);
          initWave(s.wave);
          return;
        }

        let hitEdge = false;
        for (const a of liveAliens) {
          a.x += s.alienDir * s.alienSpeed * dt;
          a.group.position.set(a.x, a.y + Math.sin(elapsed * 4 + a.x) * 0.06, 0);
          a.group.rotation.y = Math.sin(elapsed * 2 + a.x) * 0.25;
          if (a.x <= -4.8 || a.x >= 4.8) hitEdge = true;
        }
        if (hitEdge) {
          s.alienDir *= -1;
          for (const a of liveAliens) {
            a.y -= 0.42;
            a.group.position.y = a.y;
            if (a.y <= -3.7) {
              cbRef.current.triggerGameOver();
              return;
            }
          }
        }

        s.alienShootTimer += dt;
        if (s.alienShootTimer >= 0.8) {
          s.alienShootTimer = 0;
          const shooter = liveAliens[Math.floor(Math.random() * liveAliens.length)];
          spawnBullet(shooter.x, shooter.y - 0.3, -(5.5 + s.wave * 0.45), true);
        }

        s.mothershipTimer += dt;
        if (!s.mothership && s.mothershipTimer >= 12) {
          s.mothershipTimer = 0;
          const grp = createMothership3D();
          grp.position.set(-5.8, 4.7, 0);
          dynamicGroup.add(grp);
          s.mothership = { x: -5.8, alive: true, group: grp };
        }
        if (s.mothership && s.mothership.alive) {
          s.mothership.x += 3.1 * dt;
          s.mothership.group.position.x = s.mothership.x;
          s.mothership.group.rotation.y = elapsed * 3;
          if (s.mothership.x > 6.2) {
            dynamicGroup.remove(s.mothership.group);
            s.mothership = null;
          }
        }

        for (let i = s.bullets.length - 1; i >= 0; i--) {
          const b = s.bullets[i];
          b.y += b.vy * dt;
          b.mesh.position.y = b.y;

          if (!b.isAlien) {
            let removed = false;
            for (const a of liveAliens) {
              if (Math.abs(b.x - a.x) < 0.55 && Math.abs(b.y - a.y) < 0.45) {
                a.alive = false;
                dynamicGroup.remove(a.group);
                dynamicGroup.remove(b.mesh);
                s.bullets.splice(i, 1);
                removed = true;
                burst.emit([a.x, a.y, 0], a.type === 3 ? 0xc084fc : a.type === 2 ? 0x38bdf8 : 0x34d399, 14, 5.5);
                s.score += a.scoreVal;
                setScore(s.score);
                soundManager.playCollect();
                if (Math.random() < 0.08) {
                  s.tripleShot = true;
                  s.tripleTimer = 5;
                  soundManager.playCashChime();
                }
                break;
              }
            }
            if (!removed && s.mothership && s.mothership.alive) {
              if (Math.abs(b.x - s.mothership.x) < 0.9 && Math.abs(b.y - 4.7) < 0.45) {
                burst.emit([s.mothership.x, 4.7, 0], 0xf43f5e, 24, 7);
                dynamicGroup.remove(s.mothership.group);
                s.mothership = null;
                dynamicGroup.remove(b.mesh);
                s.bullets.splice(i, 1);
                removed = true;
                s.score += 150;
                setScore(s.score);
                soundManager.playVictory();
                cbRef.current.unlockAchievement('galaxy-mothership-down');
              }
            }
            if (!removed && b.y > 6.5) {
              dynamicGroup.remove(b.mesh);
              s.bullets.splice(i, 1);
            }
          } else {
            if (Math.abs(b.x - s.playerX) < 0.65 && Math.abs(b.y - -4.4) < 0.45) {
              dynamicGroup.remove(b.mesh);
              s.bullets.splice(i, 1);
              burst.emit([s.playerX, -4.4, 0], 0xf97316, 18, 6);
              soundManager.playExplosion();
              s.lives -= 1;
              setLives(s.lives);
              if (s.lives <= 0) {
                cbRef.current.triggerGameOver();
                return;
              }
            } else if (b.y < -6.2) {
              dynamicGroup.remove(b.mesh);
              s.bullets.splice(i, 1);
            }
          }
        }
      }

      burst.update(dt, 4);
    });

    return () => {
      burst.dispose();
      stage.dispose();
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-md mx-auto p-2 select-none text-white">
      <div className="w-full flex items-center justify-between gap-2 mb-2 bg-neutral-900 border border-neutral-800 rounded-2xl p-2.5 shadow-md">
        <div className="flex items-center gap-1">
          {Array.from({ length: 3 }).map((_, i) => (
            <Heart
              key={i}
              className={`w-4 h-4 transition-colors ${i < lives ? 'text-rose-500 fill-rose-500' : 'text-neutral-700'}`}
            />
          ))}
        </div>
        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="px-2 py-0.5 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 font-bold">
            Wave {wave}
          </span>
          <span className="px-2 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-bold">
            {score} pts
          </span>
        </div>
        <button
          onClick={restartGame}
          className="p-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white border border-neutral-700"
          title="Restart Mission"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 3D Galaxy Defender Viewport */}
      <div className="relative w-full h-[380px] sm:h-[410px] rounded-3xl overflow-hidden border-2 border-neutral-700/80 shadow-2xl bg-[#040714]">
        <div ref={containerRef} className="w-full h-full" />

        {gameState === 'idle' && (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center p-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-indigo-500/20 border border-indigo-500/40 text-indigo-400 flex items-center justify-center mb-3 shadow-lg">
              <Zap className="w-7 h-7" />
            </div>
            <h3 className="text-2xl font-black text-white font-display">Galaxy Defender 3D</h3>
            <p className="text-xs text-neutral-300 mt-1 max-w-[220px]">
              Pilot your 3D starfighter against alien fleets and crimson motherships!
            </p>
            <button
              onClick={restartGame}
              className="mt-4 py-2.5 px-6 rounded-xl bg-[#00875a] hover:bg-[#00734c] text-white font-bold text-xs shadow-lg active:scale-95 flex items-center gap-1.5"
            >
              <Play className="w-4 h-4 fill-current" /> Launch Starship
            </button>
          </div>
        )}

        {gameState === 'gameover' && (
          <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-rose-500/20 border border-rose-500/50 text-rose-400 flex items-center justify-center mb-2 shadow-lg">
              <Trophy className="w-7 h-7" />
            </div>
            <h3 className="text-2xl font-black text-white font-display">Ship Destroyed!</h3>
            <div className="w-full max-w-[220px] bg-neutral-900 border border-neutral-800 rounded-2xl p-3 my-3">
              <div className="flex justify-between items-center text-xs mb-1">
                <span className="text-neutral-400">Final Score:</span>
                <span className="font-mono font-bold text-white text-base">{score}</span>
              </div>
              <div className="flex justify-between items-center text-xs mb-1">
                <span className="text-neutral-400">Waves Survived:</span>
                <span className="font-mono font-bold text-indigo-300 text-sm">{wave}</span>
              </div>
              <div className="flex justify-between items-center text-xs pt-1.5 border-t border-neutral-800">
                <span className="text-emerald-400 font-bold">Cash Earned:</span>
                <span className="font-mono font-bold text-emerald-400 text-sm">+${cashEarned.toFixed(2)}</span>
              </div>
            </div>
            <button
              onClick={restartGame}
              className="py-2.5 px-6 rounded-xl bg-[#00875a] hover:bg-[#00734c] text-white font-bold text-xs shadow-lg active:scale-95 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Launch Again
            </button>
          </div>
        )}
      </div>

      <div className="w-full mt-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            onPointerDown={() => { keysRef.current.left = true; }}
            onPointerUp={() => { keysRef.current.left = false; }}
            onPointerLeave={() => { keysRef.current.left = false; }}
            className="w-14 h-11 rounded-xl bg-neutral-800 active:bg-neutral-700 border border-neutral-700 flex items-center justify-center text-neutral-200"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            onPointerDown={() => { keysRef.current.right = true; }}
            onPointerUp={() => { keysRef.current.right = false; }}
            onPointerLeave={() => { keysRef.current.right = false; }}
            className="w-14 h-11 rounded-xl bg-neutral-800 active:bg-neutral-700 border border-neutral-700 flex items-center justify-center text-neutral-200"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>
        <button
          onClick={shootBullet}
          className="flex-1 h-11 rounded-xl bg-[#00875a] hover:bg-[#00734c] active:scale-95 border border-[#34a853]/40 flex items-center justify-center text-white font-bold text-xs gap-1.5 shadow-md"
        >
          <Crosshair className="w-4 h-4" /> FIRE LASERS
        </button>
      </div>
    </div>
  );
};
