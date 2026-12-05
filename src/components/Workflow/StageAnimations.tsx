import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { JITTER_EASE } from '../Motion/MotionPrimitives';

interface StageAnimationProps {
  stageId: number;
  compact?: boolean;
}

/** Smooth count-up hook for Stage 03 Engineering Calculations */
function useCountUp(target: number, durationMs = 1100, decimals = 2) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let start: number | null = null;
    let raf = 0;
    const step = (ts: number) => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / durationMs, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Number((target * eased).toFixed(decimals)));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs, decimals]);
  return val;
}

/**
 * Renders a unique, engineering-accurate animated SVG micro-scene
 * for each of the 11 Design Engineer Workflow stages.
 */
export function StageSceneAnimation({ stageId, compact = false }: StageAnimationProps) {
  const boxClass = compact
    ? 'w-full h-24 rounded-xl bg-slate-50/90 border border-slate-200/80 overflow-hidden relative flex items-center justify-center'
    : 'w-full h-56 sm:h-64 rounded-2xl bg-gradient-to-br from-slate-50 via-white to-blue-50/50 border border-slate-200 overflow-hidden relative flex items-center justify-center shadow-inner';

  return (
    <div key={stageId} className={boxClass}>
      {/* Subtle CAD dot backdrop */}
      <div
        className="absolute inset-0 opacity-25 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(#0891b2 0.7px, transparent 0.7px)',
          backgroundSize: '14px 14px',
        }}
      />
      <div className="relative z-10 w-full h-full flex items-center justify-center p-2">
        {stageId === 1 && <Stage01Scene compact={compact} />}
        {stageId === 2 && <Stage02Scene compact={compact} />}
        {stageId === 3 && <Stage03Scene compact={compact} />}
        {stageId === 4 && <Stage04Scene compact={compact} />}
        {stageId === 5 && <Stage05Scene compact={compact} />}
        {stageId === 6 && <Stage06Scene compact={compact} />}
        {stageId === 7 && <Stage07Scene compact={compact} />}
        {stageId === 8 && <Stage08Scene compact={compact} />}
        {stageId === 9 && <Stage09Scene compact={compact} />}
        {stageId === 10 && <Stage10Scene compact={compact} />}
        {stageId === 11 && <Stage11Scene compact={compact} />}
      </div>
    </div>
  );
}

/* ── STAGE 01: CUSTOMER REQUIREMENT (Digital Spec + Checklist + Blue Check) ── */
function Stage01Scene({ compact }: { compact: boolean }) {
  return (
    <svg viewBox="0 0 260 130" className={compact ? 'w-full h-full' : 'w-full max-w-sm h-full'}>
      {/* Document Card */}
      <motion.rect
        x="48"
        y="12"
        width="164"
        height="106"
        rx="8"
        fill="#ffffff"
        stroke="#cbd5e1"
        strokeWidth="1.5"
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4, ease: JITTER_EASE }}
      />
      <rect x="60" y="24" width="76" height="6" rx="3" fill="#0f172a" />
      <rect x="60" y="34" width="50" height="4" rx="2" fill="#94a3b8" />

      {/* Checklist items */}
      {[48, 66, 84].map((yPos, i) => (
        <motion.g
          key={yPos}
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, delay: 0.25 + i * 0.16, ease: JITTER_EASE }}
        >
          <rect x="60" y={yPos} width="10" height="10" rx="2.5" fill="#ecfeff" stroke="#0891b2" strokeWidth="1.4" />
          <path d={`M62.5 ${yPos + 5} L64.5 ${yPos + 7.2} L68 ${yPos + 3}`} stroke="#0891b2" strokeWidth="1.4" fill="none" />
          <rect x="76" y={yPos + 2} width={82 - i * 10} height="6" rx="3" fill="#e2e8f0" />
        </motion.g>
      ))}

      {/* Measurement Spec Pill */}
      <motion.g
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35, delay: 0.75, ease: JITTER_EASE }}
      >
        <rect x="60" y="100" width="94" height="12" rx="4" fill="#eff6ff" stroke="#bfdbfe" />
        <text x="66" y="108.5" fill="#1d4ed8" fontSize="7" fontFamily="monospace" fontWeight="bold">
          SPEC: Ø45.0 ±0.02 mm
        </text>
      </motion.g>

      {/* Blue Verification Checkmark */}
      <motion.g
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.35, delay: 0.9, ease: JITTER_EASE }}
      >
        <circle cx="192" cy="30" r="11" fill="#2563eb" />
        <path d="M187 30 L190.5 33.5 L197.5 26.5" stroke="#ffffff" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      </motion.g>
    </svg>
  );
}

