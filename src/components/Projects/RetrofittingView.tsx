import { useState, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle, ArrowRight, BookOpen, Check, ChevronLeft, ChevronRight, Cpu, Factory, Gauge, Hammer, Lightbulb, Package,
  PenTool, Search, ShieldCheck, TrendingUp, Workflow, Wrench, Zap,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Caption, IconTile, Note, Reveal, SectionHeader } from './ProjectLayoutKit';
import ProjectHeroBanner from './ProjectHeroBanner';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import MechanicalViewer from '../MechanicalViewer/MechanicalViewer';
import PneumaticRetrofitVideoPlayer from './PneumaticRetrofitVideoPlayer';

// 3D Retrofitted Pneumatic Machine Model
function RetrofitMachine3D({ isAutomated, activeStage }: { isAutomated: boolean; activeStage: number }) {
  const pistonRef = useRef<THREE.Mesh>(null);
  const sensorRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (pistonRef.current) {
      if (isAutomated) {
        // Continuous smooth back-and-forth pneumatic loading stroke
        pistonRef.current.position.z = Math.sin(state.clock.getElapsedTime() * 3) * 2.5;
      } else {
        pistonRef.current.position.z = 0;
      }
    }
  });

  return (
    <group position={[0, -2, 0]}>
      {/* Machine Frame Base */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[14, 1.5, 10]} />
        <meshStandardMaterial color="#1E293B" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Conveyor / Loading Bed */}
      <mesh position={[0, 1.2, 0]}>
        <boxGeometry args={[12, 0.6, 6]} />
        <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.4} />
      </mesh>

      {/* Mechanical Workpiece Container */}
      <mesh position={[-3, 2.5, 0]}>
        <boxGeometry args={[2.5, 2, 2.5]} />
        <meshStandardMaterial color="#16B8A6" metalness={0.4} roughness={0.3} />
      </mesh>

      {/* PNEUMATIC RETROFIT PACKAGE (Highlighted when Automated) */}
      {isAutomated ? (
        <group position={[4, 2.5, 0]}>
          {/* Cylinder Housing */}
          <mesh rotation={[Math.PI / 2, 0, Math.PI / 2]}>
            <cylinderGeometry args={[1.2, 1.2, 6, 32]} />
            <meshStandardMaterial color="#38BDF8" metalness={0.9} roughness={0.1} />
          </mesh>

          {/* Pneumatic Piston Shaft */}
          <mesh ref={pistonRef} position={[-2, 0, 0]} rotation={[Math.PI / 2, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.5, 0.5, 5, 32]} />
            <meshStandardMaterial color="#E2E8F0" metalness={1.0} roughness={0.05} />
          </mesh>

          {/* Inductive Proximity Sensors */}
          <mesh ref={sensorRef} position={[-1, 1.8, 1.2]}>
            <boxGeometry args={[0.6, 0.6, 0.6]} />
            <meshStandardMaterial color="#F59E0B" emissive="#F59E0B" emissiveIntensity={0.6} />
          </mesh>

          {/* Solenoid Control Valve Block */}
          <mesh position={[2, 1.5, 2]}>
            <boxGeometry args={[1.5, 2, 1.5]} />
            <meshStandardMaterial color="#0284C7" />
          </mesh>

          <Html position={[0, 3, 0]} center>
            <div className="bg-cyan-950/90 border border-cyan-400 text-cyan-300 px-2.5 py-1 rounded text-[10px] font-mono shadow-xl font-bold whitespace-nowrap">
              ⚡ SEMI-AUTOMATIC PNEUMATIC RETROFIT (ACTIVE)
            </div>
          </Html>
        </group>
      ) : (
        /* Legacy Manual Lever Handle */
        <group position={[4, 2.5, 0]}>
          <mesh rotation={[0, 0, 0.4]}>
            <cylinderGeometry args={[0.3, 0.3, 6, 16]} />
            <meshStandardMaterial color="#64748B" metalness={0.5} />
          </mesh>
          <mesh position={[-1.2, 3, 0]}>
            <sphereGeometry args={[0.8, 16, 16]} />
            <meshStandardMaterial color="#EF4444" />
          </mesh>
          <Html position={[0, 3, 0]} center>
            <div className="bg-red-950/90 border border-red-500 text-red-300 px-2.5 py-1 rounded text-[10px] font-mono shadow-xl font-bold whitespace-nowrap">
              ✋ LEGACY MANUAL LOADING (HIGH OPERATOR FATIGUE)
            </div>
          </Html>
        </group>
      )}

      {/* Stage Highlight Overlay */}
      <Html position={[0, 5, 0]} center>
        <div className="bg-surface-elevated/90 border border-accent text-accent px-3 py-1 rounded text-[11px] font-mono shadow font-bold">
          STAGE 0{activeStage + 1} RETROFIT FOCUS
        </div>
      </Html>
    </group>
  );
}

const APP_ICONS: LucideIcon[] = [Cpu, Factory, Package, Zap];
const STAGE_ICONS: LucideIcon[] = [Search, AlertTriangle, Lightbulb, PenTool, Hammer, Wrench, Gauge];

const INK = '#1e3a5f';

/** shared machine frame: cast-iron base, column and loading bed (the part retrofitting keeps) */
function MachineFrame() {
  return (
    <g>
      <rect x="40" y="168" width="280" height="22" rx="3" fill="url(#rf-cast)" stroke={INK} strokeWidth="1.6" />
      <rect x="54" y="190" width="26" height="12" fill="#94a3b8" stroke={INK} strokeWidth="1.2" />
      <rect x="280" y="190" width="26" height="12" fill="#94a3b8" stroke={INK} strokeWidth="1.2" />
      <rect x="62" y="70" width="40" height="98" rx="3" fill="url(#rf-cast)" stroke={INK} strokeWidth="1.6" />
      <rect x="102" y="140" width="200" height="12" rx="2" fill="#cbd5e1" stroke={INK} strokeWidth="1.4" />
      <rect x="110" y="152" width="184" height="16" fill="#e2e8f0" stroke={INK} strokeWidth="1.2" />
      {/* workpiece */}
      <rect x="150" y="118" width="34" height="22" rx="2" fill="#5eead4" stroke={INK} strokeWidth="1.4" />
      <text x="72" y="164" fontSize="7" fontFamily="monospace" fill={INK} opacity=".7">FRAME</text>
    </g>
  );
}

