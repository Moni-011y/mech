import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* Industrial two-stage-ready spur gearbox "GB-100", built from real mechanical features.
   Units: 1 = 100 mm.  Shafts run along Z.  Input shaft x = -0.75, output shaft x = +0.75 (centre distance 150 mm).
   Pinion Z20 / gear Z40, module 5 mm (true involute tooth flanks), ratio 2:1. */

export const GB = {
  ax1: -0.75,
  ax2: 0.75,
  xmin: -1.57,
  xmax: 2.07,
  yo: 1.32, // half height of the casing
  t: 0.12, // casing wall
  zi: 0.42, // interior half length
  zo: 0.62, // outer half length (end walls)
  ov: 0.2, // flange overhang
  R1: 0.235, // input bearing bore radius (6204 OD 47)
  R2: 0.36, // output bearing bore radius (6207 OD 72)
  m: 0.05, // module (5 mm)
  z1: 20,
  z2: 40,
  gearW: 0.5,
  gasket: 0.012,
};

type P2 = [number, number];
const PI = Math.PI;

export class Registry {
  geos = new Set<THREE.BufferGeometry>();
  mats = new Set<THREE.Material>();
  g<T extends THREE.BufferGeometry>(geo: T): T {
    this.geos.add(geo);
    return geo;
  }
  m<T extends THREE.Material>(mat: T): T {
    this.mats.add(mat);
    return mat;
  }
  dispose() {
    this.geos.forEach((g) => g.dispose());
    this.mats.forEach((m) => m.dispose());
    this.geos.clear();
    this.mats.clear();
  }
}

export function makeMaterials(r: Registry) {
  const s = (o: THREE.MeshStandardMaterialParameters) => r.m(new THREE.MeshStandardMaterial(o));
  return {
    paint: r.m(new THREE.MeshPhysicalMaterial({ color: '#1f5399', metalness: 0.22, roughness: 0.46, clearcoat: 0.55, clearcoatRoughness: 0.32 })),
    cast: s({ color: '#5f6a75', metalness: 0.6, roughness: 0.52 }),
    steel: s({ color: '#c4c9cf', metalness: 1, roughness: 0.3 }),
    gear: s({ color: '#a2a8b0', metalness: 1, roughness: 0.36 }),
    bright: s({ color: '#e2e5e9', metalness: 1, roughness: 0.18 }),
    black: s({ color: '#24282d', metalness: 0.8, roughness: 0.48 }),
    rubber: s({ color: '#17191b', metalness: 0, roughness: 0.9 }),
    brass: s({ color: '#b9945c', metalness: 1, roughness: 0.34 }),
    paper: s({ color: '#d9c99c', metalness: 0, roughness: 0.96 }),
  };
}
export type Mats = ReturnType<typeof makeMaterials>;

/* ───────── geometry helpers ───────── */

/** surface of revolution about Z from a (radius, z) profile; every segment is built separately so edges stay sharp.
    Walk the profile so that the solid is on the left (counter-clockwise in r-z) and normals point out. */
function lathe(r: Registry, pts: P2[], closed = false, seg = 56): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const n = pts.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    if (a[0] === b[0] && a[1] === b[1]) continue;
    parts.push(new THREE.LatheGeometry([new THREE.Vector2(a[0], a[1]), new THREE.Vector2(b[0], b[1])], seg));
  }
  const merged = mergeGeometries(parts, false) as THREE.BufferGeometry;
  parts.forEach((p) => p.dispose());
  merged.rotateX(PI / 2); // lathe axis Y -> world Z
  return r.g(merged);
}

/** stepped shaft: [z0, z1, radius] sections, contiguous */
function shaftProfile(steps: [number, number, number][]): P2[] {
  const pts: P2[] = [[0, steps[0][0]]];
  for (const [z0, z1, rad] of steps) pts.push([rad, z0], [rad, z1]);
  pts.push([0, steps[steps.length - 1][1]]);
  return pts;
}

