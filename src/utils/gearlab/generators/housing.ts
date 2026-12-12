import * as THREE from 'three';
import { fmt } from '../calc';
import { prism, transformed } from '../build';
import { circle, rect } from '../profile';
import { bool, num, type Dim, type InfoRow, type Issue, type ModelDef, type Params, type Part, type V2 } from '../types';

const read = (p: Params) => ({
  L: num(p, 'L'),
  W: num(p, 'W'),
  H: num(p, 'H'),
  t: num(p, 't'),
  tb: num(p, 'tb'),
  e: num(p, 'e'),
  hole: num(p, 'hole'),
  bore: num(p, 'bore'),
  boss: num(p, 'boss'),
  bossL: num(p, 'bossL'),
  hc: num(p, 'hc'),
});

// local (x, y, z) -> world: walls normal to Y, walls normal to X.
const toXZ = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0));
const toYZ = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0));

export const housing: ModelDef = {
  id: 'housing',
  name: 'Bearing housing (box)',
  category: 'Components',
  description: 'Open-top fabricated box housing with base flange, mounting holes and through-bore bosses.',
  animated: false,
  params: [
    { kind: 'number', key: 'L', label: 'Length (bore axis)', symbol: 'L', unit: 'mm', min: 30, max: 800, step: 1, default: 160, group: 'Box' },
    { kind: 'number', key: 'W', label: 'Width', symbol: 'W', unit: 'mm', min: 30, max: 800, step: 1, default: 120, group: 'Box' },
    { kind: 'number', key: 'H', label: 'Height', symbol: 'H', unit: 'mm', min: 20, max: 600, step: 1, default: 110, group: 'Box' },
    { kind: 'number', key: 't', label: 'Wall thickness', symbol: 't', unit: 'mm', min: 2, max: 50, step: 0.5, default: 8, group: 'Box' },
    { kind: 'number', key: 'tb', label: 'Base thickness', symbol: 't_b', unit: 'mm', min: 2, max: 60, step: 0.5, default: 12, group: 'Base' },
    { kind: 'number', key: 'e', label: 'Base flange overhang', symbol: 'e', unit: 'mm', min: 0, max: 100, step: 1, default: 22, group: 'Base' },
    { kind: 'number', key: 'hole', label: 'Mounting hole diameter', symbol: 'd_m', unit: 'mm', min: 0, max: 40, step: 0.5, default: 11, group: 'Base' },
    { kind: 'number', key: 'bore', label: 'Bearing bore', symbol: 'D', unit: 'mm', min: 0, max: 400, step: 0.5, default: 52, group: 'Bore' },
    { kind: 'number', key: 'hc', label: 'Bore centre height', symbol: 'h', unit: 'mm', min: 10, max: 600, step: 0.5, default: 62, group: 'Bore' },
    { kind: 'number', key: 'boss', label: 'Boss diameter', symbol: 'D_b', unit: 'mm', min: 0, max: 500, step: 0.5, default: 80, group: 'Bore' },
    { kind: 'number', key: 'bossL', label: 'Boss projection', symbol: 'l_b', unit: 'mm', min: 0, max: 80, step: 0.5, default: 10, group: 'Bore' },
    { kind: 'bool', key: 'cover', label: 'Show cover', default: false, group: 'Display' },
  ],
  calc(p) {
    const h = read(p);
    const inner = (h.L - 2 * h.t) * (h.W - 2 * h.t) * (h.H - h.tb);
    const bossVol = h.boss > h.bore ? 2 * (Math.PI / 4) * (h.boss ** 2 - h.bore ** 2) * h.bossL : 0;
    const solid = (h.L + 2 * h.e) * (h.W + 2 * h.e) * h.tb + (h.L * h.W - (h.L - 2 * h.t) * (h.W - 2 * h.t)) * (h.H - h.tb) - 2 * (Math.PI / 4) * h.bore ** 2 * h.t + bossVol;
    const info: InfoRow[] = [
      { label: 'Overall footprint', value: `${fmt(h.L + 2 * h.e, 0)} × ${fmt(h.W + 2 * h.e, 0)}`, unit: 'mm', formula: '(L + 2e) × (W + 2e)' },
      { label: 'Internal cavity', value: inner / 1e6, unit: 'L', formula: '(L − 2t)(W − 2t)(H − t_b)', digits: 2 },
      { label: 'Bore centre height', symbol: 'h', value: h.hc, unit: 'mm' },
      { label: 'Bearing seat length', value: h.t + h.bossL, unit: 'mm', formula: 't + l_b' },
      { label: 'Mounting hole pitch', value: `${fmt(h.L + h.e, 0)} × ${fmt(h.W + h.e, 0)}`, unit: 'mm', formula: '(L + e) × (W + e)' },
      { label: 'Mass (cast iron 7200 kg/m³)', symbol: 'M', value: solid * 7.2e-6, unit: 'kg', formula: 'ρ·V', digits: 2 },
    ];
    const issues: Issue[] = [];
    if (2 * h.t >= Math.min(h.L, h.W) - 4) issues.push({ level: 'error', message: 'Walls are too thick for the box size.', param: 't' });
    if (h.tb >= h.H - 5) issues.push({ level: 'error', message: 'Base thickness leaves no cavity.', param: 'tb' });
    if (h.bore > 0 && (h.hc - h.bore / 2 < h.tb + 2 || h.hc + h.bore / 2 > h.H - 2)) issues.push({ level: 'error', message: 'Bore does not fit inside the wall height (check centre height h).', param: 'hc' });
    if (h.bore > 0 && h.bore >= h.W - 2 * h.t - 4) issues.push({ level: 'error', message: 'Bore is wider than the side wall.', param: 'bore' });
    if (h.boss > 0 && h.boss <= h.bore + 4) issues.push({ level: 'warning', message: 'Boss is barely larger than the bore — boss hidden.', param: 'boss' });
    if (h.boss > 0 && (h.hc - h.boss / 2 < h.tb || h.hc + h.boss / 2 > h.H)) issues.push({ level: 'warning', message: 'Boss projects beyond the wall height or into the base.', param: 'boss' });
    if (h.e > 0 && h.hole > 0 && h.hole >= h.e - 2) issues.push({ level: 'error', message: 'Mounting holes are wider than the base flange overhang.', param: 'hole' });
    return { info, issues, assumptions: ['Fabricated/cast box: flat plates of uniform thickness, sharp internal corners (fillets and draft omitted).', 'Bores are coaxial through both end walls; seat tolerance (e.g. H7) not modelled.'] };
  },
  build(p) {
    const h = read(p);
    const parts: Part[] = [];
    const add = (name: string, g: THREE.BufferGeometry, material: Part['material'] = 'steel') => parts.push({ name, geometry: g, material });
    // Base plate with mounting holes.
    const bx = h.L / 2 + h.e,
      by = h.W / 2 + h.e;
    const holes: V2[][] = [];
    if (h.e > 0 && h.hole > 0)
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) holes.push(circle(h.hole / 2, 32, sx * (h.L / 2 + h.e / 2), sy * (h.W / 2 + h.e / 2)));
    add('Base', prism([rect(-bx, -by, bx, by), ...holes], 0, h.tb));
    // Walls normal to Y (full length).
    add('Wall', transformed(prism([rect(-h.L / 2, h.tb - 0.01, h.L / 2, h.H)], h.W / 2 - h.t, h.W / 2), toXZ));
    add('Wall', transformed(prism([rect(-h.L / 2, h.tb - 0.01, h.L / 2, h.H)], -h.W / 2, -h.W / 2 + h.t), toXZ));
    // End walls normal to X with bores.
    const endContour = (): V2[][] => {
      const c: V2[][] = [rect(-h.W / 2 + h.t - 0.01, h.tb - 0.01, h.W / 2 - h.t + 0.01, h.H)];
      if (h.bore > 0) c.push(circle(h.bore / 2, 96, 0, h.hc));
      return c;
    };
    add('End wall', transformed(prism(endContour(), h.L / 2 - h.t, h.L / 2), toYZ));
    add('End wall', transformed(prism(endContour(), -h.L / 2, -h.L / 2 + h.t), toYZ));
    if (h.boss > h.bore && h.bossL > 0) {
      const bc = [circle(h.boss / 2, 96, 0, h.hc), ...(h.bore > 0 ? [circle(h.bore / 2, 96, 0, h.hc)] : [])];
      add('Boss', transformed(prism(bc, h.L / 2 - 0.01, h.L / 2 + h.bossL), toYZ), 'blue');
      add('Boss', transformed(prism(bc, -h.L / 2 - h.bossL, -h.L / 2 + 0.01), toYZ), 'blue');
    }
    if (bool(p, 'cover')) add('Cover', prism([rect(-h.L / 2, -h.W / 2, h.L / 2, h.W / 2)], h.H, h.H + Math.max(4, h.t * 0.75)), 'light');
    const dims: Dim[] = [
      { type: 'linear', from: [-h.L / 2, -h.W / 2 - h.e, h.tb], to: [h.L / 2, -h.W / 2 - h.e, h.tb], offset: [0, -14, 0], label: `L = ${fmt(h.L, 0)}` },
      { type: 'linear', from: [h.L / 2 + h.e, -h.W / 2, h.tb], to: [h.L / 2 + h.e, h.W / 2, h.tb], offset: [14, 0, 0], label: `W = ${fmt(h.W, 0)}` },
      { type: 'linear', from: [h.L / 2, -h.W / 2, 0], to: [h.L / 2, -h.W / 2, h.H], offset: [0, -h.e - 14, 0], label: `H = ${fmt(h.H, 0)}` },
      { type: 'linear', from: [-h.L / 2, h.W / 2, 0], to: [-h.L / 2, h.W / 2, h.hc], offset: [0, h.e + 14, 0], label: `h = ${fmt(h.hc, 1)}` },
    ];
    if (h.bore > 0) dims.push({ type: 'linear', from: [h.L / 2 + h.bossL, -h.bore / 2, h.hc], to: [h.L / 2 + h.bossL, h.bore / 2, h.hc], offset: [12, 0, 0], label: `Ø${fmt(h.bore, 1)}` });
    return { parts, dims };
  },
};
