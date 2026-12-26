/**
 * Multi-view reconstruction with a real B-rep kernel (OpenCascade via replicad).
 *
 * 1. Every face (white region) of the front view is extruded along the depth axis over the depth
 *    range that the right view (or the bottom view) says is occupied at that face's heights.
 * 2. The face solids are fused, then trimmed by the extruded outer silhouettes of all given views.
 * 3. Round regions inside rings become true cylindrical holes (through, or a given depth for the bottom view).
 *
 * This handles 2.5D parts built from front-view regions (brackets, blocks, plates, ribs, steps).
 * Hidden/sectional geometry that never shows as a region is not recovered.
 */
import { Plane, cast, draw, getOC, importSTEP, makeBox, makeCompound, makeCylinder, measureVolume, type Shape3D } from 'replicad';

export type V2 = [number, number];
export interface ViewMm {
  /** regions bounded by drawn lines; horizontal = a, vertical = b (b up), millimetres (line centre not included) */
  faces: V2[][];
  holes: V2[][];
  /** outer outline of the view drawn at the line's outer edge, when available */
  sil?: V2[] | null;
  /** per hole: depth in mm from this view's side; 0/undefined = through all */
  holeDepths?: (number | undefined)[];
  /** per hole: exact diameter read from the drawing (mm) */
  holeDias?: (number | undefined)[];
}
export interface ReconInput {
  front: ViewMm; // (X, Z)
  right?: ViewMm; // (Y, Z)
  bottom?: ViewMm; // (X, Y), b = distance from the edge next to the front view
  strokeMm: number;
  depth?: number;
  /** which side the side view is seen from: 'right' (left edge = front face) or 'left' (right edge = front face) */
  sideFrom?: 'right' | 'left';
  /** which side the plan view is seen from: 'bottom' (top edge = front face) or 'top' (bottom edge = front face) */
  planFrom?: 'top' | 'bottom';
  /** round (turned) part: 'z' = axis vertical (top/bottom view is circles), 'x' = axis horizontal (side view is circles) */
  turned?: 'z' | 'x';
  /** diameters read from the drawing: profile radii of a round part snap to these (mm) */
  snapDia?: number[];
  /** overall sizes printed on the drawing or typed by the user (mm): the solid is made to match them exactly */
  target?: { W?: number; D?: number; H?: number };
  /** which of the target sizes the user typed: those are applied however far they are from the drawn size */
  targetUser?: { W?: boolean; D?: boolean; H?: boolean };
  /** single view of a round part: build from these steps instead of the views */
  section?: TurnedInput;
  /** isometric view alone: a profile (X right, Z up, mm) pushed back along Y, with through holes */
  profile?: { outline: V2[]; holes: { c: V2; d: number }[]; length: number };
}
/** One view of a round part, read as steps along the axis (mm). */
export interface TurnedStepMm { len: number; din: number; dout: number }
/** Holes parallel to the axis on a pitch circle (bolt holes), from / to = position along the axis (mm). */
export interface TurnedHoleMm { from: number; to: number; pcd: number; dia: number; count: number }
export interface TurnedInput { steps: TurnedStepMm[]; holes: TurnedHoleMm[] }

/** Checks run on the finished solid (and on the STEP file read back). */
export interface Validation {
  solids: number;
  /** tiny slivers left by boolean cuts that were removed */
  dropped: number;
  volume: number;
  /** BRepCheck: no invalid or self-intersecting topology */
  valid: boolean;
  bbox: [number, number, number];
  step?: { ok: boolean; solids: number; volume: number; volDiffPct: number; bboxDiff: number; error?: string };
}

export interface ReconResult {
  stepText: string;
  meshes: { vertices: number[]; normals: number[]; triangles: number[] }[];
  validation?: Validation;
  bbox: [number, number, number];
  warnings: string[];
  report: string[];
}

type V3 = [number, number, number];
type Iv = [number, number];

const area = (p: V2[]) => {
  let a = 0;
  for (let i = 0; i < p.length; i++) a += p[i][0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * p[i][1];
  return a / 2;
};
const bbox = (p: V2[]) => ({
  x0: Math.min(...p.map((q) => q[0])), x1: Math.max(...p.map((q) => q[0])),
  y0: Math.min(...p.map((q) => q[1])), y1: Math.max(...p.map((q) => q[1])),
});
export function asCircle(p: V2[]): { c: V2; r: number } | null {
  if (p.length < 8) return null;
  const b = bbox(p);
  const w = b.x1 - b.x0, h = b.y1 - b.y0;
  if (Math.abs(w - h) / Math.max(w, h) > 0.15) return null;
  const c: V2 = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
  const d = p.map(([x, y]) => Math.hypot(x - c[0], y - c[1])).sort((m, n) => m - n);
  const med = d[Math.floor(d.length / 2)];
  if (d.filter((v) => Math.abs(v - med) > 0.12 * med).length > 0.2 * d.length) return null;
  return { c, r: (w + h) / 4 };
}

/** Ramer-Douglas-Peucker on an open polyline. */
function rdpOpen(p: V2[], eps: number): V2[] {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p[p.length - 1]];
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1e-9;
  let idx = 0, dmax = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d = Math.abs(dy * (p[i][0] - a[0]) - dx * (p[i][1] - a[1])) / len;
    if (d > dmax) { dmax = d; idx = i; }
  }
  if (dmax <= eps) return [a, b];
  return [...rdpOpen(p.slice(0, idx + 1), eps).slice(0, -1), ...rdpOpen(p.slice(idx), eps)];
}

