import { useState } from 'react';
import { CheckCircle2, FileText, Layers, MousePointer2, Settings2 } from 'lucide-react';
import { Reveal, Slider, Stat } from './blocks';
import { Checklist, WORKFLOW, WorkflowDemo } from './Chapter6';
import { fmt } from './parts';
import { bendAllowance } from './sheetGeometry';
import type { Stage } from './ProcessAnimation';
import LessonShell, { Card, SubHead } from './lesson/LessonShell';
import { chain, smooth, useStages } from './lesson/anim';

/** SolidWorks video. Put the file in /public and set its path here, e.g. '/solidworks_sheet_metal.mp4'. */
const SOLIDWORKS_VIDEO = '';

const PARAMS = [
  { name: 'Material thickness', sym: 't', note: 'Sheet thickness of the part.' },
  { name: 'Bend radius', sym: 'R', note: 'Default inside bend radius.' },
  { name: 'Bend allowance or K-Factor', sym: 'K', note: 'Defines the neutral-axis position used to develop the flat pattern.' },
  { name: 'Flange direction', sym: '↕', note: 'Which side of the sketch the material is added.' },
];

const FEATURES: [string, string][] = [
  ['Sketched Bend', 'Bends the part along a sketched line.'],
  ['Miter Flange', 'Adds a series of flanges along connected edges from a sketched profile.'],
  ['Hem', 'Folds an edge back onto itself.'],
  ['Jog', 'Adds two bends from one sketched line to offset part of a flange.'],
  ['Closed Corner', 'Extends flange faces to close the gap at a corner.'],
  ['Corner Relief', 'Adds relief cuts where bends meet at a corner.'],
  ['Unfold and Fold', 'Temporarily flattens bends so features can be added across them, then refolds.'],
  ['Forming Tools', 'Stamps formed features such as louvers, lances and embosses.'],
  ['Sheet Metal Properties', 'Thickness, bend radius, bend allowance / K-Factor and relief settings.'],
  ['Flat Pattern Export', 'Exports the developed flat pattern (for example as DXF / DWG) for cutting.'],
];

