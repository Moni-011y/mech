import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Calculator, Lightbulb, Zap } from 'lucide-react';

const MicrometerScene = lazy(() => import('./MicrometerScene'));

const FONT = { fontFamily: 'Inter, system-ui, sans-serif' } as const;
const EXAMPLE = { basic: '50', plus: '0.05', minus: '0.05' };

/** trims trailing zeros: 50.050 -> 50.05, 50.000 -> 50 */
const fmt = (n: number, dp = 3) => String(Number(n.toFixed(dp)));

function Gears() {
  // faint blueprint gears behind the model (top-right of the hero)
  const gear = (cx: number, cy: number, r: number, teeth: number) => {
    const pts: string[] = [];
    for (let i = 0; i < teeth * 2; i++) {
      const a = (i / (teeth * 2)) * Math.PI * 2;
      const rr = i % 2 ? r : r * 1.14;
      const a2 = a + Math.PI / (teeth * 2);
      pts.push(`${cx + Math.cos(a) * rr},${cy + Math.sin(a) * rr}`, `${cx + Math.cos(a2) * rr},${cy + Math.sin(a2) * rr}`);
    }
    return (
      <g key={`${cx}-${cy}`}>
        <polygon points={pts.join(' ')} />
        <circle cx={cx} cy={cy} r={r * 0.62} />
        <circle cx={cx} cy={cy} r={r * 0.22} />
      </g>
    );
  };
  return (
    <svg viewBox="0 0 400 300" className="pointer-events-none absolute right-0 top-0 h-[85%] w-auto opacity-[0.22]" aria-hidden>
      <g fill="none" stroke="#3b82f6" strokeWidth="2">
        {gear(300, 90, 70, 16)}
        {gear(195, 70, 42, 12)}
        {gear(355, 215, 48, 12)}
      </g>
    </svg>
  );
}

function NumField({
  label, value, onChange, inputRef,
}: { label: string; value: string; onChange: (v: string) => void; inputRef?: React.Ref<HTMLInputElement> }) {
  return (
    <label className="block min-w-0 flex-1">
      <span className="mb-1.5 block text-[13px] font-semibold uppercase tracking-wide text-slate-700">{label}</span>
      <input
        ref={inputRef}
        type="number"
        inputMode="decimal"
        step="0.01"
        min="0"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-lg font-semibold text-slate-900 shadow-[inset_0_1px_2px_rgba(15,23,42,0.06)] outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
      />
    </label>
  );
}

