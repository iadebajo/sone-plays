import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { RotateCcw, Flag, Shield, Timer, Smile, Frown, Award, Sparkles } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { createGameStage, makeTextTexture, BurstSystem } from './three/threeUtils';

const ROWS = 9;
const COLS = 9;
const MINES_COUNT = 10;

interface Cell {
  r: number;
  c: number;
  isMine: boolean;
  revealed: boolean;
  flagged: boolean;
  adjacentMines: number;
}

const NUM_HEX: Record<number, string> = {
  1: '#60a5fa',
  2: '#34d399',
  3: '#fb7185',
  4: '#818cf8',
  5: '#fbbf24',
  6: '#22d3ee',
  7: '#c084fc',
  8: '#f472b6',
};

function createFlagMesh3D(): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.55, 8),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8 })
  );
  pole.position.y = 0.28;
  const cloth = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.18, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.4 })
  );
  cloth.position.set(0.14, 0.44, 0);
  g.add(pole, cloth);
  return g;
}

function createMineMesh3D(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.7, metalness: 0.6, roughness: 0.3 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), mat);
  g.add(body);
  for (let i = 0; i < 6; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 6), mat);
    if (i < 2) spike.position.y = i === 0 ? 0.25 : -0.25;
    if (i === 1) spike.rotation.z = Math.PI;
    if (i === 2) { spike.position.x = 0.25; spike.rotation.z = -Math.PI / 2; }
    if (i === 3) { spike.position.x = -0.25; spike.rotation.z = Math.PI / 2; }
    if (i === 4) { spike.position.z = 0.25; spike.rotation.x = Math.PI / 2; }
    if (i === 5) { spike.position.z = -0.25; spike.rotation.x = -Math.PI / 2; }
    g.add(spike);
  }
  return g;
}

