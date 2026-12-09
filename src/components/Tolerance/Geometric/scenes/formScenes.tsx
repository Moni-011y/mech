import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import {
  BoundaryPlane,
  DashedLine,
  DARK_STEEL,
  Feature,
  Label,
  StatusTag,
  STEEL,
  circlePoints,
  distortedCylinder,
  useGeo,
  type SceneProps,
} from './common';

// ───────────── 1. STRAIGHTNESS ─────────────
export function StraightnessScene({ dv, tz, status, hl, devMm, tolMm }: SceneProps) {
  const L = 6;
  const R = 0.5;
  const geo = useGeo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i++) {
      const u = i / 48;
      pts.push(new THREE.Vector3(-L / 2 + L * u, dv * (Math.sin(Math.PI * u) - 0.5), 0));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, R, 32, false);
  }, [dv]);
  const zF = R + 0.12; // overlay plane in front of the shaft so the zone is visible
  return (
    <group>
      <mesh geometry={geo}>
        <Feature status={status} hl={hl} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[(s * L) / 2, dv * -0.5, 0]} rotation={[0, (s * Math.PI) / 2, 0]}>
          <circleGeometry args={[R, 32]} />
          <meshStandardMaterial {...DARK_STEEL} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* ideal centerline */}
      <DashedLine points={[[-L / 2 - 0.5, 0, zF], [L / 2 + 0.5, 0, zF]]} />
      <Label position={[-L / 2 - 0.2, -0.3, zF]} color="#0f172a" size={11}>
        Ideal centerline
      </Label>
      {/* tolerance zone: two parallel lines */}
      <BoundaryPlane position={[0, 0, zF]} size={[L + 1, tz, 0.03]} hl={hl} />
      {[-1, 1].map((s) => (
        <Line key={s} points={[[-L / 2 - 0.5, (s * tz) / 2, zF + 0.02], [L / 2 + 0.5, (s * tz) / 2, zF + 0.02]]} color="#1d5fd0" lineWidth={2.2} />
      ))}
      <Label position={[L / 2 - 0.2, tz / 2 + 0.3, zF]} color="#1d5fd0" size={11}>
        Tolerance zone ({tolMm.toFixed(2)} mm)
      </Label>
      <StatusTag status={status} devMm={devMm} tolMm={tolMm} position={[0, -1.7, 0]} />
    </group>
  );
}

