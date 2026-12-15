import { useState } from 'react';
import { CheckCircle2, Compass, Grid3x3, Layers, Ruler, Settings2 } from 'lucide-react';
import { Calc, Formula, Reveal, Slider, Stat, Topic } from './blocks';
import { BendSectionSvg } from './diagrams';
import ProcessAnimation, { FLAT_PATTERN_STAGES, flatPatternState } from './ProcessAnimation';
import { U_BRACKET_HALF, countHoles, fmt } from './parts';

/* Handbook §7 — Bending Radius, §8 — Flattening and Flat Pattern Calculation */

const PROCESSES = [
  { id: 'air', name: 'Air bending', lo: 0.5, hi: 1.0 },
  { id: 'bottom', name: 'Bottoming', lo: 1.0, hi: 1.5 },
  { id: 'coin', name: 'Coining', lo: 0.1, hi: 0.3 },
];

const FACTORS = [
  { icon: Layers, text: 'Material type and mechanical properties' },
  { icon: Ruler, text: 'Material thickness' },
  { icon: Settings2, text: 'Bending machine and tooling' },
  { icon: Compass, text: 'Required bend angle' },
  { icon: Grid3x3, text: 'Grain direction and manufacturing limitations' },
];

export function RadiusLab() {
  const [proc, setProc] = useState(PROCESSES[0]);
  const [t, setT] = useState(2);
  const [R, setR] = useState(1.5);
  const ratio = R / t;
  const inRange = ratio >= proc.lo - 1e-9 && ratio <= proc.hi + 1e-9;
  const MAXR = 2;
  const X = (v: number) => `${(Math.min(v, MAXR) / MAXR) * 100}%`;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {PROCESSES.map((p) => (
          <button key={p.id} type="button" className={`sm-chip ${proc.id === p.id ? 'is-on' : ''}`} onClick={() => setProc(p)}>
            {p.name} · {p.lo}–{p.hi} t
          </button>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="sm-card p-3">
          <BendSectionSvg R={R} t={t} K={0.44} show={{ radii: true, thickness: true, regions: 'tension' }} flange={Math.max(6, R + t + 2)} height={300} />
        </div>
        <div className="sm-card space-y-4 p-4">
          <Slider label="Material thickness t" value={t} min={0.5} max={6} step={0.5} onChange={setT} />
          <Slider label="Inside bend radius R" value={R} min={0.1} max={10} step={0.1} onChange={setR} />
          <div>
            <div className="mb-1 flex justify-between text-[12.5px] font-extrabold uppercase tracking-wider text-slate-500">
              <span>R / t ratio</span>
              <span className={inRange ? 'text-emerald-700' : 'text-amber-700'}>{fmt(ratio)} t</span>
            </div>
            <div className="relative h-8 rounded-xl bg-slate-100">
              <div className="absolute inset-y-1 rounded-lg bg-gradient-to-r from-blue-500 to-cyan-400 opacity-80 transition-all duration-300" style={{ left: X(proc.lo), width: `calc(${X(proc.hi)} - ${X(proc.lo)})` }} />
              <span className="absolute -top-1 -bottom-1 w-1 -translate-x-1/2 rounded bg-[#0b2545] transition-all" style={{ left: X(ratio) }} />
            </div>
            <div className="mt-1 flex justify-between font-mono text-[10.5px] font-bold text-slate-400">
              <span>0</span>
              <span>0.5t</span>
              <span>1.0t</span>
              <span>1.5t</span>
              <span>≥2t</span>
            </div>
          </div>
          <div className={`rounded-xl border p-3 text-[14px] font-semibold ${inRange ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-amber-200 bg-amber-50 text-amber-800'}`}>
            {inRange
              ? `R/t = ${fmt(ratio)} lies inside the reference range for ${proc.name.toLowerCase()} (${proc.lo}–${proc.hi} t).`
              : `R/t = ${fmt(ratio)} lies outside the reference range for ${proc.name.toLowerCase()} (${proc.lo}–${proc.hi} t) — check with the material and tooling data.`}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Range for this t" value={`${fmt(proc.lo * t, 1)}–${fmt(proc.hi * t, 1)} mm`} />
            <Stat label="Outside radius" value={`${fmt(R + t, 1)} mm`} tone="ink" />
          </div>
        </div>
      </div>
    </div>
  );
}

const WHY_FLAT = ['Prepare CNC cutting profiles.', 'Estimate raw material requirements.', 'Reduce material wastage.', 'Maintain final component dimensions.', 'Prepare production documentation.'];

export default function Chapter5() {
  return (
    <>
      <Topic
        id="sm-7"
        titleLink="/topics/sheet-metal/bending-radius"
        num="7"
        title="Bending Radius"
        intro={
          <>
            <b>Bending radius</b> is the radius created on the inside surface of a sheet metal component during bending. It affects material deformation,
            cracking, springback and final component quality.
          </>
        }
        why="A radius that is too small may cause excessive stretching on the outer surface, especially in materials with limited formability."
        visual={<RadiusLab />}
        more={{
          title: '7.2 · Typical bend radius guidelines (reference)',
          body: (
            <div className="space-y-3">
              <div className="sm-calc">
                <div className="grid grid-cols-2 bg-[#0b2545] px-4 py-2 text-[12px] font-extrabold uppercase tracking-wider text-white">
                  <span>Manufacturing process</span>
                  <span>Typical R/t ratio</span>
                </div>
                {PROCESSES.map((p) => (
                  <div key={p.id} className="grid grid-cols-2 border-t border-slate-100 px-4 py-2 text-[14.5px]">
                    <b>{p.name}</b>
                    <span className="font-mono text-blue-700">
                      {p.lo}–{p.hi} t
                    </span>
                  </div>
                ))}
              </div>
              <p>
                These are general reference ranges. Actual minimum bend radius depends on material grade, thickness, grain direction, tooling and manufacturer
                recommendations.
              </p>
            </div>
          ),
        }}
        application={
          <div className="space-y-2">
            <div>7.3 · Factors affecting bend radius:</div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {FACTORS.map((f, i) => (
                <Reveal key={f.text} delay={i * 0.05}>
                  <div className="flex items-center gap-2.5 rounded-xl border border-blue-100 bg-white px-3 py-2.5">
                    <f.icon size={18} className="flex-none text-blue-600" />
                    <span className="text-[14px] font-semibold text-slate-800">{f.text}</span>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        }
        takeaway="Choose the inside radius from the process, material and tooling — too small a radius over-stretches the outer surface."
      />

      <Topic
        id="sm-8"
        titleLink="/topics/sheet-metal/flat-pattern"
        num="8"
        title="Flattening and Flat Pattern Calculation"
        intro={
          <>
            A <b>flat pattern</b> is the developed 2D representation of a sheet metal component before bending. It shows the original material shape and
            dimensions required to manufacture the final 3D component.
          </>
        }
        explain={<p>Flat patterns are used in laser cutting, CNC punching and other sheet metal manufacturing processes. Watch a bracket go from blank → formed part → flat pattern:</p>}
        visual={<ProcessAnimation half={U_BRACKET_HALF} stages={FLAT_PATTERN_STAGES} state={flatPatternState(countHoles(U_BRACKET_HALF))} scale={0.032} camera={[2.8, 3, 4.4]} title="Flat pattern" />}
        formula={
          <Formula note="Where A1 and A2 are the outside flange dimensions and BD is the bend deduction. This expression applies to the simple single-bend example described here.">
            Flat Length = <var>A</var>
            <sub>1</sub> + <var>A</var>
            <sub>2</sub> − <var>BD</var>
          </Formula>
        }
        exampleLabel="8.3 · Practical example"
        example={<Calc given={['First leg A1 = 50 mm', 'Second leg A2 = 40 mm', 'Bend deduction BD = 3.48 mm']} steps={['Flat Length = A1 + A2 − BD', '= 50 + 40 − 3.48']} answer="Flat Length = 86.52 mm" />}
        more={{
          title: '8.4 · Importance of flat pattern development',
          body: (
            <ul className="grid gap-2 sm:grid-cols-2">
              {WHY_FLAT.map((w) => (
                <li key={w} className="flex items-start gap-2">
                  <CheckCircle2 size={17} className="mt-0.5 flex-none text-emerald-600" />
                  {w}
                </li>
              ))}
            </ul>
          ),
        }}
        takeaway="Flat Length = A1 + A2 − BD. For the 50 × 40 mm bracket the developed flat length is 86.52 mm."
      />
    </>
  );
}
