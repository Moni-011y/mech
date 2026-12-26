/**
 * Reads dimension text (Ø13, R16, 2XØ6 ↓18, 45, 81°) from a drawing image with Tesseract (runs in the
 * browser; worker, engine and English data are served from /ocr in this site, nothing is fetched elsewhere).
 */
export type DimKind = 'dia' | 'rad' | 'len' | 'ang';
export interface DimText {
  raw: string;
  kind: DimKind;
  value: number;
  count: number;
  depth?: number;
  thru?: boolean;
  /** position in the source image (px) */
  bbox: { x0: number; y0: number; x1: number; y1: number };
  conf: number;
}

let workerP: Promise<import('tesseract.js').Worker> | null = null;
async function getWorker() {
  if (!workerP) {
    workerP = (async () => {
      const T = await import('tesseract.js');
      const w = await T.createWorker('eng', 1, {
        workerPath: '/ocr/worker.min.js',
        corePath: '/ocr/core',
        langPath: '/ocr/lang',
        workerBlobURL: false,
        gzip: true,
      });
      await w.setParameters({ tessedit_pageseg_mode: T.PSM.SPARSE_TEXT, preserve_interword_spaces: '1' });
      return w;
    })().catch((e) => {
      workerP = null;
      throw e;
    });
  }
  return workerP;
}

const DIA = /[ØøΦφ⌀∅@©®%$¢]/;

/** Parse one OCR line into dimensions (one line can hold e.g. "2XØ6 ↓18.00"). */
export function parseDimLine(text: string): Omit<DimText, 'bbox' | 'conf'>[] {
  const raw = text.trim();
  if (!raw || /SCALE|DETAIL|VIEW|SHEET|DATE|DRAWN|TITLE|SIZE|REV/i.test(raw)) return [];
  let t = raw.replace(/,/g, '.').replace(/(?<=\d)[Oo](?=\d)/g, '0').replace(/(?<=\d)\s+\.(?=\d)/g, '.');
  let count = 1;
  const cm = t.match(/(\d+)\s*[Xx×]\s*(?=\S)/);
  if (cm && Number(cm[1]) >= 2 && Number(cm[1]) <= 50) {
    count = Number(cm[1]);
    t = t.replace(cm[0], ' ');
  }
  const thru = /THRU|THROUGH/i.test(t);
  const out: Omit<DimText, 'bbox' | 'conf'>[] = [];
  // tokens: optional prefix symbol + number + optional degree sign
  const re = /(R|DIA\s*|[ØøΦφ⌀∅@©®%$¢]|[↓VvY¥](?=\s*\d))?\s*(\d+(?:\.\d+)?)\s*(°|º|˚)?/g;
  let m: RegExpExecArray | null;
  let last: Omit<DimText, 'bbox' | 'conf'> | null = null;
  while ((m = re.exec(t))) {
    const pre = (m[1] || '').trim();
    const v = Number(m[2]);
    if (!isFinite(v) || v <= 0 || v > 5000) continue;
    if (/^[↓VvY¥]$/.test(pre) && last) {
      last.depth = v; // depth symbol after a hole callout
      continue;
    }
    let kind: DimKind = 'len';
    if (m[3]) kind = 'ang';
    else if (pre === 'R') kind = 'rad';
    else if (pre && (DIA.test(pre) || /DIA/i.test(pre))) kind = 'dia';
    const d = { raw, kind, value: v, count, thru: thru || undefined };
    out.push(d);
    last = d;
  }
  // a hole callout (2X.., ..↓18, THRU) without a readable Ø sign is still a diameter
  if (out.length && out[0].kind === 'len' && (count > 1 || thru || out[0].depth)) out[0].kind = 'dia';
  return out;
}

/** All text lines the OCR finds (for checking what was read). */
export async function readLines(img: ImageData, scale = 3, opts: { dropColour?: boolean; thr?: number; grow?: number; psm?: string } = {}): Promise<{ text: string; conf: number; bbox: DimText['bbox'] }[]> {
  const c = upscale(img, scale, opts);
  const w = await getWorker();
  if (opts.psm) await w.setParameters({ tessedit_pageseg_mode: opts.psm as never });
  const res = await w.recognize(c, {}, { blocks: true, text: false });
  const out: { text: string; conf: number; bbox: DimText['bbox'] }[] = [];
  for (const b of res.data.blocks ?? []) for (const p of b.paragraphs) for (const l of p.lines) {
    out.push({ text: l.text.trim(), conf: l.confidence, bbox: { x0: l.bbox.x0 / scale, y0: l.bbox.y0 / scale, x1: l.bbox.x1 / scale, y1: l.bbox.y1 / scale } });
  }
  return out;
}

