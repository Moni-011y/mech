// "Specialized Wheelchair – Foldable X-Linkage" patent-innovation video.
// Rendered deterministically frame by frame (no real-time clock), 1920x1080 @ 30 fps.
// Scene lengths come from audio/wc_timing.json (built from the real voice-over clip lengths),
// so every narration line plays in full and every motion finishes inside its own scene.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const TIMING = await (await fetch('/audio/wc_timing.json')).json();
const S = TIMING.start, E = TIMING.end, VO = TIMING.voice, DUR = TIMING.total;
const W = 1920, H = 1080, FPS = 30;

const out = document.getElementById('out');
out.width = W; out.height = H;
const ctx = out.getContext('2d');

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 50);

scene.add(new THREE.HemisphereLight(0xf4f9ff, 0x9db4cc, 0.6));
const key = new THREE.DirectionalLight(0xffffff, 2.2);
key.position.set(1.6, 3.2, 1.8);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 0.5, far: 8 });
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.01;
key.shadow.radius = 5;
scene.add(key);
const rim = new THREE.DirectionalLight(0xcfe3ff, 1.0);
rim.position.set(-2.5, 1.8, -2.2);
scene.add(rim);

/* ───────────── helpers ───────────── */
const cl = (x) => Math.min(1, Math.max(0, x));
const ss = (a, b, t) => { const x = cl((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const lerp = (a, b, u) => a + (b - a) * u;
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const Y_AXIS = v3(0, 1, 0);

function rodTransform(a, b, obj) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  obj.position.copy(a).add(b).multiplyScalar(0.5);
  obj.quaternion.setFromUnitVectors(Y_AXIS, dir.normalize());
  obj.scale.set(1, len, 1);
}
const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 20);
function rod(parent, a, b, r, mat) {
  const m = new THREE.Mesh(unitCyl, mat);
  m.castShadow = true;
  rodTransform(v3(...a), v3(...b), m);
  m.scale.x = m.scale.z = r;
  parent.add(m);
  return m;
}
function dynRod(parent, r, mat) {
  const m = new THREE.Mesh(unitCyl, mat);
  m.castShadow = true;
  m.userData.r = r;
  parent.add(m);
  return m;
}
function setRod(m, a, b) {
  rodTransform(a, b, m);
  m.scale.x = m.scale.z = m.userData.r;
}
function bend(parent, pts, r, mat) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => v3(...p)), false, 'centripetal', 0.5);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, r, 16, false), mat);
  m.castShadow = true;
  parent.add(m);
  return m;
}
function rbox(parent, [w, h, d], radius, mat, [x, y, z]) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, radius), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  parent.add(m);
  return m;
}
function cyl(parent, axis, [x, y, z], r, len, mat, seg = 24) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), mat);
  m.position.set(x, y, z);
  if (axis === 'x') m.rotation.z = Math.PI / 2;
  if (axis === 'z') m.rotation.x = Math.PI / 2;
  m.castShadow = true;
  parent.add(m);
  return m;
}
function torus(parent, R, r, mat, z = 0) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(R, r, 18, 120), mat);
  m.position.z = z;
  m.castShadow = true;
  parent.add(m);
  return m;
}

/* ───────────── materials: "other" parts can fade, "focus" (X-linkage) can glow ───────────── */
function makeMats() {
  return {
    frame: new THREE.MeshPhysicalMaterial({ color: 0x33475f, metalness: 0.78, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.25 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xe3eaf2, metalness: 1, roughness: 0.16 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x1b1f26, roughness: 0.82 }),
    fabric: new THREE.MeshStandardMaterial({ color: 0x233042, roughness: 0.95 }),
    foam: new THREE.MeshStandardMaterial({ color: 0x2b3a4e, roughness: 0.78 }),
    plastic: new THREE.MeshStandardMaterial({ color: 0x141b26, metalness: 0.1, roughness: 0.45 }),
    accent: new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.55, roughness: 0.3 }),
    guard: new THREE.MeshPhysicalMaterial({ color: 0x1e293b, metalness: 0.2, roughness: 0.3, transparent: true, opacity: 0.55 }),
  };
}
const M = makeMats();   // everything except the mechanism
const F = makeMats();   // the folding X-linkage
const GLOW = new THREE.Color(0x38bdf8);
for (const m of Object.values(F)) { m.emissive = GLOW.clone(); m.emissiveIntensity = 0; }

