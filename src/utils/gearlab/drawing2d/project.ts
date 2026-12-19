/**
 * Orthographic projection of a 3D model with visible / hidden edge separation.
 *
 *  - STEP (exact B-rep): OpenCascade hidden-line removal (HLRBRep), circles and arcs kept as true
 *    circles, cylinder axes read from the cylindrical faces for centre lines.
 *  - Meshes (STL / OBJ / glTF): feature edges (sharp creases, open borders, silhouettes) tested
 *    against a software depth buffer. Exact circles are not available; round loops are fitted.
 */
import { importSTEP, makeProjectedEdges, ProjectionCamera, type AnyShape } from 'replicad';
import { VIEW_FRAME, type Circle2, type ProjectedView, type ProjectionResult, type V2, type V3, type ViewId } from './types';

const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const upOf = (id: ViewId) => cross(VIEW_FRAME[id].n, VIEW_FRAME[id].x);

function boxOf(polys: V2[][], circles: Circle2[]) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of polys) for (const [x, y] of p) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  for (const c of circles) { x0 = Math.min(x0, c.c[0] - c.r); y0 = Math.min(y0, c.c[1] - c.r); x1 = Math.max(x1, c.c[0] + c.r); y1 = Math.max(y1, c.c[1] + c.r); }
  if (!isFinite(x0)) return { x0: 0, y0: 0, x1: 1, y1: 1 };
  return { x0, y0, x1, y1 };
}

/** Ramer-Douglas-Peucker for open polylines. */
function rdp(p: V2[], eps: number): V2[] {
  if (p.length < 3) return p;
  const keep = new Uint8Array(p.length);
  keep[0] = keep[p.length - 1] = 1;
  const st: [number, number][] = [[0, p.length - 1]];
  while (st.length) {
    const [a, b] = st.pop()!;
    const [ax, ay] = p[a], [bx, by] = p[b];
    const L = Math.hypot(bx - ax, by - ay) || 1e-12;
    let best = -1, bi = -1;
    for (let i = a + 1; i < b; i++) {
      const d = L > 1e-12 ? Math.abs((bx - ax) * (ay - p[i][1]) - (ax - p[i][0]) * (by - ay)) / L : Math.hypot(p[i][0] - ax, p[i][1] - ay);
      if (d > best) { best = d; bi = i; }
    }
    if (best > eps) { keep[bi] = 1; st.push([a, bi], [bi, b]); }
  }
  return p.filter((_, i) => keep[i]);
}

/** Join 2-point segments into polylines by shared end points. */
function chain(segs: [V2, V2][], tol: number): V2[][] {
  const key = (p: V2) => `${Math.round(p[0] / tol)},${Math.round(p[1] / tol)}`;
  const ends = new Map<string, number[]>();
  segs.forEach((s, i) => { for (const p of s) { const k = key(p); (ends.get(k) ?? ends.set(k, []).get(k)!).push(i); } });
  const used = new Uint8Array(segs.length);
  const out: V2[][] = [];
  const next = (p: V2) => (ends.get(key(p)) ?? []).find((j) => !used[j]);
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue;
    used[i] = 1;
    const line: V2[] = [segs[i][0], segs[i][1]];
    for (let dir = 0; dir < 2; dir++) {
      for (;;) {
        const tip = dir === 0 ? line[line.length - 1] : line[0];
        const j = next(tip);
        if (j === undefined) break;
        used[j] = 1;
        const [a, b] = segs[j];
        const far = key(a) === key(tip) ? b : a;
        if (dir === 0) line.push(far); else line.unshift(far);
      }
    }
    out.push(line);
  }
  return out;
}

/* ---------------------------------------------------------------- exact (STEP) ---------- */

function circleFrom3(a: V2, b: V2, c: V2): { c: V2; r: number } | null {
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
  if (Math.abs(d) < 1e-12) return null;
  const a2 = a[0] ** 2 + a[1] ** 2, b2 = b[0] ** 2 + b[1] ** 2, c2 = c[0] ** 2 + c[1] ** 2;
  const ux = (a2 * (b[1] - c[1]) + b2 * (c[1] - a[1]) + c2 * (a[1] - b[1])) / d;
  const uy = (a2 * (c[0] - b[0]) + b2 * (a[0] - c[0]) + c2 * (b[0] - a[0])) / d;
  return { c: [ux, uy], r: Math.hypot(a[0] - ux, a[1] - uy) };
}

