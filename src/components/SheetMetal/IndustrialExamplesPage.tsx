import { useMemo, useState } from 'react';
import { Html } from '@react-three/drei';
import { CheckCircle2, Factory } from 'lucide-react';
import { Calc, Formula, Reveal, Slider, Stat } from './blocks';
import SmViewport from './SmViewport';
import { MirroredPart, type Stage } from './ProcessAnimation';
import { APPS } from './Chapter1';
import { PRACTICES } from './Chapter7';
import { fmt } from './parts';
import LessonShell, { Card, SubHead } from './lesson/LessonShell';
import { FoldingPart, smooth, useStages } from './lesson/anim';
import { HANDBOOK, PARTS, ProfileSvg, halfSpec, partSpec, solve, type ExamplePart } from './lesson/examples';

/** Industrial Examples video. Put the file in /public and set its path here, e.g. '/industrial_examples.mp4'. */
const INDUSTRIAL_EXAMPLES_VIDEO = '';

const H = solve([50, 40], HANDBOOK); // BA 4.52, BD 3.48

function workLines(p: ExamplePart) {
  const d = solve(p.dims, HANDBOOK);
  const sumTxt = p.dims.join(' + ');
  return {
    given: [...p.dims.map((v, i) => `${p.dimNames[i]} = ${v} mm (outside)`), `t = 2 mm, R = 2 mm, K = 0.44`, `${d.n} × 90° bend${d.n > 1 ? 's' : ''}, BD = ${fmt(d.BD)} mm each`],
    steps: [`Sum of outside dimensions = ${sumTxt} = ${fmt(d.sum)} mm`, d.n > 1 ? `Total BD = ${d.n} × ${fmt(d.BD, 3)} = ${fmt(d.n * d.BD)} mm` : `BD = ${fmt(d.BD)} mm`, `Flat length = ${fmt(d.sum)} − ${fmt(d.n * d.BD)}`],
    answer: `Flat length = ${fmt(d.flat)} mm`,
  };
}

