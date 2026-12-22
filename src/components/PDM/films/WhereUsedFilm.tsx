import * as THREE from 'three';
import { buildPump } from '../../PLM/visuals/pumpModel';
import { Chip, Kicker, MiniFilm, Stage, bolt, link, pad, seg, useFilmTime, useKit, useTimed, type CamKey, type Kit, type Step } from './kit';

/* 2.7 Product structure and where-used: before changing an M10 bolt, a where-used search finds the three
   machines that contain it; the change becomes a new part for the pump only. */

const D = 18;
const BOLT = new THREE.Vector3(0, 1.3, 1.0);
const M = [
  { name: 'Pump P-100', qty: 8, pos: new THREE.Vector3(-3.0, 0, -1.2) },
  { name: 'Conveyor CV-20', qty: 24, pos: new THREE.Vector3(0, 0, -2.4) },
  { name: 'Fixture FX-7', qty: 6, pos: new THREE.Vector3(3.0, 0, -1.2) },
];

const STEPS: Step[] = [
  { t: 0, title: 'The part to change', text: 'An engineer wants to change bolt BLT-M10-040 (hex bolt M10 × 40) to M12.', doing: 'The bolt turns slowly in front of the shop.', why: 'A small part can be used in many products.', terms: ['Part', 'Change'] },
  { t: 3.5, title: 'Where-used search', text: 'Before changing it, PDM lists every assembly that contains this bolt.', doing: 'Links grow from the bolt to the pump, the conveyor and the fixture.', why: 'Product structure is recorded, so the search answers instantly.', terms: ['Where-used', 'Product structure'] },
  { t: 9.5, title: 'Impact: 3 assemblies', text: '38 bolts in three machines would be affected by changing this part number.', doing: 'All three machines light red.', why: 'A where-used check stops a change from breaking other designs by mistake.', terms: ['Impact analysis'] },
  { t: 13.5, title: 'Decision: a new part', text: 'Only the pump needs M12. It gets a new part BLT-M12-040; the conveyor and fixture keep M10.', doing: 'The pump link turns green with the new part; the others stay unchanged.', why: 'A new part number keeps every other product correct.', terms: ['New part number', 'Interchangeability'] },
];
const CAMERA: CamKey[] = [
  { t: 0, pos: [0.8, 1.7, 3.8], target: [0, 1.3, 1.0] },
  { t: 3.2, pos: [0.6, 2.0, 4.6], target: [0, 1.2, 0.6] },
  { t: 5, pos: [0.4, 3.6, 7.8], target: [0, 0.9, -0.8] },
  { t: 13, pos: [0.6, 3.5, 7.6], target: [0, 0.9, -0.8] },
  { t: 15, pos: [-1.6, 2.4, 4.8], target: [-1.8, 0.9, -0.6] },
  { t: 17.3, pos: [-1.6, 2.4, 4.8], target: [-1.8, 0.9, -0.6] },
  { t: 18, pos: [0.8, 1.7, 3.8], target: [0, 1.3, 1.0] },
];

function conveyor(k: Kit) {
  const g = new THREE.Group();
  const frame = k.paint('#2563eb');
  const roll = k.steel();
  for (const z of [-0.45, 0.45]) k.mesh(k.g(new THREE.BoxGeometry(2.6, 0.12, 0.06)), frame, g, [0, 0.75, z]);
  for (const x of [-1.2, 1.2]) for (const z of [-0.45, 0.45]) k.mesh(k.g(new THREE.BoxGeometry(0.08, 0.75, 0.08)), frame, g, [x, 0.37, z]);
  const rg = k.g(new THREE.CylinderGeometry(0.07, 0.07, 0.86, 20));
  for (let i = 0; i < 11; i++) {
    const r = k.mesh(rg, roll, g, [-1.2 + i * 0.24, 0.8, 0]);
    r.rotation.x = Math.PI / 2;
  }
  return g;
}
function fixture(k: Kit) {
  const g = new THREE.Group();
  const base = k.paint('#475569');
  k.mesh(k.g(new THREE.BoxGeometry(1.6, 0.18, 1.1)), base, g, [0, 0.09, 0]);
  k.mesh(k.g(new THREE.BoxGeometry(1.2, 0.5, 0.18)), k.paint('#f59e0b'), g, [0, 0.43, -0.3]);
  for (const x of [-0.45, 0, 0.45]) k.mesh(k.g(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 16)), k.steel(), g, [x, 0.38, 0.2]);
  const clamp = k.mesh(k.g(new THREE.BoxGeometry(0.5, 0.08, 0.2)), k.darkSteel(), g, [0.3, 0.72, -0.3]);
  void clamp;
  return g;
}

