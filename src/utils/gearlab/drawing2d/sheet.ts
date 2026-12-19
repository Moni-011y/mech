/**
 * Engineering sheet: view layout (first / third angle), dimension placement without overlaps,
 * centre lines, border and title block. Everything is produced as drawing primitives in sheet
 * millimetres (y up); the SVG, DXF and PDF writers turn them into files.
 */
import { buildDims, fmt, type Detail, type Dim, type Side } from './dimensions';
import { inflate, Occupancy, overlaps, type Rect, type Seg } from './place';
import { VIEW_LABEL, type ProjectedView, type ProjectionResult, type V2, type ViewId } from './types';

export { buildDims, fmt };
export type { Detail, Dim };

export type Layer = 'VISIBLE' | 'HIDDEN' | 'CENTER' | 'DIMENSIONS' | 'ANNOTATIONS' | 'BORDER' | 'TITLE';
export type Prim =
  | { k: 'line'; pts: V2[]; layer: Layer; view?: ViewId; dim?: string }
  | { k: 'circle'; c: V2; r: number; a0?: number; a1?: number; layer: Layer; view?: ViewId; dim?: string }
  | { k: 'text'; p: V2; s: string; h: number; layer: Layer; anchor: 'start' | 'middle' | 'end'; ang?: number; bold?: boolean; view?: ViewId; dim?: string }
  | { k: 'solid'; pts: V2[]; layer: Layer; view?: ViewId; dim?: string };

export type SheetSize = 'A4' | 'A3' | 'A2' | 'A1';
export const SHEETS: Record<SheetSize, [number, number]> = { A4: [297, 210], A3: [420, 297], A2: [594, 420], A1: [841, 594] };
export const SCALES = [10, 5, 2.5, 2, 1.5, 1.25, 1, 1 / 1.25, 1 / 1.5, 0.5, 0.4, 1 / 3, 0.25, 0.2, 0.1, 0.05, 0.04, 0.02, 0.01, 0.005];
export const scaleLabel = (s: number) => (s >= 1 ? `${+s.toFixed(2)}:1` : `1:${+(1 / s).toFixed(2)}`);

export interface TitleInfo { name: string; number: string; material: string; drawnBy: string; date: string }
export interface SheetSettings {
  size: SheetSize;
  projection: 'third' | 'first';
  scale: number | 'auto';
  views: ViewId[];
  hidden: boolean;
  /** views that show hidden lines (they are needed in the side views, rarely elsewhere) */
  hiddenViews: ViewId[];
  centre: boolean;
  dims: boolean;
  detail: Detail;
  offsets: Partial<Record<ViewId, V2>>;
  title: TitleInfo;
  dimEdits: Record<string, { text?: string; off?: boolean }>;
}

/* ---------------------------------------------------------------- text metrics ------------ */

const CW: Record<string, number> = { ' ': 278, '.': 278, ',': 278, '-': 333, ':': 278, '/': 278, '(': 333, ')': 333, 'Ø': 778, '×': 584, '°': 400, '≈': 584, '±': 584, '↓': 584, x: 500, i: 222, l: 222, I: 278, j: 222, f: 278, t: 278, r: 333, m: 833, w: 722, M: 833, W: 944 };
export const FONT_K = 1 / 0.718; // font size from cap height
export function textWidth(s: string, h: number, bold = false) {
  let w = 0;
  for (const ch of s) w += CW[ch] ?? (/[0-9]/.test(ch) ? 556 : /[A-Z]/.test(ch) ? 680 : 556);
  return (w / 1000) * h * FONT_K * (bold ? 1.06 : 1);
}

/* ---------------------------------------------------------------- layout constants -------- */

const TB_W = 180, TB_H = 32;
const DIM_H = 3.5, GAP = 8;
const TIER0 = 8, TIER = 7.5;
const spaceOf = (t: number) => (t > 0 ? TIER0 + (t - 1) * TIER + 5 : 0);
const SIDES: Side[] = ['top', 'bottom', 'left', 'right'];

const GRID: Record<'third' | 'first', Partial<Record<ViewId, [number, number]>>> = {
  third: { top: [1, 0], front: [1, 1], bottom: [1, 2], left: [0, 1], right: [2, 1], rear: [3, 1], iso: [2, 0] },
  first: { bottom: [1, 0], front: [1, 1], top: [1, 2], right: [0, 1], left: [2, 1], rear: [3, 1], iso: [2, 0] },
};

export interface SheetOut {
  prims: Prim[];
  W: number;
  H: number;
  scale: number;
  viewBoxes: Partial<Record<ViewId, { x0: number; y0: number; x1: number; y1: number }>>;
  warnings: string[];
  size: SheetSize;
  /** dimensions that could not be placed without touching something */
  crowded: string[];
}

/* ---------------------------------------------------------------- outer dimension rows ---- */

