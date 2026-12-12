import { useState, useRef, Fragment } from 'react';
import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity, ArrowRight, BookOpen, ChartColumn, ChevronLeft, ChevronRight, CircleCheck, ClipboardCheck, ClipboardList, Clapperboard,
  Box, Factory, Globe, Handshake, Layers, Lightbulb, LogIn, LogOut, Microscope, PenTool, Printer, Rocket, Shield, Target,
  TrendingUp, Workflow, Wrench, Zap,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import ProjectHeroBanner from './ProjectHeroBanner';
import { Reveal, SectionHeader, ToggleBtn } from './ProjectLayoutKit';
import { IdeaToProductStrip, LoadVehicleGaDrawing, NpdStageIllustration } from './NpdIllustrations';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import MechanicalViewer from '../MechanicalViewer/MechanicalViewer';
import NpdTransformationVideoPlayer from './NpdTransformationVideoPlayer';

// 3D Product Transformation Mesh (Idea -> Concept -> CAD -> Analysis -> Prototype -> Production)
function NpdTransformation3D({ npdStage }: { npdStage: number }) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.4;
      meshRef.current.rotation.x += delta * 0.1;
    }
  });

  // Render different visual modes depending on active NPD stage
  const renderMaterial = () => {
    switch (npdStage) {
      case 0: // IDEA: Wireframe cloud
        return <meshStandardMaterial color="#38BDF8" wireframe wireframeLinewidth={2} />;
      case 1: // FEASIBILITY: Concept translucent mesh
        return <meshStandardMaterial color="#F59E0B" transparent opacity={0.4} />;
      case 2: // DESIGN: Solid CAD parametric mesh
        return <meshStandardMaterial color="#16B8A6" metalness={0.7} roughness={0.2} />;
      case 3: // ANALYSIS: FEA Stress Heatmap colors
        return <meshStandardMaterial color="#EF4444" roughness={0.5} />;
      case 4: // PROTOTYPE: 3D printed layer texture
        return <meshStandardMaterial color="#A855F7" roughness={0.9} wireframe />;
      case 5: // PRODUCTION: Polished anodized chrome assembly
      default:
        return <meshStandardMaterial color="#0EA5E9" metalness={0.95} roughness={0.05} />;
    }
  };

  const stageLabels = [
    '💡 STAGE 01: IDEA (CONCEPTUAL POINT CLOUD)',
    '🔬 STAGE 02: FEASIBILITY (LAYOUT ENVELOPE)',
    '📐 STAGE 03: DESIGN (3D SOLID CAD MODEL)',
    '📈 STAGE 04: ANALYSIS (FEA STRESS VALIDATION)',
    '🖨️ STAGE 05: PROTOTYPE (ADDITIVE FABRICATION)',
    '🚀 STAGE 06: PRODUCTION (MASS MANUFACTURING)',
  ];

  return (
    <group position={[0, 0, 0]}>
      {/* Central Mechanical Turbine Impeller housing representing the product */}
      <mesh ref={meshRef}>
        <torusKnotGeometry args={[3, 0.9, 128, 32]} />
        {renderMaterial()}
      </mesh>

      <Html position={[0, 5, 0]} center>
        <div className="bg-surface-elevated/90 border border-accent text-accent px-3 py-1 rounded text-xs font-mono font-bold shadow-xl whitespace-nowrap">
          {stageLabels[npdStage]}
        </div>
      </Html>
    </group>
  );
}

/* Engineering terms that get a highlight wherever they appear in the chapter text. */
const TERMS = [
  'IATF 16949', 'AIS-138', 'SLA/SLS', 'GD&T', 'PPAP', 'BLDC', 'CAD', 'FEA', 'CNC', 'ROI', 'BOM', 'MIG', 'RHS', 'FoS',
  '750 kg', 'Electric Load Vehicle',
];
const TERM_RE = new RegExp(`(?<![A-Za-z])(${TERMS.map((t) => t.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')).join('|')})(?![A-Za-z])`, 'g');

