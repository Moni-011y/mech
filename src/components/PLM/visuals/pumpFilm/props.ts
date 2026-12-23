import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { claddingTex, floorTex, highBay, Screen, type Mats } from './assets';
import { Res, type V3 } from './core';

/* Industrial equipment and environments for the lifecycle film. World units are metres (people 1.75 m tall). */

const box = (w: number, h: number, d: number, r = 0.015) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 3, h / 3, d / 3));

/* ───────────── environments ───────────── */

/** factory hall: floor with aisle lines, steel columns, roof trusses, clad walls and a grid of high-bay lamps */
export function factoryHall(r: Res, M: Mats, x0: number, x1: number, z0: number, z1: number, h = 7) {
  const g = new THREE.Group();
  const W = x1 - x0;
  const D = z1 - z0;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const fl = r.mesh(new THREE.PlaneGeometry(W, D), r.m(new THREE.MeshStandardMaterial({ map: floorTex(r, '#8d949c', { tiles: 4, rx: W / 6 }), roughness: 0.62, metalness: 0.05 })), g, [cx, 0, cz], [-Math.PI / 2, 0, 0]);
  fl.castShadow = false;
  // painted aisle lines
  const line = r.m(new THREE.MeshStandardMaterial({ color: '#e8b520', roughness: 0.5 }));
  for (const z of [1.9, -1.9, -5.0]) {
    const l = r.mesh(new THREE.PlaneGeometry(W - 1, 0.1), line, g, [cx, 0.003, z], [-Math.PI / 2, 0, 0]);
    l.castShadow = false;
  }
  // walls
  const wallMat = r.m(new THREE.MeshStandardMaterial({ map: claddingTex(r, W / 4, 2), roughness: 0.6, metalness: 0.35 }));
  r.mesh(new THREE.PlaneGeometry(W, h), wallMat, g, [cx, h / 2, z0]).castShadow = false;
  const side = r.m(new THREE.MeshStandardMaterial({ map: claddingTex(r, D / 4, 2), roughness: 0.6, metalness: 0.35 }));
  r.mesh(new THREE.PlaneGeometry(D, h), side, g, [x0, h / 2, cz], [0, Math.PI / 2, 0]).castShadow = false;
  r.mesh(new THREE.PlaneGeometry(D, h), side, g, [x1, h / 2, cz], [0, -Math.PI / 2, 0]).castShadow = false;
  // skylight band
  const sky = r.m(new THREE.MeshStandardMaterial({ color: '#cfe3ff', emissive: new THREE.Color('#bcd6ff'), emissiveIntensity: 1.2, toneMapped: false }));
  r.mesh(new THREE.PlaneGeometry(W, 0.9), sky, g, [cx, h - 1.2, z0 + 0.02]).castShadow = false;
  // columns and trusses
  const colGeo = new THREE.BoxGeometry(0.3, h, 0.3);
  const n = Math.round(W / 6);
  for (let i = 0; i <= n; i++) {
    const x = x0 + (i / n) * W;
    for (const z of [z0 + 0.3, z1 - 0.3]) r.mesh(colGeo.clone(), M.machineDark, g, [x, h / 2, z]);
    r.mesh(new THREE.BoxGeometry(0.2, 0.5, D), M.darkSteel, g, [x, h - 0.25, cz]);
    for (let k = 1; k < 6; k++) r.mesh(new THREE.BoxGeometry(0.05, 0.05, 1.2), M.darkSteel, g, [x, h - 0.75, z0 + (k / 6) * D], [0.6, 0, 0]);
  }
  colGeo.dispose();
  // roof
  r.mesh(new THREE.PlaneGeometry(W, D), r.m(new THREE.MeshStandardMaterial({ color: '#23272d', roughness: 0.9 })), g, [cx, h, cz], [Math.PI / 2, 0, 0]).castShadow = false;
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) highBay(r, M, g, [x0 + ((i + 0.5) / n) * W, h - 1.3, z0 + ((k + 0.5) / 3) * D]);
  return g;
}

