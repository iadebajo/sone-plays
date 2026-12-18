import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { Clock, Hammer } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { MoleSprite } from './GameSprites';
import { createGameStage, BurstSystem } from './three/threeUtils';

function createMoleMesh(golden: boolean): THREE.Group {
  const g = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({
    color: golden ? 0xfacc15 : 0x78350f,
    emissive: golden ? 0xca8a04 : 0x000000,
    emissiveIntensity: golden ? 0.35 : 0,
    roughness: golden ? 0.25 : 0.75,
    metalness: golden ? 0.6 : 0.05,
  });
  const snoutMat = new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.55 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.3 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.5, 6, 12), furMat);
  body.castShadow = true;
  g.add(body);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), snoutMat);
  snout.position.set(0, 0.14, 0.36);
  g.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), noseMat);
  nose.position.set(0, 0.18, 0.56);
  g.add(nose);

  for (const x of [-0.15, 0.15]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eyeMat);
    eye.position.set(x, 0.32, 0.36);
    g.add(eye);
  }

  if (golden) {
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.26, 0.2, 6),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.6, metalness: 0.8 })
    );
    crown.position.y = 0.68;
    g.add(crown);
  }

  return g;
}

export const WhackAMoleGame: React.FC = () => {
  const { stats, recordScore, addToast } = useGame();
  const gameStats = stats['whack-a-mole'] || { highScore: 0, timesPlayed: 0 };

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);

  const simRef = useRef({
    playing: false,
    score: 0,
    timeLeft: 30,
    ended: false,
    activeHole: -1,
    isGolden: false,
    molePopTimer: 0,
    nextPopDelay: 0.2,
    malletSwing: 0,
    malletTargetPos: new THREE.Vector3(0, 1.5, 0),
  });

  const cbRef = useRef({ recordScore, addToast });
  cbRef.current = { recordScore, addToast };

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setTimeLeft((t) => {
        const next = Math.max(0, t - 1);
        simRef.current.timeLeft = next;
        if (next <= 0 && !simRef.current.ended) {
          simRef.current.ended = true;
          simRef.current.playing = false;
          simRef.current.activeHole = -1;
          setIsPlaying(false);
          const finalScore = simRef.current.score;
          soundManager.playLevelUp();
          cbRef.current.recordScore('whack-a-mole', finalScore);
          cbRef.current.addToast({
            type: 'cash_reward',
            title: 'Mole Whack Mania Complete!',
            subtitle: `Final Score: ${finalScore} points!`,
            cash: finalScore >= 500 ? 0.45 : 0.25,
            xp: finalScore,
          });
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isPlaying]);

  const startGame = useCallback(() => {
    soundManager.playClick();
    simRef.current = {
      ...simRef.current,
      playing: true,
      score: 0,
      timeLeft: 30,
      ended: false,
      activeHole: -1,
      isGolden: false,
      molePopTimer: 0,
      nextPopDelay: 0.15,
      malletSwing: 0,
    };
    setScore(0);
    setTimeLeft(30);
    setIsPlaying(true);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const stage = createGameStage(container, {
      background: 0x0e1e12,
      fogColor: 0x0e1e12,
      fogDensity: 0.018,
      cameraPos: [0, 7.6, 7.2],
      lookAt: [0, 0, 0.3],
      rimLightColor: 0xfacc15,
    });
    const burst = new BurstSystem(stage.scene);

    // 3D Meadow Board Base
    const lawn = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 0.6, 8.2),
      new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 })
    );
    lawn.position.y = -0.3;
    lawn.receiveShadow = true;
    stage.scene.add(lawn);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 0.5, 8.6),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 })
    );
    frame.position.y = -0.35;
    stage.scene.add(frame);

    const holesGroup = new THREE.Group();
    stage.scene.add(holesGroup);

    const moleSlots: {
      pos: THREE.Vector3;
      hitBox: THREE.Mesh;
      normalMole: THREE.Group;
      goldMole: THREE.Group;
      height: number;
    }[] = [];

    const rimMat = new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.85 });
    const pitMat = new THREE.MeshStandardMaterial({ color: 0x090604, roughness: 1 });
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const idx = r * 3 + c;
        const x = (c - 1) * 2.4;
        const z = (r - 1) * 2.4;
        const mound = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.16, 10, 20), rimMat);
        mound.rotation.x = Math.PI / 2;
        mound.position.set(x, 0.04, z);
        stage.scene.add(mound);

        const pit = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.1, 18), pitMat);
        pit.position.set(x, 0.01, z);
        stage.scene.add(pit);

        const normalMole = createMoleMesh(false);
        normalMole.position.set(x, -0.8, z);
        normalMole.visible = false;
        stage.scene.add(normalMole);

        const goldMole = createMoleMesh(true);
        goldMole.position.set(x, -0.8, z);
        goldMole.visible = false;
        stage.scene.add(goldMole);

        const hitBox = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.8, 12), hitMat);
        hitBox.position.set(x, 0.6, z);
        hitBox.userData = { holeIdx: idx };
        holesGroup.add(hitBox);

        moleSlots.push({
          pos: new THREE.Vector3(x, 0, z),
          hitBox,
          normalMole,
          goldMole,
          height: -0.8,
        });
      }
    }

    // 3D Composite Wooden Mallet
    const mallet = new THREE.Group();
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.09, 1.8, 10),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.6 })
    );
    handle.rotation.z = Math.PI / 2;
    handle.position.x = 0.85;
    const malletHead = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.9, 14),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.2 })
    );
    mallet.add(handle, malletHead);
    mallet.position.set(3, 1.5, 2);
    mallet.visible = false;
    stage.scene.add(mallet);

    const onDown = (e: PointerEvent) => {
      const s = simRef.current;
      if (!s.playing || s.ended) return;
      const hits = stage.pick(e.clientX, e.clientY, holesGroup.children, false);
      if (hits.length === 0) return;
      const holeIdx = hits[0].object.userData.holeIdx as number;
      const slot = moleSlots[holeIdx];
      s.malletTargetPos.set(slot.pos.x, 0.85, slot.pos.z);
      s.malletSwing = 0.22;

      if (s.activeHole === holeIdx) {
        soundManager.playMove();
        const pts = s.isGolden ? 50 : 20;
        s.score += pts;
        setScore(s.score);
        burst.emit([slot.pos.x, 0.8, slot.pos.z], s.isGolden ? 0xfacc15 : 0xf97316, 16, 5.5);
        s.activeHole = -1;
        s.nextPopDelay = 0.18;
      }
    };

    const dom = stage.renderer.domElement;
    dom.addEventListener('pointerdown', onDown);

    stage.setOnFrame((dt) => {
      const s = simRef.current;

      if (s.playing && !s.ended) {
        if (s.activeHole >= 0) {
          s.molePopTimer -= dt;
          if (s.molePopTimer <= 0) {
            s.activeHole = -1;
            s.nextPopDelay = 0.18 + Math.random() * 0.32;
          }
        } else {
          s.nextPopDelay -= dt;
          if (s.nextPopDelay <= 0) {
            s.activeHole = Math.floor(Math.random() * 9);
            s.isGolden = Math.random() < 0.22;
            s.molePopTimer = Math.max(0.5, 1.05 - (30 - s.timeLeft) * 0.016);
          }
        }
      }

      // Animate all 9 mole heights smoothly
      for (let i = 0; i < 9; i++) {
        const slot = moleSlots[i];
        const isUp = s.activeHole === i;
        const targetH = isUp ? 0.48 : -0.85;
        slot.height += (targetH - slot.height) * Math.min(1, dt * 18);
        slot.normalMole.visible = !s.isGolden && slot.height > -0.7;
        slot.goldMole.visible = s.isGolden && slot.height > -0.7;
        slot.normalMole.position.y = slot.height;
        slot.goldMole.position.y = slot.height;
      }

      if (s.malletSwing > 0) {
        s.malletSwing -= dt;
        mallet.visible = true;
        mallet.position.copy(s.malletTargetPos);
        mallet.rotation.z = Math.sin((s.malletSwing / 0.22) * Math.PI) * -0.9;
      } else {
        mallet.visible = false;
      }

      burst.update(dt);
    });

    return () => {
      dom.removeEventListener('pointerdown', onDown);
      burst.dispose();
      stage.dispose();
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-md mx-auto p-3 select-none">
      <div className="w-full flex items-center justify-between mb-3 bg-neutral-900 border border-neutral-800 p-3 rounded-2xl">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-amber-400" />
          <span className="text-sm font-bold text-white font-mono tabular-nums">{timeLeft}s</span>
        </div>
        <div className="text-xs font-bold text-neutral-400">
          High Score: <span className="text-amber-400 font-mono tabular-nums font-bold">{gameStats.highScore}</span>
        </div>
        <div className="text-right">
          <span className="text-xs text-neutral-400 block">Score</span>
          <span className="text-base font-black text-amber-400 font-mono tabular-nums">{score}</span>
        </div>
      </div>

      {/* 3D Burrow Lawn Stage */}
      <div className="relative w-full h-[360px] sm:h-[390px] bg-[#0e1e12] border-2 border-amber-900/50 rounded-3xl overflow-hidden shadow-2xl">
        <div ref={containerRef} className="w-full h-full cursor-pointer" />

        {!isPlaying && (
          <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 text-center z-20">
            <div className="flex items-center justify-center gap-3 mb-3">
              <MoleSprite golden className="w-16 h-16" />
              <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
                <Hammer className="w-6 h-6 text-amber-400" />
              </div>
            </div>
            <h3 className="text-xl font-black text-white font-display">Whack-a-Mole 3D Rush</h3>
            <p className="text-xs text-neutral-400 mt-1 mb-6 max-w-xs">
              Click 3D moles as they emerge from their burrows! Crowned golden boss moles grant +50 pts.
            </p>
            <button
              onClick={startGame}
              className="w-full max-w-xs py-3.5 bg-gradient-to-r from-amber-600 to-yellow-500 hover:from-amber-500 hover:to-yellow-400 text-neutral-950 font-black rounded-2xl text-sm shadow-lg active:scale-95 transition-all"
            >
              Start Whacking (30s)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
