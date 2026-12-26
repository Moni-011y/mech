import { useEffect, useMemo, useRef, useState } from 'react';

import { Box, CircleAlert, CircleCheck, Loader2 } from 'lucide-react';

import { candidateIslands, findIslands, guessLayout, roundView, viewFor, viewSize, type Island, type ViewPx } from '../../utils/gearlab/drawingViews';
import { fitScale, readDimensions, snapTo, type DimText, type Measured } from '../../utils/gearlab/dimOcr';
import { growIsoBox, readingFor, scoreRound, scoreSystems, type System } from '../../utils/gearlab/isoCheck';
import { analyzeSection } from '../../utils/gearlab/turnedSection';
import { hiddenDepth, type HiddenProbe } from '../../utils/gearlab/hiddenLines';
import { isoProfile } from '../../utils/gearlab/isoProfile';
import { gradeModel, SOURCE_LABEL, type Grade, type SizeItem, type Source } from '../../utils/gearlab/confidence';
import { rasterToDxf, traceLoops } from '../../utils/gearlab/rasterToDxf';
import type { ReconInput, ReconResult, TurnedHoleMm, TurnedStepMm, ViewMm } from '../../utils/gearlab/solidFromViews';
import { setUploadedSolid } from '../../utils/gearlab/uploadedSolid';
import { useGearLab } from './useGearLabStore';
import { detectPart, type PartHint } from '../../utils/gearlab/partHint';

type Role = 'front' | 'side' | 'plan' | 'iso';
const ROLES: Role[] = ['front', 'side', 'plan', 'iso'];
const ORTHO: Role[] = ['front', 'side', 'plan'];
/** every view the user can assign to a box on the drawing (left / right fill the side slot, top / bottom the plan slot) */
type ViewChoice = 'front' | 'rear' | 'top' | 'bottom' | 'left' | 'right' | 'aux' | 'iso';
const VIEW_CHOICES: { v: ViewChoice; label: string }[] = [
  { v: 'front', label: 'Front' },
  { v: 'rear', label: 'Back (rear)' },
  { v: 'top', label: 'Top' },
  { v: 'bottom', label: 'Bottom' },
  { v: 'left', label: 'Left side' },
  { v: 'right', label: 'Right side' },
  { v: 'aux', label: 'Auxiliary (reference only)' },
  { v: 'iso', label: 'Isometric (reference)' },
];
const COLOR: Record<Role, string> = { front: '#2563eb', side: '#16a34a', plan: '#ea580c', iso: '#9333ea' };

type St = { kind: 'idle' } | { kind: 'busy'; msg: string } | { kind: 'ok'; r: ReconResult; items: SizeItem[]; grade: Grade } | { kind: 'err'; msg: string };

interface Props {
  data: ImageData;
  base: string;
  onDxf: (d: { text: string; name: string }) => void;
  defaultWidthMm?: number;
}

type Orient = { rot: number; flip: boolean };
const NO_ORIENT: Orient = { rot: 0, flip: false };

/** Turn (quarter turns, clockwise on screen) and / or mirror a view about the centre of its box. */
function orientView(v: ViewPx, o: Orient): ViewPx {
  if (!o.rot && !o.flip) return v;
  const b = v.island.bbox;
  const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  const f = (p: [number, number]): [number, number] => {
    let x = p[0] - cx, y = p[1] - cy;
    if (o.flip) x = -x;
    for (let i = 0; i < o.rot % 4; i++) [x, y] = [-y, x];
    return [x + cx, y + cy];
  };
  const L = (l: [number, number][]) => {
    const m = l.map(f);
    return o.flip ? m.reverse() : m;
  };
  return { ...v, faces: v.faces.map(L), holes: v.holes.map(L), outline: v.outline ? L(v.outline) : null };
}

/** A crop of one view, drawn with its orientation. */
function ViewThumb({ data, box, o, color }: { data: ImageData; box: { x0: number; y0: number; x1: number; y1: number }; o: Orient; color: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const pad = 4;
    const x0 = Math.max(0, Math.floor(box.x0) - pad), y0 = Math.max(0, Math.floor(box.y0) - pad);
    const w = Math.min(data.width - x0, Math.ceil(box.x1 - box.x0) + 2 * pad), h = Math.min(data.height - y0, Math.ceil(box.y1 - box.y0) + 2 * pad);
    const tmp = document.createElement('canvas');
    tmp.width = data.width;
    tmp.height = data.height;
    tmp.getContext('2d')!.putImageData(data, 0, 0);
    const S = 84 / Math.max(w, h);
    const turned = o.rot % 2 === 1;
    c.width = Math.round((turned ? h : w) * S);
    c.height = Math.round((turned ? w : h) * S);
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.save();
    ctx.translate(c.width / 2, c.height / 2);
    ctx.rotate((Math.PI / 2) * (o.rot % 4));
    if (o.flip) ctx.scale(-1, 1);
    ctx.drawImage(tmp, x0, y0, w, h, (-w * S) / 2, (-h * S) / 2, w * S, h * S);
    ctx.restore();
  }, [data, box, o]);
  return <canvas ref={ref} className="rounded border-2" style={{ borderColor: color }} />;
}

/** Distinct widths across the front view of a round part (its diameter steps), in px. */
function profileWidths(faces: [number, number][][], axis: 'z' | 'x', strokePx: number): number[] {
  const pts = faces.flat();
  if (!pts.length) return [];
  const ai = axis === 'z' ? 1 : 0; // scan along the axis
  const lo = Math.min(...pts.map((p) => p[ai])), hi = Math.max(...pts.map((p) => p[ai]));
  const widths: number[] = [];
  for (let t = lo + 1; t < hi; t += 1) {
    let mn = Infinity, mx = -Infinity;
    for (const f of faces) for (let i = 0; i < f.length; i++) {
      const p = f[i], q = f[(i + 1) % f.length];
      if ((p[ai] > t) !== (q[ai] > t)) {
        const o = 1 - ai;
        const x = p[o] + ((t - p[ai]) * (q[o] - p[o])) / (q[ai] - p[ai]);
        mn = Math.min(mn, x);
        mx = Math.max(mx, x);
      }
    }
    if (mx > mn) widths.push(mx - mn + strokePx);
  }
  // keep widths that hold over at least 5 % of the length
  widths.sort((a, b) => a - b);
  const out: number[] = [];
  let i = 0;
  while (i < widths.length) {
    let j = i;
    while (j + 1 < widths.length && widths[j + 1] - widths[i] <= Math.max(1.5, widths[i] * 0.03)) j++;
    if (j - i + 1 >= 0.05 * widths.length) out.push(widths.slice(i, j + 1).reduce((a, b) => a + b, 0) / (j - i + 1));
    i = j + 1;
  }
  return out;
}

