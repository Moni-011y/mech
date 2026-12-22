import * as THREE from 'three';

/* Procedural centrifugal water pump shared by the lesson 1.1 film, the product cards and the simple-vs-complex view.
   Pump axis along x at y = AXIS_Y; base plate on y = 0. Generated locally from three.js geometry. */

export type V3 = [number, number, number];
export const AXIS_Y = 0.75;

/* ---------------------------------------------------------------- geometry */

/** lathe a profile given as [radius, x] pairs around the x axis */
function latheX(pts: [number, number][], seg = 64) {
  const g = new THREE.LatheGeometry(
    pts.map(([r, x]) => new THREE.Vector2(r, x)),
    seg,
  );
  g.rotateZ(-Math.PI / 2);
  return g;
}
/** cylinder along x */
function cylX(r: number, len: number, seg = 48) {
  const g = new THREE.CylinderGeometry(r, r, len, seg);
  g.rotateZ(Math.PI / 2);
  return g;
}

/** volute: a tube on a growing spiral around the x axis, ending tangentially upwards in the discharge */
export const VOL = { X: 0.47, TH1: -Math.PI / 2, TURN: 1.9 * Math.PI };
export const volR = (u: number) => 0.38 + 0.12 * u;
export const volT = (u: number) => 0.045 + 0.105 * u;
function voluteGeometry() {
  const N = 120;
  const M = 28;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const th = VOL.TH1 - VOL.TURN * (1 - u);
    const R = volR(u);
    const rt = volT(u);
    const er = new THREE.Vector3(0, Math.cos(th), Math.sin(th));
    for (let j = 0; j <= M; j++) {
      const ph = (j / M) * Math.PI * 2;
      const p = new THREE.Vector3(VOL.X + rt * Math.cos(ph), 0, 0).addScaledVector(er, R + rt * Math.sin(ph));
      pos.push(p.x, p.y, p.z);
    }
  }
  for (let i = 0; i < N; i++)
    for (let j = 0; j < M; j++) {
      const a = i * (M + 1) + j;
      const b = a + M + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** one backward-curved impeller vane, as a thin extruded strip in the y-z plane, depth along x */
function vaneGeometry(phase: number) {
  const pts: THREE.Vector2[] = [];
  const back: THREE.Vector2[] = [];
  const S = 24;
  for (let i = 0; i <= S; i++) {
    const r = 0.075 + (0.215 * i) / S;
    const a = phase - 3.1 * (r - 0.075);
    const w = 0.007 + 0.004 * (1 - i / S);
    const n = new THREE.Vector2(Math.cos(a), Math.sin(a));
    const tng = new THREE.Vector2(-Math.sin(a), Math.cos(a));
    const c = n.clone().multiplyScalar(r);
    pts.push(c.clone().addScaledVector(tng, w));
    back.unshift(c.clone().addScaledVector(tng, -w));
  }
  const shape = new THREE.Shape([...pts, ...back]);
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.062, bevelEnabled: false, curveSegments: 1 });
  // shape x,y -> world y,z ; extrude z -> world x
  g.rotateY(Math.PI / 2);
  g.rotateX(Math.PI / 2);
  return g;
}

/* ---------------------------------------------------------------- model */

