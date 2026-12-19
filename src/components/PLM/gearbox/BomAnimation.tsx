import { useEffect, useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import AnimationPlayer, { useFilmTime, type Step } from './AnimationPlayer';
import { BOM_CAMERA, BOM_ROWS, DURATION, TOTAL_PIECES, TOUR_START, TOUR_STEP, activeRowAt, applyTime, buildGearbox, setHighlight, type GearboxModel } from './bomModel';

/* PLM 2.5 — Bill of Materials. One industrial gearbox (GB-100) is broken into its components while the structured BOM is built line by line. */

const STEPS: Step[] = [
  { t: 0, title: 'One product, many parts', text: 'The GB-100 industrial gearbox (2:1 spur reduction) is a finished, assembled product. Manufacturing needs to know exactly what it is made of.' },
  { t: 3, title: 'Break the assembly into components', text: 'Bolts come off first, then the housing, the bearing caps and bearings, and finally the shafts and gears are lifted out. Nothing is left out.' },
  { t: TOUR_START, title: 'Every component becomes a BOM line', text: 'Each part gets a part number, a description, a quantity and a material. Identical parts, such as 16 cap bolts, share one line.' },
  { t: 23, title: 'The BOM is complete', text: `${BOM_ROWS.length} lines cover ${TOTAL_PIECES} physical parts. Purchasing, production and service all work from this one list.` },
];

function Scene({ onRow }: { onRow: (r: number | null) => void }) {
  const model = useMemo<GearboxModel>(() => buildGearbox(), []);
  useEffect(() => () => model.dispose(), [model]);
  const last = useRef<number | null | undefined>(undefined);
  const tag = useRef<THREE.Group>(null);
  const [label, setLabel] = useState<number | null>(null);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useFilmTime((t) => {
    applyTime(model, t);
    const row = activeRowAt(t);
    if (row !== last.current) {
      last.current = row;
      setHighlight(model, row);
      setLabel(row);
      onRow(row);
    }
    const inst = row ? model.first.get(row) : undefined;
    if (inst && tag.current) {
      model.root.updateMatrixWorld(true);
      inst.obj.localToWorld(tmp.copy(inst.tag));
      tag.current.position.copy(tmp);
    }
  });

  const info = label ? BOM_ROWS[label - 1] : null;
  return (
    <>
      <primitive object={model.root} />
      {/* assembly table */}
      <mesh position={[0, -1.56, 0]} receiveShadow castShadow>
        <boxGeometry args={[11, 0.1, 8.4]} />
        <meshStandardMaterial color="#b9c4d1" metalness={0.5} roughness={0.5} />
      </mesh>
      <group ref={tag}>
        {info && (
          <Html center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
            <div className="-translate-y-8 whitespace-nowrap rounded-lg border border-blue-300 bg-white px-2.5 py-1.5 shadow-lg">
              <div className="font-mono text-[10.5px] font-extrabold text-blue-700">{info.pn} · Qty {info.qty}</div>
              <div className="text-[12.5px] font-extrabold text-slate-900">{info.name}</div>
            </div>
          </Html>
        )}
      </group>
    </>
  );
}

export default function BomAnimation() {
  const [row, setRow] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (row === null || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(`[data-row="${row}"]`);
    if (el) listRef.current.scrollTo({ top: el.offsetTop - listRef.current.offsetTop - 44, behavior: 'smooth' });
  }, [row]);

  return (
    <AnimationPlayer
      title="Industrial gearbox GB-100 · from assembly to bill of materials"
      duration={DURATION}
      steps={STEPS}
      camera={BOM_CAMERA}
      aside={(t, seek) => (
        <div className="overflow-hidden rounded-2xl border border-blue-100 bg-white">
          <div className="flex items-center justify-between border-b border-blue-100 bg-blue-50/60 px-3.5 py-2">
            <span className="font-mono text-[11px] font-extrabold uppercase tracking-[0.12em] text-slate-600">Bill of materials · GB-100</span>
            <span className="font-mono text-[11px] font-bold text-blue-700">{BOM_ROWS.length} lines · {TOTAL_PIECES} parts</span>
          </div>
          <div ref={listRef} className="relative max-h-[22rem] overflow-auto">
            <table className="w-full min-w-[34rem] border-collapse text-left text-[12.5px]">
              <thead className="sticky top-0 z-[1] bg-white text-[10.5px] uppercase tracking-wider text-slate-500 shadow-[0_1px_0_#e2e8f0]">
                <tr>
                  <th className="px-3 py-2">Item</th>
                  <th className="px-2 py-2">Part no.</th>
                  <th className="px-2 py-2">Description</th>
                  <th className="px-2 py-2 text-right">Qty</th>
                  <th className="px-2 py-2">Material</th>
                </tr>
              </thead>
              <tbody>
                {BOM_ROWS.map((r) => {
                  const on = row === r.n;
                  const shown = t >= TOUR_START + (r.n - 1) * TOUR_STEP || t >= DURATION - 0.01;
                  return (
                    <tr
                      key={r.n}
                      data-row={r.n}
                      onClick={() => seek(TOUR_START + (r.n - 1) * TOUR_STEP + 0.05)}
                      className={`cursor-pointer border-t border-slate-100 transition-colors ${on ? 'bg-blue-600 text-white' : shown ? 'bg-white text-slate-800 hover:bg-blue-50' : 'text-slate-300 hover:bg-slate-50'}`}
                    >
                      <td className="px-3 py-1.5 font-mono font-black">{r.n}</td>
                      <td className="px-2 py-1.5 font-mono">{r.pn}</td>
                      <td className="px-2 py-1.5 font-bold">{r.name}</td>
                      <td className="px-2 py-1.5 text-right font-mono font-black">{r.qty}</td>
                      <td className="px-2 py-1.5">{r.material}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="border-t border-slate-100 px-3.5 py-2 text-[12px] text-slate-500">
            Click a line to jump to that part. Quantity is the number of identical parts per gearbox, for example 2 bearings 6204 on the input shaft.
          </p>
        </div>
      )}
    >
      <Scene onRow={setRow} />
    </AnimationPlayer>
  );
}
