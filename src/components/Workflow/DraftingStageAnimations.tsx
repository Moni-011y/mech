import { motion } from 'framer-motion';
import { JITTER_EASE } from '../Motion/MotionPrimitives';

export function DraftingStageAnimation({
  stageId,
  compact = false,
}: {
  stageId: number;
  compact?: boolean;
}) {
  const boxClass = compact
    ? 'w-full h-28 rounded-xl bg-[#F0F7FF] border border-[#DCEBFA] overflow-hidden relative flex items-center justify-center'
    : 'w-full h-52 sm:h-60 rounded-2xl bg-gradient-to-br from-[#F0F7FF] via-white to-[#E8F3FF] border border-[#DCEBFA] overflow-hidden relative flex items-center justify-center shadow-inner';

  return (
    <div key={stageId} className={boxClass}>
      <div
        className="absolute inset-0 opacity-35 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(to right, #DCEBFA 1px, transparent 1px), linear-gradient(to bottom, #DCEBFA 1px, transparent 1px)',
          backgroundSize: '16px 16px',
        }}
      />
      <div className="relative z-10 w-full h-full flex items-center justify-center p-2">
        {stageId === 1 && <Draft01 />}
        {stageId === 2 && <Draft02 />}
        {stageId === 3 && <Draft03 />}
        {stageId === 4 && <Draft04 />}
        {stageId === 5 && <Draft05 />}
        {stageId === 6 && <Draft06 />}
        {stageId === 7 && <Draft07 />}
        {stageId === 8 && <Draft08 />}
        {stageId === 9 && <Draft09 />}
        {stageId === 10 && <Draft10 />}
      </div>
    </div>
  );
}

/* 01: Drawing Requirement & Input Analysis */
function Draft01() {
  return (
    <svg viewBox="0 0 260 120" className="w-full h-full">
      <motion.rect
        x="36" y="12" width="188" height="96" rx="6" fill="#ffffff" stroke="#1677FF" strokeWidth="1.5"
        initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.4, ease: JITTER_EASE }}
      />
      <text x="48" y="29" fill="#102A43" fontSize="8" fontFamily="monospace" fontWeight="bold">DRAWING BRIEF &amp; INPUTS</text>
      {[
        { y: 46, txt: '• Ref Sketch + 3D STEP Model' },
        { y: 64, txt: '• Spec: AISI 4140 · Ø45 H7' },
        { y: 82, txt: '• Mfg: CNC Turning + Grinding' },
      ].map((row, i) => (
        <motion.text
          key={row.y} x="48" y={row.y} fill="#52677D" fontSize="7.5" fontFamily="monospace"
          initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 + i * 0.16, duration: 0.3 }}
        >
          {row.txt}
        </motion.text>
      ))}
      <motion.rect
        x="154" y="88" width="58" height="14" rx="4" fill="#E8F3FF" stroke="#36C5F0"
        initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.7 }}
      />
      <text x="160" y="97.5" fill="#1677FF" fontSize="6.5" fontFamily="monospace" fontWeight="bold">VERIFIED ✓</text>
    </svg>
  );
}

/* 02: Drawing Sheet Setup (A0-A4, Borders, Title Block) */
function Draft02() {
  return (
    <svg viewBox="0 0 260 120" className="w-full h-full">
      <motion.rect
        x="30" y="10" width="200" height="100" rx="3" fill="#ffffff" stroke="#102A43" strokeWidth="1.6"
        initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: 0.5 }}
      />
      <motion.rect
        x="38" y="16" width="184" height="88" fill="none" stroke="#1677FF" strokeWidth="1"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }}
      />
      {/* Title Block */}
      <motion.rect
        x="150" y="80" width="72" height="24" fill="#E8F3FF" stroke="#1677FF" strokeWidth="1"
        initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.45, duration: 0.4 }}
      />
      <text x="46" y="30" fill="#52677D" fontSize="7" fontFamily="monospace">ISO A3 · 1:1 · ZONES A-D</text>
      <text x="156" y="95" fill="#102A43" fontSize="6.5" fontFamily="monospace" fontWeight="bold">TITLE BLOCK</text>
    </svg>
  );
}

/* 03: Geometry Creation & 2D Drafting */
function Draft03() {
  return (
    <svg viewBox="0 0 260 120" className="w-full h-full">
      <motion.path
        d="M50 85 L140 85 L140 55 L95 55 L95 30 L50 30 Z"
        fill="#E8F3FF" stroke="#1677FF" strokeWidth="2"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: JITTER_EASE }}
      />
      <motion.circle
        cx="72" cy="58" r="10" fill="#ffffff" stroke="#36C5F0" strokeWidth="2"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.45, duration: 0.5 }}
      />
      {['LINE', 'CIRCLE', 'FILLET', 'TRIM'].map((cmd, i) => (
        <motion.g key={cmd} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 + i * 0.14 }}>
          <rect x="164" y={20 + i * 21} width="58" height="15" rx="3" fill="#ffffff" stroke="#DCEBFA" />
          <text x="172" y={30 + i * 21} fill="#1677FF" fontSize="7" fontFamily="monospace" fontWeight="bold">{cmd}</text>
        </motion.g>
      ))}
    </svg>
  );
}

