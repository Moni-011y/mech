/**
 * Shared engineering calculations for involute gearing (ISO 21771 / ISO 53 basic rack)
 * and small helpers used by every generator.
 */

export const DEG = Math.PI / 180;
export const deg = (d: number) => d * DEG;
export const toDeg = (r: number) => r / DEG;

/** Involute function inv(a) = tan(a) - a. */
export const inv = (a: number) => Math.tan(a) - a;

/** Inverse involute by Newton iteration. */
export function invInverse(v: number): number {
  let a = Math.cbrt(3 * v);
  for (let i = 0; i < 30; i++) {
    const f = Math.tan(a) - a - v;
    const df = Math.tan(a) ** 2;
    if (df === 0) break;
    const na = a - f / df;
    if (Math.abs(na - a) < 1e-12) return na;
    a = Math.max(1e-6, Math.min(na, 1.5));
  }
  return a;
}

export interface CylGearInput {
  /** Normal module m_n (mm). */
  mn: number;
  z: number;
  /** Normal pressure angle (deg). */
  alphaDeg: number;
  /** Helix angle (deg), 0 for spur. */
  betaDeg?: number;
  /** Profile shift coefficient x. */
  x?: number;
  /** Addendum coefficient h_a* (default 1). */
  haC?: number;
  /** Dedendum coefficient h_f* (default 1.25). */
  hfC?: number;
}

export interface CylGear {
  mn: number;
  mt: number;
  z: number;
  alphaN: number;
  alphaT: number;
  beta: number;
  x: number;
  /** Pitch (reference) diameter. */
  d: number;
  /** Base diameter. */
  db: number;
  /** Tip diameter. */
  da: number;
  /** Root diameter. */
  df: number;
  /** Addendum and dedendum (mm, including shift). */
  ha: number;
  hf: number;
  /** Transverse circular pitch, base pitch. */
  pt: number;
  pbt: number;
  /** Transverse tooth thickness at the reference circle (no backlash). */
  st: number;
}

export function cylGear(i: CylGearInput): CylGear {
  const x = i.x ?? 0;
  const haC = i.haC ?? 1;
  const hfC = i.hfC ?? 1.25;
  const beta = deg(i.betaDeg ?? 0);
  const alphaN = deg(i.alphaDeg);
  const mt = i.mn / Math.cos(beta);
  const alphaT = Math.atan(Math.tan(alphaN) / Math.cos(beta));
  const d = mt * i.z;
  const db = d * Math.cos(alphaT);
  const ha = i.mn * (haC + x);
  const hf = i.mn * (hfC - x);
  return {
    mn: i.mn,
    mt,
    z: i.z,
    alphaN,
    alphaT,
    beta,
    x,
    d,
    db,
    da: d + 2 * ha,
    df: d - 2 * hf,
    ha,
    hf,
    pt: Math.PI * mt,
    pbt: Math.PI * mt * Math.cos(alphaT),
    st: mt * (Math.PI / 2 + 2 * x * Math.tan(alphaN)),
  };
}

/** Transverse tooth thickness at radius r (mm, arc length). */
export function thicknessAtRadius(g: CylGear, r: number, backlash = 0): number {
  const rp = g.d / 2;
  const rb = g.db / 2;
  if (r <= rb) r = rb;
  const ar = Math.acos(rb / r);
  const s = g.st - backlash / 2;
  return 2 * r * (s / (2 * rp) + inv(g.alphaT) - inv(ar));
}

/** Minimum tooth count without undercut (generating rack, h_a* = 1). */
export function minTeethNoUndercut(g: Pick<CylGear, 'alphaT' | 'beta' | 'x'>, haC = 1): number {
  return (2 * (haC - g.x) * Math.cos(g.beta)) / Math.sin(g.alphaT) ** 2;
}

/** Minimum profile shift to avoid undercut. */
export function minShiftNoUndercut(z: number, alphaT: number, beta: number, haC = 1): number {
  return haC - (z * Math.sin(alphaT) ** 2) / (2 * Math.cos(beta));
}

