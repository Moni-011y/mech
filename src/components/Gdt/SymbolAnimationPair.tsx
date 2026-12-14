import { createContext, useContext, useId, useState, type ReactNode } from 'react';
import { Box, Minus, Pause, PenTool, Play, Plus, RefreshCw, RotateCcw, Scan } from 'lucide-react';
import { SCENES, GdtViewport, useGdtAnimation } from '../Tolerance/Geometric/GdtDemo';
import { findSymbol } from '../Tolerance/Geometric/gdtContent';
import { K, STATUS_COL, getStatus, type Status } from '../Tolerance/Geometric/scenes/common';
import { ProfileLineScene, ProfileSurfaceScene } from '../Tolerance/Geometric/scenes/profileScenes';

/* ─────────────────────────── shared data ─────────────────────────── */

interface Setup {
  camera: [number, number, number];
  tol: number;
  dev: number;
}

// the profile symbols are not part of the Geometrical Tolerance section, so they carry their own setup
const EXTRA: Record<string, Setup> = {
  'profile-line': { camera: [3.4, 3.2, 8.2], tol: 0.1, dev: 0.06 },
  'profile-surface': { camera: [4.2, 3.6, 7.8], tol: 0.1, dev: 0.06 },
};

const EXTRA_SCENES = { 'profile-line': ProfileLineScene, 'profile-surface': ProfileSurfaceScene };

function setupOf(id: string): Setup | null {
  const s = findSymbol(id);
  if (s && s.id === id) return { camera: s.camera, tol: s.range.tol, dev: s.range.dev };
  return EXTRA[id] ?? null;
}

const sceneOf = (id: string) => SCENES[id] ?? EXTRA_SCENES[id as keyof typeof EXTRA_SCENES];

const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

const STATUS_TEXT: Record<Status, string> = {
  ok: 'PASS — well within the zone',
  warn: 'PASS — inside the zone, near the limit',
  fail: 'FAIL — outside the zone',
};

const btn =
  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-bold border transition shadow-sm disabled:opacity-40';
const btnMain = `${btn} bg-blue-600 border-blue-600 text-white hover:bg-blue-700`;
const btnSoft = `${btn} bg-white border-blue-200 text-blue-700 hover:bg-blue-50`;
const btnPlain = `${btn} bg-white border-slate-200 text-slate-700 hover:bg-slate-50`;