/* 04: Orthographic Projection & View Creation */
function Draft04() {
  return (
    <svg viewBox="0 0 260 120" className="w-full h-full">
      {/* Front View */}
      <rect x="44" y="22" width="54" height="36" fill="#ffffff" stroke="#102A43" strokeWidth="1.6" />
      <text x="54" y="43" fill="#1677FF" fontSize="7" fontFamily="monospace" fontWeight="bold">FRONT</text>
      {/* Top View */}
      <motion.rect
        x="44" y="74" width="54" height="28" fill="#E8F3FF" stroke="#1677FF" strokeWidth="1.5"
        initial={{ y: -12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 }}
      />
      <text x="58" y="91" fill="#102A43" fontSize="7" fontFamily="monospace" fontWeight="bold">TOP</text>
      {/* Side View */}
      <motion.rect
        x="126" y="22" width="38" height="36" fill="#E8F3FF" stroke="#36C5F0" strokeWidth="1.5"
        initial={{ x: -12, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.4 }}
      />
      <text x="132" y="43" fill="#102A43" fontSize="7" fontFamily="monospace" fontWeight="bold">SIDE</text>
      {/* Projection Lines */}
      <line x1="98" y1="22" x2="126" y2="22" stroke="#36C5F0" strokeDasharray="3 3" />
      <line x1="98" y1="58" x2="126" y2="58" stroke="#36C5F0" strokeDasharray="3 3" />
      <line x1="44" y1="58" x2="44" y2="74" stroke="#36C5F0" strokeDasharray="3 3" />
      <text x="176" y="90" fill="#52677D" fontSize="7" fontFamily="monospace">3RD ANGLE</text>
    </svg>
  );
}

/* 05: Dimensioning & Annotations */
function Draft05() {
  return (
    <svg viewBox="0 0 260 120" className="w-full h-full">
      <rect x="70" y="42" width="120" height="44" fill="#ffffff" stroke="#102A43" strokeWidth="1.8" />
      <circle cx="130" cy="64" r="12" fill="#E8F3FF" stroke="#1677FF" strokeWidth="1.6" />
      {/* Linear Dimension */}
      <motion.path
        d="M70 40 L70 22 M190 40 L190 22 M70 28 L190 28"
        stroke="#1677FF" strokeWidth="1.4" fill="none"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7 }}
      />
      <text x="112" y="23" fill="#1677FF" fontSize="8" fontFamily="monospace" fontWeight="bold">120.00</text>
      {/* Diameter Leader */}
      <motion.path
        d="M140 56 L176 34 L206 34" stroke="#36C5F0" strokeWidth="1.4" fill="none"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.35, duration: 0.5 }}
      />
      <text x="178" y="30" fill="#102A43" fontSize="7.5" fontFamily="monospace" fontWeight="bold">Ø24.0 ±0.05</text>
    </svg>
  );
}

/* 06: GD&T & Tolerance Application */
function Draft06() {
  return (
    <svg viewBox="0 0 260 120" className="w-full h-full">
      <rect x="34" y="44" width="76" height="48" fill="#ffffff" stroke="#102A43" strokeWidth="1.6" />
      <circle cx="72" cy="68" r="12" fill="#E8F3FF" stroke="#1677FF" strokeWidth="1.8" />
      <rect x="64" y="95" width="16" height="15" rx="2" fill="#fbbf24" stroke="#b45309" />
      <text x="68.5" y="106" fill="#102A43" fontSize="8.5" fontFamily="monospace" fontWeight="bold">A</text>
      {/* FCF */}
      <motion.g initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3, duration: 0.4 }}>
        <rect x="128" y="34" width="106" height="26" fill="#ffffff" stroke="#102A43" strokeWidth="1.5" />
        <line x1="152" y1="34" x2="152" y2="60" stroke="#102A43" />
        <line x1="194" y1="34" x2="194" y2="60" stroke="#102A43" />
        <line x1="214" y1="34" x2="214" y2="60" stroke="#102A43" />
        <text x="135" y="51" fill="#1677FF" fontSize="12" fontWeight="bold">⌖</text>
        <text x="157" y="50" fill="#102A43" fontSize="8.5" fontFamily="monospace" fontWeight="bold">⌀0.05</text>
        <text x="200" y="50" fill="#b45309" fontSize="8.5" fontFamily="monospace" fontWeight="bold">A</text>
        <text x="219" y="50" fill="#b45309" fontSize="8.5" fontFamily="monospace" fontWeight="bold">B</text>
      </motion.g>
      <text x="128" y="78" fill="#52677D" fontSize="7" fontFamily="monospace">⏥ 0.02 | ⊥ 0.03 A</text>
    </svg>
  );
}

