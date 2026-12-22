import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useThree } from '@react-three/fiber';
import { Environment, Html, Lightformer, Sky } from '@react-three/drei';
import * as THREE from 'three';
import AnimationPlayer, { useFilmTime, type CamKey, type Step } from './AnimationPlayer';
import { buildAircraft, type Mode } from './aircraft';
import { Registry } from './build';
import { makeLife, puffTexture } from './airfieldLife';
import { concreteTexture, grassTexture, makeFacility, padTexture, taxiwayGeometry, taxiwayTexture, type FacilityKind } from './airfield';

/* PLM first page — one aircraft flies the lifecycle loop and lands at each of the ten PLM stages in turn.
   Every stage changes how the aircraft is shown (concept wireframe, CAD, simulation, exploded BOM,
   robotic assembly, scan inspection, delivery, service) so the learner sees the same product throughout. */

const N = 10;
/** flight time between two pads (s): long enough to see the aircraft change look in mid-air */
const MOVE = 2.4;
const SCALE = 0.7;
const GROUND = 0.53;
const ALT = 1.3;
/* how long the aircraft stays on each pad (s); the BOM and assembly stages need longer to be read */
const HOLD = [1.5, 1.5, 1.7, 1.7, 2.7, 1.6, 2.1, 1.9, 1.5, 1.6];
const H0: number[] = [];
{
  let tt = 1.8;
  for (let k = 0; k < N; k++) {
    H0.push(tt);
    tt += HOLD[k] + MOVE;
  }
}
const h0 = (k: number) => H0[k];
const h1 = (k: number) => H0[k] + HOLD[k];
const DURATION = h1(N - 1) + 2.4;
const U = (k: number) => 0.1 * k;
const U_START = -0.12;
const U_END = 1.12;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const sm = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};
const wrap = (u: number) => ((u % 1) + 1) % 1;
/* fixed-seed generator: sparks and airflow look the same on every replay */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* figure-eight (lemniscate of Bernoulli) loop = the continuous product lifecycle */
const CURVE = (() => {
  const a = 9;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 240; i++) {
    const th = (i / 240) * Math.PI * 2;
    const d = 1 + Math.sin(th) ** 2;
    pts.push(new THREE.Vector3((a * Math.cos(th)) / d, 0, (a * Math.sin(th) * Math.cos(th)) / d));
  }
  return new THREE.CatmullRomCurve3(pts, true, 'centripetal');
})();

const PADS = Array.from({ length: N }, (_, k) => {
  const P = CURVE.getPointAt(U(k));
  const T = CURVE.getTangentAt(U(k));
  return { x: P.x, z: P.z, yaw: Math.atan2(-T.z, T.x), tx: T.x, tz: T.z };
});

/* each stage's building stands on the side of the loop with the most free ground; the camera looks from the other side */
const FAC_DIST = 4.3;
const FAC_N = (() => {
  const samples = Array.from({ length: 160 }, (_, i) => CURVE.getPointAt(i / 160));
  return PADS.map((p, k) => {
    const n1 = { x: -p.tz, z: p.tx };
    const n2 = { x: p.tz, z: -p.tx };
    const free = (n: { x: number; z: number }) => {
      const qx = p.x + n.x * FAC_DIST;
      const qz = p.z + n.z * FAC_DIST;
      let m = 1e9;
      samples.forEach((q) => (m = Math.min(m, Math.hypot(q.x - qx, q.z - qz))));
      PADS.forEach((o, j) => {
        if (j !== k) m = Math.min(m, Math.hypot(o.x - qx, o.z - qz));
      });
      return m;
    };
    return free(n1) >= free(n2) ? n1 : n2;
  });
})();

const STAGES = [
  { name: 'Customer requirements', text: 'The customer need becomes measurable targets: range, seats, fuel burn and cost. This starts the product record.' },
  { name: 'Concept design', text: 'Engineers sketch layouts and choose the configuration. At this point the aircraft exists only as a rough digital concept.' },
  { name: 'Detailed CAD design', text: 'Every part is modelled to exact dimensions in 3D CAD. The CAD model becomes the master definition of the product.' },
  { name: 'Validation and simulation', text: 'Simulation checks airflow and loads before anything is built. The pressure colours here are an illustrative view, not a real analysis.' },
  { name: 'Bill of Materials', text: 'The design breaks down into a structured BOM: fuselage, wings, engines, tail unit and landing gear, each with its own part numbers.' },
  { name: 'Manufacturing planning', text: 'Processes, routings and tools are planned for every part: cut, form, weld, assemble and paint.' },
  { name: 'Production and assembly', text: 'Robots and operators build the aircraft from released data, so the shop floor builds exactly what engineering approved.' },
  { name: 'Quality inspection', text: 'A scan compares the built aircraft with the CAD model. Every inspection result is stored in the product record.' },
  { name: 'Delivery', text: 'The aircraft is released to the customer together with its data pack: models, BOM and maintenance documents.' },
  { name: 'Maintenance and end of life', text: 'Service records flow back to engineering for the next design. At the end of its life the aircraft is dismantled and recycled.' },
];

/* the caption changes to the next stage in the middle of the flight, when the sweep wave has reached the tail */
const STEPS: Step[] = STAGES.map((s, k) => ({ t: k === 0 ? 0 : (h1(k - 1) + h0(k)) / 2, title: `${k + 1} · ${s.name}`, text: s.text }));

