/**
 * Hidden (dashed) lines of a hole in a neighbouring view.
 *
 * A hole drilled into one view shows, in a view at right angles to it, as two parallel lines one diameter apart,
 * running in from the face it enters. Where they stop is the hole depth (to the shoulder; the drill point is not
 * counted, as on drawings). Dashes are bridged; a line that runs right across the view means a through hole.
 */
import { adaptiveDark } from './rasterToDxf';

export interface HiddenProbe {
  /** 'v' = lines run up / down the view, 'h' = left / right */
  dir: 'v' | 'h';
  /** the two line positions across the run direction, image px */
  q: [number, number];
  /** entry edge (image px) and the direction to go in from it */
  start: number;
  step: 1 | -1;
  /** the far edge of the part in that direction */
  end: number;
}

export interface HiddenDepth {
  /** depth in px from the entry face, or null when the lines run right through */
  px: number | null;
  /** how much of the run is drawn (dashes: well below 1) */
  ink: number;
}

let cache: { img: ImageData; dark: Uint8Array } | null = null;
/** ink mask that keeps light grey lines too (hidden lines are often drawn lighter than outlines) */
const darkOf = (img: ImageData) => {
  if (cache && cache.img === img) return cache.dark;
  const n = img.width * img.height;
  const gray = new Uint8Array(n);
  const hist = new Uint32Array(256);
  for (let i = 0; i < n; i++) {
    const v = Math.round(0.299 * img.data[i * 4] + 0.587 * img.data[i * 4 + 1] + 0.114 * img.data[i * 4 + 2]);
    gray[i] = v;
    hist[v]++;
  }
  let acc = 0, paper = 255;
  for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= n / 2) { paper = v; break; } }
  const strong = adaptiveDark(gray, img.width, img.height);
  const thr = paper - 30;
  const dark = new Uint8Array(n);
  for (let i = 0; i < n; i++) dark[i] = strong[i] || gray[i] < thr ? 1 : 0;
  cache = { img, dark };
  return dark;
};

/** Measure how far a pair of hidden lines runs in from the entry face. Null when no such pair is drawn. */
export function hiddenDepth(img: ImageData, p: HiddenProbe): HiddenDepth | null {
  const dark = darkOf(img);
  const W = img.width, H = img.height;
  const at = (t: number, q: number) => {
    const x = p.dir === 'v' ? q : t, y = p.dir === 'v' ? t : q;
    for (let d = -2; d <= 2; d++) {
      const X = p.dir === 'v' ? x + d : x, Y = p.dir === 'v' ? y : y + d;
      if (X >= 0 && Y >= 0 && X < W && Y < H && dark[Math.round(Y) * W + Math.round(X)]) return true;
    }
    return false;
  };
  const total = Math.abs(p.end - p.start);
  if (total < 6) return null;
  const skip = 3; // the outline at the entry face itself
  const maxGap = Math.max(5, total * 0.06);
  const runs = p.q.map((q) => {
    let last = -1, gap = 0, on = 0, n = 0;
    for (let i = skip; i <= total - 1; i++) {
      const t = p.start + p.step * i;
      n++;
      if (at(t, q)) { last = i; gap = 0; on++; }
      else if (last >= 0 && ++gap > maxGap) break;
      else if (last < 0 && i > skip + maxGap) break; // nothing near the entry face
    }
    return { last, ink: n ? on / Math.max(1, last) : 0 };
  });
  if (runs.some((r) => r.last < 0)) return null;
  const [a, b] = runs.map((r) => r.last);
  // the two lines of one hole stop together
  if (Math.abs(a - b) > Math.max(4, 0.12 * Math.max(a, b))) return null;
  const px = (a + b) / 2;
  const ink = (runs[0].ink + runs[1].ink) / 2;
  if (px < 4) return null;
  return { px: px >= total - 4 ? null : px, ink };
}
