import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { Clock, X, Sword, AlertTriangle } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { FruitSprite, FruitType } from './GameSprites';
import { createGameStage, makeWoodTexture, BurstSystem } from './three/threeUtils';
import { createFruit3D } from './three/models3D';

type FruitKind = 'watermelon' | 'orange' | 'apple' | 'pineapple' | 'strawberry' | 'bomb';

interface FlyingFruit3D {
  id: number;
  kind: FruitKind;
  points: number;
  isBomb: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rotSpeed: THREE.Vector3;
  sliced: boolean;
  group: THREE.Group;
}

const SAFE_KINDS: Exclude<FruitKind, 'bomb'>[] = ['watermelon', 'orange', 'apple', 'pineapple', 'strawberry'];

export const FruitSliceGame: React.FC = () => {
  const { recordScore, addToast } = useGame();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [strikes, setStrikes] = useState(0);

  const simRef = useRef({
    playing: false,
    score: 0,
    strikes: 0,
    ended: false,
    spawnTimer: 0,
    fruits: [] as FlyingFruit3D[],
    dragging: false,
    slashPts: [] as THREE.Vector3[],
  });

  const sceneActionsRef = useRef<{ clearFruits: () => void }>({ clearFruits: () => {} });

  const finishRound = useCallback(
    (finalScore: number) => {
      if (simRef.current.ended) return;
      simRef.current.ended = true;
      simRef.current.playing = false;
      setIsPlaying(false);
      soundManager.playLevelUp();
      recordScore('fruit-ninja', finalScore);
      addToast({
        type: 'cash_reward',
        title: 'Fruit Dojo Round Complete!',
        subtitle: `Juicy Score: ${finalScore} points!`,
        cash: finalScore >= 400 ? 0.45 : 0.2,
        xp: finalScore,
      });
    },
    [addToast, recordScore]
  );

  const cbRef = useRef({ finishRound });
  cbRef.current = { finishRound };

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          cbRef.current.finishRound(simRef.current.score);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isPlaying]);

  const startGame = useCallback(() => {
    soundManager.playClick();
    sceneActionsRef.current.clearFruits();
    simRef.current.ended = false;
    simRef.current.score = 0;
    simRef.current.strikes = 0;
    simRef.current.spawnTimer = 0.2;
    simRef.current.playing = true;
    setIsPlaying(true);
    setScore(0);
    setTimeLeft(30);
    setStrikes(0);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const stage = createGameStage(container, {
      background: 0x1a1410,
      fogColor: 0x1a1410,
      fogDensity: 0.018,
      cameraPos: [0, 0.5, 11.5],
      lookAt: [0, 0, 0],
      rimLightColor: 0xf59e0b,
    });
    const burst = new BurstSystem(stage.scene);

    // 3D Dojo Bamboo Plank Backdrop Wall
    const woodTex = makeWoodTexture('#3f2918', '#23150b');
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(22, 14, 0.6),
      new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85 })
    );
    wall.position.set(0, 0, -2.5);
    wall.receiveShadow = true;
    stage.scene.add(wall);

    const fruitGroup = new THREE.Group();
    stage.scene.add(fruitGroup);

    // 3D Glowing Slash Ribbon
    const trailMax = 10;
    const trailGeo = new THREE.BufferGeometry();
    const trailPositions = new Float32Array(trailMax * 3);
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    const trailLine = new THREE.Line(
      trailGeo,
      new THREE.LineBasicMaterial({ color: 0x38bdf8, linewidth: 2 })
    );
    stage.scene.add(trailLine);

    const clearFruits = () => {
      for (const f of simRef.current.fruits) fruitGroup.remove(f.group);
      simRef.current.fruits = [];
    };
    sceneActionsRef.current = { clearFruits };

    let nextId = 1;
    const spawnFruit = () => {
      const isBomb = Math.random() < 0.17;
      const kind: FruitKind = isBomb
        ? 'bomb'
        : SAFE_KINDS[Math.floor(Math.random() * SAFE_KINDS.length)];
      const group = createFruit3D(kind);
      const startX = (Math.random() - 0.5) * 6.5;
      const pos = new THREE.Vector3(startX, -4.4, (Math.random() - 0.5) * 0.8);
      group.position.copy(pos);
      fruitGroup.add(group);
      simRef.current.fruits.push({
        id: nextId++,
        kind,
        points: isBomb ? -50 : kind === 'watermelon' ? 30 : 20,
        isBomb,
        pos,
        vel: new THREE.Vector3(-startX * 0.5 + (Math.random() - 0.5) * 2.4, 9.2 + Math.random() * 2.4, 0),
        rotSpeed: new THREE.Vector3((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5),
        sliced: false,
        group,
      });
    };

    const zPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const pt = new THREE.Vector3();

    const checkSliceAt = (clientX: number, clientY: number) => {
      if (!simRef.current.playing || simRef.current.ended) return;
      stage.raycaster.setFromCamera(stage.getPointerNdc(clientX, clientY), stage.camera);
      if (stage.raycaster.ray.intersectPlane(zPlane, pt)) {
        simRef.current.slashPts.push(pt.clone());
        if (simRef.current.slashPts.length > trailMax) simRef.current.slashPts.shift();
      }

      const hits = stage.pick(clientX, clientY, fruitGroup.children, true);
      if (hits.length > 0) {
        let hitObj: THREE.Object3D | null = hits[0].object;
        while (hitObj && hitObj.parent !== fruitGroup) {
          hitObj = hitObj.parent;
        }
        if (!hitObj) return;
        const target = simRef.current.fruits.find((f) => f.group === hitObj && !f.sliced);
        if (!target) return;

        target.sliced = true;
        if (target.isBomb) {
          soundManager.playGameOver();
          burst.emit(target.pos, 0xef4444, 24, 7.5);
          fruitGroup.remove(target.group);
          simRef.current.score = Math.max(0, simRef.current.score - 50);
          simRef.current.strikes += 1;
          setScore(simRef.current.score);
          setStrikes(simRef.current.strikes);
          if (simRef.current.strikes >= 3) {
            cbRef.current.finishRound(simRef.current.score);
          }
        } else {
          soundManager.playMove();
          const burstColor =
            target.kind === 'watermelon'
              ? 0xef4444
              : target.kind === 'orange'
              ? 0xf97316
              : target.kind === 'pineapple'
              ? 0xfacc15
              : 0xf43f5e;
          burst.emit(target.pos, burstColor, 18, 6);
          fruitGroup.remove(target.group);
          simRef.current.score += target.points;
          setScore(simRef.current.score);
        }
      }
    };

    const dom = stage.renderer.domElement;
    const onDown = (e: PointerEvent) => {
      simRef.current.dragging = true;
      simRef.current.slashPts = [];
      checkSliceAt(e.clientX, e.clientY);
    };
    const onMove = (e: PointerEvent) => {
      if (simRef.current.dragging || e.buttons === 1) {
        checkSliceAt(e.clientX, e.clientY);
      }
    };
    const onUp = () => {
      simRef.current.dragging = false;
      simRef.current.slashPts = [];
    };

    dom.addEventListener('pointerdown', onDown);
    dom.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    stage.setOnFrame((dt) => {
      const s = simRef.current;

      if (s.playing && !s.ended) {
        s.spawnTimer -= dt;
        if (s.spawnTimer <= 0) {
          s.spawnTimer = 0.72;
          spawnFruit();
        }
      }

      for (let i = s.fruits.length - 1; i >= 0; i--) {
        const f = s.fruits[i];
        f.vel.y -= 13.5 * dt;
        f.pos.addScaledVector(f.vel, dt);
        f.group.position.copy(f.pos);
        f.group.rotation.x += f.rotSpeed.x * dt;
        f.group.rotation.y += f.rotSpeed.y * dt;
        f.group.rotation.z += f.rotSpeed.z * dt;

        if (f.pos.y < -5.8 || f.sliced) {
          fruitGroup.remove(f.group);
          s.fruits.splice(i, 1);
        }
      }

      // Update 3D blade slash line
      if (s.slashPts.length > 1) {
        trailLine.visible = true;
        const arr = trailPositions;
        for (let i = 0; i < trailMax; i++) {
          const p = s.slashPts[Math.min(i, s.slashPts.length - 1)];
          arr[i * 3] = p.x;
          arr[i * 3 + 1] = p.y;
          arr[i * 3 + 2] = 0.6;
        }
        trailGeo.attributes.position.needsUpdate = true;
      } else {
        trailLine.visible = false;
      }

      burst.update(dt);
    });

    return () => {
      dom.removeEventListener('pointerdown', onDown);
      dom.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      trailGeo.dispose();
      burst.dispose();
      stage.dispose();
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-lg mx-auto p-3 select-none">
      <div className="w-full flex items-center justify-between mb-3 bg-neutral-900 border border-neutral-800 p-3 rounded-2xl">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-amber-400" />
          <span className="text-sm font-bold text-white font-mono tabular-nums">{timeLeft}s</span>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-rose-400">
          <span>Strikes:</span>
          {Array.from({ length: 3 }).map((_, i) => (
            <span
              key={i}
              className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                i < strikes ? 'bg-rose-500/20 border-rose-500 text-rose-400' : 'bg-neutral-800 border-neutral-700 text-neutral-600'
              }`}
            >
              <X className="w-3.5 h-3.5" />
            </span>
          ))}
        </div>

        <div className="text-right">
          <span className="text-xs text-neutral-400 block">Score</span>
          <span className="text-base font-black text-emerald-400 font-mono tabular-nums">{score}</span>
        </div>
      </div>

      <div className="relative w-full h-[360px] sm:h-[400px] bg-[#1a1410] border-2 border-amber-900/50 rounded-3xl overflow-hidden shadow-2xl">
        <div ref={containerRef} className="w-full h-full cursor-crosshair" />

        {!isPlaying && (
          <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 text-center z-20">
            <div className="flex items-center justify-center gap-3 mb-3">
              <FruitSprite type="watermelon" sliced className="w-14 h-14" />
              <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center">
                <Sword className="w-6 h-6 text-rose-400" />
              </div>
            </div>
            <h3 className="text-xl font-black text-white font-display">Fruit Blade Ninja 3D</h3>
            <p className="text-xs text-neutral-400 mt-1 mb-4 max-w-xs">
              Swipe across tumbling 3D fruits to slice them in mid-air. Avoid slicing iron bombs!
            </p>
            <div className="flex items-center justify-center gap-2 text-xs text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2 mb-5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>3 bomb hits ends the round early.</span>
            </div>
            <button
              onClick={startGame}
              className="w-full max-w-xs py-3.5 bg-gradient-to-r from-rose-600 via-amber-500 to-emerald-500 hover:opacity-90 text-white font-black rounded-2xl text-sm shadow-lg active:scale-95 transition-all"
            >
              Enter 3D Dojo (30s Round)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
