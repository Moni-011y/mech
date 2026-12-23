import * as THREE from 'three';
import { AXIS_Y } from '../../pumpModel';
import { buildPerson, buildPumpSet, floorTex, gauge, materials, pipe, pipeRoute, pumpCrowd, Screen, stream, uiFrame, valve } from '../assets';
import { lerp, seg, smooth, useReady, useRes, useStageFrame, useStageValue, win } from '../core';
import { SERVICE } from '../defs';
import { crate, factoryHall, forklift, hoist, pallet, pumpRoom, truck } from '../props';
import { Callout, drivePerson, Reflections } from './common';

/* Stage 5 · Sales & service. Dispatch dock (origin): a pump is crated and loaded onto a truck. Road (z 60): the
   truck delivers. Pumping station (x −40): the pump is lowered onto its plinth, piped up and runs; later a worn
   bearing is replaced during preventive maintenance and logged in the digital service record. */

const PS = 0.5;
const ROOM_X = -40;
const SET_X = ROOM_X + 0.36;
const SET_Y = 0.2;
const SUCTION = pipeRoute([
  [SET_X + 0.4775, SET_Y + AXIS_Y * PS, 0],
  [ROOM_X + 4.4, SET_Y + AXIS_Y * PS, 0],
]);
const DISCHARGE = pipeRoute([
  [SET_X + 0.235, 0.885, -0.25],
  [SET_X + 0.235, 1.9, -0.25],
  [SET_X + 0.235, 1.9, -2.84],
]);
const truckX = (t: number) => lerp(-10, 30, smooth((t - 8.6) / 4.4));

const RECORDS = [
  ['2026-03-12', 'Commissioning', 'Installed, aligned, test run OK'],
  ['2027-03-09', 'Inspection', 'Vibration 1.2 mm/s · OK'],
  ['2028-03-14', 'Preventive', 'Seal checked, grease refilled'],
  ['2029-03-11', 'Preventive', 'Bearing 6309 replaced (wear)'],
];

