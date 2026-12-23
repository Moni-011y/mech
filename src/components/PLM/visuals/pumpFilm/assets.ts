import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { AXIS_Y, buildPump, VOL } from '../pumpModel';
import { Res, type Quality, type V3 } from './core';

/* Procedural assets for the lifecycle film: PBR textures drawn on canvas, the material library, articulated people,
   the electric motor, the complete pump set (the lesson's centrifugal pump + seal + coupling + motor) and live screens.
   Everything is generated locally; no downloaded models or textures. */

/* ───────────── canvas textures ───────────── */

function cvs(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, g: c.getContext('2d')! };
}
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function toTex(r: Res, c: HTMLCanvasElement, rx = 1, ry = 1, srgb = true) {
  const t = r.t(new THREE.CanvasTexture(c));
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  return t;
}

/** fine directional streaks: roughness map for brushed / machined metal */
export function brushedTex(r: Res, rx = 1, ry = 1) {
  const { c, g } = cvs(256, 256);
  g.fillStyle = '#6e6e6e';
  g.fillRect(0, 0, 256, 256);
  const R = rng(3);
  for (let i = 0; i < 1400; i++) {
    const v = 90 + R() * 80;
    g.fillStyle = `rgba(${v},${v},${v},0.35)`;
    g.fillRect(R() * 256, R() * 256, 30 + R() * 160, 1);
  }
  return toTex(r, c, rx, ry, false);
}

/** concrete / epoxy floor colour map with joints and optional safety lines */
export function floorTex(r: Res, base: string, opts: { tiles?: number; joints?: boolean; lines?: boolean; seed?: number; rx?: number } = {}) {
  const { c, g } = cvs(1024, 1024);
  g.fillStyle = base;
  g.fillRect(0, 0, 1024, 1024);
  const R = rng(opts.seed ?? 5);
  for (let i = 0; i < 12000; i++) {
    const a = R() * 0.08;
    g.fillStyle = R() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    g.fillRect(R() * 1024, R() * 1024, 1 + R() * 2.5, 1 + R() * 2.5);
  }
  for (let i = 0; i < 18; i++) {
    g.fillStyle = `rgba(0,0,0,${0.02 + R() * 0.05})`;
    g.beginPath();
    g.ellipse(R() * 1024, R() * 1024, 50 + R() * 140, 20 + R() * 70, R() * 3, 0, Math.PI * 2);
    g.fill();
  }
  if (opts.joints !== false) {
    const n = opts.tiles ?? 4;
    g.strokeStyle = 'rgba(0,0,0,0.45)';
    g.lineWidth = 2.5;
    for (let k = 0; k <= n; k++) {
      g.beginPath();
      g.moveTo((k * 1024) / n, 0);
      g.lineTo((k * 1024) / n, 1024);
      g.moveTo(0, (k * 1024) / n);
      g.lineTo(1024, (k * 1024) / n);
      g.stroke();
    }
  }
  if (opts.lines) {
    g.fillStyle = '#e8b520';
    g.fillRect(0, 230, 1024, 22);
    g.fillRect(0, 772, 1024, 22);
  }
  return toTex(r, c, opts.rx ?? 6, opts.rx ?? 6);
}

