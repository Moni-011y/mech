import { fmt, deg } from '../calc';
import { prism } from '../build';
import { circle } from '../profile';
import { num, type Dim, type InfoRow, type Issue, type ModelDef, type Params, type Part, type V2 } from '../types';
import type { PrismSpec } from '../stepExport';

/**
 * Circular panel-mount connector (e.g. a 2-pin branch connector): square mounting flange with four corner holes,
 * a keyed front receptacle shell, an insulator insert carrying the contacts, a rear body sleeve and the solder/crimp
 * tails. Every feature is an extrusion along Z, so the same profiles drive both the mesh and the STEP solid.
 *
 * Coordinate system follows the harness convention (CSYS_ENTRY): origin on the axis at the rear wire-exit face,
 * +Z pointing outward away from the connector face, along the wire routing direction.
 */

const read = (p: Params) => {
  const c = {
    W: num(p, 'W'),
    pitch: num(p, 'pitch'),
    hole: num(p, 'hole'),
    corner: num(p, 'corner'),
    t: num(p, 't'),
    shellD: num(p, 'shellD'),
    boreD: num(p, 'boreD'),
    shellL: num(p, 'shellL'),
    keyW: num(p, 'keyW'),
    bodyD: num(p, 'bodyD'),
    bodyL: num(p, 'bodyL'),
    wall: num(p, 'wall'),
    pins: Math.round(num(p, 'pins')),
    pinD: num(p, 'pinD'),
    pinPitch: num(p, 'pinPitch'),
    tail: num(p, 'tail'),
    recess: num(p, 'recess'),
  };
  const insertD = Math.max(1, c.bodyD - 2 * c.wall);
  // Z stations, origin at the rear face (z = 0), front of the receptacle most negative
  const zRear = 0;
  const zFlangeBack = -c.bodyL;
  const zFlangeFront = zFlangeBack - c.t;
  const zShellFront = zFlangeFront - c.shellL;
  const zInsertFront = zShellFront + c.recess;
  const zPinFront = zInsertFront - Math.max(0, c.recess - 0.5);
  return { ...c, insertD, zRear, zFlangeBack, zFlangeFront, zShellFront, zInsertFront, zPinFront };
};
type C = ReturnType<typeof read>;

/** Square with rounded corners, CCW, centred on the origin. */
function roundedSquare(w: number, r: number, seg = 8): V2[] {
  const h = w / 2;
  const rr = Math.max(0, Math.min(r, h - 0.01));
  if (rr <= 0) return [[-h, -h], [h, -h], [h, h], [-h, h]];
  const out: V2[] = [];
  const corners: [number, number, number][] = [
    [h - rr, -h + rr, -Math.PI / 2],
    [h - rr, h - rr, 0],
    [-h + rr, h - rr, Math.PI / 2],
    [-h + rr, -h + rr, Math.PI],
  ];
  for (const [cx, cy, a0] of corners)
    for (let i = 0; i <= seg; i++) {
      const a = a0 + (i / seg) * (Math.PI / 2);
      out.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
    }
  return out;
}

/** Circle with a rectangular key notch at the top (+Y), CCW. */
function keyedCircle(r: number, keyW: number, depth: number, seg = 96): V2[] {
  if (keyW <= 0 || keyW >= 2 * r - 0.2) return circle(r, seg);
  const phi = Math.asin(keyW / 2 / r);
  const a0 = Math.PI / 2 + phi;
  const a1 = Math.PI / 2 - phi + 2 * Math.PI;
  const out: V2[] = [];
  for (let i = 0; i <= seg; i++) {
    const a = a0 + ((a1 - a0) * i) / seg;
    out.push([r * Math.cos(a), r * Math.sin(a)]);
  }
  out.push([keyW / 2, r + depth], [-keyW / 2, r + depth]);
  return out;
}

const pinCentres = (c: C): V2[] => {
  if (c.pins <= 1) return [[0, 0]];
  if (c.pins === 2) return [[-c.pinPitch / 2, 0], [c.pinPitch / 2, 0]];
  // 3+ contacts on a pitch circle, first one on the left like contact 1 on the drawing
  return Array.from({ length: c.pins }, (_, i) => {
    const a = Math.PI + (2 * Math.PI * i) / c.pins;
    return [(c.pinPitch / 2) * Math.cos(a), (c.pinPitch / 2) * Math.sin(a)] as V2;
  });
};

