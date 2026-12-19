import { CircleAlert, CircleCheck, Download, FileBox, LoaderCircle, Minus, PenTool, Plus, RotateCcw, Upload, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getUploadedSolid } from '../../utils/gearlab/uploadedSolid';
import { MODEL_BY_ID } from '../../utils/gearlab/registry';
import { useGearLab } from './useGearLabStore';
import { ACCEPT, getViewerModel, loadModelFile, objectPositions, runProjection, type Units, type UpAxis } from '../../utils/gearlab/drawing2d/loadModel';
import { buildDims, renderSheet, scaleLabel, SCALES, SHEETS, type Detail, type SheetSettings, type SheetSize } from '../../utils/gearlab/drawing2d/sheet';
import { downloadBlob, toDXF, toPDF, toSVG } from '../../utils/gearlab/drawing2d/writers';
import { VIEW_IDS, VIEW_LABEL, type ProjectionResult, type ProjectionRequest, type V2, type ViewId } from '../../utils/gearlab/drawing2d/types';

const today = () => new Date().toISOString().slice(0, 10);
const defaults = (name: string): SheetSettings => ({
  size: 'A3',
  projection: 'third',
  scale: 'auto',
  views: ['front', 'top', 'right', 'iso'],
  hidden: true,
  hiddenViews: ['front', 'right', 'left', 'rear'],
  centre: true,
  dims: true,
  detail: 'full',
  offsets: {},
  title: { name, number: `GL-${today().replace(/-/g, '')}-001`, material: '', drawnBy: '', date: today() },
  dimEdits: {},
});

type Status = { kind: 'idle' | 'busy' | 'ok' | 'err'; msg: string };