interface OuterPlan { tier: Map<string, number>; count: Record<Side, number> }

/** Short dimensions go in the row nearest the part; dimensions whose spans (or texts) collide get their own rows. */
function planOuter(ds: Dim[], s: number, text: (d: Dim) => string): OuterPlan {
  const tier = new Map<string, number>();
  const count: Record<Side, number> = { top: 0, bottom: 0, left: 0, right: 0 };
  for (const side of SIDES) {
    const list = ds
      .filter((d) => d.kind === 'lin' && !d.local && d.side === side)
      .map((d) => {
        const a = d.dir === 'h' ? d.p1![0] : d.p1![1], b = d.dir === 'h' ? d.p2![0] : d.p2![1];
        const lo = Math.min(a, b) * s, hi = Math.max(a, b) * s;
        const half = Math.max((hi - lo) / 2, (textWidth(text(d), DIM_H) + 5) / 2);
        const mid = (lo + hi) / 2;
        return { d, lo: mid - half, hi: mid + half, span: hi - lo };
      })
      .sort((p, q) => p.span - q.span);
    const rows: { lo: number; hi: number }[][] = [];
    for (const it of list) {
      let t = 0;
      for (;; t++) {
        const row = (rows[t] ??= []);
        if (!row.some((q) => it.lo < q.hi - 0.3 && it.hi > q.lo + 0.3)) { row.push(it); break; }
      }
      tier.set(it.d.id, t);
    }
    count[side] = rows.length;
  }
  return { tier, count };
}

/* ---------------------------------------------------------------- render ------------------ */

/** Auto scale picks the largest scale at which every dimension finds a free spot; if none does, the next larger sheet is tried. */
export function renderSheet(proj: ProjectionResult, st: SheetSettings, allDims: Dim[]): SheetOut {
  if (st.scale !== 'auto') return renderOnce(proj, st, allDims);
  const sizes = (Object.keys(SHEETS) as SheetSize[]).filter((z) => SHEETS[z][0] >= SHEETS[st.size][0]);
  let best: SheetOut | null = null;
  for (const size of sizes) {
    for (const sc of SCALES) {
      const out = renderOnce(proj, { ...st, size, scale: sc }, allDims);
      const fits = !out.warnings.some((w) => w.startsWith('The views do not fit'));
      if (!fits) continue;
      if (!out.crowded.length) {
        // fine fit: enlarge the views until the sheet is full (still no overlaps)
        let good = out;
        const hi0 = SCALES[SCALES.indexOf(sc) - 1];
        if (hi0) {
          let lo = sc, hi = hi0;
          for (let i = 0; i < 7; i++) {
            const mid = (lo + hi) / 2;
            const t = renderOnce(proj, { ...st, size, scale: mid }, allDims);
            if (!t.warnings.some((w) => w.startsWith('The views do not fit')) && !t.crowded.length) { good = t; lo = mid; } else hi = mid;
          }
        }
        if (size !== st.size) good.warnings.unshift(`Sheet enlarged to ${size} so that all dimensions fit without overlapping.`);
        return good;
      }
      if (!best || out.crowded.length < best.crowded.length) best = out;
    }
  }
  return best ?? renderOnce(proj, st, allDims);
}

