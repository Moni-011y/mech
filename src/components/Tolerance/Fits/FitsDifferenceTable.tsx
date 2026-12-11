import { motion } from 'framer-motion';
import { ArrowLeftRight, Cylinder, MoveHorizontal, Settings, Wrench } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const COLUMNS = [
  { name: 'Clearance Fit', head: 'linear-gradient(180deg,#2f8cf5 0%,#1769e0 100%)', cell: 'rgba(239,246,255,0.92)' },
  { name: 'Transition Fit', head: 'linear-gradient(180deg,#14a3a3 0%,#0b7f86 100%)', cell: 'rgba(240,247,253,0.92)' },
  { name: 'Interference Fit', head: 'linear-gradient(180deg,#8b5cf6 0%,#6531d6 100%)', cell: 'rgba(244,241,253,0.95)' },
];

const ROWS: { icon: LucideIcon; label: string; values: [string, string, string] }[] = [
  { icon: Cylinder, label: 'Hole vs Shaft', values: ['Hole larger', 'May be larger\nor smaller', 'Shaft larger'] },
  { icon: ArrowLeftRight, label: 'Movement', values: ['Free Movement', 'Limited Movement', 'No Relative\nMovement'] },
  { icon: Wrench, label: 'Assembly', values: ['Easy', 'Moderate', 'Force Required'] },
  { icon: MoveHorizontal, label: 'Clearance', values: ['Always Positive', 'Positive or Negative', 'Always Negative'] },
  { icon: Settings, label: 'Application', values: ['Sliding / Rotating', 'Accurate Positioning', 'Tight Joining'] },
];

/** decorative steel gear in the corners (pure CSS gradient + lucide outline) */
function CornerGear({ className, size }: { className: string; size: number }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute ${className}`}>
      <Settings
        size={size}
        strokeWidth={1.4}
        className="text-slate-400/70 drop-shadow-[0_6px_10px_rgba(30,64,175,0.25)]"
        style={{ fill: 'url(#fits-gear-steel)' }}
      />
    </div>
  );
}

export default function FitsDifferenceTable() {
  return (
    <section
      className="relative overflow-hidden rounded-3xl border border-blue-100 px-3 pb-8 pt-8 sm:px-8"
      style={{
        background: 'radial-gradient(ellipse at 50% 0%, #f3f7ff 0%, #e4ecfb 55%, #d9e4f7 100%)',
      }}
    >
      {/* shared gradient for the gear fill */}
      <svg width="0" height="0" className="absolute">
        <defs>
          <linearGradient id="fits-gear-steel" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f1f5f9" />
            <stop offset="45%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#3b5b8f" />
          </linearGradient>
        </defs>
      </svg>

      {/* blueprint grid + faint drawing circles */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            'linear-gradient(rgba(59,130,246,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(59,130,246,0.07) 1px, transparent 1px)',
          backgroundSize: '34px 34px',
        }}
      />
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full border border-blue-300/30" />
      <div aria-hidden className="pointer-events-none absolute -right-6 -top-6 h-44 w-44 rounded-full border border-blue-300/25" />

      <CornerGear className="-left-8 -top-8 rotate-12" size={120} />
      <CornerGear className="left-16 -top-10" size={84} />
      <CornerGear className="-bottom-10 -right-6 -rotate-12" size={120} />

      {/* title pill */}
      <div className="relative mb-8 flex items-center justify-center gap-3">
        <span className="hidden h-px flex-1 bg-gradient-to-r from-transparent to-blue-900/60 sm:block" />
        <span className="hidden h-2 w-2 rounded-full bg-blue-900/70 sm:block" />
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
          className="flex items-center gap-3 rounded-full border border-blue-400/40 px-5 py-2.5 sm:gap-4 sm:px-9 sm:py-3.5"
          style={{
            background: 'linear-gradient(180deg,#1c3566 0%,#0b1d42 100%)',
            boxShadow: '0 0 0 3px rgba(59,130,246,0.18), 0 10px 30px -8px rgba(37,99,235,0.65), inset 0 1px 0 rgba(255,255,255,0.15)',
          }}
        >
          <Settings className="h-7 w-7 text-sky-300 drop-shadow-[0_0_8px_rgba(56,189,248,0.8)] sm:h-10 sm:w-10" strokeWidth={2.4} />
          <h3 className="whitespace-nowrap text-[20px] font-black tracking-tight text-white sm:text-[32px]">
            Difference Between <span className="italic text-cyan-300 drop-shadow-[0_0_10px_rgba(34,211,238,0.6)]">Fits</span>
          </h3>
        </motion.div>
        <span className="hidden h-2 w-2 rounded-full bg-blue-900/70 sm:block" />
        <span className="hidden h-px flex-1 bg-gradient-to-l from-transparent to-blue-900/60 sm:block" />
      </div>

      {/* table */}
      <div className="relative overflow-x-auto pb-1 [scrollbar-width:thin]">
        <div
          className="min-w-[720px] overflow-hidden rounded-2xl border border-white/80"
          style={{ boxShadow: '0 22px 45px -24px rgba(30,58,138,0.55)' }}
        >
          <table className="w-full border-collapse text-center">
            <thead>
              <tr>
                <th
                  className="w-[26%] px-4 py-4 text-[17px] font-extrabold text-white sm:text-[21px]"
                  style={{ background: 'linear-gradient(180deg,#1f3d72 0%,#132a55 100%)' }}
                >
                  Parameter
                </th>
                {COLUMNS.map((c) => (
                  <th
                    key={c.name}
                    className="border-l border-white/40 px-4 py-4 text-[17px] font-extrabold text-white sm:text-[21px]"
                    style={{ background: c.head, textShadow: '0 1px 2px rgba(0,0,0,0.25)' }}
                  >
                    {c.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map(({ icon: Icon, label, values }, ri) => (
                <motion.tr
                  key={label}
                  initial={{ opacity: 0, y: 8 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.3, delay: ri * 0.06 }}
                  className="border-t border-slate-300/60"
                >
                  <td className="bg-white/85 px-4 py-4 text-left sm:px-6">
                    <div className="flex items-center gap-4">
                      <Icon className="h-8 w-8 shrink-0 text-blue-700 sm:h-9 sm:w-9" strokeWidth={2} />
                      <span className="text-[15px] font-extrabold text-slate-900 sm:text-[18px]">{label}</span>
                    </div>
                  </td>
                  {values.map((v, ci) => (
                    <td
                      key={ci}
                      className="whitespace-pre-line border-l border-slate-300/60 px-4 py-4 text-[14.5px] font-semibold leading-tight text-slate-800 sm:text-[17px]"
                      style={{ background: COLUMNS[ci].cell }}
                    >
                      {v}
                    </td>
                  ))}
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