type EdgeLike = { geomType: string; length: number; isClosed: boolean; pointAt: (t?: number) => { x: number; y: number; z: number } };

function edgeToGeometry(e: EdgeLike, tol: number, hidden: boolean, polys: V2[][], circles: Circle2[]) {
  const pt = (t: number): V2 => { const v = e.pointAt(t); return [v.x, v.y]; };
  const len = e.length;
  if (len < 1e-6) return;
  if (e.geomType === 'LINE') { polys.push([pt(0), pt(1)]); return; }
  if (e.geomType === 'CIRCLE') {
    const p0 = pt(0), pq = pt(0.25), pm = pt(0.5), p1 = pt(1);
    const cc = circleFrom3(p0, pq, pm);
    if (cc && cc.r > 1e-4) {
      const full = e.isClosed || (Math.hypot(p0[0] - p1[0], p0[1] - p1[1]) < 1e-6 && len > Math.PI * cc.r);
      if (full) { circles.push({ c: cc.c, r: cc.r, hidden }); return; }
      const ang = (p: V2) => Math.atan2(p[1] - cc.c[1], p[0] - cc.c[0]);
      let a0 = ang(p0), a1 = ang(p1);
      const am = ang(pm);
      const norm = (a: number) => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      // counter-clockwise from a0 must pass through the mid point; otherwise swap the ends
      if (norm(am - a0) > norm(a1 - a0)) [a0, a1] = [a1, a0];
      circles.push({ c: cc.c, r: cc.r, hidden, a0, a1 });
      return;
    }
  }
  const n = Math.max(2, Math.min(240, Math.ceil(len / tol)));
  const line: V2[] = [];
  for (let i = 0; i <= n; i++) line.push(pt(i / n));
  polys.push(line);
}

/** Arcs of one circle (a hole split into halves by a seam) are joined back into a full circle. */
function joinArcs(cs: Circle2[]): Circle2[] {
  const out: Circle2[] = [];
  const used = new Uint8Array(cs.length);
  const TWO = 2 * Math.PI;
  for (let i = 0; i < cs.length; i++) {
    if (used[i]) continue;
    const a = cs[i];
    if (a.a0 === undefined) { out.push(a); continue; }
    const grp = cs.map((c, j) => j).filter((j) => !used[j] && cs[j].a0 !== undefined && cs[j].hidden === a.hidden && Math.abs(cs[j].r - a.r) < 1e-4 * Math.max(1, a.r) && Math.hypot(cs[j].c[0] - a.c[0], cs[j].c[1] - a.c[1]) < 1e-4 * Math.max(1, a.r));
    // total angular coverage of the group
    const spans = grp.map((j) => { const c = cs[j]; let s0 = ((c.a0! % TWO) + TWO) % TWO; let d = (((c.a1! - c.a0!) % TWO) + TWO) % TWO; if (d < 1e-9) d = TWO; return [s0, s0 + d] as [number, number]; });
    const pieces: [number, number][] = [];
    for (const [s0, s1] of spans) { if (s1 > TWO) { pieces.push([s0, TWO], [0, s1 - TWO]); } else pieces.push([s0, s1]); }
    pieces.sort((p, q) => p[0] - q[0]);
    let cover = 0, end = 0;
    for (const [s0, s1] of pieces) { if (s1 <= end) continue; cover += s1 - Math.max(s0, end); end = s1; }
    if (grp.length > 1 && cover >= TWO - 1e-3) {
      grp.forEach((j) => (used[j] = 1));
      out.push({ c: a.c, r: a.r, hidden: a.hidden });
    } else { used[i] = 1; out.push(a); }
  }
  return out;
}

interface Face { geomType: string; orientation: string; edges: (EdgeLike & { isSame: (o: unknown) => boolean })[]; _geomAdaptor: () => unknown }

interface Cyl { loc: V3; dir: V3; r: number; t0: number; t1: number; hole: boolean; cap?: boolean; thru?: boolean }