function Hl({ children }: { children: string }) {
  const parts = children.split(TERM_RE);
  return (
    <>
      {parts.map((part, i) => (i % 2 === 1 ? <b key={i} className="npd-term">{part}</b> : <Fragment key={i}>{part}</Fragment>))}
    </>
  );
}

const STAGE_ICONS: LucideIcon[] = [Lightbulb, ClipboardCheck, PenTool, Activity, Printer, Factory];

const STAGE_INPUTS = [
  'Market feedback & pain points',
  'Conceptual hand sketches',
  'Parametric CAD feature tree',
  'FEA mesh & load vectors',
  '3D STEP file for additive build',
  'Validated prototype test data',
];
const STAGE_OUTPUTS = [
  'Project charter & target specs',
  'Feasibility report & budget',
  '3D CAD solid & 2D drawings',
  'FEA stress heatmap (FoS >= 2.5)',
  'Physical bench test sample',
  'Mass production commercial unit',
];

function SubHead({ children }: { children: ReactNode }) {
  return <h4 className="re-subhead">{children}</h4>;
}

/** icon + title + explanation card used throughout the stage details */
function InfoCard({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <div className="re-card flex h-full gap-4 rounded-2xl border p-5">
      <span className="npd-icon"><Icon className="h-6 w-6" strokeWidth={2.1} /></span>
      <div className="min-w-0 space-y-1.5">
        <div className="npd-h4">{title}</div>
        <p className="npd-support">{children}</p>
      </div>
    </div>
  );
}