function Callout({ x, y, tx, ty, label, color }: { x: number; y: number; tx: number; ty: number; label: string; color: string }) {
  const w = label.length * 4.9 + 12;
  // keep the label pill inside the 360-wide drawing
  const rx = Math.min(Math.max(tx > 180 ? tx - w / 2 : tx - w / 2, 3), 357 - w);
  return (
    <g>
      <line x1={x} y1={y} x2={rx + w / 2} y2={ty} stroke={color} strokeWidth="1" />
      <circle cx={x} cy={y} r="2.4" fill={color} />
      <rect x={rx} y={ty - 8} width={w} height="15" rx="7.5" fill="#fff" stroke={color} strokeWidth="1" />
      <text x={rx + w / 2} y={ty + 2.6} textAnchor="middle" fontSize="8" fontWeight="700" fontFamily="Inter, system-ui, sans-serif" fill={color}>{label}</text>
    </g>
  );
}

function SvgDefs() {
  return (
    <defs>
      <linearGradient id="rf-cast" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#e2e8f0" />
        <stop offset="1" stopColor="#94a3b8" />
      </linearGradient>
      <linearGradient id="rf-chrome" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f8fafc" />
        <stop offset=".5" stopColor="#cbd5e1" />
        <stop offset="1" stopColor="#64748b" />
      </linearGradient>
    </defs>
  );
}

/** Legacy manual machine vs. the same frame retrofitted with pneumatic + PLC control */
function RetrofitIllustration() {
  return (
    <div className="re-illustration relative overflow-hidden rounded-[28px] px-4 py-7 sm:px-8 sm:py-9">
      <div className="relative mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="re-eyebrow">RETROFIT AT A GLANCE</span>
          <h3 className="mt-2 text-[clamp(1.215rem,2.16vw,1.575rem)] font-black text-slate-900">Same mechanical frame, modern control &amp; automation</h3>
        </div>
        <span className="font-mono text-[11.5px] font-semibold text-slate-500">Manual loading → semi-automatic pneumatic</span>
      </div>

      <div className="relative grid grid-cols-1 items-center gap-4 lg:grid-cols-[1fr_auto_1fr]">
        {/* BEFORE */}
        <motion.figure initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }} className="re-stage rounded-2xl p-3 sm:p-4">
          <figcaption className="mb-1 flex items-center justify-between px-1">
            <span className="text-[clamp(0.9rem,1.08vw,1.012rem)] font-black text-slate-900">Legacy Manual Machine</span>
            <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[12.5px] font-bold text-red-600">BEFORE</span>
          </figcaption>
          <svg viewBox="0 0 360 216" className="h-auto w-full" role="img" aria-label="Legacy manual machine with hand lever loading">
            <SvgDefs />
            <MachineFrame />
            {/* manual lever */}
            <g transform="rotate(-24 250 140)">
              <rect x="246" y="62" width="8" height="80" rx="3" fill="#94a3b8" stroke={INK} strokeWidth="1.4" />
              <circle cx="250" cy="58" r="10" fill="#ef4444" stroke={INK} strokeWidth="1.4" />
            </g>
            <circle cx="250" cy="140" r="6" fill="#64748b" stroke={INK} strokeWidth="1.2" />
            {/* operator handwheel on the column */}
            <circle cx="82" cy="96" r="15" fill="none" stroke={INK} strokeWidth="2.2" />
            <path d="M82 81 V111 M67 96 H97" stroke={INK} strokeWidth="1.4" />
            <Callout x={238} y={64} tx={300} ty={30} label="Manual lever" color="#dc2626" />
            <Callout x={82} y={81} tx={70} ty={30} label="Hand-operated" color="#dc2626" />
            <Callout x={184} y={128} tx={210} ty={104} label="45 sec / part" color="#dc2626" />
          </svg>
        </motion.figure>

        {/* RETROFIT arrow */}
        <div className="flex items-center justify-center lg:flex-col">
          <span className="re-head-icon flex !h-14 !w-14 rotate-90 lg:rotate-0"><ArrowRight className="h-7 w-7" /></span>
          <span className="ml-3 font-mono text-[11.5px] font-black tracking-[0.16em] text-[var(--color-accent)] lg:ml-0 lg:mt-2">RETROFIT</span>
        </div>

        {/* AFTER */}
        <motion.figure initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: 0.15 }} className="re-stage rounded-2xl p-3 sm:p-4">
          <figcaption className="mb-1 flex items-center justify-between px-1">
            <span className="text-[clamp(0.9rem,1.08vw,1.012rem)] font-black text-slate-900">Retrofitted Machine</span>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[12.5px] font-bold text-emerald-700">AFTER</span>
          </figcaption>
          <svg viewBox="0 0 360 216" className="h-auto w-full" role="img" aria-label="Machine retrofitted with pneumatic cylinder, sensors and PLC">
            <SvgDefs />
            <MachineFrame />
            {/* double-acting pneumatic cylinder pushing the workpiece */}
            <rect x="214" y="120" width="70" height="18" rx="4" fill="url(#rf-chrome)" stroke={INK} strokeWidth="1.4" />
            <rect x="206" y="118" width="10" height="22" rx="2" fill="#0d9488" stroke={INK} strokeWidth="1.2" />
            <rect x="282" y="118" width="10" height="22" rx="2" fill="#0d9488" stroke={INK} strokeWidth="1.2" />
            <rect className="rf-piston" x="186" y="126" width="22" height="6" rx="2" fill="#e2e8f0" stroke={INK} strokeWidth="1" />
            {/* solenoid valve + air lines */}
            <rect x="240" y="88" width="24" height="18" rx="2" fill="#0284c7" stroke={INK} strokeWidth="1.2" />
            <path d="M246 106 V120 M258 106 V120" stroke="var(--color-accent)" strokeWidth="2" strokeDasharray="3 2" />
            {/* proximity sensor */}
            <rect x="160" y="100" width="10" height="12" rx="2" fill="#f59e0b" stroke={INK} strokeWidth="1" />
            <path d="M165 112 L165 118" stroke="#f59e0b" strokeWidth="1.4" strokeDasharray="1.5 1.5" />
            {/* PLC control panel */}
            <rect x="300" y="60" width="42" height="64" rx="4" fill="#f1f5f9" stroke={INK} strokeWidth="1.4" />
            <rect x="306" y="66" width="30" height="14" rx="1.5" fill="#0f172a" />
            <text x="321" y="76" textAnchor="middle" fontSize="6.5" fontFamily="monospace" fill="#5eead4">PLC</text>
            {[0, 1, 2].map((i) => <circle key={i} cx={310 + i * 11} cy={90} r="3" fill={['#22c55e', '#f59e0b', '#ef4444'][i]} />)}
            <path d="M300 96 H264" stroke={INK} strokeWidth="1" strokeDasharray="2 2" />
            {/* safety light curtain */}
            <line x1="128" y1="96" x2="128" y2="140" stroke="#10b981" strokeWidth="1.6" strokeDasharray="2 3" className="rf-curtain" />
            <Callout x={250} y={138} tx={250} ty={206} label="Pneumatic cylinder" color="#0f766e" />
            <Callout x={252} y={88} tx={230} ty={52} label="Solenoid valve" color="#0f766e" />
            <Callout x={165} y={100} tx={150} ty={22} label="Proximity sensor" color="#0f766e" />
            <Callout x={321} y={60} tx={312} ty={22} label="PLC control" color="#0f766e" />
            <Callout x={128} y={96} tx={70} ty={50} label="Light curtain" color="#059669" />
          </svg>
        </motion.figure>
      </div>
    </div>
  );
}

