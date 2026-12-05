import { motion } from 'framer-motion';
import { JITTER_EASE } from './MotionPrimitives';

/**
 * Precision meshed gear + CAD dimension-line SVG overlay
 * Designed for light-mode engineering backgrounds (blue/cyan/slate).
 */
export function HeroGearBlueprintOverlay() {
  return (
    <div className="pointer-events-none select-none absolute inset-0 overflow-hidden">
      {/* Subtle animated technical blueprint lines */}
      <svg
        className="absolute right-[-4%] top-[-8%] w-[520px] h-[520px] opacity-[0.16] hidden md:block"
        viewBox="0 0 400 400"
        fill="none"
      >
        {/* Crosshair centerlines */}
        <motion.line
          x1="40"
          y1="200"
          x2="360"
          y2="200"
          stroke="#2563eb"
          strokeWidth="1"
          strokeDasharray="6 6"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 1.1, ease: JITTER_EASE }}
        />
        <motion.line
          x1="200"
          y1="40"
          x2="200"
          y2="360"
          stroke="#0891b2"
          strokeWidth="1"
          strokeDasharray="6 6"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 1.1, delay: 0.15, ease: JITTER_EASE }}
        />

        {/* Pitch circles */}
        <motion.circle
          cx="200"
          cy="200"
          r="138"
          stroke="#2563eb"
          strokeWidth="1"
          strokeDasharray="4 6"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.4, delay: 0.2, ease: JITTER_EASE }}
        />

        {/* Primary rotating gear */}
        <g className="origin-[200px_200px] animate-spin-slow">
          <circle cx="200" cy="200" r="88" stroke="#2563eb" strokeWidth="2.5" />
          <circle cx="200" cy="200" r="34" stroke="#2563eb" strokeWidth="2" />
          <circle cx="200" cy="200" r="14" stroke="#0891b2" strokeWidth="2" />
          {Array.from({ length: 16 }).map((_, i) => {
            const angle = (i * 360) / 16;
            return (
              <rect
                key={i}
                x="194"
                y="96"
                width="12"
                height="18"
                rx="2"
                stroke="#2563eb"
                strokeWidth="2"
                fill="rgba(37, 99, 235, 0.08)"
                transform={`rotate(${angle} 200 200)`}
              />
            );
          })}
        </g>

        {/* Secondary meshed pinion gear */}
        <g className="origin-[312px_298px] animate-spin-reverse-slow">
          <circle cx="312" cy="298" r="42" stroke="#0891b2" strokeWidth="2.2" />
          <circle cx="312" cy="298" r="14" stroke="#0891b2" strokeWidth="1.8" />
          {Array.from({ length: 10 }).map((_, i) => {
            const angle = (i * 360) / 10;
            return (
              <rect
                key={i}
                x="307"
                y="246"
                width="10"
                height="12"
                rx="2"
                stroke="#0891b2"
                strokeWidth="1.8"
                fill="rgba(8, 145, 178, 0.08)"
                transform={`rotate(${angle} 312 298)`}
              />
            );
          })}
        </g>
      </svg>

      {/* Left-side subtle CAD dimension line drawing */}
      <svg
        className="absolute left-4 bottom-6 w-56 h-20 opacity-25 hidden lg:block"
        viewBox="0 0 240 80"
        fill="none"
      >
        <motion.path
          d="M12 60 L12 20 M228 60 L228 20 M12 36 L228 36"
          stroke="#0891b2"
          strokeWidth="1.5"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.2, delay: 0.4, ease: JITTER_EASE }}
        />
        <polygon points="12,36 22,32 22,40" fill="#0891b2" />
        <polygon points="228,36 218,32 218,40" fill="#0891b2" />
        <text x="86" y="28" fill="#0891b2" fontSize="11" fontFamily="monospace" fontWeight="bold">
          PCD 120.00 ±0.02
        </text>
      </svg>
    </div>
  );
}
