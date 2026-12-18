/**
 * Vector PDF -> ASCII DXF (LINE entities). Runs in the browser with pdf.js.
 * Only vector geometry is converted (lines, rectangles, curves). Text, images and scanned pages are not.
 */
import type { V2 } from './types';

const PT_TO_MM = 25.4 / 72;
const CURVE_STEPS = 10;

export interface PdfDxfResult {
  dxf: string;
  pages: number;
  segments: number;
  paths: number;
}

type Mat = [number, number, number, number, number, number];
const mul = (m: Mat, n: Mat): Mat => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
];

export async function pdfToDxf(file: ArrayBuffer, pageNo: number, scale: number): Promise<PdfDxfResult> {
  const pdfjs = await import('pdfjs-dist');
  const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = worker;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(file) }).promise;
  const n = Math.min(Math.max(1, Math.round(pageNo)), doc.numPages);
  const page = await doc.getPage(n);
  const ol = await page.getOperatorList();
  const OPS = pdfjs.OPS;
  const STROKE = new Set<number>([OPS.stroke, OPS.closeStroke, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke]);

  let ctm: Mat = [1, 0, 0, 1, 0, 0];
  const stack: Mat[] = [];
  const k = PT_TO_MM * scale;
  const lines: string[] = [];
  let segments = 0;
  let paths = 0;
  const num = (v: number) => (Math.round(v * 1e4) / 1e4).toString();
  const emit = (a: V2, b: V2) => {
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6) return;
    lines.push('0', 'LINE', '8', '0', '10', num(a[0]), '20', num(a[1]), '30', '0', '11', num(b[0]), '21', num(b[1]), '31', '0');
    segments++;
  };

  for (let i = 0; i < ol.fnArray.length; i++) {
    const fn = ol.fnArray[i];
    const a = ol.argsArray[i] as unknown;
    if (fn === OPS.save) stack.push(ctm);
    else if (fn === OPS.restore) ctm = stack.pop() ?? ctm;
    else if (fn === OPS.transform) ctm = mul(ctm, a as Mat);
    else if (fn === OPS.constructPath) {
      const [paint, data] = a as [number, ArrayLike<number>[]];
      if (!STROKE.has(paint)) continue;
      const d = data[0];
      const T = (x: number, y: number): V2 => [(ctm[0] * x + ctm[2] * y + ctm[4]) * k, (ctm[1] * x + ctm[3] * y + ctm[5]) * k];
      let cur: V2 | null = null;
      let start: V2 | null = null;
      let j = 0;
      paths++;
      while (j < d.length) {
        const op = d[j++];
        if (op === 0) {
          cur = start = T(d[j], d[j + 1]);
          j += 2;
        } else if (op === 1) {
          const p = T(d[j], d[j + 1]);
          j += 2;
          if (cur) emit(cur, p);
          cur = p;
        } else if (op === 2 || op === 3) {
          const pts: V2[] = [];
          const m = op === 2 ? 3 : 2;
          for (let q = 0; q < m; q++) pts.push(T(d[j + 2 * q], d[j + 2 * q + 1]));
          j += 2 * m;
          if (cur) {
            const p0: V2 = cur;
            let prev: V2 = p0;
            for (let s = 1; s <= CURVE_STEPS; s++) {
              const t = s / CURVE_STEPS;
              const u = 1 - t;
              const p: V2 =
                op === 2
                  ? [u * u * u * p0[0] + 3 * u * u * t * pts[0][0] + 3 * u * t * t * pts[1][0] + t * t * t * pts[2][0], u * u * u * p0[1] + 3 * u * u * t * pts[0][1] + 3 * u * t * t * pts[1][1] + t * t * t * pts[2][1]]
                  : [u * u * p0[0] + 2 * u * t * pts[0][0] + t * t * pts[1][0], u * u * p0[1] + 2 * u * t * pts[0][1] + t * t * pts[1][1]];
              emit(prev, p);
              prev = p;
            }
            cur = prev;
          }
        } else if (op === 4) {
          if (cur && start) emit(cur, start);
          cur = start;
        } else break;
      }
    }
  }
  if (segments === 0) throw new Error('No vector lines found on this page. It is probably a scanned image.');
  const dxf = ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES', ...lines, '0', 'ENDSEC', '0', 'EOF', ''].join('\n');
  return { dxf, pages: doc.numPages, segments, paths };
}

/** Render one PDF page to ImageData (for scanned PDFs), longest side <= maxDim. */
export async function renderPdfPage(file: ArrayBuffer, pageNo: number, maxDim = 1600): Promise<ImageData> {
  const pdfjs = await import('pdfjs-dist');
  const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = worker;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(file) }).promise;
  const page = await doc.getPage(Math.min(Math.max(1, Math.round(pageNo)), doc.numPages));
  const base = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: maxDim / Math.max(base.width, base.height) });
  const c = document.createElement('canvas');
  c.width = Math.round(viewport.width);
  c.height = Math.round(viewport.height);
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  await page.render({ canvas: c, canvasContext: ctx, viewport }).promise;
  return ctx.getImageData(0, 0, c.width, c.height);
}
