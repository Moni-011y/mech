import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useInView } from 'framer-motion';
import {
  Box,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Cpu,
  FileText,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  Ruler,
  ShieldCheck,
  ShoppingCart,
  Users,
  Wrench,
  XCircle,
  Factory,
  PenTool,
  Settings2,
  Truck,
  BookOpen,
  type LucideIcon,
} from 'lucide-react';

/* ───────── shared helpers ───────── */

/** steps through 0..n-1 on a timer while visible; returns [index, setIndex, playing, setPlaying] */
export function useAutoStep(n: number, ms = 1600, loop = true) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { margin: '-80px' });
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    if (!visible || !playing) return;
    const t = window.setInterval(() => setI((x) => (x + 1 >= n ? (loop ? 0 : (setPlaying(false), x)) : x + 1)), ms);
    return () => window.clearInterval(t);
  }, [visible, playing, n, ms, loop]);
  return { ref, i, setI, playing, setPlaying };
}

export function PlayBtn({ playing, onToggle }: { playing: boolean; onToggle: () => void }) {
  return (
    <button type="button" className="sm-chip !py-1" onClick={onToggle}>
      {playing ? <Pause size={13} /> : <Play size={13} />} {playing ? 'Pause' : 'Play'}
    </button>
  );
}

export type FigSize = 'sm' | 'md' | 'lg' | 'full';

/** framed figure: compact header + body; width capped by size (sm 400 · md 620 · lg 760) and centred */
export function Panel({ title, right, children, className = '', size = 'md' }: { title: string; right?: ReactNode; children: ReactNode; className?: string; size?: FigSize }) {
  return (
    <figure className={`plm-fig ${size === 'full' ? '' : `plm-fig-${size}`} ${className}`}>
      <div className="plm-fig-head">
        <figcaption className="plm-fig-title">{title}</figcaption>
        {right}
      </div>
      <div className="@container p-3.5 sm:p-4">{children}</div>
    </figure>
  );
}