function cylindersOf(shape: AnyShape): Cyl[] {
  const out: Cyl[] = [];
  const faces = (shape as unknown as { faces: Face[] }).faces;
  for (const f of faces) {
    if (f.geomType !== 'CYLINDRE') continue;
    try {
      const ad = f._geomAdaptor() as { Cylinder: () => { Axis: () => { Location: () => { X: () => number; Y: () => number; Z: () => number }; Direction: () => { X: () => number; Y: () => number; Z: () => number } }; Radius: () => number }; delete?: () => void };
      const cyl = ad.Cylinder();
      const ax = cyl.Axis();
      const L = ax.Location(), D = ax.Direction();
      const loc: V3 = [L.X(), L.Y(), L.Z()], dir: V3 = [D.X(), D.Y(), D.Z()];
      let t0 = Infinity, t1 = -Infinity;
      for (const e of f.edges) for (const t of [0, 0.5, 1]) {
        const v = e.pointAt(t);
        const s = (v.x - loc[0]) * dir[0] + (v.y - loc[1]) * dir[1] + (v.z - loc[2]) * dir[2];
        t0 = Math.min(t0, s); t1 = Math.max(t1, s);
      }
      if (isFinite(t0) && t1 - t0 > 1e-6) {
        const hole = f.orientation === 'backward';
        // a blind hole ends in a flat bottom: a plane face bounded by nothing but this hole's circle
        const cap = hole && faces.some((g) => g !== f && g.geomType === 'PLANE' && g.edges.length === 1 && f.edges.some((fe) => g.edges[0].isSame(fe)));
        out.push({ loc, dir, r: cyl.Radius(), t0, t1, hole, cap });
      }
      ad.delete?.();
    } catch { /* skip faces the adaptor cannot read */ }
  }
  // merge faces of the same cylinder (split seams, holes cut in two halves)
  const merged: Cyl[] = [];
  for (const c of out) {
    const m = merged.find((o) => Math.abs(Math.abs(dot(o.dir, c.dir)) - 1) < 1e-6 && Math.abs(o.r - c.r) < 1e-6 && (() => {
      const d: V3 = [c.loc[0] - o.loc[0], c.loc[1] - o.loc[1], c.loc[2] - o.loc[2]];
      const cr = cross(d, o.dir);
      return Math.hypot(...cr) < 1e-5;
    })());
    if (!m) { merged.push({ ...c }); continue; }
    m.cap = m.cap || c.cap;
    const s = dot([c.loc[0] - m.loc[0], c.loc[1] - m.loc[1], c.loc[2] - m.loc[2]], m.dir);
    const sg = Math.sign(dot(c.dir, m.dir));
    const a = s + sg * c.t0, b = s + sg * c.t1;
    m.t0 = Math.min(m.t0, a, b); m.t1 = Math.max(m.t1, a, b);
  }
  return merged;
}

/** Which cylinders are holes, and whether each (coaxial group) goes all the way through the part. */
function annotateHoles(cyls: Cyl[]) {
  if (cyls.length > 400) return;
  for (const c of cyls) {
    if (!c.hole) continue;
    const coax = cyls.filter((o) => o.hole && Math.abs(Math.abs(dot(o.dir, c.dir)) - 1) < 1e-6 && Math.hypot(...cross([o.loc[0] - c.loc[0], o.loc[1] - c.loc[1], o.loc[2] - c.loc[2]], c.dir)) < 1e-4);
    // the narrowest part of a hole goes THRU unless some part of it ends in a bottom; wider steps (counterbores) have their own depth
    c.thru = coax.every((o) => o.r >= c.r - 1e-9) && !coax.some((o) => o.cap);
  }
}

