import React, { useState, useEffect, useCallback, useRef } from 'react';
import * as THREE from 'three';
import { Chess, Square, PieceSymbol, Color, Move } from 'chess.js';
import {
  RotateCcw,
  Undo2,
  Trophy,
  Crown,
  Bot,
  Users,
  Sparkles,
  ArrowRightLeft,
  Clock,
  Banknote,
} from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { createGameStage, makeWoodTexture, BurstSystem } from './three/threeUtils';
import { createChessPiece3D } from './three/models3D';

type Difficulty = 'novice' | 'club' | 'master';
type GameMode = 'ai' | 'pass-and-play';

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

const PAWN_TABLE = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5, 5, 10, 25, 25, 10, 5, 5],
  [0, 0, 0, 20, 20, 0, 0, 0],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [5, 10, 10, -20, -20, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const KNIGHT_TABLE = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-30, 0, 10, 15, 15, 10, 0, -30],
  [-30, 5, 15, 20, 20, 15, 5, -30],
  [-30, 0, 15, 20, 20, 15, 0, -30],
  [-30, 5, 10, 15, 15, 10, 5, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const BISHOP_TABLE = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 10, 10, 5, 0, -10],
  [-10, 5, 5, 10, 10, 5, 5, -10],
  [-10, 0, 10, 10, 10, 10, 0, -10],
  [-10, 10, 10, 10, 10, 10, 10, -10],
  [-10, 5, 0, 0, 0, 0, 5, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

const ChessPieceIcon: React.FC<{ piece: { type: PieceSymbol; color: Color }; size?: string }> = ({
  piece,
  size = 'w-8 h-8',
}) => {
  const isWhite = piece.color === 'w';
  const fill = isWhite ? '#FEF3C7' : '#171717';
  const stroke = isWhite ? '#451A03' : '#FDE68A';
  const accent = isWhite ? '#D97706' : '#525252';

  const renderShape = () => {
    switch (piece.type) {
      case 'k':
        return (
          <>
            <path d="M24 6V14M20 10H28" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" />
            <path d="M16 17C16 14 20 12 24 12C28 12 32 14 32 17L29 29H19L16 17Z" fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M15 29H33L35 37H13L15 29Z" fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
            <rect x="11" y="37" width="26" height="5" rx="2" fill={accent} stroke={stroke} strokeWidth="2" />
          </>
        );
      case 'q':
        return (
          <>
            <circle cx="10" cy="14" r="2.2" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <circle cx="17" cy="11" r="2.2" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <circle cx="24" cy="9.5" r="2.4" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <circle cx="31" cy="11" r="2.2" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <circle cx="38" cy="14" r="2.2" fill={fill} stroke={stroke} strokeWidth="1.6" />
            <path d="M11 16L16 31H32L37 16L30 23L24 13L18 23L11 16Z" fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
            <rect x="13" y="31" width="22" height="5" rx="2" fill={fill} stroke={stroke} strokeWidth="2" />
            <rect x="11" y="37" width="26" height="5" rx="2" fill={accent} stroke={stroke} strokeWidth="2" />
          </>
        );
      case 'r':
        return (
          <>
            <path d="M13 11H18V15H22V11H26V15H30V11H35V19H13V11Z" fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M16 19H32L33 35H15L16 19Z" fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
            <rect x="11" y="36" width="26" height="6" rx="2" fill={accent} stroke={stroke} strokeWidth="2" />
          </>
        );
      case 'b':
        return (
          <>
            <circle cx="24" cy="9" r="2.5" fill={fill} stroke={stroke} strokeWidth="1.8" />
            <path d="M24 12C17 17 16 25 18 31H30C32 25 31 17 24 12Z" fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M21 20L27 25" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
            <path d="M14 31H34L36 36H12L14 31Z" fill={fill} stroke={stroke} strokeWidth="2" />
            <rect x="11" y="37" width="26" height="5" rx="2" fill={accent} stroke={stroke} strokeWidth="2" />
          </>
        );
      case 'n':
        return (
          <>
            <path d="M16 36C16 28 20 24 22 22L14 23L12 18L20 11L25 8L27 12C33 13 36 20 34 36H16Z" fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
            <circle cx="20" cy="16" r="1.5" fill={stroke} />
            <rect x="11" y="37" width="26" height="5" rx="2" fill={accent} stroke={stroke} strokeWidth="2" />
          </>
        );
      case 'p':
      default:
        return (
          <>
            <circle cx="24" cy="15" r="5.5" fill={fill} stroke={stroke} strokeWidth="2.2" />
            <path d="M18 22H30L32 36H16L18 22Z" fill={fill} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
            <rect x="12" y="37" width="24" height="5" rx="2" fill={accent} stroke={stroke} strokeWidth="2" />
          </>
        );
    }
  };

  return (
    <svg viewBox="0 0 48 48" className={`inline-block select-none ${size}`} fill="none" aria-hidden="true">
      {renderShape()}
    </svg>
  );
};

function squareToCoord(sq: Square): { x: number; z: number } {
  const file = sq.charCodeAt(0) - 97; // a=0 .. h=7
  const rank = parseInt(sq[1], 10); // 1 .. 8
  return {
    x: (file - 3.5) * 1.1,
    z: (4.5 - rank) * 1.1,
  };
}

export const ChessGame: React.FC = () => {
  const { recordScore, unlockAchievement, stats } = useGame();
  const currentHighScore = stats['sone-chess']?.highScore || 0;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [game, setGame] = useState<Chess>(() => new Chess());
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [validMoves, setValidMoves] = useState<Move[]>([]);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [gameMode, setGameMode] = useState<GameMode>('ai');
  const [difficulty, setDifficulty] = useState<Difficulty>('club');
  const [playerColor] = useState<Color>('w');
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [isAiThinking, setIsAiThinking] = useState<boolean>(false);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const [gameResult, setGameResult] = useState<{
    winner: 'w' | 'b' | 'draw' | null;
    reason: string;
    score: number;
    cashEarned: number;
  } | null>(null);

  const moveHistoryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (moveHistoryRef.current) {
      moveHistoryRef.current.scrollTop = moveHistoryRef.current.scrollHeight;
    }
  }, [game]);

  const handleGameOver = useCallback(
    (g: Chess) => {
      if (gameResult) return;
      let winner: 'w' | 'b' | 'draw' | null = null;
      let reason = '';
      let calculatedScore = 0;
      let earnedCash = 0;

      if (g.isCheckmate()) {
        winner = g.turn() === 'w' ? 'b' : 'w';
        reason = `Checkmate! ${winner === 'w' ? 'White' : 'Black'} is victorious!`;
        const userWon = (gameMode === 'ai' && winner === playerColor) || gameMode === 'pass-and-play';
        if (userWon) {
          soundManager.playVictory();
          unlockAchievement('chess-grandmaster-win');
          const moveCount = g.history().length;
          const diffMultiplier = difficulty === 'master' ? 2.5 : difficulty === 'club' ? 1.5 : 1.0;
          calculatedScore = Math.max(100, Math.floor((300 - moveCount * 2) * diffMultiplier));
          const rewardRes = recordScore('sone-chess', calculatedScore);
          earnedCash = rewardRes.cashEarned;
        } else {
          soundManager.playGameOver();
        }
      } else if (g.isDraw()) {
        winner = 'draw';
        if (g.isStalemate()) reason = 'Draw by Stalemate';
        else if (g.isThreefoldRepetition()) reason = 'Draw by Threefold Repetition';
        else if (g.isInsufficientMaterial()) reason = 'Draw by Insufficient Material';
        else reason = 'Draw (50-move rule)';
        calculatedScore = 50;
        recordScore('sone-chess', calculatedScore);
      }

      setGameResult({ winner, reason, score: calculatedScore, cashEarned: earnedCash });
    },
    [gameResult, gameMode, playerColor, difficulty, recordScore, unlockAchievement]
  );

  const evaluateBoard = (currentG: Chess): number => {
    const board = currentG.board();
    let totalScore = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (!piece) continue;
        let pieceScore = PIECE_VALUES[piece.type];
        if (piece.type === 'p') pieceScore += piece.color === 'w' ? PAWN_TABLE[r][c] : PAWN_TABLE[7 - r][c];
        else if (piece.type === 'n') pieceScore += KNIGHT_TABLE[r][c];
        else if (piece.type === 'b') pieceScore += BISHOP_TABLE[r][c];
        totalScore += piece.color === 'w' ? pieceScore : -pieceScore;
      }
    }
    return totalScore;
  };

  const getBestAiMove = (currentG: Chess, diff: Difficulty): Move | null => {
    const moves = currentG.moves({ verbose: true });
    if (moves.length === 0) return null;
    if (diff === 'novice') {
      const captures = moves.filter((m) => m.captured);
      if (captures.length > 0 && Math.random() < 0.7) {
        return captures[Math.floor(Math.random() * captures.length)];
      }
      return moves[Math.floor(Math.random() * moves.length)];
    }

    const isAiWhite = currentG.turn() === 'w';
    const depth = diff === 'master' ? 2 : 1;
    let bestMove = moves[0];
    let bestVal = isAiWhite ? -Infinity : Infinity;
    const shuffled = [...moves].sort(() => Math.random() - 0.5);

    for (const move of shuffled) {
      currentG.move(move);
      let val = 0;
      if (depth === 1) {
        val = evaluateBoard(currentG);
      } else {
        const oppMoves = currentG.moves({ verbose: true });
        if (oppMoves.length === 0) {
          val = currentG.isCheckmate() ? (isAiWhite ? 99999 : -99999) : 0;
        } else {
          let oppBest = isAiWhite ? Infinity : -Infinity;
          for (const om of oppMoves) {
            currentG.move(om);
            const ev = evaluateBoard(currentG);
            currentG.undo();
            oppBest = isAiWhite ? Math.min(oppBest, ev) : Math.max(oppBest, ev);
          }
          val = oppBest;
        }
      }
      currentG.undo();
      if ((isAiWhite && val > bestVal) || (!isAiWhite && val < bestVal)) {
        bestVal = val;
        bestMove = move;
      }
    }
    return bestMove;
  };

  const triggerAiMove = useCallback(
    (currentG: Chess) => {
      if (currentG.isGameOver()) return;
      setIsAiThinking(true);
      setTimeout(() => {
        const aiMove = getBestAiMove(currentG, difficulty);
        if (aiMove) {
          const moveRes = currentG.move(aiMove);
          if (moveRes) {
            if (moveRes.captured) soundManager.playChessCapture();
            else soundManager.playChessMove();
            if (currentG.inCheck()) soundManager.playCheckAlert();
            setLastMove({ from: moveRes.from, to: moveRes.to });
            setGame(new Chess(currentG.fen()));
            if (currentG.isGameOver()) handleGameOver(currentG);
          }
        }
        setIsAiThinking(false);
      }, 360);
    },
    [difficulty, handleGameOver]
  );

  const restartGame = useCallback(() => {
    soundManager.playClick();
    const newGame = new Chess();
    setGame(newGame);
    setSelectedSquare(null);
    setValidMoves([]);
    setLastMove(null);
    setPendingPromotion(null);
    setGameResult(null);
    setIsAiThinking(false);
  }, []);

  const executeMove = useCallback(
    (from: Square, to: Square, promotionPiece?: PieceSymbol) => {
      try {
        const moveRes = game.move({ from, to, promotion: promotionPiece || 'q' });
        if (moveRes) {
          if (moveRes.captured) {
            soundManager.playChessCapture();
            unlockAchievement('chess-first-blood');
          } else {
            soundManager.playChessMove();
          }
          if (promotionPiece) unlockAchievement('chess-pawn-promotion');
          if (game.inCheck()) {
            soundManager.playCheckAlert();
            unlockAchievement('chess-check');
          }

          setLastMove({ from: moveRes.from, to: moveRes.to });
          setSelectedSquare(null);
          setValidMoves([]);
          setPendingPromotion(null);

          const updatedGame = new Chess(game.fen());
          setGame(updatedGame);
          if (updatedGame.isGameOver()) {
            handleGameOver(updatedGame);
          } else if (gameMode === 'ai' && updatedGame.turn() !== playerColor) {
            triggerAiMove(updatedGame);
          }
        }
      } catch {
        setSelectedSquare(null);
        setValidMoves([]);
      }
    },
    [game, gameMode, handleGameOver, playerColor, triggerAiMove, unlockAchievement]
  );

  const onSquareClick = useCallback(
    (square: Square) => {
      if (game.isGameOver() || isAiThinking || pendingPromotion) return;
      if (gameMode === 'ai' && game.turn() !== playerColor) return;

      const piece = game.get(square);
      if (selectedSquare) {
        if (selectedSquare === square) {
          setSelectedSquare(null);
          setValidMoves([]);
          return;
        }
        const targetMove = validMoves.find((m) => m.to === square);
        if (targetMove) {
          const selectedPiece = game.get(selectedSquare);
          const isPromotion =
            selectedPiece?.type === 'p' &&
            ((selectedPiece.color === 'w' && square[1] === '8') ||
              (selectedPiece.color === 'b' && square[1] === '1'));
          if (isPromotion) {
            setPendingPromotion({ from: selectedSquare, to: square });
            return;
          }
          executeMove(selectedSquare, square);
          return;
        }
        if (piece && piece.color === game.turn()) {
          soundManager.playClick();
          setSelectedSquare(square);
          setValidMoves(game.moves({ square, verbose: true }));
          return;
        }
        setSelectedSquare(null);
        setValidMoves([]);
        return;
      }

      if (piece && piece.color === game.turn()) {
        soundManager.playClick();
        setSelectedSquare(square);
        setValidMoves(game.moves({ square, verbose: true }));
      }
    },
    [executeMove, game, gameMode, isAiThinking, pendingPromotion, playerColor, selectedSquare, validMoves]
  );

  const undoMove = () => {
    if (isAiThinking || pendingPromotion) return;
    soundManager.playClick();
    if (gameMode === 'ai') {
      game.undo();
      game.undo();
    } else {
      game.undo();
    }
    const updatedGame = new Chess(game.fen());
    setGame(updatedGame);
    setSelectedSquare(null);
    setValidMoves([]);
    setGameResult(null);
    const hist = updatedGame.history({ verbose: true });
    if (hist.length > 0) {
      const prev = hist[hist.length - 1];
      setLastMove({ from: prev.from, to: prev.to });
    } else {
      setLastMove(null);
    }
  };

  const getCapturedPieces = () => {
    const initialCounts: Record<PieceSymbol, number> = { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 };
    const currentWhite: Record<PieceSymbol, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };
    const currentBlack: Record<PieceSymbol, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };
    game.board().forEach((row) =>
      row.forEach((p) => {
        if (p) {
          if (p.color === 'w') currentWhite[p.type]++;
          else currentBlack[p.type]++;
        }
      })
    );
    const capturedByWhite: PieceSymbol[] = [];
    const capturedByBlack: PieceSymbol[] = [];
    (Object.keys(initialCounts) as PieceSymbol[]).forEach((t) => {
      for (let i = 0; i < initialCounts[t] - currentBlack[t]; i++) capturedByWhite.push(t);
      for (let i = 0; i < initialCounts[t] - currentWhite[t]; i++) capturedByBlack.push(t);
    });
    let wMat = 0;
    let bMat = 0;
    capturedByWhite.forEach((p) => (wMat += PIECE_VALUES[p]));
    capturedByBlack.forEach((p) => (bMat += PIECE_VALUES[p]));
    return { capturedByWhite, capturedByBlack, materialDiff: (wMat - bMat) / 100 };
  };

  const { capturedByWhite, capturedByBlack, materialDiff } = getCapturedPieces();

  const checkedKingSquare: Square | null = (() => {
    if (!game.inCheck()) return null;
    const turn = game.turn();
    const b = game.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = b[r][c];
        if (p && p.type === 'k' && p.color === turn) {
          return `${'abcdefgh'[c]}${'87654321'[r]}` as Square;
        }
      }
    }
    return null;
  })();

  const clickHandlerRef = useRef(onSquareClick);
  clickHandlerRef.current = onSquareClick;

  const boardSyncRef = useRef<() => void>(() => {});
  const stateSnapshotRef = useRef({ game, selectedSquare, validMoves, lastMove, checkedKingSquare, isFlipped });
  stateSnapshotRef.current = { game, selectedSquare, validMoves, lastMove, checkedKingSquare, isFlipped };

  // Mount Three.js 3D Chessboard
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const stage = createGameStage(container, {
      background: 0x0b0f17,
      fogColor: 0x0b0f17,
      fogDensity: 0.015,
      cameraPos: [0, 9.6, 8.8],
      lookAt: [0, 0, 0.2],
      orbitControls: true,
      orbitMinDistance: 7.5,
      orbitMaxDistance: 18,
      orbitMaxPolarAngle: Math.PI * 0.45,
      rimLightColor: 0xd4af37,
    });
    const burst = new BurstSystem(stage.scene);

    // Mahogany frame pedestal
    const woodTex = makeWoodTexture('#451a03', '#271002');
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(9.8, 0.65, 9.8),
      new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.55, metalness: 0.15 })
    );
    frame.position.y = -0.35;
    frame.receiveShadow = true;
    frame.castShadow = true;
    stage.scene.add(frame);

    const trimRing = new THREE.Mesh(
      new THREE.BoxGeometry(9.15, 0.08, 9.15),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.3, metalness: 0.8 })
    );
    trimRing.position.y = -0.02;
    stage.scene.add(trimRing);

    const tileMeshes: Record<string, THREE.Mesh> = {};
    const pickTargets: THREE.Object3D[] = [];
    const tileGeo = new THREE.BoxGeometry(1.09, 0.12, 1.09);

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = `${'abcdefgh'[c]}${8 - r}` as Square;
        const { x, z } = squareToCoord(sq);
        const isDark = (c + (8 - r)) % 2 === 0;
        const mat = new THREE.MeshStandardMaterial({
          color: isDark ? 0x3b5239 : 0xe8e4ce,
          roughness: 0.45,
          metalness: 0.08,
        });
        const tile = new THREE.Mesh(tileGeo, mat);
        tile.position.set(x, 0.04, z);
        tile.receiveShadow = true;
        tile.userData = { square: sq, isDark };
        stage.scene.add(tile);
        tileMeshes[sq] = tile;
        pickTargets.push(tile);
      }
    }

    const piecesGroup = new THREE.Group();
    const indicatorsGroup = new THREE.Group();
    stage.scene.add(piecesGroup, indicatorsGroup);

    const syncBoard = () => {
      const snap = stateSnapshotRef.current;

      // Clear pieces & indicators
      while (piecesGroup.children.length > 0) {
        piecesGroup.remove(piecesGroup.children[0]);
      }
      while (indicatorsGroup.children.length > 0) {
        indicatorsGroup.remove(indicatorsGroup.children[0]);
      }

      // Reset tile tints
      for (const sq of Object.keys(tileMeshes)) {
        const tile = tileMeshes[sq];
        const mat = tile.material as THREE.MeshStandardMaterial;
        const isDark = tile.userData.isDark as boolean;
        let base = isDark ? 0x3b5239 : 0xe8e4ce;
        if (snap.lastMove && (snap.lastMove.from === sq || snap.lastMove.to === sq)) {
          base = isDark ? 0x6b7029 : 0xf2e48a;
        }
        if (snap.selectedSquare === sq) {
          base = 0x10b981;
        }
        if (snap.checkedKingSquare === sq) {
          base = 0xef4444;
        }
        mat.color.setHex(base);
      }

      // Rebuild pieces
      const b = snap.game.board();
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const piece = b[r][c];
          if (!piece) continue;
          const sq = `${'abcdefgh'[c]}${8 - r}` as Square;
          const { x, z } = squareToCoord(sq);
          const model = createChessPiece3D(piece.type, piece.color === 'w');
          model.position.set(x, 0.1, z);
          if (snap.selectedSquare === sq) {
            model.position.y = 0.28;
          }
          model.userData = { square: sq };
          piecesGroup.add(model);
        }
      }

      // Valid move indicators
      for (const m of snap.validMoves) {
        const { x, z } = squareToCoord(m.to);
        const isCapture = Boolean(snap.game.get(m.to));
        if (isCapture) {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.44, 0.055, 8, 20),
            new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.7 })
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.set(x, 0.13, z);
          indicatorsGroup.add(ring);
        } else {
          const dot = new THREE.Mesh(
            new THREE.CylinderGeometry(0.18, 0.18, 0.04, 16),
            new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.6 })
          );
          dot.position.set(x, 0.12, z);
          indicatorsGroup.add(dot);
        }
      }
    };

    boardSyncRef.current = syncBoard;
    syncBoard();

    let downPos = { x: 0, y: 0 };
    const onDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;
      const allPick = [...pickTargets, ...piecesGroup.children];
      const hits = stage.pick(e.clientX, e.clientY, allPick, true);
      if (hits.length === 0) return;

      let obj: THREE.Object3D | null = hits[0].object;
      while (obj && !obj.userData?.square) {
        obj = obj.parent;
      }
      if (obj?.userData?.square) {
        clickHandlerRef.current(obj.userData.square as Square);
      }
    };

    const dom = stage.renderer.domElement;
    dom.addEventListener('pointerdown', onDown);
    dom.addEventListener('pointerup', onUp);

    stage.setOnFrame((dt) => {
      burst.update(dt);
    });

    return () => {
      dom.removeEventListener('pointerdown', onDown);
      dom.removeEventListener('pointerup', onUp);
      tileGeo.dispose();
      burst.dispose();
      stage.dispose();
    };
  }, []);

  // Re-sync 3D board & camera flip whenever state changes
  useEffect(() => {
    boardSyncRef.current();
  }, [game, selectedSquare, validMoves, lastMove, checkedKingSquare]);

  // Smooth camera flip helper when isFlipped toggles
  useEffect(() => {
    // Re-sync handles board cleanly; users can also freely OrbitControls drag around all 360 degrees
    boardSyncRef.current();
  }, [isFlipped]);

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-xl mx-auto p-2 sm:p-3 text-white">
      {/* Top Controls Header */}
      <div className="w-full flex items-center justify-between gap-2 mb-2.5 bg-neutral-900 border border-neutral-800 rounded-2xl p-2.5 shadow-md">
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-neutral-950 p-1 rounded-xl border border-neutral-800 text-xs font-bold">
            <button
              onClick={() => {
                setGameMode('ai');
                restartGame();
              }}
              className={`px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-all ${
                gameMode === 'ai' ? 'bg-[#00875a] text-white' : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Bot className="w-3.5 h-3.5" /> AI
            </button>
            <button
              onClick={() => {
                setGameMode('pass-and-play');
                restartGame();
              }}
              className={`px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-all ${
                gameMode === 'pass-and-play' ? 'bg-[#00875a] text-white' : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" /> 2P
            </button>
          </div>

          {gameMode === 'ai' && (
            <select
              value={difficulty}
              onChange={(e) => {
                setDifficulty(e.target.value as Difficulty);
                restartGame();
              }}
              className="bg-neutral-950 border border-neutral-800 text-neutral-300 text-xs rounded-xl px-2 py-1.5 font-bold focus:outline-none focus:border-[#00875a]"
            >
              <option value="novice">Novice (~800)</option>
              <option value="club">Club (~1400)</option>
              <option value="master">Master (~1900)</option>
            </select>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setIsFlipped((f) => !f)}
            title="Orbit Hint"
            className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white border border-neutral-700"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={undoMove}
            disabled={game.history().length === 0 || isAiThinking}
            title="Undo Move"
            className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white border border-neutral-700 disabled:opacity-40"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={restartGame}
            title="New Game"
            className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white border border-neutral-700"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Opponent Bar */}
      <div className="w-full flex items-center justify-between px-3 py-1.5 bg-neutral-900 border border-neutral-800 rounded-xl mb-2 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-neutral-800 flex items-center justify-center text-emerald-400">
            {gameMode === 'ai' ? <Bot className="w-4 h-4" /> : <Crown className="w-4 h-4 text-amber-400" />}
          </div>
          <div>
            <div className="font-bold flex items-center gap-1.5">
              <span>{gameMode === 'ai' ? `Sone AI (${difficulty.toUpperCase()})` : 'Player 2 (Black)'}</span>
              {isAiThinking && <span className="text-[10px] text-amber-400 font-mono">Thinking...</span>}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-neutral-400">
              <span>Captured:</span>
              <div className="flex items-center gap-0.5">
                {capturedByBlack.map((p, idx) => (
                  <ChessPieceIcon key={idx} piece={{ type: p, color: 'w' }} size="w-4 h-4" />
                ))}
              </div>
              {materialDiff < 0 && (
                <span className="text-emerald-400 font-bold font-mono text-[10px]">+{Math.abs(materialDiff)}</span>
              )}
            </div>
          </div>
        </div>
        {game.turn() === 'b' && !game.isGameOver() && (
          <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold">
            To Move
          </span>
        )}
      </div>

      {/* 3D WebGL Staunton Chessboard */}
      <div className="relative w-full h-[360px] sm:h-[400px] bg-[#0b0f17] rounded-2xl border-2 border-neutral-700/80 shadow-2xl overflow-hidden">
        <div ref={containerRef} className="w-full h-full cursor-pointer" />

        {pendingPromotion && (
          <div className="absolute inset-0 bg-black/85 z-30 flex flex-col items-center justify-center p-4">
            <h4 className="text-base font-bold font-display text-amber-300 mb-3 flex items-center gap-1.5">
              <Crown className="w-5 h-5 text-amber-400" /> Choose Promotion
            </h4>
            <div className="flex items-center gap-3">
              {(
                [
                  { type: 'q', label: 'Queen' },
                  { type: 'r', label: 'Rook' },
                  { type: 'b', label: 'Bishop' },
                  { type: 'n', label: 'Knight' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.type}
                  onClick={() => executeMove(pendingPromotion.from, pendingPromotion.to, opt.type)}
                  className="flex flex-col items-center p-3 rounded-2xl bg-neutral-900 border border-neutral-700 hover:border-[#00875a] hover:bg-neutral-800 transition-all hover:scale-105"
                >
                  <ChessPieceIcon piece={{ type: opt.type, color: game.turn() }} size="w-9 h-9 mb-1" />
                  <span className="text-[10px] font-bold text-neutral-300">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {gameResult && (
          <div className="absolute inset-0 bg-black/90 z-40 flex flex-col items-center justify-center p-6 text-center">
            <div className="w-14 h-14 rounded-3xl bg-[#00875a]/20 border border-[#00875a]/50 flex items-center justify-center mb-3">
              <Trophy className="w-8 h-8 text-amber-400" />
            </div>
            <h3 className="text-2xl font-black text-white font-display">
              {gameResult.winner === 'draw'
                ? 'Game Drawn!'
                : (gameMode === 'ai' && gameResult.winner === playerColor) || gameResult.winner === 'w'
                ? 'Victory!'
                : 'Defeat!'}
            </h3>
            <p className="text-xs text-neutral-400 mt-1 max-w-xs">{gameResult.reason}</p>
            {gameResult.score > 0 && (
              <div className="mt-4 p-3 bg-emerald-950/90 border border-emerald-500/50 rounded-2xl flex items-center gap-4">
                <div className="flex items-center gap-1.5 text-emerald-300 font-mono font-bold text-sm">
                  <Banknote className="w-4 h-4 text-emerald-400" /> +${gameResult.cashEarned.toFixed(2)} Cash
                </div>
                <div className="text-neutral-500">|</div>
                <div className="flex items-center gap-1 text-amber-300 font-mono font-bold text-sm">
                  <Sparkles className="w-4 h-4 text-amber-400" /> +{gameResult.score} XP
                </div>
              </div>
            )}
            <button
              onClick={restartGame}
              className="mt-5 py-2.5 px-6 rounded-xl bg-[#00875a] hover:bg-[#00734c] text-white font-bold text-sm shadow-lg flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" /> Play Another Match
            </button>
          </div>
        )}
      </div>

      {/* Player Bar */}
      <div className="w-full flex items-center justify-between px-3 py-1.5 bg-neutral-900 border border-neutral-800 rounded-xl mt-2 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-emerald-950 border border-emerald-500/40 flex items-center justify-center">
            <ChessPieceIcon piece={{ type: 'k', color: 'w' }} size="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold flex items-center gap-1.5">
              <span>{gameMode === 'ai' ? 'You (White · Drag to Orbit 3D)' : 'Player 1 (White)'}</span>
              {checkedKingSquare && game.turn() === 'w' && (
                <span className="text-[10px] text-red-400 font-mono font-bold">CHECK!</span>
              )}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-neutral-400">
              <span>Captured:</span>
              <div className="flex items-center gap-0.5">
                {capturedByWhite.map((p, idx) => (
                  <ChessPieceIcon key={idx} piece={{ type: p, color: 'b' }} size="w-4 h-4" />
                ))}
              </div>
              {materialDiff > 0 && (
                <span className="text-emerald-400 font-bold font-mono text-[10px]">+{materialDiff}</span>
              )}
            </div>
          </div>
        </div>
        {game.turn() === 'w' && !game.isGameOver() && (
          <span className="px-2 py-0.5 rounded-full bg-[#00875a]/30 text-emerald-300 border border-[#00875a]/50 text-[10px] font-bold">
            To Move
          </span>
        )}
      </div>

      {/* Move History */}
      <div className="w-full mt-2 bg-neutral-950 border border-neutral-900 rounded-xl p-2 flex items-center justify-between text-xs">
        <span className="text-neutral-400 font-semibold flex items-center gap-1.5 shrink-0">
          <Clock className="w-3.5 h-3.5 text-neutral-500" /> Moves:
        </span>
        <div
          ref={moveHistoryRef}
          className="flex items-center gap-2 overflow-x-auto no-scrollbar font-mono text-neutral-300 text-xs px-2 whitespace-nowrap"
        >
          {game.history().length === 0 ? (
            <span className="text-neutral-500 italic">Click any white 3D piece to make your opening move!</span>
          ) : (
            game.history().map((san, index) => (
              <span
                key={index}
                className={`px-1.5 py-0.5 rounded ${
                  index === game.history().length - 1 ? 'bg-[#00875a]/30 text-emerald-300 font-bold' : 'text-neutral-400'
                }`}
              >
                {index % 2 === 0 ? `${Math.floor(index / 2) + 1}. ` : ''}
                {san}
              </span>
            ))
          )}
        </div>
        <span className="text-[11px] text-amber-400 font-mono font-bold shrink-0">Best: {currentHighScore} pts</span>
      </div>
    </div>
  );
};
