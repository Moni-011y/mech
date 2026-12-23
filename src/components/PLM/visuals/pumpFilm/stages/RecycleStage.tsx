import * as THREE from 'three';
import { AXIS_Y } from '../../pumpModel';
import { buildPerson, buildPumpSet, edgesOf, explodePumpSet, floorTex, materials, rustTex, sparks } from '../assets';
import { clamp01, lerp, rand, seg, smooth, useReady, useRes, useStageFrame, useStageValue, win, type V3 } from '../core';
import { RECYCLE } from '../defs';
import { bin, conveyor, furnace, hoist, pallet, pumpRoom, room, shredder, workbench } from '../props';
import { Callout, drivePerson, Reflections } from './common';

/* Stage 6 · End of life. The worn pump is lifted out of the pumping station (origin), taken apart and sorted by
   material in the workshop (x 30), its metal is shredded, melted and cast into ingots (x 60), and the recovered
   material rises as particles that form the next pump concept (x 90): the lifecycle begins again. */

const PS = 0.5;
const BENCH: V3 = [30, 0.9, 0];
const BINS: { k: string; label: string; color: string; x: number }[] = [
  { k: 'metal', label: 'METAL', color: '#64748b', x: 28.0 },
  { k: 'copper', label: 'COPPER', color: '#c2410c', x: 29.1 },
  { k: 'plastic', label: 'PLASTIC', color: '#2563eb', x: 30.2 },
  { k: 'rubber', label: 'RUBBER', color: '#111827', x: 31.3 },
  { k: 'ewaste', label: 'E-WASTE', color: '#ca8a04', x: 32.4 },
];
const REUSE: V3 = [33.9, 0.16, 0.2];
const INGOTS = 6;
const PARTICLES = 700;

