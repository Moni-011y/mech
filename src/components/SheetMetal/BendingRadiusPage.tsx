import { useMemo } from 'react';
import { Html } from '@react-three/drei';
import { AlertTriangle, Compass, Grid3x3, Layers, Ruler, Settings2 } from 'lucide-react';
import { Formula, Stat } from './blocks';
import SmViewport from './SmViewport';
import { BendSectionSvg } from './diagrams';
import { RadiusLab } from './Chapter5';
import { lBracket, fmt } from './parts';
import { bendAllowance } from './sheetGeometry';
import type { Stage } from './ProcessAnimation';
import LessonShell, { Card, SubHead } from './lesson/LessonShell';
import { FoldingPart, smooth, useStages } from './lesson/anim';

/** Bending Radius video. Put the file in /public and set its path here, e.g. '/bending_radius.mp4'. */
const BENDING_RADIUS_VIDEO = '';

const T = 2;
const K = 0.44;

const PROCESSES = [
  { name: 'Air bending', lo: 0.5, hi: 1.0 },
  { name: 'Bottoming', lo: 1.0, hi: 1.5 },
  { name: 'Coining', lo: 0.1, hi: 0.3 },
];

const FACTORS = [
  { icon: Layers, text: 'Material type and mechanical properties' },
  { icon: Ruler, text: 'Material thickness' },
  { icon: Settings2, text: 'Bending machine and tooling' },
  { icon: Compass, text: 'Required bend angle' },
  { icon: Grid3x3, text: 'Grain direction and manufacturing limitations' },
];

/** how much longer the outer surface is than the neutral axis (pure geometry) */
const outerStretch = (R: number, t: number, k: number) => ((R + t) / (R + k * t) - 1) * 100;

const processesFor = (ratio: number) => PROCESSES.filter((p) => ratio >= p.lo - 1e-9 && ratio <= p.hi + 1e-9).map((p) => p.name);

