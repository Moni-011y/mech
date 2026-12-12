/*
 * Light, blueprint-style SVG visuals for the Engineering Drafting page.
 * Lines "draw in" with the .dk-draw class (stroke-dashoffset on pathLength=1); everything is
 * static under prefers-reduced-motion.
 */
import type { CSSProperties, ReactNode } from 'react';

const INK = '#0b2545';
const BLUE = '#2563eb';
const CYAN = '#0891b2';
const HIDDEN = '#d97706';

const d = (delay: number): CSSProperties => ({ animationDelay: `${delay}s` });

/** a stroked path that draws itself in */
function Ln({ p, w = 1.6, c = INK, dash, delay = 0 }: { p: string; w?: number; c?: string; dash?: string; delay?: number }) {
  if (dash) {
    // dashed lines (hidden / centre lines) fade in instead of drawing (a dash pattern can't share pathLength)
    return <path d={p} fill="none" stroke={c} strokeWidth={w} strokeDasharray={dash} className="dk-fade" style={d(delay)} />;
  }
  return <path d={p} fill="none" stroke={c} strokeWidth={w} pathLength={1} className="dk-draw" style={d(delay)} />;
}

/** horizontal or vertical dimension with arrowheads and a value */
function Dim({ x1, y1, x2, y2, label, off, delay }: { x1: number; y1: number; x2: number; y2: number; label: string; off: number; delay: number }) {
  const horiz = y1 === y2;
  const a = horiz ? `M${x1} ${y1 + off}H${x2}` : `M${x1 + off} ${y1}V${y2}`;
  const ext = horiz
    ? `M${x1} ${y1 + Math.sign(off) * 3}V${y1 + off + Math.sign(off) * 4}M${x2} ${y2 + Math.sign(off) * 3}V${y2 + off + Math.sign(off) * 4}`
    : `M${x1 + Math.sign(off) * 3} ${y1}H${x1 + off + Math.sign(off) * 4}M${x2 + Math.sign(off) * 3} ${y2}H${x2 + off + Math.sign(off) * 4}`;
  const ah = horiz
    ? `M${x1} ${y1 + off}l6 -2.5v5zM${x2} ${y2 + off}l-6 -2.5v5z`
    : `M${x1 + off} ${y1}l-2.5 6h5zM${x2 + off} ${y2}l-2.5 -6h5z`;
  const tx = horiz ? (x1 + x2) / 2 : x1 + off - 5;
  const ty = horiz ? y1 + off - 5 : (y1 + y2) / 2;
  return (
    <g className="dk-fade" style={d(delay)}>
      <path d={ext} stroke={BLUE} strokeWidth="0.8" opacity="0.7" />
      <path d={a} stroke={BLUE} strokeWidth="0.9" />
      <path d={ah} fill={BLUE} />
      <text
        x={tx}
        y={ty}
        fill={BLUE}
        fontSize="11"
        fontFamily="ui-monospace, monospace"
        fontWeight="700"
        textAnchor="middle"
        transform={horiz ? undefined : `rotate(-90 ${tx} ${ty})`}
      >
        {label}
      </text>
    </g>
  );
}

/** isometric flanged bushing (stacked ellipses fake the extrusion) */
function IsoBushingShape() {
  const k = 0.5; // iso ellipse ratio
  const disc = (r: number, y: number, h: number, side: string, top: string, key: string) => {
    const n = Math.max(3, Math.round(h / 1.5));
    return (
    <g key={key}>
      {Array.from({ length: n }, (_, i) => (
        <ellipse key={i} cx="0" cy={y - (h * i) / (n - 1)} rx={r} ry={r * k} fill={side} />
      ))}
      <ellipse cx="0" cy={y - h} rx={r} ry={r * k} fill={top} stroke="#1e3a5f" strokeWidth="0.8" />
    </g>
    );
  };
  return (
    <g>
      <ellipse cx="0" cy="40" rx="66" ry="20" fill="#0b2545" opacity="0.08" />
      {disc(62, 34, 16, '#7f93ab', '#dbe6f2', 'flange')}
      {/* bolt holes on flange top face */}
      {[0, 90, 180, 270].map((a) => {
        const r = 48;
        const x = Math.cos((a * Math.PI) / 180) * r;
        const y = 18 + Math.sin((a * Math.PI) / 180) * r * k;
        return <ellipse key={a} cx={x} cy={y} rx="5" ry="2.6" fill="#33475f" />;
      })}
      {disc(36, 18, 44, '#6b8099', '#e8f0f8', 'hub')}
      <ellipse cx="0" cy="-26" rx="18" ry="9" fill="#263a52" />
      <path d="M-18 -26a18 9 0 0 0 36 0" fill="none" stroke="#5c728c" strokeWidth="1.5" />
    </g>
  );
}

