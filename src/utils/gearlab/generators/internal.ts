import type * as THREE from 'three';
import { cylGear, fmt, internalPair, ringPhase, deg } from '../calc';
import { P, gearIssues, gearSolid } from '../gearparts';
import { circle, involuteOutline } from '../profile';
import { prism } from '../build';
import { bool, num, type Dim, type InfoRow, type Issue, type ModelDef, type Part } from '../types';
import { BASE_ASSUMPTIONS } from './spur';

/**
 * Internal (ring) gear solid: tooth SPACE centred on +X. The tooth spaces are generated as the
 * "teeth" of a conjugate external outline (same base circle), so flanks are exact involutes.
 */
export function ringGear(o: { m: number; z: number; alphaDeg: number; backlash: number; od: number; z0: number; z1: number }): {
  geometry: THREE.BufferGeometry;
  d: number;
  da: number;
  df: number;
  db: number;
} {
  const r = (o.m * o.z) / 2;
  const rb = r * Math.cos(deg(o.alphaDeg));
  const space = (Math.PI * o.m) / 2 + o.backlash / 2;
  const hole = involuteOutline({ z: o.z, r, rb, ra: r + 1.25 * o.m, rf: r - o.m, s: space, fillet: 0, samples: 8 });
  const geometry = prism([circle(o.od / 2, Math.max(96, o.z * 3)), hole.pts], o.z0, o.z1);
  return { geometry, d: 2 * r, da: 2 * r - 2 * o.m, df: 2 * (r + 1.25 * o.m), db: 2 * rb };
}

export const RING_ASSUMPTIONS = [
  'Internal gear with x = 0: tip (inner) diameter d_a = d − 2m, root diameter d_f = d + 2.5m.',
  'Ring flanks are exact involutes of the same base circle; tip-interference trimming is not modelled (Z_ring − Z_pinion ≥ 12 recommended at α = 20°).',
];

