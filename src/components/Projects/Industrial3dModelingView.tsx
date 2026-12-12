import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight, Box, Calculator, ChartLine, ChevronLeft, ChevronRight, CircleCheck, ClipboardList, Crosshair, Eye, Factory,
  FileText, FlaskConical, Hammer, Layers, Lightbulb, ListTree, MousePointerClick, PencilRuler, Rocket, Workflow,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import ProjectHeroBanner from './ProjectHeroBanner';
import { Reveal, SectionHeader } from './ProjectLayoutKit';
import { ExplodedAssembly, PartPreview, WireframeToSolid } from './ModelingIllustrations';
import CadFeatureSimulator from './CadFeatureSimulator/CadFeatureSimulator';
import ErrorBoundary from '../ErrorBoundary';

/* Workflow phases group the book's 11-step Chapter 6 flow without changing its order. */
const WORKFLOW_PHASES: { phase: string; steps: string; color: string; items: { step: string; icon: LucideIcon }[] }[] = [
  {
    phase: 'Requirements', steps: 'Customer Req → Concept', color: '#ef4444',
    items: [{ step: 'Customer Requirement', icon: ClipboardList }, { step: 'Concept Development', icon: Lightbulb }],
  },
  {
    phase: '3D Design', steps: 'Design Calc → 3D Model → Drawing', color: '#0284c7',
    items: [{ step: 'Design Calculation', icon: Calculator }, { step: '3D Modeling', icon: Box }, { step: 'Engineering Drawing', icon: FileText }],
  },
  {
    phase: 'Documentation', steps: 'GD&T → BOM → Analysis', color: '#7c3aed',
    items: [{ step: 'GD&T Application', icon: Crosshair }, { step: 'BOM Creation', icon: ListTree }, { step: 'Engineering Analysis', icon: ChartLine }],
  },
  {
    phase: 'Validation', steps: 'Prototype → Testing → Production', color: '#059669',
    items: [{ step: 'Prototype Manufacturing', icon: Hammer }, { step: 'Testing', icon: FlaskConical }, { step: 'Final Production', icon: Rocket }],
  },
];

/* Representative industrial parts for the model gallery; each lists the CAD features it is built from. */
const GALLERY: { part: 'gear' | 'shaft' | 'housing' | 'bracket' | 'jig'; title: string; use: string; features: string[] }[] = [
  { part: 'gear', title: 'Spur Gear', use: 'Power transmission in gearboxes and drives.', features: ['Extrude', 'Circular Pattern', 'Bore'] },
  { part: 'shaft', title: 'Stepped Shaft', use: 'Carries gears, pulleys and bearings on one axis.', features: ['Revolve', 'Steps', 'Chamfer'] },
  { part: 'housing', title: 'Flanged Bearing Housing', use: 'Supports and locates a rotating shaft.', features: ['Revolve', 'Extrude', 'Hole Pattern'] },
  { part: 'bracket', title: 'Mounting Bracket', use: 'Fixes motors and sub-assemblies to a frame.', features: ['Extrude', 'Rib', 'Slot'] },
  { part: 'jig', title: 'Drill Jig Fixture', use: 'Locates and clamps parts for repeatable machining.', features: ['Extrude', 'Locating Pins', 'Bushing'] },
];

const BENEFIT_ICONS: LucideIcon[] = [Eye, PencilRuler, Factory, ChartLine];

