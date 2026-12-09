import { Line } from '@react-three/drei';
import {
  BoundaryPlane,
  DatumPlane,
  Label,
  Profile,
  StatusTag,
  type SceneProps,
} from './common';

const DEPTH = 2.4;

// ───────────── 5. PARALLELISM ─────────────
export function ParallelismScene({ dv, tz, status, hl, devMm, tolMm }: SceneProps) {
  const W = 4.6;
  const H = 1.1;
  const ang = (Math.atan(dv / W) * 180) / Math.PI;
  return (
    <group position={[0, -0.6, 0]}>
      <DatumPlane position={[0, -0.03, 0]} size={[W + 1.4, 0.04, DEPTH + 1]} label="A" hl={hl} />
      <Profile
        pts={[
          [-W / 2, 0],
          [W / 2, 0],
          [W / 2, H + dv],
          [-W / 2, H],
        ]}
        depth={DEPTH}
        status={status}
        hl={hl}
      />
      <BoundaryPlane position={[0, H, 0]} size={[W + 0.8, 0.012, DEPTH + 0.8]} hl={hl} />
      <BoundaryPlane position={[0, H + tz, 0]} size={[W + 0.8, 0.012, DEPTH + 0.8]} hl={hl} />
      <Label position={[W / 2 + 0.9, H + tz / 2, 0]} color="#1d5fd0" size={11}>
        Parallel planes · {tolMm.toFixed(2)} mm
      </Label>
      <Label position={[-W / 2 - 0.8, H + 0.35, 0]} color="#0f172a" size={11}>
        Tilt {ang.toFixed(2)}°
      </Label>
      <StatusTag status={status} devMm={devMm} tolMm={tolMm} position={[0, -0.7, DEPTH / 2 + 0.4]} />
    </group>
  );
}

// ───────────── 6. PERPENDICULARITY ─────────────
export function PerpendicularityScene({ dv, tz, status, hl, devMm, tolMm }: SceneProps) {
  const H = 3.4;
  const X0 = -1.0;
  const ang = (Math.atan(dv / (H - 0.7)) * 180) / Math.PI;
  return (
    <group position={[0, -1.5, 0]}>
      <DatumPlane position={[0, -0.03, 0]} size={[6, 0.04, DEPTH + 1]} label="A" hl={hl} />
      <Profile
        pts={[
          [-2.2, 0],
          [2.2, 0],
          [2.2, 0.7],
          [X0, 0.7],
          [X0 + dv, H],
          [-2.2, H],
        ]}
        depth={DEPTH}
        status={status}
        hl={hl}
      />
      {[0, tz].map((o) => (
        <BoundaryPlane key={o} position={[X0 + o, 0.7 + (H - 0.7) / 2 + 0.2, 0]} size={[0.012, H - 0.7 + 0.8, DEPTH + 0.8]} hl={hl} />
      ))}
      <Line points={[[X0 - 0.6, 0.7, DEPTH / 2 + 0.05], [X0 - 0.6, 1.5, DEPTH / 2 + 0.05], [X0 - 0.1, 1.5, DEPTH / 2 + 0.05]]} color="#0f172a" lineWidth={1.4} />
      <Label position={[X0 - 0.55, 1.2, DEPTH / 2 + 0.05]} color="#0f172a" size={11}>
        90°
      </Label>
      <Label position={[X0 + tz / 2 + 0.9, H + 0.5, 0]} color="#1d5fd0" size={11}>
        Zone {tolMm.toFixed(2)} mm ⟂ A
      </Label>
      <Label position={[X0 + 1.9, 2.4, DEPTH / 2]} color="#0f172a" size={11}>
        Tilt {ang.toFixed(2)}°
      </Label>
      <StatusTag status={status} devMm={devMm} tolMm={tolMm} position={[0.4, -0.6, DEPTH / 2 + 0.4]} />
    </group>
  );
}

// ───────────── 7. ANGULARITY ─────────────
export function AngularityScene({ dv, tz, status, hl, devMm, tolMm }: SceneProps) {
  const a = Math.PI / 4;
  const L = 3.2;
  const P1: [number, number] = [-1.5, 0.7];
  const phi = dv / L;
  const P2: [number, number] = [P1[0] + L * Math.cos(a + phi), P1[1] + L * Math.sin(a + phi)];
  const t: [number, number] = [Math.cos(a), Math.sin(a)];
  const n: [number, number] = [-Math.sin(a), Math.cos(a)];
  const arc: [number, number, number][] = [];
  for (let i = 0; i <= 20; i++) {
    const th = (i / 20) * a;
    arc.push([P1[0] + 1.0 * Math.cos(th), P1[1] + 1.0 * Math.sin(th), DEPTH / 2 + 0.05]);
  }
  return (
    <group position={[0, -1.4, 0]}>
      <DatumPlane position={[0, -0.03, 0]} size={[6, 0.04, DEPTH + 1]} label="A" hl={hl} />
      <Profile
        pts={[
          [-2.4, 0],
          [2.4, 0],
          [2.4, P2[1]],
          [P2[0], P2[1]],
          [P1[0], P1[1]],
          [-2.4, P1[1]],
        ]}
        depth={DEPTH}
        status={status}
        hl={hl}
      />
      {[0, tz].map((s) => (
        <BoundaryPlane
          key={s}
          position={[P1[0] + (t[0] * L) / 2 + n[0] * s, P1[1] + (t[1] * L) / 2 + n[1] * s, 0]}
          size={[L + 0.9, 0.012, DEPTH + 0.8]}
          rotation={[0, 0, a]}
          hl={hl}
        />
      ))}
      <Line points={[[P1[0], P1[1], DEPTH / 2 + 0.05], [P1[0] + 1.3, P1[1], DEPTH / 2 + 0.05]]} color="#0f172a" lineWidth={1.2} dashed dashSize={0.1} gapSize={0.07} />
      <Line points={arc} color="#0f172a" lineWidth={1.6} />
      <Label position={[P1[0] + 1.45, P1[1] + 0.34, DEPTH / 2 + 0.05]} color="#0f172a" size={12} bg>
        45° basic
      </Label>
      <Label position={[P2[0] + 0.9, P2[1] + 0.2, 0]} color="#1d5fd0" size={11}>
        Inclined zone {tolMm.toFixed(2)} mm
      </Label>
      <StatusTag status={status} devMm={devMm} tolMm={tolMm} position={[0.2, -0.7, DEPTH / 2 + 0.4]} />
    </group>
  );
}