const MODES: Mode[] = ['ghost', 'sketch', 'cad', 'heat', 'bom', 'blueprint', 'raw', 'scan', 'final', 'service'];
const LOOK_NAMES = ['Requirement hologram', 'Concept sketch', 'CAD model', 'Simulation model', 'Product structure', 'Process plan', 'Bare-metal build', 'Scanned aircraft', 'Delivered aircraft', 'Aircraft in service'];
const ACCENT = ['#0ea5e9', '#f59e0b', '#3b82f6', '#f97316', '#8b5cf6', '#6366f1', '#ef4444', '#14b8a6', '#22c55e', '#eab308'];
interface Look { a: Mode; b: Mode | null; s: number; from: number }
/** in mid-flight a sweep wave turns the old look into the next stage's look, nose to tail */
function lookAt(t: number): Look {
  for (let k = 0; k < N - 1; k++) {
    if (t > h1(k) && t < h0(k + 1)) {
      const m = (t - h1(k)) / (h0(k + 1) - h1(k));
      if (m < 0.25) return { a: MODES[k], b: null, s: 0, from: -1 };
      if (m <= 0.75) return { a: MODES[k], b: MODES[k + 1], s: sm((m - 0.25) / 0.5), from: k };
      return { a: MODES[k + 1], b: null, s: 1, from: -1 };
    }
  }
  let k = 0;
  for (let i = 0; i < N; i++) if (t >= h0(i)) k = i;
  return { a: MODES[k], b: null, s: 0, from: -1 };
}
const activeAt = (t: number) => {
  for (let k = 0; k < N; k++) if (t >= h0(k) - 0.45 && t <= h1(k) + 0.45) return k;
  return -1;
};

interface Pose { u: number; alt: number; gear: number; pitch: number; squat: number; moving: boolean; m: number }
const holdPose = (k: number, squat = 0): Pose => ({ u: U(k), alt: -squat, gear: 1, pitch: -squat * 0.4, squat, moving: false, m: -1 });
function poseAt(t: number): Pose {
  if (t <= h0(0)) {
    const m = t / h0(0);
    // approach, flare just before touchdown
    const flare = Math.exp(-(((m - 0.88) / 0.1) ** 2)) * 0.14;
    return {
      u: U_START + (U(0) - U_START) * sm(m),
      alt: ALT * (1 - sm(m)),
      gear: sm((m - 0.55) / 0.3),
      pitch: -0.1 * Math.sin(Math.PI * m * 0.8) + flare,
      squat: 0,
      moving: true,
      m,
    };
  }
  for (let k = 0; k < N; k++) {
    if (t <= h1(k)) {
      // subtle oleo suspension compression right after touchdown
      const dt = t - h0(k);
      const squat = dt < 0.45 ? Math.sin((dt / 0.45) * Math.PI) * 0.045 * Math.exp(-dt * 3) : 0;
      return holdPose(k, squat);
    }
    const nxt = k < N - 1 ? h0(k + 1) : DURATION;
    if (t <= nxt) {
      const m = (t - h1(k)) / (nxt - h1(k));
      if (k < N - 1) {
        // realistic takeoff rotation -> climb -> cruise -> descent -> landing flare
        const takeoffRot = Math.exp(-(((m - 0.1) / 0.08) ** 2)) * 0.16;
        const flare = Math.exp(-(((m - 0.9) / 0.08) ** 2)) * 0.14;
        const climbPitch = 0.18 * Math.cos(Math.PI * m) * Math.pow(Math.sin(Math.PI * m), 0.45);
        return {
          u: U(k) + (U(k + 1) - U(k)) * sm(m),
          alt: ALT * Math.pow(Math.sin(Math.PI * m), 0.78),
          gear: m < 0.5 ? 1 - sm((m - 0.08) / 0.22) : sm((m - 0.68) / 0.22),
          pitch: climbPitch + takeoffRot + flare,
          squat: 0,
          moving: true,
          m,
        };
      }
      return { u: U(k) + (U_END - U(k)) * sm(m), alt: ALT * sm(m * 1.4), gear: 1 - sm(m / 0.3), pitch: 0.2 * (1 - m), squat: 0, moving: true, m };
    }
  }
  return holdPose(N - 1);
}

/* camera: three-quarter view from the side of the aircraft at each landing */
const CAM_D = [5.2, 5.2, 5.2, 5.6, 7.6, 5.4, 6.6, 5.6, 5.6, 5.8];
function camAround(x: number, z: number, tx: number, tz: number, d: number, h: number, ty: number, side?: { x: number; z: number }) {
  const s1 = new THREE.Vector2(-tz, tx);
  const s2 = new THREE.Vector2(tz, -tx);
  const sv = side ? new THREE.Vector2(side.x, side.z) : s1.y >= s2.y ? s1 : s2; // (x, z) side vector facing the viewer
  return {
    pos: [x + sv.x * d + tx * d * 0.3, h, z + sv.y * d + tz * d * 0.3] as [number, number, number],
    target: [x, ty, z] as [number, number, number],
  };
}
/** camera for stop k; `rot` swings it around the pad so the shot drifts slowly while the aircraft is parked */
const camFor = (k: number, rot = 0) => {
  const sx = -FAC_N[k].x;
  const sz = -FAC_N[k].z;
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return camAround(PADS[k].x, PADS[k].z, PADS[k].tx, PADS[k].tz, CAM_D[k], CAM_D[k] * 0.5 + 0.8, 1.15, { x: sx * c - sz * s, z: sx * s + sz * c });
};
function camMid(k: number) {
  const u = U(k) + 0.05;
  const P = CURVE.getPointAt(u);
  const T = CURVE.getTangentAt(u);
  return camAround(P.x, P.z, T.x, T.z, 7.4, 5.2, 1.7);
}
const CAMERA: CamKey[] = [
  { t: 0, pos: [0, 17, 24], target: [0, 0, 0] },
  ...PADS.flatMap((_, k) => {
    const keys: CamKey[] = [
      { t: h0(k) - 0.35, ...camFor(k, -0.3) },
      { t: h1(k) + 0.25, ...camFor(k, 0.3) },
    ];
    if (k < N - 1) keys.push({ t: (h1(k) + h0(k + 1)) / 2, ...camMid(k) });
    return keys;
  }),
  { t: DURATION, pos: [0, 17, 24], target: [0, 0, 0] },
];

