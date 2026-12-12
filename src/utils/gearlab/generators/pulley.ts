import { fmt, keywayFor, deg } from '../calc';
import { lathe, prism } from '../build';
import { circle } from '../profile';
import { boreFor } from '../gearparts';
import { bool, num, str, type Dim, type InfoRow, type Issue, type ModelDef, type Params, type V2 } from '../types';

/** ISO 4183 / DIN 2211 V-groove data: datum width wd, height above datum b, depth below h, pitch e, edge f, 34°-limit dd. */
const SECTIONS: Record<string, { wd: number; b: number; h: number; e: number; f: number; lim: number }> = {
  SPZ: { wd: 8.5, b: 2.0, h: 9.0, e: 12, f: 8, lim: 80 },
  SPA: { wd: 11, b: 2.75, h: 11, e: 15, f: 10, lim: 118 },
  SPB: { wd: 14, b: 3.5, h: 14, e: 19, f: 12.5, lim: 190 },
  SPC: { wd: 19, b: 4.8, h: 19, e: 25.5, f: 17, lim: 315 },
};

const read = (p: Params) => {
  const sec = SECTIONS[str(p, 'section')] ?? SECTIONS.SPA;
  const dd = num(p, 'dd');
  const n = Math.round(num(p, 'grooves'));
  const ang = dd <= sec.lim ? 34 : 38;
  const de = dd + 2 * sec.b;
  const W = (n - 1) * sec.e + 2 * sec.f;
  return { sec, dd, n, ang, de, W };
};

