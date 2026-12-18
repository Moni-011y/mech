import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Database, Factory, FileText, Globe2, HardDrive, Lock, ShieldCheck, ShoppingCart, XCircle } from 'lucide-react';
import { Panel, PlayBtn, useAutoStep } from './diagrams';

const ink = '#0b2545';

function Toggle<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex rounded-full border border-slate-200 bg-white p-0.5">
      {options.map(([v, l]) => (
        <button
          key={v}
          type="button"
          onClick={() => onChange(v)}
          className={`rounded-full px-3 py-1 text-[12.5px] font-extrabold transition ${value === v ? 'bg-[#0b2545] text-white' : 'text-slate-600 hover:text-blue-600'}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

/* ───────── 3.1 problems of manual management ───────── */

export const PROBLEMS = [
  'Incorrect drawings being used in production.',
  'Repeated design work.',
  'Poor communication between departments.',
  'Delays in product development.',
  'Increased manufacturing costs.',
  'Difficulty tracking engineering changes.',
  'Loss of important product information.',
];

export function ProblemCards() {
  return (
    <div className="grid gap-2 @md:grid-cols-2 @2xl:grid-cols-3">
      {PROBLEMS.map((p, k) => (
        <motion.div
          key={p}
          initial={{ opacity: 0, rotate: k % 2 ? 2 : -2, y: 10 }}
          whileInView={{ opacity: 1, rotate: 0, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: k * 0.06 }}
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-gradient-to-br from-rose-50 to-white px-3 py-2.5"
        >
          <AlertTriangle size={17} className="mt-0.5 flex-none text-rose-500" />
          <span className="text-[14px] font-bold text-rose-900">{p}</span>
        </motion.div>
      ))}
    </div>
  );
}

/* ───────── 3.2 scattered files vs controlled storage ───────── */

const FILES = ['2D drawings', '3D CAD models', 'Assembly drawings', 'Material specifications', 'Inspection reports', 'Manufacturing documents', 'Technical datasheets'];

export function ScatterVsVault() {
  const [mode, setMode] = useState<'scattered' | 'plm'>('scattered');
  const pcs = ["Engineer A's PC", 'Shared folder', "Engineer B's PC"];
  return (
    <Panel size="lg" title="Where are the engineering files?" right={<Toggle value={mode} onChange={setMode} options={[['scattered', 'Stored separately'], ['plm', 'PLM controlled storage']]} />}>
      <AnimatePresence mode="wait">
        {mode === 'scattered' ? (
          <motion.div key="s" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid gap-3 @md:grid-cols-3">
            {pcs.map((pc, k) => (
              <div key={pc} className="rounded-2xl border border-slate-200 bg-white p-3">
                <div className="flex items-center gap-2 text-[13.5px] font-black text-slate-700">
                  <HardDrive size={16} className="text-slate-400" /> {pc}
                </div>
                <div className="mt-2 space-y-1.5">
                  {FILES.filter((_, i) => i % 3 === k).map((f, i) => (
                    <motion.div key={f} initial={{ x: (i % 2 ? 12 : -12), rotate: i % 2 ? 3 : -3 }} animate={{ x: 0, rotate: i % 2 ? 2 : -2 }} className="flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-[12.5px] font-bold text-amber-900">
                      <FileText size={13} /> {f}
                      {k !== 1 && i === 0 && <span className="ml-auto rounded bg-rose-100 px-1 font-mono text-[10px] text-rose-700">old?</span>}
                    </motion.div>
                  ))}
                </div>
              </div>
            ))}
            <p className="text-[13px] font-bold text-rose-700 @md:col-span-3">Another engineer may accidentally use an outdated version.</p>
          </motion.div>
        ) : (
          <motion.div key="p" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid items-center gap-4 @lg:grid-cols-[200px_minmax(0,1fr)]">
            <div className="mx-auto grid h-40 w-40 place-items-center rounded-[28px] bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-[0_20px_40px_-20px_rgba(37,99,235,.8)]">
              <div className="text-center">
                <Database size={38} className="mx-auto" />
                <div className="mt-1 text-[15px] font-black">PLM</div>
                <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-cyan-100">
                  <Lock size={11} /> controlled access
                </div>
              </div>
            </div>
            <div className="grid gap-1.5 @md:grid-cols-2">
              {FILES.map((f, i) => (
                <motion.div key={f} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }} className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[13px] font-bold text-blue-900">
                  <FileText size={14} /> {f}
                  <span className="ml-auto rounded bg-emerald-100 px-1 font-mono text-[10px] text-emerald-700">controlled</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Panel>
  );
}

/* ───────── 3.3 shaft 30 → 32 mm ───────── */

export function ShaftRevision() {
  const [mode, setMode] = useState<'old' | 'plm'>('old');
  const used = mode === 'old' ? 30 : 32;
  const ok = used === 32;
  const shaft = (d: number, color: string, label: string) => (
    <svg viewBox="0 0 260 110" className="w-full">
      <rect x={30} y={55 - d} width={200} height={d * 2} rx={4} fill={color} stroke={ink} strokeWidth={1.5} />
      <line x1={22} y1={55} x2={238} y2={55} stroke="#94a3b8" strokeDasharray="8 3 2 3" />
      <line x1={244} y1={55 - d} x2={244} y2={55 + d} stroke="#2563eb" strokeWidth={1.3} />
      <path d={`M240 ${55 - d + 6} L244 ${55 - d} L248 ${55 - d + 6}`} fill="none" stroke="#2563eb" />
      <path d={`M240 ${55 + d - 6} L244 ${55 + d} L248 ${55 + d - 6}`} fill="none" stroke="#2563eb" />
      <text x={130} y={104} textAnchor="middle" fontSize={13} fontWeight={900} fill={ink}>
        {label}
      </text>
    </svg>
  );
  return (
    <Panel size="lg" title="Shaft drawing · Ø30 mm modified to Ø32 mm" right={<Toggle value={mode} onChange={setMode} options={[['old', 'No revision control'], ['plm', 'With PLM release']]} />}>
      <div className="grid items-center gap-3 @lg:grid-cols-[1fr_auto_1fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-3">
          <div className="mb-1 font-mono text-[11.5px] font-extrabold uppercase text-blue-600">Latest approved drawing</div>
          {shaft(32, '#dbeafe', 'Ø 32 mm')}
        </div>
        <div className="text-center font-mono text-[12px] font-black text-slate-400">PRODUCTION USES →</div>
        <motion.div key={mode} initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={`rounded-2xl border p-3 ${ok ? 'border-emerald-300 bg-emerald-50' : 'border-rose-300 bg-rose-50'}`}>
          <div className={`mb-1 flex items-center gap-1 font-mono text-[11.5px] font-extrabold uppercase ${ok ? 'text-emerald-700' : 'text-rose-700'}`}>
            {ok ? <CheckCircle2 size={14} /> : <XCircle size={14} />} {ok ? 'Correct component' : 'Incorrect component'}
          </div>
          {shaft(used, ok ? '#bbf7d0' : '#fecaca', `Ø ${used} mm`)}
        </motion.div>
      </div>
      <p className="mt-3 text-[13.5px] text-slate-600">
        {ok
          ? 'With proper PLM revision control and drawing release procedures, the latest approved drawing can be identified and used.'
          : 'If the production team continues using the old 30 mm drawing, incorrect components may be manufactured.'}
      </p>
    </Panel>
  );
}

/* ───────── 3.4 change broadcast ───────── */

export function ChangeBroadcast() {
  const depts = [
    { n: 'Purchase', icon: ShoppingCart, t: 'Must know about the new material requirement.' },
    { n: 'Production', icon: Factory, t: 'Must update the manufacturing process.' },
    { n: 'Quality', icon: ShieldCheck, t: 'Must update the inspection requirements.' },
  ];
  const { ref, i, playing, setPlaying } = useAutoStep(4, 1300);
  return (
    <div ref={ref}>
      <Panel size="md" title="Machine plate thickness 10 mm → 12 mm" right={<PlayBtn playing={playing} onToggle={() => setPlaying(!playing)} />}>
        <div className="grid items-center gap-4 @lg:grid-cols-[180px_minmax(0,1fr)]">
          <div className="rounded-2xl bg-[#0b2545] p-4 text-center text-white">
            <div className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-cyan-300">Design engineer</div>
            <svg viewBox="0 0 140 60" className="my-2 w-full">
              <motion.rect x={10} y={20} width={120} height={20} initial={false} animate={{ height: i > 0 ? 24 : 20, y: i > 0 ? 18 : 20 }} fill="#38bdf8" rx={2} />
            </svg>
            <div className="text-[15px] font-black">
              <span className="text-slate-400 line-through">10 mm</span> → 12 mm
            </div>
            <div className="mt-1 text-[11px] text-cyan-200">approved change</div>
          </div>
          <div className="space-y-2">
            {depts.map((d, k) => {
              const got = i > k;
              return (
                <div key={d.n} className={`plm-node flex items-center gap-3 rounded-2xl border px-3 py-2.5 ${got ? 'is-on' : 'border-slate-200 bg-white'}`}>
                  <span className={`grid h-9 w-9 flex-none place-items-center rounded-xl ${got ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                    <d.icon size={17} />
                  </span>
                  <div className="flex-1">
                    <div className="text-[14.5px] font-black text-[#0b2545]">{d.n} department</div>
                    <div className="text-[13px] text-slate-600">{d.t}</div>
                  </div>
                  {got ? <CheckCircle2 size={19} className="text-emerald-500" /> : <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />}
                </div>
              );
            })}
          </div>
        </div>
      </Panel>
    </div>
  );
}

