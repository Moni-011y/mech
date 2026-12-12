import { cylGear, externalPair, fmt, meshPhase, type CylGear } from '../calc';
import { P, gearIssues, gearSolid } from '../gearparts';
import { num, str, type Dim, type InfoRow, type Issue, type ModelDef, type Params, type Part, type V3 } from '../types';
import { BASE_ASSUMPTIONS } from './spur';
import { pairIssues } from './pair';

const MAX = 5;
const DEFAULT_Z = [20, 40, 18, 32, 24];

function layout(p: Params) {
  const n = Math.round(num(p, 'count'));
  const gs: CylGear[] = [];
  for (let i = 0; i < n; i++) gs.push(cylGear({ mn: num(p, 'm'), z: Math.round(num(p, `z${i + 1}`)), alphaDeg: num(p, 'alpha') }));
  const zig = str(p, 'layout') === 'zigzag';
  const centres: [number, number][] = [[0, 0]];
  const phis: number[] = [];
  for (let i = 1; i < n; i++) {
    const a = (gs[i - 1].d + gs[i].d) / 2;
    const phi = zig ? ((i % 2 ? 1 : -1) * 35 * Math.PI) / 180 : 0;
    phis.push(phi);
    const [x, y] = centres[i - 1];
    centres.push([x + a * Math.cos(phi), y + a * Math.sin(phi)]);
  }
  return { n, gs, centres, phis };
}

export const train: ModelDef = {
  id: 'train',
  name: 'Gear train',
  category: 'Gear systems',
  description: 'Simple train of 2–5 meshing spur gears (idlers change direction, not ratio).',
  animated: true,
  params: [
    { kind: 'number', key: 'count', label: 'Number of gears', min: 2, max: MAX, step: 1, default: 3, group: 'Train' },
    { kind: 'select', key: 'layout', label: 'Layout', options: [{ value: 'inline', label: 'In line' }, { value: 'zigzag', label: 'Zig-zag (±35°)' }], default: 'zigzag', group: 'Train' },
    ...DEFAULT_Z.map((z, i) => ({ ...P.teeth(`z${i + 1}`, `Gear ${i + 1} teeth`, z, 8, 200, `Z${i + 1}`), visible: (p: Params) => num(p, 'count') >= i + 1 })),
    P.module(2),
    P.pressureAngle(),
    P.backlash(),
    P.faceWidth(14),
    P.bore(10),
    { kind: 'number', key: 'rpm', label: 'Input speed (gear 1)', symbol: 'n₁', unit: 'rpm', min: 1, max: 10000, step: 10, default: 1000, group: 'Operation' },
  ],
  calc(p) {
    const { n, gs, centres } = layout(p);
    const rpm = num(p, 'rpm');
    const b = num(p, 'b');
    const info: InfoRow[] = [];
    const ratio = gs[n - 1].z / gs[0].z;
    info.push({ label: 'Overall ratio', symbol: 'i', value: ratio, formula: 'i = Z_last / Z_first (idlers cancel)', digits: 3 });
    info.push({ label: 'Output direction', value: n % 2 === 0 ? 'Opposite to input' : 'Same as input', formula: '(−1)^(n−1)' });
    gs.forEach((g, i) => {
      const sp = (rpm * gs[0].z) / g.z;
      info.push({ label: `Gear ${i + 1}: Z=${g.z}, d=${fmt(g.d)} mm`, symbol: `n${i + 1}`, value: sp * (i % 2 ? -1 : 1), unit: 'rpm', formula: `n${i + 1} = n₁·Z₁/Z${i + 1}`, digits: 1 });
    });
    const issues: Issue[] = [];
    gs.forEach((g, i) => issues.push(...gearIssues(g, { bore: num(p, 'bore'), keyway: false, hubD: 0, hubL: 0, b, backlash: num(p, 'j'), label: `Gear ${i + 1}` })));
    for (let i = 1; i < n; i++) issues.push(...pairIssues(externalPair(gs[i - 1], gs[i], b).epsAlpha, `Mesh ${i}-${i + 1}: `));
    for (let i = 0; i < n; i++)
      for (let k = i + 2; k < n; k++) {
        const dist = Math.hypot(centres[k][0] - centres[i][0], centres[k][1] - centres[i][1]);
        if (dist < (gs[i].da + gs[k].da) / 2 + 0.5)
          issues.push({ level: 'error', message: `Gears ${i + 1} and ${k + 1} overlap (centre distance ${fmt(dist, 1)} mm). Use the in-line layout or change tooth counts.`, param: 'layout' });
      }
    return { info, issues, assumptions: [...BASE_ASSUMPTIONS, 'All gears share module and pressure angle, x = 0, reference centre distances a = m(Z_i + Z_j)/2.'] };
  },
  build(p) {
    const { n, gs, centres, phis } = layout(p);
    const b = num(p, 'b');
    const parts: Part[] = [];
    const dims: Dim[] = [];
    // Chain of phases: theta_i(a)
    const phase = (a: number, i: number): number => {
      let th = a;
      for (let k = 1; k <= i; k++) th = meshPhase(th, gs[k - 1].z, gs[k].z, phis[k - 1]);
      return th;
    };
    gs.forEach((g, i) => {
      const s = gearSolid({ g, backlash: num(p, 'j'), faceWidth: b, bore: num(p, 'bore'), keyway: false, hubD: 0, hubL: 0 });
      const pos: V3 = [centres[i][0], centres[i][1], 0];
      for (const geometry of s.geometries)
        parts.push({ name: `Gear ${i + 1}`, geometry, material: i % 2 ? 'blue' : 'steel', position: pos, motion: (a) => ({ spin: phase(a, i) }) });
      dims.push({ type: 'circle', center: [pos[0], pos[1], b / 2 + 0.02], radius: g.d / 2, label: `Z${i + 1}=${g.z}` });
      if (i > 0) {
        const [x0, y0] = centres[i - 1];
        const nx = -(pos[1] - y0),
          ny = pos[0] - x0;
        const l = Math.hypot(nx, ny) || 1;
        const off = (i % 2 ? -1 : 1) * (Math.max(gs[i - 1].da, g.da) / 2 + 6);
        dims.push({ type: 'linear', from: [x0, y0, b / 2], to: [pos[0], pos[1], b / 2], offset: [(nx / l) * off, (ny / l) * off, 0], label: `a = ${fmt((gs[i - 1].d + g.d) / 2, 1)}` });
      }
    });
    void n;
    return { parts, dims };
  },
};
