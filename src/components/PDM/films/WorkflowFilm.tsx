import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Chip, Kicker, MiniFilm, Stage, arc, desk, seg, sheet, useFilmTime, useKit, useTimed, win, type CamKey, type Step } from './kit';

/* 2.9 Workflow: a drawing moves from the design engineer to the design manager and quality; quality
   rejects it once (tolerance missing), it is fixed and approved, and released to production. */

const D = 19;
const ST = [
  { x: -4.2, name: 'Design engineer', screen: 'CREATE · SUBMIT' },
  { x: -1.4, name: 'Design manager', screen: 'TECHNICAL REVIEW' },
  { x: 1.4, name: 'Quality', screen: 'CHECK SPECIFICATION' },
];
const PROD = new THREE.Vector3(4.2, 0, 0);
const hold = (x: number) => new THREE.Vector3(x, 1.4, 0.8);

const STEPS: Step[] = [
  { t: 0, title: 'Submit for approval', text: 'The design engineer finishes the drawing and submits it into the workflow.', doing: 'The drawing leaves the designer’s desk.', why: 'A workflow controls the sequence of activities that moves data between states.', terms: ['Workflow', 'Submit'] },
  { t: 3.5, title: 'Design manager reviews', text: 'The design manager checks the technical details and approves.', doing: 'A stamp presses down: approved.', why: 'Each step is done by the right person, in order.', terms: ['Technical review', 'Approval'] },
  { t: 7, title: 'Quality rejects once', text: 'Quality finds a tolerance missing and sends the drawing back. The engineer fixes it and resubmits.', doing: 'The drawing bounces back to the designer, then returns.', why: 'Problems are caught on the drawing, not on 500 machined parts.', terms: ['Reject', 'Rework', 'Resubmit'] },
  { t: 11.5, title: 'Quality approves', text: 'The corrected drawing meets the specification. Quality approves.', doing: 'The second stamp: approved.', why: 'PDM records who approved each step and when.', terms: ['Approval record', 'Traceability'] },
  { t: 14.5, title: 'Released to production', text: 'With all approvals done, the drawing is released for production.', doing: 'The released drawing reaches the CNC machine on the shop floor.', why: 'Production only ever receives approved, released data.', terms: ['Released', 'Shop floor'] },
];
const CAMERA: CamKey[] = [
  { t: 0, pos: [-3.0, 2.6, 4.6], target: [-3.2, 1.1, 0] },
  { t: 3.6, pos: [-0.6, 2.5, 4.4], target: [-1.2, 1.1, 0] },
  { t: 7.2, pos: [-0.8, 3.2, 7.0], target: [-1.2, 1.0, 0] },
  { t: 11.6, pos: [1.8, 2.5, 4.4], target: [1.3, 1.1, 0] },
  { t: 15, pos: [3.6, 2.6, 4.8], target: [3.6, 1.1, 0] },
  { t: 18.3, pos: [3.6, 2.6, 4.8], target: [3.6, 1.1, 0] },
  { t: 19, pos: [-3.0, 2.6, 4.6], target: [-3.2, 1.1, 0] },
];

