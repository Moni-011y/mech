import { useId, useMemo, useState } from 'react';
import { DEG, bendAllowance } from './sheetGeometry';
import { fmt } from './parts';

/* CAD-style SVG engineering diagrams. All geometry is computed from the real values (mm),
   then mapped to the screen; text is placed in screen space so it is never mirrored. */

type V = [number, number];

function makeMap(bounds: { x0: number; x1: number; y0: number; y1: number }, W: number, H: number, pad = 34) {
  const s = Math.min((W - 2 * pad) / (bounds.x1 - bounds.x0), (H - 2 * pad) / (bounds.y1 - bounds.y0));
  const ox = (W - s * (bounds.x1 - bounds.x0)) / 2 - s * bounds.x0;
  const oy = (H + s * (bounds.y1 - bounds.y0)) / 2 + s * bounds.y0;
  const P = (x: number, y: number): V => [ox + s * x, oy - s * y];
  return { P, s };
}

const pts = (a: V[]) => a.map((p) => p.map((n) => n.toFixed(2)).join(',')).join(' ');

function Arrow({ id, color }: { id: string; color: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,1 L10,5 L0,9 z" fill={color} />
    </marker>
  );
}

function Tag({ at, children, color = '#0b2545', anchor = 'middle', size = 13 }: { at: V; children: string; color?: string; anchor?: 'start' | 'middle' | 'end'; size?: number }) {
  return (
    <text x={at[0]} y={at[1]} textAnchor={anchor} dominantBaseline="middle" className="sm-svg-tag" fill={color} fontSize={size} paintOrder="stroke" stroke="#fff" strokeWidth={4}>
      {children}
    </text>
  );
}

export type SectionShow = {
  radii?: boolean;
  neutral?: boolean;
  regions?: 'none' | 'compression' | 'tension' | 'both';
  kt?: boolean;
  thickness?: boolean;
  /** tint both flanges (the straight legs either side of the bend) */
  flanges?: boolean;
  /** tint the bend region between the two tangent lines */
  bend?: boolean;
};