/* ───────────── geometry (metres; x width, y up, z forward) ───────────── */
const OPEN_W = 0.235, FOLD_W = 0.075, WHEEL_OUT = 0.06;
const X_BOTTOM = 0.215, X_TOP_OPEN = 0.48, XZ = 0.03;
const X_HALF = Math.hypot(OPEN_W, (X_TOP_OPEN - X_BOTTOM) / 2);
const SLING = OPEN_W;
const widthMm = (w) => Math.round((w + WHEEL_OUT + 0.016) * 2 * 1000);

const chair = new THREE.Group();
scene.add(chair);

function buildSide(s) {
  const g = new THREE.Group();
  chair.add(g);
  // side frame
  bend(g, [[0, 0.2, -0.165], [0, 0.55, -0.214], [0, 0.86, -0.258], [0, 0.905, -0.29], [0, 0.915, -0.345]], 0.0127, M.frame);
  rod(g, [0, 0.2, -0.165], [0, 0.2, 0.3], 0.0127, M.frame);
  rod(g, [0, 0.2, 0.3], [0, 0.445, 0.262], 0.0127, M.frame);
  rod(g, [0, 0.445, 0.262], [0, 0.445, -0.2], 0.0127, M.frame);
  rod(g, [0, 0.2, 0.05], [0, 0.445, -0.06], 0.009, M.frame);
  rod(g, [0, 0.215, 0.29], [0, 0.25, 0.33], 0.011, M.frame);
  rbox(g, [0.012, 0.085, 0.1], 0.004, M.frame, [s * 0.014, 0.3, -0.14]);
  rod(g, [0, 0.2, -0.13], [0, 0.27, -0.14], 0.009, M.frame);
  for (const z of [-0.1, 0.16]) rbox(g, [0.034, 0.022, 0.045], 0.006, M.accent, [0, 0.462, z]);
  cyl(g, 'z', [0, 0.915, -0.335], 0.017, 0.1, M.foam);

  // rear wheel
  const wheel = new THREE.Group();
  wheel.position.set(s * WHEEL_OUT, 0.305, -0.13);
  wheel.rotation.y = Math.PI / 2;
  g.add(wheel);
  const spin = new THREE.Group();
  wheel.add(spin);
  torus(spin, 0.288, 0.017, M.rubber);
  torus(spin, 0.27, 0.011, M.chrome);
  for (let i = 0; i < 24; i++) {
    const ah = (i / 24) * Math.PI * 2;
    const fl = i % 2 === 0 ? 0.022 : -0.022;
    const ar = ah + (i % 4 < 2 ? 0.42 : -0.42);
    rod(spin, [Math.cos(ah) * 0.034, Math.sin(ah) * 0.034, fl], [Math.cos(ar) * 0.266, Math.sin(ar) * 0.266, 0], 0.0016, M.chrome);
  }
  cyl(spin, 'z', [0, 0, 0], 0.036, 0.05, M.chrome, 28);
  torus(spin, 0.258, 0.0095, M.chrome, s * 0.042);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    rod(spin, [Math.cos(a) * 0.268, Math.sin(a) * 0.268, 0], [Math.cos(a) * 0.258, Math.sin(a) * 0.258, s * 0.042], 0.0045, M.chrome);
  }
  cyl(wheel, 'z', [0, 0, s * 0.05], 0.014, 0.02, M.accent);

  // caster
  const caster = new THREE.Group();
  caster.position.z = 0.33;
  g.add(caster);
  cyl(caster, 'y', [0, 0.268, 0], 0.02, 0.07, M.frame);
  cyl(caster, 'y', [0, 0.307, 0], 0.022, 0.01, M.plastic);
  const fork = new THREE.Group();
  fork.position.y = 0.232;
  caster.add(fork);
  rbox(fork, [0.068, 0.012, 0.075], 0.004, M.chrome, [0, 0, -0.022]);
  for (const x of [-0.026, 0.026]) rbox(fork, [0.007, 0.15, 0.03], 0.003, M.chrome, [x, -0.07, -0.04]);
  const cw = new THREE.Group();
  cw.position.set(0, -0.137, -0.04);
  fork.add(cw);
  cyl(cw, 'x', [0, 0, 0], 0.095, 0.032, M.rubber, 40);
  cyl(cw, 'x', [0, 0, 0], 0.06, 0.036, M.chrome, 6);

  // footrest
  const fx = -s * 0.012;
  rod(g, [fx, 0.445, 0.262], [fx, 0.3, 0.335], 0.0115, M.frame);
  cyl(g, 'x', [0, 0.445, 0.262], 0.016, 0.04, M.accent);
  rod(g, [fx, 0.33, 0.32], [fx, 0.15, 0.405], 0.0095, M.chrome);
  const plate = new THREE.Group();
  plate.position.set(fx, 0.142, 0.43);
  g.add(plate);
  rbox(plate, [0.15, 0.012, 0.115], 0.005, M.plastic, [-s * 0.075, 0, 0]);
  cyl(plate, 'z', [0, 0, 0], 0.008, 0.12, M.chrome);

  // armrest + guard
  rod(g, [s * 0.012, 0.445, -0.1], [s * 0.012, 0.7, -0.1], 0.011, M.frame);
  rod(g, [s * 0.012, 0.445, 0.16], [s * 0.012, 0.7, 0.16], 0.011, M.frame);
  rbox(g, [0.055, 0.036, 0.3], 0.014, M.foam, [s * 0.012, 0.72, 0.03]);
  rbox(g, [0.004, 0.17, 0.25], 0.002, M.guard, [s * 0.03, 0.56, 0.02]);

  // wheel lock
  rbox(g, [0.03, 0.04, 0.07], 0.006, M.plastic, [s * 0.022, 0.43, 0.2]);
  rbox(g, [0.022, 0.03, 0.022], 0.004, M.chrome, [s * 0.052, 0.405, 0.172]);
  rod(g, [s * 0.03, 0.43, 0.21], [s * 0.045, 0.53, 0.285], 0.006, M.chrome);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.014, 16, 12), M.rubber);
  knob.position.set(s * 0.045, 0.535, 0.29);
  g.add(knob);

  // anti-tip
  rod(g, [0, 0.21, -0.17], [0, 0.125, -0.465], 0.0105, M.chrome);
  rbox(g, [0.03, 0.05, 0.02], 0.004, M.plastic, [0, 0.1, -0.475]);
  cyl(g, 'x', [0, 0.065, -0.48], 0.025, 0.022, M.rubber);

  return { g, spin, cw, fork, plate, s };
}
const sides = [buildSide(1), buildSide(-1)];

