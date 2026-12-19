import { useEffect, useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { Check, FileText } from 'lucide-react';
import AnimationPlayer, { useFilmTime, type CamKey, type Step } from './AnimationPlayer';
import { buildGearbox, poseModel, type GearboxModel } from './bomModel';

/* PLM 2.6 — Engineering Change Management on the gearbox: problem → ECR → ECO → CAD change → compare → BOM update → release. */

const DURATION = 24;

const STEPS: Step[] = [
  { t: 0, title: 'Released design, Rev A', text: 'The GB-100 gearbox is in service. Its input shaft GB-201 has a Ø20 mm coupling end.' },
  { t: 3, title: 'A design problem is found', text: 'A customer fits a bigger motor. The Ø20 mm shaft end is too small for the higher torque, so it is highlighted as the weak point.' },
  { t: 6.5, title: 'ECR, then ECO', text: 'An Engineering Change Request (ECR) asks for the change. After review, an Engineering Change Order (ECO) authorises it.' },
  { t: 12, title: 'Modify the CAD part and compare', text: 'GB-201 is revised from Rev A to Rev B. Only the coupling end grows to Ø25 mm; the bearing and seal seats stay Ø20 mm.' },
  { t: 17, title: 'Update the BOM', text: 'The BOM line changes from GB-201 Rev A to Rev B. All other lines are untouched, so purchasing orders nothing new.' },
  { t: 20, title: 'Approve and release', text: 'The change is approved and released. Every department now sees only Rev B.' },
];

const CAMERA: CamKey[] = [
  { t: 0, pos: [5.4, 2.6, 7.0], target: [0, -0.15, 0] },
  { t: 3.5, pos: [4.0, 1.5, 7.2], target: [-0.6, 0, 0.9] },
  { t: 10, pos: [4.2, 1.7, 7.4], target: [-0.6, 0, 0.9] },
  { t: 12.5, pos: [5.8, 3.9, 9.0], target: [0, 3.0, 0] },
  { t: 15.5, pos: [5.8, 3.9, 9.0], target: [0, 2.9, 0] },
  { t: 16.5, pos: [4.4, 2.1, 7.6], target: [-0.6, 0.3, 0.9] },
  { t: 17.5, pos: [5.4, 2.6, 7.0], target: [0, -0.15, 0] },
  { t: 24, pos: [-4.6, 2.8, 7.2], target: [0, -0.1, 0] },
];

const FLOW: { t: number; label: string; doc: string }[] = [
  { t: 3.5, label: 'Problem identified', doc: 'Shaft end too small for the new motor' },
  { t: 6.5, label: 'ECR raised', doc: 'ECR-0231 · request to enlarge GB-201 coupling end' },
  { t: 9.5, label: 'Reviewed, ECO issued', doc: 'ECO-0231 · approved by design, production, quality' },
  { t: 12.5, label: 'CAD part modified', doc: 'GB-201 Rev A → Rev B, coupling end Ø20 → Ø25' },
  { t: 14.5, label: 'Rev A and Rev B compared', doc: 'Only the coupling end differs' },
  { t: 17.5, label: 'BOM updated', doc: 'Line 4: GB-201 now Rev B' },
  { t: 20.5, label: 'Approved and released', doc: 'Rev B is the only valid revision' },
];

const smooth = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};

