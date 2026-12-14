import { useEffect, useMemo, useState } from 'react';

/*
 * Manual design calculations for every gear type taught in the Gears hub.
 * All types use the standard full-depth involute system with a 20° pressure angle:
 * addendum = 1 m, dedendum = 1.25 m (clearance 0.25 m), unless a step says otherwise.
 */

export type GearCalcType = 'spur' | 'helical' | 'bevel' | 'worm' | 'rack' | 'internal';

export interface CalcStep {
  title: string;
  formula: string;
  calc: string;
  result: string;
  note: string;
}

interface InputSpec {
  key: string;
  label: string;
  def: number;
  min: number;
  max?: number;
  step: number;
}

interface TypeSpec {
  id: GearCalcType;
  tab: string;
  title: string;
  intro: string;
  inputs: InputSpec[];
  assumptions: string[];
  steps: (v: Record<string, number>) => CalcStep[];
  /** steps shown highlighted in the summary */
  key: number[];
}

const PI = Math.PI;
const DEG = PI / 180;
const ALPHA = 20; // standard pressure angle, degrees
const f = (n: number, d = 3) => (Number.isFinite(n) ? n.toFixed(d) : '—');
const mm = (n: number, d = 3) => `${f(n, d)} mm`;
const deg = (n: number, d = 2) => `${f(n, d)}°`;

