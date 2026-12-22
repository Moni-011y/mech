import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { buildPump, dropAt } from './pumpModel';

/* "Products around us": four small, realistic 3D products on slow turntables. Hovering (or tapping) a card brings
   its product to life: the car drives, the pump runs in cutaway, the phone separates into its layers, the CNC cuts.
   All models are generated locally from three.js geometry; no external assets. */

export type ProductKind = 'car' | 'pump' | 'phone' | 'cnc';

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};

interface Kit {
  root: THREE.Object3D;
  /** a = 0..1 eased hover amount, t = seconds, dt = frame step */
  update: (a: number, t: number, dt: number) => void;
  dispose: () => void;
}

/** collects geometries and materials so a model can free them */
function bag() {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  return {
    g: <T extends THREE.BufferGeometry>(x: T) => (geos.push(x), x),
    m: <T extends THREE.Material>(x: T) => (mats.push(x), x),
    dispose: () => (geos.forEach((x) => x.dispose()), mats.forEach((x) => x.dispose())),
  };
}
function add(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, p?: [number, number, number], shadow = true) {
  const o = new THREE.Mesh(geo, mat);
  o.castShadow = shadow;
  o.receiveShadow = true;
  if (p) o.position.set(...p);
  parent.add(o);
  return o;
}

/* ================================================================ automobile */

