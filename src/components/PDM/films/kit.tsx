import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Environment, Html, Lightformer } from '@react-three/drei';
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';
import AnimationPlayer, { useFilmTime, type CamKey, type Step } from '../../PLM/gearbox/AnimationPlayer';

/* Shared kit for the PDM topic films: one dark engineering stage, PBR materials, procedural models
   (shaft, flange, bolt, vault, workstation, server rack, bracket) and HTML labels. All local, no assets. */

export type { CamKey, Step };
export { useFilmTime };
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};
export const seg = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
/** 0 → 1 → 0 window: rises over a..b, falls over c..d */
export const win = (t: number, a: number, b: number, c: number, d: number) => seg(t, a, b) * (1 - seg(t, c, d));
export const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** point on a raised arc from a to b */
export function arc(a: THREE.Vector3, b: THREE.Vector3, u: number, lift: number, out: THREE.Vector3) {
  out.lerpVectors(a, b, smooth(u));
  out.y += Math.sin(clamp01(u) * Math.PI) * lift;
  return out;
}

/* ───── resource tracking ───── */
export class Kit {
  geos: THREE.BufferGeometry[] = [];
  mats: THREE.Material[] = [];
  texs: THREE.Texture[] = [];
  extra: (() => void)[] = [];
  g<T extends THREE.BufferGeometry>(x: T) {
    this.geos.push(x);
    return x;
  }
  m<T extends THREE.Material>(x: T) {
    this.mats.push(x);
    return x;
  }
  t<T extends THREE.Texture>(x: T) {
    this.texs.push(x);
    return x;
  }
  mesh(geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], parent?: THREE.Object3D, pos?: V3) {
    const o = new THREE.Mesh(geo, mat);
    o.castShadow = true;
    o.receiveShadow = true;
    if (pos) o.position.set(...pos);
    parent?.add(o);
    return o;
  }
  steel = () => this.m(new THREE.MeshStandardMaterial({ color: '#cfd6de', metalness: 1, roughness: 0.22 }));
  darkSteel = () => this.m(new THREE.MeshStandardMaterial({ color: '#5d6672', metalness: 1, roughness: 0.32 }));
  paint = (color: string) => this.m(new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, metalness: 0.15, clearcoat: 0.5, clearcoatRoughness: 0.3 }));
  glow = (color: string, i = 2) => this.m(new THREE.MeshStandardMaterial({ color, emissive: new THREE.Color(color), emissiveIntensity: i }));
  ghost = (color: string, o = 0.25) => this.m(new THREE.MeshStandardMaterial({ color, emissive: new THREE.Color(color), emissiveIntensity: 0.6, transparent: true, opacity: o, depthWrite: false }));
  dispose() {
    this.extra.forEach((f) => f());
    this.geos.forEach((g) => g.dispose());
    this.mats.forEach((m) => m.dispose());
    this.texs.forEach((x) => x.dispose());
  }
}

/** build the scene objects once per mount and dispose them on unmount */
export function useKit<T>(build: (k: Kit) => T): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const r = useMemo(() => {
    const k = new Kit();
    return { k, v: build(k) };
  }, []);
  useEffect(() => () => r.k.dispose(), [r]);
  return r.v;
}

/** React state derived from film time; re-renders only when the value changes */
export function useTimed<T>(fn: (t: number) => T): T {
  const [v, setV] = useState<T>(() => fn(0));
  const last = useRef(JSON.stringify(v));
  useFilmTime((t) => {
    const n = fn(t);
    const s = JSON.stringify(n);
    if (s !== last.current) {
      last.current = s;
      setV(n);
    }
  });
  return v;
}

