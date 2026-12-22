import * as THREE from 'three';
import { Chip, Kicker, MiniFilm, Stage, arc, desk, flange, seg, sheet, useFilmTime, useKit, useTimed, win, type CamKey, type Step } from './kit';

/* 1.1 / 3.1 / 3.9 Why product data matters: the released flange has six holes, but a supplier receives
   an old four-hole drawing and makes 500 flanges that do not fit the mating part; with PDM the supplier
   sees only the released revision and the flange fits. */

const D = 21;
const DESIGN = new THREE.Vector3(-2.6, 0.95, -0.6);
const SUP = new THREE.Vector3(3.2, 0, -0.4);
const STACK = new THREE.Vector3(1.4, 0, 1.4);
const MATE = new THREE.Vector3(-0.9, 0, 1.2);
const FS = 0.55; // flange scale
const STUD_TOP = 0.1 + 0.5;
const N_STACK = 9;

const STEPS: Step[] = [
  { t: 0, title: 'Released design: 6 holes', text: 'The current, released flange drawing has six bolt holes to match its mating part.', doing: 'The six-hole flange turns on its stand, marked Rev C released.', why: 'Every physical part is made from information like this.', terms: ['Product data', 'Released revision'] },
  { t: 4, title: 'The supplier gets an old drawing', text: 'From a shared folder, the supplier receives Rev A: the old design with four holes.', doing: 'The old drawing travels to the supplier’s workstation.', why: 'Without control, nobody notices it is out of date.', terms: ['Uncontrolled copy', 'Outdated drawing'] },
  { t: 8, title: '500 flanges are made', text: 'The machines and people work perfectly: 500 flanges are made exactly to the drawing they were given.', doing: 'A stack of four-hole flanges grows.', why: 'Correct work on wrong data still makes wrong parts.', terms: ['Production', 'Rework'] },
  { t: 12.5, title: 'They do not fit', text: 'The four holes do not line up with the six studs of the mating part. All 500 are scrap.', doing: 'The flange stops on the studs and glows red.', why: 'The cost of wrong data appears only at assembly, after money is spent.', terms: ['Scrap', 'Cost of poor quality'] },
  { t: 16.5, title: 'With PDM', text: 'With PDM the supplier can see only the released Rev C. The six-hole flange drops onto the studs.', doing: 'A six-hole flange slides down over all six studs and turns green.', why: 'PDM makes sure the right people get the right version at the right time.', terms: ['PDM', 'Single source of truth'] },
];
const CAMERA: CamKey[] = [
  { t: 0, pos: [-1.9, 2.0, 2.0], target: [-2.5, 1.05, -0.6] },
  { t: 4, pos: [1.2, 2.6, 5.2], target: [1.4, 1.0, -0.4] },
  { t: 8.2, pos: [2.6, 2.0, 4.2], target: [1.6, 0.6, 1.0] },
  { t: 12.6, pos: [0.2, 1.9, 3.6], target: [-0.8, 0.5, 1.1] },
  { t: 16.2, pos: [0.4, 2.0, 3.8], target: [-0.8, 0.5, 1.1] },
  { t: 20.4, pos: [0.9, 1.7, 3.2], target: [-0.8, 0.45, 1.1] },
  { t: 21, pos: [-1.9, 2.0, 2.0], target: [-2.5, 1.05, -0.6] },
];