function buildCar(): Kit {
  const B = bag();
  const root = new THREE.Group();
  const paint = B.m(new THREE.MeshPhysicalMaterial({ color: '#b91c1c', metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 }));
  const glass = B.m(new THREE.MeshPhysicalMaterial({ color: '#0b1220', metalness: 0.2, roughness: 0.05, clearcoat: 1 }));
  const trim = B.m(new THREE.MeshStandardMaterial({ color: '#1a1d22', roughness: 0.6, metalness: 0.2 }));
  const tyre = B.m(new THREE.MeshStandardMaterial({ color: '#15171a', roughness: 0.9 }));
  const rim = B.m(new THREE.MeshStandardMaterial({ color: '#d5dbe2', metalness: 1, roughness: 0.22 }));
  const head = B.m(new THREE.MeshStandardMaterial({ color: '#f8fafc', emissive: new THREE.Color('#fff7e0'), emissiveIntensity: 0.4 }));
  const tail = B.m(new THREE.MeshStandardMaterial({ color: '#7f1d1d', emissive: new THREE.Color('#ef4444'), emissiveIntensity: 0.6 }));
  const road = B.m(new THREE.MeshStandardMaterial({ color: '#2b2f36', roughness: 0.85 }));
  const dash = B.m(new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.6 }));

  const car = new THREE.Group();
  // body: side profile with wheel arches, extruded with a rounded bevel
  const WR = 0.36;
  const s = new THREE.Shape();
  s.moveTo(2.18, 0.34);
  s.lineTo(1.78, 0.34);
  s.absarc(1.35, 0.34, 0.44, 0, Math.PI, false);
  s.lineTo(-0.92, 0.34);
  s.absarc(-1.35, 0.34, 0.44, 0, Math.PI, false);
  s.lineTo(-2.2, 0.34);
  s.lineTo(-2.26, 0.62);
  s.quadraticCurveTo(-2.24, 0.9, -1.95, 0.95);
  s.lineTo(-1.15, 0.98);
  s.lineTo(1.25, 0.98);
  s.quadraticCurveTo(2.05, 0.9, 2.2, 0.72);
  s.quadraticCurveTo(2.28, 0.5, 2.18, 0.34);
  const body = B.g(new THREE.ExtrudeGeometry(s, { depth: 1.46, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.18, bevelSegments: 5, curveSegments: 24 }));
  body.translate(0, 0, -0.73);
  add(car, body, paint);
  // cabin glass and roof
  const c = new THREE.Shape();
  c.moveTo(-1.18, 0.96);
  c.quadraticCurveTo(-0.85, 1.3, -0.5, 1.37);
  c.lineTo(0.62, 1.38);
  c.quadraticCurveTo(0.95, 1.3, 1.32, 0.96);
  const cabin = B.g(new THREE.ExtrudeGeometry(c, { depth: 1.2, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.1, bevelSegments: 3, curveSegments: 16 }));
  cabin.translate(0, 0, -0.6);
  add(car, cabin, glass);
  const r = new THREE.Shape();
  r.moveTo(-0.52, 1.35);
  r.lineTo(0.62, 1.36);
  r.lineTo(0.6, 1.42);
  r.lineTo(-0.5, 1.41);
  const roof = B.g(new THREE.ExtrudeGeometry(r, { depth: 1.24, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.05, bevelSegments: 2 }));
  roof.translate(0, 0, -0.62);
  add(car, roof, paint);
  for (const z of [-0.66, 0.66]) add(car, B.g(new THREE.BoxGeometry(0.08, 0.42, 0.04)), paint, [0.08, 1.16, z]);
  // lights, grille, bumpers
  for (const z of [-0.55, 0.55]) {
    add(car, B.g(new THREE.BoxGeometry(0.08, 0.1, 0.32)), head, [2.24, 0.68, z], false);
    add(car, B.g(new THREE.BoxGeometry(0.08, 0.09, 0.34)), tail, [-2.3, 0.72, z], false);
  }
  add(car, B.g(new THREE.BoxGeometry(0.06, 0.12, 0.6)), trim, [2.27, 0.5, 0]);
  add(car, B.g(new THREE.BoxGeometry(4.5, 0.1, 1.72)), trim, [0, 0.3, 0]);
  // wheels
  const wheels: THREE.Group[] = [];
  const tg = B.g(new THREE.TorusGeometry(WR - 0.1, 0.12, 16, 40));
  const rg = B.g(new THREE.CylinderGeometry(WR - 0.12, WR - 0.12, 0.14, 32));
  rg.rotateX(Math.PI / 2);
  const sg = B.g(new THREE.BoxGeometry(0.05, WR - 0.12, 0.05));
  for (const x of [1.35, -1.35])
    for (const z of [0.82, -0.82]) {
      const w = new THREE.Group();
      w.position.set(x, WR, z);
      add(w, tg, tyre);
      add(w, rg, trim);
      for (let i = 0; i < 5; i++) {
        const sp = add(w, sg, rim, [0, 0, Math.sign(z) * 0.08]);
        sp.rotation.z = (i / 5) * Math.PI * 2;
        sp.translateY((WR - 0.12) / 2);
      }
      add(w, B.g(new THREE.CylinderGeometry(0.07, 0.07, 0.17, 16)).rotateX(Math.PI / 2), rim);
      car.add(w);
      wheels.push(w);
    }
  car.scale.setScalar(0.42);
  root.add(car);
  // road with moving centre dashes
  const roadMesh = add(root, B.g(new THREE.BoxGeometry(6, 0.01, 1.2)), road, [0, 0.003, 0], false);
  roadMesh.castShadow = false;
  const dashes: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) dashes.push(add(root, B.g(new THREE.BoxGeometry(0.3, 0.012, 0.04)), dash, [i * 0.75 - 3, 0.006, 0.42], false));
  const roadGroup = [roadMesh, ...dashes];

  return {
    root,
    update(a, t, dt) {
      roadGroup.forEach((m) => (m.visible = a > 0.02));
      const speed = 2.4 * a;
      wheels.forEach((w) => (w.rotation.z -= (dt * speed) / (WR * 0.42)));
      dashes.forEach((d, i) => (d.position.x = ((((i * 0.75 - t * speed) % 6) + 9) % 6) - 3));
      car.position.y = 0.006 * Math.sin(t * 14) * a;
      head.emissiveIntensity = 0.4 + 2.6 * a;
    },
    dispose: B.dispose,
  };
}

/* ================================================================ water pump (same model as the lesson film) */

function buildPumpCard(): Kit {
  const p = buildPump();
  const root = new THREE.Group();
  p.root.scale.setScalar(0.56);
  p.root.position.set(0.08, 0, 0);
  root.add(p.root);
  let spin = 0;
  const v = new THREE.Vector3();
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const sc = new THREE.Vector3();
  return {
    root,
    update(a, t, dt) {
      p.cut.constant = 0.01 + 1.2 * (1 - ease(a * 1.4)) * 0.5;
      // the clip plane is in world space; the turntable rotates the model, so keep it facing the camera side
      spin += dt * 22 * a;
      p.rotor.rotation.x = spin;
      p.drops.visible = a > 0.3;
      if (p.drops.visible) {
        for (let k = 0; k < p.seed.length; k++) {
          dropAt((p.seed[k] + t * 0.42) % 1, k, v);
          m.compose(v, q, sc.setScalar(a));
          p.drops.setMatrixAt(k, m);
        }
        p.drops.instanceMatrix.needsUpdate = true;
      }
    },
    dispose: p.dispose,
  };
}