export const GEAR_CALC_TYPES: TypeSpec[] = [
  // ───────────────────────────── SPUR ─────────────────────────────
  {
    id: 'spur',
    tab: 'SPUR',
    title: 'Manual Spur Gear Design Calculation',
    intro: 'Straight teeth parallel to the axis, for parallel shafts. Seven-step guided calculation.',
    inputs: [
      { key: 'z', label: 'Number of Teeth (Z)', def: 30, min: 4, step: 1 },
      { key: 'm', label: 'Module (m) mm', def: 2, min: 0.5, step: 0.5 },
    ],
    assumptions: ['Pressure angle 20°, full-depth involute teeth.', 'Addendum = 1 m, dedendum = 1.25 m.'],
    key: [0],
    steps: ({ z, m }) => {
      const d = m * z;
      const hf = 1.25 * m;
      const p = PI * m;
      return [
        { title: 'Pitch Diameter', formula: 'd = m × Z', calc: `d = ${m} × ${z}`, result: `${f(d, 1)} mm`, note: 'Primary gear size parameter.' },
        { title: 'Addendum', formula: 'ha = m', calc: `ha = ${m}`, result: `${f(m, 1)} mm`, note: 'Standard full-depth assumption: addendum equals one module.' },
        { title: 'Outside Diameter', formula: 'da = d + 2m', calc: `da = ${f(d, 1)} + 2(${m})`, result: `${f(d + 2 * m, 1)} mm`, note: 'Maximum gear envelope diameter.' },
        { title: 'Dedendum', formula: 'hf ≈ 1.25m', calc: `hf = 1.25 × ${m}`, result: `${f(hf)} mm`, note: 'Standard full-depth involute system. Provides bottom clearance.' },
        { title: 'Root Diameter', formula: 'df = d − 2hf', calc: `df = ${f(d, 1)} − 2(${f(hf)})`, result: `${f(d - 2 * hf, 1)} mm`, note: 'Diameter at tooth root. Critical for stress analysis.' },
        { title: 'Circular Pitch', formula: 'p = πm', calc: `p = π × ${m}`, result: `${f(p)} mm`, note: 'Arc length between same point on adjacent teeth.' },
        { title: 'Tooth Thickness', formula: 't = p / 2', calc: `t = ${f(p)} / 2`, result: `${f(p / 2)} mm`, note: 'Theoretical value; actual thickness is reduced for backlash.' },
      ];
    },
  },

  // ───────────────────────────── HELICAL ─────────────────────────────
  {
    id: 'helical',
    tab: 'HELICAL',
    title: 'Manual Helical Gear Design Calculation',
    intro: 'Teeth cut at a helix angle β to the axis. Sizes are based on the normal module mn, the module of the hobbing cutter.',
    inputs: [
      { key: 'z', label: 'Number of Teeth (Z)', def: 30, min: 4, step: 1 },
      { key: 'mn', label: 'Normal Module (mn) mm', def: 2, min: 0.5, step: 0.5 },
      { key: 'beta', label: 'Helix Angle (β) °', def: 20, min: 1, max: 45, step: 1 },
      { key: 'b', label: 'Face Width (b) mm', def: 30, min: 1, step: 1 },
    ],
    assumptions: ['Normal pressure angle αn = 20°, full-depth teeth.', 'Addendum = 1 mn, dedendum = 1.25 mn (measured in the normal plane).'],
    key: [1, 2],
    steps: ({ z, mn, beta, b }) => {
      const cb = Math.cos(beta * DEG);
      const sb = Math.sin(beta * DEG);
      const mt = mn / cb;
      const d = mt * z;
      const at = Math.atan(Math.tan(ALPHA * DEG) / cb) / DEG;
      const zv = z / cb ** 3;
      const px = (PI * mn) / sb;
      const eb = (b * sb) / (PI * mn);
      return [
        { title: 'Transverse Module', formula: 'mt = mn / cos β', calc: `mt = ${mn} / cos ${beta}° = ${mn} / ${f(cb, 4)}`, result: mm(mt), note: 'Module measured in the plane of rotation. It is always larger than the normal module.' },
        { title: 'Pitch Diameter', formula: 'd = mt × Z = mn·Z / cos β', calc: `d = ${f(mt)} × ${z}`, result: mm(d), note: 'A helical gear is larger than a spur gear with the same module and tooth count.' },
        { title: 'Outside Diameter', formula: 'da = d + 2mn', calc: `da = ${f(d)} + 2(${mn})`, result: mm(d + 2 * mn), note: 'Addendum ha = mn on each side.' },
        { title: 'Root Diameter', formula: 'df = d − 2(1.25 mn)', calc: `df = ${f(d)} − 2(${f(1.25 * mn)})`, result: mm(d - 2.5 * mn), note: 'Dedendum hf = 1.25 mn.' },
        { title: 'Whole Depth', formula: 'h = 2.25 mn', calc: `h = 2.25 × ${mn}`, result: mm(2.25 * mn), note: 'Total tooth height (addendum + dedendum).' },
        { title: 'Transverse Pressure Angle', formula: 'αt = tan⁻¹(tan αn / cos β)', calc: `αt = tan⁻¹(tan 20° / ${f(cb, 4)})`, result: deg(at), note: 'The pressure angle seen in the plane of rotation.' },
        { title: 'Normal & Transverse Pitch', formula: 'pn = π·mn ,  pt = π·mt', calc: `pn = π × ${mn} ;  pt = π × ${f(mt)}`, result: `${f(PI * mn)} / ${f(PI * mt)} mm`, note: 'pn is measured square to the teeth; pt along the pitch circle.' },
        { title: 'Axial Pitch', formula: 'px = π·mn / sin β', calc: `px = π × ${mn} / sin ${beta}°`, result: mm(px), note: 'Distance between adjacent teeth measured parallel to the axis.' },
        { title: 'Lead of Helix', formula: 'L = π·d / tan β', calc: `L = π × ${f(d)} / tan ${beta}°`, result: mm((PI * d) / Math.tan(beta * DEG), 2), note: 'Axial advance of one tooth helix in one full turn. Needed to set up the hobbing machine.' },
        { title: 'Virtual Number of Teeth', formula: 'zv = Z / cos³β', calc: `zv = ${z} / ${f(cb, 4)}³`, result: f(zv, 2), note: 'Equivalent spur-gear tooth count, used for the Lewis form factor and undercut checks.' },
        { title: 'Face (Overlap) Contact Ratio', formula: 'εβ = b·sin β / (π·mn)', calc: `εβ = ${b} × sin ${beta}° / (π × ${mn})`, result: f(eb, 2), note: 'Extra contact from the helix. Values ≥ 1 give the smooth, quiet running helical gears are chosen for.' },
      ];
    },
  },

  // ───────────────────────────── BEVEL ─────────────────────────────
  {
    id: 'bevel',
    tab: 'BEVEL',
    title: 'Manual Straight Bevel Gear Design Calculation',
    intro: 'Conical gears for intersecting shafts. Dimensions are taken at the large (heel) end of the teeth; shafts at 90°.',
    inputs: [
      { key: 'z1', label: 'Pinion Teeth (Z₁)', def: 20, min: 4, step: 1 },
      { key: 'z2', label: 'Gear Teeth (Z₂)', def: 40, min: 4, step: 1 },
      { key: 'm', label: 'Module at Large End (m) mm', def: 3, min: 0.5, step: 0.5 },
    ],
    assumptions: ['Shaft angle Σ = 90°, pressure angle 20°.', 'Equal addendum on pinion and gear: ha = m, hf = 1.25 m (a simplification; Gleason proportions use unequal addendums).'],
    key: [1, 2],
    steps: ({ z1, z2, m }) => {
      const d1 = m * z1;
      const d2 = m * z2;
      const g1 = Math.atan(z1 / z2) / DEG;
      const g2 = 90 - g1;
      const R = (m / 2) * Math.hypot(z1, z2);
      const ha = m;
      const hf = 1.25 * m;
      const ta = Math.atan(ha / R) / DEG;
      const tf = Math.atan(hf / R) / DEG;
      const da1 = d1 + 2 * ha * Math.cos(g1 * DEG);
      const da2 = d2 + 2 * ha * Math.cos(g2 * DEG);
      return [
        { title: 'Speed Ratio', formula: 'i = Z₂ / Z₁', calc: `i = ${z2} / ${z1}`, result: f(z2 / z1, 3), note: 'Gear ratio between the pinion and the gear.' },
        { title: 'Pitch Diameters', formula: 'd₁ = m·Z₁ ,  d₂ = m·Z₂', calc: `d₁ = ${m} × ${z1} ;  d₂ = ${m} × ${z2}`, result: `${f(d1, 1)} / ${f(d2, 1)} mm`, note: 'Measured at the large end of the cone.' },
        { title: 'Pitch Cone Angles', formula: 'δ₁ = tan⁻¹(Z₁/Z₂) ,  δ₂ = 90° − δ₁', calc: `δ₁ = tan⁻¹(${z1}/${z2})`, result: `${deg(g1)} / ${deg(g2)}`, note: 'Half-angles of the two pitch cones. They add up to the 90° shaft angle.' },
        { title: 'Cone Distance', formula: 'R = (m/2)·√(Z₁² + Z₂²)', calc: `R = (${m}/2) × √(${z1}² + ${z2}²)`, result: mm(R), note: 'Slant length from the cone apex to the large end of the teeth.' },
        { title: 'Recommended Face Width', formula: 'b ≤ R / 3', calc: `b ≤ ${f(R)} / 3`, result: `≤ ${mm(R / 3, 2)}`, note: 'Longer teeth become too small at the toe end; R/3 (or 10 m) is the usual limit.' },
        { title: 'Addendum & Dedendum', formula: 'ha = m ,  hf = 1.25 m', calc: `ha = ${m} ;  hf = 1.25 × ${m}`, result: `${f(ha)} / ${f(hf)} mm`, note: 'Tooth heights at the large end.' },
        { title: 'Addendum & Dedendum Angles', formula: 'θa = tan⁻¹(ha/R) ,  θf = tan⁻¹(hf/R)', calc: `θa = tan⁻¹(${f(ha)}/${f(R)}) ;  θf = tan⁻¹(${f(hf)}/${f(R)})`, result: `${deg(ta)} / ${deg(tf)}`, note: 'How much the tip and root cones open from the pitch cone.' },
        { title: 'Face & Root Angles (pinion)', formula: 'δa₁ = δ₁ + θa ,  δf₁ = δ₁ − θf', calc: `δa₁ = ${f(g1, 2)} + ${f(ta, 2)} ;  δf₁ = ${f(g1, 2)} − ${f(tf, 2)}`, result: `${deg(g1 + ta)} / ${deg(g1 - tf)}`, note: 'Angles used to set up the pinion blank for turning and cutting.' },
        { title: 'Face & Root Angles (gear)', formula: 'δa₂ = δ₂ + θa ,  δf₂ = δ₂ − θf', calc: `δa₂ = ${f(g2, 2)} + ${f(ta, 2)} ;  δf₂ = ${f(g2, 2)} − ${f(tf, 2)}`, result: `${deg(g2 + ta)} / ${deg(g2 - tf)}`, note: 'Angles used to set up the gear blank.' },
        { title: 'Outside Diameters', formula: 'da = d + 2·ha·cos δ', calc: `da₁ = ${f(d1, 1)} + 2(${f(ha)})cos ${f(g1, 2)}° ;  da₂ = ${f(d2, 1)} + 2(${f(ha)})cos ${f(g2, 2)}°`, result: `${f(da1)} / ${f(da2)} mm`, note: 'Blank diameters at the large end (pinion / gear).' },
        { title: 'Virtual Number of Teeth', formula: 'zv = Z / cos δ', calc: `zv₁ = ${z1} / cos ${f(g1, 2)}° ;  zv₂ = ${z2} / cos ${f(g2, 2)}°`, result: `${f(z1 / Math.cos(g1 * DEG), 1)} / ${f(z2 / Math.cos(g2 * DEG), 1)}`, note: 'Equivalent spur-gear tooth counts (Tredgold approximation) for strength and undercut checks.' },
      ];
    },
  },

  // ───────────────────────────── WORM ─────────────────────────────
  {
    id: 'worm',
    tab: 'WORM & WHEEL',
    title: 'Manual Worm & Worm Wheel Design Calculation',
    intro: 'A screw-like worm drives a wheel on a shaft at 90°. Gives large speed reductions in one stage.',
    inputs: [
      { key: 'z1', label: 'Worm Starts (Z₁)', def: 2, min: 1, max: 6, step: 1 },
      { key: 'z2', label: 'Wheel Teeth (Z₂)', def: 40, min: 4, step: 1 },
      { key: 'm', label: 'Axial Module (m) mm', def: 4, min: 0.5, step: 0.5 },
      { key: 'q', label: 'Diameter Factor (q)', def: 10, min: 6, max: 20, step: 1 },
    ],
    assumptions: ['Shafts at 90°, pressure angle 20°.', 'Addendum = 1 m, dedendum = 1.25 m. Worm pitch diameter d₁ = q·m (q = diameter factor).'],
    key: [0, 6],
    steps: ({ z1, z2, m, q }) => {
      const px = PI * m;
      const L = px * z1;
      const d1 = q * m;
      const gamma = Math.atan(z1 / q) / DEG;
      const d2 = m * z2;
      return [
        { title: 'Velocity Ratio', formula: 'i = Z₂ / Z₁', calc: `i = ${z2} / ${z1}`, result: f(z2 / z1, 2), note: 'One revolution of the worm advances the wheel by Z₁ teeth.' },
        { title: 'Axial Pitch', formula: 'px = π·m', calc: `px = π × ${m}`, result: mm(px), note: 'Distance between adjacent threads along the worm axis. Equals the wheel circular pitch.' },
        { title: 'Lead', formula: 'L = px × Z₁', calc: `L = ${f(px)} × ${z1}`, result: mm(L), note: 'Axial advance of one thread in one worm revolution.' },
        { title: 'Worm Pitch Diameter', formula: 'd₁ = q × m', calc: `d₁ = ${q} × ${m}`, result: mm(d1, 1), note: 'Set by the diameter factor q, independent of the wheel size.' },
        { title: 'Lead Angle', formula: 'γ = tan⁻¹(Z₁ / q)', calc: `γ = tan⁻¹(${z1} / ${q})`, result: deg(gamma), note: 'Thread angle measured from a plane square to the worm axis. Small lead angles tend to be self-locking and less efficient.' },
        { title: 'Wheel Pitch Diameter', formula: 'd₂ = m × Z₂', calc: `d₂ = ${m} × ${z2}`, result: mm(d2, 1), note: 'Pitch circle of the worm wheel.' },
        { title: 'Centre Distance', formula: 'a = (d₁ + d₂) / 2', calc: `a = (${f(d1, 1)} + ${f(d2, 1)}) / 2`, result: mm((d1 + d2) / 2, 2), note: 'Distance between the worm axis and the wheel axis.' },
        { title: 'Worm Outside & Root Diameter', formula: 'da₁ = d₁ + 2m ,  df₁ = d₁ − 2.5m', calc: `da₁ = ${f(d1, 1)} + 2(${m}) ;  df₁ = ${f(d1, 1)} − 2.5(${m})`, result: `${f(d1 + 2 * m, 1)} / ${f(d1 - 2.5 * m, 1)} mm`, note: 'Blank and thread-root diameters of the worm.' },
        { title: 'Wheel Throat & Root Diameter', formula: 'da₂ = d₂ + 2m ,  df₂ = d₂ − 2.5m', calc: `da₂ = ${f(d2, 1)} + 2(${m}) ;  df₂ = ${f(d2, 1)} − 2.5(${m})`, result: `${f(d2 + 2 * m, 1)} / ${f(d2 - 2.5 * m, 1)} mm`, note: 'Throat diameter is measured at the centre plane of the wheel.' },
        { title: 'Whole Depth', formula: 'h = 2.25 m', calc: `h = 2.25 × ${m}`, result: mm(2.25 * m), note: 'Thread depth of the worm and tooth depth of the wheel.' },
      ];
    },
  },

  // ───────────────────────────── RACK & PINION ─────────────────────────────
  {
    id: 'rack',
    tab: 'RACK & PINION',
    title: 'Manual Rack & Pinion Design Calculation',
    intro: 'A pinion meshing with a straight toothed bar converts rotation into linear motion.',
    inputs: [
      { key: 'z', label: 'Pinion Teeth (Z)', def: 20, min: 4, step: 1 },
      { key: 'm', label: 'Module (m) mm', def: 2, min: 0.5, step: 0.5 },
      { key: 'n', label: 'Pinion Speed (n) rpm', def: 60, min: 1, step: 1 },
      { key: 'Lr', label: 'Rack Length (L) mm', def: 500, min: 10, step: 10 },
    ],
    assumptions: ['Pressure angle 20°, full-depth teeth.', 'The rack is a gear of infinite diameter: its teeth have straight flanks at the pressure angle.'],
    key: [2, 3],
    steps: ({ z, m, n, Lr }) => {
      const d = m * z;
      const p = PI * m;
      const travel = PI * d;
      return [
        { title: 'Pinion Pitch Diameter', formula: 'd = m × Z', calc: `d = ${m} × ${z}`, result: mm(d, 1), note: 'The rack pitch line rolls without slipping on this circle.' },
        { title: 'Linear (Circular) Pitch', formula: 'p = π·m', calc: `p = π × ${m}`, result: mm(p), note: 'Distance between rack teeth; identical to the pinion circular pitch.' },
        { title: 'Rack Travel per Pinion Revolution', formula: 's = π·d = p × Z', calc: `s = π × ${f(d, 1)}`, result: mm(travel, 2), note: 'Linear movement of the rack for one full turn of the pinion.' },
        { title: 'Linear Speed of Rack', formula: 'v = π·d·n / 60 000', calc: `v = π × ${f(d, 1)} × ${n} / 60 000`, result: `${f((PI * d * n) / 60000, 4)} m/s`, note: 'd in mm and n in rpm give the speed in metres per second.' },
        { title: 'Number of Rack Teeth', formula: 'N = L / p', calc: `N = ${Lr} / ${f(p)}`, result: `${Math.floor(Lr / p)} teeth`, note: 'Whole teeth that fit on the given rack length (rounded down).' },
        { title: 'Addendum & Dedendum', formula: 'ha = m ,  hf = 1.25 m', calc: `ha = ${m} ;  hf = 1.25 × ${m}`, result: `${f(m)} / ${f(1.25 * m)} mm`, note: 'Same for the pinion and for the rack (measured from the rack pitch line).' },
        { title: 'Whole Depth', formula: 'h = 2.25 m', calc: `h = 2.25 × ${m}`, result: mm(2.25 * m), note: 'Total rack tooth height.' },
        { title: 'Pinion Outside & Root Diameter', formula: 'da = d + 2m ,  df = d − 2.5m', calc: `da = ${f(d, 1)} + 2(${m}) ;  df = ${f(d, 1)} − 2.5(${m})`, result: `${f(d + 2 * m, 1)} / ${f(d - 2.5 * m, 1)} mm`, note: 'Pinion blank and root diameters.' },
        { title: 'Rack Tooth Thickness', formula: 's = p / 2', calc: `s = ${f(p)} / 2`, result: mm(p / 2), note: 'Measured on the pitch line; actual thickness is reduced for backlash.' },
        { title: 'Pitch Line Height', formula: 'H = d / 2 (from pinion axis)', calc: `H = ${f(d, 1)} / 2`, result: mm(d / 2, 2), note: 'Mounting distance from the pinion axis to the rack pitch line.' },
      ];
    },
  },

  // ───────────────────────────── INTERNAL ─────────────────────────────
  {
    id: 'internal',
    tab: 'INTERNAL',
    title: 'Manual Internal Gear Design Calculation',
    intro: 'Teeth cut on the inside of a ring. The pinion runs inside it in the same direction of rotation.',
    inputs: [
      { key: 'z', label: 'Internal Gear Teeth (Z₂)', def: 60, min: 4, step: 1 },
      { key: 'zp', label: 'Pinion Teeth (Z₁)', def: 20, min: 4, step: 1 },
      { key: 'm', label: 'Module (m) mm', def: 2, min: 0.5, step: 0.5 },
    ],
    assumptions: ['Pressure angle 20°, full-depth teeth.', 'For an internal gear the addendum points inward, so the tip circle is smaller than the pitch circle.'],
    key: [0, 6],
    steps: ({ z, zp, m }) => {
      const d = m * z;
      const dp = m * zp;
      const diff = z - zp;
      return [
        { title: 'Internal Gear Pitch Diameter', formula: 'd₂ = m × Z₂', calc: `d₂ = ${m} × ${z}`, result: mm(d, 1), note: 'Pitch circle of the ring gear.' },
        { title: 'Addendum', formula: 'ha = m', calc: `ha = ${m}`, result: mm(m), note: 'Measured inward from the pitch circle.' },
        { title: 'Inside (Tip) Diameter', formula: 'da₂ = d₂ − 2m', calc: `da₂ = ${f(d, 1)} − 2(${m})`, result: mm(d - 2 * m, 1), note: 'Bore diameter at the tooth tips — the opposite sign of an external gear.' },
        { title: 'Dedendum', formula: 'hf = 1.25 m', calc: `hf = 1.25 × ${m}`, result: mm(1.25 * m), note: 'Measured outward from the pitch circle.' },
        { title: 'Root Diameter', formula: 'df₂ = d₂ + 2.5m', calc: `df₂ = ${f(d, 1)} + 2.5(${m})`, result: mm(d + 2.5 * m, 1), note: 'Larger than the pitch diameter; sets the minimum ring outer size.' },
        { title: 'Pinion Pitch Diameter', formula: 'd₁ = m × Z₁', calc: `d₁ = ${m} × ${zp}`, result: mm(dp, 1), note: 'The mating external pinion.' },
        { title: 'Centre Distance', formula: 'a = (d₂ − d₁) / 2', calc: `a = (${f(d, 1)} − ${f(dp, 1)}) / 2`, result: mm((d - dp) / 2, 2), note: 'Half the difference of the pitch diameters, because the pinion runs inside.' },
        { title: 'Speed Ratio', formula: 'i = Z₂ / Z₁', calc: `i = ${z} / ${zp}`, result: f(z / zp, 3), note: 'Pinion and ring turn in the same direction.' },
        { title: 'Circular Pitch', formula: 'p = π·m', calc: `p = π × ${m}`, result: mm(PI * m), note: 'Same as the pinion so that the teeth mesh.' },
        {
          title: 'Tooth-Count Difference Check',
          formula: 'Z₂ − Z₁ (guideline ≥ 10 for 20° teeth)',
          calc: `Z₂ − Z₁ = ${z} − ${zp}`,
          result: `${diff} ${diff >= 10 ? '✓' : '⚠'}`,
          note:
            diff >= 10
              ? 'Difference is large enough to avoid tip interference with standard teeth.'
              : 'Too close: the pinion tips may foul the ring teeth (trochoid interference). Increase the difference or use profile shift.',
        },
      ];
    },
  },
];

