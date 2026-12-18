import { useState } from 'react';
import { CheckCircle2, Pause, Play, RotateCcw } from 'lucide-react';
import { Calc, Formula, Slider, Stat } from './blocks';
import SmViewport, { useNearViewport } from './SmViewport';
import { BendRegionsScene } from './scenes';
import { BendSectionSvg } from './diagrams';
import ProcessAnimation, { FLAT_PATTERN_STAGES, flatPatternState, stageAt, useLoopClock, type Stage } from './ProcessAnimation';
import { U_BRACKET_HALF, countHoles, fmt } from './parts';
import { DEG, bendAllowance } from './sheetGeometry';
import { BALab } from './Chapter4';
import LessonShell, { Card, SubHead } from './lesson/LessonShell';

/**
 * Bend Allowance video. Put the file in /public and set its path here,
 * e.g. '/bend_allowance.mp4'. While empty, the page shows a placeholder.
 */
const BEND_ALLOWANCE_VIDEO = '/bend_allowance.mp4';

/* the handbook bend used throughout this page */
const R = 2;
const T = 2;
const K = 0.44;

const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/* ───────────────────────── Theory ───────────────────────── */

const VARS = [
  ['BA', 'Bend allowance', 'mm'],
  ['A', 'Bend angle', 'degrees'],
  ['R', 'Inside bend radius', 'mm'],
  ['K', 'K-Factor', '—'],
  ['t', 'Material thickness', 'mm'],
];

const WHY = [
  'Calculate accurate flat patterns.',
  'Reduce manufacturing errors and material wastage.',
  'Maintain finished component dimensions.',
  'Prepare cutting layouts and production drawings.',
  'Improve fabrication consistency.',
];

