import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import Navbar from '../components/Navigation/Navbar';
import Footer from '../components/Navigation/Footer';
import {
  FadeIn,
  SlideReveal,
  TextReveal,
  StaggerContainer,
  StaggerItem,
  AnimatedCard,
  MagneticButton,
  ScrollReveal,
  JITTER_EASE,
} from '../components/Motion/MotionPrimitives';
import { HeroGearBlueprintOverlay } from '../components/Motion/MechanicalIllustrations';

export default function Home() {
  const iaModules = [
    {
      title: 'Design Engineering & Workflow',
      desc: '11-stage industrial product development pipeline, Design Engineer responsibilities, and interactive process simulator.',
      link: '/workflow?tab=design-engineer',
      badge: 'WORKFLOW',
      badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    },
    {
      title: 'Industrial Projects & Case Studies',
      desc: 'Real-world engineering case studies including gear reverse engineering, wheelchair frame FEA, and retrofitting.',
      link: '/projects',
      badge: 'PROJECTS',
      badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
    {
      title: 'Engineering Topics & Drafting',
      desc: 'Orthographic, Isometric, Sectional drawings, Title Block Studio, BOM trees, and Engineering Analysis.',
      link: '/topics',
      badge: 'TOPICS',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      title: 'Gear Engineering Lab',
      desc: 'Interactive 3D involute gear generator, construction circles, spur/helical/bevel/worm types, and kinematics.',
      link: '/gear-lab',
      badge: '3D LAB',
      badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    },
    {
      title: 'GD&T & Industrial Standards',
      desc: 'ASME Y14.5 & ISO standards, Feature Control Frames, material modifiers (MMC/LMC), and ISO 286 fits calculator.',
      link: '/standards',
      badge: 'STANDARDS',
      badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
    {
      title: 'Sheet Metal Fabrication',
      desc: 'Bend Allowance, K-Factor calculations, sheet unfolding, and punch pattern design.',
      link: '/sheet-metal',
      badge: 'COMING SOON',
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    },
  ];

  const platformStats = [
    { value: '11', label: 'Pipeline Stages' },
    { value: '14', label: 'GD&T Controls' },
    { value: '6', label: 'Gear Geometries' },
    { value: '5', label: 'Case Studies' },
    { value: 'ISO / ASME', label: 'Standards' },
    { value: '3D WebGL', label: 'Interactive Labs' },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-background text-text-primary">
      <Navbar />

      {/* Hero Section — Lasak EDU Light Engineering Aesthetic + Jitter Motion */}
      <section className="relative w-full bg-gradient-to-b from-white via-white to-blue-50/50 border-b border-slate-200 overflow-hidden">
        <div className="absolute inset-0 lasak-dot-grid animate-grid-drift opacity-25 pointer-events-none" />
        <HeroGearBlueprintOverlay />

        <div className="relative z-10 px-4 sm:px-6 lg:px-8 py-12 lg:py-16 max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.45, ease: JITTER_EASE }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold tracking-wide shadow-xs"
            >
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
              PRODUCTION-GRADE MECHANICAL PLATFORM
            </motion.div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 leading-[1.12] tracking-tight font-tech">
              <TextReveal
                text="MECHANICAL DESIGN, VISUALIZED."
                highlightWords={['VISUALIZED.']}
                highlightClassName="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-cyan-600 to-indigo-600"
                delay={0.08}
                stagger={0.07}
              />
            </h1>

            <FadeIn delay={0.28} yOffset={12}>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Learn industrial mechanical design through interactive 3D WebGL models, engineering workflows, calculations, drawings, and ASME/ISO standards.
              </p>
            </FadeIn>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.38, ease: JITTER_EASE }}
              className="flex flex-wrap gap-3 pt-1"
            >
              <MagneticButton>
                <Link
                  to="/gear-lab"
                  className="px-6 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all shadow-sm hover:shadow-md flex items-center gap-2 text-sm group"
                >
                  <span>Enter 3D Gear Lab</span>
                  <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
                </Link>
              </MagneticButton>
              <MagneticButton>
                <Link
                  to="/workflow?tab=design-engineer"
                  className="px-6 py-3.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 hover:border-blue-300 font-bold rounded-xl transition-all shadow-xs text-sm inline-flex items-center"
                >
                  Explore Workflow Pipeline
                </Link>
              </MagneticButton>
            </motion.div>
          </div>

          {/* Hero Cinematic 3D Animation inside Lasak EDU Showcase Card */}
          <SlideReveal direction="left" delay={0.18} className="lg:col-span-6 w-full">
            <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-xl relative group">
              {/* Floating Engineering Callout Pill */}
              <motion.div
                initial={{ opacity: 0, y: -10, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.55, ease: JITTER_EASE }}
                className="hidden sm:flex items-center gap-2 absolute -top-3.5 right-6 z-20 px-3 py-1.5 rounded-lg bg-white border border-cyan-200 shadow-md text-[11px] font-mono text-slate-800"
              >
                <span className="w-2 h-2 rounded-full bg-teal-500 animate-pulse" />
                <span className="font-bold text-cyan-700">⌖ ⌀0.05</span>
                <span className="text-slate-400">|</span>
                <span className="font-semibold text-amber-700">A · B · C</span>
              </motion.div>

              <div className="w-full h-[360px] sm:h-[420px] lg:h-[460px] relative rounded-xl overflow-hidden bg-slate-950">
                <video
                  src="/hero-animation.mp4"
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-full h-full object-cover block transition-transform duration-700 group-hover:scale-[1.02]"
                />
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: 'linear-gradient(to top, rgba(15,23,42,0.45) 0%, transparent 45%)',
                  }}
                />
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] font-mono text-slate-200 bg-slate-900/75 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-white/10">
                  <span>3D Mechanical Assembly Simulation</span>
                  <span className="text-blue-400 font-semibold">Live WebGL &amp; CAD</span>
                </div>
              </div>
            </div>
          </SlideReveal>
        </div>
      </section>

      {/* Platform Highlights Strip */}
      <section className="py-10 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <StaggerContainer staggerDelay={0.05} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 text-center">
            {platformStats.map((stat) => (
              <StaggerItem key={stat.label}>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-white hover:shadow-sm transition-all duration-200">
                  <p className="text-xl sm:text-2xl font-black text-blue-600 font-tech">{stat.value}</p>
                  <p className="text-[11px] font-bold text-slate-600 mt-1 uppercase tracking-wider">{stat.label}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* Information Architecture Grid */}
      <section className="px-4 sm:px-6 lg:px-8 py-14 max-w-7xl mx-auto w-full space-y-8 flex-1">
        <FadeIn className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold uppercase tracking-wider mb-3">
              Engineering Modules
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 font-tech tracking-tight">
              Core Information Architecture
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Navigational modules derived directly from the mechanical engineering curriculum and industrial CAD/CAE workflows.
            </p>
          </div>
          <Link
            to="/topics"
            className="text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline shrink-0"
          >
            Browse All Topics →
          </Link>
        </FadeIn>

        <StaggerContainer staggerDelay={0.06} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {iaModules.map((item, idx) => (
            <StaggerItem key={idx} className="h-full">
              <AnimatedCard className="h-full p-6 rounded-2xl bg-white border border-slate-200 hover:border-blue-300 transition-colors duration-200 flex flex-col justify-between group shadow-sm hover:shadow-md">
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-md border ${item.badgeClass}`}>
                      {item.badge}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2 group-hover:text-blue-600 transition-colors font-tech">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-6">
                    {item.desc}
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-100">
                  <Link
                    to={item.link}
                    className="text-xs font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1.5"
                  >
                    <span>Explore Module</span>
                    <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
                  </Link>
                </div>
              </AnimatedCard>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </section>

      {/* Bottom CTA Section matching Lasak EDU */}
      <ScrollReveal className="py-14 bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-900 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <h2 className="text-2xl sm:text-3xl font-black font-tech tracking-tight">
            Ready to Explore the Design Engineering Pipeline?
          </h2>
          <p className="text-slate-200 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            Walk through all 11 industrial product development stages, inspect GD&amp;T callouts in 3D, or calculate ISO 286 shaft-hole tolerances in real time.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <MagneticButton>
              <Link
                to="/workflow?tab=design-engineer"
                className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-md transition-all text-sm inline-block"
              >
                Open Design Engineer Workflow
              </Link>
            </MagneticButton>
            <MagneticButton>
              <Link
                to="/standards/gdt"
                className="px-6 py-3 bg-white hover:bg-slate-100 text-slate-900 font-bold rounded-xl shadow-md transition-all text-sm inline-block"
              >
                Launch GD&amp;T 3D Fundamentals
              </Link>
            </MagneticButton>
          </div>
        </div>
      </ScrollReveal>

      <Footer />
    </div>
  );
}
