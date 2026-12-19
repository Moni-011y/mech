import * as THREE from 'three';
import type { Registry } from './build';
import { taxiwayGeometry } from './airfield';

/* Life around the airfield: a perimeter service road with moving ground vehicles, trees, a control tower,
   a swaying windsock, taxiway edge lights and drifting clouds. Everything is generated locally. */

function rngf(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function cvs(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, g: c.getContext('2d')! };
}

/** soft round puff: used for clouds and for dust */
export function puffTexture(): THREE.CanvasTexture {
  const { c, g } = cvs(128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.45, 'rgba(255,255,255,0.62)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function sockTexture(): THREE.CanvasTexture {
  const { c, g } = cvs(128, 32);
  for (let i = 0; i < 5; i++) {
    g.fillStyle = i % 2 ? '#ffffff' : '#f97316';
    g.fillRect(i * 26, 0, 26, 32);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const SX = 19.6;
const SZ = 9.8;
const SR = 3.4;
function serviceCurve() {
  const pts: THREE.Vector3[] = [];
  const corner = (cx: number, cz: number, a0: number) => {
    for (let i = 0; i <= 8; i++) {
      const a = a0 + (i / 8) * (Math.PI / 2);
      pts.push(new THREE.Vector3(cx + Math.cos(a) * SR, 0, cz + Math.sin(a) * SR));
    }
  };
  corner(SX - SR, SZ - SR, 0);
  corner(-(SX - SR), SZ - SR, Math.PI / 2);
  corner(-(SX - SR), -(SZ - SR), Math.PI);
  corner(SX - SR, -(SZ - SR), Math.PI * 1.5);
  return new THREE.CatmullRomCurve3(pts, true, 'centripetal');
}

export interface Life {
  group: THREE.Group;
  update: (t: number) => void;
}

export function makeLife(reg: Registry, taxiCurve: THREE.Curve<THREE.Vector3>, taxiTex: THREE.Texture, textures: THREE.Texture[]): Life {
  const group = new THREE.Group();
  const std = (o: THREE.MeshStandardMaterialParameters) => reg.m(new THREE.MeshStandardMaterial(o));
  const mesh = (p: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(reg.g(geo), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    p.add(m);
    return m;
  };
  const box = (p: THREE.Object3D, w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number) => mesh(p, new THREE.BoxGeometry(w, h, d), mat, x, y, z);
  const tyre = std({ color: '#15181c', roughness: 0.95 });
  const hub = std({ color: '#aab3bf', roughness: 0.4, metalness: 0.8 });
  const glass = std({ color: '#243447', roughness: 0.1, metalness: 0.6 });
  const white = std({ color: '#f1f4f8', roughness: 0.4, metalness: 0.3 });
  const grey = std({ color: '#4a525d', roughness: 0.7, metalness: 0.4 });
  const amberLamp = reg.m(new THREE.MeshBasicMaterial({ color: '#ffb020' }));
  const wheelAt = (p: THREE.Object3D, r: number, x: number, z: number) => {
    const t = mesh(p, new THREE.CylinderGeometry(r, r, r * 0.8, 18), tyre, x, r, z);
    t.rotation.x = Math.PI / 2;
    const h = mesh(p, new THREE.CylinderGeometry(r * 0.55, r * 0.55, r * 0.84, 12), hub, x, r, z);
    h.rotation.x = Math.PI / 2;
  };

  /* service road */
  const road = serviceCurve();
  const roadGeo = taxiwayGeometry(road, 0.3, 0.011, 0, 1, 260, 2.4).geo;
  const roadMesh = new THREE.Mesh(reg.g(roadGeo), std({ map: taxiTex, roughness: 0.95 }));
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  /* vehicles (local +x is forward) */
  const fuelTruck = () => {
    const g = new THREE.Group();
    box(g, 1.0, 0.07, 0.3, grey, 0, 0.13, 0);
    box(g, 0.26, 0.24, 0.32, white, 0.36, 0.29, 0);
    box(g, 0.01, 0.11, 0.26, glass, 0.495, 0.33, 0);
    [1, -1].forEach((s) => box(g, 0.13, 0.09, 0.01, glass, 0.38, 0.33, s * 0.162));
    const tank = mesh(g, new THREE.CylinderGeometry(0.15, 0.15, 0.62, 24), white, -0.14, 0.32, 0);
    tank.rotation.z = Math.PI / 2;
    const band = mesh(g, new THREE.CylinderGeometry(0.152, 0.152, 0.08, 24), std({ color: '#e11d2e', roughness: 0.5 }), -0.14, 0.32, 0);
    band.rotation.z = Math.PI / 2;
    mesh(g, new THREE.SphereGeometry(0.03, 10, 8), amberLamp, 0.36, 0.44, 0);
    [0.36, -0.12, -0.32].forEach((x) => [1, -1].forEach((s) => wheelAt(g, 0.07, x, s * 0.17)));
    g.scale.setScalar(0.75);
    return g;
  };
  const tug = () => {
    const g = new THREE.Group();
    const yellow = std({ color: '#fbbf24', roughness: 0.5, metalness: 0.2 });
    box(g, 0.34, 0.1, 0.24, yellow, 0, 0.13, 0);
    box(g, 0.18, 0.18, 0.22, yellow, 0.04, 0.27, 0);
    box(g, 0.01, 0.09, 0.2, glass, 0.131, 0.29, 0);
    box(g, 0.2, 0.02, 0.24, grey, 0.04, 0.37, 0);
    mesh(g, new THREE.SphereGeometry(0.022, 10, 8), amberLamp, 0.0, 0.4, 0);
    [0.1, -0.1].forEach((x) => [1, -1].forEach((s) => wheelAt(g, 0.06, x, s * 0.15)));
    g.scale.setScalar(0.8);
    return g;
  };
  const cart = (seed: number) => {
    const g = new THREE.Group();
    box(g, 0.5, 0.04, 0.3, grey, 0, 0.12, 0);
    const r = rngf(seed);
    const cols = ['#c2410c', '#1d4ed8', '#15803d', '#7c3aed', '#b45309'];
    for (let i = 0; i < 4; i++) {
      const h = 0.07 + r() * 0.07;
      box(g, 0.1, h, 0.1 + r() * 0.05, std({ color: cols[Math.floor(r() * cols.length)], roughness: 0.8 }), -0.17 + i * 0.115, 0.14 + h / 2, (r() - 0.5) * 0.1);
    }
    [0.17, -0.17].forEach((x) => [1, -1].forEach((s) => wheelAt(g, 0.045, x, s * 0.16)));
    g.scale.setScalar(0.8);
    return g;
  };
  const van = () => {
    const g = new THREE.Group();
    box(g, 0.55, 0.22, 0.27, white, -0.03, 0.22, 0);
    box(g, 0.18, 0.15, 0.27, white, 0.3, 0.185, 0);
    box(g, 0.01, 0.08, 0.23, glass, 0.391, 0.22, 0);
    box(g, 0.56, 0.03, 0.275, std({ color: '#2563eb', roughness: 0.5 }), -0.03, 0.2, 0);
    mesh(g, new THREE.SphereGeometry(0.022, 10, 8), amberLamp, 0.0, 0.35, 0);
    [0.24, -0.2].forEach((x) => [1, -1].forEach((s) => wheelAt(g, 0.06, x, s * 0.15)));
    g.scale.setScalar(0.85);
    return g;
  };
  const roadLen = road.getLength();
  const vehicles: { g: THREE.Group; u0: number; speed: number }[] = [];
  const addV = (g: THREE.Group, u0: number, speed: number) => {
    group.add(g);
    vehicles.push({ g, u0, speed });
  };
  addV(fuelTruck(), 0.04, 0.0042);
  addV(van(), 0.52, 0.0046);
  const tugSpeed = 0.0036;
  addV(tug(), 0.78, tugSpeed);
  addV(cart(2), 0.78 - 0.55 / roadLen, tugSpeed);
  addV(cart(3), 0.78 - 1.1 / roadLen, tugSpeed);
  addV(cart(4), 0.78 - 1.65 / roadLen, tugSpeed);

  /* trees on the grass around the apron */
  const r = rngf(21);
  const TREES = 90;
  const trunk = new THREE.InstancedMesh(reg.g(new THREE.CylinderGeometry(0.05, 0.08, 0.5, 6)), std({ color: '#6b4a2e', roughness: 1 }), TREES);
  const leaf = new THREE.InstancedMesh(reg.g(new THREE.IcosahedronGeometry(0.42, 1)), std({ color: '#ffffff', roughness: 0.9, flatShading: true }), TREES * 2);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const col = new THREE.Color();
  let ti = 0;
  while (ti < TREES) {
    const x = (r() - 0.5) * 150;
    const z = (r() - 0.5) * 90;
    if (Math.abs(x) < 28 && Math.abs(z) < 16) continue;
    const s = 0.8 + r() * 0.9;
    q.setFromEuler(new THREE.Euler(0, r() * 6.28, 0));
    m4.compose(new THREE.Vector3(x, 0.25 * s, z), q, new THREE.Vector3(s, s, s));
    trunk.setMatrixAt(ti, m4);
    m4.compose(new THREE.Vector3(x, 0.72 * s, z), q, new THREE.Vector3(s, s * 0.9, s));
    leaf.setMatrixAt(ti * 2, m4);
    leaf.setColorAt(ti * 2, col.setHSL(0.27 + r() * 0.06, 0.45, 0.3 + r() * 0.1));
    m4.compose(new THREE.Vector3(x + 0.05 * s, 1.02 * s, z), q, new THREE.Vector3(s * 0.7, s * 0.7, s * 0.7));
    leaf.setMatrixAt(ti * 2 + 1, m4);
    leaf.setColorAt(ti * 2 + 1, col.setHSL(0.28 + r() * 0.06, 0.5, 0.34 + r() * 0.1));
    ti++;
  }
  trunk.instanceMatrix.needsUpdate = true;
  leaf.instanceMatrix.needsUpdate = true;
  if (leaf.instanceColor) leaf.instanceColor.needsUpdate = true;
  group.add(trunk, leaf);

  /* control tower */
  const tower = new THREE.Group();
  const conc = std({ color: '#cfd5dc', roughness: 0.8, metalness: 0.1 });
  box(tower, 1.3, 0.5, 1.3, conc, 0, 0.25, 0);
  mesh(tower, new THREE.CylinderGeometry(0.26, 0.34, 3.0, 20), conc, 0, 1.9, 0);
  mesh(tower, new THREE.CylinderGeometry(0.85, 0.58, 0.52, 20), std({ color: '#7fb0dc', roughness: 0.08, metalness: 0.5, transparent: true, opacity: 0.85 }), 0, 3.66, 0);
  mesh(tower, new THREE.CylinderGeometry(0.9, 0.9, 0.07, 20), std({ color: '#5b6573', roughness: 0.6, metalness: 0.5 }), 0, 3.96, 0);
  mesh(tower, new THREE.CylinderGeometry(0.015, 0.015, 0.7, 8), grey, 0, 4.35, 0);
  mesh(tower, new THREE.SphereGeometry(0.04, 10, 8), reg.m(new THREE.MeshBasicMaterial({ color: '#ff2a2a' })), 0, 4.72, 0);
  tower.position.set(-25.5, 0, 5.5);
  group.add(tower);

  /* windsock */
  const wind = new THREE.Group();
  mesh(wind, new THREE.CylinderGeometry(0.02, 0.025, 1.1, 8), grey, 0, 0.55, 0);
  const sockPivot = new THREE.Group();
  sockPivot.position.set(0, 1.08, 0);
  const st = sockTexture();
  textures.push(st);
  const sockGeo = reg.g(new THREE.CylinderGeometry(0.14, 0.05, 0.62, 14, 5, true));
  sockGeo.rotateZ(-Math.PI / 2);
  sockGeo.translate(0.31, 0, 0);
  const sock = new THREE.Mesh(sockGeo, std({ map: st, roughness: 0.8, side: THREE.DoubleSide }));
  sock.castShadow = true;
  sockPivot.add(sock);
  wind.add(sockPivot);
  wind.position.set(23.8, 0, -3.5);
  group.add(wind);

  /* taxiway edge lights */
  const LIGHTS = 130;
  const lampGeo = reg.g(new THREE.SphereGeometry(0.035, 8, 6));
  const P = new THREE.Vector3();
  const T = new THREE.Vector3();
  const samples = Array.from({ length: 240 }, (_, i) => taxiCurve.getPointAt(i / 240));
  const padCentres = Array.from({ length: 10 }, (_, k) => taxiCurve.getPointAt(0.1 * k));
  const spots: THREE.Vector3[] = [];
  for (let i = 0; i < LIGHTS; i++) {
    const u = i / LIGHTS;
    taxiCurve.getPointAt(u, P);
    taxiCurve.getTangentAt(u, T);
    [1, -1].forEach((s) => {
      const x = P.x + T.z * s * 0.52;
      const z = P.z - T.x * s * 0.52;
      // skip lights that would sit on a landing pad or on the other half of the figure-eight
      if (padCentres.some((c) => Math.hypot(c.x - x, c.z - z) < 1.55)) return;
      let crossing = false;
      samples.forEach((q, j) => {
        const du = Math.min(Math.abs(j / 240 - u), 1 - Math.abs(j / 240 - u));
        if (du > 0.05 && Math.hypot(q.x - x, q.z - z) < 0.62) crossing = true;
      });
      if (!crossing) spots.push(new THREE.Vector3(x, 0.04, z));
    });
  }
  const edge = new THREE.InstancedMesh(lampGeo, reg.m(new THREE.MeshBasicMaterial({ color: '#3b82f6' })), Math.max(1, spots.length));
  spots.forEach((v, i) => {
    m4.compose(v, new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
    edge.setMatrixAt(i, m4);
  });
  edge.instanceMatrix.needsUpdate = true;
  group.add(edge);

  /* clouds */
  const puff = puffTexture();
  textures.push(puff);
  const clouds: { s: THREE.Sprite; x0: number; speed: number }[] = [];
  const cr = rngf(77);
  for (let c = 0; c < 11; c++) {
    const cx = (cr() - 0.5) * 150;
    const cy = 13 + cr() * 8;
    const cz = -50 + cr() * 60;
    const sp = 0.25 + cr() * 0.3;
    for (let k = 0; k < 4; k++) {
      const mat = reg.m(new THREE.SpriteMaterial({ map: puff, transparent: true, opacity: 0.55 + cr() * 0.3, depthWrite: false, fog: false }));
      const s = new THREE.Sprite(mat);
      const w = 9 + cr() * 9;
      s.scale.set(w, w * 0.45, 1);
      s.position.set(cx + (k - 1.5) * 5 + cr() * 2, cy + cr() * 1.2, cz + cr() * 3);
      group.add(s);
      clouds.push({ s, x0: s.position.x, speed: sp });
    }
  }

  const update = (t: number) => {
    vehicles.forEach((v) => {
      const u = (((v.u0 + t * v.speed) % 1) + 1) % 1;
      road.getPointAt(u, P);
      road.getTangentAt(u, T);
      v.g.position.set(P.x, 0, P.z);
      v.g.rotation.y = Math.atan2(-T.z, T.x);
    });
    sockPivot.rotation.y = 0.5 + 0.12 * Math.sin(t * 0.9);
    sockPivot.rotation.z = -0.12 + 0.14 * Math.sin(t * 2.1 + 1);
    clouds.forEach((c) => {
      c.s.position.x = ((c.x0 + t * c.speed + 80) % 160) - 80;
    });
  };
  return { group, update };
}
