import React, { useMemo } from 'react';

// ── Deterministic PCB-style circuit trace generator ──────────────────
// Produces an L/Z-shaped path from the center outward to the panel edge,
// terminating in a small glowing node — classic circuit-board trace look.
function buildCircuitPath(index: number, total: number, w: number, h: number) {
  const cx = w / 2;
  const cy = h / 2;
  const angle = (index / total) * Math.PI * 2 + (index % 2 === 0 ? 0.18 : -0.12);
  const reach = Math.min(w, h) * (0.42 + ((index * 37) % 23) / 100);
  const ex = cx + Math.cos(angle) * reach;
  const ey = cy + Math.sin(angle) * reach;
  const bendRatio = 0.45 + ((index * 17) % 30) / 100;
  const midX = cx + (ex - cx) * bendRatio;
  const midY = cy + (ey - cy) * bendRatio;
  const d = `M ${cx} ${cy} L ${midX} ${cy} L ${midX} ${midY} L ${ex} ${midY} L ${ex} ${ey}`;
  return { d, ex, ey };
}

interface BackdropProps {
  density?: number;
}

export const BearingCircuitBackdrop: React.FC<BackdropProps> = ({ density = 14 }) => {
  const W = 960;
  const H = 540;

  const circuits = useMemo(
    () => Array.from({ length: density }, (_, i) => buildCircuitPath(i, density, W, H)),
    [density]
  );

  const particles = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => {
        const left = (i * 37) % 100;
        const top = (i * 53) % 100;
        const dx = ((i * 13) % 20) - 10;
        const dy = -(30 + ((i * 11) % 40));
        const duration = 5 + ((i * 7) % 6);
        const delay = (i * 0.37) % 5;
        const size = 1.5 + (i % 3) * 0.6;
        return { left, top, dx, dy, duration, delay, size, key: i };
      }),
    []
  );

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
      {/* base navy gradient wash */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#020617] via-[#050b1a] to-[#02040a]" />

      {/* perspective technical grid floor, fading toward the horizon */}
      <div
        className="absolute inset-x-0 bottom-0 h-2/3 animate-grid-floor-drift"
        style={{
          backgroundImage:
            'linear-gradient(rgba(56,189,248,0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.1) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          transform: 'perspective(500px) rotateX(62deg) scale(1.8)',
          transformOrigin: 'bottom',
          maskImage: 'linear-gradient(to top, black 10%, transparent 90%)',
          WebkitMaskImage: 'linear-gradient(to top, black 10%, transparent 90%)',
        }}
      />

      {/* soft center vignette glow where the bearing sits */}
      <div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          width: '70%',
          height: '70%',
          background:
            'radial-gradient(circle, rgba(34,211,238,0.16) 0%, rgba(37,99,235,0.08) 45%, transparent 72%)',
          filter: 'blur(2px)',
        }}
      />

      {/* PCB-style circuit traces radiating from center */}
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="absolute inset-0 w-full h-full"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <filter id="circuitGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="1.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {circuits.map((c, i) => (
          <g
            key={i}
            className="animate-circuit-pulse"
            style={{ ['--circuit-duration' as string]: `${2.6 + (i % 5) * 0.5}s`, animationDelay: `${(i * 0.21) % 3}s` }}
          >
            <path
              d={c.d}
              fill="none"
              stroke={i % 3 === 0 ? '#22d3ee' : '#38bdf8'}
              strokeWidth={1.1}
              strokeLinecap="round"
              filter="url(#circuitGlow)"
              opacity={0.75}
            />
            <circle cx={c.ex} cy={c.ey} r={2.4} fill="#67e8f9" filter="url(#circuitGlow)" />
          </g>
        ))}
      </svg>

      {/* floating particles */}
      {particles.map((p) => (
        <span
          key={p.key}
          className="absolute rounded-full bg-cyan-300 animate-particle-float"
          style={{
            left: `${p.left}%`,
            top: `${p.top}%`,
            width: p.size,
            height: p.size,
            boxShadow: '0 0 6px 1px rgba(103,232,249,0.8)',
            ['--particle-dx' as string]: `${p.dx}px`,
            ['--particle-dy' as string]: `${p.dy}px`,
            ['--particle-duration' as string]: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}

      {/* digital scan sweep */}
      <div
        className="absolute inset-x-0 top-0 h-1/3 animate-scan-sweep"
        style={{
          background:
            'linear-gradient(to bottom, transparent, rgba(56,189,248,0.22), transparent)',
        }}
      />

      {/* edge vignette to keep focus centered */}
      <div
        className="absolute inset-0"
        style={{ boxShadow: 'inset 0 0 120px 40px rgba(2,6,23,0.85)' }}
      />
    </div>
  );
};

export default BearingCircuitBackdrop;
