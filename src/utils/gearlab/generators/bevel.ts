import * as THREE from 'three';
import { fmt, meshPhase, deg, toDeg, keywayFor } from '../calc';
import { P, boreFor, keywayParam } from '../gearparts';
import { circle, involuteOutline } from '../profile';
import { prism, range, sweep, quatFromBasis, type SweepContour } from '../build';
import { bool, num, type Dim, type InfoRow, type Issue, type ModelDef, type Params, type Part } from '../types';

interface BevelGeom {
  z: number;
  delta: number;
  d: number;
  da: number;
  df: number;
  R: number;
  H: number;
  zv: number;
}

const bevelGeom = (m: number, z: number, zMate: number): BevelGeom => {
  const delta = Math.atan2(z, zMate); // shaft angle 90°
  const d = m * z;
  const R = d / (2 * Math.sin(delta));
  return {
    z,
    delta,
    d,
    da: d + 2 * m * Math.cos(delta),
    df: d - 2.5 * m * Math.cos(delta),
    R,
    H: d / 2 / Math.tan(delta),
    zv: z / Math.cos(delta),
  };
};

/** Straight bevel gear solid: large end at z = 0, apex at z = H. Teeth scale linearly towards the apex. */
function bevelSolid(o: { m: number; geo: BevelGeom; alphaDeg: number; b: number; backlash: number; bore: number; keyway: boolean; hubD: number; hubL: number }) {
  const { m, geo, b } = o;
  const r = geo.d / 2;
  const outline = involuteOutline({
    z: geo.z,
    r,
    rb: r * Math.cos(deg(o.alphaDeg)),
    ra: geo.da / 2,
    rf: geo.df / 2,
    s: (Math.PI * m) / 2 - o.backlash / 2,
    fillet: 0.3 * m * Math.cos(geo.delta),
    samples: 8,
  });
  const sEnd = 1 - b / geo.R;
  const bore = boreFor(o.bore, o.keyway);
  const toApex = (x: number, y: number, s: number): [number, number, number] => [x * s, y * s, geo.H * (1 - s)];
  const contours: SweepContour[] = [{ pts: outline.pts, xf: toApex }];
  if (bore) contours.push({ pts: bore, xf: (x, y, s) => [x, y, geo.H * (1 - s)] });
  const geometries: THREE.BufferGeometry[] = [sweep(contours, range(1, sEnd, 6), toApex)];
  if (o.hubL > 0 && o.hubD > o.bore) {
    const cs = [circle(o.hubD / 2, 96)];
    if (bore) cs.push(bore);
    geometries.push(prism(cs, -o.hubL, 0));
  }
  return { geometries, sEnd };
}

const read = (p: Params) => {
  const m = num(p, 'm');
  const z1 = Math.round(num(p, 'z'));
  const z2 = Math.round(num(p, 'z2'));
  return { m, z1, z2, g1: bevelGeom(m, z1, z2), g2: bevelGeom(m, z2, z1) };
};

