/**
 * Turns traced loops of a line drawing into orthographic views.
 * A view = one connected network of drawn lines ("island"). Its faces are the white regions
 * directly inside it; white regions enclosed by a separate inner ring (e.g. a circle) are holes.
 */
import type { Loop } from './rasterToDxf';

type P = [number, number];

export interface Island {
  id: number;
  loop: P[];
  area: number;
  bbox: { x0: number; y0: number; x1: number; y1: number };
}
export interface ViewPx {
  island: Island;
  faces: P[][];
  holes: P[][];
  /** the island outline when it matches the view (no leader lines sticking out), else null */
  outline: P[] | null;
}

const bb = (l: P[]) => ({
  x0: Math.min(...l.map((p) => p[0])), y0: Math.min(...l.map((p) => p[1])),
  x1: Math.max(...l.map((p) => p[0])), y1: Math.max(...l.map((p) => p[1])),
});
export const inside = (pt: P, poly: P[]) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const boxIn = (a: Island['bbox'], b: Island['bbox']) => a.x0 >= b.x0 && a.y0 >= b.y0 && a.x1 <= b.x1 && a.y1 <= b.y1;

export function findIslands(loops: Loop[]): Island[] {
  return loops
    .filter((e) => e.a > 0)
    .map((e, id) => ({ id, loop: e.l, area: e.a, bbox: bb(e.l) }))
    .sort((a, b) => a.area - b.area)
    .map((isl, id) => ({ ...isl, id }));
}

/** Smallest island that contains a loop (islands sorted by ascending area). */
function owner(l: P[], islands: Island[], exclude?: Island): Island | null {
  const b = bb(l);
  for (const isl of islands) {
    if (isl === exclude) continue;
    if (!boxIn(b, isl.bbox)) continue;
    if (inside(l[0], isl.loop) || inside(l[Math.floor(l.length / 2)], isl.loop)) return isl;
  }
  return null;
}

export function viewFor(island: Island, loops: Loop[], islands: Island[]): ViewPx {
  const faces: P[][] = [];
  const holes: P[][] = [];
  const minArea = island.area * 0.002;
  for (const e of loops) {
    if (e.a >= 0 || -e.a < minArea) continue;
    if (!boxIn(bb(e.l), island.bbox)) continue;
    const own = owner(e.l, islands);
    if (!own) continue;
    if (own === island) faces.push(e.l);
    else if (own.area < island.area && boxIn(own.bbox, island.bbox) && inside(own.loop[0], island.loop)) {
      // region enclosed by a separate ring inside this view: a hole if the ring itself is small and closed
      holes.push(e.l);
    }
  }
  // a round region enclosed by a larger region of the same view is a hole (its ring is often joined to a leader line)
  const keep: P[][] = [];
  for (const f of faces) {
    const b = bb(f);
    const c: P = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
    if (isRound(f) && surrounded(f, c, faces, island.loop)) holes.push(f);
    else keep.push(f);
  }
  const fb = keep.length ? bb(keep.flat()) : island.bbox;
  const tol = Math.max(4, 0.02 * Math.max(fb.x1 - fb.x0, fb.y1 - fb.y0));
  const ib = island.bbox;
  const clean = Math.abs(ib.x0 - fb.x0) < tol && Math.abs(ib.y0 - fb.y0) < tol && Math.abs(ib.x1 - fb.x1) < tol && Math.abs(ib.y1 - fb.y1) < tol;
  return { island, faces: keep, holes, outline: clean ? island.loop : null };
}

/** a round region is a hole when a ring just outside it lies inside the view and mostly on other regions */
function surrounded(f: P[], c: P, faces: P[][], outer: P[]): boolean {
  const b = bb(f);
  const r = (b.x1 - b.x0 + b.y1 - b.y0) / 4;
  const others = faces.filter((o) => o !== f);
  let onMat = 0;
  const n = 24;
  for (let i = 0; i < n; i++) {
    const t = (2 * Math.PI * i) / n;
    const q: P = [c[0] + Math.cos(t) * (r * 1.25 + 3), c[1] + Math.sin(t) * (r * 1.25 + 3)];
    if (!inside(q, outer)) return false;
    if (others.some((o) => inside(q, o))) onMat++;
  }
  return onMat >= 0.6 * n;
}

