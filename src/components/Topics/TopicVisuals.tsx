/*
 * Interactive, light CAD-style visuals for the topic pages (BOM, Title Block, Engineering Analysis, Gears).
 * All values shown come from the examples already used on those pages; nothing here is new data.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Layers, Box } from 'lucide-react';

const INK = '#0b2545';
const BLUE = '#2563eb';

/* ═════════════════════════════════ BOM ═════════════════════════════════ */

/** the page's own BOM example (BOM Standards → "Visual BOM Documentation Example") */
const BOM_ROWS = [
  { id: 'asm', item: 1, pn: 'ASM-001', name: 'Main Assembly', qty: 1 },
  { id: 'housing', item: 2, pn: 'PRT-001', name: 'Housing', qty: 1 },
  { id: 'shaft', item: 3, pn: 'PRT-002', name: 'Shaft', qty: 1 },
  { id: 'gear', item: 4, pn: 'PRT-003', name: 'Gear', qty: 2 },
  { id: 'bearing', item: 5, pn: 'PRT-004', name: 'Bearing', qty: 2 },
] as const;
type PartId = (typeof BOM_ROWS)[number]['id'];

const ISO_Y = 0.5; // vertical squash of horizontal discs in the isometric view

/** a horizontal disc (or ring) extruded upward, drawn as stacked ellipses */
function IsoDisc({ r, h, y, side, top, hole = 0, teeth = 0 }: { r: number; h: number; y: number; side: string; top: string; hole?: number; teeth?: number }) {
  const n = Math.max(3, Math.round(h / 1.6));
  const outline = (rr: number) => {
    if (!teeth) return null;
    const pts: string[] = [];
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      const w = (Math.PI / teeth) * 0.55;
      for (const [ang, rad] of [[a - w, rr - 5], [a - w * 0.55, rr + 4], [a + w * 0.55, rr + 4], [a + w, rr - 5]] as const) {
        pts.push(`${(Math.cos(ang) * rad).toFixed(1)},${(Math.sin(ang) * rad * ISO_Y).toFixed(1)}`);
      }
    }
    return `M${pts.join('L')}Z`;
  };
  const tp = outline(r);
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const cy = y - (h * i) / (n - 1);
        return tp ? <path key={i} d={tp} transform={`translate(0 ${cy})`} fill={side} /> : <ellipse key={i} cx="0" cy={cy} rx={r} ry={r * ISO_Y} fill={side} />;
      })}
      {tp ? (
        <path d={tp} transform={`translate(0 ${y - h})`} fill={top} stroke="#1e3a5f" strokeWidth="0.8" />
      ) : (
        <ellipse cx="0" cy={y - h} rx={r} ry={r * ISO_Y} fill={top} stroke="#1e3a5f" strokeWidth="0.8" />
      )}
      {hole > 0 && <ellipse cx="0" cy={y - h} rx={hole} ry={hole * ISO_Y} fill="#22364d" />}
    </g>
  );
}

function IsoBlock({ w, d, h, y }: { w: number; d: number; h: number; y: number }) {
  // axis-aligned block seen isometrically, centred on x = 0, top face at y - h
  // same projection as IsoDisc: a horizontal circle of radius r becomes an ellipse r × r·ISO_Y
  const p = (x: number, z: number, up: number) => `${((x - z) * 0.7071).toFixed(1)},${(y - up + (x + z) * 0.7071 * ISO_Y).toFixed(1)}`;
  const hw = w / 2;
  const hd = d / 2;
  const top = [p(-hw, -hd, h), p(hw, -hd, h), p(hw, hd, h), p(-hw, hd, h)].join(' ');
  const left = [p(-hw, hd, h), p(hw, hd, h), p(hw, hd, 0), p(-hw, hd, 0)].join(' ');
  const right = [p(hw, -hd, h), p(hw, hd, h), p(hw, hd, 0), p(hw, -hd, 0)].join(' ');
  return (
    <g stroke="#1e3a5f" strokeWidth="0.8" strokeLinejoin="round">
      <polygon points={left} fill="#7f93ab" />
      <polygon points={right} fill="#9aaec4" />
      <polygon points={top} fill="#dbe6f2" />
    </g>
  );
}

