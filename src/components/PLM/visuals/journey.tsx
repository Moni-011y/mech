import { Suspense, lazy, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, ChevronLeft, ChevronRight, Factory, FlaskConical, Lightbulb, Pause, Play, Recycle, RotateCcw, ShoppingBag, PenTool, type LucideIcon } from 'lucide-react';
import { STAGES } from '../outline';
import { PUMP_STAGES } from './lifecycle';
import { SectionHead } from './product';

const ink = '#0b2545';
const blue = '#2563eb';
const cyan = '#06b6d4';
const ICONS: LucideIcon[] = [Lightbulb, PenTool, FlaskConical, Factory, ShoppingBag, Recycle];

/* ═════════════════ Hero ═════════════════ */

export function LifecycleHero({ id, title }: { id: string; title: string }) {
  return (
    <section className="plm-hero">
      <div className="min-w-0 space-y-3">
        <h1 className="plm-title">
          {title}
        </h1>
        <p className="plm-hero-def">
          The <b>complete journey of a product</b>, from its initial idea to its final disposal.
        </p>
        <p className="max-w-[54ch] text-[14px] leading-relaxed text-slate-500">A product does not move directly from an idea to a customer — it passes through several stages before it reaches the market, and even after it is sold.</p>
      </div>
      <HeroRoad />
    </section>
  );
}

/** A pump token travels a road through the six stages; the market sits between stage 4 and 5. */
function HeroRoad() {
  const [k, setK] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setK((v) => (v + 1) % 7), 1000);
    return () => window.clearInterval(t);
  }, []);
  const xs = [26, 72, 118, 164, 222, 268];
  const at = Math.min(k, 5);
  return (
    <figure className="plm-hero-art" aria-label="A product travelling through six lifecycle stages">
      <svg viewBox="0 0 294 176" className="h-full w-full">
        <defs>
          <pattern id="rgrid" width="13" height="13" patternUnits="userSpaceOnUse">
            <path d="M13 0H0V13" fill="none" stroke="#dbeafe" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="294" height="176" rx="14" fill="url(#rgrid)" />
        {/* phases */}
        <rect x={12} y={40} width={168} height={20} rx={10} fill="#eff6ff" stroke="#bfdbfe" />
        <text x={96} y={54} textAnchor="middle" fontSize={9.5} fontWeight={800} fill="#1d4ed8">
          BEFORE THE MARKET
        </text>
        <rect x={200} y={40} width={84} height={20} rx={10} fill="#ecfeff" stroke="#a5f3fc" />
        <text x={242} y={54} textAnchor="middle" fontSize={9.5} fontWeight={800} fill="#0e7490">
          AFTER SALE
        </text>
        {/* road */}
        <line x1={26} y1={100} x2={268} y2={100} stroke="#cbd5e1" strokeWidth={6} strokeLinecap="round" />
        <motion.line x1={26} y1={100} x2={26} y2={100} stroke={blue} strokeWidth={6} strokeLinecap="round" initial={false} animate={{ x2: xs[at] }} transition={{ type: 'spring', stiffness: 90, damping: 18 }} />
        {/* market flag */}
        <g>
          <line x1={193} y1={74} x2={193} y2={118} stroke={ink} strokeWidth={1.5} strokeDasharray="3 3" />
          <path d="M193 74 l14 5 l-14 5 z" fill={cyan} />
          <text x={207} y={76} fontSize={10} fontWeight={800} fill="#0e7490">
            sold
          </text>
        </g>
        {STAGES.map((s, i) => {
          const done = i <= at;
          return (
            <g key={s.short}>
              <circle cx={xs[i]} cy={100} r={11} fill={done ? blue : '#fff'} stroke={done ? blue : '#94a3b8'} strokeWidth={2} />
              <text x={xs[i]} y={104.5} textAnchor="middle" fontSize={11} fontWeight={900} fill={done ? '#fff' : '#64748b'}>
                {i + 1}
              </text>
            </g>
          );
        })}
        <text x={26} y={140} textAnchor="middle" fontSize={11} fontWeight={800} fill={ink}>
          Idea
        </text>
        <text x={268} y={140} textAnchor="middle" fontSize={11} fontWeight={800} fill={ink}>
          Disposal
        </text>
        <text x={147} y={162} textAnchor="middle" fontSize={10} fontWeight={700} fill="#64748b">
          {STAGES[at].title}
        </text>
        {/* travelling product */}
        <motion.g initial={false} animate={{ x: xs[at] - 26 }} transition={{ type: 'spring', stiffness: 90, damping: 18 }}>
          <g transform="translate(26 74)">
            <circle r={9} fill="#fff" stroke={ink} strokeWidth={1.6} />
            <motion.g animate={{ rotate: 360 }} transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }}>
              {[0, 90, 180, 270].map((a) => (
                <line key={a} x1={0} y1={0} x2={0} y2={-6} stroke={blue} strokeWidth={1.8} strokeLinecap="round" transform={`rotate(${a})`} />
              ))}
            </motion.g>
          </g>
        </motion.g>
      </svg>
      <figcaption>Idea → disposal</figcaption>
    </figure>
  );
}

