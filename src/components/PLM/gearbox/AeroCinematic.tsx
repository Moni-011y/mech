import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useThree } from '@react-three/fiber';
import { Environment, Grid, Html, Lightformer, MeshReflectorMaterial, PerformanceMonitor } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, HueSaturation, N8AO, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode, type DepthOfFieldEffect } from 'postprocessing';
import * as THREE from 'three';
import AnimationPlayer, { useFilmTime, type CamKey, type Step } from './AnimationPlayer';
import { AC, buildAircraft, type Aircraft, type Mode } from './aircraft';
import { Registry } from './build';
import { HG, buildHangar, makeCradle, makeEngineStand, makeWingJig } from './hangar';

/* Aircraft product lifecycle, concept to recycling, told with ONE aircraft model in ten PLM stages:
   1 planning & concept, 2 design & engineering, 3 analysis & simulation, 4 bill of materials, 5 manufacturing
   planning, 6 manufacturing & assembly, 7 quality & testing, 8 delivery & operation, 9 maintenance & service,
   10 retirement & recycling.
   Two copies of the same airframe share one pose; a stage's new look sweeps across from one copy to the other.
   Everything (aircraft, hangar, tooling, textures, light environment) is generated locally, and the whole state is a
   pure function of the film time, so scrubbing, replay and stage jumps are exact. */

const DURATION = 100;
const ROOT_Y = -AC.WHEEL_BOTTOM;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const sm = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};
const ramp = (t: number, a: number, b: number) => sm((t - a) / (b - a));
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
/** 0 -> 1 -> 0 window */
const pulse = (t: number, a: number, b: number, c: number, d: number) => Math.min(ramp(t, a, b), 1 - ramp(t, c, d));

/* ---------------------------------------------------------------- the ten stages */

const STEPS: Step[] = [
  {
    t: 0,
    at: 1.2,
    title: 'Product planning & concept',
    text: 'PLM starts with requirements: who will use the aircraft and what it must do. A concept sketch turns them into a first shape.',
    doing: 'A side-view concept sketch is drawn against the requirements, then grows into a first 3D concept model.',
    why: 'Every later design, cost and test decision is traced back to these requirements.',
    terms: ['Requirements', 'Market study', 'Concept design', 'Trade-off study'],
  },
  {
    t: 10,
    title: 'Product design & engineering',
    text: 'Engineers model every part in 3D CAD and assemble them into one digital aircraft. Changes are made as controlled revisions.',
    doing: 'Fuselage, wings, engines, landing gear and tail are added to the CAD model; the engine nacelle is revised from Rev A to Rev B.',
    why: 'One shared, released model lets aerodynamics, structures and systems teams work on the same latest design.',
    terms: ['3D CAD', 'Assembly', 'Revision', 'ECR / ECO', 'Collaboration'],
  },
  {
    t: 20,
    title: 'Engineering analysis & simulation',
    text: 'The design is tested virtually before metal is cut: airflow, surface pressure and structural stress are calculated.',
    doing: 'Air flows over the aircraft, the surface shows the pressure field, and the wings bend under flight load.',
    why: 'Problems found in simulation cost far less to fix than problems found in a built aircraft.',
    terms: ['CFD', 'FEA', 'Pressure distribution', 'Bending stress', 'Virtual validation'],
  },
  {
    t: 30,
    title: 'Bill of materials (BOM)',
    text: 'The bill of materials lists every part, its number and quantity, and how parts fit together into assemblies.',
    doing: 'The aircraft separates into its main assemblies; each one is matched to its line in the BOM tree, then they go back together.',
    why: 'Purchasing, manufacturing and service all work from the same, controlled parts list.',
    terms: ['eBOM', 'Part number', 'Product structure', 'Quantity', 'Where-used'],
  },
  {
    t: 40,
    at: 40.8,
    title: 'Manufacturing planning',
    text: 'The approved design becomes a manufacturing plan: operations, workstations, tools and the assembly sequence.',
    doing: 'The digital model moves onto the factory floor; components are set out at their stations and the tooling is placed.',
    why: 'The factory builds exactly the released design, in a planned and repeatable order.',
    terms: ['mBOM', 'Routing', 'Workstation', 'Work instruction', 'MPM'],
  },
  {
    t: 48,
    title: 'Manufacturing & assembly',
    text: 'The aircraft is built: fuselage barrels are joined, wings attached, engines hung, the tail and landing gear installed.',
    doing: 'Bare-metal sections come together on cradles, wing jigs, engine stands and the overhead crane.',
    why: 'Each installed part is recorded against the aircraft serial number: its as-built configuration.',
    terms: ['Final assembly', 'Fuselage join', 'Wing-to-body join', 'Systems installation', 'As-built'],
  },
  {
    t: 60,
    title: 'Quality control & testing',
    text: 'The finished airframe is measured and inspected against its design, then painted and released.',
    doing: 'An inspection gantry scans the aircraft, the checks are signed off, and the aircraft is painted.',
    why: 'Verification proves the product matches its approved definition, which certification requires.',
    terms: ['Dimensional inspection', 'NDT', 'Conformity', 'Functional test', 'Release'],
  },
  {
    t: 68,
    title: 'Product delivery & operation',
    text: 'The aircraft leaves the factory and enters airline service; PLM now follows it in operation.',
    doing: 'The hangar doors open, the aircraft rolls out, takes off and climbs away.',
    why: 'Flight hours, cycles and reliability data flow back to engineering and to maintenance planning.',
    terms: ['Delivery', 'Airworthiness certificate', 'Serial number (MSN)', 'In-service data'],
  },
  {
    t: 80,
    at: 80.8,
    title: 'Maintenance & service',
    text: 'Years later the aircraft returns for scheduled maintenance; parts are inspected or replaced and the records are updated.',
    doing: 'Engine 2 is lowered onto its stand and replaced, the landing gear is inspected, and the work is logged.',
    why: 'PLM keeps the real configuration and service history of the aircraft current for its whole life.',
    terms: ['MRO', 'C-check', 'Service bulletin', 'Configuration management', 'Traceability'],
  },
  {
    t: 90,
    at: 90.8,
    title: 'Retirement & recycling',
    text: 'At the end of its service life the aircraft is taken apart: valuable parts are reused and the materials recycled.',
    doing: 'Engines and serviceable parts go to reuse; the airframe is separated so its materials can be recycled.',
    why: 'Planning for end of life closes the loop: less waste, recovered value and lower environmental impact.',
    terms: ['End of life', 'Part-out', 'Material recovery', 'Circular economy'],
  },
];

/* ---------------------------------------------------------------- looks: one per phase, swept between the two copies */

interface Look {
  t: number;
  look: Mode;
  kind: 'cut' | 'sweep' | 'build';
  d?: number;
  /** half-length of the sweep along x */
  r?: number;
}
const LOOKS: Look[] = [
  { t: 0, look: 'sketch', kind: 'cut' },
  { t: 10, look: 'cad', kind: 'build', d: 6.2 },
  { t: 20.2, look: 'heat', kind: 'sweep', d: 1.6, r: 3.2 },
  { t: 30.2, look: 'bom', kind: 'sweep', d: 1.4, r: 3.4 },
  { t: 40, look: 'blueprint', kind: 'cut' },
  { t: 47.2, look: 'raw', kind: 'sweep', d: 1.6, r: 5 },
  { t: 60.6, look: 'scan', kind: 'sweep', d: 3.2, r: 2.8 },
  { t: 64.6, look: 'final', kind: 'sweep', d: 1.8, r: 2.8 },
  // stage 8: the operator's livery (Lasak Edu) is applied as the aircraft is handed over
  { t: 68.0, look: 'brand', kind: 'sweep', d: 1.6, r: 2.8 },
  { t: 80, look: 'service', kind: 'cut' },
];

/* ---------------------------------------------------------------- pose of the airframe (pure function of t) */

interface Pose {
  rootX: number;
  rootY: number;
  pitch: number;
  scaleZ: number;
  nose: number;
  aft: number;
  wingR: number;
  wingL: number;
  wingY: number;
  flex: number;
  engR: [number, number, number];
  engL: [number, number, number];
  engScale: number;
  tailX: number;
  tailY: number;
  gearY: number;
  gNose: number;
  gMain: number;
}

/** delivery: roll-out, take-off roll, rotation and climb (x along the apron, y above the runway) */
function flightPath(t: number) {
  let x = 9 * ramp(t, 69.6, 73.2);
  let y = 0;
  if (t > 73.2) {
    const u = Math.min(1, (t - 73.2) / 3.4);
    x = 9 + 15 * u * u;
  }
  if (t > 76.6) {
    const v = t - 76.6;
    x = 24 + 8.8 * v;
    y = 0.4 * v * v;
  }
  const pitch = 0.16 * ramp(t, 75.9, 76.8) - 0.05 * ramp(t, 77.6, 79);
  return { x, y, pitch };
}