function Toggle<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex rounded-full border border-slate-200 bg-white p-0.5">
      {options.map(([v, l]) => (
        <button
          key={v}
          type="button"
          onClick={() => onChange(v)}
          className={`rounded-full px-3 py-1 text-[12.5px] font-extrabold transition ${value === v ? 'bg-[#0b2545] text-white' : 'text-slate-600 hover:text-blue-600'}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

/* ───────── 1.1 product examples ───────── */

export function ProductGallery() {
  const items = [
    { name: 'Automobile', text: 'Contains thousands of individual components.', svg: <CarSvg /> },
    { name: 'Water Pump', text: 'Includes impeller, shaft, casing, and bearings.', svg: <PumpSvg /> },
    { name: 'Smartphone', text: 'Combines electronic, mechanical, and software components.', svg: <PhoneSvg /> },
    { name: 'CNC Machine', text: 'Contains mechanical, electrical, and control systems.', svg: <CncSvg /> },
  ];
  return (
    <div className="grid gap-3 @md:grid-cols-2 @2xl:grid-cols-4">
      {items.map((x, i) => (
        <motion.div
          key={x.name}
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: i * 0.07 }}
          className="sm-lift group rounded-2xl border border-slate-200 bg-white p-3"
        >
          <div className="grid h-28 place-items-center rounded-xl bg-gradient-to-br from-[#f4f9ff] to-[#ecfeff]">
            <div className="h-24 w-full transition-transform duration-300 group-hover:scale-105">{x.svg}</div>
          </div>
          <div className="mt-2 text-[15.5px] font-black text-[#0b2545]">{x.name}</div>
          <div className="text-[13.5px] leading-snug text-slate-600">{x.text}</div>
        </motion.div>
      ))}
    </div>
  );
}

const ink = '#0b2545';
const acc = '#2563eb';
function CarSvg() {
  return (
    <svg viewBox="0 0 160 90" className="h-full w-full">
      <path d="M18 60 L26 42 Q30 34 40 33 L64 31 L80 18 Q86 13 96 13 L116 14 Q126 15 132 24 L142 40 Q150 42 150 52 L150 60 Z" fill="#dbeafe" stroke={ink} strokeWidth={2} strokeLinejoin="round" />
      <path d="M70 33 L84 20 L100 20 L100 33 Z M106 33 L106 20 L116 20 Q122 21 126 28 L129 33 Z" fill="#fff" stroke={acc} strokeWidth={1.5} />
      {[46, 124].map((x) => (
        <g key={x}>
          <circle cx={x} cy={62} r={12} fill={ink} />
          <motion.g animate={{ rotate: 360 }} transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }} style={{ transformOrigin: `${x}px 62px` }}>
            <circle cx={x} cy={62} r={6} fill="#cbd5e1" />
            <line x1={x - 6} y1={62} x2={x + 6} y2={62} stroke={ink} strokeWidth={1.5} />
            <line x1={x} y1={56} x2={x} y2={68} stroke={ink} strokeWidth={1.5} />
          </motion.g>
        </g>
      ))}
      <line x1={10} y1={76} x2={154} y2={76} stroke="#cbd5e1" strokeWidth={2} />
    </svg>
  );
}
function PumpSvg() {
  return (
    <svg viewBox="0 0 160 90" className="h-full w-full">
      <rect x={14} y={64} width={130} height={8} rx={2} fill="#cbd5e1" />
      <rect x={20} y={34} width={52} height={28} rx={5} fill="#dbeafe" stroke={ink} strokeWidth={2} />
      {[28, 36, 44, 52, 60].map((x) => (
        <line key={x} x1={x} y1={36} x2={x} y2={60} stroke="#93c5fd" strokeWidth={1.5} />
      ))}
      <rect x={72} y={44} width={16} height={8} fill="#94a3b8" stroke={ink} strokeWidth={1.5} />
      <circle cx={110} cy={46} r={20} fill="#e0f2fe" stroke={ink} strokeWidth={2} />
      <motion.g animate={{ rotate: 360 }} transition={{ duration: 1.4, repeat: Infinity, ease: 'linear' }} style={{ transformOrigin: '110px 46px' }}>
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <path key={a} d="M110 46 Q116 38 110 30" fill="none" stroke={acc} strokeWidth={2.5} transform={`rotate(${a} 110 46)`} />
        ))}
        <circle cx={110} cy={46} r={4} fill={ink} />
      </motion.g>
      <rect x={104} y={14} width={12} height={12} fill="#dbeafe" stroke={ink} strokeWidth={1.5} />
      <rect x={130} y={42} width={18} height={10} fill="#dbeafe" stroke={ink} strokeWidth={1.5} />
    </svg>
  );
}
function PhoneSvg() {
  return (
    <svg viewBox="0 0 160 90" className="h-full w-full">
      <rect x={58} y={6} width={44} height={78} rx={8} fill={ink} />
      <rect x={62} y={14} width={36} height={60} rx={3} fill="#e0f2fe" />
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => <motion.rect key={`${r}${c}`} x={66 + c * 11} y={20 + r * 13} width={8} height={8} rx={2} fill={acc} animate={{ opacity: [0.35, 1, 0.35] }} transition={{ duration: 2, delay: (r + c) * 0.2, repeat: Infinity }} />),
      )}
      <rect x={72} y={62} width={16} height={4} rx={2} fill="#93c5fd" />
      <circle cx={80} cy={79} r={2} fill="#64748b" />
    </svg>
  );
}
function CncSvg() {
  return (
    <svg viewBox="0 0 160 90" className="h-full w-full">
      <rect x={14} y={66} width={132} height={10} rx={2} fill="#94a3b8" stroke={ink} strokeWidth={1.5} />
      <rect x={100} y={10} width={26} height={56} fill="#dbeafe" stroke={ink} strokeWidth={2} />
      <rect x={70} y={18} width={40} height={16} rx={2} fill="#bfdbfe" stroke={ink} strokeWidth={1.5} />
      <motion.g animate={{ y: [0, 10, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}>
        <rect x={78} y={34} width={10} height={14} fill="#64748b" />
        <rect x={81} y={48} width={4} height={8} fill={ink} />
      </motion.g>
      <motion.g animate={{ x: [-12, 12, -12] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}>
        <rect x={40} y={58} width={70} height={8} fill="#cbd5e1" stroke={ink} strokeWidth={1.5} />
        <rect x={68} y={52} width={30} height={6} fill="#fcd34d" stroke="#b45309" strokeWidth={1} />
      </motion.g>
      <rect x={22} y={24} width={20} height={26} rx={2} fill="#0b2545" />
      <rect x={25} y={27} width={14} height={9} fill="#38bdf8" />
    </svg>
  );
}

/* ───────── 1.3 PLM connects departments ───────── */

const DEPTS: { name: string; icon: LucideIcon; need?: string }[] = [
  { name: 'Design', icon: PenTool, need: "Creates the car's 3D model." },
  { name: 'Engineering', icon: Settings2 },
  { name: 'Manufacturing', icon: Factory, need: 'Needs the correct design information to plan production.' },
  { name: 'Quality', icon: ShieldCheck, need: 'Needs specifications to inspect the product.' },
  { name: 'Purchase', icon: ShoppingCart, need: 'Needs the component details to purchase materials.' },
  { name: 'Sales', icon: Truck },
  { name: 'Maintenance', icon: Wrench },
];

export function PlmHub() {
  const [mode, setMode] = useState<'without' | 'with'>('with');
  const [sel, setSel] = useState<number | null>(null);
  const W = 470;
  const H = 300;
  const cx = W / 2;
  const cy = H / 2;
  const rx = 170;
  const ry = 112;
  const revs = ['Rev C', 'Rev A', 'Rev C', 'Rev B', 'Rev A', 'Rev B', 'Rev C'];
  return (
    <Panel
      size="lg" title="PLM connects departments · automobile example"
      right={<Toggle value={mode} onChange={setMode} options={[['without', 'Without coordination'], ['with', 'With PLM']]} />}
    >
      <div className="grid items-center gap-4 @2xl:grid-cols-[minmax(0,1fr)_240px]">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
          {DEPTS.map((d, i) => {
            const a = (i / DEPTS.length) * Math.PI * 2 - Math.PI / 2;
            const x = cx + rx * Math.cos(a);
            const y = cy + ry * Math.sin(a);
            const on = sel === i;
            return (
              <g key={d.name}>
                {mode === 'with' ? (
                  <line x1={cx} y1={cy} x2={x} y2={y} stroke={on ? '#2563eb' : '#7dd3fc'} strokeWidth={on ? 3 : 2} className="plm-flow" />
                ) : (
                  <line x1={cx} y1={cy} x2={x} y2={y} stroke="#e2e8f0" strokeWidth={1.5} strokeDasharray="2 6" />
                )}
              </g>
            );
          })}
          <motion.g animate={{ scale: mode === 'with' ? 1 : 0.85, opacity: mode === 'with' ? 1 : 0.45 }} style={{ transformOrigin: `${cx}px ${cy}px` }}>
            <circle cx={cx} cy={cy} r={42} fill="url(#hubG)" />
            <defs>
              <radialGradient id="hubG">
                <stop offset="0" stopColor="#3b82f6" />
                <stop offset="1" stopColor="#0891b2" />
              </radialGradient>
            </defs>
            <text x={cx} y={cy - 2} textAnchor="middle" fontSize={20} fontWeight={900} fill="#fff">
              PLM
            </text>
            <text x={cx} y={cy + 14} textAnchor="middle" fontSize={8.5} fontWeight={800} fill="#e0f2fe">
              {mode === 'with' ? 'ONE APPROVED VERSION' : 'NOT CONNECTED'}
            </text>
          </motion.g>
          {DEPTS.map((d, i) => {
            const a = (i / DEPTS.length) * Math.PI * 2 - Math.PI / 2;
            const x = cx + rx * Math.cos(a);
            const y = cy + ry * Math.sin(a);
            const on = sel === i;
            const rev = mode === 'with' ? 'Rev C' : revs[i];
            const bad = mode === 'without' && rev !== 'Rev C';
            return (
              <g key={d.name} onClick={() => setSel(on ? null : i)} style={{ cursor: 'pointer' }}>
                <rect x={x - 62} y={y - 21} width={124} height={42} rx={12} fill={on ? '#eff6ff' : '#fff'} stroke={on ? '#2563eb' : '#cfe0f5'} strokeWidth={on ? 2 : 1.3} />
                <foreignObject x={x - 55} y={y - 15} width={18} height={18} style={{ pointerEvents: 'none' }}>
                  <div style={{ color: '#2563eb' }}>
                    <d.icon size={16} />
                  </div>
                </foreignObject>
                <text x={x - 33} y={y - 3} fontSize={11} fontWeight={900} fill={ink}>
                  {d.name}
                </text>
                <rect x={x - 33} y={y + 4} width={42} height={12} rx={4} fill={bad ? '#fee2e2' : '#dcfce7'} />
                <text x={x - 12} y={y + 13} textAnchor="middle" fontSize={8.5} fontWeight={800} fill={bad ? '#b91c1c' : '#047857'}>
                  {rev}
                </text>
              </g>
            );
          })}
        </svg>
        <div className="space-y-2">
          <AnimatePresence mode="wait">
            <motion.div key={`${mode}-${sel}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-2xl border border-slate-200 bg-white p-3 text-[14px] leading-relaxed text-slate-700">
              {sel !== null && DEPTS[sel].need ? (
                <>
                  <b className="text-[#0b2545]">{DEPTS[sel].name}: </b>
                  {DEPTS[sel].need}
                </>
              ) : mode === 'without' ? (
                <>
                  <b className="text-rose-700">Without proper coordination, </b>different departments may use different versions of the same design.
                </>
              ) : (
                <>
                  <b className="text-blue-700">With PLM, </b>authorized departments can access the correct product information in a coordinated environment.
                </>
              )}
            </motion.div>
          </AnimatePresence>
          <p className="text-[12.5px] text-slate-500">Click Design, Manufacturing, Purchase or Quality to see what each needs in the car example.</p>
        </div>
      </div>
    </Panel>
  );
}

/* ───────── 1.4 journey vs management ───────── */

export function JourneyVsPlm() {
  const { ref, i } = useAutoStep(6, 900);
  return (
    <div ref={ref} className="plm-fig plm-fig-lg p-4">
      <div className="mb-2 flex items-center justify-between font-mono text-[11.5px] font-extrabold uppercase tracking-wider">
        <span className="text-slate-500">Product lifecycle = the journey</span>
        <span className="text-cyan-700">PLM = manages the journey</span>
      </div>
      <svg viewBox="0 0 600 150" className="w-full">
        <rect x={10} y={12} width={580} height={34} rx={10} fill="#ecfeff" stroke="#a5f3fc" />
        <text x={300} y={34} textAnchor="middle" fontSize={12.5} fontWeight={900} fill="#0e7490">
          PLM layer — drawings · BOM · revisions · engineering changes · workflows
        </text>
        {['Idea', 'Design', 'Develop', 'Manufacture', 'Service', 'Disposal'].map((s, k) => {
          const x = 60 + k * 96;
          const on = k <= i;
          return (
            <g key={s}>
              <line x1={x} y1={46} x2={x} y2={88} stroke={on ? '#06b6d4' : '#e2e8f0'} strokeWidth={2} className={on ? 'plm-flow' : ''} />
              <circle cx={x} cy={104} r={16} fill={on ? '#2563eb' : '#fff'} stroke={on ? '#1d4ed8' : '#cbd5e1'} strokeWidth={2} />
              <text x={x} y={109} textAnchor="middle" fontSize={12} fontWeight={900} fill={on ? '#fff' : '#94a3b8'}>
                {k + 1}
              </text>
              <text x={x} y={138} textAnchor="middle" fontSize={11.5} fontWeight={800} fill={on ? ink : '#94a3b8'}>
                {s}
              </text>
              {k < 5 && <line x1={x + 18} y1={104} x2={x + 78} y2={104} stroke={k < i ? '#2563eb' : '#e2e8f0'} strokeWidth={3} />}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ───────── 2.1 PDM inside PLM ───────── */

export function PdmVsPlm({ size = 'md' }: { size?: FigSize }) {
  const [hover, setHover] = useState<'pdm' | 'plm' | null>(null);
  const pdm = ['CAD files', 'Drawings', 'Specifications', 'Documents', 'Revisions'];
  const plm = ['Idea', 'Design', 'Development & testing', 'Manufacturing', 'Sales & service', 'End-of-life'];
  return (
    <Panel size={size} title="PDM vs PLM — scope comparison">
      <div className="grid items-center gap-5 @lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <svg viewBox="0 0 320 260" className="mx-auto w-full max-w-[260px]">
          <motion.ellipse cx={160} cy={130} rx={150} ry={120} fill={hover === 'plm' ? '#e0f2fe' : '#f0f9ff'} stroke="#06b6d4" strokeWidth={2} onMouseEnter={() => setHover('plm')} onMouseLeave={() => setHover(null)} />
          {plm.map((t, k) => {
            const a = (k / plm.length) * Math.PI * 2 - Math.PI / 2;
            return (
              <text key={t} x={160 + 118 * Math.cos(a)} y={134 + 96 * Math.sin(a)} textAnchor="middle" fontSize={10.5} fontWeight={800} fill="#0e7490" style={{ pointerEvents: 'none' }}>
                {t}
              </text>
            );
          })}
          <motion.circle cx={160} cy={130} r={62} fill={hover === 'pdm' ? '#2563eb' : '#3b82f6'} onMouseEnter={() => setHover('pdm')} onMouseLeave={() => setHover(null)} animate={{ scale: hover === 'pdm' ? 1.05 : 1 }} style={{ transformOrigin: '160px 130px' }} />
          <text x={160} y={126} textAnchor="middle" fontSize={20} fontWeight={900} fill="#fff" style={{ pointerEvents: 'none' }}>
            PDM
          </text>
          <text x={160} y={144} textAnchor="middle" fontSize={9} fontWeight={800} fill="#dbeafe" style={{ pointerEvents: 'none' }}>
            ENGINEERING DATA
          </text>
          <text x={160} y={34} textAnchor="middle" fontSize={13} fontWeight={900} fill="#0b2545" style={{ pointerEvents: 'none' }}>
            PLM
          </text>
        </svg>
        <div className="space-y-3">
          <div className={`rounded-2xl border p-3 transition ${hover === 'pdm' ? 'border-blue-400 bg-blue-50' : 'border-slate-200 bg-white'}`}>
            <div className="text-[14px] font-black text-blue-700">PDM — Product Data Management</div>
            <div className="mt-1 flex flex-wrap gap-1">
              {pdm.map((x) => (
                <span key={x} className="rounded-md bg-blue-100 px-2 py-0.5 text-[12px] font-bold text-blue-800">
                  {x}
                </span>
              ))}
            </div>
            <p className="mt-1.5 text-[13.5px] text-slate-600">Generally focuses on managing product engineering data.</p>
          </div>
          <div className={`rounded-2xl border p-3 transition ${hover === 'plm' ? 'border-cyan-400 bg-cyan-50' : 'border-slate-200 bg-white'}`}>
            <div className="text-[14px] font-black text-cyan-700">PLM — Product Lifecycle Management</div>
            <p className="mt-1 text-[13.5px] text-slate-600">Covers a broader range of product lifecycle activities — from the initial idea to the final disposal.</p>
          </div>
        </div>
      </div>
    </Panel>
  );
}

/* ───────── 2.2–2.4 CAD → CAE → CAM ───────── */

const TOOLS = [
  { key: 'CAD', name: 'Computer-Aided Design', does: 'Create 2D drawings and 3D models', icon: PenTool },
  { key: 'CAE', name: 'Computer-Aided Engineering', does: 'Analyse and simulate performance before manufacturing', icon: Gauge },
  { key: 'CAM', name: 'Computer-Aided Manufacturing', does: 'Generate toolpaths and CNC programs', icon: Cpu },
  { key: 'CNC', name: 'CNC machine', does: 'Performs the machining operations', icon: Factory },
];

export function CaxFlow({ active }: { active: 'CAD' | 'CAE' | 'CAM' }) {
  return (
    <div className="grid gap-2 @md:grid-cols-4">
      {TOOLS.map((t, k) => {
        const on = t.key === active;
        return (
          <div key={t.key} className="relative">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: k * 0.08 }}
              className={`plm-node h-full rounded-2xl border p-3 ${on ? 'is-on' : 'border-slate-200 bg-white'}`}
            >
              <div className="flex items-center gap-2">
                <span className={`grid h-8 w-8 place-items-center rounded-lg ${on ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-600'}`}>
                  <t.icon size={16} />
                </span>
                <span className="font-mono text-[15px] font-black text-[#0b2545]">{t.key}</span>
              </div>
              <div className="mt-1 text-[12.5px] font-bold text-slate-500">{t.name}</div>
              <div className="mt-1 text-[13.5px] leading-snug text-slate-700">{t.does}</div>
            </motion.div>
            {k < 3 && (
              <ChevronRight size={18} className="absolute -right-3.5 top-1/2 z-10 hidden -translate-y-1/2 rounded-full bg-white text-cyan-500 @md:block" />
            )}
          </div>
        );
      })}
    </div>
  );
}

/** CAD: build a connecting rod in 4 steps (3D model → dimensions → features → drawing) */
export function ConrodBuild() {
  const steps = ['Create 3D model', 'Define dimensions', 'Add features', 'Prepare engineering drawing'];
  const { ref, i, setI, playing, setPlaying } = useAutoStep(4, 1700);
  return (
    <div ref={ref}>
      <Panel size="md" title="CAD · connecting rod for an automobile engine" right={<PlayBtn playing={playing} onToggle={() => setPlaying(!playing)} />}>
        <svg viewBox="0 0 520 190" className="w-full">
          {i === 3 && <rect x={8} y={8} width={504} height={174} fill="#fff" stroke={ink} strokeWidth={1.5} />}
          {i === 3 && (
            <g>
              <rect x={392} y={142} width={120} height={40} fill="#f8fafc" stroke={ink} strokeWidth={1} />
              <text x={400} y={158} fontSize={9} fontWeight={900} fill={ink}>
                CONNECTING ROD
              </text>
              <text x={400} y={173} fontSize={8} fill="#475569">
                ENGINEERING DRAWING
              </text>
            </g>
          )}
          <motion.g animate={{ opacity: 1 }}>
            <path
              d="M120 95 m-46 0 a46 46 0 1 0 92 0 a46 46 0 1 0 -92 0 M166 82 L350 86 L350 104 L166 108 Z M380 95 m-30 0 a30 30 0 1 0 60 0 a30 30 0 1 0 -60 0"
              fill={i === 3 ? 'none' : '#dbeafe'}
              stroke={ink}
              strokeWidth={2}
            />
            <circle cx={120} cy={95} r={i >= 2 ? 26 : 0} fill="#fff" stroke={ink} strokeWidth={i >= 2 ? 2 : 0} />
            <circle cx={380} cy={95} r={i >= 2 ? 15 : 0} fill="#fff" stroke={ink} strokeWidth={i >= 2 ? 2 : 0} />
            {i >= 2 && <rect x={190} y={90} width={140} height={10} rx={3} fill={i === 3 ? 'none' : '#bfdbfe'} stroke={acc} strokeDasharray={i === 3 ? '4 3' : undefined} />}
          </motion.g>
          {i >= 1 && (
            <g fontSize={11} fontWeight={800} fill={acc}>
              <line x1={120} y1={30} x2={380} y2={30} stroke={acc} strokeWidth={1.2} markerStart="url(#ar)" markerEnd="url(#ar)" />
              <line x1={120} y1={40} x2={120} y2={26} stroke={acc} />
              <line x1={380} y1={58} x2={380} y2={26} stroke={acc} />
              <text x={250} y={24} textAnchor="middle">
                centre distance
              </text>
              <defs>
                <marker id="ar" viewBox="0 0 10 10" refX={5} refY={5} markerWidth={6} markerHeight={6} orient="auto-start-reverse">
                  <path d="M0 0 L10 5 L0 10 z" fill={acc} />
                </marker>
              </defs>
            </g>
          )}
        </svg>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {steps.map((s, k) => (
            <button key={s} type="button" onClick={() => (setI(k), setPlaying(false))} className={`sm-step ${k === i ? 'is-on' : k < i ? 'is-done' : ''}`}>
              <span className="sm-step-n">{k + 1}</span>
              {s}
            </button>
          ))}
        </div>
      </Panel>
    </div>
  );
}

/** CAM: toolpath over an aluminium component */
export function CamToolpath() {
  const path = 'M70 60 L250 60 L250 76 L70 76 L70 92 L250 92 L250 108 L70 108 L70 124 L250 124';
  return (
    <Panel size="md" title="CAM · toolpath generated from the CAD model">
      <div className="grid items-center gap-4 @lg:grid-cols-[minmax(0,1fr)_220px]">
        <svg viewBox="0 0 400 190" className="w-full">
          <rect x={40} y={40} width={320} height={110} rx={6} fill="#e2e8f0" stroke="#64748b" strokeWidth={2} />
          <text x={48} y={34} fontSize={10.5} fontWeight={800} fill="#64748b">
            ALUMINIUM COMPONENT
          </text>
          <rect x={64} y={54} width={192} height={76} rx={4} fill="#cbd5e1" stroke="#94a3b8" strokeDasharray="4 3" />
          <path d={path} fill="none" stroke="#06b6d4" strokeWidth={1.5} strokeDasharray="5 4" opacity={0.7} />
          {[290, 330].map((x) => (
            <circle key={x} cx={x} cy={95} r={10} fill="#fff" stroke="#64748b" strokeWidth={2} />
          ))}
          <motion.g
            animate={{ offsetDistance: ['0%', '100%'] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
            style={{ offsetPath: `path('${path}')`, offsetRotate: '0deg' } as React.CSSProperties}
          >
            <circle r={9} fill="#f59e0b" stroke="#b45309" strokeWidth={2} />
            <circle r={3} fill="#fff" />
          </motion.g>
          <text x={160} y={170} textAnchor="middle" fontSize={11} fontWeight={800} fill="#0e7490">
            pocket machining toolpath
          </text>
          <text x={310} y={170} textAnchor="middle" fontSize={11} fontWeight={800} fill="#64748b">
            drilling
          </text>
        </svg>
        <div className="rounded-2xl border border-slate-200 bg-slate-950 p-3 font-mono text-[12px] leading-relaxed text-emerald-300">
          <div className="text-slate-400">; CNC program (from CAM)</div>
          <div>OPERATIONS:</div>
          {['Milling', 'Turning', 'Drilling', 'Boring', 'Pocket machining'].map((o, k) => (
            <motion.div key={o} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: 0.2 + k * 0.15 }}>
              &nbsp; {String(k + 1).padStart(2, '0')} {o}
            </motion.div>
          ))}
        </div>
      </div>
    </Panel>
  );
}

/** CAE: bracket under a load (default 500 N) — shows high-stress area and deformation */
export function BracketLoad({ title = 'CAE · structural analysis of a machine bracket' }: { title?: string }) {
  const [load, setLoad] = useState(500);
  const f = load / 500;
  const d = 14 * f; // exaggerated display deflection
  return (
    <Panel title={title}>
      <div className="grid items-center gap-4 @lg:grid-cols-[minmax(0,1fr)_220px]">
        <svg viewBox="0 0 400 230" className="w-full">
          <defs>
            <linearGradient id="stress" x1="0" x2="1">
              <stop offset="0" stopColor={f > 0.05 ? '#ef4444' : '#3b82f6'} />
              <stop offset="0.25" stopColor={f > 0.05 ? '#f59e0b' : '#3b82f6'} />
              <stop offset="0.6" stopColor="#22c55e" />
              <stop offset="1" stopColor="#3b82f6" />
            </linearGradient>
          </defs>
          <rect x={30} y={20} width={24} height={190} fill="#94a3b8" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (
            <line key={k} x1={30} y1={30 + k * 24} x2={18} y2={42 + k * 24} stroke="#64748b" strokeWidth={1.5} />
          ))}
          <path d="M54 50 L74 50 L74 170 L54 170 Z" fill="#2563eb" opacity={0.9} />
          <path d={`M74 92 L330 ${92 + d * 0.9} L330 ${112 + d} L74 128 Z`} fill="url(#stress)" stroke={ink} strokeWidth={1.5} />
          <path d="M74 92 L330 92 L330 112 L74 128 Z" fill="none" stroke="#94a3b8" strokeDasharray="4 3" />
          <g transform={`translate(312 ${60 + d * 0.9})`}>
            <line x1={0} y1={-30} x2={0} y2={22} stroke="#dc2626" strokeWidth={3} />
            <path d="M-7 14 L0 28 L7 14 Z" fill="#dc2626" />
            <text x={10} y={-16} fontSize={14} fontWeight={900} fill="#dc2626">
              {load} N
            </text>
          </g>
          {f > 0.05 && (
            <g>
              <circle cx={84} cy={104} r={16} fill="none" stroke="#dc2626" strokeWidth={1.5} strokeDasharray="3 3" />
              <text x={100} y={160} fontSize={11.5} fontWeight={800} fill="#b91c1c">
                high-stress area
              </text>
              <line x1={98} y1={150} x2={88} y2={118} stroke="#b91c1c" />
              <text x={240} y={150 + d} fontSize={11.5} fontWeight={800} fill="#0e7490">
                deformation (exaggerated)
              </text>
            </g>
          )}
        </svg>
        <div className="space-y-3">
          <label className="block text-[13px] font-extrabold text-slate-600">
            Applied load: <span className="font-mono text-blue-700">{load} N</span>
            <input type="range" min={0} max={500} step={50} value={load} onChange={(e) => setLoad(+e.target.value)} className="mt-2 w-full accent-blue-600" />
          </label>
          <div className="flex items-center gap-2 text-[12px] font-bold text-slate-500">
            <span className="h-2.5 w-16 rounded-full bg-gradient-to-r from-blue-500 via-green-500 to-red-500" /> low → high stress
          </div>
          <p className="text-[13px] leading-relaxed text-slate-600">The analysis helps identify high-stress areas and possible deformation — before the bracket is manufactured.</p>
        </div>
      </div>
    </Panel>
  );
}

/* ───────── 2.5 / 2.10 expandable trees ───────── */

export interface TreeNode {
  name: string;
  qty?: number;
  children?: TreeNode[];
}

function TreeRow({ n, depth, open, toggle, path }: { n: TreeNode; depth: number; open: string[]; toggle: (p: string) => void; path: string }) {
  const has = !!n.children?.length;
  const isOpen = open.includes(path);
  return (
    <>
      <motion.div layout className="flex items-center gap-2 border-t border-slate-100 py-2 pr-3" style={{ paddingLeft: 12 + depth * 22 }}>
        {has ? (
          <button type="button" onClick={() => toggle(path)} className="grid h-6 w-6 place-items-center rounded-md border border-blue-200 bg-blue-50 text-blue-700" aria-expanded={isOpen} aria-label={`Expand ${n.name}`}>
            <ChevronRight size={14} className={`transition-transform ${isOpen ? 'rotate-90' : ''}`} />
          </button>
        ) : (
          <span className="grid h-6 w-6 place-items-center text-slate-300">
            <Box size={13} />
          </span>
        )}
        <span className={`flex-1 text-[14.5px] ${depth === 0 ? 'font-black text-[#0b2545]' : has ? 'font-extrabold text-slate-800' : 'text-slate-700'}`}>{n.name}</span>
        {n.qty !== undefined && <span className="rounded-md bg-cyan-50 px-2 py-0.5 font-mono text-[12.5px] font-black text-cyan-800">× {n.qty}</span>}
      </motion.div>
      <AnimatePresence initial={false}>
        {has && isOpen && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            {n.children!.map((c, k) => (
              <TreeRow key={c.name} n={c} depth={depth + 1} open={open} toggle={toggle} path={`${path}/${k}`} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function Tree({ root, title, startOpen = ['r'], size = 'md' }: { root: TreeNode; title: string; startOpen?: string[]; size?: FigSize }) {
  const [open, setOpen] = useState<string[]>(startOpen);
  const all: string[] = [];
  const walk = (n: TreeNode, p: string) => {
    if (n.children?.length) {
      all.push(p);
      n.children.forEach((c, k) => walk(c, `${p}/${k}`));
    }
  };
  walk(root, 'r');
  const toggle = (p: string) => setOpen((o) => (o.includes(p) ? o.filter((x) => x !== p) : [...o, p]));
  return (
    <Panel
      size={size}
      title={title}
      right={
        <div className="flex gap-1.5">
          <button type="button" className="sm-chip !py-1" onClick={() => setOpen(all)}>
            Expand all
          </button>
          <button type="button" className="sm-chip !py-1" onClick={() => setOpen([])}>
            Collapse
          </button>
        </div>
      }
    >
      <div className="-mx-3.5 -mb-3.5 -mt-3.5 sm:-mx-4 sm:-mb-4 sm:-mt-4">
        <TreeRow n={root} depth={0} open={open} toggle={toggle} path="r" />
      </div>
    </Panel>
  );
}

export const PUMP_BOM: TreeNode = {
  name: 'Water Pump',
  children: [
    { name: 'Pump casing', qty: 1 },
    { name: 'Impeller', qty: 1 },
    { name: 'Shaft', qty: 1 },
    { name: 'Bearing', qty: 2 },
    { name: 'Mechanical seal', qty: 1 },
    { name: 'Fasteners', qty: 8 },
  ],
};

export const CAR_STRUCTURE: TreeNode = {
  name: 'Automobile',
  children: [
    { name: 'Engine assembly', children: [{ name: 'Cylinder block' }, { name: 'Piston' }, { name: 'Connecting rod' }, { name: 'Crankshaft' }, { name: 'Valves' }, { name: 'Other components' }] },
    { name: 'Transmission assembly' },
    { name: 'Chassis assembly' },
    { name: 'Suspension assembly' },
    { name: 'Brake assembly' },
    { name: 'Electrical assembly' },
    { name: 'Interior assembly' },
  ],
};

/** exploded pump schematic matching the BOM */
export function PumpExploded() {
  const [hov, setHov] = useState<string | null>(null);
  const parts = [
    { n: 'Pump casing', x: 40, el: <path d="M0 0 a40 40 0 1 0 0.1 0 M30 -36 h22 v16 h-22z" transform="translate(40 0)" /> },
    { n: 'Impeller', x: 160, el: <g>{[0, 60, 120, 180, 240, 300].map((a) => <path key={a} d="M0 0 Q10 -12 0 -26" transform={`rotate(${a})`} />)}<circle r={6} /></g> },
    { n: 'Mechanical seal', x: 236, el: <rect x={-10} y={-16} width={20} height={32} rx={4} /> },
    { n: 'Bearing', x: 300, el: <g><circle r={18} /><circle r={9} /></g> },
    { n: 'Shaft', x: 400, el: <rect x={-60} y={-5} width={120} height={10} rx={3} /> },
  ];
  return (
    <div className="sm-card p-3">
      <svg viewBox="0 0 520 120" className="w-full">
        <line x1={20} y1={60} x2={500} y2={60} stroke="#cbd5e1" strokeDasharray="6 4" />
        {parts.map((p, k) => (
          <motion.g
            key={p.n}
            initial={{ x: 0, opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: k * 0.1 }}
            transform={`translate(${p.x} 60)`}
            onMouseEnter={() => setHov(p.n)}
            onMouseLeave={() => setHov(null)}
            style={{ cursor: 'pointer' }}
            fill={hov === p.n ? '#bfdbfe' : '#e0f2fe'}
            stroke={hov === p.n ? acc : ink}
            strokeWidth={2}
          >
            {p.el}
          </motion.g>
        ))}
        <g fill="#64748b">
          {[0, 1, 2, 3].map((k) => (
            <rect key={k} x={460 + (k % 2) * 16} y={20 + Math.floor(k / 2) * 14} width={10} height={6} rx={1} />
          ))}
        </g>
        <text x={470} y={110} textAnchor="middle" fontSize={10} fontWeight={800} fill="#64748b">
          fasteners
        </text>
      </svg>
      <div className="text-center text-[12.5px] font-bold text-slate-500">{hov ? hov : 'Hover a part of the exploded water pump'}</div>
    </div>
  );
}

/* ───────── change processes ───────── */

export function ChangeSteps({ title, before, after, steps, what }: { title: string; before: string; after: string; steps: string[]; what: string }) {
  const { ref, i, setI, playing, setPlaying } = useAutoStep(steps.length + 1, 1300);
  return (
    <div ref={ref}>
      <Panel size="lg" title={title} right={<PlayBtn playing={playing} onToggle={() => setPlaying(!playing)} />}>
        <div className="mb-4 flex flex-wrap items-center justify-center gap-3">
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-center">
            <div className="font-mono text-[11px] font-extrabold uppercase text-slate-400">Current</div>
            <div className="text-[18px] font-black text-slate-500 line-through decoration-rose-400">{before}</div>
          </div>
          <motion.div animate={{ x: [0, 6, 0] }} transition={{ repeat: Infinity, duration: 1.2 }}>
            <ChevronRight className="text-cyan-500" />
          </motion.div>
          <div className={`rounded-xl border px-4 py-2 text-center transition ${i >= steps.length ? 'border-emerald-300 bg-emerald-50' : 'border-blue-200 bg-blue-50'}`}>
            <div className="font-mono text-[11px] font-extrabold uppercase text-blue-500">{i >= steps.length ? 'Released' : 'Proposed'}</div>
            <div className="text-[18px] font-black text-[#0b2545]">{after}</div>
          </div>
          <div className="w-full text-center text-[12.5px] font-bold text-slate-500">{what}</div>
        </div>
        <div className="grid gap-2 @md:grid-cols-2 @2xl:grid-cols-4">
          {steps.map((s, k) => (
            <button
              key={s}
              type="button"
              onClick={() => (setI(k), setPlaying(false))}
              className={`plm-node flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left ${k === i ? 'is-on' : k < i ? 'border-emerald-200 bg-emerald-50/60' : 'border-slate-200 bg-white'}`}
            >
              {k < i ? <CheckCircle2 size={18} className="flex-none text-emerald-500" /> : <span className="grid h-[18px] w-[18px] flex-none place-items-center rounded-full bg-blue-600 font-mono text-[10px] font-black text-white">{k + 1}</span>}
              <span className="text-[14px] font-extrabold text-slate-800">{s}</span>
            </button>
          ))}
        </div>
      </Panel>
    </div>
  );
}

/** ECR → review → ECO (approve / reject branch) */
export function EcrEcoFlow() {
  const [decision, setDecision] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const node = (label: string, sub: string, state: 'on' | 'done' | 'off' | 'bad', icon: LucideIcon) => {
    const I = icon;
    const cls =
      state === 'on' ? 'is-on' : state === 'done' ? 'border-emerald-200 bg-emerald-50/70' : state === 'bad' ? 'border-rose-200 bg-rose-50' : 'border-slate-200 bg-white opacity-60';
    return (
      <div className={`plm-node rounded-2xl border p-3 ${cls}`}>
        <div className="flex items-center gap-2">
          <I size={17} className={state === 'bad' ? 'text-rose-500' : state === 'done' ? 'text-emerald-600' : 'text-blue-600'} />
          <span className="text-[14.5px] font-black text-[#0b2545]">{label}</span>
        </div>
        <div className="mt-1 text-[13px] leading-snug text-slate-600">{sub}</div>
      </div>
    );
  };
  return (
    <Panel
      size="lg" title="Engineering change approval workflow · machine bracket"
      right={
        <button type="button" className="sm-chip !py-1" onClick={() => setDecision('pending')}>
          <RotateCcw size={13} /> Reset
        </button>
      }
    >
      <div className="grid gap-2 @lg:grid-cols-[1fr_auto_1fr_auto_1fr] @lg:items-stretch">
        {node('Problem reported', 'A customer reports that a machine bracket is bending during operation.', 'done', Users)}
        <ChevronRight className="mx-auto rotate-90 self-center text-cyan-500 @lg:rotate-0" />
        {node('ECR raised', 'Design engineer requests an increase in bracket thickness from 5 mm to 8 mm.', 'done', FileText)}
        <ChevronRight className="mx-auto rotate-90 self-center text-cyan-500 @lg:rotate-0" />
        {node('Engineering review', 'Is the modification technically and economically suitable?', decision === 'pending' ? 'on' : 'done', ClipboardCheck)}
      </div>
      <div className="my-3 flex flex-wrap items-center justify-center gap-2">
        <span className="text-[13px] font-bold text-slate-500">Review decision:</span>
        <button type="button" className={`sm-btn !py-1.5 ${decision === 'approved' ? 'sm-btn-done' : ''}`} onClick={() => setDecision('approved')}>
          <CheckCircle2 size={15} /> Approve
        </button>
        <button type="button" className={`sm-btn !py-1.5 ${decision === 'rejected' ? '!border-rose-300 !text-rose-700' : ''}`} onClick={() => setDecision('rejected')}>
          <XCircle size={15} /> Reject
        </button>
      </div>
      <AnimatePresence mode="wait">
        {decision === 'approved' && (
          <motion.div key="a" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="grid gap-2 @lg:grid-cols-3">
            {node('ECO issued', 'Authorizes the approved thickness change from 5 mm to 8 mm.', 'on', ShieldCheck)}
            {node('Implementation controlled', 'The ECO controls implementation of the change.', 'on', Wrench)}
            {node('Departments informed', 'The approved modification is communicated.', 'on', Users)}
          </motion.div>
        )}
        {decision === 'rejected' && (
          <motion.div key="r" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {node('ECR rejected', 'An ECR does not automatically approve a change — it may be accepted or rejected. No ECO is issued.', 'bad', XCircle)}
          </motion.div>
        )}
        {decision === 'pending' && (
          <motion.p key="p" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center text-[13px] font-bold text-slate-500">
            Choose Approve or Reject to see what happens next.
          </motion.p>
        )}
      </AnimatePresence>
    </Panel>
  );
}

/** ECO document — 7 contents, gearbox example */
export function EcoDocument() {
  const rows = [
    ['Reason for the change', 'During testing, one gear is producing excessive noise.'],
    ['Existing design details', ''],
    ['Proposed design modifications', 'Modify the gear tooth design.'],
    ['Updated engineering drawings', ''],
    ['Departments affected by the change', ''],
    ['Approval from responsible engineers', ''],
    ['Effective date of the change', ''],
  ];
  return (
    <div className="max-w-[600px] rounded-2xl border border-slate-300 bg-white shadow-[0_20px_40px_-28px_rgba(15,40,80,.6)]">
      <div className="flex items-center justify-between rounded-t-2xl bg-[#0b2545] px-4 py-2.5 text-white">
        <div className="font-mono text-[13px] font-black tracking-wider">ENGINEERING CHANGE ORDER</div>
        <div className="font-mono text-[11px] text-cyan-200">Automotive gearbox</div>
      </div>
      <div className="divide-y divide-slate-100">
        {rows.map(([a, b], k) => (
          <motion.div key={a} initial={{ opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: k * 0.08 }} className="grid grid-cols-[28px_minmax(0,1fr)] gap-2 px-4 py-2 @md:grid-cols-[28px_220px_minmax(0,1fr)]">
            <span className="font-mono text-[12px] font-black text-blue-600">{k + 1}.</span>
            <span className="text-[14px] font-extrabold text-slate-900">{a}</span>
            <span className="col-start-2 text-[13.5px] text-slate-500 @md:col-start-auto">{b}</span>
          </motion.div>
        ))}
      </div>
      <div className="flex items-center justify-end gap-2 rounded-b-2xl border-t border-dashed border-slate-300 px-4 py-2">
        <motion.span initial={{ scale: 1.6, opacity: 0, rotate: -12 }} whileInView={{ scale: 1, opacity: 1, rotate: -8 }} viewport={{ once: true }} transition={{ delay: 0.9, type: 'spring' }} className="rounded-md border-2 border-emerald-600 px-2 py-0.5 font-mono text-[13px] font-black text-emerald-700">
          APPROVED
        </motion.span>
      </div>
    </div>
  );
}

/* ───────── 2.7 revision control ───────── */

const REVS = [
  { r: 'A', d: 'Initial drawing', hole: 14, mat: 'MATERIAL: AS SPECIFIED (REV A)' },
  { r: 'B', d: 'Hole diameter changed', hole: 22, mat: 'MATERIAL: AS SPECIFIED (REV A)' },
  { r: 'C', d: 'Material specification updated', hole: 22, mat: 'MATERIAL: UPDATED SPECIFICATION' },
];

export function RevisionTimeline({ size = 'md' }: { size?: FigSize }) {
  const [sel, setSel] = useState(2);
  const v = REVS[sel];
  const latest = sel === REVS.length - 1;
  return (
    <Panel size={size} title="Revision control · component drawing">
      <div className="mb-4 flex items-center">
        {REVS.map((x, k) => (
          <div key={x.r} className="flex flex-1 items-center last:flex-none">
            <button type="button" onClick={() => setSel(k)} className={`grid h-11 w-11 flex-none place-items-center rounded-full border-2 font-mono text-[15px] font-black transition ${k === sel ? 'border-blue-600 bg-blue-600 text-white shadow-[0_0_20px_-4px_rgba(37,99,235,.7)]' : 'border-blue-200 bg-white text-blue-700'}`}>
              {x.r}
            </button>
            {k < REVS.length - 1 && <div className={`mx-1 h-1 flex-1 rounded-full ${k < sel ? 'bg-blue-500' : 'bg-blue-100'}`} />}
          </div>
        ))}
      </div>
      <div className="grid items-center gap-4 @lg:grid-cols-[minmax(0,1fr)_220px]">
        <div className="relative">
          <svg viewBox="0 0 400 200" className="w-full rounded-xl border border-slate-300 bg-white">
            <rect x={60} y={40} width={200} height={110} fill="none" stroke={ink} strokeWidth={2} />
            <motion.circle cx={160} cy={95} r={v.hole} initial={false} animate={{ r: v.hole }} fill="none" stroke={ink} strokeWidth={2} />
            <line x1={130} y1={95} x2={190} y2={95} stroke="#94a3b8" strokeDasharray="6 3 1 3" />
            <line x1={160} y1={65} x2={160} y2={125} stroke="#94a3b8" strokeDasharray="6 3 1 3" />
            <text x={186} y={58} fontSize={11} fontWeight={800} fill={sel >= 1 ? '#dc2626' : acc}>
              Ø HOLE {sel >= 1 ? '(changed)' : ''}
            </text>
            <text x={60} y={176} fontSize={9.5} fontWeight={800} fill={sel === 2 ? '#dc2626' : '#475569'}>
              {v.mat}
            </text>
            <rect x={282} y={130} width={110} height={62} fill="#f8fafc" stroke={ink} />
            <text x={290} y={148} fontSize={9} fontWeight={900} fill={ink}>
              REVISION
            </text>
            <text x={290} y={176} fontSize={26} fontWeight={900} fill={acc}>
              {v.r}
            </text>
          </svg>
          {!latest && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center">
              <span className="-rotate-12 rounded-lg border-4 border-rose-500/70 px-3 py-1 font-mono text-[22px] font-black text-rose-500/70">OUTDATED</span>
            </div>
          )}
        </div>
        <div className="space-y-2">
          <div className="text-[16px] font-black text-[#0b2545]">Rev {v.r}</div>
          <div className="text-[14px] text-slate-600">{v.d}</div>
          <div className={`rounded-xl px-3 py-2 text-[13px] font-bold ${latest ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
            {latest ? 'Latest revision — use this one.' : 'Outdated — revision control stops production from using it by accident.'}
          </div>
        </div>
      </div>
    </Panel>
  );
}

/* ───────── 2.11 drawing approval workflow ───────── */

export function ApprovalWorkflow() {
  const steps = [
    { who: 'Design Engineer', what: 'Creates the engineering drawing', icon: PenTool },
    { who: 'Design Manager', what: 'Reviews technical details', icon: Users },
    { who: 'Quality Department', what: 'Checks drawing and specifications', icon: ShieldCheck },
    { who: 'Approved Drawing', what: 'Released for production', icon: CheckCircle2 },
  ];
  const { ref, i, playing, setPlaying } = useAutoStep(steps.length, 1500);
  return (
    <div ref={ref}>
      <Panel size="lg" title="Drawing approval workflow" right={<PlayBtn playing={playing} onToggle={() => setPlaying(!playing)} />}>
        <div className="relative grid gap-3 @md:grid-cols-4">
          {steps.map((s, k) => (
            <div key={s.who} className={`plm-node relative rounded-2xl border p-3 text-center ${k === i ? 'is-on' : k < i ? 'border-emerald-200 bg-emerald-50/60' : 'border-slate-200 bg-white'}`}>
              <span className={`mx-auto grid h-11 w-11 place-items-center rounded-xl ${k <= i ? 'bg-gradient-to-br from-blue-600 to-cyan-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
                <s.icon size={20} />
              </span>
              <div className="mt-2 text-[14.5px] font-black text-[#0b2545]">{s.who}</div>
              <div className="text-[13px] text-slate-600">{s.what}</div>
              {k === i && (
                <motion.div layoutId="doc" className="absolute -top-3 right-3 flex items-center gap-1 rounded-md border border-blue-200 bg-white px-1.5 py-0.5 font-mono text-[10.5px] font-black text-blue-700 shadow">
                  <FileText size={12} /> DWG
                </motion.div>
              )}
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

/* ───────── 2.12 digital thread ───────── */

export function DigitalThread() {
  const items = ['Engineering drawings', 'Material specifications', 'BOM', 'Manufacturing instructions', 'Quality inspection requirements', 'Service documentation'];
  const icons = [Ruler, FileText, BookOpen, Factory, ShieldCheck, Wrench];
  const { ref, i, playing, setPlaying } = useAutoStep(items.length + 1, 900);
  const W = 560;
  return (
    <div ref={ref}>
      <Panel size="md" title="Digital thread · material change on a car component" right={<PlayBtn playing={playing} onToggle={() => setPlaying(!playing)} />}>
        <svg viewBox={`0 0 ${W} 260`} className="w-full">
          <rect x={20} y={100} width={130} height={60} rx={14} fill="#0b2545" />
          <text x={85} y={126} textAnchor="middle" fontSize={12} fontWeight={900} fill="#fff">
            MATERIAL
          </text>
          <text x={85} y={142} textAnchor="middle" fontSize={12} fontWeight={900} fill="#67e8f9">
            CHANGED
          </text>
          {items.map((t, k) => {
            const y = 22 + k * 42;
            const on = k < i;
            const I = icons[k];
            return (
              <g key={t}>
                <path d={`M150 130 C 250 130, 250 ${y + 14}, 330 ${y + 14}`} fill="none" stroke={on ? '#06b6d4' : '#e2e8f0'} strokeWidth={on ? 2.5 : 1.5} className={on ? 'plm-flow' : ''} />
                <rect x={330} y={y} width={210} height={28} rx={9} fill={on ? '#ecfeff' : '#fff'} stroke={on ? '#06b6d4' : '#e2e8f0'} strokeWidth={1.3} />
                <foreignObject x={338} y={y + 6} width={16} height={16}>
                  <div style={{ color: on ? '#0891b2' : '#94a3b8' }}>
                    <I size={15} />
                  </div>
                </foreignObject>
                <text x={360} y={y + 18.5} fontSize={12} fontWeight={800} fill={on ? ink : '#94a3b8'}>
                  {t}
                </text>
              </g>
            );
          })}
        </svg>
        <p className="mt-1 text-center text-[13px] font-bold text-slate-500">The connected information helps departments understand the impact of a product change.</p>
      </Panel>
    </div>
  );
}
