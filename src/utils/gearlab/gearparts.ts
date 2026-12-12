/**
 * Shared gear-solid construction and shared parameter/validation blocks used by the gear generators.
 */
import type * as THREE from 'three';
import type { CylGear } from './calc';
import { keywayFor, minTeethNoUndercut, minShiftNoUndercut, thicknessAtRadius, fmt, toDeg } from './calc';
import { boreContour, circle, involuteOutline, type InvoluteOutline } from './profile';
import { prism, range, sweep, type SweepContour } from './build';
import type { Dim, InfoRow, Issue, NumberParam, ParamDef, V2 } from './types';

export function outlineFor(g: CylGear, backlash: number, samples = 10): InvoluteOutline {
  return involuteOutline({
    z: g.z,
    r: g.d / 2,
    rb: g.db / 2,
    ra: g.da / 2,
    rf: g.df / 2,
    s: g.st - backlash / 2,
    fillet: 0.38 * g.mn,
    samples: g.z > 80 ? 7 : samples,
  });
}

export interface GearSolidOpts {
  g: CylGear;
  backlash: number;
  faceWidth: number;
  bore: number;
  keyway: boolean;
  hubD: number;
  hubL: number;
  /** +1 right hand, -1 left hand (helical only). */
  hand?: number;
  herringbone?: boolean;
  /** Central groove width for double-helical gears. */
  gap?: number;
}

export interface GearSolid {
  geometries: THREE.BufferGeometry[];
  outline: InvoluteOutline;
}

/** Twist rate (rad per mm of axial travel) for a helical gear. */
export const twistRate = (g: CylGear, hand = 1) => (hand * Math.tan(g.beta)) / (g.d / 2);

export function boreFor(bore: number, keyway: boolean): V2[] | null {
  if (bore <= 0) return null;
  return boreContour(bore, keyway ? keywayFor(bore) : null, 64);
}

/** Gear body centred on z = 0 (face from -b/2 to +b/2) plus an optional hub on +Z. */
export function gearSolid(o: GearSolidOpts): GearSolid {
  const { g, faceWidth: b } = o;
  const outline = outlineFor(g, o.backlash);
  const bore = boreFor(o.bore, o.keyway);
  const k = twistRate(g, o.hand ?? 1);
  const geometries: THREE.BufferGeometry[] = [];

  const rotXf = (angle: (z: number) => number) => (x: number, y: number, z: number): [number, number, number] => {
    const a = angle(z);
    const c = Math.cos(a),
      s = Math.sin(a);
    return [x * c - y * s, x * s + y * c, z];
  };
  const still = (x: number, y: number, z: number): [number, number, number] => [x, y, z];
  const slicesFor = (len: number) => {
    if (g.beta === 0) return 1;
    const tw = Math.abs(len * k);
    return Math.min(80, Math.max(2, Math.ceil((tw / ((2 * Math.PI) / g.z)) * 8)));
  };

  const contours = (angle: (z: number) => number): SweepContour[] => {
    const c: SweepContour[] = [{ pts: outline.pts, xf: rotXf(angle) }];
    if (bore) c.push({ pts: bore, xf: still });
    return c;
  };

  if (o.herringbone) {
    const gap = Math.max(0, Math.min(o.gap ?? 0, b * 0.6));
    const h = gap / 2;
    const half = b / 2 - h;
    const n = slicesFor(half);
    // Same section at both inner edges, mirrored helix on each half.
    geometries.push(sweep(contours((z) => k * (-z - h)), range(-b / 2, -h, n), still));
    geometries.push(sweep(contours((z) => k * (z - h)), range(h, b / 2, n), still));
    if (gap > 0) {
      const rg = g.df / 2 - 0.25 * g.mn;
      const cs = [circle(rg, 96)];
      if (bore) cs.push(bore);
      geometries.push(prism(cs, -h, h));
    }
  } else {
    geometries.push(sweep(contours((z) => k * z), range(-b / 2, b / 2, slicesFor(b)), still));
  }

  if (o.hubL > 0 && o.hubD > o.bore) {
    const cs = [circle(o.hubD / 2, 96)];
    if (bore) cs.push(bore);
    geometries.push(prism(cs, b / 2, b / 2 + o.hubL));
  }
  return { geometries, outline };
}

