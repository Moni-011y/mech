import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Calc, Formula, Slider, Stat } from './blocks';
import { DevelopmentSvg, develop } from './devDiagrams';
import ProcessAnimation, { FLAT_PATTERN_STAGES, flatPatternState, type Stage } from './ProcessAnimation';
import { U_BRACKET_HALF, countHoles, fmt } from './parts';
import LessonShell, { Card, SubHead } from './lesson/LessonShell';
import { chain, smooth, useStages } from './lesson/anim';

/** Flat Pattern video. Put the file in /public and set its path here, e.g. '/flat_pattern.mp4'. */
const FLAT_PATTERN_VIDEO = '';

const EX = { A1: 50, A2: 40, angle: 90, R: 2, t: 2, K: 0.44 };
const D = develop(EX);

const WHY = ['Prepare CNC cutting profiles.', 'Estimate raw material requirements.', 'Reduce material wastage.', 'Maintain final component dimensions.', 'Prepare production documentation.'];

function Theory() {
  return (
    <div className="space-y-5">
      <Card className="space-y-4">
        <SubHead n="1">What is a Flat Pattern?</SubHead>
        <p className="sm-lead">
          A <b>flat pattern</b> is the developed 2D representation of a sheet metal component before bending. It shows the original material shape and
          dimensions required to manufacture the final 3D component.
        </p>
        <div className="flex flex-wrap gap-2">
          {['Laser cutting', 'CNC punching', 'Other sheet metal processes'].map((x) => (
            <span key={x} className="rounded-full bg-blue-50 px-3 py-1 text-[13.5px] font-bold text-blue-800">
              Used for: {x}
            </span>
          ))}
        </div>
      </Card>

      <Card className="space-y-4">
        <SubHead n="2">Flat length of a single bend</SubHead>
        <Formula note="Where A1 and A2 are the outside flange dimensions and BD is the bend deduction. This expression applies to a simple single bend.">
          Flat Length = <var>A</var>
          <sub>1</sub> + <var>A</var>
          <sub>2</sub> − <var>BD</var>
        </Formula>
        <p className="text-[15px] leading-relaxed text-slate-700">
          It gives the same result as adding the two straight portions and the bend allowance between them — the blank is unfolded about the neutral axis,
          whose length does not change.
        </p>
        <div className="sm-card p-3">
          <DevelopmentSvg {...EX} />
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <Stat label="A1 + A2 − BD" value={`50 + 40 − ${fmt(D.BD)} = ${fmt(D.flat)} mm`} tone="green" />
          <Stat label="Straight + BA + straight" value={`${fmt(D.s1)} + ${fmt(D.BA)} + ${fmt(D.s2)} = ${fmt(D.flat)} mm`} tone="green" />
        </div>
      </Card>

      <Card className="space-y-4">
        <SubHead n="3">Practical example</SubHead>
        <Calc given={['First leg = 50 mm', 'Second leg = 40 mm', 'Bend deduction = 3.48 mm']} steps={['Flat Length = A1 + A2 − BD', '= 50 + 40 − 3.48']} answer="Flat Length = 86.52 mm" />
        <p className="text-[14.5px] text-slate-600">The developed flat length is 86.52 mm, based on the stated outside dimensions and bend deduction.</p>
      </Card>

      <Card className="space-y-4">
        <SubHead n="4">More than one bend</SubHead>
        <p className="text-[15px] leading-relaxed text-slate-700">
          When the same material and K-Factor are used for every bend, each identical bend contributes the same allowance and deduction — for a U-channel with
          two bends:
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          <Formula>Total Bend Allowance = 2 × Individual BA</Formula>
          <Formula>Total Bend Deduction = 2 × Individual BD</Formula>
        </div>
        <p className="text-[14.5px] text-slate-600">Calculate the flat pattern using consistent outside dimensions and the correct bend deduction convention.</p>
      </Card>

      <Card className="space-y-4">
        <SubHead n="5">Why flat pattern development matters</SubHead>
        <ul className="grid gap-2 sm:grid-cols-2">
          {WHY.map((w) => (
            <li key={w} className="flex items-start gap-2 text-[15px] text-slate-700">
              <CheckCircle2 size={18} className="mt-0.5 flex-none text-emerald-600" />
              {w}
            </li>
          ))}
        </ul>
        <div className="sm-why">
          <div className="text-[13px] font-extrabold uppercase tracking-wider text-sky-700">Before release</div>
          <p className="mt-1 text-[15px] text-slate-700">Verify the flat pattern: compare the calculated flat length with the SolidWorks developed pattern before releasing the part for production.</p>
        </div>
      </Card>
    </div>
  );
}