function Theory() {
  return (
    <div className="space-y-5">
      <Card className="space-y-4">
        <SubHead n="1">Why SolidWorks Sheet Metal?</SubHead>
        <p className="sm-lead">
          SolidWorks provides specialised tools to create, modify and flatten sheet metal components. It provides a practical environment to convert
          engineering concepts into <b>manufacturing-ready components</b>.
        </p>
        <div className="sm-why">
          <div className="text-[13px] font-extrabold uppercase tracking-wider text-sky-700">Learning approach</div>
          <p className="mt-1 text-[15px] text-slate-700">
            Understand the engineering concept first, perform the calculation, build the 3D model, generate the flat pattern and verify the result before
            releasing a design for manufacturing.
          </p>
        </div>
      </Card>

      <Card className="space-y-4">
        <SubHead n="2">Parameters defined at the base flange</SubHead>
        <div className="grid gap-3 sm:grid-cols-2">
          {PARAMS.map((p) => (
            <div key={p.name} className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-white p-4">
              <span className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 font-mono text-[16px] font-black text-white">{p.sym}</span>
              <div>
                <div className="text-[15px] font-extrabold text-slate-900">{p.name}</div>
                <p className="text-[13.5px] text-slate-600">{p.note}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="text-[14.5px] text-slate-600">These are the same quantities used in the hand calculations — BA, BD and flat length depend on t, R and K.</p>
      </Card>

      <Card className="space-y-4">
        <SubHead n="3">The four-step beginner workflow</SubHead>
        <div className="grid gap-3 md:grid-cols-2">
          {WORKFLOW.map((w, i) => (
            <Reveal key={w.id} delay={i * 0.05}>
              <div className="h-full rounded-2xl border border-blue-100 bg-gradient-to-br from-white to-blue-50/60 p-4">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-600 font-mono text-[13px] font-black text-white">{i + 1}</span>
                  <span className="text-[16px] font-extrabold text-slate-900">{w.label}</span>
                </div>
                <p className="mt-2 text-[14px] leading-relaxed text-slate-700">{w.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </Card>

      <Card className="space-y-4">
        <SubHead n="4">Additional SolidWorks features to learn</SubHead>
        <div className="grid gap-2 sm:grid-cols-2">
          {FEATURES.map(([n, d], i) => (
            <Reveal key={n} delay={i * 0.03}>
              <div className="flex h-full items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                <MousePointer2 size={16} className="mt-0.5 flex-none text-blue-600" />
                <div>
                  <div className="text-[14.5px] font-extrabold text-slate-900">{n}</div>
                  <div className="text-[13px] text-slate-600">{d}</div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </Card>

      <Card className="space-y-4">
        <SubHead n="5">Before releasing the design</SubHead>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
            <div className="flex items-center gap-2 text-[13px] font-extrabold uppercase tracking-wider text-emerald-700">
              <CheckCircle2 size={15} /> Verify
            </div>
            <ul className="mt-2 space-y-1.5 text-[14px] text-slate-700">
              {['Leg dimensions are outside dimensions.', 'Material thickness and bend radius.', 'K-Factor from actual process data.', 'Bend direction and relief requirements.', 'Calculated flat pattern vs. SolidWorks developed pattern.'].map((x) => (
                <li key={x}>• {x}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4">
            <div className="flex items-center gap-2 text-[13px] font-extrabold uppercase tracking-wider text-blue-700">
              <FileText size={15} /> Drawing must include
            </div>
            <ul className="mt-2 space-y-1.5 text-[14px] text-slate-700">
              {['Overall dimensions', 'Material specification and sheet thickness', 'Bend angles and bend radius', 'Hole dimensions', 'Applicable surface finish and tolerances'].map((x) => (
                <li key={x}>• {x}</li>
              ))}
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
}

/* ───────────── 2D: the workflow on the part's profile ───────────── */
const B = 35; // half base (inner flat)
const C = 38; // flange (inner flat)
const T = 2;
const BA = bendAllowance(90, 2, 0.44, T);

const STAGES_2D: Stage[] = [
  { id: 'sketch', label: '2D sketch', dur: 2.2, caption: 'Sketch the base profile.' },
  { id: 'base', label: 'Base Flange', dur: 2.4, caption: 'Thickness t = 2 mm, R = 2 mm and K = 0.44 are set here.' },
  { id: 'edge', label: 'Edge Flange', dur: 3, caption: 'Both edges are extended into 90° walls.' },
  { id: 'feat', label: 'Add Features', dur: 2.6, caption: 'Features such as mounting holes are added to the part.' },
  { id: 'flat', label: 'Flatten', dur: 3.6, caption: 'SolidWorks develops the flat pattern about the neutral axis.' },
];

function Workflow2D() {
  const s = useStages(STAGES_2D);
  const W = 640;
  const H = 300;
  const sc = 3.6;
  const cx = W / 2;
  const oy = H - 60;
  const grow = s.id === 'sketch' ? smooth(s.p) : 1;
  const c = s.id === 'sketch' || s.id === 'base' ? 0.001 : s.id === 'edge' ? Math.max(0.001, C * smooth(s.p)) : C;
  const angle = s.id === 'flat' ? 90 * (1 - smooth(Math.min(1, s.p * 1.5))) : 90;
  const right = s.id === 'sketch' ? { pts: [[0, 0], [B * grow, 0]] as [number, number][] } : chain(B, c, angle, BA);
  const side = right.pts;
  const all: [number, number][] = [...side.slice().reverse().map(([x, y]) => [-x, y] as [number, number]), ...side.slice(1)];
  const P = ([x, y]: [number, number]) => `${(cx + sc * x).toFixed(1)},${(oy - sc * y).toFixed(1)}`;
  const thick = s.id === 'sketch' ? 0 : s.id === 'base' ? sc * T * smooth(s.p) : sc * T;
  const showHoles = s.index >= 3;
  const flat = s.id === 'flat' && s.p > 0.7;
  // feature marks: positions measured along the base (x) and along each wall
  const holeAlong = [B * 0.45];
  const total = 2 * (B + BA + C);
  return (
    <div ref={s.ref} className="space-y-4">
      <div className="sm-card relative p-3">
        {s.caption()}
        <svg viewBox={`0 0 ${W} ${H}`} className="sm-svg mt-20 w-full h-auto">
          {thick > 0 && <polyline points={all.map(P).join(' ')} fill="none" stroke="#b9c7d9" strokeWidth={thick} strokeLinejoin="round" />}
          <polyline points={all.map(P).join(' ')} fill="none" stroke={s.id === 'sketch' ? '#2563eb' : '#0b2545'} strokeWidth={s.id === 'sketch' ? 2.4 : 1.2} strokeDasharray={s.id === 'sketch' ? undefined : '6 4'} />
          {showHoles &&
            [-1, 1].flatMap((m) =>
              holeAlong.map((x) => <circle key={`${m}${x}`} cx={cx + sc * m * x} cy={oy} r={sc * 1.6} fill="#fff" stroke="#dc2626" strokeWidth={1.6} style={{ opacity: s.id === 'feat' ? smooth(s.p * 2) : 1 }} />),
            )}
          {flat && (
            <g className="sm-fade">
              {[-1, 1].map((m) => [B, B + BA].map((x) => <line key={`${m}${x}`} x1={cx + sc * m * x} y1={oy - 16} x2={cx + sc * m * x} y2={oy + 16} stroke="#2563eb" strokeDasharray="3 2" />))}
              <line x1={cx - (sc * total) / 2} y1={oy + 28} x2={cx + (sc * total) / 2} y2={oy + 28} stroke="#059669" strokeWidth={1.6} />
              <text x={cx} y={oy + 46} textAnchor="middle" fontSize={14} fontWeight={900} fill="#047857">{`Developed length = ${fmt(total)} mm (dashed blue = bend lines)`}</text>
            </g>
          )}
          {s.index >= 1 && !flat && (
            <text x={cx} y={oy + 34} textAnchor="middle" fontSize={12} fontWeight={800} fill="#64748b" style={{ fontFamily: 'ui-monospace, monospace' }}>
              t = 2 mm · R = 2 mm · K = 0.44
            </text>
          )}
        </svg>
      </div>
      {s.controls}
    </div>
  );
}

/* ───────────── practice: sheet metal properties + tasks ───────────── */
function Practice() {
  const [t, setT] = useState(1.5);
  const [R, setR] = useState(1.5);
  const [K, setK] = useState(0.44);
  return (
    <div className="space-y-5">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="sm-card space-y-3 p-4">
          <div className="flex items-center gap-2 text-[15px] font-extrabold text-slate-900">
            <Settings2 size={17} className="text-blue-600" /> Sheet Metal properties
          </div>
          <Slider label="Material thickness t" value={t} min={0.5} max={6} step={0.5} onChange={setT} />
          <Slider label="Bend radius R" value={R} min={0.5} max={10} step={0.5} onChange={setR} />
          <Slider label="K-Factor" value={K} min={0.3} max={0.5} step={0.01} unit="" digits={2} onChange={setK} />
          <p className="text-[12.5px] text-slate-500">Defaults are the U-channel exercise values (t = 1.5 mm, R = 1.5 mm). The K-Factor comes from your instructor or process data.</p>
        </div>
        <div className="sm-card space-y-3 p-4">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="BA per 90° bend" value={`${fmt(bendAllowance(90, R, K, t))} mm`} />
            <Stat label="BD per 90° bend" value={`${fmt(2 * (R + t) - bendAllowance(90, R, K, t))} mm`} tone="red" />
            <Stat label="Outside radius" value={`${fmt(R + t, 1)} mm`} tone="ink" />
            <Stat label="R / t" value={`${fmt(R / t)} t`} tone="amber" />
          </div>
          <div className="rounded-xl bg-slate-900 px-4 py-3 font-mono text-[13px] leading-relaxed text-slate-200">
            U-channel flat = 60 + 40 + 60 − 2 × BD = <b className="text-cyan-300">{fmt(160 - 2 * (2 * (R + t) - bendAllowance(90, R, K, t)))} mm</b>
          </div>
          <p className="text-[12.5px] text-slate-500">Compare this with the flat pattern SolidWorks develops for your model.</p>
        </div>
      </div>
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-[15px] font-extrabold text-slate-900">
          <Layers size={17} className="text-blue-600" /> U-channel modelling tasks — tick as you go
        </div>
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
      </div>
    </div>
  );
}

export default function SolidWorksPage() {
  return (
    <LessonShell
      slug="sw"
      path="/topics/sheet-metal/solidworks"
      name="SolidWorks Sheet Metal"
      title={['SOLIDWORKS', 'SHEET METAL']}
      crumb="Chapter 06 · Topic 10"
      sub="Sheet metal features and settings — from a 2D sketch to a manufacturing-ready flat pattern."
      heroVisual={<WorkflowDemo />}
      theory={<Theory />}
      anim2d={<Workflow2D />}
      anim3d={
        <div className="space-y-2">
          <p className="text-[14.5px] leading-relaxed text-slate-600">The same four steps on a 3D U-bracket. Click any step to jump to it.</p>
          <WorkflowDemo />
        </div>
      }
      video={SOLIDWORKS_VIDEO}
      calc={<Practice />}
      calcTitle="Practice"
      subs={{
        theory: 'Parameters, the four-step workflow and the features to learn',
        anim2d: 'Sketch → Base Flange → Edge Flange → Features → Flatten',
        anim3d: 'The workflow on a 3D part',
        video: 'SolidWorks sheet metal on video',
        calc: 'Sheet metal properties and the U-channel modelling tasks',
      }}
      takeaway="Base Flange → Edge Flange → Add Features → Flatten — then verify the developed pattern against your calculation."
    />
  );
}