/* ───────── 3.5 development time bars ───────── */

export const TIME_ROWS: [string, number, number][] = [
  ['Searching for drawings', 3, 1],
  ['Design coordination', 5, 2],
  ['Change communication', 4, 1],
  ['Document approval', 3, 1],
];

export function TimeBars() {
  const [show, setShow] = useState<'both' | 'without' | 'with'>('both');
  const max = 5;
  const tw = TIME_ROWS.reduce((a, r) => a + r[1], 0);
  const tp = TIME_ROWS.reduce((a, r) => a + r[2], 0);
  return (
    <Panel size="md" title="Two companies developing the same industrial pump" right={<Toggle value={show} onChange={setShow} options={[['both', 'Compare'], ['without', 'Without PLM'], ['with', 'With PLM']]} />}>
      <div className="space-y-3">
        {TIME_ROWS.map(([a, w, p], k) => (
          <div key={a} className="grid items-center gap-2 @md:grid-cols-[190px_minmax(0,1fr)]">
            <div className="text-[13.5px] font-extrabold text-slate-700">{a}</div>
            <div className="space-y-1">
              {show !== 'with' && (
                <div className="flex items-center gap-2">
                  <motion.div initial={{ width: 0 }} whileInView={{ width: `${(w / max) * 100}%` }} viewport={{ once: true }} transition={{ delay: k * 0.1, duration: 0.6 }} className="h-4 rounded-md bg-gradient-to-r from-rose-400 to-rose-300" />
                  <span className="flex-none font-mono text-[12px] font-black text-rose-700">{w} d</span>
                </div>
              )}
              {show !== 'without' && (
                <div className="flex items-center gap-2">
                  <motion.div initial={{ width: 0 }} whileInView={{ width: `${(p / max) * 100}%` }} viewport={{ once: true }} transition={{ delay: 0.2 + k * 0.1, duration: 0.6 }} className="h-4 rounded-md bg-gradient-to-r from-blue-600 to-cyan-400" />
                  <span className="flex-none font-mono text-[12px] font-black text-blue-700">{p} d</span>
                </div>
              )}
            </div>
          </div>
        ))}
        <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-3 text-[13px] font-bold">
          <span className="flex items-center gap-1.5 text-rose-700">
            <span className="h-3 w-3 rounded bg-rose-400" /> Without organized PLM · total {tw} days
          </span>
          <span className="flex items-center gap-1.5 text-blue-700">
            <span className="h-3 w-3 rounded bg-blue-600" /> With effective PLM · total {tp} days
          </span>
        </div>
        <p className="text-[12.5px] italic text-slate-500">Illustrative figures for educational understanding, not measured industry benchmarks.</p>
      </div>
    </Panel>
  );
}

