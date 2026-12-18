import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Cog, Factory, FlaskConical, Lightbulb, PenTool, Pause, Play, Recycle, Wrench } from 'lucide-react';
import { STAGES } from '../outline';

const ICONS = [Lightbulb, PenTool, FlaskConical, Factory, Wrench, Recycle];

/** §1.2 water-pump example, one line per stage */
export const PUMP_STAGES = [
  ['Idea', 'The company identifies a need for a low-cost, energy-efficient water pump.'],
  ['Design', 'Engineers create the pump design using CAD software.'],
  ['Development', 'Engineers manufacture a prototype and test its performance.'],
  ['Manufacturing', 'The company starts mass production.'],
  ['Service', 'Customers purchase the pump, and the company provides maintenance and spare parts.'],
  ['Disposal', 'When the pump reaches the end of its useful life, its materials are recycled or disposed of responsibly.'],
];

function arcPath(cx: number, cy: number, r1: number, r2: number, a0: number, a1: number) {
  const p = (r: number, a: number) => `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${p(r2, a0)} A${r2},${r2} 0 ${large} 1 ${p(r2, a1)} L${p(r1, a1)} A${r1},${r1} 0 ${large} 0 ${p(r1, a0)} Z`;
}

/** Interactive circular diagram of the six lifecycle stages. */
export function LifecycleWheel({ details = PUMP_STAGES, title = 'Example: Manufacturing a Water Pump' }: { details?: string[][]; title?: string }) {
  const [sel, setSel] = useState(0);
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!auto) return;
    const t = window.setInterval(() => setSel((s) => (s + 1) % 6), 3200);
    return () => window.clearInterval(t);
  }, [auto]);
  const cx = 160;
  const cy = 160;
  const gap = 0.035;
  const Icon = ICONS[sel];
  return (
    <div className="@container"><div className="grid items-center gap-4 @xl:grid-cols-[minmax(0,240px)_minmax(0,1fr)] @xl:gap-6">
      <svg viewBox="0 0 320 320" className="mx-auto w-full max-w-[220px]" role="img" aria-label="Six-stage product lifecycle">
        <defs>
          <linearGradient id="lcOn" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#2563eb" />
            <stop offset="1" stopColor="#06b6d4" />
          </linearGradient>
        </defs>
        <circle cx={cx} cy={cy} r={150} fill="#f4f9ff" />
        {STAGES.map((s, i) => {
          const a0 = (i / 6) * Math.PI * 2 - Math.PI / 2 - Math.PI / 6 + gap;
          const a1 = ((i + 1) / 6) * Math.PI * 2 - Math.PI / 2 - Math.PI / 6 - gap;
          const am = (a0 + a1) / 2;
          const on = i === sel;
          const I = ICONS[i];
          const ix = cx + 112 * Math.cos(am);
          const iy = cy + 112 * Math.sin(am);
          return (
            <g
              key={s.short}
              role="button"
              tabIndex={0}
              aria-label={`Stage ${i + 1}: ${s.title}`}
              onClick={() => {
                setSel(i);
                setAuto(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setSel(i);
                  setAuto(false);
                }
              }}
              style={{ cursor: 'pointer', outline: 'none' }}
            >
              <motion.path
                d={arcPath(cx, cy, 80, on ? 148 : 142, a0, a1)}
                fill={on ? 'url(#lcOn)' : '#ffffff'}
                stroke={on ? '#1d4ed8' : '#c7dbf5'}
                strokeWidth={1.5}
                animate={{ opacity: 1 }}
                style={{ filter: on ? 'drop-shadow(0 6px 12px rgba(37,99,235,.35))' : undefined }}
              />
              <foreignObject x={ix - 13} y={iy - 22} width={26} height={26} style={{ pointerEvents: 'none' }}>
                <div style={{ display: 'grid', placeItems: 'center', width: 26, height: 26, color: on ? '#fff' : '#2563eb' }}>
                  <I size={18} />
                </div>
              </foreignObject>
              <text x={ix} y={iy + 16} textAnchor="middle" fontSize={10.5} fontWeight={900} fill={on ? '#fff' : '#0b2545'} style={{ pointerEvents: 'none' }}>
                {i + 1}. {s.short}
              </text>
            </g>
          );
        })}
        {/* flow arrows between segments */}
        <circle cx={cx} cy={cy} r={74} fill="#fff" stroke="#dbe7f6" />
        <motion.circle
          cx={cx}
          cy={cy}
          r={74}
          fill="none"
          stroke="#06b6d4"
          strokeWidth={3}
          strokeLinecap="round"
          strokeDasharray={`28 ${2 * Math.PI * 74}`}
          animate={{ rotate: 360 }}
          transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
          style={{ transformOrigin: `${cx}px ${cy}px` }}
        />
        <text x={cx} y={cy - 6} textAnchor="middle" fontSize={22} fontWeight={900} fill="#0b2545">
          PLM
        </text>
        <text x={cx} y={cy + 13} textAnchor="middle" fontSize={9.5} fontWeight={800} fill="#64748b" letterSpacing=".08em">
          PRODUCT LIFECYCLE
        </text>
      </svg>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="font-mono text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-slate-500">{title}</div>
          <button type="button" className="sm-chip !py-1" onClick={() => setAuto(!auto)} aria-label={auto ? 'Pause stage tour' : 'Play stage tour'}>
            {auto ? <Pause size={13} /> : <Play size={13} />} {auto ? 'Pause' : 'Play'}
          </button>
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={sel} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }} className="rounded-xl border border-blue-200 bg-gradient-to-br from-white to-blue-50 p-3.5">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 text-white">
                <Icon size={18} />
              </span>
              <div>
                <div className="font-mono text-[11.5px] font-extrabold uppercase tracking-wider text-blue-600">Stage {sel + 1}</div>
                <div className="text-[15.5px] font-black text-[#0b2545]">{STAGES[sel].title}</div>
              </div>
            </div>
            <p className="mt-2.5 text-[14.5px] leading-relaxed text-slate-700">
              <b>{details[sel][0]}: </b>
              {details[sel][1]}
            </p>
          </motion.div>
        </AnimatePresence>
        <div className="hidden flex-wrap gap-1.5 @xl:flex">
          {STAGES.map((s, i) => (
            <button
              key={s.short}
              type="button"
              onClick={() => {
                setSel(i);
                setAuto(false);
              }}
              className={`sm-step ${i === sel ? 'is-on' : ''}`}
            >
              <span className="sm-step-n">{i + 1}</span>
              {s.short}
            </button>
          ))}
        </div>
      </div>
    </div>
    </div>
  );
}

/** compact horizontal stage strip — highlights one stage (Chapter 6 header) */
export function StageStrip({ active }: { active: number }) {
  return (
    <div className="grid grid-cols-3 gap-1.5 @md:grid-cols-6">
      {STAGES.map((s, i) => {
        const I = ICONS[i];
        const on = i === active;
        const past = i < active;
        return (
          <div
            key={s.short}
            className={`plm-node flex flex-col items-center gap-1 rounded-xl border px-1.5 py-2 text-center ${on ? 'is-on' : past ? 'border-blue-100 bg-blue-50/50' : 'border-slate-200 bg-white'}`}
          >
            <I size={17} className={on ? 'text-blue-600' : past ? 'text-blue-400' : 'text-slate-400'} />
            <span className={`text-[11.5px] font-extrabold leading-tight ${on ? 'text-[#0b2545]' : 'text-slate-500'}`}>
              {i + 1}. {s.short}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export { Cog };
