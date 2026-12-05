import React from 'react';
import { motion } from 'framer-motion';

export const DimensioningAnim: React.FC = () => (
  <svg viewBox="0 0 220 130" className="w-full h-28">
    {/* 3D Isometric Machined Block */}
    <motion.g
      initial={{ opacity: 0.9 }}
      animate={{ y: [0, -2, 0] }}
      transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
    >
      <polygon points="55,48 125,22 175,44 105,70" fill="#f1f5f9" stroke="#1e293b" strokeWidth="1.6" />
      <polygon points="55,48 105,70 105,102 55,80" fill="#cbd5e1" stroke="#1e293b" strokeWidth="1.6" />
      <polygon points="105,70 175,44 175,76 105,102" fill="#94a3b8" stroke="#1e293b" strokeWidth="1.6" />
      <ellipse cx="115" cy="46" rx="14" ry="7" fill="#0f172a" stroke="#0284c7" strokeWidth="1.5" />
    </motion.g>

    {/* Animated Length Dimension Line */}
    <motion.line
      x1="55"
      y1="112"
      x2="175"
      y2="112"
      stroke="#0891b2"
      strokeWidth="1.6"
      initial={{ pathLength: 0 }}
      animate={{ pathLength: [0, 1, 1, 0] }}
      transition={{ repeat: Infinity, duration: 4.5, times: [0, 0.35, 0.85, 1] }}
    />
    <motion.text
      x="115"
      y="125"
      textAnchor="middle"
      fontSize="9"
      fontFamily="monospace"
      fontWeight="bold"
      fill="#0e7490"
      animate={{ opacity: [0, 1, 1, 0] }}
      transition={{ repeat: Infinity, duration: 4.5, times: [0.1, 0.35, 0.85, 1] }}
    >
      L = 120.0 · W = 60.0 · H = 40.0
    </motion.text>
  </svg>
);

export const TolerancingAnim: React.FC = () => (
  <svg viewBox="0 0 220 130" className="w-full h-28">
    {/* Acceptable Tolerance Band */}
    <rect x="30" y="42" width="160" height="44" fill="rgba(16,185,129,0.12)" stroke="#10b981" strokeDasharray="3 2" />
    {/* Cylindrical Shaft */}
    <rect x="36" y="50" width="148" height="28" rx="4" fill="#cbd5e1" stroke="#1e293b" strokeWidth="1.8" />
    <line x1="36" y1="64" x2="184" y2="64" stroke="#0284c7" strokeWidth="1.2" strokeDasharray="5 3" />

    {/* Animated Digital Micrometer / Gauge */}
    <motion.g
      animate={{ x: [0, 105, 0] }}
      transition={{ repeat: Infinity, duration: 3.6, ease: 'easeInOut' }}
    >
      <rect x="46" y="18" width="26" height="18" rx="3" fill="#0f172a" stroke="#22d3ee" strokeWidth="1.4" />
      <text x="59" y="30" textAnchor="middle" fontSize="7.5" fontFamily="monospace" fill="#22d3ee">
        25.02
      </text>
      <line x1="59" y1="36" x2="59" y2="50" stroke="#0284c7" strokeWidth="2.2" />
      <circle cx="59" cy="50" r="3" fill="#10b981" />
    </motion.g>

    <text x="110" y="108" textAnchor="middle" fontSize="9" fontFamily="monospace" fontWeight="bold" fill="#047857">
      Ø25.00 ±0.05 mm (IN TOLERANCE)
    </text>
  </svg>
);

export const GdtAnim: React.FC = () => (
  <svg viewBox="0 0 220 130" className="w-full h-28">
    {/* 3D Component with Translucent Tolerance Zone */}
    <motion.g
      animate={{ rotateY: [-6, 6, -6] }}
      transition={{ repeat: Infinity, duration: 4.5, ease: 'easeInOut' }}
      style={{ transformOrigin: '110px 60px' }}
    >
      <rect x="40" y="36" width="140" height="44" rx="4" fill="#e2e8f0" stroke="#1e293b" strokeWidth="1.8" />
      <rect x="40" y="28" width="140" height="14" fill="rgba(6,182,212,0.22)" stroke="#06b6d4" strokeDasharray="3 2" />
    </motion.g>

    {/* Feature Control Frame */}
    <motion.g
      transform="translate(52, 92)"
      animate={{ opacity: [0.5, 1, 0.5] }}
      transition={{ repeat: Infinity, duration: 3 }}
    >
      <rect x="0" y="0" width="116" height="24" rx="3" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
      <line x1="26" y1="0" x2="26" y2="24" stroke="#0f172a" strokeWidth="1.2" />
      <line x1="72" y1="0" x2="72" y2="24" stroke="#0f172a" strokeWidth="1.2" />
      <line x1="94" y1="0" x2="94" y2="24" stroke="#0f172a" strokeWidth="1.2" />
      <circle cx="13" cy="12" r="4.5" fill="none" stroke="#0284c7" strokeWidth="1.5" />
      <text x="49" y="16" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fontWeight="bold" fill="#0f172a">
        Ø0.04
      </text>
      <text x="83" y="16" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fontWeight="bold" fill="#0f172a">
        A
      </text>
      <text x="105" y="16" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fontWeight="bold" fill="#0f172a">
        B
      </text>
    </motion.g>
  </svg>
);

