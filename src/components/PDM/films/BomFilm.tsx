import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { AXIS_Y, VOL, buildPump } from '../../PLM/visuals/pumpModel';
import { Chip, Kicker, MiniFilm, Stage, seg, useFilmTime, useKit, useTimed, type CamKey, type Step } from './kit';

/* 2.6 Bill of Materials: the water pump separates into its parts while the BOM fills in; the rotor
   sub-assembly shows the BOM levels; the Manufacturing BOM adds lubricant and packaging. */

const D = 20;
const SC = 1.25;

const ROWS: [string, number, string, number][] = [
  // item, qty, level, reveal time
  ['Water pump assembly', 1, '0', 3.0],
  ['Pump casing', 1, '1', 3.6],
  ['Rotor sub-assembly', 1, '1', 9.6],
  ['Impeller', 1, '2', 4.4],
  ['Shaft', 1, '2', 5.6],
  ['Bearing', 2, '2', 5.0],
  ['Mechanical seal', 1, '1', 6.2],
  ['Fasteners', 8, '1', 6.8],
];

const STEPS: Step[] = [
  { t: 0, title: 'The assembled pump', text: 'A Bill of Materials lists every material, component, sub-assembly and quantity needed to make a product.', doing: 'The complete water pump sits on its base.', why: 'Purchase, planning and assembly all work from this list.', terms: ['BOM', 'Assembly'] },
  { t: 3, title: 'Parts and quantities', text: 'PDM creates the BOM from the CAD assembly: casing, impeller, shaft, 2 bearings, seal and 8 fasteners.', doing: 'The pump separates part by part and each line of the BOM fills in.', why: 'A BOM from the CAD model always matches the design.', terms: ['Component', 'Quantity', 'Exploded view'] },
  { t: 9, title: 'Levels: parent and child', text: 'Impeller, shaft and bearings belong to the rotor sub-assembly (level 2), which belongs to the pump (level 1).', doing: 'The rotor sub-assembly is outlined and its child parts glow.', why: 'Levels show the product structure: who is the parent of whom.', terms: ['Level', 'Sub-assembly', 'Product structure'] },
  { t: 14, title: 'EBOM and MBOM', text: 'The Engineering BOM shows the pump as designed; the Manufacturing BOM adds items needed to build it, like lubricant and packaging.', doing: 'A grease cartridge and a shipping carton join the parts.', why: 'Production needs to plan and buy items that never appear in the CAD model.', terms: ['EBOM', 'MBOM', 'Make or buy'] },
];
const CAMERA: CamKey[] = [
  { t: 0, pos: [2.2, 2.1, 4.4], target: [0.2, 0.9, 0] },
  { t: 3, pos: [1.6, 2.4, 5.4], target: [0.6, 1.0, -0.2] },
  { t: 8.8, pos: [1.4, 2.5, 5.6], target: [0.7, 1.0, -0.2] },
  { t: 10.2, pos: [0.6, 1.8, 3.6], target: [0.4, 1.1, 0] },
  { t: 13.6, pos: [0.8, 1.9, 3.8], target: [0.4, 1.1, 0] },
  { t: 15.2, pos: [2.6, 2.7, 6.0], target: [0.8, 0.9, -0.3] },
  { t: 19.3, pos: [2.6, 2.7, 6.0], target: [0.8, 0.9, -0.3] },
  { t: 20, pos: [2.2, 2.1, 4.4], target: [0.2, 0.9, 0] },
];

