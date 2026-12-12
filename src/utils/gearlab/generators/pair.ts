import { cylGear, externalPair, fmt, meshPhase, toDeg } from '../calc';
import { P, gearInfo, gearIssues, gearSolid, keywayParam } from '../gearparts';
import { bool, num, type Dim, type InfoRow, type Issue, type ModelDef, type Params } from '../types';
import { BASE_ASSUMPTIONS } from './spur';

const gears = (p: Params) => {
  const common = { mn: num(p, 'm'), alphaDeg: num(p, 'alpha'), betaDeg: num(p, 'beta') };
  const g1 = cylGear({ ...common, z: Math.round(num(p, 'z1')), x: num(p, 'x1') });
  const g2 = cylGear({ ...common, z: Math.round(num(p, 'z2')), x: num(p, 'x2') });
  return { g1, g2, pr: externalPair(g1, g2, num(p, 'b')) };
};

export function pairIssues(eps: number, label = ''): Issue[] {
  const out: Issue[] = [];
  if (eps < 1) out.push({ level: 'error', message: `${label}Contact ratio ε_α = ${fmt(eps, 3)} < 1 — continuous meshing is impossible.` });
  else if (eps < 1.2) out.push({ level: 'warning', message: `${label}Low contact ratio ε_α = ${fmt(eps, 3)} (recommended ≥ 1.2).` });
  return out;
}