export default function ServiceStage() {
  const s = useRes((r, q) => {
    const M = materials(r, q);
    const root = new THREE.Group();

    /* dispatch dock: a section of the factory hall with a dock door */
    const dock = factoryHall(r, M, -6, 6, -5, 5, 6);
    root.add(dock);
    const door = r.mesh(new THREE.PlaneGeometry(3.6, 3.4), r.m(new THREE.MeshStandardMaterial({ color: '#cfe3ff', emissive: new THREE.Color('#9cc4ff'), emissiveIntensity: 1.1, toneMapped: false })), root, [5.98, 1.7, 0], [0, -Math.PI / 2, 0]);
    door.castShadow = false;
    // finished pallets waiting (instanced)
    const crowd = pumpCrowd(r, M, 4);
    root.add(crowd.group);
    const m4 = new THREE.Matrix4();
    const sc = new THREE.Vector3(PS, PS, PS);
    for (let i = 0; i < 4; i++) {
      const pl = pallet(r, M);
      pl.position.set(-3.6 + (i % 2) * 1.4, 0, -2.6 - Math.floor(i / 2) * 1.3);
      root.add(pl);
      m4.compose(new THREE.Vector3(pl.position.x + 0.75 * PS, 0.145, pl.position.z), new THREE.Quaternion(), sc);
      crowd.set(i, m4);
    }
    crowd.commit();
    // the hero pump on its pallet, crated around it
    const load = new THREE.Group();
    const pl = pallet(r, M);
    load.add(pl);
    const heroLite = buildPumpSet(r, M);
    heroLite.drops.visible = false;
    heroLite.root.scale.setScalar(PS * 0.62);
    heroLite.root.position.set(0.75 * PS * 0.62, 0.145, 0);
    load.add(heroLite.root);
    const cr = crate(r, M, 1.15, 0.8, 0.95);
    load.add(cr.g);
    const wrap = r.mesh(new THREE.BoxGeometry(1.2, 0.9, 1.0), M.stretch, load, [0, 0.6, 0]);
    wrap.castShadow = false;
    const label = new Screen(r, 256, 160);
    label.draw('l', (g, w, h) => {
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#0b2545';
      g.font = 'bold 22px Arial';
      g.fillText('P-40 WATER PUMP', 12, 30);
      g.font = '15px Arial';
      g.fillText('S/N P40-26-00418', 12, 56);
      g.fillText('To: Northfield Water Utility', 12, 80);
      for (let i = 0; i < 40; i++) g.fillRect(12 + i * 5.5, 100, i % 3 ? 2 : 4, 44);
    });
    const tag = r.mesh(new THREE.PlaneGeometry(0.3, 0.19), r.m(new THREE.MeshStandardMaterial({ map: label.tex, roughness: 0.6 })), load, [0, 0.6, 0.485]);
    tag.castShadow = false;
    root.add(load);
    const fk = forklift(r, M);
    root.add(fk.g);
    const packer = buildPerson(r, 'hivis', { helmet: true, seed: 31 });
    packer.root.position.set(-0.9, 0, 0.9);
    root.add(packer.root);

    /* truck (repositioned to the road for the delivery shot) */
    const tr = truck(r, M);
    root.add(tr.g);

    /* road with landscape */
    const road = new THREE.Group();
    road.position.set(0, 0, 60);
    const grass = r.m(new THREE.MeshStandardMaterial({ map: floorTex(r, '#4d6b3a', { joints: false, rx: 30, seed: 13 }), roughness: 1 }));
    r.mesh(new THREE.PlaneGeometry(220, 120), grass, road, [20, -0.01, 0], [-Math.PI / 2, 0, 0]).castShadow = false;
    const asphalt = r.m(new THREE.MeshStandardMaterial({ map: floorTex(r, '#2f3236', { joints: false, rx: 40, seed: 17 }), roughness: 0.85 }));
    r.mesh(new THREE.PlaneGeometry(220, 7), asphalt, road, [20, 0.0, 0], [-Math.PI / 2, 0, 0]).castShadow = false;
    const dash = r.m(new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.6 }));
    for (let i = 0; i < 60; i++) r.mesh(new THREE.PlaneGeometry(2, 0.14), dash, road, [-80 + i * 4, 0.005, 0], [-Math.PI / 2, 0, 0]).castShadow = false;
    const treeMat = r.m(new THREE.MeshStandardMaterial({ color: '#2f5a2c', roughness: 0.9 }));
    const trunk = r.m(new THREE.MeshStandardMaterial({ color: '#5a4030', roughness: 0.9 }));
    for (let i = 0; i < 40; i++) {
      const x = -40 + i * 3.1 + Math.sin(i * 7.7) * 1.2;
      const z = (i % 2 ? -1 : 1) * (8 + Math.abs(Math.sin(i * 3.3)) * 14);
      const h = 3 + Math.abs(Math.sin(i * 5.1)) * 3;
      r.mesh(new THREE.CylinderGeometry(0.12, 0.16, h * 0.4, 6), trunk, road, [x, h * 0.2, z]);
      r.mesh(new THREE.ConeGeometry(h * 0.32, h * 0.8, 8), treeMat, road, [x, h * 0.75, z]);
    }
    // distant water tower and utility building
    r.mesh(new THREE.CylinderGeometry(2.2, 2.2, 3, 24), M.machine, road, [46, 12, -26]);
    r.mesh(new THREE.CylinderGeometry(0.4, 0.6, 10.5, 12), M.machine, road, [46, 5.2, -26]);
    r.mesh(new THREE.BoxGeometry(12, 5, 8), M.machine, road, [62, 2.5, -24]);
    // dusk sky dome (unaffected by fog)
    const sky = document.createElement('canvas');
    sky.width = 4;
    sky.height = 256;
    const sg = sky.getContext('2d')!;
    const grd = sg.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, '#1b3a66');
    grd.addColorStop(0.45, '#6d93c4');
    grd.addColorStop(0.62, '#f0c79a');
    grd.addColorStop(1, '#3a4a3a');
    sg.fillStyle = grd;
    sg.fillRect(0, 0, 4, 256);
    const skyTex = r.t(new THREE.CanvasTexture(sky));
    skyTex.colorSpace = THREE.SRGBColorSpace;
    const dome = r.mesh(new THREE.SphereGeometry(150, 32, 16), r.m(new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, toneMapped: false })), road, [20, 0, 0]);
    dome.castShadow = false;
    dome.receiveShadow = false;
    root.add(road);

    /* pumping station */
    const station = pumpRoom(r, M);
    station.position.x = ROOM_X;
    root.add(station);
    const set = buildPumpSet(r, M);
    set.root.scale.setScalar(PS);
    set.root.position.set(SET_X, SET_Y, 0);
    root.add(set.root);
    const pipeMat = r.m(new THREE.MeshStandardMaterial({ color: '#1e5fae', roughness: 0.45, metalness: 0.2 }));
    const pipes = [pipe(r, SUCTION, 0.07, pipeMat, root, 32), pipe(r, DISCHARGE, 0.08, pipeMat, root, 64)];
    // transparent sight section on the discharge (shows water moving)
    const sight = pipeRoute([
      [SET_X + 0.235, 1.95, -0.6],
      [SET_X + 0.235, 1.95, -2.4],
    ]);
    pipe(r, sight, 0.085, M.glass, root, 24).castShadow = false;
    const flowBeads = stream(r, M, DISCHARGE, 110, 0.014, 0.08, root);
    valve(r, M, root, [SET_X + 0.235, 1.4, -0.25], 0.08, [0, 0, 0], r.m(new THREE.MeshStandardMaterial({ color: '#dc2626' })));
    const pg = gauge(r, M, root, [SET_X + 0.235, 1.15, -0.13], 0.06, 'PRESSURE', 'bar', 6);
    const hs = hoist(r, M, 4, 3.8);
    hs.g.position.set(ROOM_X, 0, 0);
    root.add(hs.g);
    // service record display on the wall
    const rec = new Screen(r, 640, 400);
    r.mesh(new THREE.BoxGeometry(1.26, 0.82, 0.04), M.blackPlastic, root, [ROOM_X - 2.5, 1.2, -3.47]);
    const recFace = r.mesh(new THREE.PlaneGeometry(1.2, 0.75), r.m(new THREE.MeshBasicMaterial({ map: rec.tex, toneMapped: false })), root, [ROOM_X - 2.5, 1.2, -3.445]);
    recFace.castShadow = false;
    // replacement bearing (new) and the worn one
    const worn = r.m(new THREE.MeshStandardMaterial({ color: '#b45309', emissive: new THREE.Color('#f59e0b'), emissiveIntensity: 0, metalness: 0.7, roughness: 0.6 }));
    const fresh = set.bearings[0].clone(true);
    const freshMat = r.m(new THREE.MeshStandardMaterial({ color: '#d1fae5', emissive: new THREE.Color('#10b981'), emissiveIntensity: 0.9, metalness: 0.9, roughness: 0.2 }));
    fresh.traverse((o) => o instanceof THREE.Mesh && (o.material = freshMat));
    fresh.scale.setScalar(PS);
    root.add(fresh);
    const bearingMeshes: { m: THREE.Mesh; base: THREE.Material | THREE.Material[] }[] = [];
    set.bearings[0].traverse((o) => o instanceof THREE.Mesh && bearingMeshes.push({ m: o, base: o.material }));
    const tech = buildPerson(r, 'coverall', { helmet: true, seed: 41 });
    root.add(tech.root);
    const tablet = r.mesh(new THREE.BoxGeometry(0.22, 0.15, 0.01), M.blackPlastic, root, [0, 0, 0]);
    return { root, M, load, cr, wrap, tag, fk, packer, tr, set, pipes, flowBeads, pg, hs, rec, worn, fresh, freshMat, bearingMeshes, tech, tablet };
  });
  useReady();

  const tmp = new THREE.Vector3();

  useStageFrame((t, dt) => {
    /* dock: crate is built around the pump, wrapped and labelled, then the forklift loads it */
    s.cr.build(seg(t, 0.8, 3.4));
    (s.wrap.material as THREE.MeshPhysicalMaterial).opacity = 0.35 * seg(t, 3.4, 4.2);
    s.wrap.visible = t > 3.4;
    s.tag.visible = t > 4.0;
    const pick = seg(t, 5.4, 6.0);
    const carry = seg(t, 6.4, 8.2);
    // forklift drives in from the left, lifts, carries to the trailer at x ≈ 5
    const fkx = t < 6.2 ? lerp(-3.2, -1.55, seg(t, 4.8, 5.4)) : lerp(-1.55, 3.4, carry);
    s.fk.g.position.set(fkx, 0, 0);
    s.fk.forks.position.y = 0.1 * pick + 0.85 * seg(t, 6.0, 6.6);
    if (t > 5.4) {
      s.load.position.set(fkx + 1.4, s.fk.forks.position.y + (pick > 0.5 ? 0.06 : 0), 0);
    } else s.load.position.set(0, 0, 0);
    s.load.visible = t < 8.4;
    drivePerson(s.packer, t, [{ t: 0, p: [-0.9, 0.9] }, { t: 4.6, p: [-0.9, 0.9] }, { t: 5.6, p: [-1.6, 2.2] }], t < 4.6 ? Math.PI * 0.75 : Math.PI, t < 4.2 ? { armR: [1.1, 0.2, 0.5 + Math.sin(t * 8) * 0.2], armL: [0.9, 0.2, 0.5], lean: 0.25 } : {});

    /* truck: parked at the dock, then on the road */
    if (t < 8.6) {
      s.tr.g.position.set(9.8, 0, 0);
      s.tr.g.rotation.y = 0;
    } else {
      s.tr.g.position.set(truckX(t), 0, 61.5);
      const spd = Math.abs(truckX(t + 0.05) - truckX(t)) / 0.05;
      for (const w of s.tr.wheels) w.rotation.z -= (dt * spd) / 0.48;
    }

    /* installation: hoist lowers the pump onto its plinth */
    const lower = seg(t, 13.3, 15.4);
    const hoistDrop = lerp(0.6, 2.75, lower);
    s.hs.set(0.36, hoistDrop);
    const sety = t < 15.4 ? 3.8 - 0.25 - 0.24 - hoistDrop - 0.62 : SET_Y;
    s.set.root.position.y = Math.max(SET_Y, sety);
    s.set.root.visible = t > 13;
    s.pipes.forEach((p, i) => (p.visible = t > 16.2 + i * 0.4 || t < 13));
    // technician: guides the load, then bolts down, later services the bearing
    drivePerson(
      s.tech,
      t,
      [
        { t: 13, p: [ROOM_X + 1.4, 1.6] },
        { t: 15.2, p: [ROOM_X + 0.5, 0.85] },
        { t: 19.3, p: [ROOM_X + 0.5, 0.85] },
        { t: 19.9, p: [ROOM_X + 1.0, 0.0] },
        { t: 20.5, p: [ROOM_X + 0.15, -0.85] },
      ],
      t < 19.6 ? Math.PI : 0,
      t < 15.4
        ? { armR: [1.5, 0.3, 0.2], armL: [1.4, 0.3, 0.2] }
        : t < 17.2
          ? { crouch: 0.55, armR: [1.0, 0.1, 0.8 + Math.sin(t * 10) * 0.25], armL: [0.8, 0.2, 0.6] }
          : t < 20.4
            ? { crouch: 0, armR: [0.75, 0.1, 1.3], armL: [0.7, 0.15, 1.3], head: 0.3 }
            : { crouch: 0.45, armR: [1.2, 0.15, 0.6], armL: [1.0, 0.2, 0.7] },
    );
    s.tech.root.visible = t > 12.9;
    // tablet in the technician's hands while operating / recording
    s.tablet.visible = t > 17.2 && t < 20.4;
    s.tablet.position.set(s.tech.root.position.x, 1.18, s.tech.root.position.z - 0.32);
    s.tablet.rotation.set(-0.9, 0, 0);

    /* operation: rotor spins, water flows, pressure rises */
    const run = seg(t, 17.2, 18.2) * (1 - seg(t, 20.2, 20.8));
    s.set.rotor.rotation.x += dt * 30 * run;
    s.set.rotor.position.y = AXIS_Y;
    s.flowBeads.update(t * 0.45, run);
    s.pg.set(3.1 * run + Math.sin(t * 12) * 0.04 * run);

    /* maintenance: guard off, worn bearing glows amber and slides out, the new one slides in */
    const guardUp = win(t, 20.2, 20.7, 23.0, 23.5);
    s.set.guard.position.y = 0.9 * guardUp;
    // cutaway opens the bearing frame so the bearing can be seen
    s.set.cut.constant = 0.01 + 1.4 * (1 - guardUp);
    const glow = win(t, 20.5, 21.0, 21.6, 22.0);
    for (const b of s.bearingMeshes) b.m.material = glow > 0.05 ? s.worn : b.base;
    s.worn.emissiveIntensity = 1.4 * glow;
    const out = seg(t, 21.0, 21.7);
    const inn = seg(t, 21.7, 22.5);
    s.set.bearings[0].position.x = -0.76 - 1.6 * out + (inn > 0 ? 1.6 * out : 0);
    s.set.bearings[0].visible = out < 0.98 || inn >= 1;
    s.set.bearings[0].position.y = 0;
    s.fresh.visible = inn > 0 && inn < 1;
    s.fresh.position.set(SET_X + (-0.76 - 1.6 * (1 - inn)) * PS, SET_Y + AXIS_Y * PS + 0.3 * (1 - inn), 0);
    void tmp;

    /* digital service record */
    const nrec = t < 22.2 ? 3 : 3 + seg(t, 22.4, 23.2);
    s.rec.draw(`r${nrec.toFixed(2)}`, (g, w, h) => {
      uiFrame(g, w, h, 'Asset P40-26-00418 · digital service history (PLM)');
      g.font = 'bold 15px "Segoe UI", Arial';
      g.fillStyle = '#7dd3fc';
      g.fillText('DATE', 18, 62);
      g.fillText('TYPE', 140, 62);
      g.fillText('WORK DONE', 270, 62);
      g.font = '15px "Segoe UI", Arial';
      RECORDS.forEach((rw, i) => {
        const a = Math.min(1, Math.max(0, nrec - i));
        if (a <= 0) return;
        g.globalAlpha = a;
        g.fillStyle = i === 3 ? '#facc15' : '#e2f2ff';
        g.fillText(rw[0], 18, 98 + i * 38);
        g.fillText(rw[1], 140, 98 + i * 38);
        g.fillText(rw[2], 270, 98 + i * 38);
        g.globalAlpha = 1;
      });
      g.fillStyle = '#22c55e';
      g.font = 'bold 15px "Segoe UI", Arial';
      g.fillText('Next service: 2030-03 · spare parts kit SP-40-B in stock', 18, h - 70);
      g.fillStyle = '#93c5fd';
      g.font = '14px "Segoe UI", Arial';
      g.fillText('Customer feedback: “quiet, efficient, no leaks” ★★★★★', 18, h - 40);
    });
  });

  const v = useStageValue((t) => ({
    crate: t > 2.6 && t < 5,
    load: t > 6 && t < 8.6,
    road: t > 9.4 && t < 13,
    inst: t > 15.4 && t < 17.5,
    run: t > 18.2 && t < 20,
    brg: t > 20.6 && t < 22.2,
  }));

  return (
    <>
      <fog attach="fog" args={[SERVICE.bg, 40, 140]} />
      <ambientLight intensity={0.22} />
      <hemisphereLight args={['#dbeafe', '#3a3f46', 0.5]} />
      {/* dock + road sun, pumping station lamps */}
      <directionalLight position={[20, 25, 75]} intensity={2.4} color="#ffe8c4" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-30} shadow-camera-right={40} shadow-camera-top={20} shadow-camera-bottom={-20} shadow-camera-near={1} shadow-camera-far={80} shadow-bias={-0.0005} target-position={[10, 0, 60]} />
      <directionalLight position={[4, 10, 6]} intensity={1.6} color="#fff3e0" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={6} shadow-camera-bottom={-6} />
      <spotLight position={[ROOM_X + 0.8, 3.9, 1.6]} angle={0.75} penumbra={0.8} intensity={40} decay={1.5} color="#f8fbff" castShadow shadow-mapSize={[1024, 1024]} target-position={[ROOM_X, 0.5, 0]} />
      <pointLight position={[ROOM_X - 2.5, 2.2, -2.6]} intensity={2.5} distance={4} color="#7cc4ff" />
      <primitive object={s.root} />
      <Reflections intensity={0.75} />
      <Callout at={[0.55, 1.15, 0.5]} title="Crated & labelled" sub="S/N P40-26-00418" show={v.crate} />
      <Callout at={[4.6, 2.6, 1.2]} title="Dispatch" sub="order SO-77812 · 24 pumps" show={v.load} />
      <Callout at={[truckX(11) + 2, 3.4, 61.5]} title="On the way to the customer" sub="Northfield Water Utility" show={v.road} />
      <Callout at={[SET_X - 0.2, 0.9, 0.3]} title="Installed & aligned" sub="laser shaft alignment 0.03 mm" show={v.inst} tone="ok" />
      <Callout at={[SET_X + 0.3, 2.05, -0.6]} title="In operation" sub="40 m³/h at 3.1 bar" show={v.run} />
      <Callout at={[SET_X - 0.38, 0.9, 0.05]} title="Bearing replaced" sub="preventive maintenance" show={v.brg} tone="ok" side="left" />
    </>
  );
}