export function findCalcType(id: string | undefined) {
  return GEAR_CALC_TYPES.find((t) => t.id === id) ?? GEAR_CALC_TYPES[0];
}

/* ─────────────────────────── UI ─────────────────────────── */

function SectionLabel({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <span className="text-[10px] font-mono text-accent font-bold tracking-widest">{text}</span>
      <div className="flex-1 h-px bg-border" />
    </div>
  );
}

function NumberInput({ spec, value, onChange }: { spec: InputSpec; value: number; onChange: (v: number) => void }) {
  return <BoundedNumberInput label={spec.label} value={value} onChange={onChange} min={spec.min} max={spec.max} step={spec.step} />;
}

/**
 * Number box that lets the user type freely (e.g. "1" on the way to "12" while the minimum is 4).
 * Values inside [min, max] apply immediately; anything else is clamped when the box loses focus.
 */
export function BoundedNumberInput({ label, value, onChange, min, max, step }: { label: string; value: number; onChange: (v: number) => void; min: number; max?: number; step?: number }) {
  const [text, setText] = useState(String(value));
  const hi = max ?? Infinity;
  // reset / switching gear type changes the value from outside
  useEffect(() => {
    setText((t) => (Number(t) === value && t.trim() !== '' ? t : String(value)));
  }, [value]);
  const commit = () => {
    const n = Number(text);
    const v = text.trim() === '' || !Number.isFinite(n) ? value : Math.min(hi, Math.max(min, n));
    setText(String(v));
    if (v !== value) onChange(v);
  };
  return (
    <div>
      <label className="block text-[11px] font-mono text-text-secondary mb-1">{label}</label>
      <input
        type="number"
        value={text}
        min={min}
        max={max}
        step={step ?? 1}
        onChange={(e) => {
          const t = e.target.value;
          setText(t);
          const n = Number(t);
          if (t.trim() !== '' && Number.isFinite(n) && n >= min && n <= hi) onChange(n);
        }}
        onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') commit(); }}
        className="w-full bg-background border border-border p-2 rounded-lg text-text-primary font-mono text-sm focus:outline-none focus:border-accent/60 transition"
      />
      <span className="block text-[10px] font-mono text-text-secondary/70 mt-1">min {min}{max !== undefined ? ` · max ${max}` : ''}</span>
    </div>
  );
}

