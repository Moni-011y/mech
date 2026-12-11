import type { CSSProperties } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { ScanSearch, Wrench, ShieldCheck, Rocket, Box, ArrowRight, ArrowDownToLine, PackageCheck, Link2, BookOpen, Target } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Navbar from '../components/Navigation/Navbar';
import Footer from '../components/Navigation/Footer';
import ProjectLineage from '../components/Projects/ProjectLineage';
import ReverseEngineeringView from '../components/Projects/ReverseEngineeringView';
import RetrofittingView from '../components/Projects/RetrofittingView';
import PatentProjectView from '../components/Projects/PatentProjectView';
import NpdView from '../components/Projects/NpdView';
import Industrial3dModelingView from '../components/Projects/Industrial3dModelingView';
import {
  FadeIn,
  StaggerContainer,
  StaggerItem,
  AnimatedCard,
  SectionTransition,
} from '../components/Motion/MotionPrimitives';

const PROJECT_TABS = [
  {
    id: 'reverse-engineering',
    accent: '#2563EB',
    Icon: ScanSearch as LucideIcon,
    num: '01',
    title: 'REVERSE ENGINEERING',
    subtitle: 'Recovering Engineering Data from an Existing Product',
    desc: 'Extract design data from physical sample components to develop CAD solid models, engineering drawings, and manufacturing parameters.',
    icon: '🔍',
    bookRef: 'Chapter 02 • Reverse Engineering Methodology',
    objective: 'Develop manufacturing drawings from an existing sample component (Gear Hub Shaft).',
    inputs: ['Physical Sample Part', 'Metrology Point Cloud / Measurements', 'Material Hardness Specs'],
    outputs: ['3D Parametric STEP Solid Model', '2D Orthographic Drawings with GD&T', 'CNC Toolpath Manufacturing Plan'],
    keyConcepts: ['Metrology', 'Laser Scanning', 'Parametric Modeling', 'Concentricity & Runout'],
  },
  {
    id: 'retrofitting',
    accent: '#0D9488',
    Icon: Wrench as LucideIcon,
    num: '02',
    title: 'RETROFITTING PROJECTS',
    subtitle: 'Upgrading Existing Machines and Systems',
    desc: 'Upgrade legacy manual machinery with modern pneumatic actuators, PLCs, and digital controls for improved productivity.',
    icon: '🔧',
    bookRef: 'Chapter 03 • Industrial Machine Retrofitting',
    objective: 'Transform manual machine loading to a semi-automatic pneumatic loading system.',
    inputs: ['Legacy Machine Study', 'Cycle Time Audit', 'Pneumatic Actuator Specs'],
    outputs: ['3D Retrofit Assembly Model', 'Pneumatic Schematic Diagram', 'Safety Interlock PLC Logic'],
    keyConcepts: ['Pneumatics', 'PLC Logic', 'Cycle Time Reduction', 'Operator Safety Interlocks'],
  },
  {
    id: 'patent-project',
    accent: '#7C3AED',
    Icon: ShieldCheck as LucideIcon,
    num: '03',
    title: 'PATENT PROJECT DEVELOPMENT',
    subtitle: 'Specialized Wheelchair Development & IP Protection',
    desc: 'Transform technical innovations into legally protected patent assets and commercial medical device prototypes.',
    icon: '📜',
    bookRef: 'Chapter 04 • Patent Development & IP Protection',
    objective: 'Design a specialized ergonomic wheelchair with foldable structure and improved stability.',
    inputs: ['Unmet User Mobility Need', 'Ergonomic Body Mass Indexes', 'Folding Mechanism Concept'],
    outputs: ['Patented Structural Geometry', 'FEA Load Validation Report', 'Patent Application Drawings'],
    keyConcepts: ['Ergonomics', 'Folding Linkages', 'IP Exclusivity', 'Prototype Drop Testing'],
  },
  {
    id: 'npd',
    accent: '#EA580C',
    Icon: Rocket as LucideIcon,
    num: '04',
    title: 'NEW PRODUCT DEVELOPMENT',
    subtitle: 'From Idea to Commercial Product',
    desc: 'Structured 6-stage product timeline converting raw ideas into mass-produced industrial machinery.',
    icon: '🚀',
    bookRef: 'Chapter 05 • New Product Development Lifecycle',
    objective: 'Execute the 6-stage NPD timeline from idea generation to commercial mass production launch.',
    inputs: ['Market Research', 'Customer Pain Points', 'Target Unit Production Cost'],
    outputs: ['Mass Manufacturing Tooling', 'Commercial Unit Assembly', 'Production Line CAM Setup'],
    keyConcepts: ['Product Stage-Gate Timeline', 'Design for Manufacturability (DFM)', 'Cost Feasibility'],
  },
  {
    id: '3d-modeling',
    accent: '#0284C7',
    Icon: Box as LucideIcon,
    num: '05',
    title: 'INDUSTRIAL 3D MODELING',
    subtitle: 'Creating Virtual Representations of Physical Components',
    desc: 'Master core CAD operations (Extrude, Revolve, Sweep, Loft, Pattern) and step-by-step feature trees.',
    icon: '📦',
    bookRef: 'Chapter 06 • Parametric 3D Solid Modeling',
    objective: 'Build a parametric water bottle model using sketching, extrusion, shell, fillet, and draft features.',
    inputs: ['2D Dimensional Sketch', 'Shell Wall Thickness Specification', 'Mold Draft Angle Criteria'],
    outputs: ['Watertight Parametric Solid Geometry', 'CAM Tooling Cavity Mold', 'STL Mesh for 3D Printing'],
    keyConcepts: ['Parametric Feature Tree', 'Thin-Wall Shelling', 'Injection Mold Draft Angles'],
  },
];