/* ------------------------------------------------------------------ robots */
const L1 = 1.25;
const L2 = 1.15;
const SHOULDER_Y = 0.52;
interface Robot { root: THREE.Group; turret: THREE.Group; shoulder: THREE.Group; elbow: THREE.Group }
function makeRobot(reg: Registry): Robot {
  const link = reg.m(new THREE.MeshStandardMaterial({ color: '#e6ebf2', metalness: 0.5, roughness: 0.35 }));
  const joint = reg.m(new THREE.MeshStandardMaterial({ color: '#2b3340', metalness: 0.8, roughness: 0.35 }));
  const tip = reg.m(new THREE.MeshBasicMaterial({ color: '#67e8f9' }));
  const root = new THREE.Group();
  const put = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, x = 0, y = 0, z = 0) => {
    const me = new THREE.Mesh(reg.g(g), m);
    me.position.set(x, y, z);
    parent.add(me);
    return me;
  };
  put(new THREE.CylinderGeometry(0.28, 0.32, 0.18, 28), joint, root, 0, 0.09, 0);
  const turret = new THREE.Group();
  turret.position.y = 0.18;
  root.add(turret);
  put(new THREE.CylinderGeometry(0.2, 0.22, 0.34, 28), link, turret, 0, 0.17, 0);
  const shoulder = new THREE.Group();
  shoulder.position.set(0, SHOULDER_Y - 0.18, 0);
  turret.add(shoulder);
  const sj = put(new THREE.CylinderGeometry(0.13, 0.13, 0.26, 24), joint, shoulder);
  sj.rotation.x = Math.PI / 2;
  put(new THREE.BoxGeometry(L1, 0.16, 0.14), link, shoulder, L1 / 2, 0, 0);
  const elbow = new THREE.Group();
  elbow.position.x = L1;
  shoulder.add(elbow);
  const ej = put(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 24), joint, elbow);
  ej.rotation.x = Math.PI / 2;
  put(new THREE.BoxGeometry(L2, 0.12, 0.11), link, elbow, L2 / 2, 0, 0);
  const torch = put(new THREE.ConeGeometry(0.05, 0.22, 16), joint, elbow, L2 + 0.1, 0, 0);
  torch.rotation.z = -Math.PI / 2;
  put(new THREE.SphereGeometry(0.035, 12, 12), tip, elbow, L2 + 0.22, 0, 0);
  return { root, turret, shoulder, elbow };
}
function aim(r: Robot, bx: number, bz: number, tx: number, ty: number, tz: number) {
  const dx = tx - bx;
  const dz = tz - bz;
  const d = Math.hypot(dx, dz);
  const h = ty - SHOULDER_Y;
  r.turret.rotation.y = Math.atan2(-dz, dx);
  const rr = Math.min(L1 + L2 - 0.03, Math.max(0.5, Math.hypot(d, h)));
  const alpha = Math.atan2(h, d);
  const cl = (v: number) => Math.min(1, Math.max(-1, v));
  const beta = Math.acos(cl((L1 * L1 + rr * rr - L2 * L2) / (2 * L1 * rr)));
  const gamma = Math.acos(cl((L1 * L1 + L2 * L2 - rr * rr) / (2 * L1 * L2)));
  r.shoulder.rotation.z = alpha + beta;
  r.elbow.rotation.z = -(Math.PI - gamma);
}
const ROBOT_BASES: [number, number][] = [[0.3, 2.1], [-0.1, -2.1]];

/* ------------------------------------------------------------------ scene */
interface UiState { k: number; sub: number; tr: number }

function Card({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className={`${wide ? 'w-[17rem]' : 'w-[14.5rem]'} rounded-xl border border-sky-300 bg-white/95 px-3 py-2 text-left text-slate-800 shadow-[0_8px_24px_rgba(37,99,235,.22)] backdrop-blur-sm`}>{children}</div>
  );
}
const Tag = ({ children, tone = 'cyan' }: { children: ReactNode; tone?: 'cyan' | 'green' | 'amber' }) => (
  <div className={`whitespace-nowrap rounded-md border px-2 py-0.5 font-mono text-[10.5px] font-extrabold ${tone === 'green' ? 'border-emerald-500/60 bg-emerald-50 text-emerald-700' : tone === 'amber' ? 'border-amber-500/60 bg-amber-50 text-amber-700' : 'border-sky-400/70 bg-white/95 text-sky-800'}`}>{children}</div>
);

