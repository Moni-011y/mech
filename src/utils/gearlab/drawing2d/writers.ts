/**
 * Drawing writers: SVG (vector), DXF (AutoCAD R12 ASCII, real entities on named layers with
 * DASHED / CENTER line types) and PDF (hand-written vector PDF 1.4, Helvetica). No libraries.
 */
import { FONT_K, textWidth, type Layer, type Prim } from './sheet';
import type { V2, ViewId } from './types';

const STYLE: Record<Layer, { w: number; dash?: number[]; color: string; dxf: number; lt: string }> = {
  VISIBLE: { w: 0.5, color: '#0f172a', dxf: 7, lt: 'CONTINUOUS' },
  HIDDEN: { w: 0.3, dash: [3, 1.5], color: '#0f172a', dxf: 4, lt: 'DASHED' },
  CENTER: { w: 0.25, dash: [8, 1.5, 1.5, 1.5], color: '#0f172a', dxf: 1, lt: 'CENTER' },
  DIMENSIONS: { w: 0.25, color: '#0f172a', dxf: 3, lt: 'CONTINUOUS' },
  ANNOTATIONS: { w: 0.25, color: '#0f172a', dxf: 2, lt: 'CONTINUOUS' },
  BORDER: { w: 0.7, color: '#0f172a', dxf: 7, lt: 'CONTINUOUS' },
  TITLE: { w: 0.35, color: '#0f172a', dxf: 7, lt: 'CONTINUOUS' },
};
export const LAYERS = Object.keys(STYLE) as Layer[];

const n3 = (v: number) => `${+v.toFixed(3)}`;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const norm = (a: number) => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);

/* ---------------------------------------------------------------- SVG --------------------- */

export function toSVG(prims: Prim[], W: number, H: number, opts: { boxes?: Partial<Record<ViewId, { x0: number; y0: number; x1: number; y1: number }>> } = {}): string {
  const Y = (y: number) => H - y;
  const one = (p: Prim): string => {
    const el = shape(p);
    return p.dim ? el.replace(/^<(\w+)/, `<$1 data-dim="${esc(p.dim)}"`) : el;
  };
  const shape = (p: Prim): string => {
    const st = STYLE[p.layer];
    const stroke = `stroke="${st.color}" stroke-width="${st.w}"${st.dash ? ` stroke-dasharray="${st.dash.join(' ')}"` : ''} fill="none"`;
    if (p.k === 'line') return `<polyline points="${p.pts.map(([x, y]) => `${n3(x)},${n3(Y(y))}`).join(' ')}" ${stroke} stroke-linejoin="round" stroke-linecap="round"/>`;
    if (p.k === 'solid') return `<polygon points="${p.pts.map(([x, y]) => `${n3(x)},${n3(Y(y))}`).join(' ')}" fill="${st.color}"/>`;
    if (p.k === 'circle') {
      if (p.a0 === undefined) return `<circle cx="${n3(p.c[0])}" cy="${n3(Y(p.c[1]))}" r="${n3(p.r)}" ${stroke}/>`;
      const s: V2 = [p.c[0] + p.r * Math.cos(p.a0), p.c[1] + p.r * Math.sin(p.a0)];
      const e: V2 = [p.c[0] + p.r * Math.cos(p.a1!), p.c[1] + p.r * Math.sin(p.a1!)];
      const large = norm(p.a1! - p.a0) > Math.PI ? 1 : 0;
      return `<path d="M${n3(s[0])},${n3(Y(s[1]))} A${n3(p.r)},${n3(p.r)} 0 ${large} 0 ${n3(e[0])},${n3(Y(e[1]))}" ${stroke}/>`;
    }
    const anchor = p.anchor;
    const rot = p.ang ? ` transform="rotate(${-p.ang} ${n3(p.p[0])} ${n3(Y(p.p[1]))})"` : '';
    return `<text x="${n3(p.p[0])}" y="${n3(Y(p.p[1]))}" font-family="Helvetica, Arial, sans-serif" font-size="${n3(p.h * FONT_K)}" text-anchor="${anchor}"${p.bold ? ' font-weight="bold"' : ''} fill="${st.color}"${rot}>${esc(p.s)}</text>`;
  };
  const groups = new Map<string, Prim[]>();
  for (const p of prims) {
    const k = p.view ?? '';
    (groups.get(k) ?? groups.set(k, []).get(k)!).push(p);
  }
  // in the editor each view gets a transparent hit area so it can be dragged
  const hit = (v: string) => {
    const bx = opts.boxes?.[v as ViewId];
    return bx ? `<rect x="${n3(bx.x0 - 2)}" y="${n3(Y(bx.y1 + 2))}" width="${n3(bx.x1 - bx.x0 + 4)}" height="${n3(bx.y1 - bx.y0 + 4)}" fill="transparent" stroke="none"/>` : '';
  };
  const body = [...groups].map(([v, ps]) => (v ? `<g data-view="${v}"${opts.boxes ? ' style="cursor:move"' : ''}>${hit(v)}${ps.map(one).join('')}</g>` : ps.map(one).join(''))).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">\n<rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>\n${body}\n</svg>\n`;
}