/** exploded gearbox sub-assembly + expandable multi-level BOM tree, linked both ways */
export function BomAssemblyExplorer() {
  const [exploded, setExploded] = useState(true);
  const [open, setOpen] = useState(true);
  const [sel, setSel] = useState<PartId | null>(null);
  const e = exploded ? 1 : 0;

  // vertical stack along the shaft axis: [part, assembled y, exploded offset]
  const parts: { id: PartId; y: number; dy: number; node: React.ReactNode; key: string }[] = [
    { id: 'housing', key: 'housing', y: 0, dy: 0, node: <><IsoBlock w={150} d={150} h={34} y={212} /><ellipse cx="0" cy={178 - 0} rx="40" ry="20" fill="#22364d" /></> },
    { id: 'bearing', key: 'bearing1', y: 0, dy: -46, node: <IsoDisc r={38} h={14} y={180} side="#a16207" top="#e8c27a" hole={20} /> },
    { id: 'gear', key: 'gear1', y: 0, dy: -96, node: <IsoDisc r={66} h={16} y={160} side="#1d4ed8" top="#93c5fd" hole={18} teeth={22} /> },
    { id: 'gear', key: 'gear2', y: 0, dy: -146, node: <IsoDisc r={50} h={16} y={138} side="#1d4ed8" top="#bfdbfe" hole={18} teeth={17} /> },
    { id: 'bearing', key: 'bearing2', y: 0, dy: -192, node: <IsoDisc r={38} h={14} y={116} side="#a16207" top="#e8c27a" hole={20} /> },
  ];

  return (
    <div className="tv-card">
      <div className="tv-card-head">
        <span className="tv-chip"><Layers size={14} /> Multi-level BOM · Exploded view</span>
        <button type="button" className="tv-toggle" onClick={() => setExploded((v) => !v)} aria-pressed={exploded}>
          {exploded ? 'Assemble' : 'Explode'}
        </button>
      </div>
      <div className="tv-bom-grid">
        <svg viewBox="-150 -178 300 460" className="tv-svg tv-bom-svg" role="img" aria-label="Exploded gearbox sub-assembly linked to its bill of materials">
          {/* shaft (drawn first, sits through every part) */}
          <g className={`tv-part ${sel === 'shaft' ? 'is-sel' : ''} ${sel && sel !== 'shaft' ? 'is-dim' : ''}`} onClick={() => setSel(sel === 'shaft' ? null : 'shaft')} style={{ transform: `translateY(${e * -30}px)` }}>
            <rect x="-13" y={-128} width="26" height="318" fill="#64748b" />
            <rect x="-13" y={-128} width="9" height="318" fill="#94a3b8" />
            <ellipse cx="0" cy="-128" rx="13" ry="6.5" fill="#cbd5e1" stroke="#1e3a5f" strokeWidth="0.8" />
          </g>
          {parts.map((p) => (
            <g
              key={p.key}
              className={`tv-part ${sel === p.id ? 'is-sel' : ''} ${sel && sel !== p.id ? 'is-dim' : ''}`}
              style={{ transform: `translateY(${e * p.dy}px)` }}
              onClick={() => setSel(sel === p.id ? null : p.id)}
            >
              {p.node}
            </g>
          ))}
          {/* balloons (item numbers) */}
          <g className="tv-balloons" style={{ opacity: exploded ? 1 : 0 }}>
            {[
              { n: 2, x: 122, y: 214 },
              { n: 5, x: 66, y: 128 },
              { n: 4, x: 96, y: 52 },
              { n: 3, x: -38, y: -150 },
            ].map((b) => (
              <g key={b.n}>
                <circle cx={b.x} cy={b.y} r="11" fill="#fff" stroke={BLUE} strokeWidth="1.4" />
                <text x={b.x} y={b.y + 4} textAnchor="middle" className="tv-balloon-t">{b.n}</text>
              </g>
            ))}
          </g>
        </svg>

        <div className="tv-tree" role="tree" aria-label="Bill of materials tree">
          <button type="button" className="tv-tree-row tv-tree-root" onClick={() => setOpen((v) => !v)} aria-expanded={open} role="treeitem">
            <ChevronRight size={16} className={`transition-transform ${open ? 'rotate-90' : ''}`} />
            <Box size={16} />
            <span className="tv-tree-name">Main Assembly</span>
            <span className="tv-tree-pn">ASM-001</span>
            <span className="tv-tree-qty">×1</span>
          </button>
          <div className={`tv-tree-kids ${open ? 'is-open' : ''}`}>
            <div className="tv-tree-kids-inner">
              {BOM_ROWS.slice(1).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  role="treeitem"
                  className={`tv-tree-row tv-tree-leaf ${sel === r.id ? 'is-sel' : ''}`}
                  onClick={() => setSel(sel === r.id ? null : r.id)}
                  onMouseEnter={() => setSel(r.id)}
                >
                  <span className="tv-tree-item">{r.item}</span>
                  <span className="tv-tree-name">{r.name}</span>
                  <span className="tv-tree-pn">{r.pn}</span>
                  <span className="tv-tree-qty">×{r.qty}</span>
                </button>
              ))}
            </div>
          </div>
          <p className="tv-note">Level 0 is the assembly; level 1 lists its parts. Select a part to find it in the model. Data from this topic's BOM example.</p>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════ TITLE BLOCK ══════════════════════════════ */

