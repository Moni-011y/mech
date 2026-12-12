/**
 * 2D outlines (XY plane, mm): involute gear profiles, rack, circles, bores with keyway.
 * All closed contours are returned without repeating the first point.
 */
import type { V2 } from './types';
import { inv } from './calc';

const polar = (r: number, a: number): V2 => [r * Math.cos(a), r * Math.sin(a)];

export interface InvoluteOutlineInput {
  z: number;
  /** Reference (pitch) radius. */
  r: number;
  /** Base radius. */
  rb: number;
  /** Tip radius. */
  ra: number;
  /** Root radius. */
  rf: number;
  /** Transverse tooth thickness at the reference circle (arc, mm), backlash already removed. */
  s: number;
  /** Root fillet radius (mm). */
  fillet?: number;
  /** Involute samples per flank. */
  samples?: number;
}

export interface InvoluteOutline {
  pts: V2[];
  /** Tip radius actually used (smaller than requested if the tooth became pointed). */
  raUsed: number;
  pointed: boolean;
}

/**
 * External involute gear outline, tooth 0 centred on +X, counter-clockwise.
 * Below the base circle the flank continues radially (undercut is not simulated).
 */
export function involuteOutline(o: InvoluteOutlineInput): InvoluteOutline {
  const { z, r, rb, rf } = o;
  const n = o.samples ?? 10;
  const pitchAng = (2 * Math.PI) / z;
  const alphaP = Math.acos(Math.min(1, rb / r));
  const psiP = o.s / (2 * r);
  const half = (rho: number) => {
    if (rho <= rb) return psiP + inv(alphaP);
    const a = Math.acos(rb / rho);
    return psiP + inv(alphaP) - inv(a);
  };

  // Clamp a pointed tip: keep at least a tiny land.
  const minPsi = Math.min(0.012, pitchAng * 0.02);
  let ra = o.ra;
  let pointed = false;
  if (half(ra) < minPsi) {
    pointed = true;
    let lo = Math.max(rb, rf),
      hi = ra;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (half(mid) < minPsi) hi = mid;
      else lo = mid;
    }
    ra = lo;
  }

  // Flank start radius (top of fillet).
  let fil = Math.max(0, o.fillet ?? 0);
  const gapAt = (rho: number) => pitchAng / 2 - half(rho);
  fil = Math.min(fil, Math.max(0, (ra - rf) * 0.35));
  let rs = rf + fil;
  if (gapAt(rs) <= 0) {
    fil = 0;
    rs = rf;
  }
  let fa = fil > 0 ? Math.min(fil / rf, gapAt(rs) * 0.85) : 0;
  if (!(fa > 0)) fa = 0;

  // Radii along the flank (from rs up to ra).
  const radii: number[] = [];
  if (rs < rb) {
    radii.push(rs);
    const t1 = Math.sqrt((ra / rb) ** 2 - 1);
    for (let i = 0; i <= n; i++) radii.push(rb * Math.sqrt(1 + (t1 * i / n) ** 2));
  } else {
    const t0 = Math.sqrt(Math.max(0, (rs / rb) ** 2 - 1));
    const t1 = Math.sqrt((ra / rb) ** 2 - 1);
    for (let i = 0; i <= n; i++) {
      const t = t0 + ((t1 - t0) * i) / n;
      radii.push(rb * Math.sqrt(1 + t * t));
    }
  }

  const pts: V2[] = [];
  const hs = half(rs);
  for (let i = 0; i < z; i++) {
    const c = i * pitchAng;
    // fillet into the left flank
    if (fa > 0) {
      const p0 = polar(rf, c - hs - fa);
      const p1 = polar(rf, c - hs);
      const p2 = polar(rs, c - hs);
      for (let k = 0; k < 4; k++) {
        const t = k / 4;
        pts.push(bez(p0, p1, p2, t));
      }
    } else {
      pts.push(polar(rf, c - hs));
    }
    for (const rho of radii) pts.push(polar(rho, c - half(rho)));
    pts.push(polar(ra, c));
    for (let k = radii.length - 1; k >= 0; k--) pts.push(polar(radii[k], c + half(radii[k])));
    if (fa > 0) {
      const p0 = polar(rs, c + hs);
      const p1 = polar(rf, c + hs);
      const p2 = polar(rf, c + hs + fa);
      for (let k = 1; k <= 4; k++) pts.push(bez(p0, p1, p2, k / 4));
    } else {
      pts.push(polar(rf, c + hs));
    }
    // root arc interior points
    const a0 = c + hs + fa;
    const a1 = c + pitchAng - hs - fa;
    const steps = 3;
    for (let k = 1; k < steps; k++) pts.push(polar(rf, a0 + ((a1 - a0) * k) / steps));
  }
  return { pts: dedupe(pts), raUsed: ra, pointed };
}