// X-linkage (focus materials)
const xl = new THREE.Group();
chair.add(xl);
const memA = dynRod(xl, 0.0115, F.frame);
const memB = dynRod(xl, 0.0115, F.frame);
const pivot = new THREE.Group();
xl.add(pivot);
cyl(pivot, 'z', [0, 0, 0], 0.014, 0.07, F.accent);
cyl(pivot, 'z', [0, 0, 0.038], 0.02, 0.006, F.chrome, 6);
const bushL = cyl(xl, 'z', [0, 0, 0], 0.016, 0.04, F.accent);
const bushR = cyl(xl, 'z', [0, 0, 0], 0.016, 0.04, F.accent);
const rails = [-1, 1].map(() => {
  const r = new THREE.Group();
  xl.add(r);
  cyl(r, 'z', [0, 0, 0.04], 0.0135, 0.44, F.frame);
  cyl(r, 'z', [0, 0, 0.262], 0.0145, 0.012, F.plastic);
  cyl(r, 'z', [0, 0, -0.182], 0.0145, 0.012, F.plastic);
  return r;
});

// seat halves (sling + cushion) and backrest halves
const seatHalves = [1, -1].map((s) => {
  const h = new THREE.Group();
  chair.add(h);
  rbox(h, [SLING, 0.012, 0.43], 0.005, M.fabric, [-s * SLING / 2, 0, 0]);
  rbox(h, [SLING - 0.01, 0.05, 0.41], 0.02, M.foam, [-s * (SLING / 2 + 0.003), 0.031, 0.005]);
  return { h, s };
});
const back = new THREE.Group();
back.position.set(0, 0.69, -0.233);
back.rotation.x = -0.14;
chair.add(back);
const backHalves = [1, -1].map((s) => {
  const h = new THREE.Group();
  back.add(h);
  rbox(h, [SLING, 0.36, 0.014], 0.006, M.fabric, [-s * SLING / 2, 0, 0.004]);
  rbox(h, [SLING - 0.02, 0.15, 0.03], 0.012, M.foam, [-s * (SLING / 2 + 0.006), -0.08, 0.024]);
  return { h, s };
});