export const DatumReferenceAnim: React.FC = () => (
  <svg viewBox="0 0 220 130" className="w-full h-28">
    {/* 3D Block */}
    <polygon points="55,44 135,24 175,46 95,66" fill="#f1f5f9" stroke="#1e293b" strokeWidth="1.6" />
    <polygon points="55,44 95,66 95,98 55,76" fill="#cbd5e1" stroke="#1e293b" strokeWidth="1.6" />
    <polygon points="95,66 175,46 175,78 95,98" fill="#94a3b8" stroke="#1e293b" strokeWidth="1.6" />

    {/* Animated Datum Badges A, B, C */}
    <motion.g animate={{ opacity: [0.3, 1, 1] }} transition={{ repeat: Infinity, duration: 3.6, times: [0, 0.3, 1] }}>
      <rect x="24" y="76" width="18" height="18" rx="3" fill="#0284c7" />
      <text x="33" y="89" textAnchor="middle" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#fff">
        A
      </text>
    </motion.g>
    <motion.g animate={{ opacity: [0.3, 1, 1] }} transition={{ repeat: Infinity, duration: 3.6, times: [0, 0.6, 1] }}>
      <rect x="128" y="8" width="18" height="18" rx="3" fill="#0891b2" />
      <text x="137" y="21" textAnchor="middle" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#fff">
        B
      </text>
    </motion.g>
    <motion.g animate={{ opacity: [0.3, 1, 1] }} transition={{ repeat: Infinity, duration: 3.6, times: [0, 0.9, 1] }}>
      <rect x="182" y="54" width="18" height="18" rx="3" fill="#0e7490" />
      <text x="191" y="67" textAnchor="middle" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#fff">
        C
      </text>
    </motion.g>

    {/* 3D X, Y, Z Coordinate Triad */}
    <text x="110" y="120" textAnchor="middle" fontSize="8.5" fontFamily="monospace" fontWeight="bold" fill="#0e7490">
      3-2-1 DATUM COORDINATE SYSTEM (X · Y · Z)
    </text>
  </svg>
);

export const FeatureControlFrameAnim: React.FC = () => (
  <svg viewBox="0 0 220 130" className="w-full h-28">
    {/* 3D Part Bore */}
    <rect x="35" y="20" width="150" height="32" rx="4" fill="#e2e8f0" stroke="#1e293b" strokeWidth="1.6" />
    <circle cx="110" cy="36" r="10" fill="#ffffff" stroke="#06b6d4" strokeWidth="2" />

    {/* Leader Line */}
    <motion.line
      x1="110"
      y1="46"
      x2="110"
      y2="74"
      stroke="#0891b2"
      strokeWidth="1.8"
      initial={{ pathLength: 0 }}
      animate={{ pathLength: [0, 1, 1] }}
      transition={{ repeat: Infinity, duration: 3.2 }}
    />

    {/* Cell-by-cell FCF */}
    <g transform="translate(30, 74)">
      <rect x="0" y="0" width="160" height="28" rx="3" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
      <line x1="34" y1="0" x2="34" y2="28" stroke="#0f172a" strokeWidth="1.2" />
      <line x1="94" y1="0" x2="94" y2="28" stroke="#0f172a" strokeWidth="1.2" />
      <line x1="127" y1="0" x2="127" y2="28" stroke="#0f172a" strokeWidth="1.2" />
      <path d="M 10 20 L 24 20 M 17 20 L 17 8" stroke="#0284c7" strokeWidth="2" />
      <text x="64" y="18" textAnchor="middle" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#0f172a">
        0.05 Ⓜ
      </text>
      <text x="110.5" y="18" textAnchor="middle" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#0f172a">
        A
      </text>
      <text x="143.5" y="18" textAnchor="middle" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#0f172a">
        B
      </text>
    </g>
  </svg>
);

export const MaterialConditionAnim: React.FC = () => (
  <svg viewBox="0 0 220 130" className="w-full h-28">
    {/* Hole & Mating Pin */}
    <circle cx="62" cy="54" r="22" fill="#e2e8f0" stroke="#1e293b" strokeWidth="1.8" />
    <motion.circle
      cx="62"
      cy="54"
      r="11"
      fill="#ffffff"
      stroke="#0284c7"
      strokeWidth="2"
      animate={{ r: [9, 14, 9] }}
      transition={{ repeat: Infinity, duration: 3.4, ease: 'easeInOut' }}
    />
    <text x="62" y="96" textAnchor="middle" fontSize="8.5" fontFamily="monospace" fontWeight="bold" fill="#0e7490">
      MMC Ⓜ / LMC Ⓛ
    </text>

    {/* Bonus Tolerance Indicator */}
    <rect x="110" y="30" width="90" height="48" rx="6" fill="#ecfeff" stroke="#06b6d4" strokeWidth="1.4" />
    <text x="155" y="48" textAnchor="middle" fontSize="8.5" fontFamily="monospace" fontWeight="bold" fill="#0e7490">
      BONUS TOL
    </text>
    <motion.text
      x="155"
      y="65"
      textAnchor="middle"
      fontSize="11"
      fontFamily="monospace"
      fontWeight="bold"
      fill="#059669"
      animate={{ opacity: [0.5, 1, 0.5] }}
      transition={{ repeat: Infinity, duration: 2 }}
    >
      +0.04 mm
    </motion.text>
  </svg>
);