/** Simplify a closed outline (Douglas-Peucker): split at the two points farthest apart, simplify each half. */
function rdpClosed(p: V2[], eps: number): V2[] {
  if (p.length < 8) return p;
  let i0 = 0, i1 = 0, best = -1;
  for (let i = 0; i < p.length; i++) {
    const d = Math.hypot(p[i][0] - p[0][0], p[i][1] - p[0][1]);
    if (d > best) { best = d; i0 = i; }
  }
  best = -1;
  for (let i = 0; i < p.length; i++) {
    const d = Math.hypot(p[i][0] - p[i0][0], p[i][1] - p[i0][1]);
    if (d > best) { best = d; i1 = i; }
  }
  const [a, b] = i0 < i1 ? [i0, i1] : [i1, i0];
  const h1 = rdpOpen(p.slice(a, b + 1), eps);
  const h2 = rdpOpen([...p.slice(b), ...p.slice(0, a + 1)], eps);
  const out = [...h1.slice(0, -1), ...h2.slice(0, -1)];
  return out.length >= 3 ? out : p;
}

/**
 * Cut narrow excursions out of a traced outline: where a hidden or centre line touches the outline, the trace runs
 * down along the line and back up, leaving a slit (or a slim spike) a line width across. Any stretch that leaves
 * the outline and returns to within w of where it left, enclosing little area, is replaced by a straight edge.
 */
function cutSlits(poly: V2[], w: number): V2[] {
  let p = poly;
  for (let guard = 0; guard < 50; guard++) {
    const n = p.length;
    if (n < 6) return p;
    let cut: [number, number] | null = null;
    for (let i = 0; i < n && !cut; i++) {
      let len = 0;
      for (let k = 1; k <= Math.min(n - 3, 12); k++) {
        const a = p[(i + k - 1) % n], b = p[(i + k) % n];
        len += Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (k < 2) continue;
        const q = p[(i + k) % n];
        if (Math.hypot(q[0] - p[i][0], q[1] - p[i][1]) >= w || len < 3 * w) continue;
        // the excursion must be thin: its area at most a strip w wide along half its length
        const sub = Array.from({ length: k + 1 }, (_, t) => p[(i + t) % n]);
        if (Math.abs(area(sub)) <= (w * len) / 2) { cut = [i, k]; break; }
      }
    }
    if (!cut) return p;
    const [i, k] = cut;
    const drop = new Set(Array.from({ length: k - 1 }, (_, t) => (i + 1 + t) % n));
    p = p.filter((_, t) => !drop.has(t));
  }
  return p;
}

/**
 * Square up a traced outline: edges within 1 degree of horizontal / vertical are made exactly so. Tracing pixels
 * leaves straight drawn edges a hair off axis, which would tilt the faces of the solid and skew its volume.
 * Short edges (curves are many of them) are left alone.
 */
function squareUp(poly: V2[], minLen: number): V2[] {
  const p = poly.map((q) => [q[0], q[1]] as V2);
  const tol = Math.tan(Math.PI / 180);
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      const dx = b[0] - a[0], dy = b[1] - a[1];
      if (Math.hypot(dx, dy) < minLen) continue;
      if (Math.abs(dy) <= tol * Math.abs(dx)) { const y = (a[1] + b[1]) / 2; a[1] = y; b[1] = y; }
      else if (Math.abs(dx) <= tol * Math.abs(dy)) { const x = (a[0] + b[0]) / 2; a[0] = x; b[0] = x; }
    }
  }
  return p;
}

/** Horizontal line at height y through polygon -> covered intervals of x. */
function cover(poly: V2[], y: number): Iv[] {
  const xs: number[] = [];
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length];
    if ((y0 > y) !== (y1 > y)) xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
  }
  xs.sort((a, b) => a - b);
  const out: Iv[] = [];
  for (let i = 0; i + 1 < xs.length; i += 2) out.push([xs[i], xs[i + 1]]);
  return out;
}
function intersectIv(a: Iv[], b: Iv[]): Iv[] {
  const out: Iv[] = [];
  for (const [a0, a1] of a) for (const [b0, b1] of b) {
    const lo = Math.max(a0, b0), hi = Math.min(a1, b1);
    if (hi - lo > 1e-6) out.push([lo, hi]);
  }
  return out;
}

function prism(poly: V2[], origin: V3, xDir: V3, normal: V3, len: number, grow = 0): Shape3D {
  // drop repeated points (a zero-length edge makes an empty sketch)
  const pts = poly.filter((p, i) => i === 0 || Math.hypot(p[0] - poly[i - 1][0], p[1] - poly[i - 1][1]) > 1e-4);
  while (pts.length > 3 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) <= 1e-4) pts.pop();
  if (pts.length < 3) throw new Error('degenerate outline');
  // a fresh sketch for every attempt: a failed offset can free the sketch it was given
  const drawOf = (q: V2[]) => {
    let p2 = draw(q[0]);
    for (let i = 1; i < q.length; i++) p2 = p2.lineTo(q[i]);
    return p2.close();
  };
  const plane = () => new Plane(origin, xDir, normal);
  if (grow > 0) {
    // grow the region to the line centre so neighbouring regions overlap (otherwise they leave a gap and
    // the solid falls apart into bodies); the offset can fail on tiny or nearly collinear edges, so retry
    // with a rounded join and with a simplified outline before giving up
    const simp = (() => {
      const out: V2[] = [];
      for (let i = 0; i < pts.length; i++) {
        const a0 = out.length ? out[out.length - 1] : pts[pts.length - 1], b = pts[i], c = pts[(i + 1) % pts.length];
        const ab = Math.hypot(b[0] - a0[0], b[1] - a0[1]), bc = Math.hypot(c[0] - b[0], c[1] - b[1]);
        const cross = Math.abs((b[0] - a0[0]) * (c[1] - b[1]) - (b[1] - a0[1]) * (c[0] - b[0]));
        if (ab < grow * 0.5 || cross / Math.max(1e-9, ab + bc) < grow * 0.1) continue;
        out.push(b);
      }
      return out.length >= 3 ? out : null;
    })();
    const tries: [V2[], 'miter' | 'round'][] = [[pts, 'miter'], [pts, 'round']];
    if (simp) tries.push([simp, 'miter'], [simp, 'round']);
    for (const [q, join] of tries) {
      try {
        return drawOf(q).offset(grow, { lineJoinType: join }).sketchOnPlane(plane()).extrude(len) as unknown as Shape3D;
      } catch { /* next */ }
    }
  }
  return drawOf(pts).sketchOnPlane(plane()).extrude(len) as unknown as Shape3D;
}