/** cross-section of a single bend: inside / outside surfaces, optional radii, neutral axis, K·t */
export function BendSectionSvg({
  R,
  t,
  K,
  angle = 90,
  show,
  flange = 8,
  height = 300,
}: {
  R: number;
  t: number;
  K: number;
  angle?: number;
  show: SectionShow;
  flange?: number;
  height?: number;
}) {
  const uid = useId().replace(/:/g, '');
  const W = 460;
  const H = height;
  const th = angle * DEG;
  const cy = t + R;
  const Ro = R + t;
  const Rn = R + K * t;
  const arc = (r: number, phi: number): V => [r * Math.sin(phi), cy - r * Math.cos(phi)];
  const tan: V = [Math.cos(th), Math.sin(th)];
  const L1 = flange;
  const L2 = flange;

  const ends = [arc(R, th), arc(Ro, th)].map(([x, y]) => [x + tan[0] * L2, y + tan[1] * L2]);
  const xs = [-L1, ...ends.map((e) => e[0]), Ro];
  const ys = [0, t, ...ends.map((e) => e[1]), cy + 1];
  const { P } = makeMap({ x0: Math.min(...xs) - 1, x1: Math.max(...xs) + 1, y0: Math.min(...ys) - 1.5, y1: Math.max(...ys) + 1 }, W, H, 52);

  const curve = (r: number, a0 = 0, a1 = th, n = 48) => Array.from({ length: n + 1 }, (_, i) => P(...arc(r, a0 + ((a1 - a0) * i) / n)));
  const along = (r: number) => {
    const e = arc(r, th);
    return P(e[0] + tan[0] * L2, e[1] + tan[1] * L2);
  };
  const inside = [P(-L1, t), P(0, t), ...curve(R), along(R)];
  const outside = [P(-L1, 0), P(0, 0), ...curve(Ro), along(Ro)];
  const body = [...inside, ...outside.slice().reverse()];
  const band = (r1: number, r2: number) => [...curve(r1), ...curve(r2).reverse()];
  const regions = show.regions ?? 'none';
  const C = P(0, cy);

  const dimR = arc(R, th * 0.16);
  const dimRo = arc(Ro, th * 0.84);
  const dimRn = arc(Rn, th * 0.5);
  /** a label just outside the part, on the same ray as the leader */
  const beyond = (phi: number, px = 26): V => {
    const o = P(...arc(Ro, phi));
    const dx = o[0] - C[0];
    const dy = o[1] - C[1];
    const L = Math.hypot(dx, dy) || 1;
    return [o[0] + (dx / L) * px, o[1] + (dy / L) * px];
  };

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="sm-svg w-full h-auto" role="img" aria-label="Bend cross-section">
      <defs>
        <Arrow id={`a-${uid}`} color="#0b2545" />
        <Arrow id={`b-${uid}`} color="#d97706" />
        <pattern id={`h-${uid}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="7" stroke="#94a3b8" strokeWidth="1.2" />
        </pattern>
      </defs>
      <polygon points={pts(body)} fill={`url(#h-${uid})`} stroke="none" />
      <polygon points={pts(body)} fill="rgba(226,232,240,.55)" stroke="none" />
      {show.flanges && (
        <g className="sm-fade">
          <polygon points={pts([P(-L1, 0), P(0, 0), P(0, t), P(-L1, t)])} fill="rgba(6,182,212,.35)" />
          <polygon points={pts([P(...arc(R, th)), along(R), along(Ro), P(...arc(Ro, th))])} fill="rgba(6,182,212,.35)" />
          <Tag at={[P(-L1 * 0.55, t)[0], P(-L1 * 0.55, t)[1] - 16]} color="#0e7490">
            Flange
          </Tag>
        </g>
      )}
      {show.bend && <polygon className="sm-fade" points={pts(band(R, Ro))} fill="rgba(37,99,235,.28)" />}
      {(regions === 'compression' || regions === 'both') && <polygon className="sm-fade" points={pts(band(R, Rn))} fill="rgba(37,99,235,.32)" />}
      {(regions === 'tension' || regions === 'both') && <polygon className="sm-fade" points={pts(band(Rn, Ro))} fill="rgba(239,68,68,.28)" />}
      <polyline points={pts(inside)} fill="none" stroke="#0b2545" strokeWidth={2.4} />
      <polyline points={pts(outside)} fill="none" stroke="#0b2545" strokeWidth={2.4} />
      <line x1={P(-L1, 0)[0]} y1={P(-L1, 0)[1]} x2={P(-L1, t)[0]} y2={P(-L1, t)[1]} stroke="#0b2545" strokeWidth={2.4} />
      <line x1={along(R)[0]} y1={along(R)[1]} x2={along(Ro)[0]} y2={along(Ro)[1]} stroke="#0b2545" strokeWidth={2.4} />
      {/* bend tangent lines */}
      <line x1={P(0, 0)[0]} y1={P(0, 0)[1]} x2={P(0, t)[0]} y2={P(0, t)[1]} stroke="#94a3b8" strokeDasharray="3 3" />
      <line x1={P(...arc(Ro, th))[0]} y1={P(...arc(Ro, th))[1]} x2={P(...arc(R, th))[0]} y2={P(...arc(R, th))[1]} stroke="#94a3b8" strokeDasharray="3 3" />

      {show.neutral && (
        <>
          <polyline className="sm-fade" points={pts([P(-L1, t - K * t), P(0, t - K * t), ...curve(Rn), along(Rn)])} fill="none" stroke="#d97706" strokeWidth={2.2} strokeDasharray="7 5" />
          <Tag at={[along(Rn)[0] + 6, along(Rn)[1] - 14]} color="#b45309" anchor="start" size={12.5}>
            Neutral axis
          </Tag>
        </>
      )}

      {/* centre of bend */}
      {show.radii && (
        <>
          <circle cx={C[0]} cy={C[1]} r={3.5} fill="#0b2545" />
          <Tag at={[C[0] - 8, C[1] - 12]} anchor="end" size={12}>
            Bend centre
          </Tag>
          <line className="sm-draw" pathLength={1} x1={C[0]} y1={C[1]} x2={P(...dimR)[0]} y2={P(...dimR)[1]} stroke="#2563eb" strokeWidth={1.8} markerEnd={`url(#a-${uid})`} />
          <Tag at={[(C[0] + P(...dimR)[0]) / 2 - 9, (C[1] + P(...dimR)[1]) / 2 + 2]} color="#1d4ed8" anchor="end">
            {`R = ${fmt(R, 1)}`}
          </Tag>
          <line className="sm-draw" pathLength={1} x1={C[0]} y1={C[1]} x2={P(...dimRo)[0]} y2={P(...dimRo)[1]} stroke="#0b2545" strokeWidth={1.8} markerEnd={`url(#a-${uid})`} />
          <line x1={P(...dimRo)[0]} y1={P(...dimRo)[1]} x2={beyond(th * 0.84, 14)[0]} y2={beyond(th * 0.84, 14)[1]} stroke="#0b2545" strokeWidth={1} />
          <Tag at={beyond(th * 0.84, 20)} anchor="start">
            {`Ro = ${fmt(Ro, 1)}`}
          </Tag>
          {show.neutral && (
            <>
              <line className="sm-draw" pathLength={1} x1={C[0]} y1={C[1]} x2={P(...dimRn)[0]} y2={P(...dimRn)[1]} stroke="#d97706" strokeWidth={1.8} markerEnd={`url(#b-${uid})`} />
              <line x1={P(...dimRn)[0]} y1={P(...dimRn)[1]} x2={beyond(th * 0.5, 14)[0]} y2={beyond(th * 0.5, 14)[1]} stroke="#d97706" strokeWidth={1} strokeDasharray="2 2" />
              <Tag at={beyond(th * 0.5, 20)} color="#b45309" anchor="start">
                {`Rn = ${fmt(Rn, 2)}`}
              </Tag>
            </>
          )}
        </>
      )}

      {show.kt && (
        <>
          {/* K·t measured from the inside surface at the start of the bend */}
          <line x1={P(-L1 * 0.7, t)[0]} y1={P(-L1 * 0.7, t)[1] - 22} x2={P(-L1 * 0.7, t)[0]} y2={P(-L1 * 0.7, t)[1]} stroke="#d97706" strokeWidth={1} />
          <line x1={P(-L1 * 0.7, t)[0]} y1={P(-L1 * 0.7, t)[1]} x2={P(-L1 * 0.7, t - K * t)[0]} y2={P(-L1 * 0.7, t - K * t)[1]} stroke="#d97706" strokeWidth={1.8} markerStart={`url(#b-${uid})`} markerEnd={`url(#b-${uid})`} />
          <Tag at={[P(-L1 * 0.7, t)[0] - 6, P(-L1 * 0.7, t)[1] - 22]} color="#b45309" anchor="end">
            {`K·t = ${fmt(K * t, 2)}`}
          </Tag>
        </>
      )}
      {show.thickness && (
        <>
          <line x1={P(-L1 - 1.2, 0)[0]} y1={P(-L1 - 1.2, 0)[1]} x2={P(-L1 - 1.2, t)[0]} y2={P(-L1 - 1.2, t)[1]} stroke="#0b2545" strokeWidth={1.6} markerStart={`url(#a-${uid})`} markerEnd={`url(#a-${uid})`} />
          <Tag at={[P(-L1 - 1.2, t / 2)[0] - 8, P(-L1 - 1.2, t / 2)[1]]} anchor="end">
            {`t = ${fmt(t, 1)}`}
          </Tag>
        </>
      )}
      {(() => {
        // label each surface on the second flange, on its own side of the sheet
        const at = (r: number) => {
          const e = arc(r, th);
          return P(e[0] + tan[0] * L2 * 0.62, e[1] + tan[1] * L2 * 0.62);
        };
        const pi = at(R);
        const po = at(Ro);
        const dx = pi[0] - po[0];
        const dy = pi[1] - po[1];
        const L = Math.hypot(dx, dy) || 1;
        const off = 30;
        return (
          <>
            <Tag at={[pi[0] + (dx / L) * off, pi[1] + (dy / L) * off]} color="#475569" size={11.5}>
              INSIDE
            </Tag>
            <Tag at={[po[0] - (dx / L) * off * 1.15, po[1] - (dy / L) * off * 1.15]} color="#475569" size={11.5}>
              OUTSIDE
            </Tag>
          </>
        );
      })()}
    </svg>
  );
}

/** bend angle (angular change) vs inside included angle */
export function AngleSvg({ angle }: { angle: number }) {
  const uid = useId().replace(/:/g, '');
  const W = 420;
  const H = 260;
  const th = angle * DEG;
  const O: V = [W * 0.56, H * 0.7];
  const len = 150;
  const f1: V = [O[0] - len, O[1]];
  const f2: V = [O[0] + len * Math.cos(th), O[1] - len * Math.sin(th)];
  const ext: V = [O[0] + len * 0.95, O[1]];
  const arcPath = (r: number, a0: number, a1: number) => {
    const p0: V = [O[0] + r * Math.cos(a0), O[1] - r * Math.sin(a0)];
    const p1: V = [O[0] + r * Math.cos(a1), O[1] - r * Math.sin(a1)];
    const large = a1 - a0 > Math.PI ? 1 : 0;
    return `M${p0[0]},${p0[1]} A${r},${r} 0 ${large} 0 ${p1[0]},${p1[1]}`;
  };
  const mid = (r: number, a: number): V => [O[0] + r * Math.cos(a), O[1] - r * Math.sin(a)];
  const incl = 180 - angle;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="sm-svg w-full h-auto" role="img" aria-label="Bend angle and included angle">
      <defs>
        <Arrow id={`g-${uid}`} color="#2563eb" />
        <Arrow id={`i-${uid}`} color="#059669" />
      </defs>
      <line x1={O[0]} y1={O[1]} x2={ext[0]} y2={ext[1]} stroke="#94a3b8" strokeDasharray="6 5" strokeWidth={1.6} />
      <Tag at={[ext[0] - 4, ext[1] + 16]} color="#64748b" size={11.5} anchor="end">
        original sheet direction
      </Tag>
      <line x1={f1[0]} y1={f1[1]} x2={O[0]} y2={O[1]} stroke="#0b2545" strokeWidth={6} strokeLinecap="round" />
      <line x1={O[0]} y1={O[1]} x2={f2[0]} y2={f2[1]} stroke="#0b2545" strokeWidth={6} strokeLinecap="round" />
      {angle > 1 && <path d={arcPath(64, 0, th)} fill="none" stroke="#2563eb" strokeWidth={2.4} markerEnd={`url(#g-${uid})`} />}
      {incl > 1 && <path d={arcPath(38, th, Math.PI)} fill="none" stroke="#059669" strokeWidth={2.4} markerEnd={`url(#i-${uid})`} />}
      {angle > 1 && (
        <Tag at={mid(86, th / 2)} color="#1d4ed8" anchor="start">
          {`Bend angle ${Math.round(angle)}°`}
        </Tag>
      )}
      {incl > 1 && (
        <Tag at={mid(58, (th + Math.PI) / 2)} color="#047857" anchor={angle > 120 ? 'start' : 'end'}>
          {`Included ${Math.round(incl)}°`}
        </Tag>
      )}
      <Tag at={[f1[0] + 40, f1[1] + 22]} color="#475569" size={12}>
        Flange 1
      </Tag>
      <Tag at={[f2[0] + (angle > 150 ? 0 : 12), f2[1] - 14]} color="#475569" size={12}>
        Flange 2
      </Tag>
    </svg>
  );
}

