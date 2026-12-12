import { cylGear, fmt, deg } from '../calc';
import { P, gearIssues, gearSolid, keywayParam } from '../gearparts';
import { rackOutline } from '../profile';
import { prism } from '../build';
import { bool, num, type Dim, type InfoRow, type Issue, type ModelDef } from '../types';
import { BASE_ASSUMPTIONS } from './spur';

export const rack: ModelDef = {
  id: 'rack',
  name: 'Rack & pinion',
  category: 'Gear systems',
  description: 'Straight involute rack with meshing spur pinion; converts rotation to linear travel.',
  animated: true,
  params: [
    P.module(2),
    P.teeth('z', 'Pinion teeth', 20, 8, 120, 'Z'),
    P.pressureAngle(),
    P.backlash(),
    P.faceWidth(20),
    { kind: 'number', key: 'rackTeeth', label: 'Rack teeth', symbol: 'N_r', min: 4, max: 80, step: 1, default: 18, group: 'Rack' },
    { kind: 'number', key: 'body', label: 'Rack body height (below root)', symbol: 'H', unit: 'mm', min: 2, max: 100, step: 0.5, default: 12, group: 'Rack' },
    P.bore(10),
    keywayParam,
    { kind: 'number', key: 'rpm', label: 'Pinion speed', symbol: 'n', unit: 'rpm', min: 1, max: 3000, step: 1, default: 60, group: 'Operation' },
  ],
  calc(p) {
    const m = num(p, 'm');
    const z = Math.round(num(p, 'z'));
    const alpha = deg(num(p, 'alpha'));
    const g = cylGear({ mn: m, z, alphaDeg: num(p, 'alpha') });
    const ra = g.da / 2,
      rb = g.db / 2,
      r = g.d / 2;
    const eps = (Math.sqrt(ra * ra - rb * rb) - r * Math.sin(alpha) + m / Math.sin(alpha)) / g.pbt;
    const len = num(p, 'rackTeeth') * Math.PI * m;
    const info: InfoRow[] = [
      { label: 'Pinion pitch diameter', symbol: 'd', value: g.d, unit: 'mm', formula: 'd = m·Z' },
      { label: 'Pinion tip diameter', symbol: 'd_a', value: g.da, unit: 'mm', formula: 'd_a = d + 2m' },
      { label: 'Pinion axis to rack pitch line', symbol: 'H_p', value: r, unit: 'mm', formula: 'H_p = d/2' },
      { label: 'Rack pitch', symbol: 'p', value: Math.PI * m, unit: 'mm', formula: 'p = π·m', digits: 3 },
      { label: 'Rack length', symbol: 'L', value: len, unit: 'mm', formula: 'L = N_r·p', digits: 1 },
      { label: 'Linear travel per revolution', symbol: 's', value: Math.PI * g.d, unit: 'mm', formula: 's = π·d', digits: 2 },
      { label: 'Rack speed', symbol: 'v', value: (Math.PI * g.d * num(p, 'rpm')) / 60, unit: 'mm/s', formula: 'v = π·d·n/60', digits: 1 },
      { label: 'Contact ratio', symbol: 'ε_α', value: eps, formula: 'ε = (√(r_a²−r_b²) − r sin α + h_a/sin α)/p_b', digits: 3 },
      { label: 'Rack tooth height', symbol: 'h', value: 2.25 * m, unit: 'mm', formula: 'h = 2.25m' },
    ];
    const issues: Issue[] = gearIssues(g, { bore: num(p, 'bore'), keyway: bool(p, 'keyway'), hubD: 0, hubL: 0, b: num(p, 'b'), backlash: num(p, 'j'), label: 'Pinion' });
    if (len < Math.PI * g.d * 0.5) issues.push({ level: 'info', message: 'Rack is shorter than half a pinion revolution; animation stroke is limited to the rack length.' });
    return { info, issues, assumptions: [...BASE_ASSUMPTIONS, 'Rack flanks are straight lines at α (the basic rack); pinion x = 0, pinion axis at d/2 above the rack pitch line.'] };
  },
  build(p) {
    const m = num(p, 'm');
    const z = Math.round(num(p, 'z'));
    const b = num(p, 'b');
    const g = cylGear({ mn: m, z, alphaDeg: num(p, 'alpha') });
    const r = g.d / 2;
    const ro = rackOutline({ m, alpha: deg(num(p, 'alpha')), teeth: Math.round(num(p, 'rackTeeth')), backlash: num(p, 'j'), ha: m, hf: 1.25 * m, body: num(p, 'body') });
    const rackGeo = prism([ro.pts], -b / 2, b / 2, Math.PI / 6);
    const s = gearSolid({ g, backlash: num(p, 'j'), faceWidth: b, bore: num(p, 'bore'), keyway: bool(p, 'keyway'), hubD: 0, hubL: 0 });
    // Stroke limited so the pinion stays on the rack.
    const halfLen = Math.max(0, (ro.xMax - ro.xMin) / 2 - g.da / 2 - m);
    const amp = halfLen / r;
    const theta = (t: number) => amp * Math.sin(t / Math.max(amp, 0.5));
    const pinionBase = -Math.PI / 2 - Math.PI / z;
    const dims: Dim[] = [
      { type: 'linear', from: [ro.xMin, -1.25 * m - num(p, 'body'), b / 2], to: [ro.xMax, -1.25 * m - num(p, 'body'), b / 2], offset: [0, -8, 0], label: `L = ${fmt(ro.xMax - ro.xMin, 1)}` },
      { type: 'linear', from: [ro.xMax, 0, b / 2], to: [ro.xMax, r, b / 2], offset: [10, 0, 0], label: `H_p = ${fmt(r)}` },
      { type: 'diameter', center: [0, r, b / 2], radius: g.da / 2, angle: deg(130), label: `Ø${fmt(g.da)} tip`, leader: 8 },
      { type: 'circle', center: [0, r, b / 2 + 0.02], radius: r, label: `d = Ø${fmt(g.d)}` },
    ];
    return {
      parts: [
        ...s.geometries.map((geometry) => ({ name: 'Pinion', geometry, material: 'steel' as const, position: [0, r, 0] as [number, number, number], motion: (t: number) => ({ spin: pinionBase + theta(t) }) })),
        { name: 'Rack', geometry: rackGeo, material: 'blue', motion: (t: number) => ({ position: [r * theta(t), 0, 0] }) },
      ],
      dims,
    };
  },
};
