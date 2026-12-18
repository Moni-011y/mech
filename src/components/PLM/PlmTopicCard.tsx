import { motion } from 'framer-motion';
import { RefreshCcw } from 'lucide-react';
import { STAGES } from './outline';

/** Topics hub card for Product Lifecycle Management — same frame as the other topic cards. */
export default function PlmTopicCard({ onOpen, className = '' }: { onOpen: () => void; className?: string }) {
  const R = 46;
  return (
    <div
      role="link"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => e.key === 'Enter' && onOpen()}
      className={`plm-card group relative flex cursor-pointer flex-col justify-between space-y-3 overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-blue-300 hover:shadow-md ${className}`}
    >
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="grid h-11 w-11 place-items-center rounded-xl border border-blue-100 bg-gradient-to-br from-blue-50 to-cyan-50 text-blue-600">
            <RefreshCcw size={20} />
          </span>
          <span className="rounded-md border border-cyan-200 bg-cyan-50 px-2.5 py-1 font-mono text-[10px] font-bold text-cyan-700">NEW · 7 CHAPTERS</span>
        </div>
        <h3 className="font-tech text-lg font-bold text-slate-900 transition group-hover:text-blue-600">PRODUCT LIFECYCLE MANAGEMENT</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          Understand how a product moves from initial concept to design, manufacturing, servicing, and end-of-life management.
        </p>
      </div>

      {/* mini lifecycle ring */}
      <div className="plm-card-art my-1 flex h-32 items-center justify-center rounded-xl border border-slate-200">
        <svg viewBox="0 0 220 128" className="h-full w-full" aria-hidden>
          <circle cx={110} cy={64} r={R} fill="none" stroke="#dbe7f6" strokeWidth={10} />
          <motion.circle
            cx={110}
            cy={64}
            r={R}
            fill="none"
            stroke="url(#plmRing)"
            strokeWidth={10}
            strokeLinecap="round"
            strokeDasharray={`${2 * Math.PI * R * 0.22} ${2 * Math.PI * R}`}
            animate={{ rotate: 360 }}
            transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
            style={{ transformOrigin: '110px 64px' }}
          />
          <defs>
            <linearGradient id="plmRing" x1="0" x2="1">
              <stop offset="0" stopColor="#2563eb" />
              <stop offset="1" stopColor="#06b6d4" />
            </linearGradient>
          </defs>
          {STAGES.map((s, i) => {
            const a = (i / STAGES.length) * Math.PI * 2 - Math.PI / 2;
            const x = 110 + R * Math.cos(a);
            const y = 64 + R * Math.sin(a);
            return (
              <g key={s.short}>
                <circle cx={x} cy={y} r={11} fill="#fff" stroke="#93c5fd" strokeWidth={1.5} />
                <text x={x} y={y + 3.5} textAnchor="middle" fontSize={10} fontWeight={900} fill="#1d4ed8" fontFamily="ui-monospace, monospace">
                  {i + 1}
                </text>
              </g>
            );
          })}
          <text x={110} y={61} textAnchor="middle" fontSize={15} fontWeight={900} fill="#0b2545">
            PLM
          </text>
          <text x={110} y={75} textAnchor="middle" fontSize={7.5} fontWeight={800} fill="#64748b" letterSpacing=".08em">
            6 STAGES
          </text>
          {[
            [18, 'Idea'],
            [202, 'Design'],
          ].map(([x, t]) => (
            <text key={t as string} x={x as number} y={20} textAnchor={x === 18 ? 'start' : 'end'} fontSize={8.5} fontWeight={800} fill="#94a3b8" fontFamily="ui-monospace, monospace">
              {t}
            </text>
          ))}
          <text x={18} y={118} fontSize={8.5} fontWeight={800} fill="#94a3b8" fontFamily="ui-monospace, monospace">
            End-of-life
          </text>
          <text x={202} y={118} textAnchor="end" fontSize={8.5} fontWeight={800} fill="#94a3b8" fontFamily="ui-monospace, monospace">
            Manufacture
          </text>
        </svg>
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 pt-3 font-mono text-xs font-semibold text-blue-600">
        <span>INTERACTIVE LEARNING MODULE</span>
        <span className="transition-transform group-hover:translate-x-1">→</span>
      </div>
    </div>
  );
}