/* ---------- K-factor vs bend allowance chart (t = 2, R = 2, 90°) ---------- */

export const K_TABLE = [
  { K: 0.3, pdf: 4.24 },
  { K: 0.4, pdf: 4.4 },
  { K: 0.44, pdf: 4.52 },
  { K: 0.5, pdf: 4.71 },
];

export function KFactorChart({ K, onK }: { K: number; onK: (k: number) => void }) {
  const W = 560;
  const H = 300;
  const m = { l: 58, r: 22, t: 22, b: 48 };
  const k0 = 0.25;
  const k1 = 0.55;
  const y0 = 3.9;
  const y1 = 4.9;
  const X = (k: number) => m.l + ((k - k0) / (k1 - k0)) * (W - m.l - m.r);
  const Y = (v: number) => H - m.b - ((v - y0) / (y1 - y0)) * (H - m.t - m.b);
  const ba = (k: number) => bendAllowance(90, 2, k, 2);
  const line = useMemo(() => Array.from({ length: 61 }, (_, i) => k0 + ((k1 - k0) * i) / 60).map((k) => `${X(k)},${Y(ba(k))}`).join(' '), []);
  const [hover, setHover] = useState<number | null>(null);
  const yTicks = [4.0, 4.2, 4.4, 4.6, 4.8];
  const xTicks = [0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55];

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.buttons !== 1) return;
    pick(e);
  };
  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    const k = k0 + ((x - m.l) / (W - m.l - m.r)) * (k1 - k0);
    onK(Math.round(Math.min(0.5, Math.max(0.3, k)) * 100) / 100);
  };

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="sm-svg w-full h-auto touch-none select-none"
      role="img"
      aria-label="Bend allowance against K-factor"
      onPointerDown={pick}
      onPointerMove={onMove}
    >
      {yTicks.map((v) => (
        <g key={v}>
          <line x1={m.l} x2={W - m.r} y1={Y(v)} y2={Y(v)} stroke="#e2e8f0" />
          <text x={m.l - 8} y={Y(v)} textAnchor="end" dominantBaseline="middle" className="sm-axis">
            {v.toFixed(1)}
          </text>
        </g>
      ))}
      {xTicks.map((k) => (
        <text key={k} x={X(k)} y={H - m.b + 18} textAnchor="middle" className="sm-axis">
          {k.toFixed(2)}
        </text>
      ))}
      <line x1={m.l} x2={W - m.r} y1={H - m.b} y2={H - m.b} stroke="#94a3b8" />
      <text x={(m.l + W - m.r) / 2} y={H - 8} textAnchor="middle" className="sm-axis-title">
        K-factor
      </text>
      <text x={14} y={(m.t + H - m.b) / 2} textAnchor="middle" className="sm-axis-title" transform={`rotate(-90 14 ${(m.t + H - m.b) / 2})`}>
        Bend allowance (mm)
      </text>
      {/* usable range shaded */}
      <rect x={X(0.3)} y={m.t} width={X(0.5) - X(0.3)} height={H - m.t - m.b} fill="rgba(37,99,235,.05)" />
      <polyline points={line} fill="none" stroke="#2563eb" strokeWidth={2} />
      {/* selected K */}
      <line x1={X(K)} x2={X(K)} y1={m.t} y2={H - m.b} stroke="#0b2545" strokeDasharray="4 4" />
      <line x1={m.l} x2={X(K)} y1={Y(ba(K))} y2={Y(ba(K))} stroke="#0b2545" strokeDasharray="4 4" />
      <circle cx={X(K)} cy={Y(ba(K))} r={7} fill="#fff" stroke="#0b2545" strokeWidth={2.4} />
      <text x={X(K) + (K > 0.44 ? -12 : 12)} y={Y(ba(K)) - 16} textAnchor={K > 0.44 ? 'end' : 'start'} className="sm-svg-tag" fill="#0b2545" fontSize={13} paintOrder="stroke" stroke="#fff" strokeWidth={4}>
        {`K = ${K.toFixed(2)} → BA = ${fmt(ba(K))} mm`}
      </text>
      {K_TABLE.map((row, i) => (
        <g key={row.K} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
          <circle cx={X(row.K)} cy={Y(ba(row.K))} r={16} fill="transparent" />
          <circle cx={X(row.K)} cy={Y(ba(row.K))} r={5} fill="#2563eb" stroke="#fff" strokeWidth={2} />
          {Math.abs(row.pdf - ba(row.K)) > 0.02 && (
            <circle cx={X(row.K)} cy={Y(row.pdf)} r={5} fill="#fff" stroke="#94a3b8" strokeWidth={2} strokeDasharray="2 2" />
          )}
          {hover === i && (
            <g>
              <rect x={X(row.K) - 78} y={Y(ba(row.K)) + 14} width={156} height={44} rx={8} fill="#0b2545" />
              <text x={X(row.K)} y={Y(ba(row.K)) + 30} textAnchor="middle" fill="#fff" fontSize={12} fontWeight={800}>
                {`K = ${row.K.toFixed(2)}`}
              </text>
              <text x={X(row.K)} y={Y(ba(row.K)) + 47} textAnchor="middle" fill="#cbd5e1" fontSize={11.5}>
                {`BA = ${fmt(ba(row.K))} mm`}
              </text>
            </g>
          )}
        </g>
      ))}
    </svg>
  );
}
