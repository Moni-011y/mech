/**
 * One view of a round (turned) part -> its revolved profile.
 *
 * A turned part is fully described by one view through its axis: the axis is found from the view's
 * mirror symmetry, the material from the section hatching (or, without hatching, from the closed outline),
 * and the profile is read as steps: (start, end, inner radius, outer radius) along the axis.
 * Unhatched gaps that run right through a flange are bolt holes cut in the section plane.
 * Everything is in image px; the caller scales to mm.
 */
import { adaptiveDark } from './rasterToDxf';

export interface SectionStep { u0: number; u1: number; rin: number; rout: number }
export interface SectionVoid { u0: number; u1: number; r0: number; r1: number; bothHalves: boolean }
export interface SectionPx {
  axis: 'h' | 'v';
  /** axis position in image px (y for a horizontal axis, x for a vertical one) */
  c: number;
  /** image px where u = 0 along the axis */
  uStart: number;
  steps: SectionStep[];
  /** bolt holes seen in the section plane */
  voids: SectionVoid[];
  hatched: boolean;
  /** mirror symmetry of the view about the axis, 0..1 */
  sym: number;
  notes: string[];
}

const box = (m: Float32Array | Uint8Array, w: number, h: number, s: number): Float32Array => {
  // box mean over (2s+1)^2 via an integral image
  const I = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += m[y * w + x];
      I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row;
    }
  }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x0 = Math.max(0, x - s), x1 = Math.min(w, x + s + 1), y0 = Math.max(0, y - s), y1 = Math.min(h, y + s + 1);
    const sum = I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0];
    out[y * w + x] = sum / ((x1 - x0) * (y1 - y0));
  }
  return out;
};

const median = (a: number[]) => {
  if (!a.length) return 0;
  const s = [...a].sort((p, q) => p - q);
  return s[Math.floor(s.length / 2)];
};

