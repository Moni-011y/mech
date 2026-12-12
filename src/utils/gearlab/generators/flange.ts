import type * as THREE from 'three';
import { fmt, deg, STEEL_DENSITY } from '../calc';
import { lathe, prism } from '../build';
import { circle } from '../profile';
import { num, type Dim, type InfoRow, type Issue, type ModelDef, type Params, type V2 } from '../types';

/** Plate with a central bore and a bolt circle, from z0 to z1. Hole 0 sits on +X rotated by half a pitch. */
export function boltedPlate(o: { od: number; bore: number | V2[]; pcd: number; n: number; hole: number; z0: number; z1: number }): THREE.BufferGeometry {
  const cs: V2[][] = [circle(o.od / 2, 128)];
  if (Array.isArray(o.bore)) cs.push(o.bore);
  else if (o.bore > 0) cs.push(circle(o.bore / 2, 96));
  for (let i = 0; i < o.n; i++) {
    const a = ((i + 0.5) / o.n) * Math.PI * 2;
    cs.push(circle(o.hole / 2, 32, (o.pcd / 2) * Math.cos(a), (o.pcd / 2) * Math.sin(a)));
  }
  return prism(cs, o.z0, o.z1);
}

export function boltCircleIssues(o: { od: number; bore: number; pcd: number; n: number; hole: number; innerFeature: number }): Issue[] {
  const out: Issue[] = [];
  if (o.pcd / 2 + o.hole / 2 >= o.od / 2 - 1) out.push({ level: 'error', message: `Bolt holes break out of the OD (PCD/2 + hole/2 = ${fmt(o.pcd / 2 + o.hole / 2, 1)} ≥ OD/2 − 1).`, param: 'pcd' });
  if (o.pcd / 2 - o.hole / 2 <= o.innerFeature / 2 + 1) out.push({ level: 'error', message: `Bolt holes cut into the hub/raised face (Ø${fmt(o.innerFeature, 1)}).`, param: 'pcd' });
  if (o.pcd * Math.sin(Math.PI / o.n) <= o.hole + 1) out.push({ level: 'error', message: 'Adjacent bolt holes overlap — reduce the count or hole size, or increase PCD.', param: 'n' });
  if (o.bore >= o.od - 2) out.push({ level: 'error', message: 'Bore is larger than the outside diameter.', param: 'bore' });
  return out;
}

const read = (p: Params) => ({
  od: num(p, 'od'),
  bore: num(p, 'bore'),
  t: num(p, 't'),
  pcd: num(p, 'pcd'),
  n: Math.round(num(p, 'n')),
  hole: num(p, 'hole'),
  rf: num(p, 'rf'),
  rfh: num(p, 'rfh'),
  hubD: num(p, 'hubD'),
  hubL: num(p, 'hubL'),
});