/* ───── stage ───── */
export function Stage({ children, fog = [11, 32] as [number, number] }: { children?: ReactNode; fog?: [number, number] }) {
  const k = useKit((k) => {
    const ground = k.mesh(k.g(new THREE.PlaneGeometry(60, 60)), k.m(new THREE.MeshStandardMaterial({ color: '#0b1626', roughness: 0.55, metalness: 0.35 })));
    ground.rotation.x = -Math.PI / 2;
    ground.castShadow = false;
    const grid = new THREE.GridHelper(40, 80, '#1e3a5f', '#12263f');
    grid.position.y = 0.002;
    const gm = grid.material as THREE.Material;
    gm.transparent = true;
    gm.opacity = 0.5;
    k.m(gm);
    k.g(grid.geometry);
    return { ground, grid };
  });
  return (
    <>
      <fog attach="fog" args={['#081a30', fog[0], fog[1]]} />
      <ambientLight intensity={0.22} />
      <hemisphereLight args={['#9cc3ff', '#0a1424', 0.45]} />
      <directionalLight
        position={[5, 9, 6]}
        intensity={2.4}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-bias={-0.0004}
      />
      <spotLight position={[-2, 6, -6]} angle={0.6} penumbra={0.8} intensity={40} color="#5ea8ff" />
      <spotLight position={[0, 6, 1.5]} angle={0.45} penumbra={0.9} intensity={26} color="#ffffff" />
      <primitive object={k.ground} />
      <primitive object={k.grid} />
      {children}
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.4} position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[8, 3, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={1.3} position={[5, 1.8, 3]} rotation-y={-Math.PI / 2.4} scale={[4, 1.5, 1]} color="#ffe9cf" />
        <Lightformer form="rect" intensity={1.0} position={[-5, 1.5, -1]} rotation-y={Math.PI / 2} scale={[4, 1.5, 1]} color="#9cc9ff" />
      </Environment>
      <EffectComposer multisampling={4}>
        <Bloom intensity={0.6} luminanceThreshold={0.85} luminanceSmoothing={0.2} mipmapBlur radius={0.6} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <Vignette offset={0.3} darkness={0.55} />
      </EffectComposer>
    </>
  );
}

/* ───── labels ───── */
const TONE = {
  dark: 'border-white/15 bg-[#0b1a30]/88 text-white',
  red: 'border-rose-400/50 bg-rose-950/90 text-rose-50',
  green: 'border-emerald-400/50 bg-emerald-950/90 text-emerald-50',
  amber: 'border-amber-400/50 bg-amber-950/90 text-amber-50',
  blue: 'border-sky-400/50 bg-sky-950/90 text-sky-50',
};
export type Tone = keyof typeof TONE;
export function Chip({ at, show = true, tone = 'dark', center = true, wide = false, children }: { at: V3; show?: boolean; tone?: Tone; center?: boolean; wide?: boolean; children: ReactNode }) {
  return (
    <Html position={at} center={center} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
      <div
        className={`rounded-lg border px-2.5 py-1.5 text-[11px] leading-snug shadow-[0_10px_24px_-10px_rgba(0,0,0,.8)] backdrop-blur-sm transition-opacity duration-300 ${TONE[tone]} ${wide ? 'w-48' : 'whitespace-nowrap'} ${show ? 'opacity-100' : 'opacity-0'}`}
      >
        {children}
      </div>
    </Html>
  );
}
export const Kicker = ({ children, c = 'text-cyan-300' }: { children: ReactNode; c?: string }) => (
  <div className={`font-mono text-[10px] font-extrabold uppercase tracking-wider ${c}`}>{children}</div>
);