/* ───────────── floor: CAD grid + soft shadow ───────────── */
const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: 0.22 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);
const grid = new THREE.GridHelper(12, 120, 0x7fb0e0, 0xc4dbf2);
grid.material.transparent = true;
grid.material.opacity = 0.75;
grid.material.depthWrite = false;
grid.position.y = 0.001;
scene.add(grid);

/* ───────────── timeline ───────────── */
const foldAt = (t) => ss(S[2] + 0.8, E[2] - 1.4, t) - ss(S[4] + 0.5, S[4] + 6.5, t);
const ghostAt = (t) => ss(S[1] + 0.3, S[1] + 1.3, t) - 0.6 * ss(S[2], S[2] + 0.8, t) - 0.4 * ss(S[4] + 0.2, S[4] + 1.4, t);
const spinAt = (t) => 0.55 * Math.min(t, E[0]); // wheels roll gently through scene 1, then rest

// camera keys in spherical form around a target: azimuth (deg, 0 = front), elevation (deg), radius
const CAM = [
  { t: 0, az: 64, el: 18, r: 2.75, tg: [0, 0.45, 0] },
  { t: E[0] - 0.4, az: 30, el: 14, r: 2.6, tg: [0, 0.45, 0] },
  { t: S[1] + 1.6, az: 32, el: 8, r: 1.55, tg: [0, 0.4, 0.03] },
  { t: E[1] - 0.2, az: 22, el: 7, r: 1.45, tg: [0, 0.42, 0.03] },
  { t: S[2] + 1.4, az: 8, el: 12, r: 2.9, tg: [0, 0.46, 0] },
  { t: E[2], az: 3, el: 12, r: 2.8, tg: [0, 0.48, 0] },
  { t: S[3] + 4, az: 45, el: 20, r: 2.65, tg: [0, 0.48, 0] },
  { t: S[3] + 8.4, az: 100, el: 18, r: 2.6, tg: [0, 0.48, 0] },
  { t: E[3] - 0.2, az: -30, el: 14, r: 2.8, tg: [0, 0.45, 0] },
  { t: S[4] + 5.6, az: 18, el: 15, r: 2.85, tg: [0, 0.42, 0] },
  { t: S[4] + 8.6, az: 40, el: 16, r: 2.95, tg: [0, 0.24, 0] },
  { t: DUR, az: 48, el: 16, r: 3.05, tg: [0, 0.24, 0] },
];
function cameraAt(t) {
  let i = CAM.findIndex((k) => k.t > t);
  if (i === -1) i = CAM.length - 1;
  const k1 = CAM[i], k0 = CAM[Math.max(0, i - 1)];
  const u = k1.t === k0.t ? 1 : ss(k0.t, k1.t, t);
  const az = THREE.MathUtils.degToRad(lerp(k0.az, k1.az, u));
  const el = THREE.MathUtils.degToRad(lerp(k0.el, k1.el, u));
  const r = lerp(k0.r, k1.r, u);
  const tg = v3(lerp(k0.tg[0], k1.tg[0], u), lerp(k0.tg[1], k1.tg[1], u), lerp(k0.tg[2], k1.tg[2], u));
  camera.position.set(tg.x + r * Math.cos(el) * Math.sin(az), tg.y + r * Math.sin(el), tg.z + r * Math.cos(el) * Math.cos(az));
  camera.lookAt(tg);
}