/**
 * Prepare for OCR: drop coloured pixels (part outlines are usually drawn in colour, dimension text in
 * black/grey), turn the rest into black text on white, then enlarge.
 */
export function upscale(img: ImageData, scale: number, opts: { dropColour?: boolean; thr?: number; grow?: number } = {}): HTMLCanvasElement {
  const { dropColour = true, thr = 175, grow = 1 } = opts;
  // 1. colour lines -> white, keep grey levels for the rest
  const d = new ImageData(img.width, img.height);
  for (let i = 0; i < img.width * img.height; i++) {
    const r = img.data[i * 4], g = img.data[i * 4 + 1], b = img.data[i * 4 + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    const colour = dropColour && mx - mn > 40 && (mx - mn) / Math.max(1, mx) > 0.3;
    const v = colour ? 255 : Math.round(0.299 * r + 0.587 * g + 0.114 * b);
    d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v;
    d.data[i * 4 + 3] = 255;
  }
  // 2. enlarge smoothly
  const src = document.createElement('canvas');
  src.width = img.width;
  src.height = img.height;
  src.getContext('2d')!.putImageData(d, 0, 0);
  const c = document.createElement('canvas');
  const W = (c.width = Math.round(img.width * scale)), H = (c.height = Math.round(img.height * scale));
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, W, H);
  // 3. threshold, then thicken thin strokes by `grow` px
  const big = ctx.getImageData(0, 0, W, H);
  const ink = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) ink[i] = big.data[i * 4] < thr ? 1 : 0;
  const out = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = 0;
    for (let a = -grow; a <= grow && !v; a++) for (let b2 = -grow; b2 <= grow && !v; b2++) {
      const X = x + a, Y = y + b2;
      if (X >= 0 && Y >= 0 && X < W && Y < H && ink[Y * W + X]) v = 1;
    }
    out[y * W + x] = v;
  }
  for (let i = 0; i < W * H; i++) {
    const v = out[i] ? 0 : 255;
    big.data[i * 4] = big.data[i * 4 + 1] = big.data[i * 4 + 2] = v;
  }
  ctx.putImageData(big, 0, 0);
  return c;
}

type Bx = { x0: number; y0: number; x1: number; y1: number };
export interface TextBox extends Bx {
  n: number;
  /** character marks, left to right */
  parts: Bx[];
  /** a small raised mark after the text (degree sign) */
  degree?: boolean;
  /** the first mark is a diameter sign (ring with a slash) */
  diaFirst?: boolean;
  /** a lone thin upright mark: the digit 1 */
  one?: boolean;
}

/**
 * Find text snippets: small character-sized marks (not part lines, not filled pictures) grouped into
 * horizontal runs. Coordinates are image px.
 */