/* ═════════════════ 01 · Pump journey ═════════════════ */

const PumpLifecycleFilm = lazy(() => import('./pumpFilm/PumpLifecycleFilm'));

/** WebGL is needed for the 3D film; without it the illustrated version below is shown */
function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    const g = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    // release the probe context straight away: browsers only allow a few live contexts per page
    g?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!g;
  } catch {
    return false;
  }
}

export function PumpJourney() {
  const [gl] = useState(() => (typeof document === 'undefined' ? false : hasWebGL()));
  if (!gl) return <PumpJourneyIllustrated />;
  return (
    <section className="space-y-3">
      <SectionHead title="Follow a water pump through its lifecycle" sub="A cinematic 3D walk through all six stages. Click a stage to play it, or let the whole lifecycle run." />
      <Suspense
        fallback={
          <div className="grid aspect-[4/3] place-items-center rounded-2xl border border-[#cfe0f5] bg-[#05080f] sm:aspect-video">
            <div className="flex items-center gap-2 font-mono text-[12px] font-bold text-cyan-200">
              <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-300" /> Loading 3D lifecycle…
            </div>
          </div>
        }
      >
        <PumpLifecycleFilm />
      </Suspense>
    </section>
  );
}

/** illustrated fallback (devices without WebGL) */
function PumpJourneyIllustrated() {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => setI((v) => (v + 1) % 6), 3600);
    return () => window.clearTimeout(t);
  }, [i, playing]);
  const pick = (n: number) => {
    setPlaying(false);
    setI((n + 6) % 6);
  };
  const Icon = ICONS[i];
  return (
    <section className="space-y-3">
      <SectionHead title="Follow a water pump through its lifecycle" sub="Imagine a company wants to develop a new water pump. Click a stage, or let it play." />
      <div className="plm-fig plm-fig-lg">
        {/* stepper */}
        <div className="border-b border-[#e3edf9] px-3 pb-3 pt-3.5 sm:px-4">
          <div className="mb-2 grid grid-cols-6 gap-1.5 text-center font-mono text-[9.5px] font-extrabold uppercase tracking-[0.08em]">
            <div className="col-span-4 rounded-full bg-blue-50 py-1 text-blue-700">Before it reaches the market</div>
            <div className="col-span-2 rounded-full bg-cyan-50 py-1 text-cyan-700">After it is sold</div>
          </div>
          <div className="relative grid grid-cols-6 gap-1.5">
            <div className="absolute left-[8%] right-[8%] top-[19px] h-[3px] rounded bg-slate-200" />
            <motion.div className="absolute left-[8%] top-[19px] h-[3px] rounded bg-gradient-to-r from-blue-600 to-cyan-500" initial={false} animate={{ width: `${(i / 5) * 84}%` }} transition={{ duration: 0.5 }} />
            {STAGES.map((s, n) => {
              const I = ICONS[n];
              const on = n === i;
              return (
                <button key={s.short} type="button" onClick={() => pick(n)} className="group relative z-[1] flex flex-col items-center gap-1" aria-current={on ? 'step' : undefined}>
                  <span className={`grid h-10 w-10 place-items-center rounded-full border-2 transition ${on ? 'scale-110 border-blue-600 bg-blue-600 text-white shadow-[0_8px_18px_-8px_rgba(37,99,235,.9)]' : n < i ? 'border-blue-300 bg-white text-blue-600' : 'border-slate-200 bg-white text-slate-400 group-hover:border-blue-300'}`}>
                    <I size={17} />
                  </span>
                  <span className={`hidden text-[11.5px] font-extrabold leading-tight sm:block ${on ? 'text-[#0b2545]' : 'text-slate-500'}`}>{s.short}</span>
                </button>
              );
            })}
          </div>
        </div>
        {/* scene */}
        <div className="grid items-center gap-4 p-3.5 @xl:grid-cols-[minmax(0,300px)_minmax(0,1fr)] sm:p-4">
          <div className="relative h-[170px] overflow-hidden rounded-xl border border-[#e3edf9] bg-gradient-to-b from-white to-[#f2f8ff]">
            <AnimatePresence mode="wait">
              <motion.div key={i} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.3 }} className="absolute inset-0">
                {SCENES[i]}
              </motion.div>
            </AnimatePresence>
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }} className="min-w-0 space-y-2">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 flex-none place-items-center rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 text-white">
                  <Icon size={18} />
                </span>
                <div>
                  <div className="font-mono text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-cyan-700">Stage {i + 1} · {PUMP_STAGES[i][0]}</div>
                  <div className="text-[16px] font-black leading-tight text-[#0b2545]">{STAGES[i].title.charAt(0).toUpperCase() + STAGES[i].title.slice(1)}</div>
                </div>
              </div>
              <p className="text-[15px] leading-relaxed text-slate-700">{PUMP_STAGES[i][1]}</p>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-[#e3edf9] px-3.5 py-2.5">
          <button type="button" className="sm-chip !py-1" onClick={() => setPlaying((p) => !p)}>
            {playing ? <Pause size={13} /> : <Play size={13} />} {playing ? 'Pause' : 'Play'}
          </button>
          <div className="flex items-center gap-1.5">
            <span className="mr-1 font-mono text-[11.5px] font-bold text-slate-400">{i + 1} / 6</span>
            <button type="button" className="sm-chip !px-2 !py-1" aria-label="Previous stage" onClick={() => pick(i - 1)}>
              <ChevronLeft size={15} />
            </button>
            <button type="button" className="sm-chip !px-2 !py-1" aria-label="Next stage" onClick={() => pick(i + 1)}>
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* stage scenes — small SVG illustrations of the pump at each stage (viewBox 300×170) */
function Scene({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 300 170" className="h-full w-full">
      {children}
    </svg>
  );
}
function MiniPump({ x, y, s = 1, sketch = false, spin = false }: { x: number; y: number; s?: number; sketch?: boolean; spin?: boolean }) {
  const stroke = sketch ? '#64748b' : ink;
  const dash = sketch ? '4 3' : undefined;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-46} y={-2} width={40} height={26} rx={5} fill={sketch ? 'none' : '#dbeafe'} stroke={stroke} strokeWidth={2} strokeDasharray={dash} />
      <rect x={-6} y={7} width={12} height={8} fill={sketch ? 'none' : '#cbd5e1'} stroke={stroke} strokeWidth={1.5} strokeDasharray={dash} />
      <circle cx={24} cy={10} r={18} fill={sketch ? 'none' : '#e0f2fe'} stroke={stroke} strokeWidth={2} strokeDasharray={dash} />
      <rect x={18} y={-20} width={12} height={12} fill={sketch ? 'none' : '#dbeafe'} stroke={stroke} strokeWidth={1.6} strokeDasharray={dash} />
      {!sketch && (
        <g className={spin ? 'plm-svg-spin' : undefined}>
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <path key={a} d="M24 10 Q30 6 29 0" transform={`rotate(${a} 24 10)`} fill="none" stroke={blue} strokeWidth={2} strokeLinecap="round" />
          ))}
        </g>
      )}
      <rect x={-50} y={24} width={84} height={6} rx={1.5} fill={sketch ? 'none' : '#94a3b8'} stroke={sketch ? stroke : 'none'} strokeDasharray={dash} />
    </g>
  );
}

