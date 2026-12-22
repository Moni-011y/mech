import * as THREE from 'three';
import { Chip, Kicker, MiniFilm, SHAFT_PROFILE, Stage, arc, desk, latheX, seg, sheet, useFilmTime, useKit, useTimed, vault, win, type CamKey, type Step } from './kit';

/* 2.2 CAD and PDM: an engineer sketches a shaft profile, revolves it into a 3D model, adds a keyway and
   makes a drawing; saving through the PDM add-in files both into the vault. */

const D = 18;
const HOLO = new THREE.Vector3(0, 1.95, 0.75);
const VX = 3.1;
const DOOR = new THREE.Vector3(VX, 1.35 * 0.72, -1.1 + 0.5 * 0.72);
const REV_STEPS = 24;

const STEPS: Step[] = [
  { t: 0, title: 'Sketch the profile', text: 'In CAD the engineer draws the half-profile of the pump shaft: diameters and lengths.', doing: 'A glowing 2D profile appears above the workstation.', why: 'CAD software creates the geometry; this is the data PDM will manage.', terms: ['CAD', 'Sketch', 'Profile'] },
  { t: 3.5, title: 'Revolve into a 3D model', text: 'The profile is revolved 360° about its axis to make a solid shaft.', doing: 'The shaft sweeps round its axis and turns into steel.', why: 'A 3D model shows the component geometry; the drawing is made from it.', terms: ['3D model', 'Revolve', 'Feature'] },
  { t: 7.5, title: 'Add features, make the drawing', text: 'A keyway is cut and a 2D drawing with dimensions is created from the model.', doing: 'The keyway appears and the drawing sheet is generated beside the model.', why: 'Model and drawing are linked files; PDM keeps them together.', terms: ['Keyway', '2D drawing', 'File reference'] },
  { t: 11, title: 'Save through the PDM add-in', text: 'Saving inside CAD checks both files into the vault with their properties.', doing: 'Model and drawing fly into the vault through the PDM add-in.', why: 'CAD creates the files; PDM manages them, so they never live only on one computer.', terms: ['CAD integration', 'Check-in', 'Vault'] },
];
const CAMERA: CamKey[] = [
  { t: 0, pos: [0.8, 2.3, 4.6], target: [0, 1.8, 0.6] },
  { t: 7.2, pos: [-1.2, 2.2, 4.2], target: [0, 1.85, 0.6] },
  { t: 10.5, pos: [0.6, 2.2, 4.4], target: [0.2, 1.7, 0.5] },
  { t: 13, pos: [1.6, 2.6, 7.2], target: [1.4, 1.3, 0] },
  { t: 18, pos: [0.8, 2.3, 4.6], target: [0, 1.8, 0.6] },
];