/* 07: Title Block, BOM & Documentation */
function Draft07() {
  return (
    <svg viewBox="0 0 260 120" className="w-full h-full">
      <rect x="24" y="16" width="90" height="88" rx="4" fill="#ffffff" stroke="#DCEBFA" strokeWidth="1.5" />
      <circle cx="52" cy="48" r="14" fill="#E8F3FF" stroke="#1677FF" strokeWidth="1.5" />
      <circle cx="88" cy="68" r="10" fill="#ffffff" stroke="#36C5F0" strokeWidth="1.5" />
      <circle cx="52" cy="24" r="7" fill="#1677FF" />
      <text x="49.5" y="26.5" fill="#ffffff" fontSize="7" fontFamily="monospace" fontWeight="bold">1</text>
      <circle cx="96" cy="42" r="7" fill="#36C5F0" />
      <text x="93.5" y="44.5" fill="#ffffff" fontSize="7" fontFamily="monospace" fontWeight="bold">2</text>

      <rect x="124" y="16" width="114" height="88" rx="4" fill="#ffffff" stroke="#1677FF" strokeWidth="1.4" />
      <rect x="124" y="16" width="114" height="18" fill="#E8F3FF" />
      <text x="132" y="28" fill="#102A43" fontSize="7" fontFamily="monospace" fontWeight="bold">ITEM  PART NO   QTY</text>
      {[46, 64, 82].map((y, i) => (
        <motion.text
          key={y} x="132" y={y} fill="#52677D" fontSize="7" fontFamily="monospace"
          initial={{ opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.15 }}
        >
          {`${i + 1}     DWG-10${i + 1}    ${i === 2 ? 4 : 1}`}
        </motion.text>
      ))}
    </svg>
  );
}

/* 08: Drawing Standards & Quality Checking */
function Draft08() {
  return (
    <svg viewBox="0 0 260 120" className="w-full h-full">
      <rect x="34" y="16" width="192" height="88" rx="4" fill="#ffffff" stroke="#102A43" strokeWidth="1.5" />
      <rect x="50" y="34" width="90" height="50" fill="#F0F7FF" stroke="#1677FF" strokeWidth="1.4" />
      {/* Scanning Inspection Line */}
      <motion.line
        x1="44" y1="16" x2="44" y2="104" stroke="#36C5F0" strokeWidth="2.5"
        animate={{ x1: [44, 216, 44], x2: [44, 216, 44] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
      />
      <rect x="154" y="34" width="60" height="18" rx="4" fill="#ecfdf5" stroke="#6ee7b7" />
      <text x="160" y="45.5" fill="#059669" fontSize="7" fontFamily="monospace" fontWeight="bold">QA PASS ✓</text>
      <text x="154" y="68" fill="#52677D" fontSize="6.5" fontFamily="monospace">ISO / ASME OK</text>
    </svg>
  );
}

/* 09: Drawing Revision & Change Management */
function Draft09() {
  return (
    <svg viewBox="0 0 260 120" className="w-full h-full">
      <rect x="26" y="20" width="94" height="80" rx="4" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
      <text x="36" y="36" fill="#52677D" fontSize="7" fontFamily="monospace">REV 0 (OLD)</text>
      <rect x="140" y="20" width="94" height="80" rx="4" fill="#ffffff" stroke="#1677FF" strokeWidth="1.6" />
      <text x="150" y="36" fill="#1677FF" fontSize="7" fontFamily="monospace" fontWeight="bold">REV A (NEW)</text>
      {/* Revision Cloud */}
      <motion.ellipse
        cx="186" cy="66" rx="28" ry="16" fill="#E8F3FF" stroke="#f59e0b" strokeWidth="1.8" strokeDasharray="4 3"
        initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.35 }}
      />
      <text x="172" y="69" fill="#b45309" fontSize="7.5" fontFamily="monospace" fontWeight="bold">Δ ECO-12</text>
    </svg>
  );
}

/* 10: Final Drawing Release & Documentation */
function Draft10() {
  return (
    <svg viewBox="0 0 260 120" className="w-full h-full">
      <rect x="30" y="14" width="200" height="92" rx="6" fill="#ffffff" stroke="#1677FF" strokeWidth="1.8" />
      {['PDF', 'DWG', 'DXF'].map((fmt, i) => (
        <motion.g key={fmt} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.12 }}>
          <rect x={44 + i * 42} y="28" width="34" height="18" rx="4" fill="#E8F3FF" stroke="#36C5F0" />
          <text x={52 + i * 42} y="40" fill="#1677FF" fontSize="7.5" fontFamily="monospace" fontWeight="bold">{fmt}</text>
        </motion.g>
      ))}
      <motion.g initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.55 }}>
        <rect x="44" y="60" width="172" height="30" rx="6" fill="#ecfdf5" stroke="#10b981" strokeWidth="1.6" />
        <text x="58" y="78" fill="#065f46" fontSize="8.5" fontFamily="monospace" fontWeight="bold">
          ✓ RELEASED FOR MANUFACTURING
        </text>
      </motion.g>
    </svg>
  );
}