/** Pick the orthographic views on a traced drawing and rebuild a real 3D solid from them. */
export default function ViewReconPanel({ data, base, onDxf, defaultWidthMm = 100 }: Props) {
  const setModel = useGearLab((s) => s.setModel);
  const setParam = useGearLab((s) => s.setParam);
  const canvas = useRef<HTMLCanvasElement>(null);

  const an = useMemo(() => {
    const t = traceLoops(data, 'lines', { nested: true, eps: 0.5 });
    const islands = findIslands(t.loops);
    const cands = candidateIslands(islands, data.width, data.height);
    return { t, islands, cands };
  }, [data]);

  const [roles, setRoles] = useState<Partial<Record<Role, Island>>>({});
  // the side / plan view direction is read from the layout unless the user picked it (Left / Right, Top / Bottom);
  // a back (rear) view fills the front slot mirrored; auxiliary views are marked but not used to build the solid
  const [pick, setPick] = useState<{ front?: 'front' | 'rear'; side?: 'left' | 'right'; plan?: 'top' | 'bottom' }>({});
  const [aux, setAux] = useState<Set<Island>>(new Set());
  useEffect(() => { setPick({}); setAux(new Set()); }, [an]);
  const [orient, setOrient] = useState<Partial<Record<Role, Orient>>>({});
  const [units, setUnits] = useState<'auto' | 'mm' | 'in'>('auto');
  useEffect(() => {
    const L = guessLayout(an.cands, an.t.loops, an.islands, an.t.strokePx, data);
    setRoles({ front: L.front, side: L.side, plan: L.plan, iso: L.iso });
    setOrient({});
  }, [an]);
  const views = useMemo(() => {
    const o: Partial<Record<Role, ViewPx>> = {};
    for (const r of ORTHO) {
      if (!roles[r]) continue;
      const or = orient[r] ?? NO_ORIENT;
      // a back view is the front seen from behind: mirror it left-right to use it as the front
      o[r] = orientView(viewFor(roles[r]!, an.t.loops, an.islands), r === 'front' && pick.front === 'rear' ? { ...or, flip: !or.flip } : or);
    }
    return o;
  }, [roles, an, orient, pick.front]);

  // where the side / plan views sit relative to the front view
  const F = views.front ? viewSize(views.front, an.t.strokePx) : null;
  const sidePos = F && roles.side ? ((roles.side.bbox.x0 + roles.side.bbox.x1) / 2 > (F.x0 + F.x1) / 2 ? 'right' : 'left') : undefined;
  const planPos = F && roles.plan ? ((roles.plan.bbox.y0 + roles.plan.bbox.y1) / 2 > (F.y0 + F.y1) / 2 ? 'below' : 'above') : undefined;

  // one view only: a round part can still be read completely (axis from symmetry, bore from the hatching)
  const single = !!views.front && !views.side && !views.plan;
  const sec = useMemo(() => (single && roles.front ? analyzeSection(data, roles.front.bbox) : null), [single, roles.front, data]);
  const [secOn, setSecOn] = useState(true);
  const round1 = !!sec && secOn;
  const [ed, setEd] = useState<Record<string, string>>({});
  useEffect(() => setEd({}), [sec]);
  const isoRound = useMemo(() => {
    if (!sec || !roles.iso) return null;
    const avoid = an.cands.filter((c) => c !== roles.iso).map((c) => c.bbox);
    return scoreRound(data, { ...roles.iso, bbox: growIsoBox(data, roles.iso, avoid) }, sec.steps);
  }, [sec, roles.iso, data, an]);

  // projection system: from the isometric view when there is one
  const [sysChoice, setSysChoice] = useState<'auto' | System>('auto');
  const iso = useMemo(() => {
    if (!roles.iso || !views.front || (!views.side && !views.plan)) return null;
    try {
      return scoreSystems({ img: data, front: views.front, side: views.side, plan: views.plan, sidePos, planPos, iso: roles.iso, strokePx: an.t.strokePx });
    } catch {
      return null;
    }
  }, [roles.iso, views, sidePos, planPos, data, an]);
  const autoSys: System = iso && iso.first > iso.third + 0.02 ? 'first' : 'third';
  const system: System = sysChoice === 'auto' ? autoSys : sysChoice;
  const auto = readingFor(system, sidePos, planPos);
  const reading = { sideFrom: roles.side ? (pick.side ?? auto.sideFrom ?? 'right') : undefined, planFrom: roles.plan ? (pick.plan ?? auto.planFrom ?? 'top') : undefined };
  const label: Record<Role, string> = {
    front: pick.front === 'rear' ? 'Back (as front, mirrored)' : 'Front',
    side: !reading.sideFrom ? 'Left / Right side' : reading.sideFrom === 'left' ? 'Left side' : 'Right side',
    plan: !reading.planFrom ? 'Top / Bottom' : reading.planFrom === 'top' ? 'Top' : 'Bottom',
    iso: 'Isometric (reference)',
  };

  const [frontW, setFrontW] = useState('');
  const [depths, setDepths] = useState<Record<string, string>>({});
  // sizes typed by the user: they override what was read or measured, and the solid is built to them exactly
  const [ovrH, setOvrH] = useState('');
  const [ovrD, setOvrD] = useState('');
  const [holeDia, setHoleDia] = useState<Record<string, string>>({});
  useEffect(() => { setOvrH(''); setOvrD(''); setHoleDia({}); }, [data]);
  const typedHoleDia = (role: Role, i: number) => Number(holeDia[`${role}${i}`]) || 0;
  const [skip, setSkip] = useState<Record<string, boolean>>({});
  // round (turned) part: the top/bottom or side view is circles around one centre
  const rv = {
    front: views.front ? roundView(views.front, an.t.strokePx) : null,
    side: views.side ? roundView(views.side, an.t.strokePx) : null,
    plan: views.plan ? roundView(views.plan, an.t.strokePx) : null,
  };
  const autoTurned: 'z' | 'x' | undefined = rv.front ? undefined : rv.plan ? 'z' : rv.side ? 'x' : undefined;
  const [turnedOn, setTurnedOn] = useState(true);
  const turned = turnedOn ? autoTurned : undefined;
  /** circles concentric with a round end view are usually steps of the part seen end-on, not holes */
  const concentric = (role: Role, h: [number, number][]) => {
    const c = role === 'plan' ? rv.plan : role === 'side' ? rv.side : null;
    if (!turned || !c) return false;
    const xs = h.map((p) => p[0]), ys = h.map((p) => p[1]);
    return Math.hypot((Math.min(...xs) + Math.max(...xs)) / 2 - c.cx, (Math.min(...ys) + Math.max(...ys)) / 2 - c.cy) < 0.08 * c.r;
  };
  const isSkipped = (role: Role, i: number) => skip[`${role}${i}`] ?? concentric(role, views[role]!.holes[i]);
  const [st, setSt] = useState<St>({ kind: 'idle' });
  const autoBuilt = useRef(false);
  useEffect(() => { autoBuilt.current = false; }, [data]);

  // dimensions printed on the drawing (read in the browser)
  const [dims, setDims] = useState<DimText[] | null>(null);
  const [ocrErr, setOcrErr] = useState('');
  const [connHint, setConnHint] = useState<PartHint | null>(null);
  const applyConfig = useGearLab((s) => s.applyConfig);
  useEffect(() => {
    let live = true;
    setDims(null);
    setOcrErr('');
    setConnHint(null);
    const texts: string[] = [];
    readDimensions(data, texts)
      .then((d) => {
        if (!live) return;
        setDims(d);
        setConnHint(detectPart(texts, d));
      })
      .catch((e) => live && setOcrErr(String((e as Error).message || e)));
    return () => {
      live = false;
    };
  }, [data]);

  // sizes measured in px, to be matched with the printed values
  const meas = useMemo(() => {
    const m: (Measured & { key: string })[] = [];
    if (!F || !views.front) return m;
    const S0 = views.side ? viewSize(views.side, an.t.strokePx) : null;
    const P0 = views.plan ? viewSize(views.plan, an.t.strokePx) : null;
    m.push({ key: 'W', label: 'front width', px: F.w, kind: turned === 'z' ? 'dia' : 'len' });
    m.push({ key: 'H', label: 'front height', px: F.h, kind: turned === 'x' ? 'dia' : 'len' });
    // (a round part's depth is the same diameter as its width / height, so it is not counted twice)
    if (!turned) {
      if (S0) m.push({ key: 'D', label: 'side width (depth)', px: S0.w, kind: 'len' });
      else if (P0) m.push({ key: 'D', label: 'plan depth', px: P0.h, kind: 'len' });
    }
    for (const r of ORTHO) (views[r]?.holes ?? []).forEach((h, i) => {
      const xs = h.map((p) => p[0]), ys = h.map((p) => p[1]);
      m.push({ key: `${r}${i}`, label: `${r} hole ${i + 1}`, px: (Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys)) / 2 + an.t.strokePx, kind: 'dia' });
    });
    if (turned) profileWidths(views.front.faces, turned, an.t.strokePx).forEach((px, i) => m.push({ key: `P${i}`, label: `diameter step ${i + 1}`, px, kind: 'dia' }));
    return m;
  }, [F, views, an, turned]);
  const fit = useMemo(() => (dims && dims.length ? fitScale(meas, dims) : null), [meas, dims]);
  // inch drawings: three-decimal values (.250) or an inch mark
  const autoUnit: 'mm' | 'in' = dims && (dims.filter((d) => /\.\d{3}\b/.test(d.raw)).length >= 2 || dims.some((d) => /\bin(ch)?\b|"/i.test(d.raw))) ? 'in' : 'mm';
  const unitIs = units === 'auto' ? autoUnit : units;
  const u = unitIs === 'in' ? 25.4 : 1;
  const typedK = F && Number(frontW) > 0 ? Number(frontW) / F.w : 0;
  const k = typedK || fit?.k || 0;
  // per-axis scale: snap the overall sizes to printed values when one is within 4 %
  const axisK = (key: 'W' | 'H' | 'D') => {
    const m = meas.find((x) => x.key === key);
    if (!m || !k || !dims) return { k, d: null as DimText | null };
    const d = snapTo(m.px * k, dims, m.kind === 'dia' ? ['dia', 'rad', 'len'] : ['len', 'dia'], 0.04);
    return d ? { k: (d.kind === 'rad' ? 2 * d.value : d.value) / m.px, d } : { k, d: null };
  };
  const ax = { W: axisK('W'), H: axisK('H'), D: axisK('D') };
  /** a printed size in mm (a radius counts as its diameter) */
  const dimMm = (d: DimText | null) => (d ? (d.kind === 'rad' ? 2 * d.value : d.value) * u : undefined);
  if (turned === 'z') ax.D = ax.W; // round about Z: depth = width
  if (turned === 'x') ax.D = ax.H; // round about X: depth = height

  // single round view: sizes in mm, snapped to printed values where one is close, editable
  const secLenPx = sec ? sec.steps[sec.steps.length - 1].u1 - sec.steps[0].u0 : 0;
  const secMeas = useMemo(() => {
    const m: Measured[] = [];
    if (!sec) return m;
    m.push({ label: 'overall length', px: secLenPx, kind: 'len' });
    sec.steps.forEach((st, i) => {
      m.push({ label: `step ${i + 1} outer diameter`, px: 2 * st.rout, kind: 'dia' });
      if (st.rin > 0) m.push({ label: `step ${i + 1} bore`, px: 2 * st.rin, kind: 'dia' });
      m.push({ label: `step ${i + 1} length`, px: st.u1 - st.u0, kind: 'len' });
    });
    sec.voids.forEach((v, j) => m.push({ label: `hole ${j + 1}`, px: v.r1 - v.r0, kind: 'dia' }, { label: `hole ${j + 1} pitch circle`, px: v.r0 + v.r1, kind: 'dia' }));
    return m;
  }, [sec, secLenPx]);
  const secFit = useMemo(() => (sec && dims && dims.length ? fitScale(secMeas, dims) : null), [sec, secMeas, dims]);
  const kS = sec ? (Number(frontW) > 0 ? Number(frontW) / secLenPx : secFit?.k || defaultWidthMm / Math.max(1, secLenPx)) : 0;
  const r2 = (x: number) => Math.round(x * 100) / 100;
  const snapV = (mm: number, kinds: DimText['kind'][]) => {
    const d = dims ? snapTo(mm, dims, kinds, 0.06) : null;
    return d ? { v: d.kind === 'rad' ? 2 * d.value : d.value, read: true } : { v: r2(mm), read: false };
  };
  const secRows = sec && kS ? sec.steps.map((st, i) => ({
    i,
    len: snapV((st.u1 - st.u0) * kS, ['len']),
    dout: snapV(2 * st.rout * kS, ['dia', 'rad']),
    din: st.rin > 0 ? snapV(2 * st.rin * kS, ['dia', 'rad']) : { v: 0, read: false },
  })) : [];
  const secHoles = sec && kS ? sec.voids.map((v, j) => {
    const dia = snapV((v.r1 - v.r0) * kS, ['dia']);
    const pcd = snapV((v.r0 + v.r1) * kS, ['dia']);
    const cnt = dims?.find((d) => d.kind === 'dia' && d.count > 1 && Math.abs(d.value - dia.v) / dia.v < 0.15)?.count;
    // the step the hole runs through
    let si = 0, bestOv = -1;
    sec.steps.forEach((st, i) => {
      const ov = Math.min(st.u1, v.u1) - Math.max(st.u0, v.u0);
      if (ov > bestOv) { bestOv = ov; si = i; }
    });
    return { j, si, dia, pcd, count: cnt ?? 4, countRead: !!cnt, both: v.bothHalves };
  }) : [];
  const num = (key: string, def: number) => {
    const t = ed[key];
    const n = Number(t);
    return t !== undefined && t !== '' && Number.isFinite(n) && n >= 0 ? n : def;
  };

  // draw the drawing with the view boxes
  const disp = 280 / data.width;
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    c.width = Math.round(data.width * disp);
    c.height = Math.round(data.height * disp);
    const ctx = c.getContext('2d')!;
    const tmp = document.createElement('canvas');
    tmp.width = data.width;
    tmp.height = data.height;
    tmp.getContext('2d')!.putImageData(data, 0, 0);
    ctx.drawImage(tmp, 0, 0, c.width, c.height);
    for (const isl of an.cands) {
      const role = ROLES.find((r) => roles[r] === isl);
      const b = isl.bbox;
      ctx.lineWidth = role ? 2 : 1;
      ctx.strokeStyle = role ? COLOR[role] : 'rgba(100,116,139,0.6)';
      ctx.setLineDash(role ? [] : [3, 3]);
      ctx.strokeRect(b.x0 * disp - 2, b.y0 * disp - 2, (b.x1 - b.x0) * disp + 4, (b.y1 - b.y0) * disp + 4);
      if (role) {
        ctx.fillStyle = COLOR[role];
        ctx.font = 'bold 9px sans-serif';
        ctx.fillText(label[role], b.x0 * disp, Math.max(9, b.y0 * disp - 4));
      }
    }
    ctx.setLineDash([]);
    if (sec && secOn && roles.front) {
      const b = roles.front.bbox;
      ctx.strokeStyle = '#db2777';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 3, 2, 3]);
      ctx.beginPath();
      if (sec.axis === 'h') { ctx.moveTo((b.x0 - 6) * disp, sec.c * disp); ctx.lineTo((b.x1 + 6) * disp, sec.c * disp); }
      else { ctx.moveTo(sec.c * disp, (b.y0 - 6) * disp); ctx.lineTo(sec.c * disp, (b.y1 + 6) * disp); }
      ctx.stroke();
      ctx.setLineDash([]);
      return;
    }
    for (const r of ORTHO) for (const h of views[r]?.holes ?? []) {
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      h.forEach(([x, y], i) => (i ? ctx.lineTo(x * disp, y * disp) : ctx.moveTo(x * disp, y * disp)));
      ctx.closePath();
      ctx.stroke();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, an, roles, views, disp, system, sec, secOn]);

  const onCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * data.width;
    const y = ((e.clientY - rect.top) / rect.height) * data.height;
    const hit = an.cands.filter((i) => x >= i.bbox.x0 && x <= i.bbox.x1 && y >= i.bbox.y0 && y <= i.bbox.y1).sort((a, b) => a.area - b.area)[0];
    if (!hit) return;
    const cur = ROLES.find((r) => roles[r] === hit);
    const next = cur ? ROLES[ROLES.indexOf(cur) + 1] : 'front';
    const o = { ...roles };
    if (cur) delete o[cur];
    if (next) o[next] = hit;
    setRoles(o);
    setSt({ kind: 'idle' });
  };

  /** printed diameter (and depth) matching a hole, within 10 % */
  const holeRead = (role: Role, i: number) => {
    const m = meas.find((x) => x.key === `${role}${i}`);
    return m && k && dims ? snapTo(m.px * k, dims, ['dia'], 0.1) : null;
  };

  /**
   * Hole depth from its hidden (dashed) lines in a view at right angles to it, in drawing units.
   * undefined = no such lines found; null = they run right through.
   */
  const hiddenD = (role: Role, i: number): number | null | undefined => {
    if (!F || !k || Object.values(orient).some((o) => o && (o.rot || o.flip))) return undefined;
    const h = views[role]?.holes[i];
    if (!h) return undefined;
    const xs = h.map((p) => p[0]), ys = h.map((p) => p[1]);
    const hx = (Math.min(...xs) + Math.max(...xs)) / 2, hy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const rp = (Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys)) / 4 + an.t.strokePx / 2;
    const S0 = views.side ? viewSize(views.side, an.t.strokePx) : null;
    const P0 = views.plan ? viewSize(views.plan, an.t.strokePx) : null;
    let probe: HiddenProbe | null = null, kAxis = 0;
    if (role === 'plan' && P0) {
      const q = F.x0 + (hx - P0.x0);
      probe = reading.planFrom === 'top' ? { dir: 'v', q: [q - rp, q + rp], start: F.y0, step: 1, end: F.y1 } : { dir: 'v', q: [q - rp, q + rp], start: F.y1, step: -1, end: F.y0 };
      kAxis = ax.H.k;
    } else if (role === 'front' && S0) {
      const q = S0.y0 + (hy - F.y0);
      probe = reading.sideFrom === 'left' ? { dir: 'h', q: [q - rp, q + rp], start: S0.x1, step: -1, end: S0.x0 } : { dir: 'h', q: [q - rp, q + rp], start: S0.x0, step: 1, end: S0.x1 };
      kAxis = ax.D.k;
    } else if (role === 'front' && P0) {
      const q = P0.x0 + (hx - F.x0);
      probe = reading.planFrom === 'top' ? { dir: 'v', q: [q - rp, q + rp], start: P0.y1, step: -1, end: P0.y0 } : { dir: 'v', q: [q - rp, q + rp], start: P0.y0, step: 1, end: P0.y1 };
      kAxis = ax.D.k;
    } else if (role === 'side' && S0) {
      const q = F.y0 + (hy - S0.y0);
      probe = reading.sideFrom === 'left' ? { dir: 'h', q: [q - rp, q + rp], start: F.x0, step: 1, end: F.x1 } : { dir: 'h', q: [q - rp, q + rp], start: F.x1, step: -1, end: F.x0 };
      kAxis = ax.W.k;
    }
    if (!probe) return undefined;
    const d = hiddenDepth(data, probe);
    if (!d) return undefined;
    return d.px === null ? null : Math.round(d.px * kAxis * 10) / 10;
  };

  // isometric view alone: a prismatic part from its profile face
  const isoP = useMemo(() => {
    if (!roles.iso) return null;
    const v = viewFor(roles.iso, an.t.loops, an.islands);
    return isoProfile(v.faces, v.holes, an.t.strokePx);
  }, [roles.iso, an]);
  const isoFit = useMemo(() => {
    if (!isoP || !dims) return null;
    const m: Measured[] = [
      { label: 'profile width', px: isoP.widthPx, kind: 'len' },
      { label: 'profile height', px: isoP.heightPx, kind: 'len' },
      { label: 'length', px: isoP.lengthPx, kind: 'len' },
      ...isoP.holes.map((h, i) => ({ label: `hole ${i + 1}`, px: h.d, kind: 'dia' as const })),
    ];
    return fitScale(m, dims);
  }, [isoP, dims]);
  const buildIso = () => {
    if (!isoP) return setSt({ kind: 'err', msg: 'No profile face was found in the isometric view (it needs straight 30° / 150° / vertical edges).' });
    const kRaw = Number(frontW) > 0 ? Number(frontW) / isoP.widthPx : isoFit?.k ?? 0;
    const kI = kRaw || defaultWidthMm / Math.max(1, isoP.widthPx);
    const kk = kI * u;
    const snap = (px: number, kind: 'len' | 'dia') => {
      const s2 = dims ? snapTo(px * kI, dims, kind === 'dia' ? ['dia'] : ['len'], 0.04) : null;
      return { v: (s2 ? s2.value : px * kI) * u, read: !!s2 };
    };
    const W = snap(isoP.widthPx, 'len'), H = snap(isoP.heightPx, 'len'), Lg = snap(isoP.lengthPx, 'len');
    // stretch the traced outline (it runs inside the drawn lines) to the full sizes
    const ow = Math.max(...isoP.outline.map((p) => p[0])), oh = Math.max(...isoP.outline.map((p) => p[1]));
    const sx = W.v / (ow * kk), sz = H.v / (oh * kk);
    const holes = isoP.holes.map((h) => ({ c: [h.c[0] * kk * sx, h.c[1] * kk * sz] as [number, number], d: snap(h.d, 'dia') }));
    const items: SizeItem[] = [
      { label: 'profile width', value: W.v, unit: 'mm', source: Number(frontW) > 0 ? 'user' : W.read ? 'read' : 'measured', key: true },
      { label: 'profile height', value: H.v, unit: 'mm', source: H.read ? 'read' : 'measured', key: true },
      { label: 'length (receding)', value: Lg.v, unit: 'mm', source: Lg.read ? 'read' : 'measured', key: true },
      ...holes.map((h, i) => ({ label: `hole ${i + 1} Ø`, value: h.d.v, unit: 'mm' as const, source: (h.d.read ? 'read' : 'measured') as Source, key: true })),
      ...holes.map((_, i) => ({ label: `hole ${i + 1} depth`, value: null, unit: 'mm' as const, source: 'unknown' as Source, key: true })),
      { label: 'back / underside', value: null, unit: '' as const, source: 'unknown' as Source, key: false },
    ];
    onDxf({ text: rasterToDxf(data, 'lines', data.width * kk).dxf, name: `${base}.dxf` });
    run(
      { front: { faces: [], holes: [] }, strokeMm: an.t.strokePx * kk, profile: { outline: isoP.outline.map(([x, y]) => [x * kk * sx, y * kk * sz] as [number, number]), holes: holes.map((h) => ({ c: h.c, d: h.d.v })), length: Lg.v } },
      items,
      { views: 1, roundSingle: false, isoMatch: null, conflicts: isoP.notes },
    );
  };

  const build = () => {
    if (round1) return buildSingle();
    if (!views.front) return setSt({ kind: 'err', msg: 'Pick the Front view first (click a box on the drawing).' });
    if (!views.side && !views.plan) return setSt({ kind: 'err', msg: 'Pick a side view or a top/bottom view as well, so the depth is known.' });
    const kEff = k || defaultWidthMm / Math.max(1, F!.w);
    const kxF = ax.W.k || kEff;
    const kyF = ax.H.k || kEff;
    const kdF = ax.D.k || kEff;
    // horizontal / vertical scale of each view: front (X, Z), side (Y, Z), plan (X, Y)
    const kk: Record<Role, [number, number]> = { front: [kxF * u, kyF * u], side: [kdF * u, kyF * u], plan: [kxF * u, kdF * u], iso: [kEff * u, kEff * u] };
    const toMm = (v: ViewPx, up: boolean, role: Role): ViewMm => {
      const [kx, ky] = kk[role];
      const f = (l: [number, number][]) => l.map(([x, y]) => [x * kx, (up ? -y : y) * ky] as [number, number]);
      const keep = v.holes.map((_, i) => i).filter((i) => !isSkipped(role, i));
      return {
        faces: v.faces.map(f),
        holes: keep.map((i) => f(v.holes[i])),
        sil: v.outline ? f(v.outline) : null,
        holeDepths: keep.map((i) => { const d = Number(depths[`${role}${i}`]) || holeRead(role, i)?.depth || hiddenD(role, i); return d ? d * u : undefined; }),
        holeDias: keep.map((i) => { const d = typedHoleDia(role, i) || holeRead(role, i)?.value; return d ? d * u : undefined; }),
      };
    };
    const inp: ReconInput = {
      front: toMm(views.front, true, 'front'),
      right: views.side ? toMm(views.side, true, 'side') : undefined,
      bottom: views.plan ? toMm(views.plan, false, 'plan') : undefined,
      sideFrom: reading.sideFrom,
      planFrom: reading.planFrom,
      turned,
      snapDia: (dims ?? []).filter((d) => d.kind === 'dia' || d.kind === 'rad').map((d) => (d.kind === 'rad' ? 2 * d.value : d.value) * u),
      strokeMm: an.t.strokePx * kEff * u,
      // printed (or typed) overall sizes: the solid is made to match these exactly
      target: {
        W: typedK ? Number(frontW) * u : dimMm(ax.W.d),
        H: Number(ovrH) > 0 ? Number(ovrH) * u : dimMm(ax.H.d),
        D: turned ? undefined : Number(ovrD) > 0 ? Number(ovrD) * u : dimMm(ax.D.d),
      },
      targetUser: { W: !!typedK, H: Number(ovrH) > 0, D: !turned && Number(ovrD) > 0 },
    };
    // where every key size comes from
    const items: SizeItem[] = [];
    const conflicts: string[] = k ? [] : ['Dimensions could not be matched from the drawing; using estimated scale (proportions are preserved).'];
    const S0 = views.side ? viewSize(views.side, an.t.strokePx) : null;
    const P0 = views.plan ? viewSize(views.plan, an.t.strokePx) : null;
    const wSrc: Source = typedK ? 'user' : ax.W.d ? 'read' : 'measured';
    items.push({ label: 'width', value: F!.w * ax.W.k, unit: 'mm', source: wSrc, view: 'front', key: true });
    items.push({ label: 'height', value: Number(ovrH) > 0 ? Number(ovrH) : F!.h * ax.H.k, unit: 'mm', source: Number(ovrH) > 0 ? 'user' : ax.H.d ? 'read' : 'measured', view: 'front', key: true });
    const dPx = S0 ? S0.w : P0 ? P0.h : 0;
    const wid = items[0].value ?? 0, hgt = items[1].value ?? 0, dep = !turned && Number(ovrD) > 0 ? Number(ovrD) : dPx * ax.D.k;
    items.push({ label: 'depth', value: !turned && Number(ovrD) > 0 ? Number(ovrD) : dPx * ax.D.k, unit: 'mm', source: turned ? wSrc : Number(ovrD) > 0 ? 'user' : ax.D.d ? 'read' : 'measured', view: S0 ? label.side : label.plan, key: true });
    for (const r of ORTHO) (views[r]?.holes ?? []).forEach((h, i) => {
      if (isSkipped(r, i)) return;
      const rd = holeRead(r, i);
      const m = meas.find((x) => x.key === `${r}${i}`);
      const tD = typedHoleDia(r, i);
      items.push({ label: `${label[r]} hole ${i + 1} Ø`, value: tD || (rd ? rd.value : m ? m.px * k : null), unit: 'mm', source: tD ? 'user' : rd ? 'read' : 'measured', view: label[r], key: true });
      const dTyped = Number(depths[`${r}${i}`]);
      const hd = hiddenD(r, i);
      // two sources for one depth must agree
      if (rd?.depth && typeof hd === 'number' && Math.abs(hd - rd.depth) > Math.max(1, 0.2 * rd.depth)) conflicts.push(`${label[r]} hole ${i + 1}: the printed depth is ${rd.depth} but its hidden lines measure about ${hd}. Check which is right (enter the depth to override).`);
      if (rd?.thru && typeof hd === 'number') conflicts.push(`${label[r]} hole ${i + 1}: marked THRU but its hidden lines stop at about ${hd}.`);
      items.push({
        label: `${label[r]} hole ${i + 1} depth${!dTyped && !rd?.depth && (rd?.thru || hd === null) ? ' (through)' : ''}`,
        // a through hole is as deep as the part is thick along its axis
        value: dTyped || rd?.depth || (typeof hd === 'number' ? hd : rd?.thru || hd === null ? (r === 'plan' ? hgt : r === 'side' ? wid : dep) : null),
        unit: 'mm',
        source: dTyped ? 'user' : rd?.depth || rd?.thru ? 'read' : hd !== undefined ? 'measured' : 'inferred',
        view: label[r],
        key: true,
      });
    });
    for (const it of items) if (it.value !== null && it.unit === 'mm') it.value *= u;
    onDxf({ text: rasterToDxf(data, 'lines', data.width * kEff * u).dxf, name: `${base}.dxf` });
    run(inp, items, { views: 1 + (views.side ? 1 : 0) + (views.plan ? 1 : 0), roundSingle: false, isoMatch: iso ? iso[system] : null, conflicts });
  };

  const buildSingle = () => {
    if (!sec) return;
    const kSEff = kS || defaultWidthMm / Math.max(1, data.width);
    const steps: TurnedStepMm[] = secRows.map((r) => ({ len: num(`L${r.i}`, r.len.v) * u, dout: num(`O${r.i}`, r.dout.v) * u, din: num(`I${r.i}`, r.din.v) * u }));
    const xs = [0];
    for (const st of steps) xs.push(xs[xs.length - 1] + st.len);
    const holes: TurnedHoleMm[] = secHoles.filter((h) => ed[`X${h.j}`] !== 'off').map((h) => ({
      from: xs[h.si], to: xs[h.si + 1], pcd: num(`P${h.j}`, h.pcd.v) * u, dia: num(`D${h.j}`, h.dia.v) * u, count: num(`C${h.j}`, h.count),
    }));
    const src = (key: string, read: boolean): Source => (ed[key] !== undefined && ed[key] !== '' ? 'user' : read ? 'read' : 'measured');
    const items: SizeItem[] = [];
    secRows.forEach((r, i) => {
      items.push({ label: `step ${i + 1} length`, value: steps[i].len, unit: 'mm', source: src(`L${r.i}`, r.len.read), key: true });
      items.push({ label: `step ${i + 1} outer Ø`, value: steps[i].dout, unit: 'mm', source: src(`O${r.i}`, r.dout.read), key: true });
      if (steps[i].din > 0 || r.din.v > 0) items.push({ label: `step ${i + 1} bore Ø`, value: steps[i].din, unit: 'mm', source: src(`I${r.i}`, r.din.read), key: true });
    });
    secHoles.filter((h) => ed[`X${h.j}`] !== 'off').forEach((h) => {
      const c = src(`C${h.j}`, h.countRead);
      items.push({ label: 'bolt hole count', value: num(`C${h.j}`, h.count), unit: '', source: c === 'measured' ? 'inferred' : c, key: true });
      items.push({ label: 'bolt hole Ø', value: num(`D${h.j}`, h.dia.v) * u, unit: 'mm', source: src(`D${h.j}`, h.dia.read), key: true });
      items.push({ label: 'pitch circle Ø', value: num(`P${h.j}`, h.pcd.v) * u, unit: 'mm', source: src(`P${h.j}`, h.pcd.read), key: true });
    });
    onDxf({ text: rasterToDxf(data, 'lines', data.width * kSEff * u).dxf, name: `${base}.dxf` });
    run({ front: { faces: [], holes: [] }, strokeMm: 0, section: { steps, holes } }, items, { views: 1, roundSingle: true, isoMatch: isoRound });
  };

  const run = (inp: ReconInput, items: SizeItem[], ctx: { views: number; roundSingle: boolean; isoMatch: number | null; conflicts?: string[] }) => {
    setSt({ kind: 'busy', msg: 'Building the 3D solid (first run loads the CAD kernel, about 20 MB)...' });
    const w = new Worker(new URL('../../utils/gearlab/reconWorker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e: MessageEvent<{ ok: boolean; result?: ReconResult; error?: string; stack?: string }>) => {
      w.terminate();
      if (!e.data.ok || !e.data.result) {
        if (e.data.stack) console.error('3D build failed', e.data.stack);
        return setSt({ kind: 'err', msg: `3D build failed: ${e.data.error}` });
      }
      const r = e.data.result;
      const dc = document.createElement('canvas');
      dc.width = data.width;
      dc.height = data.height;
      dc.getContext('2d')!.putImageData(data, 0, 0);
      setUploadedSolid({ name: base, stepText: r.stepText, meshes: r.meshes, bbox: r.bbox, warnings: r.warnings, drawingUrl: dc.toDataURL('image/png') });
      setModel('upload');
      setParam('rev', Date.now() % 2000000000);
      setSt({ kind: 'ok', r, items, grade: gradeModel({ ...ctx, items, validation: r.validation, warnings: [...(ctx.conflicts ?? []), ...r.warnings] }) });
    };
    w.onerror = (e) => {
      w.terminate();
      setSt({ kind: 'err', msg: `3D build failed: ${e.message || 'worker error'}` });
    };
    w.postMessage(inp);
  };

  useEffect(() => {
    if (autoBuilt.current) return;
    if (dims === null && !ocrErr) return;
    if (round1 && sec) {
      autoBuilt.current = true;
      buildSingle();
    } else if (views.front && (views.side || views.plan)) {
      autoBuilt.current = true;
      build();
    } else if (isoP) {
      autoBuilt.current = true;
      buildIso();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dims, ocrErr, round1, sec, views.front, views.side, views.plan, isoP]);

  const holeRows = ORTHO.flatMap((r) => (views[r]?.holes ?? []).map((h, i) => {
    const xs = h.map((p) => p[0]), ys = h.map((p) => p[1]);
    const dpx = (Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys)) / 2 + an.t.strokePx;
    const rd = holeRead(r, i);
    return { key: `${r}${i}`, role: r, i, dia: rd ? rd.value : k ? dpx * k : 0, read: rd };
  }));

  const sz = (r: Role) => (views[r] ? viewSize(views[r]!, an.t.strokePx) : null);
  const depthPx = views.side ? sz('side')!.w : views.plan ? sz('plan')!.h : 0;
  const depthHint = depthPx && ax.D.k ? `${(depthPx * ax.D.k).toFixed(2)}${ax.D.d ? ' (drawing)' : ' (auto)'}` : 'e.g. 50';
  const S = sz('side'), P = sz('plan');
  const sizeChecks: string[] = [];
  if (F && k) {
    const v = (x: number) => x.toFixed(1);
    const tag = (a: { d: DimText | null }) => (a.d ? ' (from drawing)' : '');
    const typed = (s: string) => Number(s) > 0;
    sizeChecks.push(
      typed(frontW) ? `width ${v(Number(frontW))} (entered by you)` : `width ${v(F.w * ax.W.k)}${tag(ax.W)}`,
      typed(ovrH) ? `height ${v(Number(ovrH))} (entered by you)` : `height ${v(F.h * ax.H.k)}${tag(ax.H)}`,
    );
    if (!turned && typed(ovrD) && (S || P)) sizeChecks.push(`depth ${v(Number(ovrD))} (entered by you)`);
    else if (S) sizeChecks.push(`depth ${v(S.w * ax.D.k)}${tag(ax.D)}`);
    else if (P) sizeChecks.push(`depth ${v(P.h * ax.D.k)}${tag(ax.D)}`);
  }
  const dimLabel = (d: DimText) => `${d.count > 1 ? `${d.count}x` : ''}${d.kind === 'dia' ? 'Ø' : d.kind === 'rad' ? 'R' : ''}${d.value}${d.kind === 'ang' ? '°' : ''}${d.depth ? ` ↓${d.depth}` : ''}${d.thru ? ' THRU' : ''}`;

  return (
    <div className="flex flex-col gap-2 rounded border border-slate-200 bg-white p-2">
      <h4 className="flex items-center gap-1 text-[12px] font-semibold text-slate-700"><Box className="h-3.5 w-3.5" /> 3D solid from views</h4>
      {connHint && (
        <div className="rounded border border-blue-200 bg-blue-50 p-2 text-[11px] leading-snug text-slate-700" role="status">
          <p className="font-semibold text-blue-900">This looks like {connHint.what} drawing</p>
          <p className="mt-0.5">Tracing the picture cannot rebuild a part like this ({connHint.parts}) reliably. Gear Lab has a ready {connHint.modelName.toLowerCase()} model you can build from the drawing's sizes instead.</p>
          <p className="mt-0.5 text-slate-500">
            {connHint.fromDrawing.length
              ? `Sizes taken from the drawing: ${connHint.fromDrawing.join(', ')}. The rest use typical values; check them on the right.`
              : 'The printed sizes could not be read reliably, so typical values are used; check them on the right.'}
          </p>
          <button className="gl-btn gl-btn--primary mt-1.5" onClick={() => applyConfig(connHint.model, connHint.params)}>
            Open the {connHint.modelName} model
          </button>
        </div>
      )}
      <p className="text-[10px] leading-snug text-slate-500">Views were picked by matching sizes and alignment. If one is wrong, pick the correct view (Front, Back, Top, Bottom, Left side, Right side, Auxiliary, Isometric) in the list under its picture. Red outlines are holes.</p>
      <canvas ref={canvas} onClick={onCanvasClick} className="w-full cursor-pointer rounded border border-slate-200" />
      <div className="flex flex-wrap gap-1 text-[10px]">
        {ROLES.map((r) => (
          <span key={r} className="rounded px-1.5 py-0.5 text-white" style={{ background: roles[r] ? COLOR[r] : '#94a3b8' }}>{label[r]}: {roles[r] ? 'set' : 'none'}</span>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {an.cands.map((isl, ci) => {
          const role = ROLES.find((r) => roles[r] === isl);
          const o = (role && orient[role]) || NO_ORIENT;
          const value: ViewChoice | '' = !role ? (aux.has(isl) ? 'aux' : '') : role === 'side' ? (reading.sideFrom ?? 'right') : role === 'plan' ? (reading.planFrom ?? 'top') : role === 'front' ? (pick.front ?? 'front') : role;
          return (
            <div key={ci} className="flex flex-col items-center gap-0.5 text-[10px] text-slate-600">
              <ViewThumb data={data} box={isl.bbox} o={o} color={role ? COLOR[role] : '#cbd5e1'} />
              <select
                value={value}
                onChange={(e) => {
                  const choice = e.target.value as ViewChoice | '';
                  const next: Role | '' = choice === 'left' || choice === 'right' ? 'side' : choice === 'top' || choice === 'bottom' ? 'plan' : choice === 'front' || choice === 'rear' ? 'front' : choice === 'aux' ? '' : choice;
                  setAux((a) => { const n = new Set(a); if (choice === 'aux') n.add(isl); else n.delete(isl); return n; });
                  if (choice === 'front' || choice === 'rear') setPick((p) => ({ ...p, front: choice }));
                  const nr = { ...roles };
                  if (role) delete nr[role];
                  if (next) nr[next] = isl;
                  setRoles(nr);
                  if (choice === 'left' || choice === 'right') setPick((p) => ({ ...p, side: choice }));
                  if (choice === 'top' || choice === 'bottom') setPick((p) => ({ ...p, plan: choice }));
                  setSt({ kind: 'idle' });
                }}
                className="rounded border border-slate-300 px-0.5 py-0 text-[10px]"
              >
                <option value="">Not used (detail / section / notes)</option>
                {VIEW_CHOICES.map((c) => <option key={c.v} value={c.v}>{c.label}</option>)}
              </select>
              {role && role !== 'iso' && (
                <span className="flex gap-1">
                  <button type="button" title="Turn 90°" className="rounded border border-slate-300 px-1" onClick={() => setOrient({ ...orient, [role]: { ...o, rot: (o.rot + 1) % 4 } })}>⟳ 90°</button>
                  <button type="button" title="Mirror" className="rounded border border-slate-300 px-1" onClick={() => setOrient({ ...orient, [role]: { ...o, flip: !o.flip } })}>⇋ mirror</button>
                </span>
              )}
            </div>
          );
        })}
      </div>
      <label className="flex items-center gap-2 text-[11px] text-slate-600">
        Drawing units
        <select value={units} onChange={(e) => setUnits(e.target.value as 'auto' | 'mm' | 'in')} className="rounded border border-slate-300 px-1 py-0.5">
          <option value="auto">Auto ({autoUnit === 'in' ? 'inches' : 'millimetres'})</option>
          <option value="mm">Millimetres</option>
          <option value="in">Inches (model is built in mm)</option>
        </select>
      </label>
      <label className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
        Projection
        <select value={sysChoice} onChange={(e) => setSysChoice(e.target.value as 'auto' | System)} className="rounded border border-slate-300 px-1 py-0.5">
          <option value="auto">Auto ({autoSys === 'first' ? 'first' : 'third'} angle)</option>
          <option value="third">Third angle</option>
          <option value="first">First angle</option>
        </select>
      </label>
      <p className="text-[10px] leading-snug text-slate-500">
        {!roles.iso
          ? 'No isometric view found, so the projection could not be checked. Set it from the symbol in the title block.'
          : !iso
            ? 'Isometric view found; pick the front and one more view to compare.'
            : Math.abs(iso.first - iso.third) <= 0.02
              ? `Isometric match ${(iso.third * 100).toFixed(0)}% for both readings: the part looks the same either way (symmetric), so the result does not depend on it.`
              : `Isometric match: third angle ${(iso.third * 100).toFixed(0)}%, first angle ${(iso.first * 100).toFixed(0)}%.`}
        {iso && Math.max(iso.first, iso.third) < 0.5 ? ' Low match: the views may be picked wrongly, please check them.' : ''}
      </p>
      <div className="rounded bg-slate-50 p-1.5 text-[10px] leading-snug text-slate-600">
        <p className="font-medium">Dimensions read from the drawing</p>
        {dims === null && !ocrErr && <p className="flex items-center gap-1"><Loader2 className="h-3 w-3 animate-spin" /> Reading text (first time loads the reader, about 20 MB)...</p>}
        {ocrErr && <p className="text-amber-700">Could not read text: {ocrErr}</p>}
        {dims && (dims.length ? <p>{dims.map(dimLabel).join(', ')}</p> : <p>No dimension text found.</p>)}
        {dims && (fit && !typedK
          ? <p className="text-emerald-700">Scale set from the drawing ({fit.matches.length} sizes agree: {fit.matches.map((x) => `${x.m.label} = ${dimLabel(x.d)}`).join('; ')}).</p>
          : !typedK && <p className="text-amber-700">The printed values could not be matched to the views; enter the front view width below.</p>)}
      </div>
      <details className="rounded border border-slate-200 bg-slate-50/60 p-1.5 text-[11px] text-slate-600">
        <summary className="cursor-pointer font-medium text-slate-700">Optional: override detected dimensions</summary>
        <div className="mt-1.5 flex flex-col gap-1.5">
          <label className="flex items-center gap-2 text-[11px] text-slate-600">{round1 ? 'Overall length along the axis (mm)' : 'Front view width (mm)'}<input type="number" min={0.1} step={0.1} value={frontW} placeholder={round1 ? (secFit ? `${(secLenPx * secFit.k).toFixed(2)} (auto)` : 'e.g. 110') : fit ? `${(F ? F.w * fit.k : 0).toFixed(2)} (auto)` : 'e.g. 64'} onChange={(e) => setFrontW(e.target.value)} className="w-24 rounded border border-slate-300 px-1 py-0.5" /></label>
          {!round1 && (
            <>
              <label className="flex items-center gap-2 text-[11px] text-slate-600">Front view height (mm)<input type="number" min={0.1} step={0.1} value={ovrH} placeholder={F && ax.H.k ? `${(F.h * ax.H.k).toFixed(2)}${ax.H.d ? ' (drawing)' : ' (auto)'}` : 'e.g. 40'} onChange={(e) => setOvrH(e.target.value)} className="w-24 rounded border border-slate-300 px-1 py-0.5" /></label>
              {!turned && (
                <label className="flex items-center gap-2 text-[11px] text-slate-600">Depth (mm)<input type="number" min={0.1} step={0.1} value={ovrD} placeholder={depthHint} onChange={(e) => setOvrD(e.target.value)} className="w-24 rounded border border-slate-300 px-1 py-0.5" /></label>
              )}
            </>
          )}
          {round1 && kS > 0 && (
            <div className="flex flex-col gap-1 text-[11px] text-slate-600">
              <p className="font-medium">Profile along the axis (mm). Values marked * were read from the drawing.</p>
              <div className="grid grid-cols-[auto_1fr_1fr_1fr] items-center gap-1">
                <span />
                <span className="text-[10px] text-slate-500">Length</span>
                <span className="text-[10px] text-slate-500">Outer Ø</span>
                <span className="text-[10px] text-slate-500">Bore Ø (0 = solid)</span>
                {secRows.map((r) => (
                  <div key={r.i} className="contents">
                    <span className="text-[10px]">{r.i + 1}</span>
                    {([['L', r.len], ['O', r.dout], ['I', r.din]] as const).map(([kk, v]) => (
                      <input key={kk} type="number" min={0} step={0.1} value={ed[`${kk}${r.i}`] ?? ''} placeholder={`${v.v}${v.read ? ' *' : ''}`} onChange={(e) => setEd({ ...ed, [`${kk}${r.i}`]: e.target.value })} className="w-full rounded border border-slate-300 px-1 py-0.5" />
                    ))}
                  </div>
                ))}
              </div>
              {secHoles.map((h) => (
                <div key={h.j} className="flex flex-wrap items-center gap-1">
                  <input type="checkbox" checked={ed[`X${h.j}`] !== 'off'} onChange={(e) => setEd({ ...ed, [`X${h.j}`]: e.target.checked ? '' : 'off' })} />
                  Holes through step {h.si + 1}:
                  <input type="number" min={1} step={1} value={ed[`C${h.j}`] ?? ''} placeholder={`${h.count}${h.countRead ? ' *' : ''}`} onChange={(e) => setEd({ ...ed, [`C${h.j}`]: e.target.value })} className="w-12 rounded border border-slate-300 px-1 py-0.5" /> x Ø
                  <input type="number" min={0} step={0.1} value={ed[`D${h.j}`] ?? ''} placeholder={`${h.dia.v}${h.dia.read ? ' *' : ''}`} onChange={(e) => setEd({ ...ed, [`D${h.j}`]: e.target.value })} className="w-14 rounded border border-slate-300 px-1 py-0.5" /> on Ø
                  <input type="number" min={0} step={0.1} value={ed[`P${h.j}`] ?? ''} placeholder={`${h.pcd.v}${h.pcd.read ? ' *' : ''}`} onChange={(e) => setEd({ ...ed, [`P${h.j}`]: e.target.value })} className="w-14 rounded border border-slate-300 px-1 py-0.5" />
                </div>
              ))}
            </div>
          )}
          {!round1 && holeRows.length > 0 && (
            <div className="flex flex-col gap-1">
              <p className="text-[11px] font-medium text-slate-600">Holes (untick a circle that is not a hole; depth blank = through all)</p>
              {holeRows.map((h) => (
                <label key={h.key} className="flex items-center gap-2 text-[11px] text-slate-600">
                  <input type="checkbox" checked={!isSkipped(h.role, h.i)} onChange={(e) => setSkip({ ...skip, [h.key]: !e.target.checked })} />
                  {label[h.role]} hole {h.i + 1}{h.read ? ` (Ø${h.dia} from drawing${h.read.depth ? `, ↓${h.read.depth}` : ''})` : h.dia ? ` (about Ø${h.dia.toFixed(1)})` : ''}
                  {(() => { const hd = hiddenD(h.role, h.i); return hd === undefined ? null : <span className="text-[10px] text-slate-500">{hd === null ? 'hidden lines: through' : `hidden lines: ↓${hd}`}</span>; })()}
                  Ø<input type="number" min={0.1} step={0.1} placeholder={h.dia ? h.dia.toFixed(2) : 'Ø'} value={holeDia[h.key] ?? ''} onChange={(e) => setHoleDia({ ...holeDia, [h.key]: e.target.value })} className="w-14 rounded border border-slate-300 px-1 py-0.5" />
                  depth<input type="number" min={0} step={0.5} placeholder="through" value={depths[h.key] ?? ''} onChange={(e) => setDepths({ ...depths, [h.key]: e.target.value })} className="w-16 rounded border border-slate-300 px-1 py-0.5" /> mm
                </label>
              ))}
            </div>
          )}
        </div>
      </details>
      {autoTurned && (
        <label className="flex items-start gap-2 text-[11px] text-slate-600">
          <input type="checkbox" checked={turnedOn} onChange={(e) => setTurnedOn(e.target.checked)} className="mt-0.5" />
          <span>Round part (the {autoTurned === 'z' ? label.plan.toLowerCase() : label.side.toLowerCase()} view is circles): build it by revolving the front profile. Slots and flats in the front view are kept.</span>
        </label>
      )}
      {single && sec && (
        <label className="flex items-start gap-2 text-[11px] text-slate-600">
          <input type="checkbox" checked={secOn} onChange={(e) => setSecOn(e.target.checked)} className="mt-0.5" />
          <span>
            Only one view: read it as a round part about the {sec.axis === 'h' ? 'horizontal' : 'vertical'} axis (pink line; the view is {(sec.sym * 100).toFixed(0)}% symmetric about it).
            {sec.hatched ? ' Section hatching found, so the bore is read from it.' : ' No hatching: taken as solid.'}
            {roles.iso ? (isoRound !== null ? ` Isometric match ${(isoRound * 100).toFixed(0)}%${isoRound < 0.5 ? ' (low: check that this is a round part)' : ''}.` : '') : ' No isometric view found to compare with.'}
          </span>
        </label>
      )}
      {round1 && sec && sec.notes.map((n) => <p key={n} className="text-[10px] text-amber-700">{n}</p>)}
      {!round1 && sizeChecks.length > 0 && <p className="text-[10px] text-slate-500">Model size (mm): {sizeChecks.join('; ')}. Sizes not marked come from measuring the drawing.</p>}
      <button className="gl-btn gl-btn--primary" disabled={st.kind === 'busy'} onClick={build}>
        {st.kind === 'busy' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Box className="h-3.5 w-3.5" />} Build 3D solid
      </button>
      {roles.iso && (
        <div className="flex flex-col gap-1 rounded border border-dashed border-purple-300 p-1.5 text-[10px] text-slate-600">
          {isoP ? (
            <span>
              Isometric profile found: {isoP.outline.length} corners, {isoP.holes.length} hole{isoP.holes.length === 1 ? '' : 's'}
              {isoFit ? ` (about ${(isoP.widthPx * isoFit.k).toFixed(1)} x ${(isoP.heightPx * isoFit.k).toFixed(1)}, ${(isoP.lengthPx * isoFit.k).toFixed(1)} long)` : ''}.
              For simple block parts only: hidden sides are assumed plain and holes through.
            </span>
          ) : (
            <span>No straight-edged profile face found in the isometric view.</span>
          )}
          <button className="gl-btn" disabled={st.kind === 'busy' || !isoP} onClick={buildIso} title="Build from the isometric view alone">
            <Box className="h-3.5 w-3.5" /> Build from the isometric view only
          </button>
        </div>
      )}
      {st.kind === 'busy' && <p className="text-[11px] text-slate-600" role="status">{st.msg}</p>}
      {st.kind === 'err' && <div className="gl-issue gl-issue--error"><CircleAlert className="h-4 w-4 shrink-0" /> {st.msg}</div>}
      {st.kind === 'ok' && (
        <div className="gl-issue gl-issue--ok flex-col items-start">
          <span className="flex items-center gap-1"><CircleCheck className="h-4 w-4 shrink-0" /> Solid built: {st.r.bbox.map((v) => v.toFixed(1)).join(' x ')} mm. Download it from Export &gt; Download CAD Model (.stp).</span>
          <span className="rounded px-1.5 py-0.5 text-[11px] font-semibold text-white" style={{ background: st.grade.level === 'HIGH' ? '#16a34a' : st.grade.level === 'MEDIUM' ? '#d97706' : '#dc2626' }}>{st.grade.level} confidence</span>
          <ul className="list-disc pl-4 text-[10px]">{st.grade.reasons.map((w) => <li key={w}>{w}</li>)}</ul>
          {st.r.validation && (
            <p className="text-[10px]">
              Checks: {st.r.validation.solids} solid bod{st.r.validation.solids === 1 ? 'y' : 'ies'}, volume {st.r.validation.volume.toFixed(0)} mm³, geometry {st.r.validation.valid ? 'valid' : 'INVALID'}
              {st.r.validation.step ? (st.r.validation.step.ok ? '; STEP file read back: same volume, size and bodies.' : `; STEP read back differs (volume ${st.r.validation.step.volDiffPct.toFixed(2)}%, size ${st.r.validation.step.bboxDiff.toFixed(3)} mm).`) : '.'}
            </p>
          )}
          <table className="text-[10px]">
            <tbody>
              {st.items.map((it) => (
                <tr key={it.label}>
                  <td className="pr-2">{it.label}</td>
                  <td className="pr-2 text-right">{it.value === null ? '?' : `${Number(it.value.toFixed(2))}${it.unit ? ` ${it.unit}` : ''}`}</td>
                  <td className={it.source === 'read' || it.source === 'user' ? 'text-emerald-700' : it.source === 'unknown' ? 'text-red-700' : 'text-amber-700'}>{SOURCE_LABEL[it.source]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="list-disc pl-4 text-[10px]">
            {st.r.warnings.map((w) => <li key={w} className="text-amber-700">{w}</li>)}
            {st.r.report.map((w) => <li key={w}>{w}</li>)}
          </ul>
          <span className="text-[10px]">Fillets, chamfers, threads and text are not reconstructed. Compare the model with the isometric view before use.</span>
        </div>
      )}
    </div>
  );
}