/* ───────────── theory ───────────── */
function Theory() {
  return (
    <div className="space-y-5">
      <Card className="space-y-4">
        <SubHead n="1">Where sheet metal parts are used</SubHead>
        <p className="sm-lead">Sheet metal components are found across four major industry groups — and nearly all of them are built from a few basic bent shapes.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {APPS.map((a) => (
            <div key={a.industry} className="rounded-2xl border border-blue-100 bg-white p-4">
              <div className="flex items-center gap-2.5">
                <span className={`grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br ${a.tone} text-white`}>
                  <a.icon size={18} />
                </span>
                <span className="text-[15.5px] font-extrabold text-slate-900">{a.industry}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {a.items.map((x) => (
                  <span key={x} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[13px] font-semibold text-slate-700">
                    {x}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="space-y-4">
        <SubHead n="2">One rule for every example</SubHead>
        <p className="text-[15px] leading-relaxed text-slate-700">
          Each example is dimensioned with <b>outside dimensions</b>. Every 90° bend removes one bend deduction, so with the same material and K-Factor for
          every bend:
        </p>
        <Formula note="n = number of bends. For the handbook material (t = 2 mm, R = 2 mm, K = 0.44): BA = 4.52 mm and BD = 3.48 mm per 90° bend.">
          Flat Length = Σ outside dimensions − <var>n</var> × <var>BD</var>
        </Formula>
        <div className="grid gap-2 sm:grid-cols-3">
          <Stat label="BA per 90° bend" value={`${fmt(H.BA)} mm`} />
          <Stat label="BD per 90° bend" value={`${fmt(H.BD)} mm`} tone="red" />
          <Stat label="Material" value="t 2 · R 2 · K 0.44" tone="ink" />
        </div>
      </Card>

      {PARTS.map((p, i) => {
        const w = workLines(p);
        return (
          <Card key={p.key} className="space-y-4">
            <SubHead n={String(i + 3)}>{p.name}</SubHead>
            <div className="grid items-center gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div className="sm-card p-3">
                <ProfileSvg part={p} angle={90} height={280} />
              </div>
              <div className="space-y-3">
                <p className="text-[15px] leading-relaxed text-slate-700">{p.use}</p>
                <div>
                  <div className="mb-1.5 text-[12px] font-extrabold uppercase tracking-wider text-slate-500">Typical uses</div>
                  <div className="flex flex-wrap gap-1.5">
                    {p.where.map((x) => (
                      <span key={x} className="flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[13px] font-bold text-blue-800">
                        <Factory size={13} /> {x}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {p.dims.map((v, j) => (
                    <span key={j} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono text-[13px] font-bold text-slate-800">
                      {p.dimNames[j]} {v}
                    </span>
                  ))}
                  <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono text-[13px] font-bold text-slate-800">{p.signs.length} × 90°</span>
                </div>
              </div>
            </div>
            <Calc given={w.given} steps={w.steps} answer={w.answer} />
            {p.key === 'L' && <p className="text-[13.5px] text-slate-500">This is the handbook's practical example: 50 + 40 − 3.48 = 86.52 mm.</p>}
            {p.key === 'E' && (
              <p className="text-[13.5px] text-slate-500">
                An electrical control panel enclosure is made by cutting the required profile, bending the flanges, then assembling the panels.
              </p>
            )}
          </Card>
        );
      })}

      <Card className="space-y-4">
        <SubHead n="7">Design checks for industrial parts</SubHead>
        <div className="grid gap-2 sm:grid-cols-2">
          {PRACTICES.map((x, i) => (
            <Reveal key={x.title} delay={i * 0.03}>
              <div className="flex h-full items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                <x.icon size={17} className="mt-0.5 flex-none text-blue-600" />
                <div>
                  <div className="text-[14.5px] font-extrabold text-slate-900">{x.title}</div>
                  <div className="text-[13px] text-slate-600">{x.text}</div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </Card>
    </div>
  );
}

/* ───────────── 2D: each part folds from its flat blank ───────────── */
const STAGES_2D: Stage[] = PARTS.map((p) => ({ id: p.key, label: p.name, dur: 5, caption: `Flat blank ${fmt(solve(p.dims, HANDBOOK).flat)} mm → formed ${(p.key === 'E' ? 'enclosure front panel' : p.name)}` }));

function Examples2D() {
  const s = useStages(STAGES_2D);
  const p = PARTS[s.index];
  // flat (hold) → fold → formed (hold)
  const angle = 90 * smooth((s.p - 0.3) / 0.4);
  const d = solve(p.dims, HANDBOOK);
  return (
    <div ref={s.ref} className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="sm-card relative p-3">
          {s.caption(`${Math.round(angle)}°`)}
          <div className="pt-20">
            <ProfileSvg part={p} angle={angle} height={250} />
          </div>
        </div>
        <div className="sm-card space-y-2 p-4">
          <div className="text-[13px] font-extrabold uppercase tracking-wider text-slate-500">{p.name}</div>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Σ outside dims" value={`${fmt(d.sum)} mm`} tone="ink" />
            <Stat label="Bends" value={`${d.n} × 90°`} />
            <Stat label="Total BD" value={`${fmt(d.n * d.BD)} mm`} tone="red" />
            <Stat label="Flat length" value={`${fmt(d.flat)} mm`} tone="green" />
          </div>
          <p className="text-[12.5px] leading-relaxed text-slate-500">Dashed line = neutral axis · blue = bend regions (BA {fmt(d.BA)} mm each).</p>
        </div>
      </div>
      {s.controls}
    </div>
  );
}

/* ───────────── 3D ───────────── */
function Examples3D() {
  const [key, setKey] = useState('U');
  const p = PARTS.find((x) => x.key === key)!;
  const stages: Stage[] = [
    { id: 'flat', label: 'Flat blank', dur: 1.8, caption: 'The cut blank, with its holes.' },
    { id: 'bend', label: 'Bending', dur: 2.6, caption: `Each bend is formed to 90°.` },
    { id: 'part', label: 'Finished part', dur: 3, caption: `The finished ${(p.key === 'E' ? 'enclosure front panel' : p.name)}. Drag to rotate.` },
    { id: 'back', label: 'Unfold', dur: 2, caption: 'Unfolded again — the flat pattern.' },
  ];
  const s = useStages(stages);
  const angle = s.id === 'flat' ? 0 : s.id === 'bend' ? 90 * smooth(s.p) : s.id === 'part' ? 90 : 90 * (1 - smooth(s.p));
  const mirrored = p.key === 'U' || p.key === 'E';
  const spec = useMemo(() => (mirrored ? halfSpec(p) : partSpec(p)), [p, mirrored]);
  const d = solve(p.dims, HANDBOOK);
  const scale = p.key === 'E' ? 0.024 : 0.034;
  const off = -(d.flat * scale) / 2;
  return (
    <div ref={s.ref} className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {PARTS.map((x) => (
          <button key={x.key} type="button" className={`sm-chip ${x.key === key ? 'is-on' : ''}`} onClick={() => { setKey(x.key); s.clock.seek(0); s.clock.setPlaying(true); }}>
            {x.name}
          </button>
        ))}
      </div>
      <SmViewport camera={[1.4, 3.2, 6.2]} target={[0, 0.5, 0]} className="h-[19rem] sm:h-[25rem]" overlay={s.caption(`${Math.round(angle)}°`)}>
        {mirrored ? (
          <MirroredPart half={spec} angle={angle} scale={scale} holes={99} y={p.key === 'E' ? 0.62 : 0} bendLines={angle < 1} />
        ) : (
          <FoldingPart spec={spec} angle={angle} scale={scale} position={[off, 0, 0]} />
        )}
        <Html position={[0, -0.45, 1.6]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div className="sm-3d-label is-blue">{angle < 1 ? `Flat ${fmt(d.flat)} mm` : p.dims.join(' × ') + ' mm'}</div>
        </Html>
      </SmViewport>
      {s.controls}
    </div>
  );
}

/* ───────────── calculator ───────────── */
function ExampleCalc() {
  const [key, setKey] = useState('Z');
  const p = PARTS.find((x) => x.key === key)!;
  const [dims, setDims] = useState<number[]>(p.dims);
  const [t, setT] = useState(2);
  const [R, setR] = useState(2);
  const [K, setK] = useState(0.44);
  const m = { t, R, K };
  const d = solve(dims, m);
  const minDim = (i: number) => Math.ceil((i === 0 || i === dims.length - 1 ? 1 : 2) * (R + t)) + 2;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {PARTS.map((x) => (
          <button
            key={x.key}
            type="button"
            className={`sm-chip ${x.key === key ? 'is-on' : ''}`}
            onClick={() => {
              setKey(x.key);
              setDims(x.dims);
            }}
          >
            {x.name}
          </button>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="sm-card grid gap-3 p-4 sm:grid-cols-2">
          {dims.map((v, i) => (
            <Slider key={`${key}${i}`} label={`${p.dimNames[i]} (outside)`} value={v} min={minDim(i)} max={200} step={1} digits={0} onChange={(nv) => setDims(dims.map((x, j) => (j === i ? nv : x)))} />
          ))}
          <Slider label="Thickness t" value={t} min={0.5} max={5} step={0.5} onChange={setT} />
          <Slider label="Inside radius R" value={R} min={0.5} max={8} step={0.5} onChange={setR} />
          <Slider label="K-Factor" value={K} min={0.3} max={0.5} step={0.01} unit="" digits={2} onChange={setK} />
        </div>
        <div className="sm-card space-y-3 p-4">
          <div className="sm-card p-2">
            <ProfileSvg part={p} angle={90} m={m} dims={dims} height={180} labels={false} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="BA per bend" value={`${fmt(d.BA)} mm`} />
            <Stat label="BD per bend" value={`${fmt(d.BD)} mm`} tone="red" />
          </div>
          <div className="rounded-xl bg-slate-900 px-4 py-3 font-mono text-[13.5px] leading-relaxed text-slate-200">
            Flat = {dims.join(' + ')} − {d.n} × {fmt(d.BD, 3)} = <b className="text-cyan-300">{fmt(d.flat)} mm</b>
          </div>
          <p className="flex items-start gap-2 text-[12.5px] text-slate-500">
            <CheckCircle2 size={15} className="mt-px flex-none text-emerald-600" />
            Confirm the K-Factor with actual process data and compare with the SolidWorks flat pattern.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function IndustrialExamplesPage() {
  return (
    <LessonShell
      slug="ie"
      path="/topics/sheet-metal/industrial-examples"
      name="Industrial Examples"
      title={['INDUSTRIAL', 'EXAMPLES']}
      crumb="Chapter 09 · L, U, Z brackets & enclosures"
      sub="L, U and Z brackets and enclosure panels — where they are used and how to develop their flat patterns."
      heroFormula={
        <>
          Flat Length = Σ outside dims − <var>n</var> × <var>BD</var>
        </>
      }
      heroVisual={<ProfileSvg part={PARTS[2]} angle={90} height={260} />}
      theory={<Theory />}
      anim2d={<Examples2D />}
      anim3d={<Examples3D />}
      video={INDUSTRIAL_EXAMPLES_VIDEO}
      calc={<ExampleCalc />}
      subs={{
        theory: 'Industry uses, the flat-length rule and four worked parts',
        anim2d: 'Each part folds from its flat blank',
        anim3d: 'Pick a part and watch it form in 3D',
        video: 'Industrial sheet metal examples on video',
        calc: 'Flat length for L, U, Z or an enclosure panel',
      }}
      takeaway="L, U, Z brackets and enclosure panels all follow one rule: Flat = Σ outside dimensions − n × BD."
    />
  );
}
