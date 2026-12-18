import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { RotateCcw, Clock, CheckCircle2 } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { createGameStage, BurstSystem } from './three/threeUtils';

const CARD_TOKENS = ['controller', 'rocket', 'crown', 'gem', 'flame', 'bolt', 'trophy', 'star'];

const TOKEN_META: Record<string, { label: string; color: string; bg: string }> = {
  controller: { label: 'GAME', color: '#38bdf8', bg: '#0c233a' },
  rocket: { label: 'JET', color: '#f97316', bg: '#381508' },
  crown: { label: 'KING', color: '#facc15', bg: '#332506' },
  gem: { label: 'GEM', color: '#ec4899', bg: '#380a25' },
  flame: { label: 'FIRE', color: '#ef4444', bg: '#3a0b0b' },
  bolt: { label: 'VOLT', color: '#eab308', bg: '#2e2405' },
  trophy: { label: 'WIN', color: '#10b981', bg: '#052e1f' },
  star: { label: 'STAR', color: '#a855f7', bg: '#240c38' },
};

interface Card {
  id: number;
  token: string;
  isFlipped: boolean;
  isMatched: boolean;
}

function drawTokenSymbol(ctx: CanvasRenderingContext2D, token: string, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const cx = 128;
  const cy = 112;

  if (token === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 52 : 22;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  } else if (token === 'gem') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 50);
    ctx.lineTo(cx + 46, cy);
    ctx.lineTo(cx, cy + 50);
    ctx.lineTo(cx - 46, cy);
    ctx.closePath();
    ctx.fill();
  } else if (token === 'crown') {
    ctx.beginPath();
    ctx.moveTo(cx - 48, cy + 32);
    ctx.lineTo(cx - 48, cy - 28);
    ctx.lineTo(cx - 20, cy + 4);
    ctx.lineTo(cx, cy - 42);
    ctx.lineTo(cx + 20, cy + 4);
    ctx.lineTo(cx + 48, cy - 28);
    ctx.lineTo(cx + 48, cy + 32);
    ctx.closePath();
    ctx.fill();
  } else if (token === 'bolt') {
    ctx.beginPath();
    ctx.moveTo(cx + 8, cy - 52);
    ctx.lineTo(cx - 32, cy + 4);
    ctx.lineTo(cx, cy + 4);
    ctx.lineTo(cx - 12, cy + 52);
    ctx.lineTo(cx + 34, cy - 6);
    ctx.lineTo(cx + 2, cy - 6);
    ctx.closePath();
    ctx.fill();
  } else if (token === 'rocket') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 52);
    ctx.quadraticCurveTo(cx + 34, cy - 10, cx + 22, cy + 34);
    ctx.lineTo(cx - 22, cy + 34);
    ctx.quadraticCurveTo(cx - 34, cy - 10, cx, cy - 52);
    ctx.fill();
  } else if (token === 'flame') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 52);
    ctx.bezierCurveTo(cx + 50, cy - 8, cx + 42, cy + 48, cx, cy + 48);
    ctx.bezierCurveTo(cx - 42, cy + 48, cx - 50, cy - 8, cx, cy - 52);
    ctx.fill();
  } else if (token === 'trophy') {
    ctx.fillRect(cx - 34, cy - 44, 68, 44);
    ctx.fillRect(cx - 10, cy, 20, 26);
    ctx.fillRect(cx - 28, cy + 26, 56, 14);
  } else {
    // controller
    ctx.beginPath();
    ctx.roundRect(cx - 50, cy - 26, 100, 52, 22);
    ctx.fill();
    ctx.fillStyle = '#0c233a';
    ctx.fillRect(cx - 32, cy - 6, 20, 10);
    ctx.fillRect(cx - 27, cy - 11, 10, 20);
    ctx.beginPath();
    ctx.arc(cx + 24, cy - 6, 6, 0, Math.PI * 2);
    ctx.arc(cx + 36, cy + 6, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function makeCardFrontTexture(token: string): THREE.CanvasTexture {
  const meta = TOKEN_META[token] || { label: token.toUpperCase(), color: '#38bdf8', bg: '#0f172a' };
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = meta.bg;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = meta.color;
  ctx.lineWidth = 12;
  ctx.strokeRect(10, 10, 236, 236);

  drawTokenSymbol(ctx, token, meta.color);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(meta.label, 128, 206);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCardBackTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 232, 232);

  ctx.strokeStyle = '#06b6d4';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(128, 128, 52, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 46px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 128, 130);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const MemoryMatchGame: React.FC = () => {
  const { recordScore, addToast } = useGame();

  const [cards, setCards] = useState<Card[]>([]);
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [matchedPairs, setMatchedPairs] = useState(0);
  const [gameStarted, setGameStarted] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [seconds, setSeconds] = useState(0);

  const wonRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<Card[]>(cards);
  cardsRef.current = cards;
  const syncCardsRef = useRef<((cards: Card[]) => void) | null>(null);
  const burstsRef = useRef<BurstSystem | null>(null);

  const initGame = useCallback(() => {
    soundManager.playClick();
    wonRef.current = false;
    const paired = [...CARD_TOKENS, ...CARD_TOKENS];
    const shuffled = paired.sort(() => Math.random() - 0.5);
    const newCards: Card[] = shuffled.map((token, index) => ({
      id: index,
      token,
      isFlipped: false,
      isMatched: false,
    }));
    setCards(newCards);
    setFlippedIndices([]);
    setMoves(0);
    setMatchedPairs(0);
    setGameWon(false);
    setGameStarted(true);
    setSeconds(0);
  }, []);

  useEffect(() => {
    initGame();
  }, [initGame]);

  useEffect(() => {
    if (!gameStarted || gameWon) return;
    const timer = setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [gameStarted, gameWon]);

  useEffect(() => {
    if (gameStarted && !wonRef.current && matchedPairs === CARD_TOKENS.length) {
      wonRef.current = true;
      setGameWon(true);
      soundManager.playLevelUp();
      const calculatedScore = Math.max(100, 1000 - moves * 20 - seconds * 10);
      recordScore('memory-match', calculatedScore);
      addToast({
        type: 'cash_reward',
        title: 'Memory Match Cleared!',
        subtitle: `Completed in ${moves} moves & ${seconds}s.`,
        cash: 0.45,
        xp: calculatedScore,
      });
    }
  }, [matchedPairs, gameStarted, moves, seconds, recordScore, addToast]);

  const stateRef = useRef({ gameStarted, gameWon, flippedIndices });
  stateRef.current = { gameStarted, gameWon, flippedIndices };

  const handleCardClick = useCallback((index: number) => {
    const curCards = cardsRef.current;
    const { gameStarted: started, gameWon: won, flippedIndices: flipped } = stateRef.current;
    if (!started || won) return;
    if (!curCards[index] || curCards[index].isFlipped || curCards[index].isMatched) return;
    if (flipped.length === 2) return;

    soundManager.playClick();
    const newIndices = [...flipped, index];
    const updatedCards = curCards.map((card, i) => (i === index ? { ...card, isFlipped: true } : card));
    setCards(updatedCards);
    setFlippedIndices(newIndices);

    if (newIndices.length === 2) {
      setMoves((m) => m + 1);
      const [firstIdx, secondIdx] = newIndices;
      if (updatedCards[firstIdx].token === updatedCards[secondIdx].token) {
        setTimeout(() => {
          soundManager.playMove();
          setCards((prev) =>
            prev.map((card, i) =>
              i === firstIdx || i === secondIdx ? { ...card, isMatched: true } : card
            )
          );
          if (burstsRef.current) {
            [firstIdx, secondIdx].forEach((idx) => {
              const r = Math.floor(idx / 4);
              const c = idx % 4;
              burstsRef.current!.emit(new THREE.Vector3((c - 1.5) * 1.45, 0.4, (r - 1.5) * 1.45), 0x10b981, 14, 3);
            });
          }
          setFlippedIndices([]);
          setMatchedPairs((p) => p + 1);
        }, 320);
      } else {
        setTimeout(() => {
          setCards((prev) =>
            prev.map((card, i) =>
              i === firstIdx || i === secondIdx ? { ...card, isFlipped: false } : card
            )
          );
          setFlippedIndices([]);
        }, 780);
      }
    }
  }, []);

  const handleCardClickRef = useRef(handleCardClick);
  handleCardClickRef.current = handleCardClick;

  useEffect(() => {
    if (!containerRef.current) return;

    const stage = createGameStage(containerRef.current, {
      background: 0x06101a,
      fogDensity: 0.025,
      cameraPos: [0, 7.6, 5.2],
      fov: 42,
      orbitControls: true,
      lookAt: [0, 0, 0],
      orbitMinDistance: 5.2,
      orbitMaxDistance: 13,
      orbitMaxPolarAngle: Math.PI / 2 - 0.12,
    });

    // Walnut & Emerald Felt Tabletop
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(6.6, 0.36, 6.6),
      new THREE.MeshStandardMaterial({ color: 0x2a1a12, roughness: 0.65, metalness: 0.15 })
    );
    frame.position.y = -0.22;
    frame.receiveShadow = true;
    stage.scene.add(frame);

    const felt = new THREE.Mesh(
      new THREE.BoxGeometry(6.15, 0.08, 6.15),
      new THREE.MeshStandardMaterial({ color: 0x0b3b2c, roughness: 0.9, metalness: 0.05 })
    );
    felt.position.y = -0.02;
    felt.receiveShadow = true;
    stage.scene.add(felt);

    const backTex = makeCardBackTexture();
    const frontTexMap: Record<string, THREE.CanvasTexture> = {};
    CARD_TOKENS.forEach((t) => {
      frontTexMap[t] = makeCardFrontTexture(t);
    });

    const sideMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.4 });
    const backMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.35, metalness: 0.15 });

    const cardMeshes: THREE.Mesh[] = [];
    const cardTargets: number[] = Array(16).fill(0);
    const cardGeo = new THREE.BoxGeometry(1.18, 0.14, 1.18);

    for (let i = 0; i < 16; i++) {
      const r = Math.floor(i / 4);
      const c = i % 4;
      const frontMat = new THREE.MeshStandardMaterial({ map: frontTexMap[CARD_TOKENS[0]], roughness: 0.3, metalness: 0.15 });
      // Materials order: +x, -x, +y (top/back), -y (bottom/front when flipped Z=PI), +z, -z
      const mesh = new THREE.Mesh(cardGeo, [sideMat, sideMat, backMat, frontMat, sideMat, sideMat]);
      mesh.position.set((c - 1.5) * 1.45, 0.12, (r - 1.5) * 1.45);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.cardIdx = i;
      stage.scene.add(mesh);
      cardMeshes.push(mesh);
    }

    const bursts = new BurstSystem(stage.scene);
    burstsRef.current = bursts;

    syncCardsRef.current = (list: Card[]) => {
      list.forEach((card, i) => {
        const mesh = cardMeshes[i];
        if (!mesh) return;
        const mats = mesh.material as THREE.MeshStandardMaterial[];
        const targetFront = frontTexMap[card.token];
        if (mats[3].map !== targetFront) {
          mats[3].map = targetFront;
          mats[3].needsUpdate = true;
        }
        mats[3].emissive.setHex(card.isMatched ? 0x059669 : 0x000000);
        mats[3].emissiveIntensity = card.isMatched ? 0.35 : 0;
        cardTargets[i] = card.isFlipped || card.isMatched ? Math.PI : 0;
      });
    };

    let downPos = { x: 0, y: 0 };
    const dom = stage.renderer.domElement;
    const onDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;
      const hits = stage.pick(e.clientX, e.clientY, cardMeshes);
      const hit = hits[0];
      if (hit && typeof hit.object.userData.cardIdx === 'number') {
        handleCardClickRef.current(hit.object.userData.cardIdx);
      }
    };
    dom.addEventListener('pointerdown', onDown);
    dom.addEventListener('pointerup', onUp);

    stage.setOnFrame((dt) => {
      for (let i = 0; i < 16; i++) {
        const mesh = cardMeshes[i];
        const target = cardTargets[i];
        const diff = target - mesh.rotation.z;
        mesh.rotation.z += diff * Math.min(1, dt * 12);
        // Slight lift mid-flip
        const lift = Math.sin(mesh.rotation.z) * 0.48;
        mesh.position.y = 0.12 + Math.max(0, lift);
      }
      bursts.update(dt);
    });

    return () => {
      dom.removeEventListener('pointerdown', onDown);
      dom.removeEventListener('pointerup', onUp);
      backTex.dispose();
      Object.values(frontTexMap).forEach((t) => t.dispose());
      stage.dispose();
    };
  }, []);

  useEffect(() => {
    syncCardsRef.current?.(cards);
  }, [cards]);

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-lg mx-auto p-3 select-none">
      {/* Header HUD */}
      <div className="w-full flex items-center justify-between mb-3 bg-neutral-900/80 border border-neutral-800 p-3 rounded-2xl">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-bold text-white font-mono tabular-nums">{seconds}s</span>
        </div>

        <div className="text-xs font-bold text-neutral-300 font-mono tabular-nums">
          Moves: <span className="text-cyan-400 font-bold">{moves}</span>
        </div>

        <div className="text-xs font-bold text-neutral-300 font-mono tabular-nums">
          Pairs: <span className="text-emerald-400 font-bold">{matchedPairs} / {CARD_TOKENS.length}</span>
        </div>

        <button
          onClick={initGame}
          className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white"
          title="Restart"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 3D WebGL Card Table */}
      <div className="relative w-full aspect-square max-w-[400px] rounded-3xl overflow-hidden border-2 border-emerald-500/30 bg-[#06101a] shadow-2xl">
        <div ref={containerRef} className="w-full h-full cursor-pointer" />

        {gameWon && (
          <div className="absolute inset-x-4 bottom-4 p-4 rounded-2xl bg-neutral-950/92 border border-emerald-500/50 text-center z-20">
            <div className="flex items-center justify-center gap-2 text-emerald-300 mb-1">
              <CheckCircle2 className="w-5 h-5" />
              <h4 className="text-base font-black font-display">All Pairs Found!</h4>
            </div>
            <p className="text-xs text-neutral-300 mt-0.5">
              Finished in {moves} moves ({seconds} seconds).
            </p>
            <button
              onClick={initGame}
              className="mt-3 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl"
            >
              Play Again
            </button>
          </div>
        )}
      </div>

      <p className="text-[11px] text-neutral-400 text-center mt-2">
        Tap 3D cards to flip and match all 8 pairs. Drag to orbit table view.
      </p>
    </div>
  );
};
