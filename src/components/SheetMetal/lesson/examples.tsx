import { useId } from 'react';
import { bendAllowance, type Hole, type SheetSpec } from '../sheetGeometry';
import { fmt } from '../parts';

/*
 * Industrial example parts, all 90° bends, worked with the handbook values
 * (t = 2 mm, R = 2 mm, K = 0.44 → BA 4.52 mm, BD 3.48 mm per bend unless stated).
 *
 * Dimensions are OUTSIDE dimensions measured to the virtual sharps, so for n identical 90° bends:
 *   Flat length = Σ outside dimensions − n × BD
 * Straight (flat) lengths along the neutral axis: an end flange loses (R + t), a middle
 * segment loses 2(R + t).
 */

export interface ExamplePart {
  key: string;
  name: string;
  /** outside dimensions in order along the part */
  dims: number[];
  dimNames: string[];
  /** bend direction for each bend: +1 up, −1 down (2D / 3D profile) */
  signs: (1 | -1)[];
  use: string;
  where: string[];
  W: number;
}

export const PARTS: ExamplePart[] = [
  {
    key: 'L',
    name: 'L-bracket',
    dims: [50, 40],
    dimNames: ['A1', 'A2'],
    signs: [1],
    use: 'One 90° bend joins two faces at a right angle — the simplest mounting part.',
    where: ['Mounting brackets', 'Engine mounting brackets', 'Equipment frames'],
    W: 40,
  },
  {
    key: 'U',
    name: 'U-bracket / channel',
    dims: [40, 60, 40],
    dimNames: ['Leg 1', 'Web', 'Leg 2'],
    signs: [1, 1],
    use: 'Two 90° bends in the same direction form a channel that is stiffer than a flat strip.',
    where: ['Equipment frames', 'Conveyor components', 'Mounting brackets'],
    W: 40,
  },
  {
    key: 'Z',
    name: 'Z-bracket',
    dims: [30, 40, 30],
    dimNames: ['Flange 1', 'Height', 'Flange 2'],
    signs: [1, -1],
    use: 'Two 90° bends in opposite directions offset one mounting face from the other.',
    where: ['Offset mounting brackets', 'Mounting brackets', 'Equipment frames'],
    W: 40,
  },
  {
    key: 'E',
    name: 'Enclosure front panel',
    dims: [24, 132, 24],
    dimNames: ['Flange 1', 'Panel width', 'Flange 2'],
    signs: [-1, -1],
    use: 'A panel with return flanges on both edges — the flanges stiffen the panel and give faces to fix it to the enclosure.',
    where: ['Control panel enclosures', 'Distribution boxes', 'Junction boxes', 'Equipment cabinets'],
    W: 84,
  },
];

export interface Mat {
  t: number;
  R: number;
  K: number;
}
export const HANDBOOK: Mat = { t: 2, R: 2, K: 0.44 };

/** neutral-axis straight lengths for outside dimensions (90° bends) */
export function straights(dims: number[], m: Mat) {
  const s = m.R + m.t;
  return dims.map((d, i) => d - (i === 0 || i === dims.length - 1 ? s : 2 * s));
}

export function solve(dims: number[], m: Mat) {
  const BA = bendAllowance(90, m.R, m.K, m.t);
  const BD = 2 * (m.R + m.t) - BA; // tan 45° = 1
  const n = dims.length - 1;
  const sum = dims.reduce((a, b) => a + b, 0);
  const st = straights(dims, m);
  return { BA, BD, n, sum, flat: sum - n * BD, st };
}

/** 3D spec of the full part (first flange fixed at the origin) */
export function partSpec(p: ExamplePart, m: Mat = HANDBOOK, dims = p.dims): SheetSpec {
  const st = straights(dims, m);
  const segments: SheetSpec['segments'] = [];
  st.forEach((len, i) => {
    const holes: Hole[] = [];
    if (p.key === 'E' && i === 1) {
      holes.push({ kind: 'rect', x: len * 0.32, z: 12, w: 30, h: 24, r: 1.5 });
      holes.push({ kind: 'circle', x: len * 0.62, z: -20, r: 5.5 });
      holes.push({ kind: 'circle', x: len * 0.78, z: -20, r: 5.5 });
      holes.push({ kind: 'circle', x: len * 0.7, z: 14, r: 4 });
    } else if (len > 20) {
      holes.push({ kind: 'circle', x: len * 0.55, z: p.W * 0.25, r: 2.6 });
      holes.push({ kind: 'circle', x: len * 0.55, z: -p.W * 0.25, r: 2.6 });
    }
    segments.push({ type: 'flat', length: len, holes });
    if (i < p.signs.length) segments.push({ type: 'bend', angle: 90, dir: p.signs[i] });
  });
  return { ...m, W: p.W, segments };
}

/** half of a symmetric part (U, enclosure), starting at the centre of the middle segment — for MirroredPart */
export function halfSpec(p: ExamplePart, m: Mat = HANDBOOK, dims = p.dims): SheetSpec {
  const st = straights(dims, m);
  const mid = st[1] / 2;
  const midHoles: Hole[] =
    p.key === 'E'
      ? [
          { kind: 'rect', x: mid * 0.45, z: 12, w: 26, h: 22, r: 1.5 },
          { kind: 'circle', x: mid * 0.45, z: -22, r: 5.5 },
          { kind: 'circle', x: mid * 0.8, z: 14, r: 4 },
        ]
      : [{ kind: 'circle', x: mid * 0.5, z: 0, r: 4 }];
  return {
    ...m,
    W: p.W,
    segments: [
      { type: 'flat', length: mid, holes: midHoles },
      { type: 'bend', angle: 90, dir: p.signs[0] },
      { type: 'flat', length: st[2], holes: st[2] > 20 ? [{ kind: 'circle', x: st[2] * 0.55, z: 0, r: 3 }] : [] },
    ],
  };
}

