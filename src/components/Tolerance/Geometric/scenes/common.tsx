import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Edges, Html, Line } from '@react-three/drei';

export type Status = 'ok' | 'warn' | 'fail';
export type Highlight = null | 'symbol' | 'tolerance' | 'datum' | 'modifier';

export interface SceneProps {
  dv: number; // current deviation, scene units
  tz: number; // tolerance zone size, scene units
  status: Status;
  time: number; // seconds of playing time
  hl: Highlight;
  devMm: number;
  tolMm: number;
}

// scene units per mm — deviations are magnified so they are visible
export const K = 6;

export const STATUS_COL: Record<Status, string> = {
  ok: '#16C66A',
  warn: '#E8A800',
  fail: '#F04444',
};

// green = comfortably inside, yellow = inside but measurable / near the limit, red = outside (the boundary itself passes)
export function getStatus(dev: number, tol: number): Status {
  if (dev > tol + 1e-9) return 'fail';
  return dev <= 0.6 * tol ? 'ok' : 'warn';
}

export function featureMat(status: Status, hl: Highlight) {
  const boost = hl === 'symbol' ? 0.3 : 0;
  if (status === 'fail') return { color: '#e0a0a0', emissive: '#F04444', emissiveIntensity: 0.32 + boost };
  if (status === 'warn') return { color: '#d9d0b4', emissive: '#E8A800', emissiveIntensity: 0.14 + boost };
  return { color: '#c9d4e2', emissive: '#16C66A', emissiveIntensity: 0.07 + boost };
}

export const STEEL = { color: '#b4c0d0', metalness: 0.72, roughness: 0.38 };
export const DARK_STEEL = { color: '#8794a8', metalness: 0.7, roughness: 0.42 };

export function Feature({ status, hl }: { status: Status; hl: Highlight }) {
  const m = featureMat(status, hl);
  return <meshStandardMaterial {...m} metalness={0.85} roughness={0.3} />;
}

// BufferGeometry that is disposed when it is replaced (animated geometry is rebuilt every frame)
export function useGeo<T extends THREE.BufferGeometry>(factory: () => T, deps: unknown[]): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(factory, deps);
  useEffect(() => () => g.dispose(), [g]);
  return g;
}

export function Label({
  position,
  children,
  color = '#1e3a8a',
  size = 12,
  bg = false,
}: {
  position: [number, number, number];
  children: React.ReactNode;
  color?: string;
  size?: number;
  bg?: boolean;
}) {
  return (
    <Html position={position} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
      <div
        style={{
          transform: 'translate(-50%, -50%)',
          color,
          fontSize: size,
          fontFamily: 'Inter, system-ui, sans-serif',
          fontWeight: 800,
          whiteSpace: 'nowrap',
          lineHeight: 1.1,
          padding: bg ? '2px 7px' : 0,
          background: bg ? 'rgba(255,255,255,0.92)' : 'transparent',
          border: bg ? `1px solid ${color}55` : 'none',
          borderRadius: 999,
          textShadow: bg ? 'none' : '0 0 4px #fff, 0 0 4px #fff, 0 0 6px #fff',
        }}
      >
        {children}
      </div>
    </Html>
  );
}

const ZONE = '#2f7df6';

// translucent tolerance-zone box (works for planes when one dimension is tiny)
export function ZoneBox({
  position,
  size,
  hl,
  rotation,
  color = ZONE,
  opacity = 0.16,
}: {
  position: [number, number, number];
  size: [number, number, number];
  hl: Highlight;
  rotation?: [number, number, number];
  color?: string;
  opacity?: number;
}) {
  const op = hl === 'tolerance' ? 0.5 : opacity;
  return (
    <mesh position={position} rotation={rotation} scale={size}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color={color} transparent opacity={op} depthWrite={false} />
      <Edges color={color} />
    </mesh>
  );
}

// thin translucent plane used for tolerance boundary planes
export function BoundaryPlane({
  position,
  size,
  hl,
  rotation,
}: {
  position: [number, number, number];
  size: [number, number, number];
  hl: Highlight;
  rotation?: [number, number, number];
}) {
  return (
    <mesh position={position} rotation={rotation} scale={size}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color={ZONE} transparent opacity={hl === 'tolerance' ? 0.55 : 0.28} depthWrite={false} />
      <Edges color="#1d5fd0" />
    </mesh>
  );
}

export function DatumPlane({
  position,
  size,
  rotation,
  label,
  hl,
  labelPos,
}: {
  position: [number, number, number];
  size: [number, number, number];
  rotation?: [number, number, number];
  label: string;
  hl: Highlight;
  labelPos?: [number, number, number];
}) {
  const op = hl === 'datum' ? 0.55 : 0.22;
  return (
    <group>
      <mesh position={position} rotation={rotation} scale={size}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={op} depthWrite={false} />
        <Edges color="#0284c7" />
      </mesh>
      <Label position={labelPos ?? [position[0] + size[0] / 2 - 0.4, position[1] + 0.05, position[2] + size[2] / 2 - 0.3]} color="#0369a1" bg>
        DATUM {label}
      </Label>
    </group>
  );
}

export function DashedLine({
  points,
  color = '#0f172a',
}: {
  points: [number, number, number][];
  color?: string;
}) {
  return <Line points={points} color={color} lineWidth={1.6} dashed dashSize={0.16} gapSize={0.1} />;
}

// extruded 2D profile (XY) with depth along Z, centred in Z
export function Profile({
  pts,
  depth,
  status,
  hl,
  base,
  position,
}: {
  pts: [number, number][];
  depth: number;
  status?: Status;
  hl: Highlight;
  base?: boolean;
  position?: [number, number, number];
}) {
  const key = pts.map((p) => p.map((n) => n.toFixed(4)).join(',')).join(';');
  const geo = useGeo(() => {
    const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
    g.translate(0, 0, -depth / 2);
    return g;
  }, [key, depth]);
  return (
    <mesh geometry={geo} position={position}>
      {base || !status ? <meshStandardMaterial {...STEEL} /> : <Feature status={status} hl={hl} />}
    </mesh>
  );
}

// cylinder whose radius is modulated: off(theta, y) is the radial offset (scene units)
export function distortedCylinder(R: number, L: number, off: (theta: number, y: number) => number) {
  const g = new THREE.CylinderGeometry(R, R, L, 96, 48, false);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 1e-6) continue;
    const th = Math.atan2(z, x);
    const nr = R + off(th, y);
    const k = nr / r;
    pos.setXYZ(i, x * k, y, z * k);
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

export function circlePoints(R: number, seg = 120, off?: (th: number) => number, z = 0): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let i = 0; i <= seg; i++) {
    const th = (i / seg) * Math.PI * 2;
    const r = R + (off ? off(th) : 0);
    out.push([Math.cos(th) * r, Math.sin(th) * r, z]);
  }
  return out;
}

export function StatusTag({ status, devMm, tolMm, position }: { status: Status; devMm: number; tolMm: number; position: [number, number, number] }) {
  const col = STATUS_COL[status];
  return (
    <Label position={position} color={status === 'ok' ? '#0d9a52' : status === 'warn' ? '#a77a00' : '#c62f2f'} size={12} bg>
      <span style={{ color: col }}>●</span> Δ {devMm.toFixed(3)} mm / tol {tolMm.toFixed(3)} mm
    </Label>
  );
}
