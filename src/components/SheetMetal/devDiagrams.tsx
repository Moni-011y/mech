import { useId } from 'react';
import { DEG, bendAllowance } from './sheetGeometry';
import { fmt } from './parts';

/* Development diagrams for the Bend Allowance / Bend Deduction / Flat Pattern chapters.
   All geometry is computed in millimetres from the real inputs, then mapped to the screen. */

type V = [number, number];
const pts = (a: V[]) => a.map((p) => p.map((n) => n.toFixed(2)).join(',')).join(' ');

function Tag({ at, children, color = '#0b2545', anchor = 'middle', size = 12.5, weight = 800 }: { at: V; children: string; color?: string; anchor?: 'start' | 'middle' | 'end'; size?: number; weight?: number }) {
  return (
    <text x={at[0]} y={at[1]} textAnchor={anchor} dominantBaseline="middle" fill={color} fontSize={size} fontWeight={weight} paintOrder="stroke" stroke="#fff" strokeWidth={4} style={{ fontFamily: 'ui-sans-serif, system-ui' }}>
      {children}
    </text>
  );
}

function Arrow({ id, color }: { id: string; color: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,1 L10,5 L0,9 z" fill={color} />
    </marker>
  );
}

export interface DevInput {
  A1: number;
  A2: number;
  angle: number;
  R: number;
  t: number;
  K: number;
  /** progressive reveal for animations: 0 part · 1 set-back · 2 A1 + A2 · 3 flat strip · 4 BD & flat length (default: all) */
  step?: number;
  /** draw the outside set-back (OSSB) dimension on the first leg */
  setback?: boolean;
}

/** BA, outside set-back, BD and flat length for a single bend with outside dimensions A1, A2 */
export function develop({ A1, A2, angle, R, t, K }: DevInput) {
  const BA = bendAllowance(angle, R, K, t);
  const ossb = (R + t) * Math.tan((angle / 2) * DEG);
  const BD = 2 * ossb - BA;
  const flat = A1 + A2 - BD;
  return { BA, ossb, BD, flat, s1: A1 - ossb, s2: A2 - ossb };
}

/**
 * Side view of a single-bend part (outside dimensions A1 / A2 measured to the virtual sharp)
 * above its developed flat strip: straight 1 + BA + straight 2 = A1 + A2 − BD.
 */