/** Read a round part from one view. `bb` is the view's box in image px. */
export function analyzeSection(img: ImageData, bb: { x0: number; y0: number; x1: number; y1: number }): SectionPx | null {
  const notes: string[] = [];
  const pad = 3;
  const X0 = Math.max(0, Math.floor(bb.x0) - pad), Y0 = Math.max(0, Math.floor(bb.y0) - pad);
  const X1 = Math.min(img.width - 1, Math.ceil(bb.x1) + pad), Y1 = Math.min(img.height - 1, Math.ceil(bb.y1) + pad);
  const w = X1 - X0 + 1, h = Y1 - Y0 + 1;
  if (w < 20 || h < 20) return null;
  // dark pixels of the whole image (adaptive), cropped to the view
  const gray = new Uint8Array(img.width * img.height);
  for (let i = 0; i < gray.length; i++) gray[i] = Math.round(0.299 * img.data[i * 4] + 0.587 * img.data[i * 4 + 1] + 0.114 * img.data[i * 4 + 2]);
  const darkAll = adaptiveDark(gray, img.width, img.height);
  const dark = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) dark[y * w + x] = darkAll[(y + Y0) * img.width + x + X0];
  const D = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && dark[y * w + x] === 1;
  // hatch lines are often thin and light: use a looser threshold relative to the paper for them
  const gs: number[] = [];
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) gs.push(gray[(y + Y0) * img.width + x + X0]);
  const paper = median(gs);
  const light = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) light[y * w + x] = gray[(y + Y0) * img.width + x + X0] < paper - 30 ? 1 : 0;
  const Lt = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && light[y * w + x] === 1;

  // 1. hatching: dark pixels on a diagonal stroke that are not on a horizontal or vertical line
  const diag = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!Lt(x, y)) continue;
    const d1 = (Lt(x + 1, y - 1) && Lt(x - 1, y + 1)) || (Lt(x + 2, y - 2) && Lt(x - 2, y + 2));
    const d2 = (Lt(x + 1, y + 1) && Lt(x - 1, y - 1)) || (Lt(x + 2, y + 2) && Lt(x - 2, y - 2));
    const hz = Lt(x - 1, y) && Lt(x + 1, y) && Lt(x - 2, y) && Lt(x + 2, y);
    const vt = Lt(x, y - 1) && Lt(x, y + 1) && Lt(x, y - 2) && Lt(x, y + 2);
    if ((d1 || d2) && !hz && !vt) diag[y * w + x] = 1;
  }
  const s = Math.max(3, Math.round(Math.min(w, h) / 28));
  const dens = box(diag, w, h, s);
  const strong: number[] = [];
  for (let i = 0; i < w * h; i++) if (dens[i] > 0.04) strong.push(dens[i]);
  let mat = new Uint8Array(w * h);
  let hatched = false;
  if (strong.length > 0.06 * w * h) {
    const t = Math.max(0.03, 0.5 * median(strong));
    for (let i = 0; i < w * h; i++) mat[i] = dens[i] > t ? 1 : 0;
    hatched = true;
  } else {
    // no hatching: material = everything closed off by the outline (flood the background from the border)
    const seen = new Uint8Array(w * h);
    const st: number[] = [];
    for (let x = 0; x < w; x++) { st.push(x, (h - 1) * w + x); }
    for (let y = 0; y < h; y++) { st.push(y * w, y * w + w - 1); }
    while (st.length) {
      const i = st.pop()!;
      if (seen[i] || dark[i]) continue;
      seen[i] = 1;
      const x = i % w, y = (i / w) | 0;
      if (x > 0) st.push(i - 1);
      if (x < w - 1) st.push(i + 1);
      if (y > 0) st.push(i - w);
      if (y < h - 1) st.push(i + w);
    }
    for (let i = 0; i < w * h; i++) mat[i] = seen[i] ? 0 : 1;
    notes.push('No section hatching found: the part is taken as solid (no bore) inside its outline.');
  }
  // drop small blobs (dimension text inside a bore has diagonal strokes too): keep pieces >= 6 % of the largest
  {
    const lab = new Int32Array(w * h).fill(-1);
    const sizes: number[] = [];
    for (let i0 = 0; i0 < w * h; i0++) {
      if (!mat[i0] || lab[i0] >= 0) continue;
      const id = sizes.length;
      let n = 0;
      const st = [i0];
      lab[i0] = id;
      while (st.length) {
        const i = st.pop()!;
        n++;
        const x = i % w, y = (i / w) | 0;
        for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) {
          if (j >= 0 && mat[j] && lab[j] < 0) { lab[j] = id; st.push(j); }
        }
      }
      sizes.push(n);
    }
    const big = Math.max(0, ...sizes);
    const keep = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) keep[i] = lab[i] >= 0 && sizes[lab[i]] >= 0.06 * big ? 1 : 0;
    mat = keep;
  }
  const M = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && mat[y * w + x] === 1;

  // 2. axis: the line about which the material is most nearly mirror symmetric (half-px steps)
  const symAbout = (horiz: boolean, c2: number) => {
    let both = 0, either = 0;
    const L = horiz ? h : w, A = horiz ? w : h;
    for (let a = 0; a < L; a++) {
      const b = c2 - a;
      if (b <= a || b >= L) continue;
      for (let q = 0; q < A; q += 2) {
        const p1 = horiz ? M(q, a) : M(a, q), p2 = horiz ? M(q, b) : M(b, q);
        if (p1 || p2) { either++; if (p1 && p2) both++; }
      }
    }
    return either > 50 ? both / either : 0;
  };
  let best = { horiz: true, c2: h, sym: 0 };
  for (const horiz of [true, false]) {
    const L = horiz ? h : w;
    for (let c2 = Math.round(L * 0.5); c2 <= Math.round(L * 1.5); c2++) {
      const v = symAbout(horiz, c2);
      if (v > best.sym) best = { horiz, c2, sym: v };
    }
  }
  if (best.sym < 0.6) return null;
  const horiz = best.horiz;
  const c = best.c2 / 2; // crop coords
  const U = horiz ? w : h, R = Math.ceil(horiz ? Math.max(c, h - 1 - c) : Math.max(c, w - 1 - c));
  // material at (u, r) in one half: +1 = towards smaller row/col index
  const at = (u: number, r: number, side: 1 | -1) => {
    const v = Math.round(c - side * r);
    return horiz ? M(u, v) : M(v, u);
  };

  // 3. per column along the axis: inner and outer radius, and gaps (per half)
  type Col = { rin: number; rout: number; gaps: [number, number][][] } | null;
  const cols: Col[] = [];
  for (let u = 0; u < U; u++) {
    let rin = Infinity, rout = -1;
    const gaps: [number, number][][] = [[], []];
    [1, -1].forEach((side, si) => {
      let lo = -1, hi = -1;
      const on: number[] = [];
      for (let r = 0; r <= R; r++) if (at(u, r, side as 1 | -1)) { on.push(r); if (lo < 0) lo = r; hi = r; }
      if (lo < 0) return;
      rin = Math.min(rin, lo);
      rout = Math.max(rout, hi);
      for (let i = 1; i < on.length; i++) if (on[i] - on[i - 1] > 2) gaps[si].push([on[i - 1] + 1, on[i] - 1]);
    });
    cols.push(rout >= 0 && rout - rin >= 1 ? { rin, rout: rout + 0.5, gaps } : null);
  }
  const used = cols.map((col, u) => (col ? u : -1)).filter((u) => u >= 0);
  if (used.length < 5) return null;
  const uA = used[0], uB = used[used.length - 1];

  // 4. steps: runs of (nearly) constant inner / outer radius
  const rMax = Math.max(...used.map((u) => cols[u]!.rout));
  const tol = Math.max(1.5, rMax * 0.02);
  const steps: SectionStep[] = [];
  let cur: { u0: number; rins: number[]; routs: number[] } | null = null;
  const flush = (u1: number) => {
    if (cur) steps.push({ u0: cur.u0, u1, rin: median(cur.rins), rout: median(cur.routs) });
    cur = null;
  };
  for (let u = uA; u <= uB; u++) {
    const col = cols[u];
    if (!col) continue;
    if (cur && (Math.abs(col.rout - median(cur.routs)) > tol || Math.abs(col.rin - median(cur.rins)) > tol)) flush(u);
    if (!cur) cur = { u0: u, rins: [], routs: [] };
    cur.rins.push(col.rin);
    cur.routs.push(col.rout);
  }
  flush(uB + 1);
  // fold short transition pieces (chamfers, blurred corners) into the longer neighbour
  const minLen = Math.max(3, U * 0.035);
  for (let i = 0; i < steps.length; ) {
    const st = steps[i];
    if (st.u1 - st.u0 >= minLen || steps.length === 1) { i++; continue; }
    const prev = steps[i - 1], next = steps[i + 1];
    const into = !prev ? next : !next ? prev : prev.u1 - prev.u0 >= next.u1 - next.u0 ? prev : next;
    if (into === prev) prev.u1 = st.u1; else next.u0 = st.u0;
    steps.splice(i, 1);
  }
  // merge neighbours that ended up equal
  for (let i = 1; i < steps.length; ) {
    const a = steps[i - 1], b = steps[i];
    if (Math.abs(a.rin - b.rin) <= tol && Math.abs(a.rout - b.rout) <= tol) {
      const la = a.u1 - a.u0, lb = b.u1 - b.u0;
      a.rin = (a.rin * la + b.rin * lb) / (la + lb);
      a.rout = (a.rout * la + b.rout * lb) / (la + lb);
      a.u1 = b.u1;
      steps.splice(i, 1);
    } else i++;
  }
  // a bore smaller than the line width is no bore
  for (const st of steps) if (st.rin <= 1.5) st.rin = 0;
  // snap each edge to the drawn outline line next to it (the hatch density smears edges by a few px)
  const Dk = (u: number, r: number, side: 1 | -1) => {
    const v = Math.round(c - side * r);
    return horiz ? D(u, v) : D(v, u);
  };
  const lineAtR = (u0: number, u1: number, r: number) => {
    const a0 = Math.round(u0 + (u1 - u0) * 0.2), a1 = Math.round(u0 + (u1 - u0) * 0.8);
    let n = 0, hit = 0;
    for (let u = a0; u <= a1; u++) for (const side of [1, -1] as const) {
      n++;
      if (Dk(u, r, side) || Dk(u, r + 0.5, side)) hit++;
    }
    return n ? hit / n : 0;
  };
  const snapR = (u0: number, u1: number, r: number) => {
    let best = r, bv = 0.55;
    for (let d = 0; d <= s + 2; d += 0.5) for (const sg of [-1, 1]) {
      const rr = r + sg * d;
      if (rr < 1) continue;
      const v = lineAtR(u0, u1, rr) - d * 0.01;
      if (v > bv) { bv = v; best = rr; }
    }
    return best;
  };
  for (const st of steps) {
    st.rout = snapR(st.u0, st.u1, st.rout - 0.5);
    if (st.rin > 0) st.rin = snapR(st.u0, st.u1, st.rin);
  }
  // step boundaries: snap to a drawn line across the radial change
  for (let i = 0; i <= steps.length; i++) {
    const a = steps[i - 1], b = steps[i];
    const u = b ? b.u0 : a.u1;
    const rLo = Math.min(a ? a.rin : b.rin, b ? b.rin : a.rin), rHi = Math.max(a ? a.rout : b.rout, b ? b.rout : a.rout);
    let best = u, bv = 0.5;
    for (let du = -(s + 2); du <= s + 2; du++) {
      let n = 0, hit = 0;
      for (let r = rLo + 1; r <= rHi - 1; r += 1) for (const side of [1, -1] as const) { n++; if (Dk(u + du, r, side)) hit++; }
      const v = (n ? hit / n : 0) - Math.abs(du) * 0.01;
      if (v > bv) { bv = v; best = u + du; }
    }
    if (a) a.u1 = best;
    if (b) b.u0 = best;
  }
  for (let i = steps.length - 1; i >= 0; i--) if (steps[i].u1 - steps[i].u0 < 1 && steps.length > 1) steps.splice(i, 1);
  for (let i = 1; i < steps.length; i++) steps[i].u0 = steps[i - 1].u1;

  // 5. voids running right through the material along the axis = bolt holes in the section plane
  const voids: SectionVoid[] = [];
  for (const si of [0, 1]) {
    let run: { u0: number; r0: number[]; r1: number[] } | null = null;
    const close = (u1: number) => {
      if (run && u1 - run.u0 >= 3) {
        const r0 = median(run.r0), r1 = median(run.r1);
        if (r1 - r0 >= 3) {
          const same = voids.find((v) => Math.abs(v.r0 - r0) < 3 && Math.abs(v.r1 - r1) < 3 && Math.abs(v.u0 - run!.u0) < 3);
          if (same) same.bothHalves = true;
          else voids.push({ u0: run.u0, u1, r0, r1, bothHalves: false });
        }
      }
      run = null;
    };
    for (let u = uA; u <= uB + 1; u++) {
      const g = cols[u]?.gaps[si] ?? [];
      const big = g.filter(([a, b]) => b - a >= 2).sort((p, q) => q[1] - q[0] - (p[1] - p[0]))[0];
      if (big && run && Math.abs(big[0] - median(run.r0)) < 3 && Math.abs(big[1] - median(run.r1)) < 3) {
        run.r0.push(big[0]);
        run.r1.push(big[1]);
      } else {
        close(u);
        if (big) run = { u0: u, r0: [big[0]], r1: [big[1]] };
      }
    }
  }
  // join pieces of the same hole (hatch noise splits them)
  voids.sort((a, b) => a.u0 - b.u0);
  for (let i = 1; i < voids.length; ) {
    const a = voids[i - 1], b = voids[i];
    const ov = Math.min(a.r1, b.r1) - Math.max(a.r0, b.r0);
    if (b.u0 - a.u1 <= 3 && ov > 0.6 * Math.min(a.r1 - a.r0, b.r1 - b.r0)) {
      const la = a.u1 - a.u0, lb = b.u1 - b.u0;
      a.r0 = (a.r0 * la + b.r0 * lb) / (la + lb);
      a.r1 = (a.r1 * la + b.r1 * lb) / (la + lb);
      a.u1 = Math.max(a.u1, b.u1);
      a.bothHalves = a.bothHalves || b.bothHalves;
      voids.splice(i, 1);
    } else i++;
  }
  // keep a void only if it runs right through: no material at its radius just before and after it
  const through = voids.filter((v) => {
    const rm = (v.r0 + v.r1) / 2;
    const solidAt = (u: number) => {
      const col = cols[u];
      return !!col && col.rin <= rm && col.rout >= rm;
    };
    let ok = true;
    for (const u of [v.u0 - 3, v.u1 + 2]) if (u >= uA && u <= uB && solidAt(u) && !(cols[u]!.gaps.flat().some(([a, b]) => a <= rm && b >= rm))) ok = false;
    return ok;
  });
  if (voids.length > through.length) notes.push(`${voids.length - through.length} internal pocket(s) in the section do not run through and are not modelled.`);

  const toImg = horiz ? Y0 : X0;
  return {
    axis: horiz ? 'h' : 'v',
    c: c + toImg,
    uStart: uA + (horiz ? X0 : Y0),
    steps: steps.map((st) => ({ ...st, u0: st.u0 - uA, u1: st.u1 - uA })),
    voids: through.map((v) => ({ ...v, u0: v.u0 - uA, u1: v.u1 - uA })),
    hatched,
    sym: best.sym,
    notes,
  };
}
