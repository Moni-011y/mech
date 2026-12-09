import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import {
  DashedLine,
  DARK_STEEL,
  featureMat,
  Label,
  StatusTag,
  STATUS_COL,
  STEEL,
  circlePoints,
  useGeo,
  type SceneProps,
} from './common';

function Supports({ L, R }: { L: number; R: number }) {
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s} position={[(s * (L / 2 + 0.55)), 0, 0]}>
          <mesh position={[0, -R - 0.55, 0]}>
            <boxGeometry args={[0.9, 1.1, 1.8]} />
            <meshStandardMaterial {...DARK_STEEL} />
          </mesh>
          <mesh position={[(-s * 0.3), 0, 0]} rotation={[0, 0, (s * Math.PI) / 2]}>
            <coneGeometry args={[0.28, 0.6, 24]} />
            <meshStandardMaterial {...STEEL} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, -R - 1.15, 0]}>
        <boxGeometry args={[L + 3.4, 0.2, 2.4]} />
        <meshStandardMaterial color="#8d9bb0" metalness={0.5} roughness={0.5} />
      </mesh>
    </group>
  );
}

function Dial({
  x,
  tipY,
  reading,
  tz,
  status,
}: {
  x: number;
  tipY: number;
  reading: number;
  tz: number;
  status: 'ok' | 'warn' | 'fail';
}) {
  const needle = useRef<THREE.Group>(null);
  const half = Math.max(tz / 2, 1e-4);
  const ang = Math.max(-1.25, Math.min(1.25, (reading / half) * 0.55));
  useFrame(() => {
    if (needle.current) needle.current.rotation.z = -ang;
  });
  const bodyY = tipY + 1.9;
  return (
    <group position={[x, 0, 0]}>
      {/* plunger */}
      <mesh position={[0, tipY + 0.6, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 1.2, 12]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>
      <mesh position={[0, tipY + 0.02, 0]}>
        <sphereGeometry args={[0.08, 14, 14]} />
        <meshStandardMaterial color="#e5e7eb" metalness={0.9} roughness={0.2} />
      </mesh>
      {/* gauge body */}
      <mesh position={[0, bodyY, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.62, 0.62, 0.34, 40]} />
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[0, bodyY, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.52, 0.52, 0.02, 40]} />
        <meshBasicMaterial color="#f8fafc" />
      </mesh>
      {/* tolerance marks */}
      {[-1, 1].map((s) => (
        <group key={s} position={[0, bodyY, 0.2]} rotation={[0, 0, -s * 0.55]}>
          <mesh position={[0, 0.42, 0]}>
            <boxGeometry args={[0.04, 0.14, 0.01]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
        </group>
      ))}
      <group ref={needle} position={[0, bodyY, 0.22]}>
        <mesh position={[0, 0.22, 0]}>
          <boxGeometry args={[0.03, 0.46, 0.01]} />
          <meshBasicMaterial color={STATUS_COL[status]} />
        </mesh>
      </group>
      {/* stand */}
      <mesh position={[0, bodyY + 0.8, -0.5]}>
        <boxGeometry args={[0.18, 1.0, 0.18]} />
        <meshStandardMaterial {...DARK_STEEL} />
      </mesh>
      <mesh position={[0, bodyY + 0.3, -0.45]}>
        <boxGeometry args={[0.16, 0.16, 0.9]} />
        <meshStandardMaterial {...DARK_STEEL} />
      </mesh>
    </group>
  );
}

// ───────────── 11. CIRCULAR RUNOUT ─────────────
export function CircularRunoutScene({ dv, tz, status, hl, time, devMm, tolMm }: SceneProps) {
  const L = 4.8;
  const R = 0.8;
  const e = dv / 2;
  const spin = useRef<THREE.Group>(null);
  const th = time * 1.1;
  useFrame(() => {
    if (spin.current) spin.current.rotation.x = th;
  });
  const mat = featureMat(status, hl);
  const reading = e * Math.cos(th);
  const tipY = R + reading;
  return (
    <group position={[0, -0.2, 0]}>
      <Supports L={L} R={R} />
      <group ref={spin}>
        <mesh position={[0, e, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[R, R, L, 64]} />
          <meshStandardMaterial {...mat} metalness={0.85} roughness={0.3} />
        </mesh>
        {/* surface marker so the rotation is visible */}
        <mesh position={[0.6, e + R - 0.0, 0]}>
          <boxGeometry args={[1.0, 0.025, 0.14]} />
          <meshStandardMaterial color="#1e3a8a" />
        </mesh>
      </group>
      <DashedLine points={[[-L / 2 - 0.9, 0, 0], [L / 2 + 0.9, 0, 0]]} />
      {/* tolerance ring at the measured section */}
      {[-1, 1].map((s) => (
        <Line key={s} points={circlePoints(R + (s * tz) / 2, 90, undefined, 0.0).map(([a, b, c]) => [0, a, b + c] as [number, number, number])} color="#1d5fd0" lineWidth={2} />
      ))}
      <Dial x={0} tipY={tipY} reading={reading} tz={tz} status={status} />
      <Label position={[-L / 2 - 0.2, R + 1.2, 0]} color="#0f172a" size={11}>
        Datum axis A-B
      </Label>
      <Label position={[1.5, R + 3.0, 0]} color="#0f172a" size={11} bg>
        FIM {devMm.toFixed(3)} mm (allowed {tolMm.toFixed(3)})
      </Label>
      <StatusTag status={status} devMm={devMm} tolMm={tolMm} position={[0, -R - 1.7, 0]} />
    </group>
  );
}

// ───────────── 12. TOTAL RUNOUT ─────────────
export function TotalRunoutScene({ dv, tz, status, hl, time, devMm, tolMm }: SceneProps) {
  const L = 6.4;
  const R = 0.75;
  const e = dv / 2;
  const spin = useRef<THREE.Group>(null);
  const th = time * 1.3;
  useFrame(() => {
    if (spin.current) spin.current.rotation.x = th;
  });
  const geo = useGeo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      pts.push(new THREE.Vector3(-L / 2 + L * u, e * Math.sin(Math.PI * u), 0));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, R, 32, false);
  }, [dv]);
  const mat = featureMat(status, hl);
  const xi = ((L - 1.2) / 2) * Math.sin(time * 0.55);
  const eAt = e * Math.sin(Math.PI * ((xi + L / 2) / L));
  const reading = eAt * Math.cos(th);
  return (
    <group position={[0, -0.2, 0]}>
      <Supports L={L} R={R} />
      <group ref={spin}>
        <mesh geometry={geo}>
          <meshStandardMaterial {...mat} metalness={0.85} roughness={0.3} />
        </mesh>
      </group>
      <DashedLine points={[[-L / 2 - 0.9, 0, 0], [L / 2 + 0.9, 0, 0]]} />
      {/* two coaxial tolerance cylinders */}
      {[-1, 1].map((s) => (
        <mesh key={s} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[Math.max(0.02, R + (s * tz) / 2), Math.max(0.02, R + (s * tz) / 2), L, 48, 1, true]} />
          <meshBasicMaterial color="#2f7df6" transparent opacity={hl === 'tolerance' ? 0.4 : 0.13} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <Dial x={xi} tipY={R + reading} reading={reading} tz={tz} status={status} />
      <Label position={[-L / 2 - 0.2, R + 1.2, 0]} color="#0f172a" size={11}>
        Datum axis A-B
      </Label>
      <Label position={[0, R + 3.1, 0]} color="#0f172a" size={11} bg>
        Indicator travels along the whole surface
      </Label>
      <StatusTag status={status} devMm={devMm} tolMm={tolMm} position={[0, -R - 1.75, 0]} />
    </group>
  );
}