function Scene() {
  const k = useKit((k) => {
    const d = desk(k, 'CAD · PMP-SH-001', 'Sketch → Revolve');
    const v = vault(k);
    v.group.position.set(VX, 0, -1.1);
    v.group.scale.setScalar(0.72);
    v.group.rotation.y = -0.35;
    const model = new THREE.Group();
    model.position.copy(HOLO);
    model.scale.setScalar(0.6);
    // profile line
    const pts = SHAFT_PROFILE.map(([r, x]) => new THREE.Vector3(x, r, 0));
    const lineGeo = k.g(new THREE.BufferGeometry().setFromPoints(pts));
    const lineMat = k.m(new THREE.LineBasicMaterial({ color: '#7dd3fc', transparent: true }));
    const line = new THREE.Line(lineGeo, lineMat);
    const axisGeo = k.g(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-1.4, 0, 0), new THREE.Vector3(1.4, 0, 0)]));
    const axis = new THREE.Line(axisGeo, k.m(new THREE.LineDashedMaterial({ color: '#38bdf8', dashSize: 0.08, gapSize: 0.05, transparent: true })));
    axis.computeLineDistances();
    model.add(line, axis);
    // partial revolves, swapped as the sweep goes round
    const holo = k.ghost('#38bdf8', 0.35);
    holo.side = THREE.DoubleSide;
    const sweeps = Array.from({ length: REV_STEPS }, (_, i) => {
      const m = k.mesh(latheX(k, SHAFT_PROFILE, 48, ((i + 1) / REV_STEPS) * Math.PI * 2), holo, model);
      m.visible = false;
      return m;
    });
    const steel = k.steel();
    const solid = k.mesh(latheX(k, SHAFT_PROFILE), steel, model);
    const key = k.mesh(k.g(new THREE.BoxGeometry(0.34, 0.03, 0.06)), k.darkSteel(), model, [-0.95, 0.1, 0]);
    const dwg = sheet(k, 'PMP-SH-001 DRAWING', 'PMP-SH-001.slddrw', '#1d4ed8');
    dwg.m.position.set(HOLO.x + 1.15, HOLO.y, HOLO.z);
    const ringMat = k.glow('#22d3ee', 2.4);
    const ring = k.mesh(k.g(new THREE.TorusGeometry(0.55, 0.03, 12, 48)), ringMat);
    ring.position.set(1.6, 1.4, -0.3);
    ring.rotation.y = Math.PI / 2 - 0.4;
    return { d, v, model, line, lineMat, axis, sweeps, solid, steel, key, dwg, ring, ringMat, tmp: new THREE.Vector3(), tmp2: new THREE.Vector3() };
  });

  const ui = useTimed((t) => ({ sketch: t >= 0.8 && t < 3.6, rev: t >= 3.6 && t < 7.4, feat: t >= 7.8 && t < 11, addin: t >= 11.2 && t < 13.4, saved: t >= 13.4, lists: t >= 14.4 }));

  useFilmTime((t) => {
    const draw = seg(t, 0.5, 2.8);
    k.line.geometry.setDrawRange(0, Math.ceil(draw * 12));
    k.lineMat.opacity = 1 - seg(t, 6.6, 7.4);
    k.line.visible = t < 7.4;
    k.axis.visible = t > 0.4 && t < 7.4;
    const sweep = seg(t, 3.8, 6.4);
    const n = Math.floor(sweep * REV_STEPS);
    k.sweeps.forEach((m, i) => (m.visible = n > 0 && i === n - 1 && t < 6.9));
    const solid = seg(t, 6.3, 7.2);
    k.solid.visible = solid > 0.01;
    k.solid.scale.setScalar(0.96 + 0.04 * solid);
    k.key.visible = t > 8.2;
    k.key.scale.set(1, 1, seg(t, 8.2, 8.8));
    // model rotates for the viewer, then both files fly to the vault
    const fly = seg(t, 11.4, 13.2);
    k.model.rotation.y = Math.sin(t * 0.4) * 0.5 * (1 - fly);
    arc(HOLO, DOOR, fly, 1.4, k.model.position);
    k.model.scale.setScalar(0.6 * (1 - 0.75 * fly));
    k.model.visible = fly < 0.99;
    const dwgIn = seg(t, 9.0, 9.8);
    k.tmp2.set(HOLO.x + 1.15, HOLO.y, HOLO.z);
    arc(k.tmp2, DOOR, seg(t, 11.7, 13.4), 1.1, k.dwg.m.position);
    k.dwg.m.scale.setScalar(Math.max(0.001, dwgIn * (1 - 0.7 * seg(t, 11.7, 13.4))));
    k.dwg.m.visible = dwgIn > 0.01 && t < 13.4;
    k.ringMat.emissiveIntensity = 0.6 + 2.6 * win(t, 11.4, 12.0, 13.0, 13.6);
    k.v.set(win(t, 11.2, 11.8, 13.6, 14.2), 'ok');
  });

  return (
    <Stage>
      <primitive object={k.d} />
      <primitive object={k.v.group} />
      <primitive object={k.model} />
      <primitive object={k.dwg.m} />
      <primitive object={k.ring} />
      <Chip at={[HOLO.x, HOLO.y + 0.55, HOLO.z]} show={ui.sketch} tone="blue">
        <div className="font-bold">Sketch · half profile on the axis</div>
      </Chip>
      <Chip at={[HOLO.x, HOLO.y + 0.55, HOLO.z]} show={ui.rev} tone="blue">
        <div className="font-bold">Revolve 360° → solid shaft</div>
      </Chip>
      <Chip at={[HOLO.x - 0.2, HOLO.y + 0.55, HOLO.z]} show={ui.feat}>
        <div className="font-bold">Keyway cut · drawing created</div>
        <div className="text-slate-300">Model ↔ drawing linked</div>
      </Chip>
      <Chip at={[1.6, 2.15, -0.3]} show={ui.addin}>
        <Kicker>PDM add-in</Kicker>
        <div className="font-bold">Save = check in to vault</div>
      </Chip>
      <Chip at={[VX - 0.2, 2.55, -1.1]} show={ui.saved} tone="green">
        <div className="font-bold">✓ 2 files in vault, with properties</div>
      </Chip>
      <Chip at={[-2.6, 2.2, 0.2]} show={ui.lists} wide>
        <Kicker>CAD software</Kicker>
        <div>SolidWorks · CATIA · Siemens NX · AutoCAD · PTC Creo</div>
        <Kicker c="mt-1 text-emerald-300">PDM software</Kicker>
        <div>SOLIDWORKS PDM · Autodesk Vault · PTC Windchill · Siemens Teamcenter</div>
      </Chip>
    </Stage>
  );
}

export default function CadFilm() {
  return (
    <MiniFilm title="CAD and PDM · from sketch to vault" duration={D} steps={STEPS} camera={CAMERA} subject="the model">
      <Scene />
    </MiniFilm>
  );
}