/* ================================================================ smartphone */

function screenTexture() {
  const W = 360;
  const H = 760;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d')!;
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#1e3a8a');
  bg.addColorStop(0.55, '#0e7490');
  bg.addColorStop(1, '#0f172a');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,0.92)';
  g.font = '600 92px "Segoe UI", Arial, sans-serif';
  g.textAlign = 'center';
  g.fillText('10:08', W / 2, 190);
  g.font = '500 24px "Segoe UI", Arial, sans-serif';
  g.fillStyle = 'rgba(255,255,255,0.75)';
  g.fillText('Tuesday 22 December', W / 2, 232);
  const cols = ['#f59e0b', '#22c55e', '#3b82f6', '#ef4444', '#a855f7', '#14b8a6', '#f97316', '#e11d48'];
  for (let i = 0; i < 8; i++) {
    const x = 50 + (i % 4) * 78;
    const y = 470 + Math.floor(i / 4) * 92;
    g.fillStyle = cols[i];
    g.beginPath();
    g.roundRect(x, y, 56, 56, 15);
    g.fill();
  }
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.beginPath();
  g.roundRect(28, 670, W - 56, 72, 28);
  g.fill();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildPhone(): Kit {
  const B = bag();
  const root = new THREE.Group();
  const W = 0.74;
  const H = 1.5;
  const R = 0.11;
  const frameMat = B.m(new THREE.MeshStandardMaterial({ color: '#c7ccd3', metalness: 1, roughness: 0.24 }));
  const backMat = B.m(new THREE.MeshPhysicalMaterial({ color: '#4a5a75', metalness: 0.6, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.1 }));
  const tex = screenTexture();
  const displayMat = B.m(new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.85, roughness: 0.4 }));
  const glassMat = B.m(new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 0, roughness: 0.02, transmission: 0.0, transparent: true, opacity: 0.18, clearcoat: 1 }));
  const pcb = B.m(new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.5, metalness: 0.2 }));
  const chip = B.m(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.4, metalness: 0.4 }));
  const gold = B.m(new THREE.MeshStandardMaterial({ color: '#d4a63a', metalness: 1, roughness: 0.3 }));
  const batt = B.m(new THREE.MeshStandardMaterial({ color: '#374151', roughness: 0.55, metalness: 0.3 }));
  const lens = B.m(new THREE.MeshPhysicalMaterial({ color: '#050608', metalness: 0.5, roughness: 0.05, clearcoat: 1 }));

  const phone = new THREE.Group();
  const layer = (z0: number) => {
    const g = new THREE.Group();
    g.userData.z0 = z0;
    g.position.z = z0;
    phone.add(g);
    return g;
  };
  const back = layer(-0.028);
  add(back, B.g(new RoundedBoxGeometry(W - 0.02, H - 0.02, 0.012, 4, R)), backMat);
  const island = B.g(new RoundedBoxGeometry(0.3, 0.3, 0.02, 3, 0.06));
  add(back, island, backMat, [-0.17, 0.5, -0.012]);
  const lensG = B.g(new THREE.CylinderGeometry(0.052, 0.052, 0.025, 32)).rotateX(Math.PI / 2);
  for (const [x, y] of [[-0.24, 0.57], [-0.1, 0.57], [-0.24, 0.43]] as const) {
    add(back, lensG, frameMat, [x, y, -0.02]);
    add(back, B.g(new THREE.CircleGeometry(0.038, 24)).rotateY(Math.PI), lens, [x, y, -0.033]);
  }
  const battery = layer(-0.012);
  add(battery, B.g(new RoundedBoxGeometry(0.56, 0.78, 0.014, 2, 0.03)), batt, [0, -0.25, 0]);
  const board = layer(0.0);
  add(board, B.g(new RoundedBoxGeometry(0.6, 0.42, 0.008, 2, 0.02)), pcb, [0, 0.45, 0]);
  add(board, B.g(new THREE.BoxGeometry(0.16, 0.16, 0.012)), chip, [0.1, 0.45, 0.008]);
  add(board, B.g(new THREE.BoxGeometry(0.1, 0.07, 0.01)), chip, [-0.12, 0.36, 0.008]);
  add(board, B.g(new THREE.BoxGeometry(0.06, 0.06, 0.012)), gold, [-0.12, 0.55, 0.008]);
  const frame = layer(0.0);
  const ring = new THREE.Shape();
  const rr = (sh: THREE.Shape | THREE.Path, w: number, h: number, r: number) => {
    sh.moveTo(-w / 2 + r, -h / 2);
    sh.lineTo(w / 2 - r, -h / 2);
    sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    sh.lineTo(w / 2, h / 2 - r);
    sh.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    sh.lineTo(-w / 2 + r, h / 2);
    sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    sh.lineTo(-w / 2, -h / 2 + r);
    sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  };
  rr(ring, W, H, R);
  const hole = new THREE.Path();
  rr(hole, W - 0.04, H - 0.04, R - 0.02);
  ring.holes.push(hole);
  const frameG = B.g(new THREE.ExtrudeGeometry(ring, { depth: 0.056, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3, curveSegments: 12 }));
  frameG.translate(0, 0, -0.028);
  add(frame, frameG, frameMat);
  for (const y of [0.32, 0.18]) add(frame, B.g(new RoundedBoxGeometry(0.014, 0.1, 0.02, 2, 0.006)), frameMat, [-W / 2 - 0.006, y, 0]);
  const display = layer(0.02);
  add(display, B.g(new RoundedBoxGeometry(W - 0.05, H - 0.05, 0.006, 3, R - 0.025)), displayMat);
  const glassL = layer(0.03);
  add(glassL, B.g(new RoundedBoxGeometry(W - 0.03, H - 0.03, 0.008, 3, R - 0.015)), glassMat, undefined, false);
  add(glassL, B.g(new THREE.CircleGeometry(0.022, 20)), lens, [0, H / 2 - 0.09, 0.0045]);

  phone.rotation.x = -0.18;
  phone.position.y = 0.95;
  phone.scale.setScalar(1.05);
  root.add(phone);
  const layers = [back, battery, board, frame, display, glassL];
  const spread = [-0.5, -0.3, -0.12, 0, 0.2, 0.4];
  return {
    root,
    update(a, t) {
      layers.forEach((l, i) => (l.position.z = (l.userData.z0 as number) + spread[i] * ease(a)));
      phone.position.y = 0.98 + 0.03 * Math.sin(t * 1.4);
      displayMat.emissiveIntensity = 0.85 + 0.35 * a;
    },
    dispose: () => (tex.dispose(), B.dispose()),
  };
}