type V = [number, number];

/**
 * Neutral-axis profile for straights joined by bends with signs, all at `angle`, unfolding with a
 * constant bend length `ba` (bend allowance at 90°).
 */
export function profile(st: number[], signs: number[], angle: number, ba: number): { pts: V[]; arcs: V[][] } {
  const th = Math.max(angle, 0.001) * (Math.PI / 180);
  const rn = ba / th;
  let p: V = [0, 0];
  // symmetric parts (U, enclosure) start tilted so the middle segment stays horizontal
  const sum = signs.reduce((a, b) => a + b, 0);
  let dirA = signs.length > 1 ? (-sum / 2) * th : 0;
  const pts: V[] = [p];
  const arcs: V[][] = [];
  st.forEach((len, i) => {
    p = [p[0] + len * Math.cos(dirA), p[1] + len * Math.sin(dirA)];
    pts.push(p);
    if (i < signs.length) {
      const s = signs[i];
      // centre of curvature to the left (s = +1) or right (s = −1) of travel
      const c: V = [p[0] - s * rn * Math.sin(dirA), p[1] + s * rn * Math.cos(dirA)];
      const arc: V[] = [];
      for (let k = 0; k <= 24; k++) {
        const a = dirA + (s * th * k) / 24;
        arc.push([c[0] + s * rn * Math.sin(a), c[1] - s * rn * Math.cos(a)]);
      }
      arcs.push(arc);
      pts.push(...arc.slice(1));
      p = arc[arc.length - 1];
      dirA += s * th;
    }
  });
  return { pts, arcs };
}

/** 2D side view of a part's neutral profile; fits itself into the viewBox */
export function ProfileSvg({ part, angle, m = HANDBOOK, dims = part.dims, height = 230, labels = true }: { part: ExamplePart; angle: number; m?: Mat; dims?: number[]; height?: number; labels?: boolean }) {
  const uid = useId().replace(/:/g, '');
  const d = solve(dims, m);
  const { pts, arcs } = profile(d.st, part.signs, angle, d.BA);
  const W = 520;
  const pad = 34;
  const xs = pts.map((q) => q[0]);
  const ys = pts.map((q) => q[1]);
  // fixed scale (from the flat length and the fully formed height) so the part does not zoom while folding
  const formed = profile(d.st, part.signs, 90, d.BA).pts.map((q) => q[1]);
  const formedH = Math.max(...formed) - Math.min(...formed);
  const sc = Math.min((W - 2 * pad) / d.flat, (height - 2 * pad - 30) / Math.max(1, formedH));
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const ox = W / 2 - (sc * (minX + maxX)) / 2;
  const oy = height / 2 + (sc * (minY + maxY)) / 2;
  const P = (q: V) => `${(ox + sc * q[0]).toFixed(1)},${(oy - sc * q[1]).toFixed(1)}`;
  const flat = angle < 0.5;
  // bend-line ticks on the flat strip
  let acc = 0;
  const ticks: number[] = [];
  d.st.forEach((len, i) => {
    acc += len;
    if (i < part.signs.length) {
      ticks.push(acc, acc + d.BA);
      acc += d.BA;
    }
  });
  return (
    <svg viewBox={`0 0 ${W} ${height}`} className="sm-svg h-auto w-full" role="img" aria-label={`${part.name} profile`}>
      <defs>
        <linearGradient id={`g-${uid}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#dbe7f5" />
          <stop offset="1" stopColor="#b9c7d9" />
        </linearGradient>
      </defs>
      <polyline points={pts.map(P).join(' ')} fill="none" stroke="#0b2545" strokeWidth={Math.max(6, sc * m.t) + 2} strokeLinejoin="round" strokeLinecap="butt" />
      <polyline points={pts.map(P).join(' ')} fill="none" stroke={`url(#g-${uid})`} strokeWidth={Math.max(6, sc * m.t)} strokeLinejoin="round" strokeLinecap="butt" />
      {arcs.map((a, i) => (
        <polyline key={i} points={a.map(P).join(' ')} fill="none" stroke="rgba(37,99,235,.75)" strokeWidth={Math.max(6, sc * m.t)} />
      ))}
      <polyline points={pts.map(P).join(' ')} fill="none" stroke="#d97706" strokeWidth={1.2} strokeDasharray="5 4" />
      {labels && flat && (
        <g className="sm-fade">
          {ticks.map((x, i) => (
            <line key={i} x1={ox + sc * x} x2={ox + sc * x} y1={oy - 16} y2={oy + 16} stroke="#2563eb" strokeDasharray="3 2" />
          ))}
          <line x1={ox} x2={ox + sc * d.flat} y1={oy + 30} y2={oy + 30} stroke="#059669" strokeWidth={1.6} />
          <line x1={ox} x2={ox} y1={oy + 24} y2={oy + 36} stroke="#059669" strokeWidth={1.6} />
          <line x1={ox + sc * d.flat} x2={ox + sc * d.flat} y1={oy + 24} y2={oy + 36} stroke="#059669" strokeWidth={1.6} />
          <text x={ox + (sc * d.flat) / 2} y={oy + 50} textAnchor="middle" fontSize={14} fontWeight={900} fill="#047857">{`Flat length = ${fmt(d.flat)} mm`}</text>
        </g>
      )}
    </svg>
  );
}
