import * as THREE from 'three';
import { makeTextTexture } from './threeUtils';

export function createChessPiece3D(
  type: 'p' | 'r' | 'n' | 'b' | 'q' | 'k',
  isWhite: boolean
): THREE.Group {
  const group = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({
    color: isWhite ? 0xf5efe6 : 0x1e2430,
    roughness: isWhite ? 0.28 : 0.22,
    metalness: isWhite ? 0.08 : 0.35,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: isWhite ? 0xd4af37 : 0xb45309,
    roughness: 0.25,
    metalness: 0.78,
  });

  // Base pedestal
  const basePts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.38, 0),
    new THREE.Vector2(0.38, 0.07),
    new THREE.Vector2(0.32, 0.14),
    new THREE.Vector2(0.28, 0.2),
  ];

  let bodyPts: THREE.Vector2[];
  if (type === 'p') {
    bodyPts = [
      ...basePts,
      new THREE.Vector2(0.14, 0.48),
      new THREE.Vector2(0.18, 0.54),
      new THREE.Vector2(0.12, 0.58),
      new THREE.Vector2(0, 0.58),
    ];
  } else if (type === 'r') {
    bodyPts = [
      ...basePts,
      new THREE.Vector2(0.22, 0.28),
      new THREE.Vector2(0.19, 0.74),
      new THREE.Vector2(0.27, 0.82),
      new THREE.Vector2(0.27, 0.94),
      new THREE.Vector2(0, 0.94),
    ];
  } else if (type === 'b') {
    bodyPts = [
      ...basePts,
      new THREE.Vector2(0.22, 0.3),
      new THREE.Vector2(0.13, 0.72),
      new THREE.Vector2(0.2, 0.82),
      new THREE.Vector2(0.17, 1.02),
      new THREE.Vector2(0, 1.12),
    ];
  } else if (type === 'q') {
    bodyPts = [
      ...basePts,
      new THREE.Vector2(0.25, 0.3),
      new THREE.Vector2(0.15, 0.84),
      new THREE.Vector2(0.26, 0.96),
      new THREE.Vector2(0.22, 1.12),
      new THREE.Vector2(0, 1.16),
    ];
  } else if (type === 'k') {
    bodyPts = [
      ...basePts,
      new THREE.Vector2(0.26, 0.32),
      new THREE.Vector2(0.16, 0.92),
      new THREE.Vector2(0.26, 1.04),
      new THREE.Vector2(0.21, 1.18),
      new THREE.Vector2(0, 1.22),
    ];
  } else {
    // Knight base
    bodyPts = [
      ...basePts,
      new THREE.Vector2(0.24, 0.3),
      new THREE.Vector2(0.2, 0.42),
      new THREE.Vector2(0, 0.44),
    ];
  }

  const lathe = new THREE.Mesh(new THREE.LatheGeometry(bodyPts, 20), mainMat);
  lathe.castShadow = true;
  lathe.receiveShadow = true;
  group.add(lathe);

  // Decorative collar ring
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 20), trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = type === 'p' ? 0.5 : 0.72;
  group.add(collar);

  // Specific heads/crowns
  if (type === 'p') {
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), mainMat);
    head.position.y = 0.74;
    head.castShadow = true;
    group.add(head);
  } else if (type === 'r') {
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2;
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.1), mainMat);
      merlon.position.set(Math.cos(angle) * 0.2, 1.01, Math.sin(angle) * 0.2);
      merlon.rotation.y = -angle;
      merlon.castShadow = true;
      group.add(merlon);
    }
  } else if (type === 'n') {
    // Sculpted horse neck + snout + ears + mane
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.45, 0.28), mainMat);
    neck.position.set(0, 0.62, -0.02);
    neck.rotation.x = 0.22;
    neck.castShadow = true;
    group.add(neck);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.34), mainMat);
    snout.position.set(0, 0.82, isWhite ? -0.14 : 0.14);
    snout.rotation.x = isWhite ? 0.28 : -0.28;
    snout.castShadow = true;
    group.add(snout);

    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.1), trimMat);
    crest.position.set(0, 0.74, isWhite ? 0.11 : -0.11);
    group.add(crest);

    for (const side of [-0.06, 0.06]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.15, 6), mainMat);
      ear.position.set(side, 0.99, isWhite ? 0.02 : -0.02);
      group.add(ear);
    }
  } else if (type === 'b') {
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), trimMat);
    finial.position.y = 1.18;
    group.add(finial);
    const miterBand = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 8, 18), trimMat);
    miterBand.rotation.x = Math.PI / 2;
    miterBand.position.y = 0.94;
    group.add(miterBand);
  } else if (type === 'q') {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const point = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 8), trimMat);
      point.position.set(Math.cos(a) * 0.19, 1.2, Math.sin(a) * 0.19);
      group.add(point);
    }
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), trimMat);
    orb.position.y = 1.24;
    group.add(orb);
  } else if (type === 'k') {
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.28, 0.07), trimMat);
    vBar.position.y = 1.35;
    vBar.castShadow = true;
    group.add(vBar);
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.07), trimMat);
    hBar.position.y = 1.39;
    hBar.castShadow = true;
    group.add(hBar);
  }

  return group;
}