function Theory() {
  return (
    <div className="space-y-5">
      <Card className="space-y-4">
        <SubHead n="1">What is Bend Allowance?</SubHead>
        <p className="sm-lead">
          <b>Bend Allowance (BA)</b> is the length of material along the <b>neutral axis</b> required to form a bend. It accounts for the developed length of
          the curved region, so that the flat blank can be cut to the right size before bending.
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            ['Inner surface', 'Becomes shorter — it is compressed.', 'border-blue-200 bg-blue-50 text-blue-800'],
            ['Neutral axis', 'No change in length — this is the BA.', 'border-amber-200 bg-amber-50 text-amber-800'],
            ['Outer surface', 'Becomes longer — it is stretched.', 'border-red-200 bg-red-50 text-red-800'],
          ].map(([h, b, c]) => (
            <div key={h} className={`rounded-2xl border p-4 ${c}`}>
              <div className="text-[13px] font-extrabold uppercase tracking-wider">{h}</div>
              <p className="mt-1 text-[14.5px] text-slate-700">{b}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card className="space-y-4">
        <SubHead n="2">Where is the neutral axis?</SubHead>
        <div className="grid items-center gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div className="sm-card p-3">
            <BendSectionSvg R={R} t={T} K={K} show={{ neutral: true, kt: true, radii: true, thickness: true }} flange={8} height={300} />
          </div>
          <div className="space-y-3 text-[15px] leading-relaxed text-slate-700">
            <p>
              The neutral axis lies at a distance <b>K × t</b> from the inside surface, where <b>K</b> is the K-Factor. Its radius in the bend is therefore
              the inside radius plus that distance:
            </p>
            <Formula>
              <var>R</var>
              <sub>n</sub> = <var>R</var> + <var>K</var>
              <var>t</var>
            </Formula>
            <p>
              For the handbook bend (R = 2 mm, t = 2 mm, K = 0.44): R<sub>n</sub> = 2 + 0.44 × 2 = <b>2.88 mm</b>.
            </p>
          </div>
        </div>
      </Card>

      <Card className="space-y-4">
        <SubHead n="3">The formula</SubHead>
        <p className="text-[15px] leading-relaxed text-slate-700">
          BA is the arc length of the neutral axis. An arc length is the angle in radians multiplied by the radius. The bend angle A is in degrees, so it is
          converted with π / 180:
        </p>
        <div className="grid gap-2 sm:grid-cols-3">
          {[
            ['Arc length', 'angle (rad) × radius'],
            ['Angle in radians', '(π / 180) × A'],
            ['Neutral radius', 'R + K·t'],
          ].map(([h, v], i) => (
            <div key={h} className="rounded-xl border border-blue-100 bg-white px-3 py-2.5 text-center">
              <div className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-blue-600">Step {i + 1}</div>
              <div className="text-[14px] font-extrabold text-slate-900">{h}</div>
              <div className="font-mono text-[13.5px] text-slate-600">{v}</div>
            </div>
          ))}
        </div>
        <Formula>
          <var>BA</var> = (<var>π</var> / 180) × <var>A</var> × (<var>R</var> + <var>K</var>
          <var>t</var>)
        </Formula>
        <div className="sm-calc">
          <div className="grid grid-cols-[70px_minmax(0,1fr)_90px] bg-[#0b2545] px-4 py-2 text-[12px] font-extrabold uppercase tracking-wider text-white">
            <span>Symbol</span>
            <span>Meaning</span>
            <span>Unit</span>
          </div>
          {VARS.map(([s, m, u]) => (
            <div key={s} className="grid grid-cols-[70px_minmax(0,1fr)_90px] border-t border-slate-100 px-4 py-2 text-[14.5px] text-slate-800">
              <b className="font-mono text-blue-700">{s}</b>
              <span>{m}</span>
              <span className="text-slate-500">{u}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card className="space-y-4">
        <SubHead n="4">Practical calculation</SubHead>
        <Calc
          given={['Bend angle A = 90°', 'Inside radius R = 2 mm', 'Thickness t = 2 mm', 'K-Factor K = 0.44']}
          steps={['BA = (π / 180) × 90 × (2 + 0.44 × 2)', 'BA = 1.5708 × 2.88']}
          answer="BA ≈ 4.52 mm along the neutral axis"
        />
      </Card>

      <Card className="space-y-4">
        <SubHead n="5">Why bend allowance is necessary</SubHead>
        <ul className="grid gap-2 sm:grid-cols-2">
          {WHY.map((w) => (
            <li key={w} className="flex items-start gap-2 text-[15px] text-slate-700">
              <CheckCircle2 size={18} className="mt-0.5 flex-none text-emerald-600" />
              {w}
            </li>
          ))}
        </ul>
        <div className="sm-why">
          <div className="text-[13px] font-extrabold uppercase tracking-wider text-sky-700">BA vs. Bend Deduction</div>
          <p className="mt-1 text-[15px] leading-relaxed text-slate-700">
            Bend allowance is the curved material length along the neutral axis. Bend deduction is the amount subtracted from the total outside dimensions to
            obtain the flat length: BD = 2(R + t) × tan(A / 2) − BA.
          </p>
        </div>
      </Card>
    </div>
  );
}

/* ───────────────────────── 2D animation ───────────────────────── */

const STAGES_2D: Stage[] = [
  { id: 'flat', label: 'Flat sheet', dur: 1.6, caption: 'Before bending, the inner, neutral and outer layers are all the same length.' },
  { id: 'bend', label: 'Bending', dur: 3.6, caption: 'As the angle grows, the inner surface compresses and the outer surface stretches.' },
  { id: 'neutral', label: 'Neutral axis', dur: 2.4, caption: 'The neutral axis, K·t from the inside surface, keeps its length.' },
  { id: 'unroll', label: 'Unroll the arc', dur: 2.8, caption: 'Straighten the neutral arc: its length is the bend allowance.' },
  { id: 'result', label: 'BA = 4.52 mm', dur: 2.6, caption: '(π/180) × 90 × (2 + 0.44 × 2) = 4.52 mm' },
];

function BendAllowance2D() {
  const total = STAGES_2D.reduce((s, x) => s + x.dur, 0);
  const near = useNearViewport<HTMLDivElement>('100px');
  const clock = useLoopClock(total, true, near.near);
  const { index, p } = stageAt(STAGES_2D, clock.time);
  const id = STAGES_2D[index].id;
  const angle = id === 'flat' ? 1 : id === 'bend' ? 1 + 89 * smooth(p) : 90;
  const unroll = id === 'unroll' ? smooth(p) : id === 'result' ? 1 : 0;
  const th = angle * DEG;
  const inner = th * R;
  const neutral = th * (R + K * T);
  const outer = th * (R + T);
  const max = (Math.PI / 2) * (R + T);
  const starts = STAGES_2D.map((_, i) => STAGES_2D.slice(0, i).reduce((a, x) => a + x.dur, 0));
  const showNeutral = index >= 2;

  // unrolled neutral arc: straight bar drawn below the section
  const W = 460;
  const barX = 60;
  const barW = 340;
  const baFinal = bendAllowance(90, R, K, T);
  const s = barW / max;

  return (
    <div ref={near.ref} className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="sm-card relative p-3">
          <div className="pointer-events-none absolute left-3 top-3 z-10 max-w-[80%] rounded-xl border border-blue-100 bg-white/95 px-3 py-2 shadow-sm">
            <div className="font-mono text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-blue-600">
              Step {index + 1}/{STAGES_2D.length} · {Math.round(angle)}°
            </div>
            <div className="text-[15px] font-extrabold text-slate-900">{STAGES_2D[index].label}</div>
            <div className="text-[12.5px] leading-snug text-slate-600">{STAGES_2D[index].caption}</div>
          </div>
          <div className="pt-16">
            <BendSectionSvg R={R} t={T} K={K} angle={angle} show={{ neutral: showNeutral, regions: index >= 1 ? 'both' : 'none', kt: index === 2 }} flange={7} height={280} />
          </div>
          <svg viewBox={`0 0 ${W} 74`} className="w-full h-auto">
            <text x={barX} y={14} fontSize={11} fontWeight={800} fill="#64748b" style={{ fontFamily: 'ui-monospace, monospace' }}>
              NEUTRAL ARC, STRAIGHTENED
            </text>
            <rect x={barX} y={24} width={barW} height={16} rx={4} fill="#f1f5f9" />
            <rect x={barX} y={24} width={s * baFinal * unroll} height={16} rx={4} fill="url(#ba-grad)" />
            <defs>
              <linearGradient id="ba-grad" x1="0" x2="1">
                <stop offset="0" stopColor="#f59e0b" />
                <stop offset="1" stopColor="#d97706" />
              </linearGradient>
            </defs>
            {unroll > 0 && (
              <text x={barX + s * baFinal * unroll + 8} y={36} fontSize={13} fontWeight={800} fill="#b45309" style={{ fontFamily: 'ui-monospace, monospace' }}>
                {`BA = ${fmt(baFinal * unroll)} mm`}
              </text>
            )}
          </svg>
        </div>

        <div className="sm-card space-y-4 p-4">
          <div className="text-[13px] font-extrabold uppercase tracking-wider text-slate-500">Arc length at the current angle</div>
          {(
            [
              ['Outer surface · R + t', outer, 'bg-red-500'],
              ['Neutral axis · R + K·t', neutral, 'bg-amber-500'],
              ['Inner surface · R', inner, 'bg-blue-600'],
            ] as const
          ).map(([label, v, c]) => (
            <div key={label}>
              <div className="flex justify-between text-[13.5px] font-bold text-slate-700">
                <span>{label}</span>
                <span className="font-mono">{fmt(v)} mm</span>
              </div>
              <div className="mt-1 h-3 overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full rounded-full ${c}`} style={{ width: `${(v / max) * 100}%` }} />
              </div>
            </div>
          ))}
          <div className="rounded-xl bg-slate-900 px-4 py-3 font-mono text-[13.5px] leading-relaxed text-slate-200">
            BA = (π/180) × {Math.round(angle)} × (2 + 0.44 × 2)
            <br />= {fmt((Math.PI / 180) * Math.round(angle), 4)} × 2.88 = <b className="text-amber-300">{fmt(bendAllowance(Math.round(angle), R, K, T))} mm</b>
          </div>
          <p className="text-[12.5px] leading-relaxed text-slate-500">R = 2 mm, t = 2 mm, K = 0.44 — the handbook example.</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="sm-btn sm-btn-primary" onClick={() => clock.setPlaying(!clock.playing)}>
          {clock.playing ? <Pause size={16} /> : <Play size={16} />} {clock.playing ? 'Pause' : 'Play'}
        </button>
        <button type="button" className="sm-btn" onClick={() => { clock.seek(0); clock.setPlaying(true); }}>
          <RotateCcw size={16} /> Replay
        </button>
        <div className="flex flex-wrap gap-1.5">
          {STAGES_2D.map((st, i) => (
            <button key={st.id} type="button" onClick={() => clock.seek(starts[i] + 0.01)} className={`sm-step ${i === index ? 'is-on' : i < index ? 'is-done' : ''}`}>
              <span className="sm-step-n">{i + 1}</span>
              {st.label}
            </button>
          ))}
        </div>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-blue-100">
        <div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-500" style={{ width: `${(clock.time / total) * 100}%` }} />
      </div>
    </div>
  );
}

/* ───────────────────────── 3D animation ───────────────────────── */

function BendAllowance3D() {
  const near = useNearViewport<HTMLDivElement>('100px');
  const clock = useLoopClock(8, true, near.near);
  const [manual, setManual] = useState(90);
  const t = clock.time;
  const auto = t < 1 ? 0.5 : t < 4.2 ? 0.5 + 89.5 * smooth((t - 1) / 3.2) : t < 6.6 ? 90 : 90 * (1 - smooth((t - 6.6) / 1.4));
  const angle = clock.playing ? Math.max(auto, 0.5) : Math.max(manual, 0.5);
  return (
    <div ref={near.ref} className="space-y-5">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <SmViewport
          camera={[0.9, -0.2, 6.4]}
          target={[0.3, -0.55, 0]}
          className="h-[19rem] sm:h-[24rem]"
          overlay={
            <div className="pointer-events-none absolute left-3 top-3 rounded-full border border-blue-100 bg-white/90 px-3 py-1.5 text-[12.5px] font-extrabold text-slate-800 shadow-sm">
              Bend angle · {Math.round(angle)}°
            </div>
          }
        >
          <BendRegionsScene angle={angle} paint={{ regions: 'both', neutral: true }} />
        </SmViewport>
        <div className="sm-card space-y-4 p-4">
          <div className="text-[13px] font-extrabold uppercase tracking-wider text-slate-500">Live readout</div>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Bend angle A" value={`${Math.round(angle)}°`} tone="ink" />
            <Stat label="Neutral radius" value={`${fmt(R + K * T)} mm`} tone="amber" />
            <Stat label="Inner arc" value={`${fmt(angle * DEG * R)} mm`} />
            <Stat label="Outer arc" value={`${fmt(angle * DEG * (R + T))} mm`} tone="red" />
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3">
            <div className="text-[12px] font-extrabold uppercase tracking-wider text-amber-700">Bend allowance</div>
            <div className="font-mono text-[26px] font-black text-amber-700">{fmt(bendAllowance(angle, R, K, T))} mm</div>
          </div>
          <button type="button" className="sm-btn sm-btn-primary" onClick={() => { if (clock.playing) setManual(Math.round(auto)); clock.setPlaying(!clock.playing); }}>
            {clock.playing ? <Pause size={15} /> : <Play size={15} />} {clock.playing ? 'Pause & control angle' : 'Play animation'}
          </button>
          {!clock.playing && <Slider label="Bend angle" value={manual} min={1} max={180} step={1} unit="°" digits={0} onChange={setManual} />}
          <p className="text-[12.5px] leading-relaxed text-slate-500">Blue = compressed inside, red = stretched outside, amber line = neutral axis. Drag to rotate.</p>
        </div>
      </div>

      <div className="space-y-2">
        <SubHead n="3D">Where the bend allowance goes in the flat pattern</SubHead>
        <p className="text-[14.5px] leading-relaxed text-slate-600">
          Each bend in the developed blank takes up exactly one bend allowance between its bend lines (t = 2 mm, R = 2 mm, K = 0.44).
        </p>
        <ProcessAnimation half={U_BRACKET_HALF} stages={FLAT_PATTERN_STAGES} state={flatPatternState(countHoles(U_BRACKET_HALF))} scale={0.032} camera={[2.8, 3, 4.4]} title="U-bracket" />
      </div>
    </div>
  );
}

/* ───────────────────────── page ───────────────────────── */

export default function BendAllowancePage() {
  return (
    <LessonShell
      slug="ba"
      path="/topics/sheet-metal/bend-allowance"
      name="Bend Allowance"
      title={['BEND', 'ALLOWANCE']}
      crumb="Chapter 04 · Topic 5"
      sub="The length of material along the neutral axis required to form a bend."
      heroFormula={
        <>
          <var>BA</var> = (<var>π</var> / 180) × <var>A</var> × (<var>R</var> + <var>K</var>
          <var>t</var>)
        </>
      }
      heroVisual={<BendSectionSvg R={R} t={T} K={K} show={{ neutral: true, regions: 'both', radii: true }} flange={7} height={300} />}
      theory={<Theory />}
      anim2d={<BendAllowance2D />}
      anim3d={<BendAllowance3D />}
      video={BEND_ALLOWANCE_VIDEO}
      calc={<BALab />}
      subs={{
        theory: 'Definition, neutral axis, formula and worked example',
        anim2d: 'Cross-section of the bend, step by step',
        anim3d: 'Watch the bend form and see BA in the flat pattern',
        video: 'Bend allowance explained on video',
        calc: 'Try your own angle, radius, thickness and K-Factor',
      }}
      takeaway="BA is the neutral-axis arc length: (π/180) × A × (R + K·t) — 4.52 mm for the handbook bend."
    />
  );
}
