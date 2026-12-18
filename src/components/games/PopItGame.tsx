import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { RotateCcw } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { createGameStage, BurstSystem } from './three/threeUtils';

const ROW_HEX = [0xf43f5e, 0xf97316, 0xfbbf24, 0x10b981, 0x06b6d4, 0xa855f7];

export const PopItGame: React.FC = () => {
  const { recordScore, addToast } = useGame();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [bubbles, setBubbles] = useState<boolean[]>(Array(36).fill(false));
  const [popCount, setPopCount] = useState(0);

  const bubblesRef = useRef<boolean[]>(Array(36).fill(false));
  const popCountRef = useRef(0);
  const cbRef = useRef({ recordScore, addToast });
  cbRef.current = { recordScore, addToast };

  const resetAll = useCallback(() => {
    soundManager.playClick();
    const fresh = Array(36).fill(false);
    bubblesRef.current = fresh;
    setBubbles(fresh);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const stage = createGameStage(container, {
      background: 0x0f121d,
      fogColor: 0x0f121d,
      fogDensity: 0.015,
      cameraPos: [0, 8.8, 6.2],
      lookAt: [0, 0, 0],
      orbitControls: true,
      orbitMinDistance: 7,
      orbitMaxDistance: 16,
      orbitMaxPolarAngle: Math.PI * 0.45,
      rimLightColor: 0xec4899,
    });
    const burst = new BurstSystem(stage.scene);

    // 3D Silicone Pop-It Frame
    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(7.6, 0.55, 7.6),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.25 })
    );
    tray.position.y = -0.25;
    tray.receiveShadow = true;
    tray.castShadow = true;
    stage.scene.add(tray);

    const domesGroup = new THREE.Group();
    stage.scene.add(domesGroup);

    const domeGeo = new THREE.SphereGeometry(0.45, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const rimGeo = new THREE.TorusGeometry(0.47, 0.05, 8, 22);
    const domeMeshes: THREE.Mesh[] = [];

    for (let r = 0; r < 6; r++) {
      const color = ROW_HEX[r];
      const mat = new THREE.MeshPhysicalMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.12,
        roughness: 0.35,
        clearcoat: 0.4,
        side: THREE.DoubleSide,
      });
      const ringMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });

      for (let c = 0; c < 6; c++) {
        const idx = r * 6 + c;
        const x = (c - 2.5) * 1.12;
        const z = (r - 2.5) * 1.12;

        const rim = new THREE.Mesh(rimGeo, ringMat);
        rim.rotation.x = Math.PI / 2;
        rim.position.set(x, 0.04, z);
        stage.scene.add(rim);

        const dome = new THREE.Mesh(domeGeo, mat.clone());
        dome.position.set(x, 0.04, z);
        dome.castShadow = true;
        dome.userData = { idx, color };
        domesGroup.add(dome);
        domeMeshes.push(dome);
      }
    }

    let pointerDownPos = { x: 0, y: 0 };
    const onDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 8) return;
      const hits = stage.pick(e.clientX, e.clientY, domeMeshes, false);
      if (hits.length === 0) return;

      const mesh = hits[0].object as THREE.Mesh;
      const idx = mesh.userData.idx as number;
      const color = mesh.userData.color as number;

      soundManager.playClick();
      const next = [...bubblesRef.current];
      next[idx] = !next[idx];
      bubblesRef.current = next;
      setBubbles(next);

      popCountRef.current += 1;
      setPopCount(popCountRef.current);
      burst.emit([mesh.position.x, 0.3, mesh.position.z], color, 10, 4);

      if (next.every(Boolean)) {
        soundManager.playCashChime();
        cbRef.current.recordScore('bubble-popit', popCountRef.current + 100);
        cbRef.current.addToast({
          type: 'cash_reward',
          title: 'Full Board Popped!',
          subtitle: 'Popped all 36 bubbles! Cash bounty credited.',
          cash: 0.25,
          xp: 120,
        });
      }
    };

    const dom = stage.renderer.domElement;
    dom.addEventListener('pointerdown', onDown);
    dom.addEventListener('pointerup', onUp);

    stage.setOnFrame((dt) => {
      for (let i = 0; i < domeMeshes.length; i++) {
        const m = domeMeshes[i];
        const isPopped = bubblesRef.current[i];
        const targetScaleY = isPopped ? -0.65 : 1.0;
        m.scale.y += (targetScaleY - m.scale.y) * Math.min(1, dt * 18);
        const mat = m.material as THREE.MeshPhysicalMaterial;
        mat.emissiveIntensity = isPopped ? 0.02 : 0.16;
      }
      burst.update(dt);
    });

    return () => {
      dom.removeEventListener('pointerdown', onDown);
      dom.removeEventListener('pointerup', onUp);
      domeGeo.dispose();
      rimGeo.dispose();
      burst.dispose();
      stage.dispose();
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-md mx-auto p-3 select-none">
      <div className="w-full flex items-center justify-between mb-3 bg-neutral-900 border border-neutral-800 p-3 rounded-2xl">
        <div className="text-xs font-bold text-neutral-300">
          Total Pops: <span className="text-pink-400 font-mono text-base font-black">{popCount}</span>
        </div>
        <div className="text-xs text-neutral-400 font-mono">
          Popped: {bubbles.filter(Boolean).length}/36
        </div>
        <button
          onClick={resetAll}
          className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300"
          title="Reset pops"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 3D Pop-It Tactile Stage */}
      <div className="relative w-full h-[360px] sm:h-[380px] bg-[#0f121d] border-2 border-neutral-800 rounded-3xl overflow-hidden shadow-2xl">
        <div ref={containerRef} className="w-full h-full cursor-pointer" />
      </div>

      <p className="text-xs text-neutral-400 mt-3 text-center">
        Click any 3D silicone dome to pop it inward (drag to orbit). Fill all 36 to earn cash rewards!
      </p>
    </div>
  );
};
