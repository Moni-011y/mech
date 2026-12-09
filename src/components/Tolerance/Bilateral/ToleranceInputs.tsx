import { RotateCcw } from 'lucide-react';
import type { ToleranceField } from './bilateralMath';

interface Props {
  inputs: { nominal: string; upper: string; lower: string };
  onChange: (field: ToleranceField, raw: string) => void;
  error: string | null;
  onReset: () => void;
  equalToggle?: { checked: boolean; onChange: (on: boolean) => void };
  note?: string;
  lockedField?: 'upper' | 'lower';
}

const inputCls =
  'w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-400';

function Field({
  label,
  hint,
  value,
  disabled,
  onChange,
}: {
  label: string;
  hint?: string;
  value: string;
  disabled?: boolean;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-slate-600">
        {label} {hint && <span className="font-normal text-slate-400">· {hint}</span>}
      </span>
      <input
        type="number"
        step="0.01"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onWheel={(e) => e.currentTarget.blur()}
        className={`mt-1 ${inputCls} ${disabled ? 'opacity-60' : ''}`}
      />
    </label>
  );
}

export default function ToleranceInputs({ inputs, onChange, error, onReset, equalToggle, note, lockedField }: Props) {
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
        <Field label="Nominal dimension (mm)" value={inputs.nominal} onChange={(v) => onChange('nominal', v)} />
        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Positive deviation (+)"
            hint={lockedField === 'upper' ? 'fixed at 0' : 'mm'}
            value={inputs.upper}
            disabled={lockedField === 'upper'}
            onChange={(v) => onChange('upper', v)}
          />
          <Field
            label="Negative deviation (−)"
            hint={lockedField === 'lower' ? 'fixed at 0' : 'enter as positive'}
            value={inputs.lower}
            disabled={equalToggle?.checked || lockedField === 'lower'}
            onChange={(v) => onChange('lower', v)}
          />
        </div>

        {equalToggle && (
          <label className="flex items-center gap-2.5 rounded-lg border border-blue-100 bg-blue-50/60 px-3 py-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={equalToggle.checked}
              onChange={(e) => equalToggle.onChange(e.target.checked)}
              className="h-4 w-4 accent-blue-600"
            />
            <span className="text-xs font-semibold text-slate-700">Keep both deviations equal automatically</span>
          </label>
        )}

        {note && <p className="text-[11px] text-slate-500 leading-relaxed">{note}</p>}

        {error && (
          <div className="text-[11px] font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>
        )}
      </div>
    </div>
  );
}