/* ───── textures ───── */
export type Drawing = 'shaft' | 'flange4' | 'flange6' | 'bracket' | 'list' | 'pump';
export function sheetTexture(k: Kit, head: string, name: string, color: string, drawing: Drawing) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 340;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f7f9fc';
  g.fillRect(0, 0, 256, 340);
  g.fillStyle = color;
  g.fillRect(0, 0, 256, 34);
  g.fillStyle = '#ffffff';
  g.font = 'bold 15px monospace';
  g.fillText(head.slice(0, 24), 12, 22);
  g.strokeStyle = '#1e3a8a';
  g.fillStyle = '#1e3a8a';
  g.lineWidth = 2;
  if (drawing === 'shaft') {
    g.strokeRect(28, 86, 150, 26);
    g.strokeRect(178, 92, 46, 14);
    g.strokeRect(14, 80, 14, 38);
    g.setLineDash([6, 4]);
    g.beginPath();
    g.moveTo(8, 99);
    g.lineTo(240, 99);
    g.stroke();
    g.setLineDash([]);
  } else if (drawing === 'flange4' || drawing === 'flange6') {
    const n = drawing === 'flange4' ? 4 : 6;
    g.beginPath();
    g.arc(128, 104, 58, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(128, 104, 20, 0, Math.PI * 2);
    g.stroke();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      g.beginPath();
      g.arc(128 + Math.cos(a) * 40, 104 + Math.sin(a) * 40, 6, 0, Math.PI * 2);
      g.stroke();
    }
    g.font = 'bold 13px monospace';
    g.fillText(`${n} × Ø14`, 180, 60);
  } else if (drawing === 'bracket') {
    g.strokeRect(40, 50, 18, 100);
    g.strokeRect(40, 132, 140, 18);
  } else if (drawing === 'pump') {
    g.beginPath();
    g.arc(150, 100, 40, 0, Math.PI * 2);
    g.stroke();
    g.strokeRect(30, 88, 80, 24);
    g.strokeRect(20, 140, 200, 8);
  } else {
    for (let i = 0; i < 6; i++) g.strokeRect(20, 52 + i * 16, 216, 16);
  }
  g.fillStyle = '#cbd5e1';
  for (let i = 0; i < 7; i++) g.fillRect(16, 172 + i * 16, 110 + ((i * 37) % 100), 6);
  g.strokeStyle = '#94a3b8';
  g.lineWidth = 1.5;
  g.strokeRect(130, 278, 112, 34);
  g.fillStyle = color;
  g.font = 'bold 12px monospace';
  g.fillText(name.length > 30 ? name.slice(0, 29) + '…' : name, 12, 330);
  const tex = k.t(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
export function screenTexture(k: Kit, title: string, body: string, accent = '#7dd3fc') {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 200;
  const g = c.getContext('2d')!;
  const grd = g.createLinearGradient(0, 0, 0, 200);
  grd.addColorStop(0, '#0f2a4d');
  grd.addColorStop(1, '#0a1a31');
  g.fillStyle = grd;
  g.fillRect(0, 0, 320, 200);
  g.fillStyle = '#1e3a5f';
  g.fillRect(0, 0, 320, 18);
  g.fillRect(0, 18, 46, 182);
  g.fillStyle = '#93c5fd';
  g.font = 'bold 10px monospace';
  g.fillText(title.slice(0, 44), 6, 12);
  g.strokeStyle = accent;
  g.lineWidth = 2;
  g.strokeRect(80, 92, 150, 22);
  g.strokeRect(230, 97, 50, 12);
  g.strokeRect(66, 86, 14, 34);
  g.fillStyle = accent;
  g.font = 'bold 14px monospace';
  g.fillText(body, 70, 160);
  const tex = k.t(new THREE.CanvasTexture(c));
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ───── models ───── */
/** a drawing sheet (front and back show the drawing) */
export function sheet(k: Kit, head: string, name: string, color = '#1d4ed8', drawing: Drawing = 'shaft') {
  const tex = sheetTexture(k, head, name, color, drawing);
  const edge = k.m(new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.8 }));
  const face = k.m(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, emissive: new THREE.Color('#ffffff'), emissiveMap: tex, emissiveIntensity: 0.18, transparent: true }));
  const m = k.mesh(k.g(new THREE.BoxGeometry(0.46, 0.61, 0.012)), [edge, edge, edge, edge, face, face]);
  return { m, face };
}