function mesh(r: Registry, geo: THREE.BufferGeometry, mat: THREE.Material, shadow = true): THREE.Mesh {
  const m = new THREE.Mesh(r.g(geo), mat);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}

function circlePath(cx: number, cy: number, rad: number): THREE.Path {
  const p = new THREE.Path();
  p.absarc(cx, cy, rad, 0, PI * 2, true);
  return p;
}

/** round bore with a keyway notch on top */
function keyedHole(rad: number, keyW: number, keyH: number): THREE.Path {
  const a = Math.asin(keyW / 2 / rad);
  const pts: THREE.Vector2[] = [];
  const a0 = PI / 2 + a;
  const a1 = PI / 2 - a + PI * 2;
  const n = 40;
  for (let i = 0; i <= n; i++) {
    const ang = a0 + ((a1 - a0) * i) / n;
    pts.push(new THREE.Vector2(rad * Math.cos(ang), rad * Math.sin(ang)));
  }
  pts.push(new THREE.Vector2(keyW / 2, rad + keyH), new THREE.Vector2(-keyW / 2, rad + keyH));
  return new THREE.Path(pts);
}

/* ───────── involute spur gear ───────── */

const inv = (a: number) => Math.tan(a) - a;

function gearOutline(z: number, m: number, phase: number): THREE.Shape {
  const alpha = (20 * PI) / 180;
  const rp = (m * z) / 2;
  const rb = rp * Math.cos(alpha);
  const ra = rp + m;
  const rr = rp - 1.25 * m;
  const h0 = PI / (2 * z) + inv(alpha);
  const phi = (rho: number) => (rho <= rb ? h0 : h0 - inv(Math.acos(Math.min(1, rb / rho))));
  const rhos: number[] = [rr];
  if (rb > rr + 1e-6) rhos.push(rb);
  const start = Math.max(rb, rr);
  for (let i = 1; i <= 7; i++) rhos.push(start + ((ra - start) * i) / 7);
  const pts: THREE.Vector2[] = [];
  const P = (rho: number, ang: number) => pts.push(new THREE.Vector2(rho * Math.cos(ang), rho * Math.sin(ang)));
  const pitch = (2 * PI) / z;
  for (let k = 0; k < z; k++) {
    const c = phase + k * pitch;
    for (const rho of rhos) P(rho, c - phi(rho)); // rising flank
    P(ra, c - phi(ra) * 0.4);
    P(ra, c);
    P(ra, c + phi(ra) * 0.4);
    for (let i = rhos.length - 1; i >= 0; i--) P(rhos[i], c + phi(rhos[i])); // falling flank
    const g0 = c + phi(rr);
    const g1 = c + pitch - phi(rr);
    for (let i = 1; i <= 2; i++) P(rr, g0 + ((g1 - g0) * i) / 3); // root land
  }
  return new THREE.Shape(pts);
}

function extrude(r: Registry, shape: THREE.Shape, depth: number, zStart = 0): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 40 });
  g.translate(0, 0, zStart);
  return r.g(g);
}

/* ───────── fasteners ───────── */

/** hex head bolt: head sits on y in [0, headH]; shank runs down to y = -L */
function hexBolt(r: Registry, mats: Mats, headR: number, headH: number, shankR: number, L: number, washerR = 0): THREE.Group {
  const grp = new THREE.Group();
  const head = new THREE.CylinderGeometry(headR, headR, headH, 6);
  head.translate(0, headH / 2, 0);
  grp.add(mesh(r, head, mats.black));
  const shank = new THREE.CylinderGeometry(shankR, shankR * 0.96, L, 18);
  shank.translate(0, -L / 2, 0);
  grp.add(mesh(r, shank, mats.steel));
  if (washerR) {
    const w = new THREE.CylinderGeometry(washerR, washerR, 0.012, 28);
    w.translate(0, -0.006, 0);
    grp.add(mesh(r, w, mats.bright));
  }
  return grp;
}