function Scene() {
  const k = useKit((k) => {
    const desks = ST.map((s) => {
      const d = desk(k, s.screen, s.name);
      d.position.set(s.x, 0, -0.2);
      return d;
    });
    const dwg = sheet(k, 'PMP-SH-001 · REV A', 'drawing');
    dwg.m.scale.setScalar(1.5);
    dwg.face.emissiveIntensity = 0.35;
    const stamps = [ST[1].x, ST[2].x].map((x) => {
      const g = new THREE.Group();
      k.mesh(k.g(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 32)), k.glow('#16a34a', 1.2), g, [0, 0, 0]);
      k.mesh(k.g(new THREE.CylinderGeometry(0.05, 0.06, 0.32, 16)), k.paint('#7c3aed'), g, [0, 0.21, 0]);
      k.mesh(k.g(new THREE.SphereGeometry(0.1, 16, 12)), k.paint('#7c3aed'), g, [0, 0.42, 0]);
      g.position.set(x, 2.25, 0.95);
      return g;
    });
    // CNC machine on the shop floor
    const cnc = new THREE.Group();
    cnc.position.copy(PROD);
    cnc.rotation.y = -0.4;
    k.mesh(k.g(new RoundedBoxGeometry(1.7, 1.5, 1.1, 3, 0.06)), k.paint('#e5e7eb'), cnc, [0, 0.75, 0]);
    k.mesh(k.g(new THREE.BoxGeometry(0.9, 0.6, 0.02)), k.m(new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.2, roughness: 0.1, transparent: true, opacity: 0.6 })), cnc, [-0.2, 0.95, 0.56]);
    k.mesh(k.g(new THREE.BoxGeometry(0.34, 0.5, 0.08)), k.paint('#1e293b'), cnc, [0.6, 1.0, 0.58]);
    k.mesh(k.g(new THREE.BoxGeometry(1.72, 0.12, 1.12)), k.paint('#2563eb'), cnc, [0, 1.44, 0]);
    return { desks, dwg, stamps, cnc, v: new THREE.Vector3() };
  });

  const ui = useTimed((t) => ({ mgr: t >= 5.2, rej: t >= 8.4 && t < 11.0, fix: t >= 10.0 && t < 11.0, qa: t >= 13.4, rel: t >= 16.6 }));

  useFilmTime((t) => {
    const P = [hold(ST[0].x), hold(ST[1].x), hold(ST[2].x), new THREE.Vector3(PROD.x - 0.2, 1.95, PROD.z + 0.7)];
    let pos: THREE.Vector3;
    if (t < 1.2) pos = P[0];
    else if (t < 3.8) pos = arc(P[0], P[1], seg(t, 1.2, 3.0), 0.8, k.v);
    else if (t < 7.6) pos = arc(P[1], P[2], seg(t, 6.0, 7.4), 0.8, k.v);
    else if (t < 10.4) pos = arc(P[2], P[0], seg(t, 8.6, 9.8), 1.4, k.v);
    else if (t < 14.6) pos = arc(P[0], P[2], seg(t, 10.6, 12.0), 1.6, k.v);
    else pos = arc(P[2], P[3], seg(t, 14.8, 16.4), 1.1, k.v);
    k.dwg.m.position.copy(pos);
    k.dwg.m.rotation.x = -0.55 * (1 - seg(t, 14.8, 16.4));
    k.dwg.m.rotation.z = 0;
    const red = win(t, 8.2, 8.4, 9.6, 10.0);
    k.dwg.face.emissive.set(red > 0.1 ? '#f43f5e' : '#ffffff');
    k.dwg.face.emissiveIntensity = 0.35 + 0.6 * red;
    // stamps press down at the manager (4.4) and at quality (12.6)
    [4.4, 12.6].forEach((at, i) => {
      const press = win(t, at, at + 0.35, at + 0.6, at + 1.0);
      k.stamps[i].position.y = 2.25 - 0.55 * press;
    });
  });

  return (
    <Stage>
      {k.desks.map((d, i) => (
        <primitive key={i} object={d} />
      ))}
      <primitive object={k.dwg.m} />
      {k.stamps.map((s, i) => (
        <primitive key={i} object={s} />
      ))}
      <primitive object={k.cnc} />
      {ST.map((s, i) => (
        <Chip key={s.name} at={[s.x, 2.4, -0.2]} tone={(i === 1 && ui.mgr) || (i === 2 && ui.qa) ? 'green' : i === 2 && ui.rej ? 'red' : 'dark'}>
          <Kicker c="text-slate-400">Step {i + 1}</Kicker>
          <div className="font-bold">
            {s.name}
            {(i === 1 && ui.mgr) || (i === 2 && ui.qa) ? ' ✓' : i === 2 && ui.rej ? ' ✕' : ''}
          </div>
        </Chip>
      ))}
      <Chip at={[-2.8, 1.9, 1.0]} show={ui.rej} tone="red">
        <div className="font-bold">Rejected: tolerance on Ø30 missing</div>
        <div className="text-rose-200/80">{ui.fix ? 'Fixed: Ø30 h6 added → resubmit' : 'Returned to the design engineer'}</div>
      </Chip>
      <Chip at={[PROD.x, 2.3, PROD.z]} show={ui.rel} tone="green">
        <Kicker c="text-emerald-300">Step 4</Kicker>
        <div className="font-bold">Released for production</div>
      </Chip>
    </Stage>
  );
}

export default function WorkflowFilm() {
  return (
    <MiniFilm title="Workflow · drawing approval" duration={D} steps={STEPS} camera={CAMERA} subject="the drawing">
      <Scene />
    </MiniFilm>
  );
}