function Editor({ onClose }: { onClose: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [units, setUnits] = useState<Units>('auto');
  const [up, setUp] = useState<UpAxis>('auto');
  const [status, setStatus] = useState<Status>({ kind: 'idle', msg: '' });
  const [proj, setProj] = useState<ProjectionResult | null>(null);
  const [meta, setMeta] = useState<{ name: string; format: string; notes: string[] } | null>(null);
  const [st, setSt] = useState<SheetSettings>(defaults('PART'));
  const [zoom, setZoom] = useState(1);
  const lastFile = useRef<File | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState<{ id: string; x: number; y: number; value: string } | null>(null);
  const modelId = useGearLab((s) => s.model);
  const solid = getUploadedSolid();

  const project = async (req: ProjectionRequest, name: string, format: string, notes: string[]) => {
    setStatus({ kind: 'busy', msg: `Projecting ${format} model (${req.kind === 'step' ? 'exact hidden-line removal' : 'mesh edges + depth test'})…` });
    try {
      const r = await runProjection(req);
      setProj(r);
      setMeta({ name, format, notes: [...notes, ...r.notes] });
      setSt((o) => ({ ...defaults(name), size: o.size, projection: o.projection, views: o.views }));
      const b = r.bbox3;
      const size = [0, 1, 2].map((k) => (b.max[k] - b.min[k]).toFixed(2)).join(' × ');
      setStatus({ kind: 'ok', msg: `${format} model projected in ${(r.stats.ms / 1000).toFixed(1)} s: ${size} mm, ${r.source === 'brep' ? `${r.stats.faces} faces, ${r.stats.cylinders} cylinders` : `${r.stats.triangles} triangles`}.` });
    } catch (e) {
      setStatus({ kind: 'err', msg: `Could not create the drawing: ${(e as Error).message}` });
    }
  };
  const fromFile = async (f: File | undefined) => {
    if (!f) return;
    lastFile.current = f;
    setStatus({ kind: 'busy', msg: `Reading ${f.name}…` });
    try {
      const L = await loadModelFile(f, units, up, VIEW_IDS);
      await project(L.req, L.name, L.format, L.notes);
    } catch (e) {
      setStatus({ kind: 'err', msg: (e as Error).message });
    }
  };
  const fromViewer = async () => {
    if (modelId === 'upload' && solid?.stepText) {
      await project({ kind: 'step', text: solid.stepText, views: VIEW_IDS }, solid.name || 'Reconstructed part', 'STEP', ['Exact solid from the drawing-to-3D reconstruction.']);
      return;
    }
    const m = getViewerModel();
    if (!m) { setStatus({ kind: 'err', msg: 'No model is shown in the Gear Lab viewer.' }); return; }
    const pos = objectPositions(m);
    if (pos.length < 9) { setStatus({ kind: 'err', msg: 'The viewer model has no triangles.' }); return; }
    const name = MODEL_BY_ID[modelId]?.name ?? 'Gear Lab model';
    await project({ kind: 'mesh', positions: pos, views: VIEW_IDS }, name, 'Gear Lab mesh', ['Gear Lab model (tessellated): edges come from its mesh, so round holes are fitted (≈).']);
  };

  const dims = useMemo(() => (proj ? buildDims(proj, st.views, st.detail) : []), [proj, st.views, st.detail]);
  const sheet = useMemo(() => (proj ? renderSheet(proj, st, dims) : null), [proj, st, dims]);
  const svg = useMemo(() => (sheet ? toSVG(sheet.prims, sheet.W, sheet.H, { boxes: sheet.viewBoxes }) : ''), [sheet]);

  // drag views on the sheet (front moves the aligned set, side views slide along their row or column)
  const prev = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: ViewId; start: V2; base: V2 } | null>(null);
  const toSheet = (e: React.PointerEvent): V2 | null => {
    const el = prev.current?.querySelector('svg');
    const m = el?.getScreenCTM();
    if (!el || !m || !sheet) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return [p.x, sheet.H - p.y];
  };
  const onDown = (e: React.PointerEvent) => {
    const g = (e.target as Element).closest('g[data-view]');
    const p = toSheet(e);
    if (!g || !p) return;
    const id = g.getAttribute('data-view') as ViewId;
    drag.current = { id, start: p, base: st.offsets[id] ?? [0, 0] };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const p = d && toSheet(e);
    if (!d || !p) return;
    let dx = p[0] - d.start[0], dy = p[1] - d.start[1];
    if (d.id === 'top' || d.id === 'bottom') dx = 0;
    if (d.id === 'left' || d.id === 'right' || d.id === 'rear') dy = 0;
    setSt((o) => ({ ...o, offsets: { ...o.offsets, [d.id]: [d.base[0] + dx, d.base[1] + dy] } }));
  };
  const onUp = () => { drag.current = null; };
  const onDbl = (e: React.MouseEvent) => {
    const el = (e.target as Element).closest('[data-dim]');
    const box = wrap.current;
    if (!el || !box) return;
    const id = el.getAttribute('data-dim')!;
    const d = dims.find((q) => q.id === id);
    if (!d) return;
    const r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
    setEditing({ id, x: Math.max(0, r.left - b.left - 20), y: Math.max(0, r.top - b.top - 28), value: st.dimEdits[id]?.text ?? d.label });
  };
  const commitEdit = () => {
    if (!editing) return;
    const d = dims.find((q) => q.id === editing.id);
    const v = editing.value.trim();
    setSt((o) => ({ ...o, dimEdits: { ...o.dimEdits, [editing.id]: { ...o.dimEdits[editing.id], text: v && d && v !== d.label ? v : undefined } } }));
    setEditing(null);
  };

  const set = <K extends keyof SheetSettings>(k: K, v: SheetSettings[K]) => setSt((o) => ({ ...o, [k]: v }));
  const base = (meta?.name || 'drawing').replace(/[^\w.-]+/g, '_');
  const busy = status.kind === 'busy';

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);

  const lbl = 'flex items-center justify-between gap-2 text-[11px] text-slate-600';
  const inp = 'rounded border border-slate-300 px-1 py-0.5 text-[11px]';
  return (
    <div className="fixed inset-0 z-[100] flex bg-slate-900/60 p-3" role="dialog" aria-label="3D to 2D Drawing Generator">
      <div className="flex min-h-0 w-full overflow-hidden rounded-xl bg-white shadow-2xl">
        <aside className="flex w-[330px] shrink-0 flex-col gap-3 overflow-y-auto border-r border-slate-200 p-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800"><PenTool className="h-4 w-4 text-blue-600" /> 3D to 2D Drawing Generator</h2>
            <button className="gl-icon-btn" onClick={onClose} aria-label="Close"><X className="h-4 w-4" /></button>
          </div>
          <section className="flex flex-col gap-2">
            <h3 className="gl-section-title">1 · Model</h3>
            <input ref={fileRef} type="file" accept={ACCEPT} className="hidden" onChange={(e) => { fromFile(e.target.files?.[0]); e.target.value = ''; }} />
            <button className="gl-btn gl-btn--primary justify-center" disabled={busy} onClick={() => fileRef.current?.click()}><Upload className="h-3.5 w-3.5" /> Upload STEP / STL / OBJ / GLB / glTF</button>
            <button className="gl-btn justify-center" disabled={busy} onClick={fromViewer}><FileBox className="h-3.5 w-3.5" /> Use the model in the Gear Lab viewer</button>
            <div className="grid grid-cols-2 gap-2">
              <label className={lbl}>Units<select className={inp} value={units} onChange={(e) => setUnits(e.target.value as Units)}><option value="auto">Auto</option><option value="mm">mm</option><option value="cm">cm</option><option value="m">m</option><option value="in">inch</option></select></label>
              <label className={lbl}>Up axis<select className={inp} value={up} onChange={(e) => setUp(e.target.value as UpAxis)}><option value="auto">Auto</option><option value="z">Z up</option><option value="y">Y up</option></select></label>
            </div>
            {lastFile.current && (units !== 'auto' || up !== 'auto') && <button className="gl-btn justify-center" disabled={busy} onClick={() => fromFile(lastFile.current!)}><RotateCcw className="h-3.5 w-3.5" /> Re-read {lastFile.current.name} with these settings</button>}
            {status.kind === 'busy' && <div className="gl-issue gl-issue--info"><LoaderCircle className="h-4 w-4 shrink-0 animate-spin" /> {status.msg}</div>}
            {status.kind === 'ok' && <div className="gl-issue gl-issue--ok"><CircleCheck className="h-4 w-4 shrink-0" /> {status.msg}</div>}
            {status.kind === 'err' && <div className="gl-issue gl-issue--error"><CircleAlert className="h-4 w-4 shrink-0" /> {status.msg}</div>}
            {meta?.notes.map((n, i) => <p key={i} className="text-[10.5px] leading-snug text-slate-500">{n}</p>)}
          </section>

          {proj && (
            <>
              <section className="flex flex-col gap-1.5">
                <h3 className="gl-section-title">2 · Views</h3>
                <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                  {VIEW_IDS.map((v) => (
                    <label key={v} className="flex items-center gap-1.5 text-[11px] text-slate-700">
                      <input type="checkbox" checked={st.views.includes(v)} onChange={(e) => set('views', e.target.checked ? VIEW_IDS.filter((x) => x === v || st.views.includes(x)) : st.views.filter((x) => x !== v))} />
                      {VIEW_LABEL[v].replace(' VIEW', '').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}
                    </label>
                  ))}
                </div>
                <label className="flex items-center gap-1.5 text-[11px] text-slate-700"><input type="checkbox" checked={st.hidden} onChange={(e) => set('hidden', e.target.checked)} /> Hidden lines (dashed)</label>
                {st.hidden && (
                  <div className="ml-5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600">
                    <span className="w-full text-slate-400">Show them only in:</span>
                    {st.views.filter((v) => v !== 'iso').map((v) => (
                      <label key={v} className="flex items-center gap-1"><input type="checkbox" checked={st.hiddenViews.includes(v)} onChange={(e) => set('hiddenViews', e.target.checked ? [...st.hiddenViews, v] : st.hiddenViews.filter((q) => q !== v))} />{VIEW_LABEL[v]}</label>
                    ))}
                  </div>
                )}
                <label className="flex items-center gap-1.5 text-[11px] text-slate-700"><input type="checkbox" checked={st.centre} onChange={(e) => set('centre', e.target.checked)} /> Centre lines</label>
                <label className="flex items-center gap-1.5 text-[11px] text-slate-700"><input type="checkbox" checked={st.dims} onChange={(e) => set('dims', e.target.checked)} /> Dimensions</label>
                <button className="gl-btn justify-center" onClick={() => set('offsets', {})}><RotateCcw className="h-3.5 w-3.5" /> Reset view positions</button>
                <p className="text-[10.5px] text-slate-500">Drag a view on the sheet to move it. The front view moves the aligned set; side, top and bottom views slide along their projection line.</p>
              </section>

              <section className="flex flex-col gap-1.5">
                <h3 className="gl-section-title">3 · Sheet</h3>
                <label className={lbl}>Sheet size<select className={inp} value={st.size} onChange={(e) => setSt((o) => ({ ...o, size: e.target.value as SheetSize, offsets: {} }))}>{(Object.keys(SHEETS) as SheetSize[]).map((s) => <option key={s} value={s}>{s} ({SHEETS[s][0]} × {SHEETS[s][1]})</option>)}</select></label>
                <label className={lbl}>Projection<select className={inp} value={st.projection} onChange={(e) => setSt((o) => ({ ...o, projection: e.target.value as 'third' | 'first', offsets: {} }))}><option value="third">Third angle</option><option value="first">First angle</option></select></label>
                <label className={lbl}>Scale<select className={inp} value={String(st.scale)} onChange={(e) => set('scale', e.target.value === 'auto' ? 'auto' : Number(e.target.value))}><option value="auto">Auto{sheet ? ` (${scaleLabel(sheet.scale)})` : ''}</option>{SCALES.map((s) => <option key={s} value={s}>{scaleLabel(s)}</option>)}</select></label>
              </section>

              <section className="flex flex-col gap-1.5">
                <h3 className="gl-section-title">4 · Title block</h3>
                {([['name', 'Part name'], ['number', 'Drawing no.'], ['material', 'Material'], ['drawnBy', 'Drawn by'], ['date', 'Date']] as [keyof SheetSettings['title'], string][]).map(([k, l]) => (
                  <label key={k} className={lbl}>{l}<input className={`${inp} w-40`} value={st.title[k]} maxLength={60} onChange={(e) => set('title', { ...st.title, [k]: e.target.value })} /></label>
                ))}
              </section>

              <section className="flex flex-col gap-1.5">
                <h3 className="gl-section-title">5 · Dimensions ({dims.length})</h3>
                <label className={lbl}>Detail<select className={inp} value={st.detail} onChange={(e) => set('detail', e.target.value as Detail)}><option value="overall">Overall sizes only</option><option value="standard">Standard: + holes, radii, slots, positions</option><option value="full">Full: + steps, pitch circles, angles</option></select></label>
                <div className="flex gap-2 text-[11px]">
                  <button className="gl-btn flex-1 justify-center" onClick={() => set('dimEdits', Object.fromEntries(dims.map((d) => [d.id, { ...st.dimEdits[d.id], off: false }])))}>Show all</button>
                  <button className="gl-btn flex-1 justify-center" onClick={() => set('dimEdits', Object.fromEntries(dims.map((d) => [d.id, { ...st.dimEdits[d.id], off: true }])))}>Hide all</button>
                  <button className="gl-btn flex-1 justify-center" onClick={() => set('dimEdits', {})}>Reset edits</button>
                </div>
                {!dims.length && <p className="text-[11px] text-slate-500">No dimensions for the chosen views.</p>}
                <div className="flex max-h-72 flex-col gap-1 overflow-y-auto pr-1">
                  {dims.map((d) => {
                    const ed = st.dimEdits[d.id] ?? {};
                    const exact = proj.source === 'brep' && !d.approx;
                    return (
                      <div key={d.id} className="flex items-center gap-1.5 text-[11px]">
                        <input type="checkbox" checked={!ed.off} onChange={(e) => set('dimEdits', { ...st.dimEdits, [d.id]: { ...ed, off: !e.target.checked } })} title="Show on the drawing" />
                        <span className={`min-w-0 flex-1 truncate ${ed.off ? 'text-slate-400 line-through' : 'text-slate-600'}`} title={`${d.what} — ${VIEW_LABEL[d.view].toLowerCase()}`}>{d.what}</span>
                        <span className={`rounded px-1 text-[9px] font-bold ${exact ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{exact ? 'exact' : 'measured'}</span>
                        <input className={`${inp} w-24 ${ed.text ? 'border-blue-400 bg-blue-50' : ''}`} value={ed.text ?? ''} placeholder={d.label} onChange={(e) => set('dimEdits', { ...st.dimEdits, [d.id]: { ...ed, text: e.target.value || undefined } })} title="Type to replace this dimension's text" />
                      </div>
                    );
                  })}
                </div>
                <p className="text-[10.5px] text-slate-500">Double-click any dimension on the sheet to edit its text, or type in the box here (blue = edited). Dimensions are placed so that none overlaps another; untick any you do not want. Exact = read from the STEP solid; measured = taken from mesh facets (marked ≈).</p>
              </section>
            </>
          )}
        </aside>

        <main className="flex min-w-0 flex-1 flex-col bg-slate-100">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-3 py-2">
            <span className="text-xs font-semibold text-slate-700">{meta ? `${meta.name} · ${sheet?.size ?? st.size} · ${sheet ? scaleLabel(sheet.scale) : ''} · ${st.projection === 'third' ? 'third' : 'first'} angle` : 'Upload a model to generate its drawing'}</span>
            <div className="ml-auto flex items-center gap-1">
              <button className="gl-icon-btn" onClick={() => setZoom((z) => Math.max(0.5, z / 1.25))} aria-label="Zoom out"><Minus className="h-4 w-4" /></button>
              <span className="w-10 text-center text-[11px] text-slate-600">{Math.round(zoom * 100)}%</span>
              <button className="gl-icon-btn" onClick={() => setZoom((z) => Math.min(6, z * 1.25))} aria-label="Zoom in"><Plus className="h-4 w-4" /></button>
              <button className="gl-btn gl-btn--primary" disabled={!sheet} onClick={() => sheet && downloadBlob(toDXF(sheet.prims, sheet.W, sheet.H), `${base}.dxf`, 'application/dxf')}><Download className="h-3.5 w-3.5" /> DXF</button>
              <button className="gl-btn gl-btn--primary" disabled={!sheet} onClick={() => sheet && downloadBlob(toPDF(sheet.prims, sheet.W, sheet.H) as BlobPart, `${base}.pdf`, 'application/pdf')}><Download className="h-3.5 w-3.5" /> PDF</button>
              <button className="gl-btn gl-btn--primary" disabled={!sheet} onClick={() => sheet && downloadBlob(toSVG(sheet.prims, sheet.W, sheet.H), `${base}.svg`, 'image/svg+xml')}><Download className="h-3.5 w-3.5" /> SVG</button>
            </div>
          </div>
          {sheet?.warnings.map((w, i) => <div key={i} className="gl-issue gl-issue--warning mx-3 mt-2"><CircleAlert className="h-4 w-4 shrink-0" /> {w}</div>)}
          <div className="min-h-0 flex-1 overflow-auto p-4">
            {sheet ? (
              <div ref={wrap} className="relative mx-auto" style={{ width: `${zoom * 100}%`, maxWidth: zoom === 1 ? `calc((100vh - 170px) * ${sheet.W / sheet.H})` : undefined }}>
                <div
                  ref={prev}
                  className="bg-white shadow-lg [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
                  style={{ touchAction: 'none' }}
                  onPointerDown={onDown}
                  onPointerMove={onMove}
                  onPointerUp={onUp}
                  onPointerCancel={onUp}
                  onDoubleClick={onDbl}
                  dangerouslySetInnerHTML={{ __html: svg.replace(/^<\?xml[^>]*>\s*/, '') }}
                />
                {editing && (
                  <input
                    autoFocus
                    className="absolute z-10 w-36 rounded border-2 border-blue-500 bg-white px-1.5 py-0.5 text-xs shadow-lg"
                    style={{ left: editing.x, top: editing.y }}
                    value={editing.value}
                    onChange={(e) => setEditing({ ...editing, value: e.target.value })}
                    onKeyDown={(e) => { if (e.key === 'Enter') commitEdit(); else if (e.key === 'Escape') { e.stopPropagation(); setEditing(null); } }}
                    onBlur={commitEdit}
                    aria-label="Dimension text"
                  />
                )}
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-slate-500">
                <PenTool className="h-10 w-10 text-slate-300" />
                <p>Upload a STEP, STL, OBJ, GLB or glTF model, or use the model in the viewer.</p>
                <p className="max-w-md text-xs">Views are true orthographic projections. STEP models use exact hidden-line removal; meshes use their facet edges with a depth test.</p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default function DrawingGenerator() {
  const [open, setOpen] = useState(false);
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-2.5">
      <h3 className="gl-section-title flex items-center gap-1.5"><PenTool className="h-3.5 w-3.5" /> 3D to 2D Drawing Generator</h3>
      <p className="mb-2 text-[11px] leading-snug text-slate-500">Upload a 3D model (STEP, STL, OBJ, GLB, glTF), or use the model in the viewer (including one rebuilt from a drawing), and get an orthographic engineering drawing with hidden lines, dimensions and a title block. Download DXF, PDF or SVG.</p>
      <button className="gl-btn gl-btn--primary w-full justify-center" onClick={() => setOpen(true)}><PenTool className="h-3.5 w-3.5" /> Open drawing generator</button>
      {open && createPortal(<Editor onClose={() => setOpen(false)} />, document.body)}
    </section>
  );
}
