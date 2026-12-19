import { useMemo } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Calc, Expand, Formula, Stat } from './blocks';
import SmViewport from './SmViewport';
import { DevelopmentSvg, develop } from './devDiagrams';
import { BDLab } from './Chapter4';
import { lBracket, fmt } from './parts';
import type { Stage } from './ProcessAnimation';
import LessonShell, { Card, SubHead } from './lesson/LessonShell';
import { FoldingPart, smooth, useStages } from './lesson/anim';

/** Bend Deduction video. Put the file in /public and set its path here, e.g. '/bend_deduction.mp4'. */
const BEND_DEDUCTION_VIDEO = '/bend_deduction.mp4';

/* handbook L-bracket */
const EX = { A1: 50, A2: 40, angle: 90, R: 2, t: 2, K: 0.44 };
const D = develop(EX);

const BD_FORMULA = (
  <>
    <var>BD</var> = 2(<var>R</var> + <var>t</var>) × tan(<var>A</var> / 2) − <var>BA</var>
  </>
);

/* ───────────── theory ───────────── */
function Theory() {
  return (
    <div className="space-y-5">
      <Card className="space-y-4">
        <SubHead n="1">What is Bend Deduction?</SubHead>
        <p className="sm-lead">
          <b>Bend Deduction (BD)</b> is the amount subtracted from the sum of the outside dimensions to determine the developed flat length of a bent sheet
          metal component.
        </p>
        <Formula note="For a single bend with outside dimensions A1 and A2.">
          Flat Length = <var>A</var>
          <sub>1</sub> + <var>A</var>
          <sub>2</sub> − <var>BD</var>
        </Formula>
      </Card>

      <Card className="space-y-4">
        <SubHead n="2">Outside dimensions and the set-back</SubHead>
        <p className="text-[15px] leading-relaxed text-slate-700">
          Drawings usually give the <b>outside dimensions</b> of each flange, measured to the <b>virtual sharp</b> — the point where the two outside surfaces
          would meet if the bend had no radius. The distance from each bend tangent line to the virtual sharp is the <b>outside set-back (OSSB)</b>:
        </p>
        <Formula>
          <var>OSSB</var> = (<var>R</var> + <var>t</var>) × tan(<var>A</var> / 2)
        </Formula>
        <div className="sm-card p-3">
          <DevelopmentSvg {...EX} setback />
        </div>
      </Card>

      <Card className="space-y-4">
        <SubHead n="3">Where the formula comes from</SubHead>
        <div className="grid gap-3 md:grid-cols-3">
          {[
            ['Outside dimensions count', 'A1 + A2 includes one set-back on each leg — 2 × OSSB across the bend.'],
            ['Real material in the bend', 'Only the bend allowance BA, measured along the neutral axis.'],
            ['So the excess is', '2 × OSSB − BA. That excess is the bend deduction.'],
          ].map(([h, b], i) => (
            <div key={h} className="rounded-2xl border border-blue-100 bg-white p-4">
              <div className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-blue-600">Step {i + 1}</div>
              <div className="mt-1 text-[15px] font-extrabold text-slate-900">{h}</div>
              <p className="mt-1 text-[14px] text-slate-600">{b}</p>
            </div>
          ))}
        </div>
        <Formula note="Where BD = bend deduction; R = inside bend radius; t = material thickness; A = bend angle; BA = bend allowance.">{BD_FORMULA}</Formula>
        <Expand title="Special case — a 90° bend">
          For A = 90°, tan(45°) = 1, so BD = 2(R + t) − BA. With R = 2 mm and t = 2 mm: BD = 8 − BA.
        </Expand>
      </Card>

      <Card className="space-y-4">
        <SubHead n="4">Practical calculation</SubHead>
        <Calc
          given={['Inside radius R = 2 mm', 'Thickness t = 2 mm', 'Bend angle A = 90°', 'Bend allowance BA = 4.52 mm']}
          steps={['BD = 2(2 + 2) × tan(90° / 2) − 4.52', 'BD = 8 × tan 45° − 4.52 = 8 − 4.52']}
          answer="Bend Deduction = 3.48 mm"
        />
        <Calc given={['First leg A1 = 50 mm', 'Second leg A2 = 40 mm', 'BD = 3.48 mm']} steps={['Flat Length = 50 + 40 − 3.48']} answer="Flat Length = 86.52 mm" />
      </Card>

      <Card className="space-y-4">
        <SubHead n="5">Bend Allowance vs. Bend Deduction</SubHead>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4">
            <div className="font-mono text-[22px] font-black text-blue-700">BA</div>
            <p className="mt-1 text-[15px] text-slate-700">The curved material length along the neutral axis.</p>
          </div>
          <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4">
            <div className="font-mono text-[22px] font-black text-red-600">BD</div>
            <p className="mt-1 text-[15px] text-slate-700">The amount subtracted from the total outside dimensions to obtain the flat length.</p>
          </div>
        </div>
        <p className="text-[15px] text-slate-700">They are related, but they represent different parts of the development calculation.</p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {['Confirm that the specified leg dimensions are outside dimensions.', 'Verify material thickness and bend radius.', 'Confirm the K-Factor using actual manufacturing process data.', 'Compare the calculated flat pattern with the SolidWorks developed pattern.'].map((w) => (
            <li key={w} className="flex items-start gap-2 text-[14.5px] text-slate-700">
              <CheckCircle2 size={17} className="mt-0.5 flex-none text-emerald-600" />
              {w}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

/* ───────────── 2D ───────────── */
const STAGES_2D: Stage[] = [
  { id: 'part', label: 'Formed part', dur: 2.6, caption: 'An L-bracket with outside dimensions A1 = 50 mm and A2 = 40 mm.' },
  { id: 'setback', label: 'Set-back', dur: 3, caption: 'Each outside dimension runs past the bend to the virtual sharp by OSSB.' },
  { id: 'sum', label: 'A1 + A2', dur: 2.6, caption: 'Adding the outside dimensions gives 90 mm — too long for the blank.' },
  { id: 'strip', label: 'Real blank', dur: 3, caption: 'The real blank is straight + bend allowance + straight.' },
  { id: 'bd', label: 'Deduct BD', dur: 3.4, caption: 'The excess is the bend deduction: 90 − 3.48 = 86.52 mm.' },
];

function BD2D() {
  const s = useStages(STAGES_2D);
  const lines: [string, number][] = [
    [`OSSB = (2 + 2) × tan 45° = ${fmt(D.ossb)} mm`, 1],
    [`A1 + A2 = 50 + 40 = 90.00 mm`, 2],
    [`Blank = ${fmt(D.s1)} + ${fmt(D.BA)} + ${fmt(D.s2)} = ${fmt(D.flat)} mm`, 3],
    [`BD = 2 × ${fmt(D.ossb)} − ${fmt(D.BA)} = ${fmt(D.BD)} mm`, 4],
  ];
  return (
    <div ref={s.ref} className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="sm-card relative p-3">
          {s.caption()}
          <div className="pt-20">
            <DevelopmentSvg {...EX} step={s.index} />
          </div>
        </div>
        <div className="sm-card space-y-2 p-4">
          <div className="text-[13px] font-extrabold uppercase tracking-wider text-slate-500">Calculation, as it builds</div>
          {lines.map(([l, n]) => (
            <div key={l} className={`rounded-xl px-3 py-2.5 font-mono text-[13.5px] transition-all duration-500 ${s.index >= n ? 'bg-slate-900 text-slate-100' : 'bg-slate-100 text-slate-400'}`}>
              {l}
            </div>
          ))}
          <div className={`rounded-xl border p-3 text-[15px] font-extrabold transition-all duration-500 ${s.index >= 4 ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-white text-slate-400'}`}>
            Flat Length = 90 − {fmt(D.BD)} = {fmt(D.flat)} mm
          </div>
        </div>
      </div>
      {s.controls}
    </div>
  );
}

/* ───────────── 3D ───────────── */
const FOLD_STAGES: Stage[] = [
  { id: 'formed', label: 'Formed', dur: 2.4, caption: 'Outside dimensions add up to A1 + A2 = 90 mm.' },
  { id: 'unfold', label: 'Unfold', dur: 3, caption: 'Unfold about the neutral axis — no material is gained or lost.' },
  { id: 'flat', label: 'Flat blank', dur: 2.6, caption: 'The blank measures 86.52 mm: 3.48 mm (BD) shorter.' },
  { id: 'fold', label: 'Fold back', dur: 2.6, caption: 'Bending it again gives the 50 × 40 mm bracket.' },
];

function BD3D() {
  const s = useStages(FOLD_STAGES);
  const angle = s.id === 'formed' ? 90 : s.id === 'unfold' ? 90 * (1 - smooth(s.p)) : s.id === 'flat' ? 0 : 90 * smooth(s.p);
  const spec = useMemo(() => lBracket({ t: 2, R: 2, K: 0.44, W: 40, L1: EX.A1 - 4, L2: EX.A2 - 4 }), []);
  const flatish = angle < 1;
  return (
    <div ref={s.ref} className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <SmViewport camera={[1.6, 3.2, 6.6]} target={[0.2, 0.5, 0]} className="h-[19rem] sm:h-[24rem]" overlay={s.caption(`${Math.round(angle)}°`)}>
          <FoldingPart spec={spec} angle={angle} scale={0.05} position={[-2.2, 0, 0]} />
        </SmViewport>
        <div className="sm-card space-y-3 p-4">
          <div className="text-[13px] font-extrabold uppercase tracking-wider text-slate-500">Live readout</div>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="A1 + A2 (outside)" value="90.00 mm" tone="ink" />
            <Stat label="Blank length" value={`${fmt(D.flat)} mm`} tone="green" />
            <Stat label="Bend allowance" value={`${fmt(D.BA)} mm`} />
            <Stat label="Bend deduction" value={`${fmt(D.BD)} mm`} tone="red" />
          </div>
          <div className={`rounded-2xl border p-4 transition-colors ${flatish ? 'border-emerald-300 bg-emerald-50' : 'border-blue-200 bg-blue-50'}`}>
            <div className="text-[12px] font-extrabold uppercase tracking-wider text-slate-500">{flatish ? 'Flat blank' : 'Formed bracket'}</div>
            <div className="font-mono text-[24px] font-black text-[#0b2545]">{flatish ? `${fmt(D.flat)} mm` : '50 × 40 mm'}</div>
          </div>
          <p className="text-[12.5px] leading-relaxed text-slate-500">L-bracket from the handbook: t = 2 mm, R = 2 mm, K = 0.44, A = 90°. Drag to rotate.</p>
        </div>
      </div>
      {s.controls}
    </div>
  );
}

export default function BendDeductionPage() {
  return (
    <LessonShell
      slug="bd"
      path="/topics/sheet-metal/bend-deduction"
      name="Bend Deduction"
      title={['BEND', 'DEDUCTION']}
      crumb="Chapter 04 · Topic 6"
      sub="The amount subtracted from the sum of the outside dimensions to get the developed flat length."
      heroFormula={BD_FORMULA}
      heroVisual={<DevelopmentSvg {...EX} setback />}
      theory={<Theory />}
      anim2d={<BD2D />}
      anim3d={<BD3D />}
      video={BEND_DEDUCTION_VIDEO}
      calc={<BDLab />}
      subs={{
        theory: 'Outside dimensions, set-back, formula and worked example',
        anim2d: 'From outside dimensions to the real blank, step by step',
        anim3d: 'Unfold the L-bracket and watch the length change',
        video: 'Bend deduction explained on video',
        calc: 'Change legs, angle, radius, thickness and K-Factor',
      }}
      takeaway="BD = 2(R + t)·tan(A/2) − BA; Flat Length = A1 + A2 − BD → 3.48 mm and 86.52 mm for the handbook bracket."
    />
  );
}