export const bevel: ModelDef = {
  id: 'bevel',
  name: 'Bevel gear',
  category: 'Gears',
  description: 'Straight bevel gear (90° shaft angle) with optional meshing mate.',
  animated: true,
  params: [
    P.module(3),
    P.teeth('z', 'Number of teeth', 20, 8, 120, 'Z₁'),
    P.teeth('z2', 'Mating gear teeth', 30, 8, 120, 'Z₂'),
    P.pressureAngle(),
    P.backlash(),
    { ...P.faceWidth(16), help: 'Measured along the pitch cone; keep b ≤ R/3.' },
    P.bore(14),
    keywayParam,
    P.hubD(36),
    P.hubL(12),
    { kind: 'bool', key: 'mate', label: 'Show mating gear', default: true, group: 'Mating gear' },
  ],
  calc(p) {
    const { m, z1, z2, g1, g2 } = read(p);
    const b = num(p, 'b');
    const info: InfoRow[] = [
      { label: 'Shaft angle', symbol: 'Σ', value: 90, unit: '°', formula: 'Σ = δ₁ + δ₂', digits: 0 },
      { label: 'Pitch cone angle', symbol: 'δ₁', value: toDeg(g1.delta), unit: '°', formula: 'tan δ₁ = Z₁/Z₂', digits: 3 },
      { label: 'Mate pitch cone angle', symbol: 'δ₂', value: toDeg(g2.delta), unit: '°', formula: 'δ₂ = 90° − δ₁', digits: 3 },
      { label: 'Pitch diameter (large end)', symbol: 'd', value: g1.d, unit: 'mm', formula: 'd = m·Z₁' },
      { label: 'Tip diameter', symbol: 'd_a', value: g1.da, unit: 'mm', formula: 'd_a = d + 2m·cos δ₁' },
      { label: 'Root diameter', symbol: 'd_f', value: g1.df, unit: 'mm', formula: 'd_f = d − 2.5m·cos δ₁' },
      { label: 'Outer cone distance', symbol: 'R', value: g1.R, unit: 'mm', formula: 'R = d / (2 sin δ₁)' },
      { label: 'Face width ratio', symbol: 'b/R', value: b / g1.R, formula: 'recommended ≤ 1/3', digits: 3 },
      { label: 'Addendum angle', symbol: 'θ_a', value: toDeg(Math.atan(m / g1.R)), unit: '°', formula: 'tan θ_a = m / R', digits: 3 },
      { label: 'Dedendum angle', symbol: 'θ_f', value: toDeg(Math.atan((1.25 * m) / g1.R)), unit: '°', formula: 'tan θ_f = 1.25m / R', digits: 3 },
      { label: 'Virtual (Tredgold) teeth', symbol: 'Z_v', value: g1.zv, formula: 'Z_v = Z / cos δ', digits: 2 },
      { label: 'Apex height above large end', symbol: 'H', value: g1.H, unit: 'mm', formula: 'H = (d/2) / tan δ₁' },
      { label: 'Ratio', symbol: 'i', value: z2 / z1, formula: 'i = Z₂/Z₁', digits: 3 },
    ];
    const issues: Issue[] = [];
    if (b > g1.R / 3) issues.push({ level: 'warning', message: `Face width ${fmt(b, 1)} mm exceeds R/3 = ${fmt(g1.R / 3)} mm.`, param: 'b' });
    if (b >= g1.R * 0.7) issues.push({ level: 'error', message: 'Face width too large: teeth would reach the cone apex.', param: 'b' });
    const zmin = (2 / Math.sin(deg(num(p, 'alpha'))) ** 2);
    if (g1.zv < zmin) issues.push({ level: 'warning', message: `Undercut risk: virtual teeth Z_v = ${fmt(g1.zv, 1)} < ${fmt(zmin, 1)}.`, param: 'z' });
    const bore = num(p, 'bore');
    const key = bool(p, 'keyway') ? keywayFor(bore) : null;
    const rSmall = (g1.df / 2) * (1 - b / g1.R);
    if (bore > 0 && bore / 2 + (key ? key.t2 : 0) >= rSmall - 0.5 * m)
      issues.push({ level: 'error', message: `Bore (+keyway) breaks through the tooth root at the small end (root Ø${fmt(2 * rSmall)}).`, param: 'bore' });
    if (num(p, 'hubL') > 0 && num(p, 'hubD') <= bore + 1) issues.push({ level: 'error', message: 'Hub diameter must exceed the bore.', param: 'hubD' });
    if (num(p, 'hubD') > g1.df) issues.push({ level: 'warning', message: 'Hub larger than the root diameter.', param: 'hubD' });
    return {
      info,
      issues,
      assumptions: [
        'Straight bevel, shaft angle Σ = 90°, module m at the large (heel) end.',
        'Tooth section at the large end uses an involute of Z teeth in the transverse plane; every point is scaled linearly towards the cone apex (tip, pitch and root cones meet at the apex).',
        'Addendum/dedendum measured along the back cone: radial values m·cos δ and 1.25m·cos δ.',
        'Mating gear is shown without hub; bore and back face are planar.',
      ],
    };
  },
  build(p) {
    const { m, z1, z2, g1, g2 } = read(p);
    const b = num(p, 'b');
    const j = num(p, 'j');
    const s1 = bevelSolid({ m, geo: g1, alphaDeg: num(p, 'alpha'), b, backlash: j, bore: num(p, 'bore'), keyway: bool(p, 'keyway'), hubD: num(p, 'hubD'), hubL: num(p, 'hubL') });
    const parts: Part[] = s1.geometries.map((geometry) => ({ name: 'Bevel gear', geometry, material: 'steel' as const, motion: (t: number) => ({ spin: t }) }));
    if (bool(p, 'mate')) {
      const mateBore = Math.min(num(p, 'bore'), g2.df * (1 - b / g2.R) * 0.6);
      const s2 = bevelSolid({ m, geo: g2, alphaDeg: num(p, 'alpha'), b, backlash: j, bore: mateBore, keyway: false, hubD: 0, hubL: 0 });
      // Mate frame: local z -> global -X, local x -> global +Z, origin at (H2, 0, H1).
      const q = quatFromBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0));
      for (const geometry of s2.geometries)
        parts.push({ name: 'Mating bevel', geometry, material: 'blue', position: [g2.H, 0, g1.H], quaternion: q, motion: (t) => ({ spin: meshPhase(t, z1, z2, 0) }) });
    }
    const dims: Dim[] = [
      { type: 'diameter', center: [0, 0, 0], radius: g1.da / 2, angle: deg(-120), label: `Ø${fmt(g1.da)} tip`, leader: 10 },
      { type: 'circle', center: [0, 0, 0.02], radius: g1.d / 2, label: `d = Ø${fmt(g1.d)}` },
      { type: 'linear', from: [-g1.d / 2, 0, 0], to: [0, 0, g1.H], offset: [-8, 0, 0], label: `R = ${fmt(g1.R)}` },
      { type: 'linear', from: [0, -g1.da / 2, 0], to: [0, -g1.da / 2, g1.H], offset: [0, -10, 0], label: `H = ${fmt(g1.H)}` },
    ];
    if (num(p, 'hubL') > 0) dims.push({ type: 'linear', from: [num(p, 'hubD') / 2, 0, -num(p, 'hubL')], to: [num(p, 'hubD') / 2, 0, 0], offset: [g1.da / 2 - num(p, 'hubD') / 2 + 8, 0, 0], label: `L_H = ${fmt(num(p, 'hubL'), 1)}` });
    return { parts, dims };
  },
};
