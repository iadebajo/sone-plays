import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { Play, ArrowLeft, ArrowRight, ArrowUp, ArrowDown } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { GameArtworkIcon, GameSprite } from './GameSprites';
import { createGameStage, BurstSystem } from './three/threeUtils';
import { createRunnerAvatar3D, createCoin3D } from './three/models3D';

interface Obstacle3D {
  lane: number;
  z: number;
  type: 'barrier' | 'train' | 'overhead';
  group: THREE.Group;
}

interface Coin3DItem {
  lane: number;
  z: number;
  collected: boolean;
  mesh: THREE.Group;
}

const LANE_X = [-2.2, 0, 2.2];

function createTrain3D(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.3, metalness: 0.5 });
  const winMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.9 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.35 });
  const lightMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfef08a, emissiveIntensity: 1.2 });

  const car = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.3, 4.6), bodyMat);
  car.position.y = 1.15;
  car.castShadow = true;
  g.add(car);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.8, 0.08), winMat);
  windshield.position.set(0, 1.6, 2.32);
  g.add(windshield);

  const band = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.18, 4.62), stripeMat);
  band.position.y = 0.9;
  g.add(band);

  for (const lx of [-0.52, 0.52]) {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), lightMat);
    hl.position.set(lx, 0.55, 2.32);
    g.add(hl);
  }
  return g;
}

function createBarrier3D(): THREE.Group {
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.25 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 });

  const board = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.55, 0.25), redMat);
  board.position.y = 0.75;
  board.castShadow = true;
  g.add(board);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.16, 0.27), yellowMat);
  stripe.position.y = 0.75;
  g.add(stripe);

  for (const lx of [-0.65, 0.65]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.55, 0.2), legMat);
    leg.position.set(lx, 0.28, 0);
    g.add(leg);
  }
  return g;
}

function createOverhead3D(): THREE.Group {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.35 });
  const signMat = new THREE.MeshStandardMaterial({ color: 0x4c1d95, emissive: 0x22d3ee, emissiveIntensity: 0.3, roughness: 0.3 });
  const beaconMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x22d3ee, emissiveIntensity: 1.1 });

  for (const lx of [-0.82, 0.82]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 8), postMat);
    post.position.set(lx, 1.2, 0);
    g.add(post);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.85, 0.3), signMat);
  beam.position.y = 1.9;
  beam.castShadow = true;
  g.add(beam);

  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 0.34), beaconMat);
  bar.position.y = 1.65;
  g.add(bar);
  return g;
}