export const pulley: ModelDef = {
  id: 'pulley',
  name: 'V-belt pulley',
  category: 'Components',
  description: 'Multi-groove narrow V-belt sheave (ISO 4183 groove form) with web and hub.',
  animated: true,
  params: [
    { kind: 'select', key: 'section', label: 'Belt section', options: Object.keys(SECTIONS).map((k) => ({ value: k, label: k })), default: 'SPA', group: 'Grooves' },
    { kind: 'number', key: 'dd', label: 'Datum diameter', symbol: 'd_d', unit: 'mm', min: 50, max: 800, step: 1, default: 140, group: 'Grooves' },
    { kind: 'number', key: 'grooves', label: 'Number of grooves', symbol: 'n', min: 1, max: 8, step: 1, default: 2, group: 'Grooves' },
    { kind: 'number', key: 'bore', label: 'Bore diameter', symbol: 'd_B', unit: 'mm', min: 0, max: 200, step: 0.5, default: 24, group: 'Hub' },
    { kind: 'bool', key: 'keyway', label: 'Keyway in bore (DIN 6885)', default: true, group: 'Hub' },
    { kind: 'number', key: 'hubD', label: 'Hub diameter', symbol: 'd_H', unit: 'mm', min: 10, max: 400, step: 0.5, default: 48, group: 'Hub' },
    { kind: 'number', key: 'hubL', label: 'Hub length', symbol: 'L_H', unit: 'mm', min: 5, max: 200, step: 0.5, default: 45, group: 'Hub' },
    { kind: 'number', key: 'web', label: 'Web thickness', symbol: 't_w', unit: 'mm', min: 3, max: 60, step: 0.5, default: 10, group: 'Hub' },
    { kind: 'number', key: 'rpm', label: 'Speed', symbol: 'n', unit: 'rpm', min: 1, max: 10000, step: 10, default: 1450, group: 'Operation' },
  ],
  calc(p) {
    const { sec, dd, ang, de, W } = read(p);
    const v = (Math.PI * dd * num(p, 'rpm')) / 60000;
    const rimInner = dd / 2 - sec.h - Math.max(5, sec.h * 0.5);
    const info: InfoRow[] = [
      { label: 'Outside diameter', symbol: 'd_e', value: de, unit: 'mm', formula: 'd_e = d_d + 2b' },
      { label: 'Groove angle', symbol: 'α', value: ang, unit: '°', formula: `34° if d_d ≤ ${sec.lim} mm, else 38°`, digits: 0 },
      { label: 'Datum width', symbol: 'w_d', value: sec.wd, unit: 'mm', formula: 'ISO 4183' },
      { label: 'Groove depth below datum', symbol: 'h', value: sec.h, unit: 'mm', formula: 'ISO 4183' },
      { label: 'Groove pitch', symbol: 'e', value: sec.e, unit: 'mm', formula: 'ISO 4183' },
      { label: 'Rim width', symbol: 'W', value: W, unit: 'mm', formula: 'W = (n−1)e + 2f' },
      { label: 'Rim inner diameter', value: 2 * rimInner, unit: 'mm', formula: 'd_d − 2h − 2t_rim' },
      { label: 'Belt speed', symbol: 'v', value: v, unit: 'm/s', formula: 'v = π d_d n / 60000', digits: 2 },
    ];
    const issues: Issue[] = [];
    if (v > 40) issues.push({ level: 'warning', message: `Belt speed ${fmt(v, 1)} m/s exceeds 40 m/s (cast-iron/steel sheave limit).`, param: 'rpm' });
    const minD: Record<string, number> = { SPZ: 63, SPA: 90, SPB: 140, SPC: 224 };
    if (dd < minD[str(p, 'section')]) issues.push({ level: 'warning', message: `Datum diameter below the recommended minimum ${minD[str(p, 'section')]} mm for ${str(p, 'section')}.`, param: 'dd' });
    const key = bool(p, 'keyway') ? keywayFor(num(p, 'bore')) : null;
    if (num(p, 'hubD') <= num(p, 'bore') + 2 * (key ? key.t2 : 0) + 4) issues.push({ level: 'error', message: 'Hub diameter too small for the bore (+keyway).', param: 'hubD' });
    if (num(p, 'hubD') / 2 >= rimInner) issues.push({ level: 'error', message: 'Hub diameter reaches the rim — reduce hub or increase d_d.', param: 'hubD' });
    if (num(p, 'web') > W) issues.push({ level: 'warning', message: 'Web is wider than the rim.', param: 'web' });
    return { info, issues, assumptions: ['Narrow V-belt groove dimensions per ISO 4183 / DIN 2211 (rounded); groove flanks straight, no groove-bottom radius.', 'Single central web; rim thickness under the grooves ≈ max(5 mm, h/2).'] };
  },
  build(p) {
    const { sec, dd, n, ang, de, W } = read(p);
    const ro = de / 2;
    const rd = dd / 2;
    const rBot = rd - sec.h;
    const rimIn = rBot - Math.max(5, sec.h * 0.5);
    const t = Math.tan(deg(ang / 2));
    const hubR = num(p, 'hubD') / 2;
    const hubL = Math.max(num(p, 'hubL'), num(p, 'web'));
    const web = Math.min(num(p, 'web'), W);
    const bore = num(p, 'bore');
    // Rim + web profile (r, z); the hub (with keyed bore) is a separate prism.
    const pr: V2[] = [];
    const z0 = -W / 2;
    pr.push([rimIn, z0], [ro, z0]);
    for (let i = 0; i < n; i++) {
      const zc = z0 + sec.f + i * sec.e;
      const halfTop = sec.wd / 2 + sec.b * t;
      const halfBot = Math.max(0.5, sec.wd / 2 - sec.h * t);
      pr.push([ro, zc - halfTop], [rBot, zc - halfBot], [rBot, zc + halfBot], [ro, zc + halfTop]);
    }
    pr.push([ro, W / 2], [rimIn, W / 2], [rimIn, web / 2], [hubR - 0.05, web / 2], [hubR - 0.05, -web / 2], [rimIn, -web / 2]);
    const body = lathe(pr, 128, Math.PI / 6);
    const hubContours = [circle(hubR, 96)];
    const b = boreFor(bore, bool(p, 'keyway'));
    if (b) hubContours.push(b);
    const hub = prism(hubContours, -hubL / 2, hubL / 2);
    const parts = [
      { name: 'Pulley rim', geometry: body, material: 'steel' as const, motion: (a: number) => ({ spin: a }) },
      { name: 'Pulley hub', geometry: hub, material: 'steel' as const, motion: (a: number) => ({ spin: a }) },
    ];
    const dims: Dim[] = [
      { type: 'diameter', center: [0, 0, W / 2], radius: ro, angle: deg(30), label: `d_e Ø${fmt(de, 1)}`, leader: 8 },
      { type: 'circle', center: [0, 0, W / 2 + 0.02], radius: rd, label: `d_d Ø${fmt(dd, 0)}` },
      { type: 'diameter', center: [0, 0, hubL / 2], radius: hubR, angle: deg(150), label: `Ø${fmt(2 * hubR, 1)} hub`, leader: ro - hubR + 8 },
      { type: 'linear', from: [ro, 0, -W / 2], to: [ro, 0, W / 2], offset: [10, 0, 0], label: `W = ${fmt(W, 1)}` },
      { type: 'linear', from: [-hubR, 0, -hubL / 2], to: [-hubR, 0, hubL / 2], offset: [-(ro - hubR) - 10, 0, 0], label: `L_H = ${fmt(hubL, 1)}` },
    ];
    return { parts, dims };
  },
};