/** simple room: floor, back + side walls, ceiling strip */
export function room(r: Res, w: number, d: number, h: number, floor: THREE.Material, wall: THREE.Material) {
  const g = new THREE.Group();
  const f = r.mesh(new THREE.PlaneGeometry(w, d), floor, g, [0, 0, 0], [-Math.PI / 2, 0, 0]);
  f.castShadow = false;
  r.mesh(new THREE.PlaneGeometry(w, h), wall, g, [0, h / 2, -d / 2]).castShadow = false;
  r.mesh(new THREE.PlaneGeometry(d, h), wall, g, [-w / 2, h / 2, 0], [0, Math.PI / 2, 0]).castShadow = false;
  r.mesh(new THREE.PlaneGeometry(d, h), wall, g, [w / 2, h / 2, 0], [0, -Math.PI / 2, 0]).castShadow = false;
  r.mesh(new THREE.PlaneGeometry(w, d), wall, g, [0, h, 0], [Math.PI / 2, 0, 0]).castShadow = false;
  return g;
}

/* ───────────── shop furniture ───────────── */

export function workbench(r: Res, M: Mats, w = 2, d = 0.8, h = 0.9) {
  const g = new THREE.Group();
  r.mesh(box(w, 0.05, d), M.machineDark, g, [0, h - 0.025, 0]);
  r.mesh(new THREE.BoxGeometry(w - 0.02, 0.012, d - 0.02), r.m(new THREE.MeshStandardMaterial({ color: '#46505c', roughness: 0.85 })), g, [0, h + 0.006, 0]);
  for (const x of [-w / 2 + 0.06, w / 2 - 0.06]) for (const z of [-d / 2 + 0.06, d / 2 - 0.06]) r.mesh(new THREE.BoxGeometry(0.05, h - 0.05, 0.05), M.darkSteel, g, [x, (h - 0.05) / 2, z]);
  r.mesh(new THREE.BoxGeometry(w - 0.1, 0.03, d - 0.1), M.darkSteel, g, [0, 0.18, 0]);
  return g;
}

export function rack(r: Res, M: Mats, w = 2.4, h = 2.2, d = 0.8, levels = 3) {
  const g = new THREE.Group();
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) r.mesh(new THREE.BoxGeometry(0.07, h, 0.07), M.orange, g, [x, h / 2, z]);
  for (let i = 1; i <= levels; i++) {
    const y = (i / levels) * (h - 0.15);
    for (const z of [-d / 2, d / 2]) r.mesh(new THREE.BoxGeometry(w, 0.08, 0.05), M.orange, g, [0, y, z]);
    r.mesh(new THREE.BoxGeometry(w, 0.02, d), M.darkSteel, g, [0, y + 0.04, 0]);
  }
  return g;
}

export function pallet(r: Res, M: Mats) {
  const g = new THREE.Group();
  for (let i = 0; i < 7; i++) r.mesh(new THREE.BoxGeometry(0.1, 0.022, 1.0), M.wood, g, [-0.55 + i * 0.183, 0.133, 0]);
  for (const z of [-0.45, 0, 0.45]) r.mesh(new THREE.BoxGeometry(1.2, 0.1, 0.1), M.wood, g, [0, 0.07, z]);
  for (let i = 0; i < 5; i++) r.mesh(new THREE.BoxGeometry(0.1, 0.022, 1.0), M.wood, g, [-0.55 + i * 0.275, 0.011, 0]);
  return g;
}

