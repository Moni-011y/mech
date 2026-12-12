import { cylGear } from '../calc';
import { P, gearDims, gearInfo, gearIssues, gearSolid, keywayParam } from '../gearparts';
import { bool, num, type ModelDef, type Params } from '../types';

export const BASE_ASSUMPTIONS = [
  'ISO 53 basic rack profile: addendum h_a* = 1.0, dedendum h_f* = 1.25, root fillet ρ_f ≈ 0.38·m.',
  'Exact involute flanks from the base circle; below the base circle the flank is drawn radial (generation undercut is flagged, not simulated).',
  'Backlash is applied by thinning the tooth by j/2 at the pitch circle.',
  'All dimensions in millimetres.',
];

const gearFrom = (p: Params, betaDeg = 0) =>
  cylGear({ mn: num(p, 'm'), z: Math.round(num(p, 'z')), alphaDeg: num(p, 'alpha'), x: num(p, 'x'), betaDeg });

export const spur: ModelDef = {
  id: 'spur',
  name: 'Spur gear',
  category: 'Gears',
  description: 'Straight-tooth involute gear with bore, keyway and hub.',
  animated: true,
  params: [P.module(2), P.teeth('z', 'Number of teeth', 24), P.pressureAngle(), P.shift(), P.backlash(), P.faceWidth(20), P.bore(12), keywayParam, P.hubD(30), P.hubL(12)],
  calc(p) {
    const g = gearFrom(p);
    const b = num(p, 'b');
    return {
      info: gearInfo(g, b, num(p, 'j')),
      issues: gearIssues(g, { bore: num(p, 'bore'), keyway: bool(p, 'keyway'), hubD: num(p, 'hubD'), hubL: num(p, 'hubL'), b, backlash: num(p, 'j') }),
      assumptions: BASE_ASSUMPTIONS,
    };
  },
  build(p) {
    const g = gearFrom(p);
    const b = num(p, 'b');
    const s = gearSolid({ g, backlash: num(p, 'j'), faceWidth: b, bore: num(p, 'bore'), keyway: bool(p, 'keyway'), hubD: num(p, 'hubD'), hubL: num(p, 'hubL') });
    return {
      parts: s.geometries.map((geometry, i) => ({ name: i === 0 ? 'Spur gear' : 'Hub', geometry, motion: (a: number) => ({ spin: a }) })),
      dims: gearDims(g, { b, bore: num(p, 'bore'), hubD: num(p, 'hubD'), hubL: num(p, 'hubL'), raUsed: s.outline.raUsed }),
    };
  },
};

export { gearFrom };