export default function ToleranceCalculatorSection() {
  const [basic, setBasic] = useState(EXAMPLE.basic);
  const [plus, setPlus] = useState(EXAMPLE.plus);
  const [minus, setMinus] = useState(EXAMPLE.minus);
  const firstInput = useRef<HTMLInputElement>(null);

  const b = parseFloat(basic);
  const p = parseFloat(plus);
  const m = parseFloat(minus);
  const valid = Number.isFinite(b) && b > 0 && Number.isFinite(p) && p >= 0 && Number.isFinite(m) && m >= 0;
  const upper = valid ? b + p : NaN;
  const lower = valid ? b - m : NaN;
  const total = valid ? upper - lower : NaN;

  // the slider knob is a "measured size" read by the micrometer
  const [measured, setMeasured] = useState(50);
  useEffect(() => {
    if (valid) setMeasured(b);
  }, [b, p, m, valid]);

  const span = valid && total > 0 ? total : 1;
  const pct = (v: number) => Math.min(100, Math.max(0, ((v - lower) / span) * 100));
  const inTol = valid && measured >= lower - 1e-9 && measured <= upper + 1e-9;

  const label = useMemo(() => {
    if (!valid) return '— mm';
    return p === m ? `${fmt(b)} ± ${fmt(p)} mm` : `${fmt(b)} +${fmt(p)} / −${fmt(m)} mm`;
  }, [valid, b, p, m]);

  const isExample = basic === EXAMPLE.basic && plus === EXAMPLE.plus && minus === EXAMPLE.minus;
  const loadExample = () => { setBasic(EXAMPLE.basic); setPlus(EXAMPLE.plus); setMinus(EXAMPLE.minus); };

  return (
    <section
      className="relative overflow-hidden rounded-[28px] border border-sky-100 bg-gradient-to-br from-[#f3f8ff] via-[#eaf3ff] to-[#dfeeff] p-5 sm:p-8"
      style={FONT}
    >
      {/* blueprint grid + diagonal light streaks */}
      <div
        className="pointer-events-none absolute inset-0 opacity-50"
        style={{
          backgroundImage: 'linear-gradient(#d6e6fa 1px, transparent 1px), linear-gradient(90deg, #d6e6fa 1px, transparent 1px)',
          backgroundSize: '34px 34px',
          maskImage: 'linear-gradient(180deg, rgba(0,0,0,.9), rgba(0,0,0,.25))',
        }}
      />
      <div className="pointer-events-none absolute -left-10 top-6 h-[2px] w-56 -rotate-[32deg] bg-gradient-to-r from-transparent via-blue-500 to-transparent" />

      {/* ───────── HERO ───────── */}
      <div className="relative grid items-center gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
        <div className="space-y-4 py-2">
          <div className="text-[12px] font-semibold uppercase tracking-[0.14em] text-blue-600">Fundamental&nbsp; Mathematical&nbsp; Relationship</div>
          <h2 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#0b1b3f]">Tolerance Calculator</h2>
          <p className="max-w-md text-lg leading-snug text-slate-600">Understand and calculate dimensional tolerance with precision.</p>
          <div className="h-[3px] w-24 rounded-full bg-gradient-to-r from-blue-600 to-sky-300" />
          <div className="inline-flex items-center gap-3 rounded-2xl border border-white bg-white/70 px-5 py-3 text-[15px] font-medium text-slate-800 shadow-[0_8px_26px_-12px_rgba(43,125,233,0.5)] backdrop-blur">
            <Lightbulb className="h-6 w-6 text-sky-500" fill="#bae6fd" />
            Tolerance = Maximum Limit − Minimum Limit
          </div>
        </div>

        <div className="relative h-[300px] sm:h-[380px] lg:h-[400px]">
          <Gears />
          <Suspense fallback={<div className="grid h-full place-items-center text-sm font-semibold text-blue-600">Loading 3D model…</div>}>
            <MicrometerScene label={label} reading={valid ? measured : 0} inTolerance={inTol} />
          </Suspense>
          <div className="pointer-events-none absolute bottom-1 right-2 rounded-md bg-white/80 px-2 py-0.5 text-[10px] font-bold tracking-wide text-blue-700">DRAG TO ROTATE</div>
        </div>
      </div>

      {/* ───────── CARDS ───────── */}
      <div className="relative mt-4 grid gap-6 lg:grid-cols-2">
        {/* Worked example */}
        <div className="lx-glow lx-glow-white overflow-hidden rounded-3xl">
          <div className="flex items-center justify-between gap-3 pr-4">
            <div
              className="flex items-center gap-3 bg-gradient-to-r from-[#0b3a8c] to-[#1f63d6] py-3 pl-5 pr-14 text-lg font-bold text-white shadow-md"
              style={{ clipPath: 'polygon(0 0, 100% 0, 86% 100%, 0 100%)' }}
            >
              <BookOpen className="h-6 w-6" />
              Worked Example
            </div>
            <button
              type="button"
              onClick={loadExample}
              className="rounded-full border border-blue-100 bg-white px-4 py-1.5 text-[15px] font-medium text-slate-800 shadow-sm transition hover:border-blue-300 hover:text-blue-700"
              title="Load this example into the calculator"
            >
              Chapter 9 Example
            </button>
          </div>

          <div className="space-y-3 p-4 sm:p-5">
            <div className="rounded-2xl border border-slate-100 bg-white/80 p-4 text-center shadow-sm">
              <div className="text-sm font-semibold uppercase tracking-wide text-blue-700">Specified Drawing Dimension</div>
              <div className="mx-auto mt-3 w-fit rounded-xl border border-sky-200 bg-gradient-to-b from-sky-50 to-sky-100 px-10 sm:px-16 py-2 text-3xl sm:text-4xl font-extrabold text-[#0b2a6b] shadow-[0_0_18px_rgba(56,168,255,0.35)]">
                50 <span className="mx-2">±</span> 0.05 <span className="text-2xl">mm</span>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-100 bg-white/80 p-4 text-center shadow-sm">
                <div className="text-sm font-semibold uppercase tracking-wide text-slate-800">Maximum Size</div>
                <div className="mt-2 text-xl sm:text-2xl font-semibold text-slate-900">
                  50 + 0.05 = <span className="font-extrabold text-blue-600">50.05 mm</span>
                </div>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-white/80 p-4 text-center shadow-sm">
                <div className="text-sm font-semibold uppercase tracking-wide text-slate-800">Minimum Size</div>
                <div className="mt-2 text-xl sm:text-2xl font-semibold text-slate-900">
                  50 − 0.05 = <span className="font-extrabold text-blue-600">49.95 mm</span>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-100 bg-sky-50/80 px-4 py-3 shadow-sm">
              <span className="flex items-center gap-3 text-lg font-medium text-slate-900">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-blue-600 text-white shadow"><Calculator className="h-6 w-6" /></span>
                Tolerance Calculation:
              </span>
              <span className="text-xl font-semibold text-slate-900">
                50.05 − 49.95 = <span className="font-extrabold text-blue-600">0.10 mm</span>
              </span>
            </div>
          </div>
        </div>

        {/* Interactive calculator */}
        <div className="lx-glow lx-glow-white overflow-hidden rounded-3xl">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
            <div className="flex items-center gap-3 text-lg font-bold text-[#0b1b3f]">
              <Zap className="h-7 w-7 text-blue-600" fill="#2563eb" />
              Interactive Tolerance Calculator
            </div>
            <button
              type="button"
              onClick={() => firstInput.current?.focus()}
              className="rounded-full border border-blue-100 bg-sky-50 px-4 py-1.5 text-sm font-medium text-slate-800 shadow-sm transition hover:border-blue-300 hover:text-blue-700"
            >
              Try custom values
            </button>
          </div>

          <div className="space-y-5 p-4 sm:p-5">
            <div className="flex items-end gap-2 sm:gap-3">
              <NumField label="Basic size (mm)" value={basic} onChange={setBasic} inputRef={firstInput} />
              <span className="pb-3 text-slate-300">-</span>
              <NumField label="+ Tol (+mm)" value={plus} onChange={setPlus} />
              <span className="pb-3 text-slate-300">-</span>
              <NumField label="− Tol (−mm)" value={minus} onChange={setMinus} />
            </div>

            {!valid && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                Enter a basic size above 0 and tolerances of 0 or more.
              </div>
            )}

            {/* limit bar */}
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[15px] text-slate-800">
                <span>Lower Limit: <b className="font-semibold">{valid ? lower.toFixed(3) : '—'} mm</b></span>
                <span className="text-blue-600">
                  {measured !== b && valid ? 'Measured' : 'Nominal'}:{' '}
                  <b className="text-lg font-extrabold">{valid ? measured.toFixed(3) : '—'}</b> mm
                </span>
                <span>Upper Limit: <b className="font-semibold">{valid ? upper.toFixed(3) : '—'} mm</b></span>
              </div>

              <div className="relative mt-3 h-10">
                <div className="absolute inset-x-0 top-3 h-4 rounded-full bg-gradient-to-r from-amber-400 via-emerald-300 to-teal-400 shadow-[0_0_14px_rgba(45,212,191,0.45)]" />
                {/* ticks */}
                {[0, 16.6, 33.3, 66.6, 83.3, 100].map((t) => (
                  <span key={t} className="absolute top-8 h-1.5 w-px bg-slate-400" style={{ left: `${t}%` }} />
                ))}
                {valid && (
                  <span className="absolute top-7 h-3 w-0.5 -translate-x-1/2 bg-blue-600" style={{ left: `${pct(b)}%` }} title="Nominal" />
                )}
                <div
                  className="pointer-events-none absolute top-0.5 h-9 w-3.5 -translate-x-1/2 rounded-md border-2 border-white bg-blue-700 shadow-[0_0_10px_rgba(29,78,216,0.6)]"
                  style={{ left: `${valid ? pct(measured) : 50}%` }}
                />
                <input
                  type="range"
                  aria-label="Measured size"
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  min={valid ? lower : 0}
                  max={valid ? upper : 1}
                  step={valid && total > 0 ? total / 200 : 0.001}
                  value={valid ? measured : 0.5}
                  disabled={!valid || total <= 0}
                  onChange={(e) => setMeasured(parseFloat(e.target.value))}
                />
              </div>
              <p className="mt-1 text-xs text-slate-500">Drag the marker to change the size the micrometer reads. Any reading between the limits is acceptable.</p>
            </div>

            {/* result tiles */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-amber-200 bg-gradient-to-b from-amber-50 to-orange-100/70 px-3 py-3 text-center shadow-[0_6px_18px_-8px_rgba(245,158,11,0.55)]">
                <div className="text-sm font-semibold uppercase tracking-wide text-slate-700">Min Limit</div>
                <div className="mt-1 text-2xl font-extrabold text-amber-700">{valid ? lower.toFixed(3) : '—'} <span className="text-lg">mm</span></div>
              </div>
              <div className="rounded-2xl border border-teal-200 bg-gradient-to-b from-teal-50 to-emerald-100/70 px-3 py-3 text-center shadow-[0_6px_18px_-8px_rgba(20,184,166,0.55)]">
                <div className="text-sm font-semibold uppercase tracking-wide text-slate-700">Max Limit</div>
                <div className="mt-1 text-2xl font-extrabold text-teal-700">{valid ? upper.toFixed(3) : '—'} <span className="text-lg">mm</span></div>
              </div>
              <div className="rounded-2xl border-2 border-sky-300 bg-gradient-to-b from-sky-50 to-blue-100/70 px-3 py-3 text-center shadow-[0_0_20px_rgba(56,168,255,0.45)]">
                <div className="text-sm font-semibold uppercase tracking-wide text-blue-700">Total Tol</div>
                <div className="mt-1 text-2xl font-extrabold text-blue-700">{valid ? total.toFixed(3) : '—'} <span className="text-lg">mm</span></div>
              </div>
            </div>

            {!isExample && valid && (
              <p className="text-sm text-slate-600">
                Tolerance = {upper.toFixed(3)} − {lower.toFixed(3)} = <b className="text-blue-700">{total.toFixed(3)} mm</b>{' '}
                ({p === m ? 'equal bilateral' : p === 0 || m === 0 ? 'unilateral' : 'unequal bilateral'} tolerance)
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="pointer-events-none relative mx-auto mt-6 flex w-fit gap-1.5" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => <span key={i} className="h-1 w-4 -skew-x-[30deg] bg-blue-600" />)}
        <span className="h-1 w-16 -skew-x-[30deg] bg-blue-600" />
      </div>
    </section>
  );
}