/* ───────────── 2D overlay helpers ───────────── */
const FONT = '"Segoe UI", system-ui, sans-serif';
function proj(v) {
  const p = v.clone().project(camera);
  return { x: ((p.x + 1) / 2) * W, y: ((1 - p.y) / 2) * H };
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
  ctx.lineTo(x - s * Math.cos(ang - 0.4), y - s * Math.sin(ang - 0.4));
  ctx.lineTo(x - s * Math.cos(ang + 0.4), y - s * Math.sin(ang + 0.4));
  ctx.closePath(); ctx.fill();
}
/** leader-line callout from a 3D point: dot, elbow line, label */
function callout(p3, text, t0, t, dir = 1, color = '#0284c7', dy = -90) {
  const a = ss(t0, t0 + 0.45, t);
  if (a <= 0) return;
  const P = proj(p3);
  const ex = P.x + dir * 70, ey = P.y + dy;
  const lx = ex + dir * 40;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(P.x, P.y, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(P.x, P.y, 4, 0, Math.PI * 2); ctx.fill();
  const g = ss(t0, t0 + 0.35, t);
  ctx.beginPath(); ctx.moveTo(P.x, P.y); ctx.lineTo(lerp(P.x, ex, g), lerp(P.y, ey, g));
  if (g >= 1) ctx.lineTo(lx, ey);
  ctx.stroke();
  if (g >= 1) {
    ctx.shadowColor = 'rgba(15,40,80,0.22)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    pill(dir > 0 ? lx : lx, ey, text, 30, { align: dir > 0 ? 'left' : 'right', color: '#fff', bg: color });
  }
  ctx.restore();
}

/* ───────────── frame ───────────── */
const tmpA = v3(0, 0, 0), tmpB = v3(0, 0, 0);
function drawFrame(t) {
  cameraAt(t);
  const fold = foldAt(t);
  const w = lerp(OPEN_W, FOLD_W, fold);
  const top = X_BOTTOM + 2 * Math.sqrt(Math.max(0, X_HALF * X_HALF - w * w));
  const phi = Math.acos(Math.min(1, w / SLING));
  const ghost = ghostAt(t);
  const glow = Math.min(1, ghost * 1.6) * (0.6 + 0.25 * Math.sin(t * 4));
  const spin = spinAt(t);

  for (const sd of sides) {
    sd.g.position.x = sd.s * w;
    sd.spin.rotation.z = spin * sd.s;
    sd.cw.rotation.x = spin * (0.305 / 0.095);
    const f = ss(0, 1, Math.min(1, fold * 2.2));
    sd.plate.rotation.z = -sd.s * f * Math.PI * 0.47;
  }
  setRod(memA, tmpA.set(w, X_BOTTOM, XZ), tmpB.set(-w, top, XZ));
  setRod(memB, tmpA.set(-w, X_BOTTOM, XZ + 0.026), tmpB.set(w, top, XZ + 0.026));
  pivot.position.set(0, (X_BOTTOM + top) / 2, XZ + 0.013);
  bushL.position.set(-w, X_BOTTOM, XZ + 0.026);
  bushR.position.set(w, X_BOTTOM, XZ);
  rails[0].position.set(-w, top, 0);
  rails[1].position.set(w, top, 0);
  for (const { h, s } of seatHalves) { h.position.set(s * w, top + 0.014, 0.04); h.rotation.z = s * phi; }
  for (const { h, s } of backHalves) { h.position.x = s * w; h.rotation.y = -s * phi; }

  // fade everything except the mechanism; glow the mechanism
  const op = 1 - 0.78 * ghost;
  for (const [name, m] of Object.entries(M)) {
    const base = name === 'guard' ? 0.55 : 1;
    m.opacity = base * op;
    const tr = name === 'guard' || op < 0.995;
    if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
    m.depthWrite = op > 0.6;
  }
  for (const m of Object.values(F)) m.emissiveIntensity = glow;

  renderer.render(scene, camera);

  // background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#f7fbff'); bg.addColorStop(0.55, '#e6f1fd'); bg.addColorStop(1, '#d3e6fa');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.strokeStyle = 'rgba(14,165,233,0.07)'; ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.restore();
  const glowBg = ctx.createRadialGradient(W / 2, H * 0.5, 40, W / 2, H * 0.5, 900);
  glowBg.addColorStop(0, 'rgba(255,255,255,0.85)'); glowBg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glowBg; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(renderer.domElement, 0, 0);

  drawOverlays(t, { w, top, fold });

  // vignette + soft scene-cut flashes
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.05);
  vg.addColorStop(0, 'rgba(15,40,80,0)'); vg.addColorStop(1, 'rgba(15,40,80,0.14)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  let flash = t < 0.6 ? 1 - t / 0.6 : 0;
  for (const c of S.slice(1)) flash = Math.max(flash, 0.35 * (1 - Math.abs(t - c) / 0.25));
  if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash})`; ctx.fillRect(0, 0, W, H); }
}

const CAPTIONS = [
  'Specialized Wheelchair – Full Assembly',
  'Innovation: Foldable X-Linkage',
  'Seat Rails Lift → Frame Folds',
  'Compact-ah Fold Aagudhu',
  'Thirumba Open → Ready to Use',
];

function drawOverlays(t, { w, top, fold }) {
  const idx = Math.max(0, S.findIndex((s, i) => t >= s && t < E[i]) === -1 ? 4 : S.findIndex((s, i) => t >= s && t < E[i]));

  // ── scene 1: part callouts, timed with the narration
  if (t < E[0]) {
    ctx.save(); ctx.globalAlpha = 1 - ss(E[0] - 0.7, E[0] - 0.2, t);
    callout(v3(w, 0.62, -0.222), 'Aluminium 6061 Frame', VO[0] + 2.2, t, 1, '#0284c7', -60);
    callout(v3(0.05, 0.55, 0.15), 'Ergonomic Seat', VO[0] + 4.4, t, -1, '#0284c7', -110);
    callout(v3(w + WHEEL_OUT, 0.12, -0.13), '24" Rear Wheels', VO[0] + 6.4, t, 1, '#0284c7', 60);
    callout(v3(-w, 0.1, 0.3), 'Front Swivel Casters', VO[0] + 8.0, t, -1, '#0284c7', 70);
    ctx.restore();
  }

  // ── scene 2: mechanism callouts + spec card
  if (t >= S[1] && t < E[1]) {
    const f = ss(S[1] + 1.2, S[1] + 1.8, t) * (1 - ss(E[1] - 0.6, E[1] - 0.15, t));
    ctx.save(); ctx.globalAlpha = f;
    const py = (X_BOTTOM + top) / 2;
    callout(v3(0, py, XZ + 0.05), 'Central Pivot Pin', VO[1] + 5.8, t, 1, '#0ea5e9', -150);
    callout(v3(-w * 0.55, X_BOTTOM + (top - X_BOTTOM) * 0.78, XZ), 'Cross Member A', VO[1] + 4.2, t, -1, '#0ea5e9', -120);
    callout(v3(w * 0.6, X_BOTTOM + (top - X_BOTTOM) * 0.2, XZ + 0.026), 'Cross Member B', VO[1] + 4.8, t, 1, '#0ea5e9', 110);
    ctx.restore();
    specCard(t, f, 'FOLDABLE X-LINKAGE', [
      ['Cross members', '2'],
      ['Central pivot', 'Ø10 mm pin'],
      ['Tools to fold', 'None'],
    ], VO[1] + 1.5);
  }

  // ── width dimension line (scenes 3–5)
  const dimA = ss(S[2] + 0.4, S[2] + 1.0, t) * (1 - ss(S[4] + 7.4, S[4] + 8.2, t));
  if (dimA > 0) {
    const half = w + WHEEL_OUT + 0.016;
    const A = proj(v3(-half, 0.01, 0.62)), B = proj(v3(half, 0.01, 0.62));
    const A0 = proj(v3(-half, 0.01, -0.1)), B0 = proj(v3(half, 0.01, -0.1));
    ctx.save(); ctx.globalAlpha = dimA;
    ctx.strokeStyle = '#0369a1'; ctx.fillStyle = '#0369a1'; ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    for (const [p, q] of [[A0, A], [B0, B]]) { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
    ctx.setLineDash([]); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
    const ang = Math.atan2(B.y - A.y, B.x - A.x);
    arrowHead(A.x, A.y, ang + Math.PI, 20); arrowHead(B.x, B.y, ang, 20);
    ctx.shadowColor = 'rgba(15,40,80,0.25)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 6;
    pill((A.x + B.x) / 2, Math.min((A.y + B.y) / 2 + 56, H - 60), `OVERALL WIDTH  ${widthMm(w)} mm`, 32, { align: 'center', color: '#0369a1', bg: 'rgba(255,255,255,0.96)', border: '#7dd3fc' });
    ctx.restore();
  }

  // ── scene 3: motion annotations
  if (t >= S[2] && t < E[2]) {
    const f = ss(S[2] + 1.2, S[2] + 1.8, t) * (1 - ss(E[2] - 0.6, E[2] - 0.15, t));
    ctx.save(); ctx.globalAlpha = f;
    callout(v3(w, top, 0.24), 'Seat Rails Lift ↑', VO[2] + 0.4, t, 1, '#0ea5e9', -90);
    callout(v3(-w - 0.02, 0.32, 0.1), 'Side Frames Move Inward', VO[2] + 4.2, t, -1, '#0ea5e9', -40);
    callout(v3(-w, 0.16, 0.43), 'Footplates Flip Up', VO[2] + 7.4, t, -1, '#0ea5e9', 60);
    ctx.restore();
  }

  // ── scene 4: open vs folded comparison card
  if (t >= S[3] && t < E[3]) {
    const f = ss(S[3] + 0.8, S[3] + 1.4, t) * (1 - ss(E[3] - 0.6, E[3] - 0.15, t));
    compareCard(t, f);
  }

  // ── scene 5: ready-to-use badge, then the closing title
  if (t >= S[4]) {
    const f = ss(S[4] + 6.6, S[4] + 7.1, t) * (1 - ss(S[4] + 8.4, S[4] + 8.8, t));
    if (f > 0) {
      ctx.save(); ctx.globalAlpha = f;
      ctx.shadowColor = 'rgba(15,40,80,0.25)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
      pill(W - 80, H - 150, '✓  Rigid & Ready to Use', 36, { align: 'right', color: '#fff', bg: '#16a34a' });
      ctx.restore();
    }
  }

  // ── captions
  const sc = CAPTIONS[idx];
  const capIn = ss(S[idx] + 0.15, S[idx] + 0.5, t);
  const capOut = idx < 4 ? 1 - ss(E[idx] - 0.35, E[idx] - 0.05, t) : 1 - ss(S[4] + 8.4, S[4] + 8.8, t);
  const ca = capIn * capOut;
  if (ca > 0) {
    const slide = (1 - ss(S[idx] + 0.15, S[idx] + 0.55, t)) * 40;
    ctx.save(); ctx.globalAlpha = ca;
    ctx.font = `800 52px ${FONT}`;
    const tw = ctx.measureText(sc).width;
    const x = 64 - slide, y = 64;
    ctx.fillStyle = 'rgba(255,255,255,0.93)';
    ctx.shadowColor = 'rgba(15,40,80,0.22)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 14;
    ctx.beginPath(); ctx.roundRect(x, y, tw + 150, 118, 26); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#0284c7';
    ctx.beginPath(); ctx.roundRect(x, y, 12, 118, [26, 0, 0, 26]); ctx.fill();
    ctx.font = `800 22px ${FONT}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillText(`STEP 0${idx + 1} / 05`, x + 44, y + 32);
    ctx.fillStyle = '#0b2545'; ctx.font = `800 52px ${FONT}`;
    ctx.fillText(sc, x + 44, y + 78);
    ctx.restore();
  }
  const brandA = ss(0.2, 0.8, t) * (1 - ss(S[4] + 8.4, S[4] + 8.8, t));
  if (brandA > 0) {
    ctx.save(); ctx.globalAlpha = brandA;
    pill(W - 64, 92, 'Patent Project • Specialized Wheelchair', 26, { align: 'right', color: '#0369a1', bg: 'rgba(255,255,255,0.85)' });
    pill(W - 64, 146, 'Patent-oriented engineering development', 20, { align: 'right', weight: 700, color: '#475569', bg: 'rgba(255,255,255,0.7)' });
    ctx.restore();
  }

  // closing title (final hold)
  const ta = ss(S[4] + 8.7, S[4] + 9.4, t);
  if (ta > 0) {
    ctx.save(); ctx.globalAlpha = ta;
    const y = H - 150 + (1 - ss(S[4] + 8.7, S[4] + 9.5, t)) * 40;
    pill(W / 2, y - 96, 'PATENT INNOVATION • FOLDABLE X-LINKAGE', 26, { align: 'center', color: '#fff', bg: '#0284c7' });
    ctx.shadowColor = 'rgba(15,40,80,0.25)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16;
    pill(W / 2, y, 'Specialized Wheelchair Development', 64, { align: 'center', color: '#0b2545', bg: 'rgba(255,255,255,0.95)' });
    ctx.restore();
  }
}