export async function projectStep(text: string, ids: ViewId[]): Promise<ProjectionResult> {
  const t0 = performance.now();
  const shape = await importSTEP(new Blob([text], { type: 'application/step' }));
  const bb = shape.boundingBox.bounds as [V3, V3];
  const diag = Math.hypot(bb[1][0] - bb[0][0], bb[1][1] - bb[0][1], bb[1][2] - bb[0][2]) || 1;
  const tol = diag / 500;
  const cyls = cylindersOf(shape);
  annotateHoles(cyls);
  const views: ProjectionResult['views'] = {};
  for (const id of ids) {
    const { n, x } = VIEW_FRAME[id];
    const cam = new ProjectionCamera([0, 0, 0], n, x);
    const { visible, hidden } = makeProjectedEdges(shape, cam, id !== 'iso');
    const vis: V2[][] = [], hid: V2[][] = [], circles: Circle2[] = [];
    for (const e of visible) edgeToGeometry(e as unknown as EdgeLike, tol, false, vis, circles);
    for (const e of hidden) edgeToGeometry(e as unknown as EdgeLike, tol, true, hid, circles);
    cam.delete();
    const up = upOf(id);
    const axes: [V2, V2][] = [];
    if (id !== 'iso') {
      for (const c of cyls) {
        if (Math.abs(dot(c.dir, n)) > 1e-3) continue;
        const p0: V3 = [c.loc[0] + c.dir[0] * c.t0, c.loc[1] + c.dir[1] * c.t0, c.loc[2] + c.dir[2] * c.t0];
        const p1: V3 = [c.loc[0] + c.dir[0] * c.t1, c.loc[1] + c.dir[1] * c.t1, c.loc[2] + c.dir[2] * c.t1];
        const a: V2 = [dot(p0, x), dot(p0, up)], b: V2 = [dot(p1, x), dot(p1, up)];
        if (!axes.some(([q0, q1]) => (Math.hypot(q0[0] - a[0], q0[1] - a[1]) < 1e-4 && Math.hypot(q1[0] - b[0], q1[1] - b[1]) < 1e-4) || (Math.hypot(q0[0] - b[0], q0[1] - b[1]) < 1e-4 && Math.hypot(q1[0] - a[0], q1[1] - a[1]) < 1e-4))) axes.push([a, b]);
      }
    }
    const joined = joinArcs(circles);
    circles.length = 0;
    circles.push(...joined);
    if (id !== 'iso') {
      for (const ci of circles) {
        if (ci.a0 !== undefined) continue;
        const m = cyls.find((c) => c.hole && Math.abs(dot(c.dir, n)) > 0.9999 && Math.abs(c.r - ci.r) < 1e-3 * ci.r + 1e-4 && Math.hypot(dot(c.loc, x) - ci.c[0], dot(c.loc, up) - ci.c[1]) < 1e-3 * Math.max(1, ci.r));
        if (!m) continue;
        ci.hole = true;
        if (m.thru) ci.thru = true; else ci.depth = m.t1 - m.t0;
      }
    }
    const merge = (polys: V2[][]) => chain(polys.flatMap((p) => p.slice(1).map((q, i) => [p[i], q] as [V2, V2])), tol * 0.05).map((p) => rdp(p, tol * 0.02));
    const v = merge(vis);
    // hidden lines are kept only where they are needed: the walls of holes and bores seen from the side
    const bands: { a: V2; u: V2; nrm: V2; len: number; r: number }[] = [];
    if (id !== 'iso') {
      for (const c of cyls) {
        if (!c.hole || Math.abs(dot(c.dir, n)) > 1e-3) continue;
        const p0: V3 = [c.loc[0] + c.dir[0] * c.t0, c.loc[1] + c.dir[1] * c.t0, c.loc[2] + c.dir[2] * c.t0];
        const p1: V3 = [c.loc[0] + c.dir[0] * c.t1, c.loc[1] + c.dir[1] * c.t1, c.loc[2] + c.dir[2] * c.t1];
        const A: V2 = [dot(p0, x), dot(p0, up)], B: V2 = [dot(p1, x), dot(p1, up)];
        const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
        if (L < 1e-6) continue;
        const u: V2 = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
        bands.push({ a: A, u, nrm: [-u[1], u[0]], len: L, r: c.r });
      }
    }
    const onBand = (p: V2, q: V2) => bands.some((bd) => [p, q].every((pt) => {
      const dx = pt[0] - bd.a[0], dy = pt[1] - bd.a[1];
      const along = dx * bd.u[0] + dy * bd.u[1], off = Math.abs(dx * bd.nrm[0] + dy * bd.nrm[1]);
      return Math.abs(off - bd.r) < tol * 0.5 + 1e-3 * bd.r && along > -tol && along < bd.len + tol;
    }));
    const hAll = merge(hid);
    const h: V2[][] = id === 'iso' ? [] : hAll.flatMap((poly) => {
      // split each polyline into the runs of segments that lie on a hole wall
      const runs: V2[][] = [];
      let cur: V2[] = [];
      for (let i = 1; i < poly.length; i++) {
        if (onBand(poly[i - 1], poly[i])) { if (!cur.length) cur.push(poly[i - 1]); cur.push(poly[i]); } else if (cur.length) { runs.push(cur); cur = []; }
      }
      if (cur.length) runs.push(cur);
      return runs;
    });
    // hidden circles (a bore behind another) only when they are real holes seen end-on
    for (let i = circles.length - 1; i >= 0; i--) {
      const ci = circles[i];
      if (!ci.hidden) continue;
      if (id === 'iso' || !cyls.some((c) => c.hole && Math.abs(dot(c.dir, n)) > 0.9999 && Math.abs(c.r - ci.r) < 1e-3 * ci.r + 1e-4 && Math.hypot(dot(c.loc, x) - ci.c[0], dot(c.loc, up) - ci.c[1]) < 1e-3 * Math.max(1, ci.r))) circles.splice(i, 1);
    }
    views[id] = { id, visible: v, hidden: h, circles, axes, box: boxOf(v, circles.filter((c) => !c.hidden)) };
  }
  const faces = (shape as unknown as { faces: unknown[] }).faces.length;
  shape.delete();
  return { source: 'brep', views, bbox3: { min: bb[0], max: bb[1] }, notes: [], stats: { faces, cylinders: cyls.length, ms: performance.now() - t0 } };
}