function Theory() {
  return (
    <div className="space-y-5">
      <Card className="space-y-4">
        <SubHead n="1">What is Bending Radius?</SubHead>
        <p className="sm-lead">
          <b>Bending radius</b> is the radius created on the inside surface of a sheet metal component during bending. It affects material deformation,
          cracking, springback and final component quality.
        </p>
        <div className="grid gap-2 sm:grid-cols-4">
          {['Material deformation', 'Cracking', 'Springback', 'Component quality'].map((x) => (
            <div key={x} className="rounded-xl border border-blue-100 bg-blue-50 px-3 py-2.5 text-center text-[14px] font-extrabold text-blue-900">
              {x}
            </div>
          ))}
        </div>
      </Card>

      <Card className="space-y-4">
        <SubHead n="2">Inside and outside radius</SubHead>
        <div className="grid items-center gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div className="sm-card p-3">
            <BendSectionSvg R={3} t={T} K={K} show={{ radii: true, thickness: true }} flange={8} height={300} />
          </div>
          <div className="space-y-3 text-[15px] leading-relaxed text-slate-700">
            <p>
              The <b>inside bend radius R</b> is measured on the inner surface. The <b>outside bend radius</b> is measured on the outer surface. For a simple
              bend:
            </p>
            <Formula>
              <var>R</var>
              <sub>o</sub> = <var>R</var> + <var>t</var>
            </Formula>
            <p>Example: R = 3 mm, t = 2 mm → R<sub>o</sub> = 5 mm.</p>
          </div>
        </div>
      </Card>

      <Card className="space-y-4">
        <SubHead n="3">Why a radius that is too small is a problem</SubHead>
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-[15px] text-amber-900">
          <AlertTriangle size={19} className="mt-0.5 flex-none text-amber-600" />A radius that is too small may cause excessive stretching on the outer
          surface, especially in materials with limited formability.
        </div>
        <p className="text-[15px] leading-relaxed text-slate-700">
          The geometry shows why: the outer surface follows radius R + t while the neutral axis follows R + K·t. The smaller R becomes, the bigger the
          difference between them in proportion — so the outer surface must stretch more.
        </p>
        <div className="sm-calc">
          <div className="grid grid-cols-4 bg-[#0b2545] px-4 py-2 text-[12px] font-extrabold uppercase tracking-wider text-white">
            <span>R (t = 2)</span>
            <span>R / t</span>
            <span>Outer vs neutral</span>
            <span>BA at 90°</span>
          </div>
          {[6, 4, 2, 1, 0.4].map((R) => (
            <div key={R} className="grid grid-cols-4 border-t border-slate-100 px-4 py-2 font-mono text-[14px] text-slate-800">
              <span>{fmt(R, 1)} mm</span>
              <span>{fmt(R / T, 1)} t</span>
              <span className={outerStretch(R, T, K) > 40 ? 'font-bold text-red-600' : ''}>+{fmt(outerStretch(R, T, K), 0)} %</span>
              <span>{fmt(bendAllowance(90, R, K, T))} mm</span>
            </div>
          ))}
        </div>
        <p className="text-[12.5px] text-slate-500">"Outer vs neutral" = how much longer the outer surface arc is than the neutral-axis arc, (R + t) / (R + K·t) − 1, with K = 0.44.</p>
      </Card>

      <Card className="space-y-4">
        <SubHead n="4">Typical bend radius guidelines</SubHead>
        <div className="sm-calc">
          <div className="grid grid-cols-2 bg-[#0b2545] px-4 py-2 text-[12px] font-extrabold uppercase tracking-wider text-white">
            <span>Manufacturing process</span>
            <span>Typical R/t ratio in reference</span>
          </div>
          {PROCESSES.map((p) => (
            <div key={p.name} className="grid grid-cols-2 border-t border-slate-100 px-4 py-2 text-[14.5px]">
              <b>{p.name}</b>
              <span className="font-mono text-blue-700">
                {p.lo}–{p.hi} t
              </span>
            </div>
          ))}
        </div>
        <p className="text-[14.5px] text-slate-600">
          These are general reference ranges. Actual minimum bend radius depends on material grade, thickness, grain direction, tooling and manufacturer
          recommendations.
        </p>
      </Card>

      <Card className="space-y-4">
        <SubHead n="5">Factors affecting bend radius</SubHead>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {FACTORS.map((f) => (
            <div key={f.text} className="flex items-center gap-2.5 rounded-xl border border-blue-100 bg-white px-3 py-2.5">
              <f.icon size={18} className="flex-none text-blue-600" />
              <span className="text-[14px] font-semibold text-slate-800">{f.text}</span>
            </div>
          ))}
        </div>
        <div className="sm-why">
          <div className="text-[13px] font-extrabold uppercase tracking-wider text-sky-700">Best practice</div>
          <p className="mt-1 text-[15px] text-slate-700">Maintain suitable bend radii: avoid unnecessarily sharp bends and follow material and tooling recommendations.</p>
        </div>
      </Card>
    </div>
  );
}

/* ───────────── 2D ───────────── */
const RADII = [6, 3, 2, 1, 0.4];
const STAGES_2D: Stage[] = RADII.map((R, i) => ({
  id: `r${i}`,
  label: `R = ${R} mm`,
  dur: 2.8,
  caption:
    i === 0
      ? 'A generous radius: the outer surface stretches only a little.'
      : i === RADII.length - 1
        ? 'A very sharp bend: the outer surface is stretched hardest — check the material can take it.'
        : 'As R gets smaller, the outer surface has to stretch more.',
}));

function Radius2D() {
  const s = useStages(STAGES_2D);
  const from = RADII[s.index];
  const to = RADII[Math.min(s.index + 1, RADII.length - 1)];
  // hold for the first half of each stage, then morph to the next radius
  const R = s.index === RADII.length - 1 ? from : from + (to - from) * smooth((s.p - 0.55) / 0.45);
  const ratio = R / T;
  const fits = processesFor(Math.round(ratio * 100) / 100);
  return (
    <div ref={s.ref} className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="sm-card relative p-3">
          {s.caption(`t = ${T} mm`)}
          <div className="pt-20">
            <BendSectionSvg R={R} t={T} K={K} show={{ radii: true, regions: 'tension', neutral: true }} flange={9} height={300} />
          </div>
        </div>
        <div className="sm-card space-y-3 p-4">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Inside radius R" value={`${fmt(R)} mm`} />
            <Stat label="Outside radius" value={`${fmt(R + T)} mm`} tone="ink" />
            <Stat label="R / t" value={`${fmt(ratio)} t`} tone="amber" />
            <Stat label="Outer vs neutral" value={`+${fmt(outerStretch(R, T, K), 0)} %`} tone={outerStretch(R, T, K) > 40 ? 'red' : 'green'} />
          </div>
          <div>
            <div className="mb-1 text-[12px] font-extrabold uppercase tracking-wider text-slate-500">Outer surface stretch (relative)</div>
            <div className="h-3 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-red-500" style={{ width: `${Math.min(100, outerStretch(R, T, K) / 1.3)}%` }} />
            </div>
          </div>
          <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-[14px] text-blue-900">
            <b>Reference range match:</b> {fits.length ? fits.join(', ') : 'outside the listed process ranges'}
          </div>
        </div>
      </div>
      {s.controls}
    </div>
  );
}