export function findTextBoxes(img: ImageData): TextBox[] {
  const { width: w, height: h, data } = img;
  const ink = new Uint8Array(w * h);
  const inkThr = 215;
  // coloured lines are usually the part outline (text in black); on a sheet drawn all in one colour the text is
  // coloured too, so then colour counts as ink
  let dark = 0, coloured = 0;
  const isCol = (r: number, g: number, b: number) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return mx - mn > 40 && (mx - mn) / Math.max(1, mx) > 0.3; };
  for (let i = 0; i < w * h; i += 3) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
    if (0.299 * r + 0.587 * g + 0.114 * b >= 160) continue;
    dark++;
    if (isCol(r, g, b)) coloured++;
  }
  const colourIsInk = dark > 0 && coloured > 0.6 * dark;
  for (let i = 0; i < w * h; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
    const colour = !colourIsInk && isCol(r, g, b);
    // coloured ink is judged by its darkest channel-weighted value (light blue antialiasing stays out)
    ink[i] = !colour && 0.299 * r + 0.587 * g + 0.114 * b < (colourIsInk ? 190 : inkThr) ? 1 : 0;
  }
  // connected components (8-neighbour)
  const diagInk = (c: Bx) => {
    let best = 0;
    for (const dir of [1, -1]) {
      let hit = 0;
      const N = 14;
      for (let i = 0; i < N; i++) {
        const t = (i + 0.5) / N;
        const x = Math.round(c.x0 + t * (c.x1 - c.x0));
        const y = Math.round(dir > 0 ? c.y1 - t * (c.y1 - c.y0) : c.y0 + t * (c.y1 - c.y0));
        let on = false;
        for (let a = -1; a <= 1 && !on; a++) for (let b = -1; b <= 1 && !on; b++) {
          const X = x + a, Y = y + b;
          if (X >= 0 && Y >= 0 && X < w && Y < h && ink[Y * w + X]) on = true;
        }
        if (on) hit++;
      }
      best = Math.max(best, hit / N);
    }
    return best;
  };
  const lab = new Int32Array(w * h).fill(-1);
  const comps: { x0: number; y0: number; x1: number; y1: number; n: number }[] = [];
  const st: number[] = [];
  for (let s0 = 0; s0 < w * h; s0++) {
    if (!ink[s0] || lab[s0] >= 0) continue;
    const id = comps.length;
    const c = { x0: w, y0: h, x1: 0, y1: 0, n: 0 };
    lab[s0] = id;
    st.push(s0);
    while (st.length) {
      const i = st.pop()!;
      const x = i % w, y = (i / w) | 0;
      c.n++;
      if (x < c.x0) c.x0 = x;
      if (x > c.x1) c.x1 = x;
      if (y < c.y0) c.y0 = y;
      if (y > c.y1) c.y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy;
        if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
        const j = Y * w + X;
        if (ink[j] && lab[j] < 0) { lab[j] = id; st.push(j); }
      }
    }
    comps.push(c);
  }
  const maxH = Math.max(14, Math.min(60, h * 0.05));
  const chars = comps.filter((c) => {
    const cw = c.x1 - c.x0 + 1, ch = c.y1 - c.y0 + 1;
    if (ch < 4 || ch > maxH || cw > maxH * 1.6) return false;
    if (c.n > 0.75 * cw * ch && cw * ch > 30) return false; // filled marks (arrow heads, shading)
    if (cw > ch * 5) return false; // dashes / short lines
    return true;
  });
  // typical character height, from glyph-shaped marks only (dashes of dashed lines are 1-2 px wide)
  const glyph = chars.filter((c) => c.x1 - c.x0 + 1 >= 3 && c.y1 - c.y0 + 1 >= 6);
  const hs = glyph.map((c) => c.y1 - c.y0 + 1).sort((a, b) => a - b);
  const typ = hs.length ? hs[Math.floor(hs.length * 0.6)] : 10;
  const cand = chars.filter((c) => {
    const cw = c.x1 - c.x0 + 1, ch = c.y1 - c.y0 + 1;
    if (ch < typ * 0.45 || ch > typ * 1.8) return false;
    if (cw <= 2 && ch < typ * 0.8) return false; // dash, not a '1'
    return true;
  });
  // small marks (decimal points, degree signs) that may sit next to text
  const small = chars.length ? comps.filter((c) => {
    const cw = c.x1 - c.x0 + 1, ch = c.y1 - c.y0 + 1;
    return ch >= 2 && ch < typ * 0.6 && cw >= 2 && cw <= typ * 0.7;
  }) : [];
  cand.sort((a, b) => a.x0 - b.x0);
  const ws = cand.map((c) => c.x1 - c.x0 + 1).sort((a, b) => a - b);
  const digitW = ws.length ? ws[Math.floor(ws.length / 2)] : 6;
  const boxes: TextBox[] = [];
  for (const c of cand) {
    const ch = c.y1 - c.y0 + 1;
    let joined = false;
    for (const b of boxes) {
      const bh = b.y1 - b.y0 + 1;
      const ov = Math.min(b.y1, c.y1) - Math.max(b.y0, c.y0);
      // a diameter sign after a clear gap starts a new dimension ("Ø12  Ø18" side by side)
      const gap = c.x0 - b.x1;
      const pw = b.parts.slice(b.parts.length > 1 ? 1 : 0).map((q) => q.x1 - q.x0 + 1).sort((m, n) => m - n);
      const partW = pw.length ? pw[Math.floor(pw.length / 2)] : digitW;
      const f0 = b.parts[0];
      const likeFirst = b.parts.length > 1 && Math.abs(c.x1 - c.x0 - (f0.x1 - f0.x0)) <= 2 && Math.abs(c.y1 - c.y0 - (f0.y1 - f0.y0)) <= 2 && diagInk(f0) >= 0.8;
      if (gap > 0.55 * bh && ch >= 0.8 * bh && c.x1 - c.x0 + 1 >= Math.max(1.12 * partW, 0.7 * ch) && (diagInk(c) >= 0.8 || (likeFirst && diagInk(c) >= 0.55))) continue;
      if (ov > 0.4 * Math.min(bh, ch) && c.x0 - b.x1 < 1.25 * Math.max(bh, ch) && c.x0 - b.x1 > -2) {
        b.x0 = Math.min(b.x0, c.x0); b.x1 = Math.max(b.x1, c.x1); b.y0 = Math.min(b.y0, c.y0); b.y1 = Math.max(b.y1, c.y1); b.n++;
        b.parts.push({ x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1 });
        joined = true;
        break;
      }
    }
    if (!joined) boxes.push({ x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1, n: 1, parts: [{ x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1 }] });
  }
  for (const b of boxes) {
    const bh = b.y1 - b.y0 + 1;
    // a small mark just right of the text and in its upper half = degree sign
    b.degree = small.some((m) => m.x0 >= b.x1 - 1 && m.x0 - b.x1 < bh * 0.8 && m.y1 <= b.y0 + bh * 0.55 && m.y0 >= b.y0 - bh * 0.3);
    const f = b.parts[0];
    const fh = f.y1 - f.y0 + 1;
    // diameter sign: a ring crossed by a slash, so the diagonal of its box is inked almost all the way
    const others = b.parts.slice(1).map((q) => q.x1 - q.x0 + 1).sort((m, n) => m - n);
    const ow = others.length ? others[Math.floor(others.length / 2)] : 0;
    // ...and wider than the digits after it (3 and 5 also ink a diagonal, but are digit-width)
    b.diaFirst = b.n > 1 && !b.degree && fh >= bh * 0.8 && diagInk(f) >= 0.8 && f.x1 - f.x0 + 1 >= ow * 1.12;
    b.one = b.n === 1 && f.x1 - f.x0 + 1 <= 3 && fh >= typ * 0.8 && fh <= typ * 1.25;
  }
  return boxes.filter((b) => b.n > 1 || (b.y1 - b.y0 + 1 >= typ * 0.8 && (b.x1 - b.x0 + 1 > 3 || b.one)));
}