/** wooden shipping crate made of slats; `build(k)` reveals the slats 0..1 */
export function crate(r: Res, M: Mats, w = 1.15, h = 0.9, d = 0.95) {
  const g = new THREE.Group();
  const slats: THREE.Mesh[] = [];
  const add = (geo: THREE.BufferGeometry, p: V3) => slats.push(r.mesh(geo, M.wood, g, p));
  const rows = 4;
  for (let i = 0; i < rows; i++) {
    const y = 0.16 + (i + 0.5) * ((h - 0.05) / rows);
    add(new THREE.BoxGeometry(w, (h / rows) * 0.8, 0.02), [0, y, d / 2]);
    add(new THREE.BoxGeometry(w, (h / rows) * 0.8, 0.02), [0, y, -d / 2]);
    add(new THREE.BoxGeometry(0.02, (h / rows) * 0.8, d), [w / 2, y, 0]);
    add(new THREE.BoxGeometry(0.02, (h / rows) * 0.8, d), [-w / 2, y, 0]);
  }
  for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(w, 0.02, d / 5 - 0.02), [0, h + 0.16, -d / 2 + (i + 0.5) * (d / 5)]);
  const build = (k: number) => {
    slats.forEach((s, i) => {
      const u = Math.min(1, Math.max(0, k * slats.length - i));
      s.visible = u > 0.01;
      s.scale.setScalar(0.6 + 0.4 * u);
    });
  };
  return { g, build };
}

/* ───────────── machines ───────────── */

/** CNC turning centre with a glass door; returns animated parts */
export function cncLathe(r: Res, M: Mats) {
  const g = new THREE.Group();
  // enclosure (open front behind glass)
  const W = 2.6;
  const H = 1.9;
  const D = 1.5;
  r.mesh(box(W, 0.6, D, 0.03), M.machine, g, [0, 0.3, 0]);
  r.mesh(box(W, 0.12, D, 0.03), M.machine, g, [0, H - 0.06, 0]);
  r.mesh(box(0.12, H, D, 0.03), M.machine, g, [-W / 2 + 0.06, H / 2, 0]);
  r.mesh(box(0.55, H, D, 0.03), M.machine, g, [W / 2 - 0.275, H / 2, 0]);
  r.mesh(new THREE.BoxGeometry(W - 0.2, H - 0.7, 0.04), M.machineDark, g, [0, 0.6 + (H - 0.72) / 2, -D / 2 + 0.04]);
  // inner floor (chip tray)
  r.mesh(new THREE.BoxGeometry(W - 0.7, 0.03, D - 0.2), M.darkSteel, g, [-0.25, 0.62, 0]);
  // accent stripe and door with window
  r.mesh(new THREE.BoxGeometry(W, 0.05, 0.02), r.m(new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.4 })), g, [0, 0.58, D / 2 + 0.01]);
  const door = new THREE.Group();
  door.position.set(-0.3, 0.6 + (H - 0.72) / 2, D / 2 + 0.02);
  r.mesh(new THREE.BoxGeometry(1.55, H - 0.72, 0.03), M.glass, door).castShadow = false;
  for (const x of [-0.78, 0.78]) r.mesh(new THREE.BoxGeometry(0.05, H - 0.72, 0.05), M.machine, door, [x, 0, 0]);
  g.add(door);
  // control panel with screen
  const scr = new Screen(r, 256, 192);
  const panel = new THREE.Group();
  panel.position.set(W / 2 - 0.27, 1.25, D / 2 + 0.06);
  r.mesh(box(0.42, 0.62, 0.08), M.machineDark, panel);
  const face = r.mesh(new THREE.PlaneGeometry(0.34, 0.24), r.m(new THREE.MeshBasicMaterial({ map: scr.tex, toneMapped: false })), panel, [0, 0.12, 0.042]);
  face.castShadow = false;
  for (let i = 0; i < 12; i++) r.mesh(new THREE.BoxGeometry(0.04, 0.03, 0.02), i === 11 ? M.redGlow : M.blackPlastic, panel, [-0.14 + (i % 4) * 0.09, -0.08 - Math.floor(i / 4) * 0.06, 0.045]);
  g.add(panel);
  // headstock + chuck
  r.mesh(box(0.42, 0.5, 0.5), M.machine, g, [-0.95, 0.9, -0.1]);
  const spindle = new THREE.Group();
  spindle.position.set(-0.72, 1.05, -0.1);
  const chuck = new THREE.CylinderGeometry(0.15, 0.15, 0.12, 32);
  chuck.rotateZ(Math.PI / 2);
  r.mesh(chuck, M.darkSteel, spindle);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    r.mesh(new THREE.BoxGeometry(0.06, 0.05, 0.04), M.steel, spindle, [0.07, Math.cos(a) * 0.08, Math.sin(a) * 0.08], [a, 0, 0]);
  }
  // workpiece: raw bar on the right, turned section on the left (lengths animated)
  const raw = new THREE.CylinderGeometry(0.045, 0.045, 1, 32);
  raw.rotateZ(Math.PI / 2);
  raw.translate(0.5, 0, 0);
  const rawM = r.mesh(raw, M.steel, spindle, [0.07, 0, 0]);
  const turned = new THREE.CylinderGeometry(0.032, 0.032, 1, 32);
  turned.rotateZ(Math.PI / 2);
  turned.translate(0.5, 0, 0);
  const turnedM = r.mesh(turned, r.m(new THREE.MeshStandardMaterial({ color: '#eef2f6', metalness: 1, roughness: 0.12 })), spindle, [0.07, 0, 0]);
  g.add(spindle);
  // tailstock
  r.mesh(box(0.3, 0.32, 0.36), M.machine, g, [0.55, 0.82, -0.1]);
  r.mesh(new THREE.CylinderGeometry(0.03, 0.01, 0.12, 16), M.steel, g, [0.37, 1.05, -0.1], [0, 0, Math.PI / 2]);
  // turret with tools on a cross slide
  const slide = new THREE.Group();
  slide.position.set(0, 1.05, 0.25);
  r.mesh(box(0.34, 0.2, 0.3), M.machine, slide, [0, -0.2, 0.05]);
  const turret = new THREE.Group();
  const tg = new THREE.CylinderGeometry(0.16, 0.16, 0.12, 12);
  r.mesh(tg, M.darkSteel, turret, [0, 0, 0]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    r.mesh(new THREE.BoxGeometry(0.05, 0.04, 0.12), M.steel, turret, [Math.sin(a) * 0.17, 0, Math.cos(a) * 0.17], [0, a, 0]);
  }
  turret.position.set(0, -0.05, 0.02);
  slide.add(turret);
  const tip = new THREE.Object3D();
  tip.position.set(0, 0.0, -0.2);
  slide.add(tip);
  g.add(slide);
  // interior light
  const lamp = r.mesh(new THREE.BoxGeometry(1.4, 0.03, 0.05), M.lamp, g, [-0.3, H - 0.14, 0.3]);
  lamp.castShadow = false;
  return { g, spindle, rawM, turnedM, slide, tip, scr, door };
}