/* ───────── gearbox parts ───────── */

export type PartKey =
  | 'housingBase' | 'housingCover' | 'gasket' | 'shaftIn' | 'shaftOut' | 'pinion' | 'gear' | 'key' | 'brgIn' | 'brgOut'
  | 'shaftInB' | 'sealIn' | 'sealOut' | 'capInOpen' | 'capInBlind' | 'capOutOpen' | 'capOutBlind' | 'boltFlange' | 'boltCap' | 'plug';

/** slots at the shaft bores, as a polygon of the housing end walls on the split plane (x, z) */
function flangePieces(): THREE.Shape[] {
  const { ax1, ax2, xmin, xmax, t, zi, zo, ov, R1, R2 } = GB;
  const xL = xmin - ov, xR = xmax + ov, xi0 = xmin + t, xi1 = xmax - t;
  const left = new THREE.Shape([
    new THREE.Vector2(xL, -zo), new THREE.Vector2(ax1 - R1, -zo), new THREE.Vector2(ax1 - R1, -zi), new THREE.Vector2(xi0, -zi),
    new THREE.Vector2(xi0, zi), new THREE.Vector2(ax1 - R1, zi), new THREE.Vector2(ax1 - R1, zo), new THREE.Vector2(xL, zo),
  ]);
  const right = new THREE.Shape([
    new THREE.Vector2(xR, -zo), new THREE.Vector2(ax2 + R2, -zo), new THREE.Vector2(ax2 + R2, -zi), new THREE.Vector2(xi1, -zi),
    new THREE.Vector2(xi1, zi), new THREE.Vector2(ax2 + R2, zi), new THREE.Vector2(ax2 + R2, zo), new THREE.Vector2(xR, zo),
  ]);
  const hole = 0.055;
  for (const zz of [-0.5, 0, 0.5]) {
    left.holes.push(circlePath(xL + 0.1, zz, hole));
    right.holes.push(circlePath(xR - 0.1, zz, hole));
  }
  return [left, right];
}

export const FLANGE_BOLTS: [number, number][] = [-0.5, 0, 0.5].flatMap((zz) => [
  [GB.xmin - GB.ov + 0.1, zz] as [number, number],
  [GB.xmax + GB.ov - 0.1, zz] as [number, number],
]);