const mountHoles = (c: C): V2[][] =>
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => circle(c.hole / 2, 32, (sx * c.pitch) / 2, (sy * c.pitch) / 2));

/** The connector as Z-prisms (shared by the 3D view and the STEP export). */
export function connectorPrisms(p: Params): PrismSpec[] {
  const c = read(p);
  const keyDepth = Math.min(1.2, (c.shellD - c.boreD) / 2 - 0.4);
  const pinHoles = pinCentres(c).map(([x, y]) => circle(c.pinD / 2, 32, x, y));
  const out: PrismSpec[] = [
    { name: 'Mounting_flange', outer: roundedSquare(c.W, c.corner), holes: [...mountHoles(c), circle(c.insertD / 2, 96)], z0: c.zFlangeFront, z1: c.zFlangeBack },
    { name: 'Receptacle_shell', outer: circle(c.shellD / 2, 128), holes: [keyedCircle(c.boreD / 2, keyDepth > 0.1 ? c.keyW : 0, keyDepth)], z0: c.zShellFront, z1: c.zFlangeFront },
    { name: 'Rear_body', outer: circle(c.bodyD / 2, 128), holes: [circle(c.insertD / 2, 96)], z0: c.zFlangeBack, z1: c.zRear },
    { name: 'Insulator_insert', outer: circle(c.insertD / 2, 96), holes: pinHoles, z0: c.zInsertFront, z1: c.zRear },
  ];
  pinCentres(c).forEach(([x, y], i) => out.push({ name: `Contact_${i + 1}`, outer: circle(c.pinD / 2, 32, x, y), holes: [], z0: c.zPinFront, z1: c.zRear + c.tail }));
  return out;
}