/* ───────── 3.6 quality spec sheet ───────── */

export function QualitySpec() {
  const items = ['Component dimensions', 'Material specifications', 'Surface finish requirements', 'Heat treatment requirements', 'Geometrical tolerances', 'Inspection methods'];
  const { ref, i } = useAutoStep(items.length + 1, 700, false);
  return (
    <div ref={ref} className="max-w-xl rounded-2xl border border-slate-300 bg-white shadow-[0_20px_40px_-28px_rgba(15,40,80,.6)]">
      <div className="rounded-t-2xl bg-[#0b2545] px-4 py-2.5 font-mono text-[12.5px] font-black tracking-wider text-white">PRECISION AUTOMOTIVE COMPONENT · DEFINED BY ENGINEERING</div>
      {items.map((x, k) => (
        <div key={x} className="flex items-center gap-3 border-t border-slate-100 px-4 py-2">
          <motion.span animate={{ scale: k < i ? 1 : 0.6, opacity: k < i ? 1 : 0.3 }}>
            <CheckCircle2 size={18} className="text-emerald-500" />
          </motion.span>
          <span className="text-[14.5px] font-bold text-slate-800">{x}</span>
        </div>
      ))}
      <div className="rounded-b-2xl bg-emerald-50 px-4 py-2 text-[13px] font-bold text-emerald-800">Production and quality teams work to the approved requirements.</div>
    </div>
  );
}