function Scene() {
  const k = useKit((k) => {
    const b = bolt(k);
    b.position.copy(BOLT);
    b.scale.setScalar(0.55);
    b.rotation.z = 0.25;
    const pump = buildPump();
    pump.drops.visible = false;
    pump.root.position.copy(M[0].pos).add(new THREE.Vector3(0.2, 0.1, 0));
    pump.root.scale.setScalar(0.85);
    pump.root.rotation.y = 0.6;
    k.extra.push(pump.dispose);
    const conv = conveyor(k);
    conv.position.copy(M[1].pos).add(new THREE.Vector3(0, 0.08, 0));
    const fix = fixture(k);
    fix.position.copy(M[2].pos).add(new THREE.Vector3(0, 0.08, 0));
    fix.rotation.y = -0.6;
    const pads = M.map((m) => {
      const p = pad(k, '#22d3ee', 1.4);
      p.group.position.copy(m.pos);
      return p;
    });
    const links = M.map((m) => link(k, BOLT.clone().add(new THREE.Vector3(0, -0.3, -0.1)), m.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), '#22d3ee', 0.8));
    return { b, pump, conv, fix, pads, links };
  });

  const ui = useTimed((t) => ({ found: M.map((_, i) => t >= 4.6 + i * 1.4), impact: t >= 9.8, decide: t >= 14 }));

  useFilmTime((t) => {
    k.b.rotation.y = t * 0.6;
    k.links.forEach((l, i) => {
      l.grow(seg(t, 4 + i * 1.4, 4.9 + i * 1.4));
      const red = t >= 9.8 && !(t >= 14.2 && i === 0) && t < 14.2;
      const green = t >= 14.2 && i === 0;
      const c = green ? '#22c55e' : red ? '#f43f5e' : t >= 14.2 ? '#64748b' : '#22d3ee';
      l.mat.color.set(c);
      l.mat.emissive.set(c);
      l.mat.opacity = t >= 14.2 && i > 0 ? 0.45 : 1;
      const p = k.pads[i].mat;
      p.color.set(c);
      p.emissive.set(c);
      p.emissiveIntensity = t >= 4.9 + i * 1.4 ? 1.2 : 0.15;
    });
  });

  return (
    <Stage>
      <primitive object={k.b} />
      <primitive object={k.pump.root} />
      <primitive object={k.conv} />
      <primitive object={k.fix} />
      {k.pads.map((p, i) => (
        <primitive key={i} object={p.group} />
      ))}
      {k.links.map((l, i) => (
        <primitive key={i} object={l.m} />
      ))}
      <Chip at={[0.9, 1.75, 1.0]} center={false} show={!ui.impact}>
        <Kicker>Part</Kicker>
        <div className="font-mono font-bold">BLT-M10-040</div>
        <div className="text-slate-300">Hex bolt M10 × 40</div>
      </Chip>
      {M.map((m, i) => (
        <Chip key={m.name} at={[m.pos.x, 2.15, m.pos.z]} show={ui.found[i] && !(ui.decide && i > 0)} tone={ui.decide ? (i === 0 ? 'green' : 'dark') : ui.impact ? 'red' : 'blue'}>
          <div className="font-bold">{m.name}</div>
          <div className="opacity-80">{ui.decide && i === 0 ? 'now uses BLT-M12-040' : `qty ${m.qty}`}</div>
        </Chip>
      ))}
      <Chip at={[1.5, 0.7, 1.2]} show={ui.impact && !ui.decide} tone="red">
        <div className="font-bold">3 assemblies · 38 bolts affected</div>
      </Chip>
      <Chip at={[-0.4, 1.95, 0.6]} show={ui.decide} tone="green" wide>
        <div className="font-bold">New part BLT-M12-040 for the pump only</div>
        <div className="text-emerald-200/80">Conveyor and fixture keep M10: unchanged</div>
      </Chip>
    </Stage>
  );
}

export default function WhereUsedFilm() {
  return (
    <MiniFilm title="Where-used · one bolt, three machines" duration={D} steps={STEPS} camera={CAMERA} subject="the bolt">
      <Scene />
    </MiniFilm>
  );
}