export function createBird3D(bodyColor = 0xfbbf24, wingColor = 0xf59e0b): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.35, metalness: 0.1 });
  const wingMat = new THREE.MeshStandardMaterial({ color: wingColor, roughness: 0.4, metalness: 0.1 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.2 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 18, 14), bodyMat);
  body.scale.set(1.15, 0.95, 0.95);
  body.castShadow = true;
  g.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), bellyMat);
  belly.position.set(0.06, -0.14, 0);
  g.add(belly);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 8), beakMat);
  beak.rotation.z = -Math.PI / 2;
  beak.position.set(0.56, -0.02, 0);
  g.add(beak);

  for (const z of [-0.22, 0.22]) {
    const eyeWhite = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })
    );
    eyeWhite.position.set(0.3, 0.16, z);
    g.add(eyeWhite);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eyeMat);
    pupil.position.set(0.38, 0.16, z * 1.05);
    g.add(pupil);
  }

  const leftWing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.42), wingMat);
  leftWing.name = 'leftWing';
  leftWing.position.set(-0.05, 0.05, -0.45);
  g.add(leftWing);

  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.42), wingMat);
  rightWing.name = 'rightWing';
  rightWing.position.set(-0.05, 0.05, 0.45);
  g.add(rightWing);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 6), wingMat);
  tail.rotation.z = Math.PI / 2;
  tail.position.set(-0.55, 0.06, 0);
  g.add(tail);

  return g;
}

export function createStarfighter3D(accentColor = 0x38bdf8): THREE.Group {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.65 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.5,
  });
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9,
    roughness: 0.1,
    metalness: 0.2,
    clearcoat: 1,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xf97316,
    emissiveIntensity: 1.4,
  });

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.35, 8), hullMat);
  nose.rotation.x = -Math.PI / 2;
  nose.position.z = -0.35;
  nose.castShadow = true;
  g.add(nose);

  const fuselage = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, 0.85), hullMat);
  fuselage.position.z = 0.25;
  fuselage.castShadow = true;
  g.add(fuselage);

  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), canopyMat);
  canopy.scale.set(0.8, 0.7, 1.5);
  canopy.position.set(0, 0.16, -0.02);
  g.add(canopy);

  const wings = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.07, 0.45), accentMat);
  wings.position.set(0, -0.02, 0.28);
  wings.castShadow = true;
  g.add(wings);

  for (const x of [-0.82, 0.82]) {
    const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.65, 8), hullMat);
    cannon.rotation.x = Math.PI / 2;
    cannon.position.set(x, 0.03, 0.02);
    g.add(cannon);
  }

  for (const x of [-0.16, 0.16]) {
    const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.25, 10), glowMat);
    thruster.rotation.x = Math.PI / 2;
    thruster.position.set(x, 0, 0.72);
    g.add(thruster);
  }

  return g;
}

export function createRunnerAvatar3D(suitColor = 0x3b82f6, boardColor = 0xf59e0b): THREE.Group {
  const g = new THREE.Group();
  const suitMat = new THREE.MeshStandardMaterial({ color: suitColor, roughness: 0.4, metalness: 0.15 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfdba74, roughness: 0.55 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
  const boardMat = new THREE.MeshStandardMaterial({
    color: boardColor,
    emissive: boardColor,
    emissiveIntensity: 0.25,
    roughness: 0.25,
    metalness: 0.55,
  });

  const board = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.09, 1.35), boardMat);
  board.position.y = 0.12;
  board.castShadow = true;
  g.add(board);

  const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
  for (const x of [-0.13, 0.13]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.35, 6, 8), legMat);
    leg.position.set(x, 0.44, 0);
    leg.castShadow = true;
    g.add(leg);
  }

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.35, 6, 10), suitMat);
  torso.position.y = 0.92;
  torso.castShadow = true;
  g.add(torso);

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.18), capMat);
  pack.position.set(0, 0.95, 0.22);
  g.add(pack);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), skinMat);
  head.position.y = 1.42;
  head.castShadow = true;
  g.add(head);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.215, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), capMat);
  cap.position.y = 1.44;
  g.add(cap);

  for (const x of [-0.28, 0.28]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.28, 4, 8), suitMat);
    arm.position.set(x, 0.96, 0);
    arm.rotation.z = x < 0 ? 0.35 : -0.35;
    g.add(arm);
  }

  return g;
}