/** assembly offsets of the bare airframe on the assembly time base (tA 10 = parts at their stations, 28.6 = complete) */
function assembly(tA: number) {
  return {
    nose: 2.4 * (1 - ramp(tA, 10.8, 13.2)),
    aft: -2.4 * (1 - ramp(tA, 11.6, 14.0)),
    wingR: 2.0 * (1 - ramp(tA, 14.0, 16.6)),
    wingL: 2.0 * (1 - ramp(tA, 14.3, 16.9)),
    engX: 2.6 * (1 - ramp(tA, 17.2, 19.0)),
    engY: -0.06 * (1 - ramp(tA, 19.2, 20.6)),
    tailX: -1.4 * (1 - ramp(tA, 21.0, 22.6)),
    tailY: 0.55 * (1 - ramp(tA, 22.6, 24.0)),
    gNose: 1 - ramp(tA, 24.3, 25.7),
    gMain: 1 - ramp(tA, 24.6, 26.1),
    standBack: ramp(tA, 20.8, 22.0),
    standOut: ramp(tA, 22.0, 23.4),
    drop: ramp(tA, 26.2, 26.8),
    away: ramp(tA, 27.4, 28.6),
    jigOut: ramp(tA, 26.8, 28.0),
    attached: tA < 24.2,
    liftClear: ramp(tA, 24.2, 25.4),
    park: ramp(tA, 25.4, 26.8),
  };
}
type Asm = ReturnType<typeof assembly>;
/** stage 5 sets the parts out at their stations; stage 6 runs the assembly 1.5x faster than real time base */
function assemblyAt(t: number): Asm {
  if (t < 48) {
    const k = ramp(t, 40.8, 43.2);
    const a = assembly(10);
    return { ...a, nose: a.nose * k, aft: a.aft * k, wingR: a.wingR * k, wingL: a.wingL * k, engX: a.engX * k, engY: a.engY * k, tailX: a.tailX * k, tailY: a.tailY * k, gNose: k, gMain: k };
  }
  return assembly(10 + (t - 48) * 1.5);
}

function poseAt(t: number): Pose {
  const P: Pose = { rootX: 0, rootY: 0, pitch: 0, scaleZ: 1, nose: 0, aft: 0, wingR: 0, wingL: 0, wingY: 0, flex: 0, engR: [0, 0, 0], engL: [0, 0, 0], engScale: 1 + 0.06 * ramp(t, 16.4, 17.8), tailX: 0, tailY: 0, gearY: 0, gNose: 0, gMain: 0 };
  if (t < 10) {
    // 2D side-elevation sketch inflating into a 3D concept
    P.scaleZ = mix(0.02, 1, ramp(t, 3.8, 6.8));
  } else if (t >= 20 && t < 30) {
    // flight condition: gear up, wings bend under load
    const g = pulse(t, 20.4, 21.4, 29.0, 29.8);
    P.gNose = g;
    P.gMain = g;
    P.flex = 0.032 * pulse(t, 25.0, 26.4, 28.6, 29.6);
    P.engR[1] = P.engL[1] = 0.86 * P.flex;
  } else if (t >= 30 && t < 40) {
    // exploded product structure, then back together
    const e = (i: number) => ramp(t, 31 + 0.3 * i, 32.6 + 0.3 * i) * (1 - ramp(t, 38, 39.6));
    P.rootY = 0.5 * e(0);
    P.nose = 1.0 * e(0);
    P.aft = -1.0 * e(0);
    P.wingR = 1.1 * e(1);
    P.wingL = 1.1 * e(1);
    P.wingY = 0.12 * e(1);
    P.engR = [0, -0.6 * e(2), 0.28 * e(2)];
    P.engL = [0, -0.6 * e(2), -0.28 * e(2)];
    P.gearY = -0.42 * e(3);
    P.tailX = -0.5 * e(4);
    P.tailY = 0.55 * e(4);
  } else if (t >= 40 && t < 60.6) {
    const a = assemblyAt(t);
    P.nose = a.nose;
    P.aft = a.aft;
    P.wingR = a.wingR;
    P.wingL = a.wingL;
    P.engR = [a.engX, a.engY, 0];
    P.engL = [a.engX, a.engY, 0];
    P.tailX = a.tailX;
    P.tailY = a.tailY;
    P.gNose = a.gNose;
    P.gMain = a.gMain;
  } else if (t >= 68 && t < 80) {
    const f = flightPath(t);
    P.rootX = f.x;
    P.rootY = f.y;
    P.pitch = f.pitch;
    P.gNose = ramp(t, 77.2, 78.4);
    P.gMain = ramp(t, 77.4, 78.6);
  } else if (t >= 80 && t < 90) {
    // engine 2 change
    const drop = -0.06 * (ramp(t, 81.6, 82.4) - ramp(t, 87.6, 88.4));
    const out = 2.4 * (ramp(t, 82.6, 84.2) - ramp(t, 85.8, 87.4));
    P.engR = [0, drop, out];
  } else if (t >= 90) {
    // part-out and teardown
    const drop = -0.06 * ramp(t, 91.0, 91.5);
    const out = ramp(t, 91.6, 93.4);
    P.engR = [2.4 * out, drop, 2.6 * out];
    P.engL = [2.4 * out, drop, -2.6 * out];
    const g = ramp(t, 93.4, 94.2);
    P.gNose = g;
    P.gMain = g;
    P.nose = 1.3 * ramp(t, 94.4, 96.6);
    P.aft = -1.3 * ramp(t, 94.6, 96.8);
    P.tailX = P.aft;
    P.wingR = 1.6 * ramp(t, 94.8, 97.0);
    P.wingL = 1.6 * ramp(t, 94.8, 97.0);
  }
  return P;
}

/** parts of the CAD model appear one by one while it is being built */
const BUILD = { fus: 10.3, wing: 11.5, eng: 12.7, gear: 13.7, tail: 14.7 };
type Base = { eng: THREE.Vector3[] };

function applyPose(ac: Aircraft, P: Pose, base: Base, build: number | null) {
  ac.root.position.set(P.rootX, ROOT_Y + P.rootY, 0);
  ac.root.rotation.set(0, 0, P.pitch);
  ac.root.scale.set(1, 1, P.scaleZ);
  const show = (key: keyof typeof BUILD) => (build === null ? { vis: true, dy: 0 } : { vis: build >= BUILD[key], dy: 0.45 * (1 - ramp(build, BUILD[key], BUILD[key] + 1)) });
  const fus = show('fus');
  const wing = show('wing');
  const eng = show('eng');
  const gear = show('gear');
  const tail = show('tail');
  ac.parts.fuselage.visible = fus.vis;
  ac.parts.fuselage.position.y = fus.dy;
  ac.sections.nose.position.x = P.nose;
  ac.sections.aft.position.x = P.aft;
  ac.parts.wingR.visible = ac.parts.wingL.visible = wing.vis;
  ac.parts.wingR.position.set(0, P.wingY + wing.dy, P.wingR);
  ac.parts.wingL.position.set(0, P.wingY + wing.dy, -P.wingL);
  ac.parts.wingR.rotation.x = -P.flex;
  ac.parts.wingL.rotation.x = P.flex;
  ac.parts.engines.visible = eng.vis;
  ac.engineGroups.forEach((eg, i) => {
    const b = base.eng[i];
    const o = b.z > 0 ? P.engR : P.engL;
    eg.position.set(b.x + o[0], b.y + o[1] + eng.dy, b.z + o[2]);
    eg.scale.setScalar(P.engScale);
  });
  ac.parts.tail.visible = tail.vis;
  ac.parts.tail.position.set(P.tailX, P.tailY + tail.dy, 0);
  ac.parts.gear.visible = gear.vis;
  ac.parts.gear.position.y = P.gearY + gear.dy;
  const legs = ac.gearLegs;
  legs[0].rotation.z = 1.45 * P.gNose;
  legs[1].rotation.x = 1.5 * P.gMain;
  legs[2].rotation.x = -1.5 * P.gMain;
}

/* ---------------------------------------------------------------- camera direction */