/** lathe profile [radius, x] revolved about the X axis */
export function latheX(k: Kit, pts: [number, number][], seg = 64, phi = Math.PI * 2) {
  const g = new THREE.LatheGeometry(
    pts.map(([r, x]) => new THREE.Vector2(r, x)),
    seg,
    0,
    phi,
  );
  g.rotateZ(-Math.PI / 2);
  return k.g(g);
}
export const SHAFT_PROFILE: [number, number][] = [
  [0, -1.2],
  [0.09, -1.2],
  [0.1, -1.19],
  [0.1, -0.72],
  [0.13, -0.72],
  [0.13, -0.12],
  [0.15, -0.12],
  [0.15, 0.7],
  [0.12, 0.7],
  [0.12, 1.19],
  [0.11, 1.2],
  [0, 1.2],
];
/** stepped pump shaft along X (length 2.4, main journal r 0.15 ≙ Ø30) with a keyway */
export function shaft(k: Kit, mat?: THREE.Material) {
  const g = new THREE.Group();
  const body = k.mesh(latheX(k, SHAFT_PROFILE), mat ?? k.steel(), g);
  const key = k.mesh(k.g(new THREE.BoxGeometry(0.34, 0.03, 0.06)), k.darkSteel(), g, [-0.95, 0.1, 0]);
  return { group: g, body, key };
}

/** pipe flange lying flat (y up), with n through-holes on a pitch circle */
export function flange(k: Kit, n: number, mat?: THREE.Material) {
  const g = new THREE.Group();
  const prof: [number, number][] = [
    [0.22, 0],
    [0.9, 0],
    [0.9, 0.12],
    [0.42, 0.12],
    [0.38, 0.36],
    [0.22, 0.36],
    [0.22, 0],
  ];
  const lg = new THREE.LatheGeometry(
    prof.map(([r, y]) => new THREE.Vector2(r, y)),
    72,
  );
  k.mesh(k.g(lg), mat ?? k.steel(), g);
  const hole = k.g(new THREE.CylinderGeometry(0.075, 0.075, 0.124, 24));
  const holeMat = k.m(new THREE.MeshStandardMaterial({ color: '#05080d', roughness: 1 }));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    k.mesh(hole, holeMat, g, [Math.cos(a) * 0.66, 0.06, Math.sin(a) * 0.66]);
  }
  return g;
}

/** hex bolt standing upright, head at the top */
export function bolt(k: Kit, mat?: THREE.Material) {
  const g = new THREE.Group();
  const m = mat ?? k.steel();
  k.mesh(k.g(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 6)), m, g, [0, 0.6, 0]);
  k.mesh(k.g(new THREE.CylinderGeometry(0.2, 0.2, 1.0, 32)), m, g, [0, 0, 0]);
  const ring = k.g(new THREE.TorusGeometry(0.2, 0.018, 8, 32));
  for (let i = 0; i < 12; i++) {
    const r = k.mesh(ring, m, g, [0, -0.45 + i * 0.05, 0]);
    r.rotation.x = Math.PI / 2;
  }
  return g;
}

