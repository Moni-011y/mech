import { lazy, Suspense, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Boxes, Cog, Cpu, Factory, Layers, Maximize2, Minimize2, MousePointerClick, Package } from 'lucide-react';
import SmViewport from '../../SheetMetal/SmViewport';

const ProductFilm = lazy(() => import('./ProductFilm'));
const ProductTurntable = lazy(() => import('./ProductTurntables'));
const PumpAssembly3D = lazy(() => import('./PumpAssembly3D'));

const ink = '#0b2545';
const blue = '#2563eb';
const cyan = '#06b6d4';

/* ═════════════════ 1 · Hero ═════════════════ */

/** Lesson hero: title, the one definition, and a cinematic 3D film of a product assembled from its parts. */
export function ProductHero({ id, title }: { id: string; title: string }) {
  return (
    <section className="plm-hero plm-hero--film">
      <div className="min-w-0 space-y-3.5">
        <h1 className="plm-title">
          <span className="plm-title-num">{id}</span>
          {title}
        </h1>
        <p className="plm-hero-def">
          A product is any physical item or service developed to <b>satisfy a particular customer requirement</b> or <b>solve a specific problem</b>.
        </p>
        <div>
          <div className="mb-1.5 font-mono text-[11px] font-extrabold uppercase tracking-[0.12em] text-slate-500">Manufactured using</div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { t: 'Materials', i: Layers },
              { t: 'Components', i: Boxes },
              { t: 'Machines', i: Factory },
              { t: 'Technologies', i: Cpu },
            ].map(({ t, i: I }, k) => (
              <motion.span key={t} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + k * 0.08 }} className="plm-pill">
                <I size={14} /> {t}
              </motion.span>
            ))}
          </div>
        </div>
      </div>
      <figure className="plm-hero-art plm-hero-film" aria-label="A centrifugal water pump assembled from its components, then running">
        <Suspense fallback={<div className="grid h-full place-items-center rounded-[10px] bg-[#05080f] font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-slate-400">Loading 3D product…</div>}>
          <ProductFilm />
        </Suspense>
        <figcaption>Components → one product</figcaption>
      </figure>
    </section>
  );
}

/* ═════════════════ 2 · Product showcase ═════════════════ */

const SHOWCASE = [
  { name: 'Automobile', text: 'Thousands of mechanical, electrical, and electronic components working together.', tag: 'Complex product', kind: 'car' as const, art: <CarArt /> },
  { name: 'Water Pump', text: 'An assembly consisting of an impeller, shaft, casing, and bearings.', tag: 'Mechanical assembly', kind: 'pump' as const, art: <PumpArt /> },
  { name: 'Smartphone', text: 'Combines electronic, mechanical, and software components.', tag: 'Electronic product', kind: 'phone' as const, art: <PhoneArt /> },
  { name: 'CNC Machine', text: 'An integrated system containing mechanical, electrical, and control components.', tag: 'Industrial machine', kind: 'cnc' as const, art: <CncArt /> },
];

export function ProductShowcase() {
  return (
    <section className="space-y-3">
      <SectionHead n="01" title="Products around us" sub="Hover or tap a product to bring it to life." />
      <div className="grid gap-3.5 @lg:grid-cols-2 @3xl:grid-cols-4">
        {SHOWCASE.map((p, i) => (
          <ShowcaseCard key={p.name} p={p} i={i} />
        ))}
      </div>
    </section>
  );
}

function ShowcaseCard({ p, i }: { p: (typeof SHOWCASE)[number]; i: number }) {
  const [hover, setHover] = useState(false);
  const [pinned, setPinned] = useState(false);
  return (
          <motion.article
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ delay: i * 0.08, duration: 0.4 }}
            className="plm-prod plm-prod--3d group"
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
            onClick={() => setPinned((v) => !v)}
          >
            <div className="plm-prod-art">
              <Suspense fallback={p.art}>
                <ProductTurntable kind={p.kind} active={hover || pinned} />
              </Suspense>
            </div>
            <div className="p-3.5 pt-3">
              <div className="font-mono text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-cyan-700">{p.tag}</div>
              <h3 className="mt-0.5 text-[16px] font-black text-[#0b2545]">{p.name}</h3>
              <p className="mt-1 text-[13.5px] leading-snug text-slate-600">{p.text}</p>
            </div>
          </motion.article>
  );
}

function ArtDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-b`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#dbeafe" />
        <stop offset="1" stopColor="#93c5fd" />
      </linearGradient>
      <linearGradient id={`${id}-s`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#f8fafc" />
        <stop offset="1" stopColor="#cbd5e1" />
      </linearGradient>
    </defs>
  );
}

function CarArt() {
  return (
    <svg viewBox="0 0 200 120" className="h-full w-full">
      <ArtDefs id="car" />
      <ellipse cx={100} cy={96} rx={80} ry={5} fill="#0b254514" />
      <g className="plm-art-move">
        <path d="M22 82 L28 62 Q32 52 46 50 L70 47 L88 30 Q95 24 108 24 L134 25 Q146 26 153 36 L166 52 Q180 55 180 68 L180 82 Z" fill="url(#car-b)" stroke={ink} strokeWidth={2} strokeLinejoin="round" />
        <path d="M78 47 L94 33 L116 33 L116 47 Z M122 47 L122 33 L134 33 Q142 34 147 41 L151 47 Z" fill="#f0f9ff" stroke={blue} strokeWidth={1.5} />
        <rect x={168} y={60} width={10} height={6} rx={2} fill="#fde68a" stroke={ink} strokeWidth={1} />
        <line x1={100} y1={52} x2={100} y2={78} stroke="#60a5fa" strokeWidth={1.2} />
        <line x1={108} y1={56} x2={116} y2={56} stroke={ink} strokeWidth={1.5} strokeLinecap="round" />
      </g>
      {[56, 150].map((x) => (
        <g key={x}>
          <circle cx={x} cy={83} r={14} fill={ink} />
          <g className="plm-art-spin" style={{ transformOrigin: `${x}px 83px` }}>
            <circle cx={x} cy={83} r={7} fill="url(#car-s)" />
            {[0, 72, 144, 216, 288].map((a) => (
              <line key={a} x1={x} y1={83} x2={x} y2={77} stroke={ink} strokeWidth={1.4} transform={`rotate(${a} ${x} 83)`} />
            ))}
          </g>
        </g>
      ))}
    </svg>
  );
}

function PumpArt() {
  return (
    <svg viewBox="0 0 200 120" className="h-full w-full">
      <ArtDefs id="pmp" />
      <rect x={16} y={88} width={170} height={9} rx={2} fill="url(#pmp-s)" stroke="#94a3b8" />
      <rect x={20} y={46} width={66} height={40} rx={7} fill="url(#pmp-b)" stroke={ink} strokeWidth={2} />
      {[30, 40, 50, 60, 70, 78].map((x) => (
        <line key={x} x1={x} y1={50} x2={x} y2={82} stroke="#eff6ff" strokeWidth={2} />
      ))}
      <rect x={86} y={60} width={22} height={11} fill="url(#pmp-s)" stroke={ink} strokeWidth={1.5} />
      <circle cx={136} cy={62} r={26} fill="url(#pmp-b)" stroke={ink} strokeWidth={2} />
      <rect x={128} y={20} width={18} height={20} rx={2} fill="url(#pmp-b)" stroke={ink} strokeWidth={2} />
      <rect x={162} y={54} width={22} height={16} rx={2} fill="url(#pmp-b)" stroke={ink} strokeWidth={2} />
      <circle cx={136} cy={62} r={17} fill="#f0f9ff" stroke={blue} strokeWidth={1} />
      <g className="plm-art-spin" style={{ transformOrigin: '136px 62px' }}>
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <path key={a} d="M136 62 Q145 56 143 47" transform={`rotate(${a} 136 62)`} fill="none" stroke={blue} strokeWidth={2.6} strokeLinecap="round" />
        ))}
        <circle cx={136} cy={62} r={4} fill={ink} />
      </g>
      <g className="plm-art-flow">
        <path d="M137 18 V6" stroke={cyan} strokeWidth={3} strokeLinecap="round" strokeDasharray="3 5" />
      </g>
    </svg>
  );
}

function PhoneArt() {
  return (
    <svg viewBox="0 0 200 120" className="h-full w-full">
      <ArtDefs id="ph" />
      <ellipse cx={100} cy={108} rx={36} ry={4} fill="#0b254514" />
      <g className="plm-art-move">
        <rect x={72} y={8} width={56} height={98} rx={11} fill={ink} />
        <rect x={76} y={14} width={48} height={86} rx={7} fill="url(#ph-b)" />
        <rect x={92} y={16} width={16} height={4} rx={2} fill={ink} />
        {[0, 1, 2].map((r) =>
          [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={81 + c * 14} y={30 + r * 16} width={10} height={10} rx={3} fill={['#2563eb', '#06b6d4', '#60a5fa'][(r + c) % 3]} opacity={0.85} />),
        )}
        <rect x={81} y={82} width={38} height={8} rx={4} fill="#eff6ff" />
      </g>
      <g stroke="#93c5fd" strokeWidth={1.2} fill="none" className="plm-art-flow">
        <path d="M140 30 q8 8 0 16" />
        <path d="M146 24 q14 14 0 28" />
      </g>
    </svg>
  );
}

function CncArt() {
  return (
    <svg viewBox="0 0 200 120" className="h-full w-full">
      <ArtDefs id="cnc" />
      <rect x={24} y={88} width={152} height={14} rx={3} fill="url(#cnc-s)" stroke={ink} strokeWidth={1.8} />
      <rect x={130} y={14} width={34} height={76} rx={4} fill="url(#cnc-b)" stroke={ink} strokeWidth={1.8} />
      <rect x={62} y={18} width={74} height={16} rx={3} fill="url(#cnc-b)" stroke={ink} strokeWidth={1.8} />
      <g className="plm-art-move-y">
        <rect x={74} y={34} width={20} height={26} rx={3} fill="url(#cnc-s)" stroke={ink} strokeWidth={1.6} />
        <rect x={81} y={60} width={6} height={14} fill="#64748b" />
        <path d="M81 74 L84 80 L87 74 Z" fill={ink} />
      </g>
      <g className="plm-art-move-x">
        <rect x={42} y={80} width={92} height={8} rx={2} fill="#bfdbfe" stroke={ink} strokeWidth={1.5} />
        <rect x={68} y={72} width={34} height={8} rx={1} fill="#e2e8f0" stroke={ink} strokeWidth={1.2} />
      </g>
      <rect x={168} y={34} width={22} height={30} rx={3} fill={ink} />
      <rect x={171} y={38} width={16} height={10} rx={1.5} fill={cyan} opacity={0.8} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={174 + i * 5} cy={56} r={1.6} fill="#93c5fd" />
      ))}
    </svg>
  );
}

/* ═════════════════ 3 · Simple vs complex (3D) ═════════════════ */

type Mode = 'simple' | 'complex';
type PumpPart = 'Casing' | 'Impeller' | 'Shaft' | 'Bearings';
const PUMP_PARTS: { n: PumpPart; note: string }[] = [
  { n: 'Casing', note: 'Volute casing and suction cover: they hold the water and guide it to the outlet.' },
  { n: 'Impeller', note: 'Bronze, six curved vanes: it spins and throws the water outwards.' },
  { n: 'Shaft', note: 'The same single component as the simple product, now one part of the assembly.' },
  { n: 'Bearings', note: 'Two ball bearings: they hold the shaft so it can spin smoothly.' },
];
export function SimpleVsComplex() {
  const [mode, setMode] = useState<Mode>('complex');
  const [exploded, setExploded] = useState(true);
  const [sel, setSel] = useState<PumpPart | null>(null);
  const simple = mode === 'simple';
  return (
    <section className="space-y-3">
      <SectionHead n="02" title="Simple or complex?" sub="A product can be a single component or an assembly of many. Switch between them and click the parts." />
      <div className="plm-fig plm-fig-lg">
        <div className="plm-fig-head">
          <div className="plm-seg" role="tablist" aria-label="Product type">
            {(
              [
                ['simple', 'Simple', 'Shaft'],
                ['complex', 'Complex', 'Water pump'],
              ] as const
            ).map(([m, a, b]) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                className={mode === m ? 'is-on' : ''}
                onClick={() => {
                  setMode(m);
                  setSel(m === 'simple' ? 'Shaft' : null);
                }}
              >
                {m === 'simple' ? <Package size={14} /> : <Cog size={14} />} {a} · {b}
              </button>
            ))}
          </div>
          {!simple && (
            <button type="button" className="sm-chip !py-1" onClick={() => setExploded((v) => !v)}>
              {exploded ? <Minimize2 size={13} /> : <Maximize2 size={13} />} {exploded ? 'Assemble' : 'Explode'}
            </button>
          )}
        </div>
        <div className="grid @2xl:grid-cols-[minmax(0,1fr)_250px]">
          <div className="relative border-b border-[#e3edf9] @2xl:border-b-0 @2xl:border-r">
            <SmViewport camera={simple ? [0.75, 0.35, 1.75] : exploded ? [2.6, 1.05, 3.6] : [2.0, 0.75, 2.7]} target={simple ? [0.2, -0.1, 0] : exploded ? [0.15, -0.25, 0] : [0.05, -0.35, 0]} className="h-[15.5rem] @lg:h-[18rem]" shadowY={-0.95} hint={false}>
              <PumpAssembly3D simple={simple} exploded={!simple && exploded} sel={simple ? 'Shaft' : sel} onPick={(p) => !simple && setSel((s) => (s === p ? null : p))} />
            </SmViewport>
            <div className="pointer-events-none absolute bottom-2 left-3 flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-500">
              <MousePointerClick size={13} /> Drag to rotate{!simple && ' · click a part'}
            </div>
          </div>
          <div className="p-3.5">
            <AnimatePresence mode="wait">
              {simple ? (
                <motion.div key="s" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} className="space-y-3">
                  <Count n="1" label="component" />
                  <div>
                    <div className="text-[15px] font-black text-[#0b2545]">Shaft</div>
                    <p className="text-[13.5px] leading-snug text-slate-600">A simple product — a single component with nothing to assemble.</p>
                  </div>
                  <button type="button" className="plm-link-btn" onClick={() => setMode('complex')}>
                    See it inside a water pump →
                  </button>
                </motion.div>
              ) : (
                <motion.div key="c" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} className="space-y-3">
                  <Count n="4" label="main components" />
                  <ul className="space-y-1.5">
                    {PUMP_PARTS.map((p) => (
                      <li key={p.n}>
                        <button type="button" className={`plm-part ${sel === p.n ? 'is-on' : ''}`} onClick={() => setSel((s) => (s === p.n ? null : p.n))}>
                          <span className="plm-part-dot" />
                          <span className="min-w-0">
                            <span className="block text-[13.5px] font-extrabold text-[#0b2545]">{p.n}</span>
                            {sel === p.n && <span className="block text-[12.5px] leading-snug text-slate-600">{p.note}</span>}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

function Count({ n, label }: { n: string; label: string }) {
  return (
    <div className="flex items-baseline gap-2">
      <motion.span key={n} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-[34px] font-black leading-none text-blue-600">
        {n}
      </motion.span>
      <span className="font-mono text-[11.5px] font-extrabold uppercase tracking-[0.1em] text-slate-500">{label}</span>
    </div>
  );
}


/* ═════════════════ shared ═════════════════ */

export function SectionHead({ n, title, sub }: { n: string; title: string; sub: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="plm-sec-num">{n}</span>
      <div>
        <h2 className="text-[18px] font-black leading-tight text-[#0b2545]">{title}</h2>
        <p className="text-[13.5px] text-slate-500">{sub}</p>
      </div>
    </div>
  );
}
