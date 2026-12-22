import * as THREE from 'three';
import { Registry } from './build';

/* Parametric twin-engine passenger jet built from real geometry:
   - fuselage: lathed body with a drooped radome nose and an up-swept tail cone
   - wings and tailplane: lofted NACA-4-digit-style aerofoil sections with taper, sweep, twist and a trailing-edge kink
   - engines: nacelles with intake lip, spinner, fan blades and exhaust plug, hung on pylons ahead of the wing
   - landing gear: oleo struts, torque links, bogies with tyres and hubs
   - panel lines, doors, cockpit glazing, cabin windows, navigation lights
   Nose points along +x, up is +y, length is about 4.2. */

export type Mode = 'ghost' | 'sketch' | 'cad' | 'heat' | 'bom' | 'blueprint' | 'raw' | 'scan' | 'final' | 'brand' | 'service';
type Role = 'body' | 'fuselage' | 'fin' | 'engine' | 'dark' | 'steel' | 'tire' | 'line' | 'primer' | 'liner';

export interface Aircraft {
  root: THREE.Group;
  parts: { fuselage: THREE.Group; wingR: THREE.Group; wingL: THREE.Group; tail: THREE.Group; engines: THREE.Group; gear: THREE.Group };
  /** groups whose scale.y extends the landing gear (pivot at the fuselage) */
  gearLegs: THREE.Group[];
  engineGroups: THREE.Group[];
  /** engine fans: spin them about x */
  fans: THREE.Object3D[];
  /** fuselage barrel sections (children of parts.fuselage): split at x = 1.0 and x = -1.1 */
  sections: { nose: THREE.Group; mid: THREE.Group; aft: THREE.Group };
  /** internal wing box (front/rear spar, ribs), hidden by default; index 0 = right wing */
  wingStructures: THREE.Group[];
  setMode: (m: Mode) => void;
  /** world-space clipping plane shared by every material (move it to dissolve between two looks) */
  clip: THREE.Plane;
  dispose: () => void;
}

export const AC = { LENGTH: 4.2, WHEEL_DROP: 0.64, WHEEL_BOTTOM: -0.715, SPLIT_FWD: 1.0, SPLIT_AFT: -1.1 };

/** engine centre in aircraft space (x, y) and its distance from the centreline */
const ENG = { x: 0.72, y: -0.43, z: 0.86 };