type V3 = [number, number, number];
interface K {
  t: number;
  p: V3;
  q: V3;
}
const SHOTS: { t0: number; keys: K[] }[] = [
  {
    // digital phases: concept, CAD, simulation, BOM
    t0: 0,
    keys: [
      { t: 0, p: [0.3, 0.95, 6.4], q: [0, 0.85, 0] },
      { t: 3.8, p: [0.2, 0.95, 6.2], q: [0, 0.85, 0] },
      { t: 6.8, p: [3.6, 1.7, 4.8], q: [0, 0.75, 0] },
      { t: 9.6, p: [4.9, 2.1, 3.2], q: [0.2, 0.7, 0] },
      { t: 13, p: [3.4, 2.5, 4.6], q: [0, 0.7, 0] },
      { t: 16.6, p: [2.7, 0.8, 2.3], q: [0.75, 0.35, 0.86] },
      { t: 19.6, p: [-3.4, 2.6, 4.8], q: [0, 0.8, 0] },
      { t: 22.6, p: [4.0, 1.2, 3.8], q: [0, 0.7, 0.4] },
      { t: 25.6, p: [5.4, 1.05, 2.6], q: [0, 0.7, 1.2] },
      { t: 28.6, p: [-2.6, 1.6, 4.6], q: [0, 0.8, 0] },
      { t: 31.2, p: [4.8, 2.4, 5.2], q: [0, 0.9, 0] },
      { t: 34.6, p: [1.0, 2.9, 7.0], q: [0, 0.8, 0] },
      { t: 38, p: [-4.2, 2.5, 5.4], q: [0, 0.8, 0] },
      { t: 40, p: [-4.4, 2.5, 5.2], q: [0, 0.8, 0] },
    ],
  },
  {
    // factory: planning, assembly, quality, delivery (the delivery camera hands over to a chase camera)
    t0: 40,
    keys: [
      { t: 40, p: [6.0, 2.75, 5.3], q: [0, 0.3, 0] },
      { t: 44, p: [1.6, 2.75, 5.9], q: [0, 0.3, 0.5] },
      { t: 47.6, p: [5.6, 2.4, 3.6], q: [0, 0.55, 0.3] },
      { t: 50.4, p: [5.2, 2.4, 4.2], q: [0, 0.6, 0] },
      { t: 52.7, p: [0.8, 2.7, 4.9], q: [0, 0.5, 0.6] },
      { t: 54.9, p: [2.7, 0.62, 3.0], q: [0.75, 0.3, 0.86] },
      { t: 57.2, p: [-5.0, 2.3, 4.8], q: [-1.6, 1.1, 0] },
      { t: 59.8, p: [-1.2, 0.5, 4.5], q: [0, 0.45, 0.3] },
      { t: 62.4, p: [-3.4, 1.8, 4.4], q: [0, 0.75, 0] },
      { t: 65.4, p: [3.6, 1.2, 4.6], q: [0, 0.8, 0] },
      { t: 68, p: [4.9, 0.95, 3.6], q: [1.0, 0.8, 0] },
      { t: 70.5, p: [5.8, 1.0, 4.4], q: [3.0, 0.85, 0] },
      { t: 72.5, p: [8.5, 1.1, 5.6], q: [7.0, 0.9, 0] },
      { t: 80, p: [8.5, 1.1, 5.6], q: [7.0, 0.9, 0] },
    ],
  },
  {
    // maintenance hangar, years later
    t0: 80,
    keys: [
      { t: 80, p: [-3.8, 1.7, 5.0], q: [0, 0.8, 0] },
      { t: 82.2, p: [3.0, 0.95, 3.6], q: [0.8, 0.4, 0.86] },
      { t: 85, p: [3.6, 0.9, 4.9], q: [0.6, 0.35, 2.2] },
      { t: 87.8, p: [2.5, 0.75, 2.7], q: [0.72, 0.35, 0.9] },
      { t: 90, p: [-1.4, 0.6, 3.8], q: [0, 0.4, 0.45] },
    ],
  },
  {
    // end of life
    t0: 90,
    keys: [
      { t: 90, p: [5.4, 2.2, 5.4], q: [0, 0.7, 0] },
      { t: 93.4, p: [4.2, 2.6, 5.8], q: [1.2, 0.4, 1.4] },
      { t: 96.8, p: [-2.6, 2.7, 5.7], q: [0.2, 0.5, 0.6] },
      { t: 100, p: [-5.4, 2.5, 1.0], q: [0.6, 0.5, 0.4] },
    ],
  },
];
const easeIn = (u: number) => 2 * u * u - u * u * u;
const easeOut = (u: number) => 1 - easeIn(1 - u);
function sample(keys: K[], t: number): { pos: V3; target: V3 } {
  if (t <= keys[0].t) return { pos: keys[0].p, target: keys[0].q };
  const n = keys.length;
  if (t >= keys[n - 1].t) return { pos: keys[n - 1].p, target: keys[n - 1].q };
  let i = 0;
  while (t > keys[i + 1].t) i++;
  let u = (t - keys[i].t) / (keys[i + 1].t - keys[i].t);
  if (i === 0) u = easeIn(u);
  if (i === n - 2) u = easeOut(u);
  const k0 = keys[Math.max(0, i - 1)];
  const k1 = keys[i];
  const k2 = keys[i + 1];
  const k3 = keys[Math.min(n - 1, i + 2)];
  const cr = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
  return { pos: [0, 1, 2].map((j) => cr(k0.p[j], k1.p[j], k2.p[j], k3.p[j])) as V3, target: [0, 1, 2].map((j) => cr(k0.q[j], k1.q[j], k2.q[j], k3.q[j])) as V3 };
}
/** chase camera for the roll-out and take-off: an offset that swings from beside the nose to behind and below */
function chase(t: number): { pos: V3; target: V3 } {
  const f = flightPath(t);
  const tg: V3 = [f.x + 0.6, ROOT_Y + f.y + 0.15, 0];
  const offs: [number, V3][] = [
    [70, [2.6, 0.45, 5.4]],
    [73, [-1.5, 0.5, 6.4]],
    [75.6, [-4.6, 0.45, 6.9]],
    [77.6, [-6.6, -0.2, 7.4]],
    [80, [-7.6, -0.9, 7.8]],
  ];
  let i = 0;
  while (i < offs.length - 2 && t > offs[i + 1][0]) i++;
  const u = sm((t - offs[i][0]) / (offs[i + 1][0] - offs[i][0]));
  const o = [0, 1, 2].map((j) => mix(offs[i][1][j], offs[i + 1][1][j], u)) as V3;
  const pos: V3 = [tg[0] + o[0], Math.max(0.35, tg[1] + o[1]), tg[2] + o[2]];
  return { pos, target: tg };
}
function cameraAt(t: number): CamKey {
  let shot = SHOTS[0];
  for (const s of SHOTS) if (t >= s.t0) shot = s;
  let { pos, target } = sample(shot.keys, t);
  if (t >= 70 && t < 80) {
    const w = ramp(t, 70, 72.4);
    const c = chase(t);
    pos = [0, 1, 2].map((j) => mix(pos[j], c.pos[j], w)) as V3;
    target = [0, 1, 2].map((j) => mix(target[j], c.target[j], w)) as V3;
  }
  return { t, pos, target };
}
/** 0 = black, 1 = picture: fade in at the start, dips to black between the digital world, the factory, the years in
    service and the end of life */
const DIPS = [40, 80, 90];
function fadeAt(t: number) {
  let f = ramp(t, 0, 1.2);
  for (const c of DIPS) if (Math.abs(t - c) < 1) f = Math.min(f, t < c ? 1 - ramp(t, c - 0.6, c) : ramp(t, c, c + 0.8));
  return f;
}

/* ---------------------------------------------------------------- annotations */

interface PinDef {
  p: V3;
  title: string;
  sub?: string;
  flip?: boolean;
}
const PINS: { t0: number; t1: number; pins: PinDef[] }[] = [
  { t0: 16.2, t1: 19.4, pins: [{ p: [1.12, 0.42, 0.86], title: 'Nacelle Rev A → Rev B', sub: 'ECO-0142 · fan diameter +6% · approved' }] },
  {
    t0: 21.8,
    t1: 24.8,
    pins: [
      { p: [2.08, 0.66, 0], title: 'Stagnation point', sub: 'highest pressure', flip: true },
      { p: [0.15, 0.8, 1.2], title: 'Suction over the wing', sub: 'low pressure gives lift', flip: true },
    ],
  },
  {
    t0: 25.6,
    t1: 29.0,
    pins: [
      { p: [0.05, 0.62, 0.5], title: 'Peak bending stress', sub: 'wing root (FEA)', flip: true },
      { p: [-0.75, 0.85, 2.15], title: 'Wing-tip deflection', sub: 'under 2.5 g load case' },
    ],
  },
  {
    t0: 43.6,
    t1: 47.6,
    pins: [
      { p: [1.9, 0.02, 0.55], title: 'Op 10 · Fuselage join' },
      { p: [-0.2, 0.02, 2.05], title: 'Op 20 · Wing join', flip: true },
      { p: [3.1, 0.02, 1.15], title: 'Op 30 · Engines' },
      { p: [-2.6, 0.02, 1.7], title: 'Op 40 · Empennage', flip: true },
    ],
  },
  {
    t0: 57.4,
    t1: 59.8,
    pins: [
      { p: [0.5, 0.82, 0.36], title: 'Wiring & avionics installed' },
      { p: [-0.05, 0.24, 0.53], title: 'Main landing gear', sub: 'retraction test', flip: true },
    ],
  },
  {
    t0: 61.2,
    t1: 63.8,
    pins: [
      { p: [0.3, 1.1, 0], title: 'Laser scan', sub: 'surface within ±0.25 mm' },
      { p: [-0.15, 0.63, 1.5], title: 'Ultrasonic NDT', sub: 'wing skin and joints', flip: true },
    ],
  },
  { t0: 81.2, t1: 84.8, pins: [{ p: [0.72, 0.38, 2.6], title: 'Engine 2 removed', sub: 'ESN 7X-44120 · to overhaul shop' }] },
  { t0: 86.2, t1: 88.6, pins: [{ p: [0.72, 0.5, 1.5], title: 'Replacement engine', sub: 'ESN 7X-51877 · record updated' }] },
  { t0: 88.6, t1: 89.6, pins: [{ p: [-0.05, 0.25, 0.53], title: 'Main gear inspection', sub: 'no findings' }] },
  { t0: 91.8, t1: 94.2, pins: [{ p: [3.12, 0.55, 3.5], title: 'Engines → overhaul & reuse' }] },
  {
    t0: 96.8,
    t1: 100,
    pins: [
      { p: [-2.6, 1.12, 0.2], title: 'Aluminium barrels', sub: 'shred and remelt', flip: true },
      { p: [-0.2, 0.7, 3.3], title: 'Wings', sub: 'aluminium alloy recovery' },
      { p: [3.0, 1.0, 0.2], title: 'Flight deck & avionics', sub: 'serviceable parts resold' },
    ],
  },
];

