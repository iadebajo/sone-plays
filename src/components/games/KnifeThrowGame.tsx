import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { RotateCcw, Sword } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { GameSprite } from './GameSprites';
import { createGameStage, makeWoodTexture, BurstSystem } from './three/threeUtils';
import { createKnife3D } from './three/models3D';

export const KnifeThrowGame: React.FC = () => {
  const { recordScore, addToast } = useGame();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [knivesRemaining, setKnivesRemaining] = useState(7);
  const [score, setScore] = useState(0);
  const [stageNum, setStageNum] = useState(1);
  const [gameOver, setGameOver] = useState(false);

  const simRef = useRef({
    playing: false,
    over: false,
    knivesRemaining: 7,
    embeddedAngles: [Math.PI * 0.25, Math.PI] as number[],
    logRot: 0,
    score: 0,
    stage: 1,
    flyingKnife: null as { y: number; active: boolean } | null,
  });

  const sceneActionsRef = useRef<{
    syncEmbedded: () => void;
    launchKnife: () => void;
    shatterLog: () => void;
  }>({ syncEmbedded: () => {}, launchKnife: () => {}, shatterLog: () => {} });

  const cbRef = useRef({ recordScore, addToast });
  cbRef.current = { recordScore, addToast };

  const startGame = useCallback(() => {
    soundManager.playClick();
    simRef.current = {
      playing: true,
      over: false,
      knivesRemaining: 7,
      embeddedAngles: [Math.PI * 0.25, Math.PI],
      logRot: 0,
      score: 0,
      stage: 1,
      flyingKnife: null,
    };
    sceneActionsRef.current.syncEmbedded();
    setIsPlaying(true);
    setGameOver(false);
    setScore(0);
    setStageNum(1);
    setKnivesRemaining(7);
  }, []);

  const throwKnife = useCallback(() => {
    const s = simRef.current;
    if (!s.playing || s.over || s.knivesRemaining <= 0 || s.flyingKnife?.active) return;
    soundManager.playMove();
    sceneActionsRef.current.launchKnife();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        if (!simRef.current.playing && !simRef.current.over) startGame();
        else if (simRef.current.playing && !simRef.current.over) throwKnife();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [startGame, throwKnife]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const stage = createGameStage(container, {
      background: 0x140d08,
      fogColor: 0x140d08,
      fogDensity: 0.018,
      cameraPos: [0, 0.2, 10.5],
      lookAt: [0, -0.3, 0],
      rimLightColor: 0xf59e0b,
    });
    const burst = new BurstSystem(stage.scene);

    // Rotating 3D Wooden Target Log
    const logGroup = new THREE.Group();
    logGroup.position.set(0, 1.3, 0);
    const woodTex = makeWoodTexture('#92400e', '#451a03');
    const barkMat = new THREE.MeshStandardMaterial({ color: 0x5c2d12, roughness: 0.85 });
    const faceMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.65 });

    const logCylinder = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.75, 1.15, 28),
      [barkMat, faceMat, faceMat]
    );
    logCylinder.rotation.x = Math.PI / 2;
    logCylinder.castShadow = true;
    logGroup.add(logCylinder);

    // Concentric wood ring detail on front face
    const ringMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });
    for (const r of [1.2, 0.72]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.04, 6, 28), ringMat);
      ring.position.z = 0.59;
      logGroup.add(ring);
    }

    const embeddedGroup = new THREE.Group();
    logGroup.add(embeddedGroup);
    stage.scene.add(logGroup);

    // Flying & Ready 3D Dagger
    const readyKnife = createKnife3D(false);
    readyKnife.position.set(0, -3.2, 0);
    stage.scene.add(readyKnife);

    const syncEmbedded = () => {
      while (embeddedGroup.children.length > 0) {
        embeddedGroup.remove(embeddedGroup.children[0]);
      }
      for (const ang of simRef.current.embeddedAngles) {
        const k = createKnife3D(false);
        const pivot = new THREE.Group();
        pivot.rotation.z = ang;
        // Point dagger inward from rim toward center
        k.rotation.z = Math.PI;
        k.position.set(0, 2.25, 0);
        pivot.add(k);
        embeddedGroup.add(pivot);
      }
    };
    syncEmbedded();

    const launchKnife = () => {
      simRef.current.flyingKnife = { y: -3.2, active: true };
    };

    const shatterLog = () => {
      burst.emit([0, 1.3, 0], 0xb45309, 26, 7);
    };

    sceneActionsRef.current = { syncEmbedded, launchKnife, shatterLog };

    stage.setOnFrame((dt) => {
      const s = simRef.current;
      if (s.playing && !s.over) {
        const rotSpeed = 1.6 + s.stage * 0.35 + Math.sin(s.logRot * 2) * 0.2;
        s.logRot = (s.logRot + rotSpeed * dt) % (Math.PI * 2);
        logGroup.rotation.z = s.logRot;
      }

      if (s.flyingKnife?.active) {
        s.flyingKnife.y += 28 * dt;
        readyKnife.position.y = s.flyingKnife.y;

        if (s.flyingKnife.y >= -0.95) {
          s.flyingKnife.active = false;
          readyKnife.position.y = -3.2;

          // Bottom of the log corresponds to local angle Math.PI - s.logRot
          const hitAngle = (((Math.PI - s.logRot) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
          const collision = s.embeddedAngles.some((ang) => {
            const diff = Math.abs(ang - hitAngle);
            return Math.min(diff, Math.PI * 2 - diff) < 0.31;
          });

          if (collision) {
            soundManager.playGameOver();
            burst.emit([0, -0.45, 0.3], 0xfacc15, 18, 6.5);
            s.over = true;
            s.playing = false;
            setGameOver(true);
            setIsPlaying(false);
            cbRef.current.recordScore('knife-throw', s.score);
            cbRef.current.addToast({
              type: 'cash_reward',
              title: 'Knife Deflected!',
              subtitle: `You hit an embedded blade! Score: ${s.score}`,
              cash: s.score >= 50 ? 0.35 : 0.15,
              xp: s.score * 5,
            });
          } else {
            burst.emit([0, -0.45, 0.2], 0x92400e, 10, 4);
            s.embeddedAngles.push(hitAngle);
            syncEmbedded();
            s.knivesRemaining -= 1;
            s.score += 10;
            setKnivesRemaining(s.knivesRemaining);
            setScore(s.score);

            if (s.knivesRemaining === 0) {
              soundManager.playLevelUp();
              shatterLog();
              s.stage += 1;
              s.knivesRemaining = 6 + s.stage;
              s.embeddedAngles = [Math.random() * Math.PI * 2];
              syncEmbedded();
              setStageNum(s.stage);
              setKnivesRemaining(s.knivesRemaining);
              cbRef.current.recordScore('knife-throw', s.score + 50);
              cbRef.current.addToast({
                type: 'cash_reward',
                title: `Stage ${s.stage - 1} Cleared!`,
                subtitle: 'Log shattered! Moving to next speed tier.',
                cash: 0.25,
                xp: 100,
              });
            }
          }
        }
      } else {
        readyKnife.position.y = -3.2;
        readyKnife.visible = s.playing && !s.over && s.knivesRemaining > 0;
      }

      burst.update(dt);
    });

    return () => {
      burst.dispose();
      stage.dispose();
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-md mx-auto p-3 select-none">
      <div className="w-full flex items-center justify-between mb-3 bg-neutral-900 border border-neutral-800 p-3 rounded-2xl">
        <div className="text-xs font-bold text-neutral-300">
          Stage: <span className="text-amber-400 font-mono text-base font-black tabular-nums">{stageNum}</span>
        </div>
        <div className="text-xs text-neutral-400 font-mono tabular-nums">
          Knives: <span className="text-emerald-400 font-bold">{knivesRemaining} left</span>
        </div>
        <div className="text-right">
          <span className="text-xs text-neutral-400 block">Score</span>
          <span className="text-base font-black text-amber-400 font-mono tabular-nums">{score}</span>
        </div>
      </div>

      {/* 3D Oak Log Stage */}
      <div
        onClick={throwKnife}
        className="relative w-full h-[360px] sm:h-[390px] bg-[#140d08] border-2 border-amber-900/40 rounded-3xl overflow-hidden shadow-2xl cursor-pointer"
      >
        <div ref={containerRef} className="w-full h-full" />

        {!isPlaying && !gameOver && (
          <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 text-center z-20">
            <div className="flex items-center justify-center gap-3 mb-3">
              <GameSprite token="sword" className="w-14 h-14" />
              <GameSprite token="target" className="w-14 h-14" />
            </div>
            <h3 className="text-xl font-black text-white font-display">Blade Target Hit 3D</h3>
            <p className="text-xs text-neutral-400 mt-1 mb-6 max-w-xs">
              Throw steel 3D daggers into the spinning oak log. Never strike an embedded blade!
            </p>
            <button
              onClick={(e) => {
                e.stopPropagation();
                startGame();
              }}
              className="w-full max-w-xs py-3.5 bg-gradient-to-r from-amber-600 to-rose-600 hover:from-amber-500 hover:to-rose-500 text-white font-black rounded-2xl text-sm shadow-lg active:scale-95 transition-all"
            >
              Start Throwing
            </button>
          </div>
        )}

        {gameOver && (
          <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 text-center z-20">
            <h3 className="text-2xl font-black text-white font-display mb-1">Blade Deflected!</h3>
            <p className="text-sm font-mono font-bold text-amber-400 mb-5">Score: {score}</p>
            <button
              onClick={(e) => {
                e.stopPropagation();
                startGame();
              }}
              className="px-6 py-3 bg-gradient-to-r from-amber-600 to-rose-600 text-white font-bold rounded-xl shadow-lg flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" /> Retry Stage
            </button>
          </div>
        )}
      </div>

      {isPlaying && !gameOver && (
        <button
          onClick={throwKnife}
          className="w-full mt-3 py-3.5 rounded-2xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-black text-sm shadow-xl active:scale-95 transition-all flex items-center justify-center gap-2"
        >
          <Sword className="w-5 h-5" />
          <span>THROW KNIFE ({knivesRemaining})</span>
        </button>
      )}
    </div>
  );
};
