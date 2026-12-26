import * as THREE from 'three';
import { fmt, deg } from '../calc';
import { prism, transformed } from '../build';
import { circle } from '../profile';
import { num, type Dim, type InfoRow, type Issue, type ModelDef, type Params, type Part, type V2 } from '../types';
import type { PrismSpec } from '../stepExport';

/**
 * Saddle (bridge) cable clamp: a U-shaped arch over a wire bundle with a mounting pad on each side.
 * World axes: X along the clamp length, Y across its width, Z up; origin centred on the mounting face.
 * The arch is the front-view profile extruded across the width; each pad is a plan-view plate with its hole.
 */

const read = (p: Params) => {
  const c = {
    L: num(p, 'L'),
    W: num(p, 'W'),
    H: num(p, 'H'),
    tb: num(p, 'tb'),
    ch: num(p, 'ch'),
    wall: num(p, 'wall'),
    pitch: num(p, 'pitch'),
    hole: num(p, 'hole'),
    r: num(p, 'r'),
  };
  const rIn = c.ch / 2;
  const rOut = rIn + c.wall;
  const zc = c.H - rOut; // arch centre height
  return { ...c, rIn, rOut, zc };
};
type C = ReturnType<typeof read>;

const area = (pts: V2[]) => pts.reduce((a, p, i) => { const q = pts[(i + 1) % pts.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const ccw = (pts: V2[]) => (area(pts) > 0 ? pts : [...pts].reverse());

/** Front-view arch profile in (x, z): an inverted U, open at the mounting face. */
function archXZ(c: C, seg = 48): V2[] {
  const out: V2[] = [[-c.rOut, 0], [-c.rIn, 0]];
  // inner channel: up the left side, over the top, down the right side
  for (let i = 0; i <= seg; i++) {
    const a = Math.PI - (i / seg) * Math.PI;
    out.push([c.rIn * Math.cos(a), c.zc + c.rIn * Math.sin(a)]);
  }
  out.push([c.rIn, 0], [c.rOut, 0]);
  // outer surface back over the top
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI;
    out.push([c.rOut * Math.cos(a), c.zc + c.rOut * Math.sin(a)]);
  }
  return out;
}

/** Pad outline in plan (x, y) on one side (s = ±1), outer corners rounded. */
function padXY(c: C, s: 1 | -1, seg = 8): V2[] {
  const x0 = c.rOut, x1 = c.L / 2, h = c.W / 2;
  const r = Math.max(0, Math.min(c.r, h - 0.01, (x1 - x0) / 2 - 0.01));
  const pts: V2[] = [[x0, -h]];
  const corner = (cx: number, cy: number, a0: number) => { for (let i = 0; i <= seg; i++) { const a = a0 + (i / seg) * (Math.PI / 2); pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
  if (r > 0) { corner(x1 - r, -h + r, -Math.PI / 2); corner(x1 - r, h - r, 0); } else pts.push([x1, -h], [x1, h]);
  pts.push([x0, h]);
  return ccw(pts.map(([x, y]) => [s * x, y] as V2));
}

/** The clamp as prisms (shared by the 3D view and the STEP export). */
export function clampPrisms(p: Params): PrismSpec[] {
  const c = read(p);
  // axis 'y': local (u, v) = world (z, x), extruded along world y
  const arch = ccw(archXZ(c).map(([x, z]) => [z, x] as V2));
  const out: PrismSpec[] = [{ name: 'Saddle_arch', outer: arch, holes: [], z0: -c.W / 2, z1: c.W / 2, axis: 'y' }];
  for (const s of [-1, 1] as const)
    out.push({ name: s < 0 ? 'Pad_left' : 'Pad_right', outer: padXY(c, s), holes: [circle(c.hole / 2, 40, (s * c.pitch) / 2, 0)], z0: 0, z1: c.tb });
  return out;
}

// local (u, v, w) -> world (v, w, u), matching the STEP writer's axis 'y'
const AXIS_Y = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0));

export const clamp: ModelDef = {
  id: 'clamp',
  name: 'Saddle cable clamp',
  category: 'Components',
  description: 'Bridge-type cable clamp: U-channel arch over a wire bundle with two screw/rivet pads.',
  animated: false,
  params: [
    { kind: 'number', key: 'L', label: 'Overall length', symbol: 'L', unit: 'mm', min: 8, max: 200, step: 0.5, default: 22, group: 'Body' },
    { kind: 'number', key: 'W', label: 'Width', symbol: 'W', unit: 'mm', min: 2, max: 100, step: 0.5, default: 10, group: 'Body' },
    { kind: 'number', key: 'H', label: 'Overall height', symbol: 'H', unit: 'mm', min: 3, max: 150, step: 0.5, default: 10.5, group: 'Body' },
    { kind: 'number', key: 'tb', label: 'Pad thickness', symbol: 't', unit: 'mm', min: 0.5, max: 20, step: 0.1, default: 2.5, group: 'Body' },
    { kind: 'number', key: 'r', label: 'Pad corner radius', symbol: 'r', unit: 'mm', min: 0, max: 10, step: 0.1, default: 1.5, group: 'Body' },
    { kind: 'number', key: 'ch', label: 'Channel diameter', symbol: 'Ø_c', unit: 'mm', min: 1, max: 120, step: 0.1, default: 7, group: 'Channel' },
    { kind: 'number', key: 'wall', label: 'Arch wall thickness', symbol: 's', unit: 'mm', min: 0.5, max: 20, step: 0.1, default: 2, group: 'Channel' },
    { kind: 'number', key: 'pitch', label: 'Hole spacing', symbol: 'p', unit: 'mm', min: 4, max: 190, step: 0.5, default: 15, group: 'Mounting' },
    { kind: 'number', key: 'hole', label: 'Hole diameter', symbol: 'd', unit: 'mm', min: 0.5, max: 20, step: 0.1, default: 3.2, group: 'Mounting' },
  ],
  calc(p) {
    const c = read(p);
    const info: InfoRow[] = [
      { label: 'Arch outer radius', value: c.rOut, unit: 'mm', formula: 'Ø_c/2 + s' },
      { label: 'Channel centre height', value: c.zc, unit: 'mm', formula: 'H − (Ø_c/2 + s)' },
      { label: 'Largest bundle (0.5 mm clearance)', value: `Ø${fmt(c.ch - 0.5, 1)}`, unit: 'mm', formula: 'Ø_c − 0.5' },
      { label: 'Clearance hole to arch', value: c.pitch / 2 - c.hole / 2 - c.rOut, unit: 'mm', formula: 'p/2 − d/2 − R' },
      { label: 'Edge distance (hole to end)', value: c.L / 2 - c.pitch / 2 - c.hole / 2, unit: 'mm', formula: '(L − p − d)/2' },
      { label: 'Screw size', value: c.hole >= 3.1 && c.hole <= 3.5 ? 'M3' : c.hole >= 4.2 && c.hole <= 4.6 ? 'M4' : c.hole >= 2.3 && c.hole <= 2.7 ? 'M2' : '—' },
    ];
    const issues: Issue[] = [];
    if (c.zc < c.tb) issues.push({ level: 'error', message: 'The arch is too low: the channel would not clear the pads. Increase the height.', param: 'H' });
    if (c.pitch / 2 - c.hole / 2 <= c.rOut) issues.push({ level: 'error', message: 'Mounting holes cut into the arch: increase the hole spacing.', param: 'pitch' });
    else if (c.pitch / 2 - c.hole / 2 - c.rOut < 0.3) issues.push({ level: 'warning', message: 'Very little material between the holes and the arch.', param: 'pitch' });
    if (c.L / 2 - c.pitch / 2 - c.hole / 2 <= 0.3) issues.push({ level: 'error', message: 'Mounting holes break out of the pad ends.', param: 'L' });
    if (c.L / 2 <= c.rOut + 0.5) issues.push({ level: 'error', message: 'The clamp is shorter than the arch: no room for pads.', param: 'L' });
    if (c.hole >= c.W - 0.6) issues.push({ level: 'error', message: 'Holes are wider than the pads.', param: 'hole' });
    return {
      info,
      issues,
      assumptions: [
        'Defaults follow drawing CLMP-SAD-01 (CABLE_CLAMP.PRT): 22 × 10 mm, height 10.5, pads 2.5 thick, Ø7.0 U-channel, 2.0 wall (R5.5), 2 × Ø3.2 on 15 mm, R1.5 corners.',
        'The channel runs from the mounting face up, so the clamp sits over the bundle (as in the front view). Small fillets where the arch meets the pads are not modelled.',
        'Material on the drawing: Nylon 66, UL94 V-2 (the model is geometry only).',
      ],
    };
  },
  build(p) {
    const c = read(p);
    const parts: Part[] = clampPrisms(p).map((s) => {
      const g = prism([s.outer, ...s.holes], s.z0, s.z1);
      return { name: s.name.replace('_', ' '), geometry: s.axis === 'y' ? transformed(g, AXIS_Y) : g, material: 'light' as const };
    });
    const dims: Dim[] = [
      { type: 'linear', from: [-c.L / 2, -c.W / 2, 0], to: [c.L / 2, -c.W / 2, 0], offset: [0, -5, 0], label: `L = ${fmt(c.L, 1)}` },
      { type: 'linear', from: [c.L / 2, -c.W / 2, 0], to: [c.L / 2, c.W / 2, 0], offset: [4, 0, 0], label: `W = ${fmt(c.W, 1)}` },
      { type: 'linear', from: [-c.pitch / 2, c.W / 2, c.tb], to: [c.pitch / 2, c.W / 2, c.tb], offset: [0, 4, 0], label: `p = ${fmt(c.pitch, 1)}` },
      { type: 'linear', from: [-c.L / 2, -c.W / 2, 0], to: [-c.L / 2, -c.W / 2, c.H], offset: [-4, 0, 0], label: `H = ${fmt(c.H, 1)}` },
      { type: 'diameter', center: [c.pitch / 2, 0, c.tb], radius: c.hole / 2, angle: deg(40), label: `2× Ø${fmt(c.hole, 1)}`, leader: 5 },
      { type: 'circle', center: [0, -c.W / 2 - 0.02, c.zc], radius: c.rIn, label: `Ø${fmt(c.ch, 1)}`, axis: 'y' },
    ];
    return { parts, dims };
  },
};
