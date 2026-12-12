import * as THREE from 'three';
import { fmt } from '../calc';
import { lathe } from '../build';
import { bool, num, str, type Dim, type InfoRow, type Issue, type ModelDef, type Params, type Part, type V2 } from '../types';

/** ISO 15 dimension series (d, D, B) for common deep-groove ball bearings. */
const SERIES: Record<string, [number, number, number]> = {
  '6000': [10, 26, 8],
  '6001': [12, 28, 8],
  '6002': [15, 32, 9],
  '6003': [17, 35, 10],
  '6004': [20, 42, 12],
  '6005': [25, 47, 12],
  '6006': [30, 55, 13],
  '6200': [10, 30, 9],
  '6201': [12, 32, 10],
  '6202': [15, 35, 11],
  '6203': [17, 40, 12],
  '6204': [20, 47, 14],
  '6205': [25, 52, 15],
  '6206': [30, 62, 16],
  '6207': [35, 72, 17],
  '6208': [40, 80, 18],
  '6304': [20, 52, 15],
  '6305': [25, 62, 17],
  '6306': [30, 72, 19],
};

const dims3 = (p: Params): [number, number, number] => {
  const s = str(p, 'series');
  if (s !== 'custom' && SERIES[s]) return SERIES[s];
  return [num(p, 'd'), num(p, 'D'), num(p, 'B')];
};

const geom = (p: Params) => {
  const [d, D, B] = dims3(p);
  const dm = (d + D) / 2;
  const Dw = 0.3 * (D - d);
  const zBalls = Math.max(3, Math.floor((Math.PI * dm) / (Dw * 1.35)));
  return { d, D, B, dm, Dw, zBalls };
};