/** small line glyphs for the concept-design components */
function ComponentGlyph({ kind }: { kind: number }) {
  return (
    <svg viewBox="0 0 80 44" className="mx-auto h-14 w-24" aria-hidden>
      {kind === 0 && (
        <g stroke={INK} strokeWidth="1.4">
          <rect x="14" y="14" width="44" height="16" rx="3" fill="url(#rf-g-chrome)" />
          <rect x="8" y="12" width="7" height="20" rx="1.5" fill="var(--color-accent)" />
          <rect x="57" y="12" width="7" height="20" rx="1.5" fill="var(--color-accent)" />
          <rect x="64" y="19" width="12" height="6" rx="1.5" fill="#e2e8f0" />
        </g>
      )}
      {kind === 1 && (
        <g stroke={INK} strokeWidth="1.4">
          <rect x="20" y="16" width="40" height="18" rx="2" fill="#bae6fd" />
          <rect x="30" y="4" width="20" height="12" rx="2" fill="#0284c7" />
          <path d="M28 34 V40 M40 34 V40 M52 34 V40" />
        </g>
      )}
      {kind === 2 && (
        <g stroke={INK} strokeWidth="1.4">
          <rect x="16" y="16" width="38" height="12" rx="6" fill="#fde68a" />
          <rect x="54" y="18" width="10" height="8" rx="1" fill="#f59e0b" />
          <path d="M8 22 H14" stroke="#f59e0b" strokeDasharray="2 2" />
        </g>
      )}
      {kind === 3 && (
        <g stroke={INK} strokeWidth="1.4">
          <rect x="14" y="6" width="52" height="32" rx="3" fill="#f1f5f9" />
          <rect x="20" y="11" width="18" height="10" rx="1" fill="#0f172a" />
          {[0, 1, 2, 3].map((i) => <rect key={i} x={20 + i * 11} y="26" width="7" height="7" rx="1" fill={i % 2 ? '#22c55e' : 'var(--color-accent)'} />)}
        </g>
      )}
      <defs>
        <linearGradient id="rf-g-chrome" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f8fafc" />
          <stop offset="1" stopColor="#94a3b8" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export default function RetrofittingView() {
  const [selectedWhy, setSelectedWhy] = useState(0);
  const [selectedApp, setSelectedApp] = useState(0);
  const [activeWorkflowStage, setActiveWorkflowStage] = useState(0);
  const [isAutomated, setIsAutomated] = useState(true);
  const [displayMode, setDisplayMode] = useState<'video' | '3d'>('video');

  const whyRetrofitCards = [
    {
      title: 'Increase Productivity',
      icon: '⚡',
      summary: 'Higher machine throughput & reduced cycle times.',
      detail:
        'Replacing manual hand lever operations with pneumatic cylinders speeds loading cycles by up to 350%, driving immediate plant output gains without purchasing entirely new machine chassis.',
    },
    {
      title: 'Improve Safety',
      icon: '🛡️',
      summary: 'Operator pinch-point and ergonomic hazard elimination.',
      detail:
        'Pneumatic automation and light-curtain interlocking protect machine operators from dangerous pinch zones, reducing workplace injury claims and meeting ISO 13849 safety standards.',
    },
    {
      title: 'Reduce Maintenance Costs',
      icon: '🔧',
      summary: 'Modern digital controls replace worn mechanical links.',
      detail:
        'Replacing old worn mechanical linkages with self-lubricating pneumatic components lowers breakdown frequency and routine oiling requirements.',
    },
    {
      title: 'Extend Machine Life',
      icon: '⏳',
      summary: 'Extend heavy industrial frame utility by 10-15 years.',
      detail:
        'Heavy cast-iron machine frames last over 50 years. Retrofitting modern digital controls and actuators gives legacy structural frames brand-new productivity.',
    },
  ];

  const retrofitApps = [
    {
      title: 'CNC MACHINES',
      subtitle: 'Controller Upgradation',
      desc: 'Replacing legacy Fanuc/Siemens 1980s CRT controls with modern touchscreen CNC controllers with Ethernet & CAD/CAM integration.',
    },
    {
      title: 'PRODUCTION MACHINES',
      subtitle: 'Automation Integration',
      desc: 'Integrating PLC logic controllers, pneumatic clamps, and automatic part pushers on manual stamping presses.',
    },
    {
      title: 'MATERIAL HANDLING',
      subtitle: 'Sensor Integration',
      desc: 'Adding photo-electric sensors, encoder feedback, and VFD speed drives to legacy belt and roller conveyors.',
    },
    {
      title: 'INDUSTRIAL EQUIPMENT',
      subtitle: 'Energy Optimization',
      desc: 'Retrofitting IE4 high-efficiency motors and regenerative braking drives onto heavy industrial hydraulic pumps.',
    },
  ];

  const workflowStages = [
    { num: '01', title: 'EXISTING MACHINE STUDY', desc: 'Audit physical machine, measure cycle times, and inspect mechanical wear.' },
    { num: '02', title: 'PROBLEM IDENTIFICATION', desc: 'Identify bottlenecks (e.g. manual loading fatigue & 45 sec load time).' },
    { num: '03', title: 'CONCEPT DESIGN', desc: 'Formulate pneumatic double-acting cylinder mechanism concept with solenoid valve.' },
    { num: '04', title: 'CAD DEVELOPMENT', desc: 'Design adapter brackets, sensor mounts, and pneumatic layout in 3D CAD.' },
    { num: '05', title: 'COMPONENT MANUFACTURING', desc: 'Machining mounting plates, laser cutting brackets, and assembling pneumatic manifold.' },
    { num: '06', title: 'INSTALLATION', desc: 'Mount cylinder, wire proximity sensors to PLC, and route pneumatic air lines.' },
    { num: '07', title: 'TESTING', desc: 'Perform dry runs, calibrate piston stroke velocity, and verify safety interlocks.' },
  ];

  const why = whyRetrofitCards[selectedWhy];
  const app = retrofitApps[selectedApp];
  const stage = workflowStages[activeWorkflowStage];

  return (
    <div className="re-view space-y-16 sm:space-y-20">
      {/* Header Banner */}
      <Reveal>
        <ProjectHeroBanner
          num="02"
          chapter="TEXTBOOK CHAPTER 03 • PROJECT 02"
          title="RETROFITTING PROJECTS"
          tagline="Upgrading Existing Machines and Systems with Modern Technology"
          size="lg"
        >
          <p><strong className="text-text-primary font-bold">Textbook Definition:</strong> Retrofitting refers to upgrading existing machines, products, or systems with modern technology to improve performance and efficiency.</p>
          <p className="mt-4 border-t border-border/50 pt-4 text-[0.92em] text-white/70">
            <strong className="text-text-primary">Book Context:</strong> Many industries operate old machinery that is still <em className="not-italic font-semibold text-white">mechanically sound</em> but lacks modern functionality. Rather than replacing entire machines, retrofitting offers a cost-effective path to upgrade only the <span className="rf-hl">control</span>, <span className="rf-hl">automation</span>, or <span className="rf-hl">energy systems</span> — preserving the robust mechanical frame investment.
          </p>
        </ProjectHeroBanner>
      </Reveal>

      {/* Visual: legacy manual machine → retrofitted machine */}
      <Reveal>
        <RetrofitIllustration />
      </Reveal>

      {/* WHY RETROFITTING? */}
      <section className="space-y-7">
        <SectionHeader eyebrow="BUSINESS & TECHNICAL VALUE" title="Why Retrofitting?" icon={TrendingUp} />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {whyRetrofitCards.map((card, idx) => {
              const isSelected = selectedWhy === idx;
              return (
                <Reveal key={card.title} delay={idx * 0.05}>
                  <button
                    onClick={() => setSelectedWhy(idx)}
                    className={`re-card flex h-full w-full flex-col gap-3 rounded-2xl border p-5 text-left ${isSelected ? 're-card-active' : ''}`}
                  >
                    <IconTile>{card.icon}</IconTile>
                    <span className="block text-[clamp(0.99rem,1.26vw,1.125rem)] font-black text-slate-900">{card.title}</span>
                    <span className="block flex-1 text-[clamp(0.9rem,1.035vw,0.956rem)] leading-snug text-slate-600">{card.summary}</span>
                    <span className={`text-[12.5px] font-bold ${isSelected ? 'text-[var(--color-accent)]' : 'text-slate-400'}`}>
                      {isSelected ? '▶ Viewing Detail' : 'Click to inspect'}
                    </span>
                  </button>
                </Reveal>
              );
            })}
          </div>

          <div className="lg:sticky lg:top-28 lg:self-start">
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedWhy}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28 }}
                className="re-detail relative h-full overflow-hidden rounded-3xl p-7 sm:p-9"
              >
                <span className="re-detail-num">{String(selectedWhy + 1).padStart(2, '0')}</span>
                <div className="relative space-y-5">
                  <div className="flex items-center gap-4">
                    <IconTile size="lg">{why.icon}</IconTile>
                    <div>
                      <div className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-[var(--color-accent)]">Retrofit Benefit</div>
                      <h3 className="text-[clamp(1.215rem,1.98vw,1.575rem)] font-black leading-tight text-slate-900">{why.title}</h3>
                    </div>
                  </div>
                  <p className="text-[clamp(0.956rem,1.215vw,1.125rem)] leading-[1.8] text-slate-700">
                    <strong className="font-bold text-[var(--color-accent)]">{why.title}: </strong>
                    {why.detail}
                  </p>
                  <div className="flex items-start gap-3 rounded-2xl border border-[color-mix(in_srgb,var(--color-accent)_25%,transparent)] bg-[color-mix(in_srgb,var(--color-accent)_7%,white)] p-4">
                    <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-accent)]" />
                    <p className="text-[clamp(0.9rem,1.035vw,1.012rem)] font-semibold leading-relaxed text-slate-800">{why.summary}</p>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* RETROFITTING APPLICATIONS */}
      <section className="space-y-7">
        <SectionHeader
          eyebrow="INDUSTRIAL USE CASES"
          title="Retrofitting Applications"
          subtitle="Select a sector card to view the industrial application detail."
          icon={Factory}
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {retrofitApps.map((a, idx) => {
            const isActive = selectedApp === idx;
            const Icon = APP_ICONS[idx];
            return (
              <Reveal key={a.title} delay={idx * 0.06}>
                <button
                  onClick={() => setSelectedApp(idx)}
                  className={`re-card relative flex h-full w-full flex-col gap-3 overflow-hidden rounded-3xl border p-6 text-left ${isActive ? 're-card-active' : ''}`}
                >
                  <span className="re-card-watermark">{String(idx + 1).padStart(2, '0')}</span>
                  <div className="relative flex items-center justify-between">
                    <span className="re-head-icon flex !h-12 !w-12"><Icon className="h-6 w-6" /></span>
                    <span className="font-mono text-[12.5px] font-semibold text-slate-400">SECTOR 0{idx + 1}</span>
                  </div>
                  <span className="re-chip relative w-fit">{a.subtitle}</span>
                  <h4 className="relative text-[clamp(1.035rem,1.35vw,1.17rem)] font-black text-slate-900">{a.title}</h4>
                  <p className="relative flex-1 text-[clamp(0.9rem,1.035vw,0.956rem)] leading-relaxed text-slate-600">{a.desc}</p>
                  <span className={`relative text-[12.5px] font-bold ${isActive ? 'text-[var(--color-accent)]' : 'text-slate-400'}`}>
                    {isActive ? '▼ ACTIVE' : 'Click to expand →'}
                  </span>
                </button>
              </Reveal>
            );
          })}
        </div>

        {/* Expanded Application Detail */}
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedApp}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28 }}
            className="re-detail flex flex-col gap-5 rounded-3xl p-6 sm:flex-row sm:items-center sm:p-8"
          >
            {(() => {
              const Icon = APP_ICONS[selectedApp];
              return <span className="re-head-icon flex !h-16 !w-16"><Icon className="h-8 w-8" /></span>;
            })()}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="text-[clamp(1.215rem,1.98vw,1.575rem)] font-black text-slate-900">{app.title}</h3>
                <span className="re-chip">{app.subtitle}</span>
              </div>
              <p className="text-[clamp(0.956rem,1.215vw,1.125rem)] leading-[1.8] text-slate-700">{app.desc}</p>
            </div>
          </motion.div>
        </AnimatePresence>
      </section>

      {/* RETROFITTING WORKFLOW */}
      <section className="space-y-7">
        <SectionHeader eyebrow="7-STAGE METHODOLOGY" title="Retrofitting Workflow" icon={Workflow} />

        {/* horizontal stepper with connecting line */}
        <Reveal>
          <div className="-mx-1 overflow-x-auto px-1 pb-2 [scrollbar-width:thin]">
            <ol className="relative grid min-w-[880px] grid-cols-7 gap-2">
              <span aria-hidden className="absolute left-[7%] right-[7%] top-[26px] h-[3px] rounded-full bg-slate-200" />
              <span
                aria-hidden
                className="absolute left-[7%] top-[26px] h-[3px] rounded-full bg-[var(--color-accent)] transition-all duration-500"
                style={{ width: `${(activeWorkflowStage / (workflowStages.length - 1)) * 86}%` }}
              />
              {workflowStages.map((st, idx) => {
                const isActive = activeWorkflowStage === idx;
                const done = idx < activeWorkflowStage;
                const Icon = STAGE_ICONS[idx];
                return (
                  <li key={st.num}>
                    <button onClick={() => setActiveWorkflowStage(idx)} className="group flex w-full flex-col items-center gap-2.5 px-1 text-center">
                      <span
                        className={`relative z-[1] flex h-[54px] w-[54px] items-center justify-center rounded-2xl transition-all duration-300 ${
                          isActive
                            ? 'scale-110 bg-[var(--color-accent)] text-white shadow-[0_0_0_6px_color-mix(in_srgb,var(--color-accent)_18%,transparent),0_12px_24px_-10px_var(--color-accent)]'
                            : done
                              ? 'bg-[color-mix(in_srgb,var(--color-accent)_16%,white)] text-[var(--color-accent)] ring-1 ring-[color-mix(in_srgb,var(--color-accent)_35%,transparent)]'
                              : 'bg-white text-slate-500 ring-1 ring-slate-200 group-hover:ring-slate-300'
                        }`}
                      >
                        <Icon className="h-6 w-6" strokeWidth={2.1} />
                      </span>
                      <span className={`font-mono text-[11.5px] font-black ${isActive ? 'text-[var(--color-accent)]' : 'text-slate-400'}`}>{st.num}</span>
                      <span className={`text-[clamp(0.81rem,0.9vw,0.882rem)] font-extrabold leading-snug ${isActive ? 'text-slate-900' : 'text-slate-600'}`}>{st.title}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </Reveal>

        {/* Stage Detail Panel */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeWorkflowStage}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28 }}
            className="re-detail relative space-y-6 overflow-hidden rounded-3xl p-6 sm:p-8"
          >
            <span className="re-detail-num">{stage.num}</span>
            <div className="relative grid grid-cols-1 gap-4 border-b border-slate-200 pb-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-end">
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <span className="re-chip">STAGE {stage.num} DETAILS</span>
                  <span className="text-[12.5px] font-semibold text-slate-400">{activeWorkflowStage + 1} of {workflowStages.length}</span>
                </div>
                <h3 className="text-[clamp(1.26rem,2.16vw,1.665rem)] font-black leading-tight text-slate-900">{stage.title}</h3>
              </div>
              <p className="text-[clamp(0.956rem,1.215vw,1.125rem)] leading-[1.7] text-slate-700">{stage.desc}</p>
            </div>

            <div className="relative">
              {/* Stage 01 – Existing Machine Study */}
              {activeWorkflowStage === 0 && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {[
                    { label: 'Machine Audit', icon: '📋', detail: 'Document machine age, mechanical condition, wear points, and current cycle performance metrics.' },
                    { label: 'Cycle Time Study', icon: '⏱️', detail: 'Time each manual operation phase; identify the longest bottleneck in the production cycle.' },
                    { label: 'Feasibility Check', icon: '✅', detail: 'Confirm structural frame is still sound and economically worth upgrading vs full replacement.' },
                  ].map((item) => (
                    <div key={item.label} className="re-mini space-y-3 p-5">
                      <div className="flex items-center gap-3">
                        <IconTile>{item.icon}</IconTile>
                        <span className="text-[clamp(0.945rem,1.17vw,1.058rem)] font-extrabold text-slate-900">{item.label}</span>
                      </div>
                      <p className="text-[clamp(0.9rem,1.035vw,0.956rem)] leading-relaxed text-slate-600">{item.detail}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Stage 02 – Problem Identification */}
              {activeWorkflowStage === 1 && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {[
                    { problem: 'Manual Loading Fatigue', severity: 'HIGH', desc: 'Operator loading 1 part every 45 sec causes ergonomic injuries over 8-hr shifts.' },
                    { problem: 'Low Throughput', severity: 'HIGH', desc: 'Manual cycle limits output to ~640 parts/shift vs automated potential of 3,200 parts/shift.' },
                    { problem: 'Safety Risk', severity: 'CRITICAL', desc: 'Hands-in-die situation during manual loading creates pinch-point injury exposure.' },
                    { problem: 'Inconsistent Quality', severity: 'MEDIUM', desc: 'Manual part positioning introduces misalignment causing reject rates above 4%.' },
                  ].map((item) => (
                    <div
                      key={item.problem}
                      className="re-mini flex items-start justify-between gap-3 p-5"
                      style={{ borderLeft: `4px solid ${item.severity === 'CRITICAL' ? '#ef4444' : item.severity === 'HIGH' ? '#f59e0b' : '#0ea5e9'}` }}
                    >
                      <div className="space-y-1.5">
                        <div className="text-[clamp(0.945rem,1.17vw,1.058rem)] font-extrabold text-slate-900">{item.problem}</div>
                        <div className="text-[clamp(0.9rem,1.035vw,0.956rem)] leading-relaxed text-slate-600">{item.desc}</div>
                      </div>
                      <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[12.5px] font-black ${
                        item.severity === 'CRITICAL' ? 'border-red-200 bg-red-50 text-red-600' :
                        item.severity === 'HIGH' ? 'border-amber-200 bg-amber-50 text-amber-700' :
                        'border-sky-200 bg-sky-50 text-sky-700'
                      }`}>{item.severity}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Stage 03 – Concept Design */}
              {activeWorkflowStage === 2 && (
                <div className="space-y-4">
                  <h4 className="re-subhead">Pneumatic Concept Layout</h4>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                      { comp: 'Double-Acting Cylinder', spec: '80mm bore × 150mm stroke' },
                      { comp: 'Solenoid Valve', spec: '5/2-way, 24V DC' },
                      { comp: 'Proximity Sensors', spec: 'Inductive, NPN, 2mm sensing' },
                      { comp: 'PLC Controller', spec: 'Siemens S7-1200, 8 DI/DO' },
                    ].map((c, i) => (
                      <div key={c.comp} className="re-mini space-y-2 p-5 text-center">
                        <ComponentGlyph kind={i} />
                        <div className="text-[clamp(0.918rem,1.125vw,1.012rem)] font-extrabold text-slate-900">{c.comp}</div>
                        <div className="font-mono text-[clamp(0.855rem,0.99vw,0.918rem)] text-slate-600">{c.spec}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Stage 04 – CAD Development */}
              {activeWorkflowStage === 3 && (
                <div className="space-y-4">
                  <h4 className="re-subhead">CAD Design Deliverables</h4>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {[
                      { file: 'Cylinder Mounting Bracket', type: '3D Part .SLDPRT', icon: '🔩' },
                      { file: 'Sensor Mount Plate', type: '3D Assembly .SLDASM', icon: '📐' },
                      { file: 'Pneumatic Layout', type: 'P&ID Schematic', icon: '📊' },
                      { file: 'PLC I/O Wiring', type: 'Electrical Schematic', icon: '⚡' },
                      { file: 'Manufacturing Drawing', type: '2D DRW (ISO standard)', icon: '📄' },
                      { file: 'BOM List', type: 'Excel / ERP Entry', icon: '📋' },
                    ].map((f) => (
                      <div key={f.file} className="re-mini flex items-center gap-4 p-4">
                        <IconTile>{f.icon}</IconTile>
                        <div>
                          <div className="text-[clamp(0.918rem,1.125vw,1.012rem)] font-extrabold text-slate-900">{f.file}</div>
                          <div className="font-mono text-[clamp(0.855rem,0.99vw,0.918rem)] text-slate-500">{f.type}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Stage 05 – Component Manufacturing */}
              {activeWorkflowStage === 4 && (
                <div className="space-y-4">
                  <h4 className="re-subhead">Manufacturing Operations</h4>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    {[
                      { op: 'CNC Milling', detail: 'Mounting bracket machining (Mild Steel MS plate, 12mm thick)' },
                      { op: 'Laser Cutting', detail: 'Sensor bracket profiles cut from 4mm SS304 sheet' },
                      { op: 'Pneumatic Assembly', detail: 'Cylinder, valve manifold, and air line connection assembly' },
                    ].map((item, i) => (
                      <div key={item.op} className="re-mini space-y-2 p-5">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--color-accent)_14%,white)] font-mono text-[12.5px] font-black text-[var(--color-accent)]">{i + 1}</span>
                          <span className="text-[clamp(0.945rem,1.17vw,1.058rem)] font-extrabold text-[var(--color-accent)]">{item.op}</span>
                        </div>
                        <div className="text-[clamp(0.9rem,1.035vw,0.956rem)] leading-relaxed text-slate-600">{item.detail}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Stage 06 – Installation */}
              {activeWorkflowStage === 5 && (
                <div className="space-y-4">
                  <h4 className="re-subhead">Installation Checklist</h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {[
                      { task: 'Mount pneumatic cylinder to machine frame', done: true },
                      { task: 'Route air lines from compressor to solenoid valve block', done: true },
                      { task: 'Wire proximity sensors to PLC digital inputs', done: true },
                      { task: 'Wire solenoid valve coil to PLC digital output', done: true },
                      { task: 'Upload PLC ladder logic program', done: true },
                      { task: 'Install safety light curtain at load zone', done: true },
                    ].map((item) => (
                      <div key={item.task} className="re-mini flex items-center gap-3 p-4">
                        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${item.done ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                          <Check className="h-4 w-4" strokeWidth={3} />
                        </span>
                        <span className="text-[clamp(0.9rem,1.035vw,0.956rem)] font-medium leading-snug text-slate-800">{item.task}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Stage 07 – Testing */}
              {activeWorkflowStage === 6 && (
                <div className="space-y-4">
                  <h4 className="re-subhead">Commissioning Test Results</h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {[
                      { test: 'Piston stroke speed', result: '8 sec/cycle', target: '≤10 sec', pass: true },
                      { test: 'Cycle repeatability (100 runs)', result: '100% consistent', target: '≥99%', pass: true },
                      { test: 'Safety interlock (light curtain)', result: 'Stops in 12 ms', target: '≤50 ms', pass: true },
                      { test: 'Air pressure operating range', result: '5.2 bar', target: '5-6 bar', pass: true },
                    ].map((row) => (
                      <div key={row.test} className="re-mini space-y-2 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-[clamp(0.9rem,1.08vw,1.012rem)] font-extrabold text-slate-900">{row.test}</div>
                          <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11.5px] font-black ${row.pass ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                            {row.pass ? '✅ PASS' : '❌ FAIL'}
                          </span>
                        </div>
                        <div className="font-mono text-[clamp(0.855rem,0.99vw,0.918rem)] text-slate-600">Result: {row.result} | Target: {row.target}</div>
                      </div>
                    ))}
                  </div>
                  <Caption>All commissioning tests passed. System released for production operation.</Caption>
                </div>
              )}
            </div>

            <div className="relative flex items-center justify-between border-t border-slate-200 pt-5">
              <button
                onClick={() => setActiveWorkflowStage((i) => Math.max(0, i - 1))}
                disabled={activeWorkflowStage === 0}
                className="inline-flex items-center gap-1.5 rounded-[12px] border border-slate-200 bg-white px-4 py-2 text-[13.5px] font-bold text-slate-700 transition hover:border-slate-300 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <button
                onClick={() => setActiveWorkflowStage((i) => Math.min(workflowStages.length - 1, i + 1))}
                disabled={activeWorkflowStage === workflowStages.length - 1}
                className="inline-flex items-center gap-1.5 rounded-[12px] bg-[var(--color-accent)] px-4 py-2 text-[13.5px] font-bold text-white shadow-md transition hover:brightness-110 disabled:opacity-40"
              >
                Next stage <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      </section>

      {/* BOOK INDUSTRIAL EXAMPLE SUMMARY */}
      <section className="space-y-7">
        <SectionHeader eyebrow="BOOK — INDUSTRIAL EXAMPLE" title="Manual Loading System → Semi-Automatic Pneumatic Loading System" icon={BookOpen} />
        <Reveal>
          <div className="re-detail space-y-7 rounded-3xl p-6 sm:p-9">
            <Note>
              The textbook uses this industrial conversion as the key retrofitting case study: an existing <strong className="font-bold text-slate-900">manual part-loading station</strong> was converted to a <strong className="font-bold text-slate-900">semi-automatic pneumatic loading system</strong>, replacing the manual lever and operator with a <strong className="font-bold text-[var(--color-accent)]">double-acting pneumatic cylinder</strong> controlled by a <strong className="font-bold text-[var(--color-accent)]">PLC</strong>.
            </Note>

            {/* cycle-time highlight (values from the case study below) */}
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6">
              <div className="rounded-2xl border border-red-100 bg-red-50/70 p-4 text-center sm:p-5">
                <div className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-red-500">Manual</div>
                <div className="font-tech text-[clamp(1.8rem,4.05vw,2.7rem)] font-black leading-none text-red-600">45<span className="text-[0.45em]"> sec</span></div>
                <div className="mt-1 text-[12.5px] font-semibold text-slate-500">per part</div>
              </div>
              <div className="flex flex-col items-center gap-1">
                <span className="re-head-icon flex !h-12 !w-12"><ArrowRight className="h-6 w-6" /></span>
                <span className="font-mono text-[12px] font-black text-[var(--color-accent)]">+460%</span>
              </div>
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4 text-center sm:p-5">
                <div className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-emerald-600">Retrofitted</div>
                <div className="font-tech text-[clamp(1.8rem,4.05vw,2.7rem)] font-black leading-none text-emerald-600">8<span className="text-[0.45em]"> sec</span></div>
                <div className="mt-1 text-[12.5px] font-semibold text-slate-500">per stroke</div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                { icon: '📉', title: 'Reduced Labor', desc: 'Single operator supervises multiple automated cells instead of manual loading one-by-one.', color: 'text-emerald-700', bg: 'bg-emerald-50/70 border-emerald-200' },
                { icon: '📈', title: 'Increased Productivity', desc: 'Cycle time drops from 45 sec (manual) to 8 sec (automated) — 460% output increase.', color: 'text-blue-700', bg: 'bg-blue-50/70 border-blue-200' },
                { icon: '🛡️', title: 'Improved Safety', desc: 'Hands-in-die risk eliminated. Safety light curtains and proximity sensors protect operator zone.', color: 'text-indigo-700', bg: 'bg-indigo-50/70 border-indigo-200' },
              ].map((b, i) => (
                <Reveal key={b.title} delay={i * 0.07}>
                  <div className={`h-full space-y-2 rounded-2xl border p-5 transition-transform duration-300 hover:-translate-y-1 ${b.bg}`}>
                    <div className={`flex items-center gap-2.5 text-[clamp(0.99rem,1.26vw,1.125rem)] font-black ${b.color}`}>
                      <span className="text-[1.5rem]">{b.icon}</span>{b.title}
                    </div>
                    <p className="text-[clamp(0.9rem,1.08vw,0.979rem)] leading-relaxed text-slate-700">{b.desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {/* RETROFITTING PRACTICAL PROJECT */}
      <Reveal>
        <section className="re-project relative space-y-7 overflow-hidden rounded-[28px] p-6 sm:p-9">
          <div className="relative flex flex-col items-start justify-between gap-5 border-b border-slate-200 pb-6 lg:flex-row lg:items-end">
            <div>
              <span className="re-eyebrow"><Wrench className="h-4 w-4" /> BOOK CASE STUDY EXAMPLE</span>
              <h2 className="mt-3 font-tech text-[clamp(1.44rem,2.7vw,2.025rem)] font-black leading-tight tracking-tight text-slate-900">
                MANUAL LOADING → SEMI-AUTOMATIC PNEUMATIC SYSTEM
              </h2>
              <p className="mt-2 text-[clamp(0.956rem,1.215vw,1.125rem)] text-slate-600">Interactive 3D Machine Retrofit Transformation</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* View Mode Toggle: Retrofit Demonstration Video (Default) vs Interactive 3D */}
              <div className="flex items-center rounded-[12px] border border-slate-200 bg-white p-1 shadow-sm">
                {(['video', '3d'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setDisplayMode(m)}
                    className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13.5px] font-bold transition-all ${
                      displayMode === m ? 'bg-[var(--color-accent)] text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <span>{m === 'video' ? '🎬' : '🧊'}</span>
                    <span>{m === 'video' ? 'Retrofit Video' : 'Interactive 3D CAD'}</span>
                  </button>
                ))}
              </div>

              {displayMode === '3d' && (
                <button
                  onClick={() => setIsAutomated(!isAutomated)}
                  className={`rounded-[12px] px-4 py-2 font-mono text-[12.5px] font-bold text-white shadow-lg transition ${
                    isAutomated ? 'bg-[var(--color-accent)]' : 'bg-red-500'
                  }`}
                >
                  {isAutomated ? '⚡ MODE: RETROFITTED PNEUMATIC' : '✋ MODE: LEGACY MANUAL'}
                </button>
              )}
            </div>
          </div>

          <div className="relative grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-lg lg:col-span-8">
              {displayMode === 'video' ? (
                <PneumaticRetrofitVideoPlayer onSwitchTo3d={() => setDisplayMode('3d')} />
              ) : (
                <div className="h-[320px] sm:h-[480px]">
                  <MechanicalViewer>
                    <RetrofitMachine3D isAutomated={isAutomated} activeStage={activeWorkflowStage} />
                  </MechanicalViewer>
                </div>
              )}
            </div>

            <div className="space-y-4 lg:col-span-4">
              <h3 className="flex items-center gap-2 text-[clamp(0.99rem,1.26vw,1.125rem)] font-black uppercase tracking-wide text-slate-900">
                <ShieldCheck className="h-5 w-5 text-[var(--color-accent)]" /> Textbook Verified Benefits
              </h3>
              {[
                { t: '📉 Reduced Labor', d: 'Eliminates dedicated manual loader operator; single machinist supervises 3 automated retrofitted cells simultaneously.' },
                { t: '📈 Increased Productivity', d: 'Cycle time drops from 45 seconds per part down to 8 seconds per automated stroke, boosting daily output by 460%.' },
                { t: '🛡️ Improved Safety', d: 'Proximity sensors and dual palm buttons ensure hand isolation before double-acting cylinder extension.' },
              ].map((b) => (
                <div key={b.t} className="space-y-1.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md" style={{ borderLeft: '4px solid var(--color-accent)' }}>
                  <div className="text-[clamp(0.918rem,1.125vw,1.012rem)] font-extrabold text-[var(--color-accent)]">{b.t}</div>
                  <p className="text-[clamp(0.882rem,0.99vw,0.956rem)] leading-relaxed text-slate-600">{b.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </Reveal>
    </div>
  );
}
