/**
 * Raster image -> DXF outlines (browser only). Threshold -> marching-squares contours -> simplified closed polylines.
 * Units come from a real-world width the user gives; an image carries no scale. Text/dimensions are not read.
 */
export type RasterMode = 'silhouette' | 'lines';

export interface RasterResult {
  dxf: string;
  loops: number;
  width: number;
  height: number;
  threshold: number;
}

type P = [number, number];

function otsu(gray: Uint8Array): number {
  const h = new Array<number>(256).fill(0);
  for (const g of gray) h[g]++;
  const total = gray.length;
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * h[i];
  let sb = 0, wb = 0, best = 0, th = 128;
  for (let t = 0; t < 256; t++) {
    wb += h[t];
    if (!wb) continue;
    const wf = total - wb;
    if (!wf) break;
    sb += t * h[t];
    const mb = sb / wb, mf = (sum - sb) / wf;
    const v = wb * wf * (mb - mf) * (mb - mf);
    if (v > best) { best = v; th = t; }
  }
  return th;
}

function rdp(pts: P[], eps: number): P[] {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    let dmax = 0, idx = -1;
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1e-9;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * (pts[i][0] - ax) - dx * (pts[i][1] - ay)) / len;
      if (d > dmax) { dmax = d; idx = i; }
    }
    if (dmax > eps && idx > 0) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

/** Simplify a closed loop: split at the point farthest from the start so the chord is never degenerate. */
function rdpClosed(l: P[], eps: number): P[] {
  if (l.length < 6) return l;
  let fi = 1, fd = 0;
  for (let i = 1; i < l.length; i++) {
    const d = Math.hypot(l[i][0] - l[0][0], l[i][1] - l[0][1]);
    if (d > fd) { fd = d; fi = i; }
  }
  const a = rdp(l.slice(0, fi + 1), eps);
  const b = rdp([...l.slice(fi), l[0]], eps);
  return [...a.slice(0, -1), ...b.slice(0, -1)];
}

const shoelace = (l: P[]) => {
  let a = 0;
  for (let i = 0; i < l.length; i++) a += l[i][0] * l[(i + 1) % l.length][1] - l[(i + 1) % l.length][0] * l[i][1];
  return a / 2;
};
const inside = (pt: P, poly: P[]) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};

/** Directed marching squares, foreground on the left of travel (image coords, y down). Returns closed loops. */
function contours(fg: Uint8Array, w: number, h: number): P[][] {
  const W = w + 2;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : fg[y * w + x]);
  // endpoints in doubled coordinates so mid-points are integers
  const T = (x: number, y: number): [number, number] => [2 * x + 1, 2 * y];
  const R = (x: number, y: number): [number, number] => [2 * x + 2, 2 * y + 1];
  const B = (x: number, y: number): [number, number] => [2 * x + 1, 2 * y + 2];
  const L = (x: number, y: number): [number, number] => [2 * x, 2 * y + 1];
  const next = new Map<number, [number, number]>();
  const key = (p: [number, number]) => (p[1] + 2) * (2 * W + 4) + (p[0] + 2);
  const add = (a: [number, number], b: [number, number]) => next.set(key(a), b);
  for (let y = -1; y < h; y++) {
    for (let x = -1; x < w; x++) {
      const a = at(x, y), b = at(x + 1, y), c = at(x + 1, y + 1), d = at(x, y + 1);
      const idx = a * 8 + b * 4 + c * 2 + d;
      const cx = x, cy = y;
      switch (idx) {
        case 1: add(B(cx, cy), L(cx, cy)); break;
        case 2: add(R(cx, cy), B(cx, cy)); break;
        case 3: add(R(cx, cy), L(cx, cy)); break;
        case 4: add(T(cx, cy), R(cx, cy)); break;
        case 5: add(T(cx, cy), R(cx, cy)); add(B(cx, cy), L(cx, cy)); break;
        case 6: add(T(cx, cy), B(cx, cy)); break;
        case 7: add(T(cx, cy), L(cx, cy)); break;
        case 8: add(L(cx, cy), T(cx, cy)); break;
        case 9: add(B(cx, cy), T(cx, cy)); break;
        case 10: add(L(cx, cy), T(cx, cy)); add(R(cx, cy), B(cx, cy)); break;
        case 11: add(R(cx, cy), T(cx, cy)); break;
        case 12: add(L(cx, cy), R(cx, cy)); break;
        case 13: add(B(cx, cy), R(cx, cy)); break;
        case 14: add(L(cx, cy), B(cx, cy)); break;
      }
    }
  }
  const loops: P[][] = [];
  const kStride = 2 * W + 4;
  const fromKey = (k: number): P => [((k % kStride) - 2) / 2, (Math.floor(k / kStride) - 2) / 2];
  while (next.size) {
    const first = next.keys().next().value as number;
    const loop: P[] = [];
    let k = first;
    for (;;) {
      const to = next.get(k);
      if (!to) break;
      next.delete(k);
      loop.push(fromKey(k));
      k = key(to);
      if (k === first) { loops.push(loop); break; }
    }
  }
  return loops;
}

