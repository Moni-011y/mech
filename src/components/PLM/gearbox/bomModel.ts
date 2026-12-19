import * as THREE from 'three';
import { FLANGE_BOLTS, GB, Registry, buildPart, makeMaterials, type Mats, type PartKey } from './build';

/* The GB-100 gearbox as a bill-of-materials assembly: 16 BOM lines, 42 physical parts. */

export interface BomRow {
  n: number;
  pn: string;
  name: string;
  qty: number;
  material: string;
  note: string;
}

export const BOM_ROWS: BomRow[] = [
  { n: 1, pn: 'GB-101', name: 'Gear housing, lower half', qty: 1, material: 'EN-GJL-250 cast iron', note: 'Carries the bearings and the oil bath' },
  { n: 2, pn: 'GB-102', name: 'Gear housing, upper half', qty: 1, material: 'EN-GJL-250 cast iron', note: 'Closes the casing, split at the shaft axes' },
  { n: 3, pn: 'GB-103', name: 'Housing gasket', qty: 1, material: 'Aramid fibre sheet, 1.2 mm', note: 'Seals the split joint against oil' },
  { n: 4, pn: 'GB-201', name: 'Input shaft', qty: 1, material: 'C45 steel, ground', note: 'Ø28 gear seat, Ø20 bearing seats' },
  { n: 5, pn: 'GB-202', name: 'Output shaft', qty: 1, material: '42CrMo4 steel', note: 'Ø44 gear seat, Ø35 bearing seats' },
  { n: 6, pn: 'GB-301', name: 'Pinion, Z20 m5', qty: 1, material: '20MnCr5, case hardened', note: 'Drives the output gear' },
  { n: 7, pn: 'GB-302', name: 'Spur gear, Z40 m5', qty: 1, material: '42CrMo4, hardened', note: 'Ratio 2:1, centre distance 150 mm' },
  { n: 8, pn: 'GB-303', name: 'Parallel key 8 × 7 × 30', qty: 2, material: 'C45 steel', note: 'Transmits torque shaft to gear' },
  { n: 9, pn: 'STD-6204', name: 'Deep-groove ball bearing 6204', qty: 2, material: 'Bearing steel 100Cr6', note: 'Supports the input shaft' },
  { n: 10, pn: 'STD-6207', name: 'Deep-groove ball bearing 6207', qty: 2, material: 'Bearing steel 100Cr6', note: 'Supports the output shaft' },
  { n: 11, pn: 'STD-TC', name: 'Radial oil seal', qty: 2, material: 'NBR rubber, steel case', note: 'Keeps oil in and dirt out' },
  { n: 12, pn: 'GB-401', name: 'Bearing cap, open', qty: 2, material: 'EN-GJL-200 cast iron', note: 'Holds the seal at the shaft exit' },
  { n: 13, pn: 'GB-402', name: 'Bearing cap, blind', qty: 2, material: 'EN-GJL-200 cast iron', note: 'Closes the bearing bore' },
  { n: 14, pn: 'ISO 4017', name: 'Hex bolt M10 × 30, 8.8', qty: 6, material: 'Steel 8.8, black oxide', note: 'Clamps the housing halves' },
  { n: 15, pn: 'ISO 4017', name: 'Hex bolt M6 × 16, 8.8', qty: 16, material: 'Steel 8.8, black oxide', note: 'Holds the bearing caps (4 per cap)' },
  { n: 16, pn: 'ISO 4035', name: 'Drain plug M16 with washer', qty: 1, material: 'Steel, zinc plated', note: 'Oil drain point' },
];

export const TOTAL_PIECES = BOM_ROWS.reduce((s, r) => s + r.qty, 0);

export interface Inst {
  row: number;
  obj: THREE.Object3D;
  base: THREE.Vector3;
  exp: THREE.Vector3;
  win: [number, number];
  /** shaft-mounted part that turns with k × the pinion angle */
  spinK?: number;
  /** key sitting in a keyway: orbits the shaft axis at this radius */
  orbit?: { axisX: number; rad: number };
  /** where the callout is attached, relative to the part */
  tag: THREE.Vector3;
}

export interface GearboxModel {
  root: THREE.Group;
  insts: Inst[];
  first: Map<number, Inst>;
  reg: Registry;
  mats: Mats;
  /** build one more part (shares the model's registry, so dispose() frees it too) */
  make: (key: PartKey) => THREE.Group;
  dispose: () => void;
}

export const EXPLODE_START = 3;
export const EXPLODE_LEN = 6;
export const TOUR_START = 9.6;
export const TOUR_STEP = 0.85;
export const DURATION = 25;

