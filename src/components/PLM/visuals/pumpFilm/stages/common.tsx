import { type ReactNode } from 'react';
import { Environment, Html, Lightformer, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import type { Person } from '../assets';
import type { V3 } from '../core';

/* Shared scene pieces for the stage modules: image-based lighting, floating dust and in-scene callouts. */

/** soft studio reflections for metals (generated once, no HDR download) */
export function Reflections({ warm = '#ffe9cf', cool = '#a9ccff', intensity = 1 }: { warm?: string; cool?: string; intensity?: number }) {
  return (
    <Environment resolution={256} frames={1}>
      <Lightformer form="rect" intensity={2.2 * intensity} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[10, 4, 1]} color="#ffffff" />
      <Lightformer form="rect" intensity={1.3 * intensity} position={[6, 2, 3]} rotation-y={-Math.PI / 2.4} scale={[4, 2, 1]} color={warm} />
      <Lightformer form="rect" intensity={1.0 * intensity} position={[-6, 1.5, -2]} rotation-y={Math.PI / 2} scale={[4, 2, 1]} color={cool} />
      <Lightformer form="ring" intensity={0.6 * intensity} position={[0, 2, -7]} scale={3} color="#dbeafe" />
    </Environment>
  );
}

/** airborne dust in a light beam */
export function Dust({ at, scale, count = 60, color = '#cfe6ff', size = 1.6 }: { at: V3; scale: V3; count?: number; color?: string; size?: number }) {
  return <Sparkles position={at} scale={scale} count={count} size={size} speed={0.18} opacity={0.35} color={color} noise={0.6} />;
}

/** a callout pinned in 3D: dot + glass label */
export function Callout({ at, title, sub, show = true, side = 'right', tone = 'dark' }: { at: V3; title: ReactNode; sub?: ReactNode; show?: boolean; side?: 'left' | 'right'; tone?: 'dark' | 'ok' | 'warn' }) {
  if (!show) return null;
  const border = tone === 'ok' ? 'border-emerald-300/60' : tone === 'warn' ? 'border-rose-300/70' : 'border-white/20';
  const bg = tone === 'ok' ? 'bg-emerald-950/75' : tone === 'warn' ? 'bg-rose-950/80' : 'bg-slate-950/70';
  const dot = tone === 'ok' ? 'bg-emerald-300 shadow-[0_0_8px_#6ee7b7]' : tone === 'warn' ? 'bg-rose-400 shadow-[0_0_8px_#fb7185]' : 'bg-cyan-300 shadow-[0_0_6px_#67e8f9]';
  return (
    <Html position={at} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
      <div className="relative" style={{ width: 0, height: 0 }}>
        <span className={`absolute -left-[3px] -top-[3px] h-1.5 w-1.5 rounded-full ${dot}`} />
        <div className={`plm-callout absolute whitespace-nowrap rounded-md border ${border} ${bg} px-2 py-1 text-white backdrop-blur-sm`} style={side === 'left' ? { right: 10, top: -30 } : { left: 10, top: -30 }}>
          <div className="text-[11px] font-bold leading-tight">{title}</div>
          {sub && <div className="text-[9.5px] leading-tight text-slate-300">{sub}</div>}
        </div>
      </div>
    </Html>
  );
}

/** walk a person along straight segments: returns position, heading and walk phase at time t */
export function walkPath(t: number, pts: { t: number; p: [number, number] }[]) {
  if (t <= pts[0].t) return { x: pts[0].p[0], z: pts[0].p[1], yaw: null as number | null, moving: false, phase: 0 };
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    if (t <= b.t) {
      const u = (t - a.t) / (b.t - a.t);
      const dx = b.p[0] - a.p[0];
      const dz = b.p[1] - a.p[1];
      const moving = Math.hypot(dx, dz) > 0.01;
      const dist = Math.hypot(dx, dz) * u;
      return { x: a.p[0] + dx * u, z: a.p[1] + dz * u, yaw: moving ? Math.atan2(dx, dz) : null, moving, phase: dist * 5.2 };
    }
  }
  const l = pts[pts.length - 1];
  return { x: l.p[0], z: l.p[1], yaw: null, moving: false, phase: 0 };
}

/** place and animate a person on a walk path, turning toward `face` (yaw) when standing */
export function drivePerson(person: Person, t: number, pts: { t: number; p: [number, number] }[], face: number, extra: Partial<Parameters<Person['pose']>[0]> = {}) {
  const w = walkPath(t, pts);
  person.root.position.x = w.x;
  person.root.position.z = w.z;
  const target = w.yaw ?? face;
  let d = target - person.root.rotation.y;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  person.root.rotation.y += d * (w.moving ? 0.25 : 0.12);
  person.pose({ walk: w.phase, walkAmt: w.moving ? 1 : 0, ...extra });
}

export const tmpV = new THREE.Vector3();
