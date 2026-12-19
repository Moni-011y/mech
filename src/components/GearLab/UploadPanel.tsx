import { useRef, useState } from 'react';

import { CircleAlert, CircleCheck, Loader2, Upload } from 'lucide-react';

import { dxfToSpec } from '../../utils/gearlab/dxf';

import { pdfToDxf, renderPdfPage } from '../../utils/gearlab/pdfToDxf';
import { imageFileToData, rasterToDxf, type RasterMode } from '../../utils/gearlab/rasterToDxf';

import { getUploadedSpec, setUploadedSpec, validateSpec } from '../../utils/gearlab/drawingSpec';

import { setUploadedSolid } from '../../utils/gearlab/uploadedSolid';

import ViewReconPanel from './ViewReconPanel';
import { useGearLab } from './useGearLabStore';



const TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];

const isDxf = (f: File) => /\.dxf$/i.test(f.name);

const MAX = 10 * 1024 * 1024;



type S = { kind: 'idle' } | { kind: 'busy'; msg: string } | { kind: 'ok'; msg: string } | { kind: 'err'; msg: string };



const toBase64 = (buf: ArrayBuffer) => {

  let bin = '';

  const b = new Uint8Array(buf);

  for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode(...b.subarray(i, i + 0x8000));

  return btoa(bin);

};