export interface PairResult {
  /** Reference centre distance (mm). */
  a: number;
  /** Working centre distance (mm). */
  aw: number;
  /** Working transverse pressure angle (rad). */
  alphaW: number;
  /** Transverse contact ratio. */
  epsAlpha: number;
  /** Overlap (face) ratio. */
  epsBeta: number;
  ratio: number;
}

/** External cylindrical pair (same module, opposite hand for helical). */
export function externalPair(g1: CylGear, g2: CylGear, faceWidth: number): PairResult {
  const a = (g1.d + g2.d) / 2;
  const invAw = inv(g1.alphaT) + (2 * Math.tan(g1.alphaN) * (g1.x + g2.x)) / (g1.z + g2.z);
  const alphaW = invInverse(invAw);
  const aw = (a * Math.cos(g1.alphaT)) / Math.cos(alphaW);
  const ra1 = g1.da / 2,
    rb1 = g1.db / 2,
    ra2 = g2.da / 2,
    rb2 = g2.db / 2;
  const epsAlpha =
    (Math.sqrt(ra1 * ra1 - rb1 * rb1) + Math.sqrt(ra2 * ra2 - rb2 * rb2) - aw * Math.sin(alphaW)) / g1.pbt;
  const epsBeta = (faceWidth * Math.sin(g1.beta)) / (Math.PI * g1.mn);
  return { a, aw, alphaW, epsAlpha, epsBeta, ratio: g2.z / g1.z };
}

/** Internal pair (pinion g1 inside ring g2, both x = 0). */
export function internalPair(g1: CylGear, ringZ: number): { a: number; epsAlpha: number } {
  const rp2 = (g1.mt * ringZ) / 2;
  const rb2 = rp2 * Math.cos(g1.alphaT);
  const ra2 = rp2 - g1.mn; // ring tip (inner) radius
  const a = (g1.mt * (ringZ - g1.z)) / 2;
  const ra1 = g1.da / 2,
    rb1 = g1.db / 2;
  const epsAlpha =
    (Math.sqrt(ra1 * ra1 - rb1 * rb1) - Math.sqrt(Math.max(ra2 * ra2 - rb2 * rb2, 0)) + a * Math.sin(g1.alphaT)) /
    g1.pbt;
  return { a, epsAlpha };
}

/**
 * Rotation of gear 2 so that it meshes with gear 1.
 * Both gears have tooth 0 centred on their local +X axis when unrotated.
 * @param theta1 rotation of gear 1 (rad)
 * @param phi direction (rad) from gear 1 centre to gear 2 centre
 */
export function meshPhase(theta1: number, z1: number, z2: number, phi: number): number {
  return phi + Math.PI - ((2 * Math.PI) / z2) * (0.5 - ((phi - theta1) * z1) / (2 * Math.PI));
}

/**
 * Rotation of a ring gear (tooth SPACE centred on local +X when unrotated) so that it
 * meshes with a pinion at direction phi with rotation thetaP.
 */
export function ringPhase(thetaP: number, zp: number, zr: number, phi: number): number {
  return phi - ((phi - thetaP) * zp) / zr;
}

/** DIN 6885-1 parallel key: hub keyway width b and depth t2 for a bore d. */
export function keywayFor(d: number): { b: number; t2: number } | null {
  const table: [number, number, number][] = [
    [8, 2, 1.0],
    [10, 3, 1.4],
    [12, 4, 1.8],
    [17, 5, 2.3],
    [22, 6, 2.8],
    [30, 8, 3.3],
    [38, 10, 3.3],
    [44, 12, 3.3],
    [50, 14, 3.8],
    [58, 16, 4.3],
    [65, 18, 4.4],
    [75, 20, 4.9],
    [85, 22, 5.4],
    [95, 25, 5.4],
    [110, 28, 6.4],
    [130, 32, 7.4],
  ];
  if (d < 6) return null;
  for (const [max, b, t2] of table) if (d <= max) return { b, t2 };
  return { b: 36, t2: 8.4 };
}

export const STEEL_DENSITY = 7.85e-6; // kg/mm^3

export function fmt(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return '—';
  return v.toFixed(digits);
}