const SCENES: ReactNode[] = [
  /* 1 idea */
  <Scene key="1">
    <motion.g animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 2, repeat: Infinity }}>
      <circle cx={70} cy={60} r={30} fill="#fef9c3" />
    </motion.g>
    <path d="M70 38 a16 16 0 0 1 10 28 v8 h-20 v-8 a16 16 0 0 1 10 -28z" fill="#fde047" stroke={ink} strokeWidth={2} />
    <rect x={61} y={76} width={18} height={8} rx={2} fill="#94a3b8" stroke={ink} strokeWidth={1.5} />
    <MiniPump x={195} y={72} s={1.15} sketch />
    <g fontSize={10.5} fontWeight={800}>
      <rect x={36} y={118} width={84} height={22} rx={11} fill="#ecfdf5" stroke="#6ee7b7" />
      <text x={78} y={133} textAnchor="middle" fill="#047857">
        low-cost
      </text>
      <rect x={130} y={118} width={130} height={22} rx={11} fill="#eff6ff" stroke="#bfdbfe" />
      <text x={195} y={133} textAnchor="middle" fill="#1d4ed8">
        energy-efficient
      </text>
    </g>
  </Scene>,
  /* 2 design */
  <Scene key="2">
    <rect x={40} y={16} width={220} height={124} rx={8} fill="#0f2a4a" />
    <rect x={46} y={22} width={208} height={112} rx={4} fill="#f8fbff" />
    <g stroke="#e2ecf8" strokeWidth={0.8}>
      {Array.from({ length: 9 }, (_, k) => (
        <line key={k} x1={46 + k * 26} y1={22} x2={46 + k * 26} y2={134} />
      ))}
    </g>
    <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
      <MiniPump x={150} y={70} s={1.15} />
    </motion.g>
    <g stroke={cyan} strokeWidth={1} fill={cyan} fontSize={9} fontWeight={800}>
      <line x1={97} y1={112} x2={198} y2={112} />
      <path d="M97 112 l5 -3 v6z M198 112 l-5 -3 v6z" />
      <text x={148} y={126} textAnchor="middle" stroke="none">
        CAD model
      </text>
    </g>
    <rect x={130} y={142} width={40} height={6} fill="#0f2a4a" />
    <rect x={112} y={148} width={76} height={6} rx={3} fill="#0f2a4a" />
    <motion.path d="M0 0 L0 12 L4 9 L7 15 L9 14 L6 8 L11 8 Z" fill="#fff" stroke={ink} strokeWidth={1} animate={{ x: [210, 180, 220, 210], y: [40, 60, 90, 40] }} transition={{ duration: 3, repeat: Infinity }} />
  </Scene>,
  /* 3 development & testing */
  <Scene key="3">
    <rect x={30} y={112} width={160} height={12} rx={2} fill="#cbd5e1" stroke={ink} strokeWidth={1.5} />
    <MiniPump x={110} y={78} s={1.1} spin />
    <g transform="translate(236 70)">
      <circle r={34} fill="#fff" stroke={ink} strokeWidth={2} />
      <path d="M-26 10 A28 28 0 0 1 26 10" fill="none" stroke="#e2e8f0" strokeWidth={6} />
      <path d="M8 -26 A28 28 0 0 1 26 10" fill="none" stroke="#86efac" strokeWidth={6} />
      <motion.line x1={0} y1={0} x2={0} y2={-24} stroke={blue} strokeWidth={2.5} strokeLinecap="round" animate={{ rotate: [-70, 55, 40, 55] }} transition={{ duration: 2.4, repeat: Infinity }} />
      <circle r={4} fill={ink} />
      <text y={24} textAnchor="middle" fontSize={9} fontWeight={800} fill="#64748b">
        performance
      </text>
    </g>
    <text x={110} y={148} textAnchor="middle" fontSize={10.5} fontWeight={800} fill="#64748b">
      PROTOTYPE · ON TEST
    </text>
  </Scene>,
  /* 4 manufacturing */
  <Scene key="4">
    <rect x={10} y={110} width={280} height={14} rx={7} fill="#94a3b8" stroke={ink} strokeWidth={1.5} />
    {Array.from({ length: 12 }, (_, k) => (
      <circle key={k} cx={22 + k * 23} cy={117} r={3} fill="#e2e8f0" />
    ))}
    <motion.g animate={{ x: [0, -92] }} transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}>
      {[0, 1, 2, 3, 4].map((k) => (
        <MiniPump key={k} x={80 + k * 92} y={76} s={0.78} />
      ))}
    </motion.g>
    <rect x={0} y={20} width={300} height={22} fill="#0f2a4a" />
    <text x={150} y={35} textAnchor="middle" fontSize={10.5} fontWeight={800} fill="#fff" letterSpacing={1}>
      MASS PRODUCTION
    </text>
  </Scene>,
  /* 5 sales, service & maintenance */
  <Scene key="5">
    <path d="M30 136 h240" stroke="#cbd5e1" strokeWidth={3} />
    <MiniPump x={110} y={96} s={1.1} spin />
    <g className="plm-svg-rock">
      <path d="M200 54 a10 10 0 1 0 14 14 l24 24 l6 -6 l-24 -24 a10 10 0 0 0 -14 -14 l6 6 l-4 4 z" fill="#e2e8f0" stroke={ink} strokeWidth={1.8} />
    </g>
    <rect x={226} y={102} width={44} height={30} rx={3} fill="#fef3c7" stroke={ink} strokeWidth={1.5} />
    <text x={248} y={121} textAnchor="middle" fontSize={8.5} fontWeight={800} fill="#92400e">
      SPARES
    </text>
    <rect x={30} y={18} width={64} height={22} rx={11} fill="#ecfeff" stroke="#a5f3fc" />
    <text x={62} y={33} textAnchor="middle" fontSize={10} fontWeight={800} fill="#0e7490">
      purchased
    </text>
  </Scene>,
  /* 6 end-of-life */
  <Scene key="6">
    <motion.g animate={{ x: [0, 50, 50], opacity: [1, 1, 0] }} transition={{ duration: 2.6, repeat: Infinity, times: [0, 0.7, 1] }}>
      <MiniPump x={90} y={70} s={0.95} />
    </motion.g>
    <path d="M206 64 h56 l-6 62 h-44 z" fill="#dcfce7" stroke="#15803d" strokeWidth={2} strokeLinejoin="round" />
    <g className="plm-svg-spin-slow">
      <circle cx={234} cy={96} r={16} fill="none" />
      {[0, 120, 240].map((a) => (
        <path key={a} d="M234 82 l7 10 h-14 z" fill="#16a34a" transform={`rotate(${a} 234 96)`} />
      ))}
    </g>
    <text x={234} y={146} textAnchor="middle" fontSize={10} fontWeight={800} fill="#15803d">
      recycle
    </text>
    <text x={90} y={146} textAnchor="middle" fontSize={10} fontWeight={800} fill="#64748b">
      end of useful life
    </text>
  </Scene>,
];

