import * as THREE from 'three';
import { Chip, Kicker, MiniFilm, Stage, arc, desk, seg, sheet, shaft, useFilmTime, useKit, useTimed, win, type CamKey, type Step } from './kit';

/* 2.4 Version and revision control: each check-in leaves a version; approval makes Rev A; a diameter change
   makes Rev B; a material change makes Rev C; production receives only the latest released revision. */

const D = 21;
const CENTER = new THREE.Vector3(0, 1.25, 0);
const SHELF_X = -3.0;
const PROD = new THREE.Vector3(3.2, 0, 0.6);

const STEPS: Step[] = [
  { t: 0, title: 'Every check-in is a version', text: 'Each time the engineer checks in, PDM saves a version: v1, v2, v3. These are work steps, not releases.', doing: 'Ghost copies of the shaft stack up behind it, one per check-in.', why: 'Versions record progress and let you go back a step.', terms: ['Version', 'Check-in'] },
  { t: 5, title: 'Approval makes Rev A', text: 'When the design is approved and released, it becomes revision A: the initial drawing.', doing: 'A gold ring sweeps along the shaft and stamps it Rev A.', why: 'A revision is a formally approved, released change.', terms: ['Revision', 'Release'] },
  { t: 8.5, title: 'Rev B: diameter changed', text: 'A change raises the journal diameter from 30 to 32 mm. Released as Rev B; Rev A moves to history.', doing: 'The shaft grows; a copy of Rev A goes to the history shelf marked superseded.', why: 'Nothing is overwritten: older products can still be traced and serviced.', terms: ['Rev B', 'Superseded', 'History'] },
  { t: 12.5, title: 'Rev C: material updated', text: 'The material specification is updated from SS 304 to SS 316. Released as Rev C.', doing: 'The shaft’s finish changes; Rev B joins the history shelf.', why: 'Each revision is one approved, traceable change.', terms: ['Rev C', 'Material specification'] },
  { t: 16, title: 'Production uses the latest', text: 'The shop floor receives Rev C only. An old Rev A drawing is blocked.', doing: 'The Rev C drawing reaches production; a Rev A copy is stopped with a red cross.', why: 'Revision control prevents the use of outdated drawings.', terms: ['Released revision', 'Outdated drawing'] },
];
const CAMERA: CamKey[] = [
  { t: 0, pos: [2.4, 2.2, 4.6], target: [0, 1.2, -0.4] },
  { t: 4.6, pos: [1.6, 2.0, 4.0], target: [0, 1.2, -0.3] },
  { t: 8.2, pos: [0.4, 1.8, 4.0], target: [0, 1.2, 0] },
  { t: 12.2, pos: [-1.4, 2.2, 5.6], target: [-1.2, 1.2, 0] },
  { t: 15.8, pos: [-1.0, 2.3, 5.8], target: [-0.8, 1.2, 0] },
  { t: 17.4, pos: [1.6, 2.6, 7.0], target: [1.2, 1.2, 0] },
  { t: 21, pos: [2.4, 2.2, 4.6], target: [0, 1.2, -0.4] },
];

