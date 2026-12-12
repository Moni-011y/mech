import { useState, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Caption, IconTile, Note, Reveal, SectionHeader, ToggleBtn } from './ProjectLayoutKit';
import {
  Award, Box, Check, ChevronLeft, ChevronRight, ClipboardList, Cpu, Factory, HelpCircle, Lightbulb, Ruler, Workflow,
} from 'lucide-react';
import ProjectHeroBanner from './ProjectHeroBanner';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import MechanicalViewer from '../MechanicalViewer/MechanicalViewer';
import { useViewerStore } from '../../store/viewerStore';
import GearHubShaftVideoPlayer from './GearHubShaftVideoPlayer';

// 3D Gear Hub Shaft model
function GearHubShaft3D({ exploded, showDimensions, showDrawing }: { exploded: boolean; showDimensions: boolean; showDrawing: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const gearRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (gearRef.current) {
      gearRef.current.rotation.y += delta * 0.2;
    }
  });

  const explodeOffset = exploded ? 4 : 0;

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      {/* Main Shaft Base */}
      <mesh position={[0, -2, 0]}>
        <cylinderGeometry args={[2.5, 2.5, 8, 32]} />
        <meshStandardMaterial color={showDrawing ? "#38BDF8" : "#94A3B8"} metalness={0.7} roughness={0.3} wireframe={showDrawing} />
      </mesh>

      {/* Shaft Step 2 */}
      <mesh position={[0, 3, 0]}>
        <cylinderGeometry args={[1.8, 1.8, 4, 32]} />
        <meshStandardMaterial color={showDrawing ? "#38BDF8" : "#CBD5E1"} metalness={0.8} roughness={0.2} wireframe={showDrawing} />
      </mesh>

      {/* Keyway Slot */}
      <mesh position={[0.9, 3, 0]}>
        <boxGeometry args={[0.6, 2.5, 0.4]} />
        <meshStandardMaterial color="#0F172A" />
      </mesh>

      {/* Press-fitted Spur Gear (Explodable) */}
      <group position={[0, 1 + explodeOffset, 0]}>
        <mesh ref={gearRef}>
          <cylinderGeometry args={[4.5, 4.5, 2, 24]} />
          <meshStandardMaterial color={showDrawing ? "#38BDF8" : "#16B8A6"} metalness={0.5} roughness={0.3} wireframe={showDrawing} />
        </mesh>
        
        {/* Gear Hub Center Ring */}
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[2.2, 2.2, 2.2, 32]} />
          <meshStandardMaterial color="#64748B" metalness={0.9} roughness={0.1} />
        </mesh>

        {/* Teeth visual representations */}
        {Array.from({ length: 12 }).map((_, i) => {
          const angle = (i / 12) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(angle) * 4.6, 0, Math.sin(angle) * 4.6]} rotation={[0, -angle, 0]}>
              <boxGeometry args={[0.4, 2, 0.6]} />
              <meshStandardMaterial color={showDrawing ? "#38BDF8" : "#0D9488"} metalness={0.6} roughness={0.3} wireframe={showDrawing} />
            </mesh>
          );
        })}
      </group>

      {/* 3D Measurement Dimension Callouts overlay */}
      {showDimensions && (
        <group>
          <Html position={[3.5, -2, 0]} center>
            <div className="bg-surface-elevated/90 border border-accent text-accent px-2 py-0.5 rounded text-[10px] font-mono shadow font-bold whitespace-nowrap">
              Ø50 mm Shaft OD
            </div>
          </Html>
          <Html position={[5.5, 1 + explodeOffset, 0]} center>
            <div className="bg-surface-elevated/90 border border-accent text-accent px-2 py-0.5 rounded text-[10px] font-mono shadow font-bold whitespace-nowrap">
              Ø90 mm Pitch Dia (Z=24, m=2)
            </div>
          </Html>
          <Html position={[-3, 3, 0]} center>
            <div className="bg-surface-elevated/90 border border-accent text-accent px-2 py-0.5 rounded text-[10px] font-mono shadow font-bold whitespace-nowrap">
              6x6 mm Keyway DIN 6885
            </div>
          </Html>
        </group>
      )}
    </group>
  );
}