/** six-axis industrial robot; set(j) takes six joint angles; `tcp` is the flange */
export function robotArm(r: Res, M: Mats, scale = 1) {
  const g = new THREE.Group();
  g.scale.setScalar(scale);
  r.mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.12, 32), M.machineDark, g, [0, 0.06, 0]);
  const j1 = new THREE.Group();
  j1.position.y = 0.12;
  g.add(j1);
  r.mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.32, 32), M.robot, j1, [0, 0.16, 0]);
  const j2 = new THREE.Group();
  j2.position.set(0.1, 0.42, 0);
  j1.add(j2);
  r.mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 28), M.robot, j2, [0, 0, 0], [Math.PI / 2, 0, 0]);
  r.mesh(box(0.2, 0.85, 0.22, 0.06), M.robot, j2, [0, 0.42, 0.0]);
  const j3 = new THREE.Group();
  j3.position.y = 0.85;
  j2.add(j3);
  r.mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 24), M.robot, j3, [0, 0, 0], [Math.PI / 2, 0, 0]);
  const j4 = new THREE.Group();
  j3.add(j4);
  r.mesh(box(0.7, 0.16, 0.16, 0.05), M.robot, j4, [0.35, 0, 0]);
  const j5 = new THREE.Group();
  j5.position.x = 0.72;
  j4.add(j5);
  r.mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.17, 20), M.machineDark, j5, [0, 0, 0], [Math.PI / 2, 0, 0]);
  const j6 = new THREE.Group();
  j6.position.x = 0.1;
  j5.add(j6);
  r.mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 20), M.steel, j6, [0.02, 0, 0], [0, 0, Math.PI / 2]);
  const tcp = new THREE.Group();
  tcp.position.x = 0.06;
  j6.add(tcp);
  // logo stripe
  r.mesh(new THREE.BoxGeometry(0.21, 0.08, 0.005), r.m(new THREE.MeshStandardMaterial({ color: '#1d4ed8' })), j2, [0, 0.55, 0.112]);
  const set = (j: number[]) => {
    j1.rotation.y = j[0];
    j2.rotation.z = j[1];
    j3.rotation.z = j[2];
    j4.rotation.x = j[3];
    j5.rotation.z = j[4];
    j6.rotation.x = j[5];
  };
  set([0, 0, 0, 0, 0, 0]);
  return { g, set, tcp };
}