function renderOnce(proj: ProjectionResult, st: SheetSettings, allDims: Dim[]): SheetOut {
  const [W, H] = SHEETS[st.size];
  const prims: Prim[] = [];
  const warnings: string[] = [];
  const crowded: string[] = [];
  const fx0 = 20, fy0 = 10, fx1 = W - 10, fy1 = H - 10;
  const views = st.views.filter((v) => proj.views[v]);
  const text = (d: Dim) => st.dimEdits[d.id]?.text || d.label;
  const dims = st.dims ? allDims.filter((d) => views.includes(d.view) && !st.dimEdits[d.id]?.off) : [];
  const isOuter = (d: Dim) => d.kind === 'lin' && !d.local;

  const margin = (id: ViewId, s: number) => {
    const ds = dims.filter((d) => d.view === id);
    const plan = planOuter(ds, s, text);
    const lead = ds.some((d) => !isOuter(d)) ? 30 : 0;
    return { plan, b: spaceOf(plan.count.bottom) + 12 + (lead ? 6 : 0), t: spaceOf(plan.count.top) + (lead ? 9 : 0) + 3, l: spaceOf(plan.count.left) + lead + 3, r: spaceOf(plan.count.right) + lead + 3 };
  };
  const grid = GRID[st.projection];
  const sizeOf = (id: ViewId) => { const b = proj.views[id]!.box; return [b.x1 - b.x0, b.y1 - b.y0]; };
  const layout = (s: number) => {
    const colW = [0, 0, 0, 0], rowH = [0, 0, 0];
    for (const id of views) {
      const [c, r] = grid[id]!;
      const [w, h] = sizeOf(id);
      const m = margin(id, s);
      colW[c] = Math.max(colW[c], s * w + m.l + m.r);
      rowH[r] = Math.max(rowH[r], s * h + m.t + m.b);
    }
    const used = (a: number[]) => a.reduce((t, v) => t + (v > 0 ? v + GAP : 0), 0) - GAP;
    return { colW, rowH, tw: used(colW), th: used(rowH) };
  };
  const availW = fx1 - fx0 - 6, availH = fy1 - fy0 - TB_H - 6;
  let s = typeof st.scale === 'number' ? st.scale : SCALES[SCALES.length - 1];
  if (st.scale === 'auto') {
    for (const c of SCALES) { const L = layout(c); if (L.tw <= availW && L.th <= availH) { s = c; break; } }
  }
  const L = layout(s);
  if (L.tw > availW + 0.5 || L.th > availH + 0.5) warnings.push(`The views do not fit on ${st.size} at ${scaleLabel(s)}: choose a smaller scale or a larger sheet.`);
  const ox = fx0 + 3 + Math.max(0, (availW - L.tw) / 2);
  const oyTop = fy1 - 3 - Math.max(0, (availH - L.th) / 2);
  const colX = (c: number) => { let x = ox; for (let i = 0; i < c; i++) if (L.colW[i] > 0) x += L.colW[i] + GAP; return x; };
  const rowY = (r: number) => { let y = oyTop; for (let i = 0; i < r; i++) if (L.rowH[i] > 0) y -= L.rowH[i] + GAP; return y; };
  const centre = new Map<ViewId, V2>();
  const off = (id: ViewId): V2 => st.offsets[id] ?? [0, 0];
  for (const id of views) {
    const [c, r] = grid[id]!;
    const m = margin(id, s);
    const x = colX(c) + m.l + (L.colW[c] - m.l - m.r) / 2;
    const y = rowY(r) - m.t - (L.rowH[r] - m.t - m.b) / 2;
    const fo = off('front');
    let dx = 0, dy = 0;
    if (id === 'iso') [dx, dy] = off('iso');
    else {
      dx = fo[0]; dy = fo[1];
      if (id === 'top' || id === 'bottom') dy += off(id)[1];
      if (id === 'left' || id === 'right' || id === 'rear') dx += off(id)[0];
    }
    centre.set(id, [x + dx, y + dy]);
  }

  /* ---- geometry, view boxes, occupancy ---- */
  const occ = new Occupancy();
  const forbid: { rect: Rect; owner?: ViewId }[] = [];
  const viewBoxes: SheetOut['viewBoxes'] = {};
  const T = new Map<ViewId, (p: V2) => V2>();
  for (const id of views) {
    const pv = proj.views[id]!;
    const C = centre.get(id)!;
    const bc: V2 = [(pv.box.x0 + pv.box.x1) / 2, (pv.box.y0 + pv.box.y1) / 2];
    const S = (p: V2): V2 => [C[0] + s * (p[0] - bc[0]), C[1] + s * (p[1] - bc[1])];
    T.set(id, S);
    const vb = { x0: S([pv.box.x0, 0])[0], x1: S([pv.box.x1, 0])[0], y0: S([0, pv.box.y0])[1], y1: S([0, pv.box.y1])[1] };
    viewBoxes[id] = vb;
    const n0 = prims.length;
    drawView(prims, pv, id, S, s, st);
    for (let i = n0; i < prims.length; i++) {
      const q = prims[i];
      if (q.k === 'line' && q.layer === 'CENTER') for (let j = 1; j < q.pts.length; j++) occ.addGeo(q.pts[j - 1], q.pts[j]);
    }
    for (const d of dims) {
      if (d.view !== id || d.kind !== 'pcd') continue;
      const C = S(d.c!), rr = d.r! * s;
      for (let k = 0; k < 48; k++) occ.addGeo([C[0] + rr * Math.cos((k * Math.PI) / 24), C[1] + rr * Math.sin((k * Math.PI) / 24)], [C[0] + rr * Math.cos(((k + 1) * Math.PI) / 24), C[1] + rr * Math.sin(((k + 1) * Math.PI) / 24)]);
    }
    forbid.push({ rect: inflate({ x0: vb.x0, y0: vb.y0, x1: vb.x1, y1: vb.y1 }, 0.5), owner: id });
    const polys = [...pv.visible, ...(showHidden(st, id) ? pv.hidden : [])];
    for (const p of polys) for (let i = 1; i < p.length; i++) occ.addGeo(S(p[i - 1]), S(p[i]));
    for (const c of pv.circles) {
      if (c.hidden && !showHidden(st, id)) continue;
      const a0 = c.a0 ?? 0, span = c.a0 === undefined ? 2 * Math.PI : (((c.a1! - c.a0) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) || 2 * Math.PI;
      const n = Math.max(12, Math.min(72, Math.ceil((span * c.r * s) / 1.2)));
      let prev: V2 | null = null;
      for (let i = 0; i <= n; i++) {
        const a = a0 + (span * i) / n;
        const q = S([c.c[0] + c.r * Math.cos(a), c.c[1] + c.r * Math.sin(a)]);
        if (prev) occ.addGeo(prev, q);
        prev = q;
      }
    }
  }
  forbid.push({ rect: { x0: fx1 - TB_W - 1, y0: fy0, x1: fx1, y1: fy0 + TB_H + 1 } });
  forbid.push({ rect: { x0: fx0, y0: fy0, x1: fx0 + 100, y1: fy0 + 12 } });

  /* ---- view labels ---- */
  for (const id of views) {
    const vb = viewBoxes[id]!, m = margin(id, s);
    const ly = vb.y0 - m.b + 2.5;
    const lab = VIEW_LABEL[id], mx = (vb.x0 + vb.x1) / 2;
    prims.push({ k: 'text', p: [mx, ly], s: lab, h: 3.5, layer: 'ANNOTATIONS', anchor: 'middle', bold: true, view: id });
    const tw = textWidth(lab, 3.5, true);
    occ.rects.push({ x0: mx - tw / 2, x1: mx + tw / 2, y0: ly - 0.8, y1: ly + 3.5 + 0.5 });
    if (id === 'iso') prims.push({ k: 'text', p: [mx, ly - 5], s: `SCALE ${scaleLabel(s)}`, h: 2.5, layer: 'ANNOTATIONS', anchor: 'middle', view: id });
  }

  /* ---- outer dimension rows (deterministic) ---- */
  for (const id of views) {
    const vb = viewBoxes[id]!, S = T.get(id)!, m = margin(id, s);
    for (const d of dims.filter((q) => q.view === id && isOuter(q))) {
      const t = m.plan.tier.get(d.id) ?? 0;
      const dist = TIER0 + t * TIER;
      const side = d.side!;
      const pos = side === 'bottom' ? vb.y0 - dist : side === 'top' ? vb.y1 + dist : side === 'left' ? vb.x0 - dist : vb.x1 + dist;
      const g = linearGeom(d, S, side, pos, text(d));
      prims.push(...g.prims);
      occ.rects.push(g.rect);
      occ.segs.push(...g.segs);
    }
  }

  /* ---- leaders, radii, angles, slot dimensions: best free spot for each ---- */
  let lastTC = 0;
  const costText = (r: Rect, own_: ViewId, onModelOk = false) => {
    const own = own_;
    let c = 0;
    if (r.x0 < fx0 + 1.5 || r.x1 > fx1 - 1.5 || r.y0 < fy0 + 1.5 || r.y1 > fy1 - 1.5) c += 1e6;
    for (const f of forbid) if (f.owner !== own_ && overlaps(r, f.rect)) c += 1e6;
    c += 1e5 * occ.rectHits(r);
    c += 2e4 * Math.min(6, occ.geoInRect(r));
    // dimension text stays off the part: it must lie outside the view's outline box
    const ob = viewBoxes[own_];
    if (ob && overlaps(r, ob)) c += onModelOk ? 40 : 1e5;
    lastTC = c;
    return c;
  };
  const costLine = (pts: V2[]) => {
    let c = 0;
    for (let i = 1; i < pts.length; i++) c += 35 * Math.min(6, occ.geoCross(pts[i - 1], pts[i])) + 3e3 * occ.segHits(pts[i - 1], pts[i]);
    return c;
  };
  const rectAround = (x: number, y: number, tw: number): Rect => ({ x0: x - tw / 2 - 0.5, x1: x + tw / 2 + 0.5, y0: y - DIM_H / 2 - 0.7, y1: y + DIM_H / 2 + 0.7 });
  const leaders = dims.filter((d) => !isOuter(d)).sort((a, b) => a.prio - b.prio || b.value - a.value);
  for (const d of leaders) {
    const id = d.view, S = T.get(id)!, label = text(d), tw = textWidth(label, DIM_H);
    let best: { cost: number; tc: number; prims: Prim[]; rect: Rect; segs: Seg[] } | null = null;
    const take = (c: { cost: number; prims: Prim[]; rect: Rect; segs: Seg[] }) => { if (!best || c.cost < best.cost) best = { ...c, tc: lastTC }; };

    if (d.kind === 'lin') {
      // slot width / length, close to the slot
      const horiz = d.dir === 'h';
      const sa = S(d.p1!), sb = S(d.p2!);
      const lo = horiz ? S([0, d.r1![0]])[1] : S([d.r1![0], 0])[0], hi = horiz ? S([0, d.r1![1]])[1] : S([d.r1![1], 0])[0];
      for (const side of horiz ? (['top', 'bottom'] as Side[]) : (['right', 'left'] as Side[])) for (const dist of [4, 7, 11, 16, 22, 30, 40]) {
        const sgn = side === 'top' || side === 'right' ? 1 : -1;
        const edge = sgn > 0 ? hi : lo;
        const pos = edge + sgn * dist;
        const g = linearGeom({ ...d, side }, S, side, pos, label, [sa, sb]);
        const dl = g.segs[g.segs.length - 1];
        const lineCost = costLine([dl[0], dl[1]]);
        take({ cost: costText(g.rect, id) + lineCost + dist * 0.7 + (sgn < 0 ? 1 : 0), prims: g.prims, rect: g.rect, segs: g.segs });
      }
    } else if (d.kind === 'ang') {
      const V = S(d.c!);
      const a0 = d.a0!, a1 = d.a1!;
      const mid = (a0 + a1) / 2;
      const base = d.frac ? d.r! * s : 0;
      const radii = d.frac ? [0.45, 0.6, 0.75, 0.9, 0.3, 1.25, 1.5, 1.8, 2.2].map((f) => Math.max(6, base * f)) : [9, 13, 18, 24, 32];
      radii.forEach((rr, i) => {
        const arcPts: V2[] = [];
        for (let k = 0; k <= 12; k++) { const a = a0 + ((a1 - a0) * k) / 12; arcPts.push([V[0] + rr * Math.cos(a), V[1] + rr * Math.sin(a)]); }
        const ext0: Seg = [V, [V[0] + (rr + 3) * Math.cos(a0), V[1] + (rr + 3) * Math.sin(a0)]];
        const ext1: Seg = [V, [V[0] + (rr + 3) * Math.cos(a1), V[1] + (rr + 3) * Math.sin(a1)]];
        for (const out of [1, -1]) {
          const tr = rr + (out > 0 ? 3.5 + tw / 2 * Math.abs(Math.cos(mid)) + 1 : -3.5 - tw / 2 * Math.abs(Math.cos(mid)));
          if (tr < 2) continue;
          const tp: V2 = [V[0] + tr * Math.cos(mid), V[1] + tr * Math.sin(mid)];
          const rect = rectAround(tp[0], tp[1], tw);
          const cost = costText(rect, id, true) + costLine(arcPts) + costLine(ext0) + costLine(ext1) + i * 2 + (out < 0 ? 4 : 0);
          const pr: Prim[] = [
            { k: 'circle', c: V, r: rr, a0, a1, layer: 'DIMENSIONS', view: id, dim: d.id },
            { k: 'line', pts: [ext0[0], ext0[1]], layer: 'DIMENSIONS', view: id, dim: d.id },
            { k: 'line', pts: [ext1[0], ext1[1]], layer: 'DIMENSIONS', view: id, dim: d.id },
            { k: 'text', p: [tp[0], tp[1] - DIM_H / 2], s: label, h: DIM_H, layer: 'DIMENSIONS', anchor: 'middle', view: id, dim: d.id },
          ];
          arrow(pr, arcPts[0], [Math.sin(a0), -Math.cos(a0)], id, d.id);
          arrow(pr, arcPts[12], [-Math.sin(a1), Math.cos(a1)], id, d.id);
          take({ cost, prims: pr, rect, segs: [...arcPts.slice(1).map((q, k) => [arcPts[k], q] as Seg), ext0, ext1] });
        }
      });
    } else {
      // diameter, radius, pitch circle: a leader to the circle or arc
      const C = S(d.c!), rs = d.r! * s;
      type Dir = { anchor: number; th: number; pen: number; inward: boolean };
      const dirs: Dir[] = [];
      const push = (anchor: number, th: number, pen: number, inward = false) => dirs.push({ anchor, th, pen, inward });
      if (d.kind === 'dia') {
        [45, 135, -45, -135, 90, -90, 0, 180, 60, 120, -60, -120, 30, 150, -30, -150].forEach((deg, i) => push((deg * Math.PI) / 180, (deg * Math.PI) / 180, i * 2.5));
      } else if (d.kind === 'pcd') {
        const th0 = d.a0 ?? 0;
        [0, 0.35, -0.35, 0.7, -0.7].forEach((o, i) => { push(th0 + o, th0 + o, i * 2); push(th0 + o, th0 + o, i * 2 + 7, true); });
      } else {
        const span = (((d.a1! - d.a0!) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) || 2 * Math.PI;
        const m0 = d.a0! + span / 2;
        [0, 0.3, -0.3].forEach((f, i) => {
          for (const o of [0, 0.5, -0.5]) { push(m0 + f * span, m0 + f * span + o, i * 2 + Math.abs(o) * 4); push(m0 + f * span, m0 + f * span + o, i * 2 + 9 + Math.abs(o) * 4, true); }
        });
      }
      for (const dr of dirs) {
        const ap: V2 = d.kind === 'dia' && rs < 1.2 ? C : [C[0] + rs * Math.cos(dr.anchor), C[1] + rs * Math.sin(dr.anchor)];
        const sgn = dr.inward ? -1 : 1;
        const u: V2 = [sgn * Math.cos(dr.th), sgn * Math.sin(dr.th)];
        const vb = viewBoxes[id]!;
        const tx = u[0] > 1e-6 ? (vb.x1 - ap[0]) / u[0] : u[0] < -1e-6 ? (vb.x0 - ap[0]) / u[0] : Infinity;
        const ty = u[1] > 1e-6 ? (vb.y1 - ap[1]) / u[1] : u[1] < -1e-6 ? (vb.y0 - ap[1]) / u[1] : Infinity;
        const exit = Math.max(0, Math.min(tx, ty));
        for (const Ld of [3, 6, 10, 15, 21].map((e) => exit + e)) {
          const el: V2 = [ap[0] + u[0] * Ld, ap[1] + u[1] * Ld];
          const sx = u[0] >= -0.05 ? 1 : -1;
          const end: V2 = [el[0] + sx * 3, el[1]];
          const rect: Rect = sx > 0 ? { x0: end[0] + 0.6, x1: end[0] + 1.6 + tw, y0: end[1] - DIM_H / 2 - 0.7, y1: end[1] + DIM_H / 2 + 0.7 } : { x0: end[0] - 1.6 - tw, x1: end[0] - 0.6, y0: end[1] - DIM_H / 2 - 0.7, y1: end[1] + DIM_H / 2 + 0.7 };
          const cost = costText(rect, id) + costLine([ap, el, end]) + Ld * 0.6 + dr.pen;
          const pr: Prim[] = [{ k: 'line', pts: [ap, el, end], layer: 'DIMENSIONS', view: id, dim: d.id }, { k: 'text', p: [sx > 0 ? end[0] + 1 : end[0] - 1, end[1] - DIM_H / 2], s: label, h: DIM_H, layer: 'DIMENSIONS', anchor: sx > 0 ? 'start' : 'end', view: id, dim: d.id }];
          arrow(pr, ap, [-u[0], -u[1]], id, d.id);
          if (d.kind === 'pcd') pr.unshift({ k: 'circle', c: C, r: rs, layer: 'CENTER', view: id, dim: d.id });
          take({ cost, prims: pr, rect, segs: [[ap, el], [el, end]] });
        }
      }
    }
    if (best) {
      const b = best as { cost: number; tc: number; prims: Prim[]; rect: Rect; segs: Seg[] };
      if (b.tc >= (d.kind === 'ang' ? 1e5 : 1e4)) crowded.push(d.what);
      prims.push(...b.prims);
      occ.rects.push(b.rect);
      occ.segs.push(...b.segs);
    }
  }
  if (crowded.length) warnings.push(`${crowded.length} dimension${crowded.length > 1 ? 's' : ''} had no free spot and touch something else (${crowded.slice(0, 3).join(', ')}${crowded.length > 3 ? ', …' : ''}). Use a larger sheet, a smaller scale, or untick some dimensions.`);

  drawBorder(prims, W, H, fx0, fy0, fx1, fy1);
  drawTitle(prims, st, s, fx1, fy0, proj);
  const notes = ['UNLESS OTHERWISE SPECIFIED: DIMENSIONS IN mm', proj.source === 'brep' ? 'GEOMETRY: EXACT (STEP B-REP)' : 'GEOMETRY: MESH (≈ = FITTED / MEASURED FROM FACETS)'];
  notes.forEach((t, i) => prims.push({ k: 'text', p: [fx0 + 3, fy0 + 3 + (notes.length - 1 - i) * 4.5], s: t, h: 2.5, layer: 'ANNOTATIONS', anchor: 'start' }));
  return { prims, W, H, size: st.size, scale: s, viewBoxes, warnings, crowded };
}

/* ---------------------------------------------------------------- view geometry ----------- */

const showHidden = (st: SheetSettings, id: ViewId) => st.hidden && st.hiddenViews.includes(id);

function drawView(prims: Prim[], pv: ProjectedView, id: ViewId, S: (p: V2) => V2, s: number, st: SheetSettings) {
  for (const p of pv.visible) prims.push({ k: 'line', pts: p.map(S), layer: 'VISIBLE', view: id });
  if (showHidden(st, id)) for (const p of pv.hidden.filter((q) => q.some((pt, i) => i && Math.hypot(pt[0] - q[i - 1][0], pt[1] - q[i - 1][1]) * s >= 1.2))) prims.push({ k: 'line', pts: p.map(S), layer: 'HIDDEN', view: id });
  for (const c of pv.circles) {
    if (c.hidden && !showHidden(st, id)) continue;
    prims.push({ k: 'circle', c: S(c.c), r: c.r * s, a0: c.a0, a1: c.a1, layer: c.hidden ? 'HIDDEN' : 'VISIBLE', view: id });
  }
  if (!st.centre || id === 'iso') return;
  const seen: string[] = [];
  for (const c of pv.circles) {
    if (c.a0 !== undefined) continue;
    const k = `${c.c[0].toFixed(3)},${c.c[1].toFixed(3)}`;
    const big = Math.max(...pv.circles.filter((o) => o.a0 === undefined && Math.hypot(o.c[0] - c.c[0], o.c[1] - c.c[1]) < 1e-3).map((o) => o.r));
    if (seen.includes(k)) continue;
    seen.push(k);
    const P = S(c.c), e = big * s + 2.5;
    prims.push({ k: 'line', pts: [[P[0] - e, P[1]], [P[0] + e, P[1]]], layer: 'CENTER', view: id });
    prims.push({ k: 'line', pts: [[P[0], P[1] - e], [P[0], P[1] + e]], layer: 'CENTER', view: id });
  }
  for (const [a0, b0] of pv.axes) {
    const a = S(a0), b = S(b0);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const u: V2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    prims.push({ k: 'line', pts: [[a[0] - u[0] * 2.5, a[1] - u[1] * 2.5], [b[0] + u[0] * 2.5, b[1] + u[1] * 2.5]], layer: 'CENTER', view: id });
  }
}

/* ---------------------------------------------------------------- dimension primitives ---- */

function arrow(prims: Prim[], tip: V2, dir: V2, view: ViewId, dim?: string) {
  const L = Math.hypot(dir[0], dir[1]) || 1;
  const u: V2 = [dir[0] / L, dir[1] / L], n: V2 = [-u[1], u[0]];
  const len = 2.5, hw = 0.5;
  const base: V2 = [tip[0] - u[0] * len, tip[1] - u[1] * len];
  prims.push({ k: 'solid', pts: [tip, [base[0] + n[0] * hw, base[1] + n[1] * hw], [base[0] - n[0] * hw, base[1] - n[1] * hw]], layer: 'DIMENSIONS', view, dim });
}

/** A linear dimension with its extension lines. `pts` overrides the sheet end points (local dimensions). */
function linearGeom(d: Dim, S: (p: V2) => V2, side: Side, pos: number, label: string, pts?: [V2, V2]) {
  const horiz = d.dir === 'h';
  const [pa, pb] = pts ?? [S(d.p1!), S(d.p2!)];
  const a = horiz ? pa[0] : pa[1], b = horiz ? pb[0] : pb[1];
  const toS = (rng: [number, number]): [number, number] => (horiz ? [S([0, rng[0]])[1], S([0, rng[1]])[1]] : [S([rng[0], 0])[0], S([rng[1], 0])[0]]);
  const R1 = toS(d.r1!), R2 = toS(d.r2!);
  const useHi = side === 'top' || side === 'right';
  const ra = useHi ? R1[1] : R1[0], rb = useHi ? R2[1] : R2[0];
  const P = (al: number, cr: number): V2 => (horiz ? [al, cr] : [cr, al]);
  const prims: Prim[] = [];
  const segs: Seg[] = [];
  const line = (p: V2, q: V2) => { prims.push({ k: 'line', pts: [p, q], layer: 'DIMENSIONS', view: d.view, dim: d.id }); segs.push([p, q]); };
  for (const [v, r] of [[a, ra], [b, rb]] as [number, number][]) {
    const sg = Math.sign(pos - r) || 1;
    if (Math.abs(pos - r) > 2.5) line(P(v, r + sg * 1), P(v, pos + sg * 2));
  }
  const lo = Math.min(a, b), hi = Math.max(a, b);
  const tw = textWidth(label, DIM_H);
  const tight = hi - lo < Math.max(7, tw + 3);
  if (tight) {
    line(P(lo - 5, pos), P(hi + 5, pos));
    arrow(prims, P(lo, pos), horiz ? [1, 0] : [0, 1], d.view, d.id);
    arrow(prims, P(hi, pos), horiz ? [-1, 0] : [0, -1], d.view, d.id);
  } else {
    line(P(lo, pos), P(hi, pos));
    arrow(prims, P(lo, pos), horiz ? [-1, 0] : [0, -1], d.view, d.id);
    arrow(prims, P(hi, pos), horiz ? [1, 0] : [0, 1], d.view, d.id);
  }
  const mid = (lo + hi) / 2;
  let rect: Rect;
  if (horiz) {
    prims.push({ k: 'text', p: [mid, pos + 1], s: label, h: DIM_H, layer: 'DIMENSIONS', anchor: 'middle', view: d.view, dim: d.id });
    rect = { x0: mid - tw / 2, x1: mid + tw / 2, y0: pos + 0.6, y1: pos + 1 + DIM_H + 0.6 };
  } else {
    prims.push({ k: 'text', p: [pos - 1, mid], s: label, h: DIM_H, layer: 'DIMENSIONS', anchor: 'middle', ang: 90, view: d.view, dim: d.id });
    rect = { x0: pos - 1 - DIM_H - 0.6, x1: pos - 0.4, y0: mid - tw / 2, y1: mid + tw / 2 };
  }
  return { prims, rect, segs };
}

/* ---------------------------------------------------------------- border and title block --- */

function rect(prims: Prim[], x0: number, y0: number, x1: number, y1: number, layer: Layer) {
  prims.push({ k: 'line', pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]], layer });
}

