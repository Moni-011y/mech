import { cylGear, externalPair, fmt, internalPair, meshPhase, ringPhase, deg } from '../calc';
import { P, gearIssues, gearSolid } from '../gearparts';
import { circle } from '../profile';
import { prism, tube } from '../build';
import { bool, num, type Dim, type InfoRow, type Issue, type ModelDef, type Params, type Part, type V3 } from '../types';
import { BASE_ASSUMPTIONS } from './spur';
import { ringGear, RING_ASSUMPTIONS } from './internal';
import { pairIssues } from './pair';

const setup = (p: Params) => {
  const m = num(p, 'm');
  const zs = Math.round(num(p, 'zs'));
  const zp = Math.round(num(p, 'zp'));
  const n = Math.round(num(p, 'n'));
  const zr = zs + 2 * zp;
  const a = (m * (zs + zp)) / 2;
  return { m, zs, zp, zr, n, a };
};

export const planetary: ModelDef = {
  id: 'planetary',
  name: 'Planetary gear set',
  category: 'Gear systems',
  description: 'Sun, N planets, ring and carrier. Ring fixed, sun input, carrier output.',
  animated: true,
  params: [
    P.module(1.5),
    P.teeth('zs', 'Sun teeth', 24, 8, 150, 'Z_s'),
    P.teeth('zp', 'Planet teeth', 18, 8, 150, 'Z_p'),
    { kind: 'number', key: 'n', label: 'Number of planets', symbol: 'N', min: 2, max: 8, step: 1, default: 4, group: 'Tooth geometry' },
    P.pressureAngle(),
    P.backlash(),
    P.faceWidth(14),
    { kind: 'number', key: 'rim', label: 'Ring rim thickness', symbol: 's_R', unit: 'mm', min: 1, max: 60, step: 0.5, default: 6, group: 'Body' },
    P.bore(10, 'bore', 'Sun bore'),
    { kind: 'bool', key: 'carrier', label: 'Show carrier', default: true, group: 'Body' },
    { kind: 'number', key: 'rpm', label: 'Sun speed', symbol: 'n_s', unit: 'rpm', min: 1, max: 10000, step: 10, default: 1500, group: 'Operation' },
  ],
  calc(p) {
    const { m, zs, zp, zr, n, a } = setup(p);
    const ratio = 1 + zr / zs;
    const gs = cylGear({ mn: m, z: zs, alphaDeg: num(p, 'alpha') });
    const gp = cylGear({ mn: m, z: zp, alphaDeg: num(p, 'alpha') });
    const b = num(p, 'b');
    const info: InfoRow[] = [
      { label: 'Ring teeth', symbol: 'Z_r', value: zr, formula: 'Z_r = Z_s + 2·Z_p', digits: 0 },
      { label: 'Ratio (sun → carrier, ring fixed)', symbol: 'i', value: ratio, formula: 'i = 1 + Z_r / Z_s', digits: 4 },
      { label: 'Carrier speed', symbol: 'n_c', value: num(p, 'rpm') / ratio, unit: 'rpm', formula: 'n_c = n_s / i', digits: 1 },
      { label: 'Planet speed (absolute)', symbol: 'n_p', value: num(p, 'rpm') / ratio - ((num(p, 'rpm') - num(p, 'rpm') / ratio) * zs) / zp, unit: 'rpm', formula: 'n_p = n_c − (n_s − n_c)·Z_s/Z_p', digits: 1 },
      { label: 'Centre distance sun–planet', symbol: 'a', value: a, unit: 'mm', formula: 'a = m(Z_s + Z_p)/2' },
      { label: 'Sun pitch diameter', symbol: 'd_s', value: gs.d, unit: 'mm', formula: 'd = m·Z' },
      { label: 'Planet pitch diameter', symbol: 'd_p', value: gp.d, unit: 'mm', formula: 'd = m·Z' },
      { label: 'Ring pitch diameter', symbol: 'd_r', value: m * zr, unit: 'mm', formula: 'd = m·Z' },
      { label: 'Ring outside diameter', symbol: 'D_o', value: m * zr + 2.5 * m + 2 * num(p, 'rim'), unit: 'mm', formula: 'D_o = d_r + 2.5m + 2s_R' },
      { label: 'Assembly check', value: `(Z_s+Z_r)/N = ${fmt((zs + zr) / n, 3)}`, formula: 'must be an integer' },
      { label: 'Sun–planet contact ratio', symbol: 'ε_α', value: externalPair(gs, gp, b).epsAlpha, digits: 3 },
      { label: 'Planet–ring contact ratio', symbol: 'ε_α', value: internalPair(gp, zr).epsAlpha, digits: 3 },
    ];
    const issues: Issue[] = [];
    if ((zs + zr) % n !== 0)
      issues.push({ level: 'error', message: `Assembly condition fails: (Z_s + Z_r)/N = ${fmt((zs + zr) / n, 3)} is not an integer — ${n} planets cannot be equally spaced.`, param: 'n' });
    const adj = 2 * a * Math.sin(Math.PI / n);
    if (adj <= gp.da + 0.5) issues.push({ level: 'error', message: `Adjacent planets collide: 2a·sin(π/N) = ${fmt(adj)} mm ≤ planet tip Ø${fmt(gp.da)}.`, param: 'n' });
    issues.push(...gearIssues(gs, { bore: num(p, 'bore'), keyway: false, hubD: 0, hubL: 0, b, backlash: num(p, 'j'), label: 'Sun' }));
    issues.push(...gearIssues(gp, { bore: 0, keyway: false, hubD: 0, hubL: 0, b, backlash: num(p, 'j'), label: 'Planet' }));
    issues.push(...pairIssues(externalPair(gs, gp, b).epsAlpha, 'Sun–planet: '));
    return {
      info,
      issues,
      assumptions: [...BASE_ASSUMPTIONS, ...RING_ASSUMPTIONS, 'Standard (x = 0) planetary: Z_r = Z_s + 2Z_p, planets equally spaced. Planet pin bores are Ø0.4·d_f.'],
    };
  },
  build(p) {
    const { m, zs, zp, zr, n, a } = setup(p);
    const b = num(p, 'b');
    const j = num(p, 'j');
    const alpha = num(p, 'alpha');
    const gs = cylGear({ mn: m, z: zs, alphaDeg: alpha });
    const gp = cylGear({ mn: m, z: zp, alphaDeg: alpha });
    const parts: Part[] = [];
    const k = zs / (zs + zr); // carrier / sun
    const pinD = Math.max(2, gp.df * 0.4);
    const sun = gearSolid({ g: gs, backlash: j, faceWidth: b, bore: num(p, 'bore'), keyway: false, hubD: 0, hubL: 0 });
    for (const geometry of sun.geometries) parts.push({ name: 'Sun', geometry, material: 'steel', motion: (t) => ({ spin: t }) });

    const planet = gearSolid({ g: gp, backlash: j, faceWidth: b, bore: pinD, keyway: false, hubD: 0, hubL: 0 });
    for (let i = 0; i < n; i++) {
      const phi0 = (2 * Math.PI * i) / n;
      parts.push({
        name: `Planet ${i + 1}`,
        geometry: i === 0 ? planet.geometries[0] : planet.geometries[0].clone(),
        material: 'blue',
        motion: (t) => {
          const phi = phi0 + t * k;
          return { position: [a * Math.cos(phi), a * Math.sin(phi), 0], spin: meshPhase(t, zs, zp, phi) };
        },
      });
    }
    const thetaR = ringPhase(meshPhase(0, zs, zp, 0), zp, zr, 0);
    const od = m * zr + 2.5 * m + 2 * num(p, 'rim');
    const ring = ringGear({ m, z: zr, alphaDeg: alpha, backlash: j, od, z0: -b / 2, z1: b / 2 });
    parts.push({ name: 'Ring (fixed)', geometry: ring.geometry, material: 'dark', motion: () => ({ spin: thetaR }) });

    if (bool(p, 'carrier')) {
      const plateR = a + gp.da / 2 * 0.55;
      const holes = [circle(Math.max(num(p, 'bore'), 4) / 2 + 2, 48)];
      const plate = prism([circle(plateR, 96), ...holes], -b / 2 - 1 - 4, -b / 2 - 1);
      parts.push({ name: 'Carrier', geometry: plate, material: 'light', motion: (t) => ({ spin: t * k }) });
      const pin = tube(pinD / 2 - 0.05, 0, -b / 2 - 1, b / 2 + 1, 32);
      for (let i = 0; i < n; i++) {
        const phi0 = (2 * Math.PI * i) / n;
        parts.push({
          name: `Pin ${i + 1}`,
          geometry: i === 0 ? pin : pin.clone(),
          material: 'light',
          motion: (t) => {
            const phi = phi0 + t * k;
            return { position: [a * Math.cos(phi), a * Math.sin(phi), 0] as V3 };
          },
        });
      }
      parts.push({
        name: 'Output shaft',
        geometry: tube(Math.max(num(p, 'bore'), 4) / 2 + 2 + 6, Math.max(num(p, 'bore'), 4) / 2 + 2, -b / 2 - 5 - 15, -b / 2 - 5, 64),
        material: 'light',
        motion: (t) => ({ spin: t * k }),
      });
    }
    const dims: Dim[] = [
      { type: 'diameter', center: [0, 0, b / 2], radius: od / 2, angle: deg(40), label: `Ø${fmt(od, 1)} ring`, leader: 8 },
      { type: 'circle', center: [0, 0, b / 2 + 0.02], radius: a, label: `carrier PCD Ø${fmt(2 * a)}` },
      { type: 'linear', from: [0, 0, b / 2], to: [a, 0, b / 2], offset: [0, -(gp.da / 2) - 4, 0], label: `a = ${fmt(a)}` },
      { type: 'diameter', center: [0, 0, b / 2], radius: gs.da / 2, angle: deg(135), label: `Ø${fmt(gs.da)} sun tip`, leader: od / 2 - gs.da / 2 + 8 },
    ];
    return { parts, dims };
  },
};
