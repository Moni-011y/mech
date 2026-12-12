import type * as THREE from 'three';
import { fmt, deg } from '../calc';
import { lathe, range, sweep } from '../build';
import { circle, regularPolygon, threadSection } from '../profile';
import { bool, num, str, type Dim, type InfoRow, type Issue, type ModelDef, type Params, type Part, type V2 } from '../types';

/** ISO 261 coarse pitch, ISO 4014 head (s across flats, k height), ISO 4032 nut height m. */
export const METRIC: Record<string, { d: number; P: number; s: number; k: number; m: number }> = {
  M3: { d: 3, P: 0.5, s: 5.5, k: 2, m: 2.4 },
  M4: { d: 4, P: 0.7, s: 7, k: 2.8, m: 3.2 },
  M5: { d: 5, P: 0.8, s: 8, k: 3.5, m: 4.7 },
  M6: { d: 6, P: 1, s: 10, k: 4, m: 5.2 },
  M8: { d: 8, P: 1.25, s: 13, k: 5.3, m: 6.8 },
  M10: { d: 10, P: 1.5, s: 16, k: 6.4, m: 8.4 },
  M12: { d: 12, P: 1.75, s: 18, k: 7.5, m: 10.8 },
  M16: { d: 16, P: 2, s: 24, k: 10, m: 14.8 },
  M20: { d: 20, P: 2.5, s: 30, k: 12.5, m: 18 },
  M24: { d: 24, P: 3, s: 36, k: 15, m: 21.5 },
};

/** ISO 68-1 basic profile values. */
export const threadDims = (d: number, P: number) => {
  const H = (Math.sqrt(3) / 2) * P;
  return { H, d2: d - 0.6495 * P, d3: d - 1.2269 * P, D1: d - 1.0825 * P };
};

/** Hex head / nut body with 30° corner chamfers approximated by a slight taper on both faces. */
function hexBody(s: number, h: number, z0: number, hole: V2[] | null, chamfer = true): THREE.BufferGeometry {
  const e = s / Math.cos(Math.PI / 6); // across corners
  const hex = regularPolygon(6, e / 2, Math.PI / 6);
  const c = chamfer ? Math.min(h * 0.15, (e - s) * 0.5) : 0;
  const ts = c > 0 ? [z0, z0 + c, z0 + h - c, z0 + h] : [z0, z0 + h];
  const contours = [{ pts: hex, xf: (x: number, y: number, t: number): [number, number, number] => {
    let k = 1;
    if (c > 0 && t < z0 + c - 1e-9) k = 1 - 0.06 * (1 - (t - z0) / c);
    if (c > 0 && t > z0 + h - c + 1e-9) k = 1 - 0.06 * ((t - (z0 + h - c)) / c);
    return [x * k, y * k, t];
  } }];
  if (hole) contours.push({ pts: hole, xf: (x: number, y: number, t: number): [number, number, number] => [x, y, t] });
  return sweep(contours, ts, (x, y, t) => [x, y, t], { crease: Math.PI / 6 });
}

/** Externally threaded section (z0..z1) — twisted extrusion of the ISO thread section. */
function externalThread(d: number, P: number, z0: number, z1: number, budget = 90000): THREE.BufferGeometry {
  const td = threadDims(d, P);
  const samples = 96;
  const turns = (z1 - z0) / P;
  const perTurn = Math.max(6, Math.min(20, Math.floor(budget / Math.max(1, turns * samples))));
  const sec = threadSection({ px: P, lead: P, rp: td.d2 / 2, ra: d / 2 - P * 0.02, rf: td.d3 / 2, flank: deg(30), thick: P / 2, samples });
  return sweep([{ pts: sec }], range(z0, z1, Math.ceil(turns * perTurn)), (x, y, z) => {
    const a = (2 * Math.PI * z) / P;
    const c = Math.cos(a),
      s = Math.sin(a);
    return [x * c - y * s, x * s + y * c, z];
  }, { crease: Math.PI / 4 });
}

/** Internally threaded hole section for a nut, twisting with z. */
function internalThreadContour(d: number, P: number) {
  const td = threadDims(d, P);
  return threadSection({ px: P, lead: P, rp: td.d2 / 2, ra: d / 2 + P * 0.04, rf: td.D1 / 2, flank: deg(30), thick: P / 2, samples: 96 });
}