/* ── STAGE 02: CONCEPT DEVELOPMENT (Progressive Sketches -> Selected Concept) ── */
function Stage02Scene({ compact }: { compact: boolean }) {
  return (
    <svg viewBox="0 0 260 130" className={compact ? 'w-full h-full' : 'w-full max-w-sm h-full'}>
      {/* Concept A (faded) */}
      <motion.g
        initial={{ opacity: 0, x: -12 }}
        animate={{ opacity: 0.55, x: 0 }}
        transition={{ duration: 0.4, ease: JITTER_EASE }}
      >
        <rect x="18" y="26" width="62" height="78" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeDasharray="3 3" />
        <circle cx="49" cy="60" r="16" stroke="#64748b" strokeWidth="1.5" fill="none" />
        <text x="31" y="94" fill="#64748b" fontSize="7" fontFamily="monospace">OPT A</text>
      </motion.g>

      {/* Concept B (Selected & Highlighted) */}
      <motion.g
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, delay: 0.25, ease: JITTER_EASE }}
      >
        <rect x="94" y="16" width="74" height="98" rx="8" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
        <motion.circle
          cx="131"
          cy="58"
          r="22"
          stroke="#0891b2"
          strokeWidth="2.2"
          fill="#ecfeff"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.8, delay: 0.35, ease: JITTER_EASE }}
        />
        <motion.circle
          cx="131"
          cy="58"
          r="9"
          stroke="#2563eb"
          strokeWidth="2"
          fill="#ffffff"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.6, delay: 0.55, ease: JITTER_EASE }}
        />
        <rect x="106" y="92" width="50" height="14" rx="4" fill="#2563eb" />
        <text x="112" y="101.5" fill="#ffffff" fontSize="7" fontFamily="monospace" fontWeight="bold">SELECTED</text>
      </motion.g>

      {/* Concept C (faded) */}
      <motion.g
        initial={{ opacity: 0, x: 12 }}
        animate={{ opacity: 0.55, x: 0 }}
        transition={{ duration: 0.4, delay: 0.15, ease: JITTER_EASE }}
      >
        <rect x="182" y="26" width="62" height="78" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeDasharray="3 3" />
        <polygon points="213,44 229,72 197,72" stroke="#64748b" strokeWidth="1.5" fill="none" />
        <text x="195" y="94" fill="#64748b" fontSize="7" fontFamily="monospace">OPT C</text>
      </motion.g>
    </svg>
  );
}

/* ── STAGE 03: DESIGN CALCULATION (Equations + Count-Up + Dimension Lines) ── */
function Stage03Scene({ compact }: { compact: boolean }) {
  const torque = useCountUp(148.5, 950, 1);
  const fos = useCountUp(2.45, 950, 2);

  return (
    <svg viewBox="0 0 260 130" className={compact ? 'w-full h-full' : 'w-full max-w-sm h-full'}>
      <rect x="20" y="14" width="220" height="102" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />

      {/* Equation Box */}
      <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
        <text x="34" y="34" fill="#0f172a" fontSize="10" fontFamily="monospace" fontWeight="bold">
          τ = (T · r) / J   |   σ_b = F·t / W
        </text>
      </motion.g>

      {/* Dimension Line */}
      <motion.line
        x1="34"
        y1="52"
        x2="224"
        y2="52"
        stroke="#0891b2"
        strokeWidth="1.5"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.7, delay: 0.2, ease: JITTER_EASE }}
      />
      <polygon points="34,52 41,49 41,55" fill="#0891b2" />
      <polygon points="224,52 217,49 217,55" fill="#0891b2" />

      {/* Count-Up Calculated Values */}
      <rect x="34" y="66" width="88" height="36" rx="6" fill="#eff6ff" stroke="#bfdbfe" />
      <text x="42" y="80" fill="#475569" fontSize="7" fontFamily="monospace">TORQUE (T)</text>
      <text x="42" y="95" fill="#1d4ed8" fontSize="11" fontFamily="monospace" fontWeight="bold">
        {torque} N·m
      </text>

      <rect x="134" y="66" width="90" height="36" rx="6" fill="#ecfeff" stroke="#a5f3fc" />
      <text x="142" y="80" fill="#475569" fontSize="7" fontFamily="monospace">SAFETY FACTOR</text>
      <text x="142" y="95" fill="#0e7490" fontSize="11" fontFamily="monospace" fontWeight="bold">
        FoS = {fos}
      </text>
    </svg>
  );
}