function Scene() {
  const model = useMemo<GearboxModel>(() => buildGearbox(), []);
  const parts = useMemo(() => {
    const redMat = model.reg.m(new THREE.MeshStandardMaterial({ color: '#c4c9cf', metalness: 1, roughness: 0.3, emissive: new THREE.Color('#e11d48'), emissiveIntensity: 0.65 }));
    const greenMat = model.reg.m(new THREE.MeshStandardMaterial({ color: '#c4c9cf', metalness: 1, roughness: 0.3, emissive: new THREE.Color('#16a34a'), emissiveIntensity: 0.55 }));
    const inB = model.make('shaftInB');
    const cmpA = model.make('shaftIn');
    const cmpB = model.make('shaftInB');
    const cmp = new THREE.Group();
    cmpA.position.set(0, 0.5, -0.33);
    cmpB.position.set(0, -0.5, -0.33);
    cmp.add(cmpA, cmpB);
    const root = model.root;
    // the shaft that is part of the base model is revision A; revision B replaces it later
    const shaftA = model.first.get(4)!.obj;
    inB.visible = false;
    root.add(inB);
    return { redMat, greenMat, inB, shaftA, cmp, cmpA, cmpB };
  }, [model]);
  useEffect(() => () => model.dispose(), [model]);

  const paint = (g: THREE.Object3D, mat: THREE.Material | null) =>
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      if (!m.userData.base) m.userData.base = m.material;
      m.material = mat ?? m.userData.base;
    });

  const tag = useRef<THREE.Group>(null);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const [phase, setPhase] = useState(0);
  const lastPhase = useRef(0);

  useFilmTime((t) => {
    poseModel(model, 0, 1.2 * t);
    const { shaftA, inB, cmp, redMat, greenMat } = parts;
    // problem: Rev A shaft pulses red; after the change Rev B takes its place and pulses green
    const swapped = t >= 15;
    shaftA.visible = !swapped;
    inB.visible = swapped;
    inB.position.copy(shaftA.position);
    inB.rotation.z = shaftA.rotation.z;
    if (t >= 3.5 && t < 6.5) paint(shaftA, redMat);
    else paint(shaftA, null);
    if (swapped && t < 18) paint(inB, greenMat);
    else paint(inB, null);
    // comparison view fades in at 12 and out at 15.5
    const s = smooth((t - 12) / 0.8) * (1 - smooth((t - 15.2) / 0.8));
    cmp.visible = s > 0.01;
    cmp.scale.setScalar(Math.max(0.001, s));

    const ph = t < 3.5 ? 0 : t < 6.5 ? 1 : t < 12 ? 2 : t < 15.5 ? 3 : t < 18 ? 4 : 5;
    if (ph !== lastPhase.current) {
      lastPhase.current = ph;
      setPhase(ph);
    }
    if (tag.current) {
      model.root.updateMatrixWorld(true);
      shaftA.localToWorld(tmp.set(0, 0.16, 1.2));
      tag.current.position.copy(tmp);
    }
  });

  const notes = ['', 'Ø20 mm coupling end: overloaded', 'ECR / ECO in progress', '', 'GB-201 Rev B fitted: Ø25 mm', 'Rev B released'];
  return (
    <>
      <primitive object={model.root} />
      <group position={[0, 3.0, 0]} rotation-y={2.14} scale={1.5}>
        <primitive object={parts.cmp} />
        {phase === 3 && <CompareLabels />}
      </group>
      <mesh position={[0, -1.56, 0]} receiveShadow castShadow>
        <boxGeometry args={[11, 0.1, 8.4]} />
        <meshStandardMaterial color="#b9c4d1" metalness={0.5} roughness={0.5} />
      </mesh>
      <group ref={tag}>
        {notes[phase] && (
          <Html center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
            <div className={`-translate-y-9 whitespace-nowrap rounded-lg border bg-white px-2.5 py-1.5 shadow-lg ${phase === 1 ? 'border-rose-400' : phase === 4 || phase === 5 ? 'border-emerald-400' : 'border-blue-300'}`}>
              <div className={`font-mono text-[10.5px] font-extrabold ${phase === 1 ? 'text-rose-600' : phase === 4 || phase === 5 ? 'text-emerald-600' : 'text-blue-700'}`}>GB-201 · Input shaft</div>
              <div className="text-[12.5px] font-extrabold text-slate-900">{notes[phase]}</div>
            </div>
          </Html>
        )}
      </group>
    </>
  );
}