function StatusLine({ status, dev, tol }: { status: Status; dev: number; tol: number }) {
  const tone =
    status === 'fail'
      ? 'border-red-200 bg-red-50 text-red-700'
      : status === 'warn'
        ? 'border-amber-200 bg-amber-50 text-amber-800'
        : 'border-emerald-200 bg-emerald-50 text-emerald-700';
  return (
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border px-3 py-2 text-[13px] font-bold ${tone}`}>
      <span className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_COL[status] }} />
        {STATUS_TEXT[status]}
      </span>
      <span className="font-mono font-semibold opacity-90">
        Δ {dev.toFixed(3)} mm · tol {tol.toFixed(3)} mm
      </span>
    </div>
  );
}

function PanelShell({
  icon,
  kicker,
  title,
  children,
}: {
  icon: ReactNode;
  kicker: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="group flex h-full min-w-0 flex-col rounded-3xl border border-cyan-200/90 bg-white/95 p-4 sm:p-5 shadow-[0_10px_30px_-18px_rgba(14,116,144,0.45)] transition duration-300 hover:-translate-y-0.5 hover:border-cyan-300 hover:shadow-[0_18px_40px_-18px_rgba(6,182,212,0.55)]">
      <div className="mb-3 flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-200 bg-gradient-to-br from-sky-50 to-cyan-100 text-cyan-700">
          {icon}
        </span>
        <div className="min-w-0">
          <div className="text-[10.5px] font-mono font-bold uppercase tracking-widest text-cyan-700">{kicker}</div>
          <h3 className="text-base sm:text-lg font-extrabold leading-tight text-slate-900">{title}</h3>
        </div>
      </div>
      {children}
    </div>
  );
}

/* ─────────────────────────── 3D panel ─────────────────────────── */

// the scenes were framed for a full-width viewport; pull back a little for a half-width panel
const FIT = 0.74;

function Symbol3DPanel({ id, name }: { id: string; name: string }) {
  const setup = setupOf(id);
  const Scene = sceneOf(id);
  const anim = useGdtAnimation();
  const [zoom, setZoom] = useState(1);
  const [viewKey, setViewKey] = useState(0);

  if (!setup || !Scene) return null;
  const shown = setup.dev * ease(anim.p);
  const status = getStatus(shown, setup.tol);

  return (
    <PanelShell icon={<Box size={20} />} kicker="Left · Interactive 3D CAD model" title="3D Engineering Demonstration">
      <GdtViewport camera={setup.camera} zoom={zoom * FIT} viewKey={viewKey} className="h-[19rem] sm:h-[22rem] xl:h-[25rem]">
        <Scene dv={shown * K} tz={setup.tol * K} status={status} time={anim.time} hl={null} devMm={shown} tolMm={setup.tol} />
      </GdtViewport>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {anim.playing ? (
          <button type="button" onClick={anim.pause} className={btnMain} aria-label={`Pause the ${name} 3D animation`}>
            <Pause size={15} /> Pause
          </button>
        ) : (
          <button type="button" onClick={anim.play} className={btnMain} aria-label={`Play the ${name} 3D animation`}>
            <Play size={15} /> Play
          </button>
        )}
        <button type="button" onClick={anim.replay} className={btnSoft}>
          <RefreshCw size={15} /> Replay
        </button>
        <div className="ml-auto flex items-center gap-1.5">
          <button type="button" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(2)))} disabled={zoom <= 0.6} className={btnPlain} aria-label="Zoom out">
            <Minus size={15} />
          </button>
          <span className="w-11 text-center font-mono text-[12px] font-bold text-slate-600">{Math.round(zoom * 100)}%</span>
          <button type="button" onClick={() => setZoom((z) => Math.min(2.2, +(z + 0.2).toFixed(2)))} disabled={zoom >= 2.2} className={btnPlain} aria-label="Zoom in">
            <Plus size={15} />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setViewKey((k) => k + 1);
            }}
            className={btnPlain}
            aria-label="Reset camera view"
          >
            <Scan size={15} /> View
          </button>
        </div>
      </div>
      <div className="mt-3">
        <StatusLine status={status} dev={shown} tol={setup.tol} />
      </div>
    </PanelShell>
  );
}

/* ─────────────────────────── 2D drawing kit ─────────────────────────── */

type P = [number, number];
const pts = (a: P[]) => a.map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(' ');
const range = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n);

const INK = '#0f172a';
const PART = '#e2e8f0';
const PART_EDGE = '#334155';
const ZONE = '#2f7df6';
const ZONE_EDGE = '#1d5fd0';
const DATUM = '#0369a1';

interface Draw {
  /** deviation (px, magnified) */
  d: number;
  /** zone width (px, magnified) */
  z: number;
  /** actual-geometry colour */
  col: string;
  /** zone opacity 0..1 (fades in during the animation) */
  zo: number;
  /** playing time in seconds (for rotating / traversing parts) */
  t: number;
  arrow: string;
}

/** the tolerance shown in every feature control frame comes from the symbol's own data */
const TolText = createContext('0.10');

function Fcf({ x, y, cells: raw }: { x: number; y: number; cells: string[] }) {
  const tol = useContext(TolText);
  const cells = raw.map((c, i) => (i === 1 ? (c.startsWith('⌀') ? `⌀${tol}` : tol) : c));
  const widths = cells.map((c, i) => (i === 0 ? 30 : Math.max(28, c.length * 9 + 14)));
  let cx = x;
  return (
    <g>
      {cells.map((c, i) => {
        const w = widths[i];
        const el = (
          <g key={i}>
            <rect x={cx} y={y} width={w} height={26} fill="#fff" stroke={INK} strokeWidth={1.4} />
            <text x={cx + w / 2} y={y + 18} textAnchor="middle" fontSize={i === 0 ? 17 : 13} fontWeight={800} fill={INK} fontFamily="ui-monospace, monospace">
              {c}
            </text>
          </g>
        );
        cx += w;
        return el;
      })}
    </g>
  );
}

function Leader({ path, arrow }: { path: P[]; arrow: string }) {
  return <polyline points={pts(path)} fill="none" stroke={INK} strokeWidth={1.3} markerEnd={`url(#${arrow})`} />;
}

/** datum feature symbol: letter box, stem and filled triangle sitting on the surface */
function DatumMark({ at, dir, label }: { at: P; dir: 'down' | 'up' | 'left' | 'right'; label: string }) {
  const v: Record<string, P> = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
  const [vx, vy] = v[dir];
  const px = -vy;
  const py = vx;
  const tri: P[] = [
    [at[0] + px * 8, at[1] + py * 8],
    [at[0] - px * 8, at[1] - py * 8],
    [at[0] + vx * 11, at[1] + vy * 11],
  ];
  const box: P = [at[0] + vx * 30, at[1] + vy * 30];
  return (
    <g>
      <polygon points={pts(tri)} fill={DATUM} />
      <line x1={at[0] + vx * 11} y1={at[1] + vy * 11} x2={box[0] - vx * 11} y2={box[1] - vy * 11} stroke={DATUM} strokeWidth={1.4} />
      <rect x={box[0] - 11} y={box[1] - 11} width={22} height={22} fill="#fff" stroke={DATUM} strokeWidth={1.5} />
      <text x={box[0]} y={box[1] + 5} textAnchor="middle" fontSize={13} fontWeight={800} fill={DATUM}>
        {label}
      </text>
    </g>
  );
}

function Basic({ x, y, text }: { x: number; y: number; text: string }) {
  const w = text.length * 8 + 12;
  return (
    <g>
      <rect x={x - w / 2} y={y - 10} width={w} height={20} fill="#fff" stroke={INK} strokeWidth={1.2} />
      <text x={x} y={y + 4.5} textAnchor="middle" fontSize={12} fontWeight={800} fill={INK} fontFamily="ui-monospace, monospace">
        {text}
      </text>
    </g>
  );
}

/** small dimension showing the zone width */
function ZoneDim({ x, y1, y2, label, side = 'right', arrow }: { x: number; y1: number; y2: number; label: string; side?: 'left' | 'right'; arrow: string }) {
  return (
    <g>
      <line x1={x} y1={y1 - 16} x2={x} y2={y1} stroke={ZONE_EDGE} strokeWidth={1.2} markerEnd={`url(#${arrow}-z)`} />
      <line x1={x} y1={y2 + 16} x2={x} y2={y2} stroke={ZONE_EDGE} strokeWidth={1.2} markerEnd={`url(#${arrow}-z)`} />
      <text x={side === 'right' ? x + 6 : x - 6} y={(y1 + y2) / 2 + 4} textAnchor={side === 'right' ? 'start' : 'end'} fontSize={11.5} fontWeight={800} fill={ZONE_EDGE}>
        {label}
      </text>
    </g>
  );
}

function Note({ x, y, children, color = '#475569', anchor = 'start' }: { x: number; y: number; children: ReactNode; color?: string; anchor?: 'start' | 'middle' | 'end' }) {
  return (
    <text x={x} y={y} fontSize={11.5} fontWeight={700} fill={color} textAnchor={anchor}>
      {children}
    </text>
  );
}

/** offsets a curve y = f(x) along its upward normal by o(u) */
function offsetCurve(f: (x: number) => number, x0: number, x1: number, o: (u: number) => number, n = 90): P[] {
  return range(n).map((u) => {
    const x = x0 + (x1 - x0) * u;
    const h = 0.01;
    const dy = (f(x + h) - f(x - h)) / (2 * h);
    const L = Math.hypot(1, dy);
    const k = o(u);
    return [x + (dy / L) * k, f(x) + (-1 / L) * k];
  });
}

const band = (upper: P[], lower: P[]) => pts([...upper, ...[...lower].reverse()]);

/* ─────────────────────────── per-symbol drawings ─────────────────────────── */

type Drawing = (g: Draw) => ReactNode;

const DRAWINGS: Record<string, { caption: string; draw: Drawing }> = {
  straightness: {
    caption: 'Every line element of the surface must lie between two parallel lines.',
    draw: ({ d, z, col, zo, arrow }) => {
      const y0 = 130;
      const bow = (u: number) => -d * (Math.sin(Math.PI * u) - 0.5);
      const top = range(80).map((u) => [90 + 340 * u, y0 + bow(u)] as P);
      const bot = range(80).map((u) => [90 + 340 * u, 220 + bow(u)] as P);
      return (
        <>
          <polygon points={band(top, bot)} fill={PART} stroke={PART_EDGE} strokeWidth={1.2} />
          <line x1={70} y1={175} x2={450} y2={175} stroke={INK} strokeWidth={1} strokeDasharray="14 4 3 4" />
          <g opacity={zo}>
            <rect x={70} y={y0 - z / 2} width={380} height={z} fill={ZONE} opacity={0.2} />
            <line x1={70} y1={y0 - z / 2} x2={450} y2={y0 - z / 2} stroke={ZONE_EDGE} strokeWidth={1.6} />
            <line x1={70} y1={y0 + z / 2} x2={450} y2={y0 + z / 2} stroke={ZONE_EDGE} strokeWidth={1.6} />
            <ZoneDim x={468} y1={y0 - z / 2} y2={y0 + z / 2} label="zone" arrow={arrow} />
          </g>
          <line x1={70} y1={y0} x2={450} y2={y0} stroke={INK} strokeWidth={1.2} strokeDasharray="6 4" />
          <polyline points={pts(top)} fill="none" stroke={col} strokeWidth={3} />
          <Fcf x={250} y={34} cells={['⏤', '0.10']} />
          <Leader path={[[265, 60], [265, y0 - z / 2 - 3]]} arrow={arrow} />
          <Note x={92} y={250}>Shaft side view — line element on the top surface</Note>
        </>
      );
    },
  },

  flatness: {
    caption: 'The whole surface must lie between two parallel planes.',
    draw: ({ d, z, col, zo, arrow }) => {
      const y0 = 140;
      const bump = (u: number) => (1 - Math.cos(3 * Math.PI * u)) / 2;
      const top = range(90).map((u) => [90 + 340 * u, y0 - d * bump(u)] as P);
      return (
        <>
          <polygon points={pts([[90, 230], [430, 230], ...[...top].reverse()])} fill={PART} stroke={PART_EDGE} strokeWidth={1.2} />
          <g opacity={zo}>
            <rect x={70} y={y0 - z} width={380} height={z} fill={ZONE} opacity={0.2} />
            <line x1={70} y1={y0 - z} x2={450} y2={y0 - z} stroke={ZONE_EDGE} strokeWidth={1.6} />
            <line x1={70} y1={y0} x2={450} y2={y0} stroke={ZONE_EDGE} strokeWidth={1.6} />
            <ZoneDim x={468} y1={y0 - z} y2={y0} label="zone" arrow={arrow} />
            <Note x={72} y={y0 - z - 8} color={ZONE_EDGE}>Two parallel planes</Note>
          </g>
          <polyline points={pts(top)} fill="none" stroke={col} strokeWidth={3} />
          <Fcf x={250} y={34} cells={['⏥', '0.10']} />
          <Leader path={[[265, 60], [265, y0 - z - 3]]} arrow={arrow} />
          <Note x={92} y={256}>Machined plate — side view of the controlled face</Note>
        </>
      );
    },
  },

  circularity: {
    caption: 'Each cross-section must lie between two concentric circles.',
    draw: ({ d, z, col, zo, t, arrow }) => {
      const c: P = [210, 170];
      const R = 92;
      const circ = (r: (th: number) => number) =>
        range(160).map((u) => {
          const th = u * Math.PI * 2;
          return [c[0] + Math.cos(th) * r(th), c[1] + Math.sin(th) * r(th)] as P;
        });
      const actual = circ((th) => R + (d / 2) * Math.cos(3 * (th - t * 0.5)));
      return (
        <>
          <polygon points={pts(actual)} fill={PART} stroke="none" />
          <line x1={c[0] - 120} y1={c[1]} x2={c[0] + 120} y2={c[1]} stroke={INK} strokeWidth={1} strokeDasharray="14 4 3 4" />
          <line x1={c[0]} y1={c[1] - 120} x2={c[0]} y2={c[1] + 120} stroke={INK} strokeWidth={1} strokeDasharray="14 4 3 4" />
          <g opacity={zo}>
            <path
              d={`M ${c[0] + R + z / 2} ${c[1]} A ${R + z / 2} ${R + z / 2} 0 1 0 ${c[0] - R - z / 2} ${c[1]} A ${R + z / 2} ${R + z / 2} 0 1 0 ${c[0] + R + z / 2} ${c[1]} M ${c[0] + R - z / 2} ${c[1]} A ${R - z / 2} ${R - z / 2} 0 1 1 ${c[0] - R + z / 2} ${c[1]} A ${R - z / 2} ${R - z / 2} 0 1 1 ${c[0] + R - z / 2} ${c[1]} Z`}
              fill={ZONE}
              opacity={0.2}
              fillRule="evenodd"
            />
            <circle cx={c[0]} cy={c[1]} r={R + z / 2} fill="none" stroke={ZONE_EDGE} strokeWidth={1.5} />
            <circle cx={c[0]} cy={c[1]} r={R - z / 2} fill="none" stroke={ZONE_EDGE} strokeWidth={1.5} />
            <Note x={340} y={252} color={ZONE_EDGE}>Two concentric circles</Note>
            <Note x={340} y={268} color={ZONE_EDGE}>radial gap = tolerance</Note>
          </g>
          <circle cx={c[0]} cy={c[1]} r={R} fill="none" stroke={INK} strokeWidth={1.2} strokeDasharray="6 4" />
          <polyline points={pts(actual)} fill="none" stroke={col} strokeWidth={3} />
          <Fcf x={350} y={52} cells={['○', '0.05']} />
          <Leader path={[[365, 78], [365, 96], [c[0] + (R + z / 2 + 3) * 0.72, c[1] - (R + z / 2 + 3) * 0.69]]} arrow={arrow} />
          <Note x={340} y={150}>Section ⟂ to the axis</Note>
          <Note x={340} y={166}>(rotating lobed part)</Note>
        </>
      );
    },
  },

  cylindricity: {
    caption: 'The entire cylindrical surface must lie between two coaxial cylinders.',
    draw: ({ d, z, col, zo, arrow }) => {
      const cy = 175;
      const R = 62;
      const r = (u: number) => R + (d / 2) * Math.cos(2 * Math.PI * u);
      const top = range(80).map((u) => [90 + 330 * u, cy - r(u)] as P);
      const bot = range(80).map((u) => [90 + 330 * u, cy + r(u)] as P);
      return (
        <>
          <polygon points={band(top, bot)} fill={PART} stroke="none" />
          <line x1={70} y1={cy} x2={440} y2={cy} stroke={INK} strokeWidth={1} strokeDasharray="14 4 3 4" />
          <g opacity={zo}>
            {[-1, 1].map((s) => (
              <g key={s}>
                <rect x={70} y={cy + s * R - z / 2} width={370} height={z} fill={ZONE} opacity={0.2} />
                <line x1={70} y1={cy + s * R - z / 2} x2={440} y2={cy + s * R - z / 2} stroke={ZONE_EDGE} strokeWidth={1.4} />
                <line x1={70} y1={cy + s * R + z / 2} x2={440} y2={cy + s * R + z / 2} stroke={ZONE_EDGE} strokeWidth={1.4} />
              </g>
            ))}
            <ZoneDim x={458} y1={cy - R - z / 2} y2={cy - R + z / 2} label="radial zone" arrow={arrow} />
            <Note x={92} y={cy + R + z / 2 + 30} color={ZONE_EDGE}>Two coaxial cylinders (seen in section along the axis)</Note>
          </g>
          {[-1, 1].map((s) => (
            <line key={s} x1={70} y1={cy + s * R} x2={440} y2={cy + s * R} stroke={INK} strokeWidth={1.1} strokeDasharray="6 4" />
          ))}
          <polyline points={pts(top)} fill="none" stroke={col} strokeWidth={3} />
          <polyline points={pts(bot)} fill="none" stroke={col} strokeWidth={3} />
          <Fcf x={250} y={30} cells={['⌭', '0.05']} />
          <Leader path={[[265, 56], [265, cy - R - z / 2 - 3]]} arrow={arrow} />
          <Note x={345} y={47}>Barrel / waist form error</Note>
        </>
      );
    },
  },

  parallelism: {
    caption: 'The surface must lie between two planes parallel to datum A.',
    draw: ({ d, z, col, zo, arrow }) => {
      const y0 = 135;
      return (
        <>
          <polygon points={pts([[100, 230], [420, 230], [420, y0 - d], [100, y0]])} fill={PART} stroke={PART_EDGE} strokeWidth={1.2} />
          <g opacity={zo}>
            <rect x={80} y={y0 - z} width={360} height={z} fill={ZONE} opacity={0.2} />
            <line x1={80} y1={y0 - z} x2={440} y2={y0 - z} stroke={ZONE_EDGE} strokeWidth={1.6} />
            <line x1={80} y1={y0} x2={440} y2={y0} stroke={ZONE_EDGE} strokeWidth={1.6} />
            <ZoneDim x={458} y1={y0 - z} y2={y0} label="zone ∥ A" arrow={arrow} />
          </g>
          <line x1={100} y1={y0} x2={420} y2={y0} stroke={INK} strokeWidth={1.1} strokeDasharray="6 4" />
              <polyline points={pts([[100, y0], [420, y0 - d]])} fill="none" stroke={col} strokeWidth={3} />
          <line x1={80} y1={230} x2={440} y2={230} stroke={DATUM} strokeWidth={2.4} />
          <DatumMark at={[200, 230]} dir="down" label="A" />
          <Fcf x={250} y={36} cells={['∥', '0.10', 'A']} />
          <Leader path={[[265, 62], [265, y0 - z - 3]]} arrow={arrow} />
        </>
      );
    },
  },

  perpendicularity: {
    caption: 'The face must lie between two planes at exactly 90° to datum A.',
    draw: ({ d, z, col, zo, arrow }) => {
      const x0 = 300;
      return (
        <>
          <polygon points={pts([[80, 240], [440, 240], [440, 205], [x0, 205], [x0 + d, 70], [240, 70], [240, 205], [80, 205]])} fill={PART} stroke={PART_EDGE} strokeWidth={1.2} />
          <g opacity={zo}>
            <rect x={x0} y={56} width={z} height={149} fill={ZONE} opacity={0.2} />
            <line x1={x0} y1={56} x2={x0} y2={205} stroke={ZONE_EDGE} strokeWidth={1.6} />
            <line x1={x0 + z} y1={56} x2={x0 + z} y2={205} stroke={ZONE_EDGE} strokeWidth={1.6} />
            <Note x={x0 + z + 8} y={190} color={ZONE_EDGE}>zone ⟂ A</Note>
          </g>
          <line x1={x0} y1={60} x2={x0} y2={205} stroke={INK} strokeWidth={1.1} strokeDasharray="6 4" />
          <polyline points={pts([[x0, 205], [x0 + d, 70]])} fill="none" stroke={col} strokeWidth={3} />
          <path d={`M ${x0 - 16} 205 L ${x0 - 16} 189 L ${x0} 189`} fill="none" stroke={INK} strokeWidth={1} />
          <line x1={60} y1={240} x2={460} y2={240} stroke={DATUM} strokeWidth={2.4} />
          <DatumMark at={[140, 240]} dir="down" label="A" />
          <Fcf x={380} y={98} cells={['⊥', '0.10', 'A']} />
          <Leader path={[[380, 111], [x0 + z + 3, 111]]} arrow={arrow} />
        </>
      );
    },
  },

  angularity: {
    caption: 'The inclined face must lie between two planes at the basic angle to datum A.',
    draw: ({ d, z, col, zo, arrow }) => {
      const a = (45 * Math.PI) / 180;
      const p0: P = [90, 215];
      const L = 190;
      const p1: P = [p0[0] + L * Math.cos(a), p0[1] - L * Math.sin(a)];
      const n: P = [-Math.sin(a), -Math.cos(a)];
      const along = (k: number, o: number): P => [p0[0] + (p1[0] - p0[0]) * k + n[0] * o, p0[1] + (p1[1] - p0[1]) * k + n[1] * o];
      const ext = (o: number): P[] => [along(-0.08, o), along(1.08, o)];
      return (
        <>
          <polygon points={pts([[80, 250], [440, 250], [440, p1[1]], along(1, d), along(0, 0), [80, p0[1]]])} fill={PART} stroke={PART_EDGE} strokeWidth={1.2} />
          <g opacity={zo}>
            <polygon points={pts([...ext(0), ...ext(z).reverse()])} fill={ZONE} opacity={0.2} />
            <polyline points={pts(ext(0))} stroke={ZONE_EDGE} strokeWidth={1.6} fill="none" />
            <polyline points={pts(ext(z))} stroke={ZONE_EDGE} strokeWidth={1.6} fill="none" />
            <Note x={along(0.62, z + 14)[0]} y={along(0.62, z + 14)[1]} color={ZONE_EDGE}>zone at 45° to A</Note>
          </g>
          <polyline points={pts(ext(0))} stroke={INK} strokeWidth={1.1} strokeDasharray="6 4" fill="none" />
          <polyline points={pts([along(0, 0), along(1, d)])} fill="none" stroke={col} strokeWidth={3} />
          <path d={`M ${p0[0] + 70} ${p0[1]} A 70 70 0 0 0 ${p0[0] + 70 * Math.cos(a)} ${p0[1] - 70 * Math.sin(a)}`} fill="none" stroke={INK} strokeWidth={1} />
          <line x1={p0[0]} y1={p0[1]} x2={p0[0] + 90} y2={p0[1]} stroke={INK} strokeWidth={0.8} strokeDasharray="3 3" />
          <Basic x={p0[0] + 100} y={p0[1] - 22} text="45°" />
          <line x1={60} y1={250} x2={460} y2={250} stroke={DATUM} strokeWidth={2.4} />
          <DatumMark at={[380, 250]} dir="down" label="A" />
          <Fcf x={70} y={40} cells={['∠', '0.10', 'A']} />
          <Leader path={[[85, 66], [85, 90], along(0.42, z + 3)]} arrow={arrow} />
        </>
      );
    },
  },

  position: {
    caption: 'The hole axis must lie inside a cylinder at the true position set by basic dimensions.',
    draw: ({ d, z, col, zo, arrow }) => {
      const c: P = [290, 160];
      const r = 38;
      const off = d / 2;
      const ang = (-35 * Math.PI) / 180;
      const a: P = [c[0] + off * Math.cos(ang), c[1] + off * Math.sin(ang)];
      return (
        <>
          <rect x={100} y={74} width={320} height={186} fill={PART} stroke={PART_EDGE} strokeWidth={1.2} />
          <circle cx={a[0]} cy={a[1]} r={r} fill="#fff" stroke={col} strokeWidth={3} />
          <circle cx={c[0]} cy={c[1]} r={r} fill="none" stroke={INK} strokeWidth={1.1} strokeDasharray="6 4" />
          <g opacity={zo}>
            <circle cx={c[0]} cy={c[1]} r={z / 2} fill={ZONE} opacity={0.28} stroke={ZONE_EDGE} strokeWidth={1.5} />
            <Note x={318} y={244} color={ZONE_EDGE}>⌀ zone at true position</Note>
          </g>
          <line x1={c[0] - 50} y1={c[1]} x2={c[0] + 50} y2={c[1]} stroke={INK} strokeWidth={0.9} strokeDasharray="10 3 2 3" />
          <line x1={c[0]} y1={c[1] - 50} x2={c[0]} y2={c[1] + 50} stroke={INK} strokeWidth={0.9} strokeDasharray="10 3 2 3" />
          <circle cx={a[0]} cy={a[1]} r={3.5} fill={col} />
          {/* basic dimensions */}
          <line x1={100} y1={290} x2={c[0]} y2={290} stroke={INK} strokeWidth={1} markerStart={`url(#${arrow})`} markerEnd={`url(#${arrow})`} />
          <line x1={c[0]} y1={c[1] + 40} x2={c[0]} y2={296} stroke={INK} strokeWidth={0.7} />
          <Basic x={(100 + c[0]) / 2} y={290} text="50" />
          <line x1={455} y1={260} x2={455} y2={c[1]} stroke={INK} strokeWidth={1} markerStart={`url(#${arrow})`} markerEnd={`url(#${arrow})`} />
          <line x1={c[0] + 40} y1={c[1]} x2={461} y2={c[1]} stroke={INK} strokeWidth={0.7} />
          <Basic x={455} y={(260 + c[1]) / 2} text="32" />
          <line x1={100} y1={74} x2={100} y2={260} stroke={DATUM} strokeWidth={2.4} />
          <line x1={100} y1={260} x2={420} y2={260} stroke={DATUM} strokeWidth={2.4} />
          <DatumMark at={[100, 120]} dir="left" label="B" />
          <DatumMark at={[380, 260]} dir="down" label="C" />
          <Note x={110} y={92} color={DATUM}>Datum A = plate face</Note>
          <Fcf x={250} y={24} cells={['⊕', '⌀0.10', 'A', 'B', 'C']} />
          <Leader path={[[265, 50], [265, 92], [c[0] - r * 0.6, c[1] - r * 0.8 - 2]]} arrow={arrow} />
        </>
      );
    },
  },

  concentricity: {
    caption: 'The median points of the feature must lie inside a cylinder about datum axis A.',
    draw: ({ d, z, col, zo, t, arrow }) => {
      const c: P = [215, 170];
      const ang = t * 0.9;
      const off = d / 2;
      const m: P = [c[0] + off * Math.cos(ang), c[1] + off * Math.sin(ang)];
      const trail = range(40).map((u) => {
        const th = ang - u * 2.2;
        return [c[0] + off * Math.cos(th), c[1] + off * Math.sin(th)] as P;
      });
      return (
        <>
          <circle cx={c[0]} cy={c[1]} r={110} fill="#f1f5f9" stroke={DATUM} strokeWidth={2.2} />
          <circle cx={m[0]} cy={m[1]} r={62} fill={PART} stroke={col} strokeWidth={3} />
          <circle cx={c[0]} cy={c[1]} r={62} fill="none" stroke={INK} strokeWidth={1.1} strokeDasharray="6 4" />
          <g opacity={zo}>
            <circle cx={c[0]} cy={c[1]} r={z / 2} fill={ZONE} opacity={0.3} stroke={ZONE_EDGE} strokeWidth={1.5} />
            <Note x={362} y={214} color={ZONE_EDGE}>⌀ zone about datum axis A</Note>
          </g>
          <line x1={c[0] - 130} y1={c[1]} x2={c[0] + 130} y2={c[1]} stroke={INK} strokeWidth={0.9} strokeDasharray="10 3 2 3" />
          <line x1={c[0]} y1={c[1] - 130} x2={c[0]} y2={c[1] + 130} stroke={INK} strokeWidth={0.9} strokeDasharray="10 3 2 3" />
          <polyline points={pts(trail)} fill="none" stroke={col} strokeWidth={1.6} opacity={0.6} />
          <circle cx={m[0]} cy={m[1]} r={4} fill={col} />
          <Note x={362} y={160}>End view — the median point</Note>
          <Note x={362} y={176}>of the smaller diameter</Note>
          <Note x={362} y={192}>orbits the datum axis</Note>
          <DatumMark at={[c[0] - 78, c[1] + 78]} dir="left" label="A" />
          <Fcf x={340} y={56} cells={['◎', '⌀0.05', 'A']} />
          <Leader path={[[355, 82], [355, 100], [c[0] + 44, c[1] - 44]]} arrow={arrow} />
        </>
      );
    },
  },

  symmetry: {
    caption: 'The median plane of the slot must lie between two planes centred on datum plane A.',
    draw: ({ d, z, col, zo, arrow }) => {
      const cx = 260;
      const sx = cx + d / 2;
      return (
        <>
          <rect x={100} y={84} width={320} height={176} fill={PART} stroke={PART_EDGE} strokeWidth={1.2} />
          <rect x={sx - 48} y={82} width={96} height={110} fill="#fff" stroke={col} strokeWidth={2.6} />
          <rect x={sx - 48} y={78} width={96} height={8} fill="#fff" />
          <g opacity={zo}>
            <rect x={cx - z / 2} y={66} width={z} height={210} fill={ZONE} opacity={0.22} />
            <line x1={cx - z / 2} y1={66} x2={cx - z / 2} y2={276} stroke={ZONE_EDGE} strokeWidth={1.5} />
            <line x1={cx + z / 2} y1={66} x2={cx + z / 2} y2={276} stroke={ZONE_EDGE} strokeWidth={1.5} />
            <Note x={cx + z / 2 + 6} y={250} color={ZONE_EDGE}>zone centred on A</Note>
          </g>
          <line x1={cx} y1={60} x2={cx} y2={282} stroke={DATUM} strokeWidth={1.2} strokeDasharray="14 4 3 4" />
          <line x1={sx} y1={86} x2={sx} y2={192} stroke={col} strokeWidth={2.4} strokeDasharray="5 3" />
          <Note x={sx - 44} y={210} color={col}>slot median plane</Note>
          <DatumMark at={[100, 220]} dir="left" label="A" />
          <DatumMark at={[420, 220]} dir="right" label="A" />
          <Note x={110} y={278} color={DATUM}>Datum A = centre plane of the outer width</Note>
          <Fcf x={300} y={24} cells={['⌯', '0.10', 'A']} />
          <Leader path={[[300, 37], [sx + 48 + 4, 37], [sx + 48 + 4, 82]]} arrow={arrow} />
        </>
      );
    },
  },

  'circular-runout': {
    caption: 'At each section the indicator reading (FIM) over one full turn must not exceed the tolerance.',
    draw: ({ d, z, col, zo, t, arrow }) => <Runout d={d} z={z} col={col} zo={zo} t={t} arrow={arrow} total={false} />,
  },

  'total-runout': {
    caption: 'Readings over the whole surface, while rotating and traversing, must stay inside one band.',
    draw: ({ d, z, col, zo, t, arrow }) => <Runout d={d} z={z} col={col} zo={zo} t={t} arrow={arrow} total />,
  },

  'profile-line': {
    caption: 'Each line element of the profile must lie between two curves offset equally from the true profile.',
    draw: ({ d, z, col, zo, arrow }) => {
      const f = (x: number) => 150 + 40 * Math.cos(((x - 90) / 340) * Math.PI * 1.6);
      const nominal = offsetCurve(f, 90, 430, () => 0);
      const actual = offsetCurve(f, 90, 430, (u) => (d / 2) * Math.sin(u * Math.PI * 5 + 0.6) * Math.sin(Math.PI * u) ** 0.35);
      const up = offsetCurve(f, 90, 430, () => z / 2);
      const lo = offsetCurve(f, 90, 430, () => -z / 2);
      return (
        <>
          <polygon points={pts([[90, 240], [430, 240], ...[...actual].reverse()])} fill={PART} stroke={PART_EDGE} strokeWidth={1.2} />
          <g opacity={zo}>
            <polygon points={band(up, lo)} fill={ZONE} opacity={0.22} />
            <polyline points={pts(up)} fill="none" stroke={ZONE_EDGE} strokeWidth={1.5} />
            <polyline points={pts(lo)} fill="none" stroke={ZONE_EDGE} strokeWidth={1.5} />
            <Note x={250} y={70} color={ZONE_EDGE}>bilateral zone: ±½ tol about the true profile</Note>
          </g>
          <polyline points={pts(nominal)} fill="none" stroke={INK} strokeWidth={1.1} strokeDasharray="6 4" />
          <polyline points={pts(actual)} fill="none" stroke={col} strokeWidth={3} />
          <line x1={70} y1={240} x2={450} y2={240} stroke={DATUM} strokeWidth={2.4} />
          <DatumMark at={[150, 240]} dir="down" label="A" />
          <Fcf x={100} y={40} cells={['⌒', '0.10', 'A']} />
          <Leader path={[[115, 66], [115, f(115) - z / 2 - 4]]} arrow={arrow} />
          <Note x={200} y={280}>Section view — one line element of the profile</Note>
        </>
      );
    },
  },

  'profile-surface': {
    caption: 'The entire surface must lie between two surfaces offset equally from the true (basic) surface.',
    draw: ({ d, z, col, zo, arrow }) => {
      const cx = 270;
      const Rr = 175;
      const f = (x: number) => 245 - Math.sqrt(Math.max(0, Rr * Rr - (x - cx) ** 2)) + 60;
      const nominal = offsetCurve(f, 110, 430, () => 0);
      const actual = offsetCurve(f, 110, 430, (u) => (d / 2) * Math.sin(u * Math.PI * 4 + 0.3));
      const up = offsetCurve(f, 110, 430, () => z / 2);
      const lo = offsetCurve(f, 110, 430, () => -z / 2);
      return (
        <>
          <polygon points={pts([[110, 245], [430, 245], ...[...actual].reverse()])} fill={PART} stroke={PART_EDGE} strokeWidth={1.2} />
          {/* depth lines hint that the control covers the whole surface */}
          {[0.2, 0.5, 0.8].map((k) => {
            const p = actual[Math.round(k * 90)];
            return <line key={k} x1={p[0]} y1={p[1]} x2={p[0] + 26} y2={p[1] - 18} stroke={PART_EDGE} strokeWidth={0.8} opacity={0.5} />;
          })}
          <g opacity={zo}>
            <polygon points={band(up, lo)} fill={ZONE} opacity={0.22} />
            <polyline points={pts(up)} fill="none" stroke={ZONE_EDGE} strokeWidth={1.5} />
            <polyline points={pts(lo)} fill="none" stroke={ZONE_EDGE} strokeWidth={1.5} />
            <Note x={330} y={74} color={ZONE_EDGE}>two offset surfaces</Note>
          </g>
          <polyline points={pts(nominal)} fill="none" stroke={INK} strokeWidth={1.1} strokeDasharray="6 4" />
          <polyline points={pts(actual)} fill="none" stroke={col} strokeWidth={3} />
          <line x1={90} y1={245} x2={450} y2={245} stroke={DATUM} strokeWidth={2.4} />
          <line x1={110} y1={245} x2={110} y2={f(110) - 4} stroke={DATUM} strokeWidth={2.4} />
          <DatumMark at={[300, 245]} dir="down" label="A" />
          <DatumMark at={[110, 225]} dir="left" label="B" />
          <Basic x={cx + 4} y={200} text="R175" />
          <Fcf x={150} y={24} cells={['⌓', '0.10', 'A', 'B']} />
          <Leader path={[[165, 50], [165, f(165) - z / 2 - 4]]} arrow={arrow} />
        </>
      );
    },
  },
};

/** shaft on datum axis A with a dial indicator; total = traversing indicator */
function Runout({ d, z, col, zo, t, arrow, total }: Draw & { total: boolean }) {
  const cy = 185;
  const R = 58;
  const x0 = 90;
  const x1 = 360;
  const w = 2.2; // rad/s
  // deviation of the top surface (px, outward): eccentric wobble, plus a taper for total runout
  const e = (time: number, u: number) => (total ? (d / 2) * (0.6 * Math.sin(w * time) + 0.4 * (2 * u - 1)) : (d / 2) * Math.sin(w * time));
  const travel = (time: number) => (total ? 0.5 - 0.5 * Math.cos(time * 0.55) : 0.7);
  const u = travel(t);
  const ix = x0 + 30 + (x1 - x0 - 60) * u;
  const top = range(60).map((k) => [x0 + (x1 - x0) * k, cy - R - e(t, k)] as P);
  const bot = range(60).map((k) => [x0 + (x1 - x0) * k, cy + R + (total ? (d / 2) * (-0.6 * Math.sin(w * t) + 0.4 * (2 * k - 1)) : -e(t, k))] as P);
  const surfY = cy - R - e(t, u);
  const reading = e(t, u);
  // reading history for the chart (last ~2 turns)
  const span = (Math.PI * 4) / w;
  const cx0 = 410;
  const cx1 = 545;
  const cMid = 190;
  const hist = range(80).map((k) => {
    const tt = t - span * (1 - k);
    return [cx0 + (cx1 - cx0) * k, cMid - e(tt, travel(tt)) * 1] as P;
  });
  return (
    <>
      <line x1={30} y1={cy} x2={402} y2={cy} stroke={DATUM} strokeWidth={1.2} strokeDasharray="14 4 3 4" />
      <polygon points={band(top, bot)} fill={PART} stroke="none" />
      <rect x={x0 - 36} y={cy - 32} width={36} height={64} fill="#cbd5e1" stroke={PART_EDGE} strokeWidth={1} />
      <rect x={x1} y={cy - 32} width={36} height={64} fill="#cbd5e1" stroke={PART_EDGE} strokeWidth={1} />
      <g opacity={zo}>
        {total ? (
          <rect x={x0} y={cy - R - z / 2} width={x1 - x0} height={z} fill={ZONE} opacity={0.22} />
        ) : (
          <rect x={ix - 7} y={cy - R - z / 2} width={14} height={z} fill={ZONE} opacity={0.35} />
        )}
        <rect x={cx0} y={cMid - z / 2} width={cx1 - cx0} height={z} fill={ZONE} opacity={0.2} />
        <line x1={cx0} y1={cMid - z / 2} x2={cx1} y2={cMid - z / 2} stroke={ZONE_EDGE} strokeWidth={1.3} />
        <line x1={cx0} y1={cMid + z / 2} x2={cx1} y2={cMid + z / 2} stroke={ZONE_EDGE} strokeWidth={1.3} />
      </g>
      <line x1={x0} y1={cy - R} x2={x1} y2={cy - R} stroke={INK} strokeWidth={1.1} strokeDasharray="6 4" />
      <polyline points={pts(top)} fill="none" stroke={col} strokeWidth={3} />
      <polyline points={pts(bot)} fill="none" stroke={PART_EDGE} strokeWidth={1.4} />
      {/* rotation arrow */}
      <path d={`M ${x0 - 46} ${cy - 34} A 16 34 0 0 0 ${x0 - 46} ${cy + 34}`} fill="none" stroke={INK} strokeWidth={1.3} markerEnd={`url(#${arrow})`} />
      {/* dial indicator */}
      <line x1={ix} y1={surfY - 1} x2={ix} y2={92} stroke={INK} strokeWidth={2} />
      <circle cx={ix} cy={70} r={24} fill="#fff" stroke={INK} strokeWidth={1.6} />
      <line x1={ix} y1={70} x2={ix + 18 * Math.sin(reading / Math.max(z, 1) * 2.2)} y2={70 - 18 * Math.cos(reading / Math.max(z, 1) * 2.2)} stroke="#dc2626" strokeWidth={2} />
      <circle cx={ix} cy={70} r={2.5} fill={INK} />
      {total && <line x1={x0 + 30} y1={104} x2={x1 - 30} y2={104} stroke="#64748b" strokeWidth={1} strokeDasharray="3 3" markerEnd={`url(#${arrow})`} />}
      <Note x={ix + 30} y={66}>{total ? 'indicator traverses' : 'one section'}</Note>
      {/* reading chart */}
      <rect x={cx0} y={110} width={cx1 - cx0} height={160} fill="#f8fafc" stroke="#cbd5e1" strokeWidth={1} />
      <line x1={cx0} y1={cMid} x2={cx1} y2={cMid} stroke="#cbd5e1" strokeWidth={1} />
      <polyline points={pts(hist)} fill="none" stroke={col} strokeWidth={2.2} />
      <Note x={cx0 + 4} y={126}>indicator reading</Note>
      <Note x={cx0 + 4} y={265} color={ZONE_EDGE}>FIM band = tol</Note>
      <DatumMark at={[x0 - 18, cy + 32]} dir="down" label="A" />
      <DatumMark at={[x1 + 18, cy + 32]} dir="down" label="B" />
      <Note x={(x0 + x1) / 2} y={cy + 90} color={DATUM} anchor="middle">Common datum axis A–B (the two bearing journals)</Note>
      <Fcf x={110} y={24} cells={total ? ['⇗', '', 'A-B'] : ['↗', '', 'A-B']} />
    </>
  );
}

/* ─────────────────────────── 2D panel ─────────────────────────── */

const STEPS = ['Drawing callout', 'Tolerance zone', 'Actual deviation', 'Verdict'];

function Symbol2DPanel({ id, name }: { id: string; name: string }) {
  const uid = useId().replace(/:/g, '');
  const setup = setupOf(id);
  const spec = DRAWINGS[id];
  const anim = useGdtAnimation(0.16);
  if (!setup || !spec) return null;

  const zo = clamp01((anim.p - 0.12) / 0.18);
  const devK = ease(clamp01((anim.p - 0.35) / 0.55));
  const devMm = setup.dev * devK;
  const status = getStatus(devMm, setup.tol);
  const S = 40 / setup.tol; // px per mm — the zone is always drawn 40 px wide
  const step = anim.p < 0.12 ? 0 : anim.p < 0.35 ? 1 : anim.p < 0.92 ? 2 : 3;
  const col = devK === 0 ? '#64748b' : STATUS_COL[status];

  return (
    <PanelShell icon={<PenTool size={20} />} kicker="Right · Animated 2D engineering drawing" title="2D Technical Demonstration">
      <div className="relative aspect-[560/330] lg:aspect-auto lg:h-[22rem] xl:h-[25rem] overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-br from-sky-50 via-white to-blue-50">
        <div
          className="absolute inset-0 opacity-60"
          style={{
            backgroundImage: 'linear-gradient(rgba(148,163,184,.18) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,.18) 1px, transparent 1px)',
            backgroundSize: '22px 22px',
          }}
        />
        <svg viewBox="0 0 560 310" className="relative h-full w-full" role="img" aria-label={`${name} — 2D drawing with tolerance zone, nominal and actual geometry`}>
          <defs>
            <marker id={uid} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill={INK} />
            </marker>
            <marker id={`${uid}-z`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill={ZONE_EDGE} />
            </marker>
          </defs>
          <TolText.Provider value={setup.tol.toFixed(2)}>{spec.draw({ d: devMm * S, z: setup.tol * S, col, zo, t: anim.time, arrow: uid })}</TolText.Provider>
        </svg>
        <div className="pointer-events-none absolute left-2 top-2 sm:left-3 sm:top-3 rounded-lg border border-blue-100 bg-white/90 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[10px] sm:text-[11px] font-bold text-blue-800 shadow-sm">
          Step {step + 1}/4 · {STEPS[step]}
        </div>
        <div className="pointer-events-none absolute bottom-2 right-3 hidden sm:block rounded bg-blue-50 border border-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-700">
          DEVIATION MAGNIFIED FOR CLARITY
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {anim.playing ? (
          <button type="button" onClick={anim.pause} className={btnMain} aria-label={`Pause the ${name} 2D animation`}>
            <Pause size={15} /> Pause
          </button>
        ) : (
          <button type="button" onClick={anim.play} className={btnMain} aria-label={`Play the ${name} 2D animation`}>
            <Play size={15} /> Play
          </button>
        )}
        <button type="button" onClick={anim.replay} className={btnSoft}>
          <RefreshCw size={15} /> Replay
        </button>
        <button type="button" onClick={anim.reset} className={btnPlain}>
          <RotateCcw size={15} /> Reset
        </button>
        <div className="ml-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] font-bold text-slate-600">
          <span className="flex items-center gap-1.5">
            <svg width="20" height="6"><line x1="0" y1="3" x2="20" y2="3" stroke={INK} strokeWidth="1.4" strokeDasharray="5 3" /></svg>Nominal
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-4 rounded-sm border border-blue-500 bg-blue-200" />Zone
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-1 w-4 rounded" style={{ background: col }} />Actual
          </span>
        </div>
      </div>
      <p className="mt-2 text-[13px] font-medium leading-relaxed text-slate-600">{spec.caption}</p>
      <div className="mt-2">
        <StatusLine status={status} dev={devMm} tol={setup.tol} />
      </div>
    </PanelShell>
  );
}

/* ─────────────────────────── section ─────────────────────────── */

export function hasSymbolAnimations(id: string) {
  return !!setupOf(id) && !!sceneOf(id) && !!DRAWINGS[id];
}

export default function SymbolAnimationPair({ id, name }: { id: string; name: string }) {
  if (!hasSymbolAnimations(id)) return null;
  // both panels are keyed by the symbol id, so they remount (fresh animation) whenever the symbol changes
  return (
    <section aria-label={`${name} animations`} className="space-y-4 rounded-3xl border border-cyan-200 bg-gradient-to-br from-sky-100/70 via-sky-50 to-cyan-50 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-cyan-700">Visual demonstration</div>
          <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900">See {name.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase())} in 3D and 2D</h3>
        </div>
        <p className="text-[13px] font-medium text-slate-600">Same tolerance and deviation in both views.</p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2">
        <Symbol3DPanel key={`3d-${id}`} id={id} name={name} />
        <Symbol2DPanel key={`2d-${id}`} id={id} name={name} />
      </div>
    </section>
  );
}