function drawBorder(prims: Prim[], W: number, H: number, fx0: number, fy0: number, fx1: number, fy1: number) {
  rect(prims, fx0, fy0, fx1, fy1, 'BORDER');
  const mx = (fx0 + fx1) / 2, my = (fy0 + fy1) / 2;
  prims.push({ k: 'line', pts: [[mx, fy1], [mx, H - 3]], layer: 'BORDER' }, { k: 'line', pts: [[mx, fy0], [mx, 3]], layer: 'BORDER' });
  prims.push({ k: 'line', pts: [[fx0, my], [5, my]], layer: 'BORDER' }, { k: 'line', pts: [[fx1, my], [W - 3, my]], layer: 'BORDER' });
}

function drawTitle(prims: Prim[], st: SheetSettings, s: number, fx1: number, fy0: number, proj: ProjectionResult) {
  const x0 = fx1 - TB_W, y0 = fy0;
  rect(prims, x0, y0, fx1, y0 + TB_H, 'TITLE');
  const rows = [0, 8, 16, 24].map((r) => y0 + r);
  for (const y of rows.slice(1)) prims.push({ k: 'line', pts: [[x0, y], [fx1, y]], layer: 'TITLE' });
  const cell = (cx0: number, cx1: number, row: number, label: string, value: string, bold = false) => {
    const y = rows[row];
    if (cx0 > x0) prims.push({ k: 'line', pts: [[cx0, y], [cx0, y + 8]], layer: 'TITLE' });
    prims.push({ k: 'text', p: [cx0 + 1, y + 6], s: label, h: 1.6, layer: 'TITLE', anchor: 'start' });
    let v = value || '-', h = bold ? 3.5 : 2.8;
    while (textWidth(v, h, bold) > cx1 - cx0 - 2 && h > 1.6) h -= 0.2;
    if (textWidth(v, h, bold) > cx1 - cx0 - 2) v = v.slice(0, Math.max(1, Math.floor(((cx1 - cx0 - 2) / textWidth(v, h, bold)) * v.length) - 1)) + '…';
    prims.push({ k: 'text', p: [cx0 + 1.5, y + 1.3], s: v, h, layer: 'TITLE', anchor: 'start', bold });
  };
  const t = st.title;
  cell(x0, x0 + 110, 3, 'PART NAME', t.name.toUpperCase(), true);
  cell(x0 + 110, fx1, 3, 'DRAWING NO.', t.number, true);
  cell(x0, x0 + 110, 2, 'MATERIAL', t.material);
  cell(x0 + 110, x0 + 145, 2, 'SHEET SIZE', st.size);
  cell(x0 + 145, fx1, 2, 'SHEET', '1 / 1');
  cell(x0, x0 + 55, 1, 'DRAWN BY', t.drawnBy);
  cell(x0 + 55, x0 + 110, 1, 'DATE', t.date);
  cell(x0 + 110, x0 + 145, 1, 'SCALE', scaleLabel(s));
  cell(x0 + 145, fx1, 1, 'UNITS', 'mm');
  cell(x0, x0 + 110, 0, 'SOURCE', proj.source === 'brep' ? 'STEP solid, exact edges' : 'Mesh model, edges from facets');
  const px0 = x0 + 110;
  prims.push({ k: 'line', pts: [[px0, rows[0]], [px0, rows[0] + 8]], layer: 'TITLE' });
  prims.push({ k: 'text', p: [px0 + 1, rows[0] + 6], s: 'PROJECTION', h: 1.6, layer: 'TITLE', anchor: 'start' });
  prims.push({ k: 'text', p: [px0 + 1.5, rows[0] + 1.3], s: st.projection === 'third' ? 'THIRD ANGLE' : 'FIRST ANGLE', h: 2.4, layer: 'TITLE', anchor: 'start' });
  const cy = rows[0] + 4;
  const circ = (cx: number) => { prims.push({ k: 'circle', c: [cx, cy], r: 2.6, layer: 'TITLE' }, { k: 'circle', c: [cx, cy], r: 1.3, layer: 'TITLE' }); };
  const cone = (xl: number) => prims.push({ k: 'line', pts: [[xl, cy - 2.6], [xl + 6, cy - 1.3], [xl + 6, cy + 1.3], [xl, cy + 2.6], [xl, cy - 2.6]], layer: 'TITLE' });
  if (st.projection === 'third') { cone(px0 + 44); circ(px0 + 60); } else { circ(px0 + 47); cone(px0 + 54); }
}
