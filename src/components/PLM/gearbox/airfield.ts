import * as THREE from 'three';
import type { Registry } from './build';

/* Procedural airfield dressing for the lifecycle film. Everything is generated locally (canvas textures and plain
   geometry): concrete apron, grass, asphalt taxiway with painted lines, numbered landing pads and one facility
   building per PLM stage. Nothing is downloaded. */

function cv(w: number, h: number) {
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
function tex(c: HTMLCanvasElement, repeat = false, aniso = 8) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** concrete slabs with expansion joints, speckle and tyre stains */
export function concreteTexture() {
  const { c, g } = cv(512, 512);
  const r = rng(11);
  g.fillStyle = '#9ea5ae';
  g.fillRect(0, 0, 512, 512);
  for (let sx = 0; sx < 2; sx++) {
    for (let sy = 0; sy < 2; sy++) {
      const v = 150 + Math.floor(r() * 16);
      g.fillStyle = `rgb(${v},${v + 3},${v + 8})`;
      g.fillRect(sx * 256, sy * 256, 256, 256);
    }
  }
  for (let i = 0; i < 9000; i++) {
    const v = 150 + Math.floor(r() * 80);
    g.fillStyle = `rgba(${v},${v},${v + 6},0.35)`;
    g.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2);
  }
  for (let i = 0; i < 14; i++) {
    g.fillStyle = `rgba(70,76,86,${0.03 + r() * 0.05})`;
    g.beginPath();
    g.ellipse(r() * 512, r() * 512, 20 + r() * 50, 6 + r() * 12, r() * 3, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = 'rgba(70,76,86,0.75)';
  g.lineWidth = 2;
  g.strokeRect(0, 0, 512, 512);
  g.beginPath();
  g.moveTo(256, 0);
  g.lineTo(256, 512);
  g.moveTo(0, 256);
  g.lineTo(512, 256);
  g.stroke();
  return tex(c, true);
}

export function grassTexture() {
  const { c, g } = cv(256, 256);
  const r = rng(5);
  g.fillStyle = '#86a777';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 7000; i++) {
    const v = r();
    g.fillStyle = v < 0.5 ? `rgba(98,132,84,${0.3 + r() * 0.3})` : `rgba(160,190,130,${0.25 + r() * 0.3})`;
    g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 2 + r() * 3);
  }
  return tex(c, true);
}

/** asphalt strip: white edge lines and a dashed yellow centre line baked in; u runs along the taxiway */
export function taxiwayTexture() {
  const { c, g } = cv(256, 128);
  const r = rng(3);
  g.fillStyle = '#3c4149';
  g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 2600; i++) {
    const v = 50 + Math.floor(r() * 50);
    g.fillStyle = `rgba(${v},${v + 2},${v + 8},0.55)`;
    g.fillRect(r() * 256, r() * 128, 1 + r() * 2, 1 + r() * 2);
  }
  g.fillStyle = '#e8ecf1';
  g.fillRect(0, 8, 256, 4);
  g.fillRect(0, 116, 256, 4);
  g.fillStyle = '#f5c518';
  g.fillRect(0, 61, 150, 6);
  return tex(c, true);
}

/** painted landing pad: coloured disc, white ring, stage number and approach chevrons */
export function padTexture(n: number, colour: string) {
  const S = 256;
  const { c, g } = cv(S, S);
  const r = rng(40 + n);
  g.clearRect(0, 0, S, S);
  g.save();
  g.beginPath();
  g.arc(S / 2, S / 2, S / 2 - 1, 0, Math.PI * 2);
  g.clip();
  g.fillStyle = colour;
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 1800; i++) {
    g.fillStyle = `rgba(255,255,255,${r() * 0.09})`;
    g.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2);
    g.fillStyle = `rgba(0,0,0,${r() * 0.07})`;
    g.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2);
  }
  g.restore();
  g.strokeStyle = '#ffffff';
  g.lineWidth = 7;
  g.beginPath();
  g.arc(S / 2, S / 2, S / 2 - 12, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 3;
  g.beginPath();
  g.arc(S / 2, S / 2, S / 2 - 30, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.96)';
  g.font = '800 120px Inter, Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(n), S / 2, S / 2 + 6);
  // chevrons on the approach side (canvas left = aircraft nose direction after the pad is laid flat)
  g.fillStyle = 'rgba(255,255,255,0.85)';
  [0, 1].forEach((i) => {
    const x = 30 + i * 16;
    g.beginPath();
    g.moveTo(x, S / 2 - 10);
    g.lineTo(x - 9, S / 2);
    g.lineTo(x, S / 2 + 10);
    g.lineTo(x + 5, S / 2 + 10);
    g.lineTo(x - 4, S / 2);
    g.lineTo(x + 5, S / 2 - 10);
    g.fill();
  });
  return tex(c);
}