export const connector: ModelDef = {
  id: 'connector',
  name: 'Circular panel connector',
  category: 'Components',
  description: 'Square-flange panel-mount circular connector: keyed receptacle, insert, rear body and contact tails.',
  animated: false,
  params: [
    { kind: 'number', key: 'W', label: 'Flange size (square)', symbol: 'A', unit: 'mm', min: 8, max: 120, step: 0.5, default: 24, group: 'Flange' },
    { kind: 'number', key: 'pitch', label: 'Mounting hole spacing', symbol: 'B', unit: 'mm', min: 4, max: 110, step: 0.5, default: 18, group: 'Flange' },
    { kind: 'number', key: 'hole', label: 'Mounting hole diameter', symbol: 'd_m', unit: 'mm', min: 0.5, max: 12, step: 0.1, default: 3.2, group: 'Flange' },
    { kind: 'number', key: 't', label: 'Flange thickness', symbol: 't', unit: 'mm', min: 0.5, max: 10, step: 0.1, default: 2, group: 'Flange' },
    { kind: 'number', key: 'corner', label: 'Flange corner radius', symbol: 'r', unit: 'mm', min: 0, max: 10, step: 0.1, default: 1.5, group: 'Flange' },
    { kind: 'number', key: 'shellD', label: 'Receptacle shell OD', symbol: 'D', unit: 'mm', min: 4, max: 100, step: 0.5, default: 22, group: 'Receptacle (front)' },
    { kind: 'number', key: 'boreD', label: 'Receptacle bore', symbol: 'D_b', unit: 'mm', min: 2, max: 95, step: 0.5, default: 16, group: 'Receptacle (front)' },
    { kind: 'number', key: 'shellL', label: 'Receptacle length (front of flange)', symbol: 'L_f', unit: 'mm', min: 0.5, max: 40, step: 0.5, default: 6, group: 'Receptacle (front)' },
    { kind: 'number', key: 'keyW', label: 'Key slot width', symbol: 'k', unit: 'mm', min: 0, max: 10, step: 0.1, default: 2, group: 'Receptacle (front)' },
    { kind: 'number', key: 'recess', label: 'Insert recess from front', symbol: 'e', unit: 'mm', min: 0, max: 30, step: 0.1, default: 2, group: 'Receptacle (front)' },
    { kind: 'number', key: 'bodyD', label: 'Rear body diameter', symbol: 'D_r', unit: 'mm', min: 3, max: 100, step: 0.5, default: 16, group: 'Rear body' },
    { kind: 'number', key: 'bodyL', label: 'Rear body length (behind flange)', symbol: 'L', unit: 'mm', min: 1, max: 80, step: 0.5, default: 15, group: 'Rear body' },
    { kind: 'number', key: 'wall', label: 'Rear body wall', symbol: 's', unit: 'mm', min: 0.3, max: 10, step: 0.1, default: 1.5, group: 'Rear body' },
    { kind: 'number', key: 'pins', label: 'Number of contacts', symbol: 'n', min: 1, max: 8, step: 1, default: 2, group: 'Contacts' },
    { kind: 'number', key: 'pinD', label: 'Contact diameter', symbol: 'd_p', unit: 'mm', min: 0.3, max: 6, step: 0.1, default: 1.6, group: 'Contacts' },
    { kind: 'number', key: 'pinPitch', label: 'Contact spacing (2 pins) / pitch circle', symbol: 'p', unit: 'mm', min: 1, max: 80, step: 0.1, default: 7, group: 'Contacts' },
    { kind: 'number', key: 'tail', label: 'Tail length (behind rear face)', symbol: 'l_t', unit: 'mm', min: 0, max: 30, step: 0.1, default: 3.5, group: 'Contacts' },
  ],
  calc(p) {
    const c = read(p);
    const info: InfoRow[] = [
      { label: 'Overall length', value: c.shellL + c.t + c.bodyL + c.tail, unit: 'mm', formula: 'L_f + t + L + l_t' },
      { label: 'Panel cut-out (round)', value: `Ø${fmt(c.shellD + 0.5, 1)}`, unit: 'mm', formula: 'D + 0.5 clearance' },
      { label: 'Edge distance (hole to flange edge)', value: (c.W - c.pitch) / 2 - c.hole / 2, unit: 'mm', formula: '(A − B)/2 − d_m/2' },
      { label: 'Insert diameter', value: c.insertD, unit: 'mm', formula: 'D_r − 2s' },
      { label: 'Mating sleeve gap', value: (c.boreD - c.insertD) / 2, unit: 'mm', formula: '(D_b − (D_r − 2s))/2' },
      { label: 'Contact positions', value: c.pins === 2 ? `x = ±${fmt(c.pinPitch / 2, 2)}` : `${c.pins} on Ø${fmt(c.pinPitch, 1)}`, unit: 'mm' },
      { label: 'CSYS_ENTRY', value: 'rear face centre, +Z outward', formula: 'wire routing direction' },
    ];
    const issues: Issue[] = [];
    const reach = c.pitch / 2 * Math.SQRT2 - c.hole / 2;
    if (c.pitch / 2 + c.hole / 2 > c.W / 2 - 0.3) issues.push({ level: 'error', message: 'Mounting holes break out of the flange edge.', param: 'pitch' });
    if (reach <= c.shellD / 2) issues.push({ level: 'error', message: `Mounting holes cut into the receptacle shell (Ø${fmt(c.shellD, 1)}).`, param: 'pitch' });
    else if (reach < c.shellD / 2 + 0.3) issues.push({ level: 'warning', message: `Mounting holes clear the receptacle shell by only ${fmt(reach - c.shellD / 2, 2)} mm: the screw heads will touch the shell.`, param: 'pitch' });
    if (c.shellD > c.W) issues.push({ level: 'error', message: 'Receptacle shell is wider than the flange.', param: 'shellD' });
    if (c.boreD >= c.shellD - 0.6) issues.push({ level: 'error', message: 'Receptacle bore leaves no shell wall.', param: 'boreD' });
    if (c.insertD > c.boreD) issues.push({ level: 'error', message: 'The insert is larger than the receptacle bore: increase the bore or the rear wall.', param: 'boreD' });
    if (c.recess > c.shellL + c.t + c.bodyL - 1) issues.push({ level: 'error', message: 'Insert recess is deeper than the connector.', param: 'recess' });
    const cs = pinCentres(c);
    const maxR = Math.max(...cs.map(([x, y]) => Math.hypot(x, y))) + c.pinD / 2;
    if (maxR > c.insertD / 2 - 0.3) issues.push({ level: 'error', message: 'Contacts sit outside the insert: reduce the contact spacing.', param: 'pinPitch' });
    if (cs.length > 1) {
      const d = Math.min(...cs.flatMap((a, i) => cs.slice(i + 1).map((b) => Math.hypot(a[0] - b[0], a[1] - b[1]))));
      if (d < c.pinD + 0.4) issues.push({ level: 'error', message: 'Contacts overlap: increase the spacing or reduce the diameter.', param: 'pinPitch' });
    }
    return {
      info,
      issues,
      assumptions: [
        'Defaults follow drawing HARN-002-J3-2P (J3_CONN_2PIN): 24 mm flange, 4 × Ø3.2 on 18 mm, Ø22 shell, Ø16 body, 2 mm flange, 15 mm body, 3.5 mm tails.',
        'Not dimensioned on that drawing, so assumed: receptacle length 6 mm, contact Ø1.6 at 7 mm spacing, key slot 2 mm, insert recess 2 mm, rear wall 1.5 mm, corner radius 1.5 mm.',
        'Bayonet/coupling slot and knurling are not modelled; contacts are plain round pins.',
        'Origin at the rear wire-exit face with +Z outward along the routing direction (CSYS_ENTRY).',
      ],
    };
  },
  build(p) {
    const c = read(p);
    const mat: Record<string, Part['material']> = { Mounting_flange: 'steel', Receptacle_shell: 'steel', Rear_body: 'steel', Insulator_insert: 'dark' };
    const label: Record<string, string> = { Mounting_flange: 'Mounting flange', Receptacle_shell: 'Receptacle shell', Rear_body: 'Rear body', Insulator_insert: 'Insulator insert' };
    const parts: Part[] = connectorPrisms(p).map((s) => ({
      name: label[s.name] ?? s.name.replace('_', ' '),
      geometry: prism([s.outer, ...s.holes], s.z0, s.z1),
      material: mat[s.name] ?? 'brass',
    }));
    const h = c.W / 2;
    const dims: Dim[] = [
      { type: 'linear', from: [-h, -h, c.zFlangeFront], to: [h, -h, c.zFlangeFront], offset: [0, -6, 0], label: `A = ${fmt(c.W, 1)}` },
      { type: 'linear', from: [-c.pitch / 2, h, c.zFlangeFront], to: [c.pitch / 2, h, c.zFlangeFront], offset: [0, 5, 0], label: `B = ${fmt(c.pitch, 1)}` },
      { type: 'diameter', center: [c.pitch / 2, c.pitch / 2, c.zFlangeFront], radius: c.hole / 2, angle: deg(45), label: `4× Ø${fmt(c.hole, 1)}`, leader: 6 },
      { type: 'diameter', center: [0, 0, c.zShellFront], radius: c.shellD / 2, angle: deg(200), label: `D = Ø${fmt(c.shellD, 1)}`, leader: 6 },
      { type: 'linear', from: [h, 0, c.zFlangeFront], to: [h, 0, c.zFlangeBack], offset: [4, 0, 0], label: `t = ${fmt(c.t, 1)}` },
      { type: 'linear', from: [c.bodyD / 2, 0, c.zFlangeBack], to: [c.bodyD / 2, 0, c.zRear], offset: [6, 0, 0], label: `L = ${fmt(c.bodyL, 1)}` },
      { type: 'diameter', center: [0, 0, c.zRear], radius: c.bodyD / 2, angle: deg(-30), label: `Ø${fmt(c.bodyD, 1)}`, leader: 6 },
    ];
    if (c.tail > 0) dims.push({ type: 'linear', from: [0, -c.bodyD / 2, c.zRear], to: [0, -c.bodyD / 2, c.zRear + c.tail], offset: [0, -4, 0], label: `l_t = ${fmt(c.tail, 1)}` });
    return { parts, dims };
  },
};
