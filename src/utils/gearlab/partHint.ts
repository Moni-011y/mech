/**
 * Recognises the kind of part on an uploaded drawing from the text the OCR read on the sheet, for parts that
 * tracing cannot rebuild well (round, layered or arched shapes), and maps the printed sizes it can trust onto a
 * parametric Gear Lab model. The upload panel then offers that model instead of the traced guess.
 */
import type { DimText } from './dimOcr';
import type { ModelDef, Params } from './types';
import { connector } from './generators/connector';
import { clamp } from './generators/clamp';
import { defaultParams, sanitize } from './registry';

export interface PartHint {
  model: string;
  /** e.g. "a 2-pin circular connector" */
  what: string;
  /** e.g. "flange, receptacle, body, pins" */
  parts: string;
  modelName: string;
  params: Params;
  /** Sizes taken from the drawing, e.g. "flange 24", "4 × Ø3.2". */
  fromDrawing: string[];
}

/** Printed values followed by "mm" (stray digits on the sheet do not count). */
function mmValues(texts: string[]) {
  const lens: number[] = [];
  const dias: number[] = [];
  const counted: { n: number; v: number }[] = [];
  for (const raw of texts) {
    const t = raw.replace(/,/g, '.').replace(/(\d)\s+(\d)(?=\s*mm)/i, '$1.$2');
    const m = t.match(/^\s*(?:(\d)\s*[xX×]\s*)?([Ø⌀∅@])?\s*(\d+(?:\.\d+)?)\s*mm\b/i);
    if (!m) continue;
    let v = Number(m[3]);
    if (m[1]) {
      // a Ø sign is often read as a 3 or 2 ("4x 33.2" for 4xØ3.2): drop that extra leading digit
      if (!m[2] && v > 12 && /^[23]\d/.test(m[3])) v = Number(m[3].slice(1));
      if (v > 0 && v <= 12) counted.push({ n: Number(m[1]), v });
    } else if (m[2]) dias.push(v);
    else lens.push(v);
  }
  return { lens, dias: [...new Set(dias)].sort((a, b) => b - a), counted };
}

/** Applies printed sizes one at a time, keeping each only if the model stays valid (misreads are dropped). */
function fitter(def: ModelDef, start: Params) {
  let params = sanitize(def, start);
  const fromDrawing: string[] = [];
  const ok = (p: Params) => !def.calc(p).issues.some((i) => i.level === 'error');
  const take = (key: string, v: number | undefined, label: string) => {
    if (v === undefined || !Number.isFinite(v) || v <= 0) return;
    const next = sanitize(def, { ...params, [key]: v });
    if (next[key] !== v || !ok(next)) return;
    params = next;
    fromDrawing.push(label);
  };
  return { take, result: () => ({ params, fromDrawing }) };
}

function pinCount(text: string): number | null {
  const m = text.match(/(?:NUMBER\s+OF\s+PINS|PINS?|CONTACTS?)\s*[:=]?\s*(?:EXACTLY\s*)?(\d{1,2})(?!\d)/i) ?? text.match(/(?<!\d)(\d{1,2})\s*[-_ ]?\s*(?:PIN|POLE|WAY)\b/i);
  const n = m ? Number(m[1]) : NaN;
  return n >= 1 && n <= 8 ? n : null;
}

function clampHint(all: string, texts: string[]): PartHint | null {
  // the title often reads badly on a photo; the channel note ("U-CHANNEL FOR Ø6.5 mm BUNDLE") is a second clue
  const named = /CLAMP|SADDLE|P[\s-]?CLIP/i.test(all);
  const channelNote = /BUNDLE/i.test(all) && /U[\s-]?CH|CHANNEL|CHA\w*EL/i.test(all);
  if (!named && !channelNote) return null;
  const { lens, dias, counted } = mmValues(texts);
  const f = fitter(clamp, defaultParams(clamp));
  const L = lens.length ? Math.max(...lens) : undefined;
  f.take('L', L, `length ${L}`);
  const holes = counted.find((c) => c.n === 2);
  if (holes) f.take('hole', holes.v, `2 × Ø${holes.v}`);
  // the channel is the largest printed diameter that fits inside the clamp
  const ch = dias.find((d) => d >= 1 && (!L || d < L / 2));
  f.take('ch', ch, `Ø${ch} channel`);
  return { model: 'clamp', what: 'a saddle cable clamp', parts: 'arch, U-channel, mounting pads', modelName: clamp.name, ...f.result() };
}

function connectorHint(all: string, texts: string[]): PartHint | null {
  if (!/CONNECTOR|(^|[^A-Z])CONN([^A-Z]|$)|_CONN|RECEPTACLE/i.test(all) || !/CIRCULAR|PANEL[\s_-]*MOUNT|\bPINS?\b|HARNESS|CONTACTS?/i.test(all)) return null;
  const pins = pinCount(all);
  const base = defaultParams(connector);
  if (pins) base.pins = pins;
  const f = fitter(connector, base);
  // Without a reliable Ø sign a bare number cannot be told apart as a diameter or a length, so only the roles
  // that are clear-cut are filled: the flange (largest), the 4× hole callout, thickness and pin length.
  const { lens, dias, counted } = mmValues(texts);
  const W = lens.length ? Math.max(...lens) : undefined;
  f.take('W', W, `flange ${W}`);
  const hole = counted.find((c) => c.n === 4);
  if (hole) f.take('hole', hole.v, `4 × Ø${hole.v}`);
  if (dias[0] !== undefined) f.take('shellD', dias[0], `Ø${dias[0]} receptacle`);
  if (dias[1] !== undefined) {
    f.take('boreD', dias[1], `Ø${dias[1]} bore`);
    f.take('bodyD', dias[1], `Ø${dias[1]} body`);
  }
  // thickness and pin length are told apart only when both are read (the thinner one is the flange)
  const small = [...new Set(lens)].filter((v) => v <= 5).sort((a, b) => a - b);
  if (small.length === 2) {
    f.take('t', small[0], `flange thickness ${small[0]}`);
    f.take('tail', small[1], `pin length ${small[1]}`);
  }
  return { model: 'connector', what: `a ${pins ? `${pins}-pin ` : ''}circular connector`, parts: 'flange, receptacle, body, pins', modelName: connector.name, ...f.result() };
}

export function detectPart(texts: string[], _dims: DimText[]): PartHint | null {
  void _dims;
  const all = texts.join('\n');
  // the clamp check goes first: harness drawings mention connectors in their notes
  return clampHint(all, texts) ?? connectorHint(all, texts);
}
