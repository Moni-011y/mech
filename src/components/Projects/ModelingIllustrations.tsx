/*
 * Isometric CAD illustrations for the Industrial 3D Modeling chapter.
 * Parts are drawn in plan coordinates, projected with an isometric matrix and "extruded" by stacking
 * layers — the same idea as a CAD Extrude feature — so every model reads as a solid, or as a wireframe
 * when only its profile edges are drawn. Motion is CSS/SMIL and stops under reduced motion (.m3-* in index.css).
 */
import type { ReactNode } from 'react';

const INK = '#1e3a5f';
const ISO = 'matrix(0.866 0.5 -0.866 0.5 0 0)';

type Tone = { top: string; side: string };
const STEEL: Tone = { top: '#e3edf7', side: '#7f9bb9' };
const DARK: Tone = { top: '#b9c9da', side: '#4f6b8c' };
const BLUE: Tone = { top: '#cdeafb', side: '#2f86bd' };
const BRONZE: Tone = { top: '#f6d3a4', side: '#b47a3e' };

/* ── plan-view path builders (centre 0,0) ── */
function circle(r: number, cx = 0, cy = 0) {
  return `M${cx + r} ${cy} A${r} ${r} 0 1 0 ${cx - r} ${cy} A${r} ${r} 0 1 0 ${cx + r} ${cy} Z`;
}
function rrect(w: number, h: number, rad = 0, cx = 0, cy = 0) {
  const x = cx - w / 2, y = cy - h / 2, r = Math.min(rad, w / 2, h / 2);
  return `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;
}
function gear(teeth: number, r: number, depth: number) {
  const step = (Math.PI * 2) / teeth;
  const p = (rad: number, a: number) => `${(rad * Math.cos(a)).toFixed(2)} ${(rad * Math.sin(a)).toFixed(2)}`;
  let d = '';
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    d += `${i === 0 ? 'M' : 'L'}${p(r - depth, a)} L${p(r, a + step * 0.2)} L${p(r, a + step * 0.46)} L${p(r - depth, a + step * 0.66)} `;
  }
  return `${d}Z`;
}

/** one extruded feature: profile `d` lifted to z and extruded by h */
function Extrude({ d, h, z = 0, tone = STEEL, wire = false }: { d: string; h: number; z?: number; tone?: Tone; wire?: boolean }) {
  if (wire) {
    // contour wireframe: bottom + top profile edges with faint intermediate section lines
    const c = Math.max(2, Math.round(h / 6));
    return (
      <g fill="none" stroke="#0e7490" fillRule="evenodd">
        {Array.from({ length: c + 1 }, (_, i) => (
          <path
            key={i}
            d={d}
            transform={`translate(0 ${-(z + (h * i) / c)}) ${ISO}`}
            vectorEffect="non-scaling-stroke"
            strokeWidth={i === 0 || i === c ? 1.1 : 0.6}
            opacity={i === 0 ? 0.65 : i === c ? 1 : 0.35}
          />
        ))}
      </g>
    );
  }
  const n = Math.max(3, Math.round(h / 1.4));
  return (
    <g fillRule="evenodd">
      {Array.from({ length: n }, (_, i) => (
        <path
          key={i}
          d={d}
          transform={`translate(0 ${-(z + (h * i) / n)}) ${ISO}`}
          fill={tone.side}
          stroke={i === 0 ? INK : 'none'}
          strokeWidth={i === 0 ? 1.1 : 0}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      <path d={d} transform={`translate(0 ${-(z + h)}) ${ISO}`} fill={tone.top} stroke={INK} strokeWidth="1.1" vectorEffect="non-scaling-stroke" />
    </g>
  );
}

/* ── parts ── */
function SpurGear({ wire }: { wire?: boolean }) {
  return (
    <g>
      <Extrude d={`${gear(18, 44, 7)} ${circle(13)}`} h={14} tone={BLUE} wire={wire} />
      <Extrude d={`${circle(17)} ${circle(8)}`} h={24} tone={STEEL} wire={wire} />
    </g>
  );
}

function SteppedShaft({ wire }: { wire?: boolean }) {
  return (
    <g>
      <Extrude d={circle(17)} h={22} tone={STEEL} wire={wire} />
      <Extrude d={circle(12.5)} h={46} z={22} tone={STEEL} wire={wire} />
      <Extrude d={circle(9)} h={28} z={68} tone={DARK} wire={wire} />
    </g>
  );
}

function BearingHousing({ wire }: { wire?: boolean }) {
  const holes = [[-32, -32], [32, -32], [-32, 32], [32, 32]].map(([x, y]) => circle(5, x, y)).join(' ');
  return (
    <g>
      <Extrude d={`${rrect(92, 92, 12)} ${holes} ${circle(20)}`} h={11} tone={STEEL} wire={wire} />
      <Extrude d={`${circle(31)} ${circle(20)}`} h={26} z={11} tone={STEEL} wire={wire} />
      <Extrude d={`${circle(20)} ${circle(13)}`} h={22} z={13} tone={BRONZE} wire={wire} />
    </g>
  );
}

function MountingBracket({ wire }: { wire?: boolean }) {
  const slots = `${rrect(22, 9, 4.5, -24, 12)} ${rrect(22, 9, 4.5, 24, 12)}`;
  return (
    <g>
      <Extrude d={`${rrect(96, 62, 6)} ${slots}`} h={9} tone={STEEL} wire={wire} />
      <Extrude d={rrect(96, 10, 2, 0, -26)} h={58} z={9} tone={DARK} wire={wire} />
      <Extrude d={rrect(8, 26, 1, -34, -8)} h={22} z={9} tone={STEEL} wire={wire} />
      <Extrude d={rrect(8, 26, 1, 34, -8)} h={22} z={9} tone={STEEL} wire={wire} />
    </g>
  );
}

function DrillJig({ wire }: { wire?: boolean }) {
  const corner = [[-46, -26], [46, -26], [-46, 26], [46, 26]].map(([x, y]) => circle(4, x, y)).join(' ');
  return (
    <g>
      <Extrude d={`${rrect(112, 70, 6)} ${corner}`} h={10} tone={STEEL} wire={wire} />
      <Extrude d={rrect(14, 14, 2, -44, -24)} h={52} z={10} tone={DARK} wire={wire} />
      <Extrude d={rrect(40, 30, 3, 6, 8)} h={14} z={10} tone={BRONZE} wire={wire} />
      <Extrude d={circle(4.5, -16, 18)} h={18} z={10} tone={DARK} wire={wire} />
      <Extrude d={circle(4.5, 28, 18)} h={18} z={10} tone={DARK} wire={wire} />
      <Extrude d={rrect(32, 40, 3, 44, 2)} h={24} z={10} tone={BLUE} wire={wire} />
      <Extrude d={`${rrect(64, 20, 3, -18, -24)} ${circle(5, -2, -24)}`} h={8} z={62} tone={STEEL} wire={wire} />
      <Extrude d={`${circle(7, -2, -24)} ${circle(4, -2, -24)}`} h={13} z={62} tone={BRONZE} wire={wire} />
    </g>
  );
}

/* ── frames ── */
function Blueprint({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`npd-blueprint relative overflow-hidden rounded-3xl ${className}`}>{children}</div>;
}

/** gear + shaft + housing assembly used by the wireframe → solid reveal */
function GearAssembly({ wire }: { wire?: boolean }) {
  return (
    <g>
      <g transform="translate(-100 30)"><BearingHousing wire={wire} /></g>
      <g transform="translate(4 48)"><SteppedShaft wire={wire} /></g>
      <g transform="translate(108 8)"><SpurGear wire={wire} /></g>
    </g>
  );
}

export function WireframeToSolid() {
  return (
    <Blueprint className="p-4 sm:p-6">
      <svg viewBox="-195 -130 390 220" className="block h-auto w-full" role="img" aria-label="CAD assembly changing from wireframe to solid model">
        <defs>
          <clipPath id="m3-reveal">
            <rect x="-195" y="-130" width="0" height="220">
              <animate attributeName="width" values="0;390;390;0;0" keyTimes="0;0.42;0.6;0.95;1" dur="9s" repeatCount="indefinite" />
            </rect>
          </clipPath>
        </defs>
        <GearAssembly wire />
        <g clipPath="url(#m3-reveal)">
          <GearAssembly />
        </g>
      </svg>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="re-chip">WIREFRAME</span>
        <span aria-hidden className="h-px w-8 bg-[var(--color-accent)]" />
        <span className="re-chip">SOLID MODEL</span>
        <span className="ml-auto text-[clamp(0.95rem,1.1vw,1.05rem)] font-semibold text-slate-600">Gear, shaft & bearing housing</span>
      </div>
    </Blueprint>
  );
}

/** exploded gearbox stack — parts separate and re-assemble along the shaft axis */
export function ExplodedAssembly() {
  const holes = [[-30, -30], [30, -30], [-30, 30], [30, 30]].map(([x, y]) => circle(4.5, x, y)).join(' ');
  const labels: [string, number][] = [['COVER', -128], ['SPUR GEAR', -84], ['BEARING', -40], ['HOUSING', 20]];
  return (
    <Blueprint className="p-4 sm:p-6">
      <svg viewBox="-150 -190 330 280" className="block h-auto w-full" role="img" aria-label="Exploded view of a gearbox sub-assembly">
        {/* shaft (drawn first so bores reveal it) */}
        <line x1="0" y1="-182" x2="0" y2="70" stroke="#0e7490" strokeDasharray="10 4 2 4" strokeWidth="1" />
        <g className="m3-explode" style={{ ['--dy' as string]: '-6px' }}>
          <Extrude d={circle(8)} h={150} z={-8} tone={DARK} />
        </g>
        {/* housing */}
        <g transform="translate(0 30)">
          <Extrude d={`${rrect(86, 86, 10)} ${holes} ${circle(9)}`} h={10} tone={STEEL} />
          <Extrude d={`${circle(29)} ${circle(19)}`} h={22} z={10} tone={STEEL} />
        </g>
        {/* bearing */}
        <g className="m3-explode" style={{ ['--dy' as string]: '-34px' }}>
          <g transform="translate(0 -12)"><Extrude d={`${circle(19)} ${circle(8.5)}`} h={14} tone={BRONZE} /></g>
        </g>
        {/* gear */}
        <g className="m3-explode" style={{ ['--dy' as string]: '-62px' }}>
          <g transform="translate(0 -28)"><Extrude d={`${gear(16, 40, 7)} ${circle(8.5)}`} h={13} tone={BLUE} /></g>
        </g>
        {/* cover */}
        <g className="m3-explode" style={{ ['--dy' as string]: '-92px' }}>
          <g transform="translate(0 -44)"><Extrude d={`${circle(34)} ${circle(8.5)} ${[0, 90, 180, 270].map((a) => circle(3.5, 25 * Math.cos((a * Math.PI) / 180), 25 * Math.sin((a * Math.PI) / 180))).join(' ')}`} h={7} tone={STEEL} /></g>
        </g>
        {labels.map(([t, y], i) => (
          <g key={t}>
            <line x1="62" y1={y + 4} x2="88" y2={y + 4} stroke={INK} strokeWidth=".8" />
            <circle cx="96" cy={y + 4} r="7" fill="#fff" stroke={INK} strokeWidth="1" />
            <text x="96" y={y + 7.2} textAnchor="middle" fontSize="8.5" fontWeight="800" fontFamily="ui-monospace, monospace" fill={INK}>{i + 1}</text>
            <text x="108" y={y + 7.5} fontSize="9" fontWeight="700" fontFamily="ui-monospace, monospace" fill="#0e7490">{t}</text>
          </g>
        ))}
      </svg>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="re-chip">EXPLODED VIEW</span>
        <span className="ml-auto text-[clamp(0.95rem,1.1vw,1.05rem)] font-semibold text-slate-600">Gearbox sub-assembly along the shaft axis</span>
      </div>
    </Blueprint>
  );
}

/** single part in an isometric frame, used by the portfolio gallery */
export function PartPreview({ part, wire }: { part: 'gear' | 'shaft' | 'housing' | 'bracket' | 'jig'; wire: boolean }) {
  const view: Record<typeof part, string> = {
    gear: '-75 -80 150 120',
    shaft: '-70 -125 140 160',
    housing: '-90 -95 180 140',
    bracket: '-90 -105 180 150',
    jig: '-95 -110 190 160',
  };
  const Part = { gear: SpurGear, shaft: SteppedShaft, housing: BearingHousing, bracket: MountingBracket, jig: DrillJig }[part];
  return (
    <svg viewBox={view[part]} className="block h-full w-full" role="img" aria-label={`${part} 3D CAD model${wire ? ' (wireframe)' : ''}`}>
      <g className={wire ? undefined : 'm3-turn'}>
        <Part wire={wire} />
      </g>
    </svg>
  );
}