function housingHalf(r: Registry, mats: Mats, cover: boolean): THREE.Group {
  const { ax1, ax2, xmin, xmax, yo, t, zi, zo, R1, R2 } = GB;
  const grp = new THREE.Group();
  const rc = 0.2; // cast corner radius
  // side and bottom walls (U section) with cast radii, runs along Z between the end walls
  const xi0 = xmin + t, xi1 = xmax - t;
  const u = new THREE.Shape();
  u.moveTo(xmin, 0);
  u.lineTo(xmin, -yo + rc);
  u.quadraticCurveTo(xmin, -yo, xmin + rc, -yo);
  u.lineTo(xmax - rc, -yo);
  u.quadraticCurveTo(xmax, -yo, xmax, -yo + rc);
  u.lineTo(xmax, 0);
  u.lineTo(xi1, 0);
  u.lineTo(xi1, -yo + t + 0.08);
  u.quadraticCurveTo(xi1, -yo + t, xi1 - 0.08, -yo + t);
  u.lineTo(xi0 + 0.08, -yo + t);
  u.quadraticCurveTo(xi0, -yo + t, xi0, -yo + t + 0.08);
  u.lineTo(xi0, 0);
  u.lineTo(xmin, 0);
  grp.add(mesh(r, extrude(r, u, 2 * zi, -zi), mats.paint));
  // end walls with a half-bore at each shaft
  const wall = new THREE.Shape();
  wall.moveTo(xmin, 0);
  wall.lineTo(xmin, -yo + rc);
  wall.quadraticCurveTo(xmin, -yo, xmin + rc, -yo);
  wall.lineTo(xmax - rc, -yo);
  wall.quadraticCurveTo(xmax, -yo, xmax, -yo + rc);
  wall.lineTo(xmax, 0);
  wall.lineTo(ax2 + R2, 0);
  wall.absarc(ax2, 0, R2, 0, -PI, true);
  wall.lineTo(ax1 + R1, 0);
  wall.absarc(ax1, 0, R1, 0, -PI, true);
  wall.lineTo(xmin, 0);
  grp.add(mesh(r, extrude(r, wall, zo - zi, zi), mats.paint));
  grp.add(mesh(r, extrude(r, wall, zo - zi, -zo), mats.paint));
  // cast stiffening ribs on both end walls, between the bearing caps
  const rib = r.g(new THREE.BoxGeometry(0.07, yo - 0.34, 0.05));
  for (const x of [-1.32, -0.08, 1.62]) {
    for (const sz of [-1, 1]) {
      const m = new THREE.Mesh(rib, mats.paint);
      m.position.set(x, -(yo - 0.34) / 2 - 0.12, sz * (zo + 0.025));
      m.castShadow = true;
      m.receiveShadow = true;
      grp.add(m);
    }
  }
  // split flange on both long sides (bolted joint)
  for (const s of flangePieces()) {
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false, curveSegments: 24 });
    g.rotateX(PI / 2); // shape y -> world z, extrusion -> -y
    grp.add(mesh(r, g, mats.paint));
  }
  if (cover) {
    // cast lifting lugs on top of the cover (local y is mirrored when the half is turned over)
    for (const x of [-1.25, 1.75]) {
      const lug = new THREE.Shape();
      lug.absarc(0, 0, 0.17, 0, PI * 2, false);
      lug.holes.push(circlePath(0, 0, 0.075));
      const lg = extrude(r, lug, 0.1, -0.05);
      const m = mesh(r, lg, mats.paint);
      m.position.set(x, -yo - 0.12, 0);
      grp.add(m);
      const foot = r.g(new THREE.BoxGeometry(0.2, 0.14, 0.1));
      const f = new THREE.Mesh(foot, mats.paint);
      f.position.set(x, -yo - 0.02, 0);
      f.castShadow = true;
      grp.add(f);
    }
  }
  return grp;
}

function gasketPart(r: Registry, mats: Mats): THREE.Group {
  const { ax1, ax2, t, zi, zo, R1, R2, xmin, xmax } = GB;
  const grp = new THREE.Group();
  for (const s of flangePieces()) {
    const g = new THREE.ExtrudeGeometry(s, { depth: GB.gasket, bevelEnabled: false, curveSegments: 16 });
    g.rotateX(PI / 2);
    g.translate(0, GB.gasket, 0);
    grp.add(mesh(r, g, mats.paper, false));
  }
  // webs between the two bores (end walls) and the lugs beside them
  const mid = (z0: number, z1: number) =>
    new THREE.Shape([new THREE.Vector2(ax1 + R1, z0), new THREE.Vector2(ax2 - R2, z0), new THREE.Vector2(ax2 - R2, z1), new THREE.Vector2(ax1 + R1, z1)]);
  for (const [z0, z1] of [[-zo, -zi], [zi, zo]]) {
    const g = new THREE.ExtrudeGeometry(mid(z0, z1), { depth: GB.gasket, bevelEnabled: false });
    g.rotateX(PI / 2);
    g.translate(0, GB.gasket, 0);
    grp.add(mesh(r, g, mats.paper, false));
  }
  void t; void xmin; void xmax;
  return grp;
}