/* ── STAGE 04: 3D MODELING (Wireframe -> Solid + Rotation + Callouts) ── */
function Stage04Scene({ compact }: { compact: boolean }) {
  return (
    <svg viewBox="0 0 260 130" className={compact ? 'w-full h-full' : 'w-full max-w-sm h-full'}>
      {/* Rotating 3D-like Gear Assembly */}
      <motion.g
        animate={{ rotate: 360 }}
        transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
        style={{ transformOrigin: '130px 65px' }}
      >
        <motion.circle
          cx="130"
          cy="65"
          r="34"
          stroke="#2563eb"
          strokeWidth="2.5"
          fill="#dbeafe"
          initial={{ fillOpacity: 0, pathLength: 0 }}
          animate={{ fillOpacity: 0.7, pathLength: 1 }}
          transition={{ duration: 0.9, ease: JITTER_EASE }}
        />
        {Array.from({ length: 12 }).map((_, i) => (
          <rect
            key={i}
            x="125"
            y="22"
            width="10"
            height="12"
            rx="2"
            fill="#3b82f6"
            stroke="#1d4ed8"
            strokeWidth="1"
            transform={`rotate(${i * 30} 130 65)`}
          />
        ))}
        <circle cx="130" cy="65" r="12" fill="#ffffff" stroke="#0891b2" strokeWidth="2.5" />
      </motion.g>

      {/* Dimension Callout Pills */}
      <motion.g
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.5, duration: 0.4, ease: JITTER_EASE }}
      >
        <rect x="14" y="20" width="60" height="16" rx="4" fill="#ffffff" stroke="#cbd5e1" />
        <text x="20" y="30.5" fill="#0f172a" fontSize="7" fontFamily="monospace" fontWeight="bold">PCD Ø68</text>
      </motion.g>

      <motion.g
        initial={{ opacity: 0, x: 10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.65, duration: 0.4, ease: JITTER_EASE }}
      >
        <rect x="186" y="92" width="60" height="16" rx="4" fill="#ecfeff" stroke="#a5f3fc" />
        <text x="192" y="102.5" fill="#0e7490" fontSize="7" fontFamily="monospace" fontWeight="bold">SOLID CAD</text>
      </motion.g>
    </svg>
  );
}

/* ── STAGE 05: ENGINEERING DRAWING (Front, Top, Side + Section Hatching) ── */
function Stage05Scene({ compact }: { compact: boolean }) {
  return (
    <svg viewBox="0 0 260 130" className={compact ? 'w-full h-full' : 'w-full max-w-sm h-full'}>
      <rect x="16" y="10" width="228" height="110" rx="6" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.5" />

      {/* Front View */}
      <motion.g initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35 }}>
        <circle cx="64" cy="48" r="22" stroke="#0f172a" strokeWidth="1.6" fill="none" />
        <circle cx="64" cy="48" r="9" stroke="#0891b2" strokeWidth="1.4" fill="none" />
        <text x="48" y="80" fill="#64748b" fontSize="6.5" fontFamily="monospace">FRONT VIEW</text>
      </motion.g>

      {/* Section View with Hatching */}
      <motion.g
        initial={{ opacity: 0, x: 10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, delay: 0.25, ease: JITTER_EASE }}
      >
        <rect x="118" y="26" width="38" height="44" stroke="#0f172a" strokeWidth="1.6" fill="#f8fafc" />
        <line x1="118" y1="34" x2="128" y2="26" stroke="#2563eb" strokeWidth="1" />
        <line x1="118" y1="44" x2="138" y2="26" stroke="#2563eb" strokeWidth="1" />
        <line x1="118" y1="54" x2="148" y2="26" stroke="#2563eb" strokeWidth="1" />
        <line x1="126" y1="70" x2="156" y2="42" stroke="#2563eb" strokeWidth="1" />
        <rect x="118" y="42" width="38" height="12" fill="#ffffff" stroke="#0891b2" strokeWidth="1.2" />
        <text x="115" y="80" fill="#64748b" fontSize="6.5" fontFamily="monospace">SECTION A-A</text>
      </motion.g>

      {/* Title Block */}
      <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
        <rect x="166" y="88" width="72" height="26" fill="#eff6ff" stroke="#93c5fd" strokeWidth="1" />
        <text x="172" y="99" fill="#1e40af" fontSize="6.5" fontFamily="monospace" fontWeight="bold">ISO 128 · 3RD ANG</text>
        <text x="172" y="109" fill="#475569" fontSize="6" fontFamily="monospace">SCALE 1:1 · REV A</text>
      </motion.g>
    </svg>
  );
}