/* ---------- Shared parameter blocks ---------- */

export const P = {
  module: (def = 2): NumberParam => ({
    kind: 'number',
    key: 'm',
    label: 'Module',
    symbol: 'm',
    unit: 'mm',
    min: 0.5,
    max: 10,
    step: 0.25,
    default: def,
    group: 'Tooth geometry',
    help: 'Normal module (ISO 54 preferred: 1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10).',
  }),
  teeth: (key = 'z', label = 'Number of teeth', def = 24, min = 6, max = 200, symbol = 'Z'): NumberParam => ({
    kind: 'number',
    key,
    label,
    symbol,
    min,
    max,
    step: 1,
    default: def,
    group: 'Tooth geometry',
  }),
  pressureAngle: (): NumberParam => ({
    kind: 'number',
    key: 'alpha',
    label: 'Pressure angle',
    symbol: 'α',
    unit: '°',
    min: 14.5,
    max: 30,
    step: 0.5,
    default: 20,
    group: 'Tooth geometry',
  }),
  faceWidth: (def = 20): NumberParam => ({
    kind: 'number',
    key: 'b',
    label: 'Face width',
    symbol: 'b',
    unit: 'mm',
    min: 1,
    max: 200,
    step: 1,
    default: def,
    group: 'Body',
  }),
  bore: (def = 12, key = 'bore', label = 'Bore diameter'): NumberParam => ({
    kind: 'number',
    key,
    label,
    symbol: 'd_B',
    unit: 'mm',
    min: 0,
    max: 300,
    step: 0.5,
    default: def,
    group: 'Body',
  }),
  hubD: (def = 30): NumberParam => ({
    kind: 'number',
    key: 'hubD',
    label: 'Hub diameter',
    symbol: 'd_H',
    unit: 'mm',
    min: 0,
    max: 400,
    step: 0.5,
    default: def,
    group: 'Body',
  }),
  hubL: (def = 12): NumberParam => ({
    kind: 'number',
    key: 'hubL',
    label: 'Hub length',
    symbol: 'L_H',
    unit: 'mm',
    min: 0,
    max: 150,
    step: 0.5,
    default: def,
    group: 'Body',
  }),
  backlash: (): NumberParam => ({
    kind: 'number',
    key: 'j',
    label: 'Backlash (circumferential)',
    symbol: 'j_t',
    unit: 'mm',
    min: 0,
    max: 1,
    step: 0.01,
    default: 0.05,
    group: 'Tooth geometry',
    help: 'Total circumferential backlash of the mesh; each gear is thinned by j/2 at the pitch circle.',
  }),
  shift: (key = 'x', label = 'Profile shift coefficient', symbol = 'x'): NumberParam => ({
    kind: 'number',
    key,
    label,
    symbol,
    min: -0.8,
    max: 1.2,
    step: 0.05,
    default: 0,
    group: 'Tooth geometry',
  }),
  helix: (def = 20): NumberParam => ({
    kind: 'number',
    key: 'beta',
    label: 'Helix angle',
    symbol: 'β',
    unit: '°',
    min: 1,
    max: 45,
    step: 0.5,
    default: def,
    group: 'Tooth geometry',
  }),
} satisfies Record<string, (...a: never[]) => ParamDef>;

export const keywayParam: ParamDef = {
  kind: 'bool',
  key: 'keyway',
  label: 'Keyway in bore (DIN 6885)',
  default: true,
  group: 'Body',
};

/* ---------- Shared info and validation ---------- */