export const flange: ModelDef = {
  id: 'flange',
  name: 'Pipe flange',
  category: 'Components',
  description: 'Weld-neck style flange: bolt circle, raised face and hub.',
  animated: false,
  params: [
    { kind: 'number', key: 'od', label: 'Outside diameter', symbol: 'D', unit: 'mm', min: 30, max: 1000, step: 1, default: 165, group: 'Plate' },
    { kind: 'number', key: 'bore', label: 'Bore', symbol: 'B', unit: 'mm', min: 0, max: 900, step: 0.5, default: 61, group: 'Plate' },
    { kind: 'number', key: 't', label: 'Flange thickness', symbol: 'C', unit: 'mm', min: 3, max: 150, step: 0.5, default: 18, group: 'Plate' },
    { kind: 'number', key: 'pcd', label: 'Bolt circle (PCD)', symbol: 'K', unit: 'mm', min: 20, max: 950, step: 0.5, default: 125, group: 'Bolting' },
    { kind: 'number', key: 'n', label: 'Number of bolt holes', symbol: 'n', min: 3, max: 32, step: 1, default: 4, group: 'Bolting' },
    { kind: 'number', key: 'hole', label: 'Bolt hole diameter', symbol: 'L', unit: 'mm', min: 3, max: 60, step: 0.5, default: 18, group: 'Bolting' },
    { kind: 'number', key: 'rf', label: 'Raised face diameter', symbol: 'd₁', unit: 'mm', min: 0, max: 900, step: 0.5, default: 102, group: 'Faces' },
    { kind: 'number', key: 'rfh', label: 'Raised face height', symbol: 'f₁', unit: 'mm', min: 0, max: 10, step: 0.5, default: 2, group: 'Faces' },
    { kind: 'number', key: 'hubD', label: 'Hub diameter', symbol: 'N', unit: 'mm', min: 0, max: 900, step: 0.5, default: 88, group: 'Hub' },
    { kind: 'number', key: 'hubL', label: 'Hub length', symbol: 'H', unit: 'mm', min: 0, max: 300, step: 0.5, default: 32, group: 'Hub' },
  ],
  calc(p) {
    const f = read(p);
    const area = (d: number) => (Math.PI * d * d) / 4;
    const vol = (area(f.od) - area(f.bore) - f.n * area(f.hole)) * f.t + (area(f.rf) - area(f.bore)) * f.rfh + (area(f.hubD) - area(f.bore)) * f.hubL * 0.8;
    const info: InfoRow[] = [
      { label: 'Ligament between holes', value: f.pcd * Math.sin(Math.PI / f.n) - f.hole, unit: 'mm', formula: 'K·sin(π/n) − L' },
      { label: 'Edge distance (hole to OD)', value: f.od / 2 - f.pcd / 2 - f.hole / 2, unit: 'mm', formula: '(D − K − L)/2' },
      { label: 'Gasket seating width', value: (f.rf - f.bore) / 2, unit: 'mm', formula: '(d₁ − B)/2' },
      { label: 'Hole angular pitch', value: 360 / f.n, unit: '°', formula: '360°/n', digits: 1 },
      { label: 'Overall length', value: f.t + f.rfh + f.hubL, unit: 'mm', formula: 'C + f₁ + H' },
      { label: 'Mass (steel, approx.)', symbol: 'M', value: vol * STEEL_DENSITY, unit: 'kg', formula: 'ρ·V (hub as 80 % cylinder)', digits: 2 },
    ];
    const issues = boltCircleIssues({ od: f.od, bore: f.bore, pcd: f.pcd, n: f.n, hole: f.hole, innerFeature: Math.max(f.rf, f.hubD) });
    if (f.rf > 0 && f.rf <= f.bore) issues.push({ level: 'error', message: 'Raised face must be larger than the bore.', param: 'rf' });
    if (f.hubL > 0 && f.hubD <= f.bore + 2) issues.push({ level: 'error', message: 'Hub diameter must exceed the bore.', param: 'hubD' });
    if (f.n % 4 !== 0) issues.push({ level: 'info', message: 'Standard flanges use bolt counts in multiples of 4 (straddling the centre lines).' });
    return { info, issues, assumptions: ['Generic weld-neck geometry (dimensions are user inputs, defaults resemble an EN 1092-1 DN50 PN40 flange); the hub is tapered from N at the plate to 0.6·(N − B) wall at the weld end.', 'Bolt holes straddle the centre lines.'] };
  },
  build(p) {
    const f = read(p);
    const parts = [{ name: 'Flange plate', geometry: boltedPlate({ od: f.od, bore: f.bore, pcd: f.pcd, n: f.n, hole: f.hole, z0: 0, z1: f.t }), material: 'steel' as const }];
    if (f.rf > f.bore && f.rfh > 0) parts.push({ name: 'Raised face', geometry: lathe([[f.bore / 2, -f.rfh], [f.rf / 2, -f.rfh], [f.rf / 2, 0.01], [f.bore / 2, 0.01]]), material: 'steel' });
    if (f.hubL > 0 && f.hubD > f.bore + 2) {
      const weld = f.bore / 2 + Math.max(1.5, 0.6 * (f.hubD - f.bore) / 2 * 0.5);
      parts.push({ name: 'Hub', geometry: lathe([[f.bore / 2, f.t - 0.01], [f.hubD / 2, f.t - 0.01], [weld, f.t + f.hubL], [f.bore / 2, f.t + f.hubL]]), material: 'steel' });
    }
    const dims: Dim[] = [
      { type: 'diameter', center: [0, 0, f.t], radius: f.od / 2, angle: deg(10), label: `D = Ø${fmt(f.od, 1)}`, leader: 8 },
      { type: 'circle', center: [0, 0, f.t + 0.02], radius: f.pcd / 2, label: `K = Ø${fmt(f.pcd, 1)}` },
      { type: 'diameter', center: [0, 0, f.t + f.hubL], radius: f.bore / 2, angle: deg(200), label: `B = Ø${fmt(f.bore, 1)}`, leader: f.od / 2 - f.bore / 2 + 8 },
      { type: 'linear', from: [f.od / 2, 0, 0], to: [f.od / 2, 0, f.t], offset: [10, 0, 0], label: `C = ${fmt(f.t, 1)}` },
    ];
    if (f.hubL > 0) dims.push({ type: 'linear', from: [-f.hubD / 2, 0, f.t], to: [-f.hubD / 2, 0, f.t + f.hubL], offset: [-(f.od - f.hubD) / 2 - 10, 0, 0], label: `H = ${fmt(f.hubL, 1)}` });
    return { parts, dims };
  },
};
