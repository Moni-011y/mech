import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ArrowRight, Pause, Play } from 'lucide-react';
import { Formula, Slider, Stat, Topic } from './blocks';
import SmViewport, { useNearViewport } from './SmViewport';
import { BendRegionsScene } from './scenes';
import { AngleSvg, BendSectionSvg, type SectionShow } from './diagrams';
import { useLoopClock } from './ProcessAnimation';
import { develop } from './devDiagrams';
import { fmt } from './parts';

/* Handbook §2 — Sheet Metal Fundamentals */

type TermId = 'flange' | 'radius' | 'angle' | 'neutral' | 'inside' | 'outside';

const TERMS: { id: TermId; name: string; sym?: string; def: string; show?: SectionShow }[] = [
  {
    id: 'flange',
    name: 'Flange',
    def: 'The portion of sheet metal extending from a bend. It is commonly used for mounting, joining, reinforcement and structural support.',
    show: { flanges: true },
  },
  { id: 'radius', name: 'Bend Radius', sym: 'R', def: 'The radius measured on the inside surface of the bent sheet metal.', show: { radii: true } },
  { id: 'angle', name: 'Bend Angle', sym: 'A', def: 'The angular change between the original sheet surfaces. A 90-degree bend is common in L-brackets and enclosures.' },
  {
    id: 'neutral',
    name: 'Neutral Axis',
    sym: 'NA',
    def: 'The theoretical layer that experiences no longitudinal change in length during bending. The outer surface stretches while the inner surface compresses.',
    show: { neutral: true, regions: 'both' },
  },
  { id: 'inside', name: 'Inside Bend Radius', def: 'The radius measured on the inner surface of the bent component.', show: { radii: true, bend: true } },
  {
    id: 'outside',
    name: 'Outside Bend Radius',
    def: 'The radius measured on the outer surface. For a simple bend, Outside Radius = Inside Radius + Material Thickness.',
    show: { radii: true, thickness: true },
  },
];

function TermExplorer() {
  const [id, setId] = useState<TermId>('flange');
  const [angle, setAngle] = useState(90);
  const term = TERMS.find((t) => t.id === id)!;
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <div className="space-y-2">
        {TERMS.map((t, i) => {
          const on = t.id === id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setId(t.id)}
              className={`w-full rounded-2xl border p-3 text-left transition-all duration-200 ${on ? 'border-blue-500 bg-gradient-to-r from-blue-50 to-cyan-50 shadow-[0_10px_30px_-18px_rgba(37,99,235,.8)]' : 'border-slate-200 bg-white hover:border-blue-300'}`}
            >
              <div className="flex items-center gap-2.5">
                <span className={`grid h-7 w-7 flex-none place-items-center rounded-lg font-mono text-[12px] font-black ${on ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'}`}>{i + 1}</span>
                <span className="text-[15.5px] font-extrabold text-slate-900">
                  {t.name}
                  {t.sym && <span className="ml-1.5 font-mono text-[13px] text-blue-600">({t.sym})</span>}
                </span>
              </div>
              {on && <p className="mt-2 pl-[38px] text-[14px] leading-relaxed text-slate-700 sm-fade">{t.def}</p>}
            </button>
          );
        })}
      </div>
      <div className="sm-card flex flex-col p-3 sm:p-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-mono text-[11.5px] font-extrabold uppercase tracking-[0.14em] text-blue-600">Cross-section · t = 2, R = 2</span>
          <span className="rounded-full bg-[#0b2545] px-2.5 py-0.5 text-[12px] font-extrabold text-white">{term.name}</span>
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }} className="flex-1">
            {id === 'angle' ? (
              <div className="space-y-3">
                <AngleSvg angle={angle} />
                <Slider label="Bend angle A" value={angle} min={0} max={180} step={1} unit="°" digits={0} onChange={setAngle} />
              </div>
            ) : (
              <BendSectionSvg R={2} t={2} K={0.44} angle={90} show={term.show ?? {}} flange={id === 'flange' ? 11 : 7} height={310} />
            )}
          </motion.div>
        </AnimatePresence>
        {id === 'outside' && (
          <Formula>
            <var>R</var>
            <sub>o</sub> = <var>R</var> + <var>t</var> = 2 + 2 = 4 mm
          </Formula>
        )}
      </div>
    </div>
  );
}

