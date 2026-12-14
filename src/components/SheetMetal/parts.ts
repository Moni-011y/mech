import { bendAllowance, type SheetSpec } from './sheetGeometry';

/* Every part is described as ONE half and mirrored about the centre (x = 0), so the
   base flange stays centred while the sides fold. Dimensions in millimetres. */

/** U-bracket used for the flat-pattern story and the hero (t = 2, R = 2, K = 0.44 — the PDF's values) */
export const U_BRACKET_HALF: SheetSpec = {
  t: 2,
  R: 2,
  K: 0.44,
  W: 50,
  segments: [
    {
      type: 'flat',
      length: 35,
      holes: [
        { kind: 'rect', x: 14, z: 0, w: 14, h: 10, r: 5 },
        { kind: 'circle', x: 28, z: 14, r: 3.2 },
        { kind: 'circle', x: 28, z: -14, r: 3.2 },
      ],
    },
    { type: 'bend', angle: 90, dir: 1 },
    {
      type: 'flat',
      length: 38,
      holes: [
        { kind: 'circle', x: 22, z: 0, r: 6 },
        { kind: 'circle', x: 22, z: 15, r: 2.6 },
        { kind: 'circle', x: 22, z: -15, r: 2.6 },
      ],
    },
  ],
};

/** electrical control-panel front plate with return flanges bent down on both ends */
export const PANEL_HALF: SheetSpec = {
  t: 2,
  R: 2,
  K: 0.44,
  W: 84,
  segments: [
    {
      type: 'flat',
      length: 62,
      holes: [
        { kind: 'rect', x: 24, z: 12, w: 30, h: 24, r: 1.5 }, // panel meter cut-out
        { kind: 'circle', x: 20, z: -22, r: 5.5 }, // push button
        { kind: 'circle', x: 40, z: -22, r: 5.5 }, // push button
        { kind: 'circle', x: 50, z: 12, r: 4 }, // indicator lamp
        { kind: 'rect', x: 50, z: -22, w: 6, h: 14, r: 2 }, // selector slot
      ],
    },
    { type: 'bend', angle: 90, dir: -1 },
    { type: 'flat', length: 20, holes: [{ kind: 'circle', x: 11, z: 28, r: 2.2 }, { kind: 'circle', x: 11, z: -28, r: 2.2 }] },
  ],
};

/** L-bracket (one bend) used in the fundamentals scenes */
export const lBracket = (opts: { t?: number; R?: number; K?: number; W?: number; L1?: number; L2?: number; angle?: number } = {}): SheetSpec => ({
  t: opts.t ?? 2,
  R: opts.R ?? 2,
  K: opts.K ?? 0.44,
  W: opts.W ?? 40,
  segments: [
    { type: 'flat', length: opts.L1 ?? 46 },
    { type: 'bend', angle: opts.angle ?? 90, dir: 1 },
    { type: 'flat', length: opts.L2 ?? 26 },
  ],
});

export const halfDeveloped = (half: SheetSpec) =>
  half.segments.reduce((s, seg) => s + (seg.type === 'flat' ? seg.length : bendAllowance(seg.angle, half.R, half.K, half.t)), 0);

export const countHoles = (half: SheetSpec) => half.segments.reduce((s, seg) => s + (seg.type === 'flat' ? seg.holes?.length ?? 0 : 0), 0);

export const fmt = (n: number, d = 2) => (Math.round(n * 10 ** d) / 10 ** d).toFixed(d);
