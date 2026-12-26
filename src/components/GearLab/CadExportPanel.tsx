import { useState } from 'react';
import { CircleAlert, CircleCheck, Download, Loader2 } from 'lucide-react';
import type { ModelDef, Params } from '../../utils/gearlab/types';
import { CAD_TARGETS, cadSupports, cadScriptFor, type CadTarget } from '../../utils/gearlab/cadExport';

type Status = { kind: 'idle' } | { kind: 'busy'; pct: number } | { kind: 'ok'; msg: string } | { kind: 'err'; msg: string };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function saveText(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export default function CadExportPanel({ def, params, stale }: { def: ModelDef; params: Params; stale: boolean }) {
  const [open, setOpen] = useState(false);
  const [pick, setTarget] = useState<CadTarget>('solidworks');
  const target: CadTarget = def.id === 'upload' || def.id === 'connector' ? 'creo' : pick;
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const info = CAD_TARGETS.find((t) => t.id === target)!;
  const supported = cadSupports(def.id, target);

  let preview: ReturnType<typeof cadScriptFor> | null = null;
  let previewErr = '';
  if (open && supported && info.available && !stale) {
    try {
      preview = cadScriptFor(def.id, target, params);
    } catch (e) {
      previewErr = (e as Error).message;
    }
  }

  const canDownload = supported && info.available && !stale && !!preview && status.kind !== 'busy';

  const download = async () => {
    if (!preview) return;
    try {
      setStatus({ kind: 'busy', pct: 15 });
      await wait(250);
      setStatus({ kind: 'busy', pct: 55 });
      const s = cadScriptFor(def.id, target, params);
      await wait(250);
      setStatus({ kind: 'busy', pct: 90 });
      saveText(s.text, s.fileName);
      await wait(150);
      setStatus({ kind: 'ok', msg: `Downloaded ${s.fileName}. ${target === 'creo' ? `Open it in Creo and save as ${s.nativeName}.` : `Run it in ${info.label}; it saves ${s.nativeName}.`}` });
    } catch (e) {
      setStatus({ kind: 'err', msg: `Export failed: ${(e as Error).message}` });
    }
  };

  const rows: [string, string][] = [
    ['Model name', def.name],
    ['CAD software', info.label],
    ['Native file', target === 'creo' ? `${info.nativeExt} (save it from Creo after opening the .stp)` : `${info.nativeExt} (created by ${info.label} when the script runs)`],
    ['Downloaded file', info.available ? `${info.scriptExt} script (plain text)` : '—'],
    ['Solid bodies', preview ? String(preview.bodies) : '—'],
    ['Feature tree', preview && preview.features.length ? `Yes, ${preview.features.length} entries` : 'No (imported solid, geometry only)'],
    ['Export status', !supported ? 'Not supported for this model' : !info.available ? 'Not available' : stale ? 'Fix validation errors' : status.kind === 'busy' ? 'Exporting…' : status.kind === 'ok' ? 'Done' : status.kind === 'err' ? 'Failed' : 'Ready'],
  ];

  return (
    <div className="rounded-lg border border-slate-200 p-2">
      <button className="gl-btn gl-btn--primary" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <Download className="h-3.5 w-3.5" /> Download CAD Model
      </button>
      {open && (
        <div className="mt-2 flex flex-col gap-2">
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="CAD format">
            {CAD_TARGETS.map((t) => (
              <button key={t.id} role="radio" aria-checked={target === t.id} className={`gl-btn ${target === t.id ? 'gl-btn--primary' : ''}`} onClick={() => { setTarget(t.id); setStatus({ kind: 'idle' }); }}>
                {t.label} ({t.nativeExt})
              </button>
            ))}
          </div>
          <p className="text-[11px] leading-snug text-slate-600">{info.note}</p>
          {!supported && <p className="text-[11px] font-semibold text-amber-700">{def.id === 'upload' ? 'Uploaded drawings export as a STEP file only (choose the Creo / STEP option).' : 'CAD feature export currently exists for the Spur gear only. Other models would need their own real feature recipe, so none is faked.'}</p>}
          {previewErr && <p className="text-[11px] font-semibold text-red-600">{previewErr}</p>}
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-[11px]">
            {rows.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-slate-500">{k}</dt>
                <dd className="font-semibold text-slate-900">{v}</dd>
              </div>
            ))}
          </dl>
          {preview && preview.features.length > 0 && (
            <div className="text-[11px] text-slate-600">
              <div className="font-semibold text-slate-700">Feature tree</div>
              <ol className="list-decimal pl-5 font-mono">{preview.features.map((f) => <li key={f}>{f}</li>)}</ol>
            </div>
          )}
          {status.kind === 'busy' && (
            <div className="flex items-center gap-2 text-[11px] text-slate-600" role="status">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <div className="h-1.5 w-40 rounded bg-slate-200"><div className="h-1.5 rounded bg-blue-600" style={{ width: `${status.pct}%` }} /></div>
            </div>
          )}
          {status.kind === 'ok' && <div className="gl-issue gl-issue--ok"><CircleCheck className="h-4 w-4 shrink-0" /> {status.msg}</div>}
          {status.kind === 'err' && <div className="gl-issue gl-issue--error"><CircleAlert className="h-4 w-4 shrink-0" /> {status.msg}</div>}
          <div>
            <button className="gl-btn gl-btn--primary" disabled={!canDownload} onClick={download}>
              <Download className="h-3.5 w-3.5" /> Download {target === 'creo' ? '.stp file' : `${info.scriptExt} script`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
