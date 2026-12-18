import { useState } from 'react';
import { Columns2, RotateCcw, X } from 'lucide-react';
import { getUploadedSolid } from '../../utils/gearlab/uploadedSolid';
import type { Issue, ModelDef, NumberParam, Params } from '../../utils/gearlab/types';
import { useGearLab } from './useGearLabStore';

function NumberField({ d, value, level, onChange }: { d: NumberParam; value: number; level?: Issue['level']; onChange: (v: number) => void }) {
  // Draft text only while the user is typing; otherwise show the stored value.
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? String(value);
  const setText = setDraft;
  const commit = (t: string) => {
    const n = Number(t.replace(',', '.'));
    if (t.trim() !== '' && Number.isFinite(n)) onChange(Math.min(d.max, Math.max(d.min, d.step >= 1 ? Math.round(n) : n)));
    setDraft(null);
  };
  const id = `gl-p-${d.key}`;
  return (
    <div className={`gl-field ${level === 'error' ? 'gl-field--error' : level === 'warning' ? 'gl-field--warn' : ''}`}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="gl-field-label" title={d.help}>
          {d.label}
          {d.symbol && <span className="gl-sym">{d.symbol}</span>}
        </label>
        <div className="flex items-center gap-1">
          <input
            id={id}
            type="number"
            inputMode="decimal"
            className="gl-num"
            value={text}
            min={d.min}
            max={d.max}
            step={d.step}
            onChange={(e) => {
              setText(e.target.value);
              const n = Number(e.target.value);
              if (e.target.value !== '' && Number.isFinite(n) && n >= d.min && n <= d.max) onChange(d.step >= 1 ? Math.round(n) : n);
            }}
            onBlur={(e) => commit(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && commit((e.target as HTMLInputElement).value)}
          />
          <span className="w-6 text-[10px] text-slate-400">{d.unit ?? ''}</span>
        </div>
      </div>
      <input type="range" className="gl-range" min={d.min} max={d.max} step={d.step} value={value} onChange={(e) => onChange(Number(e.target.value))} aria-label={d.label} />
      {d.help && <p className="mt-0.5 text-[10px] leading-snug text-slate-400">{d.help}</p>}
    </div>
  );
}

export default function ParamPanel({ def, params, issues }: { def: ModelDef; params: Params; issues: Issue[] }) {
  const setParam = useGearLab((s) => s.setParam);
  const resetParams = useGearLab((s) => s.resetParams);
  const levelFor = (key: string) => {
    const hits = issues.filter((i) => i.param === key);
    if (hits.some((h) => h.level === 'error')) return 'error';
    if (hits.some((h) => h.level === 'warning')) return 'warning';
    return undefined;
  };
  const groups: string[] = [];
  for (const p of def.params) if (!groups.includes(p.group ?? 'Parameters')) groups.push(p.group ?? 'Parameters');

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900">{def.name}</h2>
          <p className="text-[11px] leading-snug text-slate-500">{def.description}</p>
        </div>
        <button onClick={resetParams} className="gl-btn shrink-0" title="Reset this model to default values">
          <RotateCcw className="h-3.5 w-3.5" /> Defaults
        </button>
      </div>
      {def.id === 'upload' && <DrawingCompare />}
      {groups.map((g) => {
        const items = def.params.filter((p) => (p.group ?? 'Parameters') === g && (!p.visible || p.visible(params)));
        if (!items.length) return null;
        return (
          <section key={g}>
            <h3 className="gl-section-title">{g}</h3>
            <div className="flex flex-col gap-1.5">
              {items.map((d) => {
                if (d.kind === 'number') return <NumberField key={d.key} d={d} value={Number(params[d.key])} level={levelFor(d.key)} onChange={(v) => setParam(d.key, v)} />;
                if (d.kind === 'select')
                  return (
                    <div key={d.key} className="gl-field">
                      <label className="gl-field-label" htmlFor={`gl-p-${d.key}`}>
                        {d.label}
                      </label>
                      <select id={`gl-p-${d.key}`} className="gl-select" value={String(params[d.key])} onChange={(e) => setParam(d.key, e.target.value)}>
                        {d.options.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                return (
                  <label key={d.key} className="gl-field flex cursor-pointer items-center justify-between gap-2">
                    <span className="gl-field-label">{d.label}</span>
                    <input type="checkbox" className="h-4 w-4 accent-blue-600" checked={params[d.key] === true} onChange={(e) => setParam(d.key, e.target.checked)} />
                  </label>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/** The uploaded drawing next to the 3D viewer, to compare drawing and model. */
function DrawingCompare() {
  const [big, setBig] = useState(false);
  const url = getUploadedSolid()?.drawingUrl;
  if (!url) return null;
  return (
    <section>
      <h3 className="gl-section-title">Original drawing</h3>
      <img src={url} alt="Uploaded drawing" className="w-full cursor-zoom-in rounded border border-slate-200" onClick={() => setBig(true)} />
      <button className="gl-btn mt-1" onClick={() => setBig(true)}>
        <Columns2 className="h-3.5 w-3.5" /> Side by side with the model
      </button>
      {big && (
        <div className="fixed inset-y-0 left-0 z-50 flex w-[34vw] min-w-[260px] flex-col gap-2 overflow-auto border-r border-slate-300 bg-white p-3 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-800">Original drawing | 3D model (right)</span>
            <button className="gl-btn" onClick={() => setBig(false)}><X className="h-3.5 w-3.5" /> Close</button>
          </div>
          <img src={url} alt="Uploaded drawing, large" className="w-full rounded border border-slate-200" />
        </div>
      )}
    </section>
  );
}