function specCard(t, f, title, rows, t0) {
  if (f <= 0) return;
  const x = 64, y = 640, w = 560, h = 92 + rows.length * 56;
  ctx.save(); ctx.globalAlpha = f * ss(t0, t0 + 0.4, t);
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.shadowColor = 'rgba(15,40,80,0.2)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 24); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#0284c7'; ctx.font = `800 26px ${FONT}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillText(title, x + 36, y + 48);
  rows.forEach(([k, v], i) => {
    ctx.globalAlpha = f * ss(t0 + 0.4 + i * 0.5, t0 + 0.7 + i * 0.5, t);
    const ry = y + 104 + i * 56;
    ctx.fillStyle = '#334155'; ctx.font = `600 28px ${FONT}`; ctx.textAlign = 'left';
    ctx.fillText(k, x + 36, ry);
    ctx.fillStyle = '#0b2545'; ctx.font = `800 28px Consolas, monospace`; ctx.textAlign = 'right';
    ctx.fillText(v, x + w - 36, ry);
  });
  ctx.restore();
}

function compareCard(t, f) {
  if (f <= 0) return;
  const open = widthMm(OPEN_W), folded = widthMm(FOLD_W);
  const pct = Math.round(((open - folded) / open) * 100);
  const x = W - 64 - 600, y = 230, w = 600, h = 400;
  ctx.save(); ctx.globalAlpha = f;
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.shadowColor = 'rgba(15,40,80,0.2)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 26); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillStyle = '#0284c7'; ctx.font = `800 26px ${FONT}`;
  ctx.fillText('OVERALL WIDTH', x + 36, y + 48);
  const bars = [['Open', open, '#64748b', VO[3] + 1.2], ['Folded', folded, '#0284c7', VO[3] + 3.4]];
  bars.forEach(([label, mm, col, t0], i) => {
    const g = ss(t0, t0 + 0.8, t);
    const by = y + 104 + i * 92;
    ctx.fillStyle = '#334155'; ctx.font = `700 28px ${FONT}`;
    ctx.fillText(label, x + 36, by);
    ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.roundRect(x + 160, by - 18, 300, 36, 18); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x + 160, by - 18, Math.max(36, 300 * (mm / open) * g), 36, 18); ctx.fill();
    ctx.globalAlpha = f * g;
    ctx.fillStyle = '#0b2545'; ctx.font = `800 28px Consolas, monospace`; ctx.textAlign = 'right';
    ctx.fillText(`${mm} mm`, x + w - 30, by);
    ctx.textAlign = 'left'; ctx.globalAlpha = f;
  });
  const g2 = ss(VO[3] + 5.2, VO[3] + 5.7, t);
  ctx.globalAlpha = f * g2;
  ctx.fillStyle = '#e0f2fe'; ctx.beginPath(); ctx.roundRect(x + 24, y + 290, w - 48, 86, 18); ctx.fill();
  ctx.fillStyle = '#0369a1'; ctx.font = `800 32px ${FONT}`;
  ctx.fillText(`≈ ${pct}% narrower`, x + 48, y + 318);
  ctx.fillStyle = '#334155'; ctx.font = `600 24px ${FONT}`;
  ctx.fillText('Fits a car boot • Easy to carry', x + 48, y + 354);
  ctx.restore();
}

window.TOTAL_FRAMES = Math.round(DUR * FPS);
window.renderAt = (t) => { drawFrame(t); return 'ok'; };
window.renderAll = async (from = 0, to = window.TOTAL_FRAMES) => {
  for (let i = from; i < to; i++) {
    drawFrame(i / FPS);
    const blob = await new Promise((r) => out.toBlob(r, 'image/jpeg', 0.93));
    await fetch(`/frame?i=${i}`, { method: 'POST', body: blob });
    window.__progress = i;
  }
  window.__done = true;
  return 'done';
};
drawFrame(1.0);
window.__ready = true;
