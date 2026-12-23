import * as THREE from 'three';
import { AXIS_Y, dropAt } from '../../pumpModel';
import { buildPerson, buildPumpSet, floorTex, gauge, materials, monitor, pipe, pipeRoute, Screen, sparks, stream, uiFrame, valve } from '../assets';
import { seg, useReady, useRes, useStageFrame, useStageValue, win } from '../core';
import { TEST } from '../defs';
import { room, tank, workbench } from '../props';
import { Callout, drivePerson, Reflections } from './common';

/* Stage 3 · Development & testing. A prototype on a closed-loop test bench: transparent pipes fill with water,
   the impeller spins (seen through a cutaway), gauges and monitors record the pump curve, the seal leaks under
   high pressure, engineers analyse and fit an upgraded seal, and the re-test passes. */

const X0 = 0.3;
const Y0 = 0.75;
const S = 0.55;
/** world position of a point given in pump-set coordinates */
const W = (x: number, y: number, z: number) => new THREE.Vector3(X0 + x * S, Y0 + y * S, z * S);

const SUCTION = pipeRoute([
  [1.98, 0.42, 0],
  [1.45, 0.42, 0],
  [1.45, 1.1125, 0],
  [0.83, 1.1125, 0],
]);
const DISCHARGE = pipeRoute([
  [0.5585, 1.515, -0.275],
  [0.5585, 2.0, -0.275],
  [2.45, 2.0, -0.275],
  [2.45, 1.45, -0.275],
]);

/** pressure the gauge shows (bar) */
function pressure(t: number) {
  const run = seg(t, 4.2, 6.5) * (1 - seg(t, 12.4, 13.4)) + seg(t, 18.8, 20.2);
  const spike = win(t, 10.6, 11.4, 11.8, 12.4) * 2.2;
  return run * 3.2 + spike + Math.sin(t * 13) * 0.05 * run;
}
function flow(t: number) {
  const run = seg(t, 4.4, 7.0) * (1 - seg(t, 12.2, 13.4)) + seg(t, 19.0, 20.4);
  return run * 40;
}
const failed = (t: number) => t > 11.2 && t < 17.2;

