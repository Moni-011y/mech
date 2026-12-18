/**
 * Uses the drawing's isometric view as a reference: builds a coarse voxel model of the part for each
 * possible reading of the orthographic views, renders it isometrically from the 4 upper corners and measures
 * how well its outline matches the isometric view on the sheet (intersection over union).
 */
import type { Island, ViewPx } from './drawingViews';
import { viewSize } from './drawingViews';
import { adaptiveDark } from './rasterToDxf';

export type System = 'third' | 'first';
export type SideFrom = 'right' | 'left';
export type PlanFrom = 'top' | 'bottom';

/** Which side the side/plan views are seen from, given where they sit on the sheet. */
export function readingFor(system: System, sidePos?: 'left' | 'right', planPos?: 'above' | 'below'): { sideFrom?: SideFrom; planFrom?: PlanFrom } {
  const sideFrom: SideFrom | undefined = sidePos ? ((sidePos === 'right') === (system === 'third') ? 'right' : 'left') : undefined;
  const planFrom: PlanFrom | undefined = planPos ? ((planPos === 'below') === (system === 'third') ? 'bottom' : 'top') : undefined;
  return { sideFrom, planFrom };
}

const G = 64;

function viewMask(w: number, h: number, views: ViewPx[], strokePx: number): Uint8Array {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#000';
  ctx.strokeStyle = '#000';
  ctx.lineWidth = strokePx + 2;
  ctx.lineJoin = 'round';
  for (const v of views) for (const f of v.faces) {
    ctx.beginPath();
    f.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  const d = ctx.getImageData(0, 0, w, h).data;
  const m = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) m[i] = d[i * 4 + 3] > 100 ? 1 : 0;
  return m;
}

/** Silhouette of the isometric view: everything inside its box not reachable from outside without crossing a line. */
export function isoMaskPx(img: ImageData, iso: Island): { m: Uint8Array; x0: number; y0: number; w: number; h: number } {
  const pad = 4;
  const x0 = Math.max(0, Math.floor(iso.bbox.x0) - pad), y0 = Math.max(0, Math.floor(iso.bbox.y0) - pad);
  const x1 = Math.min(img.width - 1, Math.ceil(iso.bbox.x1) + pad), y1 = Math.min(img.height - 1, Math.ceil(iso.bbox.y1) + pad);
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  const gray = new Uint8Array(img.width * img.height);
  for (let i = 0; i < gray.length; i++) gray[i] = 0.299 * img.data[i * 4] + 0.587 * img.data[i * 4 + 1] + 0.114 * img.data[i * 4 + 2];
  const dark = adaptiveDark(gray, img.width, img.height);
  // paper level = bright percentile of the box; shaded faces and lines are clearly below it
  const hist = new Uint32Array(256);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) hist[gray[y * img.width + x] | 0]++;
  let acc = 0, paper = 255;
  const tot = w * h;
  for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc >= tot * 0.3) { paper = v; break; } }
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (gray[y * img.width + x] < paper - 30) dark[y * img.width + x] = 1;
  const bar = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    // barrier = line pixels grown by 1 px so small gaps do not leak
    let d = 0;
    for (let a = -1; a <= 1 && !d; a++) for (let b = -1; b <= 1 && !d; b++) {
      const X = x0 + x + a, Y = y0 + y + b;
      if (X >= 0 && Y >= 0 && X < img.width && Y < img.height && dark[Y * img.width + X]) d = 1;
    }
    bar[y * w + x] = d;
  }
  const seen = new Uint8Array(w * h);
  const st: number[] = [];
  const push = (x: number, y: number) => {
    const i = y * w + x;
    if (!seen[i] && !bar[i]) { seen[i] = 1; st.push(i); }
  };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  while (st.length) {
    const i = st.pop()!;
    const x = i % w, y = (i / w) | 0;
    if (x > 0) push(x - 1, y);
    if (x < w - 1) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y < h - 1) push(x, y + 1);
  }
  const m = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) m[i] = seen[i] ? 0 : 1;
  return { m, x0, y0, w, h };
}