/** the page's own sample title block (Motor Mounting Bracket, LASAK-MECH-001) */
const TB_FIELDS = [
  { id: 'company', label: 'Company', value: 'LASAK Technologies Pvt. Ltd.', x: 0, y: 0, w: 120, h: 22 },
  { id: 'drgNo', label: 'Drawing No.', value: 'LASAK-MECH-001', x: 120, y: 0, w: 90, h: 22 },
  { id: 'title', label: 'Part Name', value: 'Motor Mounting Bracket', x: 0, y: 22, w: 120, h: 18 },
  { id: 'material', label: 'Material', value: 'EN8', x: 120, y: 22, w: 90, h: 18 },
  { id: 'scale', label: 'Scale', value: '1:2', x: 0, y: 40, w: 40, h: 16 },
  { id: 'sheet', label: 'Sheet Size', value: 'A3', x: 40, y: 40, w: 40, h: 16 },
  { id: 'projection', label: 'Projection', value: 'First Angle', x: 80, y: 40, w: 70, h: 16 },
  { id: 'revision', label: 'Revision', value: '01', x: 150, y: 40, w: 60, h: 16 },
  { id: 'drawn', label: 'Drawn By', value: 'S. Gautham', x: 0, y: 56, w: 70, h: 16 },
  { id: 'checked', label: 'Checked By', value: 'Design Engineer', x: 70, y: 56, w: 70, h: 16 },
  { id: 'approved', label: 'Approved By', value: 'Manager', x: 140, y: 56, w: 70, h: 16 },
  { id: 'tol', label: 'General Tol.', value: 'ISO 2768-m', x: 0, y: 72, w: 70, h: 16 },
  { id: 'finish', label: 'Surface Finish', value: 'Ra 3.2 µm', x: 70, y: 72, w: 50, h: 16 },
  { id: 'weight', label: 'Weight', value: '1.25 kg', x: 120, y: 72, w: 40, h: 16 },
  { id: 'date', label: 'Date', value: '24-07-2026', x: 160, y: 72, w: 50, h: 16 },
] as const;

