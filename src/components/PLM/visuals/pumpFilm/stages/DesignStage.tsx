import { useMemo } from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { AXIS_Y, VOL } from '../../pumpModel';
import { buildPumpSet, explodePumpSet, materials } from '../assets';
import { seg, useReady, useRes, useStageFrame, useStageValue, type V3 } from '../core';
import { DESIGN } from '../defs';
import { Callout, Reflections } from './common';

/* Stage 2 · Product design. A CAD workspace: the pump set is built component by component, exploded and turned
   through 360°, cut open to show its internals, then dimensioned and released. */

const OFF = 0.8; // centres the set (x from about -2.5 to 1.0) on the origin

/** arrival windows of each component group (s) */
const ARRIVE = {
  base: [0.6, 1.6],
  frame: [1.2, 2.2],
  bearings: [1.9, 2.8],
  shaft: [2.5, 3.5],
  seal: [3.2, 4.0],
  impeller: [3.9, 4.9],
  casing: [4.7, 5.7],
  cover: [5.4, 6.3],
  coupling: [6.0, 6.8],
  motor: [6.5, 7.6],
  guard: [7.3, 8.1],
} satisfies Record<string, [number, number]>;

const PARTS: { k: keyof typeof ARRIVE; name: string; mat: string; at: (e: number) => V3 }[] = [
  { k: 'frame', name: 'Bearing frame', mat: 'EN-GJL-250 cast iron', at: () => [-0.45 + OFF, AXIS_Y + 0.3, 0.2] },
  { k: 'bearings', name: 'Ball bearings 6309', mat: 'chrome steel', at: (e) => [-0.76 - 0.55 * e + OFF, AXIS_Y + 0.15, 0.1] },
  { k: 'shaft', name: 'Shaft Ø50 h6', mat: 'X20Cr13 stainless', at: (e) => [-1.0 - 0.3 * e + OFF, AXIS_Y + 0.07, 0.05] },
  { k: 'seal', name: 'Mechanical seal', mat: 'carbon / SiC / EPDM', at: (e) => [0.28 + 0.32 * e + OFF, AXIS_Y + 0.12, 0.05] },
  { k: 'impeller', name: 'Impeller Ø300, 6 vanes', mat: 'CuSn10 bronze', at: (e) => [VOL.X + 0.75 * e + OFF, AXIS_Y + 0.33, 0.05] },
  { k: 'casing', name: 'Volute casing', mat: 'EN-GJL-250, PN16', at: (e) => [0.47 + 1.2 * e + OFF, AXIS_Y + 0.66, -0.3] },
  { k: 'cover', name: 'Suction cover DN125', mat: 'EN-GJL-250', at: (e) => [0.85 + 1.75 * e + OFF, AXIS_Y + 0.22, 0.05] },
  { k: 'motor', name: 'Motor 15 kW IE3', mat: 'aluminium frame', at: (e) => [-1.95 - 0.9 * e + OFF, AXIS_Y + 0.42, 0.1] },
];

