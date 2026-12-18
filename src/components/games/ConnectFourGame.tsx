import React, { useState, useEffect, useRef, useCallback } from 'react';
import { RotateCcw, User, Cpu } from 'lucide-react';
import * as THREE from 'three';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { createGameStage, BurstSystem } from './three/threeUtils';

type Cell = 'R' | 'Y' | null;

interface DiscAnim {
  mesh: THREE.Mesh;
  targetY: number;
  y: number;
  vy: number;
}

export const ConnectFourGame: React.FC = () => {
  const { recordScore, addToast } = useGame();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [grid, setGrid] = useState<Cell[][]>(() => Array(6).fill(null).map(() => Array(7).fill(null)));
  const [currentPlayer, setCurrentPlayer] = useState<'R' | 'Y'>('R');
  const [winner, setWinner] = useState<string | null>(null);
  const [vsBot, setVsBot] = useState(true);

  const checkWin = (b: Cell[][], r: number, c: number, p: Cell): boolean => {
    const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
    for (const [dr, dc] of dirs) {
      let count = 1;
      for (const s of [-1, 1]) {
        for (let step = 1; step < 4; step++) {
          const nr = r + dr * step * s;
          const nc = c + dc * step * s;
          if (nr >= 0 && nr < 6 && nc >= 0 && nc < 7 && b[nr][nc] === p) count++;
          else break;
        }
      }
      if (count >= 4) return true;
    }
    return false;
  };

  const spawnDiscRef = useRef<(r: number, c: number, p: 'R' | 'Y') => void>(() => {});
  const clearDiscsRef = useRef<() => void>(() => {});

  const handleWin = useCallback(
    (player: 'R' | 'Y') => {
      setWinner(player);
      soundManager.playLevelUp();
      if (player === 'R') {
        recordScore('connect-four', 250);
        addToast({
          type: 'cash_reward',
          title: 'Four in a Row Victory!',
          subtitle: 'Outmaneuvered your opponent! Cash reward added.',
          cash: 0.35,
          xp: 250,
        });
      }
    },
    [addToast, recordScore]
  );

  const makeBotMove = useCallback(
    (currentGrid: Cell[][]) => {
      const availableCols: number[] = [];
      for (let c = 0; c < 7; c++) if (!currentGrid[0][c]) availableCols.push(c);
      if (availableCols.length === 0) return;

      let chosenCol = availableCols[Math.floor(Math.random() * availableCols.length)];
      for (const c of availableCols) {
        let r = 5;
        while (r >= 0 && currentGrid[r][c]) r--;
        if (r >= 0) {
          const testGrid = currentGrid.map((row) => [...row]);
          testGrid[r][c] = 'Y';
          if (checkWin(testGrid, r, c, 'Y')) { chosenCol = c; break; }
          testGrid[r][c] = 'R';
          if (checkWin(testGrid, r, c, 'R')) { chosenCol = c; break; }
        }
      }

      let botRow = -1;
      for (let r = 5; r >= 0; r--) if (!currentGrid[r][chosenCol]) { botRow = r; break; }
      if (botRow !== -1) {
        soundManager.playMove();
        const updated = currentGrid.map((row) => [...row]);
        updated[botRow][chosenCol] = 'Y';
        setGrid(updated);
        spawnDiscRef.current(botRow, chosenCol, 'Y');
        if (checkWin(updated, botRow, chosenCol, 'Y')) handleWin('Y');
        else setCurrentPlayer('R');
      }
    },
    [handleWin]
  );

  const dropDisc = useCallback(
    (col: number) => {
      if (winner) return;
      if (vsBot && currentPlayer === 'Y') return;
      let targetRow = -1;
      for (let r = 5; r >= 0; r--) {
        if (!grid[r][col]) { targetRow = r; break; }
      }
      if (targetRow === -1) return;

      soundManager.playClick();
      const newGrid = grid.map((row) => [...row]);
      newGrid[targetRow][col] = currentPlayer;
      setGrid(newGrid);
      spawnDiscRef.current(targetRow, col, currentPlayer);

      if (checkWin(newGrid, targetRow, col, currentPlayer)) {
        handleWin(currentPlayer);
        return;
      }
      if (newGrid.every((row) => row.every((cell) => cell !== null))) {
        setWinner('Tie');
        return;
      }

      if (vsBot && currentPlayer === 'R') {
        setCurrentPlayer('Y');
        setTimeout(() => makeBotMove(newGrid), 420);
      } else {
        setCurrentPlayer(currentPlayer === 'R' ? 'Y' : 'R');
      }
    },
    [currentPlayer, grid, handleWin, makeBotMove, vsBot, winner]
  );

  const dropRef = useRef(dropDisc);
  dropRef.current = dropDisc;

  const resetGame = () => {
    soundManager.playClick();
    setGrid(Array(6).fill(null).map(() => Array(7).fill(null)));
    setCurrentPlayer('R');
    setWinner(null);
    clearDiscsRef.current();
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const stage = createGameStage(container, {
      background: 0x0a1124,
      fogColor: 0x0a1124,
      fogDensity: 0.015,
      cameraPos: [0, 3.4, 9.6],
      lookAt: [0, 2.3, 0],
      orbitControls: true,
      orbitMinDistance: 7,
      orbitMaxDistance: 16,
      orbitMaxPolarAngle: Math.PI * 0.49,
      rimLightColor: 0x3b82f6,
    });
    const burst = new BurstSystem(stage.scene);

    // Table base
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(8.8, 0.45, 2.6),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.35, metalness: 0.4 })
    );
    base.position.set(0, -0.22, 0);
    base.receiveShadow = true;
    stage.scene.add(base);

    // Upright blue lattice frame (vertical rails + horizontal bars + slot rings)
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      roughness: 0.25,
      metalness: 0.35,
    });
    const colHitBoxes: THREE.Mesh[] = [];
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });

    for (let c = 0; c < 7; c++) {
      const cx = (c - 3) * 1.05;
      const hb = new THREE.Mesh(new THREE.BoxGeometry(0.98, 6.4, 0.9), hitMat);
      hb.position.set(cx, 3.0, 0);
      hb.userData = { col: c };
      stage.scene.add(hb);
      colHitBoxes.push(hb);
    }

    for (let c = 0; c <= 7; c++) {
      const rx = (c - 3.5) * 1.05;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 6.2, 0.65), frameMat);
      post.position.set(rx, 3.05, 0);
      post.castShadow = true;
      stage.scene.add(post);
    }
    for (let r = 0; r <= 6; r++) {
      const ry = r * 1.0 + 0.02;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.14, 0.65), frameMat);
      bar.position.set(0, ry, 0);
      stage.scene.add(bar);
    }

    const discsGroup = new THREE.Group();
    stage.scene.add(discsGroup);
    const activeAnims: DiscAnim[] = [];
    const discGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.38, 22);
    discGeo.rotateX(Math.PI / 2);

    const redMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xbe123c,
      emissiveIntensity: 0.22,
      roughness: 0.22,
      metalness: 0.3,
    });
    const yellowMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.22,
      roughness: 0.22,
      metalness: 0.3,
    });

    spawnDiscRef.current = (r, c, p) => {
      const mesh = new THREE.Mesh(discGeo, p === 'R' ? redMat : yellowMat);
      mesh.castShadow = true;
      const x = (c - 3) * 1.05;
      const targetY = (5 - r) * 1.0 + 0.52;
      mesh.position.set(x, 6.8, 0);
      discsGroup.add(mesh);
      activeAnims.push({ mesh, targetY, y: 6.8, vy: 0 });
    };

    clearDiscsRef.current = () => {
      while (discsGroup.children.length > 0) {
        discsGroup.remove(discsGroup.children[0]);
      }
      activeAnims.length = 0;
    };

    let downPos = { x: 0, y: 0 };
    const onDown = (e: PointerEvent) => { downPos = { x: e.clientX, y: e.clientY }; };
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;
      const hits = stage.pick(e.clientX, e.clientY, colHitBoxes, false);
      if (hits.length > 0) {
        dropRef.current(hits[0].object.userData.col as number);
      }
    };

    const dom = stage.renderer.domElement;
    dom.addEventListener('pointerdown', onDown);
    dom.addEventListener('pointerup', onUp);

    stage.setOnFrame((dt) => {
      for (let i = activeAnims.length - 1; i >= 0; i--) {
        const a = activeAnims[i];
        a.vy -= 28 * dt;
        a.y += a.vy * dt;
        if (a.y <= a.targetY) {
          a.y = a.targetY;
          if (Math.abs(a.vy) > 3.5) {
            a.vy = -a.vy * 0.28;
          } else {
            a.mesh.position.y = a.targetY;
            activeAnims.splice(i, 1);
            continue;
          }
        }
        a.mesh.position.y = a.y;
      }
      burst.update(dt);
    });

    return () => {
      dom.removeEventListener('pointerdown', onDown);
      dom.removeEventListener('pointerup', onUp);
      discGeo.dispose();
      redMat.dispose();
      yellowMat.dispose();
      burst.dispose();
      stage.dispose();
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-lg mx-auto p-3 select-none">
      <div className="w-full flex items-center justify-between mb-3 bg-neutral-900 border border-neutral-800 p-3 rounded-2xl">
        <button
          onClick={() => {
            setVsBot(!vsBot);
            resetGame();
          }}
          className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-bold flex items-center gap-1 text-white"
        >
          {vsBot ? <Cpu className="w-3 h-3 text-cyan-400" /> : <User className="w-3 h-3 text-purple-400" />}
          {vsBot ? 'vs AI' : '2-Player'}
        </button>

        <div className="text-xs font-bold text-neutral-300 flex items-center gap-1.5">
          <span>Turn:</span>
          <span className={`inline-flex items-center gap-1 ${currentPlayer === 'R' ? 'text-rose-400' : 'text-amber-400'}`}>
            <span className={`w-2.5 h-2.5 rounded-full ${currentPlayer === 'R' ? 'bg-rose-500' : 'bg-amber-400'}`} />
            {currentPlayer === 'R' ? 'Red' : 'Yellow'}
          </span>
        </div>

        <button onClick={resetGame} className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300" title="Reset game">
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 3D Upright Connect 4 Frame */}
      <div className="relative w-full h-[350px] sm:h-[380px] bg-[#0a1124] border-2 border-blue-950 rounded-3xl overflow-hidden shadow-2xl">
        <div ref={containerRef} className="w-full h-full cursor-pointer" />
      </div>

      {/* Quick Column Drop Buttons */}
      <div className="w-full max-w-md grid grid-cols-7 gap-1.5 mt-2.5">
        {Array.from({ length: 7 }).map((_, c) => (
          <button
            key={c}
            onClick={() => dropDisc(c)}
            disabled={Boolean(winner) || Boolean(grid[0][c])}
            className="py-2 rounded-xl bg-neutral-800 hover:bg-blue-700 text-xs font-black text-neutral-200 border border-neutral-700 disabled:opacity-30"
          >
            C{c + 1}
          </button>
        ))}
      </div>

      {winner && (
        <div className="mt-3 p-3 rounded-2xl bg-neutral-900 border border-neutral-800 text-center w-full">
          <span className="text-sm font-bold text-white block">
            {winner === 'Tie' ? 'It is a draw!' : `Winner: ${winner === 'R' ? 'Red' : 'Yellow'}!`}
          </span>
          <button onClick={resetGame} className="mt-2 px-4 py-1.5 bg-[#00875a] hover:bg-[#00734c] text-white text-xs font-bold rounded-xl shadow-md">
            Play Again
          </button>
        </div>
      )}
    </div>
  );
};
