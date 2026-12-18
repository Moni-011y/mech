import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import Navbar from '../components/Navigation/Navbar';
import ModelSidebar from '../components/GearLab/ModelSidebar';
import ParamPanel from '../components/GearLab/ParamPanel';
import BottomPanel from '../components/GearLab/BottomPanel';
import Viewport, { type ViewportHandle } from '../components/GearLab/Viewport';
import { useGearLab } from '../components/GearLab/useGearLabStore';
import { MODELS, MODEL_BY_ID, PRESETS } from '../utils/gearlab/registry';
import type { BuildResult } from '../utils/gearlab/types';
import { setViewerModelGetter } from '../utils/gearlab/drawing2d/loadModel';

function disposeResult(r: BuildResult) {
  const seen = new Set<unknown>();
  for (const p of r.parts) {
    if (seen.has(p.geometry)) continue;
    seen.add(p.geometry);
    p.geometry.dispose();
  }
}

export default function GearLab() {
  const model = useGearLab((s) => s.model);
  const params = useGearLab((s) => s.params[s.model]);
  const setModel = useGearLab((s) => s.setModel);
  const applyConfig = useGearLab((s) => s.applyConfig);
  const def = MODEL_BY_ID[model];
  const viewport = useRef<ViewportHandle>(null);
  useEffect(() => {
    setViewerModelGetter(() => viewport.current?.getModel() ?? null);
    return () => setViewerModelGetter(null);
  }, []);

  // Live calculations (cheap) and deferred geometry generation (heavier) for responsive inputs.
  const calc = useMemo(() => def.calc(params), [def, params]);
  const job = useMemo(() => ({ def, params }), [def, params]);
  const deferredJob = useDeferredValue(job);
  const built = useMemo(() => {
    const c = deferredJob.def.calc(deferredJob.params);
    if (c.issues.some((i) => i.level === 'error')) return { result: null, error: true, model: deferredJob.def.id };
    try {
      return { result: deferredJob.def.build(deferredJob.params), error: false, model: deferredJob.def.id };
    } catch {
      return { result: null, error: true, model: deferredJob.def.id };
    }
  }, [deferredJob]);

  // Keep the last successfully generated geometry (state derived from the previous render).
  const [shown, setShown] = useState<{ result: BuildResult; model: string } | null>(null);
  if (built.result && shown?.result !== built.result) setShown({ result: built.result, model: built.model });
  useEffect(() => {
    if (!shown) return;
    return () => disposeResult(shown.result);
  }, [shown]);

  const visible = shown && shown.model === model ? shown.result : null;
  const stale = built.error && built.model === model;

  useEffect(() => {
    document.title = `Gear Lab · ${def.name} | Lasak Edu`;
  }, [def]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F0F7FF] text-slate-900 lg:h-screen lg:overflow-hidden">
      <Navbar />
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-blue-100 bg-white/80 px-3 py-2 sm:px-4">
        <div className="min-w-0">
          <h1 className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-base">
            Gear Lab <span className="font-semibold text-blue-600">· Parametric 3D Model Generator</span>
          </h1>
          <p className="hidden text-[11px] text-slate-500 sm:block">Exact involute geometry, regenerated live from your dimensions. Orbit, measure, validate and export STL / GLB.</p>
        </div>
        {/* Compact selectors for small screens */}
        <div className="flex w-full gap-2 lg:hidden">
          <select className="gl-select flex-1" value={model} onChange={(e) => setModel(e.target.value)} aria-label="Model type">
            {(['Gears', 'Gear systems', 'Components'] as const).map((cat) => (
              <optgroup key={cat} label={cat}>
                {MODELS.filter((m) => m.category === cat).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <select
            className="gl-select w-32 shrink-0"
            value=""
            onChange={(e) => {
              const p = PRESETS.find((x) => x.id === e.target.value);
              if (p) applyConfig(p.model, p.params);
            }}
            aria-label="Example presets"
          >
            <option value="">Examples…</option>
            {PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                Example: {p.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="gl-layout min-h-0 flex-1">
        <aside className="gl-left hidden lg:block">
          <ModelSidebar />
        </aside>
        <main className="gl-center">
          <Viewport ref={viewport} result={visible} stale={stale} modelName={def.name} animated={def.animated} />
        </main>
        <aside className="gl-right">
          <ParamPanel def={def} params={params} issues={calc.issues} />
        </aside>
        <section className="gl-bottom">
          <BottomPanel def={def} params={params} calc={calc} getModel={() => viewport.current?.getModel() ?? null} stale={stale || !visible} />
        </section>
      </div>
    </div>
  );
}