/** shift so the view (faces grown by g, i.e. to the line centres) starts at 0,0 */
const norm = (v0: ViewMm, g: number, flipB = false): ViewMm & { w: number; h: number } => {
  // drop dips and spikes smaller than the pen (where a hidden or centre line meets the outline, the trace bleeds
  // in or pokes out by a fraction of a line width), then make the near-straight edges exactly straight
  const sq = (l: V2[]) => squareUp(cutSlits(rdpClosed(l, Math.max(g, 0.15)), Math.max(3 * g, 0.4)), Math.max(1, 4 * g));
  const v: ViewMm = { ...v0, faces: v0.faces.map(sq), sil: v0.sil ? sq(v0.sil) : v0.sil };
  const b = bbox(v.faces.flat());
  const x0 = b.x0 - g, y0 = b.y0 - g, y1 = b.y1 + g;
  const f = (p: V2): V2 => [p[0] - x0, flipB ? y1 - p[1] : p[1] - y0];
  return {
    faces: v.faces.map((l) => l.map(f)), holes: v.holes.map((l) => l.map(f)), sil: v.sil ? v.sil.map(f) : null, holeDepths: v.holeDepths, holeDias: v.holeDias,
    w: b.x1 - b.x0 + 2 * g, h: b.y1 - b.y0 + 2 * g,
  };
};
/** covered intervals along a horizontal line at height y: from the outline if known, else from the regions */
function coverView(v: ViewMm, y: number, g: number): Iv[] {
  return v.sil ? cover(v.sil, y) : coverFaces(v.faces, y, g);
}
/** covered intervals of a horizontal line through a set of faces (each grown by g), gaps up to 3g merged */
function coverFaces(faces: V2[][], y: number, g: number): Iv[] {
  const all: Iv[] = [];
  for (const f of faces) {
    const b = bbox(f);
    if (y < b.y0 - g || y > b.y1 + g) continue;
    const yy = Math.min(Math.max(y, b.y0 + 1e-6), b.y1 - 1e-6);
    for (const [a0, a1] of cover(f, yy)) all.push([a0 - g, a1 + g]);
  }
  all.sort((a, b) => a[0] - b[0]);
  const out: Iv[] = [];
  for (const iv of all) {
    const last = out[out.length - 1];
    if (last && iv[0] <= last[1] + 3 * g) last[1] = Math.max(last[1], iv[1]);
    else out.push([iv[0], iv[1]]);
  }
  return out;
}

/** Revolve a stepped profile about the axis (built along Z, then turned to lie along X). */
function buildTurned(sec: TurnedInput, report: string[], warnings: string[]): Shape3D {
  const steps = sec.steps.filter((s) => s.len > 0 && s.dout > 0);
  if (!steps.length) throw new Error('The round part has no steps with a length and an outer diameter.');
  for (const s of steps) if (s.din >= s.dout) throw new Error(`A bore (Ø${s.din}) is not smaller than its outer diameter (Ø${s.dout}).`);
  const xs = [0];
  for (const s of steps) xs.push(xs[xs.length - 1] + s.len);
  const pts: V2[] = [[steps[0].din / 2, 0]];
  steps.forEach((s, i) => pts.push([s.dout / 2, xs[i]], [s.dout / 2, xs[i + 1]]));
  for (let i = steps.length - 1; i >= 0; i--) pts.push([steps[i].din / 2, xs[i + 1]], [steps[i].din / 2, xs[i]]);
  // drop repeated and in-line points
  const clean: V2[] = [];
  for (const p of pts) {
    const q = clean[clean.length - 1];
    if (q && Math.abs(q[0] - p[0]) < 1e-6 && Math.abs(q[1] - p[1]) < 1e-6) continue;
    clean.push(p);
  }
  while (clean.length > 1 && Math.abs(clean[0][0] - clean[clean.length - 1][0]) < 1e-6 && Math.abs(clean[0][1] - clean[clean.length - 1][1]) < 1e-6) clean.pop();
  const poly: V2[] = [];
  for (let i = 0; i < clean.length; i++) {
    const a = clean[(i - 1 + clean.length) % clean.length], b = clean[i], c = clean[(i + 1) % clean.length];
    const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (Math.abs(cross) > 1e-9) poly.push(b);
  }
  if (poly.length < 3) throw new Error('The round part profile has fewer than 3 corners.');
  let pen = draw(poly[0]);
  for (let i = 1; i < poly.length; i++) pen = pen.lineTo(poly[i]);
  const origin: V3 = [0, 0, 0];
  let body = pen.close().sketchOnPlane(new Plane(origin, [1, 0, 0], [0, -1, 0])).revolve([0, 0, 1], { origin }) as unknown as Shape3D;
  const L = xs[xs.length - 1];
  const Rmax = Math.max(...steps.map((s) => s.dout / 2));
  report.push(`Round part from one view: ${steps.length} step(s), length ${L.toFixed(2)} mm, largest diameter ${(2 * Rmax).toFixed(2)} mm.`);
  steps.forEach((s, i) => report.push(`Step ${i + 1}: length ${s.len} mm, outer Ø${s.dout}${s.din > 0 ? `, bore Ø${s.din}` : ''}.`));
  const E = 1;
  for (const h of sec.holes) {
    if (!(h.count > 0 && h.dia > 0 && h.pcd > 0 && h.to > h.from)) continue;
    const n = Math.round(h.count);
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (2 * Math.PI * i) / n; // the first hole lies in the section plane, at the top
      const cyl = makeCylinder(h.dia / 2, h.to - h.from + 2 * E, [(h.pcd / 2) * Math.cos(a), (h.pcd / 2) * Math.sin(a), h.from - E], [0, 0, 1]) as Shape3D;
      const prev = body.clone() as Shape3D;
      try {
        body = body.cut(cyl);
      } catch {
        body = prev;
        warnings.push(`Skipped a Ø${h.dia} hole cut that failed boolean subtraction.`);
      }
    }
    report.push(`${n} x Ø${h.dia} holes on a Ø${h.pcd} pitch circle, through ${(h.to - h.from).toFixed(2)} mm.`);
    if (h.pcd / 2 + h.dia / 2 > Rmax + 1e-6) warnings.push(`The Ø${h.dia} holes on Ø${h.pcd} run past the outer diameter.`);
  }
  // axis along X, part above the ground plane
  return body.rotate(90, [0, 0, 0], [0, 1, 0]).translate([0, Rmax, Rmax]) as Shape3D;
}