const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** loops flat → 90° so the stretching / compression can be seen forming */
function NeutralAxis3D() {
  const near = useNearViewport<HTMLDivElement>('100px');
  const clock = useLoopClock(7, true, near.near);
  const t = clock.time;
  const angle = t < 1 ? 0.5 : t < 4 ? 0.5 + 89.5 * smooth((t - 1) / 3) : t < 6 ? 90 : 90 * (1 - smooth((t - 6) / 1));
  const th = (Math.max(angle, 0.5) * Math.PI) / 180;
  return (
    <div className="space-y-3" ref={near.ref}>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <SmViewport
          camera={[0.9, -0.2, 6.4]}
          target={[0.3, -0.55, 0]}
          className="h-[18rem] sm:h-[22rem]"
          overlay={
            <div className="pointer-events-none absolute left-3 top-3 rounded-full border border-blue-100 bg-white/90 px-3 py-1.5 text-[12.5px] font-extrabold text-slate-800 shadow-sm">
              Bending · {Math.round(angle)}°
            </div>
          }
        >
          <BendRegionsScene angle={Math.max(angle, 0.5)} paint={{ regions: 'both', neutral: true }} />
        </SmViewport>
        <div className="sm-card space-y-3 p-4">
          <div className="text-[13px] font-extrabold uppercase tracking-wider text-slate-500">Arc lengths in the bend (live)</div>
          <div className="space-y-2">
            {(
              [
                ['Outer surface · stretches', (2 + 2) * th, 'bg-red-500', 'red'],
                ['Neutral axis · no change in length', (2 + 0.44 * 2) * th, 'bg-amber-500', 'amber'],
                ['Inner surface · compresses', 2 * th, 'bg-blue-600', 'blue'],
              ] as const
            ).map(([label, v, c, tone]) => (
              <div key={label}>
                <div className="flex justify-between text-[13px] font-bold text-slate-700">
                  <span>{label}</span>
                  <span className="font-mono">{fmt(v)} mm</span>
                </div>
                <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full rounded-full ${c} transition-[width] duration-100`} style={{ width: `${(v / (4 * (Math.PI / 2))) * 100}%` }} data-tone={tone} />
                </div>
              </div>
            ))}
          </div>
          <button type="button" className="sm-btn" onClick={() => clock.setPlaying(!clock.playing)}>
            {clock.playing ? <Pause size={15} /> : <Play size={15} />} {clock.playing ? 'Pause' : 'Play'}
          </button>
          <p className="text-[12.5px] leading-relaxed text-slate-500">Shown with t = 2 mm, R = 2 mm and the neutral axis at K = 0.44 (Chapter 03).</p>
        </div>
      </div>
    </div>
  );
}

function WhyMatters() {
  const [ignore, setIgnore] = useState(false);
  const d = develop({ A1: 50, A2: 40, angle: 90, R: 2, t: 2, K: 0.44 });
  const flat = ignore ? 90 : d.flat;
  const params = ['Bend radius', 'Bend allowance', 'Material thickness', 'Bend angle'];
  const effects = ['Flat pattern', 'Finished dimensions', 'Material deformation', 'Manufacturing accuracy'];
  return (
    <div className="space-y-5">
      <div className="grid items-center gap-3 md:grid-cols-[1fr_auto_1fr]">
        <div className="grid grid-cols-2 gap-2">
          {params.map((p) => (
            <div key={p} className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2.5 text-center text-[14px] font-extrabold text-blue-900">
              {p}
            </div>
          ))}
        </div>
        <div className="flex justify-center">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-lg">
            <ArrowRight size={22} className="max-md:rotate-90" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {effects.map((p) => (
            <div key={p} className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-center text-[14px] font-extrabold text-emerald-900">
              {p}
            </div>
          ))}
        </div>
      </div>

      <div className="sm-card space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[15px] font-extrabold text-slate-900">What an error looks like · L-bracket 50 × 40 mm, t = 2, R = 2</div>
          <label className="flex cursor-pointer items-center gap-2 text-[13.5px] font-bold text-slate-700">
            <input type="checkbox" className="h-4 w-4 accent-red-600" checked={ignore} onChange={(e) => setIgnore(e.target.checked)} />
            Ignore the bend calculation
          </label>
        </div>
        <div className="relative h-10 rounded-xl bg-slate-100">
          <div className={`absolute inset-y-1 left-1 flex items-center rounded-lg px-3 font-mono text-[13px] font-extrabold text-white transition-all duration-500 ${ignore ? 'bg-red-500' : 'bg-emerald-600'}`} style={{ width: `calc(${(flat / 92) * 100}% - 8px)` }}>
            Blank = {fmt(flat)} mm
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          <Stat label="Correct blank" value={`${fmt(d.flat)} mm`} tone="green" />
          <Stat label="Blank used" value={`${fmt(flat)} mm`} tone={ignore ? 'red' : 'green'} />
          <Stat label="Dimensional error" value={`${fmt(flat - d.flat)} mm`} tone={ignore ? 'red' : 'ink'} />
        </div>
        {ignore && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-[14px] text-red-800 sm-fade">
            <AlertTriangle size={17} className="mt-0.5 flex-none" />
            Simply adding the legs over-estimates the blank by the bend deduction ({fmt(d.BD)} mm), so the finished bracket comes out oversize. The
            calculation behind this is covered in Chapters 04–05.
          </div>
        )}
      </div>
    </div>
  );
}

export default function Chapter2() {
  return (
    <>
      <Topic
        id="sm-2-1"
        num="2.1"
        title="Important Sheet Metal Terms"
        intro="Six terms describe every bend. Select a term to see exactly where it sits on the bent cross-section."
        visual={
          <div className="space-y-5">
            <TermExplorer />
            <p className="sm-lead">
              During bending the <b>outer surface stretches</b> while the <b>inner surface compresses</b>. Between them lies the <b>neutral axis</b>, the
              layer whose length does not change — watch it form below.
            </p>
            <NeutralAxis3D />
          </div>
        }
        formula={
          <Formula note="For a simple bend.">
            Outside Radius = Inside Radius + Material Thickness
          </Formula>
        }
        application="A 90-degree bend is common in L-brackets and enclosures; flanges provide the mounting, joining and reinforcement faces."
        takeaway="Flange, bend radius (R), bend angle (A), neutral axis (NA), and inside / outside radius — with Outside Radius = R + t."
      />

      <Topic
        id="sm-2-2"
        num="2.2"
        title="Why These Terms Matter"
        intro="These parameters influence the flat pattern, finished dimensions, material deformation and manufacturing accuracy."
        visual={<WhyMatters />}
        why="An incorrect bend radius or bend allowance can create dimensional errors after fabrication. A design engineer should understand these terms before creating a manufacturing-ready model."
        takeaway="Get the bend parameters right first — every flat pattern and finished dimension depends on them."
      />
    </>
  );
}