/* ---------------------------------------------------------------- DXF (R12) --------------- */

const dxfText = (s: string) => s.replace(/Ø/g, '%%c').replace(/°/g, '%%d').replace(/±/g, '%%p').replace(/×/g, 'x').replace(/≈/g, '~').replace(/…/g, '...').replace(/[^\x20-\x7e]/g, '?');

export function toDXF(prims: Prim[], W: number, H: number): string {
  const o: string[] = [];
  const g = (code: number, v: string | number) => o.push(String(code), typeof v === 'number' ? n3(v) : v);
  g(0, 'SECTION'); g(2, 'HEADER');
  g(9, '$ACADVER'); g(1, 'AC1009');
  g(9, '$INSBASE'); g(10, 0); g(20, 0); g(30, 0);
  g(9, '$EXTMIN'); g(10, 0); g(20, 0); g(30, 0);
  g(9, '$EXTMAX'); g(10, W); g(20, H); g(30, 0);
  g(9, '$LIMMIN'); g(10, 0); g(20, 0);
  g(9, '$LIMMAX'); g(10, W); g(20, H);
  g(9, '$LTSCALE'); g(40, 1);
  g(9, '$MEASUREMENT'); g(70, '1');
  g(0, 'ENDSEC');
  g(0, 'SECTION'); g(2, 'TABLES');
  // line types
  const lts: [string, string, number[]][] = [['CONTINUOUS', 'Solid line', []], ['DASHED', 'Dashed __ __ __', [3, -1.5]], ['CENTER', 'Center ____ _ ____', [8, -1.5, 1.5, -1.5]]];
  g(0, 'TABLE'); g(2, 'LTYPE'); g(70, String(lts.length));
  for (const [name, desc, pat] of lts) {
    g(0, 'LTYPE'); g(2, name); g(70, '0'); g(3, desc); g(72, '65'); g(73, String(pat.length));
    g(40, pat.reduce((s, v) => s + Math.abs(v), 0));
    for (const v of pat) g(49, v);
  }
  g(0, 'ENDTAB');
  g(0, 'TABLE'); g(2, 'LAYER'); g(70, String(LAYERS.length + 1));
  g(0, 'LAYER'); g(2, '0'); g(70, '0'); g(62, '7'); g(6, 'CONTINUOUS');
  for (const L of LAYERS) { g(0, 'LAYER'); g(2, L); g(70, '0'); g(62, String(STYLE[L].dxf)); g(6, STYLE[L].lt); }
  g(0, 'ENDTAB');
  g(0, 'TABLE'); g(2, 'STYLE'); g(70, '1');
  g(0, 'STYLE'); g(2, 'STANDARD'); g(70, '0'); g(40, 0); g(41, 1); g(50, 0); g(71, '0'); g(42, 2.5); g(3, 'txt'); g(4, '');
  g(0, 'ENDTAB');
  g(0, 'ENDSEC');
  g(0, 'SECTION'); g(2, 'ENTITIES');
  for (const p of prims) {
    const L = p.layer;
    if (p.k === 'line') {
      if (p.pts.length === 2) { g(0, 'LINE'); g(8, L); g(10, p.pts[0][0]); g(20, p.pts[0][1]); g(30, 0); g(11, p.pts[1][0]); g(21, p.pts[1][1]); g(31, 0); continue; }
      g(0, 'POLYLINE'); g(8, L); g(66, '1'); g(10, 0); g(20, 0); g(30, 0); g(70, '0');
      for (const [x, y] of p.pts) { g(0, 'VERTEX'); g(8, L); g(10, x); g(20, y); g(30, 0); }
      g(0, 'SEQEND'); g(8, L);
    } else if (p.k === 'circle') {
      if (p.a0 === undefined) { g(0, 'CIRCLE'); g(8, L); g(10, p.c[0]); g(20, p.c[1]); g(30, 0); g(40, p.r); }
      else { g(0, 'ARC'); g(8, L); g(10, p.c[0]); g(20, p.c[1]); g(30, 0); g(40, p.r); g(50, (norm(p.a0) * 180) / Math.PI); g(51, (norm(p.a1!) * 180) / Math.PI); }
    } else if (p.k === 'solid') {
      const [a, b, c] = p.pts;
      g(0, 'SOLID'); g(8, L); g(10, a[0]); g(20, a[1]); g(30, 0); g(11, b[0]); g(21, b[1]); g(31, 0); g(12, c[0]); g(22, c[1]); g(32, 0); g(13, c[0]); g(23, c[1]); g(33, 0);
    } else {
      const hj = p.anchor === 'start' ? 0 : p.anchor === 'middle' ? 1 : 2;
      g(0, 'TEXT'); g(8, L); g(10, p.p[0]); g(20, p.p[1]); g(30, 0); g(40, p.h); g(1, dxfText(p.s));
      if (p.ang) g(50, p.ang);
      if (hj) { g(72, String(hj)); g(11, p.p[0]); g(21, p.p[1]); g(31, 0); }
    }
  }
  g(0, 'ENDSEC');
  g(0, 'EOF');
  return o.join('\r\n') + '\r\n';
}