export default function Projects() {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTabId = searchParams.get('tab') || 'reverse-engineering';

  const currentTab = PROJECT_TABS.find((t) => t.id === currentTabId) || PROJECT_TABS[0];

  const handleSelectTab = (id: string) => {
    setSearchParams({ tab: id });
  };

  const accentStyle = { '--color-accent': currentTab.accent } as CSSProperties;

  return (
    <div className="flex flex-col min-h-screen bg-background text-text-primary">
      <Navbar />

      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8 flex-1">
        {/* ── Page header ── */}
        <FadeIn className="relative overflow-hidden rounded-3xl border border-blue-100 bg-gradient-to-br from-white via-white to-blue-50 p-6 sm:p-8 shadow-[0_20px_50px_-30px_rgba(37,99,235,0.35)]">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.5]"
            style={{
              backgroundImage: 'radial-gradient(rgba(37,99,235,0.12) 1px, transparent 1px)',
              backgroundSize: '18px 18px',
              maskImage: 'linear-gradient(90deg, transparent, black 60%)',
              WebkitMaskImage: 'linear-gradient(90deg, transparent, black 60%)',
            }}
          />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-3 max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[11px] font-bold tracking-[0.14em] uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-600 animate-pulse" />
                Interactive Industrial Engineering Project Lab
              </div>
              <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight font-tech">
                Industrial Engineering{' '}
                <span className="bg-gradient-to-r from-blue-600 to-cyan-500 bg-clip-text text-transparent">Projects</span>
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Explore textbook project chapters with interactive 3D viewports, practical case studies, metrology demos, and engineering workflows.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 shrink-0">
              {[
                ['5', 'Projects'],
                ['30+', 'Workflow stages'],
                ['3D', 'Interactive labs'],
              ].map(([v, l]) => (
                <div key={l} className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-center shadow-sm">
                  <div className="text-xl font-black text-blue-600 font-tech">{v}</div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{l}</div>
                </div>
              ))}
            </div>
          </div>
        </FadeIn>

        {/* ── Project selector ── */}
        <StaggerContainer staggerDelay={0.05} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {PROJECT_TABS.map((tab) => {
            const isSelected = tab.id === currentTab.id;
            const Icon = tab.Icon;
            return (
              <StaggerItem key={tab.id} className="h-full">
                <AnimatedCard
                  enableTilt={false}
                  onClick={() => handleSelectTab(tab.id)}
                  className="group h-full cursor-pointer rounded-2xl"
                >
                  <div
                  className="relative h-full overflow-hidden rounded-2xl p-[1.5px] transition-shadow duration-300"
                  style={{
                    background: isSelected
                      ? `linear-gradient(140deg, ${tab.accent}, color-mix(in srgb, ${tab.accent} 35%, #22d3ee))`
                      : '#e2e8f0',
                    boxShadow: isSelected ? `0 22px 40px -22px ${tab.accent}` : undefined,
                  }}
                  >
                  <div
                    className="relative flex h-full flex-col justify-between rounded-[calc(1rem-1.5px)] p-4 transition-colors duration-300"
                    style={{
                      background: isSelected
                        ? `linear-gradient(165deg, color-mix(in srgb, ${tab.accent} 9%, white), white 65%)`
                        : 'white',
                    }}
                  >
                    <span
                      className="pointer-events-none absolute -right-1 -top-3 select-none font-tech text-6xl font-black leading-none transition-colors duration-300"
                      style={{ color: `color-mix(in srgb, ${tab.accent} ${isSelected ? 14 : 7}%, transparent)` }}
                    >
                      {tab.num}
                    </span>
                    <div className="relative">
                      <div
                        className="mb-3 grid h-11 w-11 place-items-center rounded-xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3"
                        style={{
                          background: isSelected ? tab.accent : `color-mix(in srgb, ${tab.accent} 12%, white)`,
                          color: isSelected ? 'white' : tab.accent,
                          boxShadow: isSelected ? `0 8px 18px -8px ${tab.accent}` : undefined,
                        }}
                      >
                        <Icon size={20} strokeWidth={2.2} />
                      </div>
                      <h3 className="text-[13px] font-extrabold leading-snug text-slate-900">{tab.title}</h3>
                      <p className="mt-1 text-[11px] leading-snug text-slate-500 line-clamp-2">{tab.desc}</p>
                    </div>
                    <div className="relative mt-4 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[10px] font-bold uppercase tracking-wider">
                      <span style={{ color: isSelected ? tab.accent : '#64748b' }}>
                        {isSelected ? '● Active project' : 'Explore project'}
                      </span>
                      <ArrowRight
                        size={14}
                        className="transition-transform duration-300 group-hover:translate-x-1"
                        style={{ color: tab.accent }}
                      />
                    </div>
                  </div>
                  </div>
                </AnimatedCard>
              </StaggerItem>
            );
          })}
        </StaggerContainer>

        {/* Project Pipeline Connections */}
        <div style={accentStyle}>
          <ProjectLineage currentTab={currentTab.id} />
        </div>

        {/* Active Project View — every accent inside follows the selected project */}
        <div className="proj-view min-h-[500px]" style={accentStyle}>
          <AnimatePresence mode="wait">
            <SectionTransition transitionKey={currentTab.id}>
              {currentTab.id === 'reverse-engineering' && <ReverseEngineeringView />}
              {currentTab.id === 'retrofitting' && <RetrofittingView />}
              {currentTab.id === 'patent-project' && <PatentProjectView />}
              {currentTab.id === 'npd' && <NpdView />}
              {currentTab.id === '3d-modeling' && <Industrial3dModelingView />}
            </SectionTransition>
          </AnimatePresence>
        </div>

        {/* ── Project specification sheet ── */}
        <div
          className="relative overflow-hidden rounded-3xl border bg-white p-6 sm:p-8 shadow-[0_24px_50px_-32px_rgba(15,23,42,0.4)] space-y-6"
          style={{ ...accentStyle, borderColor: `color-mix(in srgb, ${currentTab.accent} 22%, #e2e8f0)` }}
        >
          <div className="absolute inset-x-0 top-0 h-1" style={{ background: `linear-gradient(90deg, ${currentTab.accent}, #22d3ee)` }} />
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: currentTab.accent }}>
                Project Specification Sheet
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 font-tech">
                {currentTab.num} — {currentTab.title}
              </h3>
              <p className="flex items-start gap-2 text-sm text-slate-600 max-w-3xl">
                <Target size={16} className="mt-0.5 shrink-0" style={{ color: currentTab.accent }} />
                {currentTab.objective}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-600">
              <BookOpen size={13} /> {currentTab.bookRef}
            </span>
          </div>

          {/* inputs → outputs flow */}
          <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-[1fr_auto_1fr]">
            <SpecList title="Project Inputs" Icon={ArrowDownToLine} items={currentTab.inputs} accent={currentTab.accent} />
            <div className="hidden md:grid place-items-center">
              <div
                className="grid h-11 w-11 place-items-center rounded-full text-white"
                style={{ background: currentTab.accent, boxShadow: `0 10px 22px -10px ${currentTab.accent}` }}
              >
                <ArrowRight size={18} />
              </div>
            </div>
            <SpecList title="Outputs & Deliverables" Icon={PackageCheck} items={currentTab.outputs} accent={currentTab.accent} filled />
          </div>

          <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <Link2 size={13} /> Key concepts
              </span>
              {currentTab.keyConcepts.map((kc) => (
                <span
                  key={kc}
                  className="rounded-full border bg-white px-3 py-1 text-[11px] font-semibold"
                  style={{ color: currentTab.accent, borderColor: `color-mix(in srgb, ${currentTab.accent} 30%, transparent)` }}
                >
                  {kc}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 text-[11px] font-bold">
              {[
                ['/workflow?tab=drafting', 'Drafting Rules'],
                ['/gdt-lab', 'GD&T Lab'],
                ['/standards', 'ISO/ASME Standards'],
              ].map(([to, label]) => (
                <Link
                  key={to}
                  to={to}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-slate-700 transition hover:-translate-y-0.5 hover:shadow-md"
                  style={{ ['--tw-shadow-color' as string]: currentTab.accent }}
                >
                  {label} <ArrowRight size={12} style={{ color: currentTab.accent }} />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

function SpecList({
  title, Icon, items, accent, filled,
}: { title: string; Icon: LucideIcon; items: string[]; accent: string; filled?: boolean }) {
  return (
    <div
      className="rounded-2xl border p-5 space-y-3"
      style={{
        borderColor: `color-mix(in srgb, ${accent} ${filled ? 30 : 18}%, #e2e8f0)`,
        background: filled ? `linear-gradient(160deg, color-mix(in srgb, ${accent} 8%, white), white 70%)` : 'white',
      }}
    >
      <h4 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider" style={{ color: accent }}>
        <span className="grid h-7 w-7 place-items-center rounded-lg" style={{ background: `color-mix(in srgb, ${accent} 12%, white)` }}>
          <Icon size={15} />
        </span>
        {title}
      </h4>
      <ol className="space-y-2">
        {items.map((it, i) => (
          <li key={it} className="flex items-start gap-3 text-sm text-slate-700">
            <span
              className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md font-mono text-[10px] font-bold"
              style={{ background: filled ? accent : `color-mix(in srgb, ${accent} 12%, white)`, color: filled ? 'white' : accent }}
            >
              {i + 1}
            </span>
            {it}
          </li>
        ))}
      </ol>
    </div>
  );
}
