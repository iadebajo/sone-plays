import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { Eye, Hand } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { createGameStage, BurstSystem } from './three/threeUtils';

const PAD_SPECS = [
  { id: 0, color: 0x10b981, x: -1.45, z: -1.45 },
  { id: 1, color: 0xf43f5e, x: 1.45, z: -1.45 },
  { id: 2, color: 0xf59e0b, x: -1.45, z: 1.45 },
  { id: 3, color: 0x3b82f6, x: 1.45, z: 1.45 },
];

export const SimonPatternGame: React.FC = () => {
  const { stats, recordScore, addToast } = useGame();
  const gameStats = stats['simon-pattern'] || { highScore: 0, timesPlayed: 0 };
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [sequence, setSequence] = useState<number[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isShowingSequence, setIsShowingSequence] = useState(false);
  const [activeColor, setActiveColor] = useState<number | null>(null);
  const [gameOver, setGameOver] = useState(false);

  const simRef = useRef({
    sequence: [] as number[],
    userStep: 0,
    isPlaying: false,
    isShowing: false,
    activeColor: null as number | null,
    gameOver: false,
  });

  const cbRef = useRef({ recordScore, addToast });
  cbRef.current = { recordScore, addToast };

  const playSequence = useCallback(async (seq: number[]) => {
    simRef.current.isShowing = true;
    setIsShowingSequence(true);
    await new Promise((r) => setTimeout(r, 550));

    for (let i = 0; i < seq.length; i++) {
      if (!simRef.current.isPlaying) return;
      const colorId = seq[i];
      simRef.current.activeColor = colorId;
      setActiveColor(colorId);
      soundManager.playMove();
      await new Promise((r) => setTimeout(r, 420));
      simRef.current.activeColor = null;
      setActiveColor(null);
      await new Promise((r) => setTimeout(r, 170));
    }

    simRef.current.isShowing = false;
    simRef.current.userStep = 0;
    setIsShowingSequence(false);
  }, []);

  const startGame = useCallback(() => {
    soundManager.playClick();
    const first = [Math.floor(Math.random() * 4)];
    simRef.current = {
      sequence: first,
      userStep: 0,
      isPlaying: true,
      isShowing: true,
      activeColor: null,
      gameOver: false,
    };
    setIsPlaying(true);
    setGameOver(false);
    setSequence(first);
    playSequence(first);
  }, [playSequence]);

  const handleColorClick = useCallback(
    (colorId: number) => {
      const s = simRef.current;
      if (!s.isPlaying || s.isShowing || s.gameOver) return;

      soundManager.playMove();
      s.activeColor = colorId;
      setActiveColor(colorId);
      setTimeout(() => {
        if (simRef.current.activeColor === colorId) {
          simRef.current.activeColor = null;
          setActiveColor(null);
        }
      }, 240);

      if (colorId === s.sequence[s.userStep]) {
        const nextStep = s.userStep + 1;
        if (nextStep === s.sequence.length) {
          const nextScore = s.sequence.length * 100;
          cbRef.current.recordScore('simon-pattern', nextScore);
          setTimeout(() => {
            if (!simRef.current.isPlaying) return;
            const nextSeq = [...simRef.current.sequence, Math.floor(Math.random() * 4)];
            simRef.current.sequence = nextSeq;
            setSequence(nextSeq);
            playSequence(nextSeq);
          }, 750);
        } else {
          s.userStep = nextStep;
        }
      } else {
        soundManager.playGameOver();
        s.gameOver = true;
        s.isPlaying = false;
        setGameOver(true);
        setIsPlaying(false);
        const finalScore = Math.max(0, (s.sequence.length - 1) * 100);
        cbRef.current.recordScore('simon-pattern', finalScore);
        cbRef.current.addToast({
          type: 'cash_reward',
          title: 'Cosmic Pattern Round Over',
          subtitle: `You reached sequence level ${Math.max(0, s.sequence.length - 1)}!`,
          cash: s.sequence.length > 5 ? 0.35 : 0.15,
          xp: finalScore,
        });
      }
    },
    [playSequence]
  );

  const clickRef = useRef(handleColorClick);
  clickRef.current = handleColorClick;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const stage = createGameStage(container, {
      background: 0x090b16,
      fogColor: 0x090b16,
      fogDensity: 0.015,
      cameraPos: [0, 8.2, 6.2],
      lookAt: [0, 0, 0],
      rimLightColor: 0x38bdf8,
    });
    const burst = new BurstSystem(stage.scene);

    // 3D Synthesizer Console Base Disc
    const baseDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(3.8, 4.1, 0.7, 36),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.35, metalness: 0.65 })
    );
    baseDisc.position.y = -0.35;
    baseDisc.receiveShadow = true;
    stage.scene.add(baseDisc);

    // Central hub
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.15, 0.85, 24),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.8 })
    );
    hub.position.y = 0.08;
    stage.scene.add(hub);

    const pads: THREE.Mesh[] = [];
    const padGeo = new THREE.BoxGeometry(2.35, 0.45, 2.35);

    for (const spec of PAD_SPECS) {
      const mat = new THREE.MeshPhysicalMaterial({
        color: spec.color,
        emissive: spec.color,
        emissiveIntensity: 0.18,
        roughness: 0.2,
        clearcoat: 0.8,
      });
      const pad = new THREE.Mesh(padGeo, mat);
      pad.position.set(spec.x, 0.2, spec.z);
      pad.castShadow = true;
      pad.userData = { id: spec.id, color: spec.color };
      stage.scene.add(pad);
      pads.push(pad);
    }

    const onDown = (e: PointerEvent) => {
      const hits = stage.pick(e.clientX, e.clientY, pads, false);
      if (hits.length === 0) return;
      const mesh = hits[0].object as THREE.Mesh;
      const id = mesh.userData.id as number;
      if (!simRef.current.isShowing && simRef.current.isPlaying) {
        burst.emit([mesh.position.x, 0.5, mesh.position.z], mesh.userData.color as number, 10, 4);
      }
      clickRef.current(id);
    };

    const dom = stage.renderer.domElement;
    dom.addEventListener('pointerdown', onDown);

    stage.setOnFrame((dt) => {
      const active = simRef.current.activeColor;
      for (const pad of pads) {
        const isLit = active === pad.userData.id;
        const targetY = isLit ? 0.08 : 0.22;
        pad.position.y += (targetY - pad.position.y) * Math.min(1, dt * 18);
        const mat = pad.material as THREE.MeshPhysicalMaterial;
        const targetEmissive = isLit ? 1.4 : 0.18;
        mat.emissiveIntensity += (targetEmissive - mat.emissiveIntensity) * Math.min(1, dt * 18);
      }
      burst.update(dt);
    });

    return () => {
      dom.removeEventListener('pointerdown', onDown);
      padGeo.dispose();
      burst.dispose();
      stage.dispose();
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-md mx-auto p-3 select-none">
      <div className="w-full flex items-center justify-between mb-3 bg-neutral-900 border border-neutral-800 p-3 rounded-2xl">
        <div className="text-xs font-bold text-neutral-300">
          Level: <span className="text-emerald-400 font-mono text-base font-black">{sequence.length}</span>
        </div>
        <div className="text-xs text-neutral-400 font-mono">
          High: <span className="text-amber-400 font-bold">{gameStats.highScore}</span>
        </div>
        <div className="text-xs font-bold text-neutral-300 flex items-center gap-1">
          <span>Status:</span>
          <span className={`flex items-center gap-1 ${isShowingSequence ? 'text-amber-400' : 'text-emerald-400'}`}>
            {isShowingSequence ? (
              <>
                <Eye className="w-3.5 h-3.5" /> Watch
              </>
            ) : isPlaying ? (
              <>
                <Hand className="w-3.5 h-3.5" /> Your Turn
              </>
            ) : (
              'Ready'
            )}
          </span>
        </div>
      </div>

      {/* 3D Simon Console Stage */}
      <div className="relative w-full h-[350px] sm:h-[380px] bg-[#090b16] border-2 border-neutral-800 rounded-3xl overflow-hidden shadow-2xl">
        <div ref={containerRef} className="w-full h-full cursor-pointer" />

        {isPlaying && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-neutral-900 border border-neutral-700 text-xs font-mono font-bold text-white">
            Score: {sequence.length * 100}
            {activeColor !== null ? ' · Pulse' : ''}
          </div>
        )}

        {!isPlaying && (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center p-6 text-center z-20">
            <h3 className="text-2xl font-black text-white font-display mb-2">Cosmic Simon 3D</h3>
            {gameOver ? (
              <p className="text-xs text-rose-400 font-bold mb-4">
                Wrong sequence! Level reached: {Math.max(0, sequence.length - 1)}
              </p>
            ) : (
              <p className="text-xs text-neutral-300 max-w-xs mb-5">
                Watch the 3D synth pads illuminate and repeat the exact sequence!
              </p>
            )}
            <button
              onClick={startGame}
              className="px-7 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm rounded-2xl shadow-lg active:scale-95 transition-transform"
            >
              {gameOver ? 'Try Again' : 'Start Console'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