/** belt conveyor along x, length L; returns the belt texture so the belt can run */
export function conveyor(r: Res, M: Mats, L: number, w = 0.8, h = 0.75) {
  const g = new THREE.Group();
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const x = c.getContext('2d')!;
  x.fillStyle = '#1b1e22';
  x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#2a2e34';
  for (let i = 0; i < 64; i += 8) x.fillRect(i, 0, 3, 64);
  const tex = r.t(new THREE.CanvasTexture(c));
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(L * 3, 1);
  const belt = r.mesh(new THREE.BoxGeometry(L, 0.03, w), r.m(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })), g, [0, h, 0]);
  belt.receiveShadow = true;
  for (const z of [-w / 2 - 0.04, w / 2 + 0.04]) r.mesh(new THREE.BoxGeometry(L, 0.12, 0.05), M.machine, g, [0, h - 0.02, z]);
  const n = Math.max(2, Math.round(L / 1.5));
  for (let i = 0; i <= n; i++) {
    const xx = -L / 2 + (i / n) * L;
    for (const z of [-w / 2, w / 2]) r.mesh(new THREE.BoxGeometry(0.06, h - 0.05, 0.06), M.darkSteel, g, [xx, (h - 0.05) / 2, z]);
  }
  for (const xx of [-L / 2, L / 2]) {
    const roll = new THREE.CylinderGeometry(0.06, 0.06, w, 20);
    roll.rotateX(Math.PI / 2);
    r.mesh(roll, M.steel, g, [xx, h - 0.03, 0]);
  }
  return { g, tex };
}

/** coordinate measuring machine: granite table, moving bridge, probe; set(x, z, y) moves the probe tip */
export function cmm(r: Res, M: Mats) {
  const g = new THREE.Group();
  r.mesh(box(1.8, 0.25, 1.2, 0.02), M.granite, g, [0, 0.75, 0]);
  r.mesh(new THREE.BoxGeometry(1.6, 0.62, 1.0), M.machineDark, g, [0, 0.31, 0]);
  const bridge = new THREE.Group();
  g.add(bridge);
  for (const x of [-0.82, 0.82]) r.mesh(box(0.12, 0.95, 0.16), M.machine, bridge, [x, 1.35, 0]);
  r.mesh(box(1.8, 0.16, 0.18), M.machine, bridge, [0, 1.85, 0]);
  const carriage = new THREE.Group();
  bridge.add(carriage);
  r.mesh(box(0.2, 0.24, 0.24), M.machine, carriage, [0, 1.85, 0.12]);
  const ram = new THREE.Group();
  carriage.add(ram);
  r.mesh(new THREE.BoxGeometry(0.07, 0.8, 0.07), M.alu, ram, [0, 1.5, 0.12]);
  r.mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 8), M.steel, ram, [0, 1.06, 0.12]);
  const ball = r.mesh(new THREE.SphereGeometry(0.012, 12, 8), r.m(new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: new THREE.Color('#ef4444'), emissiveIntensity: 0.6 })), ram, [0, 1.02, 0.12]);
  const set = (x: number, z: number, dy: number) => {
    bridge.position.z = z;
    carriage.position.x = x;
    ram.position.y = dy;
  };
  return { g, set, ball };
}