/** Hero: first-angle drawing sheet of a flanged bushing that draws itself, with an iso inset */
export function HeroDraftingSheet() {
  return (
    <div className="dk-sheet relative">
      <svg viewBox="0 0 560 410" className="block w-full h-auto" role="img" aria-label="Engineering drawing of a flanged bushing in first-angle projection with dimensions">
        <defs>
          <pattern id="dkHatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <path d="M0 0V6" stroke={INK} strokeWidth="0.8" />
          </pattern>
        </defs>
        {/* sheet border + zone ticks */}
        <rect x="8" y="8" width="544" height="394" fill="none" stroke={INK} strokeWidth="1.4" />
        <rect x="16" y="16" width="528" height="378" fill="none" stroke={INK} strokeWidth="0.6" opacity="0.5" />

        {/* FRONT VIEW (sectional elevation): flange + hub, bore through */}
        <g transform="translate(70 70)">
          <Ln p="M0 0H18V150H0Z" delay={0.1} />
          <Ln p="M18 30H120V120H18" delay={0.35} />
          {/* half section hatching (upper half cut) */}
          <g className="dk-fade" style={d(1.1)}>
            <path d="M0 0H18V57H0Z" fill="url(#dkHatch)" />
            <path d="M18 30H120V57H18Z" fill="url(#dkHatch)" />
          </g>
          <Ln p="M0 57H120" w={1.2} delay={0.8} />
          <Ln p="M0 93H120" w={1} c={HIDDEN} dash="5 3" delay={0.9} />
          <Ln p="M-14 75H134" w={0.8} c={CYAN} dash="14 3 3 3" delay={0.6} />
          <Dim x1={0} y1={150} x2={120} y2={150} label="80" off={20} delay={1.5} />
          <Dim x1={0} y1={0} x2={0} y2={150} label="Ø100" off={-20} delay={1.7} />
          <Dim x1={120} y1={30} x2={120} y2={120} label="Ø60" off={18} delay={1.9} />
          <text x="60" y="-12" textAnchor="middle" className="dk-label">FRONT VIEW · SECTION A–A</text>
        </g>

        {/* LEFT SIDE VIEW (first angle: placed to the right of the front view) */}
        <g transform="translate(355 145)">
          <circle r="75" fill="none" stroke={INK} strokeWidth="1.6" pathLength={1} className="dk-draw" style={d(0.5)} />
          <circle r="45" fill="none" stroke={INK} strokeWidth="1.4" pathLength={1} className="dk-draw" style={d(0.75)} />
          <circle r="18" fill="none" stroke={INK} strokeWidth="1.4" pathLength={1} className="dk-draw" style={d(0.95)} />
          <circle r="60" fill="none" stroke={CYAN} strokeWidth="0.8" strokeDasharray="12 3 3 3" className="dk-fade" style={d(1.2)} />
          {[0, 90, 180, 270].map((a, i) => (
            <circle
              key={a}
              cx={Math.cos((a * Math.PI) / 180) * 60}
              cy={Math.sin((a * Math.PI) / 180) * 60}
              r="6"
              fill="none"
              stroke={INK}
              strokeWidth="1.3"
              pathLength={1}
              className="dk-draw"
              style={d(1.25 + i * 0.1)}
            />
          ))}
          <Ln p="M-88 0H88" w={0.8} c={CYAN} dash="14 3 3 3" delay={0.6} />
          <Ln p="M0 -88V88" w={0.8} c={CYAN} dash="14 3 3 3" delay={0.6} />
          <g className="dk-fade" style={d(2.1)}>
            <path d="M42 -42L66 -80H110" fill="none" stroke={BLUE} strokeWidth="0.9" />
            <path d="M42 -42l2 -7 4 4z" fill={BLUE} />
            <text x="70" y="-85" fill={BLUE} fontSize="11" fontFamily="ui-monospace, monospace" fontWeight="700">4× Ø8 EQ SP</text>
          </g>
          <text x="0" y="104" textAnchor="middle" className="dk-label">LEFT SIDE VIEW</text>
        </g>

        {/* projection lines linking the views */}
        <g className="dk-fade" style={d(1.3)} stroke={BLUE} strokeWidth="0.6" strokeDasharray="2 4" opacity="0.55">
          <path d="M190 70H280" />
          <path d="M190 220H280" />
        </g>

        {/* isometric view of the same part */}
        <g className="dk-fade" style={d(1.6)}>
          <g className="dk-float">
            <svg x="34" y="262" width="150" height="130" viewBox="-80 -95 160 150">
              <IsoBushingShape />
            </svg>
          </g>
          <text x="196" y="344" className="dk-label">ISOMETRIC VIEW</text>
          <text x="196" y="360" className="dk-tb">3D CAD MODEL</text>
        </g>

        {/* title block */}
        <g transform="translate(324 322)" className="dk-fade" style={d(2.3)}>
          <rect width="212" height="64" fill="#f8fbff" stroke={INK} strokeWidth="1" />
          <path d="M0 24H212M120 24V64M120 44H212M166 44V64" stroke={INK} strokeWidth="0.7" />
          <text x="10" y="17" className="dk-tb-title">FLANGED BUSHING</text>
          <text x="10" y="40" className="dk-tb">MATL: EN8 STEEL</text>
          <text x="10" y="56" className="dk-tb">TOL: ISO 2768-m</text>
          <text x="128" y="38" className="dk-tb">SCALE 1:2</text>
          <text x="128" y="58" className="dk-tb">A3</text>
          {/* first-angle projection symbol */}
          <g transform="translate(176 54)" stroke={INK} strokeWidth="0.9" fill="none">
            <path d="M0 -6L14 -9V9L0 6Z" />
            <circle cx="27" cy="0" r="7" />
            <circle cx="27" cy="0" r="3.5" />
          </g>
        </g>
      </svg>

    </div>
  );
}