/* ================================================================ CNC vertical machining centre */

function buildCnc(): Kit {
  const B = bag();
  const root = new THREE.Group();
  const castGrey = B.m(new THREE.MeshStandardMaterial({ color: '#4b5563', roughness: 0.6, metalness: 0.35 }));
  const white = B.m(new THREE.MeshPhysicalMaterial({ color: '#eef1f5', roughness: 0.35, metalness: 0.1, clearcoat: 0.5 }));
  const accent = B.m(new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.4, metalness: 0.2 }));
  const steel = B.m(new THREE.MeshStandardMaterial({ color: '#c9d1da', metalness: 1, roughness: 0.25 }));
  const dark = B.m(new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.5, metalness: 0.4 }));
  const alu = B.m(new THREE.MeshStandardMaterial({ color: '#dfe4ea', metalness: 1, roughness: 0.35 }));
  const screen = B.m(new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: new THREE.Color('#38bdf8'), emissiveIntensity: 0.8 }));
  const chipMat = B.m(new THREE.MeshStandardMaterial({ color: '#f1c27d', metalness: 1, roughness: 0.3, emissive: new THREE.Color('#ff9b3d'), emissiveIntensity: 0.6 }));

  const m = new THREE.Group();
  add(m, B.g(new RoundedBoxGeometry(2.3, 0.5, 1.5, 3, 0.05)), castGrey, [0, 0.25, 0]);
  add(m, B.g(new RoundedBoxGeometry(2.36, 0.12, 1.56, 3, 0.04)), accent, [0, 0.52, 0]);
  // saddle (Y) and table (X) with T-slots, vice and workpiece
  const saddle = new THREE.Group();
  saddle.position.y = 0.58;
  add(saddle, B.g(new THREE.BoxGeometry(1.2, 0.12, 0.9)), castGrey, [0, 0.06, 0]);
  const table = new THREE.Group();
  table.position.y = 0.12;
  add(table, B.g(new THREE.BoxGeometry(1.8, 0.1, 0.62)), steel, [0, 0.05, 0]);
  for (const z of [-0.18, 0, 0.18]) add(table, B.g(new THREE.BoxGeometry(1.8, 0.012, 0.04)), dark, [0, 0.1, z], false);
  add(table, B.g(new THREE.BoxGeometry(0.5, 0.12, 0.34)), dark, [0, 0.16, 0]);
  add(table, B.g(new THREE.BoxGeometry(0.06, 0.12, 0.34)), steel, [-0.2, 0.28, 0]);
  add(table, B.g(new THREE.BoxGeometry(0.06, 0.12, 0.34)), steel, [0.2, 0.28, 0]);
  add(table, B.g(new THREE.BoxGeometry(0.34, 0.14, 0.26)), alu, [0, 0.29, 0]);
  saddle.add(table);
  m.add(saddle);
  // column and spindle head (Z)
  add(m, B.g(new RoundedBoxGeometry(0.9, 2.1, 0.62, 3, 0.05)), white, [0, 1.55, -0.52]);
  add(m, B.g(new THREE.BoxGeometry(0.06, 1.8, 0.04)), steel, [-0.3, 1.5, -0.2]);
  add(m, B.g(new THREE.BoxGeometry(0.06, 1.8, 0.04)), steel, [0.3, 1.5, -0.2]);
  const head = new THREE.Group();
  head.position.set(0, 1.9, -0.05);
  add(head, B.g(new RoundedBoxGeometry(0.62, 0.7, 0.7, 3, 0.06)), white, [0, 0.1, 0]);
  add(head, B.g(new RoundedBoxGeometry(0.64, 0.08, 0.72, 2, 0.03)), accent, [0, 0.46, 0]);
  add(head, B.g(new THREE.CylinderGeometry(0.2, 0.2, 0.4, 32)), white, [0, 0.62, 0]);
  const spindle = new THREE.Group();
  spindle.position.set(0, -0.3, 0.08);
  add(spindle, B.g(new THREE.CylinderGeometry(0.11, 0.13, 0.16, 32)), steel);
  add(spindle, B.g(new THREE.CylinderGeometry(0.06, 0.08, 0.12, 24)), dark, [0, -0.13, 0]);
  const tool = add(spindle, B.g(new THREE.CylinderGeometry(0.025, 0.025, 0.26, 16)), steel, [0, -0.31, 0]);
  tool.rotation.y = 0.4;
  for (let i = 0; i < 3; i++) {
    const flute = add(spindle, B.g(new THREE.BoxGeometry(0.008, 0.2, 0.052)), dark, [0, -0.33, 0], false);
    flute.rotation.y = (i / 3) * Math.PI;
  }
  head.add(spindle);
  m.add(head);
  // control pendant
  const pend = new THREE.Group();
  pend.position.set(1.4, 1.35, 0.35);
  pend.rotation.y = -0.6;
  add(pend, B.g(new RoundedBoxGeometry(0.46, 0.62, 0.08, 3, 0.03)), dark);
  add(pend, B.g(new THREE.PlaneGeometry(0.36, 0.24)), screen, [0, 0.12, 0.042], false);
  add(pend, B.g(new THREE.CylinderGeometry(0.02, 0.02, 1.3, 12)), steel, [-0.05, -0.85, -0.05]);
  m.add(pend);
  // chips thrown off the cutter
  const CH = 40;
  const chips = new THREE.InstancedMesh(B.g(new THREE.BoxGeometry(0.07, 0.012, 0.028)), chipMat, CH);
  chips.frustumCulled = false;
  m.add(chips);

  m.scale.setScalar(0.48);
  root.add(m);
  const mm = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const sc = new THREE.Vector3();
  let rot = 0;
  return {
    root,
    update(a, t, dt) {
      rot += dt * 60 * a;
      spindle.rotation.y = rot;
      head.position.y = 1.9 - 0.36 * ease(a * 1.6);
      table.position.x = 0.32 * Math.sin(t * 1.3) * a;
      saddle.position.z = 0.12 * Math.sin(t * 0.8) * a;
      screen.emissiveIntensity = 0.8 + 0.6 * a;
      chips.visible = a > 0.6;
      if (chips.visible) {
        const cut = new THREE.Vector3(0, 0.58 + 0.12 + 0.36, 0.03);
        for (let i = 0; i < CH; i++) {
          const life = (t * 1.6 + i / CH) % 1;
          const ang = i * 2.399;
          v.set(cut.x + table.position.x + Math.cos(ang) * (0.05 + life * 0.55), cut.y + life * 0.35 - life * life * 0.7, cut.z + saddle.position.z + Math.sin(ang) * (0.05 + life * 0.55));
          e.set(i, life * 9, i * 0.7);
          q.setFromEuler(e);
          mm.compose(v, q, sc.setScalar(1 - life * 0.6));
          chips.setMatrixAt(i, mm);
        }
        chips.instanceMatrix.needsUpdate = true;
      }
    },
    dispose: B.dispose,
  };
}

