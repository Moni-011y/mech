import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import {
  Activity,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  Factory,
  FileText,
  Gauge,
  Hammer,
  MessageSquareWarning,
  Package,
  PackageCheck,
  Recycle,
  RotateCcw,
  Ruler,
  Search,
  ShoppingCart,
  Thermometer,
  Trash2,
  Truck,
  Users,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import SmViewport from '../../SheetMetal/SmViewport';
import { Panel, PlayBtn, useAutoStep } from './diagrams';

const ink = '#0b2545';

/* ───────── generic animated sequence ───────── */

export function Sequence({ title, items, ms = 1400, cols = 1 }: { title: string; items: { t: string; s?: string; icon: LucideIcon }[]; ms?: number; cols?: 1 | 2 }) {
  const { ref, i, setI, playing, setPlaying } = useAutoStep(items.length, ms);
  return (
    <div ref={ref}>
      <Panel size={cols === 2 ? 'lg' : 'md'} title={title} right={<PlayBtn playing={playing} onToggle={() => setPlaying(!playing)} />}>
        <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-blue-100">
          <motion.div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-500" animate={{ width: `${((i + 1) / items.length) * 100}%` }} />
        </div>
        <ol className={`grid gap-2 ${cols === 2 ? '@md:grid-cols-2' : ''}`}>
          {items.map((x, k) => (
            <li key={x.t}>
              <button
                type="button"
                onClick={() => (setI(k), setPlaying(false))}
                className={`plm-node flex w-full items-start gap-3 rounded-2xl border px-3 py-2.5 text-left ${k === i ? 'is-on' : k < i ? 'border-emerald-200 bg-emerald-50/60' : 'border-slate-200 bg-white'}`}
              >
                <span className={`grid h-9 w-9 flex-none place-items-center rounded-xl ${k === i ? 'bg-gradient-to-br from-blue-600 to-cyan-500 text-white' : k < i ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                  {k < i ? <CheckCircle2 size={17} /> : <x.icon size={17} />}
                </span>
                <span>
                  <span className="block text-[14.5px] font-extrabold text-slate-900">
                    <span className="mr-1 font-mono text-blue-600">{k + 1}.</span>
                    {x.t}
                  </span>
                  {x.s && <span className="block text-[13px] text-slate-600">{x.s}</span>}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </Panel>
    </div>
  );
}

/* ───────── 6.1 concept ───────── */

export function ConceptBoard() {
  const talk = ['Required machine capacity', 'Maximum spindle speed', 'Power consumption', 'Machine dimensions', 'Expected selling price', 'Customer requirements'];
  const { ref, i, playing, setPlaying } = useAutoStep(4, 1500);
  return (
    <div ref={ref}>
      <Panel size="lg" title="From customer feedback to an initial concept" right={<PlayBtn playing={playing} onToggle={() => setPlaying(!playing)} />}>
        <div className="grid gap-3 @lg:grid-cols-3">
          <motion.div animate={{ opacity: i >= 0 ? 1 : 0.3 }} className="rounded-2xl border border-amber-200 bg-amber-50 p-3">
            <div className="flex items-center gap-2 text-[13px] font-black text-amber-800">
              <MessageSquareWarning size={16} /> Customer feedback
            </div>
            <p className="mt-1 text-[14px] text-amber-900">“Existing CNC machines consume too much electrical power.”</p>
          </motion.div>
          <motion.div animate={{ opacity: i >= 1 ? 1 : 0.3, y: i >= 1 ? 0 : 6 }} className="rounded-2xl border border-blue-200 bg-blue-50 p-3">
            <div className="flex items-center gap-2 text-[13px] font-black text-blue-800">
              <Zap size={16} /> Company decision
            </div>
            <p className="mt-1 text-[14px] text-blue-900">Develop a new energy-efficient CNC machine.</p>
          </motion.div>
          <motion.div animate={{ opacity: i >= 3 ? 1 : 0.3, y: i >= 3 ? 0 : 6 }} className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3">
            <div className="flex items-center gap-2 text-[13px] font-black text-emerald-800">
              <FileText size={16} /> Initial concept prepared
            </div>
            <p className="mt-1 text-[14px] text-emerald-900">Ready to move into product design.</p>
          </motion.div>
        </div>
        <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-3">
          <div className="mb-2 flex items-center gap-2 text-[13px] font-black text-slate-700">
            <Users size={16} className="text-blue-600" /> Engineering and management teams discuss
          </div>
          <div className="flex flex-wrap gap-1.5">
            {talk.map((t, k) => (
              <motion.span key={t} animate={{ opacity: i >= 2 ? 1 : 0.35, scale: i >= 2 ? 1 : 0.95 }} transition={{ delay: i >= 2 ? k * 0.08 : 0 }} className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[13px] font-bold text-blue-800">
                {t}
              </motion.span>
            ))}
          </div>
        </div>
      </Panel>
    </div>
  );
}

/* ───────── 6.2 3D CNC machine ───────── */

export const CNC_PARTS = ['Machine bed', 'Column', 'Spindle housing', 'Worktable', 'Ball screw', 'Guideways', 'Tool changer'] as const;
type CncPart = (typeof CNC_PARTS)[number];

const OFFSETS: Record<CncPart, [number, number, number]> = {
  'Machine bed': [0, -0.7, 0],
  Column: [0, 0.4, -1.5],
  'Spindle housing': [0, 1.0, 1.3],
  Worktable: [0, 0.8, 1.9],
  'Ball screw': [2.1, 0, 1.4],
  Guideways: [-2.1, 0.3, 0],
  'Tool changer': [1.9, 0.6, -0.8],
};

/** where each part's label sits (assembled coordinates) */
const LABEL_AT: Record<CncPart, [number, number, number]> = {
  'Machine bed': [0, 0.2, 1.1],
  Column: [0, 2.6, -0.7],
  'Spindle housing': [0, 2.5, 0],
  Worktable: [0, 0.8, 1.0],
  'Ball screw': [1.7, 0.5, 0.25],
  Guideways: [-1.7, 0.5, 0.8],
  'Tool changer': [0.95, 2.55, -0.4],
};

function Part({ name, sel, assembled, children, onPick }: { name: CncPart; sel: CncPart | null; assembled: number; children: React.ReactNode; onPick: (p: CncPart) => void }) {
  const g = useRef<THREE.Group>(null);
  const off = OFFSETS[name];
  useFrame(() => {
    if (!g.current) return;
    const k = 1 - assembled;
    g.current.position.lerp(new THREE.Vector3(off[0] * k, off[1] * k, off[2] * k), 0.12);
  });
  const on = sel === name;
  return (
    <group
      ref={g}
      onClick={(e) => {
        e.stopPropagation();
        onPick(name);
      }}
    >
      <group>{children}</group>
      {on && (
        <Html center position={LABEL_AT[name]} style={{ pointerEvents: 'none' }}>
          <div className="sm-3d-label is-blue">{name}</div>
        </Html>
      )}
    </group>
  );
}

function Mat({ color, on, dim }: { color: string; on: boolean; dim: boolean }) {
  return <meshStandardMaterial color={on ? '#2563eb' : color} emissive={on ? '#1d4ed8' : '#000'} emissiveIntensity={on ? 0.35 : 0} metalness={0.35} roughness={0.45} transparent opacity={dim ? 0.28 : 1} />;
}

function CncModel({ sel, assembled, onPick }: { sel: CncPart | null; assembled: number; onPick: (p: CncPart) => void }) {
  const table = useRef<THREE.Group>(null);
  const spindle = useRef<THREE.Group>(null);
  const changer = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (assembled > 0.98) {
      if (table.current) table.current.position.x = Math.sin(t * 0.7) * 0.55;
      if (spindle.current) spindle.current.position.y = 1.55 + Math.sin(t * 1.1) * 0.12;
      if (changer.current) changer.current.rotation.z = t * 0.6;
    }
  });
  const m = (n: CncPart, c: string) => <Mat color={c} on={sel === n} dim={sel !== null && sel !== n} />;
  const P = (n: CncPart, children: React.ReactNode) => (
    <Part name={n} sel={sel} assembled={assembled} onPick={onPick}>
      {children}
    </Part>
  );
  return (
    <group position={[0, 0.2, 0]}>
      {P(
        'Machine bed',
        <mesh position={[0, 0.2, 0]} castShadow>
          <boxGeometry args={[3.6, 0.4, 2]} />
          {m('Machine bed', '#64748b')}
        </mesh>,
      )}
      {P(
        'Guideways',
        <group>
          {[-0.55, 0.55].map((z) => (
            <mesh key={z} position={[0, 0.45, z + 0.25]}>
              <boxGeometry args={[3.2, 0.1, 0.14]} />
              {m('Guideways', '#cbd5e1')}
            </mesh>
          ))}
        </group>,
      )}
      {P(
        'Ball screw',
        <mesh position={[0, 0.48, 0.25]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, 3.1, 16]} />
          {m('Ball screw', '#f59e0b')}
        </mesh>,
      )}
      {P(
        'Worktable',
        <group ref={table}>
          <mesh position={[0, 0.62, 0.25]} castShadow>
            <boxGeometry args={[2.1, 0.22, 1.35]} />
            {m('Worktable', '#94a3b8')}
          </mesh>
          {[-0.35, 0, 0.35].map((z) => (
            <mesh key={z} position={[0, 0.735, 0.25 + z]}>
              <boxGeometry args={[2.0, 0.02, 0.06]} />
              <meshStandardMaterial color="#475569" transparent opacity={sel && sel !== 'Worktable' ? 0.28 : 1} />
            </mesh>
          ))}
        </group>,
      )}
      {P(
        'Column',
        <mesh position={[0, 1.45, -0.7]} castShadow>
          <boxGeometry args={[1.1, 2.1, 0.6]} />
          {m('Column', '#e2e8f0')}
        </mesh>,
      )}
      {P(
        'Spindle housing',
        <group ref={spindle} position={[0, 1.55, 0]}>
          <mesh position={[0, 0.35, -0.15]} castShadow>
            <boxGeometry args={[0.7, 0.8, 0.75]} />
            {m('Spindle housing', '#3b82f6')}
          </mesh>
          <mesh position={[0, -0.18, 0.05]}>
            <cylinderGeometry args={[0.16, 0.16, 0.3, 24]} />
            {m('Spindle housing', '#1e3a8a')}
          </mesh>
          <mesh position={[0, -0.42, 0.05]}>
            <cylinderGeometry args={[0.03, 0.05, 0.22, 12]} />
            <meshStandardMaterial color="#111827" />
          </mesh>
        </group>,
      )}
      {P(
        'Tool changer',
        <group position={[0.95, 2.05, -0.4]} rotation={[0, Math.PI / 2, 0]}>
          <group ref={changer}>
            <mesh>
              <cylinderGeometry args={[0.42, 0.42, 0.14, 28]} />
              {m('Tool changer', '#0891b2')}
            </mesh>
            {Array.from({ length: 8 }).map((_, k) => {
              const a = (k / 8) * Math.PI * 2;
              return (
                <mesh key={k} position={[Math.cos(a) * 0.34, 0.12, Math.sin(a) * 0.34]}>
                  <cylinderGeometry args={[0.04, 0.04, 0.12, 8]} />
                  <meshStandardMaterial color="#334155" />
                </mesh>
              );
            })}
          </group>
        </group>,
      )}
    </group>
  );
}

export function CncMachine3D() {
  const [sel, setSel] = useState<CncPart | null>(null);
  const [assembled, setAssembled] = useState(1);
  return (
    <Panel
      size="lg" title="CNC machine design · components combined into a 3D assembly"
      right={
        <div className="flex gap-1.5">
          <button type="button" className={`sm-chip !py-1 ${assembled === 0 ? 'is-on' : ''}`} onClick={() => setAssembled(0)}>
            Explode
          </button>
          <button type="button" className={`sm-chip !py-1 ${assembled === 1 ? 'is-on' : ''}`} onClick={() => setAssembled(1)}>
            Assemble
          </button>
        </div>
      }
    >
      <div className="grid gap-4 @2xl:grid-cols-[minmax(0,1fr)_220px]">
        <SmViewport camera={[6.4, 4.4, 6.6]} target={[0, 1.2, 0]} className="h-[16rem] @lg:h-[19rem]">
          <CncModel sel={sel} assembled={assembled} onPick={(p) => setSel(sel === p ? null : p)} />
        </SmViewport>
        <div className="space-y-1.5">
          <div className="font-mono text-[11.5px] font-extrabold uppercase tracking-wider text-slate-500">Parts designed by engineers</div>
          {CNC_PARTS.map((p) => (
            <button key={p} type="button" onClick={() => setSel(sel === p ? null : p)} className={`plm-nav-sub ${sel === p ? 'is-on' : ''}`}>
              <Cpu size={14} className="mt-0.5 flex-none opacity-70" /> {p}
            </button>
          ))}
          <p className="pt-1 text-[12.5px] text-slate-500">Click a part (in the list or the model) to highlight it. Use Explode to see the parts separately.</p>
        </div>
      </div>
    </Panel>
  );
}

/* ───────── 6.3 spindle tests ───────── */

export function SpindleTests() {
  const tests: { t: string; icon: LucideIcon }[] = [
    { t: 'Spindle rotation speed', icon: Gauge },
    { t: 'Temperature during operation', icon: Thermometer },
    { t: 'Vibration levels', icon: Activity },
    { t: 'Load capacity', icon: Hammer },
    { t: 'Accuracy', icon: Ruler },
    { t: 'Bearing performance', icon: Cpu },
  ];
  const [excess, setExcess] = useState(false);
  const { ref, i, setI, playing, setPlaying } = useAutoStep(tests.length + 1, 900, false);
  const done = i >= tests.length;
  const wave = useMemo(() => {
    const amp = excess ? 22 : 6;
    let d = 'M0 40';
    for (let x = 0; x <= 300; x += 4) d += ` L${x} ${40 + Math.sin(x / (excess ? 6 : 9)) * amp * (0.7 + 0.3 * Math.sin(x / 31))}`;
    return d;
  }, [excess]);
  return (
    <div ref={ref}>
      <Panel
        size="lg" title="Testing a new CNC machine spindle before mass production"
        right={
          <div className="flex gap-1.5">
            <PlayBtn playing={playing} onToggle={() => setPlaying(!playing)} />
            <button type="button" className="sm-chip !py-1" onClick={() => (setI(0), setPlaying(true))}>
              <RotateCcw size={13} /> Re-run
            </button>
          </div>
        }
      >
        <div className="grid gap-4 @lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="grid grid-cols-2 gap-2">
            {tests.map((x, k) => {
              const passed = k < i;
              const vib = x.t === 'Vibration levels';
              const fail = passed && vib && excess;
              return (
                <div key={x.t} className={`plm-node rounded-xl border px-2.5 py-2 ${k === i ? 'is-on' : fail ? 'border-rose-300 bg-rose-50' : passed ? 'border-emerald-200 bg-emerald-50/60' : 'border-slate-200 bg-white'}`}>
                  <div className="flex items-center gap-2">
                    <x.icon size={15} className={fail ? 'text-rose-500' : passed ? 'text-emerald-600' : 'text-blue-600'} />
                    <span className="text-[13px] font-extrabold leading-tight text-slate-800">{x.t}</span>
                  </div>
                  <div className={`mt-1 font-mono text-[11px] font-black ${fail ? 'text-rose-600' : passed ? 'text-emerald-600' : 'text-slate-400'}`}>{fail ? 'EXCESSIVE' : passed ? 'CHECKED' : k === i ? 'TESTING…' : 'PENDING'}</div>
                </div>
              );
            })}
          </div>
          <div className="space-y-2">
            <div className="rounded-xl border border-slate-200 bg-slate-950 p-2">
              <div className="mb-1 flex justify-between font-mono text-[11px] font-bold text-slate-400">
                <span>VIBRATION SIGNAL</span>
                <span className={excess ? 'text-rose-400' : 'text-emerald-400'}>{excess ? 'EXCESSIVE' : 'NORMAL'}</span>
              </div>
              <svg viewBox="0 0 300 80" className="w-full">
                <motion.path d={wave} fill="none" stroke={excess ? '#f87171' : '#34d399'} strokeWidth={2} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2 }} key={String(excess)} />
              </svg>
            </div>
            <label className="flex items-center gap-2 text-[13.5px] font-bold text-slate-700">
              <input type="checkbox" checked={excess} onChange={(e) => setExcess(e.target.checked)} className="h-4 w-4 accent-rose-600" /> Simulate excessive spindle vibration
            </label>
            <AnimatePresence mode="wait">
              {done && (
                <motion.div key={String(excess)} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={`rounded-xl px-3 py-2 text-[13.5px] font-bold ${excess ? 'bg-rose-50 text-rose-800' : 'bg-emerald-50 text-emerald-800'}`}>
                  {excess ? 'Excessive vibration → engineers investigate and modify the design.' : 'All tests checked → the design can be validated.'}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </Panel>
    </div>
  );
}

/* ───────── 6.4 manufacturing ───────── */

export const MFG_STEPS: { t: string; icon: LucideIcon }[] = [
  { t: 'Raw materials are purchased.', icon: ShoppingCart },
  { t: 'Machine bed components are cast or fabricated.', icon: Factory },
  { t: 'CNC machining operations are performed.', icon: Cpu },
  { t: 'Mechanical assemblies are prepared.', icon: Wrench },
  { t: 'Electrical components are installed.', icon: Zap },
  { t: 'Machine alignment is checked.', icon: Ruler },
  { t: 'Final inspection is completed.', icon: ClipboardCheck },
];

/* ───────── 6.5 service ───────── */

export const SERVICE_STEPS: { t: string; s?: string; icon: LucideIcon }[] = [
  { t: 'CNC machine installed', s: 'Installed in a manufacturing company.', icon: Truck },
  { t: 'After six months', s: 'The customer reports abnormal spindle noise.', icon: MessageSquareWarning },
  { t: 'Investigation', s: 'The service team checks the relevant maintenance records.', icon: Search },
  { t: 'Repair', s: 'The damaged bearing is replaced.', icon: Wrench },
  { t: 'Feedback to engineering', s: 'Service information may help identify future design improvements.', icon: FileText },
];

/* ───────── 6.6 end-of-life sorting ───────── */

export function EndOfLife() {
  const [split, setSplit] = useState(false);
  const bins = [
    { t: 'Reuse', items: ['Motors', 'Electronic components', 'Mechanical parts'], icon: PackageCheck, c: 'border-blue-300 bg-blue-50 text-blue-800' },
    { t: 'Recycling', items: ['Metal components'], icon: Recycle, c: 'border-emerald-300 bg-emerald-50 text-emerald-800' },
    { t: 'Appropriate disposal', items: ['Electronic waste'], icon: Trash2, c: 'border-amber-300 bg-amber-50 text-amber-800' },
  ];
  return (
    <Panel
      size="lg" title="An old CNC machine at the end of its useful life"
      right={
        <button type="button" className="sm-chip !py-1" onClick={() => setSplit(!split)}>
          {split ? <RotateCcw size={13} /> : <Package size={13} />} {split ? 'Reset' : 'Dismantle'}
        </button>
      }
    >
      <div className="grid items-center gap-4 @lg:grid-cols-[180px_minmax(0,1fr)]">
        <motion.div animate={{ scale: split ? 0.85 : 1, opacity: split ? 0.5 : 1 }} className="mx-auto rounded-2xl border border-slate-300 bg-slate-100 p-3 text-center">
          <svg viewBox="0 0 160 90" className="w-36">
            <rect x={14} y={66} width={132} height={10} rx={2} fill="#94a3b8" stroke={ink} />
            <rect x={100} y={10} width={26} height={56} fill="#cbd5e1" stroke={ink} />
            <rect x={70} y={18} width={40} height={16} fill="#cbd5e1" stroke={ink} />
            <rect x={40} y={58} width={70} height={8} fill="#cbd5e1" stroke={ink} />
            <path d="M20 20 l10 6 M130 40 l8 -4" stroke="#b45309" strokeWidth={2} />
          </svg>
          <div className="text-[12.5px] font-black text-slate-600">No longer suitable for production</div>
        </motion.div>
        <div className="grid gap-2 @md:grid-cols-3">
          {bins.map((b, k) => (
            <motion.div key={b.t} animate={{ opacity: split ? 1 : 0.35, y: split ? 0 : 10 }} transition={{ delay: split ? k * 0.15 : 0 }} className={`rounded-2xl border-2 border-dashed p-3 ${b.c}`}>
              <div className="flex items-center gap-2 text-[14px] font-black">
                <b.icon size={17} /> {b.t}
              </div>
              <div className="mt-2 space-y-1">
                {b.items.map((x, i) => (
                  <motion.div key={x} animate={{ opacity: split ? 1 : 0, x: split ? 0 : -30 }} transition={{ delay: split ? 0.3 + k * 0.15 + i * 0.1 : 0 }} className="rounded-lg bg-white/80 px-2 py-1 text-[13px] font-bold">
                    {x}
                  </motion.div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </Panel>
  );
}

/* ───────── 7.2 2D drawing ⇄ 3D model ───────── */

function Bracket3D() {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (g.current) g.current.rotation.y += dt * 0.35;
  });
  const t = 0.16; // 8 mm, scaled
  return (
    <group ref={g} position={[0, 0.05, 0]}>
      <mesh position={[0, t / 2, 0]} castShadow>
        <boxGeometry args={[2.2, t, 1.4]} />
        <meshStandardMaterial color="#60a5fa" metalness={0.4} roughness={0.4} />
      </mesh>
      <mesh position={[-1.1 + t / 2, 0.9, 0]} castShadow>
        <boxGeometry args={[t, 1.8, 1.4]} />
        <meshStandardMaterial color="#3b82f6" metalness={0.4} roughness={0.4} />
      </mesh>
      <Html center position={[0.3, 0.3, 0.2]} style={{ pointerEvents: 'none' }}>
        <div className="sm-3d-label is-blue">t = 8 mm</div>
      </Html>
    </group>
  );
}

export function TwoDThreeD() {
  return (
    <div className="grid w-full max-w-[820px] gap-4 @lg:grid-cols-2">
      <Panel size="full" title="2D engineering drawing">
        <svg viewBox="0 0 300 236" className="w-full rounded-xl border border-slate-300 bg-white">
          <text x={10} y={18} fontSize={9} fontWeight={800} fill="#64748b">
            FRONT VIEW
          </text>
          <path d="M30 40 L44 40 L44 150 L150 150 L150 164 L30 164 Z" fill="none" stroke={ink} strokeWidth={2} />
          <line x1={154} y1={150} x2={172} y2={150} stroke="#2563eb" />
          <line x1={154} y1={164} x2={172} y2={164} stroke="#2563eb" />
          <line x1={168} y1={136} x2={168} y2={178} stroke="#2563eb" />
          <path d="M165 144 L168 150 L171 144 M165 170 L168 164 L171 170" fill="none" stroke="#2563eb" />
          <text x={174} y={161} fontSize={11} fontWeight={900} fill="#2563eb">
            8
          </text>
          <text x={196} y={18} fontSize={9} fontWeight={800} fill="#64748b">
            SIDE VIEW
          </text>
          <rect x={200} y={40} width={70} height={124} fill="none" stroke={ink} strokeWidth={2} />
          <line x1={200} y1={150} x2={270} y2={150} stroke={ink} strokeWidth={1} strokeDasharray="5 3" />
          <rect x={120} y={186} width={172} height={42} fill="#f8fafc" stroke={ink} />
          <text x={127} y={201} fontSize={9} fontWeight={900} fill={ink}>
            MECHANICAL BRACKET
          </text>
          <text x={127} y={216} fontSize={8} fill="#475569">
            MILD STEEL · 8 mm · POWDER COATING
          </text>
        </svg>
        <p className="mt-2 text-[13.5px] text-slate-600">Dimensions, tolerances and views.</p>
      </Panel>
      <Panel size="full" title="3D CAD model">
        <SmViewport camera={[4.3, 3.1, 4.6]} target={[0, 0.7, 0]} className="h-[236px] sm:h-[262px]">
          <Bracket3D />
        </SmViewport>
        <p className="mt-2 text-[13.5px] text-slate-600">Three-dimensional component geometry.</p>
      </Panel>
    </div>
  );
}

/* ───────── 7.3 validation ───────── */

export function ValidationLoop() {
  const [result, setResult] = useState<'ok' | 'bends'>('ok');
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 text-[13.5px] font-bold">
      {['Requirement: support 500 N', 'Simulation', 'Physical testing'].map((x, k) => (
        <span key={x} className="flex items-center gap-2">
          <span className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-blue-800">{x}</span>
          {k < 2 && <span className="text-cyan-500">→</span>}
        </span>
      ))}
      <span className="text-cyan-500">→</span>
      <div className="inline-flex rounded-full border border-slate-200 bg-white p-0.5">
        {(
          [
            ['ok', 'Performs safely'],
            ['bends', 'Bends excessively'],
          ] as const
        ).map(([v, l]) => (
          <button key={v} type="button" onClick={() => setResult(v)} className={`rounded-full px-3 py-1 text-[12.5px] font-extrabold ${result === v ? (v === 'ok' ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white') : 'text-slate-600'}`}>
            {l}
          </button>
        ))}
      </div>
      <motion.span key={result} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className={`w-full rounded-xl px-3 py-2 text-center ${result === 'ok' ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
        {result === 'ok' ? 'The bracket can safely perform its intended function — design validated.' : 'The design may need modification, then validation is repeated.'}
      </motion.span>
    </div>
  );
}

/* ───────── 7.4 design review ───────── */

export function DesignReview() {
  const who = ['Design engineers', 'Manufacturing engineers', 'Quality engineers', 'Project managers', 'Customers, where appropriate'];
  const checks = ['Dimensions', 'Material', 'Assembly method', 'Manufacturing feasibility', 'Safety requirements'];
  const { ref, i, playing, setPlaying } = useAutoStep(checks.length + 1, 1000);
  const done = i >= checks.length;
  return (
    <div ref={ref}>
      <Panel size="lg" title="Design review before releasing a new machine assembly" right={<PlayBtn playing={playing} onToggle={() => setPlaying(!playing)} />}>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {who.map((w) => (
            <span key={w} className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[12.5px] font-bold text-slate-700">
              <Users size={13} className="text-blue-600" /> {w}
            </span>
          ))}
        </div>
        <div className="grid gap-2 @md:grid-cols-5">
          {checks.map((c, k) => (
            <div key={c} className={`plm-node rounded-xl border px-2.5 py-2 text-center text-[13px] font-extrabold ${k === i ? 'is-on' : k < i ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-white text-slate-500'}`}>
              {k < i && <CheckCircle2 size={14} className="mx-auto mb-0.5 text-emerald-500" />}
              {c}
            </div>
          ))}
        </div>
        <motion.div animate={{ opacity: done ? 1 : 0.35 }} className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-[#0b2545] px-3 py-2 text-[13.5px] font-bold text-white">
          <FileText size={15} className="text-cyan-300" /> PLM manages the review comments, approvals and related documents
        </motion.div>
      </Panel>
    </div>
  );
}
