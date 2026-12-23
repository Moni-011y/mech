import { MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { buildPerson, buildPumpSet, drawSketch, edgesOf, materials, monitor, Screen, uiFrame } from '../assets';
import { seg, useReady, useRes, useStageFrame, useStageValue, win, type V3 } from '../core';
import { IDEA } from '../defs';
import { workbench } from '../props';
import { Callout, drivePerson, Dust, Reflections } from './common';

/* Stage 1 · Idea & concept. A dark design studio: an engineer walks in, sketches the pump on a drafting desk,
   the sketch lifts off the paper into a holographic wireframe above the projection table, then becomes a
   preliminary solid model surrounded by the requirements it must meet. */

const HOLO: V3 = [0.8, 1.02, 0];
const HS = 0.3; // hologram scale
const PAPER: V3 = [-1.6, 0.815, -0.56];

const SPECS: { title: string; lines: string[]; p: V3; ry: number }[] = [
  { title: 'CUSTOMER NEEDS', lines: ['Water supply for', 'small utilities', 'Low running cost'], p: [0.0, 1.62, -0.45], ry: 0.55 },
  { title: 'PERFORMANCE', lines: ['Flow  Q = 40 m³/h', 'Head  H = 32 m', 'Speed 2 950 rpm'], p: [1.65, 1.62, -0.4], ry: -0.55 },
  { title: 'EFFICIENCY', lines: ['η ≥ 78 %', 'IE3 motor 15 kW', 'Energy label A'], p: [1.75, 1.05, 0.55], ry: -1.2 },
  { title: 'TARGETS', lines: ['Unit cost < €1 200', 'Service life 15 y', 'Recyclable > 90 %'], p: [-0.15, 1.05, 0.6], ry: 1.2 },
];

export default function IdeaStage() {
  const s = useRes((r, q) => {
    const M = materials(r, q);
    const root = new THREE.Group();

    /* studio shell: back wall with light slots, side wall, ceiling light strips */
    const wallMat = r.m(new THREE.MeshStandardMaterial({ color: '#0d141f', roughness: 0.75, metalness: 0.2 }));
    r.mesh(new THREE.PlaneGeometry(14, 5), wallMat, root, [0, 2.5, -3.2]).castShadow = false;
    r.mesh(new THREE.PlaneGeometry(10, 5), wallMat, root, [-5, 2.5, 1.8], [0, Math.PI / 2, 0]).castShadow = false;
    const slot = r.m(new THREE.MeshStandardMaterial({ color: '#7cc8ff', emissive: new THREE.Color('#3aa0ff'), emissiveIntensity: 0, toneMapped: false }));
    const slots: THREE.Mesh[] = [];
    for (let i = 0; i < 7; i++) slots.push(r.mesh(new THREE.BoxGeometry(0.04, 2.6, 0.02), slot, root, [-4 + i * 1.3, 1.9, -3.18]));
    const strip = r.m(new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: new THREE.Color('#fff3e2'), emissiveIntensity: 0, toneMapped: false }));
    for (const x of [-2.2, 0.6]) r.mesh(new THREE.BoxGeometry(2.4, 0.04, 0.12), strip, root, [x, 3.3, 0]).castShadow = false;

    /* engineering pin board on the back wall with concept references */
    const board = new Screen(r, 512, 256);
    board.draw('b', (g, w, h) => {
      g.fillStyle = '#1b2430';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) {
        g.save();
        g.translate(30 + i * 80, 40 + (i % 2) * 22);
        g.rotate((i % 3) * 0.04 - 0.04);
        drawSketch(g, 70, 90, 0.4 + (i % 3) * 0.25);
        g.restore();
      }
      g.fillStyle = '#cbd5e1';
      g.font = 'bold 20px Arial';
      g.fillText('PROJECT P-40 · WATER PUMP CONCEPT', 24, 225);
    });
    r.mesh(new THREE.PlaneGeometry(2.4, 1.2), r.m(new THREE.MeshStandardMaterial({ map: board.tex, roughness: 0.8 })), root, [-2.4, 1.8, -3.15]).castShadow = false;

    /* drafting desk with tilted paper and a desk lamp */
    const desk = workbench(r, M, 1.5, 0.85, 0.76);
    desk.position.set(-1.6, 0, -0.62);
    root.add(desk);
    const sketch = new Screen(r, 512, 320);
    const paper = r.mesh(new THREE.PlaneGeometry(0.62, 0.39), r.m(new THREE.MeshStandardMaterial({ map: sketch.tex, roughness: 0.9 })), root, PAPER, [-Math.PI / 2 + 0.22, 0, 0]);
    paper.castShadow = false;
    const pencil = r.mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.16, 6), M.yellow, root, [-1.5, 0.84, -0.5], [0.9, 0, 0.6]);
    const lampArm = r.mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.55, 8), M.darkSteel, root, [-2.15, 1.02, -0.85], [0, 0, -0.4]);
    void lampArm;
    r.mesh(new THREE.ConeGeometry(0.08, 0.12, 20, 1, true), M.darkSteel, root, [-2.0, 1.28, -0.75], [0, 0, 2.6]);

    /* side desk with monitors on the left (concept references) */
    const desk2 = workbench(r, M, 1.6, 0.7, 0.76);
    desk2.position.set(-3.6, 0, -1.9);
    desk2.rotation.y = 0.5;
    root.add(desk2);
    const ref = new Screen(r, 320, 200);
    ref.draw('r', (g, w, h) => {
      uiFrame(g, w, h, 'Market study · pump segment');
      g.fillStyle = '#38bdf8';
      for (let i = 0; i < 8; i++) g.fillRect(24 + i * 34, h - 30 - (i * 13 + 20), 22, i * 13 + 20);
      g.fillStyle = '#cfe8ff';
      g.font = '13px Arial';
      g.fillText('Demand 2020 → 2027', 24, 52);
    });
    const mon = monitor(r, M, ref, 0.62, 0.38);
    mon.position.set(-3.55, 1.22, -2.05);
    mon.rotation.y = 0.5;
    root.add(mon);

    /* hologram projection table */
    const table = new THREE.Group();
    table.position.set(HOLO[0], 0, HOLO[2]);
    r.mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.08, 64), M.machineDark, table, [0, 0.04, 0]);
    r.mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.78, 48), M.machineDark, table, [0, 0.47, 0]);
    r.mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.06, 64), M.alu, table, [0, 0.89, 0]);
    const glassTop = r.mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.012, 64), r.m(new THREE.MeshStandardMaterial({ color: '#0b2234', emissive: new THREE.Color('#0e7fc4'), emissiveIntensity: 0.0, roughness: 0.1, metalness: 0.4, toneMapped: false })), table, [0, 0.925, 0]);
    const ring = r.mesh(new THREE.TorusGeometry(0.61, 0.012, 8, 96), M.holo, table, [0, 0.93, 0], [Math.PI / 2, 0, 0]);
    root.add(table);

    /* hologram: wireframe, scan ring, and the clay "preliminary model" */
    const set = buildPumpSet(r, M);
    set.drops.visible = false;
    set.root.position.x = 0.75; // centre the 3.4 m set on its own origin
    const holder = new THREE.Group();
    holder.add(set.root);
    holder.updateMatrixWorld(true);
    const wireGeo = edgesOf(r, holder, 30);
    const wireMat = r.m(new THREE.LineBasicMaterial({ color: '#5fe3ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    const wire = new THREE.LineSegments(wireGeo, wireMat);
    const holo = new THREE.Group();
    holo.add(wire);
    // preliminary model: same geometry in matte clay, revealed bottom-up by a clip plane
    const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
    const clay = r.m(new THREE.MeshStandardMaterial({ color: '#b8c2cc', roughness: 0.62, metalness: 0.05, clippingPlanes: [clip], side: THREE.DoubleSide }));
    holder.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.material = clay;
        o.castShadow = true;
      }
    });
    holo.add(holder);
    holo.scale.setScalar(HS);
    holo.position.set(...HOLO);
    holo.position.y += 0.08; // base plate a little above the glass
    root.add(holo);
    const scan = r.mesh(new THREE.TorusGeometry(0.55, 0.006, 6, 96), M.holo, root, [HOLO[0], HOLO[1], HOLO[2]], [Math.PI / 2, 0, 0]);
    const beamMat = r.m(new THREE.MeshBasicMaterial({ color: '#1ea7ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    const beam = r.mesh(new THREE.CylinderGeometry(0.58, 0.6, 0.9, 48, 1, true), beamMat, root, [HOLO[0], 1.38, HOLO[2]]);
    beam.castShadow = false;

    /* floating specification panels */
    const panels = SPECS.map((sp) => {
      const scr = new Screen(r, 320, 180);
      scr.draw('s', (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.fillStyle = 'rgba(8,40,70,0.55)';
        g.fillRect(0, 0, w, h);
        g.strokeStyle = '#5fe3ff';
        g.lineWidth = 3;
        g.strokeRect(2, 2, w - 4, h - 4);
        g.fillStyle = '#5fe3ff';
        g.fillRect(0, 0, w, 36);
        g.fillStyle = '#031421';
        g.font = 'bold 20px "Segoe UI", Arial';
        g.fillText(sp.title, 14, 25);
        g.fillStyle = '#d9f6ff';
        g.font = '22px "Segoe UI", Arial';
        sp.lines.forEach((l, i) => g.fillText(l, 14, 72 + i * 36));
      });
      const m = r.m(new THREE.MeshBasicMaterial({ map: scr.tex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      const mesh = r.mesh(new THREE.PlaneGeometry(0.5, 0.28), m, root, sp.p, [0, sp.ry, 0]);
      mesh.castShadow = false;
      return { mesh, m, base: sp.p[1] };
    });

    /* the engineer */
    const eng = buildPerson(r, 'lab', { seed: 3, skin: '#c99a78', hair: '#2a1d14' });
    eng.root.position.set(-4.2, 0, 1.6);
    root.add(eng.root);

    return { root, M, slots, strip, sketch, pencil, glassTop, ring, wire, wireMat, holo, clip, clay, scan, beamMat, panels, eng, set };
  });
  useReady();

  useStageFrame((t) => {
    // lights come up as the engineer enters
    const up = seg(t, 0.6, 2.8);
    (s.strip as THREE.MeshStandardMaterial).emissiveIntensity = 2.5 * up;
    (s.slots[0].material as THREE.MeshStandardMaterial).emissiveIntensity = 1.4 * seg(t, 1.2, 3.2);

    // engineer: walk in to the drafting desk, sketch, then step to the projection table and present
    drivePerson(
      s.eng,
      t,
      [
        { t: 0.4, p: [-4.2, 1.6] },
        { t: 4.3, p: [-1.62, 0.12] },
        { t: 9.3, p: [-1.62, 0.12] },
        { t: 11.0, p: [0.0, -0.72] },
      ],
      t < 9.5 ? Math.PI : Math.PI / 4,
      t > 4.4 && t < 9.2
        ? { armR: [0.95 + Math.sin(t * 9) * 0.05, 0.12, 0.85 + Math.sin(t * 7) * 0.12], armL: [0.6, 0.2, 0.7], lean: 0.32, head: 0 }
        : t > 11 && t < 15
          ? { armR: [1.25 * seg(t, 11, 12), 0.35, 0.3], armL: [1.1 * seg(t, 11.2, 12.2), 0.35, 0.35], lean: 0, head: 0 }
          : { armR: [0, 0.08, 0.15], armL: [0, 0.08, 0.15], lean: 0, head: 0 },
    );

    // sketch draws itself while the engineer works
    const k = seg(t, 4.9, 8.9);
    s.sketch.draw(`k${Math.floor(k * 8)}`, (g, w, h) => drawSketch(g, w, h, k));
    s.pencil.position.set(-1.62 + Math.sin(t * 6) * 0.08 * (t > 4.9 && t < 8.9 ? 1 : 0), 0.84, -0.52 + Math.cos(t * 4) * 0.04);

    // projector wakes up
    const on = seg(t, 8.6, 9.8);
    (s.glassTop.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.6 * on;
    (s.ring.material as THREE.MeshBasicMaterial).opacity = 0.9 * on;
    s.beamMat.opacity = 0.035 * on * (1 - 0.6 * seg(t, 14, 16));

    // 2D sketch lifts off the paper and inflates into the 3D wireframe above the table
    const lift = seg(t, 9.4, 12.4);
    const flat = 1 - seg(t, 10.4, 12.6);
    s.holo.position.set(
      THREE.MathUtils.lerp(-1.6, 0.8, lift),
      THREE.MathUtils.lerp(0.84, 1.02, lift) + Math.sin(lift * Math.PI) * 0.45,
      THREE.MathUtils.lerp(-0.56, 0, lift),
    );
    s.holo.scale.set(HS * (0.55 + 0.45 * lift), HS * Math.max(0.02, 1 - flat), HS * (0.55 + 0.45 * lift));
    s.holo.rotation.y = (t - 9) * 0.22;
    s.wireMat.opacity = seg(t, 9.3, 9.9) * (1 - 0.75 * seg(t, 14.2, 16));

    // preliminary model fills in bottom-up (in model space: y from 0 to 1.5)
    const fill = seg(t, 12.6, 15.6);
    s.clip.normal.set(0, -1, 0);
    // plane works in world space: convert the model-space fill height to world
    const worldY = s.holo.position.y + (fill * 1.55 - 0.02) * s.holo.scale.y;
    s.clip.constant = fill <= 0 ? -100 : worldY;
    s.scan.visible = fill > 0 && fill < 1;
    s.scan.position.set(s.holo.position.x, worldY, s.holo.position.z);

    // spec panels slide in one by one and hover
    s.panels.forEach((p, i) => {
      const a = win(t, 12.9 + i * 0.5, 13.6 + i * 0.5, 30, 31);
      p.m.opacity = 0.95 * a;
      p.mesh.position.y = p.base + (1 - a) * -0.15 + Math.sin(t * 1.3 + i) * 0.012;
      p.mesh.visible = a > 0.01;
    });
  });

  const labels = useStageValue((t) => ({ sk: t > 6 && t < 9.2, wf: t > 10.6 && t < 12.8, pm: t > 15.6 }));

  return (
    <>
      <fog attach="fog" args={[IDEA.bg, 6, 16]} />
      <ambientLight intensity={0.06} />
      <spotLight position={[-1.6, 3.2, 0.4]} angle={0.42} penumbra={0.8} intensity={30} decay={1.7} color="#ffe2b8" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} target-position={[-1.6, 0.8, -0.6]} />
      <spotLight position={[0.8, 3.4, 1.2]} angle={0.5} penumbra={0.9} intensity={26} decay={1.6} color="#cfe6ff" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} target-position={[0.8, 0.9, 0]} />
      <pointLight position={[0.8, 1.3, 0]} intensity={2.2} distance={3} color="#3ccfff" />
      <directionalLight position={[-4, 3, 4]} intensity={0.25} color="#7fb3ff" />
      <primitive object={s.root} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[16, 12]} />
        <MeshReflectorMaterial resolution={512} blur={[300, 80]} mixBlur={1} mixStrength={6} roughness={0.85} depthScale={0.4} minDepthThreshold={0.4} maxDepthThreshold={1.2} color="#0a0f17" metalness={0.5} mirror={0.4} />
      </mesh>
      <Dust at={[0.8, 1.6, 0]} scale={[2.6, 2.2, 2.6]} count={70} />
      <Reflections intensity={0.55} />
      <Callout at={[-1.95, 0.95, -0.5]} title="Hand sketch" sub="requirements → first layout" show={labels.sk} side="left" />
      <Callout at={[0.5, 1.75, 0.1]} title="2D sketch → 3D concept" sub="holographic wireframe" show={labels.wf} />
      <Callout at={[1.25, 1.45, 0.15]} title="Preliminary 3D model" sub="concept P-40 · rev 0" show={labels.pm} />
    </>
  );
}
