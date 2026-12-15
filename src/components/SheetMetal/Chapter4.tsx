import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Box, CheckCircle2, Film, PenTool, RotateCcw } from 'lucide-react';
import { Calc, Formula, Reveal, Slider, Stat, Topic } from './blocks';
import { BendSectionSvg } from './diagrams';
import { DevelopmentSvg, develop } from './devDiagrams';
import { DEG, bendAllowance } from './sheetGeometry';
import { fmt } from './parts';

/* Handbook §5 — Bend Allowance, §6 — Bend Deduction */

const BA_FORMULA = (
  <>
    <var>BA</var> = (<var>π</var> / 180) × <var>A</var> × (<var>R</var> + <var>K</var>
    <var>t</var>)
  </>
);

export function BALab() {
  const [A, setA] = useState(90);
  const [R, setR] = useState(2);
  const [t, setT] = useState(2);
  const [K, setK] = useState(0.44);
  const ba = bendAllowance(A, R, K, t);
  const th = A * DEG;
  const reset = () => {
    setA(90);
    setR(2);
    setT(2);
    setK(0.44);
  };
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <div className="sm-card space-y-3 p-3">
        <BendSectionSvg R={R} t={t} K={K} angle={Math.max(A, 1)} show={{ neutral: true, regions: 'both' }} flange={Math.max(6, R + t + 2)} height={300} />
        <div className="grid gap-2 sm:grid-cols-3">
          <Stat label="Inner surface" value={`${fmt(th * R)} mm`} tone="blue" />
          <Stat label="Neutral axis = BA" value={`${fmt(ba)} mm`} tone="amber" />
          <Stat label="Outer surface" value={`${fmt(th * (R + t))} mm`} tone="red" />
        </div>
      </div>
      <div className="sm-card space-y-3.5 p-4">
        <Slider label="Bend angle A" value={A} min={10} max={180} step={1} unit="°" digits={0} onChange={setA} />
        <Slider label="Inside radius R" value={R} min={0.5} max={10} step={0.5} onChange={setR} />
        <Slider label="Thickness t" value={t} min={0.5} max={6} step={0.5} onChange={setT} />
        <Slider label="K-Factor" value={K} min={0.3} max={0.5} step={0.01} unit="" digits={2} onChange={setK} />
        <div className="rounded-xl bg-slate-900 px-4 py-3 font-mono text-[14px] leading-relaxed text-slate-200">
          BA = (π/180) × {A} × ({fmt(R, 1)} + {K.toFixed(2)} × {fmt(t, 1)})
          <br />= {fmt((Math.PI / 180) * A, 4)} × {fmt(R + K * t)} = <b className="text-cyan-300">{fmt(ba)} mm</b>
        </div>
        <button type="button" className="sm-btn" onClick={reset}>
          <RotateCcw size={15} /> Load handbook example
        </button>
      </div>
    </div>
  );
}

export function BDLab() {
  const [A1, setA1] = useState(50);
  const [A2, setA2] = useState(40);
  const [angle, setAngle] = useState(90);
  const [R, setR] = useState(2);
  const [t, setT] = useState(2);
  const [K, setK] = useState(0.44);
  const d = develop({ A1, A2, angle, R, t, K });
  const ok = d.s1 > 0 && d.s2 > 0;
  return (
    <div className="space-y-4">
      <div className="sm-card p-3 sm:p-4">
        {ok ? (
          <DevelopmentSvg A1={A1} A2={A2} angle={angle} R={R} t={t} K={K} />
        ) : (
          <div className="grid h-60 place-items-center text-center text-[14px] font-bold text-red-600">The legs are shorter than the bend set-back — increase A1 / A2 or reduce the radius.</div>
        )}
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="sm-card grid gap-3 p-4 sm:grid-cols-2">
          <Slider label="Outside leg A1" value={A1} min={15} max={100} step={1} digits={0} onChange={setA1} />
          <Slider label="Outside leg A2" value={A2} min={15} max={100} step={1} digits={0} onChange={setA2} />
          <Slider label="Bend angle A" value={angle} min={30} max={135} step={1} unit="°" digits={0} onChange={setAngle} />
          <Slider label="Inside radius R" value={R} min={0.5} max={8} step={0.5} onChange={setR} />
          <Slider label="Thickness t" value={t} min={0.5} max={5} step={0.5} onChange={setT} />
          <Slider label="K-Factor" value={K} min={0.3} max={0.5} step={0.01} unit="" digits={2} onChange={setK} />
        </div>
        <div className="sm-card space-y-3 p-4">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Bend allowance BA" value={`${fmt(d.BA)} mm`} />
            <Stat label="2(R + t)·tan(A/2)" value={`${fmt(2 * d.ossb)} mm`} tone="ink" />
            <Stat label="Bend deduction BD" value={`${fmt(d.BD)} mm`} tone="red" />
            <Stat label="Flat length" value={`${fmt(d.flat)} mm`} tone="green" />
          </div>
          <div className="rounded-xl bg-slate-900 px-4 py-3 font-mono text-[13.5px] leading-relaxed text-slate-200">
            BD = 2({fmt(R, 1)} + {fmt(t, 1)}) × tan({angle}°/2) − {fmt(d.BA)}
            <br />= {fmt(2 * d.ossb)} − {fmt(d.BA)} = <b className="text-cyan-300">{fmt(d.BD)} mm</b>
          </div>
          <button
            type="button"
            className="sm-btn"
            onClick={() => {
              setA1(50);
              setA2(40);
              setAngle(90);
              setR(2);
              setT(2);
              setK(0.44);
            }}
          >
            <RotateCcw size={15} /> Load handbook example
          </button>
        </div>
      </div>
    </div>
  );
}

