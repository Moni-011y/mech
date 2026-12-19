import { useEffect, useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { Check, Link2 } from 'lucide-react';
import AnimationPlayer, { useFilmTime, type CamKey, type Step } from './AnimationPlayer';
import { BOM_ROWS, buildGearbox, poseModel, setHighlight, type GearboxModel } from './bomModel';

/* PLM 2.2 — CAD: the gearbox assembled from its 3D part models with assembly mates (constraints). */

const DURATION = 22;
const ASM_START = 2;
const ASM_LEN = 14;
const SPIN_START = 16.5;

interface Mate {
  t0: number;
  t1: number;
  row: number;
  type: string;
  parts: string;
  why: string;
}

const MATES: Mate[] = [
  { t0: 2.0, t1: 5.6, row: 6, type: 'Concentric + key', parts: 'Pinion ↔ input shaft', why: 'The pinion bore shares the shaft axis, and the key locks it against turning.' },
  { t0: 5.6, t1: 7.4, row: 9, type: 'Concentric + coincident', parts: 'Bearing ↔ shaft and housing bore', why: 'The bearing sits on the shaft shoulder and in the housing bore on one axis.' },
  { t0: 7.4, t1: 9.6, row: 11, type: 'Concentric', parts: 'Oil seal ↔ shaft', why: 'The seal lip is centred on the shaft so it wears evenly.' },
  { t0: 9.6, t1: 11.2, row: 12, type: 'Coincident', parts: 'Bearing cap ↔ housing face', why: 'The cap face touches the housing face and its spigot centres in the bore.' },
  { t0: 11.2, t1: 13.2, row: 15, type: 'Fastened', parts: 'Cap bolts ↔ cap and housing', why: 'Four M6 bolts per cap clamp it to the casing.' },
  { t0: 13.2, t1: 14.8, row: 2, type: 'Coincident + parallel', parts: 'Upper half ↔ gasket ↔ lower half', why: 'The split planes touch the gasket, so the halves close with no gap.' },
  { t0: 14.8, t1: 16.3, row: 14, type: 'Fastened', parts: 'Flange bolts ↔ housing halves', why: 'Six M10 bolts clamp the joint and compress the gasket.' },
];

const STEPS: Step[] = [
  { t: 0, title: 'Separate 3D part models', text: 'Each component was modelled on its own in CAD. At this point they are only files; nothing relates them to each other.' },
  { t: ASM_START, title: 'Assemble with mates', text: 'Each mate fixes a relationship, such as concentric or coincident. The shafts and gears go in first, then bearings, seals, caps and the casing.' },
  { t: SPIN_START, title: 'Check the motion', text: 'With every part constrained, the only freedom left is rotation of the shafts. The gears mesh at the correct 2:1 ratio.' },
  { t: 19.5, title: 'Assembly is validated', text: '42 parts, no interference. This assembly now feeds the drawings, the BOM and the manufacturing plan.' },
];

const CAMERA: CamKey[] = [
  { t: 0, pos: [9.5, 4.8, 12.4], target: [0, 0.75, 0] },
  { t: 8, pos: [-8.2, 4.4, 11.0], target: [0, 0.9, 0.3] },
  { t: 14, pos: [8.2, 4.6, 9.4], target: [0, 0.4, 0] },
  { t: 16.5, pos: [6.0, 3.0, 7.6], target: [0, -0.1, 0] },
  { t: 22, pos: [-5.2, 2.8, 7.4], target: [0, -0.1, 0] },
];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

function mateAt(t: number) {
  return MATES.find((m) => t >= m.t0 && t < m.t1) ?? null;
}

function Scene({ onMate }: { onMate: (i: number | null) => void }) {
  const model = useMemo<GearboxModel>(() => buildGearbox(), []);
  useEffect(() => () => model.dispose(), [model]);
  const last = useRef<number | null | undefined>(undefined);
  const tag = useRef<THREE.Group>(null);
  const [mate, setMate] = useState<Mate | null>(null);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useFilmTime((t) => {
    const p = 1 - clamp01((t - ASM_START) / ASM_LEN);
    const th = t > SPIN_START ? 1.7 * (t - SPIN_START) : 0;
    poseModel(model, p, th);
    const m = mateAt(t);
    const idx = m ? MATES.indexOf(m) : null;
    if (idx !== last.current) {
      last.current = idx;
      setHighlight(model, m ? m.row : null);
      setMate(m);
      onMate(idx);
    }
    const inst = m ? model.first.get(m.row) : undefined;
    if (inst && tag.current) {
      model.root.updateMatrixWorld(true);
      inst.obj.localToWorld(tmp.copy(inst.tag));
      tag.current.position.copy(tmp);
    }
  });

  return (
    <>
      <primitive object={model.root} />
      <mesh position={[0, -1.56, 0]} receiveShadow castShadow>
        <boxGeometry args={[11, 0.1, 8.4]} />
        <meshStandardMaterial color="#b9c4d1" metalness={0.5} roughness={0.5} />
      </mesh>
      <group ref={tag}>
        {mate && (
          <Html center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
            <div className="-translate-y-9 whitespace-nowrap rounded-lg border border-blue-300 bg-white px-2.5 py-1.5 shadow-lg">
              <div className="font-mono text-[10.5px] font-extrabold uppercase text-blue-700">Mate · {mate.type}</div>
              <div className="text-[12.5px] font-extrabold text-slate-900">{mate.parts}</div>
            </div>
          </Html>
        )}
      </group>
    </>
  );
}

export default function CadAnimation() {
  const [active, setActive] = useState<number | null>(null);
  return (
    <AnimationPlayer
      title="CAD assembly · gearbox GB-100 built from 3D part models"
      duration={DURATION}
      steps={STEPS}
      camera={CAMERA}
      aside={(t, seek) => (
        <div className="overflow-hidden rounded-2xl border border-blue-100 bg-white">
          <div className="flex items-center justify-between border-b border-blue-100 bg-blue-50/60 px-3.5 py-2">
            <span className="flex items-center gap-1.5 font-mono text-[11px] font-extrabold uppercase tracking-[0.12em] text-slate-600">
              <Link2 size={13} /> Assembly mates
            </span>
            <span className="font-mono text-[11px] font-bold text-blue-700">{MATES.filter((m) => t >= m.t1).length}/{MATES.length} applied</span>
          </div>
          <ul className="divide-y divide-slate-100">
            {MATES.map((m, i) => {
              const done = t >= m.t1;
              const on = active === i;
              return (
                <li key={m.t0}>
                  <button
                    type="button"
                    onClick={() => seek(m.t0 + 0.1)}
                    className={`flex w-full items-start gap-3 px-3.5 py-2.5 text-left transition ${on ? 'bg-blue-600 text-white' : 'hover:bg-blue-50'}`}
                  >
                    <span className={`mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full text-[11px] font-black ${on ? 'bg-white text-blue-700' : done ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-400'}`}>
                      {done ? <Check size={12} /> : i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className={`block font-mono text-[10.5px] font-extrabold uppercase tracking-wide ${on ? 'text-blue-100' : 'text-blue-700'}`}>{m.type}</span>
                      <span className="block text-[13px] font-extrabold">{m.parts}</span>
                      <span className={`block text-[12px] ${on ? 'text-blue-50' : 'text-slate-500'}`}>{m.why}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="border-t border-slate-100 px-3.5 py-2 text-[12px] text-slate-500">
            Parts: {BOM_ROWS.length} different components, 42 pieces in total. Key terms: <b>mate</b> (a constraint between two parts), <b>concentric</b> (same axis), <b>coincident</b> (faces touch).
          </p>
        </div>
      )}
    >
      <Scene onMate={setActive} />
    </AnimationPlayer>
  );
}
