import * as THREE from 'three';
import { AXIS_Y } from '../../pumpModel';
import { buildPerson, buildPumpSet, explodePumpSet, materials, monitor, pumpCrowd, Screen, sparks, uiFrame, rng } from '../assets';
import { lerp, seg, useReady, useRes, useStageFrame, useStageValue, win } from '../core';
import { MANUFACTURE } from '../defs';
import { cmm, cncLathe, conveyor, factoryHall, rack, robotArm, workbench } from '../props';
import { Callout, drivePerson, Dust, Reflections } from './common';

/* Stage 4 · Manufacturing. One factory hall, laid out as a production line along x:
   raw material (−15) → CNC turning (−10) → casting & fettling (−4.5) → CMM inspection (0.5) → assembly (5.5)
   → final test (10), with the mass-production conveyor running the full length behind the stations (z −3.6). */

const PS = 0.5; // pump-set scale in metres
const LINE_Z = -3.6;
const CROWD = 18;

export default function ManufactureStage() {
  const s = useRes((r, q) => {
    const M = materials(r, q);
    const root = new THREE.Group();
    root.add(factoryHall(r, M, -18, 18, -6.5, 6.5, 7));

    /* 1 · raw material: rack of bar stock and plate, plus a billet travelling on a roller table */
    const rk = rack(r, M, 2.6, 2.0, 0.9, 3);
    rk.position.set(-15.6, 0, -0.9);
    root.add(rk);
    const bar = new THREE.CylinderGeometry(0.05, 0.05, 2.4, 20);
    bar.rotateZ(Math.PI / 2);
    for (let lvl = 0; lvl < 3; lvl++) for (let i = 0; i < 7; i++) r.mesh(bar.clone(), M.steel, root, [-15.6, 0.72 + lvl * 0.62 + (i % 2) * 0.08, -1.2 + i * 0.1]);
    bar.dispose();
    for (let i = 0; i < 6; i++) r.mesh(new THREE.BoxGeometry(1.6, 0.02, 1.0), M.darkSteel, root, [-14.3, 0.08 + i * 0.022, 0.9]);
    // roller table toward the CNC
    for (let i = 0; i < 16; i++) {
      const rl = new THREE.CylinderGeometry(0.04, 0.04, 0.5, 12);
      rl.rotateX(Math.PI / 2);
      r.mesh(rl, M.steel, root, [-14.6 + i * 0.22, 0.78, 0.0]);
    }
    for (const z of [-0.27, 0.27]) r.mesh(new THREE.BoxGeometry(3.6, 0.1, 0.04), M.yellow, root, [-12.9, 0.74, z]);
    for (const x of [-14.5, -11.3]) r.mesh(new THREE.BoxGeometry(0.06, 0.72, 0.5), M.darkSteel, root, [x, 0.36, 0]);
    const billet = r.mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 20), M.steel, root, [-14.4, 0.87, 0], [0, 0, Math.PI / 2]);

    /* 2 · CNC turning centre */
    const cnc = cncLathe(r, M);
    cnc.g.position.set(-10, 0, 0);
    root.add(cnc.g);
    const chips = sparks(r, 90, r.m(new THREE.MeshStandardMaterial({ color: '#d7c3a1', metalness: 1, roughness: 0.3 })), root, 0.006, 4);
    const coolant = sparks(r, 120, M.drop, root, 0.005, 2.5);

    /* 3 · casting: sand mould, ladle on a jib crane, finished casing on a fettling station with a robot grinder */
    const mould = new THREE.Group();
    mould.position.set(-4.9, 0, 0.1);
    const sand = r.m(new THREE.MeshStandardMaterial({ color: '#5a4636', roughness: 1 }));
    r.mesh(new THREE.BoxGeometry(1.2, 0.5, 0.9), M.darkSteel, mould, [0, 0.25, 0]);
    r.mesh(new THREE.BoxGeometry(1.1, 0.02, 0.8), sand, mould, [0, 0.505, 0]);
    r.mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.05, 16), M.blackPlastic, mould, [0.2, 0.52, 0.1]);
    const sprueGlow = r.mesh(new THREE.CircleGeometry(0.05, 16), M.molten, mould, [0.2, 0.548, 0.1], [-Math.PI / 2, 0, 0]);
    root.add(mould);
    const jib = new THREE.Group();
    jib.position.set(-5.9, 0, 0.2);
    r.mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.2, 16), M.yellow, jib, [0, 1.6, 0]);
    const boom = new THREE.Group();
    boom.position.y = 3.1;
    r.mesh(new THREE.BoxGeometry(2.4, 0.16, 0.12), M.yellow, boom, [1.1, 0, 0]);
    jib.add(boom);
    const ladle = new THREE.Group();
    ladle.position.set(1.05, -1.75, 0);
    r.mesh(new THREE.CylinderGeometry(0.006, 0.006, 1.6, 4), M.darkSteel, ladle, [0, 0.95, 0]);
    const bucket = new THREE.Group();
    bucket.position.y = 0.1;
    const lad = new THREE.CylinderGeometry(0.28, 0.22, 0.45, 24, 1, true);
    const ladMat = r.m(M.iron.clone());
    ladMat.side = THREE.DoubleSide;
    r.mesh(lad, ladMat, bucket);
    r.mesh(new THREE.CircleGeometry(0.22, 24), M.iron, bucket, [0, -0.225, 0], [Math.PI / 2, 0, 0]);
    r.mesh(new THREE.CircleGeometry(0.25, 24), M.molten, bucket, [0, 0.16, 0], [-Math.PI / 2, 0, 0]).castShadow = false;
    r.mesh(new THREE.TorusGeometry(0.3, 0.02, 6, 24, Math.PI), M.darkSteel, bucket, [0, 0.12, 0], [0, Math.PI / 2, 0]);
    ladle.add(bucket);
    boom.add(ladle);
    root.add(jib);
    const pour = r.mesh(new THREE.CylinderGeometry(0.028, 0.018, 1, 12), M.molten, root, [0, 0, 0]);
    pour.castShadow = false;
    const pourSparks = sparks(r, 60, M.molten, root, 0.01, 2);
    // fettling: a raw casing casting on a stand + robot grinder
    const rawSet = buildPumpSet(r, M);
    const rawCasing = rawSet.casing.clone(true);
    const rawIron = r.m(new THREE.MeshStandardMaterial({ color: '#4a4440', roughness: 0.95, metalness: 0.4 }));
    rawCasing.traverse((o) => o instanceof THREE.Mesh && (o.material = rawIron));
    rawCasing.scale.setScalar(PS);
    rawCasing.position.set(-3.4 - 0.47 * PS, 0.9 + 0.345, 0.6);
    root.add(rawCasing);
    r.mesh(new THREE.CylinderGeometry(0.3, 0.35, 0.9, 24), M.machineDark, root, [-3.4, 0.45, 0.6]);
    const grinder = robotArm(r, M, 0.75);
    grinder.g.position.set(-2.6, 0, 0.1);
    root.add(grinder.g);
    r.mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 20), r.m(new THREE.MeshStandardMaterial({ color: '#7a6f66', roughness: 1 })), grinder.tcp, [0.05, 0, 0], [0, 0, Math.PI / 2]);
    const grindSparks = sparks(r, 80, M.molten, root, 0.007, 4);

    /* 4 · CMM inspection of a machined casing */
    const cm = cmm(r, M);
    cm.g.position.set(0.5, 0, 0);
    root.add(cm.g);
    const mCasing = rawSet.casing.clone(true);
    mCasing.traverse((o) => o instanceof THREE.Mesh && (o.material = M.pumpBlue));
    mCasing.scale.setScalar(PS);
    mCasing.position.set(0.5 - 0.47 * PS, 0.875 + 0.345, 0);
    root.add(mCasing);
    const cmmScr = new Screen(r, 420, 260);
    const cmmMon = monitor(r, M, cmmScr, 0.6, 0.37);
    cmmMon.position.set(1.85, 1.32, 0.5);
    cmmMon.rotation.y = -0.6;
    root.add(cmmMon);
    r.mesh(new THREE.BoxGeometry(0.6, 0.9, 0.5), M.machine, root, [1.85, 0.45, 0.45]);

    /* 5 · assembly bench with the hero pump and a technician */
    const bench = workbench(r, M, 2.6, 1.0, 0.82);
    bench.position.set(5.5, 0, 0);
    root.add(bench);
    const hero = buildPumpSet(r, M);
    hero.drops.visible = false;
    hero.root.scale.setScalar(PS);
    hero.root.position.set(5.5 + 0.75 * PS, 0.845, 0);
    root.add(hero.root);
    const assembler = buildPerson(r, 'hivis', { helmet: false, seed: 12 });
    assembler.root.position.set(5.4, 0, -0.95);
    assembler.root.rotation.y = 0;
    root.add(assembler.root);
    // tool trolley
    const trolley = workbench(r, M, 0.7, 0.5, 0.85);
    trolley.position.set(7.4, 0, 0.6);
    root.add(trolley);

    /* 6 · final test stand */
    const qcBase = workbench(r, M, 2.2, 1.0, 0.6);
    qcBase.position.set(10, 0, 0);
    root.add(qcBase);
    const qcSet = buildPumpSet(r, M);
    qcSet.drops.visible = false;
    qcSet.root.scale.setScalar(PS);
    qcSet.root.position.set(10 + 0.75 * PS, 0.625, 0);
    root.add(qcSet.root);
    const lampPost = new THREE.Group();
    lampPost.position.set(11.25, 0.6, 0.35);
    r.mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8), M.darkSteel, lampPost, [0, 0.25, 0]);
    const qcGreen = r.m(new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: new THREE.Color('#22c55e'), emissiveIntensity: 0, toneMapped: false }));
    r.mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 16), qcGreen, lampPost, [0, 0.55, 0]);
    root.add(lampPost);
    const qcScr = new Screen(r, 420, 260);
    const qcMon = monitor(r, M, qcScr, 0.56, 0.34);
    qcMon.position.set(8.7, 1.25, 0.45);
    qcMon.rotation.y = 0.55;
    root.add(qcMon);
    const inspector = buildPerson(r, 'lab', { seed: 21, helmet: false });
    inspector.root.position.set(9.4, 0, 1.0);
    root.add(inspector.root);

    /* 7 · mass-production conveyor with completed pumps, and a palletising robot at its end */
    const conv = conveyor(r, M, 32, 0.9, 0.62);
    conv.g.position.set(0, 0, LINE_Z);
    root.add(conv.g);
    const crowd = pumpCrowd(r, M, CROWD);
    root.add(crowd.group);
    const pal = robotArm(r, M, 1.1);
    pal.g.position.set(15.6, 0, -2.2);
    root.add(pal.g);

    /* people around the hall */
    const operator = buildPerson(r, 'coverall', { helmet: true, seed: 4 });
    operator.root.position.set(-8.4, 0, 1.15);
    const caster = buildPerson(r, 'hivis', { helmet: true, seed: 6 });
    caster.root.position.set(-6.1, 0, 0.9);
    const walkerA = buildPerson(r, 'hivis', { helmet: true, seed: 9 });
    const walkerB = buildPerson(r, 'coverall', { helmet: true, seed: 15 });
    root.add(operator.root, caster.root, walkerA.root, walkerB.root);

    // a few extra machines in the background for depth
    const R = rng(7);
    for (let i = 0; i < 4; i++) {
      const bg = cncLathe(r, M);
      bg.g.position.set(-14 + i * 7.5, 0, -5.4);
      bg.g.rotation.y = 0;
      bg.scr.draw('idle', (g, w, h) => uiFrame(g, w, h, `CELL ${i + 2} · RUN ${Math.floor(R() * 90 + 10)}%`));
      root.add(bg.g);
    }
    return { root, M, billet, cnc, chips, coolant, ladle, bucket, pour, pourSparks, sprueGlow, rawCasing, grinder, grindSparks, cm, cmmScr, hero, assembler, qcSet, qcGreen, qcScr, inspector, conv, crowd, pal, operator, caster, walkerA, walkerB };
  });
  useReady();

  const m4 = new THREE.Matrix4();
  const qn = new THREE.Quaternion();
  const sc = new THREE.Vector3(PS, PS, PS);
  const v3 = new THREE.Vector3();
  const tipW = new THREE.Vector3();
  const dir = new THREE.Vector3();

  useStageFrame((t, dt) => {
    // slow-motion feel inside the close-ups: machine time runs slower there
    const slowCnc = 1 - 0.7 * win(t, 6.2, 6.8, 9.6, 10.2);
    const slowAsm = 1 - 0.6 * win(t, 17.4, 17.9, 22.2, 22.6);

    /* 1 · billet rolls toward the CNC */
    const bu = seg(t, 0.8, 4.4);
    s.billet.position.x = lerp(-14.4, -11.4, bu);
    s.billet.rotation.x += dt * 6 * (bu > 0 && bu < 1 ? 1 : 0);

    /* 2 · CNC turning: spindle spins, tool feeds along the bar, the turned section grows */
    const cut = seg(t, 4.8, 10.0);
    s.cnc.spindle.rotation.x += dt * 40 * slowCnc;
    const turnedLen = 0.05 + 0.5 * cut;
    s.cnc.turnedM.scale.x = turnedLen;
    s.cnc.rawM.position.x = 0.07 + turnedLen;
    s.cnc.rawM.scale.x = Math.max(0.05, 0.85 - turnedLen);
    s.cnc.slide.position.x = -0.65 + turnedLen;
    s.cnc.slide.position.y = 1.1;
    s.cnc.slide.position.z = 0.32 - 0.165 * seg(t, 4.6, 5.0);
    tipW.set(-10 + s.cnc.slide.position.x, 1.05, -0.05);
    const cutting = t > 5.0 && t < 10.0 ? 1 : 0;
    s.chips.update(t * slowCnc, cutting, tipW, dir.set(0.3, 0.9, 0.6), 1.1, 1.4, 5);
    s.coolant.update(t * 0.9 * slowCnc, cutting * 0.9, v3.set(tipW.x - 0.02, tipW.y + 0.25, tipW.z + 0.1), dir.set(0, -1, -0.15), 0.25, 1.6, 4);
    s.cnc.scr.draw(`c${Math.floor(cut * 20)}`, (g, w, h) => {
      uiFrame(g, w, h, 'O1042 · SHAFT P-40');
      g.fillStyle = '#7dd3fc';
      g.font = 'bold 18px monospace';
      g.fillText(`S 2400  F 0.18`, 12, 60);
      g.fillText(`X ${(32 + 13 * (1 - cut)).toFixed(3)}`, 12, 92);
      g.fillText(`Z ${(-500 * cut).toFixed(1)}`, 12, 120);
      g.fillStyle = '#22c55e';
      g.fillRect(12, 150, (w - 24) * cut, 14);
      g.strokeStyle = '#335';
      g.strokeRect(12, 150, w - 24, 14);
    });
    s.cnc.door.position.x = -0.3;

    /* 3 · casting: ladle swings over and tilts, molten iron pours, sparks; robot fettles the raw casting */
    const swing = seg(t, 9.6, 10.8);
    const tilt = win(t, 10.6, 11.4, 13.2, 13.9);
    s.ladle.position.x = lerp(0.6, 1.2, swing);
    s.bucket.rotation.z = -1.05 * tilt;
    const pourOn = tilt > 0.85;
    s.pour.visible = pourOn;
    if (pourOn) {
      const top = 3.1 - 1.75 + 0.1 + 0.2;
      const bottom = 0.55;
      s.pour.position.set(-4.7, (top + bottom) / 2, 0.2);
      s.pour.scale.set(1 + Math.sin(t * 40) * 0.08, top - bottom, 1);
    }
    s.pourSparks.update(t, pourOn ? 1 : 0, v3.set(-4.7, 0.56, 0.2), dir.set(0, 1, 0), 2.4, 1.6, 6);
    (s.sprueGlow.material as THREE.MeshStandardMaterial).emissiveIntensity = 5;
    s.sprueGlow.visible = t > 11.2;
    // robot grinder sweeps the casting flange
    const gr = seg(t, 10.2, 14.2);
    s.grinder.set([1.9 + Math.sin(t * 2.2) * 0.25, -0.35 + Math.sin(t * 3.1) * 0.08, 1.0, Math.sin(t * 1.4) * 0.4, 0.6, t * 8]);
    s.grinder.tcp.getWorldPosition(v3);
    s.grindSparks.update(t, gr > 0 && gr < 1 ? 1 : 0, v3, dir.set(0.8, 0.5, 0.4), 1.4, 2.6, 7);

    /* 4 · CMM probing the casing */
    const ip = seg(t, 14.4, 17.2);
    const probe = Math.floor(ip * 6);
    const px = Math.sin(probe * 1.9) * 0.18;
    const pz = Math.cos(probe * 2.3) * 0.15;
    const dip = Math.max(0, Math.sin((ip * 6 - probe) * Math.PI));
    s.cm.set(px, pz, 0.58 - 0.12 * dip);
    s.cmmScr.draw(`m${probe}`, (g, w, h) => {
      uiFrame(g, w, h, 'CMM · casing P-40-101 · measurement report');
      const rows = [
        ['Bore Ø120 H7', '120.012', '✓'],
        ['Flange face flatness', '0.018', '✓'],
        ['Bolt circle Ø210', '210.03', '✓'],
        ['Volute width 42', '42.04', '✓'],
        ['Discharge Ø150', '150.06', '✓'],
        ['Concentricity', '0.021', '✓'],
      ];
      g.font = '14px monospace';
      rows.forEach((rw, i) => {
        g.fillStyle = i < probe ? '#cfe8ff' : '#36506e';
        g.fillText(rw[0], 14, 58 + i * 30);
        g.fillText(rw[1], 250, 58 + i * 30);
        g.fillStyle = i < probe ? '#22c55e' : '#36506e';
        g.fillText(rw[2], 360, 58 + i * 30);
      });
    });

    /* 5 · assembly: the exploded hero comes together in slow motion */
    const asm = seg(t, 17.6, 22.2);
    explodePumpSet(s.hero, 1 - asm);
    s.hero.root.position.y = 0.845;
    const hp = 5.5 + Math.sin(t * 1.3) * 0.1;
    drivePerson(s.assembler, t * slowAsm, [{ t: 0, p: [hp, -0.95] }], 0, { armR: [1.05 + Math.sin(t * 2.4 * slowAsm) * 0.15, 0.2, 0.7], armL: [0.95 + Math.cos(t * 2.0 * slowAsm) * 0.15, 0.25, 0.75], lean: 0.3 });

    /* 6 · final test: pump runs, lamp turns green, certificate */
    const qcRun = seg(t, 22.2, 23.0);
    s.qcSet.rotor.rotation.x += dt * 26 * qcRun;
    s.qcSet.rotor.position.y = AXIS_Y;
    const pass = t > 24.0;
    s.qcGreen.emissiveIntensity = pass ? 5 : 0.2;
    s.qcScr.draw(`q${pass}${Math.floor(t * 2)}`, (g, w, h) => {
      uiFrame(g, w, h, 'End-of-line test · S/N P40-26-00418', pass ? '#22c55e' : '#38bdf8');
      g.font = '15px monospace';
      g.fillStyle = '#cfe8ff';
      g.fillText(`Flow      ${(40 * qcRun).toFixed(1)} m³/h`, 16, 66);
      g.fillText(`Head      ${(32.4 * qcRun).toFixed(1)} m`, 16, 94);
      g.fillText(`Power     ${(13.9 * qcRun).toFixed(1)} kW`, 16, 122);
      g.fillText(`Vibration 1.1 mm/s`, 16, 150);
      if (pass) {
        g.fillStyle = '#22c55e';
        g.font = 'bold 30px Arial';
        g.fillText('PASS ✓', 16, 210);
      }
    });
    drivePerson(s.inspector, t, [{ t: 0, p: [9.4, 1.0] }], Math.PI - 0.6, { armR: [0.8, 0.1, 1.2], armL: [0.7, 0.1, 1.2], lean: 0.1, head: pass ? 0.4 : 0 });

    /* 7 · mass production: pumps glide along the conveyor and are palletised */
    s.conv.tex.offset.x = -t * 0.35;
    const spacing = 32 / CROWD;
    for (let i = 0; i < CROWD; i++) {
      const x = (((i * spacing + t * 0.7) % 32) + 32) % 32 - 16;
      m4.compose(v3.set(x + 0.75 * PS, 0.635, LINE_Z), qn, sc);
      s.crowd.set(i, m4);
    }
    s.crowd.commit();
    const pc = (t * 0.45) % 1;
    s.pal.set([Math.sin(pc * Math.PI * 2) * 1.2 - 0.6, -0.4 + 0.2 * Math.sin(pc * Math.PI * 4), 1.1, 0, 0.8, 0]);

    /* people */
    drivePerson(s.operator, t, [{ t: 0, p: [-8.4, 1.15] }], -0.4 + Math.PI, { armR: [0.9, 0.1, 1.1], armL: [0.3, 0.1, 0.4], head: t > 6 ? -0.5 : 0 });
    drivePerson(s.caster, t, [{ t: 0, p: [-6.1, 0.9] }], Math.PI - 0.7, { armR: [0.6, 0.3, 0.6], armL: [0.6, 0.3, 0.6] });
    drivePerson(s.walkerA, t, [{ t: 0, p: [-17, -2.5] }, { t: 30, p: [17, -2.5] }], Math.PI / 2);
    drivePerson(s.walkerB, t, [{ t: 0, p: [14, -2.0] }, { t: 30, p: [-12, -2.0] }], -Math.PI / 2);
  });

  const v = useStageValue((t) => ({
    raw: t > 0.8 && t < 4.6,
    cnc: t > 5.4 && t < 10.0,
    cast: t > 11.4 && t < 14.2,
    cmm: t > 15.0 && t < 17.2,
    asm: t > 18 && t < 22.4,
    qc: t > 24.0 && t < 25.6,
    mass: t > 26.2,
  }));

  return (
    <>
      <fog attach="fog" args={[MANUFACTURE.bg, 14, 42]} />
      <ambientLight intensity={0.18} />
      <hemisphereLight args={['#e6efff', '#3a3f46', 0.55]} />
      <directionalLight position={[6, 12, 8]} intensity={2.0} color="#fff3e0" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-19} shadow-camera-right={19} shadow-camera-top={9} shadow-camera-bottom={-9} shadow-camera-near={1} shadow-camera-far={40} shadow-bias={-0.0004} />
      <directionalLight position={[-8, 5, -6]} intensity={0.5} color="#a8c8ff" />
      <spotLight position={[-10.2, 1.75, 0.5]} angle={0.8} penumbra={0.6} intensity={12} decay={1.5} color="#f0f6ff" target-position={[-10.2, 1.0, -0.1]} />
      <pointLight position={[-4.7, 1.2, 0.4]} intensity={9} distance={5} color="#ff7a1a" />
      <spotLight position={[5.5, 4, 1.8]} angle={0.45} penumbra={0.7} intensity={40} decay={1.5} color="#fff6ea" castShadow shadow-mapSize={[1024, 1024]} target-position={[5.5, 0.9, 0]} />
      <primitive object={s.root} />
      <Dust at={[-4.6, 2.2, 0]} scale={[5, 3.5, 4]} count={90} color="#ffd8a8" />
      <Dust at={[2, 3.2, -1]} scale={[24, 5, 10]} count={160} />
      <Reflections intensity={0.7} />
      <Callout at={[-14.6, 1.0, 0.05]} title="Steel bar stock" sub="X20Cr13 · Ø100 billets" show={v.raw} />
      <Callout at={[-9.5, 1.5, 0.8]} title="CNC turning centre" sub="shaft Ø50 h6 · ±0.008 mm" show={v.cnc} />
      <Callout at={[-4.7, 1.35, 0.25]} title="Iron casting" sub="EN-GJL-250 at ≈1 400 °C" show={v.cast} side="left" />
      <Callout at={[-3.4, 1.35, 0.6]} title="Robot fettling" sub="grinding risers & flash" show={v.cast} />
      <Callout at={[0.5, 1.3, 0.1]} title="CMM inspection" sub="6 / 6 features in tolerance" show={v.cmm} tone="ok" />
      <Callout at={[5.5, 1.5, 0.1]} title="Assembly" sub="shaft · bearings · seal · impeller · casing · motor" show={v.asm} />
      <Callout at={[10.3, 1.4, 0.1]} title="Final test: PASS" sub="serial P40-26-00418" show={v.qc} tone="ok" />
      <Callout at={[4, 1.3, LINE_Z]} title="Mass production" sub="≈ 120 pumps per shift" show={v.mass} />
    </>
  );
}