export function hexBolt(size: string, L: number, opts: { threadLen?: number; threaded?: boolean } = {}): THREE.BufferGeometry[] {
  const s = METRIC[size] ?? METRIC.M10;
  const b = Math.min(L, opts.threadLen ?? (L <= 125 ? 2 * s.d + 6 : 2 * s.d + 12));
  const out: THREE.BufferGeometry[] = [hexBody(s.s, s.k, -s.k, null)];
  const td = threadDims(s.d, s.P);
  const shankLen = L - b;
  if (shankLen > 0.01) out.push(lathe([[0, 0], [s.d / 2, 0], [s.d / 2, shankLen], [0, shankLen]], 48));
  if (opts.threaded === false) {
    out.push(lathe([[0, shankLen], [s.d / 2, shankLen], [s.d / 2, L - s.P], [s.d / 2 - s.P, L], [0, L]], 48));
  } else {
    out.push(externalThread(s.d, s.P, shankLen, L - s.P * 0.8));
    out.push(lathe([[0, L - s.P * 0.8 - 0.01], [td.d3 / 2 + 0.01, L - s.P * 0.8 - 0.01], [td.d3 / 2 - s.P * 0.1, L], [0, L]], 48));
  }
  return out;
}

export function hexNut(size: string, threaded = true): THREE.BufferGeometry {
  const s = METRIC[size] ?? METRIC.M10;
  if (!threaded) return hexBody(s.s, s.m, -s.m / 2, circle(s.d / 2 + 0.2, 48));
  const e = s.s / Math.cos(Math.PI / 6);
  const hex = regularPolygon(6, e / 2, Math.PI / 6);
  const hole = internalThreadContour(s.d, s.P);
  const turns = s.m / s.P;
  const ts = range(-s.m / 2, s.m / 2, Math.ceil(turns * 24));
  return sweep(
    [
      { pts: hex, xf: (x, y, t) => [x, y, t] },
      {
        pts: hole,
        xf: (x, y, z) => {
          const a = (2 * Math.PI * z) / s.P;
          const c = Math.cos(a),
            sn = Math.sin(a);
          return [x * c - y * sn, x * sn + y * c, z];
        },
      },
    ],
    ts,
    (x, y, t) => [x, y, t],
    { crease: Math.PI / 5 },
  );
}

const read = (p: Params) => {
  const size = str(p, 'size');
  const s = METRIC[size] ?? METRIC.M10;
  const L = num(p, 'len');
  return { size, s, L, td: threadDims(s.d, s.P), b: Math.min(L, L <= 125 ? 2 * s.d + 6 : 2 * s.d + 12) };
};

