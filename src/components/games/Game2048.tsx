import React, { useState, useEffect, useCallback, useRef } from 'react';
import * as THREE from 'three';
import { RotateCcw, Undo2, Trophy, Flame, ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { createGameStage, makeTextTexture } from './three/threeUtils';

type Board = number[][];
const BOARD_SIZE = 4;

const TILE_PALETTE: Record<number, { hex: number; bg: string; fg: string }> = {
  2: { hex: 0x3b3a36, bg: '#3b3a36', fg: '#f5f5f4' },
  4: { hex: 0x524d3f, bg: '#524d3f', fg: '#fef3c7' },
  8: { hex: 0xd97706, bg: '#d97706', fg: '#ffffff' },
  16: { hex: 0xea580c, bg: '#ea580c', fg: '#ffffff' },
  32: { hex: 0xdc2626, bg: '#dc2626', fg: '#ffffff' },
  64: { hex: 0xb91c1c, bg: '#b91c1c', fg: '#ffffff' },
  128: { hex: 0xeab308, bg: '#eab308', fg: '#171717' },
  256: { hex: 0xfacc15, bg: '#facc15', fg: '#171717' },
  512: { hex: 0x10b981, bg: '#10b981', fg: '#ffffff' },
  1024: { hex: 0x06b6d4, bg: '#06b6d4', fg: '#ffffff' },
  2048: { hex: 0xf43f5e, bg: '#f43f5e', fg: '#ffffff' },
};

export const Game2048: React.FC = () => {
  const { recordScore, unlockAchievement, stats } = useGame();
  const currentHighScore = stats['sone-2048']?.highScore || 0;
  const containerRef = useRef<HTMLDivElement | null>(null);

  const getEmptyBoard = (): Board => Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(0));
  const addRandomTile = (currentBoard: Board): Board => {
    const emptyCells: { r: number; c: number }[] = [];
    currentBoard.forEach((row, r) => row.forEach((val, c) => val === 0 && emptyCells.push({ r, c })));
    if (emptyCells.length === 0) return currentBoard;
    const { r, c } = emptyCells[Math.floor(Math.random() * emptyCells.length)];
    const next = currentBoard.map((row) => [...row]);
    next[r][c] = Math.random() < 0.9 ? 2 : 4;
    return next;
  };
  const getInitialBoard = (): Board => addRandomTile(addRandomTile(getEmptyBoard()));

  const [board, setBoard] = useState<Board>(getInitialBoard);
  const [history, setHistory] = useState<{ board: Board; score: number }[]>([]);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(currentHighScore);
  const [isGameOver, setIsGameOver] = useState(false);
  const [wonGame, setWonGame] = useState(false);

  const restartGame = () => {
    soundManager.playClick();
    setBoard(getInitialBoard());
    setHistory([]);
    setScore(0);
    setIsGameOver(false);
    setWonGame(false);
  };

  const undoMove = () => {
    if (history.length === 0) return;
    soundManager.playClick();
    const last = history[history.length - 1];
    setBoard(last.board);
    setScore(last.score);
    setHistory((h) => h.slice(0, -1));
    setIsGameOver(false);
  };

  const checkGameOver = (currentBoard: Board): boolean => {
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (currentBoard[r][c] === 0) return false;
        if (c < BOARD_SIZE - 1 && currentBoard[r][c] === currentBoard[r][c + 1]) return false;
        if (r < BOARD_SIZE - 1 && currentBoard[r][c] === currentBoard[r + 1][c]) return false;
      }
    }
    return true;
  };

  const move = useCallback(
    (direction: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT') => {
      if (isGameOver) return;
      let moved = false;
      let gainedPoints = 0;
      const newBoard = board.map((row) => [...row]);

      const slide = (row: number[]) => {
        let arr = row.filter((v) => v !== 0);
        for (let i = 0; i < arr.length - 1; i++) {
          if (arr[i] === arr[i + 1]) {
            const merged = arr[i] * 2;
            arr[i] = merged;
            arr[i + 1] = 0;
            gainedPoints += merged;
            unlockAchievement('2048-first-merge');
            if (merged >= 128) unlockAchievement('2048-century');
            if (merged >= 512) unlockAchievement('2048-half-k');
            if (merged >= 2048) {
              setWonGame(true);
              unlockAchievement('2048-legend');
            }
          }
        }
        arr = arr.filter((v) => v !== 0);
        while (arr.length < BOARD_SIZE) arr.push(0);
        return arr;
      };

      if (direction === 'LEFT') {
        for (let r = 0; r < BOARD_SIZE; r++) {
          const orig = [...newBoard[r]];
          newBoard[r] = slide(newBoard[r]);
          if (orig.some((v, i) => v !== newBoard[r][i])) moved = true;
        }
      } else if (direction === 'RIGHT') {
        for (let r = 0; r < BOARD_SIZE; r++) {
          const orig = [...newBoard[r]];
          newBoard[r] = slide([...newBoard[r]].reverse()).reverse();
          if (orig.some((v, i) => v !== newBoard[r][i])) moved = true;
        }
      } else if (direction === 'UP') {
        for (let c = 0; c < BOARD_SIZE; c++) {
          const col = [newBoard[0][c], newBoard[1][c], newBoard[2][c], newBoard[3][c]];
          const slid = slide(col);
          for (let r = 0; r < BOARD_SIZE; r++) {
            if (newBoard[r][c] !== slid[r]) moved = true;
            newBoard[r][c] = slid[r];
          }
        }
      } else {
        for (let c = 0; c < BOARD_SIZE; c++) {
          const col = [newBoard[0][c], newBoard[1][c], newBoard[2][c], newBoard[3][c]].reverse();
          const slid = slide(col).reverse();
          for (let r = 0; r < BOARD_SIZE; r++) {
            if (newBoard[r][c] !== slid[r]) moved = true;
            newBoard[r][c] = slid[r];
          }
        }
      }

      if (moved) {
        soundManager.playCollect();
        setHistory((h) => [...h.slice(-10), { board, score }]);
        const withTile = addRandomTile(newBoard);
        setBoard(withTile);
        const newScore = score + gainedPoints;
        setScore(newScore);
        if (newScore > highScore) setHighScore(newScore);
        if (checkGameOver(withTile)) {
          setIsGameOver(true);
          soundManager.playGameOver();
          recordScore('sone-2048', newScore);
        }
      }
    },
    [board, highScore, isGameOver, recordScore, score, unlockAchievement]
  );

  const moveRef = useRef(move);
  moveRef.current = move;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        move('UP');
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        move('DOWN');
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        move('LEFT');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        move('RIGHT');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [move]);

  const boardRef = useRef(board);
  boardRef.current = board;
  const syncSceneRef = useRef<() => void>(() => {});

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const stage = createGameStage(container, {
      background: 0x0f0d14,
      fogColor: 0x0f0d14,
      fogDensity: 0.015,
      cameraPos: [0, 7.6, 5.2],
      lookAt: [0, 0, 0.2],
      rimLightColor: 0xf59e0b,
    });

    // 3D Tray Base
    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(6.6, 0.45, 6.6),
      new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.6, metalness: 0.2 })
    );
    tray.position.y = -0.22;
    tray.receiveShadow = true;
    stage.scene.add(tray);

    const slotMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.75 });
    const slotGeo = new THREE.BoxGeometry(1.32, 0.08, 1.32);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const slot = new THREE.Mesh(slotGeo, slotMat);
        slot.position.set((c - 1.5) * 1.5, 0.03, (r - 1.5) * 1.5);
        stage.scene.add(slot);
      }
    }

    const tilesGroup = new THREE.Group();
    stage.scene.add(tilesGroup);

    const texCache: Record<number, THREE.CanvasTexture> = {};
    const getTex = (val: number) => {
      if (!texCache[val]) {
        const pal = TILE_PALETTE[val] ?? { hex: 0xf43f5e, bg: '#f43f5e', fg: '#ffffff' };
        texCache[val] = makeTextTexture(String(val), {
          bg: pal.bg,
          fg: pal.fg,
          size: 256,
          anisotropy: stage.maxAnisotropy,
        });
      }
      return texCache[val];
    };

    const blockGeo = new THREE.BoxGeometry(1.26, 0.5, 1.26);

    const syncBlocks = () => {
      while (tilesGroup.children.length > 0) {
        const ch = tilesGroup.children[0] as THREE.Mesh;
        tilesGroup.remove(ch);
        if (Array.isArray(ch.material)) ch.material.forEach((m) => m.dispose());
        else ch.material.dispose();
      }
      const b = boardRef.current;
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const val = b[r][c];
          if (!val) continue;
          const pal = TILE_PALETTE[val] ?? { hex: 0xf43f5e, bg: '#f43f5e', fg: '#ffffff' };
          const sideMat = new THREE.MeshStandardMaterial({
            color: pal.hex,
            emissive: pal.hex,
            emissiveIntensity: val >= 128 ? 0.35 : 0.1,
            roughness: 0.25,
            metalness: 0.2,
          });
          const topMat = new THREE.MeshStandardMaterial({
            map: getTex(val),
            emissive: pal.hex,
            emissiveIntensity: val >= 256 ? 0.18 : 0.04,
            roughness: 0.22,
          });
          const heightScale = 1 + Math.log2(val) * 0.1;
          const mesh = new THREE.Mesh(blockGeo, [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
          mesh.scale.set(1, heightScale, 1);
          mesh.position.set((c - 1.5) * 1.5, 0.08 + 0.25 * heightScale, (r - 1.5) * 1.5);
          mesh.castShadow = true;
          tilesGroup.add(mesh);
        }
      }
    };

    syncSceneRef.current = syncBlocks;
    syncBlocks();

    // Pointer swipe support on 3D viewport
    let swipeStart: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => {
      swipeStart = { x: e.clientX, y: e.clientY };
    };
    const onUp = (e: PointerEvent) => {
      if (!swipeStart) return;
      const dx = e.clientX - swipeStart.x;
      const dy = e.clientY - swipeStart.y;
      swipeStart = null;
      if (Math.hypot(dx, dy) < 24) return;
      if (Math.abs(dx) > Math.abs(dy)) moveRef.current(dx > 0 ? 'RIGHT' : 'LEFT');
      else moveRef.current(dy > 0 ? 'DOWN' : 'UP');
    };
    const dom = stage.renderer.domElement;
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);

    return () => {
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      slotGeo.dispose();
      blockGeo.dispose();
      Object.values(texCache).forEach((t) => t.dispose());
      stage.dispose();
    };
  }, []);

  useEffect(() => {
    syncSceneRef.current();
  }, [board]);

  return (
    <div id="sone-2048-container" className="flex flex-col items-center justify-center w-full max-w-xl mx-auto select-none">
      <div className="flex items-center justify-between w-full mb-3 px-2">
        <div className="flex items-center gap-2">
          <div className="bg-amber-950/60 text-amber-400 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border border-amber-800/40">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            3D Number Merger
          </div>
          <button
            id="2048-undo-btn"
            onClick={undoMove}
            disabled={history.length === 0}
            className="text-xs px-2.5 py-1 rounded-md border bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border-neutral-700 disabled:opacity-40 flex items-center gap-1"
          >
            <Undo2 className="w-3 h-3" /> Undo
          </button>
          <button
            id="2048-restart-btn"
            onClick={restartGame}
            className="text-xs px-2.5 py-1 rounded-md bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border border-neutral-700 flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" /> New
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right bg-neutral-900 border border-neutral-800 px-3 py-1 rounded-xl">
            <span className="text-[10px] text-neutral-400 uppercase tracking-wider font-semibold block">Score</span>
            <span className="text-lg font-black text-white font-mono">{score}</span>
          </div>
          <div className="text-right bg-neutral-900 border border-neutral-800 px-3 py-1 rounded-xl">
            <span className="text-[10px] text-amber-400 uppercase tracking-wider font-semibold flex items-center gap-1 justify-end">
              <Trophy className="w-2.5 h-2.5 text-amber-400" /> Best
            </span>
            <span className="text-lg font-black text-amber-400 font-mono">{highScore}</span>
          </div>
        </div>
      </div>

      {/* 3D 2048 Board */}
      <div className="relative w-full h-[350px] sm:h-[380px] bg-[#0f0d14] rounded-2xl border-2 border-neutral-800 shadow-2xl overflow-hidden">
        <div ref={containerRef} className="w-full h-full cursor-grab" />

        {isGameOver && (
          <div className="absolute inset-0 bg-black/85 rounded-2xl flex flex-col items-center justify-center p-6 text-center z-20">
            <h3 className="text-3xl font-black text-white font-display mb-1">Game Over</h3>
            <p className="text-neutral-400 text-sm mb-4">No more valid moves remaining!</p>
            <div className="text-xl font-bold font-mono text-amber-400 mb-6">Score: {score}</div>
            <button
              id="2048-gameover-replay-btn"
              onClick={restartGame}
              className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-neutral-950 font-black rounded-xl shadow-lg flex items-center gap-2"
            >
              <RotateCcw className="w-5 h-5" /> Try Again
            </button>
          </div>
        )}

        {wonGame && (
          <div className="absolute top-4 inset-x-4 bg-gradient-to-r from-amber-500 to-rose-500 text-white p-3 rounded-xl shadow-xl flex items-center justify-between z-30">
            <div>
              <div className="text-xs uppercase font-black">2048 Reached!</div>
              <div className="text-xs opacity-90">Diamond Achievement & +3000 XP unlocked!</div>
            </div>
            <button onClick={() => setWonGame(false)} className="text-xs bg-black/40 hover:bg-black/60 px-2 py-1 rounded font-bold">
              Keep Going
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 max-w-[240px] mt-3">
        <div />
        <button id="move-up-btn" onClick={() => move('UP')} className="p-2.5 bg-neutral-800 hover:bg-neutral-700 active:bg-amber-600 rounded-xl text-white flex items-center justify-center border border-neutral-700">
          <ChevronUp className="w-5 h-5" />
        </button>
        <div />
        <button id="move-left-btn" onClick={() => move('LEFT')} className="p-2.5 bg-neutral-800 hover:bg-neutral-700 active:bg-amber-600 rounded-xl text-white flex items-center justify-center border border-neutral-700">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button id="move-down-btn" onClick={() => move('DOWN')} className="p-2.5 bg-neutral-800 hover:bg-neutral-700 active:bg-amber-600 rounded-xl text-white flex items-center justify-center border border-neutral-700">
          <ChevronDown className="w-5 h-5" />
        </button>
        <button id="move-right-btn" onClick={() => move('RIGHT')} className="p-2.5 bg-neutral-800 hover:bg-neutral-700 active:bg-amber-600 rounded-xl text-white flex items-center justify-center border border-neutral-700">
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
