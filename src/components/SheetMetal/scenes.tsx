import { Html, Line } from '@react-three/drei';
import { DEG, SheetPart, plateGeometry, type BendPaint } from './sheetGeometry';
import { lBracket, fmt } from './parts';
import { useEffect, useMemo } from 'react';

type V3 = [number, number, number];

function Label({ at, children, tone = 'ink' }: { at: V3; children: React.ReactNode; tone?: 'ink' | 'blue' | 'red' | 'amber' }) {
  return (
    <Html position={at} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
      <div className={`sm-3d-label is-${tone}`}>{children}</div>
    </Html>
  );
}

function Dim({ a, b, ext, color = '#0b2545' }: { a: V3; b: V3; ext?: [V3, V3][]; color?: string }) {
  // arrow heads as short V lines at both ends
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const L = Math.hypot(dx, dy) || 1;
  const ux = dx / L;
  const uy = dy / L;
  const h = Math.min(0.14, L * 0.25);
  const w = h * 0.45;
  const head = (p: V3, s: number): V3[] => [
    [p[0] + s * (ux * h) - uy * w, p[1] + s * (uy * h) + ux * w, p[2]],
    p,
    [p[0] + s * (ux * h) + uy * w, p[1] + s * (uy * h) - ux * w, p[2]],
  ];
  return (
    <group>
      <Line points={[a, b]} color={color} lineWidth={1.8} />
      <Line points={head(a, 1)} color={color} lineWidth={1.8} />
      <Line points={head(b, -1)} color={color} lineWidth={1.8} />
      {ext?.map((e, i) => <Line key={i} points={e} color="#64748b" lineWidth={1} dashed dashSize={0.06} gapSize={0.05} />)}
    </group>
  );
}

/* ---------- 2.1 thickness ---------- */
export function ThicknessScene({ t }: { t: number }) {
  const s = 0.06;
  const L = 70;
  const W = 44;
  const geo = useMemo(() => plateGeometry(L, W, t), [t]);
  useEffect(() => () => geo.dispose(), [geo]);
  const x = L * s;
  const z = (W / 2) * s;
  const top = t * s;
  const dx = x + 0.28;
  return (
    <group position={[-x / 2, 0, 0]}>
      <mesh geometry={geo} scale={s}>
        <meshStandardMaterial color="#b9c4cf" metalness={0.62} roughness={0.32} />
      </mesh>
      <Dim
        a={[dx, 0, z]}
        b={[dx, top, z]}
        ext={[
          [[x, 0, z], [dx + 0.08, 0, z]],
          [[x, top, z], [dx + 0.08, top, z]],
        ]}
        color="#2563eb"
      />
      <Label at={[dx + 0.55, top / 2, z]} tone="blue">
        t = {fmt(t, 1)} mm
      </Label>
      <Label at={[x * 0.35, top + 0.18, -z * 0.2]} tone="ink">
        Top surface
      </Label>
      <Label at={[x * 0.62, -0.18, z]} tone="ink">
        Bottom surface
      </Label>
    </group>
  );
}

/* ---------- 2.2 bending: compression / tension / neutral axis ---------- */
export function BendRegionsScene({ angle, paint }: { angle: number; paint: BendPaint }) {
  const t = 2;
  const R = 2;
  const K = 0.44;
  const L1 = 16;
  const s = 0.14;
  const spec = useMemo(() => lBracket({ t, R, K, W: 26, L1, L2: 16 }), []);
  const th = angle * DEG;
  const cy = t + R;
  const p = (r: number, phi: number): V3 => [(L1 + r * Math.sin(phi)) * s, (cy - r * Math.cos(phi)) * s, 13.2 * s];
  const mid = th / 2;
  const showLabels = angle > 20;
  const reg = paint.regions ?? 'none';
  return (
    <group position={[-L1 * s, -0.9, 0]}>
      <group scale={s}>
        <SheetPart spec={spec} angles={[angle]} paint={paint} look={{ edges: true }} />
      </group>
      {showLabels && (reg === 'compression' || reg === 'both') && (
        <Label at={(() => { const q = p(R - 4.5, mid); return q; })()} tone="blue">
          Inside · compression
        </Label>
      )}
      {showLabels && (reg === 'tension' || reg === 'both') && (
        <Label at={p(R + t + 3.6, mid * 0.6)} tone="red">
          Outside · tension
        </Label>
      )}
      {showLabels && paint.neutral && (
        <Label at={p(R + K * t + 3.2, mid * 1.75)} tone="amber">
          Neutral axis
        </Label>
      )}
    </group>
  );
}

/* ---------- 2.4 bend angle ---------- */
export function AngleScene({ angle }: { angle: number }) {
  const spec = useMemo(() => lBracket({ t: 2, R: 2, W: 40, L1: 40, L2: 32 }), []);
  const s = 0.065;
  return (
    <group position={[-1.6, -0.5, 0]} scale={s}>
      <SheetPart spec={spec} angles={[Math.max(0.01, angle)]} look={{ edges: true }} />
    </group>
  );
}

/* ---------- 2.5 flange lengths A1 / A2 (outside dimensions to the virtual sharp) ---------- */
export function BracketScene({ A1, A2, t, R }: { A1: number; A2: number; t: number; R: number }) {
  const L1 = A1 - (R + t);
  const L2 = A2 - (R + t);
  const spec = useMemo(() => lBracket({ t, R, W: 36, L1, L2 }), [t, R, L1, L2]);
  const s = 0.055;
  const z = 18 * s;
  const yA = -6 * s;
  const xA2 = (A1 + 6) * s;
  return (
    <group position={[-A1 * s * 0.5, -0.4, 0]}>
      <group scale={s}>
        <SheetPart spec={spec} look={{ edges: true }} />
      </group>
      {/* virtual sharp */}
      <Line points={[[A1 * s - 0.35, 0, z], [A1 * s, 0, z], [A1 * s, 0.35, z]]} color="#94a3b8" lineWidth={1} dashed dashSize={0.05} gapSize={0.04} />
      <Dim a={[0, yA, z]} b={[A1 * s, yA, z]} ext={[[[0, 0, z], [0, yA - 0.08, z]], [[A1 * s, 0, z], [A1 * s, yA - 0.08, z]]]} color="#2563eb" />
      <Label at={[(A1 * s) / 2, yA - 0.22, z]} tone="blue">
        A1 = {A1} mm
      </Label>
      <Dim a={[xA2, 0, z]} b={[xA2, A2 * s, z]} ext={[[[A1 * s, 0, z], [xA2 + 0.08, 0, z]], [[A1 * s, A2 * s, z], [xA2 + 0.08, A2 * s, z]]]} color="#059669" />
      <Label at={[xA2 + 0.6, (A2 * s) / 2, z]} tone="ink">
        A2 = {A2} mm
      </Label>
    </group>
  );
}
