// 20-second "Reverse Engineering" explainer: damaged spur gear -> measurement -> CAD -> comparison -> result.
// Rendered deterministically frame by frame (no real-time clock), 1920x1080 @ 30 fps.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const W = 1920, H = 1080, FPS = 30, DUR = 20;
const out = document.getElementById('out');
out.width = W; out.height = H;
const ctx = out.getContext('2d');

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 400);

scene.add(new THREE.HemisphereLight(0xeef6ff, 0x8aa0b8, 0.7));
const key = new THREE.DirectionalLight(0xffffff, 2.4);
key.position.set(-12, 24, 14);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90 });
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.03;
key.shadow.radius = 4;
scene.add(key);
const rim = new THREE.DirectionalLight(0xcfe3ff, 1.3);
rim.position.set(14, 10, -16);
scene.add(rim);

/* ───────────── helpers ───────────── */
const deg = Math.PI / 180;
const cl = (x) => Math.min(1, Math.max(0, x));
const ss = (a, b, t) => { const x = cl((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const lerp = (a, b, u) => a + (b - a) * u;
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function noise(g, w, h, amp, seed) {
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (hash(i * 0.37 + seed) - 0.5) * amp;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);
}

/* ───────────── gear geometry (involute spur gear, 1 unit = 10 mm) ───────────── */
const MOD = 0.4, Z = 24, PA = 20 * deg;           // m = 4 mm, z = 24, 20° pressure angle
const RP = (MOD * Z) / 2, RA = RP + MOD, RF = RP - 1.25 * MOD, RB = RP * Math.cos(PA);
const inv = (a) => Math.tan(a) - a;
const psi = (r) => Math.PI / (2 * Z) + inv(PA) - inv(Math.acos(RB / Math.max(r, RB + 1e-6)));
const P = (r, a) => new THREE.Vector2(r * Math.cos(a), r * Math.sin(a));
const DAMAGE = { 5: 'broken', 6: 'chip', 7: 'worn' };
const TOOTH = (i) => (i * 2 * Math.PI) / Z;

function gearOutline(damaged) {
  const pts = [];
  const N = 12;
  for (let i = 0; i < Z; i++) {
    const c = TOOTH(i);
    const type = damaged ? DAMAGE[i] : undefined;
    const wf = (r) => (type === 'worn' ? 1 - 0.4 * Math.max(0, (r - (RP - 0.1)) / (RA - RP + 0.1)) : 1);
    const flank = (r, side) => P(r, c + side * psi(r) * wf(r));
    if (type === 'broken') {
      const cut = RP - 0.12;
      for (let k = 0; k <= N; k++) pts.push(flank(RF + ((cut - RF) * k) / N, -1));
      const a0 = c - psi(cut), a1 = c + psi(cut + 0.18);
      for (let k = 1; k < 8; k++) {
        const u = k / 8;
        pts.push(P(cut + 0.02 + 0.2 * u + (hash(i * 31 + k) - 0.5) * 0.16, a0 + (a1 - a0) * u));
      }
      for (let k = N; k >= 0; k--) pts.push(flank(RF + ((cut + 0.18 - RF) * k) / N, 1));
    } else if (type === 'chip') {
      for (let k = 0; k <= N; k++) pts.push(flank(RF + ((RA - RF) * k) / N, -1));
      const aS = c - psi(RA) + 2 * psi(RA) * 0.25;
      const rc = RA - 0.42;
      const aE = c + psi(rc);
      pts.push(P(RA, aS));
      for (let k = 1; k < 6; k++) {
        const u = k / 6;
        pts.push(P(RA + (rc - RA) * u + (hash(i * 17 + k) - 0.5) * 0.07, aS + (aE - aS) * u));
      }
      for (let k = N; k >= 0; k--) pts.push(flank(RF + ((rc - RF) * k) / N, 1));
    } else {
      const top = type === 'worn' ? RA - 0.14 : RA;
      for (let k = 0; k <= N; k++) pts.push(flank(RF + ((top - RF) * k) / N, -1));
      const aL = c - psi(top) * wf(top), aR = c + psi(top) * wf(top);
      for (let k = 1; k < 4; k++) pts.push(P(top, aL + ((aR - aL) * k) / 4));
      for (let k = N; k >= 0; k--) pts.push(flank(RF + ((top - RF) * k) / N, 1));
    }
    const aR0 = c + psi(RF), aN = c + (2 * Math.PI) / Z - psi(RF);
    for (let k = 1; k < 5; k++) pts.push(P(RF, aR0 + ((aN - aR0) * k) / 5));
  }
  return pts;
}
function borePath() {
  const r = 1.5, kw = 0.4, kd = 1.83;             // Ø30 bore, 8 mm keyway
  const yk = Math.sqrt(r * r - kw * kw);
  const p = new THREE.Path();
  p.moveTo(kw, yk); p.lineTo(kw, kd); p.lineTo(-kw, kd); p.lineTo(-kw, yk);
  const a0 = Math.atan2(yk, -kw), a1 = Math.atan2(yk, kw) + 2 * Math.PI;
  for (let k = 1; k <= 64; k++) { const a = a0 + ((a1 - a0) * k) / 64; p.lineTo(r * Math.cos(a), r * Math.sin(a)); }
  return p;
}
function gearGeometries(damaged) {
  const shape = new THREE.Shape(gearOutline(damaged));
  shape.holes.push(borePath());
  let g = new THREE.ExtrudeGeometry(shape, { depth: 2.0, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.035, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -1.0);
  const hubShape = new THREE.Shape();
  hubShape.absarc(0, 0, 2.8, 0, Math.PI * 2, false);
  hubShape.holes.push(borePath());
  let h = new THREE.ExtrudeGeometry(hubShape, { depth: 2.8, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3, curveSegments: 96 });
  h.translate(0, 0, -1.4);
  const ge = new THREE.EdgesGeometry(g, 28), he = new THREE.EdgesGeometry(h, 28);
  g = toCreasedNormals(g, 14 * deg);
  h = toCreasedNormals(h, 14 * deg);
  return { g, h, ge, he };
}

/* ───────────── materials ───────────── */
function turnedFace(g, s, base, dirty) {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let r = 2; r < s * 0.72; r += 1.6) {
    const light = hash(r) > 0.5 ? 255 : 0;
    g.strokeStyle = `rgba(${light},${light},${light},${0.035 + 0.06 * hash(r * 3.1)})`;
    g.lineWidth = 1;
    g.beginPath(); g.arc(s / 2, s / 2, r, 0, Math.PI * 2); g.stroke();
  }
  noise(g, s, s, 12, dirty ? 3 : 1);
  if (dirty) {
    for (let k = 0; k < 80; k++) {
      const x = hash(k * 7.3) * s, y = hash(k * 3.9) * s, rad = 8 + hash(k * 1.7) * 64;
      const grd = g.createRadialGradient(x, y, 0, x, y, rad);
      grd.addColorStop(0, `rgba(118,70,38,${0.1 + 0.25 * hash(k * 9.1)})`);
      grd.addColorStop(1, 'rgba(118,70,38,0)');
      g.fillStyle = grd; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let k = 0; k < 40; k++) {
      const x = hash(k * 5.1 + 2) * s, y = hash(k * 8.7 + 1) * s, rad = 20 + hash(k * 2.3) * 90;
      const grd = g.createRadialGradient(x, y, 0, x, y, rad);
      grd.addColorStop(0, `rgba(40,44,50,${0.08 + 0.16 * hash(k * 4.4)})`);
      grd.addColorStop(1, 'rgba(40,44,50,0)');
      g.fillStyle = grd; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  }
}
const texClean = canvasTex(1024, 1024, (g, s) => turnedFace(g, s, '#dde2e8', false));
const texDirty = canvasTex(1024, 1024, (g, s) => turnedFace(g, s, '#bdb8b0', true));
for (const t of [texClean, texDirty]) { t.repeat.set(1 / 11, 1 / 11); t.offset.set(0.5, 0.5); }

const clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1000);
const matDamaged = new THREE.MeshStandardMaterial({ color: 0xb4b8bc, map: texDirty, metalness: 0.9, roughness: 0.5, transparent: true });
const matDamaged2 = matDamaged.clone(); // for the scene-4 copy
const CAD_BLUE = new THREE.Color(0x7fb0ff), STEEL = new THREE.Color(0xe8edf3);
const matCad = new THREE.MeshStandardMaterial({ color: STEEL.clone(), map: texClean, metalness: 1, roughness: 0.2, clippingPlanes: [clipPlane], clipShadows: true, side: THREE.DoubleSide });

/* ───────────── gears ───────────── */
const geoDamaged = gearGeometries(true);
const geoPerfect = gearGeometries(false);
function makeGear(geo, mat, edgeColor) {
  const holder = new THREE.Group();
  const spinner = new THREE.Group();
  holder.add(spinner);
  const gm = new THREE.Mesh(geo.g, mat), hm = new THREE.Mesh(geo.h, mat);
  for (const m of [gm, hm]) { m.castShadow = true; m.receiveShadow = true; spinner.add(m); }
  const lineMat = new THREE.LineBasicMaterial({ color: edgeColor, transparent: true, opacity: 0, depthWrite: false });
  const edges = new THREE.Group();
  edges.add(new THREE.LineSegments(geo.ge, lineMat), new THREE.LineSegments(geo.he, lineMat));
  spinner.add(edges);
  scene.add(holder);
  return { holder, spinner, solids: [gm, hm], edges, lineMat };
}
const dg = makeGear(geoDamaged, matDamaged, 0x2563eb);      // the physical (damaged) part
const dg2 = makeGear(geoDamaged, matDamaged2, 0x2563eb);    // same part, used beside the CAD model
const cg = makeGear(geoPerfect, matCad, 0x1d4ed8);          // recreated CAD model

const buildDisc = new THREE.Mesh(
  new THREE.RingGeometry(1.5, 5.7, 96),
  new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }),
);
buildDisc.rotation.x = -Math.PI / 2;
scene.add(buildDisc);

