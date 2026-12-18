import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { RotateCcw, User, Cpu } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { createGameStage, BurstSystem } from './three/threeUtils';

type SquareValue = 'X' | 'O' | null;

const WIN_COMBOS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

const checkWinner = (squares: SquareValue[]) => {
  for (const combo of WIN_COMBOS) {
    const [a, b, c] = combo;
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
      return { winner: squares[a], line: combo };
    }
  }
  if (squares.every((s) => s !== null)) {
    return { winner: 'Tie', line: null };
  }
  return null;
};

const getBestMove = (squares: SquareValue[]): number => {
  for (let i = 0; i < 9; i++) {
    if (!squares[i]) {
      const copy = [...squares];
      copy[i] = 'O';
      if (checkWinner(copy)?.winner === 'O') return i;
    }
  }
  for (let i = 0; i < 9; i++) {
    if (!squares[i]) {
      const copy = [...squares];
      copy[i] = 'X';
      if (checkWinner(copy)?.winner === 'X') return i;
    }
  }
  if (!squares[4]) return 4;
  const corners = [0, 2, 6, 8].filter((c) => !squares[c]);
  if (corners.length > 0) return corners[Math.floor(Math.random() * corners.length)];
  const available = squares.map((s, idx) => (s === null ? idx : null)).filter((s) => s !== null) as number[];
  return available[Math.floor(Math.random() * available.length)];
};

function cellPos(idx: number): [number, number] {
  const row = Math.floor(idx / 3);
  const col = idx % 3;
  return [(col - 1) * 1.65, (row - 1) * 1.65];
}

function buildXMesh(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.7,
    roughness: 0.25,
    metalness: 0.55,
  });
  const barGeo = new THREE.BoxGeometry(1.1, 0.24, 0.26);
  const b1 = new THREE.Mesh(barGeo, mat);
  b1.rotation.y = Math.PI / 4;
  b1.castShadow = true;
  const b2 = new THREE.Mesh(barGeo, mat);
  b2.rotation.y = -Math.PI / 4;
  b2.castShadow = true;
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.28, 16),
    new THREE.MeshStandardMaterial({ color: 0xa5f3fc, emissive: 0x22d3ee, emissiveIntensity: 0.5, roughness: 0.2, metalness: 0.7 })
  );
  g.add(b1, b2, cap);
  return g;
}

function buildOMesh(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.5,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.13, 14, 32), mat);
  ring.rotation.x = Math.PI / 2;
  ring.castShadow = true;
  const trim = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.04, 10, 32),
    new THREE.MeshStandardMaterial({ color: 0xfecdd3, emissive: 0xfb7185, emissiveIntensity: 0.6, roughness: 0.2 })
  );
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 0.09;
  g.add(ring, trim);
  return g;
}