/** steel vault with a hinged round door; door centre at (0, 1.35, 0.45) in local coordinates */
export function vault(k: Kit) {
  const group = new THREE.Group();
  const body = k.mesh(k.g(new RoundedBoxGeometry(2.4, 2.75, 1.1, 4, 0.08)), k.m(new THREE.MeshStandardMaterial({ color: '#3b4553', metalness: 0.9, roughness: 0.38 })), group, [0, 1.375, -0.3]);
  void body;
  const dark = k.darkSteel();
  const door = k.m(new THREE.MeshStandardMaterial({ color: '#aeb8c4', metalness: 1, roughness: 0.24 }));
  const ring = k.mesh(k.g(new THREE.TorusGeometry(1.0, 0.07, 16, 64)), dark, group, [0, 1.35, 0.26]);
  void ring;
  const stripMat = k.m(new THREE.MeshStandardMaterial({ color: '#16a34a', emissive: new THREE.Color('#22c55e'), emissiveIntensity: 2.2 }));
  k.mesh(k.g(new THREE.BoxGeometry(1.7, 0.06, 0.02)), stripMat, group, [0, 2.6, 0.26]);
  const hinge = new THREE.Group();
  hinge.position.set(-0.95, 1.35, 0.3);
  group.add(hinge);
  const d = new THREE.Group();
  d.position.x = 0.95;
  hinge.add(d);
  const disc = k.mesh(k.g(new THREE.CylinderGeometry(0.93, 0.93, 0.16, 64)), door, d);
  disc.rotation.x = Math.PI / 2;
  const boltG = k.g(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 12));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const b = k.mesh(boltG, dark, d, [Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0.1]);
    b.rotation.x = Math.PI / 2;
  }
  const hub = k.mesh(k.g(new THREE.CylinderGeometry(0.2, 0.22, 0.14, 40)), dark, d, [0, 0, 0.14]);
  hub.rotation.x = Math.PI / 2;
  const wheel = new THREE.Group();
  wheel.position.z = 0.24;
  d.add(wheel);
  const spokeG = k.g(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 12));
  const knobG = k.g(new THREE.SphereGeometry(0.05, 16, 12));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const sp = k.mesh(spokeG, door, wheel, [-Math.sin(a) * 0.25, Math.cos(a) * 0.25, 0]);
    sp.rotation.z = a;
    k.mesh(knobG, dark, wheel, [-Math.sin(a) * 0.5, Math.cos(a) * 0.5, 0]);
  }
  /** door angle 0..1 and status colour */
  const set = (open: number, state: 'ok' | 'busy' | 'alert' = 'ok') => {
    hinge.rotation.y = -open * 1.85;
    wheel.rotation.z = open * Math.PI * 0.9;
    const c = state === 'ok' ? '#22c55e' : state === 'busy' ? '#f59e0b' : '#f43f5e';
    stripMat.color.set(c);
    stripMat.emissive.set(c);
  };
  return { group, set };
}

/** engineering workstation; the monitor faces +z */
export function desk(k: Kit, title: string, body: string, accent?: string) {
  const g = new THREE.Group();
  const top = k.m(new THREE.MeshStandardMaterial({ color: '#d9dee5', roughness: 0.5, metalness: 0.1 }));
  const leg = k.m(new THREE.MeshStandardMaterial({ color: '#2b313a', roughness: 0.5, metalness: 0.6 }));
  const bezel = k.m(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.4, metalness: 0.3 }));
  k.mesh(k.g(new THREE.BoxGeometry(1.7, 0.06, 0.8)), top, g, [0, 0.78, 0]);
  for (const x of [-0.78, 0.78]) k.mesh(k.g(new THREE.BoxGeometry(0.05, 0.76, 0.7)), leg, g, [x, 0.38, 0]);
  k.mesh(k.g(new THREE.BoxGeometry(0.06, 0.32, 0.06)), leg, g, [0, 0.97, -0.18]);
  k.mesh(k.g(new THREE.BoxGeometry(1.0, 0.62, 0.04)), bezel, g, [0, 1.42, -0.2]);
  const scr = k.mesh(k.g(new THREE.PlaneGeometry(0.94, 0.56)), k.m(new THREE.MeshBasicMaterial({ map: screenTexture(k, title, body, accent), toneMapped: false })), g, [0, 1.42, -0.177]);
  scr.castShadow = false;
  k.mesh(k.g(new THREE.BoxGeometry(0.55, 0.02, 0.18)), bezel, g, [0, 0.82, 0.14]);
  return g;
}

