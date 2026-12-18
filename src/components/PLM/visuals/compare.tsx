import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Database, Pause, Play, RotateCcw, Route, XCircle } from 'lucide-react';
import { STAGES } from '../outline';
import { SectionHead } from './product';

const ink = '#0b2545';
const blue = '#2563eb';
const cyan = '#06b6d4';

/* PDF table — Product Lifecycle vs PLM */
const ROWS: { life: string; plm: string; focus: Focus }[] = [
  { life: 'Represents the complete journey of a product.', plm: 'Manages the product’s journey.', focus: 'journey' },
  { life: 'Includes design, production, service, and disposal.', plm: 'Provides processes and systems to coordinate these activities.', focus: 'coordinate' },
  { life: 'Describes product stages.', plm: 'Controls information and workflows across stages.', focus: 'info' },
  { life: 'Example: A car’s journey from idea to disposal.', plm: 'Example: Managing car drawings, BOM, revisions, and engineering changes.', focus: 'example' },
];
type Focus = 'journey' | 'coordinate' | 'info' | 'example';
const DOCS = ['Drawings', 'BOM', 'Revisions', 'Eng. changes'];

/* ═════════════════ Hero ═════════════════ */

export function CompareHero({ id, title }: { id: string; title: string }) {
  return (
    <section className="plm-hero">
      <div className="min-w-0 space-y-3">
        <h1 className="plm-title">
          <span className="plm-title-num">{id}</span>
          {title}
        </h1>
        <p className="plm-hero-def">
          Product lifecycle is <b>the journey</b>; PLM is <b>the management approach</b> used to control that journey.
        </p>
        <div className="flex flex-wrap gap-1.5">
          <span className="plm-pill">
            <Route size={14} /> Lifecycle = the journey
          </span>
          <span className="plm-pill">
            <Database size={14} /> PLM = manages the journey
          </span>
        </div>
      </div>
      <HeroLayers />
    </section>
  );
}

/** A car drives the lifecycle road; the PLM layer above tracks it stage by stage. */
function HeroLayers() {
  const [k, setK] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setK((v) => (v + 1) % 6), 1100);
    return () => window.clearInterval(t);
  }, []);
  const xs = [36, 81, 126, 171, 216, 261];
  return (
    <figure className="plm-hero-art" aria-label="The product lifecycle road with a PLM layer managing it">
      <svg viewBox="0 0 300 176" className="h-full w-full">
        <defs>
          <pattern id="lgrid" width="13" height="13" patternUnits="userSpaceOnUse">
            <path d="M13 0H0V13" fill="none" stroke="#dbeafe" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="300" height="176" rx="14" fill="url(#lgrid)" />
        {/* PLM layer */}
        <rect x={16} y={26} width={268} height={36} rx={10} fill="#1d4ed8" />
        <text x={30} y={48} fontSize={11.5} fontWeight={900} fill="#fff">
          PLM
        </text>
        {['Drawings', 'BOM', 'Revisions', 'Changes'].map((d, i) => (
          <g key={d}>
            <rect x={58 + i * 56} y={34} width={52} height={20} rx={5} fill="#fff" opacity={0.95} />
            <text x={84 + i * 56} y={47.5} textAnchor="middle" fontSize={8.8} fontWeight={800} fill="#1d4ed8">
              {d}
            </text>
          </g>
        ))}
        {/* control links */}
        {xs.map((x, i) => (
          <line key={x} x1={x} y1={62} x2={x} y2={110} stroke={i === k ? cyan : '#bfdbfe'} strokeWidth={i === k ? 2.2 : 1.2} strokeDasharray="3 4" className={i === k ? 'plm-flow' : undefined} style={{ transition: 'stroke .3s' }} />
        ))}
        {/* lifecycle road */}
        <rect x={16} y={110} width={268} height={14} rx={7} fill="#cbd5e1" />
        <line x1={24} y1={117} x2={276} y2={117} stroke="#fff" strokeWidth={1.4} strokeDasharray="8 7" />
        {xs.map((x, i) => (
          <circle key={x} cx={x} cy={117} r={4.5} fill={i <= k ? blue : '#fff'} stroke={i <= k ? blue : '#94a3b8'} strokeWidth={1.5} />
        ))}
        <text x={16} y={146} fontSize={10.5} fontWeight={800} fill={ink}>
          Product lifecycle
        </text>
        <text x={284} y={146} textAnchor="end" fontSize={10} fontWeight={700} fill="#64748b">
          {STAGES[k].short}
        </text>
        {/* car */}
        <motion.g initial={false} animate={{ x: xs[k] - 36 }} transition={{ type: 'spring', stiffness: 80, damping: 16 }}>
          <g transform="translate(22 92)">
            <path d="M0 14 L3 7 Q5 4 9 4 L13 4 L17 0 L22 0 Q25 0 27 3 L29 7 Q31 8 31 11 L31 14 Z" fill="#dbeafe" stroke={ink} strokeWidth={1.4} strokeLinejoin="round" />
            <circle cx={8} cy={15} r={3} fill={ink} />
            <circle cx={24} cy={15} r={3} fill={ink} />
          </g>
        </motion.g>
      </svg>
      <figcaption>Journey + management</figcaption>
    </figure>
  );
}