export interface Loop { l: P[]; a: number }

/** Line pixels: darker than 0.72 x the local mean (41 px window), or very dark. */
export function adaptiveDark(gray: Uint8Array, w: number, h: number): Uint8Array {
  const I = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += gray[y * w + x];
      I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row;
    }
  }
  const R = 20;
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - R), y1 = Math.min(h, y + R + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - R), x1 = Math.min(w, x + R + 1);
      const sum = I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0];
      const mean = sum / ((x1 - x0) * (y1 - y0));
      const g = gray[y * w + x];
      out[y * w + x] = g < 90 || (g < 215 && g < mean * 0.72) ? 1 : 0;
    }
  }
  return out;
}

/** Trace closed loops. Negative area = outer boundary of a region, positive = island inside a region. */
export function traceLoops(img: ImageData, mode: RasterMode, opts: { nested?: boolean; eps?: number; threshold?: number } = {}): { loops: Loop[]; threshold: number; strokePx: number } {
  const { width: w, height: h, data } = img;
  const gray = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const a = data[i * 4 + 3] / 255;
    gray[i] = Math.round((0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]) * a + 255 * (1 - a));
  }
  // lines: keep dark/coloured lines incl. anti-aliased 1 px strokes, drop light-grey dimension/hidden lines
  const th = opts.threshold ?? (mode === 'lines' ? Math.min(otsu(gray), 170) : otsu(gray));
  let dark = 0;
  for (const g of gray) if (g <= th) dark++;
  // silhouette: material = dark pixels (unless dark is the background); lines: regions = light pixels
  let materialDark = mode === 'silhouette';
  if (mode === 'silhouette' && dark > 0.55 * gray.length) materialDark = false;
  const fg = new Uint8Array(w * h);
  if (mode === 'lines' && opts.threshold === undefined) {
    // adaptive: a pixel is a line if clearly darker than its surroundings (works for photos with uneven light);
    // light-grey dimension / hidden lines stay below the contrast limit and are dropped
    const dk = adaptiveDark(gray, w, h);
    for (let i = 0; i < w * h; i++) fg[i] = dk[i] ? 0 : 1;
  } else for (let i = 0; i < w * h; i++) fg[i] = (gray[i] <= th) === materialDark ? 1 : 0;

  const raw = contours(fg, w, h);
  let loops = raw
    .map((l) => ({ l: rdpClosed(l, opts.eps ?? 0.8), a: 0 }))
    .map((e) => ({ l: e.l, a: shoelace(e.l) }))
    .filter((e) => e.l.length >= 3 && Math.abs(e.a) >= 30);
  // outer boundaries have negative shoelace (fg on the left in y-down coords), holes positive
  if (mode === 'lines' && !opts.nested) {
    const holes = loops.filter((e) => e.a > 0);
    loops = loops.filter((e) => e.a > 0 || !holes.some((hh) => Math.abs(hh.a) > Math.abs(e.a) && inside(e.l[0], hh.l)));
  }
  loops.sort((a, b) => Math.abs(b.a) - Math.abs(a.a));
  loops = loops.slice(0, 3000);
  if (!loops.length) throw new Error('No shapes found in the image. Try the other mode (Silhouette / Line drawing).');
  // typical line thickness = median length of short dark runs along rows
  const runs: number[] = [];
  for (let y = 0; y < h; y += 3) {
    let r = 0;
    for (let x = 0; x < w; x++) {
      if (gray[y * w + x] <= th) r++;
      else {
        if (r > 0 && r <= 12) runs.push(r);
        r = 0;
      }
    }
  }
  runs.sort((a, b) => a - b);
  const strokePx = runs.length ? runs[Math.floor(runs.length / 2)] : 2;
  return { loops, threshold: th, strokePx };
}

export function rasterToDxf(img: ImageData, mode: RasterMode, realWidthMm: number): RasterResult {
  const { width: w, height: h } = img;
  const { loops, threshold: th } = traceLoops(img, mode);
  const k = realWidthMm / w;
  const out: string[] = ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES'];
  const f = (v: number) => (Math.round(v * 1e4) / 1e4).toString();
  for (const e of loops) {
    out.push('0', 'POLYLINE', '8', 'OUTLINE', '66', '1', '70', '1', '10', '0', '20', '0', '30', '0');
    for (const [x, y] of e.l) out.push('0', 'VERTEX', '8', 'OUTLINE', '10', f(x * k), '20', f((h - y) * k), '30', '0');
    out.push('0', 'SEQEND', '8', 'OUTLINE');
  }
  out.push('0', 'ENDSEC', '0', 'EOF', '');
  return { dxf: out.join('\n'), loops: loops.length, width: w, height: h, threshold: th };
}

/** Decode an image file to ImageData, downscaled so the longest side is at most maxDim. */
export async function imageFileToData(file: Blob, maxDim = 1600): Promise<ImageData> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * s));
  c.height = Math.max(1, Math.round(bmp.height * s));
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return ctx.getImageData(0, 0, c.width, c.height);
}