export const pair: ModelDef = {
  id: 'pair',
  name: 'Gear pair',
  category: 'Gear systems',
  description: 'Two meshing external gears at the working centre distance (supports profile shift and helix).',
  animated: true,
  params: [
    P.module(2),
    P.teeth('z1', 'Pinion teeth', 18, 6, 200, 'Z₁'),
    P.teeth('z2', 'Gear teeth', 36, 6, 300, 'Z₂'),
    P.pressureAngle(),
    { kind: 'number', key: 'beta', label: 'Helix angle (0 = spur)', symbol: 'β', unit: '°', min: 0, max: 45, step: 0.5, default: 0, group: 'Tooth geometry' },
    P.shift('x1', 'Pinion profile shift', 'x₁'),
    P.shift('x2', 'Gear profile shift', 'x₂'),
    P.backlash(),
    P.faceWidth(20),
    P.bore(12, 'bore1', 'Pinion bore'),
    P.bore(20, 'bore2', 'Gear bore'),
    keywayParam,
    { kind: 'number', key: 'rpm', label: 'Pinion speed', symbol: 'n₁', unit: 'rpm', min: 1, max: 10000, step: 10, default: 1500, group: 'Operation' },
  ],
  calc(p) {
    const { g1, g2, pr } = gears(p);
    const b = num(p, 'b');
    const j = num(p, 'j');
    const k = (g1.x + g2.x) - (pr.aw - pr.a) / g1.mn;
    const info: InfoRow[] = [
      { label: 'Gear ratio', symbol: 'i', value: pr.ratio, formula: 'i = Z₂ / Z₁', digits: 3 },
      { label: 'Output speed', symbol: 'n₂', value: num(p, 'rpm') / pr.ratio, unit: 'rpm', formula: 'n₂ = n₁ / i', digits: 1 },
      { label: 'Reference centre distance', symbol: 'a', value: pr.a, unit: 'mm', formula: 'a = m_t(Z₁ + Z₂)/2', digits: 3 },
      { label: 'Working centre distance', symbol: 'a_w', value: pr.aw, unit: 'mm', formula: 'a_w = a·cos α_t / cos α_wt', digits: 3 },
      { label: 'Working pressure angle', symbol: 'α_wt', value: toDeg(pr.alphaW), unit: '°', formula: 'inv α_wt = inv α_t + 2 tan α_n (x₁+x₂)/(Z₁+Z₂)', digits: 3 },
      { label: 'Transverse contact ratio', symbol: 'ε_α', value: pr.epsAlpha, formula: 'ε_α = (√(r_a1²−r_b1²) + √(r_a2²−r_b2²) − a_w sin α_wt) / p_bt', digits: 3 },
    ];
    if (g1.beta) info.push({ label: 'Overlap ratio', symbol: 'ε_β', value: pr.epsBeta, formula: 'ε_β = b sin β / (π m_n)', digits: 3 }, { label: 'Total contact ratio', symbol: 'ε_γ', value: pr.epsAlpha + pr.epsBeta, formula: 'ε_γ = ε_α + ε_β', digits: 3 });
    info.push(...gearInfo(g1, b, j).slice(0, 4).map((r) => ({ ...r, label: `Pinion ${r.label.toLowerCase()}`, symbol: r.symbol ? r.symbol + '1' : undefined })));
    info.push(...gearInfo(g2, b, j).slice(0, 4).map((r) => ({ ...r, label: `Gear ${r.label.toLowerCase()}`, symbol: r.symbol ? r.symbol + '2' : undefined })));
    const issues: Issue[] = [
      ...gearIssues(g1, { bore: num(p, 'bore1'), keyway: bool(p, 'keyway'), hubD: 0, hubL: 0, b, backlash: j, label: 'Pinion' }),
      ...gearIssues(g2, { bore: num(p, 'bore2'), keyway: bool(p, 'keyway'), hubD: 0, hubL: 0, b, backlash: j, label: 'Gear' }),
      ...pairIssues(pr.epsAlpha),
    ];
    if (k > 0.05) issues.push({ level: 'info', message: `Tip clearance is reduced by ${fmt(k * g1.mn, 3)} mm (tip shortening k·m not applied).` });
    return {
      info,
      issues,
      assumptions: [...BASE_ASSUMPTIONS, 'Gears are placed at the working centre distance a_w from the profile shifts; helical pairs use opposite hands.', 'Meshing animation keeps the exact phase: θ₂ = −(Z₁/Z₂)·θ₁ + phase.'],
    };
  },
  build(p) {
    const { g1, g2, pr } = gears(p);
    const b = num(p, 'b');
    const j = num(p, 'j');
    const kw = bool(p, 'keyway');
    const s1 = gearSolid({ g: g1, backlash: j, faceWidth: b, bore: num(p, 'bore1'), keyway: kw, hubD: 0, hubL: 0, hand: 1 });
    const s2 = gearSolid({ g: g2, backlash: j, faceWidth: b, bore: num(p, 'bore2'), keyway: kw, hubD: 0, hubL: 0, hand: -1 });
    const z1 = g1.z,
      z2 = g2.z;
    const dims: Dim[] = [
      { type: 'linear', from: [0, 0, b / 2], to: [pr.aw, 0, b / 2], offset: [0, -(g2.da / 2) - 6 - g1.mn * 2, 0], label: `a_w = ${fmt(pr.aw, 3)}` },
      { type: 'circle', center: [0, 0, b / 2 + 0.02], radius: g1.d / 2, label: `d₁ Ø${fmt(g1.d)}` },
      { type: 'circle', center: [pr.aw, 0, b / 2 + 0.02], radius: g2.d / 2, label: `d₂ Ø${fmt(g2.d)}` },
      { type: 'diameter', center: [0, 0, b / 2], radius: g1.da / 2, angle: (115 * Math.PI) / 180, label: `Ø${fmt(g1.da)} tip₁`, leader: 6 + g1.mn * 2 },
      { type: 'diameter', center: [pr.aw, 0, b / 2], radius: g2.da / 2, angle: (60 * Math.PI) / 180, label: `Ø${fmt(g2.da)} tip₂`, leader: 6 + g1.mn * 2 },
    ];
    return {
      parts: [
        ...s1.geometries.map((geometry) => ({ name: 'Pinion', geometry, material: 'steel' as const, motion: (a: number) => ({ spin: a }) })),
        ...s2.geometries.map((geometry) => ({ name: 'Gear', geometry, material: 'blue' as const, position: [pr.aw, 0, 0] as [number, number, number], motion: (a: number) => ({ spin: meshPhase(a, z1, z2, 0) }) })),
      ],
      dims,
    };
  },
};