export function gearInfo(g: CylGear, b: number, backlash: number): InfoRow[] {
  const helical = g.beta !== 0;
  const rows: InfoRow[] = [
    { label: 'Pitch diameter', symbol: 'd', value: g.d, unit: 'mm', formula: helical ? 'd = m·Z / cos β' : 'd = m·Z' },
    { label: 'Tip diameter', symbol: 'd_a', value: g.da, unit: 'mm', formula: 'd_a = d + 2m(1 + x)' },
    { label: 'Root diameter', symbol: 'd_f', value: g.df, unit: 'mm', formula: 'd_f = d − 2m(1.25 − x)' },
    { label: 'Base diameter', symbol: 'd_b', value: g.db, unit: 'mm', formula: 'd_b = d·cos α_t' },
    { label: 'Addendum', symbol: 'h_a', value: g.ha, unit: 'mm', formula: 'h_a = m(1 + x)' },
    { label: 'Dedendum', symbol: 'h_f', value: g.hf, unit: 'mm', formula: 'h_f = m(1.25 − x)' },
    { label: 'Whole depth', symbol: 'h', value: g.ha + g.hf, unit: 'mm', formula: 'h = h_a + h_f' },
    { label: 'Circular pitch', symbol: 'p_t', value: g.pt, unit: 'mm', formula: 'p = π·m_t', digits: 3 },
    { label: 'Base pitch', symbol: 'p_bt', value: g.pbt, unit: 'mm', formula: 'p_b = p·cos α_t', digits: 3 },
    {
      label: 'Tooth thickness @ d',
      symbol: 's_t',
      value: g.st - backlash / 2,
      unit: 'mm',
      formula: 's = m_t(π/2 + 2x·tan α) − j/2',
      digits: 3,
    },
    {
      label: 'Tip land thickness',
      symbol: 's_a',
      value: Math.max(0, thicknessAtRadius(g, g.da / 2, backlash)),
      unit: 'mm',
      formula: 's_a = d_a(s/d + inv α_t − inv α_a)',
      digits: 3,
    },
  ];
  if (helical) {
    rows.push(
      { label: 'Transverse module', symbol: 'm_t', value: g.mt, unit: 'mm', formula: 'm_t = m_n / cos β', digits: 3 },
      { label: 'Transverse pressure angle', symbol: 'α_t', value: toDeg(g.alphaT), unit: '°', formula: 'tan α_t = tan α_n / cos β', digits: 3 },
      { label: 'Lead', symbol: 'p_z', value: (Math.PI * g.d) / Math.tan(g.beta), unit: 'mm', formula: 'p_z = π·d / tan β', digits: 1 },
      { label: 'Overlap ratio (single gear)', symbol: 'ε_β', value: (b * Math.sin(g.beta)) / (Math.PI * g.mn), formula: 'ε_β = b·sin β / (π·m_n)', digits: 3 },
    );
  }
  return rows;
}

