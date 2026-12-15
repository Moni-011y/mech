import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, Circle, Eye, EyeOff, Pause, Play, RotateCcw } from 'lucide-react';
import { Calc, Formula, Reveal, Slider, Stat, Topic } from './blocks';
import SmViewport, { useNearViewport } from './SmViewport';
import { BracketScene } from './scenes';
import { MirroredPart, stageAt, useLoopClock, type Stage } from './ProcessAnimation';
import { U_BRACKET_HALF, fmt } from './parts';
import { develop } from './devDiagrams';
import type { SheetSpec } from './sheetGeometry';

/* Handbook §9 — Worked example (L bracket), §10 — SolidWorks workflow, §11 — U-channel exercise */

const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

export function SpecTable({ rows, head = ['Parameter', 'Value'] }: { rows: [string, string][]; head?: [string, string] }) {
  return (
    <div className="sm-calc">
      <div className="grid grid-cols-2 bg-[#0b2545] px-4 py-2 text-[12px] font-extrabold uppercase tracking-wider text-white">
        <span>{head[0]}</span>
        <span>{head[1]}</span>
      </div>
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-2 border-t border-slate-100 px-4 py-2 text-[14.5px] text-slate-800">
          <span>{k}</span>
          <b className="font-mono text-blue-700">{v}</b>
        </div>
      ))}
    </div>
  );
}