/* ───────────── 3D ───────────── */
const TRIO = [
  { R: 1, label: 'R = 0.5 t', tone: 'is-red' },
  { R: 2, label: 'R = 1 t', tone: 'is-amber' },
  { R: 6, label: 'R = 3 t', tone: 'is-blue' },
];

const FOLD: Stage[] = [
  { id: 'flat', label: 'Flat', dur: 1.6, caption: 'Three identical blanks, t = 2 mm.' },
  { id: 'bend', label: 'Bend', dur: 3, caption: 'Each is bent to 90° with a different inside radius.' },
  { id: 'hold', label: 'Compare', dur: 3.4, caption: 'Smaller radius → tighter corner, more stretch on the outside.' },
  { id: 'back', label: 'Unbend', dur: 1.6, caption: 'Back to flat.' },
];

function Radius3D() {
  const s = useStages(FOLD);
  const angle = s.id === 'flat' ? 0 : s.id === 'bend' ? 90 * smooth(s.p) : s.id === 'hold' ? 90 : 90 * (1 - smooth(s.p));
  const specs = useMemo(() => TRIO.map((x) => lBracket({ t: T, R: x.R, K, W: 22, L1: 22, L2: 20 })), []);
  return (
    <div ref={s.ref} className="space-y-4">
      <SmViewport camera={[0, 3.8, 10.5]} target={[0, 0.5, 0]} className="h-[19rem] sm:h-[25rem]" overlay={s.caption(`${Math.round(angle)}°`)}>
        {TRIO.map((x, i) => (
          <group key={x.R} position={[(i - 1) * 2.5 - 0.75, 0, 0]}>
            <FoldingPart spec={specs[i]} angle={angle} scale={0.06} />
            <Html position={[0.75, -0.35, 1.2]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
              <div className={`sm-3d-label ${x.tone}`}>
                {x.label} · {x.R} mm
              </div>
            </Html>
          </group>
        ))}
      </SmViewport>
      <div className="grid gap-2 sm:grid-cols-3">
        {TRIO.map((x) => (
          <Stat key={x.R} label={`${x.label} · outer vs neutral · BA ${fmt(bendAllowance(90, x.R, K, T))} mm`} value={`+${fmt(outerStretch(x.R, T, K), 0)} %`} tone={x.R === 1 ? 'red' : x.R === 2 ? 'amber' : 'blue'} />
        ))}
      </div>
      {s.controls}
    </div>
  );
}

export default function BendingRadiusPage() {
  return (
    <LessonShell
      slug="br"
      path="/topics/sheet-metal/bending-radius"
      name="Bending Radius"
      title={['BENDING', 'RADIUS']}
      crumb="Chapter 05 · Topic 7"
      sub="The radius created on the inside surface of the sheet during bending — radius selection and manufacturing."
      heroFormula={
        <>
          <var>R</var>
          <sub>o</sub> = <var>R</var> + <var>t</var>
        </>
      }
      heroVisual={<BendSectionSvg R={3} t={T} K={K} show={{ radii: true, thickness: true, regions: 'tension' }} flange={8} height={300} />}
      theory={<Theory />}
      anim2d={<Radius2D />}
      anim3d={<Radius3D />}
      video={BENDING_RADIUS_VIDEO}
      calc={<RadiusLab />}
      subs={{
        theory: 'Definition, inside / outside radius, guidelines and factors',
        anim2d: 'Shrink the radius and watch the outer surface stretch',
        anim3d: 'Three brackets bent with different radii, side by side',
        video: 'Bending radius explained on video',
        calc: 'Check your R/t ratio against the process ranges',
      }}
      takeaway="Choose the inside radius from the process, material and tooling: Ro = R + t, and too small an R over-stretches the outer surface."
    />
  );
}