function CompareLabels() {
  return (
    <>
      <Html position={[0, 0.5, -1.7]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
        <div className="whitespace-nowrap rounded-md border border-rose-300 bg-white/95 px-2 py-1 text-center shadow">
          <div className="font-mono text-[10.5px] font-extrabold text-rose-600">Rev A · old</div>
          <div className="text-[12px] font-extrabold text-slate-900">Ø20 coupling end</div>
        </div>
      </Html>
      <Html position={[0, -0.5, -1.7]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
        <div className="whitespace-nowrap rounded-md border border-emerald-300 bg-white/95 px-2 py-1 text-center shadow">
          <div className="font-mono text-[10.5px] font-extrabold text-emerald-600">Rev B · new</div>
          <div className="text-[12px] font-extrabold text-slate-900">Ø25 coupling end</div>
        </div>
      </Html>
    </>
  );
}

export default function EcmAnimation() {
  return (
    <AnimationPlayer
      title="Engineering change · gearbox input shaft GB-201 Rev A → Rev B"
      duration={DURATION}
      steps={STEPS}
      camera={CAMERA}
      aside={(t, seek) => {
        const bomB = t >= 17.5;
        return (
          <div className="grid gap-3 lg:grid-cols-2">
            <div className="overflow-hidden rounded-2xl border border-blue-100 bg-white">
              <div className="border-b border-blue-100 bg-blue-50/60 px-3.5 py-2 font-mono text-[11px] font-extrabold uppercase tracking-[0.12em] text-slate-600">Change record · ECR-0231 / ECO-0231</div>
              <ol className="divide-y divide-slate-100">
                {FLOW.map((f, i) => {
                  const done = t >= f.t;
                  const on = done && (i === FLOW.length - 1 || t < FLOW[i + 1].t);
                  return (
                    <li key={f.label}>
                      <button type="button" onClick={() => seek(f.t + 0.05)} className={`flex w-full items-start gap-3 px-3.5 py-2 text-left transition ${on ? 'bg-blue-600 text-white' : 'hover:bg-blue-50'}`}>
                        <span className={`mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full text-[11px] font-black ${on ? 'bg-white text-blue-700' : done ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-400'}`}>{done ? <Check size={12} /> : i + 1}</span>
                        <span>
                          <span className="block text-[13px] font-extrabold">{f.label}</span>
                          <span className={`flex items-center gap-1 text-[12px] ${on ? 'text-blue-50' : 'text-slate-500'}`}><FileText size={11} /> {f.doc}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
            <div className="overflow-hidden rounded-2xl border border-blue-100 bg-white">
              <div className="border-b border-blue-100 bg-blue-50/60 px-3.5 py-2 font-mono text-[11px] font-extrabold uppercase tracking-[0.12em] text-slate-600">BOM impact · what changes and what does not</div>
              <table className="w-full border-collapse text-left text-[12.5px]">
                <thead className="text-[10.5px] uppercase tracking-wider text-slate-500">
                  <tr><th className="px-3 py-2">Part no.</th><th className="px-2 py-2">Description</th><th className="px-2 py-2">Rev</th><th className="px-2 py-2">Status</th></tr>
                </thead>
                <tbody>
                  <tr className={`border-t border-slate-100 ${bomB ? 'bg-emerald-50' : t >= 3.5 ? 'bg-rose-50' : ''}`}>
                    <td className="px-3 py-1.5 font-mono font-black">GB-201</td>
                    <td className="px-2 py-1.5 font-bold">Input shaft, coupling end {bomB ? 'Ø25' : 'Ø20'}</td>
                    <td className="px-2 py-1.5 font-mono font-black">{bomB ? 'B' : 'A'}</td>
                    <td className="px-2 py-1.5 font-bold">{bomB ? 'Changed' : t >= 3.5 ? 'To change' : 'Released'}</td>
                  </tr>
                  {[['GB-301', 'Pinion, Z20 m5'], ['STD-6204', 'Ball bearing 6204 (×2)'], ['STD-TC', 'Oil seal (×2)'], ['GB-303', 'Parallel key (×2)']].map(([pn, d]) => (
                    <tr key={pn} className="border-t border-slate-100 text-slate-600">
                      <td className="px-3 py-1.5 font-mono">{pn}</td>
                      <td className="px-2 py-1.5">{d}</td>
                      <td className="px-2 py-1.5 font-mono">A</td>
                      <td className="px-2 py-1.5">Unchanged</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="border-t border-slate-100 px-3.5 py-2 text-[12px] text-slate-500">
                <b>Key terms:</b> ECR = request for a change, ECO = authorised instruction to make it, revision = controlled version letter (A, B, …). The bearing and seal seats stay Ø20 mm, so only one BOM line changes.
              </p>
            </div>
          </div>
        );
      }}
    >
      <Scene />
    </AnimationPlayer>
  );
}