export const bearing: ModelDef = {
  id: 'bearing',
  name: 'Deep-groove ball bearing',
  category: 'Components',
  description: 'Single-row radial ball bearing (ISO 15 sizes or custom) with rings, balls and cage.',
  animated: true,
  params: [
    {
      kind: 'select',
      key: 'series',
      label: 'Designation',
      options: [...Object.keys(SERIES).map((k) => ({ value: k, label: `${k}  (${SERIES[k].join('×')})` })), { value: 'custom', label: 'Custom d × D × B' }],
      default: '6205',
      group: 'Size',
    },
    { kind: 'number', key: 'd', label: 'Bore', symbol: 'd', unit: 'mm', min: 3, max: 300, step: 1, default: 25, group: 'Size', visible: (p) => str(p, 'series') === 'custom' },
    { kind: 'number', key: 'D', label: 'Outside diameter', symbol: 'D', unit: 'mm', min: 8, max: 500, step: 1, default: 52, group: 'Size', visible: (p) => str(p, 'series') === 'custom' },
    { kind: 'number', key: 'B', label: 'Width', symbol: 'B', unit: 'mm', min: 3, max: 150, step: 1, default: 15, group: 'Size', visible: (p) => str(p, 'series') === 'custom' },
    { kind: 'bool', key: 'cage', label: 'Show cage', default: true, group: 'Display' },
    { kind: 'number', key: 'rpm', label: 'Inner ring speed', symbol: 'n', unit: 'rpm', min: 1, max: 30000, step: 10, default: 3000, group: 'Operation' },
  ],
  calc(p) {
    const { d, D, B, dm, Dw, zBalls } = geom(p);
    const f = num(p, 'rpm') / 60;
    const g = Dw / dm;
    const info: InfoRow[] = [
      { label: 'Bore × OD × width', value: `${d} × ${D} × ${B}`, unit: 'mm' },
      { label: 'Pitch diameter', symbol: 'd_m', value: dm, unit: 'mm', formula: 'd_m = (d + D)/2' },
      { label: 'Ball diameter (approx.)', symbol: 'D_w', value: Dw, unit: 'mm', formula: 'D_w ≈ 0.3(D − d)' },
      { label: 'Number of balls', symbol: 'Z', value: zBalls, formula: 'Z = ⌊π d_m / (1.35 D_w)⌋', digits: 0 },
      { label: 'Cage speed (FTF)', value: (f / 2) * (1 - g) * 60, unit: 'rpm', formula: 'FTF = n/2·(1 − D_w/d_m)', digits: 1 },
      { label: 'Ball pass freq. outer (BPFO)', value: (zBalls / 2) * f * (1 - g), unit: 'Hz', formula: 'BPFO = Z/2·f·(1 − D_w/d_m)', digits: 1 },
      { label: 'Ball pass freq. inner (BPFI)', value: (zBalls / 2) * f * (1 + g), unit: 'Hz', formula: 'BPFI = Z/2·f·(1 + D_w/d_m)', digits: 1 },
      { label: 'Ball spin freq. (BSF)', value: (dm / (2 * Dw)) * f * (1 - g * g), unit: 'Hz', formula: 'BSF = d_m/(2D_w)·f·(1 − (D_w/d_m)²)', digits: 1 },
    ];
    const issues: Issue[] = [];
    if (D <= d + 6) issues.push({ level: 'error', message: 'Outside diameter must exceed the bore by at least 6 mm.', param: 'D' });
    if (B < Dw * 1.05) issues.push({ level: 'warning', message: `Width B = ${B} is smaller than the ball diameter ${fmt(Dw)} — balls protrude.`, param: 'B' });
    return {
      info,
      issues,
      assumptions: ['Ring and ball sizes for catalogue designations follow ISO 15 boundary dimensions; internal geometry (D_w, Z) is approximated, not taken from a manufacturer.', 'Contact angle 0°; kinematic frequencies assume pure rolling with a stationary outer ring.'],
    };
  },
  build(p) {
    const { d, D, B, dm, Dw, zBalls } = geom(p);
    const rc = Math.min(1, (D - d) * 0.03); // edge chamfer
    const groove = Dw * 0.52; // groove radius (slightly conformal)
    const ri = d / 2,
      ro = D / 2;
    const innerOD = dm - Dw * 0.62; // shoulder diameter of inner ring
    const outerID = dm + Dw * 0.62;
    const h = B / 2;
    const grooveArc = (cx: number, from: number, to: number, n = 14): V2[] => {
      const out: V2[] = [];
      for (let i = 0; i <= n; i++) {
        const a = from + ((to - from) * i) / n;
        out.push([cx + groove * Math.cos(a), groove * Math.sin(a)]);
      }
      return out;
    };
    // Inner ring profile (r, z) — groove centre at r = dm/2.
    const innerTop = innerOD / 2;
    const zCap = Math.asin(Math.min(0.95, (h - rc * 1.5) / groove));
    const ai = Math.min(Math.acos(Math.min(1, (dm / 2 - innerTop) / groove)), zCap);
    const gi = grooveArc(dm / 2, Math.PI + ai, Math.PI - ai).filter(([r]) => r <= innerTop + 1e-6);
    const inner: V2[] = [
      [ri + rc, -h],
      [innerTop - rc, -h],
      [innerTop, -h + rc],
      ...gi.filter(([, z]) => Math.abs(z) < h - rc).sort((a, b) => a[1] - b[1]),
      [innerTop, h - rc],
      [innerTop - rc, h],
      [ri + rc, h],
      [ri, h - rc],
      [ri, -h + rc],
    ];
    const ao = Math.min(Math.acos(Math.min(1, (outerID / 2 - dm / 2) / groove)), zCap);
    const go = grooveArc(dm / 2, ao, -ao).filter(([r]) => r >= outerID / 2 - 1e-6);
    const outer: V2[] = [
      [outerID / 2 + rc, -h],
      [ro - rc, -h],
      [ro, -h + rc],
      [ro, h - rc],
      [ro - rc, h],
      [outerID / 2 + rc, h],
      [outerID / 2, h - rc],
      ...go.filter(([, z]) => Math.abs(z) < h - rc).sort((a, b) => b[1] - a[1]),
      [outerID / 2, -h + rc],
    ];
    const kc = 0.5 * (1 - Dw / dm); // cage / inner ring speed ratio
    const parts: Part[] = [
      { name: 'Inner ring', geometry: lathe(inner, 96), material: 'steel', motion: (t) => ({ spin: t }) },
      { name: 'Outer ring', geometry: lathe(outer, 96), material: 'steel' },
    ];
    const ball = new THREE.SphereGeometry(Dw / 2, 28, 18);
    for (let i = 0; i < zBalls; i++) {
      const a0 = (2 * Math.PI * i) / zBalls;
      parts.push({
        name: `Ball ${i + 1}`,
        geometry: i === 0 ? ball : ball.clone(),
        material: 'light',
        motion: (t) => {
          const a = a0 + t * kc;
          return { position: [(dm / 2) * Math.cos(a), (dm / 2) * Math.sin(a), 0], spin: -t * (dm / Dw) * 0.2 };
        },
      });
    }
    if (bool(p, 'cage')) {
      const cw = Dw * 0.18;
      const ring = (s: number): V2[] => [
        [dm / 2 - cw, s * Dw * 0.42],
        [dm / 2 + cw, s * Dw * 0.42],
        [dm / 2 + cw, s * (Dw * 0.42 + cw * 0.9)],
        [dm / 2 - cw, s * (Dw * 0.42 + cw * 0.9)],
      ];
      const cage = lathe(ring(1), 96);
      const cage2 = lathe(ring(-1), 96);
      parts.push({ name: 'Cage', geometry: cage, material: 'brass', motion: (t) => ({ spin: t * kc }) });
      parts.push({ name: 'Cage', geometry: cage2, material: 'brass', motion: (t) => ({ spin: t * kc }) });
    }
    const dims: Dim[] = [
      { type: 'diameter', center: [0, 0, h], radius: ro, angle: (35 * Math.PI) / 180, label: `D = Ø${fmt(D, 0)}`, leader: 6 },
      { type: 'diameter', center: [0, 0, h], radius: ri, angle: (215 * Math.PI) / 180, label: `d = Ø${fmt(d, 0)}`, leader: ro - ri + 6 },
      { type: 'linear', from: [ro, 0, -h], to: [ro, 0, h], offset: [8, 0, 0], label: `B = ${fmt(B, 0)}` },
      { type: 'circle', center: [0, 0, h + 0.02], radius: dm / 2, label: `d_m Ø${fmt(dm, 1)}` },
    ];
    return { parts, dims };
  },
};