export function TitleBlockSheetExplorer() {
  const [sel, setSel] = useState<string>('drgNo');
  const f = TB_FIELDS.find((x) => x.id === sel)!;
  const TBX = 258;
  const TBY = 172;
  const SC = 1.27; // title block drawn larger than true scale so it stays legible
  return (
    <div className="tv-card">
      <div className="tv-card-head">
        <span className="tv-chip">A3 drawing sheet · ISO 7200 title block</span>
      </div>
      <svg viewBox="0 0 540 300" className="tv-svg" role="img" aria-label="Drawing sheet with an interactive title block">
        <rect x="6" y="6" width="528" height="288" fill="#fff" stroke={INK} strokeWidth="1.4" />
        <rect x="14" y="14" width="512" height="272" fill="none" stroke={INK} strokeWidth="0.6" opacity="0.45" />
        {/* bracket: front view + top view (first angle: top view below) */}
        <g stroke={INK} strokeWidth="1.5" fill="none">
          <path d="M60 40H200V60H80V150H60Z" />
          <path d="M60 175H200V215H60Z" />
          <circle cx="140" cy="195" r="7" />
          <circle cx="175" cy="195" r="7" />
        </g>
        <g stroke={BLUE} strokeWidth="0.8" strokeDasharray="10 3 2 3">
          <path d="M140 168V222M175 168V222M52 195H208" />
        </g>
        <g fill={BLUE} fontFamily="ui-monospace, monospace" fontSize="9" fontWeight="700">
          <path d="M60 30H200" stroke={BLUE} strokeWidth="0.8" />
          <text x="130" y="26" textAnchor="middle">140</text>
          <path d="M44 40V150" stroke={BLUE} strokeWidth="0.8" />
          <text x="40" y="98" textAnchor="middle" transform="rotate(-90 40 98)">110</text>
        </g>
        <text x="130" y="168" textAnchor="middle" className="tv-sheet-l">TOP VIEW</text>
        <text x="130" y="168" dy="-128" textAnchor="middle" className="tv-sheet-l">FRONT VIEW</text>

        {/* title block */}
        <g transform={`translate(${TBX} ${TBY}) scale(${SC})`}>
          {TB_FIELDS.map((c) => (
            <g key={c.id} className={`tv-tb-cell ${sel === c.id ? 'is-sel' : ''}`} onClick={() => setSel(c.id)} onMouseEnter={() => setSel(c.id)}>
              <rect x={c.x} y={c.y} width={c.w} height={c.h} />
              <text x={c.x + 3} y={c.y + 6.5} className="tv-tb-k">{c.label.toUpperCase()}</text>
              <text x={c.x + 3} y={c.y + c.h - 3.5} className="tv-tb-v">{c.value.length > Math.floor(c.w / 4.3) ? c.value.slice(0, Math.floor(c.w / 4.3) - 1) + '…' : c.value}</text>
            </g>
          ))}
        </g>
        {/* leader from the selected cell to the call-out */}
        <g className="tv-tb-leader" key={sel}>
          <path d={`M${TBX + (f.x + f.w / 2) * SC} ${TBY + f.y * SC}V161H${Math.min(494, Math.max(360, TBX + (f.x + f.w / 2) * SC))}V150`} fill="none" stroke={BLUE} strokeWidth="1" />
          <circle cx={TBX + (f.x + f.w / 2) * SC} cy={TBY + f.y * SC} r="2.5" fill={BLUE} />
        </g>
        <g transform="translate(352 106)">
          <rect width="150" height="44" rx="6" fill="#eaf2ff" stroke={BLUE} />
          <text x="8" y="16" className="tv-tb-callk">{f.label.toUpperCase()}</text>
          <text x="8" y="33" className="tv-tb-callv">{f.value.length > 24 ? f.value.slice(0, 23) + '…' : f.value}</text>
        </g>
      </svg>
      <div className="tv-fields" role="tablist" aria-label="Title block fields">
        {TB_FIELDS.map((c) => (
          <button key={c.id} type="button" role="tab" aria-selected={sel === c.id} className={`tv-field ${sel === c.id ? 'is-sel' : ''}`} onClick={() => setSel(c.id)}>
            {c.label}
          </button>
        ))}
      </div>
      <p className="tv-note">Select a field to locate it in the title block. Values are this topic's Motor Mounting Bracket sample.</p>
    </div>
  );
}

/* ═══════════════════════════ ENGINEERING ANALYSIS ═══════════════════════════ */

/** qualitative stress colour ramp: blue (low) → cyan → green → yellow → red (high) */
function ramp(t: number) {
  const s = Math.max(0, Math.min(1, t));
  const stops = [
    [0, [37, 99, 235]],
    [0.3, [6, 182, 212]],
    [0.52, [34, 197, 94]],
    [0.74, [250, 204, 21]],
    [1, [220, 38, 38]],
  ] as const;
  for (let i = 1; i < stops.length; i++) {
    if (s <= stops[i][0]) {
      const [a, ca] = stops[i - 1];
      const [b, cb] = stops[i];
      const k = (s - a) / (b - a);
      return `rgb(${ca.map((v, j) => Math.round(v + (cb[j] - v) * k)).join(',')})`;
    }
  }
  return 'rgb(220,38,38)';
}