export function gearIssues(g: CylGear, opts: { bore: number; keyway: boolean; hubD: number; hubL: number; b: number; backlash: number; label?: string }): Issue[] {
  const L = opts.label ? `${opts.label}: ` : '';
  const out: Issue[] = [];
  const zmin = minTeethNoUndercut(g);
  if (g.z < zmin - 1e-9) {
    const xmin = minShiftNoUndercut(g.z, g.alphaT, g.beta);
    out.push({
      level: 'warning',
      message: `${L}Undercut: Z = ${g.z} is below Z_min ≈ ${fmt(zmin, 1)} for x = ${fmt(g.x, 2)}. Use profile shift x ≥ ${fmt(xmin, 2)} (undercut is not modelled; flank is drawn radial below the base circle).`,
      param: 'x',
    });
  }
  const sa = thicknessAtRadius(g, g.da / 2, opts.backlash);
  if (sa <= 0) out.push({ level: 'warning', message: `${L}Pointed tooth: tip thickness ≤ 0, tip is trimmed. Reduce profile shift or increase Z.`, param: 'x' });
  else if (sa < 0.25 * g.mn) out.push({ level: 'warning', message: `${L}Thin tip land s_a = ${fmt(sa, 3)} mm < 0.25·m.`, param: 'x' });
  if (g.df <= 0) out.push({ level: 'error', message: `${L}Root diameter is ≤ 0 — increase Z or profile shift.`, param: 'z' });
  const key = opts.keyway && opts.bore > 0 ? keywayFor(opts.bore) : null;
  const boreTop = opts.bore / 2 + (key ? key.t2 : 0);
  if (opts.bore > 0 && opts.bore >= g.df) {
    out.push({ level: 'error', message: `${L}Bore Ø${fmt(opts.bore, 1)} is not smaller than root diameter Ø${fmt(g.df, 2)}.`, param: 'bore' });
  } else if (opts.bore > 0) {
    const rim = g.df / 2 - boreTop;
    if (rim <= 0) out.push({ level: 'error', message: `${L}Keyway breaks through the tooth root (rim ${fmt(rim, 2)} mm).`, param: 'bore' });
    else if (rim < 1.2 * g.mn)
      out.push({ level: 'warning', message: `${L}Thin rim: ${fmt(rim, 2)} mm under the teeth (recommended ≥ 1.2·m = ${fmt(1.2 * g.mn, 2)} mm).`, param: 'bore' });
  }
  if (opts.hubL > 0 && opts.hubD > 0) {
    if (opts.hubD <= opts.bore + (key ? 2 * key.t2 : 0) + 1)
      out.push({ level: 'error', message: `${L}Hub diameter must exceed the bore (+ keyway) — hub wall would vanish.`, param: 'hubD' });
    else if (opts.hubD > g.df) out.push({ level: 'warning', message: `${L}Hub Ø${fmt(opts.hubD, 1)} is larger than the root diameter; it may clash with a mating gear.`, param: 'hubD' });
  }
  if (opts.b > 20 * g.mn) out.push({ level: 'info', message: `${L}Face width b > 20·m — load distribution along the face becomes uneven.` });
  return out;
}

export function gearDims(g: CylGear, opts: { b: number; bore: number; hubD: number; hubL: number; raUsed?: number }): Dim[] {
  const z = opts.b / 2;
  const ra = opts.raUsed ?? g.da / 2;
  const d: Dim[] = [
    { type: 'diameter', center: [0, 0, z], radius: ra, angle: deg2(20), label: `Ø${fmt(2 * ra)} tip`, leader: g.mn * 4 },
    { type: 'circle', center: [0, 0, z + 0.02], radius: g.d / 2, label: `d = Ø${fmt(g.d)}` },
    { type: 'diameter', center: [0, 0, z], radius: g.df / 2, angle: deg2(-35), label: `Ø${fmt(g.df)} root`, leader: g.mn * 4 + ra - g.df / 2 },
    {
      type: 'linear',
      from: [ra, 0, -opts.b / 2],
      to: [ra, 0, opts.b / 2],
      offset: [g.mn * 3 + 4, 0, 0],
      label: `b = ${fmt(opts.b, 1)}`,
    },
  ];
  d.push({ type: 'circle', center: [0, 0, z + 0.02], radius: g.db / 2, label: `d_b = Ø${fmt(g.db)}` });
  if (opts.bore > 0) d.push({ type: 'diameter', center: [0, 0, z], radius: opts.bore / 2, angle: deg2(200), label: `Ø${fmt(opts.bore, 1)} bore`, leader: ra - opts.bore / 2 + g.mn * 4 });
  if (opts.hubL > 0 && opts.hubD > opts.bore) {
    d.push({
      type: 'linear',
      from: [-opts.hubD / 2, 0, opts.b / 2],
      to: [-opts.hubD / 2, 0, opts.b / 2 + opts.hubL],
      offset: [-(ra - opts.hubD / 2) - g.mn * 3 - 4, 0, 0],
      label: `L_H = ${fmt(opts.hubL, 1)}`,
    });
  }
  return d;
}

const deg2 = (d: number) => (d * Math.PI) / 180;