export function DevelopmentSvg(input: DevInput) {
  const uid = useId().replace(/:/g, '');
  const { A1, A2, angle, R, t, step = 9, setback = false } = input;
  const vis = (n: number) => ({ opacity: step >= n ? 1 : 0, transition: 'opacity .5s ease' });
  const d = develop(input);
  const th = angle * DEG;
  const Ro = R + t;
  const cy = Ro; // bend centre height (outer surface of leg 1 on y = 0)
  const arc = (r: number, phi: number): V => [r * Math.sin(phi), cy - r * Math.cos(phi)];
  const dir: V = [Math.cos(th), Math.sin(th)];
  const nOut: V = [Math.sin(th), -Math.cos(th)]; // outward normal of leg 2
  const Vs: V = [d.ossb, 0]; // virtual sharp
  const x0 = Vs[0] - A1;
  const endO: V = [Vs[0] + A2 * dir[0], Vs[1] + A2 * dir[1]];
  const eI = arc(R, th);
  const endI: V = [eI[0] + d.s2 * dir[0], eI[1] + d.s2 * dir[1]];

  const N = 40;
  const outer: V[] = [[x0, 0], [0, 0], ...Array.from({ length: N + 1 }, (_, i) => arc(Ro, (th * i) / N)), endO];
  const inner: V[] = [endI, ...Array.from({ length: N + 1 }, (_, i) => arc(R, th - (th * i) / N)), [0, t], [x0, t]];

  // layout: top drawing + strip, scaled together so lengths are comparable
  const W = 640;
  const pad = 46;
  const xsTop = [x0, endO[0], Vs[0], endI[0]];
  const ysTop = [0, endO[1], endI[1], t];
  const flatTotal = A1 + A2;
  const minX = Math.min(...xsTop, x0);
  const maxX = Math.max(...xsTop, x0 + flatTotal);
  const topH = Math.max(...ysTop) - Math.min(...ysTop, 0);
  const s = Math.min((W - 2 * pad) / (maxX - minX), 260 / Math.max(topH, 1));
  const ox = pad - s * minX + ((W - 2 * pad) - s * (maxX - minX)) / 2;
  const topBase = 40 + s * Math.max(...ysTop);
  const P = (x: number, y: number): V => [ox + s * x, topBase - s * y];

  const stripY = topBase + 124;
  const stripH = Math.max(12, Math.min(22, s * t * 2.2));
  const H = stripY + stripH + 92;
  const sx = (x: number) => ox + s * (x0 + x);

  const dimOff = 22;
  const a2a = P(Vs[0] + nOut[0] * (dimOff / s), Vs[1] + nOut[1] * (dimOff / s));
  const a2b = P(endO[0] + nOut[0] * (dimOff / s), endO[1] + nOut[1] * (dimOff / s));

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="sm-svg w-full h-auto" role="img" aria-label="Bent part and its developed flat length">
      <defs>
        <Arrow id={`d-${uid}`} color="#0b2545" />
        <Arrow id={`g-${uid}`} color="#059669" />
        <Arrow id={`r-${uid}`} color="#dc2626" />
        <Arrow id={`v-${uid}`} color="#7c3aed" />
      </defs>

      {/* ---------- formed part ---------- */}
      <Tag at={[pad - 30, 18]} anchor="start" color="#64748b" size={11}>
        FORMED PART · SIDE VIEW
      </Tag>
      <polygon points={pts([...outer, ...inner].map((p) => P(...p)))} fill="#dbe7f5" stroke="#0b2545" strokeWidth={2} strokeLinejoin="round" />
      {/* bend zone */}
      <polygon
        points={pts([...Array.from({ length: N + 1 }, (_, i) => arc(Ro, (th * i) / N)), ...Array.from({ length: N + 1 }, (_, i) => arc(R, th - (th * i) / N))].map((p) => P(...p)))}
        fill="rgba(37,99,235,.35)"
      />
      <g style={vis(1)}>
      {/* virtual sharp construction */}
      <polyline points={pts([P(0, 0), P(...Vs), P(...arc(Ro, th))])} fill="none" stroke="#94a3b8" strokeDasharray="5 4" strokeWidth={1.3} />
      <circle cx={P(...Vs)[0]} cy={P(...Vs)[1]} r={3.5} fill="#fff" stroke="#64748b" strokeWidth={1.5} />
      <Tag at={[P(...Vs)[0] + 8, P(...Vs)[1] + 14]} anchor="start" color="#64748b" size={10.5} weight={700}>
        virtual sharp
      </Tag>
      {(setback || step < 9) && (
        <g>
          <line x1={P(0, t)[0]} y1={P(0, t)[1] - 34} x2={P(...Vs)[0]} y2={P(0, t)[1] - 34} stroke="#7c3aed" strokeWidth={1.5} markerStart={`url(#v-${uid})`} markerEnd={`url(#v-${uid})`} />
          <line x1={P(0, t)[0]} y1={P(0, t)[1] - 2} x2={P(0, t)[0]} y2={P(0, t)[1] - 40} stroke="#7c3aed" strokeWidth={1} />
          <line x1={P(...Vs)[0]} y1={P(...Vs)[1] - 4} x2={P(...Vs)[0]} y2={P(0, t)[1] - 40} stroke="#7c3aed" strokeWidth={1} strokeDasharray="2 2" />
          <Tag at={[(P(0, t)[0] + P(...Vs)[0]) / 2 - 4, P(0, t)[1] - 30]} anchor="end" color="#6d28d9" size={11.5}>{`OSSB = (R + t)·tan(A/2) = ${fmt(d.ossb)}`}</Tag>
        </g>
      )}
      </g>
      {/* A1 */}
      <line x1={P(x0, 0)[0]} y1={P(x0, 0)[1] + dimOff} x2={P(...Vs)[0]} y2={P(...Vs)[1] + dimOff} stroke="#0b2545" strokeWidth={1.5} markerStart={`url(#d-${uid})`} markerEnd={`url(#d-${uid})`} />
      <line x1={P(x0, 0)[0]} y1={P(x0, 0)[1] + 4} x2={P(x0, 0)[0]} y2={P(x0, 0)[1] + dimOff + 6} stroke="#64748b" />
      <line x1={P(...Vs)[0]} y1={P(...Vs)[1] + 4} x2={P(...Vs)[0]} y2={P(...Vs)[1] + dimOff + 6} stroke="#64748b" />
      <Tag at={[(P(x0, 0)[0] + P(...Vs)[0]) / 2, P(x0, 0)[1] + dimOff + 13]}>{`A1 = ${fmt(A1, 1)} mm`}</Tag>
      {/* A2 */}
      <line x1={a2a[0]} y1={a2a[1]} x2={a2b[0]} y2={a2b[1]} stroke="#0b2545" strokeWidth={1.5} markerStart={`url(#d-${uid})`} markerEnd={`url(#d-${uid})`} />
      <line x1={P(...endO)[0]} y1={P(...endO)[1]} x2={a2b[0] + nOut[0] * 6} y2={a2b[1] - nOut[1] * 6} stroke="#64748b" />
      <Tag at={[(a2a[0] + a2b[0]) / 2 + nOut[0] * 18 + 6, (a2a[1] + a2b[1]) / 2 - nOut[1] * 18]} anchor="start">{`A2 = ${fmt(A2, 1)} mm`}</Tag>
      <Tag at={[P(...arc(Ro, th / 2))[0] - 6, P(...arc(Ro, th / 2))[1] - 4]} anchor="end" color="#1d4ed8" size={11}>
        {`A = ${Math.round(angle)}°`}
      </Tag>

      {/* ---------- flat strip ---------- */}
      <g style={vis(2)}>
      <Tag at={[pad - 30, stripY - 46]} anchor="start" color="#64748b" size={11}>
        DEVELOPED FLAT PATTERN
      </Tag>
      {/* A1 + A2 reference */}
      <line x1={sx(0)} y1={stripY - 22} x2={sx(flatTotal)} y2={stripY - 22} stroke="#94a3b8" strokeWidth={1.2} strokeDasharray="4 3" />
      <Tag at={[sx(0) + 4, stripY - 32]} anchor="start" color="#64748b" size={11} weight={700}>{`A1 + A2 = ${fmt(flatTotal, 2)}`}</Tag>
      </g>
      <g style={vis(4)}>
      <rect x={sx(d.flat)} y={stripY - 27} width={Math.max(2, sx(flatTotal) - sx(d.flat))} height={10} fill="rgba(220,38,38,.25)" stroke="#dc2626" strokeWidth={1} />
      <Tag at={[sx(flatTotal), stripY - 36]} anchor="end" color="#dc2626" size={11.5}>{`− BD ${fmt(d.BD)}`}</Tag>
      </g>
      <g style={vis(3)}>

      <rect x={sx(0)} y={stripY} width={s * d.s1} height={stripH} fill="#dbe7f5" stroke="#0b2545" strokeWidth={1.6} />
      <rect x={sx(d.s1)} y={stripY} width={s * d.BA} height={stripH} fill="rgba(37,99,235,.45)" stroke="#0b2545" strokeWidth={1.6} />
      <rect x={sx(d.s1 + d.BA)} y={stripY} width={s * d.s2} height={stripH} fill="#dbe7f5" stroke="#0b2545" strokeWidth={1.6} />
      {[d.s1, d.s1 + d.BA].map((x) => (
        <line key={x} x1={sx(x)} y1={stripY - 6} x2={sx(x)} y2={stripY + stripH + 6} stroke="#2563eb" strokeDasharray="3 2" strokeWidth={1.2} />
      ))}
      {/* segment dims */}
      {(
        [
          [0, d.s1, `${fmt(d.s1)}`, '#0b2545'],
          [d.s1, d.s1 + d.BA, `BA ${fmt(d.BA)}`, '#1d4ed8'],
          [d.s1 + d.BA, d.flat, `${fmt(d.s2)}`, '#0b2545'],
        ] as [number, number, string, string][]
      ).map(([a, b, label, c], i) => (
        <g key={i}>
          <line x1={sx(a)} y1={stripY + stripH + 18} x2={sx(b)} y2={stripY + stripH + 18} stroke={c} strokeWidth={1.2} markerStart={`url(#d-${uid})`} markerEnd={`url(#d-${uid})`} />
          <Tag at={[(sx(a) + sx(b)) / 2, stripY + stripH + 32 + (i === 1 ? 14 : 0)]} color={c} size={11.5}>
            {label}
          </Tag>
        </g>
      ))}
      </g>
      <g style={vis(4)}>
      <line x1={sx(0)} y1={stripY + stripH + 62} x2={sx(d.flat)} y2={stripY + stripH + 62} stroke="#059669" strokeWidth={1.8} markerStart={`url(#g-${uid})`} markerEnd={`url(#g-${uid})`} />
      <Tag at={[(sx(0) + sx(d.flat)) / 2, stripY + stripH + 77]} color="#047857" size={13.5}>{`Flat length = ${fmt(d.flat)} mm`}</Tag>
      </g>
    </svg>
  );
}

