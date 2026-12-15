import { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, RefreshCw, Trophy, XCircle } from 'lucide-react';
import { Formula, Slider, Stat } from './blocks';
import { SpecTable, UChannel3D } from './Chapter6';
import type { Stage } from './ProcessAnimation';
import { fmt } from './parts';
import { bendAllowance, DEG } from './sheetGeometry';
import LessonShell, { Card, SubHead } from './lesson/LessonShell';
import { smooth, useStages } from './lesson/anim';
import { HANDBOOK, PARTS, ProfileSvg, solve } from './lesson/examples';

/** Exercises video. Put the file in /public and set its path here, e.g. '/sheet_metal_exercises.mp4'. */
const EXERCISES_VIDEO = '';

type Level = 'Basic' | 'Intermediate' | 'Applied';

interface Problem {
  title: string;
  level: Level;
  q: string;
  given: string[];
  unit: string;
  answer: number;
  /** accepted absolute error */
  tol?: number;
  steps: string[];
  note?: string;
}

const ba90 = bendAllowance(90, 2, 0.44, 2);
const bd90 = 2 * (2 + 2) - ba90;
const uBA = bendAllowance(90, 1.5, 0.44, 1.5);
const uBD = 2 * (1.5 + 1.5) - uBA;
const ba120 = bendAllowance(120, 2, 0.44, 2);
const ossb120 = (2 + 2) * Math.tan(60 * DEG);
const bd120 = 2 * ossb120 - ba120;

