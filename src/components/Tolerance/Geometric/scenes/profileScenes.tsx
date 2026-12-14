import * as THREE from 'three';
import { Line } from '@react-three/drei';
import { DatumPlane, Feature, Label, StatusTag, STEEL, useGeo, type SceneProps } from './common';

// Profile scenes share one part: a block whose top is a true (basic) curve.
const W = 5;
const H = 1.1;
const DEPTH = 2.4;
const N = 64;

/** basic (nominal) profile height above the block shoulder */
const nominalY = (x: number) => H + 0.55 * Math.cos((x / W) * Math.PI * 1.6) + 0.25;

/** nominal curve with its unit normals, plus a deviation along each normal */
function curve(off: (u: number) => number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const x = -W / 2 + W * u;
    const h = 1e-3;
    const dy = (nominalY(x + h) - nominalY(x - h)) / (2 * h);
    const L = Math.hypot(1, dy);
    const nx = -dy / L;
    const ny = 1 / L;
    const o = off(u);
    out.push([x + nx * o, nominalY(x) + ny * o]);
  }
  return out;
}

/** actual surface: wavy deviation, its peak-to-valley spread is dv (bilateral about the nominal) */
const wave = (dv: number) => (u: number) => (dv / 2) * Math.sin(u * Math.PI * 5 + 0.6) * Math.sin(Math.PI * u) ** 0.35;

function body(top: [number, number][]): [number, number][] {
  return [[-W / 2, 0], [W / 2, 0], ...[...top].reverse()];
}

function ProfileBlock({ top, status, hl }: { top: [number, number][]; status: SceneProps['status']; hl: SceneProps['hl'] }) {
  const key = top.map((p) => p[1].toFixed(4)).join(',');
  const geo = useGeo(() => {
    const pts = body(top);
    const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(s, { depth: DEPTH, bevelEnabled: false });
    g.translate(0, 0, -DEPTH / 2);
    return g;
  }, [key]);
  return (
    <mesh geometry={geo}>
      <Feature status={status} hl={hl} />
    </mesh>
  );
}

const z3 = (pts: [number, number][], z: number) => pts.map((p) => [p[0], p[1], z] as [number, number, number]);

// ───────────── PROFILE OF A LINE ─────────────
export function ProfileLineScene({ dv, tz, status, hl, devMm, tolMm, time }: SceneProps) {
  const top = curve(wave(dv));
  const zF = DEPTH / 2 + 0.02;
  // the section being checked sweeps slowly across the depth
  const zs = Math.sin(time * 0.6) * (DEPTH / 2 - 0.2);
  const col = status === 'fail' ? '#F04444' : status === 'warn' ? '#E8A800' : '#16C66A';
  return (
    <group position={[0, -1, 0]}>
      <DatumPlane position={[0, -0.03, 0]} size={[W + 1.4, 0.04, DEPTH + 1]} label="A" hl={hl} />
      <ProfileBlock top={top} status={status} hl={hl} />
      {/* line-element check: a single section through the part */}
      <Line points={z3(curve(() => 0), zs)} color="#0f172a" lineWidth={1.4} dashed dashSize={0.14} gapSize={0.1} />
      <Line points={z3(curve(() => tz / 2), zs)} color="#1d5fd0" lineWidth={2.4} />
      <Line points={z3(curve(() => -tz / 2), zs)} color="#1d5fd0" lineWidth={2.4} />
      <Line points={z3(top, zF)} color={col} lineWidth={3} />
      <Label position={[W / 2 + 0.2, nominalY(W / 2) + 0.75, zs]} color="#1d5fd0" size={11}>
        Two boundary lines · {tolMm.toFixed(2)} mm
      </Label>
      <Label position={[-W / 2 + 0.5, -0.45, zF]} color="#0f172a" size={11}>
        Checked section by section
      </Label>
      <StatusTag status={status} devMm={devMm} tolMm={tolMm} position={[0, -0.9, DEPTH / 2 + 0.3]} />
    </group>
  );
}

// ───────────── PROFILE OF A SURFACE ─────────────
function ZoneShell({ inner, outer, hl }: { inner: [number, number][]; outer: [number, number][]; hl: SceneProps['hl'] }) {
  const key = outer.map((p) => p[1].toFixed(4)).join(',') + inner.length;
  const geo = useGeo(() => {
    const pts = [...outer, ...[...inner].reverse()];
    const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(s, { depth: DEPTH + 0.5, bevelEnabled: false });
    g.translate(0, 0, -(DEPTH + 0.5) / 2);
    return g;
  }, [key]);
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial color="#2f7df6" transparent opacity={hl === 'tolerance' ? 0.45 : 0.2} depthWrite={false} />
    </mesh>
  );
}

export function ProfileSurfaceScene({ dv, tz, status, hl, devMm, tolMm }: SceneProps) {
  const top = curve(wave(dv));
  const outer = curve(() => tz / 2);
  const inner = curve(() => -tz / 2);
  const zF = DEPTH / 2 + 0.26;
  return (
    <group position={[0, -1, 0]}>
      <DatumPlane position={[0, -0.03, 0]} size={[W + 1.4, 0.04, DEPTH + 1]} label="A" hl={hl} />
      <ProfileBlock top={top} status={status} hl={hl} />
      <mesh position={[0, -0.002, 0]}>
        <boxGeometry args={[W + 0.002, 0.004, DEPTH]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>
      {/* the zone is a shell between two offset surfaces covering the whole face */}
      <ZoneShell inner={inner} outer={outer} hl={hl} />
      <Line points={z3(outer, zF)} color="#1d5fd0" lineWidth={2} />
      <Line points={z3(inner, zF)} color="#1d5fd0" lineWidth={2} />
      <Line points={z3(curve(() => 0), zF)} color="#0f172a" lineWidth={1.4} dashed dashSize={0.14} gapSize={0.1} />
      <Label position={[W / 2 + 0.3, nominalY(W / 2) + 0.8, 0]} color="#1d5fd0" size={11}>
        Two offset surfaces · {tolMm.toFixed(2)} mm
      </Label>
      <StatusTag status={status} devMm={devMm} tolMm={tolMm} position={[0, -0.9, DEPTH / 2 + 0.3]} />
    </group>
  );
}
