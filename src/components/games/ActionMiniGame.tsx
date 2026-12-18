import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import {
  Clock,
  Flame,
  Music,
  Target,
  Shield,
  ArrowUp,
  ArrowUpLeft,
  ArrowUpRight,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { GameArtworkIcon } from './GameSprites';
import { createGameStage, makeTextTexture, BurstSystem } from './three/threeUtils';
import { createDart3D, createRunnerAvatar3D } from './three/models3D';

interface ActionMiniGameProps {
  gameId: string;
  gameTitle: string;
  category: string;
  icon?: string;
  primaryColor: string;
  description: string;
  mechanic: 'rhythm' | 'typing' | 'penalty' | 'burger' | 'darts' | 'hopper' | 'sliding15';
}

type BurgerIng = 'lettuce' | 'cheese' | 'patty' | 'tomato';

const BURGER_INGREDIENTS: Array<{ id: BurgerIng; label: string; color: string }> = [
  { id: 'lettuce', label: 'Lettuce', color: '#22C55E' },
  { id: 'cheese', label: 'Cheese', color: '#FACC15' },
  { id: 'patty', label: 'Beef Patty', color: '#78350F' },
  { id: 'tomato', label: 'Tomato', color: '#EF4444' },
];

const IngredientSwatch: React.FC<{ id: BurgerIng }> = ({ id }) => {
  if (id === 'lettuce') {
    return (
      <svg viewBox="0 0 40 16" className="w-8 h-3.5" fill="none" aria-hidden="true">
        <path d="M3 9C8 4 14 12 20 7C26 3 32 11 37 8" stroke="#22C55E" strokeWidth="5" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'cheese') {
    return (
      <svg viewBox="0 0 40 14" className="w-8 h-3" fill="none" aria-hidden="true">
        <path d="M3 4H37L31 12L20 7L9 12L3 4Z" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.5" />
      </svg>
    );
  }
  if (id === 'patty') {
    return (
      <svg viewBox="0 0 40 14" className="w-8 h-3" fill="none" aria-hidden="true">
        <rect x="3" y="2" width="34" height="10" rx="5" fill="#78350F" stroke="#451A03" strokeWidth="1.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 40 14" className="w-8 h-3" fill="none" aria-hidden="true">
      <rect x="5" y="3" width="30" height="8" rx="4" fill="#EF4444" stroke="#991B1B" strokeWidth="1.5" />
    </svg>
  );
};

const createShuffled15 = (): number[] => {
  const arr = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0];
  let empty = 15;
  for (let i = 0; i < 60; i++) {
    const r = Math.floor(empty / 4);
    const c = empty % 4;
    const neighbors: number[] = [];
    if (r > 0) neighbors.push(empty - 4);
    if (r < 3) neighbors.push(empty + 4);
    if (c > 0) neighbors.push(empty - 1);
    if (c < 3) neighbors.push(empty + 1);
    const pick = neighbors[Math.floor(Math.random() * neighbors.length)];
    [arr[empty], arr[pick]] = [arr[pick], arr[empty]];
    empty = pick;
  }
  return arr;
};

export const ActionMiniGame: React.FC<ActionMiniGameProps> = ({
  gameId,
  gameTitle,
  description,
  mechanic,
}) => {
  const { stats, recordScore, addToast } = useGame();
  const gameStats = stats[gameId] || { highScore: 0, timesPlayed: 0 };

  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [streak, setStreak] = useState(0);

  const scoreRef = useRef(0);
  const endedRef = useRef(false);
  scoreRef.current = score;

  const containerRef = useRef<HTMLDivElement>(null);
  const burstsRef = useRef<BurstSystem | null>(null);

  // Rhythm Tiles
  const [rhythmTiles, setRhythmTiles] = useState<{ id: number; lane: number; y: number }[]>([]);

  // Typing words
  const WORDS = ['CYBER', 'NINJA', 'RETRO', 'COMBO', 'PIXEL', 'SONE', 'QUEST', 'TURBO', 'ARCADE', 'SPEED'];
  const [targetWord, setTargetWord] = useState('CYBER');
  const [typedInput, setTypedInput] = useState('');

  // Penalty kick
  const [goaliePos, setGoaliePos] = useState<'left' | 'center' | 'right'>('center');
  const [kickResult, setKickResult] = useState<{ text: string; scored: boolean } | null>(null);
  const [kickDir, setKickDir] = useState<'left' | 'center' | 'right' | null>(null);
  const kickAnimRef = useRef(0);

  // Burger stacker
  const [burgerOrder, setBurgerOrder] = useState<BurgerIng[]>(['lettuce', 'patty', 'cheese']);
  const [currentBurger, setCurrentBurger] = useState<BurgerIng[]>([]);

  // Darts / Bottle Flip reticle
  const [reticleX, setReticleX] = useState(50);
  const reticleDirRef = useRef(1);
  const throwAnimRef = useRef(0);

  // Hopper progress
  const [hopLane, setHopLane] = useState(0);
  const hopPulseRef = useRef(0);

  // Sliding 15-puzzle
  const [tiles, setTiles] = useState<number[]>(() => createShuffled15());

  const handleSlideTile = useCallback(
    (idx: number) => {
      if (!isPlaying) return;
      const emptyIdx = tiles.indexOf(0);
      const r = Math.floor(idx / 4);
      const c = idx % 4;
      const er = Math.floor(emptyIdx / 4);
      const ec = emptyIdx % 4;
      if (Math.abs(r - er) + Math.abs(c - ec) !== 1) return;

      soundManager.playMove();
      const next = [...tiles];
      [next[idx], next[emptyIdx]] = [next[emptyIdx], next[idx]];
      setTiles(next);
      setScore((s) => s + 15);
      setStreak((s) => s + 1);
      burstsRef.current?.emit(new THREE.Vector3((ec - 1.5) * 1.15, 0.3, (er - 1.5) * 1.15), 0x34d399, 10, 3);
    },
    [isPlaying, tiles]
  );

  const handleSlideTileRef = useRef(handleSlideTile);
  handleSlideTileRef.current = handleSlideTile;

  // Timer & completion
  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setTimeLeft((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isPlaying]);

  useEffect(() => {
    if (isPlaying && timeLeft <= 0 && !endedRef.current) {
      endedRef.current = true;
      setIsPlaying(false);
      const finalScore = scoreRef.current;
      soundManager.playLevelUp();
      recordScore(gameId, finalScore);
      addToast({
        type: 'cash_reward',
        title: `${gameTitle} Completed!`,
        subtitle: `Score: ${finalScore} points! Cash bounty added.`,
        cash: finalScore >= 300 ? 0.40 : 0.20,
        xp: finalScore,
      });
    }
  }, [isPlaying, timeLeft, gameId, gameTitle, recordScore, addToast]);

  // Mechanic ticks
  useEffect(() => {
    if (!isPlaying) return;
    if (mechanic === 'darts') {
      const ticker = setInterval(() => {
        setReticleX((prev) => {
          let next = prev + reticleDirRef.current * 4.5;
          if (next >= 92) {
            next = 92;
            reticleDirRef.current = -1;
          } else if (next <= 8) {
            next = 8;
            reticleDirRef.current = 1;
          }
          return next;
        });
      }, 45);
      return () => clearInterval(ticker);
    }
    if (mechanic === 'rhythm') {
      const ticker = setInterval(() => {
        setRhythmTiles((prev) => [
          ...prev.filter((t) => t.y < 100).map((t) => ({ ...t, y: t.y + 15 })),
          { id: Date.now() + Math.random(), lane: Math.floor(Math.random() * 4), y: 0 },
        ]);
      }, 520);
      return () => clearInterval(ticker);
    }
  }, [isPlaying, mechanic]);

  // Sync Refs for 3D render loop
  const liveRef = useRef({
    rhythmTiles,
    streak,
    goaliePos,
    kickDir,
    currentBurger,
    reticleX,
    hopLane,
    tiles,
    isPlaying,
  });
  liveRef.current = {
    rhythmTiles,
    streak,
    goaliePos,
    kickDir,
    currentBurger,
    reticleX,
    hopLane,
    tiles,
    isPlaying,
  };

  // Dedicated 3D WebGL Viewport tailored to mechanic
  useEffect(() => {
    if (!containerRef.current) return;

    const stage = createGameStage(containerRef.current, {
      background: mechanic === 'penalty' ? 0x071a12 : mechanic === 'burger' ? 0x1c120b : 0x070b14,
      fogDensity: 0.032,
      cameraPos:
        mechanic === 'sliding15'
          ? [0, 5.4, 3.8]
          : mechanic === 'rhythm'
          ? [0, 3.6, 5.2]
          : mechanic === 'hopper'
          ? [0, 3.2, 5.4]
          : [0, 2.0, 5.4],
      fov: 44,
      orbitControls: false,
    });

    const bursts = new BurstSystem(stage.scene);
    burstsRef.current = bursts;

    // 1. RHYTHM HIGHWAY 3D
    const laneColors = [0x22d3ee, 0xa855f7, 0xf43f5e, 0x10b981];
    const rhythmNotePool: THREE.Mesh[] = [];
    const receptorMeshes: THREE.Mesh[] = [];
    if (mechanic === 'rhythm') {
      const road = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 0.12, 9),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.5 })
      );
      road.position.set(0, -0.1, -1.5);
      stage.scene.add(road);

      for (let i = 0; i < 4; i++) {
        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(0.85, 0.14, 0.55),
          new THREE.MeshStandardMaterial({ color: laneColors[i], emissive: laneColors[i], emissiveIntensity: 0.55 })
        );
        pad.position.set((i - 1.5) * 1.02, 0.02, 2.0);
        receptorMeshes.push(pad);
        stage.scene.add(pad);
      }
      for (let i = 0; i < 16; i++) {
        const note = new THREE.Mesh(
          new THREE.BoxGeometry(0.76, 0.24, 0.42),
          new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x22d3ee, emissiveIntensity: 0.7 })
        );
        note.visible = false;
        rhythmNotePool.push(note);
        stage.scene.add(note);
      }
    }

    // 2. TYPING HOLO TERMINAL 3D
    let holoPrism: THREE.Mesh | null = null;
    let holoRing: THREE.Mesh | null = null;
    if (mechanic === 'typing') {
      holoPrism = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.95, 0),
        new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0891b2, emissiveIntensity: 0.75, metalness: 0.75, roughness: 0.2 })
      );
      holoPrism.position.y = 0.65;
      holoRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.45, 0.05, 10, 36),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.65 })
      );
      holoRing.position.y = 0.65;
      stage.scene.add(holoPrism, holoRing);
    }

    // 3. PENALTY 3D SOCCER STADIUM
    let goalieGroup: THREE.Group | null = null;
    let ballMesh: THREE.Mesh | null = null;
    if (mechanic === 'penalty') {
      const turf = new THREE.Mesh(
        new THREE.BoxGeometry(9, 0.2, 8),
        new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 })
      );
      turf.position.set(0, -0.1, 0);
      turf.receiveShadow = true;
      stage.scene.add(turf);

      const postMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.4 });
      [-2.1, 2.1].forEach((px) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.1, 12), postMat);
        post.position.set(px, 1.05, -1.6);
        stage.scene.add(post);
      });
      const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.35, 12), postMat);
      crossbar.rotation.z = Math.PI / 2;
      crossbar.position.set(0, 2.1, -1.6);
      stage.scene.add(crossbar);

      const net = new THREE.Mesh(
        new THREE.BoxGeometry(4.1, 2.0, 0.9),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, wireframe: true, transparent: true, opacity: 0.35 })
      );
      net.position.set(0, 1.0, -2.05);
      stage.scene.add(net);

      goalieGroup = createRunnerAvatar3D(0x22c55e, 0x0f172a);
      goalieGroup.scale.setScalar(1.35);
      goalieGroup.position.set(0, 0, -1.25);
      stage.scene.add(goalieGroup);

      ballMesh = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.28, 1),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.1 })
      );
      ballMesh.position.set(0, 0.28, 2.2);
      ballMesh.castShadow = true;
      stage.scene.add(ballMesh);
    }

    // 4. BURGER 3D COUNTER
    const burgerSlot = new THREE.Group();
    if (mechanic === 'burger') {
      const plate = new THREE.Mesh(
        new THREE.CylinderGeometry(1.5, 1.35, 0.14, 28),
        new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.25 })
      );
      plate.position.y = -0.05;
      const bottomBun = new THREE.Mesh(
        new THREE.CylinderGeometry(0.92, 0.85, 0.28, 24),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5 })
      );
      bottomBun.position.y = 0.16;
      stage.scene.add(plate, bottomBun, burgerSlot);
    }
    let lastBurgerLen = -1;

    // 5. DARTS / BOTTLE FLIP 3D
    let boardGroup: THREE.Group | null = null;
    let reticleRing: THREE.Mesh | null = null;
    let thrownDart: THREE.Group | null = null;
    let bottleGroup: THREE.Group | null = null;
    const isBottle = gameId === 'bottle-flip';
    if (mechanic === 'darts') {
      if (isBottle) {
        const table = new THREE.Mesh(
          new THREE.BoxGeometry(5.5, 0.25, 3.6),
          new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 })
        );
        table.position.y = -0.15;
        stage.scene.add(table);
        bottleGroup = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.34, 1.15, 18),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.88 })
        );
        body.position.y = 0.58;
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.12, 0.2, 12),
          new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.3 })
        );
        cap.position.y = 1.25;
        bottleGroup.add(body, cap);
        bottleGroup.position.set(0, 0, 0);
        stage.scene.add(bottleGroup);
      } else {
        boardGroup = new THREE.Group();
        const rings: Array<[number, number]> = [
          [1.5, 0x0f172a],
          [1.15, 0xef4444],
          [0.75, 0x22c55e],
          [0.32, 0xfacc15],
        ];
        rings.forEach(([rad, col], idx) => {
          const disc = new THREE.Mesh(
            new THREE.CylinderGeometry(rad, rad, 0.12, 32),
            new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 })
          );
          disc.rotation.x = Math.PI / 2;
          disc.position.z = idx * 0.02;
          boardGroup!.add(disc);
        });
        boardGroup.position.set(0, 0.6, -1.0);
        stage.scene.add(boardGroup);

        reticleRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.22, 0.035, 8, 24),
          new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 0.9 })
        );
        reticleRing.position.set(0, 0.6, -0.75);
        stage.scene.add(reticleRing);

        thrownDart = createDart3D(0x38bdf8);
        thrownDart.position.set(0, 0.6, 1.5);
        stage.scene.add(thrownDart);
      }
    }

    // 6. HOPPER 3D ROAD
    let hopperHero: THREE.Group | null = null;
    const roadStripes: THREE.Mesh[] = [];
    if (mechanic === 'hopper') {
      const road = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 0.2, 16),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
      );
      road.position.set(0, -0.1, -3);
      stage.scene.add(road);
      for (let i = 0; i < 8; i++) {
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(5.2, 0.05, 0.16),
          new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.4 })
        );
        bar.position.set(0, 0.03, 3 - i * 1.6);
        roadStripes.push(bar);
        stage.scene.add(bar);
      }
      hopperHero = createRunnerAvatar3D(0x10b981, 0xfacc15);
      hopperHero.scale.setScalar(1.2);
      hopperHero.position.set(0, 0, 1.5);
      stage.scene.add(hopperHero);
    }

    // 7. SLIDING 15 PUZZLE 3D
    const slideMeshes: THREE.Mesh[] = [];
    const slideTargets: Array<{ x: number; z: number }> = [];
    const slideTexCache: THREE.CanvasTexture[] = [];
    if (mechanic === 'sliding15') {
      const tray = new THREE.Mesh(
        new THREE.BoxGeometry(5.1, 0.3, 5.1),
        new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5, metalness: 0.35 })
      );
      tray.position.y = -0.2;
      stage.scene.add(tray);

      for (let val = 1; val <= 15; val++) {
        const tex = makeTextTexture(String(val), {
          size: 160,
          bg: '#1e293b',
          border: '#38bdf8',
          fg: '#f8fafc',
          fontSize: 84,
        });
        slideTexCache.push(tex);
        const sideM = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
        const topM = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3 });
        const tile = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.24, 0.98), [sideM, sideM, topM, sideM, sideM, sideM]);
        tile.castShadow = true;
        tile.userData.tileVal = val;
        stage.scene.add(tile);
        slideMeshes.push(tile);
        slideTargets.push({ x: 0, z: 0 });
      }
    }

    const dom = stage.renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      if (mechanic === 'sliding15') {
        const hits = stage.pick(e.clientX, e.clientY, slideMeshes);
        const hit = hits[0];
        if (hit && typeof hit.object.userData.tileVal === 'number') {
          const val = hit.object.userData.tileVal;
          const idx = liveRef.current.tiles.indexOf(val);
          if (idx >= 0) handleSlideTileRef.current(idx);
        }
      }
    };
    dom.addEventListener('pointerdown', onPointerDown);

    stage.setOnFrame((dt, elapsed) => {
      const cur = liveRef.current;

      if (mechanic === 'rhythm') {
        rhythmNotePool.forEach((n, i) => {
          const t = cur.rhythmTiles[i];
          if (t) {
            n.visible = true;
            n.position.set((t.lane - 1.5) * 1.02, 0.18, -3.5 + (t.y / 100) * 5.8);
            const mat = n.material as THREE.MeshStandardMaterial;
            mat.color.setHex(laneColors[t.lane % 4]);
            mat.emissive.setHex(laneColors[t.lane % 4]);
          } else {
            n.visible = false;
          }
        });
        receptorMeshes.forEach((r, idx) => {
          r.scale.y = 1 + Math.sin(elapsed * 5 + idx) * 0.12;
        });
      }

      if (mechanic === 'typing' && holoPrism && holoRing) {
        const spd = 1 + Math.min(cur.streak * 0.25, 2.5);
        holoPrism.rotation.y += dt * 1.3 * spd;
        holoPrism.rotation.x += dt * 0.5 * spd;
        holoRing.rotation.x += dt * 1.1 * spd;
        holoRing.rotation.y -= dt * 0.8 * spd;
      }

      if (mechanic === 'penalty' && goalieGroup && ballMesh) {
        const gx = cur.goaliePos === 'left' ? -1.4 : cur.goaliePos === 'right' ? 1.4 : 0;
        goalieGroup.position.x += (gx - goalieGroup.position.x) * Math.min(1, dt * 10);
        if (kickAnimRef.current > 0) {
          kickAnimRef.current = Math.max(0, kickAnimRef.current - dt * 1.8);
          const p = 1 - kickAnimRef.current;
          const tx = cur.kickDir === 'left' ? -1.45 : cur.kickDir === 'right' ? 1.45 : 0;
          ballMesh.position.set(tx * p, 0.28 + Math.sin(p * Math.PI) * 1.4, 2.2 - p * 3.8);
          ballMesh.rotation.x -= dt * 14;
        } else {
          ballMesh.position.set(0, 0.28, 2.2);
          ballMesh.rotation.y += dt * 0.8;
        }
      }

      if (mechanic === 'burger') {
        if (cur.currentBurger.length !== lastBurgerLen) {
          lastBurgerLen = cur.currentBurger.length;
          while (burgerSlot.children.length > 0) burgerSlot.remove(burgerSlot.children[0]);
          cur.currentBurger.forEach((ing, i) => {
            const col = ing === 'lettuce' ? 0x22c55e : ing === 'cheese' ? 0xfacc15 : ing === 'patty' ? 0x78350f : 0xef4444;
            const layer = new THREE.Mesh(
              ing === 'cheese'
                ? new THREE.BoxGeometry(1.6, 0.1, 1.6)
                : new THREE.CylinderGeometry(0.88, 0.9, 0.18, 22),
              new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 })
            );
            layer.position.y = 0.38 + i * 0.21;
            burgerSlot.add(layer);
          });
          if (cur.currentBurger.length >= 3) {
            const topBun = new THREE.Mesh(
              new THREE.SphereGeometry(0.88, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2),
              new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45 })
            );
            topBun.position.y = 0.34 + cur.currentBurger.length * 0.21;
            burgerSlot.add(topBun);
          }
        }
        burgerSlot.rotation.y += dt * 0.9;
      }

      if (mechanic === 'darts') {
        if (isBottle && bottleGroup) {
          if (throwAnimRef.current > 0) {
            throwAnimRef.current = Math.max(0, throwAnimRef.current - dt * 2.2);
            const p = 1 - throwAnimRef.current;
            bottleGroup.position.y = Math.sin(p * Math.PI) * 1.9;
            bottleGroup.rotation.x = p * Math.PI * 2;
          } else {
            bottleGroup.position.y = 0;
            bottleGroup.rotation.x = 0;
            bottleGroup.rotation.y += dt * 0.7;
          }
        } else if (reticleRing && thrownDart) {
          const rx = ((cur.reticleX - 50) / 50) * 1.5;
          reticleRing.position.x = rx;
          if (throwAnimRef.current > 0) {
            throwAnimRef.current = Math.max(0, throwAnimRef.current - dt * 3);
            const p = 1 - throwAnimRef.current;
            thrownDart.position.set(rx * p, 0.6 + Math.sin(p * Math.PI) * 0.3, 1.5 - p * 2.3);
          } else {
            thrownDart.position.set(rx, 0.25, 1.5);
          }
        }
      }

      if (mechanic === 'hopper' && hopperHero) {
        if (hopPulseRef.current > 0) {
          hopPulseRef.current = Math.max(0, hopPulseRef.current - dt * 4);
          hopperHero.position.y = Math.sin(hopPulseRef.current * Math.PI) * 0.95;
        } else {
          hopperHero.position.y = 0;
        }
        roadStripes.forEach((bar, i) => {
          const offset = (cur.hopLane * 1.6 + i * 1.6) % 12.8;
          bar.position.z = 3 - offset;
        });
      }

      if (mechanic === 'sliding15') {
        for (let val = 1; val <= 15; val++) {
          const idx = cur.tiles.indexOf(val);
          const r = Math.floor(idx / 4);
          const c = idx % 4;
          const mesh = slideMeshes[val - 1];
          const tx = (c - 1.5) * 1.12;
          const tz = (r - 1.5) * 1.12;
          mesh.position.x += (tx - mesh.position.x) * Math.min(1, dt * 16);
          mesh.position.z += (tz - mesh.position.z) * Math.min(1, dt * 16);
          mesh.position.y = 0.08;
          const mats = mesh.material as THREE.MeshStandardMaterial[];
          mats[2].emissive.setHex(val === idx + 1 ? 0x059669 : 0x000000);
          mats[2].emissiveIntensity = val === idx + 1 ? 0.35 : 0;
        }
      }

      bursts.update(dt);
    });

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      slideTexCache.forEach((t) => t.dispose());
      stage.dispose();
    };
  }, [mechanic, gameId]);

  const startGame = () => {
    soundManager.playClick();
    endedRef.current = false;
    scoreRef.current = 0;
    setIsPlaying(true);
    setScore(0);
    setTimeLeft(30);
    setStreak(0);
    setKickResult(null);
    setKickDir(null);
    setCurrentBurger([]);
    setRhythmTiles([]);
    setHopLane(0);
    setTiles(createShuffled15());
    setTargetWord(WORDS[Math.floor(Math.random() * WORDS.length)]);
    setTypedInput('');
  };

  const handleRhythmTap = (lane: number) => {
    if (!isPlaying) return;
    soundManager.playMove();
    const hitTile = rhythmTiles.find((t) => t.lane === lane && t.y > 55 && t.y < 98);
    burstsRef.current?.emit(new THREE.Vector3((lane - 1.5) * 1.02, 0.3, 2.0), 0x22d3ee, hitTile ? 18 : 6, 3.8);
    if (hitTile) {
      setScore((s) => s + 30 + streak * 5);
      setStreak((s) => s + 1);
      setRhythmTiles((prev) => prev.filter((t) => t.id !== hitTile.id));
    } else {
      setScore((s) => s + 10);
      setStreak(0);
    }
  };

  const handleTypeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.toUpperCase();
    setTypedInput(val);
    burstsRef.current?.emit(new THREE.Vector3(0, 0.7, 0), 0x38bdf8, 6, 2.5);
    if (val === targetWord) {
      soundManager.playMove();
      setScore((s) => s + 50 + streak * 10);
      setStreak((s) => s + 1);
      setTypedInput('');
      setTargetWord(WORDS[Math.floor(Math.random() * WORDS.length)]);
      burstsRef.current?.emit(new THREE.Vector3(0, 0.7, 0), 0x10b981, 24, 5);
    }
  };

  const handleShoot = (direction: 'left' | 'center' | 'right') => {
    if (!isPlaying) return;
    const gChoice: ('left' | 'center' | 'right')[] = ['left', 'center', 'right'];
    const botPick = gChoice[Math.floor(Math.random() * gChoice.length)];
    setGoaliePos(botPick);
    setKickDir(direction);
    kickAnimRef.current = 1;

    if (direction !== botPick) {
      soundManager.playLevelUp();
      setKickResult({ text: 'GOAL! Clean Strike into the net!', scored: true });
      setScore((s) => s + 50);
      setStreak((s) => s + 1);
      burstsRef.current?.emit(new THREE.Vector3(0, 1.1, -1.6), 0x10b981, 24, 5);
    } else {
      soundManager.playClick();
      setKickResult({ text: 'SAVED by the keeper!', scored: false });
      setStreak(0);
    }
  };

  const handleAddIngredient = (ing: BurgerIng) => {
    if (!isPlaying) return;
    soundManager.playMove();
    const nextBurger = [...currentBurger, ing];
    setCurrentBurger(nextBurger);
    burstsRef.current?.emit(new THREE.Vector3(0, 0.6, 0), 0xfacc15, 10, 3);

    if (nextBurger.length === burgerOrder.length) {
      const match = nextBurger.every((item, idx) => item === burgerOrder[idx]);
      if (match) {
        soundManager.playCashChime();
        setScore((s) => s + 100);
        setStreak((s) => s + 1);
        setCurrentBurger([]);
        burstsRef.current?.emit(new THREE.Vector3(0, 0.9, 0), 0x10b981, 26, 5);
        const pool: BurgerIng[] = ['lettuce', 'cheese', 'patty', 'tomato'];
        setBurgerOrder([
          pool[Math.floor(Math.random() * pool.length)],
          pool[Math.floor(Math.random() * pool.length)],
          pool[Math.floor(Math.random() * pool.length)],
        ]);
      } else {
        soundManager.playGameOver();
        setCurrentBurger([]);
        setStreak(0);
      }
    }
  };

  const handleThrowDart = () => {
    if (!isPlaying) return;
    soundManager.playMove();
    throwAnimRef.current = 1;
    const distFromCenter = Math.abs(reticleX - 50);
    let pts = 10;
    if (distFromCenter < 8) pts = 100;
    else if (distFromCenter < 20) pts = 50;
    else if (distFromCenter < 35) pts = 25;

    setScore((s) => s + pts);
    setStreak((s) => (pts >= 50 ? s + 1 : 0));
    burstsRef.current?.emit(new THREE.Vector3(((reticleX - 50) / 50) * 1.4, 0.6, -0.7), pts >= 50 ? 0xfacc15 : 0x38bdf8, 18, 4);
  };

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-md mx-auto p-3 select-none">
      {/* Header HUD */}
      <div className="w-full flex items-center justify-between mb-3 bg-neutral-900/80 border border-neutral-800 p-3 rounded-2xl">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-amber-400" />
          <span className="text-sm font-bold text-white font-mono tabular-nums">{timeLeft}s</span>
        </div>

        <div className="flex items-center gap-1 text-xs font-bold text-amber-400 font-mono tabular-nums">
          <Flame className="w-4 h-4 text-amber-500" />
          <span>{streak}x Combo</span>
        </div>

        <div className="text-right">
          <span className="text-xs text-neutral-400 block">Score</span>
          <span className="text-base font-black text-emerald-400 font-mono tabular-nums">{score}</span>
        </div>
      </div>

      {/* 3D WebGL Viewport */}
      <div className="relative w-full h-56 rounded-3xl overflow-hidden border-2 border-neutral-800 bg-[#070b14] mb-3 shadow-2xl">
        <div ref={containerRef} className="w-full h-full cursor-pointer" />

        {!isPlaying && (
          <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-5 text-center z-20">
            <div className="w-12 h-12 mb-2 rounded-2xl bg-neutral-900 border border-neutral-700 flex items-center justify-center p-2">
              <GameArtworkIcon gameId={gameId} className="w-full h-full" />
            </div>
            <h3 className="text-lg font-black text-white font-display">{gameTitle} 3D</h3>
            <p className="text-xs text-neutral-300 mt-1 mb-4 max-w-xs line-clamp-2">{description}</p>
            <button
              onClick={startGame}
              className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-black rounded-2xl text-xs shadow-lg active:scale-95 transition-all"
            >
              Start 3D Play ({gameStats.highScore > 0 ? `Best: ${gameStats.highScore}` : '30s Match'})
            </button>
          </div>
        )}
      </div>

      {/* Interactive Controls Panel */}
      {isPlaying && (
        <div className="w-full flex flex-col items-center gap-3">
          {mechanic === 'rhythm' && (
            <div className="grid grid-cols-4 gap-2 w-full">
              {[0, 1, 2, 3].map((col) => (
                <button
                  key={col}
                  onClick={() => handleRhythmTap(col)}
                  className="py-3.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 rounded-xl font-black text-cyan-400 active:bg-cyan-500 active:text-white active:scale-95 flex items-center justify-center"
                >
                  <Music className="w-5 h-5" />
                </button>
              ))}
            </div>
          )}

          {mechanic === 'typing' && (
            <div className="w-full flex flex-col items-center gap-2.5">
              <div className="p-3 rounded-2xl bg-neutral-900 border border-neutral-800 text-center w-full">
                <span className="text-[10px] text-neutral-400 block">Type Target Word:</span>
                <span className="text-2xl font-black text-cyan-400 font-mono tracking-widest">{targetWord}</span>
              </div>
              <input
                type="text"
                value={typedInput}
                onChange={handleTypeChange}
                placeholder="Type here..."
                autoFocus
                className="w-full py-2.5 px-4 bg-neutral-950 border-2 border-cyan-500 rounded-2xl text-center text-lg font-bold font-mono text-white outline-none"
              />
            </div>
          )}

          {mechanic === 'penalty' && (
            <div className="w-full flex flex-col items-center gap-2">
              {kickResult && (
                <div className={`flex items-center gap-1.5 text-xs font-bold ${kickResult.scored ? 'text-emerald-400' : 'text-amber-300'}`}>
                  {kickResult.scored ? <Target className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
                  <span>{kickResult.text}</span>
                </div>
              )}
              <div className="grid grid-cols-3 gap-2 w-full">
                <button
                  onClick={() => handleShoot('left')}
                  className="py-3 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 rounded-2xl font-bold text-xs text-white flex items-center justify-center gap-1"
                >
                  <ArrowUpLeft className="w-4 h-4 text-emerald-400" /> Left
                </button>
                <button
                  onClick={() => handleShoot('center')}
                  className="py-3 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 rounded-2xl font-bold text-xs text-white flex items-center justify-center gap-1"
                >
                  <ArrowUp className="w-4 h-4 text-emerald-400" /> Center
                </button>
                <button
                  onClick={() => handleShoot('right')}
                  className="py-3 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 rounded-2xl font-bold text-xs text-white flex items-center justify-center gap-1"
                >
                  Right <ArrowUpRight className="w-4 h-4 text-emerald-400" />
                </button>
              </div>
            </div>
          )}

          {mechanic === 'burger' && (
            <div className="w-full flex flex-col items-center gap-2.5">
              <div className="bg-neutral-900 border border-neutral-800 p-2.5 rounded-2xl w-full text-center">
                <span className="text-[10px] text-amber-400 font-bold uppercase block mb-1.5">Order (Bottom to Top)</span>
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  {burgerOrder.map((ing, i) => (
                    <div key={i} className="flex items-center gap-1 bg-neutral-800 px-2 py-1 rounded-lg border border-neutral-700">
                      <IngredientSwatch id={ing} />
                      <span className="text-[11px] font-bold text-white capitalize">{ing}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 w-full">
                {BURGER_INGREDIENTS.map((ing) => (
                  <button
                    key={ing.id}
                    onClick={() => handleAddIngredient(ing.id)}
                    className="py-2.5 px-3 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 rounded-xl text-xs font-bold text-white active:scale-95 flex items-center justify-center gap-2"
                  >
                    <IngredientSwatch id={ing.id} />
                    <span>+ {ing.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {mechanic === 'darts' && (
            <button
              onClick={handleThrowDart}
              className="w-full py-3.5 bg-gradient-to-r from-rose-600 to-amber-500 hover:opacity-90 text-white font-black rounded-2xl text-sm shadow-md active:scale-95 flex items-center justify-center gap-2"
            >
              <Target className="w-4 h-4" />
              <span>{gameId === 'bottle-flip' ? 'FLIP 3D BOTTLE!' : 'THROW 3D DART!'}</span>
            </button>
          )}

          {mechanic === 'sliding15' && (
            <div className="flex items-center justify-between w-full text-xs text-neutral-400">
              <span>Tap any 3D block adjacent to the gap!</span>
              <button
                onClick={() => setTiles(createShuffled15())}
                className="text-xs text-cyan-300 hover:text-white flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reshuffle
              </button>
            </div>
          )}

          {mechanic === 'hopper' && (
            <button
              onClick={() => {
                soundManager.playMove();
                hopPulseRef.current = 1;
                setScore((s) => s + 20);
                setStreak((s) => s + 1);
                setHopLane((l) => l + 1);
                burstsRef.current?.emit(new THREE.Vector3(0, 0.5, 1.5), 0x10b981, 14, 3.5);
              }}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-2xl text-sm shadow-md active:scale-95 flex items-center justify-center gap-2"
            >
              <span>Hop Forward 3D (+20 pts)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