/**
 * Cantilever plate with a hole, fixed at the left edge and loaded at the free end.
 * Colours follow the bending-stress pattern (largest at the fixed root, top and bottom fibres,
 * and around the hole). It is a qualitative teaching picture: no values are shown.
 */
export function FeaCantileverVisual() {
  const [mode, setMode] = useState<'stress' | 'mesh'>('stress');
  const [deformed, setDeformed] = useState(true);
  const [k, setK] = useState(1);
  const raf = useRef<number | null>(null);

  // animate the deformation scale towards its target
  useEffect(() => {
    const target = deformed ? 1 : 0;
    const start = performance.now();
    const from = k;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / 700);
      const e = 1 - Math.pow(1 - p, 3);
      setK(from + (target - from) * e);
      if (p < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deformed]);

  const L = 300;
  const H = 70;
  const NX = 20;
  const NY = 6;
  const HX = 205;
  const HY = 35;
  const HR = 13;

  const tris = useMemo(() => {
    const out: { p: [number, number][]; s: number }[] = [];
    for (let i = 0; i < NX; i++) {
      for (let j = 0; j < NY; j++) {
        const x0 = (L / NX) * i;
        const x1 = (L / NX) * (i + 1);
        const y0 = (H / NY) * j;
        const y1 = (H / NY) * (j + 1);
        const cells: [number, number][][] = [
          [[x0, y0], [x1, y0], [x1, y1]],
          [[x0, y0], [x1, y1], [x0, y1]],
        ];
        for (const c of cells) {
          const cx = (c[0][0] + c[1][0] + c[2][0]) / 3;
          const cy = (c[0][1] + c[1][1] + c[2][1]) / 3;
          if (Math.hypot(cx - HX, cy - HY) < HR) continue; // the hole
          const bending = ((L - cx) / L) * (Math.abs(cy - H / 2) / (H / 2)); // M(x)·|y|
          const hole = Math.max(0, 1 - (Math.hypot(cx - HX, cy - HY) - HR) / 18) * 0.55;
          out.push({ p: c, s: Math.min(1, bending * 1.05 + hole) });
        }
      }
    }
    return out;
  }, []);

  // cantilever deflection shape v(x) ∝ x²(3L − x), exaggerated for display
  const defl = (x: number) => (k * 34 * (x * x * (3 * L - x))) / (2 * L * L * L);
  const tx = (x: number, y: number) => `${(40 + x).toFixed(1)},${(60 + y + defl(x)).toFixed(1)}`;

  return (
    <div className="tv-card">
      <div className="tv-card-head">
        <span className="tv-chip">FEA · cantilever plate under end load</span>
        <div className="flex gap-1.5">
          <button type="button" className={`tv-toggle ${mode === 'stress' ? 'is-on' : ''}`} onClick={() => setMode('stress')}>Stress</button>
          <button type="button" className={`tv-toggle ${mode === 'mesh' ? 'is-on' : ''}`} onClick={() => setMode('mesh')}>Mesh</button>
          <button type="button" className={`tv-toggle ${deformed ? 'is-on' : ''}`} onClick={() => setDeformed((v) => !v)}>Deformed</button>
        </div>
      </div>
      <svg viewBox="0 0 400 210" className="tv-svg" role="img" aria-label="Finite element model of a cantilever plate showing a stress heatmap and deflection">
        {/* fixed support */}
        <g>
          <rect x="22" y="44" width="18" height="102" fill="#e2e8f0" />
          {Array.from({ length: 9 }, (_, i) => (
            <path key={i} d={`M22 ${50 + i * 11}l-10 9`} stroke={INK} strokeWidth="1" />
          ))}
          <path d="M40 44V146" stroke={INK} strokeWidth="2" />
        </g>
        {/* undeformed outline */}
        {k > 0.02 && <rect x="40" y="60" width={L} height={H} fill="none" stroke="#94a3b8" strokeDasharray="4 3" />}
        {/* elements */}
        <g>
          {tris.map((t, i) => (
            <polygon
              key={i}
              points={t.p.map(([x, y]) => tx(x, y)).join(' ')}
              fill={mode === 'stress' ? ramp(t.s) : '#e8f0fa'}
              stroke={mode === 'mesh' ? '#1e3a5f' : ramp(t.s)}
              strokeWidth={mode === 'mesh' ? 0.6 : 0.3}
            />
          ))}
          {mode === 'mesh' &&
            Array.from({ length: (NX + 1) * (NY + 1) }, (_, n) => {
              const x = (L / NX) * (n % (NX + 1));
              const y = (H / NY) * Math.floor(n / (NX + 1));
              if (Math.hypot(x - HX, y - HY) < HR - 1) return null;
              const [px, py] = tx(x, y).split(',');
              return <circle key={n} cx={px} cy={py} r="1.4" fill={BLUE} />;
            })}
          {/* hole edge */}
          <ellipse cx={40 + HX} cy={60 + HY + defl(HX)} rx={HR} ry={HR} fill="#fff" stroke={INK} strokeWidth="1" />
        </g>
        {/* load arrow at the free end */}
        <g transform={`translate(${40 + L - 6} ${60 + defl(L) - 44})`}>
          <path d="M0 0V36" stroke="#dc2626" strokeWidth="2.4" />
          <path d="M-6 30L0 42L6 30Z" fill="#dc2626" />
          <text x="8" y="12" className="tv-fea-l" fill="#dc2626">F</text>
        </g>
        <text x="16" y="168" className="tv-fea-s">FIXED SUPPORT</text>
        <path d={`M${40 + HX} ${60 + defl(HX) - 6}V${60 + HY + defl(HX) - HR}`} stroke={INK} strokeWidth="0.8" />
        <text x={40 + HX} y={60 + defl(HX) - 10} textAnchor="middle" className="tv-fea-s">STRESS CONCENTRATION AT HOLE</text>
        {/* legend */}
        <defs>
          <linearGradient id="tvRamp" x1="0" x2="1">
            {[0, 0.3, 0.52, 0.74, 1].map((s) => (
              <stop key={s} offset={s} stopColor={ramp(s)} />
            ))}
          </linearGradient>
        </defs>
        <rect x="120" y="186" width="160" height="9" rx="4.5" fill="url(#tvRamp)" />
        <text x="114" y="194" textAnchor="end" className="tv-fea-s">LOW</text>
        <text x="286" y="194" className="tv-fea-s">HIGH</text>
      </svg>
      <p className="tv-note">A qualitative picture of how an FEA result is read: the mesh of nodes and elements, the stress heatmap, and the exaggerated deflected shape. No numerical results are implied.</p>
    </div>
  );
}

