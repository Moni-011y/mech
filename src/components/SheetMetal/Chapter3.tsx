import { useState } from 'react';
import { AlertTriangle, Check, X } from 'lucide-react';
import { Calc, Formula, Slider, Stat, Topic } from './blocks';
import { BendSectionSvg, KFactorChart, K_TABLE } from './diagrams';
import { bendAllowance } from './sheetGeometry';
import { fmt } from './parts';

function KLab() {
  const [t, setT] = useState(2);
  const [d, setD] = useState(0.88);
  const dd = Math.min(d, t);
  const K = dd / t;
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div className="sm-card p-3">
        <BendSectionSvg R={2} t={t} K={K} show={{ neutral: true, kt: true, thickness: true }} flange={7} height={300} />
      </div>
      <div className="sm-card space-y-4 p-4">
        <Slider label="Material thickness t" value={t} min={1} max={6} step={0.5} onChange={(v) => { setT(v); setD((x) => Math.min(x, v)); }} />
        <Slider label="Inside surface → neutral axis" value={dd} min={0} max={t} step={0.02} digits={2} onChange={setD} />
        <div className="rounded-xl bg-slate-900 px-4 py-3 font-mono text-[15px] text-slate-200">
          K = {fmt(dd)} / {fmt(t, 1)} = <b className="text-amber-300">{K.toFixed(2)}</b>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Stat label="K × t" value={`${fmt(K * t)} mm`} tone="amber" />
          <Stat label="BA (R 2, 90°)" value={`${fmt(bendAllowance(90, 2, K, t))} mm`} tone="ink" />
        </div>
        <p className="text-[13px] text-slate-500">K = 0 puts the neutral axis on the inside surface, K = 1 on the outside surface; it lies inside the material.</p>
      </div>
    </div>
  );
}