/** flat asphalt ribbon that follows a closed curve (x/z plane) */
export function taxiwayGeometry(curve: THREE.Curve<THREE.Vector3>, halfWidth: number, y: number, u0 = 0, u1 = 1, segs = 200, tile = 3) {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const len = curve.getLength();
  const P = new THREE.Vector3();
  const T = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    const u = u0 + ((u1 - u0) * i) / segs;
    curve.getPointAt(u % 1, P);
    curve.getTangentAt(u % 1, T);
    const nx = T.z;
    const nz = -T.x;
    pos.push(P.x + nx * halfWidth, y, P.z + nz * halfWidth, P.x - nx * halfWidth, y, P.z - nz * halfWidth);
    const tu = (u * len) / tile;
    uv.push(tu, 0, tu, 1);
    if (i < segs) {
      const a = i * 2;
      idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // make the normals point up regardless of winding
  const n = g.getAttribute('normal');
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return { geo: g, length: len };
}

/* ------------------------------------------------------------------ buildings */

export type FacilityKind = 'office' | 'tunnel' | 'warehouse' | 'factory' | 'hangar';

function facadeTexture(cols: number, rows: number, wall: string, opts: { doors?: boolean } = {}) {
  const S = 256;
  const { c, g } = cv(S, S);
  g.fillStyle = wall;
  g.fillRect(0, 0, S, S);
  if (opts.doors) {
    const dw = (S - 24) / cols;
    for (let i = 0; i < cols; i++) {
      const x = 12 + i * dw + 6;
      const grd = g.createLinearGradient(0, 70, 0, S);
      grd.addColorStop(0, '#59616d');
      grd.addColorStop(1, '#2c323b');
      g.fillStyle = grd;
      g.fillRect(x, 96, dw - 12, S - 96);
      g.strokeStyle = 'rgba(255,255,255,0.18)';
      g.lineWidth = 2;
      for (let k = 1; k < 7; k++) {
        g.beginPath();
        g.moveTo(x, 96 + k * 22);
        g.lineTo(x + dw - 12, 96 + k * 22);
        g.stroke();
      }
    }
  } else {
    const mx = 14;
    const my = 18;
    const cw = (S - 2 * mx) / cols;
    const ch = (S - 2 * my) / rows;
    for (let rr = 0; rr < rows; rr++) {
      for (let cc = 0; cc < cols; cc++) {
        const x = mx + cc * cw + 3;
        const y = my + rr * ch + 4;
        const grd = g.createLinearGradient(x, y, x + cw, y + ch);
        grd.addColorStop(0, '#a9cdee');
        grd.addColorStop(0.5, '#6f9cc4');
        grd.addColorStop(1, '#3d6489');
        g.fillStyle = grd;
        g.fillRect(x, y, cw - 6, ch - 8);
        g.fillStyle = 'rgba(255,255,255,0.28)';
        g.beginPath();
        g.moveTo(x, y + ch - 8);
        g.lineTo(x + (cw - 6) * 0.45, y);
        g.lineTo(x + (cw - 6) * 0.65, y);
        g.lineTo(x + (cw - 6) * 0.2, y + ch - 8);
        g.fill();
        g.fillStyle = 'rgba(40,50,64,0.55)';
        g.fillRect(x - 1, y + ch - 8, cw - 4, 3);
      }
    }
  }
  return tex(c);
}

function corrugatedTexture(base: string) {
  const { c, g } = cv(256, 64);
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 64);
  for (let x = 0; x < 256; x += 8) {
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.fillRect(x, 0, 3, 64);
    g.fillStyle = 'rgba(0,0,0,0.12)';
    g.fillRect(x + 4, 0, 3, 64);
  }
  return tex(c, true);
}

export interface Facility {
  group: THREE.Group;
  textures: THREE.Texture[];
}