/* ═════════════════ 02 · Order the stages ═════════════════ */

export function OrderStages() {
  const shuffled = useMemo(() => [3, 0, 5, 1, 4, 2], []);
  const [placed, setPlaced] = useState<number[]>([]);
  const [wrong, setWrong] = useState<number | null>(null);
  const done = placed.length === 6;
  const tap = (n: number) => {
    if (placed.includes(n) || done) return;
    if (n === placed.length) {
      setPlaced((p) => [...p, n]);
      setWrong(null);
    } else {
      setWrong(n);
      window.setTimeout(() => setWrong(null), 600);
    }
  };
  return (
    <section className="space-y-3">
      <SectionHead title="Check yourself" sub="Tap the stages in the right order, from idea to disposal." />
      <div className="plm-fig plm-fig-lg p-3.5 sm:p-4">
        <div className="grid grid-cols-3 gap-2 @xl:grid-cols-6">
          {STAGES.map((s, n) => {
            const got = placed.includes(n);
            const I = ICONS[n];
            return (
              <div key={s.short} className={`flex h-[58px] flex-col items-center justify-center rounded-xl border-2 border-dashed text-center transition ${got ? 'border-blue-300 bg-blue-50' : 'border-slate-200 bg-slate-50/60'}`}>
                {got ? (
                  <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center gap-0.5">
                    <I size={16} className="text-blue-600" />
                    <span className="text-[11.5px] font-extrabold leading-tight text-[#0b2545]">{s.short}</span>
                  </motion.div>
                ) : (
                  <span className="font-mono text-[15px] font-black text-slate-300">{n + 1}</span>
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-3.5 flex min-h-[44px] flex-wrap items-center justify-center gap-2">
          {done ? (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center justify-center gap-3">
              <span className="flex items-center gap-1.5 text-[14.5px] font-extrabold text-emerald-700">
                <CheckCircle2 size={18} /> Correct — that's the complete product lifecycle.
              </span>
              <button type="button" className="sm-chip !py-1" onClick={() => setPlaced([])}>
                <RotateCcw size={13} /> Try again
              </button>
            </motion.div>
          ) : (
            shuffled
              .filter((n) => !placed.includes(n))
              .map((n) => (
                <motion.button
                  key={n}
                  type="button"
                  layout
                  onClick={() => tap(n)}
                  animate={wrong === n ? { x: [0, -7, 7, -5, 5, 0] } : { x: 0 }}
                  transition={{ duration: 0.45 }}
                  className={`rounded-full border bg-white px-3.5 py-1.5 text-[13px] font-extrabold transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-sm ${wrong === n ? 'border-rose-300 text-rose-600' : 'border-[#cfe0f5] text-[#0b2545]'}`}
                >
                  {STAGES[n].title.charAt(0).toUpperCase() + STAGES[n].title.slice(1)}
                </motion.button>
              ))
          )}
        </div>
      </div>
    </section>
  );
}
