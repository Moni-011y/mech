/** ASCII DXF -> extruded-part spec. Supports LINE, ARC, CIRCLE, LWPOLYLINE, POLYLINE/VERTEX (bulges are treated as straight). */
import { validateSpec, type DrawingSpec } from './drawingSpec';
import type { V2 } from './types';

type Pair = [number, string];

function pairs(text: string): Pair[] {
  const lines = text.split(/\r?\n/);
  const out: Pair[] = [];
  for (let i = 0; i + 1 < lines.length; i += 2) out.push([parseInt(lines[i].trim(), 10), lines[i + 1].trim()]);
  return out;
}

const area = (p: V2[]) => {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const [x0, y0] = p[i];
    const [x1, y1] = p[(i + 1) % p.length];
    a += x0 * y1 - x1 * y0;
  }
  return a / 2;
};

const inside = (pt: V2, poly: V2[]) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};

export function dxfToSpec(text: string, thickness: number, fileName: string): DrawingSpec {
  if (!/\bSECTION\b/.test(text) || !/\bENTITIES\b/.test(text)) throw new Error('This is not an ASCII DXF file (binary DXF is not supported).');
  const p = pairs(text);
  const start = p.findIndex((q, i) => q[0] === 2 && q[1] === 'ENTITIES' && p[i - 1]?.[1] === 'SECTION');
  if (start < 0) throw new Error('No ENTITIES section found.');
  const loops: V2[][] = [];
  const open: V2[][] = []; // open polylines, from lines/arcs/open polylines
  let unitScale = 1;
  const ins = p.findIndex((q, i) => q[0] === 9 && q[1] === '$INSUNITS');
  if (ins >= 0 && p[ins + 1]?.[0] === 70) {
    const u = parseInt(p[ins + 1][1], 10);
    unitScale = u === 1 ? 25.4 : u === 4 ? 1 : u === 5 ? 10 : u === 6 ? 1000 : 1;
  }

  let i = start + 1;
  const num = (v: string) => parseFloat(v);
  while (i < p.length && !(p[i][0] === 0 && p[i][1] === 'ENDSEC')) {
    if (p[i][0] !== 0) {
      i++;
      continue;
    }
    const type = p[i][1];
    let j = i + 1;
    const d: Record<number, string[]> = {};
    const verts: V2[] = [];
    let cur: V2 | null = null;
    while (j < p.length && p[j][0] !== 0) {
      const [c, v] = p[j];
      (d[c] ||= []).push(v);
      if (type === 'LWPOLYLINE') {
        if (c === 10) cur = [num(v), 0], verts.push(cur);
        else if (c === 20 && cur) cur[1] = num(v);
      }
      j++;
    }
    const g = (c: number) => num(d[c]?.[0] ?? '0');
    if (type === 'LINE') open.push([[g(10), g(20)], [g(11), g(21)]]);
    else if (type === 'CIRCLE') {
      const r = g(40);
      const n = 64;
      loops.push(Array.from({ length: n }, (_, k) => [g(10) + r * Math.cos((2 * Math.PI * k) / n), g(20) + r * Math.sin((2 * Math.PI * k) / n)] as V2));
    } else if (type === 'ARC') {
      const r = g(40);
      const a0 = (g(50) * Math.PI) / 180;
      let a1 = (g(51) * Math.PI) / 180;
      if (a1 <= a0) a1 += 2 * Math.PI;
      const n = Math.max(4, Math.ceil(((a1 - a0) * 180) / Math.PI / 6));
      open.push(Array.from({ length: n + 1 }, (_, k) => [g(10) + r * Math.cos(a0 + ((a1 - a0) * k) / n), g(20) + r * Math.sin(a0 + ((a1 - a0) * k) / n)] as V2));
    } else if (type === 'LWPOLYLINE') {
      if (verts.length >= 2) ((g(70) & 1) === 1 ? loops : open).push((g(70) & 1) === 1 ? verts : verts);
    } else if (type === 'POLYLINE') {
      const pv: V2[] = [];
      const closed = (g(70) & 1) === 1;
      let k = j;
      while (k < p.length && !(p[k][0] === 0 && p[k][1] === 'SEQEND')) {
        if (p[k][0] === 0 && p[k][1] === 'VERTEX') {
          let x = 0, y = 0, m = k + 1;
          while (m < p.length && p[m][0] !== 0) {
            if (p[m][0] === 10) x = num(p[m][1]);
            if (p[m][0] === 20) y = num(p[m][1]);
            m++;
          }
          pv.push([x, y]);
          k = m;
        } else k++;
      }
      if (pv.length >= 2) (closed ? loops : open).push(pv);
      j = k;
    }
    i = j;
  }

  // chain open pieces into closed loops (endpoint hash, linear time)
  const Q = 100; // 0.01 drawing-unit grid
  const key = (q: V2) => `${Math.round(q[0] * Q)},${Math.round(q[1] * Q)}`;
  const byEnd = new Map<string, number[]>();
  open.forEach((o, idx) => {
    for (const q of [o[0], o[o.length - 1]]) {
      const k = key(q);
      (byEnd.get(k) ?? byEnd.set(k, []).get(k)!).push(idx);
    }
  });
  const taken = new Uint8Array(open.length);
  for (let idx = 0; idx < open.length; idx++) {
    if (taken[idx]) continue;
    taken[idx] = 1;
    let chain = open[idx].slice();
    for (;;) {
      const tail = chain[chain.length - 1];
      if (chain.length > 3 && key(tail) === key(chain[0])) break;
      const cand = (byEnd.get(key(tail)) ?? []).find((c) => !taken[c]);
      if (cand === undefined) break;
      taken[cand] = 1;
      const piece = open[cand];
      chain = key(piece[0]) === key(tail) ? chain.concat(piece.slice(1)) : chain.concat([...piece].reverse().slice(1));
    }
    if (chain.length >= 4 && key(chain[0]) === key(chain[chain.length - 1])) loops.push(chain.slice(0, -1));
  }

  const s = unitScale;
  let sc = loops
    .filter((l) => l.length >= 3)
    .map((l) => {
      const step = Math.ceil(l.length / 2500);
      const r = step > 1 ? l.filter((_, i) => i % step === 0) : l;
      return r.map(([x, y]) => [x * s, y * s] as V2);
    })
    .map((l) => ({ l, a: Math.abs(area(l)) }))
    .filter((e) => e.a > 1e-6)
    .sort((a, b) => b.a - a.a);
  if (!sc.length) throw new Error('No closed outlines found in the DXF. Outlines must be closed (joined lines/arcs, closed polylines or circles).');

  // drop the sheet border (a loop that covers nearly the whole drawing extent) and tiny marks/text
  const bb = (l: V2[]) => l.reduce((m, [x, y]) => [Math.min(m[0], x), Math.min(m[1], y), Math.max(m[2], x), Math.max(m[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
  const ext = bb(sc.flatMap((e) => e.l));
  const extArea = (ext[2] - ext[0]) * (ext[3] - ext[1]);
  let dropped = 0;
  if (sc.length > 1 && sc[0].a > 0.6 * extArea) {
    sc = sc.slice(1);
    dropped = 1;
  }
  const maxA = sc[0].a;
  sc = sc.filter((e) => e.a >= maxA * 1e-4);
  const total = sc.length;

  const parts: Record<string, unknown>[] = [];
  const used = new Uint8Array(sc.length);
  for (let idx = 0; idx < sc.length && parts.length < 40; idx++) {
    if (used[idx]) continue;
    used[idx] = 1;
    const outer = sc[idx].l;
    const holes: V2[][] = [];
    for (let k = idx + 1; k < sc.length && holes.length < 100; k++) {
      if (!used[k] && inside(sc[k].l[0], outer)) {
        holes.push(sc[k].l);
        used[k] = 1;
      }
    }
    parts.push({ name: `Profile_${parts.length + 1}`, shape: 'prism', center: [0, 0, 0], polygon: outer, thickness, holeLoops: holes });
  }
  const notes = [`Extruded ${thickness} mm from the closed outlines in the DXF; inner closed loops are holes.`, 'Units taken from $INSUNITS (default mm).'];
  if (dropped) notes.push('The sheet border was ignored.');
  if (total > parts.length) notes.push(`${total} closed outlines found; the ${parts.length} largest top-level ones were built (tiny marks and text outlines are ignored).`);
  return validateSpec({ name: fileName.replace(/\.dxf$/i, '') || 'DXF part', assumptions: notes, parts });
}