/* ───────── 3.8 global collaboration ───────── */

export function GlobalTeams() {
  const sites = [
    { c: 'India', r: 'Design team', x: 372, y: 128 },
    { c: 'Germany', r: 'Manufacturing plant', x: 270, y: 70 },
    { c: 'Japan', r: 'Component supplier', x: 470, y: 92 },
    { c: 'USA', r: 'Testing team', x: 96, y: 86 },
  ];
  const hub = { x: 290, y: 175 };
  return (
    <Panel size="md" title="An automobile company working across countries">
      <svg viewBox="0 0 560 240" className="w-full">
        <defs>
          <pattern id="dots" width="10" height="10" patternUnits="userSpaceOnUse">
            <circle cx={2} cy={2} r={1.2} fill="#cfe0f5" />
          </pattern>
        </defs>
        <rect x={0} y={0} width={560} height={240} rx={16} fill="url(#dots)" />
        {sites.map((s) => (
          <path key={s.c} d={`M${hub.x} ${hub.y} Q ${(hub.x + s.x) / 2} ${Math.min(hub.y, s.y) - 40} ${s.x} ${s.y}`} fill="none" stroke="#06b6d4" strokeWidth={2} className="plm-flow" />
        ))}
        <circle cx={hub.x} cy={hub.y} r={30} fill="#2563eb" />
        <text x={hub.x} y={hub.y + 5} textAnchor="middle" fontSize={14} fontWeight={900} fill="#fff">
          PLM
        </text>
        <text x={hub.x} y={hub.y + 48} textAnchor="middle" fontSize={10.5} fontWeight={800} fill="#475569">
          common product information · access permissions
        </text>
        {sites.map((s, k) => (
          <motion.g key={s.c} initial={{ opacity: 0, scale: 0.8 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: k * 0.12 }} style={{ transformOrigin: `${s.x}px ${s.y}px` }}>
            <rect x={s.x - 62} y={s.y - 22} width={124} height={44} rx={12} fill="#fff" stroke="#93c5fd" strokeWidth={1.5} />
            <text x={s.x} y={s.y - 4} textAnchor="middle" fontSize={12.5} fontWeight={900} fill={ink}>
              {s.c}
            </text>
            <text x={s.x} y={s.y + 12} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#2563eb">
              {s.r}
            </text>
          </motion.g>
        ))}
        <foreignObject x={20} y={196} width={20} height={20}>
          <div style={{ color: '#94a3b8' }}>
            <Globe2 size={18} />
          </div>
        </foreignObject>
      </svg>
    </Panel>
  );
}

/* ───────── 4.3 catch it early ───────── */

