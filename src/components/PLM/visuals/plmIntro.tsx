import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Cog, Database, Factory, Mail, PenTool, RotateCcw, Send, ShieldCheck, ShoppingCart, TrendingUp, Wrench, type LucideIcon } from 'lucide-react';
import { SectionHead } from './product';

const ink = '#0b2545';
const blue = '#2563eb';
const cyan = '#06b6d4';

/* ═════════════════ Hero ═════════════════ */

const FOUR = ['Information', 'Processes', 'People', 'Technologies'];

export function PlmHero({ id, title }: { id: string; title: string }) {
  return (
    <section className="plm-hero">
      <div className="min-w-0 space-y-3">
        <h1 className="plm-title">
          <span className="plm-title-num">{id}</span>
          {title}
        </h1>
        <p className="plm-hero-def">
          PLM is a <b>systematic business approach</b> used to manage all information, processes, people, and technologies involved in a product's lifecycle — from the initial idea to the final disposal.
        </p>
        <p className="flex max-w-[56ch] gap-2 rounded-xl bg-white/70 px-3 py-2 text-[14px] leading-relaxed text-slate-600 ring-1 ring-[#e3edf9]">
          <span className="flex-none font-mono text-[10.5px] font-extrabold uppercase leading-6 tracking-[0.1em] text-cyan-700">In simple words</span>
          <span>A system that helps a company manage its product information and activities throughout the complete lifecycle.</span>
        </p>
      </div>
      <HeroCore />
    </section>
  );
}

