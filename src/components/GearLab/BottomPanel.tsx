import { useMemo, useState } from 'react';
import { CircleAlert, CircleCheck, Columns2, Download, FileJson, Info, Save, Trash2, TriangleAlert, Upload } from 'lucide-react';
import type * as THREE from 'three';
import { MODEL_BY_ID } from '../../utils/gearlab/registry';
import type { CalcResult, InfoRow, ModelDef, Params } from '../../utils/gearlab/types';
import { exportGLB, exportJSON, exportOBJ, exportSTL } from '../../utils/gearlab/exporters';
import { useGearLab } from './useGearLabStore';
import CadExportPanel from './CadExportPanel';

type Tab = 'calc' | 'checks' | 'export' | 'compare';

const fmtVal = (r: InfoRow) => (typeof r.value === 'number' ? (Number.isFinite(r.value) ? r.value.toFixed(r.digits ?? 2) : '—') : r.value);

function CalcTable({ calc }: { calc: CalcResult }) {
  return (
    <div className="gl-calc-grid">
      {calc.info.map((r, i) => (
        <div key={i} className="gl-calc-row" title={r.formula}>
          <div className="min-w-0">
            <div className="truncate text-[11px] text-slate-500">
              {r.label} {r.symbol && <span className="gl-sym">{r.symbol}</span>}
            </div>
            {r.formula && <div className="truncate font-mono text-[10px] text-slate-400">{r.formula}</div>}
          </div>
          <div className="shrink-0 text-right font-mono text-[12px] font-bold text-slate-900">
            {fmtVal(r)} <span className="text-[10px] font-medium text-slate-400">{r.unit}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function Checks({ calc }: { calc: CalcResult }) {
  const order = { error: 0, warning: 1, info: 2 } as const;
  const issues = [...calc.issues].sort((a, b) => order[a.level] - order[b.level]);
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div className="flex flex-col gap-1.5">
        <h4 className="gl-section-title">Validation</h4>
        {issues.length === 0 && (
          <div className="gl-issue gl-issue--ok">
            <CircleCheck className="h-4 w-4 shrink-0" /> All checks passed for this configuration.
          </div>
        )}
        {issues.map((i, k) => (
          <div key={k} className={`gl-issue gl-issue--${i.level}`}>
            {i.level === 'error' ? <CircleAlert className="h-4 w-4 shrink-0" /> : i.level === 'warning' ? <TriangleAlert className="h-4 w-4 shrink-0" /> : <Info className="h-4 w-4 shrink-0" />}
            <span>{i.message}</span>
          </div>
        ))}
      </div>
      <div>
        <h4 className="gl-section-title">Assumptions</h4>
        <ul className="list-disc space-y-1 pl-4 text-[11px] leading-snug text-slate-600">
          {calc.assumptions.map((a, i) => (
            <li key={i}>{a}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function ExportTab({ def, params, getModel, stale }: { def: ModelDef; params: Params; getModel: () => THREE.Object3D | null; stale: boolean }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const base = `${def.id}-${new Date().toISOString().slice(0, 10)}`;
  const run = async (kind: 'stl' | 'glb' | 'obj') => {
    const m = getModel();
    if (!m) return;
    setBusy(true);
    try {
      if (kind === 'stl') exportSTL(m, base);
      else if (kind === 'obj') exportOBJ(m, base);
      else await exportGLB(m, base);
      setMsg(`${kind.toUpperCase()} exported: ${base}.${kind}`);
    } catch (e) {
      setMsg(`Export failed: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <button className="gl-btn gl-btn--primary" disabled={busy || stale} onClick={() => run('stl')}>
            <Download className="h-3.5 w-3.5" /> STL (binary, mm)
          </button>
          <button className="gl-btn gl-btn--primary" disabled={busy || stale} onClick={() => run('glb')}>
            <Download className="h-3.5 w-3.5" /> GLB (glTF 2.0)
          </button>
          <button className="gl-btn gl-btn--primary" disabled={busy || stale} onClick={() => run('obj')}>
            <Download className="h-3.5 w-3.5" /> OBJ (mm)
          </button>
          <button className="gl-btn" onClick={() => exportJSON({ app: 'Lasak Edu Gear Lab', model: def.id, params }, `${base}-config`)}>
            <FileJson className="h-3.5 w-3.5" /> Config JSON
          </button>
        </div>
        <CadExportPanel def={def} params={params} stale={stale} />
        {stale && <p className="text-[11px] font-semibold text-red-600">Fix the validation errors before exporting.</p>}
        {msg && <p className="text-[11px] text-slate-600">{msg}</p>}
      </div>
      <ul className="list-disc space-y-1 pl-4 text-[11px] leading-snug text-slate-600">
        <li>Exports contain exactly the generated meshes shown in the viewport (current animation pose), without annotations or grid.</li>
        <li>STL: binary, millimetres, Z = gear axis (CAD convention). Parts are separate shells in one file.</li>
        <li>GLB: metres and Y-up as required by glTF 2.0; one node per part with its metal material.</li>
        <li>OBJ: text, millimetres, Z up like the STL; one object per part.</li>
        <li>
          <strong>STEP (.stp)</strong> comes from <em>Download CAD Model</em>: a true B-rep solid built with OpenCascade (exact planes and cylinders), not a renamed mesh. A model rebuilt from an uploaded drawing is checked by reading its STEP file back.
        </li>
        <li>Drawing PDF / DXF: open the <em>3D to 2D Drawing Generator</em> and choose <em>Use the model in the Gear Lab viewer</em>.</li>
      </ul>
    </div>
  );
}

function CompareTab({ currentModel, currentParams }: { currentModel: string; currentParams: Params }) {
  const { saved, compareA, compareB, setCompare, saveCurrent, deleteSaved, applyConfig } = useGearLab();
  const [name, setName] = useState('');
  const resolve = (id: string) => (id === 'current' ? { name: 'Current', model: currentModel, params: currentParams } : saved.find((s) => s.id === id));
  const A = resolve(compareA);
  const B = resolve(compareB);
  const calcA = useMemo(() => (A ? MODEL_BY_ID[A.model].calc(A.params) : null), [A]);
  const calcB = useMemo(() => (B ? MODEL_BY_ID[B.model].calc(B.params) : null), [B]);

  const rows = useMemo(() => {
    if (!A || !B || !calcA || !calcB) return [];
    const out: { label: string; a: string; b: string; diff: boolean }[] = [];
    const defA = MODEL_BY_ID[A.model],
      defB = MODEL_BY_ID[B.model];
    out.push({ label: 'Model', a: defA.name, b: defB.name, diff: A.model !== B.model });
    const keys = [...new Set([...defA.params.map((p) => p.key), ...defB.params.map((p) => p.key)])];
    for (const k of keys) {
      const pa = defA.params.find((p) => p.key === k) ?? defB.params.find((p) => p.key === k)!;
      const va = A.params[k] === undefined ? '—' : String(A.params[k]);
      const vb = B.params[k] === undefined ? '—' : String(B.params[k]);
      out.push({ label: `⚙ ${pa.label}${pa.kind === 'number' && pa.unit ? ` (${pa.unit})` : ''}`, a: va, b: vb, diff: va !== vb });
    }
    const labels = [...new Set([...calcA.info.map((r) => r.label), ...calcB.info.map((r) => r.label)])];
    for (const l of labels) {
      const ra = calcA.info.find((r) => r.label === l),
        rb = calcB.info.find((r) => r.label === l);
      const va = ra ? `${fmtVal(ra)} ${ra.unit ?? ''}` : '—';
      const vb = rb ? `${fmtVal(rb)} ${rb.unit ?? ''}` : '—';
      out.push({ label: l, a: va, b: vb, diff: va !== vb });
    }
    out.push({ label: 'Errors / warnings', a: `${calcA.issues.filter((i) => i.level === 'error').length} / ${calcA.issues.filter((i) => i.level === 'warning').length}`, b: `${calcB.issues.filter((i) => i.level === 'error').length} / ${calcB.issues.filter((i) => i.level === 'warning').length}`, diff: false });
    return out;
  }, [A, B, calcA, calcB]);

  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)]">
      <div className="flex min-w-0 flex-col gap-2">
        <form
          className="flex gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            saveCurrent(name);
            setName('');
          }}
        >
          <input className="gl-text min-w-0 flex-1" placeholder="Configuration name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          <button className="gl-btn gl-btn--primary shrink-0" type="submit">
            <Save className="h-3.5 w-3.5" /> Save
          </button>
        </form>
        <p className="text-[10px] text-slate-400">Saved in this browser (localStorage).</p>
        <div className="flex max-h-48 flex-col gap-1 overflow-y-auto">
          {saved.length === 0 && <p className="text-[11px] text-slate-500">No saved configurations yet.</p>}
          {saved.map((c) => (
            <div key={c.id} className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2 py-1">
              <div className="min-w-0 flex-1">
                <div className="truncate text-[11px] font-semibold text-slate-800">{c.name}</div>
                <div className="truncate text-[10px] text-slate-400">
                  {MODEL_BY_ID[c.model].name} · {new Date(c.savedAt).toLocaleString()}
                </div>
              </div>
              <button className="gl-icon-btn" title="Load" onClick={() => applyConfig(c.model, c.params)}>
                <Upload className="h-3.5 w-3.5" />
              </button>
              <button className="gl-icon-btn" title="Delete" onClick={() => deleteSaved(c.id)}>
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
      <div className="min-w-0">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-[11px]">
          <Columns2 className="h-4 w-4 text-blue-600" />
          <span className="font-semibold text-slate-700">Compare</span>
          <select className="gl-select !w-auto max-w-[40%]" value={compareA} onChange={(e) => setCompare('A', e.target.value)} aria-label="Configuration A">
            <option value="current">Current</option>
            {saved.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <span className="text-slate-400">vs</span>
          <select className="gl-select !w-auto max-w-[40%]" value={compareB} onChange={(e) => setCompare('B', e.target.value)} aria-label="Configuration B">
            <option value="">— choose —</option>
            <option value="current">Current</option>
            {saved.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        {!B ? (
          <p className="text-[11px] text-slate-500">Save a configuration, then pick it as B to compare inputs and calculated values side by side. Differences are highlighted.</p>
        ) : (
          <div className="max-h-56 overflow-auto rounded-md border border-slate-200">
            <table className="w-full table-fixed text-[11px]">
              <thead className="sticky top-0 bg-slate-50 text-left text-slate-500">
                <tr>
                  <th className="w-[44%] px-2 py-1 font-semibold">Quantity</th>
                  <th className="px-2 py-1 font-semibold">A · {A?.name}</th>
                  <th className="px-2 py-1 font-semibold">B · {B.name}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className={r.diff ? 'bg-amber-50' : i % 2 ? 'bg-white' : 'bg-slate-50/50'}>
                    <td className="truncate px-2 py-0.5 text-slate-600" title={r.label}>
                      {r.label}
                    </td>
                    <td className={`truncate px-2 py-0.5 font-mono ${r.diff ? 'font-bold text-slate-900' : 'text-slate-600'}`}>{r.a}</td>
                    <td className={`truncate px-2 py-0.5 font-mono ${r.diff ? 'font-bold text-blue-700' : 'text-slate-600'}`}>{r.b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default function BottomPanel({ def, params, calc, getModel, stale }: { def: ModelDef; params: Params; calc: CalcResult; getModel: () => THREE.Object3D | null; stale: boolean }) {
  const [tab, setTab] = useState<Tab>('calc');
  const errors = calc.issues.filter((i) => i.level === 'error').length;
  const warnings = calc.issues.filter((i) => i.level === 'warning').length;
  const tabs: { id: Tab; label: string; badge?: React.ReactNode }[] = [
    { id: 'calc', label: 'Calculated dimensions' },
    {
      id: 'checks',
      label: 'Checks & assumptions',
      badge: errors ? <span className="gl-badge gl-badge--error">{errors}</span> : warnings ? <span className="gl-badge gl-badge--warn">{warnings}</span> : <span className="gl-badge gl-badge--ok">✓</span>,
    },
    { id: 'export', label: 'Export' },
    { id: 'compare', label: 'Save & compare' },
  ];
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="gl-tabs" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'gl-tab gl-tab--on' : 'gl-tab'} onClick={() => setTab(t.id)}>
            {t.label}
            {t.badge}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {tab === 'calc' && <CalcTable calc={calc} />}
        {tab === 'checks' && <Checks calc={calc} />}
        {tab === 'export' && <ExportTab def={def} params={params} getModel={getModel} stale={stale} />}
        {tab === 'compare' && <CompareTab currentModel={def.id} currentParams={params} />}
      </div>
    </div>
  );
}