/* ═════════════════ 01 · Side-by-side, linked to the visual ═════════════════ */

export function LayerCompare() {
  const [r, setR] = useState(0);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => setR((v) => (v + 1) % ROWS.length), 3800);
    return () => window.clearTimeout(t);
  }, [r, playing]);
  const focus = ROWS[r].focus;
  return (
    <section className="space-y-3">
      <SectionHead n="01" title="Same car, two layers" sub="Click a row — the drawing shows what each side means." />
      <div className="plm-fig plm-fig-lg">
        <div className="overflow-x-auto border-b border-[#e3edf9] p-3 sm:p-3.5">
          <LayerDiagram focus={focus} />
        </div>
        <div className="p-3 sm:p-3.5">
          <div className="mb-2 hidden grid-cols-2 gap-3 px-3 font-mono text-[10.5px] font-extrabold uppercase tracking-[0.12em] @lg:grid">
            <span className="flex items-center gap-1.5 text-slate-500">
              <Route size={13} /> Product lifecycle
            </span>
            <span className="flex items-center gap-1.5 text-blue-700">
              <Database size={13} /> PLM
            </span>
          </div>
          <div className="space-y-1.5">
            {ROWS.map((row, n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  setR(n);
                  setPlaying(false);
                }}
                className={`plm-cmp-row ${n === r ? 'is-on' : ''}`}
                aria-pressed={n === r}
              >
                <span className="plm-cmp-cell">
                  <span className="plm-cmp-tag @lg:hidden">Lifecycle</span>
                  {row.life}
                </span>
                <span className="plm-cmp-cell is-plm">
                  <span className="plm-cmp-tag @lg:hidden">PLM</span>
                  {row.plm}
                </span>
              </button>
            ))}
          </div>
          <div className="mt-2.5 flex justify-end">
            <button type="button" className="sm-chip !py-1" onClick={() => setPlaying((p) => !p)}>
              {playing ? <Pause size={13} /> : <Play size={13} />} {playing ? 'Pause' : 'Play'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function LayerDiagram({ focus }: { focus: Focus }) {
  const xs = [58, 150, 242, 334, 426, 518];
  const [car, setCar] = useState(0);
  useEffect(() => {
    if (focus !== 'journey' && focus !== 'example') return;
    setCar(0);
    const t = window.setInterval(() => setCar((v) => Math.min(v + 1, 5)), 520);
    return () => window.clearInterval(t);
  }, [focus]);
  const lifeOn = focus === 'journey' || focus === 'example';
  const plmOn = true;
  const linksOn = focus === 'coordinate' || focus === 'info';
  const stagesOn = focus === 'coordinate' || focus === 'info';
  const docsOn = focus === 'example' || focus === 'info';
  return (
    <svg viewBox="0 0 576 214" className="mx-auto block w-full min-w-[500px] max-w-[640px]" role="img" aria-label="PLM layer above the product lifecycle">
      {/* PLM layer */}
      <motion.rect x={20} y={12} width={536} height={58} rx={12} initial={false} animate={{ fill: plmOn ? '#1d4ed8' : '#93c5fd' }} />
      <text x={38} y={38} fontSize={14} fontWeight={900} fill="#fff">
        PLM
      </text>
      <text x={38} y={55} fontSize={9.5} fontWeight={700} fill="#bfdbfe">
        {focus === 'journey' ? 'manages the journey' : focus === 'coordinate' ? 'processes & systems' : focus === 'info' ? 'information & workflows' : 'car data'}
      </text>
      {DOCS.map((d, i) => (
        <motion.g key={d} initial={false} animate={{ y: docsOn ? -2 : 0, opacity: docsOn || focus === 'journey' ? 1 : 0.55 }}>
          <rect x={164 + i * 98} y={24} width={88} height={32} rx={7} fill="#fff" />
          <text x={208 + i * 98} y={44} textAnchor="middle" fontSize={11} fontWeight={800} fill="#1d4ed8">
            {d}
          </text>
        </motion.g>
      ))}
      {/* links PLM → stages */}
      {xs.map((x) => (
        <line key={x} x1={x} y1={70} x2={x} y2={126} stroke={linksOn ? cyan : '#cbd5e1'} strokeWidth={linksOn ? 2 : 1.2} strokeDasharray="4 5" className={linksOn ? 'plm-flow' : undefined} style={{ transition: 'stroke .3s' }} />
      ))}
      {focus === 'info' && (
        <motion.circle key="pkt" r={5} fill={cyan} initial={{ cx: xs[0], cy: 98 }} animate={{ cx: xs.slice(), cy: 98 }} transition={{ duration: 3, repeat: Infinity, ease: 'linear' }} />
      )}
      {/* lifecycle road */}
      <motion.rect x={20} y={124} width={536} height={22} rx={11} initial={false} animate={{ fill: lifeOn ? '#94a3b8' : '#cbd5e1' }} />
      <line x1={34} y1={135} x2={542} y2={135} stroke="#fff" strokeWidth={2} strokeDasharray="12 10" />
      {xs.map((x, i) => (
        <g key={x}>
          <circle cx={x} cy={135} r={8} fill={(lifeOn && i <= car) || stagesOn ? blue : '#fff'} stroke={(lifeOn && i <= car) || stagesOn ? blue : '#94a3b8'} strokeWidth={2} style={{ transition: 'all .25s' }} />
          <text x={x} y={170} textAnchor="middle" fontSize={11} fontWeight={800} fill={stagesOn ? ink : '#64748b'}>
            {STAGES[i].short}
          </text>
        </g>
      ))}
      <text x={20} y={200} fontSize={12} fontWeight={900} fill={ink}>
        Product lifecycle
      </text>
      <text x={556} y={200} textAnchor="end" fontSize={10.5} fontWeight={700} fill="#64748b">
        {lifeOn ? 'idea → disposal' : 'product stages'}
      </text>
      {/* car on the road */}
      <motion.g initial={false} animate={{ x: lifeOn ? xs[car] - 58 : 0, opacity: lifeOn ? 1 : 0.35 }} transition={{ type: 'spring', stiffness: 80, damping: 16 }}>
        <g transform="translate(40 99)">
          <path d="M0 20 L4 10 Q7 6 13 6 L19 6 L25 0 L32 0 Q36 0 39 4 L42 10 Q45 11 45 15 L45 20 Z" fill="#dbeafe" stroke={ink} strokeWidth={1.8} strokeLinejoin="round" />
          <circle cx={11} cy={21} r={4.5} fill={ink} />
          <circle cx={35} cy={21} r={4.5} fill={ink} />
        </g>
      </motion.g>
    </svg>
  );
}

/* ═════════════════ 02 · Sort the statements ═════════════════ */

type Side = 'life' | 'plm';
export function SortStatements() {
  const deck = useMemo(() => {
    const all = ROWS.flatMap((r) => [
      { t: r.life, s: 'life' as Side },
      { t: r.plm, s: 'plm' as Side },
    ]);
    const order = [3, 0, 6, 5, 1, 7, 2, 4];
    return order.map((i) => all[i]);
  }, []);
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [last, setLast] = useState<null | boolean>(null);
  const done = i >= deck.length;
  const answer = (s: Side) => {
    if (last !== null) return;
    const ok = deck[i].s === s;
    setLast(ok);
    if (ok) setScore((v) => v + 1);
    window.setTimeout(() => {
      setLast(null);
      setI((v) => v + 1);
    }, 1100);
  };
  const reset = () => {
    setI(0);
    setScore(0);
    setLast(null);
  };
  return (
    <section className="space-y-3">
      <SectionHead n="02" title="Lifecycle or PLM?" sub="Read each statement and choose where it belongs." />
      <div className="plm-fig plm-fig-md p-3.5 sm:p-4">
        <div className="mb-3 flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-blue-100">
            <motion.div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-500" initial={false} animate={{ width: `${(Math.min(i, deck.length) / deck.length) * 100}%` }} />
          </div>
          <span className="font-mono text-[11.5px] font-bold text-slate-500">
            {Math.min(i + (done ? 0 : 1), deck.length)}/{deck.length}
          </span>
        </div>
        <AnimatePresence mode="wait">
          {done ? (
            <motion.div key="done" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center gap-2 py-4 text-center">
              <div className="text-[34px] font-black leading-none text-blue-600">
                {score}/{deck.length}
              </div>
              <div className="text-[14.5px] font-bold text-slate-600">{score === deck.length ? 'Perfect — you can tell the journey from its management.' : 'Good try — review the rows above and go again.'}</div>
              <button type="button" className="sm-chip mt-1 !py-1" onClick={reset}>
                <RotateCcw size={13} /> Try again
              </button>
            </motion.div>
          ) : (
            <motion.div key={i} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }}>
              <div className={`flex min-h-[78px] items-center justify-center rounded-xl border-2 px-4 py-3 text-center text-[15.5px] font-bold leading-snug text-[#0b2545] transition ${last === null ? 'border-[#d6e6fa] bg-[#f8fbff]' : last ? 'border-emerald-300 bg-emerald-50' : 'border-rose-300 bg-rose-50'}`}>
                {deck[i].t}
              </div>
              <div className="mt-2 h-5 text-center text-[13px] font-extrabold">
                {last === true && (
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <CheckCircle2 size={15} /> Correct
                  </span>
                )}
                {last === false && (
                  <span className="inline-flex items-center gap-1 text-rose-600">
                    <XCircle size={15} /> It belongs to {deck[i].s === 'life' ? 'Product lifecycle' : 'PLM'}
                  </span>
                )}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button type="button" className="plm-sort-btn" onClick={() => answer('life')} disabled={last !== null}>
                  <Route size={16} /> Product lifecycle
                </button>
                <button type="button" className="plm-sort-btn is-plm" onClick={() => answer('plm')} disabled={last !== null}>
                  <Database size={16} /> PLM
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
