import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Chip, Kicker, MiniFilm, Stage, seg, shaft, useFilmTime, useKit, useTimed, type CamKey, type Step } from './kit';

/* 2.8 Lifecycle states: the shaft rides through four gates (Work in Progress, In Review, Released,
   Obsolete); when Rev B is released, Rev A becomes obsolete and goes to the archive. */

const D = 18;
const Y = 0.95;
const GATES = [
  { x: -3.3, name: 'Work in Progress', c: '#3b82f6', note: 'Being designed or edited' },
  { x: -1.1, name: 'In Review', c: '#f59e0b', note: 'Waiting for approval' },
  { x: 1.1, name: 'Released', c: '#22c55e', note: 'Approved for production' },
  { x: 3.3, name: 'Obsolete', c: '#94a3b8', note: 'No longer to be used' },
];
const BIN = new THREE.Vector3(4.9, 0, 0);

const STEPS: Step[] = [
  { t: 0, title: 'Work in Progress', text: 'The shaft is being designed or edited. Only engineering can see and change it.', doing: 'Rev A sits in the blue gate.', why: 'Unfinished work never reaches the shop floor.', terms: ['Lifecycle state', 'Work in Progress'] },
  { t: 4, title: 'In Review', text: 'The design is submitted and waits for approval. It cannot be edited while it is reviewed.', doing: 'The shaft moves into the amber gate.', why: 'Reviewers check a frozen design, not a moving one.', terms: ['In Review', 'Approval'] },
  { t: 8, title: 'Released', text: 'Approved for use in production. Manufacturing, purchase and quality can now use it.', doing: 'The shaft passes into the green gate and glows.', why: 'Only released data is used to make parts.', terms: ['Released'] },
  { t: 12, title: 'Obsolete', text: 'Rev B is released, so Rev A becomes obsolete and must no longer be used. It stays archived for history and spares.', doing: 'Rev B enters Released; Rev A moves to the grey gate and down into the archive.', why: 'Obsolete data is kept, but marked so nobody uses it by mistake.', terms: ['Obsolete', 'Archive', 'Superseded'] },
];
const CAMERA: CamKey[] = [
  { t: 0, pos: [-2.4, 2.1, 4.4], target: [-2.8, 1.0, 0] },
  { t: 4.4, pos: [-0.6, 2.1, 4.4], target: [-1.0, 1.0, 0] },
  { t: 8.4, pos: [1.4, 2.1, 4.4], target: [1.0, 1.0, 0] },
  { t: 12.4, pos: [2.8, 3.0, 7.2], target: [2.8, 0.8, 0] },
  { t: 17.3, pos: [3.0, 2.8, 6.8], target: [3.0, 0.8, 0] },
  { t: 18, pos: [-2.4, 2.1, 4.4], target: [-2.8, 1.0, 0] },
];