export const SubwaySurfersGame: React.FC = () => {
  const { recordScore, addToast, stats } = useGame();
  const gameStats = stats['subway-surfers'] || { highScore: 0, timesPlayed: 0 };

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);

  const simRef = useRef({
    playing: false,
    over: false,
    lane: 1,
    action: 'run' as 'run' | 'jump' | 'roll',
    actionTimer: 0,
    score: 0,
    coins: 0,
    speed: 14,
    spawnTimer: 0,
    obstacles: [] as Obstacle3D[],
    coinItems: [] as Coin3DItem[],
  });

  const sceneActionsRef = useRef<{ clearAll: () => void }>({ clearAll: () => {} });

  const triggerCrash = useCallback(
    (reason: string) => {
      if (simRef.current.over) return;
      simRef.current.over = true;
      simRef.current.playing = false;
      setGameOver(true);
      setIsPlaying(false);
      soundManager.playGameOver();
      const finalScore = simRef.current.score + simRef.current.coins * 50;
      recordScore('subway-surfers', finalScore);
      const cashReward = finalScore >= 1500 ? 0.5 : 0.25;
      addToast({
        type: 'cash_reward',
        title: 'Subway Surfer Run Ended',
        subtitle: `${reason} Score: ${finalScore} · ${simRef.current.coins} coins collected!`,
        cash: cashReward,
        coins: simRef.current.coins * 5,
      });
    },
    [addToast, recordScore]
  );

  const cbRef = useRef({ triggerCrash });
  cbRef.current = { triggerCrash };

  const startGame = useCallback(() => {
    soundManager.playClick();
    sceneActionsRef.current.clearAll();
    simRef.current = {
      playing: true,
      over: false,
      lane: 1,
      action: 'run',
      actionTimer: 0,
      score: 0,
      coins: 0,
      speed: 14,
      spawnTimer: 0.4,
      obstacles: [],
      coinItems: [],
    };
    setScore(0);
    setCoins(0);
    setGameOver(false);
    setIsPlaying(true);
  }, []);

  const jump = useCallback(() => {
    if (!simRef.current.playing || simRef.current.action !== 'run') return;
    soundManager.playMove();
    simRef.current.action = 'jump';
    simRef.current.actionTimer = 0.6;
  }, []);

  const roll = useCallback(() => {
    if (!simRef.current.playing || simRef.current.action !== 'run') return;
    soundManager.playMove();
    simRef.current.action = 'roll';
    simRef.current.actionTimer = 0.6;
  }, []);

  const moveLeft = useCallback(() => {
    if (!simRef.current.playing) return;
    soundManager.playMove();
    simRef.current.lane = Math.max(0, simRef.current.lane - 1);
  }, []);

  const moveRight = useCallback(() => {
    if (!simRef.current.playing) return;
    soundManager.playMove();
    simRef.current.lane = Math.min(2, simRef.current.lane + 1);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!simRef.current.playing) {
        if (e.code === 'Space' || e.key === 'Enter') startGame();
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveLeft();
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveRight();
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.code === 'Space') {
        e.preventDefault();
        jump();
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        roll();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [jump, moveLeft, moveRight, roll, startGame]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const stage = createGameStage(container, {
      background: 0x09111f,
      fogColor: 0x09111f,
      fogDensity: 0.02,
      cameraPos: [0, 3.8, 7.6],
      lookAt: [0, 1.0, -7],
      rimLightColor: 0x38bdf8,
    });
    const burst = new BurstSystem(stage.scene);

    // 3D Subway Track Deck + 3 rails + sleepers
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 0.4, 90),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 })
    );
    deck.position.set(0, -0.2, -32);
    deck.receiveShadow = true;
    stage.scene.add(deck);

    const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });
    for (const lx of LANE_X) {
      for (const offset of [-0.55, 0.55]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 90), railMat);
        rail.position.set(lx + offset, 0.04, -32);
        stage.scene.add(rail);
      }
    }

    // Moving sleepers + city towers for speed sensation
    const ties: THREE.Mesh[] = [];
    const tieMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });
    for (let i = 0; i < 24; i++) {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.04, 0.22), tieMat);
      tie.position.set(0, 0.02, 6 - i * 3);
      stage.scene.add(tie);
      ties.push(tie);
    }

    const buildings: THREE.Mesh[] = [];
    const bMat = new THREE.MeshStandardMaterial({ color: 0x162236, roughness: 0.7, metalness: 0.3 });
    for (let i = 0; i < 16; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const h = 5 + (i % 4) * 2.5;
      const b = new THREE.Mesh(new THREE.BoxGeometry(3.2, h, 3.8), bMat);
      b.position.set(side * 6.8, h / 2 - 0.5, 4 - Math.floor(i / 2) * 8);
      stage.scene.add(b);
      buildings.push(b);
    }

    // Player 3D Runner Avatar
    const player = createRunnerAvatar3D(0x0284c7, 0x10b981);
    player.position.set(0, 0, 2.2);
    stage.scene.add(player);

    const worldGroup = new THREE.Group();
    stage.scene.add(worldGroup);

    const clearAll = () => {
      for (const o of simRef.current.obstacles) worldGroup.remove(o.group);
      for (const c of simRef.current.coinItems) worldGroup.remove(c.mesh);
      simRef.current.obstacles = [];
      simRef.current.coinItems = [];
    };
    sceneActionsRef.current = { clearAll };

    stage.setOnFrame((dt, elapsed) => {
      const s = simRef.current;

      // Scroll sleepers and side skyline when playing
      const scrollSpd = s.playing ? s.speed : 3;
      for (const t of ties) {
        t.position.z += scrollSpd * dt;
        if (t.position.z > 8) t.position.z -= 72;
      }
      for (const b of buildings) {
        b.position.z += scrollSpd * dt;
        if (b.position.z > 10) b.position.z -= 64;
      }

      if (s.playing && !s.over) {
        s.score += Math.floor(dt * s.speed * 2.4);
        s.speed = Math.min(28, s.speed + dt * 0.35);
        setScore(s.score);

        if (s.actionTimer > 0) {
          s.actionTimer -= dt;
          if (s.actionTimer <= 0) s.action = 'run';
        }

        // Smooth lane & jump/roll animation on 3D surfer
        const targetX = LANE_X[s.lane];
        player.position.x += (targetX - player.position.x) * Math.min(1, dt * 15);
        const targetY = s.action === 'jump' ? Math.sin((s.actionTimer / 0.6) * Math.PI) * 1.9 : 0;
        player.position.y = targetY;
        const targetScaleY = s.action === 'roll' ? 0.5 : 1;
        player.scale.y += (targetScaleY - player.scale.y) * Math.min(1, dt * 18);
        player.rotation.z = (player.position.x - targetX) * 0.25;

        // Spawn obstacles + coin lines
        s.spawnTimer -= dt;
        if (s.spawnTimer <= 0) {
          s.spawnTimer = Math.max(0.55, 1.3 - (s.speed - 14) * 0.04);
          const chosenLane = Math.floor(Math.random() * 3);
          const types: ('barrier' | 'train' | 'overhead')[] = ['barrier', 'train', 'overhead'];
          const type = types[Math.floor(Math.random() * types.length)];
          const group =
            type === 'train' ? createTrain3D() : type === 'barrier' ? createBarrier3D() : createOverhead3D();
          group.position.set(LANE_X[chosenLane], 0, -48);
          worldGroup.add(group);
          s.obstacles.push({ lane: chosenLane, z: -48, type, group });

          const coinLane = (chosenLane + 1) % 3;
          for (let k = 0; k < 3; k++) {
            const coinMesh = createCoin3D(0xfacc15);
            const cz = -48 - k * 2.2;
            coinMesh.position.set(LANE_X[coinLane], 0.75, cz);
            worldGroup.add(coinMesh);
            s.coinItems.push({ lane: coinLane, z: cz, collected: false, mesh: coinMesh });
          }
        }

        // Move & check obstacles
        for (let i = s.obstacles.length - 1; i >= 0; i--) {
          const obs = s.obstacles[i];
          obs.z += s.speed * dt;
          obs.group.position.z = obs.z;

          const hitZ = obs.type === 'train' ? Math.abs(obs.z - 2.2) < 2.2 : Math.abs(obs.z - 2.2) < 0.75;
          if (hitZ && obs.lane === s.lane) {
            if (obs.type === 'barrier' && s.action !== 'jump') {
              burst.emit([player.position.x, 0.9, 2.2], 0xef4444, 22, 7);
              cbRef.current.triggerCrash('Crashed into track barrier!');
              return;
            }
            if (obs.type === 'overhead' && s.action !== 'roll') {
              burst.emit([player.position.x, 1.2, 2.2], 0x22d3ee, 22, 7);
              cbRef.current.triggerCrash('Hit overhead subway signal! Remember to slide!');
              return;
            }
            if (obs.type === 'train') {
              burst.emit([player.position.x, 1.0, 2.2], 0xef4444, 24, 8);
              cbRef.current.triggerCrash('Subway train collision! Switch tracks earlier!');
              return;
            }
          }

          if (obs.z > 8) {
            worldGroup.remove(obs.group);
            s.obstacles.splice(i, 1);
          }
        }

        // Move & collect coins
        for (let i = s.coinItems.length - 1; i >= 0; i--) {
          const c = s.coinItems[i];
          c.z += s.speed * dt;
          c.mesh.position.z = c.z;
          c.mesh.rotation.y = elapsed * 4;

          if (!c.collected && Math.abs(c.z - 2.2) < 0.9 && c.lane === s.lane) {
            c.collected = true;
            worldGroup.remove(c.mesh);
            s.coinItems.splice(i, 1);
            burst.emit([LANE_X[c.lane], 0.8, 2.2], 0xfacc15, 10, 4.5);
            soundManager.playCashChime();
            s.coins += 1;
            s.score += 50;
            setCoins(s.coins);
            setScore(s.score);
          } else if (c.z > 8) {
            worldGroup.remove(c.mesh);
            s.coinItems.splice(i, 1);
          }
        }
      } else {
        player.position.y = Math.sin(elapsed * 3) * 0.08;
      }

      burst.update(dt);
    });

    return () => {
      burst.dispose();
      stage.dispose();
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-lg mx-auto p-2 sm:p-3 select-none">
      {/* Top HUD */}
      <div className="w-full flex items-center justify-between mb-3 bg-neutral-900 border border-neutral-800 p-3 rounded-2xl">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center p-1">
            <GameArtworkIcon gameId="subway-surfers" className="w-full h-full" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-neutral-400 block leading-tight">Score</span>
            <span className="text-base font-black text-amber-400 font-mono tabular-nums">{score}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-xl">
          <GameSprite token="coin" className="w-4 h-4" />
          <span className="text-sm font-black text-amber-300 font-mono tabular-nums">{coins}</span>
        </div>

        <div className="text-right">
          <span className="text-[10px] text-neutral-400 block leading-tight">High Score</span>
          <span className="text-xs font-black text-emerald-400 font-mono tabular-nums">{gameStats.highScore}</span>
        </div>
      </div>

      {/* 3D Runner Viewport */}
      <div className="relative w-full h-[380px] sm:h-[420px] bg-[#09111f] rounded-3xl border-2 border-neutral-700 overflow-hidden shadow-2xl">
        <div ref={containerRef} className="w-full h-full" />

        {(!isPlaying || gameOver) && (
          <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 text-center z-20">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-[#00875a] to-[#34a853] border-2 border-emerald-400/40 flex items-center justify-center shadow-2xl mb-3 p-2.5">
              <GameArtworkIcon gameId="subway-surfers" className="w-full h-full" />
            </div>
            <h2 className="text-2xl font-black text-white font-display">Subway Track Surfers 3D</h2>
            <p className="text-xs text-neutral-300 mt-1 mb-4 max-w-xs">
              Switch between 3D rails, JUMP over red barriers, and SLIDE under overhead gantries!
            </p>

            {gameOver && (
              <div className="bg-neutral-900 border border-neutral-800 p-3.5 rounded-2xl w-full max-w-xs mb-4">
                <span className="text-xs text-neutral-400 block">Total Score</span>
                <span className="text-2xl font-black text-amber-400 font-mono tabular-nums">
                  {score + coins * 50}
                </span>
                <div className="flex justify-around text-xs text-neutral-400 mt-2 pt-2 border-t border-neutral-800">
                  <span>Distance: {score}m</span>
                  <span>Coins: {coins}</span>
                </div>
              </div>
            )}

            <button
              onClick={startGame}
              className="px-8 py-3 bg-gradient-to-r from-[#00875a] to-[#34a853] hover:from-emerald-500 hover:to-emerald-400 active:scale-95 text-white font-black text-sm rounded-2xl shadow-xl flex items-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              {gameOver ? 'Play Again' : 'Start 3D Run'}
            </button>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="w-full mt-3 grid grid-cols-4 gap-2">
        <button
          onClick={moveLeft}
          className="py-3 bg-neutral-900 hover:bg-neutral-800 active:bg-[#00875a] border border-neutral-700 rounded-2xl flex flex-col items-center justify-center font-bold text-xs text-white"
        >
          <ArrowLeft className="w-4 h-4 mb-0.5" />
          <span>Left</span>
        </button>
        <button
          onClick={jump}
          className="py-3 bg-neutral-900 hover:bg-neutral-800 active:bg-amber-500 border border-neutral-700 rounded-2xl flex flex-col items-center justify-center font-bold text-xs text-white"
        >
          <ArrowUp className="w-4 h-4 mb-0.5 text-amber-400" />
          <span>Jump</span>
        </button>
        <button
          onClick={roll}
          className="py-3 bg-neutral-900 hover:bg-neutral-800 active:bg-purple-500 border border-neutral-700 rounded-2xl flex flex-col items-center justify-center font-bold text-xs text-white"
        >
          <ArrowDown className="w-4 h-4 mb-0.5 text-purple-400" />
          <span>Slide</span>
        </button>
        <button
          onClick={moveRight}
          className="py-3 bg-neutral-900 hover:bg-neutral-800 active:bg-[#00875a] border border-neutral-700 rounded-2xl flex flex-col items-center justify-center font-bold text-xs text-white"
        >
          <ArrowRight className="w-4 h-4 mb-0.5" />
          <span>Right</span>
        </button>
      </div>
    </div>
  );
};