function Scene() {
  const k = useKit((k) => {
    const pump = buildPump();
    pump.drops.visible = false;
    pump.root.scale.setScalar(SC);
    pump.root.position.set(0.25, 0, 0);
    k.extra.push(pump.dispose);
    const home = {
      casing: pump.casing.position.clone(),
      cover: pump.cover.position.clone(),
      frame: pump.frame.position.clone(),
      impeller: pump.impeller.position.clone(),
      bearings: pump.bearings.map((b) => b.position.clone()),
    };
    // mechanical seal on the shaft, between the front bearing and the impeller
    const seal = k.mesh(k.g(new THREE.TorusGeometry(0.06, 0.018, 12, 32)), k.m(new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.7 })), pump.rotor, [0.2, 0, 0]);
    seal.rotation.y = Math.PI / 2;
    // thin frame around the rotor sub-assembly (shaft, bearings, impeller), sized to the exploded parts
    const glowMat = k.m(new THREE.LineBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0 }));
    const outline = new THREE.LineSegments(k.g(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.4 * SC, 0.62 * SC, 0.62 * SC))), glowMat);
    outline.position.set(0.25 - 0.13 * SC, (AXIS_Y + 0.1) * SC, 0);
    const box = k.mesh(k.g(new RoundedBoxGeometry(1.1, 0.8, 0.8, 3, 0.03)), k.m(new THREE.MeshStandardMaterial({ color: '#a47148', roughness: 0.9 })));
    const grease = new THREE.Group();
    k.mesh(k.g(new THREE.CylinderGeometry(0.11, 0.11, 0.55, 24)), k.paint('#dc2626'), grease);
    k.mesh(k.g(new THREE.CylinderGeometry(0.03, 0.05, 0.18, 12)), k.darkSteel(), grease, [0, 0.36, 0]);
    return { pump, home, seal, outline, glowMat, box, grease };
  });

  const ui = useTimed((t) => ({ rows: ROWS.filter((r) => t >= r[3]).length, levels: t >= 9.6, mbom: t >= 15, close: t >= 10 && t < 14.4 }));

  useFilmTime((t) => {
    const p = k.pump;
    const e = (a: number) => seg(t, a, a + 0.9) * (1 - seg(t, 18.6, 19.6));
    p.casing.position.set(k.home.casing.x + 0.85 * e(3.6), k.home.casing.y, k.home.casing.z);
    p.cover.position.set(k.home.cover.x + 1.5 * e(3.6), k.home.cover.y, k.home.cover.z);
    p.impeller.position.x = VOL.X + 0.45 * e(4.4);
    p.bearings.forEach((b, i) => {
      b.position.copy(k.home.bearings[i]);
      b.position.y += 0.3 * e(5.0);
    });
    p.frame.position.set(k.home.frame.x, k.home.frame.y, k.home.frame.z - 0.75 * e(5.6));
    k.seal.position.y = 0.22 * e(6.2);
    // rotor sub-assembly outline
    k.glowMat.opacity = seg(t, 9.6, 10.4) * (1 - seg(t, 13.6, 14.4));
    // MBOM items
    const m = seg(t, 15.0, 16.0) * (1 - seg(t, 19.2, 19.8));
    k.box.position.set(-1.9, 0.4 - (1 - m) * 1.2, -0.9);
    k.box.visible = m > 0.01;
    k.grease.position.set(-1.0, 0.28 + (1 - m) * 1.2, 0.8);
    k.grease.rotation.z = 0.2;
    k.grease.visible = m > 0.01;
  });

  return (
    <Stage>
      <primitive object={k.pump.root} />
      <primitive object={k.outline} />
      <primitive object={k.box} />
      <primitive object={k.grease} />
      <Chip at={[1.55, 2.8, -0.4]} center={false} show={ui.rows > 0 && !ui.close} wide>
        <Kicker>{ui.mbom ? 'MBOM · as built' : 'EBOM · as designed'}</Kicker>
        <div className="mt-0.5 grid grid-cols-[1.3rem_1fr_1.4rem] gap-x-1 font-mono text-[10.5px]">
          {ROWS.map(([n, q, l], i) => (
            <div key={n} className={`contents transition-opacity duration-300 ${i < ui.rows ? 'opacity-100' : 'opacity-0'}`}>
              <span className="text-slate-500">{ui.levels ? l : ''}</span>
              <span className={`${i < ui.rows ? '' : 'invisible'} ${ui.levels && l === '2' ? 'pl-2 text-cyan-200' : ''}`}>{n}</span>
              <span className={`text-right font-bold ${i < ui.rows ? '' : 'invisible'}`}>{q}</span>
            </div>
          ))}
          {ui.mbom && (
            <>
              <span className="text-slate-500">1</span>
              <span className="text-amber-200">Lubricant</span>
              <span className="text-right font-bold text-amber-200">1</span>
              <span className="text-slate-500">1</span>
              <span className="text-amber-200">Packaging</span>
              <span className="text-right font-bold text-amber-200">1</span>
            </>
          )}
        </div>
      </Chip>
      <Chip at={[0.05, 2.0, 0]} show={ui.levels && !ui.mbom} tone="blue">
        <div className="font-bold">Level 1 · Rotor sub-assembly</div>
        <div className="text-sky-200/80">Level 2 · Impeller · Shaft · Bearing ×2</div>
      </Chip>
      <Chip at={[-1.5, 1.6, 0]} show={ui.mbom} tone="amber">
        <div className="font-bold">MBOM adds: lubricant, packaging</div>
      </Chip>
    </Stage>
  );
}

export default function BomFilm() {
  return (
    <MiniFilm title="Bill of Materials · water pump" duration={D} steps={STEPS} camera={CAMERA} subject="the pump">
      <Scene />
    </MiniFilm>
  );
}
