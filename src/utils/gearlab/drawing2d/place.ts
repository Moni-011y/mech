/** Geometry helpers for placing dimensions so that nothing overlaps (sheet millimetres). */
import type { V2 } from './types';

export interface Rect { x0: number; y0: number; x1: number; y1: number }
export type Seg = [V2, V2];

export const overlaps = (a: Rect, b: Rect, pad = 0) => a.x0 < b.x1 + pad && a.x1 > b.x0 - pad && a.y0 < b.y1 + pad && a.y1 > b.y0 - pad;
export const inflate = (r: Rect, p: number): Rect => ({ x0: r.x0 - p, y0: r.y0 - p, x1: r.x1 + p, y1: r.y1 + p });

/** Liang-Barsky: does the segment touch the rectangle? */
export function segHitsRect(a: V2, b: V2, r: Rect): boolean {
  let t0 = 0, t1 = 1;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const p = [-dx, dx, -dy, dy], q = [a[0] - r.x0, r.x1 - a[0], a[1] - r.y0, r.y1 - a[1]];
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) { if (q[i] < 0) return false; continue; }
    const t = q[i] / p[i];
    if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return true;
}

/** Proper crossing of two segments (touching end points do not count). */
export function segCross(a: V2, b: V2, c: V2, d: V2): boolean {
  const o = (p: V2, q: V2, r: V2) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const d1 = o(a, b, c), d2 = o(a, b, d), d3 = o(c, d, a), d4 = o(c, d, b);
  return d1 * d2 < -1e-9 && d3 * d4 < -1e-9;
}

/** Spatial hash of the drawing's own lines, so text and leaders can avoid them. */
export class Occupancy {
  private cs = 3;
  private geo = new Map<number, Seg[]>();
  /** text boxes already placed (other dimensions, view labels) */
  rects: Rect[] = [];
  /** dimension lines and leaders already placed */
  segs: Seg[] = [];

  private key(ix: number, iy: number) { return (ix + 4000) * 10000 + (iy + 4000); }

  addGeo(a: V2, b: V2) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.ceil(L / (this.cs * 0.5)));
    const seen = new Set<number>();
    const s: Seg = [a, b];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const k = this.key(Math.floor((a[0] + (b[0] - a[0]) * t) / this.cs), Math.floor((a[1] + (b[1] - a[1]) * t) / this.cs));
      if (seen.has(k)) continue;
      seen.add(k);
      const l = this.geo.get(k);
      if (l) l.push(s); else this.geo.set(k, [s]);
    }
  }

  private near(r: Rect): Set<Seg> {
    const out = new Set<Seg>();
    for (let ix = Math.floor(r.x0 / this.cs); ix <= Math.floor(r.x1 / this.cs); ix++) for (let iy = Math.floor(r.y0 / this.cs); iy <= Math.floor(r.y1 / this.cs); iy++) {
      const l = this.geo.get(this.key(ix, iy));
      if (l) for (const s of l) out.add(s);
    }
    return out;
  }

  /** number of drawing lines running through the box */
  geoInRect(r: Rect): number {
    let n = 0;
    for (const [a, b] of this.near(r)) if (segHitsRect(a, b, r)) n++;
    return n;
  }

  /** number of drawing lines a leader crosses */
  geoCross(a: V2, b: V2): number {
    const box: Rect = { x0: Math.min(a[0], b[0]), y0: Math.min(a[1], b[1]), x1: Math.max(a[0], b[0]), y1: Math.max(a[1], b[1]) };
    let n = 0;
    for (const [c, d] of this.near(box)) if (segCross(a, b, c, d)) n++;
    return n;
  }

  rectHits(r: Rect, pad = 0.5): number {
    let n = 0;
    for (const q of this.rects) if (overlaps(r, q, pad)) n++;
    for (const [a, b] of this.segs) if (segHitsRect(a, b, inflate(r, 0.2))) n++;
    return n;
  }

  segHits(a: V2, b: V2): number {
    let n = 0;
    for (const q of this.rects) if (segHitsRect(a, b, q)) n++;
    for (const [c, d] of this.segs) if (segCross(a, b, c, d)) n++;
    return n;
  }
}