export function GearTypeCalc({ type }: { type: GearCalcType }) {
  const spec = findCalcType(type);
  const defaults = useMemo(() => Object.fromEntries(spec.inputs.map((i) => [i.key, i.def])), [spec]);
  const [vals, setVals] = useState<Record<string, number>>(defaults);
  const [active, setActive] = useState<number | null>(null);

  // new gear type → its own default inputs
  useEffect(() => {
    setVals(defaults);
    setActive(null);
  }, [defaults]);

  const changed = spec.inputs.some((i) => vals[i.key] !== i.def);
  const steps = spec.steps(vals);

  return (
    <div className="space-y-8">
      {/* Inputs */}
      <div className="bg-surface rounded-2xl border border-border p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-text-primary">Input Parameters</h3>
          {changed && (
            <button onClick={() => setVals(defaults)} className="text-[11px] font-mono text-red-400 hover:text-red-300 transition border border-red-400/30 rounded px-2 py-1">
              ↺ RESET
            </button>
          )}
        </div>
        <div className={`grid grid-cols-2 gap-4 ${spec.inputs.length > 2 ? 'lg:grid-cols-4' : ''}`}>
          {spec.inputs.map((i) => (
            <NumberInput key={i.key} spec={i} value={vals[i.key] ?? i.def} onChange={(v) => setVals((s) => ({ ...s, [i.key]: v }))} />
          ))}
        </div>
        <ul className="space-y-1 text-[11px] font-mono text-text-secondary">
          {spec.assumptions.map((a) => (
            <li key={a}>• {a}</li>
          ))}
        </ul>
      </div>

      {/* Steps */}
      <div className="space-y-3">
        <SectionLabel text={`${steps.length}-STEP CALCULATION`} />
        {steps.map((s, idx) => (
          <div key={s.title} className={`rounded-xl border overflow-hidden transition-all ${active === idx ? 'border-accent/60' : 'border-border hover:border-accent/30'}`}>
            <button className="w-full flex items-center gap-4 p-4 text-left" onClick={() => setActive(active === idx ? null : idx)}>
              <div className="w-8 h-8 rounded-full bg-accent/10 border border-accent/30 flex items-center justify-center text-xs font-mono font-bold text-accent shrink-0">{idx + 1}</div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-bold text-text-primary">{s.title}</div>
                <div className="text-xs font-mono text-text-secondary">{s.formula}</div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-base font-bold text-accent font-mono">{s.result}</div>
              </div>
            </button>
            {active === idx && (
              <div className="px-4 pb-4 bg-surface-elevated/50 border-t border-border/40 space-y-2">
                <div className="font-mono text-sm text-text-primary pt-2 break-words">
                  {s.calc} = <strong className="text-accent">{s.result}</strong>
                </div>
                <p className="text-xs text-text-secondary">{s.note}</p>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Summary */}
      <div>
        <SectionLabel text="RESULTS SUMMARY" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {steps.map((s, idx) => {
            const hi = spec.key.includes(idx);
            return (
              <div key={s.title} className={`p-3 rounded-xl border ${hi ? 'bg-accent/10 border-accent/50' : 'bg-surface-elevated border-border'}`}>
                <span className="block text-[10px] font-mono text-text-secondary">{s.title}</span>
                <strong className={`text-sm font-mono ${hi ? 'text-accent' : 'text-text-primary'}`}>{s.result}</strong>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