export function cropForOcr(img: ImageData, b: TextBox, context = false, light = false): HTMLCanvasElement {
  const pad = Math.ceil((b.y1 - b.y0 + 1) * 0.4) + 2;
  const x0 = Math.max(0, b.x0 - pad), y0 = Math.max(0, b.y0 - pad);
  const x1 = Math.min(img.width - 1, b.x1 + pad), y1 = Math.min(img.height - 1, b.y1 + pad);
  const sub = new ImageData(x1 - x0 + 1, y1 - y0 + 1);
  // copy the text box itself; the margin around it is left white, so dimension and leader lines running up
  // to the text do not get read as characters
  const m = 1;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const si = (y * img.width + x) * 4, di = ((y - y0) * sub.width + (x - x0)) * 4;
    const inBox = context || (x >= b.x0 - m && x <= b.x1 + m && y >= b.y0 - m && y <= b.y1 + m);
    for (let k = 0; k < 3; k++) sub.data[di + k] = inBox ? img.data[si + k] : 255;
    sub.data[di + 3] = 255;
  }
  const scale = Math.max(2, Math.min(8, 40 / (b.y1 - b.y0 + 1)));
  // coloured pixels are dropped as part outlines, unless the text itself is coloured (all-blue CAD sheets)
  let ink = 0, col = 0;
  for (let y = Math.max(0, b.y0); y <= Math.min(img.height - 1, b.y1); y++) for (let x = Math.max(0, b.x0); x <= Math.min(img.width - 1, b.x1); x++) {
    const i = (y * img.width + x) * 4, r = img.data[i], g = img.data[i + 1], bl = img.data[i + 2];
    const mx = Math.max(r, g, bl), mn = Math.min(r, g, bl);
    if (0.299 * r + 0.587 * g + 0.114 * bl > 200) continue;
    ink++;
    if (mx - mn > 40 && (mx - mn) / Math.max(1, mx) > 0.3) col++;
  }
  const dropColour = !(ink > 0 && col > 0.5 * ink);
  // faint text (thin grey strokes): keep lighter pixels as ink
  const gs: number[] = [];
  for (let y = Math.max(0, b.y0); y <= Math.min(img.height - 1, b.y1); y++) for (let x = Math.max(0, b.x0); x <= Math.min(img.width - 1, b.x1); x++) {
    const i = (y * img.width + x) * 4, v = 0.299 * img.data[i] + 0.587 * img.data[i + 1] + 0.114 * img.data[i + 2];
    if (v < 235) gs.push(v);
  }
  gs.sort((p, q) => p - q);
  const faint = light && gs.length > 0 && gs[Math.floor(gs.length / 2)] > 140;
  return upscale(sub, scale, { thr: faint ? 232 : 200, grow: Math.round(scale / 4), dropColour });
}

