import * as THREE from 'three';
import { Registry } from './build';

/* Parametric passenger jet built from real geometry (lathed fuselage, swept extruded wings, tail unit,
   engine nacelles, windows, retractable landing gear). Nose points along +x, up is +y, length ≈ 4.2. */

export type Mode = 'ghost' | 'sketch' | 'cad' | 'heat' | 'bom' | 'blueprint' | 'raw' | 'scan' | 'final' | 'service';
type Role = 'body' | 'fin' | 'engine' | 'dark' | 'steel' | 'tire';

export interface Aircraft {
  root: THREE.Group;
  parts: { fuselage: THREE.Group; wingR: THREE.Group; wingL: THREE.Group; tail: THREE.Group; engines: THREE.Group; gear: THREE.Group };
  /** groups whose scale.y extends the landing gear (pivot at the fuselage) */
  gearLegs: THREE.Group[];
  engineGroups: THREE.Group[];
  setMode: (m: Mode) => void;
  /** world-space clipping plane shared by every material (move it to dissolve between two looks) */
  clip: THREE.Plane;
  dispose: () => void;
}

export const AC = { LENGTH: 4.2, WHEEL_DROP: 0.64 };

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
    const lip = Math.exp(-(((x - 0.87) / 0.12) ** 2)) * (Math.abs(y + 0.38) < 0.3 && az > 0.6 ? 0.6 : 0);
    const base = 0.26 + 0.1 * Math.sin(3 * x + 2 * az) + (y > 0.1 ? -0.06 : 0.05);
    const v = Math.min(1, Math.max(0, base + nose + le + lip));
    c.setHSL((1 - v) * 0.68, 1, 0.5);
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