/** One low-rise building per PLM stage. Front faces +z; the group's origin is at the centre of its footprint. */
export function makeFacility(kind: FacilityKind, accent: string, reg: Registry): Facility {
  const group = new THREE.Group();
  const textures: THREE.Texture[] = [];
  const std = (o: THREE.MeshStandardMaterialParameters) => reg.m(new THREE.MeshStandardMaterial(o));
  const roofMat = std({ color: '#8d96a3', roughness: 0.8, metalness: 0.2 });
  const accentMat = std({ color: accent, roughness: 0.5, metalness: 0.1 });
  const metal = std({ color: '#c9d1db', roughness: 0.45, metalness: 0.7 });
  const dark = std({ color: '#2b313a', roughness: 0.7, metalness: 0.3 });
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(reg.g(g), m);
    o.position.set(x, y, z);
    o.castShadow = true;
    o.receiveShadow = true;
    group.add(o);
    return o;
  };
  const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], x: number, y: number, z: number) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);

  if (kind === 'office') {
    const W = 2.3;
    const H = 1.05;
    const D = 1.2;
    const fx = facadeTexture(7, 4, '#dfe5ec');
    const fs = facadeTexture(4, 4, '#dfe5ec');
    textures.push(fx, fs);
    const front = std({ map: fx, roughness: 0.35, metalness: 0.15 });
    const side = std({ map: fs, roughness: 0.35, metalness: 0.15 });
    box(W, H, D, [side, side, roofMat, roofMat, front, front], 0, H / 2, 0);
    box(W + 0.06, 0.05, D + 0.06, accentMat, 0, H + 0.025, 0);
    box(0.5, 0.14, 0.4, metal, -0.6, H + 0.12, 0.1); // roof plant
    box(0.4, 0.1, 0.3, metal, 0.4, H + 0.1, -0.2);
    box(0.9, 0.05, 0.4, accentMat, 0, 0.42, D / 2 + 0.2); // entrance canopy
    [-0.38, 0.38].forEach((x) => box(0.03, 0.42, 0.03, metal, x, 0.21, D / 2 + 0.36));
  } else if (kind === 'warehouse') {
    const W = 2.9;
    const H = 0.62;
    const D = 1.3;
    const fd = facadeTexture(6, 1, '#cfd6df', { doors: true });
    const cor = corrugatedTexture('#d7dde5');
    cor.repeat.set(6, 1);
    textures.push(fd, cor);
    const front = std({ map: fd, roughness: 0.55, metalness: 0.2 });
    const wall = std({ map: cor, roughness: 0.55, metalness: 0.4 });
    box(W, H, D, [wall, wall, roofMat, roofMat, front, wall], 0, H / 2, 0);
    box(W + 0.04, 0.06, 0.05, accentMat, 0, H - 0.05, D / 2 + 0.03);
    box(W - 0.2, 0.04, 0.5, accentMat, 0, 0.5, D / 2 + 0.28); // dock canopy
    // pallet stack in front of a dock door
    box(0.3, 0.16, 0.3, std({ color: '#b98a54', roughness: 0.9 }), -0.8, 0.08, D / 2 + 0.3);
    box(0.28, 0.2, 0.28, std({ color: '#c9a36a', roughness: 0.9 }), -0.8, 0.26, D / 2 + 0.3);
  } else if (kind === 'factory') {
    const W = 2.8;
    const H = 0.55;
    const D = 1.5;
    const cor = corrugatedTexture('#d8dee6');
    cor.repeat.set(7, 1);
    const fd = facadeTexture(5, 1, '#cfd6df', { doors: true });
    textures.push(cor, fd);
    const wall = std({ map: cor, roughness: 0.55, metalness: 0.4 });
    const front = std({ map: fd, roughness: 0.55, metalness: 0.2 });
    box(W, H, D, [wall, wall, roofMat, roofMat, front, wall], 0, H / 2, 0);
    // saw-tooth roof with glazed faces
    const tooth = new THREE.Shape();
    tooth.moveTo(0, 0);
    tooth.lineTo(0.7, 0);
    tooth.lineTo(0.7, 0.3);
    tooth.closePath();
    const glass = std({ color: '#8dbbe0', roughness: 0.15, metalness: 0.4 });
    for (let i = 0; i < 4; i++) {
      const g = new THREE.ExtrudeGeometry(tooth, { depth: D - 0.1, bevelEnabled: false });
      g.translate(-W / 2 + 0.08 + i * 0.7, H, -(D - 0.1) / 2);
      mesh(g, [roofMat, glass]);
    }
    // chimney with accent band
    const ch = new THREE.CylinderGeometry(0.09, 0.11, 1.0, 16);
    mesh(ch, metal, W / 2 - 0.25, H + 0.5, -D / 2 + 0.3);
    mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.1, 16), accentMat, W / 2 - 0.25, H + 0.9, -D / 2 + 0.3);
    // yard crane gantry
    box(0.04, 0.5, 0.04, dark, -W / 2 - 0.2, 0.25, D / 2 - 0.1);
    box(0.04, 0.5, 0.04, dark, -W / 2 - 0.2, 0.25, -D / 2 + 0.1);
    box(0.04, 0.04, D - 0.1, dark, -W / 2 - 0.2, 0.52, 0);
  } else if (kind === 'hangar') {
    const W = 2.5;
    const D = 1.9;
    const R = 0.62;
    const cor = corrugatedTexture('#e4e9f0');
    cor.repeat.set(10, 1);
    textures.push(cor);
    const shell = std({ map: cor, roughness: 0.5, metalness: 0.5, side: THREE.DoubleSide });
    // half-cylinder roof lying along z
    const arc = new THREE.CylinderGeometry(R, R, D, 36, 1, true, Math.PI / 2, Math.PI);
    arc.rotateX(Math.PI / 2); // axis along z, arch in the upper half
    arc.scale(W / (2 * R), 1, 1);
    mesh(arc, shell, 0, 0, 0);
    // front gable + door
    const gable = new THREE.Shape();
    gable.absarc(0, 0, R, 0, Math.PI, false);
    gable.closePath();
    const gg = new THREE.ShapeGeometry(gable, 36);
    gg.scale(W / (2 * R), 1, 1);
    const door = std({ color: '#566070', roughness: 0.6, metalness: 0.4 });
    const frontFace = mesh(gg, door, 0, 0, D / 2);
    frontFace.castShadow = false;
    const backFace = mesh(gg.clone(), shell, 0, 0, -D / 2);
    backFace.rotation.y = Math.PI;
    // door panel seams and accent header
    for (let i = -3; i <= 3; i++) box(0.012, R * 0.85 * Math.sqrt(Math.max(0.05, 1 - Math.pow((i * 0.28) / (W / 2), 2))), 0.01, dark, i * 0.28, (R * 0.85 * Math.sqrt(Math.max(0.05, 1 - Math.pow((i * 0.28) / (W / 2), 2)))) / 2, D / 2 + 0.006);
    box(W * 0.72, 0.05, 0.02, accentMat, 0, R * 0.9, D / 2 + 0.012);
    // low office annex
    box(0.55, 0.28, 0.5, std({ color: '#d3dae3', roughness: 0.5, metalness: 0.2 }), W / 2 + 0.28, 0.14, D / 2 - 0.3);
    box(0.57, 0.03, 0.52, accentMat, W / 2 + 0.28, 0.295, D / 2 - 0.3);
  } else {
    // wind tunnel: closed return circuit with fan, test section and flow-straightener
    const tube = std({ color: '#d9dfe7', roughness: 0.4, metalness: 0.6 });
    const glass = std({ color: '#9ec8ea', roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.75 });
    const LX = 2.5;
    const LZ = 1.25;
    const r = 0.2;
    const y = r + 0.05;
    const leg = (len: number, x: number, z: number, rotY: number, mat: THREE.Material = tube, rad = r) => {
      const c = mesh(new THREE.CylinderGeometry(rad, rad, len, 28), mat, x, y, z);
      c.rotation.z = Math.PI / 2;
      c.rotation.y = rotY;
      return c;
    };
    const legZ = (len: number, x: number, z: number) => {
      const c = mesh(new THREE.CylinderGeometry(r, r, len, 28), tube, x, y, z);
      c.rotation.x = Math.PI / 2;
    };
    leg(LX - 2 * 0.45, 0, -LZ / 2, 0); // long leg with the test section
    legZ(LZ - 2 * 0.45, LX / 2, 0);
    leg(LX - 2 * 0.45, 0, LZ / 2, 0);
    legZ(LZ - 2 * 0.45, -LX / 2, 0);
    // rounded corners
    ([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).forEach(([sx, sz]) => {
      const t = new THREE.TorusGeometry(0.45, r, 20, 24, Math.PI / 2);
      const m = mesh(t, tube, sx * (LX / 2 - 0.45), y, sz * (LZ / 2 - 0.45));
      m.rotation.x = Math.PI / 2;
      m.rotation.z = sx > 0 ? (sz > 0 ? 0 : Math.PI * 1.5) : sz > 0 ? Math.PI / 2 : Math.PI;
    });
    // glazed test section with a model mount
    const ts = mesh(new THREE.CylinderGeometry(r * 1.12, r * 1.12, 0.6, 28), glass, 0, y, -LZ / 2);
    ts.rotation.z = Math.PI / 2;
    box(0.02, 0.2, 0.02, dark, 0, y - 0.06, -LZ / 2);
    // fan housing
    const fanH = mesh(new THREE.CylinderGeometry(r * 1.2, r * 1.2, 0.3, 28), accentMat, 0, y, LZ / 2);
    fanH.rotation.z = Math.PI / 2;
    // support legs
    [-0.8, 0.8].forEach((x) => [-LZ / 2, LZ / 2].forEach((z) => box(0.06, y - r, 0.06, dark, x, (y - r) / 2, z)));
    // control room
    box(0.5, 0.3, 0.4, std({ color: '#d3dae3', roughness: 0.5, metalness: 0.2 }), 0, 0.15, LZ / 2 + 0.55);
    box(0.52, 0.03, 0.42, accentMat, 0, 0.315, LZ / 2 + 0.55);
  }
  return { group, textures };
}