function KCompare() {
  const [K, setK] = useState(0.44);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div className="sm-card p-3">
          <div className="px-2 pb-1 text-[13px] font-extrabold text-slate-700">Bend allowance vs K-factor · t = 2 mm · R = 2 mm · 90°</div>
          <KFactorChart K={K} onK={setK} />
          <div className="px-2 text-[12px] text-slate-500">Click or drag on the chart to change K. Hover a point for its value.</div>
        </div>
        <div className="sm-card space-y-4 p-4">
          <Slider label="K-factor" value={K} min={0.3} max={0.5} step={0.01} unit="" digits={2} onChange={setK} />
          <div className="flex flex-wrap gap-2">
            {K_TABLE.map((r) => (
              <button key={r.K} type="button" className={`sm-chip ${Math.abs(K - r.K) < 0.001 ? 'is-on' : ''}`} onClick={() => setK(r.K)}>
                K = {r.K.toFixed(2)}
              </button>
            ))}
          </div>
          <div className="rounded-xl bg-slate-900 px-4 py-3 font-mono text-[14px] leading-relaxed text-slate-200">
            BA = (π/2) × (R + K·t)
            <br />= 1.5708 × (2 + {K.toFixed(2)} × 2)
            <br />= <b className="text-cyan-300">{fmt(bendAllowance(90, 2, K, 2))} mm</b>
          </div>
          <Stat label="Change vs K = 0.44" value={`${bendAllowance(90, 2, K, 2) - bendAllowance(90, 2, 0.44, 2) >= 0 ? '+' : ''}${fmt(bendAllowance(90, 2, K, 2) - bendAllowance(90, 2, 0.44, 2))} mm per bend`} tone="ink" />
        </div>
      </div>
      <div className="overflow-x-auto sm-card">
        <table className="w-full min-w-[460px] text-left text-[14.5px]">
          <thead>
            <tr className="bg-slate-50 text-[12px] uppercase tracking-wider text-slate-500">
              <th className="px-4 py-2.5">K-factor</th>
              <th className="px-4 py-2.5">Bend allowance (handbook table)</th>
              <th className="px-4 py-2.5">Bend allowance from the formula</th>
            </tr>
          </thead>
          <tbody>
            {K_TABLE.map((r) => {
              const calc = bendAllowance(90, 2, r.K, 2);
              const off = Math.abs(calc - r.pdf) > 0.02;
              return (
                <tr key={r.K} className={`border-t border-slate-100 ${Math.abs(K - r.K) < 0.001 ? 'bg-blue-50/60' : ''}`}>
                  <td className="px-4 py-2.5 font-mono font-extrabold text-slate-900">{r.K.toFixed(2)}</td>
                  <td className="px-4 py-2.5 font-mono">{r.pdf.toFixed(2)} mm</td>
                  <td className="px-4 py-2.5 font-mono font-bold text-blue-700">
                    {fmt(calc)} mm {off && <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-[11.5px] font-extrabold text-amber-800">check</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-[13.5px] leading-relaxed text-amber-900">
        <AlertTriangle size={17} className="mt-0.5 flex-none" />
        <span>
          Accuracy note: with BA = (π/2)(R + K·t), K = 0.30 gives (π/2) × 2.60 = <b>4.08 mm</b>. The handbook table lists 4.24 mm for this row; the
          other three rows agree with the formula. The chart plots the formula values (the dashed hollow marker shows the table value).
        </span>
      </div>
    </div>
  );
}

export default function Chapter3() {
  return (
    <>
      <Topic
        id="sm-3-1"
        num="3.1"
        title="K-Factor"
        intro={
          <>
            Before learning bend allowance, we need to understand the factors used in sheet metal calculations. The <b>K-factor</b> is the ratio between
            the distance from the inside surface to the neutral axis and the total material thickness.
          </>
        }
        explain={<p>It describes where the neutral axis sits within the thickness: the larger K is, the further the neutral axis is from the inside surface.</p>}
        why="This value is used to calculate the bend allowance — and through it, the flat pattern."
        visual={<KLab />}
        formula={
          <Formula>
            <var>K</var> ={' '}
            <span className="sm-frac">
              <span>Distance from inside surface to neutral axis</span>
              <span>
                <var>t</var>
              </span>
            </span>
          </Formula>
        }
        example={
          <Calc
            given={['Material thickness t = 2 mm', 'Distance from inside surface to neutral axis = 0.88 mm']}
            steps={['K = 0.88 / 2']}
            answer="K = 0.44"
          />
        }
        application="Fabricators and CAD users set the K-factor for each material, thickness and bend radius combination they use, so that the flat patterns they cut bend to the right size."
        takeaway="K = (inside surface → neutral axis) / t. With t = 2 mm and 0.88 mm, K = 0.44."
      />

      <Topic
        id="sm-3-2"
        num="3.2"
        title="What are X, Y and Z Factors?"
        intro={
          <>
            <b>An important engineering clarification:</b> X, Y and Z factors do <b>not</b> have one universally accepted definition across sheet metal
            engineering software and manufacturing standards.
          </>
        }
        explain={<p>Different organizations may use these names for different bend calculation parameters.</p>}
        visual={
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <Check size={20} className="text-emerald-600" />
              <div className="mt-1 text-[15px] font-extrabold text-slate-900">Explain K-factor as the standard neutral-axis ratio.</div>
            </div>
            <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4">
              <Check size={20} className="text-blue-600" />
              <div className="mt-1 text-[15px] font-extrabold text-slate-900">Explain X/Y/Z factors only after identifying the specific software or company convention.</div>
            </div>
            <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4">
              <X size={20} className="text-red-600" />
              <div className="mt-1 text-[15px] font-extrabold text-slate-900">Avoid presenting arbitrary X/Y/Z values as universal engineering constants.</div>
            </div>
          </div>
        }
        why="Using an X, Y or Z value from one system inside another can silently produce a wrong flat pattern; the K-factor has one meaning everywhere."
        application="When a vendor's bend table or software mentions X, Y or Z factors, check that system's own documentation for what each one means before using the values."
        takeaway="K-factor is the standard neutral-axis ratio; X, Y and Z are software- or company-specific names with no universal definition or values."
      />

      <Topic
        id="sm-3-3"
        num="3.3"
        title="How K-Factor Affects the Flat Pattern"
        intro="A change in K-factor changes the calculated neutral-axis position and therefore changes the bend allowance."
        explain={<p>For thickness = 2 mm, inside radius = 2 mm and bend angle = 90°, compare the bend allowance for four K-factors.</p>}
        why="Every bend on a part adds its bend allowance to the flat length, so a wrong K-factor makes every flat pattern — and every finished part — the wrong size."
        visual={<KCompare />}
        formula={
          <Formula>
            BA = <var>θ</var> × (<var>R</var> + <var>K</var> × <var>t</var>) &nbsp;&nbsp;
            <span className="text-[0.7em] text-slate-500">(θ in radians; 90° = π/2)</span>
          </Formula>
        }
        application="Shops verify the K-factor by bending a test strip, measuring the result and adjusting the value until the calculated flat pattern matches the real part."
        takeaway="Higher K → neutral axis further out → larger bend allowance. Selecting an appropriate K-factor is important."
      />
    </>
  );
}
