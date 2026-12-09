import { useCallback, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { fmt, type ToleranceValues } from './bilateralMath';

const round = (n: number) => Math.round(n * 1e6) / 1e6;

export type LimitStyle = 'stacked' | 'single';

// editable lower / upper limit; derives the values the 3D scene needs (mid-size ± half the range)
export function useLimitInputs(initial: { lower: number; upper: number }) {
  const [inputs, setInputs] = useState({ lower: String(initial.lower), upper: String(initial.upper) });
  const [limits, setLimits] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  const setField = useCallback(
    (field: 'lower' | 'upper', raw: string) => {
      const next = { ...inputs, [field]: raw };
      setInputs(next);
      const lo = parseFloat(next.lower);
      const up = parseFloat(next.upper);
      if (Number.isNaN(lo) || Number.isNaN(up)) return setError('Enter valid numbers for both limits.');
      if (lo <= 0) return setError('Limits must be greater than 0.');
      if (up <= lo) return setError('The upper limit must be greater than the lower limit.');
      setError(null);
      setLimits({ lower: lo, upper: up });
    },
    [inputs],
  );

  const reset = useCallback(() => {
    setInputs({ lower: String(initial.lower), upper: String(initial.upper) });
    setLimits(initial);
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mid = round((limits.lower + limits.upper) / 2);
  const half = round((limits.upper - limits.lower) / 2);
  const values: ToleranceValues = { nominal: mid, upper: half, lower: half };
  return { inputs, limits, values, error, setField, reset };
}

export function limitNotation(lower: number, upper: number, style: LimitStyle) {
  return style === 'stacked' ? `${fmt(upper)} / ${fmt(lower)} mm` : `${fmt(lower)} – ${fmt(upper)} mm`;
}

export function LimitTable({ limits, style }: { limits: { lower: number; upper: number }; style: LimitStyle }) {
  const rows = [
    { label: 'Lower Limit', value: `${fmt(limits.lower)} mm`, tone: 'text-rose-600' },
    { label: 'Upper Limit', value: `${fmt(limits.upper)} mm`, tone: 'text-emerald-700' },
    { label: 'Tolerance (Upper − Lower)', value: `${fmt(round(limits.upper - limits.lower))} mm`, tone: 'text-amber-700' },
    { label: 'Mid-size (reference)', value: `${fmt(round((limits.lower + limits.upper) / 2))} mm`, tone: 'text-blue-700' },
  ];
  return (
    <div className="bg-white border border-blue-100 rounded-2xl shadow-md overflow-hidden">
      <div className="px-5 py-3.5 bg-gradient-to-r from-blue-700 to-blue-600 flex items-center justify-between gap-2">
        <span className="text-white text-sm font-bold">Dimension Table</span>
        <span className="text-[11px] font-mono font-bold text-blue-100">{limitNotation(limits.lower, limits.upper, style)}</span>
      </div>
      <table className="w-full text-sm">
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.label} className={i % 2 ? 'bg-slate-50/70' : 'bg-white'}>
              <th className="text-left font-semibold text-slate-600 px-5 py-3">{r.label}</th>
              <td className={`text-right font-mono font-extrabold px-5 py-3 ${r.tone}`}>{r.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const inputCls =
  'mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-400';

export function LimitInputs({
  inputs,
  onChange,
  error,
  onReset,
}: {
  inputs: { lower: string; upper: string };
  onChange: (f: 'lower' | 'upper', v: string) => void;
  error: string | null;
  onReset: () => void;
}) {
  return (
    <div className="bg-white border border-blue-100 rounded-2xl shadow-md overflow-hidden">
      <div className="px-5 py-3.5 bg-gradient-to-r from-blue-700 to-blue-600 flex items-center justify-between gap-2">
        <span className="text-white text-sm font-bold">Interactive Demonstration</span>
        <button
          type="button"
          onClick={onReset}
          className="text-[11px] font-semibold text-blue-50 bg-white/15 hover:bg-white/25 transition px-2.5 py-1 rounded-full flex items-center gap-1"
        >
          <RotateCcw size={12} /> Reset
        </button>
      </div>
      <div className="p-5 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-semibold text-slate-600">Lower limit (mm)</span>
            <input type="number" step="0.01" value={inputs.lower} onChange={(e) => onChange('lower', e.target.value)} onWheel={(e) => e.currentTarget.blur()} className={inputCls} />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-600">Upper limit (mm)</span>
            <input type="number" step="0.01" value={inputs.upper} onChange={(e) => onChange('upper', e.target.value)} onWheel={(e) => e.currentTarget.blur()} className={inputCls} />
          </label>
        </div>
        <p className="text-[11px] text-slate-500 leading-relaxed">
          Type the two limits exactly as the drawing gives them — the zone is drawn between them, with the mid-size shown only as a reference.
        </p>
        {error && <div className="text-[11px] font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
      </div>
    </div>
  );
}