export function buildAircraft(): Aircraft {
  const reg = new Registry();
  const clip = new THREE.Plane(new THREE.Vector3(1, 0, 0), 1e6);
  const M = {
    ghost: reg.m(new THREE.MeshBasicMaterial({ color: '#0284c7', transparent: true, opacity: 0.32, depthWrite: false })),
    sketch: reg.m(new THREE.MeshBasicMaterial({ color: '#d97706', wireframe: true, transparent: true, opacity: 0.85, depthWrite: false })),
    blueprint: reg.m(new THREE.MeshBasicMaterial({ color: '#1d4ed8', wireframe: true, transparent: true, opacity: 0.85, depthWrite: false })),
    cad: reg.m(new THREE.MeshStandardMaterial({ color: '#9db4cf', metalness: 0.85, roughness: 0.28 })),
    heat: reg.m(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.1, roughness: 0.5 })),
    bom: reg.m(new THREE.MeshStandardMaterial({ color: '#eef2f7', metalness: 0.15, roughness: 0.55 })),
    raw: reg.m(new THREE.MeshStandardMaterial({ color: '#c3c9d2', metalness: 1, roughness: 0.42 })),
    scan: reg.m(new THREE.MeshStandardMaterial({ color: '#0e7490', emissive: new THREE.Color('#22d3ee'), emissiveIntensity: 0.45, metalness: 0.4, roughness: 0.35 })),
    finalBody: reg.m(new THREE.MeshPhysicalMaterial({ color: '#f5f8fc', metalness: 0.35, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 })),
    finalFin: reg.m(new THREE.MeshPhysicalMaterial({ color: '#1d4ed8', metalness: 0.3, roughness: 0.25, clearcoat: 1 })),
    finalEngine: reg.m(new THREE.MeshPhysicalMaterial({ color: '#cfd8e3', metalness: 0.8, roughness: 0.25 })),
    service: reg.m(new THREE.MeshStandardMaterial({ color: '#e1e7ee', metalness: 0.25, roughness: 0.6 })),
    serviceFin: reg.m(new THREE.MeshStandardMaterial({ color: '#1e3a8a', metalness: 0.2, roughness: 0.55 })),
    dark: reg.m(new THREE.MeshStandardMaterial({ color: '#0b1220', metalness: 0.6, roughness: 0.2 })),
    steel: reg.m(new THREE.MeshStandardMaterial({ color: '#a2adbb', metalness: 1, roughness: 0.35 })),
    tire: reg.m(new THREE.MeshStandardMaterial({ color: '#15181d', roughness: 0.9 })),
  };
  Object.values(M).forEach((m) => (m.clippingPlanes = [clip]));

  const tagged: { mesh: THREE.Mesh; role: Role }[] = [];
  const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, role: Role, off = new THREE.Vector3()) => {
    reg.g(geo);
    if (role === 'body' || role === 'fin' || role === 'engine') paintHeat(geo, off);
    const m = new THREE.Mesh(geo, M.cad);
    m.castShadow = false;
    tagged.push({ mesh: m, role });
    parent.add(m);
    return m;
  };

  const root = new THREE.Group();
  const fuselage = new THREE.Group();
  const wingR = new THREE.Group();
  const wingL = new THREE.Group();
  const tail = new THREE.Group();
  const engines = new THREE.Group();
  const gear = new THREE.Group();
  root.add(fuselage, wingR, wingL, tail, engines, gear);

  // fuselage: lathe around the x axis
  const prof = new THREE.SplineCurve([
    new THREE.Vector2(0.0, -2.1),
    new THREE.Vector2(0.09, -1.95),
    new THREE.Vector2(0.2, -1.45),
    new THREE.Vector2(0.32, -0.8),
    new THREE.Vector2(0.36, -0.2),
    new THREE.Vector2(0.36, 1.0),
    new THREE.Vector2(0.32, 1.55),
    new THREE.Vector2(0.2, 1.9),
    new THREE.Vector2(0.0, 2.1),
  ]).getPoints(80).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
  const fus = new THREE.LatheGeometry(prof, 56);
  fus.rotateZ(-Math.PI / 2);
  add(fuselage, fus, 'body');

  // windows and cockpit glazing
  const winGeo = reg.g(new THREE.SphereGeometry(0.034, 10, 8));
  const wx: number[] = [];
  for (let x = -0.75; x <= 1.36; x += 0.13) wx.push(x);
  const wins = new THREE.InstancedMesh(winGeo, M.dark, wx.length * 2);
  const mtx = new THREE.Matrix4();
  wx.forEach((x, i) => {
    [1, -1].forEach((s, j) => {
      mtx.compose(new THREE.Vector3(x, 0.12, s * 0.352), new THREE.Quaternion(), new THREE.Vector3(1, 1.35, 0.4));
      wins.setMatrixAt(i * 2 + j, mtx);
    });
  });
  wins.instanceMatrix.needsUpdate = true;
  tagged.push({ mesh: wins as unknown as THREE.Mesh, role: 'dark' });
  fuselage.add(wins);
  [1, -1].forEach((s) => {
    const g = reg.g(new THREE.BoxGeometry(0.11, 0.05, 0.1));
    const m = new THREE.Mesh(g, M.dark);
    m.position.set(1.74, 0.19, s * 0.085);
    m.rotation.z = -0.5;
    m.rotation.y = s * -0.35;
    tagged.push({ mesh: m, role: 'dark' });
    fuselage.add(m);
  });

  // swept wings and tailplane
  const planform = (pts: [number, number][], side: number, depth: number, y: number) => {
    const sh = new THREE.Shape();
    pts.forEach(([x, z], i) => (i ? sh.lineTo(x, -side * z) : sh.moveTo(x, -side * z)));
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, steps: 1 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, y, 0);
    return g;
  };
  ([[1, wingR], [-1, wingL]] as const).forEach(([s, grp]) => {
    add(grp, planform([[0.85, 0.15], [-0.55, 2.2], [-0.9, 2.2], [-0.45, 0.15]], s, 0.045, -0.15), 'body');
    // winglet
    const wl = new THREE.Shape();
    wl.moveTo(-0.55, 0);
    wl.lineTo(-0.9, 0);
    wl.lineTo(-0.82, 0.3);
    wl.lineTo(-0.7, 0.3);
    wl.closePath();
    const wg = new THREE.ExtrudeGeometry(wl, { depth: 0.025, bevelEnabled: false });
    wg.translate(0, -0.15, s * 2.2 - 0.0125);
    add(grp, wg, 'fin');
    grp.rotation.x = -0.05 * s;
    add(tail, planform([[-1.5, 0.1], [-2.0, 0.95], [-2.13, 0.95], [-1.87, 0.1]], s, 0.03, 0.05), 'body');
  });
  const fin = new THREE.Shape();
  fin.moveTo(-1.2, 0.25);
  fin.lineTo(-1.98, 1.02);
  fin.lineTo(-2.14, 1.02);
  fin.lineTo(-1.96, 0.25);
  fin.closePath();
  const fg = new THREE.ExtrudeGeometry(fin, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
  fg.translate(0, 0, -0.02);
  add(tail, fg, 'fin');

  // engines under the wings
  const nac = new THREE.SplineCurve([
    new THREE.Vector2(0.0, -0.42),
    new THREE.Vector2(0.1, -0.4),
    new THREE.Vector2(0.175, -0.2),
    new THREE.Vector2(0.205, 0.05),
    new THREE.Vector2(0.2, 0.3),
    new THREE.Vector2(0.185, 0.42),
    new THREE.Vector2(0.14, 0.43),
    new THREE.Vector2(0.125, 0.3),
    new THREE.Vector2(0.0, 0.26),
  ]).getPoints(50).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
  const engineGroups: THREE.Group[] = [];
  [1, -1].forEach((s) => {
    const eg = new THREE.Group();
    eg.position.set(0.45, -0.38, s * 0.85);
    const ng = new THREE.LatheGeometry(nac, 40);
    ng.rotateZ(-Math.PI / 2);
    add(eg, ng, 'engine', new THREE.Vector3(0.45, -0.38, s * 0.85));
    const fan = reg.g(new THREE.CircleGeometry(0.118, 28));
    fan.rotateY(Math.PI / 2);
    fan.translate(0.29, 0, 0);
    const fm = new THREE.Mesh(fan, M.dark);
    tagged.push({ mesh: fm, role: 'dark' });
    eg.add(fm);
    const pylon = reg.g(new THREE.BoxGeometry(0.62, 0.17, 0.05));
    add(eg, pylon, 'body', new THREE.Vector3(0.45, -0.38, s * 0.85)).position.set(-0.05, 0.16, 0);
    engines.add(eg);
    engineGroups.push(eg);
  });

  // landing gear: nose + two mains, pivoting at the fuselage so scale.y extends the leg
  const gearLegs: THREE.Group[] = [];
  const leg = (x: number, z: number, twin: boolean) => {
    const lg = new THREE.Group();
    lg.position.set(x, -0.3, z);
    const strut = reg.g(new THREE.CylinderGeometry(0.014, 0.018, 0.3, 10));
    const sm = new THREE.Mesh(strut, M.steel);
    sm.position.y = -0.15;
    tagged.push({ mesh: sm, role: 'steel' });
    lg.add(sm);
    const wheel = reg.g(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 20));
    wheel.rotateX(Math.PI / 2);
    (twin ? [-0.04, 0.04] : [0]).forEach((dz) => {
      const wm = new THREE.Mesh(wheel, M.tire);
      wm.position.set(0, -0.34, dz);
      tagged.push({ mesh: wm, role: 'tire' });
      lg.add(wm);
    });
    gear.add(lg);
    gearLegs.push(lg);
  };
  leg(1.35, 0, false);
  leg(-0.05, 0.5, true);
  leg(-0.05, -0.5, true);

  const WIRE: Partial<Record<Mode, THREE.Material>> = { ghost: M.ghost, sketch: M.sketch, blueprint: M.blueprint };
  const setMode = (m: Mode) => {
    const wire = WIRE[m];
    tagged.forEach(({ mesh, role }) => {
      mesh.visible = true;
      if (role === 'dark') {
        mesh.visible = !wire;
        mesh.material = M.dark;
      } else if (role === 'steel') {
        mesh.material = wire ?? M.steel;
      } else if (role === 'tire') {
        mesh.material = wire ?? M.tire;
      } else if (wire) mesh.material = wire;
      else if (m === 'final') mesh.material = role === 'fin' ? M.finalFin : role === 'engine' ? M.finalEngine : M.finalBody;
      else if (m === 'service') mesh.material = role === 'fin' ? M.serviceFin : role === 'engine' ? M.finalEngine : M.service;
      else mesh.material = M[m];
    });
  };
  setMode('ghost');

  return {
    root,
    parts: { fuselage, wingR, wingL, tail, engines, gear },
    gearLegs,
    engineGroups,
    setMode,
    clip,
    dispose: () => reg.dispose(),
  };
}