export function CatchEarly() {
  const [when, setWhen] = useState<'design' | 'mass'>('design');
  const n = when === 'design' ? 1 : 24;
  return (
    <Panel size="md" title="When is a dimensional issue found?" right={<Toggle value={when} onChange={setWhen} options={[['design', 'During design validation'], ['mass', 'After mass production']]} />}>
      <div className="grid items-center gap-4 @lg:grid-cols-[minmax(0,1fr)_220px]">
        <div className="flex min-h-[120px] flex-wrap content-center gap-1.5">
          {Array.from({ length: n }).map((_, k) => (
            <motion.div key={`${when}${k}`} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: k * 0.03 }} className={`grid h-9 w-9 place-items-center rounded-lg border-2 ${when === 'design' ? 'border-amber-400 bg-amber-50' : 'border-rose-400 bg-rose-50'}`}>
              <XCircle size={16} className={when === 'design' ? 'text-amber-500' : 'text-rose-500'} />
            </motion.div>
          ))}
        </div>
        <p className="text-[14px] leading-relaxed text-slate-700">
          {when === 'design' ? (
            <>
              <b className="text-emerald-700">Found in design validation:</b> only the design needs correcting — no batch of incorrect parts is produced.
            </>
          ) : (
            <>
              <b className="text-rose-700">Found after mass production:</b> a large batch of incorrect components has already been manufactured.
            </>
          )}
        </p>
      </div>
    </Panel>
  );
}

/* ───────── 5.3 balance ───────── */

export const ADV_SUMMARY = ['Centralized information', 'Better collaboration', 'Improved productivity', 'Better traceability', 'Reduced duplication', 'Improved quality management', 'Faster product development'];
export const DIS_SUMMARY = ['Initial investment', 'Training costs', 'Implementation complexity', 'Data migration challenges', 'Employee resistance', 'Maintenance requirements', 'Security risks'];

export function Balance() {
  const [hi, setHi] = useState<number | null>(null);
  return (
    <Panel size="md" title="Advantages vs disadvantages — row by row">
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-emerald-600 px-3 py-2 text-center text-[13.5px] font-black text-white">Advantages</div>
        <div className="rounded-xl bg-rose-600 px-3 py-2 text-center text-[13.5px] font-black text-white">Disadvantages</div>
        {ADV_SUMMARY.map((a, k) => (
          <div key={a} className="contents" onMouseEnter={() => setHi(k)} onMouseLeave={() => setHi(null)}>
            <motion.div initial={{ opacity: 0, x: -12 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: k * 0.05 }} className={`rounded-xl border px-3 py-2 text-[13.5px] font-bold transition ${hi === k ? 'border-emerald-400 bg-emerald-100 text-emerald-900' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
              + {a}
            </motion.div>
            <motion.div initial={{ opacity: 0, x: 12 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: k * 0.05 }} className={`rounded-xl border px-3 py-2 text-[13.5px] font-bold transition ${hi === k ? 'border-rose-400 bg-rose-100 text-rose-900' : 'border-rose-200 bg-rose-50 text-rose-800'}`}>
              − {DIS_SUMMARY[k]}
            </motion.div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

export function FourPillars() {
  const p = ['Technology', 'People', 'Processes', 'Data management'];
  return (
    <div className="rounded-2xl border border-blue-200 bg-gradient-to-b from-white to-blue-50 p-4">
      <div className="mx-auto mb-2 w-fit rounded-xl bg-[#0b2545] px-5 py-2 text-[14px] font-black text-white">Successful PLM</div>
      <div className="grid grid-cols-2 gap-2 @md:grid-cols-4">
        {p.map((x, k) => (
          <motion.div key={x} initial={{ height: 0, opacity: 0 }} whileInView={{ height: 'auto', opacity: 1 }} viewport={{ once: true }} transition={{ delay: k * 0.1 }} className="overflow-hidden rounded-xl border border-blue-200 bg-white px-2 py-5 text-center text-[14px] font-black text-blue-800 shadow-sm">
            {x}
          </motion.div>
        ))}
      </div>
      <div className="mx-auto mt-2 h-2 rounded-full bg-gradient-to-r from-blue-600 to-cyan-500" />
      <div className="mt-2 text-center text-[13px] font-bold text-slate-600">Proper planning and implementation</div>
    </div>
  );
}