/* ================================================================ stage */

const BUILD: Record<ProductKind, () => Kit> = { car: buildCar, pump: buildPumpCard, phone: buildPhone, cnc: buildCnc };
const VIEW: Record<ProductKind, { pos: [number, number, number]; target: [number, number, number]; spin: number; hold: number }> = {
  car: { pos: [2.5, 1.2, 2.4], target: [0, 0.28, 0], spin: 0.32, hold: 0.55 },
  pump: { pos: [1.7, 0.95, 1.95], target: [0.02, 0.36, 0], spin: 0.3, hold: 0.0 },
  phone: { pos: [2.2, 1.55, 4.2], target: [0, 0.92, 0], spin: 0.45, hold: 1.05 },
  cnc: { pos: [2.45, 1.55, 2.85], target: [0.05, 0.6, 0], spin: 0.26, hold: 0.45 },
};

function Model({ kind, active }: { kind: ProductKind; active: boolean }) {
  const { gl, camera } = useThree();
  const kit = useMemo(() => BUILD[kind](), [kind]);
  const spinner = useRef<THREE.Group>(null);
  const st = useRef({ a: 0, t: 0, yaw: 0 });
  const view = VIEW[kind];
  useEffect(() => {
    gl.localClippingEnabled = true;
    camera.position.set(...view.pos);
    camera.lookAt(...view.target);
    return () => kit.dispose();
  }, [gl, camera, kit, view]);
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const s = st.current;
    s.t += dt;
    s.a += ((active ? 1 : 0) - s.a) * Math.min(1, dt * 3);
    // slow turntable; while active, settle at a viewing angle that shows the action
    if (spinner.current) {
      if (s.a < 0.5) s.yaw += dt * view.spin * (1 - s.a * 2);
      else {
        const target = Math.round((s.yaw - view.hold) / (Math.PI * 2)) * Math.PI * 2 + view.hold;
        s.yaw += (target - s.yaw) * Math.min(1, dt * 2.5);
      }
      spinner.current.rotation.y = kind === 'pump' ? 0.35 * Math.sin(s.yaw * 0.9) : s.yaw;
    }
    kit.update(ease(s.a), s.t, dt);
  });
  return (
    <group ref={spinner}>
      <primitive object={kit.root} />
    </group>
  );
}

