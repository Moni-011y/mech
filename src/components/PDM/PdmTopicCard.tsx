import { motion } from 'framer-motion';
import { Database } from 'lucide-react';

/** Topics hub card for Product Data Management: same frame as the other topic cards, with a mini vault and revisions. */
export default function PdmTopicCard({ onOpen, className = '' }: { onOpen: () => void; className?: string }) {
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
            <Database size={20} />
          </span>
          <span className="rounded-md border border-cyan-200 bg-cyan-50 px-2.5 py-1 font-mono text-[10px] font-bold text-cyan-700">NEW · 13 CHAPTERS</span>
        </div>
        <h3 className="font-tech text-lg font-bold text-slate-900 transition group-hover:text-blue-600">PRODUCT DATA MANAGEMENT</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          Data vault, check-in and check-out, revisions, BOM, ECR and ECO: how engineering data is stored, controlled and shared.
        </p>
      </div>

      <div className="plm-card-art my-1 flex h-32 items-center justify-center rounded-xl border border-slate-200">
        <svg viewBox="0 0 220 128" className="h-full w-full" aria-hidden>
          {/* vault */}
          <rect x={20} y={22} width={76} height={84} rx={8} fill="#1e293b" />
          <circle cx={58} cy={64} r={28} fill="#cbd5e1" stroke="#94a3b8" strokeWidth={3} />
          <motion.g animate={{ rotate: 360 }} transition={{ duration: 8, repeat: Infinity, ease: 'linear' }} style={{ transformOrigin: '58px 64px' }}>
            {[0, 120, 240].map((a) => (
              <line key={a} x1={58} y1={64} x2={58 + 16 * Math.cos((a * Math.PI) / 180)} y2={64 + 16 * Math.sin((a * Math.PI) / 180)} stroke="#475569" strokeWidth={3} strokeLinecap="round" />
            ))}
          </motion.g>
          <rect x={34} y={28} width={48} height={4} rx={2} fill="#22c55e" />
          {/* revisions */}
          {['A', 'B', 'C'].map((r, i) => (
            <motion.g key={r} initial={{ opacity: 0.35 }} animate={{ opacity: [0.35, 1, 0.35] }} transition={{ duration: 3, delay: i, repeat: Infinity }}>
              <rect x={116} y={26 + i * 28} width={84} height={22} rx={6} fill="#fff" stroke="#93c5fd" strokeWidth={1.5} />
              <text x={126} y={41 + i * 28} fontSize={10} fontWeight={900} fill="#1d4ed8" fontFamily="ui-monospace, monospace">
                REV {r}
              </text>
              <text x={192} y={41 + i * 28} textAnchor="end" fontSize={8.5} fontWeight={800} fill={i === 2 ? '#16a34a' : '#94a3b8'} fontFamily="ui-monospace, monospace">
                {i === 2 ? 'RELEASED' : 'HISTORY'}
              </text>
            </motion.g>
          ))}
        </svg>
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 pt-3 font-mono text-xs font-semibold text-blue-600">
        <span>INTERACTIVE LEARNING MODULE</span>
        <span className="transition-transform group-hover:translate-x-1">→</span>
      </div>
    </div>
  );
}
