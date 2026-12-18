import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { Play, RotateCcw, Trophy, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Pause, AlertTriangle } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { GameArtworkIcon } from './GameSprites';
import { createGameStage, makeCheckerTexture, BurstSystem, GameStage } from './three/threeUtils';

const GRID_SIZE = 20;

interface Point {
  x: number;
  y: number;
}

export const SnakeGame: React.FC = () => {
  const { recordScore, unlockAchievement, stats } = useGame();
  const currentHighScore = stats['sone-snake']?.highScore || 0;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<GameStage | null>(null);
  const burstRef = useRef<BurstSystem | null>(null);

  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(currentHighScore);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [wrapMode, setWrapMode] = useState(true);
  const [speed, setSpeed] = useState<'Normal' | 'Fast'>('Normal');

  const simRef = useRef({
    snake: [
      { x: 10, y: 10 },
      { x: 10, y: 11 },
      { x: 10, y: 12 },
    ] as Point[],
    dir: { x: 0, y: -1 } as Point,
    lastProcessedDir: { x: 0, y: -1 } as Point,
    food: { x: 10, y: 5 } as Point,
    goldenStar: null as Point | null,
    starTimer: 0,
    starSpawnAccum: 0,
    stepAccum: 0,
    score: 0,
    started: false,
    paused: false,
    gameOver: false,
    wrapMode: true,
    speed: 'Normal' as 'Normal' | 'Fast',
  });

  useEffect(() => {
    simRef.current.wrapMode = wrapMode;
  }, [wrapMode]);

  useEffect(() => {
    simRef.current.speed = speed;
  }, [speed]);

  useEffect(() => {
    simRef.current.paused = isPaused;
  }, [isPaused]);

  const getRandomPosition = useCallback((currentSnake: Point[]): Point => {
    let position: Point;
    let collision: boolean;
    do {
      position = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      collision = currentSnake.some((seg) => seg.x === position.x && seg.y === position.y);
    } while (collision);
    return position;
  }, []);

  const handleGameOver = useCallback(
    (finalScore: number) => {
      simRef.current.gameOver = true;
      setIsGameOver(true);
      soundManager.playGameOver();
      const { isNewHigh } = recordScore('sone-snake', finalScore);
      if (isNewHigh && finalScore > highScore) {
        setHighScore(finalScore);
      }
    },
    [highScore, recordScore]
  );

  const resetGame = useCallback(() => {
    const initialSnake: Point[] = [
      { x: 10, y: 10 },
      { x: 10, y: 11 },
      { x: 10, y: 12 },
    ];
    simRef.current = {
      ...simRef.current,
      snake: initialSnake,
      dir: { x: 0, y: -1 },
      lastProcessedDir: { x: 0, y: -1 },
      food: getRandomPosition(initialSnake),
      goldenStar: null,
      starTimer: 0,
      starSpawnAccum: 0,
      stepAccum: 0,
      score: 0,
      started: true,
      paused: false,
      gameOver: false,
    };
    setScore(0);
    setIsGameOver(false);
    setIsPaused(false);
    setGameStarted(true);
  }, [getRandomPosition]);

  const changeDir = useCallback(
    (newDir: Point) => {
      const cur = simRef.current.lastProcessedDir;
      if (newDir.x !== 0 && cur.x === -newDir.x) return;
      if (newDir.y !== 0 && cur.y === -newDir.y) return;
      simRef.current.dir = newDir;
      if (!simRef.current.started) {
        resetGame();
      }
    },
    [resetGame]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!simRef.current.started && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Enter'].includes(e.key)) {
        resetGame();
        return;
      }
      const cur = simRef.current.lastProcessedDir;
      if (['ArrowUp', 'w', 'W'].includes(e.key) && cur.y !== 1) {
        simRef.current.dir = { x: 0, y: -1 };
        e.preventDefault();
      } else if (['ArrowDown', 's', 'S'].includes(e.key) && cur.y !== -1) {
        simRef.current.dir = { x: 0, y: 1 };
        e.preventDefault();
      } else if (['ArrowLeft', 'a', 'A'].includes(e.key) && cur.x !== 1) {
        simRef.current.dir = { x: -1, y: 0 };
        e.preventDefault();
      } else if (['ArrowRight', 'd', 'D'].includes(e.key) && cur.x !== -1) {
        simRef.current.dir = { x: 1, y: 0 };
        e.preventDefault();
      } else if (e.key === ' ' || e.key === 'p' || e.key === 'P') {
        setIsPaused((p) => !p);
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [resetGame]);

  const callbacksRef = useRef({ handleGameOver, unlockAchievement, getRandomPosition });
  callbacksRef.current = { handleGameOver, unlockAchievement, getRandomPosition };

  // Build 3D Three.js Stage
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const stage = createGameStage(container, {
      background: 0x070d18,
      fogColor: 0x070d18,
      fogDensity: 0.018,
      cameraPos: [0, 19, 17],
      lookAt: [0, 0, 1],
      orbitControls: true,
      orbitMinDistance: 14,
      orbitMaxDistance: 32,
      orbitMaxPolarAngle: Math.PI * 0.44,
      rimLightColor: 0x10b981,
    });
    stageRef.current = stage;
    const burst = new BurstSystem(stage.scene);
    burstRef.current = burst;

    // 3D Arena Pedestal & Board
    const boardGroup = new THREE.Group();
    const checkerTex = makeCheckerTexture('#111c2b', '#0d1522', GRID_SIZE, 1, stage.maxAnisotropy);
    const boardTop = new THREE.Mesh(
      new THREE.BoxGeometry(GRID_SIZE, 0.5, GRID_SIZE),
      new THREE.MeshStandardMaterial({ map: checkerTex, roughness: 0.55, metalness: 0.15 })
    );
    boardTop.position.y = -0.25;
    boardTop.receiveShadow = true;
    boardGroup.add(boardTop);

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x047857,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.75,
    });
    const wallSpecs: [number, number, number, number, number][] = [
      [GRID_SIZE + 0.8, 0.7, 0.4, 0, -(GRID_SIZE / 2 + 0.2)],
      [GRID_SIZE + 0.8, 0.7, 0.4, 0, GRID_SIZE / 2 + 0.2],
      [0.4, 0.7, GRID_SIZE + 0.8, -(GRID_SIZE / 2 + 0.2), 0],
      [0.4, 0.7, GRID_SIZE + 0.8, GRID_SIZE / 2 + 0.2, 0],
    ];
    for (const [w, h, d, x, z] of wallSpecs) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), frameMat);
      rail.position.set(x, 0.1, z);
      rail.castShadow = true;
      boardGroup.add(rail);
    }
    stage.scene.add(boardGroup);

    // 3D Composite Apple Food
    const appleGroup = new THREE.Group();
    const appleBody = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 16, 14),
      new THREE.MeshPhysicalMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.3, roughness: 0.2, clearcoat: 0.85 })
    );
    appleBody.castShadow = true;
    appleGroup.add(appleBody);
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.05, 0.24, 6),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 })
    );
    stem.position.y = 0.45;
    appleGroup.add(stem);
    const leaf = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.04, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.4 })
    );
    leaf.position.set(0.14, 0.5, 0);
    leaf.rotation.z = 0.35;
    appleGroup.add(leaf);
    stage.scene.add(appleGroup);

    // 3D Golden Bonus Star
    const starGroup = new THREE.Group();
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.7,
      roughness: 0.2,
      metalness: 0.8,
    });
    const oct1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), starMat);
    const oct2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), starMat);
    oct2.rotation.y = Math.PI / 4;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.04, 8, 20), starMat);
    halo.rotation.x = Math.PI / 2;
    starGroup.add(oct1, oct2, halo);
    starGroup.visible = false;
    stage.scene.add(starGroup);

    // Snake segment pool
    const segGroup = new THREE.Group();
    stage.scene.add(segGroup);
    const headMeshGroup = new THREE.Group();
    const headMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x059669,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.2,
    });
    const headCube = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.76, 0.9), headMat);
    headCube.castShadow = true;
    headMeshGroup.add(headCube);

    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
    const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1 });
    for (const ex of [-0.24, 0.24]) {
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), eyeWhiteMat);
      ew.position.set(ex, 0.28, -0.32);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), pupilMat);
      ep.position.set(ex, 0.3, -0.41);
      headMeshGroup.add(ew, ep);
    }
    const tongue = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.04, 0.32),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.4 })
    );
    tongue.position.set(0, -0.05, -0.58);
    headMeshGroup.add(tongue);
    segGroup.add(headMeshGroup);

    const bodyMeshes: THREE.Mesh[] = [];
    const bodyGeo = new THREE.BoxGeometry(0.82, 0.66, 0.82);
    const bodyMatA = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.35, metalness: 0.15 });
    const bodyMatB = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.35, metalness: 0.15 });

    const gridToWorld = (pt: Point): [number, number] => [
      pt.x - GRID_SIZE / 2 + 0.5,
      pt.y - GRID_SIZE / 2 + 0.5,
    ];

    stage.setOnFrame((dt, elapsed) => {
      const sim = simRef.current;

      if (sim.started && !sim.gameOver && !sim.paused) {
        // Golden Star spawning & expiry
        if (sim.goldenStar) {
          sim.starTimer -= dt;
          if (sim.starTimer <= 0) sim.goldenStar = null;
        } else {
          sim.starSpawnAccum += dt;
          if (sim.starSpawnAccum >= 9) {
            sim.starSpawnAccum = 0;
            if (Math.random() < 0.45) {
              sim.goldenStar = callbacksRef.current.getRandomPosition(sim.snake);
              sim.starTimer = 6;
            }
          }
        }

        const tickSec = sim.speed === 'Fast' ? 0.1 : 0.13;
        sim.stepAccum += dt;
        if (sim.stepAccum >= tickSec) {
          sim.stepAccum -= tickSec;
          const head = sim.snake[0];
          const dir = sim.dir;
          sim.lastProcessedDir = dir;

          let nx = head.x + dir.x;
          let ny = head.y + dir.y;

          if (sim.wrapMode) {
            if (nx < 0) nx = GRID_SIZE - 1;
            if (nx >= GRID_SIZE) nx = 0;
            if (ny < 0) ny = GRID_SIZE - 1;
            if (ny >= GRID_SIZE) ny = 0;
          } else if (nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE) {
            const [wx, wz] = gridToWorld(head);
            burst.emit([wx, 0.5, wz], 0xf43f5e, 18, 6);
            callbacksRef.current.handleGameOver(sim.score);
          }

          if (!sim.gameOver) {
            const selfHit = sim.snake.some((s, idx) => idx > 0 && s.x === nx && s.y === ny);
            if (selfHit) {
              const [wx, wz] = gridToWorld(head);
              burst.emit([wx, 0.5, wz], 0xf43f5e, 18, 6);
              callbacksRef.current.handleGameOver(sim.score);
            } else {
              const newHead = { x: nx, y: ny };
              const nextSnake = [newHead, ...sim.snake];
              if (nx === sim.food.x && ny === sim.food.y) {
                soundManager.playCollect();
                const [fx, fz] = gridToWorld(sim.food);
                burst.emit([fx, 0.6, fz], 0xef4444, 14, 5);
                sim.score += 1;
                setScore(sim.score);
                callbacksRef.current.unlockAchievement('snake-first-bite');
                if (sim.score >= 10) callbacksRef.current.unlockAchievement('snake-appetite');
                if (sim.score >= 25) callbacksRef.current.unlockAchievement('snake-master');
                sim.food = callbacksRef.current.getRandomPosition(nextSnake);
              } else if (sim.goldenStar && nx === sim.goldenStar.x && ny === sim.goldenStar.y) {
                soundManager.playAchievement();
                const [sx, sz] = gridToWorld(sim.goldenStar);
                burst.emit([sx, 0.7, sz], 0xfacc15, 22, 6.5);
                sim.score += 5;
                setScore(sim.score);
                sim.goldenStar = null;
                callbacksRef.current.unlockAchievement('snake-star-catcher');
              } else {
                nextSnake.pop();
              }
              sim.snake = nextSnake;
            }
          }
        }
      }

      // Sync 3D Apple
      const [ax, az] = gridToWorld(sim.food);
      appleGroup.position.set(ax, 0.52 + Math.sin(elapsed * 4) * 0.1, az);
      appleGroup.rotation.y = elapsed * 1.8;

      // Sync 3D Golden Star
      if (sim.goldenStar) {
        starGroup.visible = true;
        const [sx, sz] = gridToWorld(sim.goldenStar);
        starGroup.position.set(sx, 0.65 + Math.sin(elapsed * 5) * 0.16, sz);
        starGroup.rotation.y = elapsed * 3;
      } else {
        starGroup.visible = false;
      }

      // Sync 3D Snake Segments
      const headPt = sim.snake[0];
      const [hx, hz] = gridToWorld(headPt);
      headMeshGroup.position.set(hx, 0.4, hz);
      const yaw =
        sim.lastProcessedDir.x === 1
          ? -Math.PI / 2
          : sim.lastProcessedDir.x === -1
          ? Math.PI / 2
          : sim.lastProcessedDir.y === 1
          ? Math.PI
          : 0;
      headMeshGroup.rotation.y = yaw;
      tongue.scale.z = 0.75 + Math.sin(elapsed * 14) * 0.25;

      const neededBody = Math.max(0, sim.snake.length - 1);
      while (bodyMeshes.length < neededBody) {
        const m = new THREE.Mesh(bodyGeo, bodyMeshes.length % 2 === 0 ? bodyMatA : bodyMatB);
        m.castShadow = true;
        segGroup.add(m);
        bodyMeshes.push(m);
      }
      for (let i = 0; i < bodyMeshes.length; i++) {
        const mesh = bodyMeshes[i];
        if (i < neededBody) {
          mesh.visible = true;
          const pt = sim.snake[i + 1];
          const [bx, bz] = gridToWorld(pt);
          const taper = Math.max(0.65, 1 - (i / Math.max(neededBody, 1)) * 0.28);
          mesh.position.set(bx, 0.34, bz);
          mesh.scale.set(taper, taper, taper);
        } else {
          mesh.visible = false;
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
    <div id="sone-snake-container" className="flex flex-col items-center justify-center w-full max-w-xl mx-auto select-none">
      {/* Header Bar */}
      <div className="flex items-center justify-between w-full mb-3 px-2">
        <div className="flex items-center gap-2">
          <div className="bg-[#00875a]/20 text-[#34a853] px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border border-[#00875a]/30">
            3D Arena
          </div>
          <button
            id="toggle-wrap-mode-btn"
            onClick={() => setWrapMode((m) => !m)}
            className={`text-xs px-2.5 py-1 rounded-md transition-colors border ${
              wrapMode ? 'bg-emerald-950/60 text-emerald-300 border-emerald-700/60' : 'bg-neutral-800 text-neutral-400 border-neutral-700'
            }`}
          >
            Wrap: {wrapMode ? 'ON' : 'OFF'}
          </button>
          <button
            id="toggle-speed-btn"
            onClick={() => setSpeed((s) => (s === 'Normal' ? 'Fast' : 'Normal'))}
            className="text-xs px-2.5 py-1 rounded-md bg-neutral-800 text-neutral-300 border border-neutral-700 hover:bg-neutral-700 transition-colors"
          >
            {speed}
          </button>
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
      <div className="relative w-full h-[360px] sm:h-[400px] bg-[#070d18] rounded-2xl border-2 border-neutral-800 shadow-2xl overflow-hidden">
        <div ref={containerRef} className="w-full h-full" />

        {!gameStarted && !isGameOver && (
          <div className="absolute inset-0 bg-neutral-950/85 flex flex-col items-center justify-center p-6 text-center z-20">
            <div className="w-16 h-16 rounded-2xl bg-[#00875a]/20 border border-[#00875a]/40 flex items-center justify-center p-2.5 mb-4">
              <GameArtworkIcon gameId="sone-snake" className="w-full h-full" />
            </div>
            <h3 className="text-2xl font-bold font-display text-white mb-2">Sone Snake 3D</h3>
            <p className="text-neutral-400 text-sm max-w-xs mb-6">
              Drag to orbit the 3D arena! Use arrow keys or touch D-Pad to eat apples and stars.
            </p>
            <button
              id="start-snake-game-btn"
              onClick={resetGame}
              className="px-6 py-3 bg-[#00875a] hover:bg-[#00734c] text-white font-bold rounded-xl shadow-lg flex items-center gap-2 transition-all active:scale-95"
            >
              <Play className="w-5 h-5 fill-current" />
              Press to Play
            </button>
          </div>
        )}

        {isPaused && (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-20">
            <h3 className="text-2xl font-bold text-white mb-3">Game Paused</h3>
            <button
              id="resume-snake-btn"
              onClick={() => setIsPaused(false)}
              className="px-5 py-2.5 bg-neutral-800 hover:bg-neutral-700 text-white rounded-lg text-sm font-semibold border border-neutral-700 flex items-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" /> Resume
            </button>
          </div>
        )}

        {isGameOver && (
          <div className="absolute inset-0 bg-neutral-950/90 flex flex-col items-center justify-center p-6 text-center z-20">
            <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center mb-2">
              <AlertTriangle className="w-7 h-7 text-rose-400" />
            </div>
            <h3 className="text-2xl font-bold text-white font-display mb-1">Game Over</h3>
            <p className="text-neutral-400 text-xs mb-4">Gamer XP has been updated in your profile!</p>

            <div className="flex items-center gap-6 bg-neutral-900 border border-neutral-800 rounded-xl px-5 py-3 mb-6">
              <div>
                <span className="text-[10px] text-neutral-400 uppercase tracking-wider block">Final Score</span>
                <span className="text-2xl font-bold text-white font-mono">{score}</span>
              </div>
              <div className="w-[1px] h-8 bg-neutral-800" />
              <div>
                <span className="text-[10px] text-neutral-400 uppercase tracking-wider block">Personal Best</span>
                <span className="text-2xl font-bold text-amber-400 font-mono">{highScore}</span>
              </div>
            </div>

            <button
              id="replay-snake-btn"
              onClick={resetGame}
              className="px-6 py-3 bg-[#00875a] hover:bg-[#00734c] text-white font-bold rounded-xl shadow-lg flex items-center gap-2 transition-all active:scale-95"
            >
              <RotateCcw className="w-4 h-4" />
              Play Again
            </button>
          </div>
        )}
      </div>

      {/* On-Screen D-Pad */}
      <div className="w-full max-w-[260px] mt-3 flex flex-col items-center gap-1.5">
        <button
          id="dpad-up"
          onClick={() => changeDir({ x: 0, y: -1 })}
          className="w-12 h-11 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:bg-[#00875a] text-neutral-200 flex items-center justify-center border border-neutral-700 shadow-md active:scale-90"
          aria-label="Up"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-7">
          <button
            id="dpad-left"
            onClick={() => changeDir({ x: -1, y: 0 })}
            className="w-12 h-11 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:bg-[#00875a] text-neutral-200 flex items-center justify-center border border-neutral-700 shadow-md active:scale-90"
            aria-label="Left"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            id="dpad-pause"
            onClick={() => setIsPaused((p) => !p)}
            className="w-10 h-10 rounded-full bg-neutral-900 text-neutral-400 hover:text-white flex items-center justify-center border border-neutral-800"
            aria-label="Pause"
          >
            {isPaused ? <Play className="w-4 h-4 fill-current" /> : <Pause className="w-4 h-4" />}
          </button>
          <button
            id="dpad-right"
            onClick={() => changeDir({ x: 1, y: 0 })}
            className="w-12 h-11 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:bg-[#00875a] text-neutral-200 flex items-center justify-center border border-neutral-700 shadow-md active:scale-90"
            aria-label="Right"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
        <button
          id="dpad-down"
          onClick={() => changeDir({ x: 0, y: 1 })}
          className="w-12 h-11 rounded-xl bg-neutral-800 hover:bg-neutral-700 active:bg-[#00875a] text-neutral-200 flex items-center justify-center border border-neutral-700 shadow-md active:scale-90"
          aria-label="Down"
        >
          <ArrowDown className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