/**
 * Fuse bodies whose faces almost touch (pieces built from neighbouring regions of a view can miss each other by a
 * fraction of a line width); OCC's fuzzy boolean treats gaps below `fuzz` mm as contact.
 */
function fuzzyFuse(parts: Shape3D[], fuzz: number): Shape3D | null {
  try {
    const oc = getOC() as unknown as {
      NCollection_List_TopoDS_Shape: new () => { Append: (s: unknown) => unknown; delete: () => void };
      BRepAlgoAPI_Fuse: new () => { SetArguments: (l: unknown) => void; SetTools: (l: unknown) => void; SetFuzzyValue: (f: number) => void; Build: (r: unknown) => void; HasErrors: () => boolean; Shape: () => unknown; delete: () => void };
      Message_ProgressRange: new () => { delete: () => void };
    };
    const a = new oc.NCollection_List_TopoDS_Shape(), t = new oc.NCollection_List_TopoDS_Shape();
    a.Append(parts[0].wrapped);
    for (const p of parts.slice(1)) t.Append(p.wrapped);
    const op = new oc.BRepAlgoAPI_Fuse();
    op.SetArguments(a);
    op.SetTools(t);
    op.SetFuzzyValue(fuzz);
    const pr = new oc.Message_ProgressRange();
    op.Build(pr);
    const res = op.HasErrors() ? null : (cast(op.Shape() as never) as Shape3D);
    pr.delete(); op.delete(); a.delete(); t.delete();
    return res;
  } catch {
    return null;
  }
}

function isValidShape(s: Shape3D): boolean {
  try {
    const oc = getOC() as unknown as { BRepCheck_Analyzer: new (s: unknown, g: boolean, p: boolean, e: boolean) => { IsValid: () => boolean; delete: () => void } };
    const an = new oc.BRepCheck_Analyzer(s.wrapped, true, false, false);
    const ok = an.IsValid();
    an.delete();
    return ok;
  } catch {
    return false;
  }
}

function finish(hull0: Shape3D, warnings: string[], report: string[], fuzz = 0.2): ReconResult & { _blob: Blob } {
  // pieces that touch but did not merge: try to join them, keeping a result only if it is valid and the volume is unchanged
  if (hull0.solids.length > 1) {
    const parts = hull0.solids;
    const v0 = parts.reduce((a, p) => a + Math.abs(measureVolume(p)), 0);
    const tries: [string, () => Shape3D | null][] = [
      ['shared faces', () => parts.slice(1).reduce<Shape3D>((acc, p) => acc.fuse(p, { optimisation: 'commonFace' }), parts[0])],
      ...[0.02, 0.05, fuzz].map((f) => [`gaps under ${f.toFixed(2)} mm`, () => fuzzyFuse(parts, f)] as [string, () => Shape3D | null]),
    ];
    for (const [how, mk] of tries) {
      let f: Shape3D | null = null;
      try { f = mk(); } catch { f = null; }
      if (!f || f.solids.length >= parts.length) continue;
      const v1 = Math.abs(measureVolume(f));
      if (Math.abs(v1 - v0) / v0 > 0.01 || !isValidShape(f)) continue;
      report.push(`${parts.length} pieces were joined into ${f.solids.length} bod${f.solids.length === 1 ? 'y' : 'ies'} (${how}).`);
      hull0 = f;
      break;
    }
  }
  // drop slivers (bodies under 0.5 % of the volume that boolean cuts can leave behind)
  let hull = hull0;
  const parts = hull0.solids;
  const vols = parts.map((p) => Math.abs(measureVolume(p)));
  const total = vols.reduce((a, b) => a + b, 0);
  const keep = parts.filter((_, i) => vols[i] >= 0.005 * total);
  const dropped = parts.length - keep.length;
  // describe the bodies before any compound is made: makeCompound consumes (deletes) the shapes it is given
  const bodyNotes = keep.length > 1
    ? keep.map((b, i) => {
        const bb = b.boundingBox.bounds;
        return `Body ${i + 1}: volume ${Math.abs(measureVolume(b)).toFixed(1)} mm³, from (${bb[0].map((v) => v.toFixed(1)).join(', ')}) to (${bb[1].map((v) => v.toFixed(1)).join(', ')}).`;
      })
    : [];
  if (dropped > 0 && keep.length) {
    hull = (keep.length === 1 ? keep[0] : makeCompound(keep.map((k) => k.clone() as Shape3D))) as Shape3D;
    report.push(`${dropped} tiny sliver bod${dropped === 1 ? 'y' : 'ies'} left by the cuts ${dropped === 1 ? 'was' : 'were'} removed.`);
  }
  report.push(...bodyNotes);
  if (keep.length > 1) warnings.push(`The model has ${keep.length} separate solid bodies. Check that this matches the drawing (one part is usually one body).`);
  const valid = isValidShape(hull);
  if (!valid) warnings.push('The geometry checker found invalid faces or edges: the STEP file may not open cleanly in CAD.');
  const bb = hull.boundingBox;
  const validation: Validation = { solids: keep.length || parts.length, dropped, volume: Math.abs(measureVolume(hull)), valid, bbox: [bb.width, bb.height, bb.depth] };
  const mesh = hull.mesh({ tolerance: 0.03, angularTolerance: 0.15 });
  if (!mesh.triangles.length) throw new Error('The views did not produce a solid. Check that the right views were picked.');
  const xs: number[] = [], ys: number[] = [], zs: number[] = [];
  for (let i = 0; i < mesh.vertices.length; i += 3) { xs.push(mesh.vertices[i]); ys.push(mesh.vertices[i + 1]); zs.push(mesh.vertices[i + 2]); }
  const rng = (a: number[]) => Math.max(...a) - Math.min(...a);
  return {
    stepText: '',
    meshes: [{ vertices: Array.from(mesh.vertices), normals: Array.from(mesh.normals), triangles: Array.from(mesh.triangles) }],
    bbox: [rng(xs), rng(ys), rng(zs)],
    warnings,
    report,
    validation,
    _blob: hull.blobSTEP(),
  };
}