async function ocrBox(w: import('tesseract.js').Worker, T: typeof import('tesseract.js'), img: ImageData, b: TextBox): Promise<{ text: string; conf: number }> {
  if (b.one) return { text: '1', conf: 70 };
  if (b.n === 1) await w.setParameters({ tessedit_pageseg_mode: T.PSM.SINGLE_WORD, tessedit_char_whitelist: '0123456789' });
  else await w.setParameters({ tessedit_pageseg_mode: T.PSM.SINGLE_LINE, tessedit_char_whitelist: '' });
  const r = await w.recognize(cropForOcr(img, b));
  let best = { text: (r.data.text || '').trim(), conf: r.data.confidence };
  // unsure: read again with the surroundings left in (some glyphs touch their dimension line) and keep the surer
  // (and, for faint thin strokes, with lighter pixels kept as ink)
  // a read with no digit in it is no dimension, however sure the reader is
  const score = (t: string, c: number) => c - (/\d/.test(t) ? 0 : 60);
  // (single marks are mostly arrow heads and scraps: not worth the extra reads)
  for (const [ctx, light] of b.n >= 2 ? ([[false, true], [true, false]] as const) : []) {
    if (score(best.text, best.conf) >= 60) break;
    const r2 = await w.recognize(cropForOcr(img, b, ctx, light));
    const t2 = (r2.data.text || '').trim();
    if (score(t2, r2.data.confidence) > score(best.text, best.conf)) best = { text: t2, conf: r2.data.confidence };
  }
  return best;
}