/** box truck with trailer, faces +x; wheels exposed for spinning */
export function truck(r: Res, M: Mats) {
  const g = new THREE.Group();
  const cab = r.m(new THREE.MeshPhysicalMaterial({ color: '#f3f5f8', roughness: 0.3, clearcoat: 0.8 }));
  const blue = r.m(new THREE.MeshPhysicalMaterial({ color: '#1d4ed8', roughness: 0.35, clearcoat: 0.6 }));
  // trailer
  r.mesh(box(6.4, 2.5, 2.4, 0.04), cab, g, [-1.2, 1.95, 0]);
  r.mesh(new THREE.BoxGeometry(6.38, 0.35, 2.42), blue, g, [-1.2, 1.0, 0]);
  const logo = new Screen(r, 512, 128);
  logo.draw('l', (c, w, h) => {
    c.fillStyle = '#f3f5f8';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#0b2545';
    c.font = 'bold 54px "Segoe UI", Arial';
    c.fillText('LASAK PUMPS', 18, 70);
    c.fillStyle = '#0891b2';
    c.font = 'bold 24px "Segoe UI", Arial';
    c.fillText('Industrial water solutions', 20, 108);
  });
  const lm = r.m(new THREE.MeshStandardMaterial({ map: logo.tex, roughness: 0.4 }));
  r.mesh(new THREE.PlaneGeometry(4, 1), lm, g, [-1.2, 2.1, 1.215]).castShadow = false;
  r.mesh(new THREE.PlaneGeometry(4, 1), lm, g, [-1.2, 2.1, -1.215], [0, Math.PI, 0]).castShadow = false;
  r.mesh(new THREE.BoxGeometry(8.2, 0.25, 1.0), M.machineDark, g, [-0.3, 0.6, 0]);
  // cab
  r.mesh(box(1.9, 2.2, 2.35, 0.12), cab, g, [3.15, 1.75, 0]);
  r.mesh(new THREE.BoxGeometry(0.05, 0.9, 2.1), r.m(new THREE.MeshPhysicalMaterial({ color: '#0f1b2a', roughness: 0.05, metalness: 0.4 })), g, [4.11, 2.2, 0]);
  r.mesh(new THREE.BoxGeometry(0.2, 0.45, 2.36), M.machineDark, g, [4.1, 0.85, 0]);
  for (const z of [-0.9, 0.9]) r.mesh(new THREE.BoxGeometry(0.04, 0.16, 0.36), M.lamp, g, [4.2, 1.05, z]).castShadow = false;
  const wheels: THREE.Mesh[] = [];
  const wg = new THREE.CylinderGeometry(0.48, 0.48, 0.32, 28);
  wg.rotateX(Math.PI / 2);
  for (const x of [3.3, -2.3, -3.4]) for (const z of [-1.0, 1.0]) wheels.push(r.mesh(wg.clone(), M.rubber, g, [x, 0.48, z]));
  wg.dispose();
  return { g, wheels };
}

/** counterbalance forklift facing +x; `lift` raises the forks */
export function forklift(r: Res, M: Mats) {
  const g = new THREE.Group();
  r.mesh(box(1.6, 0.7, 1.0, 0.08), M.yellow, g, [0, 0.55, 0]);
  r.mesh(box(0.6, 0.5, 0.95, 0.08), M.machineDark, g, [-0.65, 0.6, 0]);
  for (const x of [-0.5, 0.5]) for (const z of [-0.42, 0.42]) r.mesh(new THREE.BoxGeometry(0.04, 1.2, 0.04), M.machineDark, g, [x * 0.9, 1.5, z]);
  r.mesh(new THREE.BoxGeometry(1.0, 0.05, 1.0), M.machineDark, g, [0, 2.1, 0]);
  r.mesh(new THREE.BoxGeometry(0.4, 0.06, 0.4), M.blackPlastic, g, [-0.15, 0.95, 0]);
  const mast = new THREE.Group();
  mast.position.x = 0.85;
  g.add(mast);
  for (const z of [-0.3, 0.3]) r.mesh(new THREE.BoxGeometry(0.08, 2.0, 0.08), M.darkSteel, mast, [0, 1.1, z]);
  const forks = new THREE.Group();
  mast.add(forks);
  for (const z of [-0.25, 0.25]) {
    r.mesh(new THREE.BoxGeometry(1.0, 0.04, 0.1), M.darkSteel, forks, [0.55, 0.1, z]);
    r.mesh(new THREE.BoxGeometry(0.04, 0.5, 0.1), M.darkSteel, forks, [0.06, 0.32, z]);
  }
  const wg = new THREE.CylinderGeometry(0.25, 0.25, 0.2, 20);
  wg.rotateX(Math.PI / 2);
  for (const x of [-0.5, 0.5]) for (const z of [-0.45, 0.45]) r.mesh(wg.clone(), M.rubber, g, [x, 0.25, z]);
  wg.dispose();
  return { g, forks };
}