function Pin({ p, title, sub, flip }: PinDef) {
  return (
    <Html position={p} zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}>
      <div className="relative" style={{ width: 0, height: 0 }}>
        <span className="absolute -left-[4px] -top-[4px] h-2 w-2 rounded-full border border-white bg-sky-400 shadow" />
        <svg className="absolute overflow-visible" style={{ left: 0, top: 0 }} width="1" height="1">
          <polyline points={flip ? '0,0 -16,-28 -44,-28' : '0,0 16,-28 44,-28'} fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="1" />
        </svg>
        <div className="absolute whitespace-nowrap rounded-md border border-white/25 bg-slate-950/75 px-2 py-1 text-white shadow-lg backdrop-blur-sm" style={flip ? { right: 46, top: -40 } : { left: 46, top: -40 }}>
          <div className="text-[11.5px] font-bold leading-tight">{title}</div>
          {sub && <div className="text-[10px] leading-tight text-slate-300">{sub}</div>}
        </div>
      </div>
    </Html>
  );
}

/* data cards drawn over the film (requirements, BOM tree, plan, checklist, records) */
interface Row {
  t: number;
  a: string;
  b?: string;
  depth?: number;
}
interface Card {
  id: string;
  t0: number;
  t1: number;
  title: string;
  note?: string;
  side: 'left' | 'right';
  kind: 'list' | 'tree' | 'check';
  rows: Row[];
  /** tree: times at which each row is highlighted */
  hl?: number[];
}
const CARDS: Card[] = [
  {
    id: 'req',
    t0: 0.8,
    t1: 9.6,
    title: 'Top-level requirements',
    note: 'Illustrative targets',
    side: 'left',
    kind: 'list',
    rows: [
      { t: 1.2, a: 'Passengers', b: '180 (two-class)' },
      { t: 2.0, a: 'Range', b: '6,000 km' },
      { t: 2.8, a: 'Cruise speed', b: 'Mach 0.78' },
      { t: 3.6, a: 'Fuel burn', b: '−15 % vs previous type' },
      { t: 4.4, a: 'Safety', b: 'Certify to CS-25 / FAR 25' },
    ],
  },
  {
    id: 'collab',
    t0: 10.6,
    t1: 15.9,
    title: 'One shared 3D model',
    side: 'left',
    kind: 'list',
    rows: [
      { t: 10.9, a: 'Aerodynamics', b: 'outer shape' },
      { t: 11.6, a: 'Structures', b: 'wing box, frames' },
      { t: 12.3, a: 'Propulsion', b: 'engines, pylons' },
      { t: 13.0, a: 'Systems', b: 'gear, hydraulics' },
      { t: 13.7, a: 'Manufacturing eng.', b: 'buildability' },
    ],
  },
  {
    id: 'bom',
    t0: 31.0,
    t1: 39.7,
    title: 'Engineering BOM · A100-000',
    side: 'right',
    kind: 'tree',
    rows: [
      { t: 31.0, a: 'Aircraft', b: 'A100-000 ×1', depth: 0 },
      { t: 31.0, a: 'Fuselage', b: '110-000 ×1', depth: 1 },
      { t: 31.0, a: 'Wings', b: '120-000 ×2', depth: 1 },
      { t: 31.0, a: 'Wing structure', b: '121-000 ×2', depth: 2 },
      { t: 31.0, a: 'Flaps', b: '122-000 ×4', depth: 2 },
      { t: 31.0, a: 'Engines', b: '130-000 ×2', depth: 1 },
      { t: 31.0, a: 'Landing gear', b: '140-000 ×3', depth: 1 },
      { t: 31.0, a: 'Cockpit', b: '150-000 ×1', depth: 1 },
      { t: 31.0, a: 'Avionics', b: '160-000 ×1', depth: 1 },
    ],
    hl: [32.0, 32.7, 33.4, 34.1, 34.8, 35.5, 36.2, 36.9, 37.6],
  },
  {
    id: 'plan',
    t0: 40.8,
    t1: 47.8,
    title: 'Manufacturing plan · eBOM → mBOM',
    side: 'left',
    kind: 'list',
    rows: [
      { t: 43.4, a: 'Op 10', b: 'Fuselage join · cradles' },
      { t: 44.1, a: 'Op 20', b: 'Wing-to-body join · jigs' },
      { t: 44.8, a: 'Op 30', b: 'Engine install · stands' },
      { t: 45.5, a: 'Op 40', b: 'Empennage · crane' },
      { t: 46.2, a: 'Op 50', b: 'Gear, wiring, avionics' },
    ],
  },
  {
    id: 'qc',
    t0: 60.6,
    t1: 67.8,
    title: 'Quality record · MSN 0001',
    side: 'left',
    kind: 'check',
    rows: [
      { t: 62.0, a: 'Dimensional inspection', b: 'laser scan' },
      { t: 63.0, a: 'Non-destructive testing', b: 'ultrasonic' },
      { t: 63.9, a: 'Systems functional test' },
      { t: 66.0, a: 'Paint & final conformity' },
      { t: 67.0, a: 'Released for delivery' },
    ],
  },
  {
    id: 'ops',
    t0: 70.4,
    t1: 79.4,
    title: 'In service · MSN 0001',
    side: 'left',
    kind: 'check',
    rows: [
      { t: 70.8, a: 'Certificate of airworthiness' },
      { t: 71.8, a: 'Delivered to operator' },
      { t: 75.0, a: 'Flight hours & cycles logged' },
      { t: 77.2, a: 'Reliability data → engineering' },
    ],
  },
  {
    id: 'mro',
    t0: 80.6,
    t1: 89.6,
    title: 'Maintenance record · year 8',
    note: '24,000 flight cycles',
    side: 'left',
    kind: 'check',
    rows: [
      { t: 81.0, a: 'C-check opened' },
      { t: 82.8, a: 'Engine 2 removed', b: 'ESN 7X-44120' },
      { t: 87.8, a: 'Engine 2 installed', b: 'ESN 7X-51877' },
      { t: 88.8, a: 'Main gear inspected' },
      { t: 89.2, a: 'SB-71-018 embodied', b: 'configuration updated' },
    ],
  },
  {
    id: 'eol',
    t0: 90.6,
    t1: 100,
    title: 'End of life · year 25',
    side: 'left',
    kind: 'list',
    rows: [
      { t: 92.4, a: 'Engines', b: 'overhaul and reuse' },
      { t: 94.2, a: 'Landing gear', b: 'overhaul and reuse' },
      { t: 95.2, a: 'Avionics & interior', b: 'resale or reuse' },
      { t: 96.8, a: 'Aluminium alloys', b: 'remelted' },
      { t: 97.5, a: 'Titanium & steel', b: 'recovered' },
      { t: 98.2, a: 'Composites', b: 'fibre recovery' },
      { t: 99.0, a: 'Up to ~90 % of weight', b: 'reused or recycled' },
    ],
  },
];

