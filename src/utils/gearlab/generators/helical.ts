import { cylGear } from '../calc';
import { P, gearDims, gearInfo, gearIssues, gearSolid, keywayParam } from '../gearparts';
import { bool, num, str, type ModelDef, type Params, type ParamDef } from '../types';
import { BASE_ASSUMPTIONS } from './spur';

const handParam: ParamDef = {
  kind: 'select',
  key: 'hand',
  label: 'Helix hand',
  options: [
    { value: 'R', label: 'Right hand' },
    { value: 'L', label: 'Left hand' },
  ],
  default: 'R',
  group: 'Tooth geometry',
};

const gear = (p: Params) =>
  cylGear({ mn: num(p, 'm'), z: Math.round(num(p, 'z')), alphaDeg: num(p, 'alpha'), x: num(p, 'x'), betaDeg: num(p, 'beta') });

const HELICAL_ASSUMPTIONS = [
  ...BASE_ASSUMPTIONS,
  'Module and pressure angle are NORMAL values (m_n, α_n); the transverse section is an exact involute of m_t = m_n/cos β.',
  'Teeth are a true helicoid: the transverse section is rotated by z·tan β / r along the face.',
];

export const helical: ModelDef = {
  id: 'helical',
  name: 'Helical gear',
  category: 'Gears',
  description: 'Involute helical gear (normal module), right or left hand.',
  animated: true,
  params: [P.module(2), P.teeth('z', 'Number of teeth', 24), P.helix(20), handParam, P.pressureAngle(), P.shift(), P.backlash(), P.faceWidth(24), P.bore(12), keywayParam, P.hubD(30), P.hubL(10)],
  calc(p) {
    const g = gear(p);
    const b = num(p, 'b');
    return {
      info: gearInfo(g, b, num(p, 'j')),
      issues: gearIssues(g, { bore: num(p, 'bore'), keyway: bool(p, 'keyway'), hubD: num(p, 'hubD'), hubL: num(p, 'hubL'), b, backlash: num(p, 'j') }),
      assumptions: HELICAL_ASSUMPTIONS,
    };
  },
  build(p) {
    const g = gear(p);
    const b = num(p, 'b');
    const s = gearSolid({ g, backlash: num(p, 'j'), faceWidth: b, bore: num(p, 'bore'), keyway: bool(p, 'keyway'), hubD: num(p, 'hubD'), hubL: num(p, 'hubL'), hand: str(p, 'hand') === 'L' ? -1 : 1 });
    return {
      parts: s.geometries.map((geometry, i) => ({ name: i === 0 ? 'Helical gear' : 'Hub', geometry, motion: (a: number) => ({ spin: a }) })),
      dims: gearDims(g, { b, bore: num(p, 'bore'), hubD: num(p, 'hubD'), hubL: num(p, 'hubL'), raUsed: s.outline.raUsed }),
    };
  },
};

export const herringbone: ModelDef = {
  id: 'herringbone',
  name: 'Double helical / Herringbone',
  category: 'Gears',
  description: 'Two opposite-hand helical halves; optional central relief groove (double helical).',
  animated: true,
  params: [
    P.module(2),
    P.teeth('z', 'Number of teeth', 30),
    P.helix(30),
    P.pressureAngle(),
    P.shift(),
    P.backlash(),
    P.faceWidth(36),
    { kind: 'number', key: 'gap', label: 'Centre groove width (0 = herringbone)', symbol: 'g', unit: 'mm', min: 0, max: 60, step: 0.5, default: 0, group: 'Body' },
    P.bore(14),
    keywayParam,
    P.hubD(34),
    P.hubL(0),
  ],
  calc(p) {
    const g = gear(p);
    const b = num(p, 'b');
    const gap = num(p, 'gap');
    const issues = gearIssues(g, { bore: num(p, 'bore'), keyway: bool(p, 'keyway'), hubD: num(p, 'hubD'), hubL: num(p, 'hubL'), b, backlash: num(p, 'j') });
    if (gap > b * 0.6) issues.push({ level: 'warning', message: 'Groove wider than 60 % of the face — clamped.', param: 'gap' });
    const info = gearInfo(g, (b - gap) / 2, num(p, 'j'));
    info.push({ label: 'Width of each helix', symbol: 'b_h', value: (b - Math.min(gap, b * 0.6)) / 2, unit: 'mm', formula: 'b_h = (b − g)/2' });
    info.push({ label: 'Net axial thrust', value: '0 (balanced)', formula: 'F_a1 = −F_a2' });
    return {
      info,
      issues,
      assumptions: [...HELICAL_ASSUMPTIONS, 'Both halves share the same transverse section at their inner edges (apex aligned, no stagger).'],
    };
  },
  build(p) {
    const g = gear(p);
    const b = num(p, 'b');
    const s = gearSolid({ g, backlash: num(p, 'j'), faceWidth: b, bore: num(p, 'bore'), keyway: bool(p, 'keyway'), hubD: num(p, 'hubD'), hubL: num(p, 'hubL'), herringbone: true, gap: num(p, 'gap') });
    return {
      parts: s.geometries.map((geometry, i) => ({ name: `Herringbone ${i + 1}`, geometry, motion: (a: number) => ({ spin: a }) })),
      dims: gearDims(g, { b, bore: num(p, 'bore'), hubD: num(p, 'hubD'), hubL: num(p, 'hubL'), raUsed: s.outline.raUsed }),
    };
  },
};