export function createBuggy3D(bodyColor = 0xe11d48): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.3, metalness: 0.45 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.7 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.8 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 0.9), bodyMat);
  chassis.position.y = 0.45;
  chassis.castShadow = true;
  g.add(chassis);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.26, 0.82), bodyMat);
  hood.position.set(0.45, 0.65, 0);
  hood.rotation.z = -0.15;
  g.add(hood);

  const cage = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.045, 6, 14, Math.PI), frameMat);
  cage.position.set(-0.15, 0.62, 0);
  g.add(cage);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 })
  );
  helmet.position.set(-0.12, 0.84, 0);
  g.add(helmet);

  const wheelPositions: [number, number, number][] = [
    [-0.55, 0.28, -0.52],
    [-0.55, 0.28, 0.52],
    [0.55, 0.28, -0.52],
    [0.55, 0.28, 0.52],
  ];
  wheelPositions.forEach(([wx, wy, wz], idx) => {
    const wheel = new THREE.Group();
    wheel.name = `wheel_${idx}`;
    wheel.position.set(wx, wy, wz);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 16), tireMat);
    tire.rotation.x = Math.PI / 2;
    tire.castShadow = true;
    wheel.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.22, 8), rimMat);
    rim.rotation.x = Math.PI / 2;
    wheel.add(rim);
    g.add(wheel);
  });

  return g;
}

export function createCoin3D(colorHex = 0xfacc15): THREE.Group {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.22,
    roughness: 0.22,
    metalness: 0.85,
  });
  const faceTex = makeTextTexture('$', {
    bg: '#facc15',
    fg: '#78350f',
    border: '#eab308',
    size: 128,
    fontSize: 76,
  });
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.28, metalness: 0.7 });

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.09, 20), [goldMat, faceMat, faceMat]);
  rim.rotation.x = Math.PI / 2;
  rim.castShadow = true;
  g.add(rim);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 8, 20), goldMat);
  innerRing.position.z = 0.048;
  g.add(innerRing);

  return g;
}

export function createKnife3D(isGold = false): THREE.Group {
  const g = new THREE.Group();
  const bladeMat = new THREE.MeshStandardMaterial({
    color: isGold ? 0xfacc15 : 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.9,
  });
  const guardMat = new THREE.MeshStandardMaterial({
    color: isGold ? 0xf59e0b : 0x94a3b8,
    roughness: 0.3,
    metalness: 0.8,
  });
  const gripMat = new THREE.MeshStandardMaterial({
    color: isGold ? 0x7c2d12 : 0x1e293b,
    roughness: 0.7,
  });

  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.45, 4), bladeMat);
  tip.scale.set(1, 1, 0.35);
  tip.position.y = 0.85;
  tip.castShadow = true;
  g.add(tip);

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.65, 0.04), bladeMat);
  blade.position.y = 0.35;
  blade.castShadow = true;
  g.add(blade);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.1), guardMat);
  guard.position.y = 0.01;
  g.add(guard);

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.42, 10), gripMat);
  handle.position.y = -0.22;
  g.add(handle);

  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), guardMat);
  pommel.position.y = -0.45;
  g.add(pommel);

  return g;
}

export function createDart3D(flightColor = 0xef4444): THREE.Group {
  const g = new THREE.Group();
  const tipMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.15 });
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.25 });
  const flightMat = new THREE.MeshStandardMaterial({ color: flightColor, roughness: 0.4, side: THREE.DoubleSide });

  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.28, 8), tipMat);
  tip.rotation.x = -Math.PI / 2;
  tip.position.z = -0.42;
  g.add(tip);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.4, 12), barrelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.z = -0.1;
  g.add(barrel);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 8), tipMat);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = 0.25;
  g.add(shaft);

  const f1 = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.26), flightMat);
  f1.position.z = 0.42;
  f1.rotation.y = Math.PI / 2;
  g.add(f1);
  const f2 = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.26), flightMat);
  f2.position.z = 0.42;
  f2.rotation.x = Math.PI / 2;
  g.add(f2);

  return g;
}

