import { fmt, keywayFor, STEEL_DENSITY } from '../calc';
import { circle, keyedShaftContour } from '../profile';
import { sweep } from '../build';
import { bool, num, type Dim, type InfoRow, type Issue, type ModelDef, type Params, type Part, type V2 } from '../types';

const seg = (p: Params) => [1, 2, 3].map((i) => ({ d: num(p, `d${i}`), l: num(p, `l${i}`) }));

/** DIN 6885 shaft keyseat depth t1 by width b. */
const t1For = (b: number) => (b <= 2 ? 1.2 : b <= 3 ? 1.8 : b <= 4 ? 2.5 : b <= 5 ? 3 : b <= 6 ? 3.5 : b <= 8 ? 4 : b <= 10 ? 5 : b <= 12 ? 5 : b <= 14 ? 5.5 : b <= 16 ? 6 : b <= 18 ? 7 : b <= 20 ? 7.5 : 9);

export const shaft: ModelDef = {
  id: 'shaft',
  name: 'Stepped shaft',
  category: 'Components',
  description: 'Three-step shaft with end chamfers and an open-ended keyseat on the middle step.',
  animated: true,
  params: [
    { kind: 'number', key: 'd1', label: 'Step 1 diameter', symbol: 'd₁', unit: 'mm', min: 3, max: 200, step: 0.5, default: 20, group: 'Steps' },
    { kind: 'number', key: 'l1', label: 'Step 1 length', symbol: 'l₁', unit: 'mm', min: 2, max: 500, step: 1, default: 30, group: 'Steps' },
    { kind: 'number', key: 'd2', label: 'Step 2 diameter', symbol: 'd₂', unit: 'mm', min: 3, max: 200, step: 0.5, default: 28, group: 'Steps' },
    { kind: 'number', key: 'l2', label: 'Step 2 length', symbol: 'l₂', unit: 'mm', min: 2, max: 500, step: 1, default: 50, group: 'Steps' },
    { kind: 'number', key: 'd3', label: 'Step 3 diameter', symbol: 'd₃', unit: 'mm', min: 3, max: 200, step: 0.5, default: 22, group: 'Steps' },
    { kind: 'number', key: 'l3', label: 'Step 3 length', symbol: 'l₃', unit: 'mm', min: 2, max: 500, step: 1, default: 35, group: 'Steps' },
    { kind: 'number', key: 'ch', label: 'End chamfer (45°)', symbol: 'c', unit: 'mm', min: 0, max: 5, step: 0.1, default: 1, group: 'Details' },
    { kind: 'bool', key: 'key', label: 'Keyseat on step 2 (DIN 6885)', default: true, group: 'Details' },
    { kind: 'number', key: 'tau', label: 'Allowable shear stress', symbol: 'τ_allow', unit: 'MPa', min: 10, max: 200, step: 1, default: 40, group: 'Strength' },
    { kind: 'number', key: 'rpm', label: 'Speed', symbol: 'n', unit: 'rpm', min: 1, max: 20000, step: 10, default: 1000, group: 'Strength' },
  ],
  calc(p) {
    const s = seg(p);
    const L = s.reduce((a, b) => a + b.l, 0);
    const vol = s.reduce((a, b) => a + (Math.PI * b.d * b.d * b.l) / 4, 0);
    const dmin = Math.min(...s.map((x) => x.d));
    const tau = num(p, 'tau');
    const T = (tau * Math.PI * dmin ** 3) / 16 / 1000; // N·m
    const P = (T * 2 * Math.PI * num(p, 'rpm')) / 60 / 1000; // kW
    const key = bool(p, 'key') ? keywayFor(s[1].d) : null;
    const info: InfoRow[] = [
      { label: 'Total length', symbol: 'L', value: L, unit: 'mm', formula: 'L = Σ l_i', digits: 1 },
      { label: 'Mass (steel 7850 kg/m³)', symbol: 'M', value: vol * STEEL_DENSITY, unit: 'kg', formula: 'M = ρ·Σ π d_i² l_i / 4', digits: 3 },
      { label: 'Minimum diameter', symbol: 'd_min', value: dmin, unit: 'mm', formula: 'min(d_i)' },
      { label: 'Polar moment at d_min', symbol: 'J', value: (Math.PI * dmin ** 4) / 32, unit: 'mm⁴', formula: 'J = π d⁴ / 32', digits: 0 },
      { label: 'Torque capacity', symbol: 'T', value: T, unit: 'N·m', formula: 'T = τ_allow · π d_min³ / 16', digits: 1 },
      { label: 'Power capacity at n', symbol: 'P', value: P, unit: 'kW', formula: 'P = T·ω', digits: 2 },
      { label: 'Shoulder 1→2 height', value: Math.abs(s[1].d - s[0].d) / 2, unit: 'mm', formula: '|d₂ − d₁|/2' },
      { label: 'Shoulder 2→3 height', value: Math.abs(s[2].d - s[1].d) / 2, unit: 'mm', formula: '|d₃ − d₂|/2' },
    ];
    if (key) info.push({ label: 'Keyseat b × t₁', value: `${key.b} × ${t1For(key.b)}`, unit: 'mm', formula: 'DIN 6885-1' });
    const issues: Issue[] = [];
    const ch = num(p, 'ch');
    if (ch * 2 >= Math.min(s[0].d, s[2].d)) issues.push({ level: 'error', message: 'Chamfer is larger than the end radius.', param: 'ch' });
    if (ch >= Math.min(s[0].l, s[2].l) / 2) issues.push({ level: 'warning', message: 'Chamfer is long relative to the end step.', param: 'ch' });
    if (key && t1For(key.b) >= s[1].d / 2 * 0.6) issues.push({ level: 'warning', message: 'Keyseat removes a large fraction of step 2.', param: 'd2' });
    if (key) issues.push({ level: 'info', message: `Torque capacity is for the plain section; a keyseat reduces it (k_t ≈ 1.6–2.0 on step 2).` });
    return {
      info,
      issues,
      assumptions: ['Solid circular steel shaft; torque capacity from pure torsion τ = 16T/(πd³) at the smallest step (no bending, no fatigue factors).', 'Keyseat is open-ended (runs the full length of step 2) — no end-milled pocket.', 'Shoulder fillets are not modelled.'],
    };
  },
  build(p) {
    const s = seg(p);
    const ch = num(p, 'ch');
    const parts: Part[] = [];
    const dims: Dim[] = [];
    let z = 0;
    const L = s.reduce((a, b) => a + b.l, 0);
    const z0 = -L / 2;
    s.forEach((sg, i) => {
      const a = z0 + z;
      const b = a + sg.l;
      const key = i === 1 && bool(p, 'key') ? keywayFor(sg.d) : null;
      const contour: V2[] = key ? keyedShaftContour(sg.d, key.b, t1For(key.b), 96) : circle(sg.d / 2, 96);
      const r = sg.d / 2;
      const chStart = i === 0 && ch > 0 ? Math.min(ch, r * 0.45, sg.l / 2) : 0;
      const chEnd = i === 2 && ch > 0 ? Math.min(ch, r * 0.45, sg.l / 2) : 0;
      const ts: number[] = [a];
      if (chStart) ts.push(a + chStart);
      if (chEnd) ts.push(b - chEnd);
      ts.push(b);
      const geometry = sweep([{ pts: contour }], ts, (x, y, t) => {
        let k = 1;
        if (chStart && t < a + chStart - 1e-9) k = (r - chStart + (t - a)) / r;
        if (chEnd && t > b - chEnd + 1e-9) k = (r - (t - (b - chEnd))) / r;
        return [x * k, y * k, t];
      });
      parts.push({ name: `Step ${i + 1}`, geometry, material: 'steel', motion: (t) => ({ spin: t }) });
      dims.push({ type: 'linear', from: [0, -r, a], to: [0, -r, b], offset: [0, -(Math.max(...s.map((q) => q.d)) / 2 - r) - 10, 0], label: `${fmt(sg.l, 1)}` });
      dims.push({ type: 'diameter', center: [0, 0, (a + b) / 2], radius: r, angle: Math.PI / 2, label: `Ø${fmt(sg.d, 1)}`, leader: 6 });
      z += sg.l;
    });
    dims.push({ type: 'linear', from: [0, -s[0].d / 2, z0], to: [0, -s[2].d / 2, z0 + L], offset: [0, -(Math.max(...s.map((q) => q.d)) / 2) - 24, 0], label: `L = ${fmt(L, 1)}` });
    return { parts, dims };
  },
};