/** overhead chain hoist hanging from a beam; `hook` is lowered by setting its y */
export function hoist(r: Res, M: Mats, len: number, top: number) {
  const g = new THREE.Group();
  r.mesh(new THREE.BoxGeometry(len, 0.3, 0.16), M.yellow, g, [0, top, 0]);
  const trolley = new THREE.Group();
  trolley.position.y = top - 0.25;
  g.add(trolley);
  r.mesh(box(0.3, 0.32, 0.26), M.yellow, trolley, [0, -0.08, 0]);
  const chain = r.mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6), M.darkSteel, trolley, [0, -0.5, 0]);
  const hook = new THREE.Group();
  trolley.add(hook);
  r.mesh(new THREE.TorusGeometry(0.05, 0.015, 8, 16, Math.PI * 1.5), M.darkSteel, hook, [0, -0.05, 0]);
  /** drop: distance from the trolley to the hook */
  const set = (x: number, drop: number) => {
    trolley.position.x = x;
    hook.position.y = -drop - 0.24;
    chain.scale.y = drop + 0.05;
    chain.position.y = -0.24 - drop / 2;
  };
  set(0, 0.5);
  return { g, set, hook };
}

/** labelled recycling bin */
export function bin(r: Res, label: string, color: string) {
  const g = new THREE.Group();
  const m = r.m(new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.2 }));
  const w = 0.9;
  const h = 0.7;
  r.mesh(new THREE.BoxGeometry(w, 0.04, w), m, g, [0, 0.02, 0]);
  for (const [x, z, ry] of [
    [0, w / 2, 0],
    [0, -w / 2, 0],
    [w / 2, 0, Math.PI / 2],
    [-w / 2, 0, Math.PI / 2],
  ] as V3[])
    r.mesh(new THREE.BoxGeometry(w, h, 0.03), m, g, [x, h / 2, z], [0, ry, 0]);
  const s = new Screen(r, 256, 80);
  s.draw('b', (c, ww, hh) => {
    c.fillStyle = '#f8fafc';
    c.fillRect(0, 0, ww, hh);
    c.fillStyle = color;
    c.fillRect(0, 0, 18, hh);
    c.fillStyle = '#0f172a';
    c.font = 'bold 34px "Segoe UI", Arial';
    c.fillText(label, 30, 52);
  });
  r.mesh(new THREE.PlaneGeometry(0.62, 0.19), r.m(new THREE.MeshStandardMaterial({ map: s.tex, roughness: 0.5 })), g, [0, 0.42, w / 2 + 0.02]).castShadow = false;
  return g;
}

/** twin-shaft shredder with a hopper; `rotors` spin */
export function shredder(r: Res, M: Mats) {
  const g = new THREE.Group();
  r.mesh(box(1.6, 1.4, 1.4, 0.04), M.machineDark, g, [0, 0.7, 0]);
  // hopper
  const hop = new THREE.CylinderGeometry(1.15, 0.7, 0.7, 4, 1, true);
  hop.rotateY(Math.PI / 4);
  const hm = r.m(M.yellow.clone());
  hm.side = THREE.DoubleSide;
  r.mesh(hop, hm, g, [0, 1.75, 0]);
  const rotors: THREE.Group[] = [];
  for (const z of [-0.2, 0.2]) {
    const ro = new THREE.Group();
    ro.position.set(0, 1.42, z);
    for (let i = 0; i < 7; i++) {
      const disc = new THREE.CylinderGeometry(0.2, 0.2, 0.08, 6);
      disc.rotateZ(Math.PI / 2);
      r.mesh(disc, M.steel, ro, [-0.5 + i * 0.16, 0, 0], [i * 0.5, 0, 0]);
    }
    g.add(ro);
    rotors.push(ro);
  }
  return { g, rotors };
}