export function ProductTurntable({ kind, active }: { kind: ProductKind; active: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === 'undefined') return setOnScreen(true);
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { rootMargin: '120px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const view = VIEW[kind];
  return (
    <div ref={box} className="h-full w-full">
      {onScreen && (
        <Canvas shadows={{ type: THREE.PCFShadowMap }} dpr={[1, 1.75]} camera={{ fov: 32, position: view.pos, near: 0.05, far: 40 }} gl={{ antialias: true, alpha: true }}>
          <Lights>
            <Model kind={kind} active={active} />
          </Lights>
        </Canvas>
      )}
    </div>
  );
}

function Lights({ children }: { children: ReactNode }) {
  return (
    <>
      <hemisphereLight args={['#f1f6ff', '#9aa7b8', 0.55]} />
      <directionalLight position={[2.5, 4, 2.2]} intensity={2.2} color="#fff6ea" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0005} shadow-camera-left={-2} shadow-camera-right={2} shadow-camera-top={2} shadow-camera-bottom={-2} />
      <directionalLight position={[-3, 2, -2.5]} intensity={0.9} color="#bcd6ff" />
      {children}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[3, 48]} />
        <shadowMaterial transparent opacity={0.3} />
      </mesh>
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2} position={[0, 4, 0]} rotation-x={Math.PI / 2} scale={[5, 3, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[3.5, 1.5, 2]} rotation-y={-Math.PI / 2.5} scale={[3, 1.6, 1]} color="#fff1e0" />
        <Lightformer form="rect" intensity={0.8} position={[-3.5, 1.2, -1]} rotation-y={Math.PI / 2} scale={[3, 1.6, 1]} color="#cfe3ff" />
        <Lightformer form="rect" intensity={0.5} position={[0, 0.8, -4]} scale={[6, 2, 1]} color="#e8eef6" />
      </Environment>
    </>
  );
}

export default ProductTurntable;
