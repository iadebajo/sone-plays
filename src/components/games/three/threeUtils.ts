import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function isSoftwareGl(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    if (debugInfo) {
      const vendor = String(gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) || '');
      const rendererStr = String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '');
      const combined = `${vendor} ${rendererStr}`.toLowerCase();
      if (
        combined.includes('swiftshader') ||
        combined.includes('llvmpipe') ||
        combined.includes('softpipe') ||
        combined.includes('software') ||
        combined.includes('virtualbox') ||
        combined.includes('microsoft basic render')
      ) {
        return true;
      }
    }
  } catch {
    // Fallback gracefully
  }
  return false;
}

export interface StageOptions {
  background?: number;
  fogColor?: number;
  fogDensity?: number;
  fov?: number;
  near?: number;
  far?: number;
  cameraPos?: [number, number, number];
  lookAt?: [number, number, number];
  orbitControls?: boolean;
  orbitMinDistance?: number;
  orbitMaxDistance?: number;
  orbitMaxPolarAngle?: number;
  orbitMinPolarAngle?: number;
  orbitEnablePan?: boolean;
  orbitEnableZoom?: boolean;
  keyLightPos?: [number, number, number];
  keyLightIntensity?: number;
  rimLightColor?: number;
  rimLightIntensity?: number;
  exposure?: number;
  shadows?: boolean;
  onFrame?: (dt: number, elapsed: number) => void;
}

export interface GameStage {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls | null;
  software: boolean;
  maxAnisotropy: number;
  getPointerNdc: (clientX: number, clientY: number) => THREE.Vector2;
  pick: (clientX: number, clientY: number, objects: THREE.Object3D[], recursive?: boolean) => THREE.Intersection[];
  raycaster: THREE.Raycaster;
  setOnFrame: (fn: (dt: number, elapsed: number) => void) => void;
  dispose: () => void;
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (mat) {
      const materials = Array.isArray(mat) ? mat : [mat];
      for (const m of materials) {
        if (!m) continue;
        for (const value of Object.values(m)) {
          if (value instanceof THREE.Texture) {
            value.dispose();
          }
        }
        m.dispose();
      }
    }
  });
}