function bez(p0: V2, p1: V2, p2: V2, t: number): V2 {
  const u = 1 - t;
  return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]];
}

function dedupe(pts: V2[]): V2[] {
  const out: V2[] = [];
  for (const p of pts) {
    const q = out[out.length - 1];
    if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6) out.push(p);
  }
  const f = out[0],
    l = out[out.length - 1];
  if (out.length > 1 && Math.hypot(f[0] - l[0], f[1] - l[1]) < 1e-6) out.pop();
  return out;
}

export function circle(r: number, segments = 64, cx = 0, cy = 0): V2[] {
  const pts: V2[] = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

/** Bore circle with an optional hub keyway (width b, depth t2 above the bore) at +Y. */
export function boreContour(d: number, key: { b: number; t2: number } | null, segments = 64): V2[] {
  const R = d / 2;
  if (!key || key.b >= d * 0.9) return circle(R, segments);
  const phi = Math.asin(key.b / 2 / R);
  const start = Math.PI / 2 + phi;
  const end = Math.PI / 2 - phi + Math.PI * 2;
  const pts: V2[] = [];
  for (let i = 0; i <= segments; i++) pts.push(polar(R, start + ((end - start) * i) / segments));
  const yTop = R + key.t2;
  pts.push([key.b / 2, yTop], [-key.b / 2, yTop]);
  return pts;
}

/** Shaft section with a keyseat (width b, depth t1) at +Y. */
export function keyedShaftContour(d: number, b: number, t1: number, segments = 72): V2[] {
  const R = d / 2;
  const phi = Math.asin(b / 2 / R);
  const start = Math.PI / 2 + phi;
  const end = Math.PI / 2 - phi + Math.PI * 2;
  const pts: V2[] = [];
  for (let i = 0; i <= segments; i++) pts.push(polar(R, start + ((end - start) * i) / segments));
  const yb = Math.sqrt(R * R - (b / 2) ** 2) - t1;
  pts.push([b / 2, yb], [-b / 2, yb]);
  return pts;
}

export function regularPolygon(n: number, circumR: number, rot = 0): V2[] {
  const pts: V2[] = [];
  for (let i = 0; i < n; i++) pts.push(polar(circumR, rot + (i / n) * Math.PI * 2));
  return pts;
}

export function rect(x0: number, y0: number, x1: number, y1: number): V2[] {
  return [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
}

export interface RackInput {
  m: number;
  alpha: number;
  teeth: number;
  backlash: number;
  ha: number;
  hf: number;
  body: number;
}

/** Straight rack outline; pitch line at y = 0, tooth 0 centred on x = 0, teeth point to +Y. */
export function rackOutline(o: RackInput): { pts: V2[]; xMin: number; xMax: number } {
  const p = Math.PI * o.m;
  const hp = (p / 2 - o.backlash / 2) / 2;
  const t = Math.tan(o.alpha);
  const k0 = -Math.floor((o.teeth - 1) / 2);
  const k1 = k0 + o.teeth - 1;
  const xMax = k1 * p + p / 2;
  const xMin = k0 * p - p / 2;
  const yBot = -o.hf - o.body;
  const pts: V2[] = [
    [xMin, yBot],
    [xMax, yBot],
    [xMax, -o.hf],
  ];
  for (let k = k1; k >= k0; k--) {
    const xc = k * p;
    pts.push(
      [xc + hp + o.hf * t, -o.hf],
      [xc + hp - o.ha * t, o.ha],
      [xc - hp + o.ha * t, o.ha],
      [xc - hp - o.hf * t, -o.hf],
    );
  }
  pts.push([xMin, -o.hf]);
  return { pts: dedupe(pts), xMin, xMax };
}

/**
 * Polar thread section r(theta) for a twisted extrusion: axial trapezoid profile with pitch px,
 * lead L, flank half-angle, crest radius ra, root radius rf, half thread thickness at pitch radius.
 * A tooth SPACE is centred on theta = 0 at z = 0.
 */
export function threadSection(o: {
  px: number;
  lead: number;
  rp: number;
  ra: number;
  rf: number;
  flank: number;
  thick: number;
  samples: number;
}): V2[] {
  const pts: V2[] = [];
  const t = Math.tan(o.flank);
  for (let i = 0; i < o.samples; i++) {
    const th = (i / o.samples) * Math.PI * 2;
    const u = (-o.lead * th) / (2 * Math.PI);
    let w = (((u % o.px) + o.px) % o.px) - o.px / 2; // thread centred at w = 0
    w = Math.abs(w);
    let r = o.rp + (o.thick / 2 - w) / t;
    r = Math.max(o.rf, Math.min(o.ra, r));
    pts.push(polar(r, th));
  }
  return pts;
}
