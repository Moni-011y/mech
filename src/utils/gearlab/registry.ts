import type { ModelDef, Params } from './types';
import { spur } from './generators/spur';
import { helical, herringbone } from './generators/helical';
import { bevel } from './generators/bevel';
import { worm } from './generators/worm';
import { rack } from './generators/rack';
import { internal } from './generators/internal';
import { pair } from './generators/pair';
import { train } from './generators/train';
import { planetary } from './generators/planetary';
import { shaft } from './generators/shaft';
import { bearing } from './generators/bearing';
import { pulley } from './generators/pulley';
import { flange } from './generators/flange';
import { coupling } from './generators/coupling';
import { boltnut } from './generators/boltnut';
import { housing } from './generators/housing';
import { connector } from './generators/connector';
import { clamp } from './generators/clamp';
import { upload } from './generators/upload';

export const MODELS: ModelDef[] = [
  spur,
  helical,
  herringbone,
  bevel,
  worm,
  internal,
  pair,
  rack,
  train,
  planetary,
  shaft,
  bearing,
  pulley,
  flange,
  coupling,
  boltnut,
  housing,
  connector,
  clamp,
  upload,
];

export const MODEL_BY_ID: Record<string, ModelDef> = Object.fromEntries(MODELS.map((m) => [m.id, m]));

export function defaultParams(m: ModelDef): Params {
  const out: Params = {};
  for (const p of m.params) out[p.key] = p.default;
  return out;
}

/** Fill missing keys with defaults and clamp numbers to their ranges. */
export function sanitize(m: ModelDef, p: Params): Params {
  const out = defaultParams(m);
  for (const d of m.params) {
    const v = p[d.key];
    if (v === undefined) continue;
    if (d.kind === 'number') {
      const n = typeof v === 'number' ? v : Number(v);
      if (Number.isFinite(n)) out[d.key] = Math.min(d.max, Math.max(d.min, n));
    } else if (d.kind === 'bool') out[d.key] = v === true;
    else if (d.options.some((o) => o.value === v)) out[d.key] = String(v);
  }
  return out;
}

export interface Preset {
  id: string;
  label: string;
  model: string;
  params: Params;
}

/** Example presets (clearly labelled as examples in the UI). */
export const PRESETS: Preset[] = [
  { id: 'small', label: 'Small spur gear (m1, Z20)', model: 'spur', params: { m: 1, z: 20, b: 8, bore: 6, keyway: false, hubD: 14, hubL: 6, x: 0, j: 0.03 } },
  { id: 'medium', label: 'Medium spur gear (m2.5, Z40)', model: 'spur', params: { m: 2.5, z: 40, b: 25, bore: 25, keyway: true, hubD: 45, hubL: 15, x: 0, j: 0.06 } },
  { id: 'large', label: 'Large spur gear (m5, Z72)', model: 'spur', params: { m: 5, z: 72, b: 50, bore: 70, keyway: true, hubD: 110, hubL: 30, x: 0, j: 0.12 } },
  { id: 'pair', label: 'Gear pair 1:2.5 (Z16/Z40, shifted)', model: 'pair', params: { m: 2, z1: 16, z2: 40, x1: 0.3, x2: -0.1, b: 20, bore1: 10, bore2: 22, beta: 0 } },
  { id: 'helpair', label: 'Helical pair β=15° (Z20/Z45)', model: 'pair', params: { m: 2, z1: 20, z2: 45, x1: 0, x2: 0, b: 24, bore1: 12, bore2: 25, beta: 15 } },
  { id: 'planetary', label: 'Planetary 4.5:1 (24/30/84, 3 planets)', model: 'planetary', params: { m: 1.5, zs: 24, zp: 30, n: 3, b: 14, rim: 6, bore: 10 } },
  { id: 'j3conn', label: '2-pin panel connector J3 (HARN-002-J3-2P)', model: 'connector', params: { W: 24, pitch: 18, hole: 3.2, t: 2, corner: 1.5, shellD: 22, boreD: 16, shellL: 6, keyW: 2, recess: 2, bodyD: 16, bodyL: 15, wall: 1.5, pins: 2, pinD: 1.6, pinPitch: 7, tail: 3.5 } },
  { id: 'clmp', label: 'Saddle cable clamp (CLMP-SAD-01)', model: 'clamp', params: { L: 22, W: 10, H: 10.5, tb: 2.5, r: 1.5, ch: 7, wall: 2, pitch: 15, hole: 3.2 } },
  { id: 'worm', label: 'Worm drive 30:1', model: 'worm', params: { m: 2.5, starts: 1, q: 10, z2: 30, len: 50, b: 20 } },
];