export default function Industrial3dModelingView() {
  const [activeBottleOp, setActiveBottleOp] = useState(4);
  const [selectedBenefit, setSelectedBenefit] = useState(0);
  const [wirePart, setWirePart] = useState<number | null>(null);

  const modelingBenefits = [
    {
      title: 'Visualization',
      tag: 'BENEFIT 01',
      desc: 'Understand product appearance before manufacturing.',
      detail: 'A 3D model provides a photorealistic 360° virtual inspection of the component before a single rupee is spent on raw material. Design reviews are conducted on-screen, catching aesthetic and functional issues early.',
    },
    {
      title: 'Design Modification',
      tag: 'BENEFIT 02',
      desc: 'Easily implement design changes without redrawing.',
      detail: 'Parametric CAD models store all dimensions as editable parameters. Changing a single value — such as wall thickness or fillet radius — automatically updates all dependent features, drawings, and assemblies in seconds.',
    },
    {
      title: 'Manufacturing Support',
      tag: 'BENEFIT 03',
      desc: 'Generate accurate production data directly from the model.',
      detail: 'CAM software reads the 3D solid directly to generate CNC G-code toolpaths. 3D printing software slices the STL mesh for additive manufacturing. 2D engineering drawings with GD&T are derived from the same model — eliminating re-entry errors.',
    },
    {
      title: 'Simulation Readiness',
      tag: 'BENEFIT 04',
      desc: 'Support FEA, CFD, and engineering analysis.',
      detail: 'A clean CAD solid is the starting point for FEA stress analysis, CFD fluid simulation, and kinematic motion studies. The 3D model geometry defines the mesh domain, load application surfaces, and constraint datums for all simulation types.',
    },
  ];

  const waterBottleOps = [
    { num: '01', name: 'SKETCHING', desc: 'Draw 2D circular profile on datum plane.' },
    { num: '02', name: 'EXTRUSION', desc: 'Extrude circular sketch into base cylinder geometry.' },
    { num: '03', name: 'SHELL FEATURE', desc: 'Remove top face and hollow out internal wall thickness (1.5 mm).' },
    { num: '04', name: 'FILLET APPLICATION', desc: 'Apply smooth radii to sharp body edges and shoulder transitions.' },
    { num: '05', name: 'DRAFT CREATION', desc: 'Apply 2° draft angle to vertical walls for injection mold ejection.' },
  ];

  const bottleOpDetails = [
    [
      { label: 'Sketch Plane', value: 'Top Plane (Datum A)' },
      { label: 'Profile', value: 'Circle Ø50 mm (bottle OD)' },
      { label: 'Constraint', value: 'Fully defined — origin concentric' },
    ],
    [
      { label: 'Extrude Depth', value: '200 mm (bottle height)' },
      { label: 'Direction', value: 'Blind — upward from sketch' },
      { label: 'Result', value: 'Solid cylinder base body' },
    ],
    [
      { label: 'Shell Thickness', value: '1.5 mm wall' },
      { label: 'Open Face', value: 'Top circular face removed' },
      { label: 'Result', value: 'Hollow PET-grade container' },
    ],
    [
      { label: 'Body Fillet', value: 'R5 mm (all body edges)' },
      { label: 'Shoulder Fillet', value: 'R8 mm (neck transition)' },
      { label: 'Purpose', value: 'Ergonomic grip & mold fill' },
    ],
    [
      { label: 'Draft Angle', value: '2° per side (all walls)' },
      { label: 'Pull Direction', value: 'Along Y-axis (mold open dir.)' },
      { label: 'Purpose', value: 'Injection mold ejection clearance' },
    ],
  ];

  const benefit = modelingBenefits[selectedBenefit];
  const BenefitIcon = BENEFIT_ICONS[selectedBenefit];
  const op = waterBottleOps[activeBottleOp];

  return (
    <div className="re-view npd-view space-y-16 sm:space-y-20">
      {/* Header Banner */}
      <Reveal>
        <ProjectHeroBanner
          num="05"
          chapter="TEXTBOOK CHAPTER 06 • PROJECT 05"
          title="INDUSTRIAL 3D MODELING"
          tagline="Creating Virtual Representations of Physical Components"
          size="lg"
        >
          <strong className="text-text-primary font-bold">Textbook Definition:</strong> 3D Modeling is the process of creating <span className="rf-hl">virtual representations</span> of <span className="rf-hl">physical components</span>.
        </ProjectHeroBanner>
      </Reveal>

      {/* Visual showcase: wireframe → solid and exploded assembly */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Reveal><WireframeToSolid /></Reveal>
        <Reveal delay={0.08}><ExplodedAssembly /></Reveal>
      </div>

      {/* 3D MODELING BENEFITS */}
      <section className="space-y-7">
        <SectionHeader eyebrow="FOUR CORE ADVANTAGES" title="3D Modeling Benefits" subtitle="Select a benefit to expand its engineering context." icon={Layers} />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {modelingBenefits.map((b, idx) => {
            const isActive = selectedBenefit === idx;
            const Icon = BENEFIT_ICONS[idx];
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
                  <h4 className="relative text-[clamp(1.17rem,1.53vw,1.44rem)] font-black leading-tight text-slate-900">{b.title}</h4>
                  <p className="npd-support relative flex-1">{b.desc}</p>
                  <span className={`relative text-[12.5px] font-bold ${isActive ? 'text-[var(--color-accent)]' : 'text-slate-400'}`}>
                    {isActive ? '▼ EXPANDED' : 'Click to expand →'}
                  </span>
                </button>
              </Reveal>
            );
          })}
        </div>

        {/* Expanded Detail */}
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
              <p className="npd-body">{benefit.detail}</p>
            </div>
          </motion.div>
        </AnimatePresence>
      </section>

      {/* INDUSTRIAL DESIGN WORKFLOW — BOOK CHAPTER 6 */}
      <section className="space-y-7">
        <SectionHeader
          eyebrow="BOOK — CHAPTER 6 DESIGN WORKFLOW"
          title="Industrial 3D Modeling Workflow"
          subtitle="The complete engineering workflow from customer requirement to final production."
          icon={Workflow}
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {WORKFLOW_PHASES.map((ph, pi) => (
            <Reveal key={ph.phase} delay={pi * 0.07} className="h-full">
              <div className="m3-phase relative h-full overflow-hidden p-5">
                <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: ph.color }} />
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: ph.color }} />
                    <span className="text-[clamp(0.99rem,1.17vw,1.125rem)] font-black text-[#0b2545]">{ph.phase}</span>
                  </div>
                  <span className="font-mono text-[12.5px] font-bold text-slate-400">PHASE {pi + 1}</span>
                </div>
                <div className="mt-1 font-mono text-[11.5px] font-semibold text-slate-500">{ph.steps}</div>
                <ol className="mt-4 space-y-2.5">
                  {ph.items.map(({ step, icon: Icon }, ii) => {
                    const stepNo = WORKFLOW_PHASES.slice(0, pi).reduce((n, p) => n + p.items.length, 0) + ii + 1;
                    const focus = step === '3D Modeling';
                    return (
                      <li key={step} className={`flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 ${focus ? 'm3-step-focus' : ''}`}>
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-white" style={{ background: ph.color }}>
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1 text-[clamp(0.9rem,0.99vw,0.954rem)] font-bold text-[#0b2545]">{step}</span>
                        <span className="font-mono text-[12.5px] font-black text-slate-400">{String(stepNo).padStart(2, '0')}</span>
                      </li>
                    );
                  })}
                </ol>
                {pi < WORKFLOW_PHASES.length - 1 && (
                  <ArrowRight aria-hidden className="absolute -right-1 top-1/2 hidden h-5 w-5 -translate-y-1/2 text-slate-300 xl:block" />
                )}
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* INDUSTRIAL CAD MODEL GALLERY */}
      <section className="space-y-7">
        <SectionHeader
          eyebrow="INDUSTRIAL CAD PORTFOLIO"
          title="Manufacturing-Ready 3D Models"
          subtitle="Typical machine components built with the features on this page. Hover or tap a model to inspect its wireframe."
          icon={Box}
        />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {GALLERY.map((g, i) => {
            const wire = wirePart === i;
            return (
              <Reveal key={g.part} delay={i * 0.06} className="h-full">
                <button
                  type="button"
                  onMouseEnter={() => setWirePart(i)}
                  onMouseLeave={() => setWirePart(null)}
                  onClick={() => setWirePart(wire ? null : i)}
                  aria-pressed={wire}
                  className="m3-card flex h-full w-full flex-col text-left"
                >
                  <div className="m3-stage relative h-[clamp(190px,22vw,240px)] p-4">
                    <PartPreview part={g.part} wire={wire} />
                    <span className="absolute left-3 top-3 re-chip">{wire ? 'WIREFRAME' : 'SOLID'}</span>
                    <span className="absolute right-3 top-3 font-mono text-[12.5px] font-bold text-slate-400">MODEL {String(i + 1).padStart(2, '0')}</span>
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-5">
                    <h3 className="text-[clamp(1.26rem,1.62vw,1.53rem)] font-black leading-tight text-[#0b2545]">{g.title}</h3>
                    <p className="npd-support flex-1">{g.use}</p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {g.features.map((f) => <span key={f} className="re-chip">{f}</span>)}
                    </div>
                  </div>
                </button>
              </Reveal>
            );
          })}
          <Reveal delay={0.3} className="h-full">
            <div className="npd-blueprint flex h-full flex-col justify-center gap-3 rounded-3xl p-6">
              <MousePointerClick className="h-8 w-8 text-[var(--color-accent)]" />
              <p className="npd-h4">One model, many outputs</p>
              <p className="npd-support">
                Each solid feeds engineering drawings, CNC toolpaths, 3D printing and FEA, as listed under <b className="npd-term">Manufacturing Support</b> and <b className="npd-term">Simulation Readiness</b> above.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* COMMON 3D MODELING FEATURES DEMO */}
      <section className="space-y-7">
        <SectionHeader
          eyebrow="INTERACTIVE CAD FEATURE SIMULATOR"
          title="Common 3D Modeling Features"
          subtitle="Explore live procedural CAD operations — watch 2D profiles, guide curves, and sweep trajectories form realistic mechanical geometry in real-time."
          icon={Layers}
        />
        <Reveal>
          <div className="re-detail m3-sim rounded-3xl p-4 sm:p-7">
            <ErrorBoundary fallbackTitle="3D CAD Simulator Component Error">
              <CadFeatureSimulator />
            </ErrorBoundary>
          </div>
        </Reveal>
      </section>

      {/* INDUSTRIAL 3D MODELING PRACTICAL EXAMPLE */}
      <section className="space-y-7">
        <SectionHeader eyebrow="TEXTBOOK PRACTICAL EXAMPLE" title="WATER BOTTLE DESIGN" subtitle="Step-by-step modeling operational feature tree timeline." icon={ListTree} />

        <Reveal>
          <div className="re-detail space-y-7 rounded-3xl p-5 sm:p-8">
            {/* Operational Timeline Stepper */}
            <ol className="relative grid grid-cols-3 gap-x-2 gap-y-5 sm:grid-cols-5">
              <span aria-hidden className="absolute left-[10%] right-[10%] top-[24px] hidden h-[3px] rounded-full bg-slate-200 sm:block" />
              <span
                aria-hidden
                className="absolute left-[10%] top-[24px] hidden h-[3px] rounded-full bg-[var(--color-accent)] transition-all duration-500 sm:block"
                style={{ width: `${(activeBottleOp / (waterBottleOps.length - 1)) * 80}%` }}
              />
              {waterBottleOps.map((o, idx) => {
                const isActive = activeBottleOp === idx;
                const done = idx < activeBottleOp;
                return (
                  <li key={o.num}>
                    <button onClick={() => setActiveBottleOp(idx)} aria-current={isActive ? 'step' : undefined} className="group flex w-full flex-col items-center gap-2 text-center">
                      <span
                        className={`relative z-[1] grid h-12 w-12 place-items-center rounded-2xl font-mono text-[13.5px] font-black transition-all duration-300 ${
                          isActive
                            ? 'scale-110 bg-[var(--color-accent)] text-white shadow-[0_0_0_6px_color-mix(in_srgb,var(--color-accent)_18%,transparent)]'
                            : done
                              ? 'bg-[color-mix(in_srgb,var(--color-accent)_16%,white)] text-[var(--color-accent)] ring-1 ring-[color-mix(in_srgb,var(--color-accent)_35%,transparent)]'
                              : 'bg-white text-slate-500 ring-1 ring-slate-200 group-hover:ring-slate-300'
                        }`}
                      >
                        {done ? <CircleCheck className="h-5 w-5" /> : o.num}
                      </span>
                      <span className={`text-[clamp(0.792rem,0.9vw,0.882rem)] font-extrabold leading-snug ${isActive ? 'text-[#0b2545]' : 'text-slate-600'}`}>{o.name}</span>
                    </button>
                  </li>
                );
              })}
            </ol>

            <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
              <div className="flex h-[clamp(260px,48vw,460px)] items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-black shadow-xl lg:col-span-7">
                <video
                  src="/gemini_generated_video_50ebb29b.mp4"
                  autoPlay
                  muted
                  loop
                  playsInline
                  controls
                  className="h-full w-full object-contain"
                />
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeBottleOp}
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.25 }}
                  className="npd-blueprint flex flex-col gap-5 rounded-2xl p-5 sm:p-6 lg:col-span-5"
                >
                  <div className="space-y-1.5">
                    <span className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-[var(--color-accent)]">STEP {op.num} OPERATION</span>
                    <h3 className="npd-h3">{op.name}</h3>
                    <p className="npd-body">{op.desc}</p>
                  </div>

                  <div className="space-y-2">
                    <div className="font-mono text-[12.5px] font-bold uppercase tracking-wider text-slate-500">CAD Operation Detail</div>
                    <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
                      {bottleOpDetails[activeBottleOp].map((r) => (
                        <div key={r.label} className="flex items-start justify-between gap-3 px-4 py-3">
                          <span className="text-[clamp(0.855rem,0.945vw,0.918rem)] font-semibold text-slate-500">{r.label}</span>
                          <span className="text-right text-[clamp(0.882rem,0.99vw,0.954rem)] font-bold text-[#0b2545]">{r.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-auto flex items-center justify-between gap-3">
                    <button
                      onClick={() => setActiveBottleOp((s) => Math.max(0, s - 1))}
                      disabled={activeBottleOp === 0}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[13.5px] font-bold text-slate-700 transition hover:shadow-md disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" /> Previous
                    </button>
                    <button
                      onClick={() => setActiveBottleOp((s) => Math.min(waterBottleOps.length - 1, s + 1))}
                      disabled={activeBottleOp === waterBottleOps.length - 1}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--color-accent)] px-4 py-2.5 text-[13.5px] font-bold text-white shadow-md transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next step <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