function shaftIn(r: Registry, mats: Mats): THREE.Group {
  const g = new THREE.Group();
  const prof = shaftProfile([[-0.6, -0.44, 0.1], [-0.44, -0.3, 0.125], [-0.3, 0.3, 0.14], [0.3, 0.44, 0.125], [0.44, 1.2, 0.1], [1.2, 1.25, 0.09]]);
  g.add(mesh(r, lathe(r, prof, false, 48), mats.steel));
  return g;
}

/** input shaft revision B: coupling end increased from Ø20 to Ø25 mm */
function shaftInB(r: Registry, mats: Mats): THREE.Group {
  const g = new THREE.Group();
  const prof = shaftProfile([[-0.6, -0.44, 0.1], [-0.44, -0.3, 0.125], [-0.3, 0.3, 0.14], [0.3, 0.44, 0.125], [0.44, 0.78, 0.1], [0.78, 1.2, 0.125], [1.2, 1.25, 0.115]]);
  g.add(mesh(r, lathe(r, prof, false, 48), mats.steel));
  return g;
}

function shaftOut(r: Registry, mats: Mats): THREE.Group {
  const g = new THREE.Group();
  const prof = shaftProfile([[-1.25, -1.2, 0.14], [-1.2, -0.6, 0.15], [-0.6, -0.43, 0.175], [-0.43, -0.3, 0.2], [-0.3, 0.3, 0.22], [0.3, 0.43, 0.2], [0.43, 0.62, 0.175]]);
  g.add(mesh(r, lathe(r, prof, false, 56), mats.steel));
  return g;
}

function pinion(r: Registry, mats: Mats): THREE.Group {
  const g = new THREE.Group();
  const sh = gearOutline(GB.z1, GB.m, 0);
  sh.holes.push(keyedHole(0.14, 0.06, 0.03));
  g.add(mesh(r, extrude(r, sh, GB.gearW, -GB.gearW / 2), mats.gear));
  return g;
}

function gearWheel(r: Registry, mats: Mats): THREE.Group {
  const g = new THREE.Group();
  const w = GB.gearW;
  // toothed rim
  const rim = gearOutline(GB.z2, GB.m, PI + PI / GB.z2);
  rim.holes.push(circlePath(0, 0, 0.82));
  g.add(mesh(r, extrude(r, rim, w, -w / 2), mats.gear));
  // web with six lightening holes
  const web = new THREE.Shape();
  web.absarc(0, 0, 0.83, 0, PI * 2, false);
  web.holes.push(circlePath(0, 0, 0.3));
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3;
    web.holes.push(circlePath(0.56 * Math.cos(a), 0.56 * Math.sin(a), 0.14));
  }
  g.add(mesh(r, extrude(r, web, 0.14, -0.07), mats.gear));
  // hub with keyway
  const hub = new THREE.Shape();
  hub.absarc(0, 0, 0.33, 0, PI * 2, false);
  hub.holes.push(keyedHole(0.22, 0.07, 0.035));
  g.add(mesh(r, extrude(r, hub, w, -w / 2), mats.gear));
  return g;
}

function keyPart(r: Registry, mats: Mats, len: number, wid: number): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(r, new THREE.BoxGeometry(wid, wid, len), mats.bright));
  return g;
}

function bearing(r: Registry, mats: Mats, ri: number, ro: number, w: number, nBalls: number): THREE.Group {
  const g = new THREE.Group();
  const th = Math.max(0.04, (ro - ri) * 0.2);
  const ringPts = (a: number, b: number): P2[] => [[a, -w / 2], [b, -w / 2], [b, w / 2], [a, w / 2]];
  g.add(mesh(r, lathe(r, ringPts(ro - th, ro), true, 64), mats.bright));
  g.add(mesh(r, lathe(r, ringPts(ri, ri + th), true, 64), mats.bright));
  const pitch = (ri + th + (ro - th)) / 2;
  const br = (ro - th - (ri + th)) / 2 - 0.002;
  const ball = r.g(new THREE.SphereGeometry(br, 16, 12));
  for (let i = 0; i < nBalls; i++) {
    const a = (i * 2 * PI) / nBalls;
    const b = new THREE.Mesh(ball, mats.bright);
    b.position.set(pitch * Math.cos(a), pitch * Math.sin(a), 0);
    b.castShadow = true;
    g.add(b);
  }
  const cage = new THREE.TorusGeometry(pitch, br * 0.22, 8, 48);
  for (const z of [-br * 0.55, br * 0.55]) {
    const c = new THREE.Mesh(r.g(cage), mats.brass);
    c.position.z = z;
    g.add(c);
  }
  return g;
}