export default function NpdView() {
  const [activeNpdStage, setActiveNpdStage] = useState(2);
  const [selectedBenefit, setSelectedBenefit] = useState(0);
  const [displayMode, setDisplayMode] = useState<'video' | '3d'>('video');

  const npdTimeline = [
    { num: '01', title: 'IDEA GENERATION', action: 'Market Need & Brainstorming', desc: 'Identify market gap for lightweight, high-efficiency mechanical drive units.' },
    { num: '02', title: 'FEASIBILITY STUDY', action: 'Technical & Commercial Audit', desc: 'Evaluate manufacturing costs, material availability, and preliminary ROI calculations.' },
    { num: '03', title: 'DESIGN PHASE', action: '3D CAD & Drafting', desc: 'Create 3D assembly models, detailed part drawings, and GD&T specifications in CAD.' },
    { num: '04', title: 'ANALYSIS PHASE', action: 'FEA & Simulation', desc: 'Perform FEA stress analysis, thermal checks, and flow simulations before building physical tooling.' },
    { num: '05', title: 'PROTOTYPE DEVELOPMENT', action: 'Rapid Prototyping', desc: 'Fabricate physical prototype via SLA/SLS 3D printing and CNC machining for functional bench testing.' },
    { num: '06', title: 'PRODUCTION LAUNCH', action: 'Tooling & Mass Production', desc: 'Cut production molds, calibrate CNC turning lines, and launch commercial sales.' },
  ];

  const npdBenefits: { title: string; icon: LucideIcon; tag: string; desc: string; detail: string }[] = [
    {
      title: 'Business Growth',
      icon: TrendingUp,
      tag: 'BENEFIT 01',
      desc: 'Expands product catalog and opens brand-new industrial revenue streams.',
      detail: 'Bringing a new product to market opens entirely new customer segments and distribution channels. The Electric Load Vehicle, for example, taps into the rapidly growing electric logistics sector — diversifying revenue beyond existing product lines.',
    },
    {
      title: 'Innovation',
      icon: Lightbulb,
      tag: 'BENEFIT 02',
      desc: 'Pushes engineering capabilities with state-of-the-art materials and geometry.',
      detail: 'NPD forces engineers to explore new materials, manufacturing methods, and design topologies. The structured 6-stage process (Idea → Production) ensures that each innovation is rigorously validated before commercialization.',
    },
    {
      title: 'Customer Satisfaction',
      icon: Handshake,
      tag: 'BENEFIT 03',
      desc: 'Solves client pain points with higher efficiency and tailored features.',
      detail: 'Products developed through NPD are grounded in real user needs identified at the Idea Generation stage. Iterative prototyping and testing ensures the final product genuinely solves the customer problem better than existing alternatives.',
    },
    {
      title: 'Market Expansion',
      icon: Globe,
      tag: 'BENEFIT 04',
      desc: 'Enables entry into fast-growing high-precision industrial sectors.',
      detail: 'A validated new product with a complete engineering documentation package (CAD, drawings, BOM, test reports) can be launched into new geographic markets or industrial verticals — significantly expanding the company\'s addressable market.',
    },
  ];

  const stage = npdTimeline[activeNpdStage];
  const StageIcon = STAGE_ICONS[activeNpdStage];
  const benefit = npdBenefits[selectedBenefit];
  const BenefitIcon = benefit.icon;

  return (
    <div className="re-view npd-view space-y-16 sm:space-y-20">
      {/* Header Banner */}
      <Reveal>
        <ProjectHeroBanner
          num="04"
          chapter="TEXTBOOK CHAPTER 05 • PROJECT 04"
          title="NEW PRODUCT DEVELOPMENT (NPD)"
          tagline="From Idea to Commercial Product"
          size="lg"
        >
          <strong className="text-text-primary font-bold">Textbook Definition:</strong> New Product Development is the process of transforming an <span className="rf-hl">idea</span> into a <span className="rf-hl">commercial product</span>.
        </ProjectHeroBanner>
      </Reveal>

      {/* Visual: the book's product travelling from idea to commercial product */}
      <Reveal>
        <IdeaToProductStrip />
      </Reveal>

      {/* NPD STAGES TIMELINE */}
      <section className="space-y-7">
        <SectionHeader
          eyebrow="6-STAGE PRODUCT DEVELOPMENT TIMELINE"
          title="NPD Stages & Timeline"
          subtitle="Select a stage to open its engineering activities."
          icon={Workflow}
        />

        {/* stepper with connecting line (wraps to 3 columns on small screens, so nothing scrolls sideways) */}
        <Reveal>
          <ol className="relative grid grid-cols-3 gap-x-2 gap-y-6 md:grid-cols-6">
            <span aria-hidden className="absolute left-[8.33%] right-[8.33%] top-[28px] hidden h-[3px] rounded-full bg-slate-200 md:block" />
            <span
              aria-hidden
              className="absolute left-[8.33%] top-[28px] hidden h-[3px] rounded-full bg-[var(--color-accent)] transition-all duration-500 md:block"
              style={{ width: `${(activeNpdStage / (npdTimeline.length - 1)) * 83.33}%` }}
            />
            {npdTimeline.map((st, idx) => {
              const isActive = activeNpdStage === idx;
              const done = idx < activeNpdStage;
              const Icon = STAGE_ICONS[idx];
              return (
                <li key={st.num}>
                  <button
                    onClick={() => setActiveNpdStage(idx)}
                    aria-current={isActive ? 'step' : undefined}
                    className="group flex w-full flex-col items-center gap-2.5 px-1 text-center"
                  >
                    <span
                      className={`relative z-[1] flex h-14 w-14 items-center justify-center rounded-2xl transition-all duration-300 ${
                        isActive
                          ? 'scale-110 bg-[var(--color-accent)] text-white shadow-[0_0_0_6px_color-mix(in_srgb,var(--color-accent)_18%,transparent),0_12px_24px_-10px_var(--color-accent)]'
                          : done
                            ? 'bg-[color-mix(in_srgb,var(--color-accent)_16%,white)] text-[var(--color-accent)] ring-1 ring-[color-mix(in_srgb,var(--color-accent)_35%,transparent)]'
                            : 'bg-white text-slate-500 ring-1 ring-slate-200 group-hover:-translate-y-0.5 group-hover:ring-slate-300'
                      }`}
                    >
                      <Icon className="h-6 w-6" strokeWidth={2.1} />
                    </span>
                    <span className={`font-mono text-[11.5px] font-black ${isActive ? 'text-[var(--color-accent)]' : 'text-slate-400'}`}>{st.num}</span>
                    <span className={`text-[clamp(0.81rem,0.9vw,0.9rem)] font-extrabold leading-snug ${isActive ? 'text-[#0b2545]' : 'text-slate-600'}`}>{st.title}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </Reveal>

        {/* Stage Detail Panel */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeNpdStage}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28 }}
            className="re-detail relative space-y-7 overflow-hidden rounded-3xl p-5 sm:p-8"
          >
            <span className="re-detail-num">{stage.num}</span>

            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start">
              <span className="re-head-icon flex !h-16 !w-16"><StageIcon className="h-8 w-8" /></span>
              <div className="min-w-0 space-y-2">
                <div className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-[var(--color-accent)]">STAGE {stage.num} DETAILS</div>
                <h3 className="npd-h3">{stage.title}</h3>
                <span className="re-chip">{stage.action}</span>
                <p className="npd-body max-w-3xl pt-1"><Hl>{stage.desc}</Hl></p>
              </div>
            </div>

            <div className="relative grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-start">
              <div className="lg:sticky lg:top-28">
                <NpdStageIllustration stage={activeNpdStage} />
              </div>

              <div className="space-y-4">
                {/* Stage 01 – Idea Generation */}
                {activeNpdStage === 0 && (
                  <div className="grid grid-cols-1 gap-4">
                    {[
                      { label: 'Market Research', icon: ChartColumn, detail: 'Identify gaps in the load transport market — demand for 750 kg electric cargo vehicles in last-mile logistics.' },
                      { label: 'Brainstorming', icon: Lightbulb, detail: 'Cross-functional team session generating product concepts for the Electric Load Vehicle chassis and powertrain.' },
                      { label: 'Product Concept', icon: Target, detail: 'Define target specifications: 750 kg payload, electric drive, foldable hood, lightweight chassis structure.' },
                    ].map((item) => (
                      <InfoCard key={item.label} icon={item.icon} title={item.label}><Hl>{item.detail}</Hl></InfoCard>
                    ))}
                  </div>
                )}

                {/* Stage 02 – Feasibility Study */}
                {activeNpdStage === 1 && (
                  <div className="grid grid-cols-1 gap-4">
                    {[
                      { aspect: 'Technical Feasibility', status: 'GO', detail: 'Aluminum space frame chassis achievable with available CNC and welding processes. Motor/battery specs confirmed from supplier.' },
                      { aspect: 'Commercial Feasibility', status: 'GO', detail: 'Target selling price ₹4.8 L achievable at 200+ units/yr. Break-even at 120 units.' },
                      { aspect: 'Manufacturing Feasibility', status: 'GO', detail: 'Hood sheet metal pressing, chassis tube welding jig, and final assembly line all available in-house.' },
                      { aspect: 'Regulatory Feasibility', status: 'REVIEW', detail: 'AIS-138 electric vehicle homologation required. Timeline: 6 months from prototype sign-off.' },
                    ].map((item) => (
                      <div key={item.aspect} className="re-card flex items-start justify-between gap-4 rounded-2xl border p-5">
                        <div className="min-w-0 space-y-1.5">
                          <div className="npd-h4">{item.aspect}</div>
                          <p className="npd-support"><Hl>{item.detail}</Hl></p>
                        </div>
                        <span className={`npd-badge ${item.status === 'GO' ? 'npd-badge-go' : 'npd-badge-review'}`}>{item.status}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Stage 03 – Design Phase */}
                {activeNpdStage === 2 && (
                  <>
                    <SubHead>CAD Design Activities — Electric Load Vehicle</SubHead>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
                      {[
                        { task: 'Hood Design', icon: Shield, detail: 'Sheet metal hood panels with press-formed radii and hinged access' },
                        { task: 'Chassis Design', icon: Wrench, detail: '75×50×4 RHS steel space frame, MIG welded, jig-built' },
                        { task: 'Motor Mount', icon: Zap, detail: 'BLDC hub motor mounting bracket with vibration damping pads' },
                        { task: 'Body Assembly', icon: Layers, detail: 'Full 3D assembly with BOM, mates, and exploded view drawing' },
                      ].map((d) => (
                        <InfoCard key={d.task} icon={d.icon} title={d.task}><Hl>{d.detail}</Hl></InfoCard>
                      ))}
                    </div>
                  </>
                )}

                {/* Stage 04 – Analysis Phase */}
                {activeNpdStage === 3 && (
                  <>
                    <SubHead>Structural Analysis Results</SubHead>
                    <div className="grid grid-cols-1 gap-4">
                      {[
                        { test: 'Chassis Static Load (750 kg)', result: 'Max stress 187 MPa', target: 'FoS ≥ 2.5 (Yield 345 MPa)', pass: true },
                        { test: 'Hood Panel Torsion', result: 'Deflection 1.2 mm', target: '≤2 mm max', pass: true },
                        { test: 'Weld Joint FEA', result: 'Stress concentration 210 MPa', target: '≤250 MPa', pass: true },
                        { test: 'Modal Analysis (1st mode)', result: '28.4 Hz', target: '≥20 Hz (above road excitation)', pass: true },
                      ].map((row) => (
                        <div key={row.test} className="re-card space-y-3 rounded-2xl border p-5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="npd-h4"><Hl>{row.test}</Hl></div>
                            <span className={`npd-badge ${row.pass ? 'npd-badge-go' : 'npd-badge-review'}`}>
                              <CircleCheck className="h-4 w-4" /> {row.pass ? 'PASS' : 'FAIL'}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <div className="npd-metric">
                              <div className="font-mono text-[12.5px] font-bold uppercase tracking-wider text-slate-500">Result</div>
                              <div className="text-[clamp(0.945rem,1.17vw,1.08rem)] font-black text-[#0b2545]">{row.result}</div>
                            </div>
                            <div className="npd-metric">
                              <div className="font-mono text-[12.5px] font-bold uppercase tracking-wider text-slate-500">Target</div>
                              <div className="text-[clamp(0.945rem,1.17vw,1.08rem)] font-black text-[var(--color-accent)]"><Hl>{row.target}</Hl></div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* Stage 05 – Prototype Development */}
                {activeNpdStage === 4 && (
                  <>
                    <SubHead>Prototype Build — Electric Load Vehicle (Unit 01)</SubHead>
                    <div className="grid grid-cols-1 gap-4">
                      {[
                        { phase: 'Chassis Fabrication', icon: Wrench, detail: 'Tube cutting, jig alignment, MIG welding, grinding, and powder coat priming' },
                        { phase: 'Hood Forming', icon: Shield, detail: 'Sheet metal press forming, hemming, and spot welding of hood skin panels' },
                        { phase: 'Assembly & Wiring', icon: Zap, detail: 'Motor, battery pack, controller, and instrument panel wiring loom installation' },
                      ].map((item) => (
                        <InfoCard key={item.phase} icon={item.icon} title={item.phase}><Hl>{item.detail}</Hl></InfoCard>
                      ))}
                    </div>
                  </>
                )}

                {/* Stage 06 – Production Launch */}
                {activeNpdStage === 5 && (
                  <>
                    <SubHead>Production Launch — Manufacturing Support</SubHead>
                    <div className="grid grid-cols-1 gap-4">
                      {[
                        { dept: 'Production Planning', icon: ClipboardList, items: ['Line balancing study', 'Cycle time 4.5 hr/unit', 'Batch size: 20 units/month'] },
                        { dept: 'Quality System', icon: Microscope, items: ['PPAP documentation', 'Control plan per IATF 16949', 'Final inspection checklist'] },
                        { dept: 'Manufacturing Support', icon: Wrench, items: ['Jig & fixture drawings', 'CNC program release', 'Operator work instructions'] },
                      ].map((pkg) => (
                        <div key={pkg.dept} className="re-card flex gap-4 rounded-2xl border p-5">
                          <span className="npd-icon"><pkg.icon className="h-6 w-6" strokeWidth={2.1} /></span>
                          <div className="min-w-0 space-y-2">
                            <div className="npd-h4">{pkg.dept}</div>
                            <ul className="space-y-1.5">
                              {pkg.items.map((item) => (
                                <li key={item} className="npd-support flex items-start gap-2.5">
                                  <span className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-accent)]" />
                                  <span><Hl>{item}</Hl></span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                      <Rocket className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                      <p className="npd-support font-semibold text-emerald-900">Production launch complete. <Hl>Electric Load Vehicle enters commercial market. NPD cycle closed.</Hl></p>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* stage navigation */}
            <div className="relative flex items-center justify-between gap-3 border-t border-slate-200/70 pt-5">
              <button
                onClick={() => setActiveNpdStage((s) => Math.max(0, s - 1))}
                disabled={activeNpdStage === 0}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[13.5px] font-bold text-slate-700 transition hover:border-slate-300 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <span className="font-mono text-[11.5px] font-bold text-slate-400">{activeNpdStage + 1} / {npdTimeline.length}</span>
              <button
                onClick={() => setActiveNpdStage((s) => Math.min(npdTimeline.length - 1, s + 1))}
                disabled={activeNpdStage === npdTimeline.length - 1}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-accent)] px-4 py-2.5 text-[13.5px] font-bold text-white shadow-md transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next stage <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* NPD Process Flow — Book Arrow Strip */}
        <Reveal>
          <div className="npd-blueprint space-y-4 rounded-3xl p-5 sm:p-7">
            <span className="re-eyebrow">NPD PROCESS FLOW — BOOK CHAPTER 5</span>
            <ol className="flex flex-col items-stretch gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              {[
                'Idea Generation',
                'Feasibility Study',
                'Design Phase',
                'Analysis Phase',
                'Prototype Development',
                'Production Launch',
              ].map((step, idx, arr) => {
                const Icon = STAGE_ICONS[idx];
                return (
                  <li key={step} className="flex flex-col items-start gap-2 sm:flex-row sm:items-center">
                    <button
                      onClick={() => setActiveNpdStage(idx)}
                      className={`npd-flow-chip transition hover:-translate-y-0.5 ${idx === activeNpdStage ? '!border-[var(--color-accent)] ring-2 ring-[color-mix(in_srgb,var(--color-accent)_25%,transparent)]' : ''}`}
                    >
                      <Icon className="h-4 w-4 text-[var(--color-accent)]" />
                      {step}
                    </button>
                    {idx < arr.length - 1 && (
                      <ArrowRight aria-hidden className="ml-4 h-4 w-4 rotate-90 text-[var(--color-accent)] sm:ml-0 sm:rotate-0" />
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </Reveal>
      </section>

      {/* BOOK EXAMPLE: ELECTRIC LOAD VEHICLE */}
      <section className="space-y-7">
        <SectionHeader eyebrow="BOOK — CHAPTER 5 EXAMPLE PROJECT" title="ELECTRIC LOAD VEHICLE" subtitle="NPD Example" icon={BookOpen} />

        <Reveal>
          <div className="re-detail space-y-7 rounded-3xl p-5 sm:p-8">
            <div className="grid grid-cols-1 gap-7 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-center">
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="re-chip">Capacity: 750 Kg</span>
                  <span className="npd-badge npd-badge-go">Electric Drive</span>
                  <span className="re-chip">New Product Development</span>
                </div>
                <p className="npd-body">
                  The textbook presents the <b className="npd-term">Electric Load Vehicle</b> as the NPD example project. The vehicle has a <b className="npd-term">750 kg payload capacity</b> and is developed through the full <b className="npd-term">6-stage NPD process</b> — from idea generation through to production launch, with the following engineering activities:
                </p>
              </div>
              <LoadVehicleGaDrawing />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { activity: 'Hood Design', icon: Shield, desc: 'Sheet metal hood panel design with press-formed geometry, hinges, and sealing flanges.' },
                { activity: 'Chassis Design', icon: Wrench, desc: 'Structural steel space frame chassis engineered to carry 750 kg payload over varied terrain.' },
                { activity: 'Structural Analysis', icon: Microscope, desc: 'FEA stress analysis of chassis welds and hood panels to validate design safety factor.' },
                { activity: 'Manufacturing Support', icon: Factory, desc: 'Production jigs, CNC programs, work instructions, and quality control documents for the launch.' },
              ].map((item, idx) => (
                <Reveal key={item.activity} delay={idx * 0.06}>
                  <div className="re-card relative h-full space-y-3 overflow-hidden rounded-2xl border p-5">
                    <span className="re-card-watermark">{String(idx + 1).padStart(2, '0')}</span>
                    <span className="npd-icon relative"><item.icon className="h-6 w-6" strokeWidth={2.1} /></span>
                    <div className="npd-h4 relative">{item.activity}</div>
                    <p className="npd-support relative"><Hl>{item.desc}</Hl></p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {/* NPD VISUALIZATION WORKSPACE */}
      <section className="space-y-7">
        <SectionHeader
          eyebrow="MECHANICAL PRODUCT TRANSFORMATION"
          title="IDEA → CONCEPT → CAD → ANALYSIS → PROTOTYPE → PRODUCTION"
          subtitle="Watch the mechanical product transition seamlessly through engineering phases."
          icon={Box}
        />

        <Reveal>
          <div className="re-detail space-y-6 rounded-3xl p-4 sm:p-7">
            {/* View Mode Toggle: Transformation Video (Default) vs Interactive 3D */}
            <div className="flex flex-wrap items-center gap-2">
              <ToggleBtn active={displayMode === 'video'} onClick={() => setDisplayMode('video')}>
                <span className="inline-flex items-center gap-1.5"><Clapperboard className="h-4 w-4" /> Transformation Video</span>
              </ToggleBtn>
              <ToggleBtn active={displayMode === '3d'} onClick={() => setDisplayMode('3d')}>
                <span className="inline-flex items-center gap-1.5"><Box className="h-4 w-4" /> Interactive 3D Stages</span>
              </ToggleBtn>
            </div>

            <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
              <div className="h-[clamp(260px,52vw,470px)] overflow-hidden rounded-2xl border border-slate-200 shadow-xl lg:col-span-8">
                {displayMode === 'video' ? (
                  <NpdTransformationVideoPlayer
                    className="w-full h-full"
                    onSwitchTo3d={() => setDisplayMode('3d')}
                    show3dToggle={true}
                  />
                ) : (
                  <MechanicalViewer>
                    <NpdTransformation3D npdStage={activeNpdStage} />
                  </MechanicalViewer>
                )}
              </div>

              <div className="npd-blueprint flex flex-col gap-5 rounded-2xl p-5 lg:col-span-4">
                <div className="flex items-start justify-between gap-3 border-b border-slate-200/80 pb-3">
                  <h3 className="npd-h4">Stage Engineering Inputs / Outputs</h3>
                  {displayMode === 'video' && (
                    <button
                      onClick={() => setDisplayMode('3d')}
                      className="shrink-0 font-mono text-[11.5px] font-bold text-[var(--color-accent)] hover:underline"
                    >
                      View 3D Stage →
                    </button>
                  )}
                </div>

                {/* stage picker (shares the timeline's active stage) */}
                <div className="grid grid-cols-6 gap-1.5" role="group" aria-label="Select NPD stage">
                  {npdTimeline.map((st, idx) => (
                    <button
                      key={st.num}
                      onClick={() => setActiveNpdStage(idx)}
                      title={st.title}
                      className={`rounded-lg py-2 font-mono text-[11.5px] font-black transition ${
                        idx === activeNpdStage ? 'bg-[var(--color-accent)] text-white shadow-md' : 'border border-slate-200 bg-white text-slate-500 hover:border-slate-300'
                      }`}
                    >
                      {st.num}
                    </button>
                  ))}
                </div>
                <div className="text-[clamp(0.9rem,1.035vw,0.99rem)] font-extrabold text-[#0b2545]">{stage.title}</div>

                <div className="space-y-3">
                  <div className="re-stage flex gap-3 rounded-xl p-4">
                    <LogIn className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-accent)]" />
                    <div>
                      <div className="font-mono text-[12.5px] font-bold uppercase tracking-wider text-[var(--color-accent)]">Stage Input:</div>
                      <div className="npd-support mt-0.5"><Hl>{STAGE_INPUTS[activeNpdStage]}</Hl></div>
                    </div>
                  </div>
                  <div className="re-stage flex gap-3 rounded-xl p-4">
                    <LogOut className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    <div>
                      <div className="font-mono text-[12.5px] font-bold uppercase tracking-wider text-emerald-700">Stage Output:</div>
                      <div className="mt-0.5 text-[clamp(0.9rem,1.035vw,1.012rem)] font-bold leading-relaxed text-[#0b2545]"><Hl>{STAGE_OUTPUTS[activeNpdStage]}</Hl></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* NPD BENEFITS */}
      <section className="space-y-7">
        <SectionHeader
          eyebrow="TEXTBOOK LISTED BENEFITS"
          title="NPD Benefits"
          subtitle="Select a benefit to expand its engineering context."
          icon={TrendingUp}
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {npdBenefits.map((b, idx) => {
            const isActive = selectedBenefit === idx;
            const Icon = b.icon;
            return (
              <Reveal key={b.title} delay={idx * 0.06}>
                <button
                  onClick={() => setSelectedBenefit(idx)}
                  className={`re-card relative flex h-full w-full flex-col gap-3 overflow-hidden rounded-3xl border p-6 text-left ${isActive ? 're-card-active' : ''}`}
                >
                  <span className="re-card-watermark">{String(idx + 1).padStart(2, '0')}</span>
                  <div className="relative flex items-center justify-between gap-2">
                    <span className="re-head-icon flex !h-12 !w-12"><Icon className="h-6 w-6" /></span>
                    <span className="re-chip">{b.tag}</span>
                  </div>
                  <h4 className="npd-h4 relative">{b.title}</h4>
                  <p className="npd-support relative flex-1">{b.desc}</p>
                  <span className={`relative text-[12.5px] font-bold ${isActive ? 'text-[var(--color-accent)]' : 'text-slate-400'}`}>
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
            className="re-detail relative flex flex-col gap-5 overflow-hidden rounded-3xl p-6 sm:flex-row sm:items-start sm:p-8"
          >
            <span className="re-detail-num">{String(selectedBenefit + 1).padStart(2, '0')}</span>
            <span className="re-head-icon relative flex !h-16 !w-16"><BenefitIcon className="h-8 w-8" /></span>
            <div className="relative space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="npd-h3">{benefit.title}</h3>
                <span className="re-chip">{benefit.tag}</span>
              </div>
              <p className="npd-body"><Hl>{benefit.detail}</Hl></p>
            </div>
          </motion.div>
        </AnimatePresence>
      </section>
    </div>
  );
}