function Scene() {
  const kit = useMemo(() => {
    const reg = new Registry();
    const ac = buildAircraft();
    const acB = buildAircraft();
    ac.root.scale.setScalar(SCALE);
    acB.root.scale.setScalar(SCALE);
    acB.root.visible = false;

    const textures: THREE.Texture[] = [];
    // ground: grass field, concrete apron, asphalt taxiway with painted lines
    const concrete = concreteTexture();
    concrete.repeat.set(18, 9);
    const grass = grassTexture();
    grass.repeat.set(70, 70);
    const taxTex = taxiwayTexture();
    textures.push(concrete, grass, taxTex);
    const field = new THREE.Mesh(reg.g(new THREE.PlaneGeometry(300, 300)), reg.m(new THREE.MeshStandardMaterial({ map: grass, roughness: 1 })));
    field.rotation.x = -Math.PI / 2;
    field.position.y = -0.04;
    field.receiveShadow = true;
    const apron = new THREE.Mesh(reg.g(new THREE.PlaneGeometry(44, 22)), reg.m(new THREE.MeshStandardMaterial({ map: concrete, roughness: 0.94 })));
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = -0.005;
    apron.receiveShadow = true;
    const taxiMat = reg.m(new THREE.MeshStandardMaterial({ map: taxTex, roughness: 0.95 }));
    // the figure-eight crosses itself, so the two halves sit at slightly different heights
    const taxi = [
      [0, 0.5, 0.012],
      [0.5, 1, 0.016],
    ].map(([a0, a1, y]) => {
      const m = new THREE.Mesh(reg.g(taxiwayGeometry(CURVE, 0.46, y, a0, a1).geo), taxiMat);
      m.receiveShadow = true;
      return m;
    });

    const padGeo = reg.g(new THREE.CircleGeometry(1.4, 64));
    padGeo.rotateX(-Math.PI / 2);
    const padMats = PADS.map((_, i) => {
      const t = padTexture(i + 1, ACCENT[i]);
      textures.push(t);
      return reg.m(new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.75, metalness: 0, emissive: new THREE.Color(ACCENT[i]), emissiveIntensity: 0.08 }));
    });
    const ringGeo = reg.g(new THREE.TorusGeometry(1.33, 0.03, 8, 72));
    const ringMats = PADS.map(() => reg.m(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 })));
    // one facility building per stage, placed on the side away from the default camera
    const KINDS: FacilityKind[] = ['office', 'office', 'office', 'tunnel', 'warehouse', 'office', 'factory', 'hangar', 'hangar', 'hangar'];
    const facilities = PADS.map((p, k) => {
      const f = makeFacility(KINDS[k], ACCENT[k], reg);
      textures.push(...f.textures);
      const n = FAC_N[k];
      f.group.position.set(p.x + n.x * FAC_DIST, 0, p.z + n.z * FAC_DIST);
      f.group.rotation.y = Math.atan2(-n.x, -n.z);
      return f.group;
    });

    // robots
    const robots = ROBOT_BASES.map(() => makeRobot(reg));
    // sparks (one emitter per robot)
    const SP = 54;
    const rnd = rng(7);
    const sparkSeed = Array.from({ length: SP }, () => ({ ph: rnd(), vx: (rnd() - 0.5) * 1.6, vy: 0.6 + rnd() * 1.4, vz: (rnd() - 0.5) * 1.6 }));
    const sparkMat = reg.m(new THREE.PointsMaterial({ color: '#f97316', size: 0.08, transparent: true, opacity: 0.95, depthWrite: false }));
    const sparks = ROBOT_BASES.map(() => {
      const g = reg.g(new THREE.BufferGeometry());
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SP * 3), 3));
      const p = new THREE.Points(g, sparkMat);
      p.frustumCulled = false;
      return p;
    });

    // airflow around the aircraft
    const AF = 240;
    const afSeed = Array.from({ length: AF }, () => ({ y: -0.55 + rnd() * 1.3, z: (rnd() - 0.5) * 3.4, ph: rnd() }));
    const afGeo = reg.g(new THREE.BufferGeometry());
    afGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(AF * 3), 3));
    afGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(AF * 3), 3));
    const airflow = new THREE.Points(afGeo, reg.m(new THREE.PointsMaterial({ size: 0.055, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false })));
    airflow.frustumCulled = false;

    // inspection scan plane
    const scanGeo = reg.g(new THREE.PlaneGeometry(2.9, 1.5));
    scanGeo.rotateY(Math.PI / 2);
    const scan = new THREE.Group();
    scan.add(new THREE.Mesh(scanGeo, reg.m(new THREE.MeshBasicMaterial({ color: '#0891b2', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }))));
    scan.add(new THREE.LineSegments(reg.g(new THREE.EdgesGeometry(scanGeo)), reg.m(new THREE.LineBasicMaterial({ color: '#0e7490' }))));

    // concept rings
    const conceptGeo = reg.g(new THREE.TorusGeometry(1.5, 0.012, 6, 90));
    const conceptRings = [0, 1, 2].map(() => {
      const m = new THREE.Mesh(conceptGeo, reg.m(new THREE.MeshBasicMaterial({ color: '#0284c7', transparent: true, opacity: 0.55, depthWrite: false })));
      m.rotation.x = Math.PI / 2;
      return m;
    });

    // dimension lines for the CAD stage
    const dimPts = [
      -1.47, 0.75, 0, 1.47, 0.75, 0, -1.47, 0.67, 0, -1.47, 0.83, 0, 1.47, 0.67, 0, 1.47, 0.83, 0,
      -1.0, 0.03, -1.54, -1.0, 0.03, 1.54, -1.07, 0.03, -1.54, -0.93, 0.03, -1.54, -1.07, 0.03, 1.54, -0.93, 0.03, 1.54,
    ];
    const dimGeo = reg.g(new THREE.BufferGeometry());
    dimGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(dimPts), 3));
    const dims = new THREE.LineSegments(dimGeo, reg.m(new THREE.LineBasicMaterial({ color: '#b45309' })));

    // service ring (maintenance stage)
    const svc = new THREE.Mesh(reg.g(new THREE.TorusGeometry(0.22, 0.018, 8, 40)), reg.m(new THREE.MeshBasicMaterial({ color: '#fb923c', transparent: true, opacity: 0.9 })));
    svc.rotation.y = Math.PI / 2;
    svc.position.set(0.3, GROUND - 0.26, 0.6);

    // transformation wave: a glowing gate that sweeps over the aircraft while one look turns into the next
    const sweep = new THREE.Group();
    sweep.scale.setScalar(SCALE);
    sweep.visible = false;
    const sweepInner = new THREE.Group();
    sweep.add(sweepInner);
    const swGeo = reg.g(new THREE.PlaneGeometry(4.8, 1.7));
    swGeo.rotateY(Math.PI / 2);
    sweepInner.add(new THREE.Mesh(swGeo, reg.m(new THREE.MeshBasicMaterial({ color: '#0891b2', transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }))));
    sweepInner.add(new THREE.LineSegments(reg.g(new THREE.EdgesGeometry(swGeo)), reg.m(new THREE.LineBasicMaterial({ color: '#0e7490' }))));
    const swRing = reg.g(new THREE.TorusGeometry(0.52, 0.022, 8, 56));
    swRing.rotateY(Math.PI / 2);
    sweepInner.add(new THREE.Mesh(swRing, reg.m(new THREE.MeshBasicMaterial({ color: '#0e7490' }))));

    // 4-streamline aerodynamic CFD-style trails (wingtips + inner wing/nacelle strakes)
    const TR = 44;
    const trailGeo = reg.g(new THREE.BufferGeometry());
    trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TR * 4 * 3), 3));
    trailGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TR * 4 * 3), 3));
    const trail = new THREE.Points(trailGeo, reg.m(new THREE.PointsMaterial({ size: 0.12, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false })));
    trail.frustumCulled = false;
    trail.visible = false;

    // luminous infinity-loop energy ribbon + portal rings (bright-theme friendly)
    const ribbonGeo = reg.g(new THREE.TubeGeometry(CURVE, 220, 0.065, 10, true));
    const energyRibbon = new THREE.Mesh(
      ribbonGeo,
      reg.m(new THREE.MeshBasicMaterial({ color: '#0284c7', transparent: true, opacity: 0.28, depthWrite: false }))
    );
    energyRibbon.position.y = 0.09;

    const portalGeo = reg.g(new THREE.TorusGeometry(1.15, 0.032, 12, 48));
    const portalRings = Array.from({ length: N - 1 }, (_, k) => {
      const uMid = U(k) + 0.05;
      const P = CURVE.getPointAt(uMid);
      const T = CURVE.getTangentAt(uMid);
      const ring = new THREE.Mesh(
        portalGeo,
        reg.m(new THREE.MeshBasicMaterial({ color: ACCENT[k], transparent: true, opacity: 0.42, depthWrite: false }))
      );
      ring.position.set(P.x, GROUND + ALT * 0.72, P.z);
      ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), T.clone().normalize());
      return ring;
    });

    const life = makeLife(reg, CURVE, taxTex, textures);
    // dust puffs at touchdown and take-off
    const puffTex = puffTexture();
    textures.push(puffTex);
    const DUST = 40;
    const dustGeo = reg.g(new THREE.BufferGeometry());
    dustGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DUST * 3), 3));
    const dustMat = reg.m(new THREE.PointsMaterial({ map: puffTex, size: 0.6, color: '#d8d2c6', transparent: true, opacity: 0, depthWrite: false }));
    const dust = new THREE.Points(dustGeo, dustMat);
    dust.frustumCulled = false;
    dust.visible = false;
    const dustSeed = Array.from({ length: DUST }, () => ({ a: rnd(), b: rnd(), c: rnd() }));

    return { reg, textures, life, dust, dustMat, dustSeed, DUST, field, apron, taxi, facilities, ac, acB, sweep, sweepInner, trail, TR, energyRibbon, portalRings, padGeo, padMats, ringGeo, ringMats, robots, sparks, sparkSeed, SP, airflow, afSeed, AF, scan, conceptRings, dims, svc };
  }, []);

  useEffect(
    () => () => {
      kit.ac.dispose();
      kit.acB.dispose();
      kit.reg.dispose();
      kit.textures.forEach((t) => t.dispose());
    },
    [kit],
  );

  const gl = useThree((st) => st.gl);
  const scene3 = useThree((st) => st.scene);
  useEffect(() => {
    gl.localClippingEnabled = true; // lets one aircraft dissolve into the next along a moving plane
    scene3.environmentIntensity = 0.4; // keep the reflections but let the sun's shadows read clearly
  }, [gl, scene3]);
  const sun = useRef<THREE.DirectionalLight>(null);
  useEffect(() => {
    sun.current?.shadow.camera.updateProjectionMatrix(); // the shadow frustum is set through props, so refresh its matrix
  }, []);
  const props = useRef<Record<string, THREE.Object3D | null>>({});
  const lastMode = useRef<Mode | null>(null);
  const [ui, setUi] = useState<UiState>({ k: -1, sub: 0, tr: -1 });
  const lastUi = useRef<UiState>({ k: -1, sub: 0, tr: -1 });
  const lastModeB = useRef<Mode | null>(null);
  const vP = useMemo(() => new THREE.Vector3(), []);
  const vT = useMemo(() => new THREE.Vector3(), []);
  const vT2 = useMemo(() => new THREE.Vector3(), []);
  const vA = useMemo(() => new THREE.Vector3(), []);
  const vB = useMemo(() => new THREE.Vector3(), []);
  const vN = useMemo(() => new THREE.Vector3(), []);
  const vN2 = useMemo(() => new THREE.Vector3(), []);
  const vNone = useMemo(() => new THREE.Vector3(1, 0, 0), []);
  const follow = useRef<THREE.Group>(null);

  useFilmTime((t) => {
    const ac = kit.ac;
    const acB = kit.acB;
    const p = poseAt(t);
    const u = wrap(p.u);
    CURVE.getPointAt(u, vP);
    CURVE.getTangentAt(u, vT);
    const yaw = Math.atan2(-vT.z, vT.x);
    CURVE.getTangentAt(wrap(u + 0.004), vT2);
    let dyaw = Math.atan2(-vT2.z, vT2.x) - yaw;
    dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
    const baseRoll = p.moving ? Math.max(-0.55, Math.min(0.55, -dyaw * 18)) * Math.sin(Math.PI * Math.min(1, Math.max(0, p.m))) : 0;
    const airWave = p.moving && p.alt > 0.15 ? Math.min(1, (p.alt - 0.15) / 0.5) : 0;
    const roll = baseRoll + airWave * 0.028 * Math.sin(t * 2.7);
    const heave = airWave * 0.025 * Math.sin(t * 2.1 + 0.6);
    [ac, acB].forEach((a) => {
      a.root.position.set(vP.x, GROUND + p.alt + heave, vP.z);
      a.root.rotation.set(roll, yaw, p.pitch, 'YZX');
      a.gearLegs.forEach((l) => {
        l.scale.y = Math.max(0.001, p.gear * (1 - p.squat * 1.6));
        l.visible = p.gear > 0.02;
      });
    });
    follow.current?.position.set(vP.x, GROUND + p.alt + 1.15, vP.z);

    const L = lookAt(t);
    if (L.a !== lastMode.current) {
      lastMode.current = L.a;
      ac.setMode(L.a);
    }
    if (L.b) {
      if (L.b !== lastModeB.current) {
        lastModeB.current = L.b;
        acB.setMode(L.b);
      }
      acB.root.visible = true;
      const xs = 2.6 - 5.4 * L.s;
      vN.set(1, 0, 0).applyQuaternion(ac.root.quaternion);
      const d0 = vN.dot(ac.root.position) + xs * SCALE;
      acB.clip.set(vN, -d0);
      ac.clip.set(vN2.copy(vN).negate(), d0);
      kit.sweep.visible = true;
      kit.sweep.position.copy(ac.root.position);
      kit.sweep.quaternion.copy(ac.root.quaternion);
      kit.sweepInner.position.x = xs;
    } else {
      acB.root.visible = false;
      kit.sweep.visible = false;
      ac.clip.set(vNone, 1e6);
      acB.clip.set(vNone, 1e6);
    }

    // 4-streamline multi-colored aerodynamic trails while flying (accounting for bank & pitch)
    const tp = kit.trail;
    if (p.moving && p.alt > 0.12) {
      const pos = tp.geometry.getAttribute('position') as THREE.BufferAttribute;
      const col = tp.geometry.getAttribute('color') as THREE.BufferAttribute;
      const offsets = [2.2, 1.05, -1.05, -2.2];
      for (let i = 0; i < kit.TR; i++) {
        const qt = Math.max(0, t - i * 0.03);
        const q = poseAt(qt);
        const qu = wrap(q.u);
        CURVE.getPointAt(qu, vA);
        CURVE.getTangentAt(qu, vB);
        const qy = Math.atan2(-vB.z, vB.x);
        CURVE.getTangentAt(wrap(qu + 0.004), vT2);
        let qdy = Math.atan2(-vT2.z, vT2.x) - qy;
        qdy = Math.atan2(Math.sin(qdy), Math.cos(qdy));
        const qRoll = q.moving ? Math.max(-0.55, Math.min(0.55, -qdy * 18)) * Math.sin(Math.PI * Math.min(1, Math.max(0, q.m))) : 0;
        const cs = Math.cos(qy);
        const sn = Math.sin(qy);
        const cr = Math.cos(qRoll);
        const sr = Math.sin(qRoll);
        const f = 1 - i / kit.TR;
        offsets.forEach((span, j) => {
          const isOuter = j === 0 || j === 3;
          const lx = (isOuter ? -0.72 : -0.35) * SCALE;
          const lz = span * SCALE;
          const ly = (isOuter ? -0.04 : -0.14) + lz * sr - lx * Math.sin(q.pitch) * 0.5;
          const rlz = lz * cr;
          const idx = i * 4 + j;
          pos.setXYZ(idx, vA.x + lx * cs + rlz * sn, GROUND + q.alt + ly, vA.z - lx * sn + rlz * cs);
          if (isOuter) {
            // cyan to sky-blue wingtip vortices
            col.setXYZ(idx, 0.05 + 0.3 * (1 - f), 0.55 + 0.35 * f, 0.95);
          } else {
            // warm amber-to-emerald inner CFD streamlines
            col.setXYZ(idx, 0.95 * f + 0.1 * (1 - f), 0.65 + 0.25 * (1 - f), 0.15 + 0.65 * (1 - f));
          }
        });
      }
      pos.needsUpdate = true;
      col.needsUpdate = true;
      tp.visible = true;
    } else tp.visible = false;

    // pulse portal rings gently
    kit.portalRings.forEach((r, idx) => {
      const s = 1 + 0.06 * Math.sin(t * 2.5 + idx * 0.8);
      r.scale.setScalar(s);
    });

    const k = activeAt(t);

    // BOM stage: explode and re-assemble the aircraft
    const ex = sm((t - (h0(4) + 0.2)) / 0.6) * (1 - sm((t - (h1(4) - 0.75)) / 0.6));
    [ac, acB].forEach((a) => {
      a.parts.wingR.position.z = 1.1 * ex;
      a.parts.wingL.position.z = -1.1 * ex;
      a.parts.tail.position.x = -0.9 * ex;
      a.parts.gear.position.y = -0.6 * ex;
      a.engineGroups.forEach((eg, i) => {
        const sd = i === 0 ? 1 : -1;
        eg.position.set(0.72, -0.43 - 0.45 * ex, sd * (0.86 + 0.55 * ex));
      });
    });

    // per-stage props
    const show = (name: string, on: boolean) => {
      const o = props.current[name];
      if (o) o.visible = on;
    };
    show('airflow', k === 3);
    show('scan', k === 7);
    show('rings', k === 1);
    show('dims', k === 2);
    show('robots', k === 6);
    show('svc', k === 9);
    kit.ringMats.forEach((m, i) => {
      m.opacity = i === k ? 1 : 0.55;
    });
    kit.padMats.forEach((m, i) => {
      m.emissiveIntensity = i === k ? 0.3 : 0.08;
    });

    kit.conceptRings.forEach((r, i) => {
      const f = (t * 0.55 + i / 3) % 1;
      r.position.y = GROUND;
      r.scale.setScalar(0.55 + f * 0.85);
      (r.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - f);
    });
    kit.svc.scale.setScalar(1 + 0.25 * Math.sin(t * 6));

    if (k === 3) {
      const pos = kit.airflow.geometry.getAttribute('position') as THREE.BufferAttribute;
      const col = kit.airflow.geometry.getAttribute('color') as THREE.BufferAttribute;
      const c = new THREE.Color();
      kit.afSeed.forEach((s, i) => {
        const x = 3.2 - 6.4 * ((t * 0.4 + s.ph) % 1);
        const near = Math.exp(-(x * x) / 1.8) * Math.exp(-(s.y * s.y + s.z * s.z) / 0.5);
        const y = s.y + Math.sign(s.y || 1) * 0.3 * near;
        const z = s.z + Math.sign(s.z || 1) * 0.3 * near;
        pos.setXYZ(i, x, y, z);
        c.setHSL(0.55 - 0.55 * Math.min(1, near * 2.2), 1, 0.55);
        col.setXYZ(i, c.r, c.g, c.b);
      });
      pos.needsUpdate = true;
      col.needsUpdate = true;
    }

    let sub = 0;
    if (k === 0) sub = Math.max(0, Math.min(4, Math.floor((t - h0(0) + 0.3) / 0.3)));
    if (k === 2) sub = t > h0(2) - 0.1 ? 1 : 0;
    if (k === 4) sub = ex > 0.7 ? 1 : 0;
    if (k === 5) sub = Math.max(0, Math.min(5, Math.floor((t - h0(5) + 0.2) / 0.27)));
    if (k === 6) {
      kit.robots.forEach((r, i) => {
        const [bx, bz] = ROBOT_BASES[i];
        const s = i === 0 ? 1 : -1;
        const tx = 0.05 + Math.sin(t * 3.1 + i * 1.6) * 0.32;
        const tz = s * 0.14;
        aim(r, bx, bz, tx, 0.8, tz);
        const spk = kit.sparks[i].geometry.getAttribute('position') as THREE.BufferAttribute;
        kit.sparkSeed.forEach((sd, j) => {
          const tau = ((t * 2.4 + sd.ph) % 1) * 0.55;
          spk.setXYZ(j, tx + sd.vx * tau * 0.5, 0.8 + sd.vy * tau - 4.2 * tau * tau, tz + sd.vz * tau * 0.5);
        });
        spk.needsUpdate = true;
      });
    }
    if (k === 7) {
      const prog = clamp01((t - (h0(7) + 0.05)) / (HOLD[7] - 0.5));
      const sc = kit.scan;
      sc.position.set(-1.45 + 2.9 * sm(prog), GROUND, 0);
      sub = Math.min(4, Math.floor(prog * 4.0001));
    }

    kit.life.update(t);
    const fanSpeed = p.moving ? 22 : 5;
    [ac, acB].forEach((a) => a.fans.forEach((f) => (f.rotation.x = t * fanSpeed)));

    // dust: wheels touching down / lifting off
    let ev = -1;
    let tau = 0;
    let inten = 0;
    let dur = 1.4;
    for (let kk = 0; kk < N; kk++) {
      const a = t - h0(kk);
      if (a >= 0 && a < 1.4) {
        ev = kk;
        tau = a;
        inten = 1;
        dur = 1.4;
      }
      if (kk < N - 1) {
        const b = t - h1(kk);
        if (b >= 0 && b < 1.1) {
          ev = kk;
          tau = b;
          inten = 0.6;
          dur = 1.1;
        }
      }
    }
    if (ev >= 0) {
      const pd = PADS[ev];
      const cy = Math.cos(pd.yaw);
      const sy = Math.sin(pd.yaw);
      const dp = kit.dust.geometry.getAttribute('position') as THREE.BufferAttribute;
      kit.dustSeed.forEach((sd, i) => {
        const side = i % 2 ? 1 : -1;
        const lx = -0.08 + (sd.a - 0.5) * 0.4 - (0.25 + 0.9 * sd.b) * tau * 0.9;
        const lz = side * 0.33 + side * (0.2 + 0.9 * sd.c) * tau * 0.9;
        dp.setXYZ(i, pd.x + lx * cy + lz * sy, 0.05 + (0.12 + 0.4 * sd.a) * Math.pow(tau, 0.7), pd.z - lx * sy + lz * cy);
      });
      dp.needsUpdate = true;
      kit.dustMat.opacity = 0.5 * inten * Math.pow(Math.max(0, 1 - tau / dur), 1.4);
      kit.dust.visible = true;
    } else kit.dust.visible = false;

    const tr = L.b ? L.from : -1;
    if (k !== lastUi.current.k || sub !== lastUi.current.sub || tr !== lastUi.current.tr) {
      lastUi.current = { k, sub, tr };
      setUi({ k, sub, tr });
    }
  });

  const st = ui.k >= 0 ? STAGES[ui.k] : null;
  const planChips = ['Cut', 'Form', 'Weld', 'Assemble', 'Paint'];
  const reqLines = ['Range 5,000 km', '150 passengers', 'Lower fuel burn', 'Target cost per seat'];
  const checks = ['Fuselage', 'Wings', 'Engines', 'Tail unit'];

  return (
    <>
      <Sky sunPosition={[80, 34, 70]} turbidity={5.5} rayleigh={1.3} mieCoefficient={0.004} mieDirectionalG={0.82} />
      <fogExp2 attach="fog" args={['#dce9f7', 0.0085]} />
      <ambientLight intensity={0.15} />
      <hemisphereLight args={["#dbeaff", "#8d9a80", 0.4]} />
      <directionalLight ref={sun} position={[8, 12, 7]} intensity={3.1} color="#fff6e8" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-22} shadow-camera-right={22} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-camera-near={1} shadow-camera-far={50} shadow-bias={-0.0004} shadow-normalBias={0.02} />
      <directionalLight position={[-9, 5, -7]} intensity={0.9} color="#bcd8ff" />
      <Environment resolution={256} frames={1}>
        <Lightformer intensity={2.4} rotation-x={Math.PI / 2} position={[0, 7, 0]} scale={[14, 14, 1]} color="#ffffff" />
        <Lightformer intensity={2.0} rotation-y={Math.PI / 2} position={[-7, 2, 0]} scale={[8, 4, 1]} color="#6cc8ff" />
        <Lightformer intensity={1.6} rotation-y={-Math.PI / 2} position={[7, 2, 0]} scale={[8, 4, 1]} color="#ffffff" />
        <Lightformer intensity={1.1} position={[0, 2, -7]} scale={[12, 3, 1]} color="#9bd8ff" />
      </Environment>

      <primitive object={kit.field} />
      <primitive object={kit.life.group} />
      <primitive object={kit.dust} />
      <primitive object={kit.apron} />
      {kit.taxi.map((m, i) => <primitive key={i} object={m} />)}
      {kit.facilities.map((f, i) => <primitive key={i} object={f} />)}
      <primitive object={kit.ac.root} />
      <primitive object={kit.acB.root} />
      <primitive object={kit.sweep} />
      <primitive object={kit.trail} />
      <primitive object={kit.energyRibbon} />
      {kit.portalRings.map((r, i) => <primitive key={i} object={r} />)}
      <group ref={follow}>
        {ui.tr >= 0 && (
          <Html center zIndexRange={[12, 0]} style={{ pointerEvents: 'none' }}>
            <div className="whitespace-nowrap rounded-lg border border-sky-400 bg-white/95 px-3 py-1.5 text-center shadow-[0_8px_22px_rgba(37,99,235,.25)]">
              <div className="font-mono text-[9.5px] font-extrabold uppercase tracking-wider text-sky-700">Transforming</div>
              <div className="text-[12px] font-extrabold text-slate-900">{LOOK_NAMES[ui.tr]} <span className="text-sky-700">→</span> {LOOK_NAMES[ui.tr + 1]}</div>
            </div>
          </Html>
        )}
      </group>

      {PADS.map((p, k) => (
        <group key={k} position={[p.x, 0, p.z]} rotation-y={p.yaw}>
          <mesh position={[0, 0.022, 0]} receiveShadow>
            <primitive object={kit.padGeo} attach="geometry" />
            <primitive object={kit.padMats[k]} attach="material" />
          </mesh>
          <Html position={[0, 0.2, 1.95]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
            <div className={`grid h-6 w-6 place-items-center rounded-full border font-mono text-[11px] font-black ${ui.k === k ? 'border-white bg-sky-600 text-white shadow-md' : 'border-sky-400 bg-white/90 text-sky-700'}`}>{k + 1}</div>
          </Html>

          {k === 1 && <group ref={(o) => { props.current.rings = o; }} visible={false}>{kit.conceptRings.map((r, i) => <primitive key={i} object={r} />)}</group>}
          {k === 2 && <group ref={(o) => { props.current.dims = o; }} visible={false}><primitive object={kit.dims} />
            {ui.k === 2 && ui.sub >= 1 && (
              <>
                <Html position={[0, 0.9, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}><Tag>Length 37.6 m</Tag></Html>
                <Html position={[-1.0, 0.15, 1.7]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}><Tag>Span 35.8 m</Tag></Html>
              </>
            )}
          </group>}
          {k === 3 && <group ref={(o) => { props.current.airflow = o; }} scale={SCALE} position={[0, GROUND, 0]} visible={false}><primitive object={kit.airflow} /></group>}
          {k === 6 && <group ref={(o) => { props.current.robots = o; }} visible={false}>
            {kit.robots.map((r, i) => (
              <group key={i} position={[ROBOT_BASES[i][0], 0.08, ROBOT_BASES[i][1]]}>
                <primitive object={r.root} />
              </group>
            ))}
            {kit.sparks.map((s, i) => <primitive key={i} object={s} />)}
          </group>}
          {k === 7 && <group ref={(o) => { props.current.scan = o; }} visible={false}><primitive object={kit.scan} /></group>}
          {k === 9 && <group ref={(o) => { props.current.svc = o; }} visible={false}><primitive object={kit.svc} /></group>}

          {ui.k === k && st && (
            <Html position={[0, 2.15, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
              <Card wide={k === 0 || k === 5}>
                <div className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-sky-700">Stage {k + 1} of 10</div>
                <div className="text-[13px] font-extrabold leading-tight text-slate-900">{st.name}</div>
                {k === 0 && (
                  <ul className="mt-1 space-y-0.5 text-[11.5px] text-slate-700">
                    {reqLines.slice(0, ui.sub).map((l) => <li key={l}>• {l}</li>)}
                  </ul>
                )}
                {k === 3 && (
                  <div className="mt-1.5">
                    <div className="h-1.5 rounded-full" style={{ background: 'linear-gradient(90deg,#2b59ff,#22d3ee,#4ade80,#facc15,#ef4444)' }} />
                    <div className="mt-0.5 flex justify-between font-mono text-[9.5px] text-slate-500"><span>low pressure</span><span>illustrative</span><span>high</span></div>
                  </div>
                )}
                {k === 5 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {planChips.map((c, i) => (
                      <span key={c} className={`rounded px-1.5 py-0.5 font-mono text-[10.5px] font-extrabold ${i < ui.sub ? 'bg-sky-600 text-white' : 'bg-sky-100 text-sky-700'}`}>{i + 1} {c}</span>
                    ))}
                  </div>
                )}
                {k === 7 && (
                  <div className="mt-1.5 grid grid-cols-2 gap-1">
                    {checks.map((c, i) => <span key={c} className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${i < ui.sub ? 'bg-emerald-600 text-white' : 'bg-sky-100 text-sky-700'}`}>{i < ui.sub ? '✓ ' : ''}{c}</span>)}
                  </div>
                )}
                {k === 8 && <div className="mt-1 text-[11.5px] text-emerald-700">Handed over with CAD · BOM · manuals</div>}
                {k === 9 && <div className="mt-1 text-[11.5px] text-amber-700">Service log → next design · recycle</div>}
              </Card>
            </Html>
          )}
          {ui.k === k && k === 4 && ui.sub >= 1 && (
            <>
              <Html position={[0, GROUND + 0.5, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}><Tag>Fuselage</Tag></Html>
              <Html position={[-0.2, GROUND + 0.05, 1.9]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}><Tag>Wing ×2</Tag></Html>
              <Html position={[0.35, GROUND - 0.85, -1.2]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}><Tag>Engine ×2</Tag></Html>
              <Html position={[-1.9, GROUND + 0.5, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}><Tag>Tail unit</Tag></Html>
              <Html position={[0.6, GROUND - 1.0, 0.2]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}><Tag>Landing gear</Tag></Html>
            </>
          )}
        </group>
      ))}
    </>
  );
}

export default function LifecycleFilm() {
  return (
    <AnimationPlayer
      dark
      backdrop="bg-gradient-to-b from-[#6fa9e3] via-[#bcd8f3] to-[#d6e6f7]"
      fov={34}
      title="Product lifecycle · one aircraft, ten PLM stages"
      duration={DURATION}
      steps={STEPS}
      camera={CAMERA}
    >
      <Scene />
    </AnimationPlayer>
  );
}