export const boltnut: ModelDef = {
  id: 'boltnut',
  name: 'Hex bolt & nut',
  category: 'Components',
  description: 'ISO 4014 hex bolt with true helical ISO metric thread and ISO 4032 nut.',
  animated: true,
  params: [
    { kind: 'select', key: 'size', label: 'Thread size (coarse)', options: Object.keys(METRIC).map((k) => ({ value: k, label: `${k} × ${METRIC[k].P}` })), default: 'M10', group: 'Bolt' },
    { kind: 'number', key: 'len', label: 'Nominal length', symbol: 'l', unit: 'mm', min: 6, max: 160, step: 1, default: 40, group: 'Bolt' },
    { kind: 'bool', key: 'nut', label: 'Show nut', default: true, group: 'Nut' },
    { kind: 'number', key: 'nutPos', label: 'Nut position from head', unit: 'mm', min: 0, max: 160, step: 0.5, default: 16, group: 'Nut', visible: (p) => bool(p, 'nut') },
    { kind: 'select', key: 'cls', label: 'Property class', options: [{ value: '8.8', label: '8.8' }, { value: '10.9', label: '10.9' }, { value: '12.9', label: '12.9' }], default: '8.8', group: 'Strength' },
  ],
  calc(p) {
    const { size, s, L, td, b } = read(p);
    const As = (Math.PI / 4) * ((td.d2 + td.d3) / 2) ** 2;
    const proof: Record<string, number> = { '8.8': 600, '10.9': 830, '12.9': 970 };
    const Sp = proof[str(p, 'cls')] ?? 600;
    const Fp = As * Sp;
    const F = 0.75 * Fp;
    const T = (0.2 * F * s.d) / 1000;
    const info: InfoRow[] = [
      { label: 'Designation', value: `${size} × ${L} – ${str(p, 'cls')}` },
      { label: 'Pitch', symbol: 'P', value: s.P, unit: 'mm', formula: 'ISO 261 coarse', digits: 2 },
      { label: 'Pitch diameter', symbol: 'd₂', value: td.d2, unit: 'mm', formula: 'd₂ = d − 0.6495P', digits: 3 },
      { label: 'Minor diameter (bolt)', symbol: 'd₃', value: td.d3, unit: 'mm', formula: 'd₃ = d − 1.2269P', digits: 3 },
      { label: 'Minor diameter (nut)', symbol: 'D₁', value: td.D1, unit: 'mm', formula: 'D₁ = d − 1.0825P', digits: 3 },
      { label: 'Fundamental triangle height', symbol: 'H', value: td.H, unit: 'mm', formula: 'H = 0.866P', digits: 3 },
      { label: 'Thread length', symbol: 'b', value: b, unit: 'mm', formula: 'b = 2d + 6 (l ≤ 125)' },
      { label: 'Across flats / head height', value: `${s.s} / ${s.k}`, unit: 'mm', formula: 'ISO 4014' },
      { label: 'Nut height', symbol: 'm', value: s.m, unit: 'mm', formula: 'ISO 4032' },
      { label: 'Stress area', symbol: 'A_s', value: As, unit: 'mm²', formula: 'A_s = π/4·((d₂ + d₃)/2)²', digits: 1 },
      { label: 'Proof load', symbol: 'F_p', value: Fp / 1000, unit: 'kN', formula: 'F_p = A_s·S_p', digits: 1 },
      { label: 'Preload (75 % proof)', symbol: 'F_i', value: F / 1000, unit: 'kN', formula: 'F_i = 0.75 F_p', digits: 1 },
      { label: 'Tightening torque (K = 0.2)', symbol: 'T', value: T, unit: 'N·m', formula: 'T = K·F_i·d', digits: 1 },
    ];
    const issues: Issue[] = [];
    if (bool(p, 'nut') && num(p, 'nutPos') + s.m > L) issues.push({ level: 'error', message: 'Nut runs off the end of the bolt.', param: 'nutPos' });
    else if (bool(p, 'nut') && num(p, 'nutPos') < L - b) issues.push({ level: 'warning', message: `Nut sits on the unthreaded shank (thread starts ${fmt(L - b, 1)} mm from the head).`, param: 'nutPos' });
    if (L < 2 * s.d) issues.push({ level: 'info', message: 'Short bolt — fully threaded (ISO 4017 screw) would be typical.' });
    return { info, issues, assumptions: ['ISO 68-1 basic profile (60°) drawn as a sharp-crested trapezoid between d₃ and d; root radius omitted.', 'Head and nut dimensions per ISO 4014 / ISO 4032 nominal values; washer face omitted.', 'Torque estimate with nut factor K = 0.2 (dry steel).'] };
  },
  build(p) {
    const { size, s, L, b } = read(p);
    const parts: Part[] = hexBolt(size, L).map((geometry, i) => ({ name: i === 0 ? 'Bolt head' : 'Bolt shank', geometry, material: 'steel' as const }));
    const zMin = L - b;
    if (bool(p, 'nut')) {
      const nut = hexNut(size);
      const base = Math.min(Math.max(num(p, 'nutPos'), 0), L - s.m) + s.m / 2;
      const travel = Math.max(0, Math.min(L - s.m / 2 - base, base - (zMin + s.m / 2)));
      parts.push({
        name: 'Nut',
        geometry: nut,
        material: 'blue',
        motion: (t) => {
          const dz = travel > 0 ? travel * Math.sin(t * 0.4) : 0;
          const z = base + dz;
          // rotate exactly with the thread: one turn per pitch
          return { position: [0, 0, z], spin: (2 * Math.PI * z) / s.P };
        },
      });
    }
    const e = s.s / Math.cos(Math.PI / 6);
    const dims: Dim[] = [
      { type: 'linear', from: [s.d / 2, 0, 0], to: [s.d / 2, 0, L], offset: [e / 2 + 8, 0, 0], label: `l = ${fmt(L, 0)}` },
      { type: 'linear', from: [-s.d / 2, 0, L - b], to: [-s.d / 2, 0, L], offset: [-(e / 2) - 8, 0, 0], label: `b = ${fmt(b, 0)}` },
      { type: 'linear', from: [-s.s / 2, 0, -s.k], to: [s.s / 2, 0, -s.k], offset: [0, 0, -6], label: `s = ${s.s}` },
      { type: 'linear', from: [e / 2, 0, -s.k], to: [e / 2, 0, 0], offset: [8, 0, 0], label: `k = ${s.k}` },
      { type: 'diameter', center: [0, 0, L], radius: s.d / 2, angle: deg(45), label: `${size}`, leader: 8 },
    ];
    return { parts, dims };
  },
};