const WHY_BA = [
  'Calculate accurate flat patterns.',
  'Reduce manufacturing errors and material wastage.',
  'Maintain finished component dimensions.',
  'Prepare cutting layouts and production drawings.',
  'Improve fabrication consistency.',
];

export default function Chapter4() {
  return (
    <>
      <Topic
        id="sm-5"
        num="5"
        title="Bend Allowance (BA)"
        titleLink="/topics/sheet-metal/bend-allowance"
        intro={
          <>
            <b>Bend Allowance</b> is the length of material along the neutral axis required to form a bend.
          </>
        }
        explain={
          <>
            <p>During bending, the inner surface becomes shorter and the outer surface becomes longer. Bend allowance accounts for the developed length of the curved region.</p>
            <Link
              to="/topics/sheet-metal/bend-allowance"
              className="group flex flex-wrap items-center gap-3 rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50 via-white to-cyan-50 p-4 transition hover:border-blue-400 hover:shadow-[0_14px_34px_-20px_rgba(37,99,235,.8)]"
            >
              <div className="min-w-0 flex-1">
                <div className="text-[16px] font-extrabold text-[#0b2545]">Open the full Bend Allowance lesson</div>
                <div className="mt-1 flex flex-wrap gap-2 text-[12.5px] font-bold text-slate-600">
                  <span className="inline-flex items-center gap-1"><PenTool size={13} className="text-blue-600" /> Theory &amp; 2D animation</span>
                  <span className="inline-flex items-center gap-1"><Box size={13} className="text-blue-600" /> 3D animation</span>
                  <span className="inline-flex items-center gap-1"><Film size={13} className="text-blue-600" /> Video</span>
                </div>
              </div>
              <span className="sm-btn sm-btn-primary">
                Open lesson <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          </>
        }
        visual={<BALab />}
        formula={<Formula note="Where: BA = bend allowance (mm); A = bend angle (degrees); R = inside bend radius (mm); K = K-Factor; t = material thickness (mm).">{BA_FORMULA}</Formula>}
        exampleLabel="5.2 · Practical calculation"
        example={
          <Calc
            given={['Bend angle A = 90°', 'Inside radius R = 2 mm', 'Thickness t = 2 mm', 'K-Factor K = 0.44']}
            steps={['BA = (π / 180) × 90 × (2 + 0.44 × 2)', 'BA = 1.5708 × 2.88']}
            answer="BA ≈ 4.52 mm along the neutral axis"
          />
        }
        more={{
          title: '5.3 · Why bend allowance is necessary',
          body: (
            <ul className="grid gap-2 sm:grid-cols-2">
              {WHY_BA.map((w) => (
                <li key={w} className="flex items-start gap-2">
                  <CheckCircle2 size={17} className="mt-0.5 flex-none text-emerald-600" />
                  {w}
                </li>
              ))}
            </ul>
          ),
        }}
        takeaway="BA is the arc length of the neutral axis through the bend: (π/180) × A × (R + K·t). For the handbook bend it is 4.52 mm."
      />

      <Topic
        id="sm-6"
        titleLink="/topics/sheet-metal/bend-deduction"
        num="6"
        title="Bend Deduction (BD)"
        intro={
          <>
            <b>Bend Deduction</b> is the amount subtracted from the sum of the outside dimensions to determine the developed flat length of a bent sheet metal
            component.
          </>
        }
        formula={
          <Formula note="Where BD = bend deduction; R = inside bend radius; t = material thickness; A = bend angle; BA = bend allowance.">
            <var>BD</var> = 2(<var>R</var> + <var>t</var>) × tan(<var>A</var> / 2) − <var>BA</var>
          </Formula>
        }
        visual={<BDLab />}
        exampleLabel="6.2 · Practical calculation"
        example={
          <Calc
            given={['Inside radius R = 2 mm', 'Thickness t = 2 mm', 'Bend angle A = 90°', 'Bend allowance BA = 4.52 mm']}
            steps={['BD = 2(2 + 2) × tan(90° / 2) − 4.52', 'BD = 8 × tan 45° − 4.52 = 8 − 4.52']}
            answer="Bend Deduction = 3.48 mm"
          />
        }
        more={{
          title: '6.3 · Bend Allowance vs. Bend Deduction',
          body: (
            <div className="grid gap-3 sm:grid-cols-2">
              <Reveal>
                <div className="h-full rounded-2xl border border-blue-200 bg-blue-50/70 p-4">
                  <div className="font-mono text-[22px] font-black text-blue-700">BA</div>
                  <p className="mt-1">Calculates the <b>curved material length along the neutral axis</b>.</p>
                </div>
              </Reveal>
              <Reveal delay={0.08}>
                <div className="h-full rounded-2xl border border-red-200 bg-red-50/70 p-4">
                  <div className="font-mono text-[22px] font-black text-red-600">BD</div>
                  <p className="mt-1">Calculates the <b>amount subtracted from the total outside dimensions</b> to obtain the flat length.</p>
                </div>
              </Reveal>
              <p className="sm:col-span-2">They are related, but they represent different parts of the development calculation.</p>
            </div>
          ),
        }}
        takeaway="BD = 2(R + t)·tan(A/2) − BA. Subtract it from the sum of the outside dimensions to get the flat length — 3.48 mm for the handbook bend."
      />
    </>
  );
}
