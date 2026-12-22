import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Environment, Html, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { AXIS_Y, buildPump } from './pumpModel';

/* "Simple or complex?": the same realistic centrifugal pump used in the lesson film.
   Simple = the shaft on its own (one component). Complex = the whole pump, which can be exploded along its axis,
   assembled, and clicked part by part. Runs inside the lesson's SmViewport canvas. */

export type PumpPart = 'Casing' | 'Impeller' | 'Shaft' | 'Bearings';

/** the pump sits with its base on the viewport's shadow plane (y = -0.95), centred on x */
const LIFT = -0.95;
const SHIFT_X = 0.1;

const LABEL_AT: Record<PumpPart, (ex: number) => [number, number, number]> = {
  Casing: (ex) => [0.47 + 1.05 * ex, AXIS_Y + 0.72, -0.5],
  Impeller: (ex) => [0.47 + 0.6 * ex, AXIS_Y + 0.4 + 0.1 * ex, 0],
  Shaft: (ex) => [-0.75 - 0.85 * ex, AXIS_Y + 0.12, 0],
  Bearings: (ex) => [-0.4 - 0.4 * ex, AXIS_Y + 0.2 + 0.55 * ex, 0],
};

export default function PumpAssembly3D({ simple, exploded, sel, onPick }: { simple: boolean; exploded: boolean; sel: PumpPart | null; onPick: (p: PumpPart) => void }) {
  const kit = useMemo(() => buildPump(), []);
  const st = useRef({ ex: exploded ? 1 : 0, solo: simple ? 1 : 0, spin: 0 });
  const labelRefs = useRef<Partial<Record<PumpPart, THREE.Group | null>>>({});
  const labels = useRef<THREE.Group>(null);

  // tag every mesh with the BOM part it belongs to, and prepare a highlight material per original material
  const tagged = useMemo(() => {
    const groups: Record<PumpPart, THREE.Object3D[]> = {
      Casing: [kit.casing, kit.cover],
      Impeller: [kit.impeller],
      Shaft: [kit.shaft],
      Bearings: kit.bearings,
    };
    const meshes: { mesh: THREE.Mesh; part: PumpPart | null; base: THREE.Material }[] = [];
    kit.root.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || o === kit.drops) return;
      let part: PumpPart | null = null;
      for (const p of Object.keys(groups) as PumpPart[]) {
        let x: THREE.Object3D | null = o;
        while (x && !part) {
          if (groups[p].includes(x)) part = p;
          x = x.parent;
        }
      }
      o.userData.part = part;
      meshes.push({ mesh: o, part, base: o.material as THREE.Material });
    });
    const hi = new Map<THREE.Material, THREE.Material>();
    for (const m of meshes) {
      if (hi.has(m.base)) continue;
      const c = m.base.clone() as THREE.MeshStandardMaterial;
      c.emissive = new THREE.Color('#2563eb');
      c.emissiveIntensity = 0.55;
      hi.set(m.base, c);
    }
    return { meshes, hi };
  }, [kit]);

  useEffect(() => {
    kit.drops.visible = false;
    return () => {
      tagged.hi.forEach((m) => m.dispose());
      kit.dispose();
    };
  }, [kit, tagged]);

  // swap highlight materials on the selected part
  useEffect(() => {
    const lit = simple ? 'Shaft' : sel;
    for (const m of tagged.meshes) m.mesh.material = lit && m.part === lit ? tagged.hi.get(m.base)! : m.base;
  }, [sel, simple, tagged]);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const s = st.current;
    s.ex += ((exploded && !simple ? 1 : 0) - s.ex) * Math.min(1, dt * 4);
    s.solo += ((simple ? 1 : 0) - s.solo) * Math.min(1, dt * 5);
    const ex = s.ex * s.ex * (3 - 2 * s.ex);

    // exploded view along the pump axis: shaft out of the back, bearings lifted, impeller and casing off the front.
    // bearings and impeller ride on the spinning rotor, so their lift is counter-rotated to stay straight up.
    s.spin += dt * (simple ? 0.7 : 0.5 + 5.5 * (1 - ex));
    const up = (h: number): [number, number] => [h * Math.cos(s.spin), -h * Math.sin(s.spin)];
    kit.shaft.position.x = -0.85 * ex;
    const [by, bz] = up(0.55 * ex);
    kit.bearings[0].position.set(-0.76 - 0.3 * ex, by, bz);
    kit.bearings[1].position.set(-0.04 - 0.5 * ex, by, bz);
    const [iy, iz] = up(0.1 * ex);
    kit.impeller.position.set(0.47 + 0.6 * ex, iy, iz);
    kit.casing.position.x = 1.05 * ex;
    kit.cover.position.x = 1.6 * ex;

    // simple mode: everything but the shaft shrinks away; the shaft moves to the centre
    const keep = 1 - s.solo;
    for (const g of [kit.base, kit.frame, kit.casing, kit.cover, kit.impeller, ...kit.bearings]) {
      g.visible = keep > 0.02;
      g.scale.setScalar(Math.max(0.001, keep));
    }
    kit.root.position.set(SHIFT_X + 0.45 * s.solo, LIFT + 0.12 * s.solo, 0);
    labels.current?.position.copy(kit.root.position);

    kit.rotor.rotation.x = s.spin;
    kit.rotor.position.set(0, AXIS_Y, 0);

    for (const p of Object.keys(LABEL_AT) as PumpPart[]) {
      const l = labelRefs.current[p];
      if (l) l.position.set(...LABEL_AT[p](ex));
    }
  });

  const pick = (e: ThreeEvent<MouseEvent>) => {
    const part = e.object.userData.part as PumpPart | null;
    if (!part || simple) return;
    e.stopPropagation();
    onPick(part);
  };
  const showLabel = (p: PumpPart) => (simple ? p === 'Shaft' : sel === p || (exploded && !sel));

  return (
    <>
      <directionalLight position={[2.5, 4, 3]} intensity={1.4} color="#fff4e6" />
      <directionalLight position={[-3, 2, -2]} intensity={0.6} color="#cfe0ff" />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2} position={[0, 4, 0]} rotation-x={Math.PI / 2} scale={[6, 3, 1]} />
        <Lightformer form="rect" intensity={1.1} position={[4, 1.5, 2]} rotation-y={-Math.PI / 2.5} scale={[3, 1.6, 1]} color="#fff1e0" />
        <Lightformer form="rect" intensity={0.8} position={[-4, 1.2, -1]} rotation-y={Math.PI / 2} scale={[3, 1.6, 1]} color="#cfe3ff" />
      </Environment>
      <group onClick={pick} onPointerOver={(e) => !simple && e.object.userData.part && (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')}>
        <primitive object={kit.root} />
      </group>
      <group ref={labels} position={[SHIFT_X, LIFT, 0]}>
        {(Object.keys(LABEL_AT) as PumpPart[]).map((p) => (
          <group key={p} ref={(g) => void (labelRefs.current[p] = g)}>
            {showLabel(p) && (
              <Html center style={{ pointerEvents: 'none' }}>
                <div className={`sm-3d-label ${sel === p || simple ? 'is-blue' : ''}`}>{p}</div>
              </Html>
            )}
          </group>
        ))}
      </group>
    </>
  );
}