/* ───────────── inspection table, grid, shadow floor ───────────── */
const tableTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#c4ccd6'; g.fillRect(0, 0, w, h); noise(g, w, h, 60, 7); });
tableTex.repeat.set(5, 3);
const tableMat = new THREE.MeshStandardMaterial({ map: tableTex, color: 0x5d6d82, roughness: 0.42, metalness: 0.08, transparent: true });
const table = new THREE.Mesh(new THREE.BoxGeometry(46, 1.2, 28), tableMat);
table.position.set(0, -0.6, 0);
table.receiveShadow = true;
scene.add(table);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.ShadowMaterial({ opacity: 0.2 }));
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.004;
floor.receiveShadow = true;
scene.add(floor);
const grid = new THREE.GridHelper(90, 90, 0x60a5fa, 0xbcd5f2);
grid.material.transparent = true;
grid.material.depthWrite = false;
grid.position.y = 0.002;
scene.add(grid);

/* ───────────── digital vernier caliper ───────────── */
const lcdCanvas = document.createElement('canvas');
lcdCanvas.width = 512; lcdCanvas.height = 170;
const lcdTex = new THREE.CanvasTexture(lcdCanvas);
lcdTex.colorSpace = THREE.SRGBColorSpace;
function drawLcd(value) {
  const g = lcdCanvas.getContext('2d');
  g.fillStyle = '#b8c5a6'; g.fillRect(0, 0, 512, 170);
  g.fillStyle = '#1b2216';
  g.font = 'bold 118px Consolas, "Courier New", monospace';
  g.textAlign = 'right'; g.textBaseline = 'middle';
  g.fillText(value, 430, 92);
  g.font = 'bold 40px "Segoe UI", sans-serif';
  g.fillText('mm', 500, 120);
  lcdTex.needsUpdate = true;
}
const scaleTex = canvasTex(2048, 128, (g, w, h) => {
  g.fillStyle = '#e9eef2'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#1f2937'; g.fillStyle = '#1f2937';
  g.font = 'bold 34px "Segoe UI", sans-serif'; g.textAlign = 'center';
  for (let mm = 0; mm <= 260; mm++) {
    const x = (mm / 260) * w;
    const len = mm % 10 === 0 ? 54 : mm % 5 === 0 ? 38 : 24;
    g.lineWidth = mm % 10 === 0 ? 3 : 2;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, len); g.stroke();
    if (mm % 10 === 0 && mm > 0 && mm < 260) g.fillText(String(mm / 10), x, 100);
  }
});
scaleTex.wrapS = scaleTex.wrapT = THREE.ClampToEdgeWrapping;
const caliper = (() => {
  const steel = new THREE.MeshStandardMaterial({ color: 0xe2e7ec, metalness: 1, roughness: 0.24 });
  const plastic = new THREE.MeshStandardMaterial({ color: 0x252a31, metalness: 0.1, roughness: 0.5 });
  const scaleMat = new THREE.MeshStandardMaterial({ map: scaleTex, metalness: 0.7, roughness: 0.3 });
  const root = new THREE.Group();
  const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; root.add(m); return m; };
  box(26, 0.35, 1.6, [steel, steel, scaleMat, steel, steel, steel], 9, 0, 0);
  box(0.9, 0.32, 5.2, steel, -0.45, 0, 3.4);           // fixed outside jaw
  box(0.45, 0.3, 2.0, steel, -0.225, 0, 7.0);
  box(0.35, 0.28, 1.7, steel, -0.175, 0, -1.65);       // fixed inside jaw
  const slider = new THREE.Group();
  root.add(slider);
  const sbox = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; slider.add(m); return m; };
  sbox(0.9, 0.32, 5.2, steel, 0.45, 0, 3.4);             // moving outside jaw (inner face at x = 0)
  sbox(0.45, 0.3, 2.0, steel, 0.225, 0, 7.0);
  sbox(0.35, 0.28, 1.7, steel, 0.175, 0, -1.65);
  sbox(6.0, 0.95, 2.5, plastic, 3.9, 0.22, -0.1);         // electronics housing
  const lcd = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.1), new THREE.MeshBasicMaterial({ map: lcdTex, toneMapped: false }));
  lcd.rotation.x = -Math.PI / 2;
  lcd.position.set(3.3, 0.702, 0.15);
  slider.add(lcd);
  for (const [x, z] of [[5.7, 0.55], [5.7, -0.45]]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 24), new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.4 }));
    b.position.set(x, 0.72, z);
    slider.add(b);
  }
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.28, 32), steel);
  wheel.position.set(1.2, 0, -1.05);
  slider.add(wheel);
  scene.add(root);
  return { root, slider };
})();