export function buildFromViews(inp: ReconInput): ReconResult & { _blob: Blob } {
  const warnings: string[] = [];
  const report: string[] = [];
  if (inp.section) {
    const hull = buildTurned(inp.section, report, warnings);
    return finish(hull, warnings, report);
  }
  if (inp.profile) {
    const { outline, holes, length } = inp.profile;
    let hull = prism(outline, [0, length, 0], [1, 0, 0], [0, -1, 0], length);
    const b = bbox(outline);
    report.push(`Profile from the isometric view: ${(b.x1 - b.x0).toFixed(2)} wide x ${(b.y1 - b.y0).toFixed(2)} high, pushed back ${length.toFixed(2)} mm.`);
    holes.forEach((h, i) => {
      hull = hull.cut(makeCylinder(h.d / 2, length + 2, [h.c[0], -1, h.c[1]], [0, 1, 0]) as unknown as Shape3D) as Shape3D;
      report.push(`Hole ${i + 1} (through, assumed): diameter ${h.d.toFixed(2)} mm at (${h.c[0].toFixed(1)}, ${h.c[1].toFixed(1)}).`);
    });
    return finish(hull, warnings, report);
  }
  // regions are grown to the line centres plus a small overlap, so neighbouring regions fuse into one body;
  // the overlap is trimmed off the outside again below, so the solid measures line centre to line centre
  const over = 0.05;
  const g = inp.strokeMm / 2 + over;
  if (!inp.front.faces.length) throw new Error('No closed regions were found in the front view.');
  let front = norm(inp.front, g);
  const leftSide = inp.sideFrom === 'left';
  const topPlan = inp.planFrom === 'top';
  // a left view is the mirror image of a right view
  const mirrorA = (v: ViewMm): ViewMm => {
    const f = (l: V2[]) => l.map(([a, b]) => [-a, b] as V2);
    return { ...v, faces: v.faces.map(f), holes: v.holes.map(f), sil: v.sil ? f(v.sil) : v.sil };
  };
  let right = inp.right && inp.right.faces.length ? norm(leftSide ? mirrorA(inp.right) : inp.right, g) : undefined;
  let bottom = inp.bottom && inp.bottom.faces.length ? norm(inp.bottom, g, topPlan) : undefined;
  report.push(`Views read as: front${right ? `, ${leftSide ? 'left' : 'right'} side` : ''}${bottom ? `, ${topPlan ? 'top' : 'bottom'}` : ''}.`);
  // make the overall sizes match the printed ones exactly: the traced outlines are only as exact as the pixels,
  // so each axis is scaled by the (tiny) factor that brings the measured size onto the printed value
  if (inp.target && !inp.turned) {
    const mX = front.w - 2 * over, mZ = front.h - 2 * over;
    const mY = right ? right.w - 2 * over : bottom ? bottom.h - 2 * over : 0;
    const fac = (want: number | undefined, have: number, name: string, user?: boolean) => {
      if (!want || !(have > 0)) return 1;
      const s = want / have;
      if (user) {
        if (Math.abs(s - 1) > 1e-6) report.push(`${name[0].toUpperCase() + name.slice(1)} set to your ${want} mm (drawn ${have.toFixed(3)} mm).`);
        return s;
      }
      if (Math.abs(s - 1) > 0.03) {
        warnings.push(`The printed ${name} ${want} mm differs from the drawn ${name} ${have.toFixed(2)} mm by more than 3 %: the drawn size is kept. Check the dimension or the views.`);
        return 1;
      }
      if (Math.abs(s - 1) > 1e-6) report.push(`${name[0].toUpperCase() + name.slice(1)} set to the printed ${want} mm (drawn ${have.toFixed(3)} mm).`);
      return s;
    };
    const tu = inp.targetUser ?? {};
    const sX = fac(inp.target.W, mX, 'width', tu.W), sY = fac(inp.target.D, mY, 'depth', tu.D), sZ = fac(inp.target.H, mZ, 'height', tu.H);
    // each view is brought onto the printed size by its own measurement (views traced a hair apart would otherwise
    // leave a step where they meet); a view that disagrees by more than 3 % keeps the main view's factor
    const per = (want: number | undefined, s: number, have: number, user?: boolean) =>
      !want || s === 1 || !(have > 0) ? s : user || Math.abs(want / have - 1) <= 0.03 ? want / have : s;
    const sc = <T extends ViewMm & { w: number; h: number }>(v: T, sa: number, sb: number): T => {
      const f = (l: V2[]) => l.map(([a, b]) => [over + (a - over) * sa, over + (b - over) * sb] as V2);
      return { ...v, faces: v.faces.map(f), holes: v.holes.map(f), sil: v.sil ? f(v.sil) : v.sil, w: 2 * over + (v.w - 2 * over) * sa, h: 2 * over + (v.h - 2 * over) * sb };
    };
    const T = inp.target;
    front = sc(front, sX, sZ);
    if (right) right = sc(right, per(T.D, sY, right.w - 2 * over, tu.D), per(T.H, sZ, right.h - 2 * over, tu.H));
    if (bottom) bottom = sc(bottom, per(T.W, sX, bottom.w - 2 * over, tu.W), per(T.D, sY, bottom.h - 2 * over, tu.D));
  }
  const W = front.w, H = front.h;
  const D = right ? right.w : bottom ? bottom.h : inp.depth;
  if (!D || D <= 0) throw new Error('Depth is unknown: select a Right view or a Bottom view, or enter the depth.');
  report.push(`Overall size from the views: ${(W - 2 * over).toFixed(2)} x ${(D - 2 * over).toFixed(2)} x ${(H - 2 * over).toFixed(2)} mm (X width x Y depth x Z height).`);
  if (right && Math.abs(right.h - H) > Math.max(0.6, 0.03 * H)) warnings.push(`Right view height ${right.h.toFixed(1)} mm differs from front view height ${H.toFixed(1)} mm.`);
  if (bottom) {
    if (Math.abs(bottom.w - W) > Math.max(0.6, 0.03 * W)) warnings.push(`Bottom view width ${bottom.w.toFixed(1)} mm differs from front view width ${W.toFixed(1)} mm.`);
    if (right && Math.abs(bottom.h - D) > Math.max(0.6, 0.03 * D)) warnings.push(`Bottom view depth ${bottom.h.toFixed(1)} mm differs from right view width ${D.toFixed(1)} mm.`);
  }
  const E = 1;

  // depth occupancy of a front face, read from the right view (or the bottom view)
  const depthOf = (face: V2[]): Iv[] => {
    const b = bbox(face);
    let iv: Iv[] = [[-E, D + E]];
    const ts = [0.04, 0.25, 0.5, 0.75, 0.96];
    if (right) {
      for (const t of ts) {
        const c = coverView(right, b.y0 + (b.y1 - b.y0) * t, g);
        if (c.length) iv = intersectIv(iv, c);
      }
    } else if (bottom) {
      const sw: ViewMm = { faces: bottom.faces.map((f) => f.map(([x, y]) => [y, x] as V2)), holes: [], sil: bottom.sil ? bottom.sil.map(([x, y]) => [y, x] as V2) : null };
      for (const t of ts) {
        const c = coverView(sw, b.x0 + (b.x1 - b.x0) * t, g);
        if (c.length) iv = intersectIv(iv, c);
      }
    } else iv = [[0, D]];
    return (iv.length ? iv : [[0, D]]).map(([a0, a1]) => [Math.max(0, a0), Math.min(D, a1)] as Iv).filter(([a0, a1]) => a1 - a0 > 0.05);
  };

  const fuseAll = (shapes: Shape3D[]) => shapes.reduce((acc, s) => acc.fuse(s));
  /** prisms for a list of regions, skipping slivers that cannot be sketched */
  const safePrisms = (faces: V2[][], mk: (f: V2[]) => Shape3D) => {
    const out: Shape3D[] = [];
    for (const f of faces) {
      if (Math.abs(area(f)) < 1e-3) continue;
      try { out.push(mk(f)); } catch { /* skip */ }
    }
    if (!out.length) throw new Error('No usable regions in a view.');
    return out;
  };
  let hull: Shape3D;
  if (inp.turned) {
    // round part: revolve the front view's outer profile about the axis, then cut it with the front outline
    // (keeps slots, flats and other features that are not round)
    const alongZ = inp.turned === 'z';
    const L = alongZ ? H : W;
    const ax = alongZ ? W / 2 : H / 2;
    const swapped: ViewMm = { faces: front.faces.map((f) => f.map(([x, z]) => [z, x] as V2)), holes: [], sil: front.sil ? front.sil.map(([x, z]) => [z, x] as V2) : null };
    const n = 400;
    const raw: V2[] = [];
    for (let i = 0; i <= n; i++) {
      const t = Math.min(L - 1e-3, Math.max(1e-3, (L * i) / n));
      // sample a little above and below too: a drawn line across the part (a step or chamfer edge) is a gap
      // between regions and would otherwise pinch the profile to nothing there
      let r = 0;
      for (const dt of [0, -1.2 * g, 1.2 * g]) {
        const tt = Math.min(L - 1e-3, Math.max(1e-3, t + dt));
        for (const [a0, a1] of coverView(alongZ ? front : swapped, tt, g)) r = Math.max(r, Math.abs(a0 - ax), Math.abs(a1 - ax));
      }
      if (r > 0.05) raw.push([r, t]);
    }
    if (raw.length < 2) throw new Error('Could not read a profile from the front view for the round part.');
    // snap radii to diameters read from the drawing (within 6 %)
    const snapR = (r: number) => {
      let best = r, be = 0.06;
      for (const d of inp.snapDia ?? []) {
        const e = Math.abs(r - d / 2) / (d / 2);
        if (e < be) { be = e; best = d / 2; }
      }
      return best;
    };
    const prof = rdpOpen(raw, Math.max(0.02, g * 0.6)).map(([r, t]) => [snapR(r), t] as V2);
    const poly: V2[] = [[0, prof[0][1]], ...prof, [0, prof[prof.length - 1][1]]];
    report.push(`Round part: profile revolved about the ${alongZ ? 'vertical' : 'horizontal'} axis, largest diameter ${(2 * Math.max(...prof.map((p) => p[0]))).toFixed(2)} mm, length ${(prof[prof.length - 1][1] - prof[0][1]).toFixed(2)} mm.`);
    let pen = draw(alongZ ? poly[0] : [poly[0][1], poly[0][0]]);
    for (let i = 1; i < poly.length; i++) pen = pen.lineTo(alongZ ? poly[i] : [poly[i][1], poly[i][0]]);
    const origin: V3 = alongZ ? [ax, D / 2, 0] : [0, D / 2, ax];
    const sk = pen.close().sketchOnPlane(new Plane(origin, [1, 0, 0], [0, -1, 0]));
    const rev = sk.revolve(alongZ ? [0, 0, 1] : [1, 0, 0], { origin }) as unknown as Shape3D;
    // cut with the front outline (one closed silhouette keeps slots and flats without seams between regions);
    // without an outline, with the regions themselves
    let cutter: Shape3D | null = null;
    if (front.sil && front.sil.length >= 3) {
      try { cutter = prism(front.sil, [0, D + E, 0], [1, 0, 0], [0, -1, 0], D + 2 * E, g); } catch { cutter = null; }
    }
    // bridge the drawn-line gaps between neighbouring regions (a step or chamfer edge drawn across the part
    // separates two regions by a line width; left open, the solid would fall apart there)
    const bridges: V2[][] = [];
    const fb = front.faces.map(bbox);
    for (let i = 0; i < fb.length; i++) for (let j = 0; j < fb.length; j++) {
      if (i === j) continue;
      const A = fb[i], B = fb[j];
      const x0 = Math.max(A.x0, B.x0), x1 = Math.min(A.x1, B.x1), y0 = Math.max(A.y0, B.y0), y1 = Math.min(A.y1, B.y1);
      const gy = B.y0 - A.y1, gx = B.x0 - A.x1;
      if (x1 - x0 > 2 * g && gy > -g && gy < Math.max(1, 8 * g)) bridges.push([[x0 + g, A.y1 - g], [x1 - g, A.y1 - g], [x1 - g, B.y0 + g], [x0 + g, B.y0 + g]]);
      if (y1 - y0 > 2 * g && gx > -g && gx < Math.max(1, 8 * g)) bridges.push([[A.x1 - g, y0 + g], [B.x0 + g, y0 + g], [B.x0 + g, y1 - g], [A.x1 - g, y1 - g]]);
    }
    hull = rev.intersect(cutter ?? fuseAll(safePrisms([...front.faces, ...bridges], (f) => prism(f, [0, D + E, 0], [1, 0, 0], [0, -1, 0], D + 2 * E, g))));
  } else {
    // 1. front faces -> prisms over their depth ranges
    let body: Shape3D | null = null;
    const allIvs = front.faces.map((face) => depthOf(face));
    const sameIv = (a: Iv[], b: Iv[]) => a.length === b.length && a.every(([a0, a1], j) => Math.abs(a0 - b[j][0]) < 2 * g && Math.abs(a1 - b[j][1]) < 2 * g);
    // every region at the same depth: the lines between them are hidden or tangent edges, not steps. Building the
    // regions one by one would leave small notches where those lines meet the outline, so use the outline itself
    if (front.faces.length > 1 && front.sil && front.sil.length >= 3 && allIvs.every((iv) => sameIv(iv, allIvs[0]))) {
      for (const [y0, y1] of allIvs[0]) {
        const p = prism(front.sil, [0, y1, 0], [1, 0, 0], [0, -1, 0], y1 - y0);
        body = body ? body.fuse(p) : p;
      }
      report.push(`Front view: ${front.faces.length} regions all at depth ${allIvs[0].map(([a, c]) => `${a.toFixed(1)}-${c.toFixed(1)}`).join(', ')} mm (the lines between them are hidden or edge lines), built from the outline.`);
    }
    if (!body) front.faces.forEach((face, i) => {
      const ivs = allIvs[i];
      for (const [y0, y1] of ivs) {
        let p: Shape3D;
        try {
          p = prism(face, [0, y1, 0], [1, 0, 0], [0, -1, 0], y1 - y0, g);
        } catch {
          continue; // sliver that cannot be sketched
        }
        body = body ? body.fuse(p) : p;
      }
      report.push(`Front region ${i + 1}: depth ${ivs.map(([a, c]) => `${a.toFixed(1)}-${c.toFixed(1)}`).join(', ')} mm.`);
    });
    hull = body as unknown as Shape3D;

    // 2. trim with the other views (their regions extruded through the part)
    // (the outlines are grown to the line centres like the regions; the box below sets the exact outer size)
    if (right) hull = hull.intersect(right.sil ? prism(right.sil, [-E, 0, 0], [0, 1, 0], [1, 0, 0], W + 2 * E, g) : fuseAll(safePrisms(right.faces, (f) => prism(f, [-E, 0, 0], [0, 1, 0], [1, 0, 0], W + 2 * E, g))));
    if (bottom) hull = hull.intersect(bottom.sil ? prism(bottom.sil, [0, 0, -E], [1, 0, 0], [0, 0, 1], H + 2 * E, g) : fuseAll(safePrisms(bottom.faces, (f) => prism(f, [0, 0, -E], [1, 0, 0], [0, 0, 1], H + 2 * E, g))));
    // trim the overlap off the outer faces: the drawn outline's line centres are the true size
    hull = hull.intersect(makeBox([over, over, over], [W - over, D - over, H - over]) as unknown as Shape3D);
  }

  // 3. holes
  /** round -> true cylinder; otherwise the outline is extruded. axis: where the hole starts and which way it goes */
  const holeCut = (h: V2[], axis: 'front' | 'right' | 'bottom', len: number, label: string, dia?: number): Shape3D => {
    const c0 = asCircle(h);
    // a hole within a hair of the part's centre line is on it: tracing pixels cannot place it closer than that
    const [spanA, spanB] = axis === 'front' ? [W, H] : axis === 'right' ? [D, H] : [W, D];
    const mid = (v: number, span: number) => (!inp.turned && Math.abs(v - span / 2) < Math.max(0.15, 0.004 * span) ? span / 2 : v);
    const c = c0 ? { ...c0, c: [mid(c0.c[0], spanA), mid(c0.c[1], spanB)] as V2 } : null;
    if (c && c0 && (c.c[0] !== c0.c[0] || c.c[1] !== c0.c[1])) report.push(`${label}: centred on the part (it was drawn within ${Math.max(Math.abs(c.c[0] - c0.c[0]), Math.abs(c.c[1] - c0.c[1])).toFixed(2)} mm of the centre line).`);
    if (c) {
      const r = dia ? dia / 2 : c.r + g;
      const o = inp.turned ? 0 : over; // prismatic parts are moved to the origin at the end
      report.push(`${label}: diameter ${(2 * r).toFixed(2)} mm at (${(c.c[0] - o).toFixed(2)}, ${(c.c[1] - o).toFixed(2)}).`);
      if (axis === 'front') return makeCylinder(r, len, [c.c[0], -E, c.c[1]], [0, 1, 0]) as Shape3D;
      if (axis === 'right') return (leftSide ? makeCylinder(r, len, [-E, c.c[0], c.c[1]], [1, 0, 0]) : makeCylinder(r, len, [W + E, c.c[0], c.c[1]], [-1, 0, 0])) as Shape3D;
      return (topPlan ? makeCylinder(r, len, [c.c[0], c.c[1], H + E], [0, 0, -1]) : makeCylinder(r, len, [c.c[0], c.c[1], -E], [0, 0, 1])) as Shape3D;
    }
    report.push(`${label}: non-round opening.`);
    if (axis === 'front') return prism(h, [0, len - E, 0], [1, 0, 0], [0, -1, 0], len, g);
    if (axis === 'right') return prism(h, [leftSide ? -E : W + E - len, 0, 0], [0, 1, 0], [1, 0, 0], len, g);
    return prism(h, [0, 0, topPlan ? H + E - len : -E], [1, 0, 0], [0, 0, 1], len, g);
  };
  const dep = (v: ViewMm, i: number, full: number) => {
    const d = v.holeDepths?.[i];
    return d && d > 0 ? { len: d + E, label: `depth ${d} mm` } : { len: full + 2 * E, label: 'through' };
  };
  front.holes.forEach((h, i) => {
    const d = dep(front, i, D);
    hull = hull.cut(holeCut(h, 'front', d.len, `Front hole ${i + 1} (${d.label})`, front.holeDias?.[i]));
  });
  if (right) right.holes.forEach((h, i) => {
    const d = dep(right, i, W);
    hull = hull.cut(holeCut(h, 'right', d.len, `${leftSide ? 'Left' : 'Right'}-view hole ${i + 1} (${d.label})`, right.holeDias?.[i]));
  });
  if (bottom) bottom.holes.forEach((h, i) => {
    const d = dep(bottom, i, H);
    hull = hull.cut(holeCut(h, 'bottom', d.len, `${topPlan ? 'Top' : 'Bottom'} hole ${i + 1} (${d.label})`, bottom.holeDias?.[i]));
  });

  // a prismatic part was trimmed to start at (over, over, over): move it to the origin
  if (!inp.turned) hull = hull.translate([-over, -over, -over]) as Shape3D;
  return finish(hull, warnings, report, Math.max(0.05, 2 * g));
}

export async function buildFromViewsAsync(inp: ReconInput): Promise<ReconResult> {
  const { _blob, ...r } = buildFromViews(inp);
  // read the STEP file back and compare it with the model
  if (r.validation) {
    try {
      const back = (await importSTEP(_blob)) as Shape3D;
      const vol = Math.abs(measureVolume(back));
      const bb = back.boundingBox;
      const bbox = [bb.width, bb.height, bb.depth];
      const volDiffPct = r.validation.volume ? (Math.abs(vol - r.validation.volume) / r.validation.volume) * 100 : 100;
      const bboxDiff = Math.max(...bbox.map((v, i) => Math.abs(v - r.validation!.bbox[i])));
      const solids = back.solids.length;
      r.validation.step = { ok: volDiffPct < 0.1 && bboxDiff < 0.01 && solids === r.validation.solids, solids, volume: vol, volDiffPct, bboxDiff };
    } catch (e) {
      r.validation.step = { ok: false, solids: 0, volume: 0, volDiffPct: 100, bboxDiff: 0, error: String((e as Error).message || e) };
    }
  }
  return { ...r, stepText: await _blob.text() };
}