export default function UploadPanel() {

  const input = useRef<HTMLInputElement>(null);

  const [st, setSt] = useState<S>({ kind: 'idle' });

  const setModel = useGearLab((s) => s.setModel);

  const setParam = useGearLab((s) => s.setParam);

  const [thk, setThk] = useState(10);

  const [pageNo, setPageNo] = useState(1);

  const [scl, setScl] = useState(1);
  const [mode, setMode] = useState<RasterMode>('lines');
  const [realW, setRealW] = useState(100);

  const [dxfOut, setDxfOut] = useState<{ text: string; name: string } | null>(null);
  const [raster, setRaster] = useState<{ data: ImageData; base: string } | null>(null);

  const spec = getUploadedSpec();



  const onFile = async (file: File | undefined) => {

    if (!file) return;

    if (!isDxf(file) && !TYPES.includes(file.type)) return setSt({ kind: 'err', msg: 'Unsupported file. Use DXF, PDF, PNG, JPG or WEBP.' });

    if (file.size > MAX) return setSt({ kind: 'err', msg: 'File is larger than 10 MB.' });

    try {

      if (isDxf(file)) {

        setSt({ kind: 'busy', msg: 'Converting the DXF…' });

        const v = dxfToSpec(await file.text(), thk, file.name);
        setRaster(null);
        setUploadedSolid(null);

        setUploadedSpec(v);

        setModel('upload');

        setParam('rev', Date.now() % 2000000000);

        setSt({ kind: 'ok', msg: `Created ${v.parts.length} extruded profile${v.parts.length === 1 ? '' : 's'} from "${file.name}". Use Export > Download CAD Model for the STEP file.` });

        return;

      }

      const fromRaster = async (data: ImageData, base: string, why: string) => {
        setSt({ kind: 'busy', msg: 'Tracing outlines from the image...' });
        await new Promise((res) => setTimeout(res, 30));
        const r = rasterToDxf(data, mode, realW);
        const name = `${base}.dxf`;
        setDxfOut({ text: r.dxf, name });
        setRaster({ data, base });
        setSt({ kind: 'ok', msg: `${why} DXF ready (${r.loops} traced outline${r.loops === 1 ? '' : 's'}, image width = ${realW} mm). For a real 3D solid, check the views below, enter the front view width and press Build 3D solid.` });
      };
      if (file.type.startsWith('image/')) {
        setSt({ kind: 'busy', msg: 'Reading the image...' });
        setDxfOut(null);
        await fromRaster(await imageFileToData(file), file.name.replace(/\.[^.]+$/, ''), 'Image converted.');
        return;
      }
      if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
        setSt({ kind: 'busy', msg: 'Converting PDF vectors to DXF...' });
        setDxfOut(null);
        let r: Awaited<ReturnType<typeof pdfToDxf>> | null = null;
        try {
          r = await pdfToDxf(await file.arrayBuffer(), pageNo, scl);
        } catch (e) {
          if (!/No vector lines/.test((e as Error).message)) throw new Error(`PDF could not be read: ${(e as Error).message}`);
        }
        if (r) {
          setRaster(null);
          setUploadedSolid(null);
          const name = file.name.replace(/\.pdf$/i, '') + `_p${pageNo}.dxf`;
          setDxfOut({ text: r.dxf, name });
          try {
            await new Promise((res) => setTimeout(res, 30)); // let the page repaint before the heavy step
            const v = dxfToSpec(r.dxf, thk, name);
            setUploadedSpec(v);
            setModel('upload');
            setParam('rev', Date.now() % 2000000000);
            setSt({ kind: 'ok', msg: `DXF ready (${r.segments} lines, page ${pageNo} of ${r.pages}); each view extruded as a quick preview. The views and dimensions are now read from the page below to rebuild the real 3D solid.` });
          } catch (e) {
            setSt({ kind: 'ok', msg: `DXF ready (${r.segments} lines, page ${pageNo} of ${r.pages}). Quick preview not built: ${(e as Error).message}. The views are read from the page below.` });
          }
          // multi-view reconstruction (views, printed dimensions, B-rep solid) works on the rendered page; vector
          // lines render crisply, so render it large for accurate tracing
          try {
            setRaster({ data: await renderPdfPage(await file.arrayBuffer(), pageNo, 2400), base: file.name.replace(/\.pdf$/i, '') + `_p${pageNo}` });
          } catch {
            /* the DXF preview above still stands */
          }
          return;
        }
        await fromRaster(await renderPdfPage(await file.arrayBuffer(), pageNo), file.name.replace(/\.pdf$/i, '') + `_p${pageNo}`, 'No vector lines in this PDF (scanned page), so it was traced from pixels.');
        return;
      }
      setSt({ kind: 'busy', msg: 'Reading the drawing (can take a minute)…' });

      const data = toBase64(await file.arrayBuffer());

      let res: Response;

      try {

        res = await fetch('/api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mime: file.type, data }) });

      } catch {

        throw new Error('Cannot reach the local AI helper. Start it with: node server/cad-ai.mjs');

      }

      const text = await res.text();

      let json: unknown;

      try {

        json = JSON.parse(text);

      } catch {

        throw new Error(res.status === 502 || res.status === 504 ? 'The local AI helper is not running. Start it with: node server/cad-ai.mjs' : `Unexpected response (${res.status}).`);

      }

      if (!res.ok) throw new Error((json as { error?: string }).error || `Request failed (${res.status}).`);

      setSt({ kind: 'busy', msg: 'Building the 3D model…' });

      const v = validateSpec(json);
      setRaster(null);
      setUploadedSolid(null);

      setUploadedSpec(v);

      setModel('upload');

      setParam('rev', Date.now() % 2000000000);

      setSt({ kind: 'ok', msg: `Created ${v.parts.length} part${v.parts.length === 1 ? '' : 's'} from "${file.name}". Use Export > Download CAD Model for the STEP file.` });

    } catch (e) {

      setSt({ kind: 'err', msg: (e as Error).message });

    } finally {

      if (input.current) input.current.value = '';

    }

  };



  return (

    <section className="flex flex-col gap-2">

      <h3 className="gl-section-title">Upload drawing</h3>

      <input ref={input} type="file" accept=".dxf,.pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />

      <button className="gl-btn gl-btn--primary" disabled={st.kind === 'busy'} onClick={() => input.current?.click()}>

        {st.kind === 'busy' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />} Upload DXF / PDF / image

      </button>

      <label className="flex items-center gap-2 text-[11px] text-slate-600">DXF thickness (mm)<input type="number" min={0.1} max={500} step={0.5} value={thk} onChange={(e) => setThk(Math.min(500, Math.max(0.1, Number(e.target.value) || 10)))} className="w-16 rounded border border-slate-300 px-1 py-0.5" /></label>

      <label className="flex items-center gap-2 text-[11px] text-slate-600">PDF page<input type="number" min={1} step={1} value={pageNo} onChange={(e) => setPageNo(Math.max(1, Math.round(Number(e.target.value)) || 1))} className="w-14 rounded border border-slate-300 px-1 py-0.5" />scale ×<input type="number" min={0.001} step={0.1} value={scl} onChange={(e) => setScl(Math.max(0.001, Number(e.target.value) || 1))} className="w-16 rounded border border-slate-300 px-1 py-0.5" /></label>

      <label className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">Image / scan mode<select value={mode} onChange={(e) => setMode(e.target.value as RasterMode)} className="rounded border border-slate-300 px-1 py-0.5"><option value="lines">Line drawing (outlines)</option><option value="silhouette">Silhouette (solid shape)</option></select></label>
      <label className="flex items-center gap-2 text-[11px] text-slate-600">Image real width (mm)<input type="number" min={1} step={1} value={realW} onChange={(e) => setRealW(Math.max(1, Number(e.target.value) || 100))} className="w-16 rounded border border-slate-300 px-1 py-0.5" /></label>
      {dxfOut && (

        <button className="gl-btn" onClick={() => { const u = URL.createObjectURL(new Blob([dxfOut.text], { type: 'application/dxf' })); const a = document.createElement('a'); a.href = u; a.download = dxfOut.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); }}>Download {dxfOut.name}</button>

      )}

      <p className="text-[10px] leading-snug text-slate-500">Everything runs in your browser: nothing is uploaded, no API keys or online AI. Images and PDFs (vector or scanned) are traced, their views are picked, printed dimensions are read with offline OCR, and a real CAD solid (STEP) is built from them. A DXF is extruded as flat profiles.</p>

      {st.kind === 'busy' && <p className="text-[11px] text-slate-600" role="status">{st.msg}</p>}
      {raster && st.kind !== 'busy' && <ViewReconPanel key={raster.base + raster.data.width} data={raster.data} base={raster.base} onDxf={setDxfOut} defaultWidthMm={realW} />}

      {st.kind === 'ok' && <div className="gl-issue gl-issue--ok"><CircleCheck className="h-4 w-4 shrink-0" /> {st.msg}</div>}

      {st.kind === 'err' && <div className="gl-issue gl-issue--error"><CircleAlert className="h-4 w-4 shrink-0" /> {st.msg}</div>}

      {spec && st.kind !== 'busy' && (

        <button className="gl-btn" onClick={() => setModel('upload')}>Show last upload: {spec.name}</button>

      )}

    </section>

  );

}