export const MinesweeperGame: React.FC = () => {
  const { recordScore, unlockAchievement } = useGame();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const createInitialGrid = (): Cell[][] => {
    const newGrid: Cell[][] = [];
    for (let r = 0; r < ROWS; r++) {
      const row: Cell[] = [];
      for (let c = 0; c < COLS; c++) {
        row.push({ r, c, isMine: false, revealed: false, flagged: false, adjacentMines: 0 });
      }
      newGrid.push(row);
    }
    return newGrid;
  };

  const [grid, setGrid] = useState<Cell[][]>(createInitialGrid);
  const [gameStatus, setGameStatus] = useState<'idle' | 'playing' | 'won' | 'lost'>('idle');
  const [isFlagMode, setIsFlagMode] = useState(false);
  const [flagCount, setFlagCount] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const plantMines = (startR: number, startC: number, currentGrid: Cell[][]): Cell[][] => {
    let planted = 0;
    const g = currentGrid.map((row) => row.map((cell) => ({ ...cell })));
    while (planted < MINES_COUNT) {
      const r = Math.floor(Math.random() * ROWS);
      const c = Math.floor(Math.random() * COLS);
      if (Math.abs(r - startR) <= 1 && Math.abs(c - startC) <= 1) continue;
      if (!g[r][c].isMine) {
        g[r][c].isMine = true;
        planted++;
      }
    }
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (g[r][c].isMine) continue;
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && g[nr][nc].isMine) count++;
          }
        }
        g[r][c].adjacentMines = count;
      }
    }
    return g;
  };

  const restartGame = () => {
    soundManager.playClick();
    setGrid(createInitialGrid());
    setGameStatus('idle');
    setFlagCount(0);
    setElapsedSeconds(0);
  };

  useEffect(() => {
    if (gameStatus !== 'playing') return;
    const interval = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [gameStatus]);

  const burstAtRef = useRef<(r: number, c: number, col: number) => void>(() => {});

  const revealCell = useCallback(
    (r: number, c: number) => {
      if (gameStatus === 'won' || gameStatus === 'lost') return;
      let current = grid;
      if (gameStatus === 'idle') {
        current = plantMines(r, c, grid);
        setGameStatus('playing');
        unlockAchievement('mine-first-clear');
      }
      const cell = current[r][c];
      if (cell.flagged || cell.revealed) return;

      if (cell.isMine) {
        soundManager.playGameOver();
        burstAtRef.current(r, c, 0xef4444);
        setGameStatus('lost');
        setGrid(current.map((row) => row.map((cl) => (cl.isMine ? { ...cl, revealed: true } : cl))));
        return;
      }

      soundManager.playCollect();
      const nextGrid = current.map((row) => row.map((cl) => ({ ...cl })));
      const queue: [number, number][] = [[r, c]];
      nextGrid[r][c].revealed = true;
      while (queue.length > 0) {
        const [cr, cc] = queue.shift()!;
        if (nextGrid[cr][cc].adjacentMines === 0) {
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = cr + dr;
              const nc = cc + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                const nb = nextGrid[nr][nc];
                if (!nb.revealed && !nb.flagged && !nb.isMine) {
                  nb.revealed = true;
                  if (nb.adjacentMines === 0) queue.push([nr, nc]);
                }
              }
            }
          }
        }
      }
      setGrid(nextGrid);

      let nonMineCovered = 0;
      for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
          if (!nextGrid[row][col].isMine && !nextGrid[row][col].revealed) nonMineCovered++;
        }
      }
      if (nonMineCovered === 0) {
        soundManager.playAchievement();
        setGameStatus('won');
        unlockAchievement('mine-victory');
        const calculatedScore = Math.max(10, 300 - elapsedSeconds * 2);
        recordScore('minesweeper', calculatedScore);
      }
    },
    [elapsedSeconds, gameStatus, grid, recordScore, unlockAchievement]
  );

  const toggleFlag = useCallback(
    (r: number, c: number) => {
      if (gameStatus === 'won' || gameStatus === 'lost') return;
      const cell = grid[r][c];
      if (cell.revealed) return;
      soundManager.playClick();
      const nextGrid = grid.map((row) => row.map((cl) => ({ ...cl })));
      const nextFlagged = !cell.flagged;
      nextGrid[r][c].flagged = nextFlagged;
      const newFlagCount = flagCount + (nextFlagged ? 1 : -1);
      setFlagCount(newFlagCount);
      setGrid(nextGrid);
      if (newFlagCount >= 5) unlockAchievement('mine-flagger');
    },
    [flagCount, gameStatus, grid, unlockAchievement]
  );

  const actionsRef = useRef({ revealCell, toggleFlag, isFlagMode });
  actionsRef.current = { revealCell, toggleFlag, isFlagMode };

  const gridRef = useRef(grid);
  gridRef.current = grid;
  const syncGridRef = useRef<() => void>(() => {});

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const stage = createGameStage(container, {
      background: 0x0b1019,
      fogColor: 0x0b1019,
      fogDensity: 0.014,
      cameraPos: [0, 10.5, 6.2],
      lookAt: [0, 0, 0.2],
      orbitControls: true,
      orbitMinDistance: 7.5,
      orbitMaxDistance: 18,
      orbitMaxPolarAngle: Math.PI * 0.45,
      rimLightColor: 0xef4444,
    });
    const burst = new BurstSystem(stage.scene);

    burstAtRef.current = (r, c, col) => {
      burst.emit([(c - 4) * 0.96, 0.4, (r - 4) * 0.96], col, 22, 6.5);
    };

    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(9.2, 0.5, 9.2),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.25 })
    );
    slab.position.y = -0.25;
    slab.receiveShadow = true;
    stage.scene.add(slab);

    const numTexCache: Record<number, THREE.CanvasTexture> = {};
    for (let n = 1; n <= 8; n++) {
      numTexCache[n] = makeTextTexture(String(n), {
        bg: '#1e293b',
        fg: NUM_HEX[n] ?? '#ffffff',
        border: '#334155',
        size: 128,
        anisotropy: stage.maxAnisotropy,
      });
    }

    const tileGroup = new THREE.Group();
    const markerGroup = new THREE.Group();
    stage.scene.add(tileGroup, markerGroup);

    const tileGeo = new THREE.BoxGeometry(0.88, 0.24, 0.88);
    const tileMeshes: THREE.Mesh[][] = [];

    for (let r = 0; r < ROWS; r++) {
      const rowMeshes: THREE.Mesh[] = [];
      for (let c = 0; c < COLS; c++) {
        const mesh = new THREE.Mesh(
          tileGeo,
          new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.2 })
        );
        mesh.position.set((c - 4) * 0.96, 0.12, (r - 4) * 0.96);
        mesh.castShadow = true;
        mesh.userData = { r, c };
        tileGroup.add(mesh);
        rowMeshes.push(mesh);
      }
      tileMeshes.push(rowMeshes);
    }

    const syncGrid = () => {
      while (markerGroup.children.length > 0) {
        markerGroup.remove(markerGroup.children[0]);
      }
      const g = gridRef.current;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const cell = g[r][c];
          const mesh = tileMeshes[r][c];
          const mat = mesh.material as THREE.MeshStandardMaterial;
          const wx = (c - 4) * 0.96;
          const wz = (r - 4) * 0.96;

          if (cell.revealed) {
            mesh.position.y = 0.02;
            mesh.scale.y = 0.35;
            if (cell.isMine) {
              mat.color.setHex(0xef4444);
              mat.map = null;
              const mine = createMineMesh3D();
              mine.position.set(wx, 0.25, wz);
              markerGroup.add(mine);
            } else if (cell.adjacentMines > 0) {
              mat.color.setHex(0xffffff);
              mat.map = numTexCache[cell.adjacentMines];
            } else {
              mat.color.setHex(0x1e293b);
              mat.map = null;
            }
          } else {
            mesh.position.y = 0.14;
            mesh.scale.y = 1.0;
            mat.color.setHex(0x475569);
            mat.map = null;
            if (cell.flagged) {
              const flag = createFlagMesh3D();
              flag.position.set(wx, 0.26, wz);
              markerGroup.add(flag);
            }
          }
          mat.needsUpdate = true;
        }
      }
    };

    syncGridRef.current = syncGrid;
    syncGrid();

    let downPos = { x: 0, y: 0 };
    const onDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;
      const hits = stage.pick(e.clientX, e.clientY, tileGroup.children, false);
      if (hits.length === 0) return;
      const { r, c } = hits[0].object.userData as { r: number; c: number };
      if (e.button === 2 || actionsRef.current.isFlagMode) {
        actionsRef.current.toggleFlag(r, c);
      } else {
        actionsRef.current.revealCell(r, c);
      }
    };
    const onContext = (e: MouseEvent) => e.preventDefault();

    const dom = stage.renderer.domElement;
    dom.addEventListener('pointerdown', onDown);
    dom.addEventListener('pointerup', onUp);
    dom.addEventListener('contextmenu', onContext);

    stage.setOnFrame((dt) => burst.update(dt));

    return () => {
      dom.removeEventListener('pointerdown', onDown);
      dom.removeEventListener('pointerup', onUp);
      dom.removeEventListener('contextmenu', onContext);
      tileGeo.dispose();
      Object.values(numTexCache).forEach((t) => t.dispose());
      burst.dispose();
      stage.dispose();
    };
  }, []);

  useEffect(() => {
    syncGridRef.current();
  }, [grid]);

  return (
    <div id="minesweeper-container" className="flex flex-col items-center justify-center w-full max-w-xl mx-auto select-none">
      <div className="flex items-center justify-between w-full mb-3 px-2 gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="bg-red-950/60 text-red-400 px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border border-red-800/40">
            <Shield className="w-3.5 h-3.5" />
            3D Minefield
          </div>
          <button
            id="toggle-flag-mode-btn"
            onClick={() => setIsFlagMode((m) => !m)}
            className={`text-xs px-3 py-1 rounded-md border flex items-center gap-1.5 font-semibold transition-all ${
              isFlagMode ? 'bg-red-600 text-white border-red-500 shadow-md' : 'bg-neutral-800 text-neutral-300 border-neutral-700 hover:bg-neutral-700'
            }`}
          >
            <Flag className="w-3 h-3" /> Flag Mode: {isFlagMode ? 'ON' : 'OFF'}
          </button>
          <button
            id="minesweeper-face-btn"
            onClick={restartGame}
            className="w-8 h-8 rounded-full bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 flex items-center justify-center"
            title="Reset Board"
          >
            {gameStatus === 'won' ? (
              <Sparkles className="w-4 h-4 text-emerald-400" />
            ) : gameStatus === 'lost' ? (
              <Frown className="w-4 h-4 text-rose-400" />
            ) : (
              <Smile className="w-4 h-4 text-amber-400" />
            )}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="bg-neutral-900 border border-neutral-800 px-3 py-1 rounded-xl flex items-center gap-1.5 font-mono text-sm tabular-nums">
            <Timer className="w-3.5 h-3.5 text-neutral-400" />
            <span>{elapsedSeconds}s</span>
          </div>
          <div className="bg-neutral-900 border border-neutral-800 px-3 py-1 rounded-xl flex items-center gap-1.5 font-mono text-sm text-red-400 tabular-nums">
            <Flag className="w-3.5 h-3.5" />
            <span>{MINES_COUNT - flagCount}</span>
          </div>
        </div>
      </div>

      {/* 3D Tactical Minefield */}
      <div className="relative w-full h-[360px] sm:h-[400px] bg-[#0b1019] rounded-2xl border-2 border-neutral-800 shadow-2xl overflow-hidden">
        <div ref={containerRef} className="w-full h-full cursor-pointer" />

        {gameStatus === 'won' && (
          <div className="absolute inset-0 bg-black/80 rounded-2xl flex flex-col items-center justify-center p-6 text-center z-20">
            <Award className="w-12 h-12 text-emerald-400 mb-2" />
            <h3 className="text-2xl font-bold text-white mb-1">Minefield Defused!</h3>
            <p className="text-neutral-400 text-xs mb-4">Cleared in {elapsedSeconds} seconds!</p>
            <button onClick={restartGame} className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold flex items-center gap-2 shadow-lg">
              <RotateCcw className="w-4 h-4" /> Play Again
            </button>
          </div>
        )}
      </div>

      <div className="text-xs text-neutral-500 mt-3 text-center">
        Left click 3D tiles to uncover, right click (or Flag Mode) to plant flags. Drag to orbit!
      </div>
    </div>
  );
};