function Scene() {
  const k = useKit((k) => {
    const stand = k.mesh(k.g(new THREE.CylinderGeometry(0.35, 0.45, 0.8, 32)), k.darkSteel(), undefined, [DESIGN.x, 0.4, DESIGN.z]);
    const design = flange(k, 6);
    design.scale.setScalar(0.72);
    const tilt = new THREE.Group();
    tilt.position.copy(DESIGN).add(new THREE.Vector3(0, 0.12, 0));
    tilt.rotation.x = 0.6;
    tilt.add(design);
    const sup = desk(k, 'SUPPLIER · SHARED FOLDER', 'flange_rev_A.dwg', '#fda4af');
    sup.position.copy(SUP);
    sup.rotation.y = -0.6;
    const oldDwg = sheet(k, 'FLANGE FL-60 · REV A', 'old · 4 holes', '#64748b', 'flange4');
    const newDwg = sheet(k, 'FLANGE FL-60 · REV C', 'released · 6 holes', '#16a34a', 'flange6');
    const steel4 = k.steel();
    const stack = Array.from({ length: N_STACK }, () => {
      const f = flange(k, 4, steel4);
      f.scale.setScalar(FS * 0.85);
      return f;
    });
    const badMat = k.m(new THREE.MeshStandardMaterial({ color: '#cfd6de', metalness: 1, roughness: 0.22, emissive: new THREE.Color('#000000') }));
    const bad = flange(k, 4, badMat);
    bad.scale.setScalar(FS);
    const goodMat = k.m(new THREE.MeshStandardMaterial({ color: '#cfd6de', metalness: 1, roughness: 0.22, emissive: new THREE.Color('#000000') }));
    const good = flange(k, 6, goodMat);
    good.scale.setScalar(FS);
    // mating plate with six studs
    const mate = new THREE.Group();
    mate.position.copy(MATE);
    k.mesh(k.g(new THREE.CylinderGeometry(0.9 * FS + 0.05, 0.9 * FS + 0.08, 0.1, 64)), k.paint('#475569'), mate, [0, 0.05, 0]);
    const studG = k.g(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 12));
    const studMat = k.darkSteel();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      k.mesh(studG, studMat, mate, [Math.cos(a) * 0.66 * FS, 0.1 + 0.25, Math.sin(a) * 0.66 * FS]);
    }
    return { stand, design, tilt, sup, oldDwg, newDwg, stack, bad, badMat, good, goodMat, mate, tmp: new THREE.Vector3(), tmp2: new THREE.Vector3() };
  });

  const ui = useTimed((t) => ({ count: t < 8.6 ? 0 : Math.min(500, Math.round(seg(t, 8.6, 11.8) * 500)), scrap: t >= 14 && t < 16.6, ok: t >= 18.8, newDwg: t >= 16.8 }));

  useFilmTime((t) => {
    k.design.rotation.y = t * 0.4;
    // old drawing → supplier; later the released one replaces it
    const hold = k.tmp.set(SUP.x - 0.5, 1.6, SUP.z + 0.55);
    const o = seg(t, 4.4, 6.0);
    arc(k.tmp2.set(0.2, 2.2, -1.6), hold, o, 0.6, k.oldDwg.m.position);
    k.oldDwg.m.rotation.y = -0.5;
    k.oldDwg.m.visible = o > 0.01 && t < 16.8;
    const n = seg(t, 16.6, 17.6);
    arc(k.tmp2.set(DESIGN.x, 1.7, DESIGN.z), hold, n, 1.2, k.newDwg.m.position);
    k.newDwg.m.rotation.y = -0.5;
    k.newDwg.m.visible = n > 0.01;
    // production stack grows
    k.stack.forEach((f, i) => {
      const u = seg(t, 8.6 + i * 0.32, 9.0 + i * 0.32);
      f.position.set(STACK.x, i * 0.36 * FS * 0.85 + (1 - u) * 0.6, STACK.z);
      f.visible = u > 0.01 && t < 20.6;
      f.rotation.y = i * 0.3;
    });
    // the four-hole flange is tried on the studs: it stops on top
    const take = seg(t, 12.6, 13.6);
    const down = seg(t, 13.6, 14.2);
    const topY = N_STACK * 0.36 * FS * 0.85;
    k.tmp2.set(STACK.x, topY, STACK.z);
    arc(k.tmp2, k.tmp.set(MATE.x, STUD_TOP + 0.5, MATE.z), take, 0.6, k.bad.position);
    k.bad.position.y -= 0.5 * down;
    k.bad.position.y += Math.sin(win(t, 14.1, 14.2, 14.3, 14.5) * Math.PI) * 0.04;
    k.bad.visible = t > 12.6 && t < 16.6;
    k.badMat.emissive.set('#e11d48').multiplyScalar(0.7 * win(t, 14.1, 14.3, 15.8, 16.4));
    // with PDM: six-hole flange drops over the studs
    const g1 = seg(t, 17.6, 18.4);
    const g2 = seg(t, 18.4, 19.0);
    k.good.position.set(MATE.x, 0.1 + 0.9 * (1 - g2) + 0.4 * (1 - g1), MATE.z);
    k.good.rotation.y = 0;
    k.good.visible = t > 17.6;
    k.goodMat.emissive.set('#16a34a').multiplyScalar(0.35 * seg(t, 18.8, 19.4));
  });

  return (
    <Stage>
      <primitive object={k.stand} />
      <primitive object={k.tilt} />
      <primitive object={k.sup} />
      <primitive object={k.oldDwg.m} />
      <primitive object={k.newDwg.m} />
      {k.stack.map((f, i) => (
        <primitive key={i} object={f} />
      ))}
      <primitive object={k.bad} />
      <primitive object={k.good} />
      <primitive object={k.mate} />
      <Chip at={[DESIGN.x, 1.85, DESIGN.z]} tone="green">
        <Kicker c="text-emerald-300">Flange FL-60 · Rev C</Kicker>
        <div className="font-bold">Released · 6 holes</div>
      </Chip>
      <Chip at={[SUP.x, 2.35, SUP.z]} tone={ui.newDwg ? 'green' : 'red'}>
        <div className="font-bold">{ui.newDwg ? 'Supplier sees Rev C only' : 'Supplier · uses Rev A (4 holes)'}</div>
      </Chip>
      <Chip at={[STACK.x, 1.95, STACK.z]} show={ui.count > 0 && !ui.newDwg} tone="amber">
        <div className="font-mono text-[13px] font-extrabold">× {ui.count}</div>
        <div>made to the old drawing</div>
      </Chip>
      <Chip at={[MATE.x, 1.35, MATE.z]} show={ui.scrap} tone="red">
        <div className="font-bold">✕ 4 holes vs 6 studs: does not fit</div>
        <div className="text-rose-200/80">500 flanges scrapped</div>
      </Chip>
      <Chip at={[MATE.x, 1.2, MATE.z]} show={ui.ok} tone="green">
        <div className="font-bold">✓ Fits: right data, right part</div>
      </Chip>
    </Stage>
  );
}

export default function FlangeFilm() {
  return (
    <MiniFilm title="Why product data matters · the flange mistake" duration={D} steps={STEPS} camera={CAMERA} subject="the flange">
      <Scene />
    </MiniFilm>
  );
}