function seal(r: Registry, mats: Mats, ri: number, ro: number): THREE.Group {
  const g = new THREE.Group();
  const rub: P2[] = [[ri, 0], [ro - 0.012, 0], [ro - 0.012, 0.06], [ri + 0.025, 0.06], [ri + 0.025, 0.035], [ri, 0.02]];
  g.add(mesh(r, lathe(r, rub, true, 56), mats.rubber));
  const caseRing: P2[] = [[ro - 0.012, 0], [ro, 0], [ro, 0.06], [ro - 0.012, 0.06]];
  g.add(mesh(r, lathe(r, caseRing, true, 56), mats.steel));
  return g;
}

/** bearing end cap: spigot sits in the bore, flange bolts to the casing; origin on the casing face, flange towards +z */
function cap(r: Registry, mats: Mats, bore: number, flangeR: number, hole: number): THREE.Group {
  const g = new THREE.Group();
  const rs = bore - 0.006;
  const prof: P2[] = hole > 0
    ? [[hole, -0.04], [rs, -0.04], [rs, 0], [flangeR, 0], [flangeR, 0.06], [hole, 0.06]]
    : [[0, -0.04], [rs, -0.04], [rs, 0], [flangeR, 0], [flangeR, 0.06], [flangeR * 0.62, 0.06], [flangeR * 0.36, 0.1], [0, 0.1]];
  g.add(mesh(r, lathe(r, prof, hole > 0, 64), mats.cast));
  return g;
}

export function buildPart(r: Registry, mats: Mats, key: PartKey): THREE.Group {
  switch (key) {
    case 'housingBase':
      return housingHalf(r, mats, false);
    case 'housingCover':
      return housingHalf(r, mats, true);
    case 'gasket':
      return gasketPart(r, mats);
    case 'shaftIn':
      return shaftIn(r, mats);
    case 'shaftInB':
      return shaftInB(r, mats);
    case 'shaftOut':
      return shaftOut(r, mats);
    case 'pinion':
      return pinion(r, mats);
    case 'gear':
      return gearWheel(r, mats);
    case 'key':
      return keyPart(r, mats, 0.3, 0.06);
    case 'brgIn':
      return bearing(r, mats, 0.1, GB.R1, 0.14, 9);
    case 'brgOut':
      return bearing(r, mats, 0.175, GB.R2, 0.17, 10);
    case 'sealIn':
      return seal(r, mats, 0.1, 0.17);
    case 'sealOut':
      return seal(r, mats, 0.15, 0.26);
    case 'capInOpen':
      return cap(r, mats, GB.R1, 0.33, 0.17);
    case 'capInBlind':
      return cap(r, mats, GB.R1, 0.33, 0);
    case 'capOutOpen':
      return cap(r, mats, GB.R2, 0.5, 0.26);
    case 'capOutBlind':
      return cap(r, mats, GB.R2, 0.5, 0);
    case 'boltFlange':
      return hexBolt(r, mats, 0.09, 0.065, 0.05, 0.26, 0.11);
    case 'boltCap':
      return hexBolt(r, mats, 0.055, 0.04, 0.03, 0.2);
    case 'plug': {
      const g = hexBolt(r, mats, 0.11, 0.08, 0.075, 0.14, 0.14);
      return g;
    }
  }
}