export function buildGearbox(): GearboxModel {
  const reg = new Registry();
  const mats = makeMaterials(reg);
  const protos = new Map<PartKey, THREE.Group>();
  const proto = (k: PartKey) => {
    let p = protos.get(k);
    if (!p) {
      p = buildPart(reg, mats, k);
      protos.set(k, p);
    }
    return p.clone(true); // clones share geometry and materials
  };

  const root = new THREE.Group();
  root.position.x = -0.25; // centre the casing on the origin
  const insts: Inst[] = [];
  const add = (
    key: PartKey, row: number, pos: [number, number, number], exp: [number, number, number], win: [number, number],
    o: { rot?: [number, number, number]; flipY?: boolean; spinK?: number; orbit?: Inst['orbit']; tag?: [number, number, number] } = {},
  ) => {
    const obj = proto(key);
    if (o.rot) obj.rotation.set(...o.rot);
    if (o.flipY) obj.scale.y = -1;
    obj.position.set(...pos);
    root.add(obj);
    insts.push({
      row, obj, base: new THREE.Vector3(...pos), exp: new THREE.Vector3(...exp), win, spinK: o.spinK, orbit: o.orbit,
      tag: new THREE.Vector3(...(o.tag ?? [0, 0, 0])),
    });
  };

  const { ax1, ax2, gasket } = GB;
  const H = Math.PI / 2;

  // 1-3 casing
  add('housingBase', 1, [0, 0, 0], [0, 0, 0], [0, 0], { tag: [0.3, -1.32, 0.62] });
  add('housingCover', 2, [0, gasket, 0], [0, 3.4, 0], [0.1, 0.34], { flipY: true, tag: [0.3, 1.32, 0.62] });
  add('gasket', 3, [0, 0, 0], [0, 3.1, 0], [0.16, 0.36], { tag: [1.9, 0, 0.6] });

  // 14 flange bolts (leave first)
  for (const [x, z] of FLANGE_BOLTS) add('boltFlange', 14, [x, gasket + 0.1, z], [0, 4.9, 0], [0, 0.18], { tag: [0, 0.2, 0] });

  // 11-13, 15 shaft ends: input exits at +z, output at -z
  const ends: { key: PartKey; sealKey: PartKey; brg: PartKey; ax: number; sgn: 1 | -1; R: number; bc: number }[] = [
    { key: 'capInOpen', sealKey: 'sealIn', brg: 'brgIn', ax: ax1, sgn: 1, R: 0.33, bc: 0.285 },
    { key: 'capOutOpen', sealKey: 'sealOut', brg: 'brgOut', ax: ax2, sgn: -1, R: 0.5, bc: 0.43 },
  ];
  const blind: { key: PartKey; brg: PartKey; ax: number; sgn: 1 | -1; bc: number }[] = [
    { key: 'capInBlind', brg: 'brgIn', ax: ax1, sgn: -1, bc: 0.285 },
    { key: 'capOutBlind', brg: 'brgOut', ax: ax2, sgn: 1, bc: 0.43 },
  ];
  const capBolts = (ax: number, sgn: 1 | -1, bc: number) => {
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      add('boltCap', 15, [ax + bc * Math.cos(a), bc * Math.sin(a), sgn * 0.68], [0, 0, sgn * 3.9], [0.3, 0.46], { rot: [sgn * H, 0, 0] });
    }
  };
  for (const e of ends) {
    const bz = e.sgn * (e.key === 'capInOpen' ? 0.51 : 0.515);
    add(e.brg, e.key === 'capInOpen' ? 9 : 10, [e.ax, 0, bz], [0, 0, e.sgn * 1.15], [0.54, 0.74]);
    add(e.sealKey, 11, [e.ax, 0, e.sgn * 0.62], [0, 0, e.sgn * 2.0], [0.46, 0.64], { rot: e.sgn === 1 ? undefined : [0, Math.PI, 0] });
    add(e.key, 12, [e.ax, 0, e.sgn * 0.62], [0, 0, e.sgn * 2.9], [0.38, 0.56], { rot: e.sgn === 1 ? undefined : [0, Math.PI, 0] });
    capBolts(e.ax, e.sgn, e.bc);
  }
  for (const b of blind) {
    const bz = b.sgn * (b.key === 'capInBlind' ? 0.51 : 0.515);
    add(b.brg, b.key === 'capInBlind' ? 9 : 10, [b.ax, 0, bz], [0, 0, b.sgn * 1.15], [0.54, 0.74]);
    add(b.key, 13, [b.ax, 0, b.sgn * 0.62], [0, 0, b.sgn * 2.9], [0.38, 0.56], { rot: b.sgn === 1 ? undefined : [0, Math.PI, 0] });
    capBolts(b.ax, b.sgn, b.bc);
  }

  // 4-8 rotating group: lifted out once the casing is open
  add('shaftIn', 4, [ax1, 0, 0], [0, 1.5, 0], [0.7, 1], { spinK: 1, tag: [0, 0.14, 1.2] });
  add('shaftOut', 5, [ax2, 0, 0], [0, 1.5, 0], [0.7, 1], { spinK: -0.5, tag: [0, 0.22, -1.2] });
  add('pinion', 6, [ax1, 0, 0], [0, 1.5, -1.55], [0.7, 1], { spinK: 1, tag: [0, 0.55, 0] });
  add('gear', 7, [ax2, 0, 0], [0, 1.5, 1.55], [0.7, 1], { spinK: -0.5, tag: [0, 1.05, 0] });
  add('key', 8, [ax1, 0.14, 0], [0, 1.5, -1.55], [0.7, 1], { spinK: 1, orbit: { axisX: ax1, rad: 0.14 } });
  add('key', 8, [ax2, 0.225, 0], [0, 1.5, 1.55], [0.7, 1], { spinK: -0.5, orbit: { axisX: ax2, rad: 0.225 } });

  // 16 drain plug (head down)
  add('plug', 16, [1.5, -GB.yo, 0], [0, -1.5, 0], [0.4, 0.7], { rot: [Math.PI, 0, 0], tag: [0, -0.1, 0] });

  // emissive twins of every material for the highlight
  const hi = new Map<THREE.Material, THREE.Material>();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const base = m.material as THREE.MeshStandardMaterial;
    let twin = hi.get(base);
    if (!twin) {
      twin = reg.m(base.clone());
      (twin as THREE.MeshStandardMaterial).emissive = new THREE.Color('#1d6fe6');
      (twin as THREE.MeshStandardMaterial).emissiveIntensity = 0.5;
      hi.set(base, twin);
    }
    m.userData.base = base;
    m.userData.hi = twin;
  });

  const first = new Map<number, Inst>();
  for (const i of insts) if (!first.has(i.row)) first.set(i.row, i);

  return { root, insts, first, reg, mats, make: (k) => buildPart(reg, mats, k), dispose: () => reg.dispose() };
}