const PROBLEMS: Problem[] = [
  {
    title: 'Neutral axis position',
    level: 'Basic',
    q: 'How far from the inside surface is the neutral axis?',
    given: ['Material thickness t = 2 mm', 'K-Factor = 0.44'],
    unit: 'mm',
    answer: 0.88,
    steps: ['Neutral axis distance = K × t', '= 0.44 × 2', '= 0.88 mm'],
  },
  {
    title: 'Outside bend radius',
    level: 'Basic',
    q: 'Find the outside bend radius.',
    given: ['Inside radius R = 3 mm', 'Thickness t = 2 mm'],
    unit: 'mm',
    answer: 5,
    steps: ['Ro = R + t', '= 3 + 2', '= 5 mm'],
  },
  {
    title: 'Bend allowance',
    level: 'Basic',
    q: 'Calculate the bend allowance.',
    given: ['Bend angle A = 90°', 'Inside radius R = 2 mm', 'Thickness t = 2 mm', 'K-Factor = 0.44'],
    unit: 'mm',
    answer: Number(fmt(ba90)),
    steps: ['BA = (π / 180) × A × (R + K × t)', 'BA = (π / 180) × 90 × (2 + 0.44 × 2)', 'BA = 1.5708 × 2.88', `BA = ${fmt(ba90)} mm`],
  },
  {
    title: 'Bend deduction',
    level: 'Basic',
    q: 'Calculate the bend deduction for the same bend.',
    given: ['A = 90°, R = 2 mm, t = 2 mm', `BA = ${fmt(ba90)} mm`],
    unit: 'mm',
    answer: Number(fmt(bd90)),
    steps: ['BD = 2(R + t) × tan(A / 2) − BA', `BD = 2(2 + 2) × tan 45° − ${fmt(ba90)}`, `BD = 8 − ${fmt(ba90)}`, `BD = ${fmt(bd90)} mm`],
  },
  {
    title: 'L-bracket flat length',
    level: 'Intermediate',
    q: 'Find the developed flat length of the L-bracket.',
    given: ['First leg A1 = 50 mm (outside)', 'Second leg A2 = 40 mm (outside)', `BD = ${fmt(bd90)} mm`],
    unit: 'mm',
    answer: Number(fmt(50 + 40 - bd90)),
    steps: ['Flat Length = A1 + A2 − BD', `= 50 + 40 − ${fmt(bd90)}`, `= ${fmt(50 + 40 - bd90)} mm`],
  },
  {
    title: 'Spot the error',
    level: 'Intermediate',
    q: 'A drawing shows the L-bracket blank above as 84.34 mm. How much too short would that blank be?',
    given: ['Correct flat length = 86.52 mm', 'Value on the drawing = 84.34 mm'],
    unit: 'mm',
    answer: 2.18,
    steps: ['Difference = 86.52 − 84.34', '= 2.18 mm', 'The 84.34 mm value came from using BD = 5.66 mm instead of 3.48 mm.'],
    note: 'The handbook corrects this: the right values are BD = 3.48 mm and flat length = 86.52 mm.',
  },
  {
    title: 'Bend at 120°',
    level: 'Intermediate',
    q: 'Find the flat length when the same bracket is bent to 120°.',
    given: ['A1 = 50 mm, A2 = 40 mm (outside)', 'A = 120°, R = 2 mm, t = 2 mm, K = 0.44'],
    unit: 'mm',
    answer: Number(fmt(90 - bd120)),
    tol: 0.03,
    steps: [
      `BA = (π / 180) × 120 × 2.88 = ${fmt(ba120)} mm`,
      `2(R + t) × tan(A / 2) = 8 × tan 60° = ${fmt(2 * ossb120)} mm`,
      `BD = ${fmt(2 * ossb120)} − ${fmt(ba120)} = ${fmt(bd120)} mm`,
      `Flat Length = 50 + 40 − ${fmt(bd120)} = ${fmt(90 - bd120)} mm`,
    ],
  },
  {
    title: 'U-channel',
    level: 'Applied',
    q: 'Find the flat length of the U-channel (taking K = 0.44 for this exercise).',
    given: ['Legs 60 mm, web 40 mm (outside)', 't = 1.5 mm, R = 1.5 mm', '2 bends at 90°', 'K = 0.44'],
    unit: 'mm',
    answer: Number(fmt(160 - 2 * uBD)),
    tol: 0.03,
    steps: [
      `BA = (π / 180) × 90 × (1.5 + 0.44 × 1.5) = ${fmt(uBA)} mm`,
      `BD = 2(1.5 + 1.5) × tan 45° − ${fmt(uBA)} = ${fmt(uBD)} mm`,
      `Total BD = 2 × ${fmt(uBD, 3)} = ${fmt(2 * uBD)} mm`,
      `Flat Length = 60 + 40 + 60 − ${fmt(2 * uBD)} = ${fmt(160 - 2 * uBD)} mm`,
    ],
    note: 'In the handbook exercise the K-Factor comes from your instructor or process data — use their value if it differs.',
  },
  {
    title: 'Z-bracket',
    level: 'Applied',
    q: 'Find the flat length of the Z-bracket.',
    given: ['Flanges 30 mm, height 40 mm (outside)', 't = 2 mm, R = 2 mm, K = 0.44', '2 bends at 90° (opposite directions)'],
    unit: 'mm',
    answer: Number(fmt(100 - 2 * bd90)),
    steps: [`BD per bend = 8 − ${fmt(ba90, 3)} = ${fmt(bd90, 3)} mm (≈ ${fmt(bd90)} mm)`, `Total BD = 2 × ${fmt(bd90, 3)} = ${fmt(2 * bd90)} mm`, `Flat Length = 30 + 40 + 30 − ${fmt(2 * bd90)} = ${fmt(100 - 2 * bd90)} mm`],
  },
  {
    title: 'Process check',
    level: 'Applied',
    q: 'What is the R/t ratio, and which reference process range does it fall in?',
    given: ['Inside radius R = 1 mm', 'Thickness t = 2 mm'],
    unit: '× t',
    answer: 0.5,
    steps: ['R / t = 1 / 2 = 0.5', 'Air bending reference range: 0.5–1.0 t → it falls in the air bending range (at its lower limit).', 'Confirm with the material grade, grain direction, tooling and manufacturer data.'],
  },
];

