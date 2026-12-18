/**
 * Automatic dimension extraction from the projected views.
 *
 * Every physical quantity is dimensioned once, in the first selected view that shows it:
 *  overall sizes, hole / boss diameters (with THRU or depth), radii, slot width and length,
 *  hole centre positions and step lengths as chained dimensions, pitch circles with their angles,
 *  and angles of sloped edges. Placement is done later (sheet.ts), where nothing may overlap.
 */
import { VIEW_FRAME, VIEW_LABEL, type Circle2, type ProjectedView, type ProjectionResult, type V2, type V3, type ViewId } from './types';

export type Detail = 'overall' | 'standard' | 'full';
export type Side = 'top' | 'bottom' | 'left' | 'right';
export type DimKind = 'lin' | 'dia' | 'rad' | 'pcd' | 'ang';

export interface Dim {
  id: string;
  view: ViewId;
  kind: DimKind;
  /** mm or degrees */
  value: number;
  label: string;
  what: string;
  approx: boolean;
  /** linear: measured along dir between p1 and p2 (view mm); r1/r2 = cross-range of the feature at each end */
  dir?: 'h' | 'v';
  p1?: V2;
  p2?: V2;
  r1?: [number, number];
  r2?: [number, number];
  side?: Side;
  /** placed close to its feature (slots) instead of in the outer rows */
  local?: boolean;
  /** leader dims: circle / arc / pitch circle */
  c?: V2;
  r?: number;
  a0?: number;
  a1?: number;
  /** angular dims: reference radius as a fraction of the pitch-circle radius (otherwise a fixed sheet size) */
  frac?: boolean;
  prio: number;
}

export const ORTHO: ViewId[] = ['front', 'top', 'right', 'left', 'bottom', 'rear'];
export const fmt = (v: number) => `${+v.toFixed(2)}`;
const TWO = 2 * Math.PI;
const norm = (a: number) => ((a % TWO) + TWO) % TWO;
const cross3 = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Which model axis (0 X, 1 Y, 2 Z) and sign each view direction maps to. */
function axesOf(id: ViewId) {
  const { n, x } = VIEW_FRAME[id];
  const up = cross3(n, x);
  const pick = (v: V3) => { const i = v.findIndex((c) => Math.abs(c) > 0.5); return { i, s: Math.sign(v[i]) || 1 }; };
  return { x: pick(x), y: pick(up) };
}

function spanOf(a: Circle2) {
  const d = norm((a.a1 ?? 0) - (a.a0 ?? 0));
  return d < 1e-9 ? TWO : d;
}

interface Item { v: number; rng: [number, number]; prio: number; datum?: boolean }

