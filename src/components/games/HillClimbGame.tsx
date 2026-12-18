import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { Play, Fuel, ArrowRight, ArrowLeft } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/audio';
import { GameArtworkIcon, GameSprite } from './GameSprites';
import { createGameStage, BurstSystem } from './three/threeUtils';
import { createBuggy3D, createCoin3D } from './three/models3D';

function getGroundY3D(x: number): number {
  return Math.sin(x * 0.28) * 1.45 + Math.cos(x * 0.62) * 0.72 + Math.sin(x * 0.11) * 1.25;
}

export const HillClimbGame: React.FC = () => {
  const { recordScore, addToast } = useGame();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [distance, setDistance] = useState(0);
  const [coins, setCoins] = useState(0);
  const [fuel, setFuel] = useState(100);
  const [gasPressed, setGasPressed] = useState(false);
  const [brakePressed, setBrakePressed] = useState(false);

  const gasRef = useRef(false);
  const brakeRef = useRef(false);
  gasRef.current = gasPressed;
  brakeRef.current = brakePressed;

  const simRef = useRef({
    playing: false,
    over: false,
    carX: 0,
    carY: 2,
    carVx: 0,
    carVy: 0,
    carAngle: 0,
    carAngVel: 0,
    dist: 0,
    fuel: 100,
    coins: 0,
    fuelPickups: [] as { x: number; collected: boolean; mesh: THREE.Group }[],
    coinPickups: [] as { x: number; collected: boolean; mesh: THREE.Group }[],
  });

  const sceneActionsRef = useRef<{ resetRace: () => void }>({ resetRace: () => {} });

  const handleCrash = useCallback(
    (reason: string) => {
      if (simRef.current.over) return;
      simRef.current.over = true;
      simRef.current.playing = false;
      setIsPlaying(false);
      setGameOver(true);
      soundManager.playGameOver();

      const d = simRef.current.dist;
      const c = simRef.current.coins;
      const finalScore = d * 2 + c * 25;
      recordScore('hill-climb', finalScore);
      addToast({
        type: 'cash_reward',
        title: 'Hill Climb Stunt Ended',
        subtitle: `${reason} Distance: ${d}m · Coins: ${c}`,
        cash: d >= 150 ? 0.5 : 0.25,
        coins: c * 5,
      });
    },
    [addToast, recordScore]
  );

  const cbRef = useRef({ handleCrash });
  cbRef.current = { handleCrash };

  const startGame = useCallback(() => {
    soundManager.playClick();
    sceneActionsRef.current.resetRace();
    setDistance(0);
    setCoins(0);
    setFuel(100);
    setGameOver(false);
    setIsPlaying(true);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!simRef.current.playing) {
        if (e.code === 'Space' || e.key === 'Enter') startGame();
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') setGasPressed(true);
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') setBrakePressed(true);
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') setGasPressed(false);
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') setBrakePressed(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [startGame]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const stage = createGameStage(container, {
      background: 0x0f172a,
      fogColor: 0x0f172a,
      fogDensity: 0.015,
      cameraPos: [2, 3.2, 11.5],
      lookAt: [2, 0.8, 0],
      rimLightColor: 0xf97316,
    });
    const burst = new BurstSystem(stage.scene);

    // 3D Extruded Terrain Mesh along X = -12 to 420
    const shape = new THREE.Shape();
    shape.moveTo(-12, -12);
    for (let x = -12; x <= 420; x += 0.8) {
      shape.lineTo(x, getGroundY3D(x));
    }
    shape.lineTo(420, -12);
    shape.closePath();

    const terrainGeo = new THREE.ExtrudeGeometry(shape, { depth: 3.4, bevelEnabled: false });
    terrainGeo.translate(0, 0, -1.7);
    const terrain = new THREE.Mesh(
      terrainGeo,
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85, metalness: 0.05 })
    );
    terrain.receiveShadow = true;
    stage.scene.add(terrain);

    // Track road ribbon on top surface
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
    for (let x = 0; x <= 400; x += 12) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.4, 0.2), postMat);
      m.position.set(x, getGroundY3D(x) + 0.5, -1.5);
      stage.scene.add(m);
    }
    const baseDirt = new THREE.Mesh(new THREE.BoxGeometry(440, 2, 3.5), roadMat);
    baseDirt.position.set(204, -10.5, 0);
    stage.scene.add(baseDirt);

    const buggy = createBuggy3D(0xdc2626);
    buggy.scale.setScalar(0.95);
    stage.scene.add(buggy);

    const pickupGroup = new THREE.Group();
    stage.scene.add(pickupGroup);

    const createFuelCan3D = (): THREE.Group => {
      const g = new THREE.Group();
      const can = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.65, 0.35),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.4, roughness: 0.3 })
      );
      can.castShadow = true;
      const handle = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.12, 0.12),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
      );
      handle.position.y = 0.38;
      g.add(can, handle);
      return g;
    };

    const resetRace = () => {
      const s = simRef.current;
      for (const f of s.fuelPickups) pickupGroup.remove(f.mesh);
      for (const c of s.coinPickups) pickupGroup.remove(c.mesh);
      s.fuelPickups = [];
      s.coinPickups = [];

      for (const fx of [24, 58, 95, 138, 185, 235, 290, 350]) {
        const mesh = createFuelCan3D();
        mesh.position.set(fx, getGroundY3D(fx) + 0.65, 0);
        pickupGroup.add(mesh);
        s.fuelPickups.push({ x: fx, collected: false, mesh });
      }
      for (let cx = 10; cx < 390; cx += 9) {
        const mesh = createCoin3D(0xfacc15);
        mesh.position.set(cx, getGroundY3D(cx) + 0.85, 0);
        pickupGroup.add(mesh);
        s.coinPickups.push({ x: cx, collected: false, mesh });
      }

      s.playing = true;
      s.over = false;
      s.carX = 0;
      s.carY = getGroundY3D(0) + 0.6;
      s.carVx = 0;
      s.carVy = 0;
      s.carAngle = 0;
      s.carAngVel = 0;
      s.dist = 0;
      s.fuel = 100;
      s.coins = 0;
    };
    resetRace();
    simRef.current.playing = false;
    sceneActionsRef.current = { resetRace };

    stage.setOnFrame((dt, elapsed) => {
      const s = simRef.current;

      if (s.playing && !s.over) {
        if (gasRef.current && s.fuel > 0) {
          s.carVx += 14 * dt;
          s.carAngVel += 2.2 * dt;
          s.fuel -= 9.5 * dt;
        } else if (brakeRef.current) {
          s.carVx -= 12 * dt;
          s.carAngVel -= 2.6 * dt;
        } else {
          s.carVx *= Math.pow(0.85, dt * 6);
        }

        s.carVx = Math.max(-8, Math.min(18, s.carVx));
        s.carVy -= 19 * dt;
        s.carX += s.carVx * dt;
        s.carY += s.carVy * dt;
        s.carAngle += s.carAngVel * dt;
        s.carAngVel *= Math.pow(0.85, dt * 8);

        const groundY = getGroundY3D(s.carX);
        const slope = (getGroundY3D(s.carX + 0.6) - getGroundY3D(s.carX - 0.6)) / 1.2;

        if (s.carY <= groundY + 0.15) {
          s.carY = groundY + 0.15;
          s.carVy = 0;
          const targetAngle = Math.atan(slope);
          s.carAngle += (targetAngle - s.carAngle) * Math.min(1, dt * 10);

          if (Math.abs(s.carAngle) > 1.75) {
            burst.emit([s.carX, s.carY + 0.5, 0], 0xef4444, 22, 6);
            cbRef.current.handleCrash('Flipped over! Driver knocked out!');
            return;
          }
        }

        if (s.fuel <= 0 && Math.abs(s.carVx) < 0.3) {
          cbRef.current.handleCrash('Out of fuel in the mountains!');
          return;
        }

        const nextDist = Math.max(s.dist, Math.floor(s.carX * 2.5));
        if (nextDist !== s.dist) {
          s.dist = nextDist;
          setDistance(nextDist);
        }
        setFuel(Math.max(0, Math.floor(s.fuel)));

        // Pickups
        for (const f of s.fuelPickups) {
          if (!f.collected) {
            f.mesh.rotation.y = elapsed * 2;
            if (Math.abs(s.carX - f.x) < 1.3 && Math.abs(s.carY - f.mesh.position.y) < 1.5) {
              f.collected = true;
              pickupGroup.remove(f.mesh);
              burst.emit([f.x, f.mesh.position.y, 0], 0xef4444, 14, 5);
              soundManager.playCashChime();
              s.fuel = Math.min(100, s.fuel + 45);
            }
          }
        }
        for (const c of s.coinPickups) {
          if (!c.collected) {
            c.mesh.rotation.y = elapsed * 4;
            if (Math.abs(s.carX - c.x) < 1.2 && Math.abs(s.carY - c.mesh.position.y) < 1.4) {
              c.collected = true;
              pickupGroup.remove(c.mesh);
              burst.emit([c.x, c.mesh.position.y, 0], 0xfacc15, 10, 4);
              soundManager.playMove();
              s.coins += 1;
              setCoins(s.coins);
            }
          }
        }

        // Rotate buggy wheels
        for (let w = 0; w < 4; w++) {
          const wheel = buggy.getObjectByName(`wheel_${w}`);
          if (wheel) wheel.rotation.z -= s.carVx * dt * 2.5;
        }
      }

      buggy.position.set(s.carX, s.carY, 0);
      buggy.rotation.z = s.carAngle;

      stage.camera.position.set(s.carX + 3.2, s.carY + 2.8, 11.2);
      stage.camera.lookAt(s.carX + 2.2, s.carY + 0.5, 0);

      burst.update(dt);
    });

    return () => {
      burst.dispose();
      stage.dispose();
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-lg mx-auto p-2 sm:p-3 select-none">
      <div className="w-full flex items-center justify-between mb-3 bg-neutral-900 border border-neutral-800 p-3 rounded-2xl">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-red-500/15 border border-red-500/30 p-1 flex items-center justify-center">
            <GameArtworkIcon gameId="hill-climb" className="w-full h-full" />
          </div>
          <div>
            <span className="text-[10px] text-neutral-400 font-bold uppercase block leading-tight">Distance</span>
            <span className="text-base font-black text-amber-400 font-mono tabular-nums">{distance}m</span>
          </div>
        </div>

        <div className="flex flex-col items-center w-28">
          <div className="flex items-center justify-between w-full text-[10px] font-bold text-neutral-400">
            <span className="flex items-center gap-1">
              <Fuel className="w-3 h-3 text-red-400" /> Gas
            </span>
            <span className="font-mono text-white">{fuel}%</span>
          </div>
          <div className="w-full bg-neutral-800 h-2 rounded-full overflow-hidden mt-0.5 border border-neutral-700">
            <div
              className={`h-full transition-all duration-150 ${fuel < 25 ? 'bg-red-500' : 'bg-emerald-500'}`}
              style={{ width: `${fuel}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-xl">
          <GameSprite token="coin" className="w-4 h-4" />
          <span className="text-xs font-black text-amber-300 font-mono tabular-nums">{coins}</span>
        </div>
      </div>

      {/* 3D Terrain Racing Viewport */}
      <div className="relative w-full h-[350px] sm:h-[380px] rounded-3xl border-2 border-neutral-700 overflow-hidden shadow-2xl bg-[#0f172a]">
        <div ref={containerRef} className="w-full h-full" />

        {(!isPlaying || gameOver) && (
          <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 text-center z-20">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-red-600 to-amber-500 flex items-center justify-center shadow-xl mb-3 p-2.5">
              <GameArtworkIcon gameId="hill-climb" className="w-full h-full" />
            </div>
            <h2 className="text-2xl font-black text-white font-display">Hill Climb 3D Racer</h2>
            <span className="text-xs text-red-300 font-semibold mb-2">3D Off-Road Physics Stunts</span>
            <p className="text-xs text-neutral-300 max-w-xs mb-4">
              Drive your 3D off-road buggy over undulating hills! Grab gas cans and gold coins without flipping.
            </p>
            {gameOver && (
              <div className="bg-neutral-900 border border-neutral-800 p-3 rounded-xl mb-4 w-full max-w-xs">
                <span className="text-xs text-neutral-400 block">Record Distance</span>
                <span className="text-2xl font-black text-amber-400 font-mono">{distance}m</span>
              </div>
            )}
            <button
              onClick={startGame}
              className="px-8 py-3 bg-gradient-to-r from-red-600 to-amber-500 hover:from-red-500 hover:to-amber-400 active:scale-95 text-white font-black text-sm rounded-2xl shadow-xl flex items-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              {gameOver ? 'Race Again' : 'Start Engine'}
            </button>
          </div>
        )}
      </div>

      <div className="w-full mt-3 grid grid-cols-2 gap-3">
        <button
          onMouseDown={() => setBrakePressed(true)}
          onMouseUp={() => setBrakePressed(false)}
          onMouseLeave={() => setBrakePressed(false)}
          onTouchStart={() => setBrakePressed(true)}
          onTouchEnd={() => setBrakePressed(false)}
          className={`py-3.5 rounded-2xl border-2 font-black text-xs flex items-center justify-center gap-2 transition-all ${
            brakePressed
              ? 'bg-red-600 text-white border-red-400 scale-95'
              : 'bg-neutral-900 text-red-400 border-neutral-700 hover:bg-neutral-800'
          }`}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>BRAKE / TILT (A)</span>
        </button>

        <button
          onMouseDown={() => setGasPressed(true)}
          onMouseUp={() => setGasPressed(false)}
          onMouseLeave={() => setGasPressed(false)}
          onTouchStart={() => setGasPressed(true)}
          onTouchEnd={() => setGasPressed(false)}
          className={`py-3.5 rounded-2xl border-2 font-black text-xs flex items-center justify-center gap-2 transition-all ${
            gasPressed
              ? 'bg-emerald-600 text-white border-emerald-400 scale-95'
              : 'bg-neutral-900 text-emerald-400 border-neutral-700 hover:bg-neutral-800'
          }`}
        >
          <span>GAS / TILT UP (D)</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