/** rust and paint-loss overlay for the worn pump at the end of its life */
export function rustTex(r: Res) {
  const { c, g } = cvs(512, 512);
  g.fillStyle = '#3b4a5c';
  g.fillRect(0, 0, 512, 512);
  const R = rng(11);
  for (let i = 0; i < 260; i++) {
    const x = R() * 512;
    const y = R() * 512;
    const rad = 4 + R() * 38;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${120 + R() * 40},${50 + R() * 20},${20},0.95)`);
    gr.addColorStop(1, 'rgba(90,40,20,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, rad, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 4000; i++) {
    g.fillStyle = `rgba(${40 + R() * 60},${30 + R() * 30},${20},${R() * 0.3})`;
    g.fillRect(R() * 512, R() * 512, 2, 2);
  }
  return toTex(r, c, 2, 2);
}

/** wood grain for crates and pallets */
export function woodTex(r: Res) {
  const { c, g } = cvs(256, 256);
  g.fillStyle = '#b98a56';
  g.fillRect(0, 0, 256, 256);
  const R = rng(21);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = `rgba(${90 + R() * 40},${55 + R() * 25},${25},${0.25 + R() * 0.3})`;
    g.lineWidth = 0.6 + R() * 1.8;
    const y = R() * 256;
    g.beginPath();
    g.moveTo(0, y);
    for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + Math.sin(x * 0.04 + i) * 3);
    g.stroke();
  }
  return toTex(r, c);
}

/** vertical metal cladding for factory walls */
export function claddingTex(r: Res, rx: number, ry: number, tone = 138) {
  const { c, g } = cvs(256, 256);
  for (let i = 0; i < 16; i++) {
    const v = i % 2 ? tone + 14 : tone;
    g.fillStyle = `rgb(${v},${v + 6},${v + 14})`;
    g.fillRect(i * 16, 0, 16, 256);
  }
  g.fillStyle = 'rgba(255,255,255,0.07)';
  for (let i = 0; i < 16; i++) g.fillRect(i * 16 + 2, 0, 2, 256);
  return toTex(r, c, rx, ry);
}

/** engineering sketch of the pump: graphite lines on paper, drawn to a fraction `k` (0..1) */
export function drawSketch(g: CanvasRenderingContext2D, w: number, h: number, k: number) {
  g.fillStyle = '#f3efe4';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(80,110,160,0.18)';
  g.lineWidth = 1;
  for (let x = 0; x < w; x += 16) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, h);
    g.stroke();
  }
  for (let y = 0; y < h; y += 16) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
  }
  const strokes: (() => void)[] = [
    () => g.strokeRect(70, 210, 380, 26), // base plate
    () => {
      g.beginPath();
      g.arc(330, 140, 72, 0, Math.PI * 2);
      g.stroke();
    }, // volute
    () => {
      g.beginPath();
      g.arc(330, 140, 40, 0, Math.PI * 2);
      g.stroke();
    },
    () => g.strokeRect(300, 40, 50, 40), // discharge
    () => g.strokeRect(120, 110, 150, 60), // bearing frame
    () => {
      g.beginPath();
      g.moveTo(60, 140);
      g.lineTo(460, 140);
      g.setLineDash([10, 5, 2, 5]);
      g.stroke();
      g.setLineDash([]);
    }, // axis
    () => {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        g.beginPath();
        g.moveTo(330 + Math.cos(a) * 12, 140 + Math.sin(a) * 12);
        g.quadraticCurveTo(330 + Math.cos(a + 0.5) * 30, 140 + Math.sin(a + 0.5) * 30, 330 + Math.cos(a + 0.9) * 38, 140 + Math.sin(a + 0.9) * 38);
        g.stroke();
      }
    }, // vanes
    () => {
      g.font = 'italic 17px "Segoe Print", "Comic Sans MS", cursive';
      g.fillStyle = '#334155';
      g.fillText('Q = 40 m³/h', 40, 40);
      g.fillText('H = 32 m', 40, 64);
      g.fillText('η ≥ 78 %', 40, 88);
      g.fillText('low cost!', 380, 280);
      g.beginPath();
      g.moveTo(400, 70);
      g.lineTo(360, 100);
      g.stroke();
      g.fillText('impeller Ø300', 380, 60);
    },
  ];
  g.strokeStyle = '#2b3445';
  g.lineWidth = 2.2;
  g.lineCap = 'round';
  const n = Math.floor(k * strokes.length + 0.0001);
  for (let i = 0; i < Math.min(n, strokes.length); i++) strokes[i]();
}

/** a live display: draw(g, w, h) is called on demand */
export class Screen {
  c: HTMLCanvasElement;
  g: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  key = '';
  w: number;
  h: number;
  constructor(r: Res, w: number, h: number) {
    this.w = w;
    this.h = h;
    const { c, g } = cvs(w, h);
    this.c = c;
    this.g = g;
    this.tex = r.t(new THREE.CanvasTexture(c));
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 4;
  }
  /** redraw only when `key` changes */
  draw(key: string, fn: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
    if (key === this.key) return;
    this.key = key;
    fn(this.g, this.w, this.h);
    this.tex.needsUpdate = true;
  }
}

/** standard dark UI frame used by the monitoring screens */
export function uiFrame(g: CanvasRenderingContext2D, w: number, h: number, title: string, accent = '#38bdf8') {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#0d2340');
  gr.addColorStop(1, '#061325');
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(56,189,248,0.08)';
  for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
  g.fillStyle = '#10335c';
  g.fillRect(0, 0, w, 26);
  g.fillStyle = accent;
  g.fillRect(0, 26, w, 2);
  g.fillStyle = '#cfe8ff';
  g.font = 'bold 14px "Segoe UI", Arial, sans-serif';
  g.fillText(title, 10, 18);
}

/* ───────────── materials ───────────── */

export function materials(r: Res, q: Quality) {
  const brushed = brushedTex(r, 2, 1);
  const M = {
    steel: r.m(new THREE.MeshStandardMaterial({ color: '#d4dae1', metalness: 1, roughness: 0.26, roughnessMap: brushed })),
    stainless: r.m(new THREE.MeshStandardMaterial({ color: '#e3e7ec', metalness: 1, roughness: 0.18, roughnessMap: brushed })),
    alu: r.m(new THREE.MeshStandardMaterial({ color: '#c3c9d0', metalness: 0.9, roughness: 0.42 })),
    darkSteel: r.m(new THREE.MeshStandardMaterial({ color: '#5a636e', metalness: 1, roughness: 0.38 })),
    iron: r.m(new THREE.MeshStandardMaterial({ color: '#3d4148', metalness: 0.75, roughness: 0.7 })),
    pumpBlue: r.m(new THREE.MeshPhysicalMaterial({ color: '#1d4f9c', roughness: 0.38, metalness: 0.12, clearcoat: 0.55, clearcoatRoughness: 0.3 })),
    motorBlue: r.m(new THREE.MeshPhysicalMaterial({ color: '#25466f', roughness: 0.45, metalness: 0.2, clearcoat: 0.35, clearcoatRoughness: 0.4 })),
    machine: r.m(new THREE.MeshPhysicalMaterial({ color: '#bfc7d0', roughness: 0.38, metalness: 0.1, clearcoat: 0.3 })),
    machineDark: r.m(new THREE.MeshStandardMaterial({ color: '#2b313a', roughness: 0.55, metalness: 0.3 })),
    yellow: r.m(new THREE.MeshStandardMaterial({ color: '#e8b520', roughness: 0.45, metalness: 0.15 })),
    orange: r.m(new THREE.MeshStandardMaterial({ color: '#e8641e', roughness: 0.45, metalness: 0.1 })),
    robot: r.m(new THREE.MeshPhysicalMaterial({ color: '#f2f4f7', roughness: 0.35, metalness: 0.05, clearcoat: 0.6 })),
    rubber: r.m(new THREE.MeshStandardMaterial({ color: '#16181b', roughness: 0.92, metalness: 0 })),
    plastic: r.m(new THREE.MeshStandardMaterial({ color: '#e7eaee', roughness: 0.5, metalness: 0 })),
    blackPlastic: r.m(new THREE.MeshStandardMaterial({ color: '#202327', roughness: 0.55, metalness: 0 })),
    copper: r.m(new THREE.MeshStandardMaterial({ color: '#c77a45', metalness: 1, roughness: 0.3 })),
    bronze: r.m(new THREE.MeshStandardMaterial({ color: '#b98245', metalness: 1, roughness: 0.3 })),
    glass:
      q === 'high'
        ? r.m(new THREE.MeshPhysicalMaterial({ color: '#dff3ff', metalness: 0, roughness: 0.05, transmission: 0.92, thickness: 0.05, ior: 1.49, transparent: true, opacity: 1 }))
        : r.m(new THREE.MeshPhysicalMaterial({ color: '#cfe8ff', metalness: 0, roughness: 0.08, transparent: true, opacity: 0.22, depthWrite: false })),
    water: r.m(new THREE.MeshPhysicalMaterial({ color: '#4cc3ff', emissive: new THREE.Color('#0b6fb8'), emissiveIntensity: 0.5, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.55, depthWrite: false })),
    drop: r.m(new THREE.MeshStandardMaterial({ color: '#bfe9ff', emissive: new THREE.Color('#38bdf8'), emissiveIntensity: 1.2, roughness: 0.1 })),
    holo: r.m(new THREE.MeshBasicMaterial({ color: '#38d6ff', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })),
    screenOff: r.m(new THREE.MeshStandardMaterial({ color: '#05080d', roughness: 0.2, metalness: 0.4 })),
    wood: r.m(new THREE.MeshStandardMaterial({ map: woodTex(r), roughness: 0.8 })),
    granite: r.m(new THREE.MeshStandardMaterial({ color: '#2a2d31', roughness: 0.35, metalness: 0.1 })),
    redGlow: r.m(new THREE.MeshStandardMaterial({ color: '#ff3b30', emissive: new THREE.Color('#ff2a1f'), emissiveIntensity: 0, toneMapped: false })),
    greenGlow: r.m(new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: new THREE.Color('#22c55e'), emissiveIntensity: 0, toneMapped: false })),
    lamp: r.m(new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: new THREE.Color('#fff4e0'), emissiveIntensity: 4, toneMapped: false })),
    molten: r.m(new THREE.MeshStandardMaterial({ color: '#ff8a1f', emissive: new THREE.Color('#ff6a00'), emissiveIntensity: 5, roughness: 0.6, toneMapped: false })),
    cardboard: r.m(new THREE.MeshStandardMaterial({ color: '#b38b5d', roughness: 0.95 })),
    stretch: r.m(new THREE.MeshPhysicalMaterial({ color: '#e6f2ff', roughness: 0.15, transparent: true, opacity: 0.35, depthWrite: false })),
  };
  return M;
}
export type Mats = ReturnType<typeof materials>;

/* ───────────── people ───────────── */

export type Outfit = 'lab' | 'coverall' | 'hivis' | 'shirt';
export interface Person {
  root: THREE.Group;
  /** apply a pose: walk phase (radians) and amount, arm angles, torso lean, head turn */
  pose: (p: Partial<PoseIn>) => void;
}
export interface PoseIn {
  walk: number;
  walkAmt: number;
  /** [shoulder pitch (forward +), shoulder roll (out +), elbow bend] */
  armL: V3;
  armR: V3;
  lean: number;
  head: number;
  crouch: number;
}

/** articulated industrial worker: capsule limbs, coloured workwear, optional hard hat and safety glasses */
export function buildPerson(r: Res, outfit: Outfit, opts: { helmet?: boolean; skin?: string; hair?: string; seed?: number } = {}) {
  const R = rng(opts.seed ?? 1);
  const skin = r.m(new THREE.MeshStandardMaterial({ color: opts.skin ?? ['#c99a78', '#a8774f', '#e0b896', '#7d5236'][Math.floor(R() * 4)], roughness: 0.6 }));
  const cloth = {
    lab: '#eef2f6',
    coverall: '#1f3a5f',
    hivis: '#2b3b4f',
    shirt: '#3b5b86',
  }[outfit];
  const top = r.m(new THREE.MeshStandardMaterial({ color: cloth, roughness: 0.85 }));
  const trousers = r.m(new THREE.MeshStandardMaterial({ color: outfit === 'lab' ? '#2c3440' : outfit === 'shirt' ? '#2a2f38' : cloth, roughness: 0.85 }));
  const shoe = r.m(new THREE.MeshStandardMaterial({ color: '#15171a', roughness: 0.6 }));
  const vest = r.m(new THREE.MeshStandardMaterial({ color: '#d8f000', emissive: new THREE.Color('#9fb000'), emissiveIntensity: 0.25, roughness: 0.7 }));
  const reflect = r.m(new THREE.MeshStandardMaterial({ color: '#e5e7eb', metalness: 0.6, roughness: 0.25 }));
  const hat = r.m(new THREE.MeshPhysicalMaterial({ color: outfit === 'lab' ? '#f8fafc' : '#f5b81b', roughness: 0.35, clearcoat: 0.8 }));
  const hairM = r.m(new THREE.MeshStandardMaterial({ color: opts.hair ?? ['#1c1612', '#3a2a1e', '#5b4a3a', '#111'][Math.floor(R() * 4)], roughness: 0.9 }));
  const lens = r.m(new THREE.MeshStandardMaterial({ color: '#0b1a26', metalness: 0.5, roughness: 0.1 }));

  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 0.94;
  root.add(hips);
  r.mesh(new THREE.CapsuleGeometry(0.15, 0.08, 6, 14), trousers, hips, [0, 0, 0], [0, 0, Math.PI / 2]).scale.set(1, 1, 0.75);

  const spine = new THREE.Group();
  spine.position.y = 0.06;
  hips.add(spine);
  const torso = r.mesh(new THREE.CapsuleGeometry(0.17, 0.34, 6, 16), top, spine, [0, 0.28, 0]);
  torso.scale.set(1, 1, 0.68);
  if (outfit === 'lab') r.mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.42, 16, 1, true), top, spine, [0, -0.06, 0]).scale.set(1, 1, 0.72);
  if (outfit === 'hivis' || outfit === 'coverall') {
    const v = r.mesh(new THREE.CapsuleGeometry(0.178, 0.3, 4, 16), outfit === 'hivis' ? vest : top, spine, [0, 0.27, 0]);
    v.scale.set(1, 1, 0.7);
    for (const y of [0.16, 0.34]) r.mesh(new THREE.CylinderGeometry(0.182, 0.182, 0.035, 18, 1, true), reflect, spine, [0, y, 0]).scale.set(1, 1, 0.71);
  }
  // neck + head
  const neck = new THREE.Group();
  neck.position.y = 0.6;
  spine.add(neck);
  r.mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.08, 10), skin, neck, [0, 0.02, 0]);
  const head = new THREE.Group();
  head.position.y = 0.15;
  neck.add(head);
  r.mesh(new THREE.SphereGeometry(0.105, 20, 16), skin, head).scale.set(0.9, 1.08, 1);
  r.mesh(new THREE.SphereGeometry(0.03, 8, 6), skin, head, [0, -0.01, 0.1]); // nose
  if (opts.helmet) {
    r.mesh(new THREE.SphereGeometry(0.122, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), hat, head, [0, 0.03, 0]);
    r.mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.012, 24), hat, head, [0, 0.035, 0.018]);
    r.mesh(new THREE.BoxGeometry(0.17, 0.035, 0.02), lens, head, [0, 0.0, 0.095]);
  } else {
    r.mesh(new THREE.SphereGeometry(0.11, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2.1), hairM, head, [0, 0.012, -0.008]).scale.set(0.93, 1.05, 1.03);
  }
  // arms
  const arm = (side: 1 | -1) => {
    const sh = new THREE.Group();
    sh.position.set(0.215 * side, 0.5, 0);
    spine.add(sh);
    r.mesh(new THREE.SphereGeometry(0.065, 12, 10), top, sh);
    r.mesh(new THREE.CapsuleGeometry(0.05, 0.22, 4, 10), top, sh, [0, -0.15, 0]);
    const el = new THREE.Group();
    el.position.y = -0.3;
    sh.add(el);
    r.mesh(new THREE.CapsuleGeometry(0.043, 0.2, 4, 10), outfit === 'shirt' ? skin : top, el, [0, -0.13, 0]);
    r.mesh(new THREE.SphereGeometry(0.046, 10, 8), skin, el, [0, -0.28, 0.01]).scale.set(0.8, 1.2, 0.6);
    return { sh, el };
  };
  const L = arm(-1);
  const Rr = arm(1);
  // legs
  const leg = (side: 1 | -1) => {
    const hp = new THREE.Group();
    hp.position.set(0.09 * side, -0.02, 0);
    hips.add(hp);
    r.mesh(new THREE.CapsuleGeometry(0.068, 0.34, 4, 10), trousers, hp, [0, -0.22, 0]);
    const kn = new THREE.Group();
    kn.position.y = -0.44;
    hp.add(kn);
    r.mesh(new THREE.CapsuleGeometry(0.056, 0.34, 4, 10), trousers, kn, [0, -0.21, 0]);
    const ft = new THREE.Group();
    ft.position.y = -0.44;
    kn.add(ft);
    r.mesh(new RoundedBoxGeometry(0.1, 0.07, 0.25, 2, 0.03), shoe, ft, [0, -0.02, 0.05]);
    return { hp, kn, ft };
  };
  const LL = leg(-1);
  const RL = leg(1);

  const state: PoseIn = { walk: 0, walkAmt: 0, armL: [0, 0.08, 0.15], armR: [0, 0.08, 0.15], lean: 0, head: 0, crouch: 0 };
  const pose = (p: Partial<PoseIn>) => {
    Object.assign(state, p);
    const { walk, walkAmt: a, armL, armR, lean, head: hy, crouch } = state;
    const s = Math.sin(walk);
    // legs swing opposite, knee bends on the forward swing
    LL.hp.rotation.x = -s * 0.45 * a - crouch * 1.1;
    RL.hp.rotation.x = s * 0.45 * a - crouch * 1.1;
    LL.kn.rotation.x = Math.max(0, Math.sin(walk + 1.2)) * 0.7 * a + crouch * 2.0;
    RL.kn.rotation.x = Math.max(0, Math.sin(walk + 1.2 + Math.PI)) * 0.7 * a + crouch * 2.0;
    LL.ft.rotation.x = -crouch * 0.9;
    RL.ft.rotation.x = -crouch * 0.9;
    hips.position.y = 0.94 + Math.abs(Math.cos(walk)) * 0.025 * a - crouch * 0.34;
    spine.rotation.x = lean + 0.05 * a + crouch * 0.35;
    spine.rotation.y = s * 0.06 * a;
    head.rotation.y = hy;
    // arms counter-swing while walking, plus the posed angles
    L.sh.rotation.x = -(armL[0] + s * 0.4 * a);
    L.sh.rotation.z = -armL[1];
    L.el.rotation.x = -armL[2];
    Rr.sh.rotation.x = -(armR[0] - s * 0.4 * a);
    Rr.sh.rotation.z = armR[1];
    Rr.el.rotation.x = -armR[2];
  };
  pose({});
  return { root, pose } as Person;
}

/* ───────────── machines of the pump set ───────────── */

/** IEC foot-mounted TEFC induction motor, axis along x, drive end at x = 0 pointing +x, axis height `ah` */
export function buildMotor(r: Res, M: Mats, ah: number) {
  const g = new THREE.Group();
  const L = 0.78;
  const R0 = 0.23;
  const body = new THREE.Group();
  body.position.y = ah;
  g.add(body);
  const cyl = (rad: number, len: number, seg = 48) => {
    const c = new THREE.CylinderGeometry(rad, rad, len, seg);
    c.rotateZ(Math.PI / 2);
    return c;
  };
  r.mesh(cyl(R0, L), M.motorBlue, body, [-L / 2 - 0.06, 0, 0]);
  // cooling fins, merged into one mesh
  const fins: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    if (Math.abs(Math.sin(a) - 1) < 0.08) continue; // gap under the terminal box
    const f = new THREE.BoxGeometry(L * 0.92, 0.05, 0.012);
    f.translate(0, R0 + 0.022, 0);
    f.rotateX(a);
    fins.push(f);
  }
  r.mesh(mergeGeometries(fins)!, M.motorBlue, body, [-L / 2 - 0.06, 0, 0]);
  fins.forEach((f) => f.dispose());
  // end shields
  const shield = new THREE.LatheGeometry(
    [
      [0.04, 0],
      [0.12, 0.0],
      [0.2, 0.03],
      [0.25, 0.06],
      [0.25, 0.09],
    ].map(([a, b]) => new THREE.Vector2(a, b)),
    48,
  );
  shield.rotateZ(-Math.PI / 2);
  r.mesh(shield, M.motorBlue, body, [0.03, 0, 0]);
  // fan cowl at the non-drive end with a grille texture made of rings
  r.mesh(cyl(0.245, 0.2), M.machineDark, body, [-L - 0.16, 0, 0]);
  for (let k = 0; k < 4; k++) {
    const ring = new THREE.TorusGeometry(0.05 + k * 0.045, 0.006, 6, 40);
    ring.rotateY(Math.PI / 2);
    r.mesh(ring, M.darkSteel, body, [-L - 0.262, 0, 0]);
  }
  // shaft stub with key
  r.mesh(cyl(0.035, 0.16), M.steel, body, [0.11, 0, 0]);
  // terminal box + cable gland
  r.mesh(new RoundedBoxGeometry(0.24, 0.12, 0.22, 3, 0.02), M.motorBlue, body, [-0.42, R0 + 0.07, 0]);
  r.mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 12), M.blackPlastic, body, [-0.42, R0 + 0.07, 0.13], [Math.PI / 2, 0, 0]);
  // lifting eye
  r.mesh(new THREE.TorusGeometry(0.04, 0.012, 8, 20), M.steel, body, [-0.2, R0 + 0.07, 0]);
  // nameplate
  const np = new Screen(r, 128, 64);
  np.draw('np', (c, w, h) => {
    c.fillStyle = '#c9ced4';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1e293b';
    c.font = 'bold 11px Arial';
    c.fillText('3~ MOT  IE3', 8, 15);
    c.font = '9px Arial';
    c.fillText('15 kW  2950 min⁻¹', 8, 30);
    c.fillText('400 V  50 Hz  IP55', 8, 43);
    c.fillText('cos φ 0.88  F', 8, 56);
  });
  r.mesh(new THREE.PlaneGeometry(0.15, 0.075), r.m(new THREE.MeshStandardMaterial({ map: np.tex, metalness: 0.6, roughness: 0.4 })), body, [-0.6, 0.02, R0 + 0.051]);
  // feet
  for (const x of [-0.18, -0.68]) r.mesh(new THREE.BoxGeometry(0.1, ah - 0.06, 0.4), M.motorBlue, g, [x, (ah - 0.06) / 2 + 0.06, 0]);
  return g;
}

/** complete pump set on a common base: the lesson's centrifugal pump + mechanical seal + coupling + guard + motor.
 *  Pump axis along x at AXIS_Y; base plate on y = 0; whole set is about 3.3 long (scale it to taste). */
export function buildPumpSet(r: Res, M: Mats) {
  const kit = buildPump();
  r.extra.push(kit.dispose);
  const root = new THREE.Group();
  root.add(kit.root);
  // mechanical seal on the shaft, behind the impeller (rides with the rotor)
  const seal = new THREE.Group();
  seal.position.x = 0.28;
  const ring = (ro: number, w: number, m: THREE.Material, x: number) => {
    const g = new THREE.CylinderGeometry(ro, ro, w, 40);
    g.rotateZ(Math.PI / 2);
    return r.mesh(g, m, seal, [x, 0, 0]);
  };
  ring(0.085, 0.02, M.blackPlastic, 0.02); // carbon face
  ring(0.09, 0.016, M.stainless, -0.002); // seat
  const spring = new THREE.TorusGeometry(0.07, 0.006, 6, 30);
  spring.rotateY(Math.PI / 2);
  for (let k = 0; k < 4; k++) r.mesh(spring.clone(), M.steel, seal, [-0.02 - k * 0.014, 0, 0]);
  spring.dispose();
  ring(0.062, 0.07, M.rubber, -0.04); // bellows
  kit.rotor.add(seal);

  // coupling between pump shaft hub (x -1.25) and motor shaft
  const coupling = new THREE.Group();
  coupling.position.set(-1.33, AXIS_Y, 0);
  const hub = new THREE.CylinderGeometry(0.1, 0.1, 0.1, 32);
  hub.rotateZ(Math.PI / 2);
  r.mesh(hub, M.darkSteel, coupling, [0, 0, 0]);
  const spider = new THREE.CylinderGeometry(0.085, 0.085, 0.04, 24);
  spider.rotateZ(Math.PI / 2);
  r.mesh(spider, M.rubber, coupling, [-0.07, 0, 0]);
  root.add(coupling);

  // coupling guard (safety orange, open at the bottom)
  const guard = new THREE.Group();
  const gg = new THREE.CylinderGeometry(0.17, 0.17, 0.42, 32, 1, true, -Math.PI / 2, Math.PI);
  gg.rotateZ(Math.PI / 2);
  const guardMat = r.m(M.orange.clone());
  guardMat.side = THREE.DoubleSide;
  r.mesh(gg, guardMat, guard, [-1.3, AXIS_Y, 0]);
  root.add(guard);

  // motor and its extension of the base plate
  const motor = buildMotor(r, M, AXIS_Y);
  motor.position.x = -1.56;
  root.add(motor);
  const baseExt = r.mesh(new THREE.BoxGeometry(1.12, 0.06, 0.66), M.iron, root, [-1.86, 0.03, 0]);

  // flange covers on suction and discharge (blue protective caps), hidden by default
  return { ...kit, root, seal, coupling, guard, motor, baseExt };
}
export type PumpSet = ReturnType<typeof buildPumpSet>;

/** exploded view along the axis (e: 0 assembled .. 1 fully exploded). Rotor parts move only along x. */
export function explodePumpSet(s: PumpSet, e: number) {
  s.motor.position.x = -1.56 - 0.9 * e;
  s.coupling.position.x = -1.33 - 0.55 * e;
  s.guard.position.y = 0.55 * e;
  s.shaft.position.x = -0.3 * e;
  s.bearings[0].position.x = -0.76 - 0.55 * e;
  s.bearings[1].position.x = -0.04 - 0.15 * e;
  s.seal.position.x = 0.28 + 0.32 * e;
  s.impeller.position.x = VOL.X + 0.75 * e;
  s.casing.position.x = 1.2 * e;
  s.cover.position.x = 1.75 * e;
  s.frame.position.y = AXIS_Y;
}

/** merge a static copy of the pump set into one geometry per material (for crowds on conveyors and pallets) */
export function bakePumpSet(r: Res, M: Mats) {
  const tmp = new Res();
  const s = buildPumpSet(tmp, M);
  s.drops.visible = false;
  s.root.updateMatrixWorld(true);
  const byMat = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const rep = new Map<THREE.Material, THREE.Material>();
  const replace = (m: THREE.Material) => {
    if (rep.has(m)) return rep.get(m)!;
    // the cutaway paint in pumpModel uses clipping; crowds use the plain library paint instead
    const sm = m as THREE.MeshStandardMaterial;
    let out: THREE.Material = m;
    if (sm.color && sm.color.getHexString() === '1d4f9c') out = M.pumpBlue;
    else if (sm.color && sm.color.getHexString() === 'b98245') out = M.bronze;
    else if (sm.color && sm.color.getHexString() === '2a3038') out = M.iron;
    else if (sm.color && (sm.color.getHexString() === 'cfd6de' || sm.color.getHexString() === 'b9c2cc')) out = M.steel;
    else if (sm.color && sm.color.getHexString() === '7d8792') out = M.darkSteel;
    else if (sm.color && sm.color.getHexString() === 'e8641e') out = M.orange;
    // anything else built for the temporary set is disposed with it: fall back to a library material
    if (!Object.values(M).includes(out as never)) out = M.steel;
    rep.set(m, out);
    return out;
  };
  s.root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o === s.drops || !o.visible) return;
    const m = replace(o.material as THREE.Material);
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    g.applyMatrix4(o.matrixWorld);
    if (!byMat.has(m)) byMat.set(m, []);
    byMat.get(m)!.push(g);
  });
  const parts: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = [];
  byMat.forEach((gs, mat) => {
    const merged = mergeGeometries(gs)!;
    gs.forEach((g) => g.dispose());
    parts.push({ geo: r.g(merged), mat });
  });
  tmp.dispose();
  return parts;
}

/** instanced crowd of baked pump sets; call set(i, matrix) then commit() */
export function pumpCrowd(r: Res, M: Mats, count: number) {
  const parts = bakePumpSet(r, M);
  const group = new THREE.Group();
  const meshes = parts.map((p) => {
    const im = new THREE.InstancedMesh(p.geo, p.mat, count);
    im.castShadow = true;
    im.receiveShadow = true;
    im.frustumCulled = false;
    group.add(im);
    return im;
  });
  return {
    group,
    set(i: number, m: THREE.Matrix4) {
      for (const im of meshes) im.setMatrixAt(i, m);
    },
    commit() {
      for (const im of meshes) im.instanceMatrix.needsUpdate = true;
    },
    meshes,
  };
}

/** collect the edges of every mesh under `obj` as one line geometry in obj's local space (for holograms / CAD wireframes) */
export function edgesOf(r: Res, obj: THREE.Object3D, angle = 28) {
  obj.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(obj.matrixWorld).invert();
  const arr: number[] = [];
  const v = new THREE.Vector3();
  obj.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh) return;
    const e = new THREE.EdgesGeometry(o.geometry, angle);
    const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    const p = e.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m);
      arr.push(v.x, v.y, v.z);
    }
    e.dispose();
  });
  const g = r.g(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
  return g;
}

/* ───────────── small builders ───────────── */

/** flat panel showing a Screen (with a thin bezel) */
export function monitor(r: Res, M: Mats, scr: Screen, w: number, h: number, stand = true) {
  const g = new THREE.Group();
  r.mesh(new RoundedBoxGeometry(w + 0.04, h + 0.04, 0.03, 2, 0.01), M.blackPlastic, g);
  const face = r.mesh(new THREE.PlaneGeometry(w, h), r.m(new THREE.MeshBasicMaterial({ map: scr.tex, toneMapped: false })), g, [0, 0, 0.016]);
  face.castShadow = false;
  if (stand) {
    r.mesh(new THREE.BoxGeometry(0.04, 0.22, 0.03), M.blackPlastic, g, [0, -h / 2 - 0.1, -0.02]);
    r.mesh(new THREE.BoxGeometry(0.22, 0.015, 0.14), M.blackPlastic, g, [0, -h / 2 - 0.21, 0]);
  }
  return g;
}

/** a ceiling high-bay lamp (emissive disc) */
export function highBay(r: Res, M: Mats, parent: THREE.Object3D, p: V3) {
  const g = new THREE.Group();
  g.position.set(...p);
  r.mesh(new THREE.CylinderGeometry(0.22, 0.32, 0.22, 24, 1, true), M.darkSteel, g);
  const d = r.mesh(new THREE.CircleGeometry(0.3, 24), M.lamp, g, [0, -0.1, 0], [Math.PI / 2, 0, 0]);
  d.castShadow = false;
  r.mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.2, 4), M.darkSteel, g, [0, 0.7, 0]);
  parent.add(g);
  return g;
}

/** pipe along a curve */
export function pipe(r: Res, curve: THREE.Curve<THREE.Vector3>, radius: number, mat: THREE.Material, parent: THREE.Object3D, seg = 64) {
  return r.mesh(new THREE.TubeGeometry(curve, seg, radius, 20, false), mat, parent);
}
/** polyline curve with rounded corners */
export function pipeRoute(pts: V3[], bend = 0.12) {
  const path = new THREE.CurvePath<THREE.Vector3>();
  const P = pts.map((p) => new THREE.Vector3(...p));
  let cur = P[0].clone();
  for (let i = 1; i < P.length; i++) {
    const a = P[i];
    if (i < P.length - 1) {
      const b = P[i + 1];
      const d1 = a.clone().sub(P[i - 1]).normalize();
      const d2 = b.clone().sub(a).normalize();
      const s = a.clone().addScaledVector(d1, -bend);
      const e = a.clone().addScaledVector(d2, bend);
      path.add(new THREE.LineCurve3(cur, s));
      path.add(new THREE.QuadraticBezierCurve3(s, a.clone(), e));
      cur = e;
    } else path.add(new THREE.LineCurve3(cur, a.clone()));
  }
  return path;
}

/** flanged gate valve with handwheel, axis along the given direction (default y) */
export function valve(r: Res, M: Mats, parent: THREE.Object3D, p: V3, size = 0.12, rot: V3 = [0, 0, 0], wheelMat?: THREE.Material) {
  const g = new THREE.Group();
  g.position.set(...p);
  g.rotation.set(...rot);
  r.mesh(new THREE.CylinderGeometry(size * 0.9, size * 0.9, size * 1.4, 24), M.pumpBlue, g);
  for (const y of [-size * 0.75, size * 0.75]) r.mesh(new THREE.CylinderGeometry(size * 1.25, size * 1.25, size * 0.18, 24), M.pumpBlue, g, [0, y, 0]);
  r.mesh(new THREE.BoxGeometry(size * 0.7, size * 1.6, size * 0.7), M.pumpBlue, g, [0, 0, size * 0.9], [Math.PI / 2, 0, 0]);
  r.mesh(new THREE.CylinderGeometry(size * 0.08, size * 0.08, size * 1.6, 8), M.steel, g, [0, 0, size * 1.9], [Math.PI / 2, 0, 0]);
  const w = new THREE.TorusGeometry(size * 0.7, size * 0.07, 8, 32);
  r.mesh(w, wheelMat ?? M.redGlow, g, [0, 0, size * 2.6]);
  parent.add(g);
  return g;
}

/** round dial gauge whose face is a Screen; returns the needle for animation */
export function gauge(r: Res, M: Mats, parent: THREE.Object3D, p: V3, rad: number, label: string, unit: string, max: number, rot: V3 = [0, 0, 0]) {
  const g = new THREE.Group();
  g.position.set(...p);
  g.rotation.set(...rot);
  const face = new Screen(r, 256, 256);
  face.draw('f', (c, w) => {
    c.fillStyle = '#f8fafc';
    c.beginPath();
    c.arc(w / 2, w / 2, w / 2, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#0f172a';
    c.lineWidth = 3;
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
      c.beginPath();
      c.moveTo(w / 2 + Math.cos(a) * 100, w / 2 + Math.sin(a) * 100);
      c.lineTo(w / 2 + Math.cos(a) * 116, w / 2 + Math.sin(a) * 116);
      c.stroke();
      c.font = 'bold 15px Arial';
      c.fillStyle = '#0f172a';
      c.textAlign = 'center';
      c.fillText(String(Math.round((i / 10) * max)), w / 2 + Math.cos(a) * 82, w / 2 + Math.sin(a) * 82 + 5);
    }
    c.strokeStyle = '#dc2626';
    c.lineWidth = 8;
    c.beginPath();
    c.arc(w / 2, w / 2, 110, Math.PI * 0.75 + Math.PI * 1.5 * 0.82, Math.PI * 2.25);
    c.stroke();
    c.font = 'bold 20px Arial';
    c.fillStyle = '#1e3a8a';
    c.fillText(label, w / 2, w / 2 + 50);
    c.font = '15px Arial';
    c.fillText(unit, w / 2, w / 2 + 72);
  });
  r.mesh(new THREE.CylinderGeometry(rad * 1.12, rad * 1.12, rad * 0.35, 32), M.stainless, g, [0, 0, -rad * 0.1], [Math.PI / 2, 0, 0]);
  const f = r.mesh(new THREE.CircleGeometry(rad, 40), r.m(new THREE.MeshStandardMaterial({ map: face.tex, roughness: 0.4 })), g, [0, 0, rad * 0.08]);
  f.castShadow = false;
  r.mesh(new THREE.CircleGeometry(rad, 40), r.m(new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.12, roughness: 0, clearcoat: 1 })), g, [0, 0, rad * 0.16]);
  const needle = new THREE.Group();
  needle.position.z = rad * 0.11;
  r.mesh(new THREE.BoxGeometry(rad * 0.05, rad * 0.8, rad * 0.02), r.m(new THREE.MeshStandardMaterial({ color: '#dc2626' })), needle, [0, rad * 0.35, 0]);
  r.mesh(new THREE.CylinderGeometry(rad * 0.08, rad * 0.08, rad * 0.04, 16), M.machineDark, needle, [0, 0, 0], [Math.PI / 2, 0, 0]);
  g.add(needle);
  parent.add(g);
  /** v: value 0..max */
  const set = (v: number) => {
    needle.rotation.z = -(Math.PI * 0.75 + (Math.min(Math.max(v, 0), max) / max) * Math.PI * 1.5) + Math.PI / 2 + Math.PI;
  };
  set(0);
  return { g, set };
}

/** water / particle stream along a curve as an instanced mesh; update(t, speed) moves the beads */
export function stream(r: Res, M: Mats, curve: THREE.Curve<THREE.Vector3>, count: number, size: number, spread: number, parent: THREE.Object3D, mat?: THREE.Material) {
  const im = new THREE.InstancedMesh(r.g(new THREE.SphereGeometry(size, 8, 6)), mat ?? M.drop, count);
  im.frustumCulled = false;
  parent.add(im);
  const m = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3(1, 1, 1);
  const off = Array.from({ length: count }, (_, i) => new THREE.Vector3((Math.sin(i * 12.9) * 0.5) * spread, (Math.sin(i * 78.2) * 0.5) * spread, (Math.sin(i * 37.7) * 0.5) * spread));
  const update = (t: number, amt: number, fill = 1) => {
    im.visible = amt > 0.01;
    if (!im.visible) return;
    for (let i = 0; i < count; i++) {
      const u = (i / count + t) % 1;
      const vis = u <= fill;
      curve.getPointAt(u, p).add(off[i]);
      s.setScalar(vis ? amt * (0.7 + 0.6 * ((i * 0.37) % 1)) : 0.0001);
      m.compose(p, q, s);
      im.setMatrixAt(i, m);
    }
    im.instanceMatrix.needsUpdate = true;
  };
  return { im, update };
}

/** sparks / chips burst emitter (instanced, deterministic); update(t) with t = emitter time */
export function sparks(r: Res, count: number, mat: THREE.Material, parent: THREE.Object3D, size = 0.012, elong = 3) {
  const geo = r.g(new THREE.BoxGeometry(size, size, size * elong));
  const im = new THREE.InstancedMesh(geo, mat, count);
  im.frustumCulled = false;
  parent.add(im);
  const m = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const life = 0.6;
  const update = (t: number, amt: number, origin: THREE.Vector3, base: THREE.Vector3, cone = 1.2, speed = 2.2, gravity = 6) => {
    im.visible = amt > 0.01;
    if (!im.visible) return;
    for (let i = 0; i < count; i++) {
      const ph = (t / life + i / count) % 1;
      const seed = Math.floor(t / life + i / count) * 131 + i;
      const a = Math.sin(seed * 12.9898) * 43758.5453;
      const b = Math.sin(seed * 78.233) * 12345.678;
      const c = Math.sin(seed * 39.425) * 9876.54;
      dir.set(base.x + (a - Math.floor(a) - 0.5) * cone, base.y + (b - Math.floor(b) - 0.5) * cone, base.z + (c - Math.floor(c) - 0.5) * cone).normalize();
      const tt = ph * life;
      p.copy(origin).addScaledVector(dir, speed * tt);
      p.y -= 0.5 * gravity * tt * tt;
      q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
      s.setScalar(amt * (1 - ph));
      m.compose(p, q, s);
      im.setMatrixAt(i, m);
    }
    im.instanceMatrix.needsUpdate = true;
  };
  return { im, update };
}