/** Correct typical OCR misreads using the shapes found: diameter sign, degree sign. */
export function fixText(text: string, b: TextBox, conf = 0): string {
  let t = text.replace(/\s+/g, ' ').trim();
  // common misreads in hole callouts
  // leader / dimension line ends read as dashes at the start or end
  t = t.replace(/^[-–—_~=.,'"`]+\s*/, '').replace(/\s*[-–—_~=,'"`]+$/, '');
  t = t.replace(/[T1I]?HR[LUJIl1]?\b/gi, 'THRU').replace(/(\d)THRU/g, '$1 THRU').replace(/\bA[LI1]{2}\b/gi, 'ALL');
  // diameter sign misread as @ / ¢ / # before a number
  t = t.replace(/[@¢#](?=\s*\d)/g, 'Ø');
  // thin CAD fonts: 1 read as I / l / |, 0 read as C / O in a number
  t = t.replace(/(?<![A-Za-z])[0-9IlC|Oo]{2,4}(?![A-Za-z])/g, (w) => (/[0-9Il|]/.test(w) ? w.replace(/[Il|]/g, '1').replace(/[COo]/g, '0') : w));
  const callout = /THRU|[¥↓]|^\d+\s*[Xx×]/.test(t);
  // diameter sign: geometry says so, and the reader was unsure or it is a hole callout
  if (b.diaFirst && /^[0-9OoQ@$%PpBD©®¢φΦøØ]/.test(t) && !/^[ØøΦφ⌀]/.test(t) && (conf < 60 || callout || !/^\d/.test(t))) t = 'Ø' + t.slice(1);
  // after a count prefix (2X) the next mark is a diameter sign
  t = t.replace(/^(\d+\s*[Xx×]\s*)[PpBb9@$%©®0OoQ](?=\s*\d)/, '$1Ø');
  // I / l between or next to digits is a 1
  t = t.replace(/(?<=[Ø\d.])[Il|](?=[\d.]|THRU|$)/g, '1').replace(/(?<=Ø)[Il|]/g, '1');
  // a diameter with more digits than the marks found: the diameter sign was read as an extra digit (Ø8 -> Ø38)
  // (also in a callout: marks found = Ø + digits + letters, so the digits can be counted)
  const dm = /^Ø(\d+)(.*)$/.exec(t);
  if (b.diaFirst && dm && b.n >= 2) {
    const letters = (dm[2].match(/[A-Za-z]/g) ?? []).length;
    const want = b.n - 1 - letters;
    if (want >= 1 && dm[1].length > want) t = 'Ø' + dm[1].slice(dm[1].length - want) + dm[2];
  }
  if (b.degree && !/[°º˚]/.test(t)) t = /\d[8o0O]$/.test(t) && t.replace(/\D/g, '').length >= 3 ? t.slice(0, -1) + '°' : t + '°';
  return t;
}

/** OCR every text snippet on its own (single line) and return the dimensions found. */
/** Smooth resize / quarter turn of an image (canvas). */
function transformImage(img: ImageData, scale: number, turn: 0 | 1): ImageData {
  const src = document.createElement('canvas');
  src.width = img.width;
  src.height = img.height;
  src.getContext('2d')!.putImageData(img, 0, 0);
  const W = Math.round(img.width * scale), H = Math.round(img.height * scale);
  const c = document.createElement('canvas');
  c.width = turn ? H : W;
  c.height = turn ? W : H;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.imageSmoothingQuality = 'high';
  if (turn) {
    // quarter turn clockwise: text written bottom-to-top becomes horizontal
    ctx.translate(H, 0);
    ctx.rotate(Math.PI / 2);
  }
  ctx.drawImage(src, 0, 0, W, H);
  return ctx.getImageData(0, 0, c.width, c.height);
}

/**
 * Text passes: small drawings are enlarged first (text a few px high cannot be read),
 * and a second pass on the image turned a quarter reads vertical dimensions.
 */
export function textPasses(img: ImageData) {
  // (enlarged and quarter-turned passes were tried: on low-resolution images they mostly add misreads)
  void transformImage;
  return [{ img, minN: 1, back: (b: Bx): Bx => ({ x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1 }) }];
}

/** `texts`, when given, collects every snippet read (words too), for recognising the kind of part. */
export async function readDimensions(img: ImageData, texts?: string[]): Promise<DimText[]> {
  const T = await import('tesseract.js');
  const w = await getWorker();
  const dims: DimText[] = [];
  for (const ps of textPasses(img)) {
    for (const b of findTextBoxes(ps.img)) {
      if (b.n < ps.minN) continue;
      // text under 10 px high cannot be read reliably: stray digits from it would set a wrong scale
      if (b.y1 - b.y0 + 1 < 10) continue;
      const { text, conf } = await ocrBox(w, T, ps.img, b);
      if (texts && text) texts.push(text);
      const fixed = fixText(text, b, conf);
      const digits = text.replace(/[^0-9]/g, '').length / Math.max(1, text.replace(/\s/g, '').length);
      // unsure reads are kept only with other evidence: mostly digits, a hole callout, or a diameter sign found by shape
      const diaShape = b.diaFirst && /^Ø\d+(\.\d+)?$/.test(fixed);
      if (!text || (conf < 35 && !diaShape && !(b.n >= 3 && (digits >= 0.6 || /THRU|[¥↓]/.test(fixed))))) continue;
      const bb = ps.back(b);
      for (const d of parseDimLine(fixed)) dims.push({ ...d, conf, bbox: bb });
    }
  }
  await w.setParameters({ tessedit_pageseg_mode: T.PSM.SPARSE_TEXT, tessedit_char_whitelist: '' });
  return dims;
}

/** Debug helper: snippets with the raw OCR text. */
export async function readSnippets(img: ImageData): Promise<{ box: TextBox; text: string; conf: number }[]> {
  const T = await import('tesseract.js');
  const w = await getWorker();
  const out: { box: TextBox; text: string; conf: number }[] = [];
  for (const ps of textPasses(img)) for (const b of findTextBoxes(ps.img)) {
    if (b.n < ps.minN) continue;
    const { text, conf } = await ocrBox(w, T, ps.img, b);
    out.push({ box: { ...b, ...ps.back(b) }, text: text + ' => ' + fixText(text, b, conf), conf });
  }
  await w.setParameters({ tessedit_pageseg_mode: T.PSM.SPARSE_TEXT, tessedit_char_whitelist: '' });
  return out;
}

export interface Measured {
  label: string;
  px: number;
  kind: 'len' | 'dia';
}
export interface ScaleFit {
  k: number;
  matches: { m: Measured; d: DimText; err: number }[];
}

/** Choose mm/px so that as many measured sizes as possible agree with dimensions read from the drawing. */
export function fitScale(meas: Measured[], dims: DimText[], tol = 0.035): ScaleFit | null {
  const lin = dims.filter((d) => d.kind !== 'ang');
  const target = (d: DimText) => (d.kind === 'rad' ? 2 * d.value : d.value);
  // how much a pairing counts: a diameter matched by a printed diameter is strong evidence
  const weight = (m: Measured, d: DimText) => {
    const dd = d.kind === 'dia' || d.kind === 'rad';
    if (m.kind === 'dia') return dd ? 2 : 0.6;
    return dd ? 0.4 : 1;
  };
  let best: ScaleFit | null = null;
  let bestScore = 0;
  for (const m0 of meas) for (const d0 of lin) {
    if (m0.px < 3 || weight(m0, d0) < 0.5) continue;
    const k = target(d0) / m0.px;
    // one-to-one: every printed value explains at most one measured size (greedy by error)
    const pairs: { m: Measured; d: DimText; err: number; w: number }[] = [];
    for (const m of meas) for (const d of lin) {
      const err = Math.abs(m.px * k - target(d)) / target(d);
      if (err < tol) pairs.push({ m, d, err, w: weight(m, d) });
    }
    pairs.sort((x, y) => y.w - x.w || x.err - y.err);
    const usedM = new Set<Measured>(), usedD = new Set<DimText>();
    const matches: ScaleFit['matches'] = [];
    let score = 0;
    for (const p of pairs) {
      if (usedM.has(p.m) || usedD.has(p.d)) continue;
      usedM.add(p.m);
      usedD.add(p.d);
      matches.push({ m: p.m, d: p.d, err: p.err });
      score += p.w * (1 - p.err / tol / 2);
    }
    if (score > bestScore) {
      bestScore = score;
      const num = matches.reduce((sum, x) => sum + x.m.px * target(x.d), 0);
      const den = matches.reduce((sum, x) => sum + x.m.px * x.m.px, 0);
      best = { k: den ? num / den : k, matches };
    }
  }
  // need real agreement: a printed diameter matched by a measured diameter, or three agreeing sizes. Two plain
  // numbers agreeing is too easy by chance when the reader picks up stray digits from a poor image.
  if (!best) return null;
  const strong = best.matches.some((x) => x.m.kind === 'dia' && (x.d.kind === 'dia' || x.d.kind === 'rad'));
  const multi = best.matches.filter((x) => x.d.value >= 10 || x.d.kind !== 'len').length;
  return strong || best.matches.length >= 3 || (best.matches.length >= 2 && multi >= 2) ? best : null;
}

/** Nearest read dimension to a model value (mm), if within tol. */
export function snapTo(value: number, dims: DimText[], kinds: DimKind[], tol = 0.05): DimText | null {
  let best: DimText | null = null;
  let be = tol;
  for (const d of dims) {
    if (!kinds.includes(d.kind)) continue;
    const t = d.kind === 'rad' && kinds.includes('dia') ? 2 * d.value : d.value;
    const e = Math.abs(value - t) / t;
    if (e < be) {
      be = e;
      best = d;
    }
  }
  return best;
}