const polyArea = (p: P[]) => {
  let a = 0;
  for (let i = 0; i < p.length; i++) a += p[i][0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * p[i][1];
  return Math.abs(a / 2);
};
function isRound(p: P[]): boolean {
  if (p.length < 8) return false;
  const b = bb(p);
  const w = b.x1 - b.x0, h = b.y1 - b.y0;
  if (Math.abs(w - h) / Math.max(w, h) > 0.15) return false;
  const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  const d = p.map(([x, y]) => Math.hypot(x - cx, y - cy)).sort((a, c) => a - c);
  const med = d[Math.floor(d.length / 2)];
  // tolerate a small notch where a leader line touches the circle
  const off = d.filter((v) => Math.abs(v - med) > 0.12 * med).length;
  return off <= 0.2 * d.length;
}

/** Candidate views: islands of reasonable size, not the sheet frame, not nested inside another view. */
export function candidateIslands(islands: Island[], w: number, h: number): Island[] {
  // a sheet border / frame: hugs the image edges, or holds two or more other drawn islands inside it
  // (views never contain other views). Judging by containment instead of by size keeps long views (shafts)
  // on tightly cropped sheets.
  const all = islands.filter((i) => i.area >= 0.003 * w * h);
  const hugs = (i: Island) => i.bbox.x0 < 0.03 * w && i.bbox.y0 < 0.03 * h && i.bbox.x1 > 0.97 * w && i.bbox.y1 > 0.97 * h;
  // a frame is large and holds other large islands (views); a view's own holes are small
  const holdsViews = (i: Island) =>
    (i.bbox.x1 - i.bbox.x0 > 0.5 * w || i.bbox.y1 - i.bbox.y0 > 0.5 * h) &&
    all.filter((j) => j !== i && boxIn(j.bbox, i.bbox) && j.area >= 0.012 * w * h).length >= 2;
  const big = all.filter((i) => !hugs(i) && !holdsViews(i));
  // drop islands that sit inside another candidate (rings such as hole circles)
  return big.filter((i) => !big.some((j) => j !== i && j.area > i.area && boxIn(i.bbox, j.bbox) && inside(i.loop[0], j.loop)));
}

/** Share of drawn edge length running at about 30 or 150 degrees (isometric axes). */
export function slantShare(island: Island, loops: Loop[]): number {
  let slant = 0, total = 0;
  for (const e of loops) {
    const b = bb(e.l);
    if (!boxIn(b, island.bbox)) continue;
    for (let i = 0; i < e.l.length; i++) {
      const [x0, y0] = e.l[i], [x1, y1] = e.l[(i + 1) % e.l.length];
      const len = Math.hypot(x1 - x0, y1 - y0);
      if (len < 4) continue;
      let ang = (Math.atan2(-(y1 - y0), x1 - x0) * 180) / Math.PI;
      ang = ((ang % 180) + 180) % 180;
      total += len;
      if (Math.abs(ang - 30) < 7 || Math.abs(ang - 150) < 7) slant += len;
    }
  }
  return total ? slant / total : 0;
}

/** Share of drawn edge length running at about 45 or 135 degrees (section hatching). */
export function hatchShare(island: Island, loops: Loop[]): number {
  let diag = 0, total = 0;
  for (const e of loops) {
    if (!boxIn(bb(e.l), island.bbox)) continue;
    for (let i = 0; i < e.l.length; i++) {
      const [x0, y0] = e.l[i], [x1, y1] = e.l[(i + 1) % e.l.length];
      const len = Math.hypot(x1 - x0, y1 - y0);
      if (len < 4) continue;
      let ang = (Math.atan2(-(y1 - y0), x1 - x0) * 180) / Math.PI;
      ang = ((ang % 180) + 180) % 180;
      total += len;
      if (Math.abs(ang - 45) < 8 || Math.abs(ang - 135) < 8) diag += len;
    }
  }
  return total ? diag / total : 0;
}

/** Share of the box filled with mid-grey (a shaded isometric picture; line views are white inside). */
export function shadedShare(island: Island, img?: ImageData): number {
  if (!img) return 0;
  const b = island.bbox;
  let n = 0, grey = 0;
  for (let y = Math.floor(b.y0); y <= b.y1; y += 2) for (let x = Math.floor(b.x0); x <= b.x1; x += 2) {
    const i = (y * img.width + x) * 4;
    const g = 0.299 * img.data[i] + 0.587 * img.data[i + 1] + 0.114 * img.data[i + 2];
    n++;
    if (g > 60 && g < 225) grey++;
  }
  return n ? grey / n : 0;
}

/** A view made of circles around one centre (end view of a turned part): centre and radius in px. */
export function roundView(v: ViewPx, strokePx: number): { cx: number; cy: number; r: number } | null {
  const pts = v.faces.flat();
  if (pts.length < 12) return null;
  const s = viewSize(v, strokePx);
  if (Math.abs(s.w - s.h) / Math.max(s.w, s.h) > 0.08) return null;
  const cx = (s.x0 + s.x1) / 2, cy = (s.y0 + s.y1) / 2, r = (s.w + s.h) / 4;
  const quad = [0, 0, 0, 0];
  for (const [x, y] of pts) {
    const d = Math.hypot(x - cx, y - cy);
    if (d > r * 1.04 + strokePx) return null;
    if (d > r * 0.85) quad[(x > cx ? 1 : 0) + (y > cy ? 2 : 0)]++;
  }
  return quad.every((q) => q > 0) ? { cx, cy, r } : null;
}

export type Pos = 'left' | 'right' | 'above' | 'below';
export interface Layout {
  front?: Island;
  side?: Island;
  sidePos?: 'left' | 'right';
  plan?: Island;
  planPos?: 'above' | 'below';
  iso?: Island;
  score: number;
}

/** size of a view measured on its regions (or the island box when it has no regions) */
export function viewSize(v: ViewPx, strokePx: number): { w: number; h: number; x0: number; y0: number; x1: number; y1: number } {
  const pts = v.faces.flat();
  if (!pts.length) {
    const b = v.island.bbox;
    return { w: b.x1 - b.x0, h: b.y1 - b.y0, ...b };
  }
  const b = bb(pts);
  const g = strokePx / 2;
  return { w: b.x1 - b.x0 + strokePx, h: b.y1 - b.y0 + strokePx, x0: b.x0 - g, y0: b.y0 - g, x1: b.x1 + g, y1: b.y1 + g };
}

/**
 * Pick front / side / plan views: views that line up with the front and share its sizes
 * (side height = front height, plan width = front width, side width = plan depth).
 * Islands that look isometric are kept apart as the reference view.
 */
export function guessLayout(cands: Island[], loops: Loop[], islands: Island[], strokePx: number, img?: ImageData): Layout {
  // isometric: many 30/150 degree edges, or a shaded picture
  const iso = cands
    .map((c) => ({ c, s: Math.max(slantShare(c, loops) / 0.22, shadedShare(c, img) / 0.25) }))
    .filter((e) => e.s > 1)
    .sort((a, b) => b.s - a.s)[0]?.c;
  const ortho = cands.filter((c) => c !== iso);
  const vfs = new Map(ortho.map((c) => [c, viewFor(c, loops, islands)]));
  const size = new Map(ortho.map((c) => [c, viewSize(vfs.get(c)!, strokePx)]));
  const round = new Map(ortho.map((c) => [c, !!roundView(vfs.get(c)!, strokePx)]));
  const hatched = new Map(ortho.map((c) => [c, !round.get(c) && hatchShare(c, loops) > 0.5]));
  const rel = (a: number, b: number) => Math.abs(a - b) / Math.max(a, b);
  const ov = (a0: number, a1: number, b0: number, b1: number) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0)) / Math.max(1e-9, Math.min(a1 - a0, b1 - b0));
  let best: Layout = { score: -1, iso };
  for (const f of ortho) {
    const F = size.get(f)!;
    const sides = ortho.filter((o) => o !== f).map((o) => {
      const S = size.get(o)!;
      const pos: 'left' | 'right' | null = S.x0 >= F.x1 - 2 ? 'right' : S.x1 <= F.x0 + 2 ? 'left' : null;
      if (!pos || ov(F.y0, F.y1, S.y0, S.y1) < 0.7) return null;
      const m = rel(S.h, F.h);
      return m < 0.08 ? { o, pos, S, sc: 3 - 20 * m } : null;
    }).filter(Boolean) as { o: Island; pos: 'left' | 'right'; S: ReturnType<typeof viewSize>; sc: number }[];
    const plans = ortho.filter((o) => o !== f).map((o) => {
      const S = size.get(o)!;
      const pos: 'above' | 'below' | null = S.y0 >= F.y1 - 2 ? 'below' : S.y1 <= F.y0 + 2 ? 'above' : null;
      if (!pos || ov(F.x0, F.x1, S.x0, S.x1) < 0.7) return null;
      const m = rel(S.w, F.w);
      return m < 0.08 ? { o, pos, S, sc: 3 - 20 * m } : null;
    }).filter(Boolean) as { o: Island; pos: 'above' | 'below'; S: ReturnType<typeof viewSize>; sc: number }[];
    const opts: { sd?: (typeof sides)[0]; pl?: (typeof plans)[0] }[] = [{}];
    for (const sd of sides) opts.push({ sd });
    for (const pl of plans) opts.push({ pl });
    for (const sd of sides) for (const pl of plans) opts.push({ sd, pl });
    for (const { sd, pl } of opts) {
      let sc = (sd?.sc ?? 0) + (pl?.sc ?? 0);
      if (sd && pl) {
        const m = rel(sd.S.w, pl.S.h);
        sc += m < 0.08 ? 3 - 20 * m : -3; // the depth must agree between side and plan
      }
      // the circle view of a turned part is its end view, not the front
      if (round.get(f) && ((sd && !round.get(sd.o)) || (pl && !round.get(pl.o)))) sc -= 4;
      sc -= (F.x0 + F.y0) * 1e-6; // tie-break: front sits upper-left
      if (sc > best.score) best = { front: f, side: sd?.o, sidePos: sd?.pos, plan: pl?.o, planPos: pl?.pos, iso, score: sc };
    }
  }
  // a hatched front with a plain view of the same outline above / below it: the hatched one is a section of
  // that view (its hatching would split it into slivers), so read the plain one as the front
  if (best.front && best.plan && hatched.get(best.front) && !hatched.get(best.plan)) {
    const F = best.front;
    best = { ...best, front: best.plan, plan: F, planPos: best.planPos === 'below' ? 'above' : 'below' };
    if (best.side) {
      const fb = best.front!.bbox, sb = best.side.bbox;
      best.sidePos = (sb.x0 + sb.x1) / 2 > (fb.x0 + fb.x1) / 2 ? 'right' : 'left';
    }
  }
  return best;
}

/** Third-angle layout guess (kept for older callers). */
export function guessRoles(c: Island[]): { front?: Island; right?: Island; bottom?: Island } {
  const ov = (a0: number, a1: number, b0: number, b1: number) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0)) / Math.min(a1 - a0, b1 - b0);
  const rightOf = (f: Island) => c.filter((o) => o !== f && o.bbox.x0 > f.bbox.x1 && ov(f.bbox.y0, f.bbox.y1, o.bbox.y0, o.bbox.y1) > 0.6).sort((a, b) => a.bbox.x0 - b.bbox.x0)[0];
  const below = (f: Island) => c.filter((o) => o !== f && o.bbox.y0 > f.bbox.y1 && ov(f.bbox.x0, f.bbox.x1, o.bbox.x0, o.bbox.x1) > 0.6).sort((a, b) => a.bbox.y0 - b.bbox.y0)[0];
  let best: { front?: Island; right?: Island; bottom?: Island } = {};
  let score = -1;
  for (const f of c) {
    const r = rightOf(f), b = below(f);
    const s = (r ? 2 : 0) + (b ? 2 : 0) + f.area / 1e9;
    if (s > score) { score = s; best = { front: f, right: r, bottom: b }; }
  }
  return best;
}
