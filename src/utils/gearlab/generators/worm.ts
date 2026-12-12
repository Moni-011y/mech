import * as THREE from 'three';
import { cylGear, fmt, deg, toDeg } from '../calc';
import { P, gearIssues, gearSolid } from '../gearparts';
import { threadSection } from '../profile';
import { range, tube, twisted, quatFromBasis } from '../build';
import { bool, num, type Dim, type InfoRow, type Issue, type ModelDef, type Params, type Part } from '../types';

const read = (p: Params) => {
  const m = num(p, 'm');
  const z1 = Math.round(num(p, 'starts'));
  const q = num(p, 'q');
  const z2 = Math.round(num(p, 'z2'));
  const d1 = q * m;
  const gamma = Math.atan(z1 / q);
  const px = Math.PI * m;
  const lead = z1 * px;
  const d2 = m * z2;
  return { m, z1, q, z2, d1, gamma, px, lead, d2, a: (d1 + d2) / 2 };
};

export const worm: ModelDef = {
  id: 'worm',
  name: 'Worm & worm wheel',
  category: 'Gears',
  description: 'Cylindrical worm (ZA axial trapezoid thread) driving a helical worm wheel.',
  animated: true,
  params: [
    { ...P.module(2.5), help: 'Axial module of the worm = transverse module of the wheel.' },
    { kind: 'number', key: 'starts', label: 'Worm starts', symbol: 'Z₁', min: 1, max: 6, step: 1, default: 1, group: 'Worm' },
    { kind: 'number', key: 'q', label: 'Diameter quotient', symbol: 'q', min: 6, max: 20, step: 0.5, default: 10, group: 'Worm', help: 'd₁ = q·m (DIN 3976 typical 8–16).' },
    { kind: 'number', key: 'len', label: 'Thread length', symbol: 'L_w', unit: 'mm', min: 10, max: 300, step: 1, default: 50, group: 'Worm' },
    { kind: 'number', key: 'shaft', label: 'Shaft extension each side', unit: 'mm', min: 0, max: 150, step: 1, default: 20, group: 'Worm' },
    { ...P.pressureAngle(), help: 'Axial pressure angle of the worm thread.' },
    P.teeth('z2', 'Wheel teeth', 30, 17, 120, 'Z₂'),
    { ...P.faceWidth(20), label: 'Wheel face width', group: 'Wheel' },
    { ...P.bore(14), label: 'Wheel bore', group: 'Wheel' },
    { kind: 'bool', key: 'wheel', label: 'Show worm wheel', default: true, group: 'Wheel' },
    { kind: 'number', key: 'mu', label: 'Friction coefficient', symbol: 'μ', min: 0.01, max: 0.2, step: 0.005, default: 0.05, group: 'Operation' },
    { kind: 'number', key: 'rpm', label: 'Worm speed', symbol: 'n₁', unit: 'rpm', min: 1, max: 6000, step: 10, default: 1450, group: 'Operation' },
  ],
  calc(p) {
    const { m, z1, q, z2, d1, gamma, px, lead, d2, a } = read(p);
    const alpha = deg(num(p, 'alpha'));
    const alphaN = Math.atan(Math.tan(alpha) * Math.cos(gamma));
    const rho = Math.atan(num(p, 'mu') / Math.cos(alphaN));
    const eta = Math.tan(gamma) / Math.tan(gamma + rho);
    const info: InfoRow[] = [
      { label: 'Ratio', symbol: 'i', value: z2 / z1, formula: 'i = Z₂ / Z₁', digits: 2 },
      { label: 'Wheel speed', symbol: 'n₂', value: (num(p, 'rpm') * z1) / z2, unit: 'rpm', formula: 'n₂ = n₁·Z₁/Z₂', digits: 1 },
      { label: 'Worm pitch diameter', symbol: 'd₁', value: d1, unit: 'mm', formula: 'd₁ = q·m' },
      { label: 'Worm tip diameter', symbol: 'd_a1', value: d1 + 2 * m, unit: 'mm', formula: 'd_a1 = d₁ + 2m' },
      { label: 'Worm root diameter', symbol: 'd_f1', value: d1 - 2.4 * m, unit: 'mm', formula: 'd_f1 = d₁ − 2.4m' },
      { label: 'Axial pitch', symbol: 'p_x', value: px, unit: 'mm', formula: 'p_x = π·m', digits: 3 },
      { label: 'Lead', symbol: 'p_z', value: lead, unit: 'mm', formula: 'p_z = Z₁·p_x', digits: 3 },
      { label: 'Lead angle', symbol: 'γ', value: toDeg(gamma), unit: '°', formula: 'tan γ = Z₁ / q', digits: 3 },
      { label: 'Wheel pitch diameter', symbol: 'd₂', value: d2, unit: 'mm', formula: 'd₂ = m·Z₂' },
      { label: 'Wheel tip diameter', symbol: 'd_a2', value: d2 + 2 * m, unit: 'mm', formula: 'd_a2 = d₂ + 2m' },
      { label: 'Wheel root diameter', symbol: 'd_f2', value: d2 - 2.4 * m, unit: 'mm', formula: 'd_f2 = d₂ − 2.4m' },
      { label: 'Centre distance', symbol: 'a', value: a, unit: 'mm', formula: 'a = (d₁ + d₂)/2' },
      { label: 'Efficiency (worm driving)', symbol: 'η', value: eta * 100, unit: '%', formula: 'η = tan γ / tan(γ + ρ′), ρ′ = atan(μ/cos α_n)', digits: 1 },
      { label: 'Self-locking', value: gamma < rho ? 'Yes (γ < ρ′)' : 'No (γ > ρ′)', formula: 'γ < ρ′' },
    ];
    const issues: Issue[] = [];
    const wheel = cylGear({ mn: m * Math.cos(gamma), z: z2, alphaDeg: toDeg(Math.atan(Math.tan(alpha) * Math.cos(gamma))), betaDeg: toDeg(gamma), haC: 1 / Math.cos(gamma), hfC: 1.2 / Math.cos(gamma) });
    issues.push(...gearIssues(wheel, { bore: num(p, 'bore'), keyway: false, hubD: 0, hubL: 0, b: num(p, 'b'), backlash: 0, label: 'Wheel' }).filter((i) => !i.message.includes('Undercut')));
    if (num(p, 'len') < 2.5 * px) issues.push({ level: 'warning', message: 'Worm thread shorter than 2.5 axial pitches — too few threads engaged.', param: 'len' });
    if (num(p, 'b') > 0.9 * d1) issues.push({ level: 'warning', message: `Wheel face width exceeds ~0.9·d₁ = ${fmt(0.9 * d1)} mm (not effective on a cylindrical wheel).`, param: 'b' });
    if (q < 2 * z1) issues.push({ level: 'info', message: 'Large lead angle (> 26°): consider higher q or fewer starts for a ZA profile.' });
    return {
      info,
      issues,
      assumptions: [
        'ZA worm: straight-sided axial trapezoid thread with flank angle α, addendum m, dedendum 1.2m, right hand.',
        'Worm wheel is modelled as a cylindrical (non-throated) helical gear with β = γ and transverse module m — a simplification of the enveloping wheel.',
        `Efficiency estimate uses μ = ${num(p, 'mu')} (Coulomb friction on the thread flank).`,
      ],
    };
  },
  build(p) {
    const { m, z1, z2, d1, gamma, px, lead, a } = read(p);
    const L = num(p, 'len');
    const sh = num(p, 'shaft');
    const rp = d1 / 2;
    const samples = 192;
    const section = threadSection({ px, lead, rp, ra: rp + m, rf: rp - 1.2 * m, flank: deg(num(p, 'alpha')), thick: px / 2, samples });
    const turns = L / lead;
    const ts = range(-L / 2, L / 2, Math.min(1400, Math.max(8, Math.ceil(turns * 36))));
    const wormGeo = twisted([section], ts, (z) => (2 * Math.PI * z) / lead, Math.PI / 4);
    const shaftR = Math.max(1, (rp - 1.2 * m) * 0.75);
    const parts: Part[] = [];
    const q = quatFromBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0));
    const spinW = (t: number) => t;
    parts.push({ name: 'Worm', geometry: wormGeo, material: 'steel', position: [0, a, 0], quaternion: q, motion: (t) => ({ spin: spinW(t) }) });
    if (sh > 0) {
      parts.push({ name: 'Worm shaft', geometry: tube(shaftR, 0, L / 2, L / 2 + sh, 48), material: 'steel', position: [0, a, 0], quaternion: q, motion: (t) => ({ spin: spinW(t) }) });
      parts.push({ name: 'Worm shaft', geometry: tube(shaftR, 0, -L / 2 - sh, -L / 2, 48), material: 'steel', position: [0, a, 0], quaternion: q, motion: (t) => ({ spin: spinW(t) }) });
    }
    if (bool(p, 'wheel')) {
      const alpha = deg(num(p, 'alpha'));
      const wheel = cylGear({ mn: m * Math.cos(gamma), z: z2, alphaDeg: toDeg(Math.atan(Math.tan(alpha) * Math.cos(gamma))), betaDeg: toDeg(gamma), haC: 1 / Math.cos(gamma), hfC: 1.2 / Math.cos(gamma) });
      const s = gearSolid({ g: wheel, backlash: 0.04 * m, faceWidth: num(p, 'b'), bore: num(p, 'bore'), keyway: false, hubD: 0, hubL: 0, hand: 1 });
      for (const geometry of s.geometries)
        parts.push({ name: 'Worm wheel', geometry, material: 'brass', motion: (t) => ({ spin: Math.PI / 2 + (z1 * spinW(t)) / z2 }) });
    }
    const dims: Dim[] = [
      { type: 'linear', from: [0, 0, num(p, 'b') / 2], to: [0, a, num(p, 'b') / 2], offset: [-(L / 2) - 10, 0, 0], label: `a = ${fmt(a)}` },
      { type: 'linear', from: [-L / 2, a + rp + m, 0], to: [L / 2, a + rp + m, 0], offset: [0, 8, 0], label: `L_w = ${fmt(L, 1)}` },
      { type: 'linear', from: [-px / 2, a - rp - m, 0], to: [px / 2, a - rp - m, 0], offset: [0, 0, rp + m + 6], label: `p_x = ${fmt(px, 3)}` },
    ];
    if (bool(p, 'wheel')) dims.push({ type: 'diameter', center: [0, 0, num(p, 'b') / 2], radius: (m * z2) / 2 + m, angle: deg(-60), label: `Ø${fmt(m * z2 + 2 * m)} wheel tip`, leader: 8 });
    return { parts, dims };
  },
};