/* ───────── timeline ───────── */

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};

/** pinion angle: turns steadily, then eases to rest as the casing is opened */
export function spinAngle(t: number): number {
  const w = 1.7;
  if (t <= EXPLODE_START) return w * t;
  const u = Math.min(t - EXPLODE_START, 1.5);
  return w * (EXPLODE_START + u - (u * u) / 3);
}

export function activeRowAt(t: number): number | null {
  if (t < TOUR_START) return null;
  const i = Math.floor((t - TOUR_START) / TOUR_STEP) + 1;
  return i >= 1 && i <= BOM_ROWS.length ? i : null;
}

/** place every part for explosion progress p (0 = assembled, 1 = fully exploded) and pinion angle th */
export function poseModel(model: GearboxModel, p: number, th: number): void {
  for (const i of model.insts) {
    const e = i.win[1] > i.win[0] ? smooth((p - i.win[0]) / (i.win[1] - i.win[0])) : 0;
    const phi = i.spinK !== undefined ? i.spinK * th : 0;
    if (i.orbit) {
      i.obj.position.set(i.orbit.axisX - i.orbit.rad * Math.sin(phi) + i.exp.x * e, i.orbit.rad * Math.cos(phi) + i.exp.y * e, i.exp.z * e);
    } else {
      i.obj.position.set(i.base.x + i.exp.x * e, i.base.y + i.exp.y * e, i.base.z + i.exp.z * e);
    }
    if (i.spinK !== undefined) i.obj.rotation.z = phi;
  }
}

export function applyTime(model: GearboxModel, t: number): void {
  poseModel(model, clamp01((t - EXPLODE_START) / EXPLODE_LEN), spinAngle(t));
}

export function setHighlight(model: GearboxModel, row: number | null): void {
  for (const i of model.insts) {
    const on = i.row === row;
    i.obj.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) m.material = on ? m.userData.hi : m.userData.base;
    });
  }
}

/** camera path for the BOM film */
export const BOM_CAMERA: { t: number; pos: [number, number, number]; target: [number, number, number] }[] = [
  { t: 0, pos: [5.4, 2.6, 7.0], target: [0, -0.15, 0] },
  { t: 3, pos: [6.0, 3.0, 7.6], target: [0, -0.1, 0] },
  { t: 7, pos: [9.5, 4.8, 12.4], target: [0, 0.75, 0] },
  { t: 9.6, pos: [9.1, 4.6, 12.7], target: [0, 0.8, 0] },
  { t: 14, pos: [-7.7, 4.2, 10.7], target: [0, 0.9, 0.3] },
  { t: 18, pos: [-8.9, 4.4, -6.7], target: [0, 0.9, -0.4] },
  { t: 22, pos: [8.1, 4.6, -8.9], target: [0, 0.9, -0.4] },
  { t: 25, pos: [9.5, 4.8, 12.4], target: [0, 0.75, 0] },
];
