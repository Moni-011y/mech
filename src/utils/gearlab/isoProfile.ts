/**
 * Simple block parts from an isometric drawing alone.
 *
 * In an isometric drawing the three model axes are drawn at 30°, 150° and 90° and lengths along them are drawn
 * true. A prismatic part (one profile pushed straight back: blocks, L / T / U brackets, plates with holes) shows its
 * profile face undistorted except for the skew, so un-skewing that face gives the true profile, and the longest
 * edge running back gives the length. Holes on that face (ellipses) un-skew to circles.
 *
 * What an isometric picture cannot show: anything on the hidden back, bottom and left sides, and how deep a hole
 * goes. Those are reported, never guessed.
 */
type P = [number, number];

export interface IsoProfile {
  /** the profile face, true shape in drawing px (x right, y up) */
  outline: P[];
  /** holes in that face: centre (true shape, px) and diameter (px) */
  holes: { c: P; d: number }[];
  /** length of the part along the receding axis, px */
  lengthPx: number;
  widthPx: number;
  heightPx: number;
  /** which receding direction the profile face uses: 30° (right-hand face) or 150° (left-hand face) */
  face: 30 | 150;
  notes: string[];
}

const C30 = Math.cos(Math.PI / 6), S30 = 0.5;

function rdp(pts: P[], eps: number): P[] {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9;
  let iMax = 0, dMax = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs((b[0] - a[0]) * (a[1] - pts[i][1]) - (a[0] - pts[i][0]) * (b[1] - a[1])) / L;
    if (d > dMax) { dMax = d; iMax = i; }
  }
  if (dMax <= eps) return [a, b];
  return [...rdp(pts.slice(0, iMax + 1), eps).slice(0, -1), ...rdp(pts.slice(iMax), eps)];
}
const closedRdp = (loop: P[], eps: number): P[] => {
  // split at the point farthest from the first so the closed loop simplifies cleanly
  let far = 0, dm = -1;
  for (let i = 0; i < loop.length; i++) {
    const d = Math.hypot(loop[i][0] - loop[0][0], loop[i][1] - loop[0][1]);
    if (d > dm) { dm = d; far = i; }
  }
  const a = rdp(loop.slice(0, far + 1), eps), b = rdp([...loop.slice(far), loop[0]], eps);
  return [...a.slice(0, -1), ...b.slice(0, -1)];
};
const area = (l: P[]) => {
  let s = 0;
  for (let i = 0; i < l.length; i++) {
    const [x0, y0] = l[i], [x1, y1] = l[(i + 1) % l.length];
    s += x0 * y1 - x1 * y0;
  }
  return s / 2;
};
const inside = (p: P, l: P[]) => {
  let c = false;
  for (let i = 0, j = l.length - 1; i < l.length; j = i++) {
    const [xi, yi] = l[i], [xj, yj] = l[j];
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};

/** screen direction (deg, 0..180, y up) of an edge -> 30 / 90 / 150 family, or null */
const family = (a: P, b: P): 30 | 90 | 150 | null => {
  let ang = (Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / Math.PI;
  if (ang < 0) ang += 180;
  if (ang >= 180) ang -= 180;
  for (const f of [30, 90, 150] as const) if (Math.abs(ang - f) < 10) return f;
  return null;
};

interface FaceInfo { loop: P[]; simp: P[]; len: Record<30 | 90 | 150 | 0, number>; area: number }

/** un-skew a point of a vertical face (receding family 30 or 150) to true shape; y up */
const unskew = (p: P, o: P, face: 30 | 150): P => {
  const dx = p[0] - o[0], dy = p[1] - o[1];
  // along the receding axis: screen (±cos30, -sin30) per unit; vertical: (0, -1)
  const a = face === 30 ? dx / C30 : -dx / C30;
  const b = -dy - a * S30;
  return [face === 30 ? a : -a, b];
};

export function isoProfile(faces: P[][], holes: P[][], strokePx: number): IsoProfile | null {
  const eps = Math.max(1.2, strokePx * 0.8);
  const info: FaceInfo[] = faces
    .filter((l) => l.length >= 3)
    .map((loop) => {
      const simp = closedRdp(loop, eps);
      const len = { 30: 0, 90: 0, 150: 0, 0: 0 } as FaceInfo['len'];
      for (let i = 0; i < simp.length; i++) {
        const a = simp[i], b = simp[(i + 1) % simp.length];
        len[family(a, b) ?? 0] += Math.hypot(b[0] - a[0], b[1] - a[1]);
      }
      return { loop, simp, len, area: Math.abs(area(loop)) };
    });
  if (!info.length) return null;
  const total = (f: FaceInfo) => f.len[30] + f.len[90] + f.len[150] + f.len[0];
  // a vertical face: drawn with verticals plus one receding family, hardly any of the other
  const vertical = (f: FaceInfo, r: 30 | 150) => {
    const o = r === 30 ? 150 : 30;
    const t = total(f) || 1;
    return f.len[90] > 0.12 * t && f.len[r] > 0.12 * t && f.len[o] < 0.1 * t && f.len[0] < 0.35 * t;
  };
  // the profile: the vertical face with the most corners (the shaped one), then the largest
  let best: { f: FaceInfo; r: 30 | 150; s: number } | null = null;
  for (const f of info)
    for (const r of [30, 150] as const) {
      if (!vertical(f, r)) continue;
      const s = f.area * (1 + 0.25 * Math.max(0, f.simp.length - 4));
      if (!best || s > best.s) best = { f, r, s };
    }
  if (!best) return null;
  const { f, r } = best;
  const back = r === 30 ? 150 : 30; // the part runs back along the other receding direction
  // length: the longest straight edge drawn along the receding direction, over all faces
  let lengthPx = 0;
  for (const g of info)
    for (let i = 0; i < g.simp.length; i++) {
      const a = g.simp[i], b = g.simp[(i + 1) % g.simp.length];
      if (family(a, b) === back) lengthPx = Math.max(lengthPx, Math.hypot(b[0] - a[0], b[1] - a[1]));
    }
  const notes: string[] = [];
  if (lengthPx <= 0) return null;
  const o = f.simp.reduce((m, p) => (p[0] < m[0] ? p : m), f.simp[0]);
  let outline = f.simp.map((p) => unskew(p, o, r));
  const xs = outline.map((p) => p[0]), ys = outline.map((p) => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  outline = outline.map(([x, y]) => [x - x0, y - y0] as P);
  if (area(outline) < 0) outline.reverse();
  const widthPx = Math.max(...xs) - x0, heightPx = Math.max(...ys) - y0;
  const hs: { c: P; d: number; src?: P }[] = [];
  // holes: inner loops, plus curved regions lying wholly inside the profile face (an ellipse traced as a region)
  const curved = info.filter((g) => g !== f && g.len[0] > 0.6 * total(g) && g.loop.every((p) => inside(p, f.loop))).map((g) => g.loop);
  for (const h of [...holes, ...curved]) {
    const cx = h.reduce((s, p) => s + p[0], 0) / h.length, cy = h.reduce((s, p) => s + p[1], 0) / h.length;
    if (!inside([cx, cy], f.loop)) continue;
    if (hs.some((q) => q.src && Math.hypot(q.src[0] - cx, q.src[1] - cy) < 3)) continue;
    const t = h.map((p) => unskew(p, o, r)).map(([x, y]) => [x - x0, y - y0] as P);
    const c: P = [t.reduce((s, p) => s + p[0], 0) / t.length, t.reduce((s, p) => s + p[1], 0) / t.length];
    // an isometric circle un-skews to a circle: use the equal-area diameter
    // traced loops run along the inside of the drawn line: add the line width back
    const d = 2 * Math.sqrt(Math.abs(area(t)) / Math.PI) + 0.5 * strokePx;
    const ex = Math.max(...t.map((p) => p[0])) - Math.min(...t.map((p) => p[0])), ey = Math.max(...t.map((p) => p[1])) - Math.min(...t.map((p) => p[1]));
    if (Math.abs(ex - ey) > 0.25 * Math.max(ex, ey)) notes.push('A hole did not un-skew to a round shape; it may not be a hole on the profile face.');
    hs.push({ c, d, src: [cx, cy] });
  }
  notes.push('Built from the isometric view alone: the back, underside and hidden side are assumed plain (straight through), and holes are assumed to go right through. Check against the real part.');
  const half = 0.5 * strokePx;
  return { outline, holes: hs.map(({ c, d }) => ({ c, d })), lengthPx: lengthPx + half, widthPx: widthPx + half, heightPx: heightPx + half, face: r, notes };
}