/* ---------------------------------------------------------------- mesh -------------------- */

export function projectMesh(pos: Float32Array, ids: ViewId[]): ProjectionResult {
  const t0 = performance.now();
  const nTri0 = Math.floor(pos.length / 9);
  if (!nTri0) throw new Error('The model has no triangles.');
  let mn: V3 = [Infinity, Infinity, Infinity], mx: V3 = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], pos[i + k]); mx[k] = Math.max(mx[k], pos[i + k]); }
  const diag = Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) || 1;
  // weld vertices
  const q = diag * 1e-6;
  const vmap = new Map<string, number>();
  const V: number[] = [];
  const T: number[] = [];
  for (let t = 0; t < nTri0; t++) {
    const ids3: number[] = [];
    for (let k = 0; k < 3; k++) {
      const o = t * 9 + k * 3;
      const key = `${Math.round(pos[o] / q)},${Math.round(pos[o + 1] / q)},${Math.round(pos[o + 2] / q)}`;
      let vi = vmap.get(key);
      if (vi === undefined) { vi = V.length / 3; vmap.set(key, vi); V.push(pos[o], pos[o + 1], pos[o + 2]); }
      ids3.push(vi);
    }
    if (ids3[0] === ids3[1] || ids3[1] === ids3[2] || ids3[0] === ids3[2]) continue;
    T.push(...ids3);
  }
  const nv = V.length / 3, nt = T.length / 3;
  const P = (i: number): V3 => [V[i * 3], V[i * 3 + 1], V[i * 3 + 2]];
  const FN: V3[] = [];
  for (let t = 0; t < nt; t++) {
    const a = P(T[t * 3]), b = P(T[t * 3 + 1]), c = P(T[t * 3 + 2]);
    const nrm = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]);
    const l = Math.hypot(...nrm) || 1;
    FN.push([nrm[0] / l, nrm[1] / l, nrm[2] / l]);
  }
  const edges = new Map<number, number[]>();
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) {
    const a = T[t * 3 + k], b = T[t * 3 + ((k + 1) % 3)];
    const key = Math.min(a, b) * nv + Math.max(a, b);
    (edges.get(key) ?? edges.set(key, []).get(key)!).push(t);
  }
  const cosCrease = Math.cos((20 * Math.PI) / 180);
  const crease: number[] = [], smooth: number[] = [];
  for (const [key, fs] of edges) {
    if (fs.length !== 2 || dot(FN[fs[0]], FN[fs[1]]) < cosCrease) crease.push(key);
    else smooth.push(key);
  }
  const views: ProjectionResult['views'] = {};
  const notes: string[] = ['Mesh model: edges come from facet geometry. Round holes are fitted from facets and marked ≈.'];
  for (const id of ids) {
    const { n, x } = VIEW_FRAME[id];
    const up = upOf(id);
    const PX = new Float64Array(nv), PY = new Float64Array(nv), PD = new Float64Array(nv);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < nv; i++) {
      const p = P(i);
      PX[i] = dot(p, x); PY[i] = dot(p, up); PD[i] = dot(p, n);
      x0 = Math.min(x0, PX[i]); y0 = Math.min(y0, PY[i]); x1 = Math.max(x1, PX[i]); y1 = Math.max(y1, PY[i]);
    }
    const cell = Math.max(x1 - x0, y1 - y0) / 1200 || 1;
    const GW = Math.ceil((x1 - x0) / cell) + 4, GH = Math.ceil((y1 - y0) / cell) + 4;
    const zb = new Float32Array(GW * GH).fill(-Infinity);
    const gx = (v: number) => (v - x0) / cell + 2, gy = (v: number) => (v - y0) / cell + 2;
    for (let t = 0; t < nt; t++) {
      const a = T[t * 3], b = T[t * 3 + 1], c = T[t * 3 + 2];
      const ax = gx(PX[a]), ay = gy(PY[a]), bx = gx(PX[b]), by = gy(PY[b]), cx = gx(PX[c]), cy = gy(PY[c]);
      const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (Math.abs(area) < 1e-12) continue;
      const i0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), i1 = Math.min(GW - 1, Math.ceil(Math.max(ax, bx, cx)));
      const j0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), j1 = Math.min(GH - 1, Math.ceil(Math.max(ay, by, cy)));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = i + 0.5, py = j + 0.5;
        const w0 = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / area;
        const w1 = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / area;
        const w2 = 1 - w0 - w1;
        if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
        const d = w0 * PD[a] + w1 * PD[b] + w2 * PD[c];
        const k = j * GW + i;
        if (d > zb[k]) zb[k] = d;
      }
    }
    const eps = cell * 2 + diag * 1e-4;
    const isVis = (px: number, py: number, d: number) => {
      const i = Math.floor(gx(px)), j = Math.floor(gy(py));
      let m = Infinity;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const ii = i + di, jj = j + dj;
        if (ii < 0 || jj < 0 || ii >= GW || jj >= GH) { m = -Infinity; continue; }
        m = Math.min(m, zb[jj * GW + ii]);
      }
      return d >= m - eps;
    };
    // candidate edges: creases + silhouettes for this direction
    const cand: number[] = [...crease];
    for (const key of smooth) {
      const fs = edges.get(key)!;
      if (Math.sign(dot(FN[fs[0]], n)) !== Math.sign(dot(FN[fs[1]], n))) cand.push(key);
    }
    const visSeg: [V2, V2][] = [], hidSeg: [V2, V2][] = [];
    for (const key of cand) {
      const a = Math.floor(key / nv), b = key - a * nv;
      const ax = PX[a], ay = PY[a], bx = PX[b], by = PY[b];
      const L = Math.hypot(bx - ax, by - ay);
      if (L < cell * 0.25) continue;
      const ns = Math.max(1, Math.ceil(L / (cell * 0.7)));
      const cls: boolean[] = [];
      for (let s = 0; s < ns; s++) {
        const t = (s + 0.5) / ns;
        cls.push(isVis(ax + (bx - ax) * t, ay + (by - ay) * t, PD[a] + (PD[b] - PD[a]) * t));
      }
      // drop one-sample flickers
      for (let s = 1; s < ns - 1; s++) if (cls[s - 1] === cls[s + 1] && cls[s] !== cls[s - 1]) cls[s] = cls[s - 1];
      let s0 = 0;
      for (let s = 1; s <= ns; s++) {
        if (s < ns && cls[s] === cls[s0]) continue;
        const p: V2 = [ax + ((bx - ax) * s0) / ns, ay + ((by - ay) * s0) / ns], r: V2 = [ax + ((bx - ax) * s) / ns, ay + ((by - ay) * s) / ns];
        (cls[s0] ? visSeg : hidSeg).push([p, r]);
        s0 = s;
      }
    }
    const tol = cell * 0.3;
    const vis = chain(visSeg, tol).map((p) => rdp(p, cell * 0.25));
    const hid = id === 'iso' ? [] : chain(hidSeg, tol).map((p) => rdp(p, cell * 0.25));
    // fit circles to closed round loops
    const circles: Circle2[] = [];
    const fit = (polys: V2[][], hidden: boolean) => polys.filter((p) => {
      if (id === 'iso' || p.length < 10) return true;
      const f = p[0], l = p[p.length - 1];
      if (Math.hypot(f[0] - l[0], f[1] - l[1]) > cell * 2) return true;
      let cx = 0, cy = 0;
      for (const [u, v] of p) { cx += u; cy += v; }
      cx /= p.length; cy /= p.length;
      const ds = p.map(([u, v]) => Math.hypot(u - cx, v - cy));
      const r = ds.reduce((s, d) => s + d, 0) / ds.length;
      if (r < cell * 3 || Math.max(...ds.map((d) => Math.abs(d - r))) > Math.max(0.03 * r, cell)) return true;
      circles.push({ c: [cx, cy], r, hidden, approx: true });
      return false;
    });
    const v2 = fit(vis, false), h2 = fit(hid, true);
    views[id] = { id, visible: v2, hidden: h2, circles, axes: [], box: { x0, y0, x1, y1 } };
  }
  return { source: 'mesh', views, bbox3: { min: mn, max: mx }, notes, stats: { triangles: nt, ms: performance.now() - t0 } };
}