/* ---------------------------------------------------------------- PDF --------------------- */

const PT = 72 / 25.4;
const pdfStr = (s: string) => {
  let out = '';
  for (const ch of s) {
    const map: Record<string, number> = { 'Ø': 0xd8, '×': 0xd7, '°': 0xb0, '±': 0xb1, '…': 0x85 };
    let c = map[ch] ?? ch.charCodeAt(0);
    if (ch === '≈') c = 0x7e;
    if (c > 0xff) c = 0x3f;
    if (c === 0x28 || c === 0x29 || c === 0x5c) out += '\\' + String.fromCharCode(c);
    else if (c < 0x20 || c > 0x7e) out += '\\' + c.toString(8).padStart(3, '0');
    else out += String.fromCharCode(c);
  }
  return out;
};

export function toPDF(prims: Prim[], W: number, H: number): Uint8Array {
  const f = (v: number) => (+(v * PT).toFixed(3)).toString();
  const c: string[] = ['0 0 0 RG 0 0 0 rg 1 J 1 j'];
  let cur = '';
  const style = (L: Layer) => {
    const st = STYLE[L];
    const k = `${st.w} [${(st.dash ?? []).map(f).join(' ')}] 0 d`;
    if (k !== cur) { c.push(`${f(st.w)} w [${(st.dash ?? []).map(f).join(' ')}] 0 d`); cur = k; }
  };
  const arcPath = (cx: number, cy: number, r: number, a0: number, a1: number, move: boolean) => {
    let span = norm(a1 - a0);
    if (span < 1e-9) span = 2 * Math.PI;
    const n = Math.ceil(span / (Math.PI / 2));
    const d = span / n;
    const k = (4 / 3) * Math.tan(d / 4);
    let a = a0;
    const ops: string[] = [];
    if (move) ops.push(`${f(cx + r * Math.cos(a))} ${f(cy + r * Math.sin(a))} m`);
    for (let i = 0; i < n; i++) {
      const b = a + d;
      const p1: V2 = [cx + r * (Math.cos(a) - k * Math.sin(a)), cy + r * (Math.sin(a) + k * Math.cos(a))];
      const p2: V2 = [cx + r * (Math.cos(b) + k * Math.sin(b)), cy + r * (Math.sin(b) - k * Math.cos(b))];
      ops.push(`${f(p1[0])} ${f(p1[1])} ${f(p2[0])} ${f(p2[1])} ${f(cx + r * Math.cos(b))} ${f(cy + r * Math.sin(b))} c`);
      a = b;
    }
    return ops.join(' ');
  };
  for (const p of prims) {
    if (p.k === 'line') { style(p.layer); c.push(p.pts.map(([x, y], i) => `${f(x)} ${f(y)} ${i ? 'l' : 'm'}`).join(' ') + ' S'); }
    else if (p.k === 'circle') { style(p.layer); c.push(arcPath(p.c[0], p.c[1], p.r, p.a0 ?? 0, p.a1 ?? 2 * Math.PI, true) + ' S'); }
    else if (p.k === 'solid') c.push(p.pts.map(([x, y], i) => `${f(x)} ${f(y)} ${i ? 'l' : 'm'}`).join(' ') + ' h f');
    else {
      const size = p.h * FONT_K * PT;
      const w = textWidth(p.s, p.h, p.bold);
      const shift = p.anchor === 'start' ? 0 : p.anchor === 'middle' ? w / 2 : w;
      const a = ((p.ang ?? 0) * Math.PI) / 180;
      const ca = Math.cos(a), sa = Math.sin(a);
      const x = p.p[0] - ca * shift, y = p.p[1] - sa * shift;
      c.push(`BT /${p.bold ? 'F2' : 'F1'} ${size.toFixed(3)} Tf ${ca.toFixed(5)} ${sa.toFixed(5)} ${(-sa).toFixed(5)} ${ca.toFixed(5)} ${f(x)} ${f(y)} Tm (${pdfStr(p.s)}) Tj ET`);
    }
  }
  const content = c.join('\n');
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${f(W)} ${f(H)}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>`,
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    '<< /Producer (Gear Lab 3D to 2D drawing generator) >>',
  ];
  let out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  const offs: number[] = [];
  objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offs.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info 7 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 0xff;
  return bytes;
}

export function downloadBlob(data: BlobPart, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export type { ViewId };