export function createFruit3D(kind: 'watermelon' | 'orange' | 'apple' | 'pineapple' | 'strawberry' | 'bomb'): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'bomb') {
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.8 });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.3, metalness: 0.9 });
    const sparkMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xef4444,
      emissiveIntensity: 1.8,
    });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 14), ironMat);
    sphere.castShadow = true;
    g.add(sphere);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.14, 12), collarMat);
    cap.position.y = 0.48;
    g.add(cap);
    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.28, 8), collarMat);
    fuse.position.set(0.06, 0.65, 0);
    fuse.rotation.z = -0.35;
    g.add(fuse);
    const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), sparkMat);
    spark.position.set(0.12, 0.78, 0);
    g.add(spark);
    return g;
  }

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.45 });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });

  if (kind === 'watermelon') {
    const rindMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.35 });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0x052e16, roughness: 0.4 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 14), rindMat);
    body.scale.set(1.15, 0.95, 0.95);
    g.add(body);
    for (let i = 0; i < 4; i++) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.03, 6, 18), bandMat);
      band.rotation.y = (i * Math.PI) / 4;
      g.add(band);
    }
  } else if (kind === 'orange') {
    const mat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 14), mat);
    g.add(body);
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 6), leafMat);
    leaf.position.set(0.1, 0.5, 0);
    leaf.rotation.z = -0.6;
    g.add(leaf);
  } else if (kind === 'apple') {
    const mat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.25, metalness: 0.08 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 14), mat);
    body.scale.set(1, 0.92, 1);
    g.add(body);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.2, 6), stemMat);
    stem.position.y = 0.48;
    g.add(stem);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.1), leafMat);
    leaf.position.set(0.11, 0.52, 0);
    leaf.rotation.z = 0.4;
    g.add(leaf);
  } else if (kind === 'pineapple') {
    const mat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.5 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.72, 10), mat);
    g.add(body);
    for (let i = 0; i < 5; i++) {
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.38, 5), leafMat);
      const a = (i * Math.PI * 2) / 5;
      crown.position.set(Math.cos(a) * 0.12, 0.5, Math.sin(a) * 0.12);
      crown.rotation.z = -Math.cos(a) * 0.35;
      crown.rotation.x = Math.sin(a) * 0.35;
      g.add(crown);
    }
  } else {
    // strawberry
    const mat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.38 });
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.62, 12), mat);
    body.rotation.x = Math.PI;
    g.add(body);
    const calyx = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.05, 0.08, 6), leafMat);
    calyx.position.y = 0.33;
    g.add(calyx);
  }

  return g;
}

export function createCandy3D(typeIndex: number): THREE.Group {
  const g = new THREE.Group();
  const palette = [0xef4444, 0x3b82f6, 0x22c55e, 0xfacc15, 0xa855f7, 0xf97316];
  const color = palette[typeIndex % palette.length];
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.14,
    roughness: 0.18,
    metalness: 0.12,
    clearcoat: 0.9,
  });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });

  const kind = typeIndex % 6;
  if (kind === 0) {
    // Faceted ruby crystal
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), mat);
    gem.scale.set(1, 1.15, 0.85);
    g.add(gem);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 6, 12), whiteMat);
    g.add(band);
  } else if (kind === 1) {
    // Glazed donut
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.13, 12, 20), mat);
    g.add(ring);
    const icing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.08, 8, 18), whiteMat);
    icing.position.z = 0.07;
    g.add(icing);
  } else if (kind === 2) {
    // Emerald jelly cube
    const cube = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.42), mat);
    g.add(cube);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), whiteMat);
    g.add(core);
  } else if (kind === 3) {
    // Golden star drop
    const starA = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), mat);
    const starB = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), mat);
    starB.rotation.z = Math.PI / 4;
    g.add(starA, starB);
  } else if (kind === 4) {
    // Wrapped purple bonbon
    const center = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), mat);
    g.add(center);
    for (const s of [-1, 1]) {
      const twist = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 6), whiteMat);
      twist.rotation.z = (s * Math.PI) / 2;
      twist.position.x = s * 0.26;
      g.add(twist);
    }
  } else {
    // Orange peppermint disc
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.2, 16), mat);
    disc.rotation.x = Math.PI / 2;
    g.add(disc);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.22), whiteMat);
    g.add(stripe);
  }

  return g;
}