function Scene() {
  const k = useKit((k) => {
    const track = new THREE.Group();
    const steelDark = k.darkSteel();
    k.mesh(k.g(new RoundedBoxGeometry(9.4, 0.08, 0.9, 2, 0.03)), k.m(new THREE.MeshStandardMaterial({ color: '#1f2937', metalness: 0.6, roughness: 0.4 })), track, [0, 0.55, 0]);
    for (const z of [-0.47, 0.47]) k.mesh(k.g(new THREE.BoxGeometry(9.4, 0.05, 0.04)), k.glow('#0ea5e9', 1.2), track, [0, 0.6, z]);
    for (let x = -4.4; x <= 4.4; x += 2.2) k.mesh(k.g(new THREE.BoxGeometry(0.1, 0.55, 0.7)), steelDark, track, [x, 0.27, 0]);
    const gates = GATES.map((g) => {
      const mat = k.glow(g.c, 0.4);
      const arch = k.mesh(k.g(new THREE.TorusGeometry(0.95, 0.06, 12, 48, Math.PI)), mat, track, [g.x, 0.6, 0]);
      arch.rotation.y = Math.PI / 2;
      return mat;
    });
    const mk = () => {
      const mat = k.m(new THREE.MeshStandardMaterial({ color: '#cfd6de', metalness: 1, roughness: 0.22, emissive: new THREE.Color('#000000') }));
      const s = shaft(k, mat);
      s.group.scale.setScalar(0.55);
      const carrier = k.mesh(k.g(new THREE.BoxGeometry(0.5, 0.18, 0.5)), steelDark, s.group, [0, -0.35, 0]);
      carrier.scale.setScalar(1 / 0.55);
      return { ...s, mat };
    };
    const a = mk();
    const b = mk();
    const bin = new THREE.Group();
    bin.position.copy(BIN);
    const binMat = k.m(new THREE.MeshStandardMaterial({ color: '#374151', metalness: 0.5, roughness: 0.6, side: THREE.DoubleSide }));
    const binG = k.g(new THREE.BoxGeometry(1.2, 0.04, 1.0));
    k.mesh(binG, binMat, bin, [0, 0.02, 0]);
    for (const [x, z, w, d] of [[0, -0.5, 1.2, 0.04], [0, 0.5, 1.2, 0.04], [-0.6, 0, 0.04, 1.0], [0.6, 0, 0.04, 1.0]] as const) k.mesh(k.g(new THREE.BoxGeometry(w, 0.5, d)), binMat, bin, [x, 0.25, z]);
    return { track, gates, a, b, bin };
  });

  const ui = useTimed((t) => ({ at: t < 4.4 ? 0 : t < 8.4 ? 1 : t < 12.6 ? 2 : 3, revB: t >= 12.6, archived: t >= 16 }));

  useFilmTime((t) => {
    // Rev A: gate to gate, then to obsolete and down into the bin
    const x = GATES[0].x + 2.2 * (seg(t, 3.8, 4.8) + seg(t, 7.8, 8.8) + seg(t, 12.8, 13.8));
    const drop = seg(t, 15.2, 16.4);
    k.a.group.position.set(x + (BIN.x - GATES[3].x) * drop, Y + Math.sin(drop * Math.PI) * 0.6 - 0.55 * drop, 0);
    k.a.group.rotation.x = t * 0.4;
    const st = t < 4.4 ? 0 : t < 8.4 ? 1 : t < 13.4 ? 2 : 3;
    const c = new THREE.Color(GATES[st].c);
    k.a.mat.emissive.copy(c).multiplyScalar(st === 3 ? 0.05 : 0.28 + 0.12 * Math.sin(t * 4));
    k.a.mat.color.set(st === 3 ? '#7b8494' : '#cfd6de');
    k.a.mat.roughness = st === 3 ? 0.6 : 0.22;
    // Rev B arrives from the left into Released
    const bx = seg(t, 12.4, 14.2);
    k.b.group.position.set(-5.2 + (GATES[2].x + 5.2) * bx, Y, 0);
    k.b.group.scale.set(0.55, 0.6, 0.6);
    k.b.group.rotation.x = t * 0.4;
    k.b.group.visible = t > 12.3;
    k.b.mat.emissive.set(t > 14 ? '#22c55e' : '#3b82f6').multiplyScalar(0.3);
    k.gates.forEach((g, i) => (g.emissiveIntensity = i === st || (i === 2 && t > 14) ? 2.6 : 0.35));
  });

  return (
    <Stage>
      <primitive object={k.track} />
      <primitive object={k.a.group} />
      <primitive object={k.b.group} />
      <primitive object={k.bin} />
      {GATES.map((g, i) => (
        <Chip key={g.name} at={[g.x, 1.85, 0]} tone={i === ui.at || (i === 2 && ui.revB) ? (['blue', 'amber', 'green', 'dark'] as const)[i] : 'dark'}>
          <div className="font-bold">{g.name}</div>
          <div className="opacity-70">{g.note}</div>
        </Chip>
      ))}
      <Chip at={[GATES[2].x, 0.4, 0.9]} show={ui.revB}>
        <div className="font-mono font-bold text-emerald-300">Rev B</div>
      </Chip>
      <Chip at={[BIN.x, 0.95, 0]} show={ui.archived}>
        <Kicker c="text-slate-400">Archive</Kicker>
        <div className="font-bold">Rev A kept for history</div>
      </Chip>
    </Stage>
  );
}

export default function LifecycleStatesFilm() {
  return (
    <MiniFilm title="Lifecycle states · WIP → Review → Released → Obsolete" duration={D} steps={STEPS} camera={CAMERA} subject="the shaft">
      <Scene />
    </MiniFilm>
  );
}
