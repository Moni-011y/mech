import * as THREE from 'three';
import { Registry } from './build';

/* Procedural aerospace final-assembly hangar for the aircraft cinematic: steel portal-truss roof, clad walls,
   sliding hangar doors, high-bay lights, overhead crane, paint gantry, racking and assembly tooling.
   Units match aircraft.ts (aircraft length 4.2, wheels on y = 0). Everything is generated locally. */

export const HG = {
  X0: -6.5,
  X1: 6.5,
  HALF_Z: 6,
  EAVES: 3.0,
  RIDGE: 3.8,
  CHORD_Y: 2.85,
  CRANE_Y: 2.62,
  CRANE_X: -1.75,
  DOOR_H: 2.6,
  GANTRY_PARK: -5.2,
};

function cvs(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, g: c.getContext('2d')! };
}
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const tex = (c: HTMLCanvasElement, rx = 1, ry = 1) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  return t;
};

/** sealed epoxy hangar floor: light grey, slab joints, faint tyre marks */
export function floorTexture(): THREE.CanvasTexture {
  const { c, g } = cvs(1024, 1024);
  g.fillStyle = '#b9bec5';
  g.fillRect(0, 0, 1024, 1024);
  const r = rng(5);
  for (let i = 0; i < 9000; i++) {
    const v = 170 + r() * 40;
    g.fillStyle = `rgba(${v},${v + 2},${v + 6},0.18)`;
    g.fillRect(r() * 1024, r() * 1024, 1 + r() * 3, 1 + r() * 3);
  }
  for (let i = 0; i < 14; i++) {
    g.fillStyle = `rgba(90,96,104,${0.03 + r() * 0.04})`;
    g.beginPath();
    g.ellipse(r() * 1024, r() * 1024, 40 + r() * 120, 20 + r() * 60, r() * 3, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = 'rgba(70,76,84,0.55)';
  g.lineWidth = 3;
  for (let k = 0; k <= 4; k++) {
    g.beginPath();
    g.moveTo((k * 1024) / 4, 0);
    g.lineTo((k * 1024) / 4, 1024);
    g.stroke();
    g.beginPath();
    g.moveTo(0, (k * 1024) / 4);
    g.lineTo(1024, (k * 1024) / 4);
    g.stroke();
  }
  return tex(c, 3.25, 3);
}

function claddingTexture(horizontal = false): THREE.CanvasTexture {
  const { c, g } = cvs(256, 256);
  for (let i = 0; i < 16; i++) {
    const v = i % 2 ? 150 : 132;
    g.fillStyle = `rgb(${v},${v + 8},${v + 18})`;
    if (horizontal) g.fillRect(0, i * 16, 256, 16);
    else g.fillRect(i * 16, 0, 16, 256);
  }
  g.fillStyle = 'rgba(255,255,255,0.08)';
  for (let i = 0; i < 16; i++) {
    if (horizontal) g.fillRect(0, i * 16 + 2, 256, 2);
    else g.fillRect(i * 16 + 2, 0, 2, 256);
  }
  return tex(c);
}

function skyTexture(): THREE.CanvasTexture {
  const { c, g } = cvs(16, 256);
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#6fa6dc');
  gr.addColorStop(0.55, '#cfe3f5');
  gr.addColorStop(0.75, '#f6ead8');
  gr.addColorStop(1, '#e9dcc8');
  g.fillStyle = gr;
  g.fillRect(0, 0, 16, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export interface Hangar {
  group: THREE.Group;
  /** emissive material of the high-bay light panels */
  lampMat: THREE.MeshStandardMaterial;
  /** door leaves with their closed and open z */
  doors: { mesh: THREE.Object3D; zClosed: number; zOpen: number }[];
  /** walls and roof: cast shadows only once the sun is used */
  shell: THREE.Mesh[];
  crane: { bridge: THREE.Group; trolleyY: number };
  gantry: THREE.Group;
  floorTex: THREE.CanvasTexture;
  textures: THREE.Texture[];
}

export function buildHangar(reg: Registry): Hangar {
  const group = new THREE.Group();
  const textures: THREE.Texture[] = [];
  const std = (o: THREE.MeshStandardMaterialParameters) => reg.m(new THREE.MeshStandardMaterial(o));
  const box = (p: THREE.Object3D, w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, cast = true) => {
    const m = new THREE.Mesh(reg.g(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    p.add(m);
    return m;
  };
  const { X0, X1, HALF_Z: HZ, EAVES, RIDGE, CHORD_Y } = HG;
  const LEN = X1 - X0;

  const steel = std({ color: '#566475', metalness: 0.65, roughness: 0.45 });
  const yellow = std({ color: '#e8b400', metalness: 0.35, roughness: 0.45 });
  const dark = std({ color: '#1f252d', metalness: 0.5, roughness: 0.6 });
  const wallTex = claddingTexture(false);
  wallTex.repeat.set(LEN / 1.2, 1);
  const wallMat = std({ map: wallTex, color: '#9aa4b0', metalness: 0.35, roughness: 0.62, side: THREE.DoubleSide });
  const dado = std({ color: '#33475e', metalness: 0.3, roughness: 0.7, side: THREE.DoubleSide });
  textures.push(wallTex);
  const shell: THREE.Mesh[] = [];

  /* ---- walls ---- */
  ([1, -1] as const).forEach((s) => {
    const w = new THREE.Mesh(reg.g(new THREE.PlaneGeometry(LEN, EAVES - 0.7)), wallMat);
    w.position.set(0, 0.7 + (EAVES - 0.7) / 2, s * HZ);
    w.rotation.y = s > 0 ? Math.PI : 0;
    w.receiveShadow = true;
    group.add(w);
    shell.push(w);
    const d = new THREE.Mesh(reg.g(new THREE.PlaneGeometry(LEN, 0.7)), dado);
    d.position.set(0, 0.35, s * HZ);
    d.rotation.y = w.rotation.y;
    group.add(d);
    shell.push(d);
  });
  // back wall with gable
  {
    const sh = new THREE.Shape();
    sh.moveTo(-HZ, 0);
    sh.lineTo(HZ, 0);
    sh.lineTo(HZ, EAVES);
    sh.lineTo(0, RIDGE);
    sh.lineTo(-HZ, EAVES);
    sh.closePath();
    const g = new THREE.ShapeGeometry(sh);
    const uv = g.getAttribute('uv');
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 1.2, p.getY(i) / EAVES);
    g.rotateY(Math.PI / 2);
    const bw = new THREE.Mesh(reg.g(g), wallMat);
    bw.position.x = X0;
    bw.receiveShadow = true;
    group.add(bw);
    shell.push(bw);
    // front gable above the door opening
    const fs = new THREE.Shape();
    fs.moveTo(-HZ, HG.DOOR_H);
    fs.lineTo(HZ, HG.DOOR_H);
    fs.lineTo(HZ, EAVES);
    fs.lineTo(0, RIDGE);
    fs.lineTo(-HZ, EAVES);
    fs.closePath();
    const fg = new THREE.ShapeGeometry(fs);
    fg.rotateY(-Math.PI / 2);
    const fw = new THREE.Mesh(reg.g(fg), wallMat);
    fw.position.x = X1;
    group.add(fw);
    shell.push(fw);
    box(group, 0.3, 0.25, 2 * HZ + 0.6, steel, X1, HG.DOOR_H + 0.12, 0); // door header beam
  }

  /* ---- roof: two sloped decks ---- */
  const slope = Math.atan2(RIDGE - EAVES, HZ);
  const deckW = Math.hypot(HZ, RIDGE - EAVES);
  const roofMat = std({ color: '#2b323c', metalness: 0.3, roughness: 0.85, side: THREE.DoubleSide });
  ([1, -1] as const).forEach((s) => {
    const r = new THREE.Mesh(reg.g(new THREE.PlaneGeometry(LEN, deckW)), roofMat);
    r.position.set(0, (EAVES + RIDGE) / 2, (s * HZ) / 2);
    r.rotation.x = -Math.PI / 2 + s * -slope;
    r.receiveShadow = true;
    group.add(r);
    shell.push(r);
  });

  /* ---- portal trusses, columns, purlins (instanced members) ---- */
  const members: [THREE.Vector3, THREE.Vector3, number][] = [];
  const mem = (a: THREE.Vector3, b: THREE.Vector3, t: number) => members.push([a, b, t]);
  const roofY = (z: number) => RIDGE - 0.12 - ((RIDGE - EAVES) * Math.abs(z)) / HZ;
  for (let x = X0 + 0.5; x <= X1 - 0.4; x += 1.5) {
    mem(new THREE.Vector3(x, CHORD_Y, -HZ), new THREE.Vector3(x, CHORD_Y, HZ), 0.07);
    mem(new THREE.Vector3(x, roofY(-HZ), -HZ), new THREE.Vector3(x, roofY(0), 0), 0.07);
    mem(new THREE.Vector3(x, roofY(0), 0), new THREE.Vector3(x, roofY(HZ), HZ), 0.07);
    const N = 10;
    for (let i = 0; i <= N; i++) {
      const z = -HZ + (2 * HZ * i) / N;
      mem(new THREE.Vector3(x, CHORD_Y, z), new THREE.Vector3(x, roofY(z), z), 0.035);
      if (i < N) {
        const z2 = -HZ + (2 * HZ * (i + 1)) / N;
        const up = i < N / 2;
        mem(new THREE.Vector3(x, CHORD_Y, up ? z : z2), new THREE.Vector3(x, roofY(up ? z2 : z), up ? z2 : z), 0.03);
      }
    }
    ([1, -1] as const).forEach((s) => mem(new THREE.Vector3(x, 0, s * (HZ - 0.12)), new THREE.Vector3(x, EAVES, s * (HZ - 0.12)), 0.16));
  }
  for (let z = -HZ; z <= HZ + 0.01; z += 1.5) mem(new THREE.Vector3(X0, roofY(z) + 0.02, z), new THREE.Vector3(X1, roofY(z) + 0.02, z), 0.05);
  // crane runway beams along both walls
  ([1, -1] as const).forEach((s) => mem(new THREE.Vector3(X0, HG.CRANE_Y + 0.1, s * (HZ - 0.4)), new THREE.Vector3(X1, HG.CRANE_Y + 0.1, s * (HZ - 0.4)), 0.12));
  {
    const im = new THREE.InstancedMesh(reg.g(new THREE.BoxGeometry(1, 1, 1)), steel, members.length);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const Y = new THREE.Vector3(0, 1, 0);
    members.forEach(([a, b, t], i) => {
      const d = new THREE.Vector3().subVectors(b, a);
      const len = d.length();
      q.setFromUnitVectors(Y, d.normalize());
      m4.compose(new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5), q, new THREE.Vector3(t, len, t));
      im.setMatrixAt(i, m4);
    });
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = true;
    group.add(im);
  }

  /* ---- high-bay LED panels under the bottom chords ---- */
  const lampMat = reg.m(new THREE.MeshStandardMaterial({ color: '#111111', emissive: new THREE.Color('#fff4e2'), emissiveIntensity: 0 })) as THREE.MeshStandardMaterial;
  {
    const xs = [-4.75, -1.75, 1.25, 4.25];
    const zs = [-3.6, -1.2, 1.2, 3.6];
    const n = xs.length * zs.length;
    const housing = new THREE.InstancedMesh(reg.g(new THREE.BoxGeometry(0.62, 0.05, 0.2)), dark, n);
    const panel = new THREE.InstancedMesh(reg.g(new THREE.PlaneGeometry(0.58, 0.16).rotateX(Math.PI / 2)), lampMat, n);
    const m4 = new THREE.Matrix4();
    let i = 0;
    xs.forEach((x) =>
      zs.forEach((z) => {
        m4.makeTranslation(x, CHORD_Y - 0.1, z);
        housing.setMatrixAt(i, m4);
        m4.makeTranslation(x, CHORD_Y - 0.126, z);
        panel.setMatrixAt(i, m4);
        i++;
      }),
    );
    housing.instanceMatrix.needsUpdate = true;
    panel.instanceMatrix.needsUpdate = true;
    group.add(housing, panel);
  }

  /* ---- sliding hangar doors (four leaves on two tracks, parking outside the side walls) ---- */
  const doorTex = claddingTexture(true);
  doorTex.repeat.set(2, HG.DOOR_H / 0.8);
  textures.push(doorTex);
  const doorMat = std({ map: doorTex, color: '#a7b1bd', metalness: 0.4, roughness: 0.55 });
  const doors: Hangar['doors'] = [];
  const leafW = (2 * HZ) / 4;
  [-1.5, -0.5, 0.5, 1.5].forEach((k) => {
    const inner = Math.abs(k) < 1;
    const leaf = new THREE.Group();
    box(leaf, 0.08, HG.DOOR_H - 0.04, leafW + 0.04, doorMat, 0, (HG.DOOR_H - 0.04) / 2, 0);
    box(leaf, 0.1, 0.06, leafW + 0.04, dark, 0, 0.03, 0);
    box(leaf, 0.1, 0.05, leafW + 0.04, std({ color: '#f59e0b', roughness: 0.5 }), 0, 1.1, 0);
    leaf.position.x = X1 + (inner ? 0.02 : 0.16);
    const zc = k * leafW;
    leaf.position.z = zc;
    group.add(leaf);
    doors.push({ mesh: leaf, zClosed: zc, zOpen: Math.sign(k) * (HZ + leafW / 2 + (inner ? 0.25 : 0.1)) });
  });

  /* ---- outside: apron and sky ---- */
  {
    const apron = new THREE.Mesh(reg.g(new THREE.PlaneGeometry(160, 160)), std({ color: '#9ea4aa', roughness: 0.95 }));
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(X1 + 80, -0.002, 0);
    apron.receiveShadow = true;
    group.add(apron);
    const st = skyTexture();
    textures.push(st);
    const sky = new THREE.Mesh(reg.g(new THREE.PlaneGeometry(260, 70)), reg.m(new THREE.MeshBasicMaterial({ map: st, fog: false })));
    sky.position.set(X1 + 78, 24, 0);
    sky.rotation.y = -Math.PI / 2;
    group.add(sky);
  }

  /* ---- overhead travelling crane (bridge moves along x) ---- */
  const bridge = new THREE.Group();
  {
    box(bridge, 0.22, 0.2, 2 * HZ - 0.6, yellow, 0, HG.CRANE_Y, 0);
    ([1, -1] as const).forEach((s) => box(bridge, 0.5, 0.16, 0.2, yellow, 0, HG.CRANE_Y + 0.02, s * (HZ - 0.4)));
    box(bridge, 0.34, 0.14, 0.3, dark, 0, HG.CRANE_Y - 0.17, 0); // trolley hoist
    bridge.position.x = HG.CRANE_X;
    group.add(bridge);
  }

  /* ---- paint / inspection gantry on floor rails ---- */
  const gantry = new THREE.Group();
  {
    const white = std({ color: '#e7ebf0', metalness: 0.3, roughness: 0.5 });
    const orange = std({ color: '#f97316', metalness: 0.2, roughness: 0.5 });
    ([1, -1] as const).forEach((s) => {
      box(gantry, 0.18, 2.12, 0.26, white, 0, 1.06, s * 2.78);
      box(gantry, 0.34, 0.1, 0.36, dark, 0, 0.05, s * 2.78);
      box(gantry, 0.185, 0.12, 0.265, orange, 0, 1.5, s * 2.78);
    });
    box(gantry, 0.3, 0.24, 5.84, white, 0, 2.18, 0);
    box(gantry, 0.31, 0.05, 5.85, orange, 0, 2.08, 0);
    const nozzle = new THREE.InstancedMesh(reg.g(new THREE.CylinderGeometry(0.018, 0.026, 0.1, 10)), dark, 13);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < 13; i++) {
      m4.makeTranslation(0, 2.0, -2.4 + i * 0.4);
      nozzle.setMatrixAt(i, m4);
    }
    nozzle.instanceMatrix.needsUpdate = true;
    gantry.add(nozzle);
    gantry.position.x = HG.GANTRY_PARK;
    group.add(gantry);
    // floor rails
    ([1, -1] as const).forEach((s) => box(group, 11.5, 0.015, 0.06, steel, -0.3, 0.008, s * 2.78, false));
  }

  /* ---- floor markings ---- */
  {
    const paint = std({ color: '#f2c200', roughness: 0.55 });
    const line = (x0: number, z0: number, x1: number, z1: number, w = 0.045) => {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const m = new THREE.Mesh(reg.g(new THREE.PlaneGeometry(len, w)), paint);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = -Math.atan2(z1 - z0, x1 - x0);
      m.position.set((x0 + x1) / 2, 0.003, (z0 + z1) / 2);
      m.receiveShadow = true;
      group.add(m);
    };
    line(-3.4, -3.1, 3.4, -3.1);
    line(-3.4, 3.1, 3.4, 3.1);
    line(-3.4, -3.1, -3.4, 3.1);
    line(3.4, -3.1, 3.4, 3.1);
    for (let x = -3.2; x < 3.2; x += 0.5) line(x, 0, x + 0.28, 0, 0.03);
    line(X0 + 0.3, -5.2, X1 - 0.3, -5.2, 0.06);
    line(X0 + 0.3, 5.2, X1 - 0.3, 5.2, 0.06);
  }

  /* ---- racking with crated parts along the back wall, tool cabinets along the side ---- */
  {
    const upright = std({ color: '#ea580c', metalness: 0.4, roughness: 0.5 });
    const beam = std({ color: '#1d4ed8', metalness: 0.4, roughness: 0.5 });
    const crate = std({ color: '#a47a4a', roughness: 0.85 });
    const r = rng(9);
    [-3.6, 0, 3.6].forEach((zc) => {
      [-1.4, 1.4].forEach((dz) => box(group, 0.06, 1.9, 0.06, upright, X0 + 0.6, 0.95, zc + dz));
      [-1.4, 1.4].forEach((dz) => box(group, 0.06, 1.9, 0.06, upright, X0 + 1.2, 0.95, zc + dz));
      [0.05, 0.7, 1.35].forEach((y) => {
        ([0.6, 1.2] as const).forEach((dx) => box(group, 0.05, 0.07, 2.8, beam, X0 + dx, y + 0.04, zc));
        for (let k = 0; k < 3; k++) {
          const h = 0.25 + r() * 0.25;
          box(group, 0.5, h, 0.7, crate, X0 + 0.9, y + 0.08 + h / 2, zc - 0.95 + k * 0.95);
        }
      });
    });
    const red = std({ color: '#b91c1c', metalness: 0.4, roughness: 0.45 });
    for (let i = 0; i < 5; i++) box(group, 0.5, 0.85, 0.4, red, -3.5 + i * 0.55, 0.425, -HZ + 0.3);
    // work platform with stairs beside the aft fuselage (left side)
    const deckY = 0.6;
    const px = -1.35;
    const pz = -0.98;
    box(group, 0.5, 0.03, 0.34, yellow, px, deckY, pz);
    [-0.23, 0.23].forEach((dx) => [-0.15, 0.15].forEach((dz) => box(group, 0.03, deckY, 0.03, yellow, px + dx, deckY / 2, pz + dz)));
    [-0.23, 0.23].forEach((dx) => box(group, 0.02, 0.3, 0.02, yellow, px + dx, deckY + 0.16, pz - 0.15));
    box(group, 0.48, 0.02, 0.02, yellow, px, deckY + 0.3, pz - 0.15);
    for (let k = 0; k < 6; k++) box(group, 0.5, 0.02, 0.09, steel, px, 0.1 * (k + 0.5), pz - 0.62 + k * 0.08);
  }

  return { group, lampMat, doors, shell, crane: { bridge, trolleyY: HG.CRANE_Y - 0.24 }, gantry, floorTex: (() => {
    const f = floorTexture();
    textures.push(f);
    return f;
  })(), textures };
}

/* ---- movable assembly tooling ---- */

/** fuselage cradle: saddle of radius r whose lowest point sits at height `top` (local origin on the floor) */
export function makeCradle(reg: Registry, top: number, r: number, mat: THREE.Material, dark: THREE.Material) {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(reg.g(geo), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
    return mesh;
  };
  const axis = top + r + 0.012;
  const arc = 0.62 * Math.PI;
  const saddle = new THREE.TorusGeometry(r + 0.012, 0.022, 6, 24, arc);
  saddle.rotateZ(-Math.PI / 2 - arc / 2);
  saddle.rotateY(Math.PI / 2);
  add(saddle, mat, 0, axis, 0);
  const zp = (r + 0.012) * Math.sin(arc / 2) * 0.82;
  const yTop = axis - Math.sqrt(Math.max(0, (r + 0.012) ** 2 - zp * zp));
  [1, -1].forEach((s) => add(new THREE.BoxGeometry(0.06, yTop - 0.05, 0.05), mat, 0, 0.05 + (yTop - 0.05) / 2, s * zp));
  add(new THREE.BoxGeometry(0.16, 0.05, 2 * zp + 0.16), mat, 0, 0.05, 0);
  [1, -1].forEach((s) => [1, -1].forEach((t) => add(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 12).rotateX(Math.PI / 2), dark, t * 0.06, 0.022, s * (zp + 0.05))));
  return g;
}

/** wing jig: base frame on casters with pads at the given (z, height) stations, local origin on the floor */
export function makeWingJig(reg: Registry, pads: { z: number; h: number; x: number }[], mat: THREE.Material, dark: THREE.Material) {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(reg.g(geo), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
    return mesh;
  };
  const zs = pads.map((p) => p.z);
  const z0 = Math.min(...zs) - 0.15;
  const z1 = Math.max(...zs) + 0.15;
  const xs = pads.map((p) => p.x);
  const xm = (Math.min(...xs) + Math.max(...xs)) / 2;
  add(new THREE.BoxGeometry(0.12, 0.05, z1 - z0), mat, xm, 0.05, (z0 + z1) / 2);
  const posts: THREE.Mesh[] = [];
  pads.forEach((p) => {
    add(new THREE.BoxGeometry(Math.abs(p.x - xm) + 0.08, 0.04, 0.08), mat, (p.x + xm) / 2, 0.05, p.z);
    const post = add(new THREE.BoxGeometry(0.05, 1, 0.05), mat, p.x, 0, p.z);
    post.userData.h = p.h;
    posts.push(post);
    const pad = add(new THREE.BoxGeometry(0.16, 0.025, 0.1), dark, p.x, p.h - 0.0125, p.z);
    post.userData.pad = pad;
  });
  [z0 + 0.05, z1 - 0.05].forEach((z) => add(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 12).rotateX(Math.PI / 2), dark, xm, 0.022, z));
  /** lower (0) to raised (1) */
  const setLift = (u: number) => {
    posts.forEach((post) => {
      const h = (post.userData.h as number) - 0.07 * (1 - u);
      post.scale.y = h - 0.075;
      post.position.y = 0.075 + (h - 0.075) / 2;
      (post.userData.pad as THREE.Mesh).position.y = h - 0.0125;
    });
  };
  setLift(1);
  return { group: g, setLift };
}

/** low engine transport stand with side cradle arms gripping the nacelle at height `axis` */
export function makeEngineStand(reg: Registry, axis: number, r: number, mat: THREE.Material, dark: THREE.Material) {
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(reg.g(geo), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
    return mesh;
  };
  [1, -1].forEach((s) => {
    add(new THREE.BoxGeometry(0.62, 0.025, 0.05), mat, 0, 0.03, s * (r + 0.07));
    add(new THREE.BoxGeometry(0.06, axis - 0.03, 0.035), mat, 0.12, 0.03 + (axis - 0.03) / 2, s * (r + 0.03));
    add(new THREE.BoxGeometry(0.06, axis - 0.03, 0.035), mat, -0.12, 0.03 + (axis - 0.03) / 2, s * (r + 0.03));
    add(new THREE.BoxGeometry(0.3, 0.03, 0.04), dark, 0, axis, s * (r + 0.015));
    [1, -1].forEach((t) => add(new THREE.CylinderGeometry(0.016, 0.016, 0.02, 10).rotateX(Math.PI / 2), dark, t * 0.26, 0.016, s * (r + 0.07)));
  });
  return g;
}
