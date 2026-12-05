import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';

export interface GearTopic {
  id: string;
  number: number;
  label: string;
  icon: string;
}

interface GearMechanismNavProps {
  topics: GearTopic[];
  activeId: string;
  onSelect: (id: string) => void;
}

// ── Gear tooth-profile path generator ──────────────────────────────
function polar(r: number, a: number) {
  return { x: r * Math.cos(a), y: r * Math.sin(a) };
}

function buildGearPath(teeth: number, outerR: number, rootR: number): string {
  const step = (Math.PI * 2) / teeth;
  const tipHalf = step * 0.3;
  const rootHalf = step * 0.46;
  let d = '';
  for (let i = 0; i < teeth; i++) {
    const center = i * step;
    const a0 = center - rootHalf;
    const a1 = center - tipHalf;
    const a2 = center + tipHalf;
    const a3 = center + rootHalf;
    const p0 = polar(rootR, a0);
    const p1 = polar(outerR, a1);
    const p2 = polar(outerR, a2);
    const p3 = polar(rootR, a3);
    d += i === 0 ? `M ${p0.x} ${p0.y} ` : `L ${p0.x} ${p0.y} `;
    d += `L ${p1.x} ${p1.y} L ${p2.x} ${p2.y} L ${p3.x} ${p3.y} `;
  }
  return d + 'Z';
}

// ── Single gear rotor (teeth + rings), rotates independently of the static icon overlay ──
const GearRotor: React.FC<{
  size: number;
  teeth: number;
  active: boolean;
  direction: 1 | -1;
  duration: number;
  paused: boolean;
}> = ({ size, teeth, active, direction, duration, paused }) => {
  const outerR = size * 0.46;
  const rootR = size * 0.34;
  const path = useMemo(() => buildGearPath(teeth, outerR, rootR), [teeth, outerR, rootR]);
  const gradId = useMemo(() => `gear-face-${Math.random().toString(36).slice(2)}`, []);
  const edgeId = `${gradId}-edge`;

  return (
    <div
      className={direction === 1 ? 'gear-rotor-cw' : 'gear-rotor-ccw'}
      style={{
        width: '100%',
        height: '100%',
        animationDuration: `${duration}s`,
        animationPlayState: paused ? 'paused' : 'running',
      }}
    >
      <svg viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`} width="100%" height="100%">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={active ? '#e0f2fe' : '#ffffff'} />
            <stop offset="55%" stopColor={active ? '#bae6fd' : '#eff6ff'} />
            <stop offset="100%" stopColor={active ? '#7dd3fc' : '#dbeafe'} />
          </linearGradient>
          <linearGradient id={edgeId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="45%" stopColor="#94a3b8" />
            <stop offset="55%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
        </defs>
        {/* teeth + body, metallic silver edge via stroke */}
        <path
          d={path}
          fill={`url(#${gradId})`}
          stroke={`url(#${edgeId})`}
          strokeWidth={size * 0.018}
          strokeLinejoin="round"
        />
        {/* inner decorative ring */}
        <circle r={rootR * 0.78} fill="none" stroke="#94a3b8" strokeWidth={size * 0.012} opacity={0.55} />
        <circle r={rootR * 0.78} fill="none" stroke="#ffffff" strokeWidth={size * 0.006} opacity={0.8} />
        {/* center hole */}
        <circle r={rootR * 0.3} fill="#f1f5f9" stroke="#94a3b8" strokeWidth={size * 0.01} />
      </svg>
    </div>
  );
};

export const GearMechanismNav: React.FC<GearMechanismNavProps> = ({ topics, activeId, onSelect }) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const count = topics.length;
  const radiusPct = 38; // distance from center, as % of container

  return (
    <div className="w-full flex flex-col items-center">
      <div
        className="relative"
        style={{
          width: 'clamp(300px, 72vw, 560px)',
          height: 'clamp(300px, 72vw, 560px)',
        }}
      >
        {/* central hub — decorative sun gear */}
        <div
          className="absolute rounded-full flex flex-col items-center justify-center shadow-[0_6px_24px_rgba(37,99,235,0.18)]"
          style={{
            width: 'clamp(90px, 20vw, 160px)',
            height: 'clamp(90px, 20vw, 160px)',
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
          }}
        >
          <div className="absolute inset-0">
            <GearRotor size={160} teeth={18} active={false} direction={-1} duration={60} paused={false} />
          </div>
          <div className="relative z-10 flex flex-col items-center justify-center pointer-events-none select-none">
            <span className="text-[10px] font-bold tracking-widest text-blue-700/80">GD&amp;T</span>
            <span className="text-[9px] font-semibold text-slate-500">CORE</span>
          </div>
        </div>

        {/* 6 orbiting topic gears */}
        {topics.map((topic, i) => {
          const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
          const x = 50 + radiusPct * Math.cos(angle);
          const y = 50 + radiusPct * Math.sin(angle);
          const isActive = topic.id === activeId;
          const isHovered = topic.id === hoveredId;
          const direction: 1 | -1 = i % 2 === 0 ? 1 : -1;
          const baseDuration = 14 + (i % 3) * 4;

          return (
            <motion.button
              key={topic.id}
              type="button"
              onClick={() => onSelect(topic.id)}
              onMouseEnter={() => setHoveredId(topic.id)}
              onMouseLeave={() => setHoveredId(null)}
              className="absolute flex flex-col items-center gap-1.5 focus:outline-none"
              style={{
                left: `${x}%`,
                top: `${y}%`,
                width: 'clamp(66px, 15vw, 104px)',
                transform: 'translate(-50%, -50%)',
              }}
              animate={{ scale: isActive ? 1.1 : isHovered ? 1.07 : 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
              aria-pressed={isActive}
              aria-label={topic.label}
            >
              <div
                className="relative rounded-full transition-shadow duration-300"
                style={{
                  width: 'clamp(66px, 15vw, 104px)',
                  height: 'clamp(66px, 15vw, 104px)',
                  boxShadow: isActive
                    ? '0 0 0 3px rgba(56,189,248,0.55), 0 8px 22px rgba(37,99,235,0.35)'
                    : isHovered
                    ? '0 0 0 2px rgba(56,189,248,0.3), 0 6px 16px rgba(37,99,235,0.2)'
                    : '0 3px 10px rgba(15,23,42,0.08)',
                }}
              >
                <GearRotor
                  size={104}
                  teeth={10}
                  active={isActive}
                  direction={direction}
                  duration={isHovered && !isActive ? baseDuration * 2.2 : baseDuration}
                  paused={isActive}
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none">
                  <span className="text-base leading-none">{topic.icon}</span>
                  <span
                    className={`text-[10px] font-bold mt-0.5 ${
                      isActive ? 'text-blue-700' : 'text-slate-500'
                    }`}
                  >
                    {topic.number}
                  </span>
                </div>
              </div>
              <span
                className={`text-center font-mono leading-tight transition-colors ${
                  isActive ? 'text-blue-700 font-bold' : 'text-slate-600 font-semibold'
                }`}
                style={{ fontSize: 'clamp(9px, 1.5vw, 11px)', maxWidth: '110px' }}
              >
                {topic.label}
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};

export default GearMechanismNav;