function CardView({ card, t }: { card: Card; t: number }) {
  const rows = card.rows.filter((r) => t >= r.t);
  let hi = -1;
  if (card.hl) card.hl.forEach((h, i) => t >= h && (hi = i));
  return (
    <div
      className={`pointer-events-none absolute top-3 hidden w-[15.5rem] rounded-xl border border-white/15 bg-slate-950/70 p-2.5 text-white shadow-xl backdrop-blur-md sm:block ${card.side === 'left' ? 'left-3' : 'right-3'}`}
      style={{ top: card.side === 'right' ? 40 : 12 }}
    >
      <div className="flex items-baseline justify-between gap-2">
        <div className="text-[11.5px] font-extrabold tracking-wide">{card.title}</div>
        {card.note && <div className="font-mono text-[9.5px] text-slate-400">{card.note}</div>}
      </div>
      <ul className="mt-1.5 space-y-[3px]">
        {rows.map((r, i) => (
          <li
            key={r.a}
            className={`flex items-baseline justify-between gap-2 rounded px-1 text-[11px] leading-tight ${card.kind === 'tree' && i === hi ? 'bg-sky-500/30 text-white' : 'text-slate-200'}`}
            style={card.kind === 'tree' ? { paddingLeft: 4 + (r.depth ?? 0) * 12 } : undefined}
          >
            <span className="flex items-baseline gap-1.5">
              {card.kind === 'check' && <span className="text-emerald-400">✓</span>}
              {card.kind === 'tree' && (r.depth ?? 0) > 0 && <span className="text-slate-500">└</span>}
              <span className="font-semibold">{r.a}</span>
            </span>
            {r.b && <span className="whitespace-nowrap font-mono text-[10px] text-slate-400">{r.b}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------------------------------------------------------------- props built locally */

function drawingSheetTexture() {
  const c = document.createElement('canvas');
  c.width = 1536;
  c.height = 768;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0b1a33';
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = 'rgba(120,170,230,0.12)';
  g.lineWidth = 1;
  for (let x = 0; x < c.width; x += 32) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, c.height);
    g.stroke();
  }
  for (let y = 0; y < c.height; y += 32) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(c.width, y);
    g.stroke();
  }
  g.strokeStyle = 'rgba(220,235,255,0.85)';
  g.lineWidth = 4;
  g.strokeRect(24, 24, c.width - 48, c.height - 48);
  g.lineWidth = 2;
  // title block, top right (the aircraft sits low on the sheet)
  const bx = c.width - 520;
  const by = 24;
  g.strokeRect(bx, by, 496, 126);
  g.beginPath();
  g.moveTo(bx, by + 58);
  g.lineTo(bx + 496, by + 58);
  g.moveTo(bx + 250, by + 58);
  g.lineTo(bx + 250, by + 126);
  g.stroke();
  g.fillStyle = 'rgba(220,235,255,0.9)';
  g.font = 'bold 30px ui-monospace, Menlo, Consolas, monospace';
  g.fillText('A100 CONCEPT · SIDE ELEVATION', bx + 15, by + 40);
  g.font = '22px ui-monospace, Menlo, Consolas, monospace';
  g.fillText('REQ-001 … REQ-005', bx + 15, by + 100);
  g.fillText('SHEET 1 OF 3 · REV –', bx + 265, by + 100);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** painted floor tape outlining a work zone */
function zoneTape(reg: Registry, x0: number, x1: number, z0: number, z1: number, color: string) {
  const g = new THREE.Group();
  const mat = reg.m(new THREE.MeshStandardMaterial({ color, roughness: 0.55, emissive: new THREE.Color(color), emissiveIntensity: 0.25 }));
  const w = 0.04;
  const strip = (cx: number, cz: number, sx: number, sz: number) => {
    const m = new THREE.Mesh(reg.g(new THREE.BoxGeometry(sx, 0.004, sz)), mat);
    m.position.set(cx, 0.004, cz);
    m.receiveShadow = true;
    g.add(m);
  };
  strip((x0 + x1) / 2, z0, x1 - x0, w);
  strip((x0 + x1) / 2, z1, x1 - x0, w);
  strip(x0, (z0 + z1) / 2, w, z1 - z0);
  strip(x1, (z0 + z1) / 2, w, z1 - z0);
  return g;
}

/* ---------------------------------------------------------------- the film */

function Film({ quality, onDecline }: { quality: 'high' | 'low'; onDecline: () => void }) {
  const { gl, scene, camera } = useThree();
  const setDpr = useThree((s) => s.setDpr);
  const size = useThree((s) => s.size);
  const controls = useThree((s) => s.controls) as unknown as { target: THREE.Vector3 } | null;
  const dof = useRef<DepthOfFieldEffect>(null);
  const veil = useRef<HTMLDivElement>(null);
  const gridRef = useRef<THREE.Group>(null);
  const floorRef = useRef<THREE.Mesh>(null);
  // React state only changes when an annotation or card appears or changes, not every frame
  const [ui, setUi] = useState({ pins: -1, card: '', cardT: 0, dof: false });
  const uiKey = useRef('');

  const kit = useMemo(() => {
    const reg = new Registry();
    const hangar = buildHangar(reg);
    const copies = [buildAircraft(), buildAircraft()] as const;
    const yellow = reg.m(new THREE.MeshStandardMaterial({ color: '#e8b400', metalness: 0.35, roughness: 0.45 }));
    const dark = reg.m(new THREE.MeshStandardMaterial({ color: '#1f252d', metalness: 0.5, roughness: 0.6 }));

    // per-film material tuning of the looks: brighter line work on the dark digital stage, satin clear coat
    copies.forEach((ac) => {
      const tune = (m: Mode, fn: (mat: THREE.Material) => void) => {
        ac.setMode(m);
        const seen = new Set<THREE.Material>();
        ac.root.traverse((o) => {
          const mat = (o as THREE.Mesh).material as THREE.Material | undefined;
          if (mat && !Array.isArray(mat) && !seen.has(mat)) {
            seen.add(mat);
            fn(mat);
          }
        });
      };
      tune('sketch', (m) => (m as THREE.MeshBasicMaterial).wireframe && ((m as THREE.MeshBasicMaterial).color.set('#fcd34d'), ((m as THREE.MeshBasicMaterial).opacity = 0.28)));
      tune('blueprint', (m) => (m as THREE.MeshBasicMaterial).wireframe && ((m as THREE.MeshBasicMaterial).color.set('#7cc4ff'), ((m as THREE.MeshBasicMaterial).opacity = 0.32)));
      tune('final', (m) => {
        const p = m as THREE.MeshPhysicalMaterial;
        if (p.isMeshPhysicalMaterial) {
          p.clearcoatRoughness = Math.max(p.clearcoatRoughness, 0.24);
          p.roughness = Math.max(p.roughness, 0.32);
        }
      });
      tune('raw', (m) => {
        const s = m as THREE.MeshStandardMaterial;
        if (s.isMeshStandardMaterial && s.metalness > 0.8) s.roughness = Math.max(s.roughness, 0.36);
      });
      ac.root.position.y = ROOT_Y;
      ac.root.updateMatrixWorld(true);
    });
    const ref = copies[0];
    const base: Base = { eng: ref.engineGroups.map((eg) => eg.position.clone()) };

    // measure the assembled airframe so the tooling touches it exactly
    const ray = new THREE.Raycaster();
    const hitY = (obj: THREE.Object3D, x: number, z: number, up: boolean) => {
      ray.set(new THREE.Vector3(x, up ? -1 : 5, z), new THREE.Vector3(0, up ? 1 : -1, 0));
      const h = ray.intersectObject(obj, true).filter((i) => (i.object as THREE.Mesh).isMesh && !(i.object as THREE.InstancedMesh).isInstancedMesh);
      return h.length ? h[0].point.y : null;
    };
    const S = ref.sections;
    const cradles = ([
      { sec: 'nose', x: 1.5 },
      { sec: 'mid', x: 0.2 },
      { sec: 'mid', x: -0.75 },
      { sec: 'aft', x: -1.75 },
    ] as const).map((d) => {
      const bot = hitY(S[d.sec], d.x, 0, true) ?? 0.36;
      const top = hitY(S[d.sec], d.x, 0, false) ?? 1.07;
      const g = makeCradle(reg, bot, (top - bot) / 2, yellow, dark);
      g.position.x = d.x;
      return { ...d, g };
    });
    const jigs = ([1, -1] as const).map((s) => {
      const wing = s > 0 ? ref.parts.wingR : ref.parts.wingL;
      const pads = [0.95, 1.7].map((zz) => {
        let xa = -9;
        let xb = 9;
        for (let x = 1.2; x > -1.2; x -= 0.02) {
          if (hitY(wing, x, s * zz, true) !== null) {
            xa = Math.max(xa, x);
            xb = Math.min(xb, x);
          }
        }
        const x = xb + (xa - xb) * 0.55;
        return { x, z: s * zz, h: hitY(wing, x, s * zz, true) ?? 0.45 };
      });
      return { s, ...makeWingJig(reg, pads, yellow, dark) };
    });
    const stands = ref.engineGroups.map((eg, i) => ({ g: makeEngineStand(reg, ROOT_Y + eg.position.y - 0.06, 0.215, yellow, dark), base: base.eng[i] }));
    // tail rigging: hook block, spreader bar and two slings to the tailplane
    const attach = ([1, -1] as const).map((s) => hitY(ref.parts.tail, -1.75, s * 0.6, false) ?? ROOT_Y + 0.08);
    const rig = new THREE.Group();
    const cable = new THREE.Mesh(reg.g(new THREE.CylinderGeometry(0.007, 0.007, 1, 8)), dark);
    const spreader = new THREE.Mesh(reg.g(new THREE.BoxGeometry(0.05, 0.04, 1.3)), yellow);
    const hook = new THREE.Mesh(reg.g(new THREE.BoxGeometry(0.08, 0.09, 0.06)), dark);
    const slings = [0, 1].map(() => new THREE.Mesh(reg.g(new THREE.CylinderGeometry(0.005, 0.005, 1, 6)), reg.m(new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.7 }))));
    rig.add(cable, spreader, hook, ...slings);
    [cable, spreader, hook, ...slings].forEach((m) => (m.castShadow = true));

    // floor tape: assembly stations (stage 5) and reuse bays (stage 10)
    const stations = [
      zoneTape(reg, -4.6, 4.6, -0.55, 0.55, '#2563eb'),
      (() => {
        const g = new THREE.Group();
        g.add(zoneTape(reg, -1.35, 1.0, 2.05, 4.45, '#16a34a'), zoneTape(reg, -1.35, 1.0, -4.45, -2.05, '#16a34a'));
        return g;
      })(),
      (() => {
        const g = new THREE.Group();
        g.add(zoneTape(reg, 2.75, 4.0, 0.6, 1.15, '#d97706'), zoneTape(reg, 2.75, 4.0, -1.15, -0.6, '#d97706'));
        return g;
      })(),
      zoneTape(reg, -3.6, -2.0, -1.7, 1.7, '#7c3aed'),
    ];
    const reuse = new THREE.Group();
    reuse.add(zoneTape(reg, 2.5, 3.8, 2.85, 4.1, '#16a34a'), zoneTape(reg, 2.5, 3.8, -4.1, -2.85, '#16a34a'));

    // runway outside the doors: asphalt, edge lines and centreline dashes
    const runway = new THREE.Group();
    {
      const asphalt = new THREE.Mesh(reg.g(new THREE.PlaneGeometry(110, 2.4)), reg.m(new THREE.MeshStandardMaterial({ color: '#3b3f45', roughness: 0.92 })));
      asphalt.rotation.x = -Math.PI / 2;
      asphalt.position.set(HG.X1 + 56, 0.002, 0);
      asphalt.receiveShadow = true;
      runway.add(asphalt);
      const white = reg.m(new THREE.MeshStandardMaterial({ color: '#e9ecef', roughness: 0.7 }));
      [-1.12, 1.12].forEach((z) => {
        const e = new THREE.Mesh(reg.g(new THREE.PlaneGeometry(110, 0.05)), white);
        e.rotation.x = -Math.PI / 2;
        e.position.set(HG.X1 + 56, 0.004, z);
        runway.add(e);
      });
      const dashGeo = reg.g(new THREE.PlaneGeometry(0.9, 0.06));
      dashGeo.rotateX(-Math.PI / 2);
      const n = 60;
      const dashes = new THREE.InstancedMesh(dashGeo, white, n);
      const mm = new THREE.Matrix4();
      for (let i = 0; i < n; i++) dashes.setMatrixAt(i, mm.makeTranslation(HG.X1 + 2 + i * 1.8, 0.004, 0));
      dashes.instanceMatrix.needsUpdate = true;
      runway.add(dashes);
    }

    // concept drawing sheet behind the flat sketch
    const sheetTex = drawingSheetTexture();
    const sheetMat = reg.m(new THREE.MeshBasicMaterial({ map: sheetTex, transparent: true, opacity: 1, toneMapped: false, fog: false, depthWrite: false })) as THREE.MeshBasicMaterial;
    const sheet = new THREE.Mesh(reg.g(new THREE.PlaneGeometry(5.6, 2.8)), sheetMat);
    sheet.position.set(0, 1.15, -0.35);
    sheet.renderOrder = -1;

    // airflow: streak lines carried past the airframe
    const FLOW = 300;
    const flowSeed: number[] = [];
    let a = 11;
    const rnd = () => {
      a = (a * 16807) % 2147483647;
      return a / 2147483647;
    };
    for (let i = 0; i < FLOW; i++) flowSeed.push(-2.5 + rnd() * 5, -0.32 + rnd() * 0.8, rnd());
    const flowGeo = reg.g(new THREE.BufferGeometry());
    flowGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FLOW * 6), 3));
    const fc = new Float32Array(FLOW * 6);
    for (let i = 0; i < FLOW; i++) fc.set([0.55, 0.92, 1, 0.05, 0.16, 0.3], i * 6);
    flowGeo.setAttribute('color', new THREE.BufferAttribute(fc, 3));
    const flow = new THREE.LineSegments(flowGeo, reg.m(new THREE.LineBasicMaterial({ vertexColors: true, toneMapped: false })));
    flow.frustumCulled = false;

    // lights: a fixed set, so shaders never recompile; only intensities and positions change
    const mkSpot = (pos: V3, tgt: V3, color: string, angle: number, shadow: boolean) => {
      const l = new THREE.SpotLight(color, 0, 0, angle, 0.65, 1.6);
      l.position.set(...pos);
      l.target.position.set(...tgt);
      if (shadow) {
        l.castShadow = true;
        l.shadow.mapSize.set(1024, 1024);
        l.shadow.bias = -0.0004;
        l.shadow.normalBias = 0.02;
      }
      return l;
    };
    const spots = [
      mkSpot([2.4, 3.25, 1.3], [1.6, 0.7, 0], '#fff3e0', 0.5, true),
      mkSpot([0.2, 3.3, -1.6], [0.1, 0.5, 0.7], '#fff6ea', 0.55, false),
      mkSpot([-2.3, 3.25, 1.4], [-1.8, 1.0, 0], '#fff3e0', 0.5, false),
      mkSpot([-4.2, 1.9, -3.4], [0, 0.8, 0], '#9cc4ff', 0.55, false),
    ];
    const key = new THREE.DirectionalLight('#ffffff', 0);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.5, far: 40 });
    key.shadow.bias = -0.0003;
    key.shadow.normalBias = 0.02;
    key.shadow.camera.updateProjectionMatrix();
    const hemi = new THREE.HemisphereLight('#dde7f2', '#4b525b', 0);
    const sunDir = new THREE.Vector3(-14, -7, -4).normalize();

    // illustrative bending-stress field: highest at the wing root, falling towards the tip
    const stress = reg.m(new THREE.MeshStandardMaterial({ metalness: 0.1, roughness: 0.5, side: THREE.DoubleSide })) as THREE.MeshStandardMaterial;
    stress.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vSpan;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpan = abs((modelMatrix * vec4(position, 1.0)).z);');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vSpan;')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float u = clamp((vSpan - 0.4) / 1.8, 0.0, 1.0);
          vec3 c = u < 0.33 ? mix(vec3(0.86, 0.15, 0.12), vec3(0.98, 0.62, 0.1), u / 0.33)
                 : u < 0.66 ? mix(vec3(0.98, 0.62, 0.1), vec3(0.3, 0.78, 0.35), (u - 0.33) / 0.33)
                 : mix(vec3(0.3, 0.78, 0.35), vec3(0.15, 0.42, 0.9), (u - 0.66) / 0.34);
          diffuseColor.rgb = c;`,
        );
    };
    stress.customProgramCacheKey = () => 'plm-wing-stress';

    // complementary clip planes: x <= p on one copy, x >= p on the other
    return { reg, stress, runway, hangar, copies, base, cradles, jigs, stands, rig, cable, spreader, hook, slings, attach, stations, reuse, sheet, sheetMat, sheetTex, flow, flowSeed, spots, key, hemi, sunDir };
  }, []);

  useEffect(
    () => () => {
      kit.reg.dispose();
      kit.hangar.textures.forEach((t) => t.dispose());
      kit.sheetTex.dispose();
      kit.copies.forEach((c) => c.dispose());
    },
    [kit],
  );

  // scene-wide settings and shader warm-up: every look is compiled once, before it is first needed
  const looks = useRef<(Mode | null)[]>([null, null]);
  useEffect(() => {
    gl.localClippingEnabled = true;
    scene.fog = new THREE.FogExp2('#060b14', 0.03);
    scene.background = new THREE.Color('#060b14');
    const modes: Mode[] = ['sketch', 'cad', 'heat', 'bom', 'blueprint', 'raw', 'scan', 'final', 'brand', 'service'];
    kit.copies.forEach((c) => (c.root.visible = true));
    kit.hangar.group.visible = true;
    modes.forEach((m) => {
      kit.copies.forEach((c) => c.setMode(m));
      gl.compile(scene, camera);
    });
    looks.current = [modes[modes.length - 1], modes[modes.length - 1]];
    return () => {
      scene.fog = null;
      scene.background = null;
    };
  }, [gl, scene, camera, kit]);

  useEffect(() => {
    setDpr(quality === 'high' ? Math.min(1.5, window.devicePixelRatio || 1) : 1);
  }, [quality, setDpr]);

  const stressOn = useRef(false);
  useFilmTime((t) => {
    const { copies, hangar } = kit;
    const digital = t < 40;
    const outdoors = t >= 68 && t < 80;

    /* ---- look of each copy and the sweep between them ---- */
    let li = 0;
    for (let i = 0; i < LOOKS.length; i++) if (t >= LOOKS[i].t) li = i;
    const L = LOOKS[li];
    const cur = li % 2;
    const prev = 1 - cur;
    const inTrans = li > 0 && L.kind !== 'cut' && t < L.t + (L.d ?? 0);
    const want = (ci: number, m: Mode) => {
      if (looks.current[ci] !== m) {
        copies[ci].setMode(m);
        looks.current[ci] = m;
      }
    };
    want(cur, L.look);
    if (inTrans) want(prev, LOOKS[li - 1].look);
    copies[cur].root.visible = true;
    copies[prev].root.visible = inTrans;
    const P = poseAt(t);
    const building = inTrans && L.kind === 'build';
    applyPose(copies[cur], P, kit.base, building ? t : null);
    if (inTrans) applyPose(copies[prev], P, kit.base, null);
    if (inTrans && L.kind === 'sweep') {
      const r = L.r ?? 3;
      const p = mix(-r, r, ramp(t, L.t, L.t + (L.d ?? 1)));
      copies[cur].clip.normal.set(-1, 0, 0);
      copies[cur].clip.constant = p;
      copies[prev].clip.normal.set(1, 0, 0);
      copies[prev].clip.constant = -p;
    } else {
      copies[cur].clip.normal.set(-1, 0, 0);
      copies[cur].clip.constant = 1e6;
      copies[prev].clip.constant = 1e6;
    }
    // structural analysis: the wings show the bending-stress field while they flex
    const st = t > 25.2 && t < 29.2;
    if (st !== stressOn.current) {
      stressOn.current = st;
      if (st) {
        kit.stress.clippingPlanes = [copies[cur].clip];
        [copies[cur].parts.wingR, copies[cur].parts.wingL].forEach((w) =>
          w.traverse((o) => {
            const m = o as THREE.Mesh;
            if (m.isMesh && !(m as THREE.InstancedMesh).isInstancedMesh && !(o as THREE.LineSegments).isLineSegments) m.material = kit.stress;
          }),
        );
      } else {
        copies.forEach((c, ci) => looks.current[ci] && c.setMode(looks.current[ci]!));
      }
    }
    // engine fans: windmilling, spooled up for take-off
    const fan = outdoors ? 4 + 60 * ramp(t, 72.4, 74) : 0.35;
    copies.forEach((c) => c.fans.forEach((f) => (f.rotation.x = t * fan)));

    /* ---- digital stage props ---- */
    kit.sheet.visible = t < 7.2;
    kit.sheetMat.opacity = 1 - ramp(t, 5.2, 7.0);
    const flowOn = t > 20.6 && t < 29.8;
    kit.flow.visible = flowOn;
    if (flowOn) {
      const pos = kit.flow.geometry.getAttribute('position') as THREE.BufferAttribute;
      const fade = pulse(t, 20.6, 21.6, 28.8, 29.8);
      const n = pos.count / 2;
      for (let i = 0; i < n; i++) {
        const z = kit.flowSeed[i * 3];
        const y0 = kit.flowSeed[i * 3 + 1];
        const ph = kit.flowSeed[i * 3 + 2];
        const x = 3.4 - ((t * 2.2 + ph * 6.8) % 6.8);
        // streamlines lift over the wing and part around the fuselage
        const az = Math.abs(z);
        const wing = az < 2.25 ? Math.exp(-Math.pow((x + 0.1 + 0.25 * az) / 0.5, 2)) : 0;
        const body = az < 0.6 ? Math.exp(-Math.pow(x / 1.9, 2)) * (0.6 - az) * 0.6 : 0;
        const y = ROOT_Y + y0 + (y0 > -0.05 ? 0.09 : -0.03) * wing + body;
        const zz = z + Math.sign(z || 1) * body * 0.5;
        const len = 0.3 * fade;
        pos.setXYZ(i * 2, x, y, zz);
        pos.setXYZ(i * 2 + 1, x + len, y - 0.02 * wing, zz);
      }
      pos.needsUpdate = true;
    }

    /* ---- factory tooling ---- */
    const A = assemblyAt(Math.min(Math.max(t, 40), 60.6));
    const asm = t >= 40 && t < 60.6;
    kit.cradles.forEach((c) => {
      const off = c.sec === 'nose' ? P.nose : c.sec === 'aft' ? P.aft : 0;
      if (asm) {
        c.g.position.set(c.x + off, -0.1 * A.drop, -3.0 * A.away);
        c.g.visible = A.away < 1;
      } else if (t >= 92.6) {
        c.g.position.set(c.x + off, -0.12 * (1 - ramp(t, 92.6, 93.3)), 0);
        c.g.visible = true;
      } else c.g.visible = false;
    });
    kit.jigs.forEach((j) => {
      const wz = j.s > 0 ? P.wingR : P.wingL;
      if (asm) {
        j.setLift(1 - A.drop);
        j.group.position.z = j.s * (wz + 1.9 * A.jigOut);
        j.group.visible = A.jigOut < 1;
      } else if (t >= 93.8) {
        j.setLift(1);
        j.group.position.z = j.s * (wz + 2.0 * (1 - ramp(t, 93.8, 94.6)));
        j.group.visible = true;
      } else j.group.visible = false;
    });
    kit.stands.forEach(({ g, base }) => {
      const right = base.z > 0;
      const o = right ? P.engR : P.engL;
      const sz = Math.sign(base.z);
      if (asm) {
        g.position.set(base.x + o[0] + 2.2 * A.standBack, 0, base.z + sz * 2.6 * A.standOut);
        g.visible = A.standOut < 1;
      } else if (t >= 80 && t < 90 && right) {
        const rollIn = 2.4 * (1 - ramp(t, 80.8, 81.6)) + 2.4 * ramp(t, 88.4, 89.4);
        g.position.set(base.x, 0, base.z + o[2] + rollIn);
        g.visible = true;
      } else if (t >= 90) {
        g.position.set(base.x + o[0], 0, base.z + o[2] + sz * 2.4 * (1 - ramp(t, 90.2, 90.9)));
        g.visible = true;
      } else g.visible = false;
    });
    // crane: the bridge carries the tail in, the hook lowers it, then lifts clear and parks
    kit.rig.visible = asm;
    const bridgeX = HG.CRANE_X + (A.attached ? A.tailX : -1.4 * A.park);
    hangar.crane.bridge.position.x = asm ? bridgeX : HG.CRANE_X - 1.4;
    if (asm) {
      const spreadY = ROOT_Y + 1.0 + (A.attached ? A.tailY : 0.55 * A.liftClear);
      const trolleyY = hangar.crane.trolleyY;
      kit.cable.scale.y = Math.max(0.01, trolleyY - spreadY);
      kit.cable.position.set(bridgeX, (trolleyY + spreadY) / 2, 0);
      kit.hook.position.set(bridgeX, spreadY + 0.065, 0);
      kit.spreader.position.set(bridgeX, spreadY, 0);
      kit.slings.forEach((sl, i) => {
        const bottom = A.attached ? kit.attach[i] + A.tailY : spreadY - 0.18;
        const len = Math.max(0.02, spreadY - bottom);
        sl.scale.y = len;
        sl.position.set(bridgeX, spreadY - len / 2, i === 0 ? 0.6 : -0.6);
      });
    }
    // floor tape
    kit.stations.forEach((s, i) => (s.visible = t >= 43.4 + 0.7 * i && t < 48.6));
    kit.reuse.visible = t >= 90.4;
    // inspection and paint gantry: scan pass, paint pass, park
    const scanP = mix(-2.8, 2.8, ramp(t, 60.6, 63.8));
    const paintP = mix(-2.8, 2.8, ramp(t, 64.6, 66.4));
    let gx = HG.GANTRY_PARK;
    if (t >= 59.8 && t < 60.6) gx = mix(HG.GANTRY_PARK, -2.8, ramp(t, 59.8, 60.6));
    else if (t >= 60.6 && t < 64.2) gx = scanP;
    else if (t >= 64.2 && t < 64.6) gx = mix(2.8, -2.8, ramp(t, 64.2, 64.6));
    else if (t >= 64.6 && t < 66.4) gx = paintP;
    else if (t >= 66.4 && t < 68) gx = mix(2.8, HG.GANTRY_PARK, ramp(t, 66.4, 68));
    hangar.gantry.position.x = gx;
    // doors open for the roll-out
    const door = outdoors ? ramp(t, 68.2, 70.5) : 0;
    hangar.doors.forEach((d) => (d.mesh.position.z = mix(d.zClosed, d.zOpen, door)));

    /* ---- worlds: digital studio, factory, outdoors ---- */
    hangar.group.visible = !digital;
    kit.runway.visible = !digital;
    if (floorRef.current) floorRef.current.visible = !digital;
    if (gridRef.current) gridRef.current.visible = digital;
    const sun = outdoors ? door : 0;
    const eol = t >= 90 ? 1 : 0;
    kit.spots.forEach((l, i) => {
      l.intensity = digital ? [14, 8, 10, 12][i] : [7, 5, 5, 4][i] * (1 - 0.7 * sun);
    });
    hangar.lampMat.emissiveIntensity = digital ? 0 : 7 * (1 - 0.25 * eol);
    kit.hemi.intensity = digital ? 0.35 : 0.85 * (1 - 0.2 * eol) + 0.5 * sun;
    scene.environmentIntensity = digital ? 0.55 : 0.95 + 0.25 * sun;
    // key: overhead light indoors; the low sun outdoors, following the aircraft so it keeps its shadow
    const ax = P.rootX;
    const keyTgt = new THREE.Vector3(ax, 0.5, 0);
    kit.key.target.position.copy(keyTgt);
    kit.key.position.copy(keyTgt).add(new THREE.Vector3(1.5, 9, 2.5).lerp(kit.sunDir.clone().multiplyScalar(-18), sun));
    kit.key.color.set('#f4f7ff').lerp(new THREE.Color('#ffe2b8'), sun);
    kit.key.intensity = digital ? 0.6 : 1.5 * (1 - sun) + 3.2 * sun;
    hangar.shell.forEach((m) => (m.castShadow = sun > 0.02));
    const fog = scene.fog as THREE.FogExp2 | null;
    if (fog) {
      fog.density = digital ? 0.03 : outdoors ? mix(0.022, 0.011, sun) : 0.022;
      fog.color.set(digital ? '#060b14' : '#6b737d').lerp(new THREE.Color('#b7c8d9'), sun);
    }
    (scene.background as THREE.Color | null)?.set(digital ? '#060b14' : '#2a3038').lerp(new THREE.Color('#a8c2db'), sun);
    // dip to black
    if (veil.current) veil.current.style.opacity = (1 - fadeAt(t)).toFixed(3);
    // focus follows the camera target
    if (dof.current && controls) dof.current.target?.copy(controls.target);

    /* ---- annotations: React state changes only when something appears ---- */
    const pins = PINS.findIndex((s) => t >= s.t0 && t <= s.t1);
    const card = CARDS.find((c) => t >= c.t0 && t <= c.t1);
    let cardT = 0;
    if (card) {
      const marks = [...card.rows.map((r) => r.t), ...(card.hl ?? [])].filter((m) => t >= m);
      cardT = marks.length ? Math.max(...marks) : 0;
    }
    const dofOn = t >= 48 && !outdoors;
    const k = `${pins}|${card?.id ?? ''}|${cardT}|${dofOn}`;
    if (k !== uiKey.current) {
      uiKey.current = k;
      setUi({ pins, card: card?.id ?? '', cardT, dof: dofOn });
    }
  });

  const high = quality === 'high';
  const pins = ui.pins >= 0 ? PINS[ui.pins].pins : [];
  const card = CARDS.find((c) => c.id === ui.card);
  return (
    <>
      <PerformanceMonitor onDecline={onDecline} flipflops={2} />
      <primitive object={kit.hangar.group} />
      {kit.copies.map((c, i) => (
        <primitive key={`a${i}`} object={c.root} />
      ))}
      {kit.cradles.map((c, i) => (
        <primitive key={`c${i}`} object={c.g} />
      ))}
      {kit.jigs.map((j, i) => (
        <primitive key={`j${i}`} object={j.group} />
      ))}
      {kit.stands.map((s, i) => (
        <primitive key={`s${i}`} object={s.g} />
      ))}
      {kit.stations.map((s, i) => (
        <primitive key={`z${i}`} object={s} />
      ))}
      <primitive object={kit.reuse} />
      <primitive object={kit.runway} />
      <primitive object={kit.rig} />
      <primitive object={kit.sheet} />
      <primitive object={kit.flow} />
      {kit.spots.map((l, i) => (
        <group key={`l${i}`}>
          <primitive object={l} />
          <primitive object={l.target} />
        </group>
      ))}
      <primitive object={kit.key} />
      <primitive object={kit.key.target} />
      <primitive object={kit.hemi} />

      {/* digital engineering space */}
      <group ref={gridRef}>
        <Grid args={[40, 40]} cellSize={0.25} cellThickness={0.6} cellColor="#16314f" sectionSize={1} sectionThickness={1.1} sectionColor="#2b6cb0" fadeDistance={24} fadeStrength={1.4} infiniteGrid position={[0, 0.001, 0]} />
      </group>

      {/* polished epoxy hangar floor */}
      <mesh ref={floorRef} rotation-x={-Math.PI / 2} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[HG.X1 - HG.X0, 2 * HG.HALF_Z]} />
        {high ? (
          <MeshReflectorMaterial map={kit.hangar.floorTex} resolution={512} blur={[420, 140]} mixBlur={1} mixStrength={1.1} mixContrast={1} mirror={0.45} depthScale={0.6} minDepthThreshold={0.6} maxDepthThreshold={1.2} roughness={0.55} metalness={0.05} color="#ffffff" />
        ) : (
          <meshStandardMaterial map={kit.hangar.floorTex} roughness={0.5} metalness={0.05} />
        )}
      </mesh>

      {/* local light environment for reflections: hangar light rows and the door */}
      <Environment resolution={256} frames={1}>
        {[-4.75, -1.75, 1.25, 4.25].map((x) => (
          <Lightformer key={x} form="rect" intensity={2.4} rotation-x={Math.PI / 2} position={[x, 3, 0]} scale={[0.6, 9, 1]} color="#fff4e2" />
        ))}
        <Lightformer form="rect" intensity={1.2} rotation-y={-Math.PI / 2} position={[7, 1.3, 0]} scale={[11, 2.6, 1]} color="#e8f0fa" />
        <Lightformer form="rect" intensity={0.5} rotation-y={Math.PI / 2} position={[-7, 1.5, 0]} scale={[11, 3, 1]} color="#9fb0c4" />
        <Lightformer form="rect" intensity={0.35} position={[0, 1.2, -7]} scale={[13, 2.4, 1]} color="#c9d6e6" />
        <Lightformer form="rect" intensity={0.35} rotation-y={Math.PI} position={[0, 1.2, 7]} scale={[13, 2.4, 1]} color="#c9d6e6" />
      </Environment>

      {pins.map((pin) => (
        <Pin key={pin.title} {...pin} />
      ))}
      {/* screen overlay: fixed to the canvas, not to a point in the scene */}
      <Html fullscreen calculatePosition={() => [size.width / 2, size.height / 2]} zIndexRange={[4, 0]} style={{ pointerEvents: 'none' }}>
        <div className="pointer-events-none absolute inset-0">
          {card && <CardView card={card} t={ui.cardT} />}
          <div ref={veil} aria-hidden style={{ position: 'absolute', inset: 0, background: '#000', opacity: 1, pointerEvents: 'none' }} />
        </div>
      </Html>

      <EffectComposer multisampling={high ? 4 : 0}>
        {high ? <N8AO aoRadius={0.5} intensity={2.2} distanceFalloff={0.8} quality="medium" halfRes /> : <></>}
        {high && ui.dof ? <DepthOfField ref={dof} target={[0, 0.8, 0]} worldFocusRange={2.6} bokehScale={2.4} /> : <></>}
        <Bloom intensity={0.35} luminanceThreshold={0.95} luminanceSmoothing={0.15} mipmapBlur radius={0.6} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <HueSaturation saturation={-0.06} />
        <Vignette offset={0.32} darkness={0.5} />
      </EffectComposer>
    </>
  );
}

function Stage() {
  const [quality, setQuality] = useState<'high' | 'low'>(() => {
    if (typeof window === 'undefined') return 'high';
    const small = window.innerWidth < 768;
    const weak = (navigator.hardwareConcurrency ?? 8) <= 4;
    return small || weak ? 'low' : 'high';
  });
  return <Film quality={quality} onDecline={() => setQuality('low')} />;
}

class FilmBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <div className="grid aspect-video w-full place-items-center rounded-2xl border border-blue-100 bg-slate-900 p-6 text-center text-sm text-slate-300">
          The 3D aircraft lifecycle needs WebGL, which this browser or device could not start.
        </div>
      );
    return this.props.children;
  }
}

export default function AeroCinematic({ fitScreen }: { fitScreen?: number } = {}) {
  return (
    <FilmBoundary>
      <AnimationPlayer
        title="Aircraft product lifecycle · concept to recycling"
        duration={DURATION}
        steps={STEPS}
        camera={[cameraAt(0)]}
        cameraAt={cameraAt}
        fov={30}
        dark
        backdrop="bg-[#060b14]"
        minDistance={0.5}
        maxPolarAngle={Math.PI * 0.6}
        fitScreen={fitScreen}
      >
        <Stage />
      </AnimationPlayer>
    </FilmBoundary>
  );
}