/* ── STAGE 06: GD&T APPLICATION (Datums + Feature Control Frame) ── */
function Stage06Scene({ compact }: { compact: boolean }) {
  return (
    <svg viewBox="0 0 260 130" className={compact ? 'w-full h-full' : 'w-full max-w-sm h-full'}>
      {/* Machined Part Outline */}
      <rect x="34" y="46" width="84" height="54" rx="4" fill="#f1f5f9" stroke="#334155" strokeWidth="1.8" />
      <circle cx="76" cy="73" r="14" fill="#ffffff" stroke="#0891b2" strokeWidth="2" />

      {/* Datum A Badge */}
      <motion.g initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <rect x="68" y="104" width="16" height="16" rx="2" fill="#fbbf24" stroke="#b45309" />
        <text x="72.5" y="115.5" fill="#0f172a" fontSize="9" fontFamily="monospace" fontWeight="bold">A</text>
      </motion.g>

      {/* Leader Line */}
      <motion.path
        d="M90 73 L128 40 L142 40"
        stroke="#0891b2"
        strokeWidth="1.6"
        fill="none"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.55, delay: 0.35, ease: JITTER_EASE }}
      />

      {/* Feature Control Frame */}
      <motion.g
        initial={{ opacity: 0, x: 10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, delay: 0.55, ease: JITTER_EASE }}
      >
        <rect x="142" y="26" width="102" height="28" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
        <line x1="168" y1="26" x2="168" y2="54" stroke="#0f172a" strokeWidth="1.4" />
        <line x1="208" y1="26" x2="208" y2="54" stroke="#0f172a" strokeWidth="1.4" />
        <line x1="226" y1="26" x2="226" y2="54" stroke="#0f172a" strokeWidth="1.4" />
        <text x="150" y="44" fill="#0891b2" fontSize="13" fontWeight="bold">⌖</text>
        <text x="172" y="43.5" fill="#0f172a" fontSize="9" fontFamily="monospace" fontWeight="bold">⌀0.05</text>
        <text x="213" y="43.5" fill="#b45309" fontSize="9" fontFamily="monospace" fontWeight="bold">A</text>
        <text x="231" y="43.5" fill="#b45309" fontSize="9" fontFamily="monospace" fontWeight="bold">B</text>
      </motion.g>

      {/* Extra GD&T Symbols */}
      <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.75 }}>
        <rect x="142" y="68" width="102" height="22" rx="4" fill="#ecfeff" stroke="#a5f3fc" />
        <text x="150" y="82" fill="#0e7490" fontSize="8" fontFamily="monospace" fontWeight="bold">
          ⏥ 0.02  |  ⊾ 0.03 A
        </text>
      </motion.g>
    </svg>
  );
}