/* ═════════════════════════════════ GEARS ═════════════════════════════════ */

/** spur gear outline with trapezoidal (involute-like) teeth; pitch radius = m·z/2 */
function gearPath(z: number, m: number) {
  const r = (m * z) / 2;
  const ra = r + m;
  const rf = r - 1.25 * m;
  const pitch = (Math.PI * 2) / z;
  const pts: string[] = [];
  for (let i = 0; i < z; i++) {
    const a = i * pitch;
    const seq: [number, number][] = [
      [a - pitch * 0.5, rf],
      [a - pitch * 0.27, rf],
      [a - pitch * 0.16, ra],
      [a + pitch * 0.16, ra],
      [a + pitch * 0.27, rf],
    ];
    for (const [ang, rad] of seq) pts.push(`${(Math.cos(ang) * rad).toFixed(2)},${(Math.sin(ang) * rad).toFixed(2)}`);
  }
  return `M${pts.join('L')}Z`;
}

/**
 * Three meshing spur gears (same module) turning at speeds inversely proportional to their
 * tooth counts, so the pitch-line speed is equal everywhere, as in a real gear train.
 */
export function GearTrainVisual() {
  const m = 6;
  const g = [
    { z: 12, label: 'DRIVER', fill: '#2563eb', top: '#93c5fd' },
    { z: 24, label: 'IDLER', fill: '#64748b', top: '#cbd5e1' },
    { z: 18, label: 'DRIVEN', fill: '#0891b2', top: '#a5f3fc' },
  ];
  const r = g.map((x) => (m * x.z) / 2);
  const phi = 0; // driver → idler direction
  const c0 = { x: 78, y: 118 };
  const c1 = { x: c0.x + (r[0] + r[1]) * Math.cos(phi), y: c0.y + (r[0] + r[1]) * Math.sin(phi) };
  const rot1 = phi * (180 / Math.PI) + 180 + 180 / g[1].z;
  // idler → driven at a tooth-gap direction of the idler
  const psiDeg = phi * (180 / Math.PI) + 180 + (360 / g[1].z) * 14; // 14 gaps round from the contact with the driver (≈30° below horizontal)
  const psi = (psiDeg * Math.PI) / 180;
  const c2 = { x: c1.x + (r[1] + r[2]) * Math.cos(psi), y: c1.y + (r[1] + r[2]) * Math.sin(psi) };
  const rot2 = psiDeg + 180;
  const rot0 = phi * (180 / Math.PI);
  const T = 0.5; // seconds per tooth
  const centres = [c0, c1, c2];
  const starts = [rot0, rot1, rot2];
  const dirs = [1, -1, 1];

  return (
    <div className="tv-card">
      <div className="tv-card-head">
        <span className="tv-chip">Simple gear train · equal module m</span>
      </div>
      <svg viewBox="0 0 400 290" className="tv-svg" role="img" aria-label="Three meshing spur gears rotating as a gear train">
        <defs>
          <radialGradient id="tvGearShade" cx="35%" cy="30%" r="80%">
            <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>
        {g.map((gear, i) => {
          const c = centres[i];
          const dur = gear.z * T;
          return (
            <g key={i} transform={`translate(${c.x.toFixed(2)} ${c.y.toFixed(2)})`}>
              <circle r={r[i]} fill="none" stroke={BLUE} strokeWidth="0.7" strokeDasharray="5 3" opacity="0.6" />
              <g transform={`rotate(${starts[i].toFixed(3)})`}>
                <g>
                  <animateTransform attributeName="transform" type="rotate" from="0" to={`${dirs[i] * 360}`} dur={`${dur}s`} repeatCount="indefinite" />
                  <path d={gearPath(gear.z, m)} fill={gear.fill} stroke="#0b2545" strokeWidth="1" />
                  <circle r={r[i] - 1.25 * m - 3} fill={gear.top} />
                  <circle r={r[i] - 1.25 * m - 3} fill="url(#tvGearShade)" />
                  {Array.from({ length: gear.z > 15 ? 5 : 0 }, (_, h) => {
                    const a = (h / 5) * Math.PI * 2;
                    const rr = (r[i] - 1.25 * m) * 0.55;
                    return <circle key={h} cx={Math.cos(a) * rr} cy={Math.sin(a) * rr} r={r[i] * 0.09} fill="#fff" stroke="#0b2545" strokeWidth="0.6" />;
                  })}
                  <path d={`M0 ${-m * 0.9}V${-(r[i] - 1.25 * m - 3)}`} stroke="#0b2545" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
                </g>
              </g>
              <circle r={m * 1.3} fill="#e2e8f0" stroke="#0b2545" strokeWidth="1" />
              <circle r={m * 0.55} fill="#0b2545" />
              <text y={r[i] + m + 18} textAnchor="middle" className="tv-gear-l">{gear.label}</text>
              <text y={r[i] + m + 31} textAnchor="middle" className="tv-gear-z">z = {gear.z}</text>
            </g>
          );
        })}
      </svg>
      <div className="tv-ratio">
        <span className="tv-ratio-f">i = z<sub>driven</sub> ÷ z<sub>driver</sub> = 18 ÷ 12 = 1.5</span>
        <span className="tv-ratio-n">The idler changes the direction of rotation, not the ratio. Speed falls as the ratio rises.</span>
      </div>
    </div>
  );
}