/* ───────────── 2D: unfold about the neutral axis ───────────── */
const STAGES_2D: Stage[] = [
  { id: 'formed', label: 'Formed part', dur: 2.2, caption: 'The L-bracket, drawn along its neutral axis.' },
  { id: 'unfold', label: 'Unfolding', dur: 3.6, caption: 'The bend opens up; the neutral-axis length stays the same.' },
  { id: 'flat', label: 'Flat pattern', dur: 3.4, caption: `Straight ${fmt(D.s1)} + BA ${fmt(D.BA)} + straight ${fmt(D.s2)} = ${fmt(D.flat)} mm` },
  { id: 'fold', label: 'Fold back', dur: 2.4, caption: 'Folding the blank returns the 50 × 40 mm bracket.' },
];

function Unfold2D() {
  const s = useStages(STAGES_2D);
  const angle = s.id === 'formed' ? 90 : s.id === 'unfold' ? 90 * (1 - smooth(s.p)) : s.id === 'flat' ? 0 : 90 * smooth(s.p);
  const { pts, arc } = chain(D.s1, D.s2, angle, D.BA);
  const W = 620;
  const H = 330;
  const sc = 6;
  const ox = 30;
  const oy = H - 70;
  const P = ([x, y]: [number, number]) => `${(ox + sc * x).toFixed(1)},${(oy - sc * y).toFixed(1)}`;
  const flat = angle < 0.5;
  const tick = (x: number) => ox + sc * x;
  return (
    <div ref={s.ref} className="space-y-4">
      <div className="sm-card relative p-3">
        {s.caption(`${Math.round(angle)}°`)}
        <svg viewBox={`0 0 ${W} ${H}`} className="sm-svg mt-20 w-full h-auto">
          <polyline points={pts.map(P).join(' ')} fill="none" stroke="#b9c7d9" strokeWidth={sc * 2} strokeLinejoin="round" />
          <polyline points={pts.map(P).join(' ')} fill="none" stroke="#0b2545" strokeWidth={1.4} strokeDasharray="6 4" />
          <polyline points={arc.map(P).join(' ')} fill="none" stroke="rgba(37,99,235,.75)" strokeWidth={sc * 2} />
          <polyline points={arc.map(P).join(' ')} fill="none" stroke="#d97706" strokeWidth={2.4} />
          <text x={ox} y={oy + 30} fontSize={12} fontWeight={800} fill="#64748b" style={{ fontFamily: 'ui-monospace, monospace' }}>
            Dashed line = neutral axis · blue = bend region (BA)
          </text>
          <g style={{ opacity: flat ? 1 : 0, transition: 'opacity .4s' }}>
            {[
              [0, D.s1, fmt(D.s1)],
              [D.s1, D.s1 + D.BA, `BA ${fmt(D.BA)}`],
              [D.s1 + D.BA, D.flat, fmt(D.s2)],
            ].map(([a, b, l], i) => (
              <g key={i}>
                <line x1={tick(a as number)} y1={oy - 22} x2={tick(b as number)} y2={oy - 22} stroke={i === 1 ? '#1d4ed8' : '#0b2545'} strokeWidth={1.4} />
                <line x1={tick(a as number)} y1={oy - 28} x2={tick(a as number)} y2={oy - 10} stroke="#64748b" />
                <line x1={tick(b as number)} y1={oy - 28} x2={tick(b as number)} y2={oy - 10} stroke="#64748b" />
                <text x={(tick(a as number) + tick(b as number)) / 2} y={oy - 30 - (i === 1 ? 14 : 0)} textAnchor="middle" fontSize={13} fontWeight={800} fill={i === 1 ? '#1d4ed8' : '#0b2545'}>
                  {l}
                </text>
              </g>
            ))}
            <text x={tick(D.flat / 2)} y={oy - 76} textAnchor="middle" fontSize={16} fontWeight={900} fill="#047857">{`Flat length = ${fmt(D.flat)} mm`}</text>
          </g>
        </svg>
      </div>
      {s.controls}
    </div>
  );
}