/** Technical illustration: physical part → measurement → point cloud → CAD model → 2D drawing */
function ReversePipelineIllustration() {
  const stages = [
    { label: 'Physical Part', sub: 'Existing sample' },
    { label: 'Measurement', sub: 'Caliper · CMM · Scanner' },
    { label: 'Point Cloud', sub: 'Digitised geometry' },
    { label: 'CAD Model', sub: '3D parametric solid' },
    { label: '2D Drawing', sub: 'Dimensions · GD&T' },
  ];
  const ink = '#1e3a5f';
  const acc = 'var(--color-accent)';
  const art = [
    // physical part: stepped gear hub shaft (shaded)
    <g key="p">
      <rect x="-34" y="-10" width="68" height="20" rx="3" fill="url(#re-steel)" stroke={ink} strokeWidth="1.6" />
      <rect x="-14" y="-24" width="20" height="48" rx="3" fill="url(#re-steel)" stroke={ink} strokeWidth="1.6" />
      {Array.from({ length: 7 }).map((_, i) => (
        <line key={i} x1="-12" x2="4" y1={-20 + i * 6.6} y2={-20 + i * 6.6} stroke={ink} strokeOpacity=".35" strokeWidth="1" />
      ))}
    </g>,
    // measurement: caliper jaws on the shaft
    <g key="m">
      <rect x="-30" y="-6" width="60" height="12" rx="2" fill="#e2e8f0" stroke={ink} strokeWidth="1.4" />
      <path d="M-40 -30 H40 V-22 H-40 Z" fill="#cbd5e1" stroke={ink} strokeWidth="1.4" />
      <path d="M-30 -22 V-6 M30 -22 V-6" stroke={acc} strokeWidth="3" />
      <path d="M-30 -22 V-14 H-24 V-22" fill={acc} />
      <rect x="-14" y="-29" width="28" height="6" rx="1" fill="#0f172a" />
      <text x="0" y="-24.5" textAnchor="middle" fontSize="5.5" fontFamily="monospace" fill="#7dd3fc">50.00</text>
      <path d="M-30 16 H30" stroke={ink} strokeWidth="1" markerStart="url(#re-arr)" markerEnd="url(#re-arr)" />
    </g>,
    // point cloud
    <g key="c">
      {Array.from({ length: 70 }).map((_, i) => {
        const t = i / 70;
        const x = -32 + (i % 14) * 4.9;
        const row = Math.floor(i / 14);
        const inHub = x > -14 && x < 6;
        const y = (inHub ? -22 : -9) + row * (inHub ? 11 : 4.5);
        return <circle key={i} cx={x} cy={y} r={1.3} fill={acc} fillOpacity={0.35 + (t % 0.5)} />;
      })}
    </g>,
    // CAD model: isometric wireframe
    <g key="d" fill="none" stroke={acc} strokeWidth="1.5">
      <ellipse cx="-24" cy="0" rx="5" ry="10" />
      <ellipse cx="24" cy="0" rx="5" ry="10" strokeDasharray="3 2" />
      <path d="M-24 -10 H24 M-24 10 H24" />
      <ellipse cx="-6" cy="0" rx="9" ry="24" fill="color-mix(in srgb, var(--color-accent) 12%, transparent)" />
      <ellipse cx="6" cy="0" rx="9" ry="24" />
      <path d="M-6 -24 H6 M-6 24 H6" />
    </g>,
    // 2D drawing with dimensions and FCF
    <g key="w">
      <rect x="-40" y="-30" width="80" height="60" fill="#fff" stroke={ink} strokeWidth="1.2" />
      <rect x="-28" y="-6" width="40" height="12" fill="none" stroke={ink} strokeWidth="1.3" />
      <rect x="-16" y="-17" width="14" height="34" fill="none" stroke={ink} strokeWidth="1.3" />
      <line x1="-34" x2="18" y1="0" y2="0" stroke={acc} strokeWidth=".8" strokeDasharray="6 2 1 2" />
      <path d="M-28 22 H12" stroke={ink} strokeWidth=".8" markerStart="url(#re-arr)" markerEnd="url(#re-arr)" />
      <text x="-8" y="20" textAnchor="middle" fontSize="5" fontFamily="monospace" fill={ink}>120</text>
      <rect x="18" y="-26" width="20" height="8" fill="#fff" stroke={ink} strokeWidth=".8" />
      <text x="28" y="-20.5" textAnchor="middle" fontSize="5" fontFamily="monospace" fill={ink}>↗0.02 A</text>
      <rect x="18" y="16" width="20" height="12" fill="#f1f5f9" stroke={ink} strokeWidth=".6" />
    </g>,
  ];

  return (
    <div className="re-illustration relative overflow-hidden rounded-[28px] px-4 py-7 sm:px-8 sm:py-9">
      <div className="relative mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="re-eyebrow">PROCESS AT A GLANCE</span>
          <h3 className="mt-2 text-[clamp(1.215rem,2.16vw,1.575rem)] font-black text-slate-900">From physical part to manufacturing drawing</h3>
        </div>
        <span className="font-mono text-[11.5px] font-semibold text-slate-500">Gear Hub Shaft · AISI 1045</span>
      </div>

      <div className="relative -mx-4 overflow-x-auto px-4 pb-2 [scrollbar-width:thin]">
        <div className="grid min-w-[760px] grid-cols-5 gap-3">
          {stages.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: 0.1 + i * 0.1 }}
              className="relative"
            >
              <div className="re-stage group rounded-2xl p-3 text-center">
                <svg viewBox="-50 -38 100 76" className="mx-auto h-28 w-full transition-transform duration-300 group-hover:scale-[1.04]" aria-hidden>
                  <defs>
                    <linearGradient id="re-steel" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor="#f8fafc" />
                      <stop offset=".45" stopColor="#cbd5e1" />
                      <stop offset="1" stopColor="#64748b" />
                    </linearGradient>
                    <marker id="re-arr" viewBox="0 0 6 6" refX="3" refY="3" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                      <path d="M0 0 L6 3 L0 6 Z" fill={ink} />
                    </marker>
                  </defs>
                  {art[i]}
                </svg>
                <div className="mt-1 text-[12px] font-black tracking-[0.14em] text-[var(--color-accent)]">0{i + 1}</div>
                <div className="text-[clamp(0.9rem,1.08vw,1.012rem)] font-extrabold text-slate-900">{s.label}</div>
                <div className="text-[12.5px] text-slate-500">{s.sub}</div>
              </div>
              {i < stages.length - 1 && (
                <span aria-hidden className="re-flow absolute -right-[13px] top-[62px] z-[1] flex h-6 w-6 items-center justify-center rounded-full bg-white shadow ring-1 ring-slate-200">
                  <ChevronRight className="h-4 w-4 text-[var(--color-accent)]" />
                </span>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ReverseEngineeringView() {
  const [selectedWhy, setSelectedWhy] = useState(0);
  const [selectedApp, setSelectedApp] = useState(0);
  const [activeWorkflowStep, setActiveWorkflowStep] = useState(0);
  const [selectedTool, setSelectedTool] = useState('Vernier Caliper');
  const [selectedBenefit, setSelectedBenefit] = useState(0);
  const [isExploded, setIsExploded] = useState(false);
  const [isDrawingMode, setIsDrawingMode] = useState(false);
  const [projectDisplayMode, setProjectDisplayMode] = useState<'video' | '3d'>('video');

  const toggleDimensions = useViewerStore((s) => s.toggleDimensions);
  const showDimensions = useViewerStore((s) => s.dimensions);

  const whyRequiredCards = [
    {
      title: 'DRAWINGS UNAVAILABLE',
      icon: '📄❌',
      summary: 'Original blueprints are lost, destroyed, or were never archived.',
      explanation:
        'In many legacy manufacturing plants, physical paper drawings decompose or get misplaced over decades. Reverse engineering accurately measures the physical part to recreate complete technical drawings.',
    },
    {
      title: 'CAD FILES MISSING',
      icon: '💾❌',
      summary: 'Part was produced before 3D CAD modeling standards.',
      explanation:
        'Components fabricated prior to the 1990s lack modern 3D CAD files (.STEP/.IGES). Physical digitizing generates parametric models suitable for CNC machining and modern CAD operations.',
    },
    {
      title: 'SPARE PARTS OBSOLETE',
      icon: '⚙️⚠️',
      summary: 'Original OEM supplier is out of business or line discontinued.',
      explanation:
        'When machine breakdown occurs and replacement components cannot be purchased from original manufacturers, reverse engineering provides the exact geometry to manufacture local replacements.',
    },
    {
      title: 'IMPORTED COMPONENT LOCALIZATION',
      icon: '🌐✈️',
      summary: 'High import costs and long supply-chain lead times.',
      explanation:
        'Imported industrial machinery parts often carry extreme costs and months of import lead time. Local reverse engineering enables cost-effective domestic production with identical metallurgical specs.',
    },
    {
      title: 'PRODUCT IMPROVEMENT',
      icon: '🚀📈',
      summary: 'Analyze competitor design to optimize strength or weight.',
      explanation:
        'By performing failure analysis or benchmark scanning on existing products, mechanical design engineers identify stress points and optimize geometry for longer fatigue life and higher performance.',
    },
  ];

  const industrialApps = [
    {
      title: 'AUTOMOTIVE INDUSTRY',
      subtitle: 'Replacement spare parts',
      icon: '🚗',
      detail:
        'Digitizing hard-to-find vintage engine components, custom gear assemblies, and localized transmission gears for assembly line uptime.',
    },
    {
      title: 'MANUFACTURING INDUSTRY',
      subtitle: 'Machine component reproduction',
      icon: '🏭',
      detail:
        'Scanning worn steel rollers, drive sprockets, and internal casting housings to minimize industrial plant shutdown time.',
    },
    {
      title: 'AEROSPACE INDUSTRY',
      subtitle: 'Legacy part recreation',
      icon: '✈️',
      detail:
        'Recreating high-precision turbine blades, fuel nozzles, and structural aircraft brackets adhering to AS9100 quality standards.',
    },
    {
      title: 'MEDICAL INDUSTRY',
      subtitle: 'Customized prosthetic design',
      icon: '🩺',
      detail:
        'CT/3D scanning patient anatomy to design bio-compatible titanium implants, customized knee joints, and ergonomic orthopedic braces.',
    },
  ];

  const measurementTools = [
    {
      name: 'Vernier Caliper',
      precision: '±0.02 mm',
      use: 'Outside diameter (OD), inside diameter (ID), step height, and depth measurements.',
      demo: 'Measuring Gear Hub Shaft outer diameter (Ø50.00 mm) across turned bearing seats.',
    },
    {
      name: 'Micrometer',
      precision: '±0.001 mm',
      use: 'High-precision shaft journal thickness and keyway width measurement.',
      demo: 'Verifying parallel keyway width (6.002 mm) to maintain H7/js6 press fit tolerance.',
    },
    {
      name: 'Height Gauge',
      precision: '±0.01 mm',
      use: 'Surface plate height reference, shoulder distances, and vertical axial locations.',
      demo: 'Checking shaft step heights relative to granite surface plate zero datum.',
    },
    {
      name: 'CMM Machine',
      precision: '±0.0005 mm',
      use: 'Coordinate Measuring Machine touching 3D surfaces for GD&T concentricity & runout.',
      demo: 'Touch-probe inspecting gear pitch circle runout and shaft axis concentricity.',
    },
    {
      name: '3D Scanner',
      precision: '±0.015 mm',
      use: 'Non-contact optical laser scanning generating dense point clouds of complex surfaces.',
      demo: 'Capturing 1,500,000 mesh points across gear involute tooth curves in seconds.',
    },
  ];

  const workflowSteps = [
    {
      num: '01',
      title: 'PRODUCT SELECTION',
      action: 'Identify physical sample',
      desc: 'Select existing gear hub shaft sample, clean surfaces, and establish reference datums for measurement.',
    },
    {
      num: '02',
      title: 'MEASUREMENT COLLECTION',
      action: 'Metrology & scanning',
      desc: 'Measure key dimensions using calipers, micrometers, CMM, or optical 3D scanners.',
    },
    {
      num: '03',
      title: 'CAD MODELING',
      action: '3D parametric solid model',
      desc: 'Reconstruct feature tree in SOLIDWORKS, Creo, CATIA, or NX CAD based on measured point cloud / dimensions.',
    },
    {
      num: '04',
      title: 'DRAFTING',
      action: '2D manufacturing drawing',
      desc: 'Generate engineering drawings with ISO/ASME dimensions, GD&T symbols, surface roughness, and material specs.',
    },
    {
      num: '05',
      title: 'VALIDATION',
      action: 'Dimension inspection',
      desc: 'Superimpose 3D CAD model against original physical component measurement points to confirm zero discrepancy.',
    },
    {
      num: '06',
      title: 'GD&T APPLICATION',
      action: 'Geometric tolerancing',
      desc: 'Apply GD&T symbols (runout, concentricity, perpendicularity) to the engineering drawing per ASME Y14.5 standard.',
    },
    {
      num: '07',
      title: 'MANUFACTURING SUPPORT',
      action: 'Production handover',
      desc: 'Release final drawing package to CNC machining, inspection, and quality teams for production of the reverse-engineered component.',
    },
  ];

  const benefits = [
    {
      icon: '💰',
      title: 'Cost Saving',
      tag: 'BENEFIT 01',
      tagColor: 'text-emerald-400',
      tagBg: 'bg-emerald-400/10 border-emerald-400/30',
      summary: 'No need to redesign the component from scratch.',
      detail:
        'Reverse engineering eliminates expensive design phases — prototype tooling, design iteration cycles, and FEA simulation costs are drastically reduced because accurate geometry is captured directly from the existing physical part.',
    },
    {
      icon: '⚡',
      title: 'Faster Development',
      tag: 'BENEFIT 02',
      tagColor: 'text-sky-400',
      tagBg: 'bg-sky-400/10 border-sky-400/30',
      summary: 'Reduces product development time significantly.',
      detail:
        'Converting a physical part directly to a CAD model via scanning compresses the development timeline from weeks to days. CNC programs can be generated almost immediately from the captured point cloud data.',
    },
    {
      icon: '🚀',
      title: 'Product Enhancement',
      tag: 'BENEFIT 03',
      tagColor: 'text-violet-400',
      tagBg: 'bg-violet-400/10 border-violet-400/30',
      summary: 'Allows modifications and improvements to existing designs.',
      detail:
        'Once the baseline CAD model is recreated, engineers can apply FEA stress analysis, optimize wall thickness, upgrade material grades, or redesign for additive manufacturing — all building on verified geometry.',
    },
    {
      icon: '📁',
      title: 'Documentation Recovery',
      tag: 'BENEFIT 04',
      tagColor: 'text-amber-400',
      tagBg: 'bg-amber-400/10 border-amber-400/30',
      summary: 'Restores missing engineering data and archives.',
      detail:
        'For legacy equipment where original drawings, CAD files, and specifications no longer exist, reverse engineering reconstructs the complete documentation package — reinstating a full engineering data traceability chain.',
    },
  ];

  const tool = measurementTools.find((t) => t.name === selectedTool)!;
  const step = workflowSteps[activeWorkflowStep];
  const why = whyRequiredCards[selectedWhy];
  const benefit = benefits[selectedBenefit];

  return (
    <div className="re-view space-y-16 sm:space-y-20">
      {/* Header Banner */}
      <Reveal>
        <ProjectHeroBanner
          num="01"
          chapter="TEXTBOOK CHAPTER 02 • PROJECT 01"
          title="REVERSE ENGINEERING"
          tagline="Recovering Engineering Data from an Existing Product"
          size="lg"
        >
          <strong className="text-text-primary font-bold">Textbook Definition:</strong> Reverse Engineering is the process of extracting design information from an existing physical product and recreating its design data. Mechanical engineers study an existing component and develop CAD models, 2D drawings, and manufacturing data instead of designing from scratch.
        </ProjectHeroBanner>
      </Reveal>

      {/* Visual overview: physical part → measurement → CAD → drawing */}
      <Reveal>
        <ReversePipelineIllustration />
      </Reveal>

      {/* WHY REVERSE ENGINEERING IS REQUIRED */}
      <section className="space-y-7">
        <SectionHeader
          eyebrow="INDUSTRIAL NECESSITY"
          title="Why Reverse Engineering Is Required"
          subtitle="Select a condition below to view the textbook engineering justification."
          icon={HelpCircle}
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <div className="space-y-3">
            {whyRequiredCards.map((card, idx) => {
              const isSelected = selectedWhy === idx;
              return (
                <Reveal key={card.title} delay={idx * 0.05}>
                  <button
                    onClick={() => setSelectedWhy(idx)}
                    className={`re-card group flex w-full items-center gap-4 rounded-2xl border p-4 text-left sm:p-5 ${isSelected ? 're-card-active' : ''}`}
                  >
                    <IconTile>{card.icon}</IconTile>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[clamp(0.9rem,1.08vw,1.012rem)] font-extrabold tracking-wide text-slate-900">{card.title}</span>
                      <span className="mt-1 block text-[clamp(0.882rem,0.99vw,0.956rem)] leading-snug text-slate-600">{card.summary}</span>
                    </span>
                    <ChevronRight className={`h-5 w-5 shrink-0 transition-transform ${isSelected ? 'translate-x-0.5 text-[var(--color-accent)]' : 'text-slate-300 group-hover:text-slate-400'}`} />
                  </button>
                </Reveal>
              );
            })}
          </div>

          {/* Selected Explanation Detail Card */}
          <div className="lg:sticky lg:top-28 lg:self-start">
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedWhy}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28 }}
                className="re-detail relative overflow-hidden rounded-3xl p-7 sm:p-9"
              >
                <span className="re-detail-num">{String(selectedWhy + 1).padStart(2, '0')}</span>
                <div className="relative space-y-5">
                  <div className="flex items-center gap-4">
                    <IconTile size="lg">{why.icon}</IconTile>
                    <div>
                      <div className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-[var(--color-accent)]">Textbook Context</div>
                      <h3 className="text-[clamp(1.215rem,1.98vw,1.575rem)] font-black leading-tight text-slate-900">{why.title}</h3>
                    </div>
                  </div>
                  <p className="text-[clamp(0.956rem,1.215vw,1.125rem)] leading-[1.8] text-slate-700">{why.explanation}</p>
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

      {/* INDUSTRIAL APPLICATIONS */}
      <section className="space-y-7">
        <SectionHeader eyebrow="SECTOR EXAMPLES" title="Industrial Applications" icon={Factory} />

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {industrialApps.map((app, idx) => {
            const isSelected = selectedApp === idx;
            return (
              <Reveal key={app.title} delay={idx * 0.06}>
                <button
                  onClick={() => setSelectedApp(idx)}
                  className={`re-card relative h-full w-full overflow-hidden rounded-3xl border p-6 text-left sm:p-7 ${isSelected ? 're-card-active' : ''}`}
                >
                  <span className="re-card-watermark">{String(idx + 1).padStart(2, '0')}</span>
                  <div className="relative">
                    <div className="mb-4 flex items-center justify-between">
                      <IconTile size="lg">{app.icon}</IconTile>
                      <span className="re-chip">SECTOR 0{idx + 1}</span>
                    </div>
                    <h4 className="text-[clamp(1.125rem,1.71vw,1.35rem)] font-black text-slate-900">{app.title}</h4>
                    <p className="mt-1 text-[clamp(0.956rem,1.17vw,1.069rem)] font-bold text-[var(--color-accent)]">{app.subtitle}</p>
                    <p className="mt-3 text-[clamp(0.956rem,1.17vw,1.069rem)] leading-[1.75] text-slate-600">{app.detail}</p>
                  </div>
                </button>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* REVERSE ENGINEERING PROCESS WORKFLOW */}
      <section className="space-y-7">
        <SectionHeader eyebrow="STEP-BY-STEP METHODOLOGY" title="Reverse Engineering Process" icon={Workflow} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          {/* Workflow Stepper (vertical timeline) */}
          <Reveal>
            <ol className="relative space-y-2.5">
              <span aria-hidden className="absolute bottom-6 left-[27px] top-6 w-[2px] bg-gradient-to-b from-[var(--color-accent)] via-[color-mix(in_srgb,var(--color-accent)_35%,transparent)] to-transparent" />
              {workflowSteps.map((s, idx) => {
                const isActive = activeWorkflowStep === idx;
                const done = idx < activeWorkflowStep;
                return (
                  <li key={s.num}>
                    <button
                      onClick={() => setActiveWorkflowStep(idx)}
                      className={`re-step relative flex w-full items-center gap-4 rounded-2xl border p-3 pr-4 text-left ${isActive ? 're-step-active' : ''}`}
                    >
                      <span
                        className={`relative z-[1] flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full font-tech text-[13.5px] font-black ${
                          isActive ? 'bg-[var(--color-accent)] text-white shadow-[0_0_0_5px_color-mix(in_srgb,var(--color-accent)_20%,transparent)]' : done ? 'bg-[color-mix(in_srgb,var(--color-accent)_18%,white)] text-[var(--color-accent)]' : 'bg-white text-slate-500 ring-1 ring-slate-200'
                        }`}
                      >
                        {done ? <Check className="h-4 w-4" strokeWidth={3} /> : s.num}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[clamp(0.9rem,1.08vw,1.012rem)] font-extrabold text-slate-900">{s.title}</span>
                        <span className="block text-[clamp(0.855rem,0.945vw,0.927rem)] text-slate-500">{s.action}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </Reveal>

          {/* Active Stage Interactive View */}
          <div className="lg:sticky lg:top-28 lg:self-start">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeWorkflowStep}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28 }}
                className="re-detail relative space-y-6 overflow-hidden rounded-3xl p-6 sm:p-8"
              >
                <span className="re-detail-num">{step.num}</span>
                <div className="relative space-y-3 border-b border-slate-200 pb-5">
                  <div className="flex items-center gap-3">
                    <span className="re-chip">STEP {step.num} DETAILS</span>
                    <span className="text-[12.5px] font-semibold text-slate-400">{activeWorkflowStep + 1} of {workflowSteps.length}</span>
                  </div>
                  <h3 className="text-[clamp(1.215rem,1.98vw,1.575rem)] font-black leading-tight text-slate-900">
                    {step.title} <span className="text-[var(--color-accent)]">— {step.action}</span>
                  </h3>
                  <p className="text-[clamp(0.956rem,1.215vw,1.125rem)] leading-[1.75] text-slate-700">{step.desc}</p>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-[var(--color-accent)] transition-all duration-500" style={{ width: `${((activeWorkflowStep + 1) / workflowSteps.length) * 100}%` }} />
                  </div>
                </div>

                {/* Interactive Environment depending on active stage */}
                <div className="relative">
                  {activeWorkflowStep === 0 && (
                    <div className="space-y-4">
                      <Note>
                        <strong className="text-[var(--color-accent)] font-bold">Product Selection Stage:</strong> Gear Hub Shaft identified from industrial lathe gearbox. Physical part cleaned, inspected for fracture wear, and mounted on inspection V-blocks.
                      </Note>
                      <p className="flex items-center gap-2 text-[clamp(0.882rem,0.99vw,0.956rem)] font-medium text-slate-500">
                        <Box className="h-5 w-5 text-[var(--color-accent)]" />
                        Interactive 3D Preview: Rotate the component to inspect physical features.
                      </p>
                    </div>
                  )}

                  {activeWorkflowStep === 1 && (
                    <div className="space-y-4">
                      <h4 className="re-subhead">Select Metrology Tool:</h4>
                      <div className="flex flex-wrap gap-2">
                        {measurementTools.map((t) => (
                          <button
                            key={t.name}
                            onClick={() => setSelectedTool(t.name)}
                            className={`rounded-[12px] border px-4 py-2.5 text-[clamp(0.882rem,0.99vw,0.956rem)] font-bold transition ${
                              selectedTool === t.name
                                ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-white shadow-md'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-[color-mix(in_srgb,var(--color-accent)_50%,transparent)]'
                            }`}
                          >
                            {t.name}
                          </button>
                        ))}
                      </div>
                      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="text-[clamp(1.012rem,1.35vw,1.17rem)] font-extrabold text-slate-900">{tool.name} Metrology Demo</h4>
                          <span className="re-chip">Accuracy: {tool.precision}</span>
                        </div>
                        <p className="text-[clamp(0.956rem,1.17vw,1.069rem)] leading-relaxed text-slate-600">{tool.use}</p>
                        <div className="rounded-xl border border-[color-mix(in_srgb,var(--color-accent)_25%,transparent)] bg-[#0b1a33] p-4 font-mono text-[clamp(0.855rem,0.99vw,0.945rem)] leading-relaxed text-sky-200">
                          ▶ Demonstration: {tool.demo}
                        </div>
                      </div>
                    </div>
                  )}

                  {activeWorkflowStep === 2 && (
                    <div className="space-y-4">
                      <h4 className="re-subhead">Parametric CAD Software Reconstruction</h4>
                      <p className="text-[clamp(0.956rem,1.17vw,1.069rem)] leading-relaxed text-slate-600">
                        Reconstructing feature timeline using 3D CAD modeling software mentioned in textbook:
                      </p>
                      <div className="grid grid-cols-2 gap-3">
                        {['SOLIDWORKS', 'Creo Parametric', 'CATIA V5/V6', 'Siemens NX CAD'].map((cad) => (
                          <div key={cad} className="re-mini flex items-center gap-3 p-4 text-[clamp(0.9rem,1.08vw,1.012rem)] font-extrabold text-slate-800">
                            <Cpu className="h-5 w-5 shrink-0 text-[var(--color-accent)]" />
                            {cad}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeWorkflowStep === 3 && (
                    <div className="space-y-4">
                      <h4 className="re-subhead">Transition: 3D CAD Model → 2D Manufacturing Drawing</h4>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {['📐 Dimensions (ISO 2768-m)', '🎯 Tolerances (H7/js6 Fit)', '⌖ GD&T Runout (0.02 A)', '⚙️ Material (AISI 1045)'].map((d) => (
                          <div key={d} className="re-mini p-4 font-mono text-[clamp(0.882rem,1.035vw,0.956rem)] font-semibold text-slate-800">{d}</div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeWorkflowStep === 4 && (
                    <div className="space-y-4">
                      <h4 className="re-subhead">Validation: Physical Part vs CAD Model Comparison</h4>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {[
                          { dim: 'Gear Hub Pitch Dia', measured: '90.01 mm', spec: '90.00 mm', delta: '+0.01 mm', pass: true },
                          { dim: 'Shaft Journal OD', measured: '50.00 mm', spec: '50.00 mm', delta: '0.00 mm', pass: true },
                          { dim: 'Keyway Width', measured: '6.002 mm', spec: '6.000 mm', delta: '+0.002 mm', pass: true },
                          { dim: 'Total Shaft Length', measured: '119.98 mm', spec: '120.00 mm', delta: '-0.02 mm', pass: true },
                        ].map((row) => (
                          <div key={row.dim} className="re-mini space-y-2 p-4">
                            <div className="flex items-start justify-between gap-2">
                              <div className="text-[clamp(0.9rem,1.08vw,1.012rem)] font-extrabold text-slate-900">{row.dim}</div>
                              <div className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11.5px] font-black ${row.pass ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                                {row.pass ? '✅ PASS' : '❌ FAIL'}
                              </div>
                            </div>
                            <div className="font-mono text-[clamp(0.828rem,0.945vw,0.9rem)] text-slate-600">Measured: {row.measured} | CAD: {row.spec}</div>
                            <div className="font-mono text-[clamp(0.828rem,0.945vw,0.9rem)] font-bold text-slate-500">Δ {row.delta}</div>
                          </div>
                        ))}
                      </div>
                      <Caption>All dimensions within ISO 2768-m tolerance band. CAD model validated against physical sample.</Caption>
                    </div>
                  )}

                  {activeWorkflowStep === 5 && (
                    <div className="space-y-4">
                      <h4 className="re-subhead">GD&amp;T Application — Geometric Tolerancing on Drawing</h4>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {[
                          { symbol: '⌖', name: 'Concentricity', value: 'Ø0.02 mm', datum: 'Datum A', desc: 'Gear bore axis aligned to shaft axis' },
                          { symbol: '↗', name: 'Runout (Circular)', value: '0.025 mm', datum: 'Datum A-B', desc: 'Gear face total runout at pitch circle' },
                          { symbol: '⊥', name: 'Perpendicularity', value: '0.03 mm', datum: 'Datum B', desc: 'Gear face perpendicular to shaft axis' },
                          { symbol: '∥', name: 'Parallelism', value: '0.02 mm', datum: 'Datum A', desc: 'Keyway walls parallel to shaft axis' },
                        ].map((gdt) => (
                          <div key={gdt.name} className="re-mini space-y-2 p-4">
                            <div className="flex items-center gap-3">
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-slate-800 bg-white text-xl font-bold text-slate-900">{gdt.symbol}</span>
                              <span className="text-[clamp(0.9rem,1.08vw,1.012rem)] font-extrabold text-slate-900">{gdt.name}</span>
                              <span className="re-chip ml-auto">{gdt.value}</span>
                            </div>
                            <div className="text-[clamp(0.9rem,1.035vw,0.956rem)] leading-snug text-slate-600">{gdt.desc}</div>
                            <div className="font-mono text-[clamp(0.828rem,0.945vw,0.9rem)] font-semibold text-slate-500">Datum Ref: {gdt.datum}</div>
                          </div>
                        ))}
                      </div>
                      <Caption>GD&amp;T applied per ASME Y14.5-2018 standard on the Gear Hub Shaft manufacturing drawing.</Caption>
                    </div>
                  )}

                  {activeWorkflowStep === 6 && (
                    <div className="space-y-4">
                      <h4 className="re-subhead">Manufacturing Support — Production Handover Package</h4>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        {[
                          { dept: 'CNC Machining', icon: '🔧', items: ['CNC Turning (Shaft OD)', 'Gear Hobbing (Z=24, m=2)', 'Keyway Milling (6×6 DIN 6885)'] },
                          { dept: 'Quality Inspection', icon: '🔬', items: ['CMM Inspection Report', 'Surface Roughness (Ra 1.6)', 'Hardness Test (HRC 28-32)'] },
                          { dept: 'Documentation', icon: '📋', items: ['2D Drawing Release', 'BOM Entry (Part No. GHS-001)', 'Revision Control (Rev A)'] },
                        ].map((pkg) => (
                          <div key={pkg.dept} className="re-mini space-y-3 p-4">
                            <div className="flex items-center gap-2.5">
                              <span className="text-2xl">{pkg.icon}</span>
                              <span className="text-[clamp(0.9rem,1.08vw,1.012rem)] font-extrabold text-slate-900">{pkg.dept}</span>
                            </div>
                            <ul className="space-y-2">
                              {pkg.items.map((item) => (
                                <li key={item} className="flex items-start gap-2 text-[clamp(0.882rem,0.99vw,0.956rem)] leading-snug text-slate-600">
                                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-accent)]" />
                                  {item}
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                      <Caption>Final drawing package released to production. Reverse engineering cycle complete — component ready for manufacturing.</Caption>
                    </div>
                  )}
                </div>

                <div className="relative flex items-center justify-between border-t border-slate-200 pt-5">
                  <button
                    onClick={() => setActiveWorkflowStep((i) => Math.max(0, i - 1))}
                    disabled={activeWorkflowStep === 0}
                    className="inline-flex items-center gap-1.5 rounded-[12px] border border-slate-200 bg-white px-4 py-2 text-[13.5px] font-bold text-slate-700 transition hover:border-slate-300 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" /> Previous
                  </button>
                  <button
                    onClick={() => setActiveWorkflowStep((i) => Math.min(workflowSteps.length - 1, i + 1))}
                    disabled={activeWorkflowStep === workflowSteps.length - 1}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-accent)] px-4 py-2 text-[13.5px] font-bold text-white shadow-md transition hover:brightness-110 disabled:opacity-40"
                  >
                    Next step <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* BENEFITS OF REVERSE ENGINEERING */}
      <section className="space-y-7">
        <SectionHeader
          eyebrow="TEXTBOOK — CHAPTER 2"
          title="Benefits of Reverse Engineering"
          subtitle="Select a benefit card to expand the industrial context."
          icon={Award}
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {benefits.map((b, idx) => {
            const isActive = selectedBenefit === idx;
            return (
              <Reveal key={b.title} delay={idx * 0.06}>
                <button
                  onClick={() => setSelectedBenefit(idx)}
                  className={`re-card flex h-full w-full flex-col gap-4 rounded-3xl border p-6 text-left ${isActive ? 're-card-active' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <IconTile size="lg">{b.icon}</IconTile>
                    <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[12px] font-bold ${b.tagColor.replace('-400', '-600')} ${b.tagBg}`}>{b.tag}</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="text-[clamp(1.08rem,1.44vw,1.238rem)] font-black text-slate-900">{b.title}</h4>
                    <p className="mt-2 text-[clamp(0.956rem,1.125vw,1.035rem)] leading-relaxed text-slate-600">{b.summary}</p>
                  </div>
                  <span className={`text-[12.5px] font-bold ${isActive ? 'text-[var(--color-accent)]' : 'text-slate-400'}`}>
                    {isActive ? '▼ EXPANDED' : 'Click to expand →'}
                  </span>
                </button>
              </Reveal>
            );
          })}
        </div>

        {/* Expanded Benefit Detail */}
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedBenefit}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28 }}
            className="re-detail flex flex-col gap-5 rounded-3xl p-6 sm:flex-row sm:items-start sm:p-8"
          >
            <IconTile size="xl">{benefit.icon}</IconTile>
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="text-[clamp(1.215rem,1.98vw,1.575rem)] font-black text-slate-900">{benefit.title}</h3>
                <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[12px] font-bold ${benefit.tagColor.replace('-400', '-600')} ${benefit.tagBg}`}>{benefit.tag}</span>
              </div>
              <p className="text-[clamp(0.956rem,1.215vw,1.125rem)] leading-[1.8] text-slate-700">{benefit.detail}</p>
            </div>
          </motion.div>
        </AnimatePresence>
      </section>

      {/* REVERSE ENGINEERING PRACTICAL PROJECT */}
      <Reveal>
        <section className="re-project relative space-y-7 overflow-hidden rounded-[28px] p-6 sm:p-9">
          <div className="relative flex flex-col items-start justify-between gap-5 border-b border-slate-200 pb-6 lg:flex-row lg:items-end">
            <div>
              <span className="re-eyebrow"><Ruler className="h-4 w-4" /> PRACTICAL BOOK CASE STUDY</span>
              <h2 className="mt-3 font-tech text-[clamp(1.665rem,3.06vw,2.25rem)] font-black leading-tight tracking-tight text-slate-900">
                GEAR HUB SHAFT PROJECT
              </h2>
              <p className="mt-2 text-[clamp(0.956rem,1.215vw,1.125rem)] text-slate-600">
                <strong className="font-bold text-slate-800">Objective:</strong> Develop manufacturing drawings from an existing sample component.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* View Mode Toggle: Video (Default) vs 3D CAD */}
              <div className="flex items-center rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
                {(['video', '3d'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setProjectDisplayMode(m)}
                    className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13.5px] font-bold transition-all ${
                      projectDisplayMode === m ? 'bg-[var(--color-accent)] text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <span>{m === 'video' ? '🎬' : '🧊'}</span>
                    <span>{m === 'video' ? 'Video Simulation' : '3D CAD Model'}</span>
                  </button>
                ))}
              </div>

              {projectDisplayMode === '3d' && (
                <>
                  <ToggleBtn active={isExploded} onClick={() => setIsExploded(!isExploded)}>{isExploded ? 'ASSEMBLE PART' : 'EXPLODE GEAR'}</ToggleBtn>
                  <ToggleBtn active={showDimensions} onClick={toggleDimensions}>{showDimensions ? 'HIDE DIMENSIONS' : 'SHOW DIMENSIONS'}</ToggleBtn>
                  <ToggleBtn active={isDrawingMode} onClick={() => setIsDrawingMode(!isDrawingMode)}>{isDrawingMode ? '3D SHADED VIEW' : '2D DRAWING WIREFRAME'}</ToggleBtn>
                </>
              )}
            </div>
          </div>

          {/* Video / 3D Viewport & Drawing Workspace */}
          <div className="relative grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="h-[300px] overflow-hidden rounded-2xl border border-slate-200 shadow-lg sm:h-[460px] lg:col-span-8">
              {projectDisplayMode === 'video' ? (
                <GearHubShaftVideoPlayer className="w-full h-full" onSwitchTo3d={() => setProjectDisplayMode('3d')} show3dToggle={true} />
              ) : (
                <MechanicalViewer>
                  <GearHubShaft3D exploded={isExploded} showDimensions={showDimensions} showDrawing={isDrawingMode} />
                </MechanicalViewer>
              )}
            </div>

            {/* Project Details Panel */}
            <div className="space-y-5 lg:col-span-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="mb-4 flex items-center gap-2 text-[clamp(0.99rem,1.26vw,1.125rem)] font-black uppercase tracking-wide text-slate-900">
                  <ClipboardList className="h-5 w-5 text-[var(--color-accent)]" /> Book Project Activities
                </h3>
                <ol className="space-y-3">
                  {[
                    'Measurement Collection (Micrometer & Caliper)',
                    'CAD Modeling (SOLIDWORKS / Creo)',
                    'Draft Creation (Orthographic Projections)',
                    'GD&T Application (Concentricity & Runout)',
                    'Manufacturing Support (CNC Turning & Hobbing)',
                  ].map((a, i) => (
                    <li key={a} className="flex items-start gap-3 text-[clamp(0.9rem,1.035vw,0.956rem)] leading-snug text-slate-700">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--color-accent)_14%,white)] text-[12px] font-black text-[var(--color-accent)]">{i + 1}</span>
                      {a}
                    </li>
                  ))}
                </ol>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="bg-[#0b1a33] px-5 py-3 font-mono text-[11.5px] font-bold uppercase tracking-wider text-sky-200">Component Specification Sheet</div>
                <dl className="divide-y divide-slate-100">
                  {[
                    ['Material:', 'Steel AISI 1045 (Medium Carbon)'],
                    ['Gear Module:', 'm = 2.0 mm'],
                    ['Number of Teeth:', 'Z = 24'],
                    ['Shaft Journal:', 'Ø50.00 mm (h6 tolerance)'],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-3 px-5 py-3 text-[clamp(0.882rem,0.99vw,0.956rem)]">
                      <dt className="font-semibold text-slate-500">{k}</dt>
                      <dd className="text-right font-bold text-slate-900">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        </section>
      </Reveal>
    </div>
  );
}
