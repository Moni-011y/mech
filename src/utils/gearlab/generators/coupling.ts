import { fmt, keywayFor, deg } from '../calc';
import { prism } from '../build';
import { circle, keyedShaftContour } from '../profile';
import { boreFor } from '../gearparts';
import { boltedPlate, boltCircleIssues } from './flange';
import { hexBolt, hexNut, METRIC } from './boltnut';
import { bool, num, str, type Dim, type InfoRow, type Issue, type ModelDef, type Params, type Part, type V3 } from '../types';

const read = (p: Params) => ({
  d: num(p, 'd'),
  od: num(p, 'od'),
  hubD: num(p, 'hubD'),
  hubL: num(p, 'hubL'),
  t: num(p, 't'),
  pcd: num(p, 'pcd'),
  n: Math.round(num(p, 'n')),
  size: str(p, 'bolt'),
});

export const coupling: ModelDef = {
  id: 'coupling',
  name: 'Rigid flange coupling',
  category: 'Components',
  description: 'Two keyed flanged hubs joined by fitted bolts on a bolt circle.',
  animated: true,
  params: [
    { kind: 'number', key: 'd', label: 'Shaft diameter', symbol: 'd', unit: 'mm', min: 8, max: 150, step: 0.5, default: 30, group: 'Hubs' },
    { kind: 'number', key: 'hubD', label: 'Hub diameter', symbol: 'D_h', unit: 'mm', min: 12, max: 300, step: 0.5, default: 60, group: 'Hubs', help: 'Typical 2·d.' },
    { kind: 'number', key: 'hubL', label: 'Hub length', symbol: 'L', unit: 'mm', min: 5, max: 250, step: 0.5, default: 45, group: 'Hubs', help: 'Typical 1.5·d.' },
    { kind: 'number', key: 'od', label: 'Flange diameter', symbol: 'D_o', unit: 'mm', min: 20, max: 600, step: 0.5, default: 130, group: 'Flanges', help: 'Typical 4·d.' },
    { kind: 'number', key: 't', label: 'Flange thickness', symbol: 't_f', unit: 'mm', min: 3, max: 80, step: 0.5, default: 15, group: 'Flanges', help: 'Typical 0.5·d.' },
    { kind: 'number', key: 'pcd', label: 'Bolt circle', symbol: 'D_p', unit: 'mm', min: 15, max: 550, step: 0.5, default: 95, group: 'Bolts', help: 'Typical 3·d.' },
    { kind: 'number', key: 'n', label: 'Number of bolts', symbol: 'n', min: 3, max: 12, step: 1, default: 4, group: 'Bolts' },
    { kind: 'select', key: 'bolt', label: 'Bolt size', options: ['M6', 'M8', 'M10', 'M12', 'M16', 'M20', 'M24'].map((k) => ({ value: k, label: k })), default: 'M10', group: 'Bolts' },
    { kind: 'number', key: 'tauB', label: 'Allowable bolt shear', symbol: 'τ_b', unit: 'MPa', min: 20, max: 300, step: 5, default: 60, group: 'Strength' },
    { kind: 'number', key: 'tauF', label: 'Allowable flange shear (CI)', symbol: 'τ_f', unit: 'MPa', min: 5, max: 100, step: 1, default: 15, group: 'Strength' },
    { kind: 'bool', key: 'shafts', label: 'Show shafts', default: true, group: 'Display' },
  ],
  calc(p) {
    const c = read(p);
    const bolt = METRIC[c.size] ?? METRIC.M10;
    const Tb = (c.n * (Math.PI / 4) * bolt.d ** 2 * num(p, 'tauB') * (c.pcd / 2)) / 1000;
    const Tf = ((Math.PI * c.hubD ** 2 * c.t * num(p, 'tauF')) / 2) / 1000;
    const Ts = ((num(p, 'tauB') * 0.67 * Math.PI * c.d ** 3) / 16) / 1000;
    const key = keywayFor(c.d);
    const info: InfoRow[] = [
      { label: 'Bolt shear torque capacity', symbol: 'T_b', value: Tb, unit: 'N·m', formula: 'T = n·(π d_b²/4)·τ_b·D_p/2', digits: 0 },
      { label: 'Flange (hub root) shear capacity', symbol: 'T_f', value: Tf, unit: 'N·m', formula: 'T = π D_h²·t_f·τ_f / 2', digits: 0 },
      { label: 'Shaft torsion capacity (ref.)', symbol: 'T_s', value: Ts, unit: 'N·m', formula: 'T = τ·π d³/16 (τ = 0.67 τ_b)', digits: 0 },
      { label: 'Governing capacity', value: Math.min(Tb, Tf), unit: 'N·m', formula: 'min(T_b, T_f)', digits: 0 },
      { label: 'Keyway (DIN 6885)', value: key ? `${key.b} × ${key.t2}` : '—', unit: 'mm' },
      { label: 'Overall length', value: 2 * (c.hubL + c.t), unit: 'mm', formula: '2(L + t_f)' },
    ];
    const issues: Issue[] = boltCircleIssues({ od: c.od, bore: c.d, pcd: c.pcd, n: c.n, hole: bolt.d + 1, innerFeature: c.hubD });
    if (c.hubD <= c.d + 2 * (key ? key.t2 : 0) + 4) issues.push({ level: 'error', message: 'Hub wall too thin for the keyed bore.', param: 'hubD' });
    if (c.hubD >= c.od) issues.push({ level: 'error', message: 'Hub diameter must be smaller than the flange.', param: 'hubD' });
    const head = bolt.s / Math.cos(Math.PI / 6);
    if (c.pcd / 2 - head / 2 < c.hubD / 2) issues.push({ level: 'warning', message: 'Bolt heads overlap the hub — increase PCD or reduce the hub diameter.', param: 'pcd' });
    return { info, issues, assumptions: ['Rigid (unprotected) flange coupling; bolts are fitted (torque transmitted by bolt shear, no friction credit).', 'Bolt holes = d_b + 1 mm; nuts plain (thread not modelled on coupling bolts to keep the mesh light).'] };
  },
  build(p) {
    const c = read(p);
    const bolt = METRIC[c.size] ?? METRIC.M10;
    const bore = boreFor(c.d, true) ?? circle(c.d / 2);
    const parts: Part[] = [];
    const spin = (t: number) => ({ spin: t });
    const halfA = [
      boltedPlate({ od: c.od, bore, pcd: c.pcd, n: c.n, hole: bolt.d + 1, z0: -c.t, z1: 0 }),
      prism([circle(c.hubD / 2, 96), bore], -c.t - c.hubL, -c.t),
    ];
    const halfB = [
      boltedPlate({ od: c.od, bore, pcd: c.pcd, n: c.n, hole: bolt.d + 1, z0: 0, z1: c.t }),
      prism([circle(c.hubD / 2, 96), bore], c.t, c.t + c.hubL),
    ];
    halfA.forEach((geometry) => parts.push({ name: 'Flange half A', geometry, material: 'steel', motion: spin }));
    halfB.forEach((geometry) => parts.push({ name: 'Flange half B', geometry, material: 'blue', motion: spin }));
    const L = 2 * c.t + bolt.m + Math.max(2, bolt.P * 2);
    const boltGeos = hexBolt(c.size, Math.round(L), { threaded: false, threadLen: 0 });
    const nutGeo = hexNut(c.size, false);
    for (let i = 0; i < c.n; i++) {
      const a = ((i + 0.5) / c.n) * Math.PI * 2;
      const x = (c.pcd / 2) * Math.cos(a),
        y = (c.pcd / 2) * Math.sin(a);
      const orbit = (z: number) => (t: number) => ({ position: [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t), z] as V3, spin: t });
      boltGeos.forEach((g) => parts.push({ name: `Bolt ${i + 1}`, geometry: i === 0 ? g : g.clone(), material: 'dark', motion: orbit(-c.t) }));
      parts.push({ name: `Nut ${i + 1}`, geometry: i === 0 ? nutGeo : nutGeo.clone(), material: 'dark', motion: orbit(c.t + bolt.m / 2) });
    }
    if (bool(p, 'shafts')) {
      const key = keywayFor(c.d);
      const shaftLen = c.hubL + c.t + 30;
      const sc = key ? keyedShaftContour(c.d - 0.1, key.b, 3, 72) : circle(c.d / 2 - 0.05, 72);
      parts.push({ name: 'Shaft A', geometry: prism([sc], -shaftLen, -0.5), material: 'light', motion: spin });
      parts.push({ name: 'Shaft B', geometry: prism([sc], 0.5, shaftLen), material: 'light', motion: spin });
      if (key) {
        const kh = key.t2 + 3;
        const keyGeo = prism([[[-key.b / 2, 0], [key.b / 2, 0], [key.b / 2, kh], [-key.b / 2, kh]]], 0, c.hubL + c.t - 2);
        parts.push({ name: 'Key A', geometry: keyGeo, material: 'brass', motion: (t) => ({ position: [-(c.d / 2 - 3) * Math.sin(t), (c.d / 2 - 3) * Math.cos(t), -(c.hubL + c.t - 1)], spin: t }) });
        parts.push({ name: 'Key B', geometry: keyGeo.clone(), material: 'brass', motion: (t) => ({ position: [-(c.d / 2 - 3) * Math.sin(t), (c.d / 2 - 3) * Math.cos(t), 1], spin: t }) });
      }
    }
    const dims: Dim[] = [
      { type: 'diameter', center: [0, 0, c.t], radius: c.od / 2, angle: deg(20), label: `Ø${fmt(c.od, 1)}`, leader: 8 },
      { type: 'circle', center: [0, 0, c.t + 0.02], radius: c.pcd / 2, label: `PCD Ø${fmt(c.pcd, 1)}` },
      { type: 'linear', from: [c.hubD / 2, 0, c.t], to: [c.hubD / 2, 0, c.t + c.hubL], offset: [(c.od - c.hubD) / 2 + 10, 0, 0], label: `L = ${fmt(c.hubL, 1)}` },
      { type: 'linear', from: [-c.od / 2, 0, -c.t], to: [-c.od / 2, 0, c.t], offset: [-10, 0, 0], label: `2t_f = ${fmt(2 * c.t, 1)}` },
      { type: 'diameter', center: [0, 0, c.t + c.hubL], radius: c.hubD / 2, angle: deg(210), label: `Ø${fmt(c.hubD, 1)} hub`, leader: (c.od - c.hubD) / 2 + 8 },
    ];
    return { parts, dims };
  },
};