/* ── small thumbnails for the topic cards ─────────────────────────────── */

function Thumb({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 200 110" className="block w-full h-auto" aria-hidden="true">
      {children}
    </svg>
  );
}

const s = { fill: 'none', stroke: INK, strokeWidth: 1.6 } as const;
const t = { fill: 'none', stroke: BLUE, strokeWidth: 1, strokeDasharray: '10 3 2 3' } as const;

export type DraftThumbKind =
  | 'overview'
  | 'types'
  | 'views'
  | 'anatomy'
  | 'standards'
  | 'titleblock'
  | 'workflow'
  | 'benefits'
  | 'bestpractices';

export function DraftThumb({ kind }: { kind: DraftThumbKind }) {
  switch (kind) {
    case 'overview':
      return (
        <Thumb>
          <rect x="22" y="10" width="156" height="90" rx="2" {...s} strokeWidth={1.2} />
          <path d="M40 28H90V70H40ZM90 40H130V58H90" {...s} />
          <path d="M30 49H140" {...t} />
          <rect x="118" y="78" width="54" height="16" fill="#eaf2ff" stroke={INK} strokeWidth="0.8" />
          <path d="M40 82H76" stroke={BLUE} strokeWidth="1" />
          <path d="M40 79l5 -2v4zM76 79l-5 -2v4z" fill={BLUE} transform="translate(0 3)" />
        </Thumb>
      );
    case 'types':
      return (
        <Thumb>
          <path d="M18 30H58V80H18Z" {...s} />
          <path d="M14 55H62" {...t} />
          <g transform="translate(100 56)">
            <path d="M0 -26L24 -13L0 0L-24 -13Z" fill="#dbe6f2" stroke={INK} strokeWidth="1.2" />
            <path d="M-24 -13L0 0V26L-24 13Z" fill="#9fb3c8" stroke={INK} strokeWidth="1.2" />
            <path d="M24 -13L0 0V26L24 13Z" fill="#c2d1e1" stroke={INK} strokeWidth="1.2" />
          </g>
          <defs>
            <pattern id="thH" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <path d="M0 0V5" stroke={INK} strokeWidth="0.8" />
            </pattern>
          </defs>
          <path d="M146 30H186V80H146Z" fill="url(#thH)" stroke={INK} strokeWidth="1.6" />
          <rect x="160" y="30" width="12" height="50" fill="#fff" stroke={INK} strokeWidth="1.2" />
        </Thumb>
      );
    case 'views':
      return (
        <Thumb>
          <path d="M40 14H96V44H40Z" {...s} />
          <path d="M40 56H96V96H40Z" {...s} />
          <path d="M112 56H142V96H112Z" {...s} />
          <path d="M68 8V102M30 76H150" {...t} />
          <text x="68" y="34" textAnchor="middle" className="dk-th-l">TOP</text>
          <text x="68" y="80" textAnchor="middle" className="dk-th-l">FRONT</text>
          <text x="127" y="80" textAnchor="middle" className="dk-th-l">SIDE</text>
        </Thumb>
      );
    case 'anatomy':
      return (
        <Thumb>
          <rect x="16" y="8" width="168" height="94" rx="2" {...s} strokeWidth={1.2} />
          <path d="M44 34H104V76H44Z" {...s} />
          <circle cx="74" cy="55" r="10" {...s} strokeWidth={1.2} />
          {[
            [118, 26, '1'],
            [134, 56, '2'],
            [118, 84, '3'],
          ].map(([x, y, n]) => (
            <g key={n as string}>
              <path d={`M104 ${(y as number) > 60 ? 70 : 40}L${(x as number) - 9} ${y}`} stroke={BLUE} strokeWidth="0.9" />
              <circle cx={x as number} cy={y as number} r="9" fill="#fff" stroke={BLUE} strokeWidth="1.3" />
              <text x={x as number} y={(y as number) + 4} textAnchor="middle" className="dk-th-n">
                {n}
              </text>
            </g>
          ))}
          <rect x="140" y="80" width="40" height="18" fill="#eaf2ff" stroke={INK} strokeWidth="0.8" />
        </Thumb>
      );
    case 'standards':
      return (
        <Thumb>
          <rect x="30" y="12" width="70" height="88" rx="3" fill="#fff" stroke={INK} strokeWidth="1.3" />
          <rect x="100" y="12" width="70" height="88" rx="3" fill="#fff" stroke={INK} strokeWidth="1.3" />
          <text x="65" y="48" textAnchor="middle" className="dk-th-big">ISO</text>
          <text x="135" y="48" textAnchor="middle" className="dk-th-big">ASME</text>
          <path d="M44 62H86M44 72H80M44 82H84M114 62H156M114 72H150M114 82H154" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
        </Thumb>
      );
    case 'titleblock':
      return (
        <Thumb>
          <rect x="20" y="16" width="160" height="80" fill="#fff" stroke={INK} strokeWidth="1.4" />
          <path d="M20 40H180M20 64H180M100 40V96M140 64V96" stroke={INK} strokeWidth="0.9" />
          <path d="M32 28H120" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
          <path d="M30 52H88M110 52H168M30 76H88M30 86H72M110 80H130M150 80H170" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
        </Thumb>
      );
    case 'workflow':
      return (
        <Thumb>
          <path d="M28 55H172" stroke={BLUE} strokeWidth="1.4" strokeDasharray="4 4" />
          {[28, 64, 100, 136, 172].map((x, i) => (
            <g key={x}>
              <circle cx={x} cy="55" r="13" fill={i < 3 ? BLUE : '#fff'} stroke={BLUE} strokeWidth="1.5" />
              <text x={x} y="59.5" textAnchor="middle" className={i < 3 ? 'dk-th-w' : 'dk-th-n'}>
                {i + 1}
              </text>
            </g>
          ))}
        </Thumb>
      );
    case 'benefits':
      return (
        <Thumb>
          <path d="M30 80H110V40H30Z" {...s} />
          <path d="M30 92H110" stroke={BLUE} strokeWidth="1" />
          <path d="M30 89l6 -3v6zM110 89l-6 -3v6z" fill={BLUE} transform="translate(0 3)" />
          <path d="M20 40V80" stroke={BLUE} strokeWidth="1" />
          <circle cx="150" cy="58" r="26" fill="#e8f6ee" stroke="#059669" strokeWidth="1.6" />
          <path d="M138 58l8 8 16 -16" fill="none" stroke="#059669" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </Thumb>
      );
    case 'bestpractices':
      return (
        <Thumb>
          <rect x="44" y="10" width="112" height="92" rx="4" fill="#fff" stroke={INK} strokeWidth="1.3" />
          {[30, 52, 74].map((y) => (
            <g key={y}>
              <rect x="58" y={y - 8} width="14" height="14" rx="3" fill="#eaf2ff" stroke={BLUE} strokeWidth="1.2" />
              <path d={`M61 ${y}l3 3 6 -7`} fill="none" stroke={BLUE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d={`M82 ${y - 1}H140`} stroke="#94a3b8" strokeWidth="2.4" strokeLinecap="round" />
            </g>
          ))}
        </Thumb>
      );
  }
}
