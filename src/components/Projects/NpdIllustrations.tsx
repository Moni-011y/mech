/*
 * CAD-style engineering illustrations for the New Product Development chapter.
 * Every drawing is built around the book's NPD example — the 750 kg Electric Load Vehicle —
 * so the visuals follow the same product from concept sketch to series production.
 * Animations are CSS-only (.npd-* classes in index.css) and switch off under reduced motion.
 */

const INK = '#1e3a5f';
const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';

type Variant = 'sketch' | 'envelope' | 'cad' | 'primer' | 'final';

/** gradients shared by every vehicle drawing; `p` keeps ids unique per SVG */
function VehicleDefs({ p }: { p: string }) {
  return (
    <defs>
      <linearGradient id={`${p}-paint`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#e0f2fe" />
        <stop offset=".45" stopColor="#7dd3fc" />
        <stop offset="1" stopColor="#0369a1" />
      </linearGradient>
      <linearGradient id={`${p}-cad`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f8fafc" />
        <stop offset=".55" stopColor="#cfdcea" />
        <stop offset="1" stopColor="#8fa6bf" />
      </linearGradient>
      <linearGradient id={`${p}-steel`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#94a3b8" />
        <stop offset="1" stopColor="#334155" />
      </linearGradient>
      <linearGradient id={`${p}-glass`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f0f9ff" />
        <stop offset="1" stopColor="#93c5fd" />
      </linearGradient>
      <radialGradient id={`${p}-tyre`}>
        <stop offset=".55" stopColor="#475569" />
        <stop offset="1" stopColor="#0f172a" />
      </radialGradient>
      <marker id={`${p}-arrow`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 Z" fill="#0e7490" />
      </marker>
      <marker id={`${p}-load`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto">
        <path d="M0 0 L10 5 L0 10 Z" fill="#dc2626" />
      </marker>
      <pattern id={`${p}-hatch`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="6" stroke="#0891b2" strokeWidth="1.2" opacity=".45" />
      </pattern>
    </defs>
  );
}

/**
 * Side view of the Electric Load Vehicle (front faces left), drawn in a 360-wide frame:
 * hood · cab · cargo bed · chassis · battery · BLDC motor · wheels. `explode` lifts the parts apart.
 */
function VehicleShape({ p, variant, explode = 0 }: { p: string; variant: Variant; explode?: number }) {
  const line = variant === 'sketch' || variant === 'envelope';
  const body =
    variant === 'sketch' ? 'none'
      : variant === 'envelope' ? 'rgba(8,145,178,.10)'
        : variant === 'primer' ? '#d5dce5'
          : variant === 'cad' ? `url(#${p}-cad)`
            : `url(#${p}-paint)`;
  const stroke = variant === 'sketch' ? '#475569' : variant === 'envelope' ? '#0e7490' : INK;
  const common = {
    stroke,
    strokeWidth: variant === 'sketch' ? 1.6 : 1.5,
    strokeDasharray: variant === 'envelope' ? '6 4' : undefined,
    strokeLinejoin: 'round' as const,
  };
  const e = explode;
  return (
    <g>
      {/* chassis rail */}
      <rect x="30" y="150" width="300" height="10" rx="2" fill={line ? 'none' : `url(#${p}-steel)`} {...common} />
      {/* battery pack + BLDC motor */}
      <g transform={`translate(0 ${e * 24})`}>
        <rect x="112" y="161" width="66" height="11" rx="2" fill={line ? 'none' : '#334155'} {...common} />
        <rect x="214" y="161" width="30" height="14" rx="3" fill={line ? 'none' : '#0f766e'} {...common} />
      </g>
      {/* hood */}
      <path transform={`translate(${-e * 8} ${-e * 26})`} d="M34 150 L34 122 Q36 112 48 110 L92 106 L92 150 Z" fill={body} {...common} />
      {/* cab */}
      <g transform={`translate(0 ${-e * 10})`}>
        <path d="M92 150 L92 106 L106 64 Q108 58 116 58 L150 58 Q156 58 156 64 L156 150 Z" fill={body} {...common} />
        <path d="M100 102 L112 70 L148 70 L148 102 Z" fill={line ? 'none' : `url(#${p}-glass)`} {...common} strokeWidth={1.2} />
        <line x1="132" y1="112" x2="146" y2="112" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
      </g>
      {/* cargo bed */}
      <g transform={`translate(${e * 6} ${-e * 34})`}>
        <rect x="158" y="104" width="168" height="6" rx="1.5" fill={body} {...common} />
        <rect x="160" y="110" width="164" height="40" fill={body} {...common} />
        {[201, 242, 283].map((x) => (
          <line key={x} x1={x} y1="112" x2={x} y2="148" stroke={stroke} strokeWidth="1" opacity=".5" strokeDasharray={common.strokeDasharray} />
        ))}
      </g>
      {/* wheels */}
      {[78, 276].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="166" r="20" fill={line ? 'none' : `url(#${p}-tyre)`} {...common} />
          <circle cx={cx} cy="166" r="8" fill={line ? 'none' : '#cbd5e1'} {...common} strokeWidth={1.2} />
        </g>
      ))}
    </g>
  );
}

function Tag({ x, y, children, anchor = 'start', size = 9, color = INK, weight = 700 }: {
  x: number; y: number; children: string; anchor?: 'start' | 'middle' | 'end'; size?: number; color?: string; weight?: number;
}) {
  return (
    <text x={x} y={y} textAnchor={anchor} fontSize={size} fontFamily={MONO} fontWeight={weight} fill={color}>
      {children}
    </text>
  );
}

/* ───────────── Idea → CAD → Product strip (intro visual) ───────────── */

const JOURNEY: { variant: Variant; label: string; caption: string }[] = [
  { variant: 'sketch', label: 'IDEA', caption: 'Concept sketch' },
  { variant: 'cad', label: 'CAD', caption: '3D CAD model' },
  { variant: 'final', label: 'PRODUCT', caption: 'Commercial product' },
];

export function IdeaToProductStrip() {
  return (
    <div className="npd-blueprint relative overflow-hidden rounded-[28px] p-4 sm:p-6">
      <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[1fr_auto_1fr_auto_1fr]">
        {JOURNEY.map((j, i) => (
          <div key={j.label} className="contents">
            <figure className="npd-figure rounded-2xl p-3 sm:p-4">
              <svg viewBox="20 40 320 156" className="block h-auto w-full" role="img" aria-label={`${j.caption} of the Electric Load Vehicle`}>
                <VehicleDefs p={`journey${i}`} />
                <line x1="20" y1="186" x2="340" y2="186" stroke="#94a3b8" strokeDasharray="3 5" />
                {j.variant === 'sketch' && (
                  <g opacity=".35" transform="translate(1.6 -1.2)">
                    <VehicleShape p={`journey${i}`} variant="sketch" />
                  </g>
                )}
                <g className={j.variant === 'sketch' ? 'npd-draw' : undefined}>
                  <VehicleShape p={`journey${i}`} variant={j.variant} />
                </g>
              </svg>
              <figcaption className="mt-2 flex items-center justify-between gap-2">
                <span className="re-chip">{`0${i + 1} · ${j.label}`}</span>
                <span className="text-[clamp(0.95rem,1.1vw,1.05rem)] font-bold text-[#0b2545]">{j.caption}</span>
              </figcaption>
            </figure>
            {i < JOURNEY.length - 1 && (
              <div aria-hidden className="flex justify-center">
                <svg viewBox="0 0 40 24" className="h-6 w-10 rotate-90 sm:rotate-0">
                  <line x1="2" y1="12" x2="30" y2="12" stroke="var(--color-accent)" strokeWidth="2.5" className="npd-flow-dash" />
                  <path d="M28 5 L38 12 L28 19 Z" fill="var(--color-accent)" />
                </svg>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ───────────── Per-stage illustrations ───────────── */

function IdeaScene({ p }: { p: string }) {
  return (
    <g>
      <line x1="14" y1="186" x2="346" y2="186" stroke="#94a3b8" strokeDasharray="2 5" />
      {[78, 276].map((x) => (
        <line key={x} x1={x} y1="128" x2={x} y2="200" stroke="#94a3b8" strokeDasharray="4 4" strokeWidth=".8" />
      ))}
      <line x1="20" y1="104" x2="340" y2="104" stroke="#94a3b8" strokeDasharray="4 4" strokeWidth=".8" />
      <g opacity=".35" transform="translate(1.6 -1.2)">
        <VehicleShape p={p} variant="sketch" />
      </g>
      <g className="npd-draw">
        <VehicleShape p={p} variant="sketch" />
      </g>
      {/* idea bulb */}
      <g transform="translate(318 34)">
        <g className="npd-glow">
          <circle r="13" fill="#fef9c3" stroke="#ca8a04" strokeWidth="1.5" />
          <path d="M-4 3 L0 -4 L4 3" fill="none" stroke="#ca8a04" strokeWidth="1.3" />
        </g>
        <rect x="-5" y="13" width="10" height="6" rx="1.5" fill="#94a3b8" stroke={INK} strokeWidth="1" />
        {[0, 60, 120, 240, 300].map((a) => (
          <line key={a} x1="0" y1="-18" x2="0" y2="-23" stroke="#ca8a04" strokeWidth="1.5" strokeLinecap="round" transform={`rotate(${a})`} />
        ))}
      </g>
      {/* designer notes (target specifications from the Idea stage) */}
      <g fontStyle="italic">
        <Tag x={196} y={40} size={10} color="#475569" weight={600}>750 kg payload</Tag>
        <path d="M232 44 Q240 70 242 98" fill="none" stroke="#475569" strokeWidth=".9" strokeDasharray="3 3" />
        <Tag x={18} y={86} size={10} color="#475569" weight={600}>foldable hood</Tag>
        <path d="M44 90 Q50 100 58 108" fill="none" stroke="#475569" strokeWidth=".9" strokeDasharray="3 3" />
        <Tag x={196} y={212} size={10} color="#475569" weight={600}>electric drive</Tag>
        <path d="M228 202 Q230 188 229 178" fill="none" stroke="#475569" strokeWidth=".9" strokeDasharray="3 3" />
      </g>
    </g>
  );
}

function FeasibilityScene({ p }: { p: string }) {
  const checks: [string, boolean][] = [['TECHNICAL', true], ['COMMERCIAL', true], ['MANUFACTURING', true], ['REGULATORY', false]];
  return (
    <g>
      <line x1="14" y1="186" x2="346" y2="186" stroke="#94a3b8" />
      <VehicleShape p={p} variant="envelope" />
      {/* payload envelope */}
      <rect x="164" y="72" width="156" height="32" fill={`url(#${p}-hatch)`} stroke="#0e7490" strokeDasharray="5 3" rx="3" />
      <Tag x={242} y={92} anchor="middle" size={10} color="#0e7490">750 kg PAYLOAD</Tag>
      {/* dimensions */}
      <line x1="30" y1="204" x2="330" y2="204" stroke="#0e7490" strokeWidth="1.2" markerStart={`url(#${p}-arrow)`} markerEnd={`url(#${p}-arrow)`} />
      <Tag x={180} y={220} anchor="middle" size={9} color="#0e7490">OVERALL LENGTH</Tag>
      <line x1="342" y1="58" x2="342" y2="186" stroke="#0e7490" strokeWidth="1.2" markerStart={`url(#${p}-arrow)`} markerEnd={`url(#${p}-arrow)`} />
      {/* feasibility checklist */}
      {checks.map(([label, go], i) => (
        <g key={label} transform={`translate(14 ${14 + i * 12})`}>
          <rect width="9" height="9" rx="2" fill={go ? '#10b981' : '#f59e0b'} />
          <Tag x={13} y={8} size={8.5} color={INK}>{`${label} · ${go ? 'GO' : 'REVIEW'}`}</Tag>
        </g>
      ))}
    </g>
  );
}

function DesignScene({ p }: { p: string }) {
  const balloons: [number, number, number, number, string][] = [
    [30, 58, 50, 90, 'HOOD'],
    [346, 186, 326, 158, 'CHASSIS'],
    [258, 214, 236, 198, 'MOTOR MOUNT'],
    [338, 40, 318, 72, 'BODY'],
  ];
  return (
    <g>
      <line x1="14" y1="196" x2="346" y2="196" stroke="#cbd5e1" />
      {/* explosion guide lines */}
      {[[56, 84, 56, 112], [242, 70, 242, 104], [229, 175, 229, 189], [145, 172, 145, 185]].map(([x1, y1, x2, y2]) => (
        <line key={`${x1}-${y1}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0891b2" strokeDasharray="3 3" strokeWidth="1" />
      ))}
      <g className="npd-float">
        <VehicleShape p={p} variant="cad" explode={1} />
      </g>
      {balloons.map(([bx, by, tx, ty, label], i) => (
        <g key={label}>
          <line x1={bx} y1={by} x2={tx} y2={ty} stroke={INK} strokeWidth=".9" />
          <circle cx={bx} cy={by} r="8" fill="#fff" stroke={INK} strokeWidth="1.2" />
          <Tag x={bx} y={by + 3.2} anchor="middle" size={9}>{String(i + 1)}</Tag>
          <Tag x={bx > 300 ? bx - 12 : bx + 12} y={by + 3.2} anchor={bx > 300 ? 'end' : 'start'} size={8.5} color="#0e7490">{label}</Tag>
        </g>
      ))}
    </g>
  );
}

function AnalysisScene({ p }: { p: string }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${p}-fea`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2563eb" />
          <stop offset=".3" stopColor="#22c55e" />
          <stop offset=".52" stopColor="#eab308" />
          <stop offset=".7" stopColor="#ef4444" />
          <stop offset=".86" stopColor="#f59e0b" />
          <stop offset="1" stopColor="#2563eb" />
        </linearGradient>
        <linearGradient id={`${p}-legend`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2563eb" />
          <stop offset=".35" stopColor="#22c55e" />
          <stop offset=".65" stopColor="#eab308" />
          <stop offset="1" stopColor="#ef4444" />
        </linearGradient>
      </defs>
      <g opacity=".3">
        <VehicleShape p={p} variant="envelope" />
      </g>
      {/* chassis + bed floor beam with stress contour */}
      <rect x="30" y="144" width="300" height="16" rx="2" fill={`url(#${p}-fea)`} stroke={INK} strokeWidth="1.4" />
      <rect x="160" y="126" width="164" height="9" rx="1.5" fill={`url(#${p}-fea)`} stroke={INK} strokeWidth="1.2" />
      {[176, 216, 256, 296].map((x) => (
        <rect key={x} x={x} y="135" width="5" height="9" fill="#ef4444" stroke={INK} strokeWidth=".8" />
      ))}
      {/* FE mesh */}
      {Array.from({ length: 29 }, (_, i) => 40 + i * 10).map((x) => (
        <line key={x} x1={x} y1="144" x2={x} y2="160" stroke="#fff" strokeWidth=".6" opacity=".55" />
      ))}
      <line x1="30" y1="152" x2="330" y2="152" stroke="#fff" strokeWidth=".6" opacity=".55" />
      {/* hot spot */}
      <circle cx="244" cy="152" r="7" fill="none" stroke="#dc2626" strokeWidth="1.6" className="npd-pulse" />
      {/* payload load arrows */}
      {[184, 214, 244, 274, 304].map((x) => (
        <line key={x} x1={x} y1="72" x2={x} y2="118" stroke="#dc2626" strokeWidth="1.6" markerEnd={`url(#${p}-load)`} />
      ))}
      <Tag x={244} y={64} anchor="middle" size={10} color="#dc2626">750 kg</Tag>
      {/* supports */}
      {[78, 276].map((x) => (
        <path key={x} d={`M${x} 186 l-9 12 h18 Z`} fill="#e2e8f0" stroke={INK} strokeWidth="1" />
      ))}
      {/* legend */}
      <rect x="22" y="208" width="150" height="8" rx="2" fill={`url(#${p}-legend)`} stroke={INK} strokeWidth=".8" />
      <Tag x={22} y={204} size={8}>0 MPa</Tag>
      <Tag x={172} y={204} anchor="end" size={8} color="#dc2626">187 MPa MAX</Tag>
      <Tag x={338} y={214} anchor="end" size={9} color="#059669">FoS ≥ 2.5 ✓</Tag>
    </g>
  );
}

function PrototypeScene({ p }: { p: string }) {
  return (
    <g>
      <line x1="10" y1="196" x2="350" y2="196" stroke="#94a3b8" />
      {/* jig stands */}
      {[40, 120, 200].map((x) => (
        <path key={x} d={`M${x} 196 L${x + 6} 160 L${x + 14} 160 L${x + 20} 196`} fill="#e2e8f0" stroke={INK} strokeWidth="1.1" />
      ))}
      <g transform="translate(-4 34) scale(.78)">
        <VehicleShape p={p} variant="primer" />
      </g>
      {/* MIG weld sparks at chassis joint */}
      <g transform="translate(120 151)" className="npd-spark">
        {[-60, -30, 0, 30, 60, 200, 240].map((a) => (
          <line key={a} x1="0" y1="0" x2="0" y2="-10" stroke="#f97316" strokeWidth="1.4" strokeLinecap="round" transform={`rotate(${a})`} />
        ))}
        <circle r="2.5" fill="#fde047" />
      </g>
      {/* 3D printer — SLA/SLS rapid prototype bracket */}
      <g transform="translate(258 36)">
        <rect width="90" height="128" rx="6" fill="#fff" stroke={INK} strokeWidth="1.4" />
        <rect x="8" y="112" width="74" height="8" rx="1" fill="#cbd5e1" stroke={INK} strokeWidth="1" />
        <line x1="8" y1="24" x2="82" y2="24" stroke={INK} strokeWidth="2" />
        <g className="npd-nozzle">
          <rect x="18" y="18" width="16" height="12" rx="2" fill="#0891b2" stroke={INK} strokeWidth="1" />
          <path d="M23 30 L26 38 L29 30 Z" fill={INK} />
          <line x1="26" y1="38" x2="26" y2="62" stroke="#22d3ee" strokeWidth="1" strokeDasharray="2 2" />
        </g>
        {Array.from({ length: 9 }, (_, i) => i).map((i) => (
          <rect key={i} x={24 + (i > 5 ? 10 : 0)} y={108 - i * 5} width={i > 5 ? 22 : 42} height="4.4" rx="1" fill={i % 2 ? '#a5f3fc' : '#67e8f9'} stroke="#0e7490" strokeWidth=".5" />
        ))}
        <Tag x={45} y={14} anchor="middle" size={8}>SLA / SLS</Tag>
      </g>
      <Tag x={20} y={30} size={9} color="#0e7490">UNIT 01 · BENCH TEST BUILD</Tag>
    </g>
  );
}

function ProductionScene({ p }: { p: string }) {
  return (
    <g>
      <defs>
        <clipPath id={`${p}-clip`}>
          <rect x="6" y="20" width="348" height="200" />
        </clipPath>
      </defs>
      {/* overhead gantry */}
      <rect x="10" y="30" width="340" height="8" rx="2" fill="#cbd5e1" stroke={INK} strokeWidth="1" />
      {[30, 330].map((x) => <rect key={x} x={x - 4} y="38" width="8" height="132" fill="#e2e8f0" stroke={INK} strokeWidth="1" />)}
      <Tag x={180} y={54} anchor="middle" size={9} color="#0e7490">FINAL ASSEMBLY LINE</Tag>
      {/* QC gate */}
      <g transform="translate(296 92)">
        <rect width="24" height="16" rx="3" fill="#ecfdf5" stroke="#059669" strokeWidth="1.2" />
        <Tag x={12} y={11} anchor="middle" size={8} color="#059669">QC ✓</Tag>
      </g>
      {/* moving vehicles */}
      <g clipPath={`url(#${p}-clip)`}>
        <g className="npd-conveyor">
          {[-120, 0, 120, 240].map((x) => (
            <g key={x} transform={`translate(${x + 2} 110) scale(.32)`}>
              <VehicleShape p={p} variant="final" />
            </g>
          ))}
        </g>
      </g>
      {/* conveyor */}
      <rect x="10" y="170" width="340" height="12" rx="6" fill="#334155" stroke={INK} strokeWidth="1" />
      {Array.from({ length: 14 }, (_, i) => 22 + i * 24).map((x) => (
        <circle key={x} cx={x} cy="176" r="3.2" fill="#94a3b8" />
      ))}
      <Tag x={20} y={204} size={9}>CYCLE 4.5 hr/unit</Tag>
      <Tag x={340} y={204} anchor="end" size={9}>BATCH 20 units/month</Tag>
    </g>
  );
}

const STAGE_SCENES = [IdeaScene, FeasibilityScene, DesignScene, AnalysisScene, PrototypeScene, ProductionScene];
const STAGE_CAPTIONS = [
  'Concept sketch with target specifications',
  'Layout envelope & feasibility checks',
  'Exploded 3D CAD assembly',
  'FEA stress contour under 750 kg payload',
  'Prototype fabrication & rapid prototyping',
  'Series production on the assembly line',
];

export function NpdStageIllustration({ stage }: { stage: number }) {
  const Scene = STAGE_SCENES[stage] ?? IdeaScene;
  const p = `npd-stage-${stage}`;
  return (
    <figure className="npd-blueprint relative overflow-hidden rounded-3xl p-3 sm:p-4">
      <svg key={stage} viewBox="0 0 360 228" className="block h-auto w-full" role="img" aria-label={STAGE_CAPTIONS[stage]}>
        <VehicleDefs p={p} />
        <Scene p={p} />
      </svg>
      <figcaption className="mt-2 flex items-center gap-2 px-1 text-[clamp(0.95rem,1.1vw,1.05rem)] font-semibold text-slate-600">
        <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--color-accent)]" />
        {STAGE_CAPTIONS[stage]}
      </figcaption>
    </figure>
  );
}

/* ───────────── General-arrangement drawing for the book example ───────────── */

export function LoadVehicleGaDrawing() {
  const p = 'npd-ga';
  const callouts: [number, number, number, number, string, 'start' | 'end'][] = [
    [234, 110, 126, 74, 'CAB', 'end'],
    [170, 158, 126, 150, 'HOOD', 'end'],
    [255, 202, 126, 236, 'BATTERY PACK', 'end'],
    [360, 152, 454, 92, 'CARGO BED · 750 kg', 'start'],
    [330, 186, 454, 176, 'CHASSIS FRAME', 'start'],
    [339, 199, 454, 220, 'BLDC HUB MOTOR', 'start'],
  ];
  return (
    <figure className="npd-blueprint relative overflow-hidden rounded-3xl p-3 sm:p-5">
      <svg viewBox="0 0 612 300" className="block h-auto w-full" role="img" aria-label="General arrangement drawing of the Electric Load Vehicle">
        <VehicleDefs p={p} />
        {/* drawing border */}
        <rect x="6" y="6" width="600" height="288" rx="6" fill="none" stroke="#9fb8d4" strokeWidth="1" />
        <line x1="126" y1="216" x2="460" y2="216" stroke="#94a3b8" strokeDasharray="3 5" />
        <g transform="translate(110 30)">
          <VehicleShape p={p} variant="cad" />
        </g>
        {callouts.map(([x, y, tx, ty, label, anchor]) => (
          <g key={label}>
            <circle cx={x} cy={y} r="2.6" fill={INK} />
            <polyline points={`${x},${y} ${tx + (anchor === 'end' ? 6 : -6)},${ty} ${tx},${ty}`} fill="none" stroke={INK} strokeWidth=".9" />
            <Tag x={anchor === 'end' ? tx - 4 : tx + 4} y={ty + 4} anchor={anchor} size={13}>{label}</Tag>
          </g>
        ))}
        {/* title block */}
        <g transform="translate(436 250)">
          <rect width="164" height="38" fill="#fff" stroke={INK} strokeWidth="1" />
          <line x1="0" y1="20" x2="164" y2="20" stroke={INK} strokeWidth=".8" />
          <Tag x={8} y={14} size={10}>ELECTRIC LOAD VEHICLE</Tag>
          <Tag x={8} y={32} size={8.5} color="#0e7490">NPD · CH.05 · GA SIDE VIEW</Tag>
        </g>
      </svg>
    </figure>
  );
}