export const internal: ModelDef = {
  id: 'internal',
  name: 'Internal (ring) gear',
  category: 'Gears',
  description: 'Ring gear with internal involute teeth and solid rim; optional meshing pinion.',
  animated: true,
  params: [
    P.module(2),
    P.teeth('z', 'Ring teeth', 60, 20, 300, 'Z_r'),
    P.pressureAngle(),
    P.backlash(),
    P.faceWidth(16),
    { kind: 'number', key: 'od', label: 'Rim outside diameter', symbol: 'D_o', unit: 'mm', min: 10, max: 900, step: 1, default: 145, group: 'Body' },
    { kind: 'bool', key: 'pinion', label: 'Show meshing pinion', default: true, group: 'Mating pinion' },
    { ...P.teeth('zp', 'Pinion teeth', 20, 8, 200, 'Z_p'), group: 'Mating pinion', visible: (p) => bool(p, 'pinion') },
    { ...P.bore(10, 'bore', 'Pinion bore'), group: 'Mating pinion', visible: (p) => bool(p, 'pinion') },
  ],
  calc(p) {
    const m = num(p, 'm'),
      z = Math.round(num(p, 'z')),
      zp = Math.round(num(p, 'zp'));
    const d = m * z;
    const db = d * Math.cos(deg(num(p, 'alpha')));
    const da = d - 2 * m,
      df = d + 2.5 * m;
    const od = num(p, 'od');
    const info: InfoRow[] = [
      { label: 'Pitch diameter', symbol: 'd', value: d, unit: 'mm', formula: 'd = m·Z' },
      { label: 'Tip (inner) diameter', symbol: 'd_a', value: da, unit: 'mm', formula: 'd_a = d − 2m' },
      { label: 'Root diameter', symbol: 'd_f', value: df, unit: 'mm', formula: 'd_f = d + 2.5m' },
      { label: 'Base diameter', symbol: 'd_b', value: db, unit: 'mm', formula: 'd_b = d·cos α' },
      { label: 'Rim thickness', symbol: 's_R', value: (od - df) / 2, unit: 'mm', formula: 's_R = (D_o − d_f)/2' },
    ];
    const issues: Issue[] = [];
    if (od <= df) issues.push({ level: 'error', message: `Rim Ø${fmt(od, 1)} must exceed the root diameter Ø${fmt(df)}.`, param: 'od' });
    else if ((od - df) / 2 < 1.2 * m) issues.push({ level: 'warning', message: `Thin rim (${fmt((od - df) / 2)} mm < 1.2·m).`, param: 'od' });
    if (da < db) issues.push({ level: 'warning', message: `Ring tip Ø${fmt(da)} is inside the base circle Ø${fmt(db)}; the part below d_b is not involute.`, param: 'z' });
    if (bool(p, 'pinion')) {
      const g = cylGear({ mn: m, z: zp, alphaDeg: num(p, 'alpha') });
      const ip = internalPair(g, z);
      info.push(
        { label: 'Centre distance', symbol: 'a', value: ip.a, unit: 'mm', formula: 'a = m(Z_r − Z_p)/2' },
        { label: 'Ratio (pinion → ring)', symbol: 'i', value: z / zp, formula: 'i = Z_r / Z_p', digits: 3 },
        { label: 'Contact ratio', symbol: 'ε_α', value: ip.epsAlpha, formula: 'ε_α = (√(r_a1²−r_b1²) − √(r_a2²−r_b2²) + a sin α)/p_b', digits: 3 },
      );
      if (z - zp < 12) issues.push({ level: z - zp < 8 ? 'error' : 'warning', message: `Z_r − Z_p = ${z - zp}: tip/trochoid interference likely (keep ≥ 12).`, param: 'zp' });
      issues.push(...gearIssues(g, { bore: num(p, 'bore'), keyway: false, hubD: 0, hubL: 0, b: num(p, 'b'), backlash: num(p, 'j'), label: 'Pinion' }));
    }
    return { info, issues, assumptions: [...BASE_ASSUMPTIONS, ...RING_ASSUMPTIONS] };
  },
  build(p) {
    const m = num(p, 'm'),
      z = Math.round(num(p, 'z')),
      zp = Math.round(num(p, 'zp'));
    const b = num(p, 'b');
    const ring = ringGear({ m, z, alphaDeg: num(p, 'alpha'), backlash: num(p, 'j'), od: num(p, 'od'), z0: -b / 2, z1: b / 2 });
    const parts: Part[] = [];
    const dims: Dim[] = [
      { type: 'diameter', center: [0, 0, b / 2], radius: num(p, 'od') / 2, angle: deg(30), label: `Ø${fmt(num(p, 'od'), 1)} rim`, leader: 8 },
      { type: 'diameter', center: [0, 0, b / 2], radius: ring.da / 2, angle: deg(150), label: `Ø${fmt(ring.da)} tip`, leader: num(p, 'od') / 2 - ring.da / 2 + 8 },
      { type: 'circle', center: [0, 0, b / 2 + 0.02], radius: ring.d / 2, label: `d = Ø${fmt(ring.d)}` },
      { type: 'linear', from: [num(p, 'od') / 2, 0, -b / 2], to: [num(p, 'od') / 2, 0, b / 2], offset: [10, 0, 0], label: `b = ${fmt(b, 1)}` },
    ];
    if (bool(p, 'pinion')) {
      const g = cylGear({ mn: m, z: zp, alphaDeg: num(p, 'alpha') });
      const a = (m * (z - zp)) / 2;
      const s = gearSolid({ g, backlash: num(p, 'j'), faceWidth: b, bore: num(p, 'bore'), keyway: false, hubD: 0, hubL: 0 });
      for (const geometry of s.geometries) parts.push({ name: 'Pinion', geometry, material: 'blue', position: [a, 0, 0], motion: (t) => ({ spin: t }) });
      parts.push({ name: 'Ring gear', geometry: ring.geometry, material: 'steel', motion: (t) => ({ spin: ringPhase(t, zp, z, 0) }) });
      dims.push({ type: 'linear', from: [0, 0, b / 2], to: [a, 0, b / 2], offset: [0, -ring.d / 4, 0], label: `a = ${fmt(a)}` });
    } else {
      parts.push({ name: 'Ring gear', geometry: ring.geometry, material: 'steel', motion: (t) => ({ spin: t * 0.4 }) });
    }
    return { parts, dims };
  },
};