/* ── STAGE 07: BOM CREATION (Exploded Parts + Progressive BOM Rows) ── */
function Stage07Scene({ compact }: { compact: boolean }) {
  return (
    <svg viewBox="0 0 260 130" className={compact ? 'w-full h-full' : 'w-full max-w-sm h-full'}>
      {/* Exploded Parts on Left */}
      <motion.rect
        x="22"
        y="32"
        width="26"
        height="26"
        rx="4"
        fill="#dbeafe"
        stroke="#2563eb"
        strokeWidth="1.6"
        initial={{ x: 18 }}
        animate={{ x: 0 }}
        transition={{ duration: 0.6, ease: JITTER_EASE }}
      />
      <motion.circle
        cx="72"
        cy="45"
        r="14"
        fill="#ecfeff"
        stroke="#0891b2"
        strokeWidth="1.6"
        initial={{ x: -12 }}
        animate={{ x: 0 }}
        transition={{ duration: 0.6, delay: 0.1, ease: JITTER_EASE }}
      />
      <motion.rect
        x="42"
        y="74"
        width="36"
        height="12"
        rx="3"
        fill="#fef3c7"
        stroke="#d97706"
        strokeWidth="1.5"
        initial={{ y: -12 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.6, delay: 0.2, ease: JITTER_EASE }}
      />

      {/* BOM Table on Right */}
      <rect x="106" y="16" width="136" height="98" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
      <rect x="106" y="16" width="136" height="20" rx="6" fill="#f1f5f9" />
      <text x="116" y="29" fill="#0f172a" fontSize="7.5" fontFamily="monospace" fontWeight="bold">
        PART #     COMPONENT      QTY
      </text>
      {[
        { y: 48, p: 'PRT-001', n: 'Pinion', q: '1' },
        { y: 68, p: 'PRT-002', n: 'Gear Hub', q: '1' },
        { y: 88, p: 'STD-014', n: 'Key DIN', q: '2' },
      ].map((r, i) => (
        <motion.g
          key={r.p}
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.35 + i * 0.18, duration: 0.35, ease: JITTER_EASE }}
        >
          <text x="116" y={r.y} fill="#2563eb" fontSize="7" fontFamily="monospace" fontWeight="bold">{r.p}</text>
          <text x="160" y={r.y} fill="#334155" fontSize="7" fontFamily="monospace">{r.n}</text>
          <text x="224" y={r.y} fill="#0f172a" fontSize="7" fontFamily="monospace" fontWeight="bold">{r.q}</text>
        </motion.g>
      ))}
    </svg>
  );
}

/* ── STAGE 08: ENGINEERING ANALYSIS (Force Arrows + Stress Heatmap) ── */
function Stage08Scene({ compact }: { compact: boolean }) {
  return (
    <svg viewBox="0 0 260 130" className={compact ? 'w-full h-full' : 'w-full max-w-sm h-full'}>
      <defs>
        <linearGradient id="feaStressGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="45%" stopColor="#f59e0b" />
          <stop offset="80%" stopColor="#06b6d4" />
          <stop offset="100%" stopColor="#2563eb" />
        </linearGradient>
      </defs>

      {/* Fixed Wall */}
      <rect x="34" y="34" width="12" height="68" fill="#cbd5e1" stroke="#475569" strokeWidth="1.5" />

      {/* Cantilever Beam with Animated Stress Gradient */}
      <motion.rect
        x="46"
        y="56"
        width="138"
        height="22"
        rx="3"
        fill="url(#feaStressGrad)"
        stroke="#0f172a"
        strokeWidth="1.4"
        initial={{ scaleX: 0.7, opacity: 0.4 }}
        animate={{ scaleX: 1, opacity: 1 }}
        transition={{ duration: 0.65, ease: JITTER_EASE }}
      />

      {/* Load Force Arrows */}
      <motion.g
        initial={{ y: -14, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.45, delay: 0.35, ease: JITTER_EASE }}
      >
        <line x1="168" y1="22" x2="168" y2="50" stroke="#dc2626" strokeWidth="2.5" />
        <polygon points="168,54 163,45 173,45" fill="#dc2626" />
        <text x="150" y="18" fill="#dc2626" fontSize="8" fontFamily="monospace" fontWeight="bold">F = 2.5 kN</text>
      </motion.g>

      {/* Result Readout */}
      <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.65 }}>
        <rect x="76" y="92" width="156" height="22" rx="5" fill="#ffffff" stroke="#cbd5e1" />
        <text x="84" y="106" fill="#0f172a" fontSize="7.5" fontFamily="monospace" fontWeight="bold">
          von Mises: 142.6 MPa · SAFE
        </text>
      </motion.g>
    </svg>
  );
}

/* ── STAGE 09: PROTOTYPE MANUFACTURING (CNC Cutter + Billet Shaping) ── */
function Stage09Scene({ compact }: { compact: boolean }) {
  return (
    <svg viewBox="0 0 260 130" className={compact ? 'w-full h-full' : 'w-full max-w-sm h-full'}>
      {/* Machine Bed */}
      <rect x="28" y="98" width="204" height="14" rx="3" fill="#cbd5e1" />

      {/* Raw Stock -> Machined Part */}
      <rect x="64" y="54" width="132" height="44" rx="4" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.5" />
      <motion.rect
        x="82"
        y="66"
        width="96"
        height="32"
        rx="3"
        fill="#bfdbfe"
        stroke="#2563eb"
        strokeWidth="1.6"
        initial={{ width: 0 }}
        animate={{ width: 96 }}
        transition={{ duration: 1.0, delay: 0.25, ease: JITTER_EASE }}
      />

      {/* Moving CNC Spindle Tool */}
      <motion.g
        initial={{ x: -35 }}
        animate={{ x: 45 }}
        transition={{ duration: 1.1, delay: 0.2, ease: JITTER_EASE }}
      >
        <rect x="118" y="14" width="22" height="24" rx="2" fill="#334155" />
        <polygon points="124,38 134,38 129,56" fill="#0891b2" />
        <circle cx="129" cy="56" r="3" fill="#f59e0b" />
      </motion.g>

      <text x="82" y="124" fill="#475569" fontSize="7.5" fontFamily="monospace" fontWeight="bold">
        5-AXIS CNC PROTOTYPE MILLING
      </text>
    </svg>
  );
}