/** server rack with record rows on its front (rows light up as records are written) */
export function rack(k: Kit, rows = 7) {
  const g = new THREE.Group();
  k.mesh(k.g(new RoundedBoxGeometry(1.0, 2.1, 0.8, 3, 0.04)), k.m(new THREE.MeshStandardMaterial({ color: '#1f2630', metalness: 0.7, roughness: 0.4 })), g, [0, 1.05, 0]);
  const rowG = k.g(new THREE.BoxGeometry(0.78, 0.13, 0.02));
  const mats = Array.from({ length: rows }, () => k.m(new THREE.MeshStandardMaterial({ color: '#0f2744', emissive: new THREE.Color('#22d3ee'), emissiveIntensity: 0.05 })));
  mats.forEach((m, i) => k.mesh(rowG, m, g, [0, 1.85 - i * 0.24, 0.41]));
  return { group: g, rows: mats };
}

/** a glowing data packet */
export function packet(k: Kit, color = '#22d3ee') {
  const m = k.mesh(k.g(new THREE.SphereGeometry(0.08, 16, 12)), k.glow(color, 3));
  m.castShadow = false;
  return m;
}

/** hexagonal floor pad with a glow ring */
export function pad(k: Kit, color = '#22d3ee', r = 0.62) {
  const g = new THREE.Group();
  k.mesh(k.g(new THREE.CylinderGeometry(r, r + 0.04, 0.08, 6)), k.m(new THREE.MeshStandardMaterial({ color: '#141c28', roughness: 0.45, metalness: 0.6 })), g, [0, 0.04, 0]);
  const mat = k.m(new THREE.MeshStandardMaterial({ color, emissive: new THREE.Color(color), emissiveIntensity: 0.2 }));
  const ring = k.mesh(k.g(new THREE.TorusGeometry(r - 0.06, 0.02, 8, 6)), mat, g, [0, 0.09, 0]);
  ring.rotation.x = Math.PI / 2;
  ring.rotation.z = Math.PI / 6;
  return { group: g, mat };
}

/** glowing curved link between two points; fade with mat.opacity, grow with drawRange */
export function link(k: Kit, a: THREE.Vector3, b: THREE.Vector3, color: string, lift = 1) {
  const mid = a.clone().lerp(b, 0.5);
  mid.y += lift;
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  const geo = k.g(new THREE.TubeGeometry(curve, 48, 0.025, 8, false));
  const mat = k.m(new THREE.MeshStandardMaterial({ color, emissive: new THREE.Color(color), emissiveIntensity: 2, transparent: true, opacity: 1 }));
  const m = new THREE.Mesh(geo, mat);
  const total = geo.index ? geo.index.count : 0;
  /** u: 0..1 how much of the link is drawn */
  const grow = (u: number) => {
    geo.setDrawRange(0, Math.floor(total * clamp01(u) / 6) * 6);
    m.visible = u > 0.001;
  };
  grow(0);
  return { m, mat, grow, curve };
}

/** translucent hexagonal shield that blocks a request */
export function shield(k: Kit, color = '#f43f5e') {
  const mat = k.m(new THREE.MeshStandardMaterial({ color, emissive: new THREE.Color(color), emissiveIntensity: 1.2, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  const m = new THREE.Mesh(k.g(new THREE.CircleGeometry(0.6, 6)), mat);
  return { m, mat };
}

/* ───── player wrapper ───── */
export function MiniFilm({ title, duration, steps, camera, subject, children, fov = 36 }: { title: string; duration: number; steps: Step[]; camera: CamKey[]; subject: string; children: ReactNode; fov?: number }) {
  return (
    <AnimationPlayer
      title={title}
      duration={duration}
      steps={steps}
      camera={camera}
      dark
      backdrop="bg-gradient-to-b from-[#030a16] via-[#061427] to-[#0a1d36]"
      fov={fov}
      minDistance={1.5}
      labels={{ module: 'PDM', subject }}
    >
      {children}
    </AnimationPlayer>
  );
}