function isoMask(img: ImageData, iso: Island): Uint8Array {
  const { m: src, w: sw, h: sh } = isoMaskPx(img, iso);
  // crop to the silhouette and fit into G x G keeping the aspect
  let bx0 = sw, by0 = sh, bx1 = 0, by1 = 0;
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) if (src[y * sw + x]) {
    bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y);
  }
  const bw = bx1 - bx0 + 1, bh = by1 - by0 + 1;
  const s = (G - 4) / Math.max(bw, bh);
  const ox = (G - bw * s) / 2, oy = (G - bh * s) / 2;
  const m = new Uint8Array(G * G);
  for (let Y = 0; Y < G; Y++) for (let X = 0; X < G; X++) {
    const x = Math.floor((X + 0.5 - ox) / s) + bx0, y = Math.floor((Y + 0.5 - oy) / s) + by0;
    if (x >= bx0 && x <= bx1 && y >= by0 && y <= by1 && src[y * sw + x]) m[Y * G + X] = 1;
  }
  return m;
}

export interface IsoInput {
  img: ImageData;
  front: ViewPx;
  side?: ViewPx;
  plan?: ViewPx;
  sidePos?: 'left' | 'right';
  planPos?: 'above' | 'below';
  iso: Island;
  strokePx: number;
}

/** Best outline match (0..1) of each projection system against the isometric view. */
/** Best overlap (IoU) of a voxel set seen from the four upper isometric corners with the isometric silhouette. */
function bestProjection(pts: [number, number, number][], step: number, target: Uint8Array): number {
  let best = 0;
  // isometric views are drawn from above; a view from below would be the mirror image of one from above,
  // which would hide the difference between the two readings
  for (const dx of [-1, 1]) for (const dy of [-1, 1]) for (const dz of [1]) {
    const f = [-dx, -dy, -dz];
    let r = [f[1], -f[0], 0];
    const rl = Math.hypot(r[0], r[1]);
    r = [r[0] / rl, r[1] / rl, 0];
    const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const ul = Math.hypot(u[0], u[1], u[2]);
    const proj = pts.map(([x, y, z]) => [x * r[0] + y * r[1], (x * u[0] + y * u[1] + z * u[2]) / ul]);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [pu, pv] of proj) { u0 = Math.min(u0, pu); u1 = Math.max(u1, pu); v0 = Math.min(v0, pv); v1 = Math.max(v1, pv); }
    const s = (G - 4) / Math.max(u1 - u0, v1 - v0);
    const ox = (G - (u1 - u0) * s) / 2, oy = (G - (v1 - v0) * s) / 2;
    const rad = Math.max(1, Math.ceil(step * s * 0.75));
    const m = new Uint8Array(G * G);
    for (const [pu, pv] of proj) {
      const cx = Math.round(ox + (pu - u0) * s), cy = Math.round(oy + (v1 - pv) * s);
      for (let a = -rad; a <= rad; a++) for (let b = -rad; b <= rad; b++) {
        const X = cx + a, Y = cy + b;
        if (X >= 0 && Y >= 0 && X < G && Y < G) m[Y * G + X] = 1;
      }
    }
    let inter = 0, uni = 0;
    for (let i = 0; i < G * G; i++) {
      if (m[i] && target[i]) inter++;
      if (m[i] || target[i]) uni++;
    }
    best = Math.max(best, uni ? inter / uni : 0);
  }
  return best;
}

/**
 * The isometric picture is often found only in part (shaded faces split it into pieces):
 * grow its box over the connected ink and tint around it, staying clear of the other views.
 */