/** illustrative surface pressure: high at the nose and wing leading edges, low along the upper surfaces */
function paintHeat(geo: THREE.BufferGeometry, off: THREE.Vector3) {
  const pos = geo.getAttribute('position');
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + off.x;
    const y = pos.getY(i) + off.y;
    const z = pos.getZ(i) + off.z;
    const az = Math.abs(z);
    const nose = Math.exp(-(((x - 1.95) / 0.55) ** 2)) * 0.9;
    const xle = 0.85 - Math.max(0, az - 0.15) * 0.68;
    const le = az > 0.28 ? Math.exp(-(((x - xle) / 0.2) ** 2)) * 0.75 : 0;
    const lip = Math.exp(-(((x - (ENG.x + 0.43)) / 0.12) ** 2)) * (Math.abs(y - ENG.y) < 0.3 && az > 0.6 ? 0.6 : 0);
    const base = 0.26 + 0.1 * Math.sin(3 * x + 2 * az) + (y > 0.1 ? -0.06 : 0.05);
    const v = Math.min(1, Math.max(0, base + nose + le + lip));
    c.setHSL((1 - v) * 0.68, 1, 0.5);
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

/* ------------------------------------------------------------------ aerofoil loft */

interface Sec {
  /** spanwise station */
  z: number;
  /** leading-edge x */
  xle: number;
  chord: number;
  /** thickness / chord */
  tc: number;
  camber?: number;
  /** incidence in radians (nose up positive) */
  twist?: number;
  /** vertical offset of the leading edge */
  y?: number;
}
const thick = (s: number, tc: number) => 5 * tc * (0.2969 * Math.sqrt(s) - 0.126 * s - 0.3516 * s * s + 0.2843 * s ** 3 - 0.1036 * s ** 4);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function secAt(secs: Sec[], z: number): Required<Sec> {
  let i = 0;
  while (i < secs.length - 2 && z > secs[i + 1].z) i++;
  const a = secs[i];
  const b = secs[i + 1];
  const t = Math.min(1, Math.max(0, (z - a.z) / (b.z - a.z)));
  return {
    z,
    xle: lerp(a.xle, b.xle, t),
    chord: lerp(a.chord, b.chord, t),
    tc: lerp(a.tc, b.tc, t),
    camber: lerp(a.camber ?? 0, b.camber ?? 0, t),
    twist: lerp(a.twist ?? 0, b.twist ?? 0, t),
    y: lerp(a.y ?? 0, b.y ?? 0, t),
  };
}

/** point on the aerofoil surface at span z and chord fraction s (upper or lower surface) */
function surfPt(secs: Sec[], z: number, s: number, upper: boolean, lift = 0): THREE.Vector3 {
  const sc = secAt(secs, z);
  const yy = sc.camber * 4 * s * (1 - s) + (upper ? 1 : -1) * thick(s, sc.tc);
  const dx = -sc.chord * s;
  const dy = sc.chord * yy;
  const c = Math.cos(sc.twist);
  const sn = Math.sin(sc.twist);
  return new THREE.Vector3(sc.xle + dx * c - dy * sn, sc.y + dx * sn + dy * c + (upper ? lift : -lift), z);
}

function signedVolume(geo: THREE.BufferGeometry) {
  const p = geo.getAttribute('position');
  const idx = geo.getIndex()!;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  let v = 0;
  for (let i = 0; i < idx.count; i += 3) {
    a.fromBufferAttribute(p, idx.getX(i));
    b.fromBufferAttribute(p, idx.getX(i + 1));
    c.fromBufferAttribute(p, idx.getX(i + 2));
    v += a.dot(b.cross(c));
  }
  return v;
}

function loft(secs: Sec[], mirror = false, n = 14): THREE.BufferGeometry {
  const S: number[] = [];
  for (let i = 0; i <= n; i++) S.push((1 - Math.cos((Math.PI * i) / n)) / 2);
  const R = 2 * n;
  const pos: number[] = [];
  const ring = (sc: Sec) => {
    const out: number[] = [];
    const cam = sc.camber ?? 0;
    const th = sc.twist ?? 0;
    const c = Math.cos(th);
    const sn = Math.sin(th);
    const put = (s: number, yy: number) => {
      const dx = -sc.chord * s;
      const dy = sc.chord * yy;
      out.push(sc.xle + dx * c - dy * sn, (sc.y ?? 0) + dx * sn + dy * c, sc.z);
    };
    for (let i = 0; i <= n; i++) put(S[i], cam * 4 * S[i] * (1 - S[i]) + thick(S[i], sc.tc));
    for (let i = n - 1; i >= 1; i--) put(S[i], cam * 4 * S[i] * (1 - S[i]) - thick(S[i], sc.tc));
    return out;
  };
  secs.forEach((sc) => pos.push(...ring(sc)));
  const idx: number[] = [];
  for (let k = 0; k < secs.length - 1; k++) {
    for (let j = 0; j < R; j++) {
      const j2 = (j + 1) % R;
      const a = k * R + j;
      const b = k * R + j2;
      const c = (k + 1) * R + j2;
      const d = (k + 1) * R + j;
      idx.push(a, b, c, a, c, d);
    }
  }
  // flat tip cap with its own vertices so it keeps a crisp edge
  const last = ring(secs[secs.length - 1]);
  const base = pos.length / 3;
  pos.push(...last);
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (let i = 0; i < R; i++) {
    cx += last[i * 3];
    cy += last[i * 3 + 1];
    cz += last[i * 3 + 2];
  }
  const ctr = base + R;
  pos.push(cx / R, cy / R, cz / R);
  for (let j = 0; j < R; j++) idx.push(base + j, base + ((j + 1) % R), ctr);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  if (mirror) g.scale(1, 1, -1);
  if (signedVolume(g) < 0) {
    const ix = g.getIndex()!;
    for (let i = 0; i < ix.count; i += 3) {
      const t = ix.getX(i + 1);
      ix.setX(i + 1, ix.getX(i + 2));
      ix.setX(i + 2, t);
    }
  }
  g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------------ livery */

/** the site's own logo, served from /public; loaded once and shared by every aircraft */
let logoImg: HTMLImageElement | null = null;
const logoWaiters: (() => void)[] = [];
function withLogo(fn: (img: HTMLImageElement) => void) {
  if (logoImg?.complete && logoImg.naturalWidth) return fn(logoImg);
  if (!logoImg) {
    logoImg = new Image();
    logoImg.onload = () => logoWaiters.splice(0).forEach((w) => w());
    logoImg.src = '/lasak-edu-logo.png';
  }
  logoWaiters.push(() => fn(logoImg!));
}

/** airline-style branding painted over the base livery: the LASAK EDU name along both sides, in the logo's blue */
function brandTexture(): THREE.CanvasTexture {
  const base = liveryTexture();
  const cv = base.image as HTMLCanvasElement;
  const g = cv.getContext('2d')!;
  const W = cv.width;
  const H = cv.height;
  // along the fuselage (canvas y = length, nose at the top); uc = circumferential centre of the lettering
  const side = (uc: number, flip: boolean) => {
    g.save();
    g.translate(uc * W, H * 0.47);
    g.rotate(flip ? Math.PI / 2 : -Math.PI / 2);
    // the texture spans the fuselage length in 512 px but its girth in 1024 px: squeeze the letters to true shape
    g.scale(0.29, 1);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '800 102px "Segoe UI", Arial, Helvetica, sans-serif';
    const name = 'LASAK';
    const edu = ' EDU';
    const wName = g.measureText(name).width;
    const wEdu = g.measureText(edu).width;
    const x0 = -(wName + wEdu) / 2;
    g.textAlign = 'left';
    g.fillStyle = '#006599';
    g.fillText(name, x0, 0);
    g.fillText(edu, x0 + wName, 0);
    g.restore();
  };
  side(0.84, false);
  side(0.66, true);
  return base;
}

/** tail logo: the mark on a white disc, a transparent decal for each side of the fin */
function tailLogoTexture(): THREE.CanvasTexture {
  const S = 256;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.arc(S / 2, S / 2, S / 2 - 4, 0, Math.PI * 2);
  g.fill();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  withLogo((img) => {
    g.save();
    g.beginPath();
    g.arc(S / 2, S / 2, S / 2 - 4, 0, Math.PI * 2);
    g.clip();
    g.globalCompositeOperation = 'multiply';
    // keep the logo's own proportions inside the disc
    const box = S * 0.8;
    const k = Math.min(box / img.naturalWidth, box / img.naturalHeight);
    const w = img.naturalWidth * k;
    const h = img.naturalHeight * k;
    g.drawImage(img, (S - w) / 2, (S - h) / 2, w, h);
    g.restore();
    t.needsUpdate = true;
  });
  return t;
}

function liveryTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 512;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d')!;
  const X = (u: number) => u * W;
  const Y = (v: number) => (1 - v) * H; // v = 0 at the tail, 1 at the nose
  g.fillStyle = '#f4f7fb';
  g.fillRect(0, 0, W, H);
  // grey belly (u around 0.25 is the underside)
  const belly = g.createLinearGradient(X(0.08), 0, X(0.42), 0);
  belly.addColorStop(0, 'rgba(160,172,188,0)');
  belly.addColorStop(0.3, 'rgba(160,172,188,0.9)');
  belly.addColorStop(0.7, 'rgba(160,172,188,0.9)');
  belly.addColorStop(1, 'rgba(160,172,188,0)');
  g.fillStyle = belly;
  g.fillRect(X(0.08), 0, X(0.34), H);
  // cheat-line on both sides, swept up towards the tail
  const band = (uc: number, colour: string, w: number, rise: number) => {
    g.fillStyle = colour;
    g.beginPath();
    g.moveTo(X(uc - w / 2), Y(0.86));
    g.lineTo(X(uc - w / 2), Y(0.3));
    g.lineTo(X(uc - w / 2 - rise), Y(0.06));
    g.lineTo(X(uc + w / 2 - rise), Y(0.06));
    g.lineTo(X(uc + w / 2), Y(0.3));
    g.lineTo(X(uc + w / 2), Y(0.86));
    g.closePath();
    g.fill();
  };
  [0.947, 0.553].forEach((uc, i) => {
    const sgn = i === 0 ? 1 : -1;
    band(uc + sgn * 0.034, '#1d4ed8', 0.026, sgn * 0.02);
    band(uc + sgn * 0.0, '#38bdf8', 0.012, sgn * 0.01);
  });
  // dark radome
  g.fillStyle = '#cdd5df';
  g.fillRect(0, 0, W, Y(0.955));
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/* ------------------------------------------------------------------ the aircraft */

export function buildAircraft(): Aircraft {
  const reg = new Registry();
  const textures: THREE.Texture[] = [];
  const clip = new THREE.Plane(new THREE.Vector3(1, 0, 0), 1e6);
  const livery = liveryTexture();
  const brand = brandTexture();
  const tailLogo = tailLogoTexture();
  textures.push(livery, brand, tailLogo);
  const M = {
    ghost: reg.m(new THREE.MeshBasicMaterial({ color: '#0284c7', transparent: true, opacity: 0.32, depthWrite: false })),
    sketch: reg.m(new THREE.MeshBasicMaterial({ color: '#d97706', wireframe: true, transparent: true, opacity: 0.85, depthWrite: false })),
    blueprint: reg.m(new THREE.MeshBasicMaterial({ color: '#1d4ed8', wireframe: true, transparent: true, opacity: 0.85, depthWrite: false })),
    cad: reg.m(new THREE.MeshStandardMaterial({ color: '#9db4cf', metalness: 0.85, roughness: 0.28 })),
    heat: reg.m(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.1, roughness: 0.5 })),
    bom: reg.m(new THREE.MeshStandardMaterial({ color: '#eef2f7', metalness: 0.15, roughness: 0.55 })),
    raw: reg.m(new THREE.MeshStandardMaterial({ color: '#c3c9d2', metalness: 1, roughness: 0.42 })),
    scan: reg.m(new THREE.MeshStandardMaterial({ color: '#0e7490', emissive: new THREE.Color('#22d3ee'), emissiveIntensity: 0.45, metalness: 0.4, roughness: 0.35 })),
    finalBody: reg.m(new THREE.MeshPhysicalMaterial({ color: '#f4f7fb', metalness: 0.25, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.1 })),
    finalFus: reg.m(new THREE.MeshPhysicalMaterial({ map: livery, color: '#ffffff', metalness: 0.25, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.1 })),
    finalFin: reg.m(new THREE.MeshPhysicalMaterial({ color: '#1d4ed8', metalness: 0.3, roughness: 0.28, clearcoat: 1 })),
    finalEngine: reg.m(new THREE.MeshPhysicalMaterial({ color: '#dfe5ee', metalness: 0.6, roughness: 0.3, clearcoat: 0.6 })),
    brandFus: reg.m(new THREE.MeshPhysicalMaterial({ map: brand, color: '#ffffff', metalness: 0.25, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.24 })),
    tailLogo: reg.m(new THREE.MeshPhysicalMaterial({ map: tailLogo, transparent: true, alphaTest: 0.02, metalness: 0.2, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.24, polygonOffset: true, polygonOffsetFactor: -2 })),
    tailLogoWorn: reg.m(new THREE.MeshStandardMaterial({ map: tailLogo, color: '#e4e8ee', transparent: true, alphaTest: 0.02, metalness: 0.15, roughness: 0.66, polygonOffset: true, polygonOffsetFactor: -2 })),
    service: reg.m(new THREE.MeshStandardMaterial({ color: '#e1e7ee', metalness: 0.2, roughness: 0.62 })),
    serviceFus: reg.m(new THREE.MeshStandardMaterial({ map: brand, color: '#e4e8ee', metalness: 0.15, roughness: 0.66 })),
    serviceFin: reg.m(new THREE.MeshStandardMaterial({ color: '#1e3a8a', metalness: 0.2, roughness: 0.6 })),
    dark: reg.m(new THREE.MeshStandardMaterial({ color: '#0b1220', metalness: 0.7, roughness: 0.12 })),
    steel: reg.m(new THREE.MeshStandardMaterial({ color: '#aeb8c6', metalness: 1, roughness: 0.3 })),
    tire: reg.m(new THREE.MeshStandardMaterial({ color: '#14171b', roughness: 0.92 })),
    line: reg.m(new THREE.LineBasicMaterial({ color: '#4b5563', transparent: true, opacity: 0.8 })),
    // zinc-chromate primer on the inside of the barrels, frames and floor beams
    primer: reg.m(new THREE.MeshStandardMaterial({ color: '#8aa35e', roughness: 0.72, metalness: 0.15 })),
    liner: reg.m(new THREE.MeshStandardMaterial({ color: '#7d9655', roughness: 0.78, metalness: 0.1, side: THREE.BackSide })),
    rib: reg.m(new THREE.MeshStandardMaterial({ color: '#9fb86f', roughness: 0.6, metalness: 0.2, side: THREE.DoubleSide })),
    spar: reg.m(new THREE.MeshStandardMaterial({ color: '#c9d1db', roughness: 0.35, metalness: 0.9, side: THREE.DoubleSide })),
  };
  Object.values(M).forEach((m) => {
    m.clippingPlanes = [clip];
    m.clipShadows = true;
  });
  // lights keep their colours in every solid look
  const lampRed = reg.m(new THREE.MeshBasicMaterial({ color: '#ff2a2a' }));
  const lampGreen = reg.m(new THREE.MeshBasicMaterial({ color: '#22ff66' }));
  const lampWhite = reg.m(new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  const lamps: THREE.Mesh[] = [];

  const tagged: { mesh: THREE.Mesh; role: Role }[] = [];
  const tailDecals: THREE.Mesh[] = [];
  const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, role: Role, off = new THREE.Vector3()) => {
    reg.g(geo);
    if (role === 'body' || role === 'fuselage' || role === 'fin' || role === 'engine') paintHeat(geo, off);
    const m = new THREE.Mesh(geo, M.cad);
    m.castShadow = true;
    m.receiveShadow = true;
    tagged.push({ mesh: m, role });
    parent.add(m);
    return m;
  };
  const addLines = (parent: THREE.Object3D, pts: THREE.Vector3[]) => {
    const g = reg.g(new THREE.BufferGeometry().setFromPoints(pts));
    const l = new THREE.LineSegments(g, M.line);
    tagged.push({ mesh: l as unknown as THREE.Mesh, role: 'line' });
    parent.add(l);
  };
  const lamp = (parent: THREE.Object3D, mat: THREE.Material, p: THREE.Vector3, r = 0.022) => {
    const m = new THREE.Mesh(reg.g(new THREE.SphereGeometry(r, 10, 8)), mat);
    m.position.copy(p);
    lamps.push(m);
    parent.add(m);
  };

  const root = new THREE.Group();
  const fuselage = new THREE.Group();
  const wingR = new THREE.Group();
  const wingL = new THREE.Group();
  const tail = new THREE.Group();
  const engines = new THREE.Group();
  const gear = new THREE.Group();
  root.add(fuselage, wingR, wingL, tail, engines, gear);

  /* ---- fuselage: nose, centre and aft barrel sections ---- */
  const R0 = 0.36;
  const rf = (x: number) => {
    if (x > 1.3) {
      const t = (x - 1.3) / 0.8;
      return R0 * Math.sqrt(Math.max(0, 1 - Math.pow(t, 1.9)));
    }
    if (x < -0.9) {
      const t = (-0.9 - x) / 1.2;
      return Math.max(0.04, R0 * (1 - Math.pow(t, 1.5) * 0.9));
    }
    return R0;
  };
  /** centreline height: up-swept tail cone and a slightly drooped nose */
  const cy = (x: number) => (x < -0.9 ? 0.11 * Math.pow((-0.9 - x) / 1.2, 2) : 0) + (x > 1.5 ? -0.05 * Math.pow((x - 1.5) / 0.6, 2) : 0);
  const mtx = new THREE.Matrix4();
  const sections = { nose: new THREE.Group(), mid: new THREE.Group(), aft: new THREE.Group() };
  fuselage.add(sections.nose, sections.mid, sections.aft);
  const skin = (x0: number, x1: number, k = 1, closeTail = false) => {
    const n = Math.max(6, Math.round(((x1 - x0) / 4.2) * 140));
    const prof: THREE.Vector2[] = closeTail ? [new THREE.Vector2(0, x0)] : [];
    for (let i = closeTail ? 1 : 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      prof.push(new THREE.Vector2(Math.max(1e-4, rf(x) * k), x));
    }
    const g = new THREE.LatheGeometry(prof, 56);
    g.rotateZ(-Math.PI / 2);
    const p = g.getAttribute('position');
    const uv = g.getAttribute('uv');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      p.setY(i, p.getY(i) + cy(x));
      uv.setY(i, (x + 2.1) / 4.2); // livery runs tail (0) to nose (1) across all three sections
    }
    g.computeVertexNormals();
    return g;
  };
  const SF = AC.SPLIT_FWD;
  const SA = AC.SPLIT_AFT;
  const spans: [THREE.Group, number, number, boolean][] = [
    [sections.aft, -2.1, SA, true],
    [sections.mid, SA, SF, false],
    [sections.nose, SF, 2.1, false],
  ];
  const frameGeo = reg.g(new THREE.TorusGeometry(1, 0.026, 5, 40));
  frameGeo.rotateY(Math.PI / 2);
  spans.forEach(([grp, x0, x1, closeTail]) => {
    add(grp, skin(x0, x1, 1, closeTail), 'fuselage');
    add(grp, skin(x0, x1, 0.975, closeTail), 'liner');
    // circumferential frames, visible through the open barrel ends
    const xs: number[] = [];
    for (let x = x0 + 0.06; x < x1 - 0.03; x += 0.17) if (rf(x) > 0.12 && x < 1.5) xs.push(x);
    const fr = new THREE.InstancedMesh(frameGeo, M.primer, xs.length);
    xs.forEach((x, i) => {
      const r = rf(x) * 0.965;
      mtx.compose(new THREE.Vector3(x, cy(x), 0), new THREE.Quaternion(), new THREE.Vector3(r, r, r));
      fr.setMatrixAt(i, mtx);
    });
    fr.instanceMatrix.needsUpdate = true;
    tagged.push({ mesh: fr as unknown as THREE.Mesh, role: 'primer' });
    grp.add(fr);
  });
  // cabin floor beam grid inside the centre section
  {
    const fl = new THREE.BoxGeometry(SF - SA - 0.04, 0.012, 0.62);
    fl.translate((SF + SA) / 2, -0.13, 0);
    add(sections.mid, fl, 'primer');
  }
  // join lines where the barrels meet
  {
    const pts: THREE.Vector3[] = [];
    [SF, SA].forEach((x) => {
      const r = rf(x) + 0.0025;
      for (let i = 0; i < 64; i++) {
        const a0 = (i / 64) * Math.PI * 2;
        const a1 = ((i + 1) / 64) * Math.PI * 2;
        pts.push(new THREE.Vector3(x, cy(x) + r * Math.cos(a0), r * Math.sin(a0)), new THREE.Vector3(x, cy(x) + r * Math.cos(a1), r * Math.sin(a1)));
      }
    });
    addLines(sections.mid, pts);
  }

  // wing-body fairing
  const fair = new THREE.SphereGeometry(1, 24, 14);
  fair.scale(0.78, 0.11, 0.4);
  fair.translate(0.15, -0.27, 0);
  add(sections.mid, fair, 'body');

  // cabin windows: rounded panes lying on the skin
  {
    const ws = new THREE.Shape();
    const w = 0.021;
    const h = 0.03;
    const rr = 0.012;
    ws.moveTo(-w + rr, -h);
    ws.lineTo(w - rr, -h);
    ws.quadraticCurveTo(w, -h, w, -h + rr);
    ws.lineTo(w, h - rr);
    ws.quadraticCurveTo(w, h, w - rr, h);
    ws.lineTo(-w + rr, h);
    ws.quadraticCurveTo(-w, h, -w, h - rr);
    ws.lineTo(-w, -h + rr);
    ws.quadraticCurveTo(-w, -h, -w + rr, -h);
    const winGeo = reg.g(new THREE.ShapeGeometry(ws, 3));
    const y0 = 0.115;
    const zc = Math.sqrt(R0 * R0 - y0 * y0);
    const wx: number[] = [];
    for (let x = -0.78; x <= 1.3; x += 0.115) if (Math.abs(x - 1.17) > 0.1 && Math.abs(x + 0.95) > 0.1 && Math.abs(x - 0.18) > 0.13) wx.push(x);
    ([[sections.mid, (x: number) => x < SF], [sections.nose, (x: number) => x >= SF]] as const).forEach(([grp, keep]) => {
      const xs = wx.filter(keep);
      const wins = new THREE.InstancedMesh(winGeo, M.dark, xs.length * 2);
      xs.forEach((x, i) => {
        [1, -1].forEach((sd, j) => {
          const n = new THREE.Vector3(0, y0, sd * zc).normalize();
          const up = new THREE.Vector3(0, n.z, -n.y);
          const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), up, n));
          mtx.compose(new THREE.Vector3(x, y0, sd * zc).addScaledVector(n, 0.004), q, new THREE.Vector3(1, 1, 1));
          wins.setMatrixAt(i * 2 + j, mtx);
        });
      });
      wins.instanceMatrix.needsUpdate = true;
      tagged.push({ mesh: wins as unknown as THREE.Mesh, role: 'dark' });
      grp.add(wins);
    });
  }

  // cockpit glazing: curved panes that follow the nose skin. Each pane is a patch between four (x, angle-from-top)
  // corners; its lower edge sits on one sill height, and the gaps between panes read as window posts.
  {
    const SILL = 0.105; // sill height above the fuselage centreline
    const below = (x: number) => Math.acos(Math.min(0.999, SILL / rf(x)));
    const surf = (x: number, a: number, lift: number) => {
      const r = rf(x) + lift;
      return new THREE.Vector3(x, cy(x) + r * Math.cos(a), r * Math.sin(a));
    };
    const patch = (A: [number, number], B: [number, number], C: [number, number], D: [number, number], s: number) => {
      // A aft-top, B fwd-top, C fwd-bottom, D aft-bottom
      const N = 10;
      const pos: number[] = [];
      const idx: number[] = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        for (let j = 0; j <= N; j++) {
          const v = j / N;
          const x = (1 - u) * ((1 - v) * A[0] + v * B[0]) + u * ((1 - v) * D[0] + v * C[0]);
          const a = (1 - u) * ((1 - v) * A[1] + v * B[1]) + u * ((1 - v) * D[1] + v * C[1]);
          const p = surf(x, a * s, 0.0018);
          pos.push(p.x, p.y, p.z);
        }
      }
      for (let i = 0; i < N; i++)
        for (let j = 0; j < N; j++) {
          const k = i * (N + 1) + j;
          if (s < 0) idx.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1);
          else idx.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2);
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = new THREE.Mesh(reg.g(g), M.dark);
      tagged.push({ mesh: m, role: 'dark' });
      sections.nose.add(m);
    };
    [1, -1].forEach((s) => {
      // main windshield: from the centre post down to a raked post at the sill
      patch([1.79, 0.045], [1.948, 0.045], [1.925, below(1.925)], [1.805, 0.6], s);
      // opening side window, between the raked post and the aft post
      patch([1.70, 0.64], [1.79, 0.615], [1.912, below(1.912)], [1.70, below(1.70)], s);
      // aft side window with a raked rear edge
      patch([1.615, 0.69], [1.686, 0.655], [1.686, below(1.686)], [1.628, below(1.628)], s);
    });
  }

  // doors, emergency exits and cargo door as panel lines on the skin
  {
    const rr = 0.3625;
    const rect = (x0: number, x1: number, y0: number, y1: number, s: number) => {
      const P = [new THREE.Vector3(x0, y0, s * rr), new THREE.Vector3(x1, y0, s * rr), new THREE.Vector3(x1, y1, s * rr), new THREE.Vector3(x0, y1, s * rr)];
      return [P[0], P[1], P[1], P[2], P[2], P[3], P[3], P[0]];
    };
    const fwd: THREE.Vector3[] = [];
    const pts: THREE.Vector3[] = [];
    [1, -1].forEach((s) => {
      fwd.push(...rect(1.07, 1.27, -0.2, 0.22, s)); // forward passenger door
      pts.push(...rect(-1.05, -0.85, -0.18, 0.2, s)); // rear door
      pts.push(...rect(0.07, 0.17, -0.02, 0.2, s)); // over-wing exit
      pts.push(...rect(0.29, 0.39, -0.02, 0.2, s));
    });
    addLines(sections.nose, fwd);
    addLines(sections.mid, pts);
    // blade antennas on the crown and belly
    [
      [0.62, 1],
      [0.95, 1],
      [0.35, -1],
    ].forEach(([x, up]) => {
      const sh = new THREE.Shape();
      sh.moveTo(0.05, 0);
      sh.lineTo(-0.03, 0);
      sh.lineTo(-0.045, 0.07);
      sh.lineTo(-0.025, 0.07);
      sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.006, bevelEnabled: false });
      g.translate(0, 0, -0.003);
      if (up < 0) g.rotateX(Math.PI);
      g.translate(x, up * (R0 - 0.004), 0);
      add(sections.mid, g, 'body');
    });
  }

  /* ---- wings ---- */
  const wingSecs: Sec[] = [
    { z: 0.1, xle: 0.92, chord: 1.4, tc: 0.15, camber: 0.012, twist: 0.035, y: -0.18 },
    { z: 0.88, xle: 0.46, chord: 0.98, tc: 0.125, camber: 0.012, twist: 0.012, y: -0.18 },
    { z: 2.2, xle: -0.55, chord: 0.36, tc: 0.095, camber: 0.008, twist: -0.03, y: -0.18 },
  ];
  const WING_LIFT = 0.004;
  const wingStructures: THREE.Group[] = [];
  const pylonCarrier: Record<number, THREE.Group> = {};
  ([[1, wingR], [-1, wingL]] as const).forEach(([s, grp]) => {
    add(grp, loft(wingSecs, s < 0), 'body');
    // control surfaces as panel lines on the upper skin
    const pts: THREE.Vector3[] = [];
    const seg = (z0: number, z1: number, sFrac: number) => {
      const a = surfPt(wingSecs, z0, sFrac, true, WING_LIFT);
      const b = surfPt(wingSecs, z1, sFrac, true, WING_LIFT);
      a.z *= s;
      b.z *= s;
      pts.push(a, b);
    };
    const cross = (z: number, s0: number, s1: number) => {
      const a = surfPt(wingSecs, z, s0, true, WING_LIFT);
      const b = surfPt(wingSecs, z, s1, true, WING_LIFT);
      a.z *= s;
      b.z *= s;
      pts.push(a, b);
    };
    seg(0.32, 1.3, 0.72); // inboard flap hinge line
    seg(1.38, 2.08, 0.77); // aileron
    seg(0.4, 2.1, 0.06); // slat edge
    seg(0.45, 1.25, 0.56); // spoilers
    [0.32, 1.3, 1.38, 2.08].forEach((z) => cross(z, z < 1.35 ? 0.72 : 0.77, 1));
    [0.55, 0.8, 1.05, 1.2].forEach((z) => cross(z, 0.56, 0.72));
    addLines(grp, pts);
    // blended winglet: a short lofted fin at the tip
    const wl = loft(
      [
        { z: 0, xle: -0.5, chord: 0.36, tc: 0.08 },
        { z: 0.34, xle: -0.82, chord: 0.17, tc: 0.07 },
      ],
      false,
      10,
    );
    wl.rotateX(-Math.PI / 2);
    wl.rotateX(s < 0 ? Math.PI : 0);
    wl.translate(0, -0.18, s * 2.2);
    add(grp, wl, 'fin');
    lamp(grp, s > 0 ? lampGreen : lampRed, new THREE.Vector3(-0.83, 0.14, s * 2.205));
    // flap-track fairings ("canoes") under the trailing edge
    [0.52, 0.9, 1.28].forEach((z) => {
      const lo = surfPt(wingSecs, z, 0.78, false);
      const g = new THREE.SphereGeometry(1, 18, 10);
      g.scale(0.26, 0.045, 0.032);
      g.translate(lo.x - 0.02, lo.y - 0.03, s * z);
      add(grp, g, 'body');
    });
    // internal wing box: front and rear spar webs and ribs (shown in the x-ray detail shot)
    const st = new THREE.Group();
    st.visible = false;
    const web = (sFrac: number) => {
      const pos: number[] = [];
      const idx: number[] = [];
      const N = 20;
      for (let i = 0; i <= N; i++) {
        const z = 0.14 + ((2.12 - 0.14) * i) / N;
        const u = surfPt(wingSecs, z, sFrac, true, -0.004);
        const l = surfPt(wingSecs, z, sFrac, false, -0.004);
        pos.push(u.x, u.y, s * z, l.x, l.y, s * z);
        if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = new THREE.Mesh(reg.g(g), M.spar);
      st.add(m);
    };
    web(0.15);
    web(0.62);
    for (let z = 0.2; z < 2.12; z += 0.12) {
      const pos: number[] = [];
      const idx: number[] = [];
      const N = 8;
      for (let i = 0; i <= N; i++) {
        const f = 0.15 + ((0.62 - 0.15) * i) / N;
        const u = surfPt(wingSecs, z, f, true, -0.005);
        const l = surfPt(wingSecs, z, f, false, -0.005);
        pos.push(u.x, u.y, s * z, l.x, l.y, s * z);
        if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      st.add(new THREE.Mesh(reg.g(g), M.rib));
    }
    grp.add(st);
    wingStructures.push(st);
    // pylons hang from the wing; this carrier cancels the dihedral so they stay level
    const pc = new THREE.Group();
    pc.rotation.x = 0.05 * s;
    grp.add(pc);
    pylonCarrier[s] = pc;
    grp.rotation.x = -0.05 * s;
  });

  /* ---- tail unit ---- */
  const hSecs: Sec[] = [
    { z: 0.05, xle: -1.5, chord: 0.58, tc: 0.1, y: 0.04 },
    { z: 1.0, xle: -1.98, chord: 0.27, tc: 0.08, y: 0.06 },
  ];
  ([1, -1] as const).forEach((s) => {
    add(tail, loft(hSecs, s < 0, 10), 'body');
    const pts: THREE.Vector3[] = [];
    const a = surfPt(hSecs, 0.12, 0.7, true, 0.003);
    const b = surfPt(hSecs, 0.98, 0.7, true, 0.003);
    a.z *= s;
    b.z *= s;
    pts.push(a, b);
    addLines(tail, pts);
  });
  {
    const finG = loft(
      [
        { z: 0.22, xle: -1.18, chord: 0.78, tc: 0.11 },
        { z: 1.04, xle: -1.99, chord: 0.17, tc: 0.08 },
      ],
      false,
      12,
    );
    finG.rotateX(-Math.PI / 2);
    add(tail, finG, 'fin');
    const pts = [new THREE.Vector3(-1.78, 0.3, 0.017), new THREE.Vector3(-1.98, 0.99, 0.017), new THREE.Vector3(-1.78, 0.3, -0.017), new THREE.Vector3(-1.98, 0.99, -0.017)];
    addLines(tail, pts);
    // logo discs on both sides of the fin, just proud of its skin
    const disc = reg.g(new THREE.CircleGeometry(0.19, 48));
    ([1, -1] as const).forEach((s) => {
      const d = new THREE.Mesh(disc, M.tailLogo);
      d.position.set(-1.82, 0.6, s * 0.031);
      if (s < 0) d.rotation.y = Math.PI;
      d.visible = false;
      tail.add(d);
      tailDecals.push(d);
    });
    lamp(tail, lampWhite, new THREE.Vector3(-2.13, 1.0, 0), 0.02);
    lamp(fuselage, lampRed, new THREE.Vector3(0.3, 0.37, 0), 0.02); // beacon
    lamp(tail, lampWhite, new THREE.Vector3(-2.14, 0.14, 0), 0.018);
  }

  /* ---- engines ---- */
  const nac = new THREE.SplineCurve([
    new THREE.Vector2(0.0, -0.44),
    new THREE.Vector2(0.07, -0.43),
    new THREE.Vector2(0.15, -0.3),
    new THREE.Vector2(0.2, -0.05),
    new THREE.Vector2(0.215, 0.15),
    new THREE.Vector2(0.205, 0.33),
    new THREE.Vector2(0.2, 0.41),
    new THREE.Vector2(0.185, 0.445),
    new THREE.Vector2(0.158, 0.44),
    new THREE.Vector2(0.15, 0.4),
    new THREE.Vector2(0.145, 0.3),
    new THREE.Vector2(0.0, 0.28),
  ]).getPoints(60).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
  const engineGroups: THREE.Group[] = [];
  const fans: THREE.Object3D[] = [];
  // wide-chord fan blade: twisted from root to tip and slightly swept, built double-sided
  const fanBlade = (() => {
    const NR = 7;
    const NC = 4;
    const r0 = 0.045;
    const r1 = 0.142;
    const front: number[] = [];
    for (let i = 0; i <= NR; i++) {
      const f = i / NR;
      const r = r0 + (r1 - r0) * f;
      const th = 1.0 - 0.72 * f; // blade angle from the plane of rotation
      const ch = 0.034 + 0.03 * Math.sin(f * Math.PI * 0.8);
      for (let j = 0; j <= NC; j++) {
        const c = (j / NC - 0.5) * ch;
        const camber = 0.004 * (1 - (2 * j / NC - 1) ** 2);
        front.push(c * Math.sin(th) - 0.012 * f + camber * Math.cos(th), r, c * Math.cos(th) - camber * Math.sin(th));
      }
    }
    const idxF: number[] = [];
    for (let i = 0; i < NR; i++)
      for (let j = 0; j < NC; j++) {
        const a = i * (NC + 1) + j;
        idxF.push(a, a + 1, a + NC + 1, a + 1, a + NC + 2, a + NC + 1);
      }
    const g1 = new THREE.BufferGeometry();
    g1.setAttribute('position', new THREE.Float32BufferAttribute(front, 3));
    g1.setIndex(idxF);
    g1.computeVertexNormals();
    const nF = Array.from(g1.getAttribute('normal').array as Float32Array);
    const cnt = front.length / 3;
    const pos = [...front, ...front];
    const nor = [...nF, ...nF.map((v) => -v)];
    const idx = [...idxF];
    for (let k = 0; k < idxF.length; k += 3) idx.push(idxF[k] + cnt, idxF[k + 2] + cnt, idxF[k + 1] + cnt);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    g1.dispose();
    return reg.g(g);
  })();
  const FAN_N = 22;
  [1, -1].forEach((s) => {
    const eg = new THREE.Group();
    eg.position.set(ENG.x, ENG.y, s * ENG.z);
    const ng = new THREE.LatheGeometry(nac, 44);
    ng.rotateZ(-Math.PI / 2);
    add(eg, ng, 'engine', new THREE.Vector3(ENG.x, ENG.y, s * ENG.z));
    // fan face: dark disc, 18 blades and a spinner
    const fan = reg.g(new THREE.CircleGeometry(0.15, 32));
    fan.rotateY(Math.PI / 2);
    fan.translate(0.3, 0, 0);
    const fm = new THREE.Mesh(fan, M.dark);
    tagged.push({ mesh: fm, role: 'dark' });
    eg.add(fm);
    // fan case: dark inner barrel behind the intake lip
    const fc = reg.g(new THREE.CylinderGeometry(0.152, 0.152, 0.2, 40, 1, true));
    fc.rotateZ(Math.PI / 2);
    fc.translate(0.27, 0, 0);
    const fcm = new THREE.Mesh(fc, M.dark);
    tagged.push({ mesh: fcm, role: 'dark' });
    eg.add(fcm);
    const blades = new THREE.InstancedMesh(fanBlade, M.steel, FAN_N);
    const bm = new THREE.Matrix4();
    for (let i = 0; i < FAN_N; i++) {
      const a = (i / FAN_N) * Math.PI * 2;
      bm.compose(new THREE.Vector3(0.32, 0, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(a, 0, 0)), new THREE.Vector3(1, 1, 1));
      blades.setMatrixAt(i, bm);
    }
    blades.instanceMatrix.needsUpdate = true;
    blades.castShadow = true;
    tagged.push({ mesh: blades as unknown as THREE.Mesh, role: 'steel' });
    eg.add(blades);
    fans.push(blades);
    const spin = reg.g(new THREE.ConeGeometry(0.045, 0.12, 20));
    spin.rotateZ(-Math.PI / 2);
    spin.translate(0.36, 0, 0);
    const sp = new THREE.Mesh(spin, M.steel);
    sp.castShadow = true;
    tagged.push({ mesh: sp, role: 'steel' });
    eg.add(sp);
    const plug = reg.g(new THREE.ConeGeometry(0.075, 0.2, 20));
    plug.rotateZ(Math.PI / 2);
    plug.translate(-0.4, 0, 0);
    const pm = new THREE.Mesh(plug, M.steel);
    pm.castShadow = true;
    tagged.push({ mesh: pm, role: 'steel' });
    eg.add(pm);
    // pylon: swept aerofoil-section fairing between nacelle and wing
    const sh = new THREE.Shape();
    sh.moveTo(0.3, 0.12);
    sh.lineTo(0.08, 0.265);
    sh.lineTo(-0.32, 0.27);
    sh.lineTo(-0.34, 0.12);
    sh.lineTo(-0.05, 0.1);
    sh.closePath();
    const pg = new THREE.ExtrudeGeometry(sh, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
    pg.translate(ENG.x, ENG.y, s * ENG.z - 0.0225);
    add(pylonCarrier[s], pg, 'body');
    engines.add(eg);
    engineGroups.push(eg);
  });

  /* ---- landing gear: nose + two bogies; pivot at the fuselage so scale.y extends the leg ---- */
  const gearLegs: THREE.Group[] = [];
  const leg = (x: number, z: number, main: boolean) => {
    const lg = new THREE.Group();
    lg.position.set(x, -0.3, z);
    const cyl = (r0: number, r1: number, len: number, y: number, mat: THREE.Material, role: Role) => {
      const g = reg.g(new THREE.CylinderGeometry(r0, r1, len, 14));
      const m = new THREE.Mesh(g, mat);
      m.position.y = y;
      m.castShadow = true;
      tagged.push({ mesh: m, role });
      lg.add(m);
      return m;
    };
    cyl(main ? 0.024 : 0.02, main ? 0.026 : 0.022, 0.2, -0.1, M.steel, 'steel'); // oleo cylinder
    cyl(main ? 0.014 : 0.012, main ? 0.014 : 0.012, 0.15, -0.27, M.steel, 'steel'); // piston
    // torque link
    const tl = reg.g(new THREE.BoxGeometry(0.012, 0.09, 0.012));
    const tlm = new THREE.Mesh(tl, M.steel);
    tlm.position.set(-0.03, -0.17, 0);
    tlm.rotation.z = 0.5;
    tagged.push({ mesh: tlm, role: 'steel' });
    lg.add(tlm);
    // axle, tyres and hubs
    const rad = main ? 0.075 : 0.07;
    const tyre = reg.g(new THREE.CylinderGeometry(rad, rad, 0.05, 24));
    tyre.rotateX(Math.PI / 2);
    const hub = reg.g(new THREE.CylinderGeometry(rad * 0.55, rad * 0.55, 0.054, 16));
    hub.rotateX(Math.PI / 2);
    const axleY = -0.34;
    const axle = reg.g(new THREE.CylinderGeometry(0.01, 0.01, 0.16, 8));
    axle.rotateX(Math.PI / 2);
    const am = new THREE.Mesh(axle, M.steel);
    am.position.y = axleY;
    tagged.push({ mesh: am, role: 'steel' });
    lg.add(am);
    [-0.045, 0.045].forEach((dz) => {
      const wm = new THREE.Mesh(tyre, M.tire);
      wm.position.set(0, axleY - (rad === 0.075 ? 0 : 0.005), dz);
      wm.castShadow = true;
      tagged.push({ mesh: wm, role: 'tire' });
      lg.add(wm);
      const hm = new THREE.Mesh(hub, M.steel);
      hm.position.copy(wm.position);
      tagged.push({ mesh: hm, role: 'steel' });
      lg.add(hm);
    });
    gear.add(lg);
    gearLegs.push(lg);
  };
  leg(1.33, 0, false);
  leg(-0.05, 0.52, true);
  leg(-0.05, -0.52, true);

  /* ---- looks ---- */
  const WIRE: Partial<Record<Mode, THREE.Material>> = { ghost: M.ghost, sketch: M.sketch, blueprint: M.blueprint };
  const setMode = (m: Mode) => {
    const wire = WIRE[m];
    tagged.forEach(({ mesh, role }) => {
      mesh.visible = true;
      mesh.castShadow = !wire;
      if (role === 'primer' || role === 'liner') {
        mesh.visible = !wire;
        mesh.material = role === 'primer' ? M.primer : M.liner;
      } else if (role === 'dark') {
        mesh.visible = !wire;
        mesh.material = M.dark;
      } else if (role === 'line') {
        mesh.visible = !wire && m !== 'heat' && m !== 'scan';
      } else if (role === 'steel') {
        mesh.material = wire ?? M.steel;
      } else if (role === 'tire') {
        mesh.material = wire ?? M.tire;
      } else if (wire) mesh.material = wire;
      else if (m === 'brand') mesh.material = role === 'fin' ? M.finalFin : role === 'engine' ? M.finalEngine : role === 'fuselage' ? M.brandFus : M.finalBody;
      else if (m === 'final') mesh.material = role === 'fin' ? M.finalFin : role === 'engine' ? M.finalEngine : role === 'fuselage' ? M.finalFus : M.finalBody;
      else if (m === 'service') mesh.material = role === 'fin' ? M.serviceFin : role === 'engine' ? M.finalEngine : role === 'fuselage' ? M.serviceFus : M.service;
      else mesh.material = M[m];
    });
    lamps.forEach((l) => (l.visible = !wire));
    tailDecals.forEach((d) => {
      d.visible = m === 'brand' || m === 'service';
      d.material = m === 'service' ? M.tailLogoWorn : M.tailLogo;
    });
  };
  setMode('ghost');

  return {
    root,
    parts: { fuselage, wingR, wingL, tail, engines, gear },
    gearLegs,
    engineGroups,
    fans,
    sections,
    wingStructures,
    setMode,
    clip,
    dispose: () => {
      reg.dispose();
      textures.forEach((t) => t.dispose());
    },
  };
}