export function buildDims(proj: ProjectionResult, views: ViewId[], detail: Detail): Dim[] {
  const out: Dim[] = [];
  const sel = ORTHO.filter((v) => views.includes(v) && proj.views[v]);
  if (!sel.length) return out;
  const mesh = proj.source === 'mesh';
  const seen = new Set<string>();
  const V = (id: ViewId) => proj.views[id] as ProjectedView;
  const std = detail !== 'overall';
  const full = detail === 'full';
  const sigLin = (id: ViewId, dir: 'h' | 'v', a: number, b: number) => {
    const ax = axesOf(id)[dir === 'h' ? 'x' : 'y'];
    const m1 = ax.s * a, m2 = ax.s * b;
    return `L${ax.i}:${Math.min(m1, m2).toFixed(2)}:${Math.max(m1, m2).toFixed(2)}`;
  };
  const addLin = (d: Omit<Dim, 'kind' | 'label' | 'approx' | 'value'> & { approx?: boolean }) => {
    const dir = d.dir!;
    const a = dir === 'h' ? d.p1![0] : d.p1![1], b = dir === 'h' ? d.p2![0] : d.p2![1];
    const sg = sigLin(d.view, dir, a, b);
    if (Math.abs(b - a) < 0.3 || seen.has(sg)) return false;
    seen.add(sg);
    const value = Math.abs(b - a);
    out.push({ ...d, kind: 'lin', value, label: `${d.approx ? '≈' : ''}${fmt(value)}`, approx: !!d.approx });
    return true;
  };

  /* ---- overall sizes ---- */
  for (const id of sel) {
    const b = V(id).box;
    const axn = (i: number) => ['X', 'Y', 'Z'][i];
    const ax = axesOf(id);
    addLin({ id: `${id}-w`, view: id, dir: 'h', p1: [b.x0, b.y0], p2: [b.x1, b.y0], r1: [b.y0, b.y1], r2: [b.y0, b.y1], side: 'bottom', what: `Overall ${axn(ax.x.i)} length`, prio: 0 });
    addLin({ id: `${id}-h`, view: id, dir: 'v', p1: [b.x0, b.y0], p2: [b.x0, b.y1], r1: [b.x0, b.x1], r2: [b.x0, b.x1], side: 'left', what: `Overall ${axn(ax.y.i)} length`, prio: 0 });
  }
  if (!std) return out;

  /* ---- slots and arcs ---- */
  const slotArcs = new Set<Circle2>();
  const doneArc: number[] = [];
  const tolR = (r: number) => Math.max(0.005, r * 0.01);
  for (const id of sel) {
    const pv = V(id);
    const arcs = pv.circles.filter((c) => c.a0 !== undefined && !c.hidden);
    for (let i = 0; i < arcs.length; i++) for (let j = i + 1; j < arcs.length; j++) {
      const A = arcs[i], B = arcs[j];
      if (slotArcs.has(A) || slotArcs.has(B) || Math.abs(A.r - B.r) > tolR(A.r)) continue;
      if (Math.abs(spanOf(A) - Math.PI) > 0.12 || Math.abs(spanOf(B) - Math.PI) > 0.12) continue;
      const dx = B.c[0] - A.c[0], dy = B.c[1] - A.c[1], L = Math.hypot(dx, dy);
      if (L < 1e-6) continue;
      const mA = (A.a0 ?? 0) + spanOf(A) / 2, mB = (B.a0 ?? 0) + spanOf(B) / 2;
      if (Math.cos(mA) * dx + Math.sin(mA) * dy > -0.97 * L || Math.cos(mB) * dx + Math.sin(mB) * dy < 0.97 * L) continue;
      const vertical = Math.abs(dx) < 1e-3 * L, horizontal = Math.abs(dy) < 1e-3 * L;
      if (!vertical && !horizontal) continue;
      slotArcs.add(A); slotArcs.add(B);
      const r = A.r, x0 = Math.min(A.c[0], B.c[0]) - (horizontal ? r : r), x1 = Math.max(A.c[0], B.c[0]) + r, y0 = Math.min(A.c[1], B.c[1]) - r, y1 = Math.max(A.c[1], B.c[1]) + r;
      const xs = horizontal ? [x0, x1] : [A.c[0] - r, A.c[0] + r], ys = vertical ? [y0, y1] : [A.c[1] - r, A.c[1] + r];
      const k = `${fmt(2 * r)}x${fmt(L + 2 * r)}`;
      if (seen.has(`S${k}`)) continue;
      seen.add(`S${k}`);
      // width across the slot (local, above or below), length along it (local, left or right)
      const wDir: 'h' | 'v' = vertical ? 'h' : 'v', lDir: 'h' | 'v' = vertical ? 'v' : 'h';
      const mk = (dir: 'h' | 'v', lo: number, hi: number, what: string) => {
        const p1: V2 = dir === 'h' ? [lo, ys[1]] : [xs[1], lo], p2: V2 = dir === 'h' ? [hi, ys[1]] : [xs[1], hi];
        out.push({ id: `${id}-slot${k}-${dir}${what[0]}`, view: id, kind: 'lin', dir, p1, p2, r1: dir === 'h' ? [ys[0], ys[1]] : [xs[0], xs[1]], r2: dir === 'h' ? [ys[0], ys[1]] : [xs[0], xs[1]], side: dir === 'h' ? 'top' : 'right', local: true, value: hi - lo, label: `${mesh ? '≈' : ''}${fmt(hi - lo)}`, what: `Slot ${what} (${fmt(2 * r)} × ${fmt(L + 2 * r)})`, approx: mesh, prio: 3 });
      };
      mk(wDir, wDir === 'h' ? xs[0] : ys[0], wDir === 'h' ? xs[1] : ys[1], 'width');
      mk(lDir, lDir === 'h' ? xs[0] : ys[0], lDir === 'h' ? xs[1] : ys[1], 'length');
    }
    for (const a of arcs) {
      if (slotArcs.has(a) || doneArc.some((r) => Math.abs(r - a.r) < tolR(r))) continue;
      const same = arcs.filter((o) => !slotArcs.has(o) && Math.abs(o.r - a.r) < tolR(a.r));
      doneArc.push(a.r);
      out.push({ id: `${id}-r${fmt(a.r)}`, view: id, kind: 'rad', value: a.r, label: `${a.approx ? '≈' : ''}R${fmt(a.r)}${same.length > 1 ? ' TYP' : ''}`, what: `Radius R${fmt(a.r)}${same.length > 1 ? ` (${same.length} places)` : ''}`, approx: !!a.approx, c: a.c, r: a.r, a0: a.a0, a1: a.a1, prio: 4 });
    }
  }

  /* ---- diameters ---- */
  const doneR: number[] = [];
  const holeSets: { view: ViewId; cs: Circle2[] }[] = [];
  for (const pass of [false, true]) {
    for (const id of sel) {
      const fullC = V(id).circles.filter((c) => c.a0 === undefined && c.hidden === pass);
      const groups: Circle2[][] = [];
      for (const c of fullC) {
        const g = groups.find((gr) => Math.abs(gr[0].r - c.r) < tolR(c.r));
        if (g) { if (!g.some((o) => Math.hypot(o.c[0] - c.c[0], o.c[1] - c.c[1]) < 1e-3)) g.push(c); } else groups.push([c]);
      }
      for (const g of groups) {
        holeSets.push({ view: id, cs: g });
        if (doneR.some((r) => Math.abs(r - g[0].r) < tolR(r))) continue;
        doneR.push(g[0].r);
        const c0 = g[0];
        const tail = c0.thru ? ' THRU' : c0.depth ? ` ↓${fmt(c0.depth)}` : '';
        out.push({ id: `${id}-d${fmt(c0.r * 2)}`, view: id, kind: 'dia', value: c0.r * 2, label: `${g.length > 1 ? `${g.length}× ` : ''}${g.some((q) => q.approx) ? '≈' : ''}Ø${fmt(c0.r * 2)}${tail}`, what: `${pass ? 'Hidden hole' : c0.hole ? 'Hole' : 'Circle'} Ø${fmt(c0.r * 2)}${g.length > 1 ? ` (${g.length}×)` : ''}${tail}`, approx: g.some((q) => q.approx), c: c0.c, r: c0.r, prio: 2 });
      }
    }
  }

  /* ---- pitch circles around a central circle, with the angles between the holes ---- */
  const pcdDone = new Set<string>();
  for (const id of sel) {
    const fullC: Circle2[] = [];
    for (const c of V(id).circles) if (c.a0 === undefined && !fullC.some((o) => Math.abs(o.r - c.r) < 1e-3 && Math.hypot(o.c[0] - c.c[0], o.c[1] - c.c[1]) < 1e-3)) fullC.push(c);
    const centres: Circle2[] = [];
    for (const c of fullC) if (!centres.some((o) => Math.hypot(o.c[0] - c.c[0], o.c[1] - c.c[1]) < 1e-3)) centres.push(c);
    for (const ctr of centres) {
      const rest = fullC.filter((c) => Math.hypot(c.c[0] - ctr.c[0], c.c[1] - ctr.c[1]) > 1e-3);
      const byR = new Map<string, Circle2[]>();
      for (const c of rest) { const k = c.r.toFixed(2); (byR.get(k) ?? byR.set(k, []).get(k)!).push(c); }
      for (const grp of byR.values()) {
        if (grp.length < 3) continue;
        const dist = grp.map((c) => Math.hypot(c.c[0] - ctr.c[0], c.c[1] - ctr.c[1]));
        const R = dist.reduce((a, b) => a + b, 0) / dist.length;
        if (R < grp[0].r * 1.5 || dist.some((d) => Math.abs(d - R) > 0.005 * R + 0.01)) continue;
        const key = `${R.toFixed(2)}:${grp[0].r.toFixed(2)}:${grp.length}`;
        if (pcdDone.has(key)) continue;
        pcdDone.add(key);
        const angs = grp.map((c) => norm(Math.atan2(c.c[1] - ctr.c[1], c.c[0] - ctr.c[0]))).sort((a, b) => a - b);
        const gaps = angs.map((a, i) => (i + 1 < angs.length ? angs[i + 1] - a : angs[0] + TWO - a));
        const equal = gaps.every((g) => Math.abs(g - gaps[0]) < 0.01);
        out.push({ id: `${id}-pcd${fmt(2 * R)}`, view: id, kind: 'pcd', value: 2 * R, label: `${mesh ? '≈' : ''}Ø${fmt(2 * R)} PCD${equal ? ' EQ SP' : ''}`, what: `Pitch circle Ø${fmt(2 * R)} (${grp.length} holes)`, approx: mesh, c: ctr.c, r: R, a0: angs[gaps.indexOf(Math.max(...gaps))] + Math.max(...gaps) / 2, prio: 3 });
        if (!full) continue;
        const skip = equal ? 1 : gaps.indexOf(Math.max(...gaps));
        gaps.forEach((g, i) => {
          if (equal ? i > 0 : i === skip) return;
          const deg = (g * 180) / Math.PI;
          out.push({ id: `${id}-pa${fmt(2 * R)}-${i}`, view: id, kind: 'ang', value: deg, label: `${mesh ? '≈' : ''}${fmt(deg)}°`, what: `Angle between holes on Ø${fmt(2 * R)} (${fmt(deg)}°)`, approx: mesh, c: ctr.c, r: R, a0: angs[i], a1: angs[i] + g, frac: true, prio: 5 });
        });
      }
    }
  }

  /* ---- positions and steps as chained dimensions ---- */
  for (const id of sel) {
    const pv = V(id), b = pv.box;
    const w = b.x1 - b.x0, h = b.y1 - b.y0, minLen = Math.max(1.5, 0.12 * Math.max(w, h));
    const xs: Item[] = [{ v: b.x0, rng: [b.y0, b.y1], prio: 9, datum: true }, { v: b.x1, rng: [b.y0, b.y1], prio: 9, datum: true }];
    const ys: Item[] = [{ v: b.y0, rng: [b.x0, b.x1], prio: 9, datum: true }, { v: b.y1, rng: [b.x0, b.x1], prio: 9, datum: true }];
    for (const c of pv.circles) {
      if (c.a0 !== undefined) continue;
      xs.push({ v: c.c[0], rng: [c.c[1] - c.r, c.c[1] + c.r], prio: c.hidden ? 5 : 8 });
      ys.push({ v: c.c[1], rng: [c.c[0] - c.r, c.c[0] + c.r], prio: c.hidden ? 5 : 8 });
    }
    for (const a of slotArcs) {
      if (!pv.circles.includes(a)) continue;
      xs.push({ v: a.c[0], rng: [a.c[1] - a.r, a.c[1] + a.r], prio: 7 });
      ys.push({ v: a.c[1], rng: [a.c[0] - a.r, a.c[0] + a.r], prio: 7 });
    }
    if (full) {
      for (const poly of pv.visible) for (let i = 1; i < poly.length; i++) {
        const [p, q] = [poly[i - 1], poly[i]];
        const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy);
        if (L < minLen) continue;
        if (Math.abs(dx) <= L * 0.01) xs.push({ v: (p[0] + q[0]) / 2, rng: [Math.min(p[1], q[1]), Math.max(p[1], q[1])], prio: 3 });
        else if (Math.abs(dy) <= L * 0.01) ys.push({ v: (p[1] + q[1]) / 2, rng: [Math.min(p[0], q[0]), Math.max(p[0], q[0])], prio: 3 });
      }
    }
    const chainOf = (items: Item[], dir: 'h' | 'v') => {
      const tol = Math.max(0.05, 0.002 * Math.max(w, h));
      const m: Item[] = [];
      for (const it of items.sort((p, q) => p.v - q.v)) {
        const last = m[m.length - 1];
        if (last && Math.abs(last.v - it.v) < tol) {
          if (it.prio > last.prio) { last.prio = it.prio; last.v = it.v; }
          last.rng = [Math.min(last.rng[0], it.rng[0]), Math.max(last.rng[1], it.rng[1])];
          last.datum = last.datum || it.datum;
        } else m.push({ ...it });
      }
      // edges that sit almost on a hole centre, datum or other more important item are not dimensioned again
      const sep = Math.max(0.3, 0.015 * Math.max(w, h));
      for (let i = m.length - 1; i >= 0; i--) {
        const it = m[i];
        if (it.datum || it.prio >= 7) continue;
        if (m.some((o, j) => j !== i && (o.prio > it.prio || (o.prio === it.prio && j < i)) && Math.abs(o.v - it.v) < sep)) m.splice(i, 1);
      }
      // too many: keep the datums and the most important items
      const inner = m.filter((i) => !i.datum);
      if (inner.length > 10) {
        const keepers = new Set([...inner].sort((p, q) => q.prio - p.prio || (q.rng[1] - q.rng[0]) - (p.rng[1] - p.rng[0])).slice(0, 10));
        for (let i = m.length - 1; i >= 0; i--) if (!m[i].datum && !keepers.has(m[i])) m.splice(i, 1);
      }
      if (m.filter((i) => !i.datum).length === 0) return;
      for (let i = 0; i + 1 < m.length; i++) {
        const A = m[i], B = m[i + 1];
        if (dir === 'h') addLin({ id: `${id}-cx${i}`, view: id, dir, p1: [A.v, A.rng[1]], p2: [B.v, B.rng[1]], r1: A.rng, r2: B.rng, side: 'top', what: `Position X ${fmt(A.v - b.x0)} → ${fmt(B.v - b.x0)}`, approx: mesh && !A.datum && !B.datum, prio: 1 });
        else addLin({ id: `${id}-cy${i}`, view: id, dir, p1: [A.rng[1], A.v], p2: [B.rng[1], B.v], r1: A.rng, r2: B.rng, side: 'right', what: `Position Y ${fmt(A.v - b.y0)} → ${fmt(B.v - b.y0)}`, approx: mesh && !A.datum && !B.datum, prio: 1 });
      }
    };
    chainOf(xs, 'h');
    chainOf(ys, 'v');
  }

  /* ---- angles of sloped edges ---- */
  if (full) {
    const doneAng: number[] = [];
    for (const id of sel) {
      const pv = V(id), diag = Math.hypot(pv.box.x1 - pv.box.x0, pv.box.y1 - pv.box.y0);
      let n = 0;
      for (const poly of pv.visible) for (let i = 1; i < poly.length && n < 4; i++) {
        const [p, q] = [poly[i - 1], poly[i]];
        const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy);
        if (L < 0.08 * diag) continue;
        let th = Math.atan2(dy, dx);
        if (th < 0) th += Math.PI;
        const deg = (th * 180) / Math.PI;
        if (Math.min(deg % 90, 90 - (deg % 90)) < 1.5) continue;
        const nearH = deg < 45 || deg > 135;
        const val = nearH ? Math.min(deg, 180 - deg) : Math.abs(90 - deg);
        if (doneAng.some((a) => Math.abs(a - val) < 0.2)) continue;
        doneAng.push(val);
        const lo = p[1] <= q[1] ? p : q, hi = p[1] <= q[1] ? q : p;
        const ae = Math.atan2(hi[1] - lo[1], hi[0] - lo[0]);
        const ar = nearH ? (hi[0] >= lo[0] ? 0 : Math.PI) : Math.PI / 2;
        out.push({ id: `${id}-ang${fmt(val)}`, view: id, kind: 'ang', value: val, label: `${mesh ? '≈' : ''}${fmt(val)}°`, what: `Angle of sloped edge (${fmt(val)}°)`, approx: mesh, c: lo, a0: Math.min(ar, ae), a1: Math.max(ar, ae), prio: 5 });
        n++;
      }
    }
  }
  return out.sort((a, b) => a.prio - b.prio);
}

export { VIEW_LABEL };