/* ───────────── calculator: 1 or 2 bends ───────────── */
function FlatCalc() {
  const [mode, setMode] = useState<1 | 2>(1);
  const [a, setA] = useState(50);
  const [b, setB] = useState(40);
  const [t, setT] = useState(2);
  const [R, setR] = useState(2);
  const [K, setK] = useState(0.44);
  const d = develop({ A1: a, A2: b, angle: 90, R, t, K });
  const flat = mode === 1 ? a + b - d.BD : 2 * a + b - 2 * d.BD;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`sm-chip ${mode === 1 ? 'is-on' : ''}`} onClick={() => { setMode(1); setA(50); setB(40); setT(2); setR(2); }}>
          L-bracket · 1 bend
        </button>
        <button type="button" className={`sm-chip ${mode === 2 ? 'is-on' : ''}`} onClick={() => { setMode(2); setA(60); setB(40); setT(1.5); setR(1.5); }}>
          U-channel · 2 bends
        </button>
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="sm-card grid gap-3 p-4 sm:grid-cols-2">
          <Slider label={mode === 1 ? 'Outside leg A1' : 'Leg length (each)'} value={a} min={10} max={120} step={1} digits={0} onChange={setA} />
          <Slider label={mode === 1 ? 'Outside leg A2' : 'Web length'} value={b} min={10} max={120} step={1} digits={0} onChange={setB} />
          <Slider label="Thickness t" value={t} min={0.5} max={5} step={0.5} onChange={setT} />
          <Slider label="Inside radius R" value={R} min={0.5} max={8} step={0.5} onChange={setR} />
          <Slider label="K-Factor" value={K} min={0.3} max={0.5} step={0.01} unit="" digits={2} onChange={setK} />
          <div className="self-end text-[12.5px] text-slate-500">All bends 90°, outside dimensions.</div>
        </div>
        <div className="sm-card space-y-3 p-4">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="BA per bend" value={`${fmt(d.BA)} mm`} />
            <Stat label="BD per bend" value={`${fmt(d.BD)} mm`} tone="red" />
            <Stat label="Bends" value={`${mode}`} tone="ink" />
            <Stat label="Flat length" value={`${fmt(flat)} mm`} tone="green" />
          </div>
          <div className="rounded-xl bg-slate-900 px-4 py-3 font-mono text-[13.5px] leading-relaxed text-slate-200">
            {mode === 1 ? (
              <>
                Flat = {a} + {b} − {fmt(d.BD)} = <b className="text-cyan-300">{fmt(flat)} mm</b>
              </>
            ) : (
              <>
                Flat = {a} + {b} + {a} − 2 × {fmt(d.BD, 3)} = <b className="text-cyan-300">{fmt(flat)} mm</b>
              </>
            )}
          </div>
          {mode === 2 && <p className="text-[12.5px] text-slate-500">For the U-channel exercise, the K-Factor must come from your instructor or process data.</p>}
        </div>
      </div>
    </div>
  );
}

export default function FlatPatternPage() {
  return (
    <LessonShell
      slug="fp"
      path="/topics/sheet-metal/flat-pattern"
      name="Flat Pattern"
      title={['FLAT', 'PATTERN']}
      crumb="Chapter 05 · Topic 8"
      sub="The developed 2D shape of a part before bending — developed length calculations."
      heroFormula={
        <>
          Flat Length = <var>A</var>
          <sub>1</sub> + <var>A</var>
          <sub>2</sub> − <var>BD</var>
        </>
      }
      heroVisual={<DevelopmentSvg {...EX} />}
      theory={<Theory />}
      anim2d={<Unfold2D />}
      anim3d={
        <div className="space-y-2">
          <p className="text-[14.5px] leading-relaxed text-slate-600">
            A U-bracket (t = 2 mm, R = 2 mm, K = 0.44) is cut flat, bent, then unfolded again into its flat pattern with bend lines.
          </p>
          <ProcessAnimation half={U_BRACKET_HALF} stages={FLAT_PATTERN_STAGES} state={flatPatternState(countHoles(U_BRACKET_HALF))} scale={0.032} camera={[2.8, 3, 4.4]} title="Flat pattern" />
        </div>
      }
      video={FLAT_PATTERN_VIDEO}
      calc={<FlatCalc />}
      subs={{
        theory: 'Definition, flat length formula, multiple bends and checks',
        anim2d: 'Unfold the bracket about its neutral axis',
        anim3d: 'Blank → bent part → flat pattern with bend lines',
        video: 'Flat pattern explained on video',
        calc: 'Flat length for an L-bracket or a U-channel',
      }}
      takeaway="Flat Length = A1 + A2 − BD (= straights + BA). For the 50 × 40 mm bracket: 86.52 mm."
    />
  );
}