export default function RecycleStage() {
  const s = useRes((r, q) => {
    const M = materials(r, q);
    const root = new THREE.Group();
    const rust = r.m(new THREE.MeshStandardMaterial({ map: rustTex(r), roughness: 0.92, metalness: 0.35 }));
    const rustify = (set: ReturnType<typeof buildPumpSet>) =>
      set.root.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || o === set.drops) return;
        const c = (o.material as THREE.MeshStandardMaterial).color?.getHexString?.();
        if (c === '1d4f9c' || c === '25466f' || c === '2a3038' || c === '3d4148') o.material = rust;
      });

    /* 1 · pumping station with the old pump */
    const station = pumpRoom(r, M);
    root.add(station);
    const old = buildPumpSet(r, M);
    old.drops.visible = false;
    rustify(old);
    old.root.scale.setScalar(PS);
    old.root.position.set(0.36, 0.2, 0);
    root.add(old.root);
    const hs = hoist(r, M, 5, 3.8);
    root.add(hs.g);
    const pl = pallet(r, M);
    pl.position.set(2.3, 0, 0.6);
    root.add(pl);
    const lockTag = r.mesh(new THREE.BoxGeometry(0.06, 0.09, 0.005), M.redGlow, root, [-0.38, 0.62, 0.3]);
    const crew = buildPerson(r, 'coverall', { helmet: true, seed: 51 });
    crew.root.position.set(1.4, 0, 1.3);
    root.add(crew.root);

    /* 2 · disassembly workshop */
    const shopFloor = r.m(new THREE.MeshStandardMaterial({ map: floorTex(r, '#858b92', { tiles: 4, rx: 3, seed: 23 }), roughness: 0.7 }));
    const shopWall = r.m(new THREE.MeshStandardMaterial({ color: '#39424d', roughness: 0.85 }));
    const shop = room(r, 10, 8, 4, shopFloor, shopWall);
    shop.position.set(30, 0, 0);
    root.add(shop);
    const bench = workbench(r, M, 3.0, 1.1, 0.88);
    bench.position.set(30, 0, -0.1);
    root.add(bench);
    const dis = buildPumpSet(r, M);
    dis.drops.visible = false;
    rustify(dis);
    dis.root.scale.setScalar(PS);
    dis.root.position.set(BENCH[0] + 0.36, BENCH[1], BENCH[2]);
    root.add(dis.root);
    root.updateMatrixWorld(true);
    BINS.forEach((b) => {
      const g = bin(r, b.label, b.color);
      g.position.set(b.x, 0, 1.75);
      root.add(g);
    });
    const reusePl = pallet(r, M);
    reusePl.position.set(REUSE[0], 0, REUSE[2]);
    root.add(reusePl);
    const reuseTag = r.mesh(new THREE.BoxGeometry(0.5, 0.18, 0.02), r.m(new THREE.MeshStandardMaterial({ color: '#16a34a', emissive: new THREE.Color('#16a34a'), emissiveIntensity: 0.6 })), root, [REUSE[0], 0.95, REUSE[2] + 0.5]);
    void reuseTag;
    // detach the parts so they can fly freely in world space
    const route: { obj: THREE.Object3D; to: V3; delay: number; spin: number }[] = [];
    const send = (obj: THREE.Object3D, k: string, delay: number) => {
      root.attach(obj);
      const b = BINS.find((x) => x.k === k);
      const to: V3 = b ? [b.x + (rand(delay * 9) - 0.5) * 0.3, 0.35, 1.75 + (rand(delay * 7) - 0.5) * 0.3] : [REUSE[0] + (rand(delay) - 0.5) * 0.4, REUSE[1] + 0.25, REUSE[2]];
      route.push({ obj, to, delay, spin: (rand(delay * 3) - 0.5) * 6 });
    };
    // explode once (assembled → parts apart) then capture starting transforms
    explodePumpSet(dis, 0);
    // electrical terminal box (separate part for the e-waste stream)
    const tbox = r.mesh(new THREE.BoxGeometry(0.12, 0.06, 0.11), M.blackPlastic, root, [BENCH[0] + 0.36 - 1.98 * PS, BENCH[1] + (AXIS_Y + 0.3) * PS, 0]);
    send(dis.cover, 'metal', 0);
    send(dis.casing, 'metal', 0.35);
    send(dis.impeller, 'copper', 0.7);
    send(dis.seal, 'rubber', 1.05);
    send(dis.coupling, 'rubber', 1.4);
    send(dis.guard, 'plastic', 1.75);
    send(tbox, 'ewaste', 2.1);
    send(dis.shaft, 'metal', 2.45);
    send(dis.bearings[0], 'reuse', 2.8);
    send(dis.bearings[1], 'reuse', 3.0);
    send(dis.motor, 'reuse', 3.3);
    send(dis.frame, 'metal', 3.6);
    const start = route.map((p) => ({ pos: p.obj.position.clone(), quat: p.obj.quaternion.clone() }));
    const tech1 = buildPerson(r, 'coverall', { helmet: false, seed: 55 });
    tech1.root.position.set(30.2, 0, -0.95);
    const tech2 = buildPerson(r, 'hivis', { helmet: true, seed: 57 });
    tech2.root.position.set(31.8, 0, 0.9);
    root.add(tech1.root, tech2.root);

    /* 3 · recycling plant */
    const plantFloor = r.m(new THREE.MeshStandardMaterial({ map: floorTex(r, '#6f747a', { tiles: 4, rx: 4, seed: 31 }), roughness: 0.85 }));
    const plant = room(r, 16, 10, 7, plantFloor, r.m(new THREE.MeshStandardMaterial({ color: '#2b2f35', roughness: 0.9 })));
    plant.position.set(61, 0, 0);
    root.add(plant);
    const conv = conveyor(r, M, 5.2, 0.9, 0.7);
    conv.g.position.set(57.3, 0.55, 0);
    conv.g.rotation.z = 0.24;
    root.add(conv.g);
    const scrapGeo = [new THREE.BoxGeometry(0.16, 0.08, 0.12), new THREE.TetrahedronGeometry(0.1), new THREE.CylinderGeometry(0.05, 0.05, 0.2, 8)];
    scrapGeo.forEach((g) => r.g(g));
    const scrapMats = [M.iron, M.steel, M.darkSteel, rust];
    const scrap: THREE.Mesh[] = [];
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(scrapGeo[i % 3], scrapMats[i % 4]);
      m.castShadow = true;
      root.add(m);
      scrap.push(m);
    }
    const sh = shredder(r, M);
    sh.g.position.set(60.8, 0, 0);
    root.add(sh.g);
    const chipBin = bin(r, 'SHRED', '#475569');
    chipBin.position.set(60.8, 0, 1.4);
    root.add(chipBin);
    const chips = sparks(r, 80, M.steel, root, 0.025, 1.2);
    const fu = furnace(r, M);
    fu.g.position.set(63.2, 0, -1.6);
    root.add(fu.g);
    const pour = r.mesh(new THREE.CylinderGeometry(0.03, 0.02, 1, 10), M.molten, root);
    pour.castShadow = false;
    const pourSparks = sparks(r, 50, M.molten, root, 0.01, 2);
    // ingot moulds on a casting line
    r.mesh(new THREE.BoxGeometry(3.4, 0.6, 0.6), M.machineDark, root, [64.6, 0.3, 0.7]);
    const ingots = Array.from({ length: INGOTS }, (_, i) => {
      const mat = r.m(new THREE.MeshStandardMaterial({ color: '#b8bfc7', metalness: 0.9, roughness: 0.35, emissive: new THREE.Color('#ff6a00'), emissiveIntensity: 0, toneMapped: false }));
      const m = r.mesh(new THREE.BoxGeometry(0.42, 0.12, 0.22), mat, root, [63.2 + i * 0.55, 0.66, 0.7]);
      m.visible = false;
      return { m, mat };
    });
    const worker = buildPerson(r, 'hivis', { helmet: true, seed: 61 });
    worker.root.position.set(62.4, 0, 1.4);
    root.add(worker.root);

    /* 4 · rebirth: ingots in the dark, particles flowing into a new concept pump */
    const stack: THREE.Mesh[] = [];
    const ingotMat = r.m(new THREE.MeshStandardMaterial({ color: '#c9d1da', metalness: 1, roughness: 0.25, emissive: new THREE.Color('#38bdf8'), emissiveIntensity: 0, toneMapped: false }));
    for (let i = 0; i < 5; i++) stack.push(r.mesh(new THREE.BoxGeometry(0.42, 0.12, 0.22), ingotMat, root, [90 + (i % 3 - 1) * 0.45, 0.06 + Math.floor(i / 3) * 0.12, (i % 2) * 0.25 - 0.12]));
    const pad = r.mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.02, 64), r.m(new THREE.MeshStandardMaterial({ color: '#08111d', roughness: 0.4, metalness: 0.6 })), root, [90, -0.01, 0]);
    pad.receiveShadow = true;
    const padRing = r.mesh(new THREE.TorusGeometry(1.4, 0.01, 6, 128), M.holo, root, [90, 0.005, 0], [Math.PI / 2, 0, 0]);
    void padRing;
    const concept = buildPumpSet(r, M);
    concept.root.position.x = 0.75;
    const holder = new THREE.Group();
    holder.add(concept.root);
    holder.updateMatrixWorld(true);
    const eg = edgesOf(r, holder, 30);
    const wireMat = r.m(new THREE.LineBasicMaterial({ color: '#5fe3ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    const wire = new THREE.LineSegments(eg, wireMat);
    const HSC = 0.42;
    wire.scale.setScalar(HSC);
    wire.position.set(90, 0.55, 0);
    root.add(wire);
    // particles: start at the ingots, end on points of the wireframe
    const pos = eg.attributes.position;
    const targets = Array.from({ length: PARTICLES }, (_, i) => {
      const k = Math.floor(rand(i * 1.37) * pos.count);
      return new THREE.Vector3(pos.getX(k), pos.getY(k), pos.getZ(k)).multiplyScalar(HSC).add(wire.position);
    });
    const starts = Array.from({ length: PARTICLES }, (_, i) => new THREE.Vector3(90 + (rand(i * 3.1) - 0.5) * 1.2, 0.15 + rand(i * 5.3) * 0.1, (rand(i * 7.9) - 0.5) * 0.4));
    const pMat = r.m(new THREE.MeshBasicMaterial({ color: '#7fe9ff', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    const parts = new THREE.InstancedMesh(r.g(new THREE.SphereGeometry(0.012, 6, 4)), pMat, PARTICLES);
    parts.frustumCulled = false;
    root.add(parts);
    return { root, M, old, hs, lockTag, crew, dis, route, start, tech1, tech2, scrap, sh, chips, fu, pour, pourSparks, ingots, worker, ingotMat, wireMat, wire, parts, targets, starts, conv };
  });
  useReady();

  const m4 = new THREE.Matrix4();
  const qn = new THREE.Quaternion();
  const sc = new THREE.Vector3();
  const v = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const e = new THREE.Euler();

  useStageFrame((t, dt) => {
    /* 1 · lift the worn pump out and set it on a pallet */
    const lift = seg(t, 0.8, 2.2);
    const move = seg(t, 2.2, 3.4);
    const down = seg(t, 3.0, 3.8);
    const hx = lerp(0.36, 2.3, move);
    const y = 0.2 + 1.1 * lift - (0.2 + 1.1 - 0.15) * down;
    s.old.root.position.set(hx, Math.max(0.15, y), lerp(0, 0.6, move));
    s.hs.set(hx, 3.55 - 0.24 - (Math.max(0.15, y) + 0.7));
    s.lockTag.visible = t < 0.9;
    (s.M.redGlow as THREE.MeshStandardMaterial).emissiveIntensity = 1.5;
    drivePerson(s.crew, t, [{ t: 0, p: [1.4, 1.3] }, { t: 2.2, p: [1.4, 1.3] }, { t: 3.4, p: [2.4, 1.6] }], Math.PI + 0.4, { armR: [1.3, 0.3, 0.3], armL: [1.2, 0.3, 0.3] });

    /* 2 · disassembly: parts separate, then each flies on an arc to its material bin or the reuse pallet */
    const sep = seg(t, 4.3, 6.4);
    s.route.forEach((p, i) => {
      const st = s.start[i];
      const u = smooth(clamp01((t - 7.4 - p.delay * 0.9) / 0.85));
      // separation: lift and push the part away from the bench centre
      v.copy(st.pos);
      v.y += 0.12 * sep + (i % 3) * 0.05 * sep;
      v.x += (st.pos.x - 30.2) * 0.35 * sep;
      v.z += ((i % 2) - 0.5) * 0.25 * sep;
      v2.set(...p.to);
      const out = v.clone().lerp(v2, u);
      out.y += Math.sin(u * Math.PI) * 0.8;
      p.obj.position.copy(out);
      e.set(p.spin * u, p.spin * 0.6 * u, 0);
      p.obj.quaternion.copy(st.quat).multiply(qn.setFromEuler(e));
      // parts settle into the bins (smaller so they fit)
      const shrink = p.to[2] > 1 ? 1 - 0.35 * u : 1;
      p.obj.scale.setScalar(PS * shrink);
    });
    s.dis.root.visible = true;
    drivePerson(s.tech1, t, [{ t: 0, p: [30.2, -0.95] }], 0, { armR: [1.15 + Math.sin(t * 6) * 0.12, 0.2, 0.6], armL: [1.0, 0.25, 0.7], lean: 0.3 });
    drivePerson(s.tech2, t, [{ t: 0, p: [31.8, 0.9] }, { t: 8, p: [31.8, 0.9] }, { t: 10, p: [33.0, 0.9] }], Math.PI, { armR: [0.7, 0.2, 0.9], armL: [0.6, 0.2, 0.9] });

    /* 3 · recycling plant: scrap rides up into the shredder, chips fall out, metal melts and is cast */
    s.conv.tex.offset.x = -t * 0.5;
    s.scrap.forEach((m, i) => {
      const u = ((t * 0.18 + i / s.scrap.length) % 1);
      const d = -2.5 + u * 5.0;
      m.position.set(57.3 + d * Math.cos(0.24), 0.55 + 0.72 + d * Math.sin(0.24) + 0.06, (rand(i) - 0.5) * 0.5);
      m.rotation.set(i, i * 2, 0);
      m.visible = u < 0.97;
    });
    for (const [k, ro] of s.sh.rotors.entries()) ro.rotation.x += dt * (k ? -3 : 3);
    s.chips.update(t, t > 11 && t < 17.6 ? 1 : 0, v.set(60.8, 0.95, 1.1), dir.set(0, -1, 0.4), 0.8, 1.2, 5);
    // furnace pours into the ingot moulds one after another
    const pourT = seg(t, 14.2, 17.0);
    const which = Math.min(INGOTS - 1, Math.floor(pourT * INGOTS));
    const pouring = t > 14.2 && t < 17.0;
    s.pour.visible = pouring;
    const px = 63.2 + which * 0.55;
    s.pour.position.set(px, 1.25, 0.7);
    s.pour.scale.set(1, 1.15, 1);
    s.pourSparks.update(t, pouring ? 1 : 0, v.set(px, 0.72, 0.7), dir.set(0, 1, 0), 2.2, 1.4, 6);
    s.ingots.forEach((g, i) => {
      const born = 14.2 + (i / INGOTS) * 2.8;
      g.m.visible = t > born;
      g.mat.emissiveIntensity = t > born ? 4 * (1 - seg(t, born + 0.3, born + 4)) : 0;
    });
    (s.fu.melt.material as THREE.MeshStandardMaterial).emissiveIntensity = 4 + Math.sin(t * 7) * 0.6;
    drivePerson(s.worker, t, [{ t: 0, p: [62.4, 1.4] }], Math.PI - 0.5, { armR: [0.6, 0.2, 0.8], armL: [0.5, 0.2, 0.8], head: -0.4 });

    /* 4 · rebirth */
    s.ingotMat.emissiveIntensity = 1.6 * win(t, 17.6, 18.4, 20.5, 21.5);
    const flowK = seg(t, 18.2, 20.8);
    for (let i = 0; i < s.targets.length; i++) {
      const d = rand(i * 2.3) * 0.5;
      const u = smooth(clamp01((t - 18.2 - d * 2) / 2.2));
      v.copy(s.starts[i]).lerp(s.targets[i], u);
      v.y += Math.sin(u * Math.PI) * 0.35;
      v.x += Math.sin(u * Math.PI * 2 + i) * 0.08 * (1 - u);
      const sz = u <= 0 ? 0.0001 : 1 - 0.4 * u;
      m4.compose(v, qn.identity(), sc.setScalar(sz * (1 - 0.8 * seg(t, 21, 22))));
      s.parts.setMatrixAt(i, m4);
    }
    s.parts.instanceMatrix.needsUpdate = true;
    s.parts.visible = t > 18;
    s.wireMat.opacity = 0.9 * seg(t, 19.8, 21.2);
    s.wire.rotation.y = (t - 18) * 0.25 * flowK;
  });

  const lab = useStageValue((t) => ({ old: t > 0.6 && t < 3.6, sort: t > 7.6 && t < 11.5, reuse: t > 10.2 && t < 11.5, shred: t > 12 && t < 14.4, melt: t > 14.6 && t < 17.5, reborn: t > 20.2 }));

  return (
    <>
      <fog attach="fog" args={[RECYCLE.bg, 10, 34]} />
      <ambientLight intensity={0.18} />
      <hemisphereLight args={['#dbeafe', '#30353c', 0.45]} />
      <spotLight position={[1, 3.9, 1.8]} angle={0.8} penumbra={0.8} intensity={40} decay={1.5} color="#f8fbff" castShadow shadow-mapSize={[1024, 1024]} target-position={[0.8, 0.5, 0]} />
      <spotLight position={[30, 3.8, 2.2]} angle={0.8} penumbra={0.7} intensity={45} decay={1.5} color="#fff4e6" castShadow shadow-mapSize={[1024, 1024]} target-position={[30.5, 0.7, 0.6]} />
      <directionalLight position={[64, 9, 6]} intensity={1.4} color="#f1f5ff" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={6} shadow-camera-bottom={-6} target-position={[61, 0, 0]} />
      <pointLight position={[63.2, 1.8, -1.0]} intensity={12} distance={6} color="#ff7a1a" />
      <pointLight position={[64.6, 1.2, 1.3]} intensity={6} distance={4} color="#ff8a2a" />
      <spotLight position={[90, 5, 2]} angle={0.5} penumbra={1} intensity={18} decay={1.6} color="#a5d8ff" target-position={[90, 0.4, 0]} />
      <pointLight position={[90, 1.2, 0]} intensity={3} distance={4} color="#38bdf8" />
      <primitive object={s.root} />
      <Reflections intensity={0.7} />
      <Callout at={[0.5, 1.6, 0.2]} title="End of service life" sub="25 years · isolated & locked out" show={lab.old} />
      <Callout at={[28.0, 1.0, 1.75]} title="Metal" sub="cast iron & steel → smelter" show={lab.sort} side="left" />
      <Callout at={[29.1, 1.1, 1.75]} title="Copper alloy" sub="bronze impeller" show={lab.sort} />
      <Callout at={[31.3, 1.0, 1.75]} title="Rubber & seals" show={lab.sort} />
      <Callout at={[REUSE[0], 1.15, REUSE[2]]} title="Recovered for reuse" sub="motor & bearings → refurbished" show={lab.reuse} tone="ok" />
      <Callout at={[60.8, 2.3, 0]} title="Shredder" sub="scrap → 50 mm chips" show={lab.shred} />
      <Callout at={[64.0, 1.1, 0.7]} title="New ingots" sub="96 % of the pump's mass recycled" show={lab.melt} tone="ok" />
      <Callout at={[90.4, 1.55, 0]} title="A new cycle begins" sub="recycled material → next concept" show={lab.reborn} />
    </>
  );
}