export default function TestStage() {
  const s = useRes((r, q) => {
    const M = materials(r, q);
    const root = new THREE.Group();
    const floor = r.m(new THREE.MeshStandardMaterial({ map: floorTex(r, '#9aa3ad', { tiles: 8, rx: 4, seed: 2 }), roughness: 0.35, metalness: 0.05 }));
    const wall = r.m(new THREE.MeshStandardMaterial({ color: '#2a3440', roughness: 0.8 }));
    const rm = room(r, 12, 9, 3.6, floor, wall);
    rm.position.set(0.5, 0, 0.5);
    root.add(rm);
    // ceiling light panels
    for (const x of [-2.5, 0.5, 3.5]) for (const z of [-1.5, 1.5]) r.mesh(new THREE.BoxGeometry(1.2, 0.04, 0.6), M.lamp, root, [x, 3.57, z]).castShadow = false;
    // wall details: safety sign + lab cabinets
    for (let i = 0; i < 4; i++) r.mesh(new THREE.BoxGeometry(0.9, 2.0, 0.5), M.machine, root, [-4.5 + i * 0.95, 1.0, -3.7]);

    /* test bench */
    const bench = new THREE.Group();
    r.mesh(new THREE.BoxGeometry(2.6, 0.08, 1.1), M.darkSteel, bench, [0.15, 0.71, 0]);
    r.mesh(new THREE.BoxGeometry(2.6, 0.02, 1.1), r.m(new THREE.MeshStandardMaterial({ color: '#3b4450', roughness: 0.6 })), bench, [0.15, 0.755, 0]);
    for (const x of [-1.05, 1.35]) for (const z of [-0.48, 0.48]) r.mesh(new THREE.BoxGeometry(0.08, 0.68, 0.08), M.yellow, bench, [x, 0.34, z]);
    root.add(bench);
    // drip tray (catches the leak)
    r.mesh(new THREE.BoxGeometry(0.7, 0.03, 0.5), M.stainless, root, [0.35, 0.775, 0]);

    /* prototype pump set */
    const set = buildPumpSet(r, M);
    set.root.scale.setScalar(S);
    set.root.position.set(X0, Y0, 0);
    root.add(set.root);
    // new seal (upgraded) waits off to the side, green
    const newSeal = set.seal.clone(true);
    const green = r.m(new THREE.MeshStandardMaterial({ color: '#34d399', emissive: new THREE.Color('#10b981'), emissiveIntensity: 0.9, metalness: 0.4, roughness: 0.3 }));
    newSeal.traverse((o) => o instanceof THREE.Mesh && (o.material = green));
    newSeal.scale.setScalar(S);
    root.add(newSeal);
    const oldMat = r.m(new THREE.MeshStandardMaterial({ color: '#f97316', emissive: new THREE.Color('#ea580c'), emissiveIntensity: 0.0, roughness: 0.5 }));
    const sealMeshes: { m: THREE.Mesh; base: THREE.Material | THREE.Material[] }[] = [];
    set.seal.traverse((o) => o instanceof THREE.Mesh && sealMeshes.push({ m: o, base: o.material }));

    /* tank + transparent pipe loop with water inside */
    const tk = tank(r, M, 0.45, 1.25);
    tk.position.set(2.45, 0, -0.1);
    root.add(tk);
    const pipes = [SUCTION, DISCHARGE];
    const waterFill = pipes.map((c) => {
      pipe(r, c, 0.062, M.glass, root, 96).castShadow = false;
      const w = pipe(r, c, 0.05, M.water, root, 96);
      w.castShadow = false;
      w.geometry.setDrawRange(0, 0);
      return w;
    });
    // pipe flanges / clamps
    for (const c of pipes)
      for (const u of [0.02, 0.5, 0.98]) {
        const p = c.getPointAt(u);
        const tg = c.getTangentAt(u);
        const f = r.mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 24), M.stainless, root, [p.x, p.y, p.z]);
        f.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tg);
      }
    const bubbles = [stream(r, M, SUCTION, 90, 0.012, 0.06, root), stream(r, M, DISCHARGE, 120, 0.012, 0.06, root)];
    // valve and flow meter on the discharge line
    valve(r, M, root, [2.0, 2.0, -0.275], 0.07, [0, 0, Math.PI / 2], r.m(new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.4 })));
    const fm = new THREE.Group();
    fm.position.set(1.4, 2.0, -0.275);
    const body = new THREE.CylinderGeometry(0.09, 0.09, 0.22, 24);
    body.rotateZ(Math.PI / 2);
    r.mesh(body, M.pumpBlue, fm);
    r.mesh(new THREE.BoxGeometry(0.16, 0.12, 0.1), M.machineDark, fm, [0, 0.15, 0]);
    const fmScr = new Screen(r, 160, 96);
    const fmFace = r.mesh(new THREE.PlaneGeometry(0.13, 0.078), r.m(new THREE.MeshBasicMaterial({ map: fmScr.tex, toneMapped: false })), fm, [0, 0.15, 0.051]);
    fmFace.castShadow = false;
    root.add(fm);
    // gauges
    r.mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 8), M.stainless, root, [0.5585, 1.82, -0.2], [Math.PI / 2, 0, 0]);
    const pg = gauge(r, M, root, [0.5585, 1.82, -0.13], 0.075, 'PRESSURE', 'bar', 6);
    const tg = gauge(r, M, root, [-0.15, 1.2, 0.25], 0.06, 'BEARING', '°C', 120, [0, 0.4, 0]);
    r.mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.42, 8), M.stainless, root, [-0.15, 0.98, 0.25]);
    // beacon
    const beaconRed = r.mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.1, 20), M.redGlow, root, [1.32, 0.86, 0.42]);
    const beaconGreen = r.mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.1, 20), M.greenGlow, root, [1.32, 0.97, 0.42]);
    void beaconRed;
    void beaconGreen;

    /* data station */
    const desk = workbench(r, M, 1.8, 0.75, 0.76);
    desk.position.set(-2.0, 0, 1.45);
    root.add(desk);
    const scrCurve = new Screen(r, 480, 300);
    const scrTrend = new Screen(r, 480, 300);
    const m1 = monitor(r, M, scrCurve, 0.66, 0.41);
    m1.position.set(-2.38, 1.25, 1.3);
    m1.rotation.y = 0.12;
    const m2 = monitor(r, M, scrTrend, 0.66, 0.41);
    m2.position.set(-1.65, 1.25, 1.3);
    m2.rotation.y = -0.12;
    root.add(m1, m2);

    /* engineers */
    const e1 = buildPerson(r, 'lab', { seed: 5 });
    e1.root.position.set(-2.05, 0, 2.1);
    e1.root.rotation.y = Math.PI;
    const e2 = buildPerson(r, 'coverall', { seed: 8, helmet: false });
    e2.root.position.set(-0.55, 0, 1.05);
    e2.root.rotation.y = Math.PI;
    root.add(e1.root, e2.root);

    // leak spray
    const leak = sparks(r, 110, M.drop, root, 0.014, 1.6);
    return { root, M, set, newSeal, oldMat, sealMeshes, waterFill, bubbles, fmScr, pg, tg, scrCurve, scrTrend, e1, e2, leak };
  });
  useReady();

  const tmp = new THREE.Vector3();
  const mtx = new THREE.Matrix4();
  const qq = new THREE.Quaternion();
  const sc = new THREE.Vector3();
  const sealW = W(0.28, AXIS_Y, 0);
  const up = new THREE.Vector3(0.2, -0.3, 1);

  useStageFrame((t, dt) => {
    const set = s.set;
    const run = seg(t, 4.2, 5.2) * (1 - seg(t, 11.8, 13.4)) + seg(t, 18.6, 19.6) * (t > 18 ? 1 : 0);
    set.rotor.rotation.x += dt * 30 * run;
    set.rotor.position.y = AXIS_Y;

    // priming: water fills the suction line, then the discharge line once running
    const fillS = seg(t, 1.2, 3.6);
    const fillD = Math.max(seg(t, 4.6, 6.6), t > 17 ? 1 : 0);
    s.waterFill.forEach((w, i) => {
      const k = i === 0 ? fillS : fillD;
      const count = (w.geometry.index ? w.geometry.index.count : 0) || 0;
      w.geometry.setDrawRange(0, Math.floor(count * k / 6) * 6);
    });
    s.bubbles[0].update(t * 0.28 * Math.max(run, 0.25 * fillS), Math.max(run, fillS * 0.5), fillS);
    s.bubbles[1].update(t * 0.32 * run, run * fillD, fillD);

    // cutaway for the macro shot of the impeller (paint clips z > constant)
    const cut = Math.max(win(t, 4.0, 4.6, 7.6, 8.1), win(t, 15.4, 15.9, 18.2, 18.6));
    set.cut.constant = 0.02 + 1.4 * (1 - cut);
    set.drops.visible = run > 0.05 && cut > 0.05;
    if (set.drops.visible) {
      for (let k = 0; k < set.seed.length; k++) {
        const u = (set.seed[k] + t * 0.6 * run) % 1;
        dropAt(u, k, tmp);
        mtx.compose(tmp, qq, sc.setScalar(0.4 + 0.25 * run));
        set.drops.setMatrixAt(k, mtx);
      }
      set.drops.instanceMatrix.needsUpdate = true;
    }

    // gauges and displays
    const p = pressure(t);
    const f = flow(t);
    s.pg.set(p);
    s.tg.set(22 + 30 * seg(t, 5, 11) + (failed(t) ? 20 * seg(t, 11, 12.5) : 0) - 25 * seg(t, 13, 17));
    s.fmScr.draw(`f${f.toFixed(0)}`, (g, w, h) => {
      g.fillStyle = '#04120a';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#4ade80';
      g.font = 'bold 40px monospace';
      g.fillText(f.toFixed(1), 12, 52);
      g.font = 'bold 18px monospace';
      g.fillText('m³/h', 12, 82);
    });
    // pump curve plotted point by point
    const curveK = seg(t, 7.8, 10.8);
    const pass = t > 19.5;
    s.scrCurve.draw(`c${Math.floor(curveK * 30)}${pass ? 'p' : ''}`, (g, w, h) => {
      uiFrame(g, w, h, 'P-40 prototype · H–Q performance curve');
      const ox = 50;
      const oy = h - 40;
      g.strokeStyle = '#5b7ba3';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(ox, 40);
      g.lineTo(ox, oy);
      g.lineTo(w - 20, oy);
      g.stroke();
      g.fillStyle = '#9fb9d9';
      g.font = '12px Arial';
      g.fillText('H [m]', 8, 50);
      g.fillText('Q [m³/h]', w - 80, h - 14);
      // target point
      g.strokeStyle = '#facc15';
      g.strokeRect(ox + 0.6 * (w - 90) - 5, oy - 0.55 * (oy - 40) - 5, 10, 10);
      g.strokeStyle = '#38bdf8';
      g.lineWidth = 3;
      g.beginPath();
      const n = Math.max(2, Math.floor(curveK * 30) + (pass ? 30 : 0));
      for (let i = 0; i <= Math.min(n, 30); i++) {
        const u = i / 30;
        const x = ox + u * (w - 90);
        const y = oy - (0.85 - 0.5 * u * u) * (oy - 40);
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
      if (pass) {
        g.fillStyle = '#22c55e';
        g.font = 'bold 16px Arial';
        g.fillText('✓ Duty point met · η 79.4 %', ox + 20, 70);
      }
    });
    const alarm = failed(t);
    const fixed = t > 16.4;
    s.scrTrend.draw(`t${Math.floor(t * 4)}${alarm}${fixed}${pass}`, (g, w, h) => {
      uiFrame(g, w, h, alarm ? '⚠ ALARM · TEST STOPPED' : 'Live data · pressure / temperature / leakage', alarm ? '#ef4444' : '#38bdf8');
      g.lineWidth = 2;
      const plot = (fn: (x: number) => number, color: string, y0: number, k: number) => {
        g.strokeStyle = color;
        g.beginPath();
        for (let i = 0; i < 60; i++) {
          const tt = t - (60 - i) * 0.1;
          const v = fn(tt);
          const x = 20 + i * ((w - 40) / 60);
          const y = y0 - v * k;
          if (i === 0) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.stroke();
      };
      plot(pressure, '#38bdf8', 150, 18);
      plot((x) => flow(x) / 10, '#a78bfa', 220, 12);
      plot((x) => (failed(x) ? 1 : 0), '#f87171', 270, 22);
      g.font = 'bold 13px Arial';
      g.fillStyle = '#38bdf8';
      g.fillText(`p ${pressure(t).toFixed(2)} bar`, 20, 50);
      g.fillStyle = '#a78bfa';
      g.fillText(`Q ${flow(t).toFixed(1)} m³/h`, 160, 50);
      g.fillStyle = alarm ? '#f87171' : '#64748b';
      g.fillText(alarm ? 'LEAKAGE: SEAL' : 'leakage 0 ml/min', 300, 50);
      if (fixed && !pass) {
        g.fillStyle = '#facc15';
        g.fillText('ECR-014 · seal upgraded → re-test', 20, 75);
      }
      if (pass) {
        g.fillStyle = '#22c55e';
        g.fillText('RE-TEST PASSED · 0 ml/min at 6 bar', 20, 75);
      }
    });

    // beacon lamps
    (s.M.redGlow as THREE.MeshStandardMaterial).emissiveIntensity = alarm ? (Math.sin(t * 14) > 0 ? 6 : 0.4) : 0;
    (s.M.greenGlow as THREE.MeshStandardMaterial).emissiveIntensity = pass ? 5 : run > 0.5 && !alarm ? 1.5 : 0.15;

    // leak spray from the old seal
    const leakAmt = win(t, 10.9, 11.4, 13.4, 14.2);
    s.leak.update(t, leakAmt, sealW, up, 1.4, 0.9, 3.5);

    // design change: old seal glows orange, slides out; green upgraded seal slides in
    const out = seg(t, 15.8, 16.8);
    const inn = seg(t, 16.8, 17.8);
    const glow = win(t, 11.2, 11.8, 16, 16.8);
    s.oldMat.emissiveIntensity = 1.4 * glow;
    for (const sm of s.sealMeshes) sm.m.material = glow > 0.05 && inn < 0.5 ? s.oldMat : sm.base;
    s.set.seal.position.x = 0.28 + 0.0 + (inn > 0.5 ? 0 : 0.9 * out);
    s.set.seal.visible = out < 0.98 || inn > 0.5;
    s.newSeal.visible = inn > 0.01 && inn < 0.999;
    const ns = W(0.28 + 0.9 * (1 - inn), AXIS_Y + 0.6 * (1 - inn), 0.5 * (1 - inn));
    s.newSeal.position.copy(ns);

    // engineers: one at the monitors, one checks the bench, both gather at the screens during the analysis
    drivePerson(s.e1, t, [{ t: 0, p: [-2.05, 2.1] }], Math.PI, { armR: [0.55, 0.1, 1.0], armL: [0.2, 0.1, 0.5], lean: 0.12, head: t > 11 && t < 14 ? -0.7 : 0 });
    drivePerson(
      s.e2,
      t,
      [
        { t: 0, p: [-0.55, 1.05] },
        { t: 11.6, p: [-0.55, 1.05] },
        { t: 13.2, p: [-1.35, 2.1] },
        { t: 16.0, p: [-1.35, 2.1] },
        { t: 17.4, p: [0.0, 0.85] },
      ],
      t < 11.6 ? Math.PI : t < 15.8 ? Math.PI - 0.4 : Math.PI + 0.3,
      t > 16.4 && t < 18.4 ? { armR: [1.0, 0.15, 0.6], armL: [0.9, 0.15, 0.6], lean: 0.25 } : { armR: [0.35, 0.1, 0.9], armL: [0.1, 0.1, 0.3], lean: 0 },
    );
  });

  const v = useStageValue((t) => ({
    imp: t > 4.8 && t < 7.8,
    leak: t > 11.4 && t < 14.4,
    ecr: t > 16.4 && t < 18.5,
    pass: t > 19.6,
    g: t > 8.3 && t < 11,
  }));
  const sealLabel = W(0.28, AXIS_Y + 0.25, 0.1);

  return (
    <>
      <fog attach="fog" args={[TEST.bg, 8, 20]} />
      <ambientLight intensity={0.12} />
      <hemisphereLight args={['#dbeafe', '#1f2937', 0.35]} />
      <spotLight position={[0.6, 3.4, 1.6]} angle={0.6} penumbra={0.7} intensity={45} decay={1.5} color="#f4f8ff" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0003} target-position={[0.6, 0.9, 0]} />
      <spotLight position={[-1.5, 3.3, 2.4]} angle={0.55} penumbra={0.8} intensity={22} decay={1.6} color="#ffe4c4" target-position={[-1.5, 1.0, 0.9]} />
      <pointLight position={[2.4, 2.4, 1.2]} intensity={4} distance={6} color="#7cc4ff" />
      <primitive object={s.root} />
      <Reflections intensity={0.8} />
      <Callout at={[W(0.47, AXIS_Y + 0.32, 0.1).x, W(0, AXIS_Y + 0.32, 0).y, 0.06]} title="Impeller · 2 950 rpm" sub="water flung into the volute" show={v.imp} />
      <Callout at={[0.62, 1.86, -0.12]} title="Discharge pressure" sub="target 3.2 bar" show={v.g} side="left" />
      <Callout at={[1.4, 2.16, -0.22]} title="Flow meter" sub="target 40 m³/h" show={v.g} />
      <Callout at={[sealLabel.x, sealLabel.y, sealLabel.z]} title="Seal leakage!" sub="test stopped at 5.4 bar" tone="warn" show={v.leak} />
      <Callout at={[sealLabel.x, sealLabel.y, sealLabel.z]} title="ECR-014 · upgraded seal" sub="SiC faces, stronger spring" tone="ok" show={v.ecr} />
      <Callout at={[1.32, 1.12, 0.42]} title="PASS" sub="performance · pressure · leakage" tone="ok" show={v.pass} />
    </>
  );
}