/* ── STAGE 10: TESTING (Dial Gauge Sweep + Green Validation Check) ── */
function Stage10Scene({ compact }: { compact: boolean }) {
  return (
    <svg viewBox="0 0 260 130" className={compact ? 'w-full h-full' : 'w-full max-w-sm h-full'}>
      {/* Dial Gauge */}
      <circle cx="96" cy="64" r="38" fill="#ffffff" stroke="#334155" strokeWidth="2.5" />
      <circle cx="96" cy="64" r="30" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
      <motion.line
        x1="96"
        y1="64"
        x2="96"
        y2="38"
        stroke="#0891b2"
        strokeWidth="2.4"
        strokeLinecap="round"
        initial={{ rotate: -65 }}
        animate={{ rotate: 35 }}
        transition={{ duration: 0.9, delay: 0.2, ease: JITTER_EASE }}
        style={{ transformOrigin: '96px 64px' }}
      />
      <circle cx="96" cy="64" r="4" fill="#0f172a" />

      {/* Pass Metrics & Green Check */}
      <motion.g
        initial={{ opacity: 0, x: 10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.55, duration: 0.4, ease: JITTER_EASE }}
      >
        <rect x="148" y="34" width="96" height="58" rx="8" fill="#ecfdf5" stroke="#6ee7b7" strokeWidth="1.5" />
        <circle cx="166" cy="52" r="8" fill="#10b981" />
        <path d="M162.5 52 L165 54.5 L170 49.5" stroke="#ffffff" strokeWidth="1.8" fill="none" />
        <text x="180" y="55" fill="#065f46" fontSize="8" fontFamily="monospace" fontWeight="bold">PASSED</text>
        <text x="158" y="72" fill="#047857" fontSize="7" fontFamily="monospace">Runout: 0.012 mm</text>
        <text x="158" y="83" fill="#047857" fontSize="7" fontFamily="monospace">1500 RPM · OK</text>
      </motion.g>
    </svg>
  );
}

/* ── STAGE 11: FINAL PRODUCTION (Assembled Rotating Gear + Release Stamp) ── */
function Stage11Scene({ compact }: { compact: boolean }) {
  return (
    <svg viewBox="0 0 260 130" className={compact ? 'w-full h-full' : 'w-full max-w-sm h-full'}>
      <motion.g
        animate={{ rotate: 360 }}
        transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
        style={{ transformOrigin: '86px 65px' }}
      >
        <circle cx="86" cy="65" r="28" fill="#dbeafe" stroke="#2563eb" strokeWidth="2.4" />
        {Array.from({ length: 10 }).map((_, i) => (
          <rect
            key={i}
            x="82"
            y="30"
            width="8"
            height="10"
            rx="1.5"
            fill="#2563eb"
            transform={`rotate(${i * 36} 86 65)`}
          />
        ))}
        <circle cx="86" cy="65" r="10" fill="#ffffff" stroke="#0891b2" strokeWidth="2" />
      </motion.g>

      <motion.g
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.35, duration: 0.4, ease: JITTER_EASE }}
      >
        <rect x="134" y="34" width="110" height="62" rx="8" fill="#ffffff" stroke="#10b981" strokeWidth="2" />
        <text x="146" y="54" fill="#059669" fontSize="8" fontFamily="monospace" fontWeight="bold">
          ✓ ISO 9001 / PPAP
        </text>
        <text x="146" y="70" fill="#0f172a" fontSize="8.5" fontFamily="monospace" fontWeight="bold">
          PRODUCTION READY
        </text>
        <text x="146" y="84" fill="#64748b" fontSize="6.5" fontFamily="monospace">
          RELEASED TO MFG
        </text>
      </motion.g>
    </svg>
  );
}
