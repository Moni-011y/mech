import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import type { Dim, V3 } from '../../utils/gearlab/types';

const DIM_COLOR = '#1d4ed8';
const REF_COLOR = '#60a5fa';

const v = (a: V3) => new THREE.Vector3(...a);

function Arrow({ at, dir, size }: { at: THREE.Vector3; dir: THREE.Vector3; size: number }) {
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()), [dir]);
  // cone tip at `at`, pointing along dir
  const pos = useMemo(() => at.clone().addScaledVector(dir.clone().normalize(), -size / 2), [at, dir, size]);
  return (
    <mesh position={pos} quaternion={q} renderOrder={20} userData={{ noExport: true }}>
      <coneGeometry args={[size * 0.28, size, 12]} />
      <meshBasicMaterial color={DIM_COLOR} depthTest={false} transparent />
    </mesh>
  );
}

function Label({ at, text, register, muted }: { at: THREE.Vector3; text: string; register: (el: HTMLDivElement | null) => void; muted?: boolean }) {
  return (
    <Html position={at} center zIndexRange={[15, 5]} style={{ pointerEvents: 'none' }}>
      <div ref={register} className={muted ? 'gl-dim-label gl-dim-label--ref' : 'gl-dim-label'}>
        {text}
      </div>
    </Html>
  );
}

function DimLine({ a, b, dashed, color = DIM_COLOR }: { a: THREE.Vector3; b: THREE.Vector3; dashed?: boolean; color?: string }) {
  return <Line points={[a, b]} color={color} lineWidth={1.4} dashed={dashed} dashSize={2} gapSize={1.5} depthTest={false} transparent renderOrder={19} />;
}

export default function Annotations({ dims, scale }: { dims: Dim[]; scale: number }) {
  const labels = useRef<(HTMLDivElement | null)[]>([]);
  const frame = useRef(0);
  const arrow = Math.min(6, Math.max(0.7, scale * 0.035));
  const ext = arrow * 0.8;

  // Simple screen-space declutter: push overlapping labels apart vertically.
  useFrame(() => {
    frame.current = (frame.current + 1) % 8;
    if (frame.current !== 0) return;
    const els = labels.current.filter((e): e is HTMLDivElement => !!e);
    els.forEach((e) => (e.style.transform = ''));
    const placed: DOMRect[] = [];
    const box = els[0]?.closest('[data-gl-viewport]')?.getBoundingClientRect();
    for (const e of els) {
      let r = e.getBoundingClientRect();
      let dx = 0;
      let dy = 0;
      // keep labels inside the viewport horizontally
      if (box) {
        if (r.right > box.right - 4) dx = box.right - 4 - r.right;
        else if (r.left < box.left + 4) dx = box.left + 4 - r.left;
        r = new DOMRect(r.left + dx, r.top, r.width, r.height);
      }
      for (let k = 0; k < 6; k++) {
        const hit = placed.find((p) => r.left < p.right + 2 && r.right > p.left - 2 && r.top < p.bottom + 1 && r.bottom > p.top - 1);
        if (!hit) break;
        const step = hit.bottom + 2 - r.top;
        dy += step;
        r = new DOMRect(r.left, r.top + step, r.width, r.height);
      }
      if (dx || dy) e.style.transform = `translate(${dx}px, ${dy}px)`;
      placed.push(r);
    }
  });

  let li = 0;
  const reg = () => {
    const i = li++;
    return (el: HTMLDivElement | null) => {
      labels.current[i] = el;
    };
  };

  let circleIdx = 0;
  return (
    <group>
      {dims.map((d, i) => {
        if (d.type === 'linear') {
          const from = v(d.from),
            to = v(d.to),
            off = v(d.offset);
          const dirOff = off.clone().normalize();
          const p1 = from.clone().add(off),
            p2 = to.clone().add(off);
          const along = p2.clone().sub(p1);
          const len = along.length();
          const u = along.clone().normalize();
          return (
            <group key={i}>
              <DimLine a={from.clone().addScaledVector(dirOff, ext * 0.4)} b={p1.clone().addScaledVector(dirOff, ext)} />
              <DimLine a={to.clone().addScaledVector(dirOff, ext * 0.4)} b={p2.clone().addScaledVector(dirOff, ext)} />
              <DimLine a={p1} b={p2} />
              {len > arrow * 2.2 && (
                <>
                  <Arrow at={p1} dir={u.clone().negate()} size={arrow} />
                  <Arrow at={p2} dir={u} size={arrow} />
                </>
              )}
              <Label at={p1.clone().add(p2).multiplyScalar(0.5).addScaledVector(dirOff, arrow * 0.9)} text={d.label} register={reg()} />
            </group>
          );
        }
        if (d.type === 'diameter') {
          const c = v(d.center);
          const u = new THREE.Vector3(Math.cos(d.angle), Math.sin(d.angle), 0);
          const a = c.clone().addScaledVector(u, -d.radius);
          const b = c.clone().addScaledVector(u, d.radius);
          const lead = d.leader ?? arrow * 3;
          const e = c.clone().addScaledVector(u, d.radius + lead);
          return (
            <group key={i}>
              <DimLine a={a} b={e} />
              <Arrow at={a} dir={u.clone().negate()} size={arrow} />
              <Arrow at={b} dir={u} size={arrow} />
              <Label at={c.clone().addScaledVector(u, d.radius + lead + arrow * 1.2)} text={d.label} register={reg()} />
            </group>
          );
        }
        // reference circle (dashed)
        const segs = 128;
        const pts: THREE.Vector3[] = [];
        const c = v(d.center);
        for (let k = 0; k <= segs; k++) {
          const t = (k / segs) * Math.PI * 2;
          pts.push(new THREE.Vector3(c.x + d.radius * Math.cos(t), c.y + d.radius * Math.sin(t), c.z));
        }
        const ang = ((100 + circleIdx++ * 38) * Math.PI) / 180;
        return (
          <group key={i}>
            <Line points={pts} color={REF_COLOR} lineWidth={1} dashed dashSize={arrow * 0.8} gapSize={arrow * 0.6} depthTest={false} transparent />
            {d.label && <Label at={new THREE.Vector3(c.x + d.radius * Math.cos(ang), c.y + d.radius * Math.sin(ang), c.z)} text={d.label} register={reg()} muted />}
          </group>
        );
      })}
    </group>
  );
}