/* ───────────── 2D overlay helpers ───────────── */
const FONT = '"Segoe UI", system-ui, sans-serif';
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
function proj(v) {
  const p = v.clone().project(camera);
  return { x: ((p.x + 1) / 2) * W, y: ((1 - p.y) / 2) * H };
}
function toothPoint(gear, i, r = RA, z = 1.05) {
  return gear.spinner.localToWorld(v3(r * Math.cos(TOOTH(i)), r * Math.sin(TOOTH(i)), z));
}
function pill(x, y, text, size, opts = {}) {
  ctx.font = `${opts.weight || 800} ${size}px ${FONT}`;
  const w = ctx.measureText(text).width;
  const padX = size * 0.55, h = size * 1.7;
  const left = opts.align === 'center' ? x - (w + padX * 2) / 2 : opts.align === 'right' ? x - (w + padX * 2) : x;
  ctx.fillStyle = opts.bg || 'rgba(255,255,255,0.92)';
  ctx.beginPath(); ctx.roundRect(left, y - h / 2, w + padX * 2, h, h / 2); ctx.fill();
  if (opts.border) { ctx.strokeStyle = opts.border; ctx.lineWidth = 3; ctx.stroke(); }
  ctx.fillStyle = opts.color || '#0b2545';
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillText(text, left + padX, y + 1);
  return { left, w: w + padX * 2 };
}
function arrowHead(x, y, ang, s) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - s * Math.cos(ang - 0.38), y - s * Math.sin(ang - 0.38));
  ctx.lineTo(x - s * Math.cos(ang + 0.38), y - s * Math.sin(ang + 0.38));
  ctx.closePath(); ctx.fill();
}
function dimension(a, b, off, label, p, color = '#1d4ed8') {
  if (p <= 0) return;
  const A = proj(a), B = proj(b), A2 = proj(a.clone().add(off)), B2 = proj(b.clone().add(off));
  ctx.save();
  ctx.globalAlpha = cl(p * 1.6);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 3;
  ctx.setLineDash([]);
  for (const [s, e] of [[A, A2], [B, B2]]) {
    const dx = e.x - s.x, dy = e.y - s.y, L = Math.hypot(dx, dy) || 1;
    ctx.beginPath(); ctx.moveTo(s.x + (dx / L) * 6, s.y + (dy / L) * 6); ctx.lineTo(e.x + (dx / L) * 14, e.y + (dy / L) * 14); ctx.stroke();
  }
  const M = { x: (A2.x + B2.x) / 2, y: (A2.y + B2.y) / 2 };
  const e = ss(0, 1, p);
  const P1 = { x: lerp(M.x, A2.x, e), y: lerp(M.y, A2.y, e) }, P2 = { x: lerp(M.x, B2.x, e), y: lerp(M.y, B2.y, e) };
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(P1.x, P1.y); ctx.lineTo(P2.x, P2.y); ctx.stroke();
  if (p > 0.85) {
    arrowHead(P1.x, P1.y, Math.atan2(P1.y - M.y, P1.x - M.x), 20);
    arrowHead(P2.x, P2.y, Math.atan2(P2.y - M.y, P2.x - M.x), 20);
  }
  ctx.globalAlpha = cl((p - 0.4) * 2);
  pill(M.x, M.y, label, 30, { align: 'center', color: '#fff', bg: color });
  ctx.restore();
}
function marker(pt, label, color, t0, t, side = 1, lift = 70) {
  const a = cl((t - t0) / 0.35);
  if (a <= 0) return;
  const pulse = 0.5 + 0.5 * Math.sin((t - t0) * Math.PI * 3);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = color; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(pt.x, pt.y, 40 + 10 * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = a * (0.35 - 0.25 * pulse);
  ctx.beginPath(); ctx.arc(pt.x, pt.y, 62 + 16 * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = a;
  if (label) {
    const lx = pt.x + side * 70, ly = pt.y - lift;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(pt.x + side * 32, pt.y - 32); ctx.lineTo(lx, ly); ctx.stroke();
    pill(lx, ly, label, 28, { align: side > 0 ? 'left' : 'right', color: '#fff', bg: color });
  }
  ctx.restore();
}

/* ───────────── timeline ───────────── */
const SCENES = [
  { t0: 0, t1: 4, text: 'Mudhal-la Existing Component-ah Identify Pannuvom' },
  { t0: 4, t1: 8, text: 'Dimensions-ah Measure Panni Analyze Pannuvom' },
  { t0: 8, t1: 13, text: '3D CAD Model-ah Recreate Pannuvom' },
  { t0: 13, t1: 17, text: 'Original Part vs Recreated CAD Model' },
  { t0: 17, t1: 20, text: 'Physical Part to Digital CAD Model' },
];
const CK = [
  [0, { az: -40, el: 38, d: 30, tx: 0, ty: 1.2, tz: 0 }],
  [4, { az: -15, el: 36, d: 15.5, tx: -0.95, ty: 1.6, tz: 3.0 }],
  [4.9, { az: 0, el: 46, d: 28, tx: -2.6, ty: 1.4, tz: 0.6 }],
  [8, { az: 6, el: 44, d: 27, tx: -2.4, ty: 1.4, tz: 0.4 }],
  [13, { az: 48, el: 30, d: 26, tx: -1.6, ty: 0.9, tz: 0.6 }],
  [14, { az: 0, el: 8, d: 37, tx: 0, ty: 5.4, tz: 0 }],
  [17, { az: -9, el: 9, d: 36, tx: 0, ty: 5.4, tz: 0 }],
  [20, { az: 8, el: 12, d: 31, tx: 0, ty: 4.6, tz: 0 }],
];
function cameraAt(t) {
  let i = 0;
  while (i < CK.length - 2 && t > CK[i + 1][0]) i++;
  const [ta, A] = CK[i], [tb, B] = CK[i + 1];
  const u = ss(ta, tb, t);
  const c = {};
  for (const k of Object.keys(A)) c[k] = lerp(A[k], B[k], u);
  const tgt = v3(c.tx, c.ty, c.tz);
  camera.position.set(
    tgt.x + c.d * Math.cos(c.el * deg) * Math.sin(c.az * deg),
    tgt.y + c.d * Math.sin(c.el * deg),
    tgt.z + c.d * Math.cos(c.el * deg) * Math.cos(c.az * deg),
  );
  camera.lookAt(tgt);
}
const PHI4 = -195 * deg;       // damaged teeth face the scene-1 close-up; a tooth lies on the OD line
const PHIA = -35 * deg;
const spin4 = (t) => PHIA + 0.2 * (t - 15);
function spinAt(t) {
  if (t < 4) return PHI4 + 0.28 * (t - 4);
  if (t < 13) return PHI4;
  if (t < 14) return lerp(PHI4, spin4(14), ss(13, 14, t));
  if (t < 17) return spin4(t);
  return spin4(t) + 0.12 * (t - 17) ** 2;
}
const qFlat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
const qUp = (yaw, tilt = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, yaw, 0, 'YXZ'));
const FLAT_POS = v3(0, 1.47, 0);
function setOpacity(gear, mat, o) {
  mat.opacity = o;
  for (const m of gear.solids) m.visible = o > 0.01;
}

/* ───────────── frame ───────────── */
function drawFrame(t) {
  cameraAt(t);
  const phi = spinAt(t);

  // table → CAD floor
  const tableO = 1 - ss(8, 8.7, t);
  tableMat.opacity = tableO;
  table.visible = tableO > 0.01;
  floor.visible = t >= 8;
  grid.material.opacity = 0.85 * ss(8.2, 9, t) * (1 - 0.6 * ss(17, 18.5, t));
  grid.visible = t >= 8.2;

  // damaged physical part (scenes 1–3)
  dg.holder.position.copy(FLAT_POS);
  dg.holder.quaternion.copy(qFlat);
  dg.spinner.rotation.z = phi;
  setOpacity(dg, matDamaged, t < 8 ? 1 : 1 - ss(8, 8.8, t));
  dg.lineMat.opacity = ss(8, 8.8, t) * (1 - ss(8.8, 9.8, t));
  dg.edges.visible = dg.lineMat.opacity > 0.01;
  dg.holder.visible = t < 9.9;

  // the same damaged part beside the CAD model (scenes 4–5)
  dg2.holder.visible = t >= 13;
  dg2.holder.position.set(lerp(-9.5, -6.4, ss(13, 14, t)) - 3.5 * ss(17, 17.7, t), 5.6, 0);
  dg2.holder.quaternion.copy(qUp(0.28));
  dg2.spinner.rotation.z = phi;
  setOpacity(dg2, matDamaged2, ss(13, 13.9, t) * (1 - ss(17, 17.6, t)));
  dg2.edges.visible = false;

  // recreated CAD model
  cg.holder.visible = t >= 8.8;
  cg.spinner.rotation.z = phi;
  cg.lineMat.opacity = ss(8.8, 9.8, t) * (1 - 0.85 * ss(11.8, 12.8, t)) * (1 - ss(12.8, 13.5, t));
  cg.edges.visible = cg.lineMat.opacity > 0.01;
  const building = t >= 9.8 && t < 12.1;
  const yCut = t < 9.8 ? -1 : lerp(-0.05, 3.0, ss(9.8, 12, t));
  clipPlane.constant = t < 12.1 ? yCut : 1000;
  for (const m of cg.solids) m.visible = t >= 9.8;
  buildDisc.visible = building;
  buildDisc.position.y = yCut;
  buildDisc.material.opacity = 0.3 * (1 - ss(11.6, 12, t));
  const toSteel = ss(11.6, 12.6, t);
  matCad.color.copy(CAD_BLUE).lerp(STEEL, toSteel);
  matCad.metalness = lerp(0.55, 1, toSteel);
  matCad.roughness = lerp(0.32, 0.2, toSteel);
  if (t < 13) {
    cg.holder.position.copy(FLAT_POS);
    cg.holder.quaternion.copy(qFlat);
  } else if (t < 17) {
    const u = ss(13, 14, t);
    cg.holder.position.lerpVectors(FLAT_POS, v3(6.4, 5.6, 0), u);
    cg.holder.quaternion.copy(qFlat).slerp(qUp(-0.28), u);
  } else {
    const u = ss(17, 17.9, t);
    cg.holder.position.lerpVectors(v3(6.4, 5.6, 0), v3(0, 6.3, 0), u);
    cg.holder.quaternion.copy(qUp(-0.28 + 0.55 * ss(17, 20, t), -0.14 * ss(17, 18.5, t)));
  }

  // caliper (scene 2)
  const inA = ss(4.0, 4.7, t), outA = ss(6.1, 6.8, t);
  caliper.root.visible = t >= 4 && t < 6.85;
  const jaw = lerp(12.4, 10.4, ss(4.8, 5.6, t));
  caliper.slider.position.x = jaw;
  caliper.root.position.set(-5.2, 1.47 + 4 * (1 - inA) + 4 * outA, lerp(-20, -7.6, inA) - 12 * outA);
  drawLcd((jaw * 10).toFixed(2));

  scene.updateMatrixWorld(true);
  renderer.render(scene, camera);

  /* ── compose ── */
  ctx.clearRect(0, 0, W, H);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#f5faff'); bg.addColorStop(1, '#cfe3fa');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  if (t > 16.5) {
    const glow = ctx.createRadialGradient(W / 2, H * 0.45, 40, W / 2, H * 0.45, 900);
    glow.addColorStop(0, `rgba(255,255,255,${0.95 * ss(16.8, 18, t)})`);
    glow.addColorStop(0.5, `rgba(214,233,255,${0.5 * ss(16.8, 18, t)})`);
    glow.addColorStop(1, 'rgba(191,219,254,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
  }
  ctx.strokeStyle = 'rgba(37,99,235,0.07)'; ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.drawImage(renderer.domElement, 0, 0);

  // scene 1: damage markers
  if (t < 4.1) {
    const fade = 1 - ss(3.85, 4.05, t);
    ctx.save(); ctx.globalAlpha = fade;
    marker(proj(toothPoint(dg, 5)), 'Tooth Udainjirukku', '#dc2626', 2.0, t, -1, 90);
    marker(proj(toothPoint(dg, 6)), 'Chip Aagirukku', '#dc2626', 2.35, t, -1, 190);
    marker(proj(toothPoint(dg, 7, RA - 0.1)), 'Theinjirukku (Wear)', '#ea580c', 2.7, t, 1, 110);
    ctx.restore();
  }

  // scene 2: dimensions + measured values
  if (t >= 5.5 && t < 8.15) {
    const f = 1 - ss(7.85, 8.05, t);
    ctx.save(); ctx.globalAlpha = f;
    const top = FLAT_POS.y + 1.05;
    dimension(v3(-RA, top, 0), v3(RA, top, 0), v3(0, 0, 6.6), 'Ø104.00 (OD)', ss(5.6, 6.2, t));
    dimension(v3(RA, FLAT_POS.y - 1.05, 0), v3(RA, top, 0), v3(2.0, 0, 0), '20.00 (Face Width)', ss(6.3, 6.8, t));
    dimension(v3(-1.5, FLAT_POS.y + 1.46, 0), v3(1.5, FLAT_POS.y + 1.46, 0), v3(0, 0, -3.6), 'Ø30.00 (Bore)', ss(6.7, 7.2, t), '#0e7490');
    const aT = -45 * deg, dp = Math.PI / (2 * Z);
    const tp = (a) => v3(RP * Math.cos(a), top, -RP * Math.sin(a));
    dimension(tp(aT - dp), tp(aT + dp), v3(Math.cos(aT) * 2.4, 0, -Math.sin(aT) * 2.4), '6.28 (Tooth Thickness)', ss(7.0, 7.45, t), '#7c3aed');
    ctx.restore();
    // values panel
    const pa = ss(5.6, 6.0, t) * f;
    if (pa > 0) {
      ctx.save(); ctx.globalAlpha = pa;
      const x = 64, y = 560, w = 560, h = 420;
      ctx.fillStyle = 'rgba(255,255,255,0.93)';
      ctx.shadowColor = 'rgba(15,40,80,0.25)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16;
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 28); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#1d4ed8'; ctx.font = `800 26px ${FONT}`; ctx.textBaseline = 'middle';
      ctx.fillText('MEASURE PANNA VALUES', x + 36, y + 50);
      const rows = [
        ['OD (Outside Diameter)', 'Ø104.00 mm', 5.8],
        ['Face Width', '20.00 mm', 6.4],
        ['Bore Diameter', 'Ø30.00 mm', 6.8],
        ['Tooth Thickness', '6.28 mm', 7.1],
        ['Teeth Count (z)', '24', 7.3],
      ];
      rows.forEach(([k, v, t0], i) => {
        const ra = cl((t - t0) / 0.3);
        ctx.globalAlpha = pa * ra;
        const ry = y + 104 + i * 54;
        ctx.fillStyle = '#334155'; ctx.font = `600 27px ${FONT}`; ctx.textAlign = 'left';
        ctx.fillText(k, x + 36, ry);
        ctx.fillStyle = '#0b2545'; ctx.font = `800 28px Consolas, monospace`; ctx.textAlign = 'right';
        ctx.fillText(v, x + w - 36, ry);
        ctx.textAlign = 'left';
      });
      ctx.globalAlpha = pa * cl((t - 7.5) / 0.3);
      ctx.fillStyle = '#eaf2ff'; ctx.beginPath(); ctx.roundRect(x + 24, y + h - 84, w - 48, 60, 16); ctx.fill();
      ctx.fillStyle = '#1d4ed8'; ctx.font = `800 26px ${FONT}`;
      ctx.fillText('Module m = OD ÷ (z + 2) = 104 ÷ 26 = 4', x + 44, y + h - 53);
      ctx.restore();
    }
  }

  // scene 3: CAD feature steps + repaired teeth
  if (t >= 8.6 && t < 13.2) {
    const f = ss(8.6, 9.0, t) * (1 - ss(12.9, 13.15, t));
    ctx.save(); ctx.globalAlpha = f;
    const steps = [
      ['Sketch', 'Involute Tooth Profile', 8.8],
      ['Extrude', 'Face Width 20 mm', 9.8],
      ['Circular Pattern', 'z = 24 Teeth', 10.8],
      ['Cut', 'Bore Ø30 + Keyway', 11.5],
    ];
    steps.forEach(([a, b, t0], i) => {
      const on = cl((t - t0) / 0.3);
      const y = 600 + i * 92;
      ctx.globalAlpha = f * (0.35 + 0.65 * on);
      ctx.fillStyle = on > 0.5 ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.6)';
      ctx.beginPath(); ctx.roundRect(64, y, 560, 72, 20); ctx.fill();
      ctx.fillStyle = on > 0.5 ? '#2563eb' : '#94a3b8';
      ctx.beginPath(); ctx.arc(104, y + 36, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = `800 22px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(on > 0.95 ? '✓' : String(i + 1), 104, y + 37);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#0b2545'; ctx.font = `800 28px ${FONT}`;
      ctx.fillText(a, 140, y + 36);
      const aw = ctx.measureText(a).width;
      ctx.fillStyle = '#475569'; ctx.font = `600 25px ${FONT}`;
      ctx.fillText('— ' + b, 150 + aw, y + 37);
    });
    ctx.restore();
    if (t >= 9.0 && t < 10.6) {
      ctx.save(); ctx.globalAlpha = 1 - ss(10.2, 10.6, t);
      marker(proj(toothPoint(cg, 6)), 'Teeth Correct-ah Form Aagudhu', '#16a34a', 9.0, t, 1);
      ctx.restore();
    }
  }

  // axis triad (CAD feel)
  if (t >= 8.4 && t < 17.2) {
    const a = ss(8.4, 8.9, t) * (1 - ss(16.8, 17.2, t));
    const o = v3(0, 0, 0), O = { x: 1800, y: 960 };
    const base = proj(camera.position.clone().add(camera.getWorldDirection(v3(0, 0, 0)).multiplyScalar(10)));
    ctx.save(); ctx.globalAlpha = a; ctx.lineWidth = 5; ctx.font = `800 22px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const fwd = camera.position.clone().add(camera.getWorldDirection(v3(0, 0, 0)).multiplyScalar(10));
    for (const [dir, col, name] of [[v3(1, 0, 0), '#ef4444', 'X'], [v3(0, 1, 0), '#22c55e', 'Y'], [v3(0, 0, 1), '#3b82f6', 'Z']]) {
      const e = proj(fwd.clone().add(dir.multiplyScalar(0.9)));
      const dx = e.x - base.x, dy = e.y - base.y;
      ctx.strokeStyle = col; ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(O.x, O.y); ctx.lineTo(O.x + dx, O.y + dy); ctx.stroke();
      ctx.fillText(name, O.x + dx * 1.3, O.y + dy * 1.3);
    }
    void o;
    ctx.restore();
  }

  // scene 4: labels + differences
  if (t >= 13.5 && t < 17.3) {
    const f = ss(13.6, 14.1, t) * (1 - ss(16.9, 17.25, t));
    ctx.save(); ctx.globalAlpha = f;
    const lp = proj(v3(dg2.holder.position.x, -0.2, 0)), rp = proj(v3(cg.holder.position.x, -0.2, 0));
    pill(lp.x, lp.y + 40, 'Original Part', 34, { align: 'center', color: '#fff', bg: '#475569' });
    pill(rp.x, rp.y + 40, 'Recreated CAD Model', 34, { align: 'center', color: '#fff', bg: '#2563eb' });
    marker(proj(toothPoint(dg2, 6)), 'Teeth Damage Irukku', '#dc2626', 14.4, t, -1);
    marker(proj(toothPoint(cg, 6)), 'Correct Teeth Profile', '#16a34a', 14.7, t, 1);
    ctx.restore();
  }

  // captions
  const sc = SCENES.find((s) => t >= s.t0 && t < s.t1) || SCENES[4];
  const idx = SCENES.indexOf(sc);
  const ca = ss(sc.t0 + 0.1, sc.t0 + 0.45, t) * (idx < 4 ? 1 - ss(sc.t1 - 0.3, sc.t1 - 0.05, t) : 1);
  const slide = (1 - ss(sc.t0 + 0.1, sc.t0 + 0.5, t)) * 40;
  if (idx < 4) {
    ctx.save(); ctx.globalAlpha = ca;
    ctx.font = `800 52px ${FONT}`;
    const tw = ctx.measureText(sc.text).width;
    const x = 64 - slide, y = 64;
    ctx.fillStyle = 'rgba(255,255,255,0.93)';
    ctx.shadowColor = 'rgba(15,40,80,0.22)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 14;
    ctx.beginPath(); ctx.roundRect(x, y, tw + 150, 118, 26); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#2563eb';
    ctx.beginPath(); ctx.roundRect(x, y, 12, 118, [26, 0, 0, 26]); ctx.fill();
    ctx.fillStyle = '#2563eb'; ctx.font = `800 22px ${FONT}`; ctx.textBaseline = 'middle';
    ctx.fillText(`STEP 0${idx + 1} / 05`, x + 44, y + 32);
    ctx.fillStyle = '#0b2545'; ctx.font = `800 52px ${FONT}`;
    ctx.fillText(sc.text, x + 44, y + 78);
    ctx.restore();
    ctx.save(); ctx.globalAlpha = 1 - ss(16.6, 17, t);
    pill(W - 64, 92, 'Reverse Engineering • Spur Gear', 26, { align: 'right', color: '#1d4ed8', bg: 'rgba(255,255,255,0.85)' });
    ctx.restore();
  } else {
    ctx.save(); ctx.globalAlpha = ss(17.4, 18.0, t);
    const y = H - 150 + (1 - ss(17.4, 18.1, t)) * 40;
    pill(W / 2, y - 92, 'REVERSE ENGINEERING', 26, { align: 'center', color: '#fff', bg: '#2563eb' });
    ctx.shadowColor = 'rgba(15,40,80,0.25)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16;
    pill(W / 2, y, sc.text, 64, { align: 'center', color: '#0b2545', bg: 'rgba(255,255,255,0.95)' });
    ctx.restore();
  }

  // vignette + scene-cut flashes
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.05);
  vg.addColorStop(0, 'rgba(15,40,80,0)'); vg.addColorStop(1, 'rgba(15,40,80,0.16)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  let flash = t < 0.5 ? 1 - t / 0.5 : 0;
  for (const c of [4, 8, 13, 17]) flash = Math.max(flash, 0.5 * (1 - Math.abs(t - c) / 0.22));
  if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash})`; ctx.fillRect(0, 0, W, H); }
}

window.renderAt = (t) => { drawFrame(t); return 'ok'; };
window.renderAll = async (from = 0, to = FPS * DUR) => {
  for (let i = from; i < to; i++) {
    drawFrame(i / FPS);
    const blob = await new Promise((r) => out.toBlob(r, 'image/jpeg', 0.93));
    await fetch(`/frame?i=${i}`, { method: 'POST', body: blob });
    window.__progress = i;
  }
  window.__done = true;
  return 'done';
};
drawFrame(0.6);
window.__ready = true;