const LEVEL_TONE: Record<Level, string> = {
  Basic: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Intermediate: 'bg-blue-50 text-blue-700 border-blue-200',
  Applied: 'bg-amber-50 text-amber-800 border-amber-200',
};

function ProblemCard({ p, n }: { p: Problem; n: number }) {
  const [val, setVal] = useState('');
  const [result, setResult] = useState<null | boolean>(null);
  const [show, setShow] = useState(false);
  const check = () => {
    const x = parseFloat(val.replace(',', '.'));
    setResult(Number.isFinite(x) && Math.abs(x - p.answer) <= (p.tol ?? 0.02));
  };
  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#0b2545] font-mono text-[13px] font-black text-white">{n}</span>
        <span className="text-[17px] font-black text-[#0b2545]">{p.title}</span>
        <span className={`rounded-full border px-2 py-0.5 text-[11.5px] font-extrabold uppercase tracking-wide ${LEVEL_TONE[p.level]}`}>{p.level}</span>
      </div>
      <p className="text-[15.5px] font-semibold text-slate-800">{p.q}</p>
      <ul className="flex flex-wrap gap-1.5">
        {p.given.map((g) => (
          <li key={g} className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[13px] text-slate-700">
            {g}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center overflow-hidden rounded-xl border border-slate-300 bg-white focus-within:border-blue-500">
          <input
            value={val}
            onChange={(e) => {
              setVal(e.target.value);
              setResult(null);
            }}
            onKeyDown={(e) => e.key === 'Enter' && check()}
            inputMode="decimal"
            placeholder="Your answer"
            aria-label={`Answer to problem ${n}`}
            className="w-32 px-3 py-2 font-mono text-[15px] outline-none"
          />
          <span className="border-l border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-[13px] text-slate-500">{p.unit}</span>
        </div>
        <button type="button" className="sm-btn sm-btn-primary" onClick={check}>
          Check
        </button>
        <button type="button" className="sm-btn" onClick={() => setShow(!show)}>
          {show ? <EyeOff size={16} /> : <Eye size={16} />} {show ? 'Hide solution' : 'Show solution'}
        </button>
        {result === true && (
          <span className="flex items-center gap-1.5 text-[14px] font-extrabold text-emerald-700">
            <CheckCircle2 size={18} /> Correct
          </span>
        )}
        {result === false && (
          <span className="flex items-center gap-1.5 text-[14px] font-extrabold text-red-600">
            <XCircle size={18} /> Not quite — try again or open the solution
          </span>
        )}
      </div>
      {show && (
        <div className="sm-fade space-y-1.5 rounded-2xl bg-slate-900 p-4">
          {p.steps.map((st, i) => (
            <div key={i} className="font-mono text-[13.5px] leading-relaxed text-slate-200">
              <span className="mr-2 text-cyan-400">{i + 1}.</span>
              {st}
            </div>
          ))}
          <div className="mt-2 border-t border-slate-700 pt-2 font-mono text-[15px] font-extrabold text-cyan-300">
            Answer: {p.answer} {p.unit}
          </div>
          {p.note && <div className="text-[12.5px] text-slate-400">{p.note}</div>}
        </div>
      )}
    </Card>
  );
}

function Theory() {
  return (
    <div className="space-y-5">
      <Card className="space-y-4">
        <SubHead n="1">How to solve a sheet metal problem</SubHead>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {[
            ['Read the drawing', 'Confirm the dimensions are outside dimensions; note t, R, A.'],
            ['Get the K-Factor', 'Use actual process data or your instructor’s value.'],
            ['Bend allowance', 'BA = (π/180) × A × (R + K·t)'],
            ['Bend deduction', 'BD = 2(R + t)·tan(A/2) − BA'],
            ['Flat length & verify', 'Σ outside dims − n × BD; compare with SolidWorks.'],
          ].map(([h, b], i) => (
            <div key={h} className="rounded-2xl border border-blue-100 bg-white p-3">
              <div className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-blue-600">Step {i + 1}</div>
              <div className="mt-0.5 text-[14.5px] font-extrabold text-slate-900">{h}</div>
              <p className="mt-1 text-[13px] text-slate-600">{b}</p>
            </div>
          ))}
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <Formula>
            <var>BA</var> = (<var>π</var>/180) × <var>A</var> × (<var>R</var> + <var>K</var>
            <var>t</var>)
          </Formula>
          <Formula>
            <var>BD</var> = 2(<var>R</var> + <var>t</var>)·tan(<var>A</var>/2) − <var>BA</var>
          </Formula>
          <Formula>Flat = Σ dims − n × BD</Formula>
        </div>
      </Card>
      <div className="flex items-center gap-2 px-1 text-[14px] font-bold text-slate-600">
        <Trophy size={17} className="text-amber-500" /> 10 problems with answers — type your answer, press <b>Check</b>, then open the solution.
      </div>
      {PROBLEMS.map((p, i) => (
        <ProblemCard key={p.title} p={p} n={i + 1} />
      ))}
    </div>
  );
}

/* ───────────── 2D: worked solution, Z-bracket ───────────── */
const Z = PARTS.find((p) => p.key === 'Z')!;
const ZS = solve(Z.dims, HANDBOOK);
const STAGES_2D: Stage[] = [
  { id: 'read', label: 'Read the drawing', dur: 2.8, caption: 'Z-bracket: flanges 30 mm, height 40 mm (outside), t = 2, R = 2, K = 0.44.' },
  { id: 'ba', label: 'Bend allowance', dur: 2.8, caption: `BA = (π/180) × 90 × (2 + 0.88) = ${fmt(ZS.BA)} mm per bend.` },
  { id: 'bd', label: 'Bend deduction', dur: 2.8, caption: `BD = 2(2 + 2) × tan 45° − ${fmt(ZS.BA, 3)} = ${fmt(ZS.BD, 3)} mm per bend.` },
  { id: 'unfold', label: 'Unfold', dur: 3, caption: 'Unfold about the neutral axis — its length does not change.' },
  { id: 'answer', label: 'Answer', dur: 3.2, caption: `Flat = 30 + 40 + 30 − 2 × ${fmt(ZS.BD, 3)} = ${fmt(ZS.flat)} mm` },
];

function Solution2D() {
  const s = useStages(STAGES_2D);
  const angle = s.id === 'unfold' ? 90 * (1 - smooth(s.p)) : s.id === 'answer' ? 0 : 90;
  const lines: [string, number][] = [
    ['Σ outside dims = 30 + 40 + 30 = 100.00 mm', 0],
    [`BA = ${fmt(ZS.BA)} mm per bend`, 1],
    [`BD = ${fmt(ZS.BD, 3)} mm per bend → total ${fmt(2 * ZS.BD)} mm`, 2],
    [`Flat = 100 − ${fmt(2 * ZS.BD)} = ${fmt(ZS.flat)} mm`, 4],
  ];
  return (
    <div ref={s.ref} className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="sm-card relative p-3">
          {s.caption('Problem 9')}
          <div className="pt-20">
            <ProfileSvg part={Z} angle={angle} height={250} />
          </div>
        </div>
        <div className="sm-card space-y-2 p-4">
          <div className="text-[13px] font-extrabold uppercase tracking-wider text-slate-500">Worked solution</div>
          {lines.map(([l, n]) => (
            <div key={l} className={`rounded-xl px-3 py-2.5 font-mono text-[13.5px] transition-all duration-500 ${s.index >= n ? 'bg-slate-900 text-slate-100' : 'bg-slate-100 text-slate-400'}`}>
              {l}
            </div>
          ))}
        </div>
      </div>
      {s.controls}
    </div>
  );
}

/* ───────────── 3D: handbook U-channel exercise ───────────── */
function UChannelExercise() {
  const [K, setK] = useState(0.44);
  const [reveal, setReveal] = useState(false);
  const ba = bendAllowance(90, 1.5, K, 1.5);
  const bd = 6 - ba;
  return (
    <div className="space-y-4">
      <p className="text-[14.5px] leading-relaxed text-slate-600">The handbook's U-channel exercise in 3D. Set the K-Factor your instructor gives you, work out the flat length, then reveal the answer.</p>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <UChannel3D K={K} reveal={reveal} />
        <div className="space-y-3">
          <SpecTable
            head={['Parameter', 'Required dimension']}
            rows={[
              ['Leg length', '60 mm'],
              ['Web length', '40 mm'],
              ['Material thickness', '1.5 mm'],
              ['Inside bend radius', '1.5 mm'],
              ['Number of bends', '2'],
              ['Bend angle', '90°'],
            ]}
          />
          <Slider label="K-Factor (instructor / process data)" value={K} min={0.3} max={0.5} step={0.01} unit="" digits={2} onChange={setK} />
          <button type="button" className="sm-btn sm-btn-primary" onClick={() => setReveal(!reveal)}>
            {reveal ? <EyeOff size={16} /> : <Eye size={16} />} {reveal ? 'Hide answer' : 'Reveal answer'}
          </button>
          {reveal && (
            <div className="sm-fade grid grid-cols-2 gap-2">
              <Stat label="BA per bend" value={`${fmt(ba)} mm`} />
              <Stat label="BD per bend" value={`${fmt(bd)} mm`} tone="red" />
              <Stat label="Total BD" value={`${fmt(2 * bd)} mm`} tone="ink" />
              <Stat label="Flat length" value={`${fmt(160 - 2 * bd)} mm`} tone="green" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ───────────── practice generator ───────────── */
interface Gen {
  kind: 'L' | 'U';
  dims: number[];
  t: number;
  R: number;
  K: number;
}
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
function generate(): Gen {
  const t = pick([1, 1.5, 2, 3]);
  const R = pick([1, 1.5, 2]) * t;
  const K = 0.44;
  const kind = pick(['L', 'U'] as const);
  const r5 = (lo: number, hi: number) => 5 * Math.round((lo + Math.random() * (hi - lo)) / 5);
  const dims = kind === 'L' ? [r5(30, 120), r5(25, 100)] : [r5(25, 80), r5(30, 120), 0];
  if (kind === 'U') dims[2] = dims[0];
  return { kind, dims, t, R, K };
}

function Practice() {
  const [g, setG] = useState<Gen>(() => ({ kind: 'L', dims: [60, 45], t: 1.5, R: 1.5, K: 0.44 }));
  const [val, setVal] = useState('');
  const [state, setState] = useState<null | boolean>(null);
  const [score, setScore] = useState({ ok: 0, tries: 0 });
  const [show, setShow] = useState(false);
  const d = solve(g.dims, g);
  const part = PARTS.find((p) => p.key === g.kind)!;
  const check = () => {
    const x = parseFloat(val.replace(',', '.'));
    const ok = Number.isFinite(x) && Math.abs(x - d.flat) <= 0.05;
    setState(ok);
    setScore((s) => ({ ok: s.ok + (ok ? 1 : 0), tries: s.tries + 1 }));
  };
  const next = () => {
    setG(generate());
    setVal('');
    setState(null);
    setShow(false);
  };
  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="sm-card space-y-3 p-4">
          <div className="flex items-center justify-between">
            <div className="text-[15px] font-extrabold text-slate-900">New problem · {part.name}</div>
            <div className="rounded-full bg-amber-50 px-2.5 py-1 font-mono text-[12.5px] font-extrabold text-amber-800">
              Score {score.ok}/{score.tries}
            </div>
          </div>
          <div className="sm-card p-2">
            <ProfileSvg part={part} angle={90} m={g} dims={g.dims} height={170} labels={false} />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[...g.dims.map((v, i) => `${part.dimNames[i]} ${v} mm`), `t ${g.t} mm`, `R ${g.R} mm`, `K ${g.K}`, `${d.n} × 90°`].map((x, i) => (
              <span key={i} className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[13px] text-slate-700">
                {x}
              </span>
            ))}
          </div>
          <p className="text-[13.5px] text-slate-600">All dimensions are outside dimensions. Find the developed flat length (to 2 decimals).</p>
        </div>
        <div className="sm-card space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center overflow-hidden rounded-xl border border-slate-300 bg-white focus-within:border-blue-500">
              <input
                value={val}
                onChange={(e) => {
                  setVal(e.target.value);
                  setState(null);
                }}
                onKeyDown={(e) => e.key === 'Enter' && check()}
                inputMode="decimal"
                placeholder="Flat length"
                aria-label="Flat length answer"
                className="w-36 px-3 py-2 font-mono text-[15px] outline-none"
              />
              <span className="border-l border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-[13px] text-slate-500">mm</span>
            </div>
            <button type="button" className="sm-btn sm-btn-primary" onClick={check}>
              Check
            </button>
            <button type="button" className="sm-btn" onClick={() => setShow(!show)}>
              <Eye size={16} /> Solution
            </button>
            <button type="button" className="sm-btn" onClick={next}>
              <RefreshCw size={16} /> New problem
            </button>
          </div>
          {state === true && (
            <div className="flex items-center gap-1.5 text-[15px] font-extrabold text-emerald-700">
              <CheckCircle2 size={18} /> Correct!
            </div>
          )}
          {state === false && (
            <div className="flex items-center gap-1.5 text-[15px] font-extrabold text-red-600">
              <XCircle size={18} /> Not quite — check BA and BD.
            </div>
          )}
          {show && (
            <div className="sm-fade space-y-1 rounded-2xl bg-slate-900 p-4 font-mono text-[13.5px] leading-relaxed text-slate-200">
              <div>
                BA = (π/180) × 90 × ({g.R} + {g.K} × {g.t}) = {fmt(d.BA)} mm
              </div>
              <div>
                BD = 2({g.R} + {g.t}) × tan 45° − {fmt(d.BA)} = {fmt(d.BD)} mm
              </div>
              <div>
                Flat = {g.dims.join(' + ')} − {d.n} × {fmt(d.BD, 3)} = <b className="text-cyan-300">{fmt(d.flat)} mm</b>
              </div>
            </div>
          )}
          <p className="text-[12.5px] text-slate-500">Problems use K = 0.44 and radii of 1–2 × t. Answers within ±0.05 mm are accepted.</p>
        </div>
      </div>
    </div>
  );
}

export default function ExercisesPage() {
  return (
    <LessonShell
      slug="ex"
      path="/topics/sheet-metal/exercises"
      name="Exercises"
      title={['ENGINEERING', 'EXERCISES']}
      crumb="Chapter 10 · Problems with answers"
      sub="Engineering problems with answers — check your answer, then follow the worked solution."
      heroFormula={<>Flat = Σ outside dims − n × BD</>}
      heroVisual={<ProfileSvg part={Z} angle={90} height={260} />}
      theory={<Theory />}
      anim2d={<Solution2D />}
      anim3d={<UChannelExercise />}
      video={EXERCISES_VIDEO}
      calc={<Practice />}
      calcTitle="Practice"
      subs={{
        theory: 'The solving method and 10 problems with answers',
        anim2d: 'A worked solution, step by step (Z-bracket)',
        anim3d: 'The handbook U-channel exercise in 3D',
        video: 'Worked exercises on video',
        calc: 'Unlimited random problems with instant checking',
      }}
      takeaway="Read outside dimensions → BA → BD → Σ dims − n × BD → verify against the SolidWorks flat pattern."
    />
  );
}