export function buildPump() {
  const geos: THREE.BufferGeometry[] = [];
  const G = <T extends THREE.BufferGeometry>(g: T) => (geos.push(g), g);
  const mats: THREE.Material[] = [];
  const Mt = <T extends THREE.Material>(m: T) => (mats.push(m), m);

  // world clip plane for the cutaway: keeps z <= constant
  const cut = new THREE.Plane(new THREE.Vector3(0, 0, -1), 10);
  const paint = Mt(new THREE.MeshPhysicalMaterial({ color: '#1d4f9c', roughness: 0.38, metalness: 0.12, clearcoat: 0.55, clearcoatRoughness: 0.3, side: THREE.DoubleSide, clippingPlanes: [cut], clipShadows: true }));
  // the inside of the castings shows red-oxide primer where the cutaway opens them
  paint.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(0.47, 0.17, 0.11);');
  };
  paint.customProgramCacheKey = () => 'pump-paint-primer';
  const steel = Mt(new THREE.MeshStandardMaterial({ color: '#cfd6de', metalness: 1, roughness: 0.22 }));
  const darkSteel = Mt(new THREE.MeshStandardMaterial({ color: '#7d8792', metalness: 1, roughness: 0.35 }));
  const bronze = Mt(new THREE.MeshStandardMaterial({ color: '#b98245', metalness: 1, roughness: 0.3 }));
  const baseMat = Mt(new THREE.MeshStandardMaterial({ color: '#2a3038', metalness: 0.35, roughness: 0.55 }));
  const machined = Mt(new THREE.MeshStandardMaterial({ color: '#b9c2cc', metalness: 1, roughness: 0.3, clippingPlanes: [cut] }));
  const water = Mt(new THREE.MeshStandardMaterial({ color: '#7dd3fc', emissive: new THREE.Color('#38bdf8'), emissiveIntensity: 1.6, roughness: 0.2 }));

  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, p?: V3) => {
    const o = new THREE.Mesh(G(g), m);
    o.castShadow = true;
    o.receiveShadow = true;
    if (p) o.position.set(...p);
    parent.add(o);
    return o;
  };

  const root = new THREE.Group();

  /* base plate with anchor bolts */
  const base = new THREE.Group();
  mesh(new THREE.BoxGeometry(2.3, 0.06, 0.66), baseMat, base, [-0.15, 0.03, 0]);
  const bolt = new THREE.CylinderGeometry(0.018, 0.018, 0.05, 6);
  for (const x of [-1.15, 0.85]) for (const z of [-0.27, 0.27]) mesh(bolt.clone(), darkSteel, base, [x, 0.085, z]);
  root.add(base);

  /* bearing frame: housing barrel, end caps, foot and ribs (axis frame at y = AXIS_Y) */
  const frame = new THREE.Group();
  frame.position.y = AXIS_Y;
  mesh(latheX([[0.06, -0.95], [0.19, -0.95], [0.19, -0.9], [0.165, -0.88], [0.165, 0.06], [0.2, 0.08], [0.2, 0.14], [0.06, 0.14]]), paint, frame);
  mesh(new THREE.BoxGeometry(0.86, 0.06, 0.44), paint, frame, [-0.42, -AXIS_Y + 0.09, 0]);
  mesh(new THREE.BoxGeometry(0.62, AXIS_Y - 0.2, 0.08), paint, frame, [-0.42, -(AXIS_Y - 0.2) / 2 - 0.06, 0]);
  for (const x of [-0.78, -0.06]) mesh(new THREE.BoxGeometry(0.05, AXIS_Y - 0.2, 0.34), paint, frame, [x, -(AXIS_Y - 0.2) / 2 - 0.06, 0]);
  // adapter cone towards the casing
  mesh(latheX([[0.2, 0.14], [0.28, 0.3], [0.28, 0.34], [0.06, 0.34]]), paint, frame);
  root.add(frame);

  /* rotating assembly: shaft (with coupling hub and key), two bearings, impeller */
  const rotor = new THREE.Group();
  rotor.position.y = AXIS_Y;
  const shaft = new THREE.Group();
  mesh(cylX(0.05, 1.5), steel, shaft, [-0.38, 0, 0]);
  mesh(cylX(0.04, 0.2), steel, shaft, [0.46, 0, 0]);
  mesh(latheX([[0.05, -1.25], [0.11, -1.25], [0.11, -1.1], [0.05, -1.1]]), darkSteel, shaft);
  mesh(new THREE.BoxGeometry(0.12, 0.018, 0.022), darkSteel, shaft, [-1.0, 0.05, 0]);
  rotor.add(shaft);

  const bearing = (x: number) => {
    const b = new THREE.Group();
    b.position.x = x;
    mesh(latheX([[0.05, -0.025], [0.066, -0.025], [0.066, 0.025], [0.05, 0.025]], 48), steel, b);
    mesh(latheX([[0.104, -0.025], [0.122, -0.025], [0.122, 0.025], [0.104, 0.025]], 48), steel, b);
    const ball = new THREE.SphereGeometry(0.02, 16, 12);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      mesh(ball.clone(), machined, b, [0, Math.cos(a) * 0.085, Math.sin(a) * 0.085]);
    }
    return b;
  };
  const bearings = [bearing(-0.76), bearing(-0.04)];
  bearings.forEach((b) => rotor.add(b));

  const impeller = new THREE.Group();
  impeller.position.x = VOL.X;
  mesh(latheX([[0.04, -0.06], [0.07, -0.06], [0.075, -0.035], [0.3, -0.03], [0.3, -0.018], [0.07, -0.012], [0.04, -0.012]]), bronze, impeller);
  for (let i = 0; i < 6; i++) mesh(vaneGeometry((i / 6) * Math.PI * 2), bronze, impeller, [-0.018, 0, 0]);
  mesh(latheX([[0.115, 0.044], [0.13, 0.044], [0.3, 0.036], [0.3, 0.05], [0.13, 0.058], [0.115, 0.07]]), bronze, impeller);
  mesh(latheX([[0.0, 0.0], [0.045, 0.0], [0.03, 0.05], [0.0, 0.06]], 32), darkSteel, impeller);
  rotor.add(impeller);
  root.add(rotor);

  /* volute casing with back plate, discharge nozzle and support foot */
  const casing = new THREE.Group();
  casing.position.y = AXIS_Y;
  mesh(voluteGeometry(), paint, casing);
  mesh(latheX([[0.06, 0.34], [0.42, 0.34], [0.44, 0.37], [0.44, 0.4], [0.06, 0.4]]), paint, casing);
  const dz = -volR(1);
  const dr = volT(1);
  mesh(new THREE.CylinderGeometry(dr * 0.92, dr, 0.62, 40, 1, true), paint, casing, [VOL.X, 0.31, dz]);
  const flange = new THREE.CylinderGeometry(dr + 0.07, dr + 0.07, 0.035, 40);
  mesh(flange, machined, casing, [VOL.X, 0.62, dz]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 6), darkSteel, casing, [VOL.X + Math.cos(a) * (dr + 0.045), 0.64, dz + Math.sin(a) * (dr + 0.045)]);
  }
  mesh(new THREE.BoxGeometry(0.3, AXIS_Y - 0.66, 0.36), paint, casing, [VOL.X, -(AXIS_Y + 0.6) / 2 + 0.03, 0]);
  root.add(casing);

  /* suction cover with axial nozzle and bolted flange */
  const cover = new THREE.Group();
  cover.position.y = AXIS_Y;
  mesh(latheX([[0.12, 0.555], [0.44, 0.555], [0.44, 0.6], [0.14, 0.63], [0.12, 0.63]]), paint, cover);
  mesh(latheX([[0.105, 0.6], [0.125, 0.6], [0.125, 0.92], [0.105, 0.92]]), paint, cover);
  mesh(latheX([[0.105, 0.92], [0.2, 0.92], [0.2, 0.955], [0.105, 0.955]]), machined, cover);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const b = new THREE.CylinderGeometry(0.013, 0.013, 0.05, 6);
    b.rotateZ(Math.PI / 2);
    mesh(b, darkSteel, cover, [0.62, Math.cos(a) * 0.4, Math.sin(a) * 0.4]);
  }
  root.add(cover);

  /* water: small glowing droplets carried through suction, impeller, volute and discharge */
  const DROPS = 150;
  const drops = new THREE.InstancedMesh(G(new THREE.SphereGeometry(0.011, 10, 8)), water, DROPS);
  drops.frustumCulled = false;
  const seed = Array.from({ length: DROPS }, (_, i) => ((i * 0.6180339) % 1) + 0.001);
  root.add(drops);

  return { root, base, frame, rotor, shaft, bearings, impeller, casing, cover, drops, seed, cut, dispose: () => (geos.forEach((g) => g.dispose()), mats.forEach((m) => m.dispose())) };
}

/** position of a water droplet at path parameter s (0..1): axial suction, spiral out through the volute, up the discharge */
export function dropAt(s: number, k: number, out: THREE.Vector3) {
  const j = (k * 7.13) % 1;
  if (s < 0.3) {
    const u = s / 0.3;
    const a = j * Math.PI * 2;
    const r = 0.03 + 0.06 * ((k * 3.7) % 1);
    return out.set(1.05 - 0.55 * u, AXIS_Y + Math.cos(a) * r, Math.sin(a) * r);
  }
  if (s < 0.78) {
    const u = (s - 0.3) / 0.48;
    const th = VOL.TH1 - VOL.TURN * (1 - u) + 0.3 * (j - 0.5);
    const R = 0.12 + (volR(u) - 0.12) * Math.min(1, u * 2.2);
    return out.set(VOL.X + 0.06 * (j - 0.5), AXIS_Y + Math.cos(th) * R, Math.sin(th) * R);
  }
  const u = (s - 0.78) / 0.22;
  return out.set(VOL.X + 0.08 * (j - 0.5), AXIS_Y + 0.7 * u, -volR(1) + 0.08 * (((k * 5.3) % 1) - 0.5));
}