export default function DesignStage() {
  const s = useRes((r, q) => {
    const M = materials(r, q);
    const root = new THREE.Group();
    const set = buildPumpSet(r, M);
    set.drops.visible = false;
    const turn = new THREE.Group(); // turntable pivot at the origin
    set.root.position.x = OFF;
    turn.add(set.root);
    root.add(turn);

    // CAD grid floor: fine + major lines, fading with distance via fog
    const grid1 = new THREE.GridHelper(40, 160, '#1b3e6e', '#12294a');
    const grid2 = new THREE.GridHelper(40, 16, '#2f6bb5', '#2f6bb5');
    for (const gr of [grid1, grid2]) {
      (gr.material as THREE.Material).transparent = true;
      (gr.material as THREE.Material).opacity = gr === grid1 ? 0.5 : 0.65;
      r.m(gr.material as THREE.Material);
      r.g(gr.geometry);
      root.add(gr);
    }
    const floor = r.mesh(new THREE.PlaneGeometry(40, 40), r.m(new THREE.MeshStandardMaterial({ color: '#08142a', roughness: 0.9, metalness: 0.1 })), root, [0, -0.002, 0], [-Math.PI / 2, 0, 0]);
    floor.castShadow = false;
    // coordinate triad at the origin corner
    const triad = new THREE.AxesHelper(0.5);
    triad.position.set(-3.6, 0.01, 1.2);
    r.g(triad.geometry);
    r.m(triad.material as THREE.Material);
    root.add(triad);

    // dimension lines (cyan), built once and toggled
    const dimMat = r.m(new THREE.LineBasicMaterial({ color: '#5fe3ff', transparent: true, opacity: 0, toneMapped: false }));
    const pts: number[] = [];
    const L = (a: V3, b: V3) => pts.push(...a, ...b);
    const zf = 0.55;
    // overall length
    L([-2.45 + OFF, 0.02, zf], [-2.45 + OFF, 0.02, zf + 0.35]);
    L([1.0 + OFF, 0.02, zf], [1.0 + OFF, 0.02, zf + 0.35]);
    L([-2.45 + OFF, 0.02, zf + 0.3], [1.0 + OFF, 0.02, zf + 0.3]);
    // axis height
    L([1.15 + OFF, 0, 0.0], [1.4 + OFF, 0, 0.0]);
    L([1.15 + OFF, AXIS_Y, 0.0], [1.4 + OFF, AXIS_Y, 0.0]);
    L([1.35 + OFF, 0, 0.0], [1.35 + OFF, AXIS_Y, 0.0]);
    // impeller diameter (vertical, in the section plane)
    L([VOL.X + OFF + 0.02, AXIS_Y - 0.3, 0.02], [VOL.X + OFF + 0.02, AXIS_Y + 0.3, 0.02]);
    // discharge height
    L([VOL.X + OFF - 0.25, 1.39, -0.5], [VOL.X + OFF + 0.25, 1.39, -0.5]);
    const dg = r.g(new THREE.BufferGeometry());
    dg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const dims = new THREE.LineSegments(dg, dimMat);
    turn.add(dims);

    // release stamp ring under the pump
    const ringMat = r.m(new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0, toneMapped: false, side: THREE.DoubleSide }));
    const ring = r.mesh(new THREE.RingGeometry(2.3, 2.34, 128), ringMat, root, [0, 0.005, 0], [-Math.PI / 2, 0, 0]);
    ring.castShadow = false;
    return { root, set, turn, dimMat, ringMat };
  });
  useReady();

  const groups = useMemo(
    () => ({
      base: [s.set.base, s.set.baseExt] as THREE.Object3D[],
      frame: [s.set.frame],
      bearings: s.set.bearings,
      shaft: [s.set.shaft],
      seal: [s.set.seal],
      impeller: [s.set.impeller],
      casing: [s.set.casing],
      cover: [s.set.cover],
      coupling: [s.set.coupling],
      motor: [s.set.motor],
      guard: [s.set.guard],
    }),
    [s],
  );

  useStageFrame((t, dt) => {
    const set = s.set;
    // exploded view between 8.6 and 12.4, then back together for the section and release
    const e = seg(t, 8.7, 9.8) * (1 - seg(t, 11.6, 12.5));
    explodePumpSet(set, e);
    // arrivals: castings drop in from above, rotor parts slide in along the axis, the motor from the left
    const a = (k: keyof typeof ARRIVE) => seg(t, ARRIVE[k][0], ARRIVE[k][1]);
    for (const k of Object.keys(groups) as (keyof typeof ARRIVE)[]) {
      const u = a(k);
      for (const o of groups[k]) o.visible = u > 0.001;
    }
    set.base.position.y = -0.4 * (1 - a('base'));
    set.baseExt.position.y = 0.03 - 0.4 * (1 - a('base'));
    set.frame.position.y = AXIS_Y + 1.2 * (1 - a('frame'));
    set.bearings[0].position.x += -1.0 * (1 - a('bearings'));
    set.bearings[1].position.x += -1.4 * (1 - a('bearings'));
    set.shaft.position.x += -2.0 * (1 - a('shaft'));
    set.seal.position.x += 1.2 * (1 - a('seal'));
    set.impeller.position.x += 1.6 * (1 - a('impeller'));
    set.casing.position.y = AXIS_Y + 1.2 * (1 - a('casing'));
    set.cover.position.x += 1.8 * (1 - a('cover'));
    set.coupling.position.y = AXIS_Y + 0.8 * (1 - a('coupling'));
    set.motor.position.x += -1.8 * (1 - a('motor'));
    set.guard.position.y += 0.9 * (1 - a('guard'));

    // turntable during the exploded view
    s.turn.rotation.y = seg(t, 8.8, 12.3) * Math.PI * 2;

    // section cut reveals the inside (the paint material clips z > constant)
    const cut = seg(t, 12.5, 13.3) * (1 - seg(t, 19.0, 19.8));
    set.cut.constant = 0.01 + 1.4 * (1 - cut);
    // rotor turns slowly once the design is complete (and inside the section view)
    set.rotor.rotation.x += dt * (t > 12.5 ? 2.2 : 0);
    set.rotor.position.y = AXIS_Y;

    s.dimMat.opacity = 0.95 * seg(t, 14.0, 14.8);
    s.ringMat.opacity = 0.8 * seg(t, 16.4, 17.4);
  });

  const v = useStageValue((t) => {
    const shown: string[] = [];
    for (const p of PARTS) if (t > ARRIVE[p.k][0] + 0.2 && t < ARRIVE[p.k][1] + 1.1) shown.push(p.k);
    return { shown, ex: t > 9.6 && t < 11.7, dims: t > 14.4, rel: t > 16.6, sec: t > 13.2 && t < 16 };
  });

  return (
    <>
      <fog attach="fog" args={[DESIGN.bg, 9, 26]} />
      <ambientLight intensity={0.2} />
      <hemisphereLight args={['#cfe2ff', '#0b1730', 0.5]} />
      <directionalLight position={[4, 7, 5]} intensity={2.4} color="#fff6ea" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} shadow-bias={-0.0003} />
      <directionalLight position={[-5, 3, -4]} intensity={1.0} color="#8fb8ff" />
      <spotLight position={[0, 5, -4]} angle={0.6} penumbra={1} intensity={30} color="#4cc3ff" decay={1.6} />
      <primitive object={s.root} />
      <Reflections intensity={0.9} />
      {PARTS.map((p) => (
        <Callout key={p.k} at={p.at(0)} title={p.name} sub={p.mat} show={v.shown.includes(p.k)} side={p.k === 'motor' || p.k === 'bearings' || p.k === 'shaft' ? 'left' : 'right'} />
      ))}
      {v.ex && (
        <Html position={[0, 2.1, 0]} center style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded-full border border-cyan-300/40 bg-slate-950/70 px-3 py-1 font-mono text-[11px] font-bold tracking-wider text-cyan-200 backdrop-blur-sm">EXPLODED VIEW · 14 COMPONENTS · 360°</div>
        </Html>
      )}
      <Callout at={[VOL.X + OFF, AXIS_Y + 0.05, 0.1]} title="Section A–A" sub="impeller · seal · bearings · shaft" show={v.sec} />
      {v.dims && (
        <>
          <Html position={[-0.72 + OFF, 0.02, 0.85]} center style={{ pointerEvents: 'none' }}>
            <div className="plm-dim">1 725</div>
          </Html>
          <Html position={[1.5 + OFF, AXIS_Y / 2, 0]} center style={{ pointerEvents: 'none' }}>
            <div className="plm-dim">375</div>
          </Html>
          <Html position={[VOL.X + OFF + 0.05, AXIS_Y + 0.38, 0.05]} center style={{ pointerEvents: 'none' }}>
            <div className="plm-dim">Ø300</div>
          </Html>
          <Html position={[VOL.X + OFF, 1.5, -0.5]} center style={{ pointerEvents: 'none' }}>
            <div className="plm-dim">DN150 · PN16</div>
          </Html>
        </>
      )}
      {v.rel && (
        <Html position={[0, -0.05, 2.2]} center style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded-md border border-emerald-300/60 bg-emerald-950/75 px-3 py-1.5 text-center text-white backdrop-blur-sm">
            <div className="font-mono text-[10px] font-extrabold tracking-[0.16em] text-emerald-300">RELEASED</div>
            <div className="text-[12px] font-bold">P-40 pump assembly · Rev A</div>
          </div>
        </Html>
      )}
    </>
  );
}