/** PLM at the centre, the four things it manages orbiting on a lifecycle ring (idea → disposal). */
function HeroCore() {
  const [on, setOn] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setOn((v) => (v + 1) % 4), 1400);
    return () => window.clearInterval(t);
  }, []);
  const pos = [
    [150, 24],
    [246, 92],
    [150, 160],
    [54, 92],
  ];
  return (
    <figure className="plm-hero-art" aria-label="PLM manages information, processes, people and technologies">
      <svg viewBox="0 0 300 176" className="h-full w-full">
        <defs>
          <pattern id="cgrid" width="13" height="13" patternUnits="userSpaceOnUse">
            <path d="M13 0H0V13" fill="none" stroke="#dbeafe" strokeWidth="0.7" />
          </pattern>
          <radialGradient id="core" cx="0.4" cy="0.35">
            <stop offset="0" stopColor="#3b82f6" />
            <stop offset="1" stopColor="#1d4ed8" />
          </radialGradient>
        </defs>
        <rect width="300" height="176" rx="14" fill="url(#cgrid)" />
        <ellipse cx={150} cy={92} rx={96} ry={68} fill="none" stroke="#bfdbfe" strokeWidth={1.5} strokeDasharray="4 5" className="plm-flow" />
        {pos.map(([x, y], k) => (
          <line key={k} x1={150} y1={92} x2={x} y2={y} stroke={k === on ? cyan : '#cbd5e1'} strokeWidth={k === on ? 2.2 : 1.2} style={{ transition: 'stroke .3s' }} />
        ))}
        <circle cx={150} cy={92} r={27} fill="url(#core)" />
        <motion.circle cx={150} cy={92} r={27} fill="none" stroke={cyan} strokeWidth={2} initial={false} animate={{ r: [27, 38], opacity: [0.7, 0] }} transition={{ duration: 1.4, repeat: Infinity }} />
        <text x={150} y={97} textAnchor="middle" fontSize={15} fontWeight={900} fill="#fff" letterSpacing={0.5}>
          PLM
        </text>
        {FOUR.map((t, k) => {
          const [x, y] = pos[k];
          const w = t.length * 6.6 + 18;
          return (
            <g key={t}>
              <rect x={x - w / 2} y={y - 11} width={w} height={22} rx={11} fill={k === on ? '#eff6ff' : '#fff'} stroke={k === on ? blue : '#cfe0f5'} strokeWidth={1.4} style={{ transition: 'all .3s' }} />
              <text x={x} y={y + 4} textAnchor="middle" fontSize={10.5} fontWeight={800} fill={k === on ? '#1d4ed8' : ink}>
                {t}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption>Idea → disposal</figcaption>
    </figure>
  );
}

/* ═════════════════ 01 · Release a design change ═════════════════ */

type Rev = 'A' | 'B' | 'C';
type Dept = { n: string; i: LucideIcon; need?: string };
const DEPTS: Dept[] = [
  { n: 'Design', i: PenTool, need: "Creates the car's 3D model." },
  { n: 'Engineering', i: Cog },
  { n: 'Manufacturing', i: Factory, need: 'Needs the correct design information to plan production.' },
  { n: 'Quality', i: ShieldCheck, need: 'Needs specifications to inspect the product.' },
  { n: 'Purchase', i: ShoppingCart, need: 'Needs the component details to purchase materials.' },
  { n: 'Sales', i: TrendingUp },
  { n: 'Maintenance', i: Wrench },
];
/* without PLM the update only reaches some teams by email; the others keep older versions */
const WITHOUT_AFTER: Rev[] = ['C', 'B', 'C', 'A', 'B', 'C', 'A'];
const START: Rev[] = ['B', 'B', 'B', 'B', 'B', 'B', 'B'];

export function DesignRelease() {
  const [withPlm, setWithPlm] = useState(true);
  const [revs, setRevs] = useState<Rev[]>(START);
  const [busy, setBusy] = useState(false);
  const [wave, setWave] = useState(0);
  const [sel, setSel] = useState<number | null>(2);
  const timers = useRef<number[]>([]);
  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clear, []);

  const reset = (m = withPlm) => {
    clear();
    setBusy(false);
    setRevs(START);
    setWithPlm(m);
  };
  const release = () => {
    clear();
    setBusy(true);
    setWave((w) => w + 1);
    setRevs(['C', 'B', 'B', 'B', 'B', 'B', 'B']);
    const target = withPlm ? (['C', 'C', 'C', 'C', 'C', 'C', 'C'] as Rev[]) : WITHOUT_AFTER;
    DEPTS.forEach((_, k) => {
      if (k === 0) return;
      timers.current.push(
        window.setTimeout(() => setRevs((r) => r.map((v, j) => (j === k ? target[k] : v)) as Rev[]), (withPlm ? 700 : 500) + k * 230),
      );
    });
    timers.current.push(window.setTimeout(() => setBusy(false), (withPlm ? 700 : 500) + DEPTS.length * 230));
  };

  const released = revs[0] === 'C';
  const versions = new Set(revs).size;
  const allC = revs.every((r) => r === 'C');

  return (
    <section className="space-y-3">
      <SectionHead n="01" title="Release a design change · automobile example" sub="Design updates the car's 3D model to Rev C. Release it with and without PLM — then click a department." />
      <div className="plm-fig plm-fig-lg">
        <div className="plm-fig-head">
          <div className="plm-seg" role="tablist" aria-label="Coordination">
            {[false, true].map((m) => (
              <button key={String(m)} type="button" role="tab" aria-selected={withPlm === m} className={withPlm === m ? 'is-on' : ''} onClick={() => reset(m)}>
                {m ? <Database size={14} /> : <Mail size={14} />} {m ? 'With PLM' : 'Without PLM'}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5">
            {released && (
              <button type="button" className="sm-chip !py-1" onClick={() => reset()} disabled={busy}>
                <RotateCcw size={13} /> Reset
              </button>
            )}
            {!released && (
              <button type="button" className="sm-btn !py-1.5 !text-[13px]" onClick={release}>
                <Send size={14} /> Release Rev C
              </button>
            )}
          </div>
        </div>

        <div className="@container">
          {/* hub layout (wide) */}
          <div className="relative mx-auto hidden aspect-[520/300] w-full max-w-[640px] @lg:block">
            <svg viewBox="0 0 520 300" className="absolute inset-0 h-full w-full">
              {DEPTS.map((_, k) => {
                const [x, y] = nodeXY(k);
                const [ox, oy] = withPlm ? [260, 150] : nodeXY(0);
                if (!withPlm && k === 0) return null;
                return <line key={k} x1={ox} y1={oy} x2={x} y2={y} stroke={withPlm ? '#bfdbfe' : '#e2e8f0'} strokeWidth={withPlm ? 2 : 1.4} strokeDasharray={withPlm ? undefined : '5 5'} />;
              })}
              {withPlm ? (
                <g>
                  <circle cx={260} cy={150} r={40} fill="#1d4ed8" />
                  <motion.circle cx={260} cy={150} r={40} fill="none" stroke={cyan} strokeWidth={2} initial={false} animate={{ r: [40, 54], opacity: [0.6, 0] }} transition={{ duration: 1.6, repeat: Infinity }} />
                  <text x={260} y={146} textAnchor="middle" fontSize={17} fontWeight={900} fill="#fff">
                    PLM
                  </text>
                  <text x={260} y={163} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#bfdbfe">
                    shared data
                  </text>
                </g>
              ) : (
                <g opacity={0.9}>
                  {[
                    [236, 136],
                    [262, 156],
                    [244, 166],
                    [276, 132],
                  ].map(([x, y], k) => (
                    <g key={k} transform={`translate(${x} ${y}) rotate(${k * 9 - 12})`}>
                      <rect x={-12} y={-15} width={24} height={30} rx={3} fill="#fff" stroke="#94a3b8" />
                      <text y={4} textAnchor="middle" fontSize={8} fontWeight={800} fill="#64748b">
                        {['A', 'B', 'C', 'B'][k]}
                      </text>
                    </g>
                  ))}
                  <text x={258} y={198} textAnchor="middle" fontSize={10} fontWeight={700} fill="#94a3b8">
                    emails &amp; folders
                  </text>
                </g>
              )}
              {/* travelling update packets */}
              <AnimatePresence>
                {busy &&
                  DEPTS.map((_, k) => {
                    if (k === 0) return null;
                    if (!withPlm && WITHOUT_AFTER[k] !== 'C') return null;
                    const [x, y] = nodeXY(k);
                    const [sx, sy] = nodeXY(0);
                    const d = (withPlm ? 0.35 : 0.25) + k * 0.23;
                    return withPlm ? (
                      <motion.circle key={`${wave}-${k}`} r={5} fill={cyan} initial={{ cx: sx, cy: sy, opacity: 0 }} animate={{ cx: [sx, 260, x], cy: [sy, 150, y], opacity: [1, 1, 0.2] }} exit={{ opacity: 0 }} transition={{ duration: 0.6, delay: d - 0.3, times: [0, 0.5, 1] }} />
                    ) : (
                      <motion.circle key={`${wave}-${k}`} r={4.5} fill="#f59e0b" initial={{ cx: sx, cy: sy, opacity: 0 }} animate={{ cx: x, cy: y, opacity: [1, 0.2] }} exit={{ opacity: 0 }} transition={{ duration: 0.5, delay: d - 0.25 }} />
                    );
                  })}
              </AnimatePresence>
            </svg>
            {DEPTS.map((d, k) => {
              const [x, y] = nodeXY(k);
              return (
                <div key={d.n} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${(x / 520) * 100}%`, top: `${(y / 300) * 100}%` }}>
                  <DeptChip d={d} rev={revs[k]} sel={sel === k} withPlm={withPlm} onClick={() => setSel(k)} />
                </div>
              );
            })}
          </div>

          {/* list layout (narrow) */}
          <div className="grid grid-cols-1 gap-2 p-3 @md:grid-cols-2 @lg:hidden">
            <div className={`flex items-center @md:col-span-2 justify-center gap-2 rounded-xl py-2.5 text-[13px] font-extrabold ${withPlm ? 'bg-blue-700 text-white' : 'border border-dashed border-slate-300 bg-slate-50 text-slate-500'}`}>
              {withPlm ? <Database size={15} /> : <Mail size={15} />} {withPlm ? 'PLM · one shared model' : 'Emails & folders'}
            </div>
            {DEPTS.map((d, k) => (
              <DeptChip key={d.n} d={d} rev={revs[k]} sel={sel === k} withPlm={withPlm} onClick={() => setSel(k)} block />
            ))}
          </div>
        </div>

        {/* outcome + selected department */}
        <div className="grid gap-3 border-t border-[#e3edf9] p-3.5 @xl:grid-cols-2">
          <div className={`flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-[14px] leading-snug ${!released || busy ? 'bg-slate-50 text-slate-600' : allC ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'}`}>
            {!released || busy ? (
              <Send size={17} className="mt-0.5 flex-none text-blue-500" />
            ) : allC ? (
              <CheckCircle2 size={17} className="mt-0.5 flex-none text-emerald-600" />
            ) : (
              <AlertTriangle size={17} className="mt-0.5 flex-none text-amber-600" />
            )}
            <span>
              {!released
                ? 'Every department currently uses Rev B. Press “Release Rev C”.'
                : busy
                  ? 'Sending the update…'
                  : allC
                    ? 'All authorized departments access the correct product information — Rev C.'
                    : `Different departments are using different versions of the same design (${versions} versions in use).`}
            </span>
          </div>
          <AnimatePresence mode="wait">
            {sel !== null && (
              <motion.div key={sel} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-start gap-2.5 rounded-xl bg-[#f5f9ff] px-3 py-2.5">
                {(() => {
                  const I = DEPTS[sel].i;
                  return <I size={17} className="mt-0.5 flex-none text-blue-600" />;
                })()}
                <div className="min-w-0 text-[14px] leading-snug">
                  <b className="text-[#0b2545]">{DEPTS[sel].n} department · </b>
                  <span className="text-slate-600">{DEPTS[sel].need ?? 'Connected to the same product information through PLM.'}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

function nodeXY(k: number): [number, number] {
  const a = -Math.PI / 2 + (k * 2 * Math.PI) / DEPTS.length;
  return [260 + 200 * Math.cos(a), 150 + 112 * Math.sin(a)];
}

function DeptChip({ d, rev, sel, withPlm, onClick, block = false }: { d: Dept; rev: Rev; sel: boolean; withPlm: boolean; onClick: () => void; block?: boolean }) {
  const I = d.i;
  const tone = rev === 'C' ? 'bg-emerald-100 text-emerald-700' : rev === 'B' ? 'bg-slate-100 text-slate-600' : 'bg-amber-100 text-amber-800';
  return (
    <button type="button" onClick={onClick} className={`plm-dept ${sel ? 'is-on' : ''} ${block ? 'w-full' : ''}`}>
      <I size={15} className="flex-none text-blue-600" />
      <span className={`text-[12.5px] font-extrabold text-[#0b2545] ${block ? 'min-w-0 truncate' : 'whitespace-nowrap'}`}>{d.n}</span>
      <motion.span key={rev + String(withPlm)} initial={{ scale: 0.5 }} animate={{ scale: 1 }} className={`ml-auto flex-none rounded-md px-1.5 py-0.5 font-mono text-[10.5px] font-black ${tone}`}>
        Rev {rev}
      </motion.span>
    </button>
  );
}