// ───────────── 2. FLATNESS ─────────────
export function FlatnessScene({ dv, tz, status, hl, devMm, tolMm }: SceneProps) {
  const W = 5.2;
  const D = 3.4;
  const T = 0.5;
  const geo = useGeo(() => {
    const g = new THREE.PlaneGeometry(W, D, 64, 44);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const bx = Math.cos((x / W) * Math.PI);
      const bz = Math.cos((z / D) * Math.PI);
      pos.setY(i, dv * Math.max(0, bx) * Math.max(0, bz));
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  }, [dv]);
  return (
    <group>
      <mesh position={[0, -T / 2 - 0.004, 0]}>
        <boxGeometry args={[W, T, D]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>
      <mesh geometry={geo}>
        <Feature status={status} hl={hl} />
      </mesh>
      {/* two parallel planes */}
      <BoundaryPlane position={[0, 0, 0]} size={[W + 0.7, 0.012, D + 0.7]} hl={hl} />
      <BoundaryPlane position={[0, tz, 0]} size={[W + 0.7, 0.012, D + 0.7]} hl={hl} />
      <Label position={[W / 2 + 0.55, tz / 2, 0]} color="#1d5fd0" size={11}>
        Zone {tolMm.toFixed(2)} mm
      </Label>
      <StatusTag status={status} devMm={devMm} tolMm={tolMm} position={[0, -1.5, D / 2 + 0.2]} />
    </group>
  );
}

// ───────────── 3. CIRCULARITY ─────────────
export function CircularityScene({ dv, tz, status, hl, time, devMm, tolMm }: SceneProps) {
  const R = 1.2;
  const L = 3.4;
  const spin = useRef<THREE.Group>(null);
  useFrame(() => {
    if (spin.current) spin.current.rotation.z = time * 0.5;
  });
  const off = (th: number) => (dv / 2) * Math.cos(3 * th);
  const body = useGeo(() => {
    const g = distortedCylinder(R, L, (th) => off(th));
    g.rotateX(Math.PI / 2);
    return g;
  }, [dv]);
  const zOff = L / 2 + 0.05;
  return (
    <group>
      <group ref={spin}>
        <mesh geometry={body}>
          <Feature status={status} hl={hl} />
        </mesh>
      </group>
      {/* highlighted cross-section view (front) */}
      <Line points={circlePoints(R, 140, off, zOff)} color={status === 'fail' ? '#F04444' : status === 'warn' ? '#E8A800' : '#16C66A'} lineWidth={3.5} />
      <Line points={circlePoints(R, 140, undefined, zOff)} color="#0f172a" lineWidth={1.4} dashed dashSize={0.14} gapSize={0.1} />
      {[-1, 1].map((s) => (
        <Line key={s} points={circlePoints(R + (s * tz) / 2, 140, undefined, zOff)} color="#1d5fd0" lineWidth={2.4} />
      ))}
      <mesh position={[0, 0, zOff - 0.005]}>
        <ringGeometry args={[R - tz / 2, R + tz / 2, 96]} />
        <meshBasicMaterial color="#2f7df6" transparent opacity={hl === 'tolerance' ? 0.5 : 0.22} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <Label position={[0, R + 0.62, zOff]} color="#1d5fd0" size={11}>
        Two concentric circles — zone {tolMm.toFixed(2)} mm
      </Label>
      <StatusTag status={status} devMm={devMm} tolMm={tolMm} position={[0, -R - 0.7, zOff]} />
    </group>
  );
}

// ───────────── 4. CYLINDRICITY ─────────────
export function CylindricityScene({ dv, tz, status, hl, time, devMm, tolMm }: SceneProps) {
  const R = 1.0;
  const L = 6;
  const spin = useRef<THREE.Group>(null);
  useFrame(() => {
    if (spin.current) spin.current.rotation.x = time * 0.4;
  });
  const body = useGeo(() => {
    const g = distortedCylinder(R, L, (th, y) => (dv / 2) * (0.6 * Math.cos(3 * th) + 0.4 * Math.cos((2 * Math.PI * y) / L)));
    g.rotateZ(Math.PI / 2);
    return g;
  }, [dv]);
  const wireCol = status === 'fail' ? '#F04444' : status === 'warn' ? '#E8A800' : '#16C66A';
  return (
    <group>
      <group ref={spin}>
        <mesh geometry={body}>
          <Feature status={status} hl={hl} />
        </mesh>
        <mesh geometry={body} scale={1.003}>
          <meshBasicMaterial color={wireCol} wireframe transparent opacity={0.16} />
        </mesh>
      </group>
      {/* two coaxial tolerance cylinders */}
      {[-1, 1].map((s) => (
        <mesh key={s} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[R + (s * tz) / 2, R + (s * tz) / 2, L + 0.5, 56, 1, true]} />
          <meshBasicMaterial color="#2f7df6" transparent opacity={hl === 'tolerance' ? 0.4 : 0.14} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <DashedLine points={[[-L / 2 - 0.6, 0, 0], [L / 2 + 0.6, 0, 0]]} />
      <Label position={[0, R + 0.95, 0]} color="#1d5fd0" size={11}>
        Two coaxial cylinders — radial zone {tolMm.toFixed(2)} mm
      </Label>
      <StatusTag status={status} devMm={devMm} tolMm={tolMm} position={[0, -R - 0.95, 0]} />
    </group>
  );
}