export function createGameStage(container: HTMLElement, opts: StageOptions = {}): GameStage {
  container.innerHTML = '';

  const width = Math.max(container.clientWidth || 640, 240);
  const height = Math.max(container.clientHeight || 400, 200);

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
  } catch {
    renderer = new THREE.WebGLRenderer({ antialias: false });
  }

  const software = isSoftwareGl(renderer);
  const dpr = software ? 1 : Math.min(window.devicePixelRatio || 1, 2);

  renderer.setPixelRatio(dpr);
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = opts.exposure ?? 1.08;
  renderer.shadowMap.enabled = (opts.shadows ?? true) && !software;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.touchAction = 'none';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const bg = opts.background ?? 0x0b1020;
  scene.background = new THREE.Color(bg);
  if ((opts.fogDensity ?? 0.012) > 0) {
    scene.fog = new THREE.FogExp2(opts.fogColor ?? bg, opts.fogDensity ?? 0.012);
  }

  // Studio IBL environment via RoomEnvironment
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
  scene.environment = envRT.texture;
  roomEnv.dispose();

  // Camera
  const camera = new THREE.PerspectiveCamera(
    opts.fov ?? 45,
    width / height,
    opts.near ?? 0.1,
    opts.far ?? 300
  );
  const [cx, cy, cz] = opts.cameraPos ?? [0, 8, 12];
  camera.position.set(cx, cy, cz);
  const [lx, ly, lz] = opts.lookAt ?? [0, 0, 0];
  camera.lookAt(lx, ly, lz);

  // 3-Point Studio Lighting
  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e1b2e, 0.72);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff5e4, opts.keyLightIntensity ?? 2.1);
  const [kx, ky, kz] = opts.keyLightPos ?? [8, 16, 10];
  keyLight.position.set(kx, ky, kz);
  if (renderer.shadowMap.enabled) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 55;
    keyLight.shadow.camera.left = -14;
    keyLight.shadow.camera.right = 14;
    keyLight.shadow.camera.top = 14;
    keyLight.shadow.camera.bottom = -14;
    keyLight.shadow.bias = -0.0005;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(
    opts.rimLightColor ?? 0x60a5fa,
    opts.rimLightIntensity ?? 0.95
  );
  rimLight.position.set(-10, 8, -10);
  scene.add(rimLight);

  // OrbitControls (optional)
  let controls: OrbitControls | null = null;
  if (opts.orbitControls) {
    controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(lx, ly, lz);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = opts.orbitEnablePan ?? false;
    controls.enableZoom = opts.orbitEnableZoom ?? true;
    controls.minDistance = opts.orbitMinDistance ?? 5;
    controls.maxDistance = opts.orbitMaxDistance ?? 32;
    controls.minPolarAngle = opts.orbitMinPolarAngle ?? 0.15;
    controls.maxPolarAngle = opts.orbitMaxPolarAngle ?? Math.PI * 0.48;
    controls.update();
  }

  const raycaster = new THREE.Raycaster();
  const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

  const getPointerNdc = (clientX: number, clientY: number): THREE.Vector2 => {
    const rect = renderer.domElement.getBoundingClientRect();
    const x = ((clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    const y = -((clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
    return new THREE.Vector2(x, y);
  };

  const pick = (
    clientX: number,
    clientY: number,
    objects: THREE.Object3D[],
    recursive = true
  ): THREE.Intersection[] => {
    raycaster.setFromCamera(getPointerNdc(clientX, clientY), camera);
    return raycaster.intersectObjects(objects, recursive);
  };

  // ResizeObserver
  const handleResize = () => {
    const w = Math.max(container.clientWidth || 1, 1);
    const h = Math.max(container.clientHeight || 1, 1);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  const resizeObserver = new ResizeObserver(handleResize);
  resizeObserver.observe(container);

  // WebGL context loss guard
  let contextLost = false;
  const onContextLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
  };
  const onContextRestored = () => {
    contextLost = false;
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

  // Animation loop with THREE.Clock + capped dt + software GL pacing
  let onFrameFn = opts.onFrame ?? (() => {});
  const clock = new THREE.Clock();
  let rafId = 0;
  let timerId = 0;
  let disposed = false;

  const tick = () => {
    if (disposed) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;
    if (!contextLost) {
      try {
        onFrameFn(dt, elapsed);
        if (controls) controls.update();
        renderer.render(scene, camera);
      } catch {
        // Guard transient render errors
      }
    }
    if (disposed) return;
    if (software) {
      timerId = window.setTimeout(() => {
        if (!disposed) rafId = requestAnimationFrame(tick);
      }, 16);
    } else {
      rafId = requestAnimationFrame(tick);
    }
  };
  rafId = requestAnimationFrame(tick);

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(rafId);
    if (timerId) clearTimeout(timerId);
    resizeObserver.disconnect();
    renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
    renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
    if (controls) controls.dispose();
    disposeObject3D(scene);
    envRT.dispose();
    pmremGenerator.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  };

  return {
    scene,
    camera,
    renderer,
    controls,
    software,
    maxAnisotropy,
    getPointerNdc,
    pick,
    raycaster,
    setOnFrame: (fn) => {
      onFrameFn = fn;
    },
    dispose,
  };
}

export interface TextTextureOptions {
  bg?: string;
  fg?: string;
  border?: string;
  fontSize?: number;
  fontWeight?: string;
  size?: number;
  subtitle?: string;
  subtitleColor?: string;
  anisotropy?: number;
  radius?: number;
}

export function makeTextTexture(text: string, opts: TextTextureOptions = {}): THREE.CanvasTexture {
  const size = opts.size ?? 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const bg = opts.bg ?? '#1e293b';
  ctx.fillStyle = bg;
  if (opts.radius) {
    ctx.beginPath();
    ctx.roundRect(0, 0, size, size, opts.radius);
    ctx.fill();
  } else {
    ctx.fillRect(0, 0, size, size);
  }

  if (opts.border) {
    ctx.strokeStyle = opts.border;
    ctx.lineWidth = Math.max(4, size * 0.045);
    ctx.strokeRect(
      ctx.lineWidth / 2,
      ctx.lineWidth / 2,
      size - ctx.lineWidth,
      size - ctx.lineWidth
    );
  }

  ctx.fillStyle = opts.fg ?? '#ffffff';
  const fontSize = opts.fontSize ?? Math.floor(size * (text.length > 3 ? 0.28 : text.length > 2 ? 0.36 : 0.48));
  ctx.font = `${opts.fontWeight ?? '900'} ${fontSize}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, size / 2, opts.subtitle ? size * 0.44 : size * 0.52);

  if (opts.subtitle) {
    ctx.fillStyle = opts.subtitleColor ?? '#cbd5e1';
    ctx.font = `700 ${Math.floor(size * 0.13)}px Inter, system-ui, sans-serif`;
    ctx.fillText(opts.subtitle, size / 2, size * 0.74);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = opts.anisotropy ?? 4;
  tex.needsUpdate = true;
  return tex;
}

export function makeCheckerTexture(
  colorA = '#1e293b',
  colorB = '#0f172a',
  cells = 8,
  repeat = 1,
  anisotropy = 4
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const step = size / cells;
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? colorA : colorB;
      ctx.fillRect(c * step, r * step, step, step);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = anisotropy;
  return tex;
}

export function makeWoodTexture(base = '#8b5a2b', grain = '#5c3a1a'): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = grain;
  ctx.globalAlpha = 0.28;
  for (let i = 0; i < 48; i++) {
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    const y = (i / 48) * size;
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.33, y + Math.sin(i) * 8, size * 0.66, y - Math.cos(i) * 8, size, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export interface BurstParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  vrx: number;
  vry: number;
  life: number;
  maxLife: number;
}

export class BurstSystem {
  private group = new THREE.Group();
  private particles: BurstParticle[] = [];
  private sharedGeo = new THREE.OctahedronGeometry(0.14, 0);

  constructor(scene: THREE.Scene) {
    scene.add(this.group);
  }

  emit(pos: THREE.Vector3 | [number, number, number], colorHex: number, count = 12, speed = 5): void {
    const [px, py, pz] = Array.isArray(pos) ? pos : [pos.x, pos.y, pos.z];
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.7,
        roughness: 0.25,
        metalness: 0.3,
      });
      const mesh = new THREE.Mesh(this.sharedGeo, mat);
      mesh.position.set(px, py, pz);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.7;
      const sp = speed * (0.4 + Math.random() * 0.8);
      this.group.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(theta) * Math.sin(phi) * sp,
        vy: Math.abs(Math.cos(phi)) * sp + 1.5,
        vz: Math.sin(theta) * Math.sin(phi) * sp,
        vrx: (Math.random() - 0.5) * 10,
        vry: (Math.random() - 0.5) * 10,
        life: 0.65,
        maxLife: 0.65,
      });
    }
  }

  update(dt: number, gravity = 12): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.group.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.vrx * dt;
      p.mesh.rotation.y += p.vry * dt;
      const s = Math.max(0.01, p.life / p.maxLife);
      p.mesh.scale.setScalar(s);
    }
  }

  dispose(): void {
    for (const p of this.particles) {
      this.group.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
    }
    this.particles = [];
    this.sharedGeo.dispose();
  }
}