/** horizontal 0…1 scale with highlighted ranges (X, Y, Z factors, K-factor ranges…) */
export function RangeBars({ rows, min = 0, max = 1, marker }: { rows: { label: string; lo: number; hi: number; color: string; sub?: string }[]; min?: number; max?: number; marker?: number }) {
  const X = (v: number) => ((v - min) / (max - min)) * 100;
  const num = (v: number) => (Math.abs(v * 10 - Math.round(v * 10)) < 1e-9 ? v.toFixed(1) : v.toFixed(2));
  const ticks = Array.from({ length: 11 }, (_, i) => min + ((max - min) * i) / 10);
  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.label} className="grid grid-cols-[92px_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[130px_minmax(0,1fr)]">
          <div>
            <div className="text-[14px] font-extrabold text-slate-900">{r.label}</div>
            {r.sub && <div className="text-[11.5px] leading-tight text-slate-500">{r.sub}</div>}
          </div>
          <div className="relative h-9 rounded-xl bg-slate-100">
            {ticks.map((v) => (
              <span key={v} className="absolute top-0 h-full w-px bg-white" style={{ left: `${X(v)}%` }} />
            ))}
            {r.lo === r.hi ? (
              <>
                <span className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow" style={{ left: `${X(r.lo)}%`, background: r.color }} />
                <span className="absolute top-1/2 -translate-y-1/2 whitespace-nowrap pl-3 font-mono text-[12.5px] font-extrabold text-slate-700" style={{ left: `${X(r.lo)}%` }}>
                  {num(r.lo)}
                </span>
              </>
            ) : (
              <div
                className="absolute top-1 bottom-1 flex items-center justify-center rounded-lg text-[12.5px] font-extrabold text-white shadow-sm transition-all duration-500"
                style={{ left: `${X(r.lo)}%`, width: `${X(r.hi) - X(r.lo)}%`, background: r.color }}
              >
                <span className="whitespace-nowrap px-1">{`${num(r.lo)}–${num(r.hi)}`}</span>
              </div>
            )}
            {marker !== undefined && <span className="absolute -top-1 -bottom-1 w-0.5 rounded bg-[#0b2545] transition-all" style={{ left: `${X(marker)}%` }} />}
          </div>
        </div>
      ))}
      <div className="grid grid-cols-[92px_minmax(0,1fr)] gap-3 sm:grid-cols-[130px_minmax(0,1fr)]">
        <span />
        <div className="relative h-4 font-mono text-[10.5px] font-bold text-slate-400">
          {ticks.filter((_, i) => i % 2 === 0).map((v) => (
            <span key={v} className="absolute -translate-x-1/2" style={{ left: `${X(v)}%` }}>
              {num(v)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
