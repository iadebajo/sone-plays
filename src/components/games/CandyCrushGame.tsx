import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { Play, Sparkles, Star, Award } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { CANDY_IDS, CandyId, CandySprite } from './GameSprites';
import { createGameStage, BurstSystem } from './three/threeUtils';
import { createCandy3D } from './three/models3D';

const GRID_SIZE = 7;

type Tile = {
  id: number;
  type: CandyId;
  isMatched?: boolean;
};

const CANDY_COLORS: number[] = [0xf43f5e, 0xa855f7, 0x3b82f6, 0x22c55e, 0xf97316, 0xeab308];

export const CandyCrushGame: React.FC = () => {
  const { recordScore, addToast, stats } = useGame();
  const gameStats = stats['candy-crush'] || { highScore: 0, timesPlayed: 0 };

  const [grid, setGrid] = useState<Tile[][]>([]);
  const [selected, setSelected] = useState<{ r: number; c: number } | null>(null);
  const [score, setScore] = useState(0);
  const [movesLeft, setMovesLeft] = useState(25);
  const [isPlaying, setIsPlaying] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [comboNotice, setComboNotice] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ grid, selected, score, movesLeft, isPlaying, gameOver });
  stateRef.current = { grid, selected, score, movesLeft, isPlaying, gameOver };

  const syncGridRef = useRef<((g: Tile[][], sel: { r: number; c: number } | null) => void) | null>(null);
  const burstsRef = useRef<BurstSystem | null>(null);

  const createInitialGrid = (): Tile[][] => {
    let idCounter = 1;
    const newGrid: Tile[][] = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      const row: Tile[] = [];
      for (let c = 0; c < GRID_SIZE; c++) {
        let available = [...CANDY_IDS];
        if (c >= 2 && row[c - 1]?.type === row[c - 2]?.type) {
          available = available.filter((t) => t !== row[c - 1]?.type);
        }
        if (r >= 2 && newGrid[r - 1]?.[c]?.type === newGrid[r - 2]?.[c]?.type) {
          available = available.filter((t) => t !== newGrid[r - 1]?.[c]?.type);
        }
        const picked = available[Math.floor(Math.random() * available.length)] || CANDY_IDS[0];
        row.push({ id: idCounter++, type: picked });
      }
      newGrid.push(row);
    }
    return newGrid;
  };

  const startGame = () => {
    soundManager.playClick();
    setGrid(createInitialGrid());
    setSelected(null);
    setScore(0);
    setMovesLeft(25);
    setIsPlaying(true);
    setGameOver(false);
    setComboNotice(null);
  };

  const checkAndClearMatches = (board: Tile[][]): { matchedBoard: Tile[][]; matchCount: number } => {
    const matched = board.map((row) => row.map((tile) => ({ ...tile, isMatched: false })));
    let matchCount = 0;

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE - 2; c++) {
        const type = matched[r][c].type;
        if (type && type === matched[r][c + 1].type && type === matched[r][c + 2].type) {
          matched[r][c].isMatched = true;
          matched[r][c + 1].isMatched = true;
          matched[r][c + 2].isMatched = true;
          matchCount += 3;
        }
      }
    }

    for (let c = 0; c < GRID_SIZE; c++) {
      for (let r = 0; r < GRID_SIZE - 2; r++) {
        const type = matched[r][c].type;
        if (type && type === matched[r + 1][c].type && type === matched[r + 2][c].type) {
          matched[r][c].isMatched = true;
          matched[r + 1][c].isMatched = true;
          matched[r + 2][c].isMatched = true;
          matchCount += 3;
        }
      }
    }

    return { matchedBoard: matched, matchCount };
  };

  const applyGravity = (board: Tile[][]): Tile[][] => {
    let idGen = Date.now();
    const newBoard = board.map((row) => [...row]);

    for (let c = 0; c < GRID_SIZE; c++) {
      const remaining: Tile[] = [];
      for (let r = GRID_SIZE - 1; r >= 0; r--) {
        if (!newBoard[r][c].isMatched) {
          remaining.push(newBoard[r][c]);
        }
      }

      for (let r = GRID_SIZE - 1; r >= 0; r--) {
        if (remaining.length > 0) {
          newBoard[r][c] = remaining.shift()!;
        } else {
          const randomType = CANDY_IDS[Math.floor(Math.random() * CANDY_IDS.length)];
          newBoard[r][c] = { id: idGen++, type: randomType };
        }
      }
    }

    return newBoard;
  };

  const handleGameFinish = useCallback(
    (finalScore: number) => {
      setGameOver(true);
      setIsPlaying(false);
      recordScore('candy-crush', finalScore);

      const cashEarned = finalScore >= 1200 ? 0.60 : finalScore >= 600 ? 0.35 : 0.15;
      addToast({
        type: 'cash_reward',
        title: 'Candy Sweet Crush Complete!',
        subtitle: `Score: ${finalScore} pts · ${finalScore >= 1000 ? 'Sugar Crush Victory!' : 'Round Completed!'}`,
        cash: cashEarned,
        coins: Math.floor(finalScore / 10),
      });
    },
    [recordScore, addToast]
  );

  const handleTileClick = useCallback(
    (r: number, c: number) => {
      const cur = stateRef.current;
      if (!cur.isPlaying || cur.gameOver) return;

      if (!cur.selected) {
        soundManager.playClick();
        setSelected({ r, c });
        return;
      }

      const { r: prevR, c: prevC } = cur.selected;
      const isAdjacent = Math.abs(prevR - r) + Math.abs(prevC - c) === 1;

      if (!isAdjacent) {
        soundManager.playClick();
        setSelected({ r, c });
        return;
      }

      const swapped = cur.grid.map((row) => [...row]);
      const temp = swapped[r][c];
      swapped[r][c] = swapped[prevR][prevC];
      swapped[prevR][prevC] = temp;

      const { matchedBoard, matchCount } = checkAndClearMatches(swapped);

      if (matchCount > 0) {
        soundManager.playLevelUp();
        const points = matchCount * 30;
        const nextScore = cur.score + points;
        setScore(nextScore);

        if (burstsRef.current) {
          for (let rr = 0; rr < GRID_SIZE; rr++) {
            for (let cc = 0; cc < GRID_SIZE; cc++) {
              if (matchedBoard[rr][cc].isMatched) {
                const typeIdx = Math.max(0, CANDY_IDS.indexOf(matchedBoard[rr][cc].type));
                burstsRef.current.emit(
                  new THREE.Vector3((cc - 3) * 0.9, 0.35, (rr - 3) * 0.9),
                  CANDY_COLORS[typeIdx % CANDY_COLORS.length],
                  8,
                  3.2
                );
              }
            }
          }
        }

        if (matchCount >= 6) {
          setComboNotice('DELICIOUS! Mega Cascade!');
          soundManager.playCashChime();
        } else if (matchCount >= 4) {
          setComboNotice('SWEET! Striped Combo!');
        } else {
          setComboNotice('Tasty Match!');
        }
        setTimeout(() => setComboNotice(null), 1200);

        const resolvedBoard = applyGravity(matchedBoard);
        setGrid(resolvedBoard);
        const nextMoves = cur.movesLeft - 1;
        setMovesLeft(nextMoves);
        if (nextMoves <= 0) {
          handleGameFinish(nextScore);
        }
      } else {
        soundManager.playGameOver();
      }

      setSelected(null);
    },
    [handleGameFinish]
  );

  const handleTileClickRef = useRef(handleTileClick);
  handleTileClickRef.current = handleTileClick;

  useEffect(() => {
    if (!containerRef.current) return;

    const stage = createGameStage(containerRef.current, {
      background: 0x160a24,
      fogDensity: 0.025,
      cameraPos: [0, 7.6, 5.2],
      fov: 42,
      orbitControls: true,
      lookAt: [0, 0, 0],
      orbitMinDistance: 5.5,
      orbitMaxDistance: 13,
      orbitMaxPolarAngle: Math.PI / 2 - 0.14,
    });

    // Jewel-Box Candy Tray
    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.36, 6.8),
      new THREE.MeshStandardMaterial({ color: 0x2e1042, roughness: 0.35, metalness: 0.35 })
    );
    tray.position.y = -0.22;
    tray.receiveShadow = true;
    stage.scene.add(tray);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(7.05, 0.22, 7.05),
      new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0x9d174d, emissiveIntensity: 0.25, roughness: 0.3, metalness: 0.6 })
    );
    trim.position.y = -0.34;
    stage.scene.add(trim);

    const slotMeshes: THREE.Mesh[] = [];
    const slotGeo = new THREE.BoxGeometry(0.78, 0.06, 0.78);
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const slot = new THREE.Mesh(
          slotGeo,
          new THREE.MeshStandardMaterial({
            color: (r + c) % 2 === 0 ? 0x230d38 : 0x1c082e,
            roughness: 0.5,
            metalness: 0.2,
          })
        );
        slot.position.set((c - 3) * 0.9, 0.0, (r - 3) * 0.9);
        slot.receiveShadow = true;
        slot.userData = { r, c };
        stage.scene.add(slot);
        slotMeshes.push(slot);
      }
    }

    const selRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.05, 10, 24),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xfacc15, emissiveIntensity: 0.9 })
    );
    selRing.rotation.x = Math.PI / 2;
    selRing.visible = false;
    stage.scene.add(selRing);

    const candyGroup = new THREE.Group();
    stage.scene.add(candyGroup);

    const candyNodes: Record<string, { id: number; group: THREE.Group; targetX: number; targetZ: number }> = {};
    let currentSel: { r: number; c: number } | null = null;

    const bursts = new BurstSystem(stage.scene);
    burstsRef.current = bursts;

    syncGridRef.current = (g: Tile[][], sel: { r: number; c: number } | null) => {
      currentSel = sel;
      if (sel) {
        selRing.visible = true;
        selRing.position.set((sel.c - 3) * 0.9, 0.07, (sel.r - 3) * 0.9);
      } else {
        selRing.visible = false;
      }

      const activeKeys = new Set<string>();
      for (let r = 0; r < g.length; r++) {
        for (let c = 0; c < g[r].length; c++) {
          const tile = g[r][c];
          const key = `${r}-${c}`;
          activeKeys.add(key);
          const tx = (c - 3) * 0.9;
          const tz = (r - 3) * 0.9;
          const existing = candyNodes[key];
          if (existing && existing.id === tile.id) {
            existing.targetX = tx;
            existing.targetZ = tz;
          } else {
            if (existing) candyGroup.remove(existing.group);
            const typeIdx = Math.max(0, CANDY_IDS.indexOf(tile.type));
            const model = createCandy3D(typeIdx);
            model.scale.setScalar(0.85);
            model.position.set(tx, 1.4, tz);
            candyGroup.add(model);
            candyNodes[key] = { id: tile.id, group: model, targetX: tx, targetZ: tz };
          }
        }
      }

      Object.keys(candyNodes).forEach((k) => {
        if (!activeKeys.has(k)) {
          candyGroup.remove(candyNodes[k].group);
          delete candyNodes[k];
        }
      });
    };

    let downPos = { x: 0, y: 0 };
    const dom = stage.renderer.domElement;
    const onDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;
      const hits = stage.pick(e.clientX, e.clientY, slotMeshes);
      const hit = hits[0];
      if (hit && typeof hit.object.userData.r === 'number') {
        handleTileClickRef.current(hit.object.userData.r, hit.object.userData.c);
      }
    };
    dom.addEventListener('pointerdown', onDown);
    dom.addEventListener('pointerup', onUp);

    stage.setOnFrame((dt, elapsed) => {
      Object.entries(candyNodes).forEach(([key, node]) => {
        const [rs, cs] = key.split('-').map(Number);
        const isSel = currentSel?.r === rs && currentSel?.c === cs;
        const targetY = isSel ? 0.45 + Math.sin(elapsed * 8) * 0.06 : 0.25;
        node.group.position.x += (node.targetX - node.group.position.x) * Math.min(1, dt * 14);
        node.group.position.z += (node.targetZ - node.group.position.z) * Math.min(1, dt * 14);
        node.group.position.y += (targetY - node.group.position.y) * Math.min(1, dt * 12);
        node.group.rotation.y += dt * (isSel ? 3.5 : 0.9);
      });
      if (selRing.visible) {
        selRing.scale.setScalar(1 + Math.sin(elapsed * 7) * 0.08);
      }
      bursts.update(dt);
    });

    return () => {
      dom.removeEventListener('pointerdown', onDown);
      dom.removeEventListener('pointerup', onUp);
      stage.dispose();
    };
  }, []);

  useEffect(() => {
    syncGridRef.current?.(grid, selected);
  }, [grid, selected]);

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-lg mx-auto p-2 sm:p-4 select-none">
      {/* Top HUD */}
      <div className="w-full flex items-center justify-between mb-3 bg-neutral-900/90 border border-neutral-800 p-3 rounded-2xl">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-pink-500/15 border border-pink-500/30 flex items-center justify-center">
            <CandySprite type="strawberry" className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-neutral-400 font-bold uppercase block leading-tight">Target 1000 pts</span>
            <span className="text-base font-black text-pink-400 font-mono tabular-nums">{score}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 border border-amber-500/20 rounded-xl">
          <span className="text-xs text-neutral-400">Moves:</span>
          <span className="text-sm font-black text-amber-400 font-mono tabular-nums">{movesLeft}</span>
        </div>

        <div className="text-right">
          <span className="text-[10px] text-neutral-400 block leading-tight">Best</span>
          <span className="text-xs font-black text-emerald-400 font-mono tabular-nums">{gameStats.highScore}</span>
        </div>
      </div>

      {comboNotice && (
        <div className="mb-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 text-white text-xs font-black shadow-lg flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{comboNotice}</span>
        </div>
      )}

      {/* 3D Candy Grid Viewport */}
      <div className="relative w-full max-w-[400px] aspect-square bg-[#160a24] border-4 border-pink-500/30 rounded-3xl shadow-2xl overflow-hidden">
        <div ref={containerRef} className="w-full h-full cursor-pointer" />

        {(!isPlaying || gameOver) && (
          <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 text-center z-20">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-pink-500 to-purple-600 flex items-center justify-center shadow-xl mb-3 p-2.5">
              <CandySprite type="strawberry" className="w-full h-full" />
            </div>
            <h2 className="text-2xl font-black text-white font-display">Candy Sweet Crush 3D</h2>
            <span className="text-xs text-pink-300 font-semibold mb-2">Gem & Confection Match-3 Saga</span>
            <p className="text-xs text-neutral-300 max-w-xs mb-5">
              Tap adjacent 3D confections in the jewel box to match 3 or more and trigger cascading bursts!
            </p>

            {gameOver && (
              <div className="bg-neutral-900 border border-neutral-800 p-3 rounded-xl mb-4 w-full max-w-xs">
                <span className="text-xs text-neutral-400 block">Final Score</span>
                <span className="text-xl font-black text-pink-400 font-mono tabular-nums">{score}</span>
                <span className="text-[11px] text-emerald-400 flex items-center justify-center gap-1 mt-1">
                  {score >= 1000 ? (
                    <>
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>3-Star Sugar Master!</span>
                    </>
                  ) : (
                    <>
                      <Award className="w-3.5 h-3.5" />
                      <span>Level Completed!</span>
                    </>
                  )}
                </span>
              </div>
            )}

            <button
              onClick={startGame}
              className="px-7 py-3 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 active:scale-95 text-white font-black text-sm rounded-2xl shadow-lg flex items-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              {gameOver ? 'Play Again' : 'Start Crush'}
            </button>
          </div>
        )}
      </div>

      <p className="text-[11px] text-neutral-400 text-center mt-2">
        Tap a 3D candy, then tap an adjacent neighbor to swap. Drag to orbit.
      </p>
    </div>
  );
};