function Scene() {
  const k = useKit((k) => {
    const mat = k.m(new THREE.MeshStandardMaterial({ color: '#cfd6de', metalness: 1, roughness: 0.22, emissive: new THREE.Color('#000000') }));
    const main = shaft(k, mat);
    main.group.position.copy(CENTER);
    const ghostMat = k.ghost('#38bdf8', 0.22);
    const ghosts = [0, 1, 2].map(() => {
      const g = shaft(k, ghostMat);
      g.key.material = ghostMat;
      return g.group;
    });
    const ringMat = k.glow('#fbbf24', 2.6);
    const ring = k.mesh(k.g(new THREE.TorusGeometry(0.32, 0.025, 12, 48)), ringMat);
    ring.rotation.y = Math.PI / 2;
    const histMat = k.m(new THREE.MeshStandardMaterial({ color: '#8b95a3', metalness: 0.8, roughness: 0.45 }));
    const histA = shaft(k, histMat).group;
    const histB = shaft(k, histMat).group;
    const shelf = k.mesh(k.g(new THREE.BoxGeometry(2.8, 0.06, 0.8)), k.darkSteel(), undefined, [SHELF_X, 0.7, -0.2]);
    const shelfLegs = [-1.3, 1.3].map((x) => k.mesh(k.g(new THREE.BoxGeometry(0.06, 0.7, 0.7)), k.darkSteel(), undefined, [SHELF_X + x, 0.35, -0.2]));
    const prod = desk(k, 'SHOP FLOOR · RELEASED ONLY', 'PMP-SH-001 Rev C');
    prod.position.copy(PROD);
    prod.rotation.y = -0.55;
    const revC = sheet(k, 'PMP-SH-001 · REV C', 'released', '#16a34a');
    const revOld = sheet(k, 'PMP-SH-001 · REV A', 'old copy', '#64748b');
    const cross = new THREE.Group();
    const xm = k.glow('#f43f5e', 2.2);
    for (const a of [0.78, -0.78]) {
      const b = k.mesh(k.g(new THREE.BoxGeometry(0.06, 0.62, 0.02)), xm, cross);
      b.rotation.z = a;
    }
    return { main, mat, ghosts, ring, ringMat, histA, histB, shelf, shelfLegs, prod, revC, revOld, cross, tmp: new THREE.Vector3(), tmp2: new THREE.Vector3() };
  });

  const ui = useTimed((t) => ({
    v: t < 1 ? 0 : t < 2.4 ? 1 : t < 3.8 ? 2 : 3,
    rev: t < 6 ? '' : t < 9 ? 'A' : t < 13 ? 'B' : 'C',
    dia: t < 9.6 ? 30 : 32,
    mat: t < 13.6 ? 'SS 304' : 'SS 316',
    histA: t >= 10.8,
    histB: t >= 14.6,
    blocked: t >= 18.2,
    table: t >= 16,
  }));

  useFilmTime((t) => {
    k.ghosts.forEach((g, i) => {
      const u = seg(t, 1 + i * 1.4, 1.8 + i * 1.4);
      g.position.set(CENTER.x, CENTER.y, CENTER.z - 0.45 * (i + 1) * u);
      g.visible = u > 0.01 && t < 8.5;
      g.scale.setScalar(1);
    });
    const sweep = seg(t, 5.6, 7.0);
    k.ring.position.set(-1.25 + 2.5 * sweep, CENTER.y, CENTER.z);
    k.ring.visible = sweep > 0.01 && sweep < 0.99;
    const grow = 1 + 0.12 * seg(t, 9.2, 10.4);
    k.main.group.scale.set(1, grow, grow);
    const c = new THREE.Color('#cfd6de').lerp(new THREE.Color('#e8d7b8'), seg(t, 13.0, 14.2));
    k.mat.color.copy(c);
    const flash = win(t, 5.8, 6.2, 7.0, 7.8) + win(t, 9.0, 9.4, 10.4, 11.2) + win(t, 13.0, 13.4, 14.2, 15.0);
    k.mat.emissive.set('#fbbf24').multiplyScalar(0.35 * flash);
    k.main.group.rotation.x = t * 0.3;
    // history shelf
    const a = seg(t, 9.8, 11.2);
    arc(CENTER, k.tmp.set(SHELF_X - 0.4, 0.95, -0.25), a, 0.8, k.histA.position);
    k.histA.scale.setScalar(0.55);
    k.histA.visible = a > 0.01;
    const b = seg(t, 13.6, 15.0);
    arc(CENTER, k.tmp.set(SHELF_X + 0.6, 0.95, 0.05), b, 0.8, k.histB.position);
    k.histB.scale.set(0.55, 0.55 * 1.12, 0.55 * 1.12);
    k.histB.visible = b > 0.01;
    // production gets Rev C; an old Rev A copy is blocked
    const p = seg(t, 16.4, 17.6);
    k.tmp2.set(PROD.x - 0.45, 1.65, PROD.z + 0.5);
    arc(k.tmp.set(0.4, 1.9, 0), k.tmp2, p, 1, k.revC.m.position);
    k.revC.m.scale.setScalar(0.5 + 0.5 * p);
    k.revC.m.rotation.y = -0.5 * p;
    k.revC.m.visible = p > 0.01;
    const o = seg(t, 17.6, 18.4);
    k.revOld.m.position.set(SHELF_X + 0.4 + 2.6 * o, 1.6, 0.6);
    k.revOld.m.visible = o > 0.01;
    k.cross.position.set(k.revOld.m.position.x, 1.6, 0.62);
    k.cross.visible = t > 18.2;
  });

  return (
    <Stage>
      <primitive object={k.main.group} />
      {k.ghosts.map((g, i) => (
        <primitive key={i} object={g} />
      ))}
      <primitive object={k.ring} />
      <primitive object={k.histA} />
      <primitive object={k.histB} />
      <primitive object={k.shelf} />
      {k.shelfLegs.map((l, i) => (
        <primitive key={i} object={l} />
      ))}
      <primitive object={k.prod} />
      <primitive object={k.revC.m} />
      <primitive object={k.revOld.m} />
      <primitive object={k.cross} />
      <Chip at={[0, 2.05, 0]}>
        <div className="flex items-center gap-2">
          <Kicker>PMP-SH-001</Kicker>
          {ui.rev ? <span className="rounded bg-amber-500/30 px-1.5 font-mono text-[10.5px] font-extrabold text-amber-100">Rev {ui.rev}</span> : <span className="rounded bg-sky-500/25 px-1.5 font-mono text-[10.5px] font-bold text-sky-100">v{Math.max(1, ui.v)}</span>}
        </div>
        <div className="font-bold">
          Ø{ui.dia} · {ui.mat}
        </div>
      </Chip>
      <Chip at={[0.2, 1.45, -1.6]} show={ui.v > 0 && !ui.rev} tone="blue">
        <div className="font-bold">{['', 'v1 saved', 'v1 · v2 saved', 'v1 · v2 · v3 saved'][ui.v]}</div>
      </Chip>
      <Chip at={[SHELF_X, 1.55, -0.2]} show={ui.histA}>
        <Kicker c="text-slate-400">History</Kicker>
        <div className="font-bold">{ui.histB ? 'Rev A · Rev B superseded' : 'Rev A superseded'}</div>
      </Chip>
      <Chip at={[-1.0, 3.0, 0]} show={ui.table} wide>
        <Kicker>Revision table</Kicker>
        <div>A · Initial drawing</div>
        <div>B · Diameter changed</div>
        <div className="font-bold text-emerald-300">C · Material updated (released)</div>
      </Chip>
      <Chip at={[PROD.x, 2.35, PROD.z]} show={ui.table} tone="green">
        <div className="font-bold">Production: Rev C only</div>
      </Chip>
      <Chip at={[0.9, 2.05, 0.7]} show={ui.blocked} tone="red">
        <div className="font-bold">✕ Rev A is outdated</div>
      </Chip>
    </Stage>
  );
}

export default function RevisionFilm() {
  return (
    <MiniFilm title="Versions and revisions · v1 v2 v3 → Rev A, B, C" duration={D} steps={STEPS} camera={CAMERA} subject="the shaft">
      <Scene />
    </MiniFilm>
  );
}
