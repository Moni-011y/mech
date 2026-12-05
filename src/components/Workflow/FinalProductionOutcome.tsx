import { motion } from 'framer-motion';
import { JITTER_EASE, MagneticButton } from '../Motion/MotionPrimitives';

interface FinalProductionOutcomeProps {
  onReplay: () => void;
  onExploreStage: (stageId: number) => void;
}

export default function FinalProductionOutcome({
  onReplay,
  onExploreStage,
}: FinalProductionOutcomeProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.55, ease: JITTER_EASE }}
      className="relative rounded-2xl border-2 border-emerald-300 bg-gradient-to-br from-white via-emerald-50/30 to-cyan-50/50 p-6 sm:p-10 shadow-xl overflow-hidden"
    >
      {/* Subtle blueprint dot grid */}
      <div
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(#0891b2 0.8px, transparent 0.8px)',
          backgroundSize: '20px 20px',
        }}
      />

      <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8">
        {/* Left: Completed Precision Product Assembly Animation */}
        <div className="w-full lg:w-5/12 flex flex-col items-center justify-center">
          <div className="relative w-64 h-52 rounded-2xl bg-white border border-slate-200 shadow-md flex items-center justify-center overflow-hidden">
            <svg viewBox="0 0 240 180" className="w-full h-full">
              {/* Outer pitch reference */}
              <motion.circle
                cx="120"
                cy="90"
                r="66"
                stroke="#0891b2"
                strokeWidth="1"
                strokeDasharray="4 5"
                fill="none"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.0, ease: JITTER_EASE }}
              />

              {/* Rotating Completed Gear Assembly */}
              <motion.g
                animate={{ rotate: 360 }}
                transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
                style={{ transformOrigin: '120px 90px' }}
              >
                <circle cx="120" cy="90" r="46" fill="#dbeafe" stroke="#2563eb" strokeWidth="2.5" />
                {Array.from({ length: 14 }).map((_, i) => (
                  <rect
                    key={i}
                    x="114.5"
                    y="33"
                    width="11"
                    height="14"
                    rx="2"
                    fill="#2563eb"
                    transform={`rotate(${(i * 360) / 14} 120 90)`}
                  />
                ))}
                <circle cx="120" cy="90" r="20" fill="#ffffff" stroke="#0891b2" strokeWidth="2.5" />
                <circle cx="120" cy="90" r="9" fill="#ecfeff" stroke="#0e7490" strokeWidth="2" />
              </motion.g>

              {/* Animated Verification Badge */}
              <motion.g
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.4, duration: 0.4, ease: JITTER_EASE }}
              >
                <circle cx="188" cy="36" r="16" fill="#10b981" />
                <path
                  d="M181 36 L186 41 L196 31"
                  stroke="#ffffff"
                  strokeWidth="3"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </motion.g>
            </svg>
          </div>

          <div className="mt-3 flex items-center gap-2 text-[11px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            All 11 Engineering Stages Validated
          </div>
        </div>

        {/* Right: Release Messaging & Actions */}
        <div className="w-full lg:w-7/12 space-y-4 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs font-mono font-bold uppercase tracking-wider">
            ✓ Final Production Outcome
          </div>

          <h3 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-tech">
            ENGINEERING DESIGN COMPLETED
          </h3>

          <p className="text-base font-bold text-cyan-700">
            Commercial Production Release
          </p>

          <p className="text-sm text-slate-600 leading-relaxed max-w-xl mx-auto lg:mx-0">
            &ldquo;From customer requirements to a validated, production-ready engineering solution.&rdquo;
          </p>

          <div className="flex flex-wrap justify-center lg:justify-start gap-3 pt-2">
            <MagneticButton>
              <button
                onClick={onReplay}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition flex items-center gap-2"
              >
                <span>↻</span>
                <span>Replay Engineering Journey</span>
              </button>
            </MagneticButton>
            <button
              onClick={() => onExploreStage(1)}
              className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 hover:border-cyan-300 text-xs font-bold shadow-xs transition"
            >
              Inspect From Stage 01
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