export const NeonTicTacToeGame: React.FC = () => {
  const { recordScore, addToast } = useGame();

  const [board, setBoard] = useState<SquareValue[]>(Array(9).fill(null));
  const [isXNext, setIsXNext] = useState(true);
  const [mode, setMode] = useState<'ai' | 'pvp'>('ai');
  const [winner, setWinner] = useState<string | null>(null);
  const [winningLine, setWinningLine] = useState<number[] | null>(null);
  const [wins, setWins] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ board, isXNext, mode, winner, winningLine, wins });
  stateRef.current = { board, isXNext, mode, winner, winningLine, wins };

  const syncPiecesRef = useRef<((b: SquareValue[], winLine: number[] | null, winPlayer: string | null) => void) | null>(null);
  const burstsRef = useRef<BurstSystem | null>(null);

  const handleGameEnd = useCallback(
    (winningPlayer: string, line: number[] | null) => {
      setWinner(winningPlayer);
      setWinningLine(line);

      if (winningPlayer === 'X') {
        soundManager.playLevelUp();
        const nextWins = stateRef.current.wins + 1;
        setWins(nextWins);
        const newScore = nextWins * 150;
        recordScore('neon-tictactoe', newScore);
        addToast({
          type: 'cash_reward',
          title: 'Neon XO Victory!',
          subtitle: 'Defeated opponent in 3D Tic-Tac-Toe!',
          cash: 0.30,
          xp: 150,
        });
      } else if (winningPlayer === 'Tie') {
        soundManager.playClick();
      }
    },
    [recordScore, addToast]
  );

  const handleClick = useCallback(
    (index: number) => {
      const cur = stateRef.current;
      if (cur.board[index] || cur.winner) return;
      if (cur.mode === 'ai' && !cur.isXNext) return;

      soundManager.playClick();
      const newBoard = [...cur.board];
      newBoard[index] = cur.isXNext ? 'X' : 'O';
      setBoard(newBoard);

      if (burstsRef.current) {
        const [px, pz] = cellPos(index);
        burstsRef.current.emit(new THREE.Vector3(px, 0.35, pz), cur.isXNext ? 0x22d3ee : 0xf43f5e, 14, 3.2);
      }

      const winResult = checkWinner(newBoard);
      if (winResult) {
        handleGameEnd(winResult.winner, winResult.line);
        return;
      }

      if (cur.mode === 'ai' && cur.isXNext) {
        setIsXNext(false);
        setTimeout(() => {
          const aiMove = getBestMove(newBoard);
          if (aiMove !== undefined && !newBoard[aiMove]) {
            soundManager.playMove();
            const afterAi = [...newBoard];
            afterAi[aiMove] = 'O';
            setBoard(afterAi);

            if (burstsRef.current) {
              const [px, pz] = cellPos(aiMove);
              burstsRef.current.emit(new THREE.Vector3(px, 0.35, pz), 0xf43f5e, 14, 3.2);
            }

            const aiWinResult = checkWinner(afterAi);
            if (aiWinResult) {
              handleGameEnd(aiWinResult.winner, aiWinResult.line);
            } else {
              setIsXNext(true);
            }
          }
        }, 360);
      } else {
        setIsXNext(!cur.isXNext);
      }
    },
    [handleGameEnd]
  );

  const handleClickRef = useRef(handleClick);
  handleClickRef.current = handleClick;

  const resetGame = useCallback(() => {
    soundManager.playClick();
    setBoard(Array(9).fill(null));
    setIsXNext(true);
    setWinner(null);
    setWinningLine(null);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    const stage = createGameStage(containerRef.current, {
      background: 0x050814,
      fogDensity: 0.032,
      cameraPos: [0, 6.4, 5.1],
      fov: 42,
      orbitControls: true,
      lookAt: [0, 0, 0],
      orbitMinDistance: 4.5,
      orbitMaxDistance: 12,
      orbitMaxPolarAngle: Math.PI / 2 - 0.1,
    });

    // Obsidian Neon Arena Pedestal
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.4, 5.6),
      new THREE.MeshStandardMaterial({ color: 0x0b1020, roughness: 0.35, metalness: 0.6 })
    );
    base.position.y = -0.22;
    base.receiveShadow = true;
    stage.scene.add(base);

    const rim = new THREE.Mesh(
      new THREE.BoxGeometry(5.85, 0.18, 5.85),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0x0ea5e9, emissiveIntensity: 0.18, roughness: 0.3, metalness: 0.8 })
    );
    rim.position.y = -0.34;
    stage.scene.add(rim);

    // 4 Glowing Grid Bars
    const gridMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.65,
      roughness: 0.25,
      metalness: 0.7,
    });
    [-0.825, 0.825].forEach((offset) => {
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.09, 0.1), gridMat);
      hBar.position.set(0, 0.03, offset);
      stage.scene.add(hBar);

      const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 5.1), gridMat);
      vBar.position.set(offset, 0.03, 0);
      stage.scene.add(vBar);
    });

    // 9 Raycastable Pads
    const pads: THREE.Mesh[] = [];
    const padMeshes: (THREE.Mesh | null)[] = Array(9).fill(null);
    for (let i = 0; i < 9; i++) {
      const [px, pz] = cellPos(i);
      const padMat = new THREE.MeshStandardMaterial({
        color: 0x111827,
        emissive: 0x000000,
        roughness: 0.4,
        metalness: 0.35,
      });
      const pad = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.06, 1.42), padMat);
      pad.position.set(px, 0.01, pz);
      pad.receiveShadow = true;
      pad.userData.cellIdx = i;
      stage.scene.add(pad);
      pads.push(pad);
      padMeshes[i] = pad;
    }

    const piecesGroup = new THREE.Group();
    stage.scene.add(piecesGroup);
    const pieceMeshes: (THREE.Group | null)[] = Array(9).fill(null);

    const beamMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 1.1,
      roughness: 0.2,
    });
    const winBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.6, 12), beamMat);
    winBeam.visible = false;
    stage.scene.add(winBeam);

    const bursts = new BurstSystem(stage.scene);
    burstsRef.current = bursts;

    syncPiecesRef.current = (b: SquareValue[], winLine: number[] | null, winPlayer: string | null) => {
      for (let i = 0; i < 9; i++) {
        const val = b[i];
        const existing = pieceMeshes[i];
        if (!val && existing) {
          piecesGroup.remove(existing);
          pieceMeshes[i] = null;
        } else if (val && !existing) {
          const piece = val === 'X' ? buildXMesh() : buildOMesh();
          const [px, pz] = cellPos(i);
          piece.position.set(px, 0.22, pz);
          piece.scale.setScalar(0.05);
          piece.userData.spawnProgress = 0;
          piecesGroup.add(piece);
          pieceMeshes[i] = piece;
        }

        const padMat = padMeshes[i]!.material as THREE.MeshStandardMaterial;
        if (winLine?.includes(i)) {
          padMat.emissive.setHex(0x10b981);
          padMat.emissiveIntensity = 0.45;
        } else {
          padMat.emissive.setHex(0x000000);
          padMat.emissiveIntensity = 0;
        }
      }

      if (winLine && winLine.length === 3) {
        const [ax, az] = cellPos(winLine[0]);
        const [cx, cz] = cellPos(winLine[2]);
        const midX = (ax + cx) / 2;
        const midZ = (az + cz) / 2;
        const dx = cx - ax;
        const dz = cz - az;
        const len = Math.hypot(dx, dz) + 0.7;
        winBeam.scale.set(1, len / 4.6, 1);
        winBeam.position.set(midX, 0.55, midZ);
        winBeam.rotation.set(0, 0, 0);
        // Align cylinder Y axis along (dx, 0, dz)
        const dir = new THREE.Vector3(dx, 0, dz).normalize();
        winBeam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        winBeam.visible = true;
        if (winPlayer === 'X') {
          bursts.emit(new THREE.Vector3(midX, 0.6, midZ), 0x34d399, 28, 5);
        }
      } else {
        winBeam.visible = false;
      }
    };

    let downPos = { x: 0, y: 0 };
    const dom = stage.renderer.domElement;
    const onDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 8) return;
      const hits = stage.pick(e.clientX, e.clientY, pads);
      const hit = hits[0];
      if (hit && typeof hit.object.userData.cellIdx === 'number') {
        handleClickRef.current(hit.object.userData.cellIdx);
      }
    };
    dom.addEventListener('pointerdown', onDown);
    dom.addEventListener('pointerup', onUp);

    stage.setOnFrame((dt, elapsed) => {
      for (let i = 0; i < 9; i++) {
        const piece = pieceMeshes[i];
        if (piece) {
          if (piece.userData.spawnProgress < 1) {
            piece.userData.spawnProgress = Math.min(1, piece.userData.spawnProgress + dt * 5);
            const t = piece.userData.spawnProgress;
            const s = 1 + Math.sin(t * Math.PI) * 0.16;
            piece.scale.setScalar(t * s);
          } else {
            piece.scale.setScalar(1);
          }
          piece.position.y = 0.24 + Math.sin(elapsed * 2.2 + i) * 0.03;
        }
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
    syncPiecesRef.current?.(board, winningLine, winner);
  }, [board, winningLine, winner]);

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-lg mx-auto p-3 select-none">
      {/* Header HUD */}
      <div className="w-full flex items-center justify-between mb-3 bg-neutral-900/80 border border-neutral-800 p-3 rounded-2xl">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              setMode('ai');
              resetGame();
            }}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 ${
              mode === 'ai' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-neutral-400'
            }`}
          >
            <Cpu className="w-3 h-3" /> vs AI
          </button>
          <button
            onClick={() => {
              setMode('pvp');
              resetGame();
            }}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 ${
              mode === 'pvp' ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40' : 'text-neutral-400'
            }`}
          >
            <User className="w-3 h-3" /> 2P
          </button>
        </div>

        <div className="text-xs text-neutral-300 font-mono">
          Turn:{' '}
          <span className={isXNext ? 'text-cyan-400 font-bold' : 'text-rose-400 font-bold'}>
            {isXNext ? 'X' : 'O'}
          </span>{' '}
          | Wins: <span className="text-emerald-400 font-bold">{wins}</span>
        </div>

        <button
          onClick={resetGame}
          className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300"
          title="Reset board"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 3D WebGL Arena */}
      <div className="relative w-full aspect-square max-w-[390px] rounded-3xl overflow-hidden border-2 border-cyan-500/30 bg-[#050814] shadow-2xl">
        <div ref={containerRef} className="w-full h-full cursor-pointer" />

        {winner && (
          <div className="absolute inset-x-4 bottom-4 p-3.5 rounded-2xl bg-neutral-950/92 border border-neutral-700 text-center z-20">
            <span className="text-sm font-bold text-white block">
              {winner === 'Tie' ? 'Standoff! It is a Tie!' : `Winner: Player ${winner}!`}
            </span>
            <button
              onClick={resetGame}
              className="mt-2 px-5 py-1.5 bg-[#00875a] hover:bg-[#00734c] text-white text-xs font-bold rounded-xl shadow-md"
            >
              Play Again
            </button>
          </div>
        )}
      </div>

      <p className="text-[11px] text-neutral-400 text-center mt-2">
        Tap any 3D pad to place your mark. Drag to orbit the neon arena.
      </p>
    </div>
  );
};