export function growIsoBox(img: ImageData, iso: Island, avoid: Island['bbox'][]): Island['bbox'] {
  const W = img.width, H = img.height;
  const g = (i: number) => 0.299 * img.data[i * 4] + 0.587 * img.data[i * 4 + 1] + 0.114 * img.data[i * 4 + 2];
  const samp: number[] = [];
  for (let i = 0; i < W * H; i += 13) samp.push(g(i));
  samp.sort((a, b) => a - b);
  const paper = samp[Math.floor(samp.length * 0.6)];
  const bw = iso.bbox.x1 - iso.bbox.x0, bh = iso.bbox.y1 - iso.bbox.y0;
  const lim = { x0: Math.max(0, iso.bbox.x0 - bw * 1.5), y0: Math.max(0, iso.bbox.y0 - bh), x1: Math.min(W - 1, iso.bbox.x1 + bw * 1.5), y1: Math.min(H - 1, iso.bbox.y1 + bh) };
  const blocked = (x: number, y: number) => avoid.some((b) => x >= b.x0 - 4 && x <= b.x1 + 4 && y >= b.y0 - 4 && y <= b.y1 + 4);
  const ink = (x: number, y: number) => {
    const i = y * W + x;
    const r = img.data[i * 4], gg = img.data[i * 4 + 1], b = img.data[i * 4 + 2];
    const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
    return g(i) < paper - 18 || (mx - mn > 25 && mx < 250);
  };
  const seen = new Uint8Array(W * H);
  const st: number[] = [];
  for (let y = Math.ceil(iso.bbox.y0); y <= iso.bbox.y1; y++) for (let x = Math.ceil(iso.bbox.x0); x <= iso.bbox.x1; x++) {
    if (ink(x, y)) { seen[y * W + x] = 1; st.push(y * W + x); }
  }
  let x0 = iso.bbox.x0, y0 = iso.bbox.y0, x1 = iso.bbox.x1, y1 = iso.bbox.y1;
  const R = 2; // bridge gaps of a couple of px
  while (st.length) {
    const i = st.pop()!;
    const x = i % W, y = (i / W) | 0;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) {
      const X = x + a, Y = y + b;
      if (X < lim.x0 || Y < lim.y0 || X > lim.x1 || Y > lim.y1) continue;
      const j = Y * W + X;
      if (seen[j] || blocked(X, Y) || !ink(X, Y)) continue;
      seen[j] = 1;
      st.push(j);
    }
  }
  return { x0, y0, x1, y1 };
}

/** Isometric match of a round part read from one view: its revolved outline, with the axis along X or along Y. */
export function scoreRound(img: ImageData, iso: Island, steps: { u0: number; u1: number; rout: number }[]): number {
  if (!steps.length) return 0;
  const target = isoMask(img, iso);
  const L = Math.max(...steps.map((s) => s.u1)) - Math.min(...steps.map((s) => s.u0));
  const R = Math.max(...steps.map((s) => s.rout));
  const step = Math.max(L, 2 * R) / 36;
  const along: [number, number, number][] = [];
  for (const st of steps) for (let x = st.u0 + step / 2; x < st.u1; x += step) {
    for (let y = -st.rout + step / 2; y < st.rout; y += step) for (let z = -st.rout + step / 2; z < st.rout; z += step) {
      if (y * y + z * z <= st.rout * st.rout) along.push([x, y, z]);
    }
  }
  if (!along.length) return 0;
  const alongY = along.map(([x, y, z]) => [y, x, z] as [number, number, number]);
  return Math.max(bestProjection(along, step, target), bestProjection(alongY, step, target));
}

export function scoreSystems(inp: IsoInput): Record<System, number> {
  const views = [inp.front, inp.side, inp.plan].filter(Boolean) as ViewPx[];
  const mask = viewMask(inp.img.width, inp.img.height, views, inp.strokePx);
  const at = (x: number, y: number) => {
    const ix = Math.round(x), iy = Math.round(y);
    return ix >= 0 && iy >= 0 && ix < inp.img.width && iy < inp.img.height && mask[iy * inp.img.width + ix] === 1;
  };
  const F = viewSize(inp.front, inp.strokePx);
  const S = inp.side ? viewSize(inp.side, inp.strokePx) : undefined;
  const P = inp.plan ? viewSize(inp.plan, inp.strokePx) : undefined;
  const W = F.w, H = F.h, D = S ? S.w : P ? P.h : 0;
  const target = isoMask(inp.img, inp.iso);
  const out = { third: 0, first: 0 } as Record<System, number>;
  if (!D) return out;
  const step = Math.max(W, H, D) / 36;
  const nx = Math.ceil(W / step), ny = Math.ceil(D / step), nz = Math.ceil(H / step);

  for (const system of ['third', 'first'] as System[]) {
    const { sideFrom, planFrom } = readingFor(system, inp.sidePos, inp.planPos);
    const pts: [number, number, number][] = [];
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
      const x = (i + 0.5) * step, z = (k + 0.5) * step;
      if (!at(F.x0 + x, F.y1 - z)) continue;
      for (let j = 0; j < ny; j++) {
        const y = (j + 0.5) * step;
        if (S && !at(sideFrom === 'left' ? S.x1 - y : S.x0 + y, S.y1 - z)) continue;
        if (P && !at(P.x0 + x, planFrom === 'top' ? P.y1 - y : P.y0 + y)) continue;
        pts.push([x, y, z]);
      }
    }
    if (!pts.length) continue;
    const best = bestProjection(pts, step, target);
    out[system] = best;
  }
  return out;
}
