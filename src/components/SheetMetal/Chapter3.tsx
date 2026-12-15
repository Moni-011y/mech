import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Calc, Formula, Slider, Stat, Topic } from './blocks';
import { BendSectionSvg } from './diagrams';
import { RangeBars } from './devDiagrams';
import { fmt } from './parts';

/* Handbook §3 — X, Y and Z factors, §4 — K-Factor */

const XYZ = [
  { label: 'X-Factor', sub: 'Outside set-back factor', lo: 0.3, hi: 0.5, color: 'linear-gradient(90deg,#2563eb,#3b82f6)' },
  { label: 'Y-Factor', sub: 'Inside set-back factor', lo: 0.5, hi: 0.7, color: 'linear-gradient(90deg,#0891b2,#06b6d4)' },
  { label: 'Z-Factor', sub: 'Bend allowance factor', lo: 0.7, hi: 0.9, color: 'linear-gradient(90deg,#4f46e5,#7c3aed)' },
];

const K_MATERIALS = [
  { name: 'Aluminium', lo: 0.33, hi: 0.33, color: 'linear-gradient(90deg,#94a3b8,#cbd5e1)' },
  { name: 'Mild steel', lo: 0.4, hi: 0.5, color: 'linear-gradient(90deg,#475569,#64748b)' },
  { name: 'Stainless steel', lo: 0.4, hi: 0.45, color: 'linear-gradient(90deg,#0e7490,#22d3ee)' },
];

function Important({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-[14.5px] leading-relaxed text-amber-900">
      <AlertTriangle size={19} className="mt-0.5 flex-none text-amber-600" />
      <div>{children}</div>
    </div>
  );
}

function KLab() {
  const [K, setK] = useState(0.44);
  const [t, setT] = useState(2);
  const [mat, setMat] = useState<string | null>(null);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="sm-card p-3">
          <BendSectionSvg R={2} t={t} K={K} show={{ neutral: true, kt: true, thickness: true }} flange={8} height={310} />
        </div>
        <div className="sm-card space-y-4 p-4">
          <div>
            <div className="mb-2 text-[12.5px] font-extrabold uppercase tracking-wider text-slate-500">Material preset (reference values)</div>
            <div className="flex flex-wrap gap-2">
              {K_MATERIALS.map((m) => (
                <button
                  key={m.name}
                  type="button"
                  className={`sm-chip ${mat === m.name ? 'is-on' : ''}`}
                  onClick={() => {
                    setMat(m.name);
                    setK(Math.round(((m.lo + m.hi) / 2) * 100) / 100);
                  }}
                >
                  {m.name} · {m.lo === m.hi ? m.lo.toFixed(2) : `${m.lo.toFixed(2)}–${m.hi.toFixed(2)}`}
                </button>
              ))}
            </div>
          </div>
          <Slider label="K-Factor" value={K} min={0.3} max={0.5} step={0.01} unit="" digits={2} onChange={(v) => { setK(v); setMat(null); }} />
          <Slider label="Material thickness t" value={t} min={1} max={4} step={0.5} onChange={setT} />
          <div className="rounded-xl bg-slate-900 px-4 py-3 font-mono text-[15px] text-slate-200">
            NA distance = K × t = {K.toFixed(2)} × {fmt(t, 1)} = <b className="text-cyan-300">{fmt(K * t)} mm</b>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="From inside surface" value={`${fmt(K * t)} mm`} tone="amber" />
            <Stat label="From outside surface" value={`${fmt((1 - K) * t)} mm`} />
          </div>
        </div>
      </div>
      <div className="sm-card p-4">
        <div className="mb-3 text-[13px] font-extrabold uppercase tracking-wider text-slate-500">Typical K-Factor shown in reference · your K is the dark marker</div>
        <RangeBars rows={K_MATERIALS.map((m) => ({ label: m.name, lo: m.lo, hi: m.hi, color: m.color }))} min={0.25} max={0.55} marker={K} />
      </div>
    </div>
  );
}

export default function Chapter3() {
  return (
    <>
      <Topic
        id="sm-3"
        num="3"
        title="X, Y and Z Factors"
        intro="X, Y and Z factors are used in certain sheet metal calculation methods to describe material behaviour and bend-related allowances."
        visual={
          <div className="space-y-4">
            <div className="sm-card p-4">
              <div className="mb-3 text-[13px] font-extrabold uppercase tracking-wider text-slate-500">Typical value in reference</div>
              <RangeBars rows={XYZ} />
            </div>
            <div className="sm-calc">
              <div className="grid grid-cols-3 bg-[#0b2545] px-4 py-2 text-[12px] font-extrabold uppercase tracking-wider text-white">
                <span>Factor</span>
                <span>Meaning</span>
                <span>Typical value</span>
              </div>
              {XYZ.map((r) => (
                <div key={r.label} className="grid grid-cols-3 border-t border-slate-100 px-4 py-2.5 text-[14.5px] text-slate-800">
                  <b>{r.label}</b>
                  <span>{r.sub}</span>
                  <span className="font-mono font-bold text-blue-700">
                    {r.lo.toFixed(1)}–{r.hi.toFixed(1)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        }
        explain={<p>The exact values depend on material, thickness, tooling and the bending process. In SolidWorks, K-Factor is commonly used to define the neutral-axis position for bend allowance calculations.</p>}
        more={{
          title: 'Important — these are not universal values',
          body: (
            <Important>
              Do not treat the listed factor ranges as universal values. Use the values specified by the manufacturing process, material supplier or
              validated shop-floor bend table.
            </Important>
          ),
        }}
        takeaway="X = outside set-back, Y = inside set-back, Z = bend allowance factor — always take the actual values from validated process data."
      />

      <Topic
        id="sm-4"
        num="4"
        title="K-Factor"
        intro={
          <>
            <b>K-Factor</b> is the ratio between the distance from the inside surface of the sheet to the neutral axis and the total material thickness. It
            indicates the approximate position of the neutral axis during bending.
          </>
        }
        formula={
          <Formula note="Where K is the K-Factor, NA distance is the distance from the inside surface to the neutral axis, and t is the material thickness.">
            <var>K</var> ={' '}
            <span className="sm-frac">
              <span>Distance from inside surface to NA</span>
              <span>
                Material thickness <var>t</var>
              </span>
            </span>
          </Formula>
        }
        visual={<KLab />}
        more={{
          title: '4.2 · Typical K-Factor values — read before using',
          body: (
            <div className="space-y-3">
              <div className="sm-calc">
                {K_MATERIALS.map((m) => (
                  <div key={m.name} className="sm-calc-row !font-sans">
                    <b className="w-40">{m.name}</b>
                    <span className="font-mono text-blue-700">{m.lo === m.hi ? m.lo.toFixed(2) : `${m.lo.toFixed(2)}–${m.hi.toFixed(2)}`}</span>
                  </div>
                ))}
              </div>
              <Important>
                These are indicative values, not universal manufacturing standards. Actual values should be established for the material, tooling and
                bending process.
              </Important>
            </div>
          ),
        }}
        exampleLabel="4.3 · Practical example"
        example={<Calc given={['Material thickness t = 2 mm', 'K-Factor K = 0.44']} steps={['Neutral Axis Distance = K × t', '= 0.44 × 2']} answer="Neutral axis ≈ 0.88 mm from the inside surface" />}
        takeaway="K tells you where the neutral axis sits: NA distance = K × t, measured from the inside surface."
      />
    </>
  );
}