export function Checklist({ items, numbered = false }: { items: string[]; numbered?: boolean }) {
  const [done, setDone] = useState<number[]>([]);
  const pct = Math.round((done.length / items.length) * 100);
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300" style={{ width: `${pct}%` }} />
        </div>
        <span className="font-mono text-[12px] font-extrabold text-slate-500">
          {done.length}/{items.length}
        </span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {items.map((it, i) => {
          const on = done.includes(i);
          return (
            <button
              key={it}
              type="button"
              onClick={() => setDone(on ? done.filter((x) => x !== i) : [...done, i])}
              className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left text-[14px] font-semibold transition ${on ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : 'border-slate-200 bg-white text-slate-800 hover:border-blue-300'}`}
            >
              {on ? <CheckCircle2 size={18} className="mt-0.5 flex-none text-emerald-600" /> : <Circle size={18} className="mt-0.5 flex-none text-slate-300" />}
              <span>
                {numbered && <b className="mr-1 font-mono text-blue-600">{i + 1}.</b>}
                {it}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ───────── §9 L-bracket ───────── */
const L_STEPS = [
  {
    title: 'Step 1 – Calculate Bend Allowance',
    given: ['A = 90°', 'R = 2 mm', 't = 2 mm', 'K = 0.44'],
    steps: ['BA = (π / 180) × 90 × (2 + 0.44 × 2)'],
    answer: 'BA = 4.52 mm',
  },
  {
    title: 'Step 2 – Calculate Bend Deduction',
    given: ['R = 2 mm', 't = 2 mm', 'A = 90°', 'BA = 4.52 mm'],
    steps: ['BD = 2(2 + 2) × tan 45° − 4.52'],
    answer: 'BD = 3.48 mm',
  },
  {
    title: 'Step 3 – Calculate Flat Length',
    given: ['First leg = 50 mm', 'Second leg = 40 mm', 'BD = 3.48 mm'],
    steps: ['Flat Length = 50 + 40 − 3.48'],
    answer: 'Flat Length = 86.52 mm',
  },
];

function LBracketWalkthrough() {
  const [step, setStep] = useState(0);
  const s = L_STEPS[step];
  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <SmViewport camera={[0.9, 1.9, 6.8]} target={[0.6, 0.85, 0]} className="h-[18rem] sm:h-[22rem]">
          <BracketScene A1={50} A2={40} t={2} R={2} />
        </SmViewport>
        <SpecTable
          head={['9.1 · Design requirement', 'Value']}
          rows={[
            ['First leg', '50 mm'],
            ['Second leg', '40 mm'],
            ['Bend angle', '90°'],
            ['Inside bend radius', '2 mm'],
            ['Material thickness', '2 mm'],
            ['K-Factor', '0.44'],
          ]}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {L_STEPS.map((x, i) => (
          <button key={x.title} type="button" onClick={() => setStep(i)} className={`sm-step ${i === step ? 'is-on' : i < step ? 'is-done' : ''}`}>
            <span className="sm-step-n">{i + 1}</span>
            {x.title.split('– ')[1]}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.25 }} className="space-y-2">
          <div className="text-[16px] font-extrabold text-slate-900">9.{step + 2} · {s.title}</div>
          <Calc given={s.given} steps={s.steps} answer={s.answer} />
        </motion.div>
      </AnimatePresence>
      <div className="flex gap-2">
        <button type="button" className="sm-btn" disabled={step === 0} onClick={() => setStep(step - 1)}>
          <ArrowLeft size={15} /> Previous step
        </button>
        <button type="button" className="sm-btn sm-btn-primary" disabled={step === L_STEPS.length - 1} onClick={() => setStep(step + 1)}>
          Next step <ArrowRight size={15} />
        </button>
      </div>
      {step === L_STEPS.length - 1 && (
        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 p-4 text-[15px] text-emerald-900 sm-fade">
          <b>Calculated result:</b> Using the displayed formula and the stated inputs, the flat length is <b>86.52 mm</b>.
        </div>
      )}
    </div>
  );
}

/* ───────── §10 workflow ───────── */
export const WORKFLOW: (Stage & { body: string })[] = [
  { id: 'base', label: 'Base Flange / Tab', dur: 2.6, caption: 'Initial sheet metal body from a 2D sketch.', body: 'Create the initial sheet metal body from a 2D sketch. Define material thickness, bend radius, bend allowance or K-Factor, and flange direction.' },
  { id: 'edge', label: 'Edge Flange', dur: 3, caption: 'Extend an existing edge into a new wall.', body: 'Extend an existing edge to create additional walls or flanges. Control flange length, angle, position and bend radius.' },
  { id: 'feat', label: 'Add Features', dur: 3, caption: 'Holes, slots, cut-outs and reliefs.', body: 'Add holes, slots, cut-outs, mounting features, reliefs and other details required by the component.' },
  { id: 'flat', label: 'Flatten', dur: 4.4, caption: 'Developed flat pattern for production.', body: 'Convert the formed 3D sheet metal component into its developed flat pattern for cutting, drawings, material estimation and production.' },
];

export function WorkflowDemo() {
  const total = WORKFLOW.reduce((s, x) => s + x.dur, 0);
  const near = useNearViewport<HTMLDivElement>('100px');
  const clock = useLoopClock(total, true, near.near);
  const { index, p } = stageAt(WORKFLOW, clock.time);
  const id = WORKFLOW[index].id;
  const e = smooth(p);
  const flangeLen = id === 'base' ? 0.01 : id === 'edge' ? Math.max(0.01, Math.round(38 * e * 2) / 2) : 38;
  const angle = id === 'base' ? 0.01 : id === 'flat' ? 90 * (1 - smooth(Math.min(1, p * 1.6))) : 90;
  const holes = id === 'feat' ? Math.floor(e * 6.999) : id === 'flat' ? 6 : 0;
  const half = useMemo<SheetSpec>(() => {
    const segs = U_BRACKET_HALF.segments.map((s, i) => (i === 2 && s.type === 'flat' ? { ...s, length: flangeLen } : s));
    return { ...U_BRACKET_HALF, segments: segs };
  }, [flangeLen]);
  const starts = WORKFLOW.map((_, i) => WORKFLOW.slice(0, i).reduce((a, x) => a + x.dur, 0));
  return (
    <div ref={near.ref} className="grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <div className="space-y-2">
        <SmViewport
          camera={[2.8, 3, 4.4]}
          className="h-[18rem] sm:h-[22rem]"
          overlay={
            <div className="pointer-events-none absolute left-3 top-3 rounded-xl border border-blue-100 bg-white/90 px-3 py-2 shadow-sm">
              <div className="font-mono text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-blue-600">SolidWorks · Step {index + 1}/4</div>
              <div className="text-[15px] font-extrabold text-slate-900">{WORKFLOW[index].label}</div>
              <div className="text-[12.5px] text-slate-600">{WORKFLOW[index].caption}</div>
            </div>
          }
        >
          <MirroredPart half={half} angle={angle} holes={holes} scale={0.032} bendLines={id === 'flat' && p > 0.65} />
        </SmViewport>
        <div className="flex items-center gap-2">
          <button type="button" className="sm-btn sm-btn-primary" onClick={() => clock.setPlaying(!clock.playing)}>
            {clock.playing ? <Pause size={15} /> : <Play size={15} />} {clock.playing ? 'Pause' : 'Play'}
          </button>
          <button type="button" className="sm-btn" onClick={() => { clock.seek(0); clock.setPlaying(true); }}>
            <RotateCcw size={15} /> Replay
          </button>
          <div className="ml-2 h-1.5 flex-1 overflow-hidden rounded-full bg-blue-100">
            <div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-500" style={{ width: `${(clock.time / total) * 100}%` }} />
          </div>
        </div>
      </div>
      <div className="space-y-2">
        {WORKFLOW.map((w, i) => (
          <button
            key={w.id}
            type="button"
            onClick={() => clock.seek(starts[i] + 0.01)}
            className={`w-full rounded-2xl border p-3.5 text-left transition-all duration-300 ${i === index ? 'border-blue-500 bg-gradient-to-r from-blue-50 to-cyan-50 shadow-[0_10px_30px_-18px_rgba(37,99,235,.8)]' : i < index ? 'border-emerald-200 bg-white' : 'border-slate-200 bg-white hover:border-blue-300'}`}
          >
            <div className="flex items-center gap-2.5">
              <span className={`grid h-8 w-8 flex-none place-items-center rounded-lg font-mono text-[13px] font-black ${i === index ? 'bg-blue-600 text-white' : i < index ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
                {i < index ? '✓' : i + 1}
              </span>
              <span className="text-[15.5px] font-extrabold text-slate-900">
                Step {i + 1} – {w.label}
              </span>
            </div>
            <p className="mt-1.5 pl-[42px] text-[13.5px] leading-relaxed text-slate-600">{w.body}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

export const MORE_FEATURES = ['Sketched Bend', 'Miter Flange', 'Hem', 'Jog', 'Closed Corner', 'Corner Relief', 'Unfold and Fold', 'Forming Tools', 'Sheet Metal Properties', 'Flat Pattern Export'];

/* ───────── §11 U-channel ───────── */
const U_T = 1.5;
const U_R = 1.5;
const U_LEG = 60;
const U_WEB = 40;

function uChannelHalf(K: number): SheetSpec {
  const sb = U_R + U_T; // straight portions measured from the outside dimensions
  return {
    t: U_T,
    R: U_R,
    K,
    W: 50,
    segments: [
      { type: 'flat', length: U_WEB / 2 - sb, holes: [{ kind: 'circle', x: 9, z: 14, r: 2.6 }, { kind: 'circle', x: 9, z: -14, r: 2.6 }] },
      { type: 'bend', angle: 90, dir: 1 },
      { type: 'flat', length: U_LEG - sb, holes: [{ kind: 'circle', x: 42, z: 0, r: 3.2 }] },
    ],
  };
}

export function UChannel3D({ K, reveal }: { K: number; reveal: boolean }) {
  const near = useNearViewport<HTMLDivElement>('100px');
  const clock = useLoopClock(8, true, near.near);
  const t = clock.time;
  const angle = t < 1.2 ? 0 : t < 3.6 ? 90 * smooth((t - 1.2) / 2.4) : t < 5.6 ? 90 : t < 7.4 ? 90 * (1 - smooth((t - 5.6) / 1.8)) : 0;
  const half = useMemo(() => uChannelHalf(K), [K]);
  return (
    <div ref={near.ref}>
      <SmViewport
        camera={[3, 3.2, 4.6]}
        className="h-[18rem] sm:h-[22rem]"
        overlay={
          <div className="pointer-events-none absolute left-3 top-3 rounded-full border border-blue-100 bg-white/90 px-3 py-1.5 text-[12.5px] font-extrabold text-slate-800 shadow-sm">
            U-channel · {angle < 1 ? 'flat pattern' : angle > 89 ? 'formed' : 'bending…'} · {Math.round(angle)}°
          </div>
        }
      >
        <MirroredPart half={half} angle={angle} holes={6} scale={0.028} bendLines={reveal && angle < 1} y={0.1} />
      </SmViewport>
    </div>
  );
}

function UChannelCalc() {
  const [K, setK] = useState(0.44);
  const [show, setShow] = useState(false);
  const d = develop({ A1: U_LEG, A2: U_WEB / 2, angle: 90, R: U_R, t: U_T, K });
  const totalBA = 2 * d.BA;
  const totalBD = 2 * d.BD;
  const flat = U_LEG + U_WEB + U_LEG - totalBD;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <UChannel3D K={K} reveal={show} />
        <SpecTable
          head={['11.2 · Parameter', 'Required dimension']}
          rows={[
            ['Leg length', '60 mm'],
            ['Web length', '40 mm'],
            ['Material thickness', '1.5 mm'],
            ['Inside bend radius', '1.5 mm'],
            ['Number of bends', '2'],
            ['Bend angle', '90°'],
          ]}
        />
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <Formula>Total Bend Allowance = 2 × Individual Bend Allowance</Formula>
        <Formula>Total Bend Deduction = 2 × Individual Bend Deduction</Formula>
      </div>
      <div className="sm-card space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-[15px] font-extrabold text-slate-900">Self-check calculator</div>
          <button type="button" className={`sm-btn ${show ? '' : 'sm-btn-primary'}`} onClick={() => setShow(!show)}>
            {show ? <EyeOff size={15} /> : <Eye size={15} />} {show ? 'Hide answers' : 'Check my answers'}
          </button>
        </div>
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[13.5px] text-amber-900">
          <AlertTriangle size={16} className="mt-0.5 flex-none text-amber-600" />
          The K-Factor must be specified by the instructor or obtained from relevant manufacturing process data. Set it below; the leg and web lengths are
          treated as outside dimensions.
        </div>
        <Slider label="K-Factor (instructor / process data)" value={K} min={0.3} max={0.5} step={0.01} unit="" digits={2} onChange={setK} />
        {show && (
          <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5 sm-fade">
            <Stat label="BA per bend" value={`${fmt(d.BA)} mm`} />
            <Stat label="BD per bend" value={`${fmt(d.BD)} mm`} tone="red" />
            <Stat label="Total BA" value={`${fmt(totalBA)} mm`} />
            <Stat label="Total BD" value={`${fmt(totalBD)} mm`} tone="red" />
            <Stat label="Flat length" value={`${fmt(flat)} mm`} tone="green" />
          </div>
        )}
        {show && (
          <div className="rounded-xl bg-slate-900 px-4 py-3 font-mono text-[13.5px] leading-relaxed text-slate-200 sm-fade">
            BA = (π/180) × 90 × (1.5 + {K.toFixed(2)} × 1.5) = {fmt(d.BA)} mm
            <br />
            BD = 2(1.5 + 1.5) × tan 45° − {fmt(d.BA)} = {fmt(d.BD)} mm
            <br />
            Flat length = 60 + 40 + 60 − 2 × {fmt(d.BD)} = <b className="text-cyan-300">{fmt(flat)} mm</b>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Chapter6() {
  return (
    <>
      <Topic
        id="sm-9"
        num="9"
        title="Worked Engineering Example – L Bracket"
        intro="Apply bend allowance, bend deduction and flat length to one real bracket, step by step."
        visual={<LBracketWalkthrough />}
        exampleLabel="9.5 · Engineering verification — tick each check"
        example={
          <div className="space-y-3">
            <Checklist
              items={[
                'Confirm that the specified leg dimensions are outside dimensions.',
                'Verify material thickness and bend radius.',
                'Confirm the K-Factor using actual manufacturing process data.',
                'Check bend direction and relief requirements.',
                'Compare the calculated flat pattern with the SolidWorks developed pattern.',
              ]}
            />
            <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-[14px] leading-relaxed text-slate-700">
              <AlertTriangle size={18} className="mt-0.5 flex-none text-blue-600" />
              <div>
                <b className="text-blue-800">Correction to the source graphic:</b> The reference image shows a bend deduction of 5.66 mm and a flat length of
                84.34 mm. Those figures do not agree with its displayed formula and input values. Applying the displayed formula gives a bend deduction of{' '}
                <b>3.48 mm</b> and a flat length of <b>86.52 mm</b>. Verify the calculation and the dimension convention before manufacturing.
              </div>
            </div>
          </div>
        }
        takeaway="BA 4.52 mm → BD 3.48 mm → Flat Length 86.52 mm. Always verify dimension convention and K-Factor before release."
      />

      <Topic
        id="sm-10"
        titleLink="/topics/sheet-metal/solidworks"
        num="10"
        title="SolidWorks Sheet Metal Design Workflow"
        intro="SolidWorks provides specialised tools to create, modify and flatten sheet metal components. A typical beginner workflow has four steps — click a step to jump to it."
        visual={<WorkflowDemo />}
        more={{
          title: '10.1 · Additional SolidWorks features to learn',
          body: (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {MORE_FEATURES.map((f, i) => (
                <Reveal key={f} delay={i * 0.03}>
                  <div className="h-full rounded-xl border border-blue-100 bg-white px-3 py-2.5 text-center text-[13.5px] font-extrabold text-slate-800 shadow-sm">{f}</div>
                </Reveal>
              ))}
            </div>
          ),
        }}
        takeaway="Base Flange → Edge Flange → Add Features → Flatten: model the formed part, then let SolidWorks develop the flat pattern."
      />

      <Topic
        id="sm-11"
        num="11"
        title="Practical Engineering Exercise – U-Channel Design"
        intro={
          <>
            <b>Design objective:</b> create a U-shaped sheet metal channel using SolidWorks Sheet Metal tools. This exercise helps students understand multiple
            bends, flange dimensions, bend allowance and flat pattern development.
          </>
        }
        explain={
          <p>
            Students must determine the bend allowance for each bend, bend deduction for each bend, total bend allowance, total bend deduction and developed flat
            pattern length. Assume the same material and K-Factor are used for both bends, and calculate the flat pattern using consistent outside dimensions and
            the correct bend deduction convention.
          </p>
        }
        visual={<UChannelCalc />}
        exampleLabel="11.4 · SolidWorks modelling tasks"
        example={
          <Checklist
            numbered
            items={[
              'Create the base flange.',
              'Define material thickness.',
              'Set the inside bend radius.',
              'Create the two edge flanges.',
              'Add the required mounting holes.',
              'Generate the flat pattern.',
              'Verify the overall dimensions.',
              'Prepare the final engineering drawing.',
            ]}
          />
        }
        takeaway="Expected outcome: understand the relationship between 3D sheet metal modelling, bending calculations and 2D manufacturing development."
      />
    </>
  );
}