/** induction furnace with a glowing melt and a tilting ladle */
export function furnace(r: Res, M: Mats) {
  const g = new THREE.Group();
  r.mesh(new THREE.CylinderGeometry(0.75, 0.8, 1.2, 32), M.machineDark, g, [0, 0.6, 0]);
  r.mesh(new THREE.TorusGeometry(0.66, 0.08, 10, 32), M.copper, g, [0, 1.2, 0], [Math.PI / 2, 0, 0]);
  const melt = r.mesh(new THREE.CircleGeometry(0.6, 32), M.molten, g, [0, 1.18, 0], [-Math.PI / 2, 0, 0]);
  melt.castShadow = false;
  return { g, melt };
}

/** steel water tank (vertical) */
export function tank(r: Res, M: Mats, rad: number, h: number) {
  const g = new THREE.Group();
  r.mesh(new THREE.CylinderGeometry(rad, rad, h, 48), M.stainless, g, [0, h / 2 + 0.15, 0]);
  r.mesh(new THREE.SphereGeometry(rad, 48, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.stainless, g, [0, h + 0.15, 0]).scale.y = 0.25;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    r.mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 8), M.darkSteel, g, [Math.cos(a) * rad * 0.8, 0.15, Math.sin(a) * rad * 0.8]);
  }
  // level sight glass
  r.mesh(new THREE.BoxGeometry(0.04, h * 0.7, 0.03), M.glass, g, [0, h / 2 + 0.15, rad + 0.02]).castShadow = false;
  return g;
}

/** pump installation room: concrete, painted pipe headers, plinth */
export function pumpRoom(r: Res, M: Mats) {
  const g = new THREE.Group();
  const floor = r.m(new THREE.MeshStandardMaterial({ map: floorTex(r, '#7d838a', { tiles: 3, rx: 2, seed: 9 }), roughness: 0.8 }));
  const wall = r.m(new THREE.MeshStandardMaterial({ map: floorTex(r, '#a9aeb3', { joints: false, rx: 2, seed: 4 }), roughness: 0.9 }));
  g.add(room(r, 9, 7, 4.2, floor, wall));
  r.mesh(box(2.2, 0.2, 1.0, 0.02), r.m(new THREE.MeshStandardMaterial({ color: '#9ea3a8', roughness: 0.85 })), g, [0, 0.1, 0]);
  // headers along the back wall
  const hdr = r.m(new THREE.MeshStandardMaterial({ color: '#1e5fae', roughness: 0.45, metalness: 0.2 }));
  for (const [y, rad] of [
    [2.8, 0.22],
    [1.9, 0.16],
  ] as [number, number][]) {
    const c = new THREE.CylinderGeometry(rad, rad, 9, 32);
    c.rotateZ(Math.PI / 2);
    r.mesh(c, hdr, g, [0, y, -3.0]);
    for (let i = -3; i <= 3; i++) r.mesh(new THREE.BoxGeometry(0.12, 0.3, 0.6), M.darkSteel, g, [i * 1.3, y, -3.25]);
  }
  // electrical cabinet
  r.mesh(box(1.0, 2.0, 0.5), M.machine, g, [-3.6, 1.0, -3.15]);
  r.mesh(new THREE.BoxGeometry(0.08, 0.08, 0.02), M.greenGlow, g, [-3.8, 1.6, -2.89]);
  r.mesh(new THREE.BoxGeometry(0.08, 0.08, 0.02), M.redGlow, g, [-3.6, 1.6, -2.89]);
  // ceiling lights
  for (const x of [-2.5, 0, 2.5]) r.mesh(new THREE.BoxGeometry(1.2, 0.05, 0.18), M.lamp, g, [x, 4.15, 0]).castShadow = false;
  return g;
}
