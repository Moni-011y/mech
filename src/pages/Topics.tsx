import { useState, useRef, useEffect } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import Navbar from '../components/Navigation/Navbar';
import Footer from '../components/Navigation/Footer';
import MechanicalViewer from '../components/MechanicalViewer/MechanicalViewer';
import DraftingKnowledgeHub from '../components/Drafting/DraftingKnowledgeHub';
import BomTypesSection from '../components/BOM/BomTypesSection';
import BomStandardsSection from '../components/BOM/BomStandardsSection';
import TitleBlockLearningSection from '../components/TitleBlock/TitleBlockLearningSection';
import EngineeringAnalysisSection from '../components/Analysis/EngineeringAnalysisSection';
import GearsHub from '../components/Gear/GearsHub';
import { BomAssemblyExplorer } from '../components/Topics/TopicVisuals';
import SheetMetalHub from '../components/SheetMetal/SheetMetalHub';
import SheetMetalFundamentals from '../components/SheetMetal/SheetMetalFundamentals';
import BendAllowancePage from '../components/SheetMetal/BendAllowancePage';
import BendDeductionPage from '../components/SheetMetal/BendDeductionPage';
import BendingRadiusPage from '../components/SheetMetal/BendingRadiusPage';
import FlatPatternPage from '../components/SheetMetal/FlatPatternPage';
import SolidWorksPage from '../components/SheetMetal/SolidWorksPage';
import IndustrialExamplesPage from '../components/SheetMetal/IndustrialExamplesPage';
import ExercisesPage from '../components/SheetMetal/ExercisesPage';
import PlmTopicCard from '../components/PLM/PlmTopicCard';
import PlmPage from '../components/PLM/PlmPage';
import PdmTopicCard from '../components/PDM/PdmTopicCard';
import PdmPage from '../components/PDM/PdmPage';

// Mini 3D Gear for the GEARS Card
function MiniGear3D() {
  const meshRef = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (meshRef.current) meshRef.current.rotation.y += delta * 0.8;
  });

  return (
    <group position={[0, 0, 0]}>
      <mesh ref={meshRef}>
        <cylinderGeometry args={[3, 3, 1.2, 24]} />
        <meshStandardMaterial color="#2563EB" metalness={0.8} roughness={0.2} />
      </mesh>
      {/* Gear teeth */}
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = (i / 12) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(angle) * 3.1, 0, Math.sin(angle) * 3.1]} rotation={[0, -angle, 0]}>
            <boxGeometry args={[0.3, 1.2, 0.5]} />
            <meshStandardMaterial color="#1D4ED8" metalness={0.9} roughness={0.1} />
          </mesh>
        );
      })}
    </group>
  );
}

export default function Topics() {
  const location = useLocation();
  const navigate = useNavigate();
  const pathname = location.pathname;

  // Gear Calculation Tool State
  const [calcModule, setCalcModule] = useState(2.5);
  const [calcTeeth1, setCalcTeeth1] = useState(20);
  const [calcTeeth2, setCalcTeeth2] = useState(60);
  const [calcRpmIn, setCalcRpmIn] = useState(1500);

  void setCalcModule; void setCalcTeeth1; void setCalcTeeth2; void setCalcRpmIn;

  const pitchDia1 = calcModule * calcTeeth1;
  const pitchDia2 = calcModule * calcTeeth2;
  const _centerDist = (pitchDia1 + pitchDia2) / 2;
  const gearRatio = calcTeeth2 / calcTeeth1;
  const _rpmOut = calcRpmIn / gearRatio;

  // Reveal topic sections as they scroll into view (BOM, Title Block, Analysis, Gears)
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    let io: IntersectionObserver | null = null;
    const t = window.setTimeout(() => {
      const els = Array.from(document.querySelectorAll<HTMLElement>('.tp-view section:not([id$="-hero"])'));
      io = new IntersectionObserver(
        (entries) => entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('tp-in');
            io?.unobserve(e.target);
          }
        }),
        { threshold: 0.05, rootMargin: '0px 0px -40px 0px' },
      );
      els.forEach((el) => {
        if (el.getBoundingClientRect().top < window.innerHeight) return; // already on screen: no fade
        el.classList.add('tp-reveal');
        io?.observe(el);
      });
    }, 60);
    return () => {
      window.clearTimeout(t);
      io?.disconnect();
    };
  }, [pathname]);

  // Render content based on active route path
  const isRoute = (path: string) => pathname === path || pathname.startsWith(path + '/');

  return (
    <div className="flex flex-col min-h-screen bg-background text-text-primary">
      <Navbar />

      {/* PLM uses the full page width; the other topics keep the centred column */}
      <main className={`${isRoute('/topics/plm') || isRoute('/topics/pdm') ? 'w-full px-3 sm:px-4' : 'max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8'} py-6 sm:py-8 space-y-8 flex-1`}>
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-2 text-xs font-mono text-slate-500">
          <Link to="/" className="hover:text-blue-600">HOME</Link>
          <span>/</span>
          <Link to="/topics" className="hover:text-blue-600 font-bold text-slate-800">TOPICS</Link>
          {pathname !== '/topics' && (
            <>
              <span>/</span>
              <span className="text-blue-600 uppercase font-bold">
                {pathname.replace('/topics/', '').replace(/\//g, ' ► ')}
              </span>
            </>
          )}
        </div>

        {/* Page Header (Only on /topics hub overview) */}
        {pathname === '/topics' && (
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold uppercase tracking-wider">
              Primary Textbook Curriculum &amp; Knowledge Base
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-tech">
              Mechanical Engineering Topics Hub
            </h1>
            <p className="text-sm sm:text-base text-slate-600 max-w-3xl">
              Derived directly from "Mechanical Industrial Book" &amp; "Gear Concepts Book". Explore drafting standards, BOM structures, Title Block studios, FEA analysis, and Gear mechanics.
            </p>
          </div>
        )}

        {/* TOPICS HUB INDEX OVERVIEW (Shown on /topics or as navigation cards) */}
        {pathname === '/topics' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Card 1: ENGINEERING DRAFTING */}
              <div
                onClick={() => navigate('/topics/engineering-drafting')}
                className="bg-white p-6 rounded-2xl border border-slate-200 hover:border-blue-300 transition-all cursor-pointer space-y-3 group shadow-sm hover:shadow-md flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-2xl p-2 rounded-xl bg-slate-50 border border-slate-200">📐</span>
                    <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 border border-blue-100">
                      CHAPTER 01
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition font-tech">
                    ENGINEERING DRAFTING
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Orthographic projections, isometric drawings, sectional views, detail drawings, and manufacturing assembly drawings.
                  </p>
                </div>
                <div className="text-xs font-bold text-blue-600 pt-3 flex items-center justify-between border-t border-slate-100">
                  <span>EXPLORE DRAFTING</span>
                  <span>→</span>
                </div>
              </div>

              {/* Card 2: BILL OF MATERIALS */}
              <div
                onClick={() => navigate('/topics/bom')}
                className="bg-white p-6 rounded-2xl border border-slate-200 hover:border-blue-300 transition-all cursor-pointer space-y-3 group shadow-sm hover:shadow-md flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-2xl p-2 rounded-xl bg-slate-50 border border-slate-200">📋</span>
                    <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 border border-blue-100">
                      TYPES &amp; STANDARDS
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition font-tech">
                    BILL OF MATERIALS (BOM)
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    EBOM vs MBOM hierarchy, single-level vs multi-level trees, ISO 7573 &amp; ASME Y14.34 formatting rules.
                  </p>
                </div>
                <div className="text-xs font-bold text-blue-600 pt-3 flex items-center justify-between border-t border-slate-100">
                  <span>EXPLORE BOM TYPES &amp; STANDARDS</span>
                  <span>→</span>
                </div>
              </div>

              {/* Card 3: TITLE BLOCK */}
              <div
                onClick={() => navigate('/topics/title-block')}
                className="bg-white p-6 rounded-2xl border border-slate-200 hover:border-blue-300 transition-all cursor-pointer space-y-3 group shadow-sm hover:shadow-md flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-2xl p-2 rounded-xl bg-slate-50 border border-slate-200">📄</span>
                    <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
                      ISO 7200 / ASME Y14.1
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition font-tech">
                    TITLE BLOCK STUDIO
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Interactive engineering blueprint title block generator with projection symbols, revisions, and scale specs.
                  </p>
                </div>
                <div className="text-xs font-bold text-blue-600 pt-3 flex items-center justify-between border-t border-slate-100">
                  <span>OPEN TITLE BLOCK EDITOR</span>
                  <span>→</span>
                </div>
              </div>

              {/* Card 4: ENGINEERING ANALYSIS */}
              <div
                onClick={() => navigate('/topics/engineering-analysis')}
                className="bg-white p-6 rounded-2xl border border-slate-200 hover:border-blue-300 transition-all cursor-pointer space-y-3 group shadow-sm hover:shadow-md flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-2xl p-2 rounded-xl bg-slate-50 border border-slate-200">📈</span>
                    <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-100">
                      FEA &amp; KINEMATICS
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition font-tech">
                    ENGINEERING ANALYSIS
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Finite Element Analysis (FEA) stress heatmaps, von Mises stress evaluation, Factor of Safety (FoS), and CFD flow dynamics.
                  </p>
                </div>
                <div className="text-xs font-bold text-blue-600 pt-3 flex items-center justify-between border-t border-slate-100">
                  <span>EXPLORE FEA ANALYSIS</span>
                  <span>→</span>
                </div>
              </div>

              {/* Card 5: GEARS (WITH MINI 3D GEAR PREVIEW) */}
              <div
                onClick={() => navigate('/topics/gears')}
                className="bg-white p-6 rounded-2xl border border-blue-300 shadow-md hover:border-blue-400 hover:shadow-lg transition-all cursor-pointer space-y-3 group flex flex-col justify-between relative overflow-hidden"
              >
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-2xl p-2 rounded-xl bg-blue-50 border border-blue-100">⚙️</span>
                    <span className="text-[10px] font-mono px-2.5 py-1 rounded-md bg-blue-600 text-white font-bold">
                      MINIATURE 3D MODEL
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-slate-900 group-hover:text-blue-600 transition font-tech">
                    GEARS ENGINEERING
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Terminology, 6 gear types (Spur, Helical, Bevel, Worm, Rack &amp; Pinion, Internal), speed calculations, and reverse engineering.
                  </p>
                </div>

                {/* Miniature 3D Viewport */}
                <div className="h-32 rounded-xl overflow-hidden border border-slate-200 my-2 bg-slate-950">
                  <MechanicalViewer>
                    <MiniGear3D />
                  </MechanicalViewer>
                </div>

                <div className="text-xs font-bold text-blue-600 pt-3 flex items-center justify-between border-t border-slate-100">
                  <span>OPEN GEARS HUB</span>
                  <span>→</span>
                </div>
              </div>

              {/* Card 6: SHEET METAL */}
              <div
                onClick={() => navigate('/topics/sheet-metal')}
                className="bg-white p-6 rounded-2xl border border-slate-200 hover:border-blue-300 transition-all cursor-pointer space-y-3 group shadow-sm hover:shadow-md flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-2xl p-2 rounded-xl bg-slate-50 border border-slate-200">✂️</span>
                    <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                      NEW · CHAPTERS 1–3
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition font-tech">SHEET METAL</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Fundamentals of sheet metal: materials, thickness, bending deformation, bend radius and angle, neutral axis, K-factor and flat patterns.
                  </p>
                </div>
                <div className="text-xs font-mono text-blue-600 font-semibold pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span>INTERACTIVE 3D MODULE</span>
                  <span>→</span>
                </div>
              </div>

              {/* Card 7: PRODUCT LIFECYCLE MANAGEMENT — sits directly below Sheet Metal */}
              <PlmTopicCard onOpen={() => navigate('/topics/plm')} className="md:col-start-2 lg:col-start-3" />

              {/* Card 8: PRODUCT DATA MANAGEMENT */}
              <PdmTopicCard onOpen={() => navigate('/topics/pdm')} />
            </div>
          </div>
        )}

        {/* 1. ENGINEERING DRAFTING VIEW */}
        {isRoute('/topics/engineering-drafting') && (
          <DraftingKnowledgeHub onBack={() => navigate('/topics')} />
        )}

        {/* 2. BILL OF MATERIALS (BOM) VIEW */}
        {isRoute('/topics/bom') && (
          <div className="tp-view tp-bom space-y-6">
            <div className="bg-surface p-6 sm:p-8 rounded-2xl border border-border space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 pb-4">
                <div>
                  <span className="text-xs font-mono text-accent font-bold">CHAPTER 01 • BOM STRUCTURE</span>
                  <h2 className="tp-title-sm">Bill of Materials (BOM)</h2>
                </div>
                <div className="flex gap-2 text-xs font-mono">
                  <Link
                    to="/topics/bom/types"
                    className={`px-3 py-1.5 rounded border font-bold transition ${
                      pathname === '/topics/bom/types'
                        ? 'bg-accent text-background border-accent shadow-sm'
                        : 'bg-surface-elevated border-border text-accent hover:border-accent'
                    }`}
                  >
                    BOM TYPES
                  </Link>
                  <Link
                    to="/topics/bom/standards"
                    className={`px-3 py-1.5 rounded border font-bold transition ${
                      pathname === '/topics/bom/standards'
                        ? 'bg-accent text-background border-accent shadow-sm'
                        : 'bg-surface-elevated border-border text-accent hover:border-accent'
                    }`}
                  >
                    BOM STANDARDS
                  </Link>
                </div>
              </div>

              {/* Sub-view: Types or Standards */}
              {pathname === '/topics/bom/types' ? (
                <BomTypesSection onBackToBom={() => navigate('/topics/bom')} />
              ) : pathname === '/topics/bom/standards' ? (
                <BomStandardsSection onBackToBom={() => navigate('/topics/bom')} />
              ) : (
                <div className="space-y-6">
                  <p className="text-xs text-text-secondary leading-relaxed">
                    Select BOM Types or Standards above to inspect textbook specification rules.
                  </p>
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                    <div className="lg:col-span-7">
                      <BomAssemblyExplorer />
                    </div>
                    <div className="lg:col-span-5 grid gap-4">
                      {[
                        {
                          to: '/topics/bom/types',
                          kicker: 'EBOM · MBOM · SERVICE BOM',
                          title: 'Types of Bill of Materials',
                          desc: 'Understand how engineering, manufacturing, and service teams organize product components throughout the product lifecycle.',
                        },
                        {
                          to: '/topics/bom/standards',
                          kicker: 'ASME Y14.34 · ISO 7573',
                          title: 'BOM Standards & Documentation',
                          desc: 'Understand the standards, documentation rules, and engineering practices that ensure accurate and consistent Bills of Materials.',
                        },
                      ].map((c) => (
                        <Link key={c.to} to={c.to} className="tp-link-card group">
                          <span className="tp-link-kicker">{c.kicker}</span>
                          <span className="tp-link-title">{c.title}</span>
                          <span className="tp-link-desc">{c.desc}</span>
                          <span className="tp-link-go">Open <span className="transition-transform group-hover:translate-x-1">→</span></span>
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. TITLE BLOCK VIEW */}
        {isRoute('/topics/title-block') && (
          <div className="tp-view tp-titleblock">
            <TitleBlockLearningSection onBackToTopics={() => navigate('/topics')} />
          </div>
        )}

        {/* 4. ENGINEERING ANALYSIS VIEW */}
        {isRoute('/topics/engineering-analysis') && (
          <div className="tp-view tp-analysis">
            <EngineeringAnalysisSection onBack={() => navigate('/topics')} />
          </div>
        )}

        {/* 5. GEARS HUB & SUBTOPICS VIEW */}
        {isRoute('/topics/gears') && (
          <div className="tp-view tp-gears">
            <GearsHub onBackToTopics={() => navigate('/topics')} />
          </div>
        )}

        {/* 7. PRODUCT LIFECYCLE MANAGEMENT VIEW */}
        {isRoute('/topics/plm') && <PlmPage />}

        {/* 8. PRODUCT DATA MANAGEMENT VIEW */}
        {isRoute('/topics/pdm') && <PdmPage />}

        {/* 6. SHEET METAL VIEW */}
        {isRoute('/topics/sheet-metal') &&
          (isRoute('/topics/sheet-metal/bend-allowance') ? (
            <BendAllowancePage />
          ) : isRoute('/topics/sheet-metal/bend-deduction') ? (
            <BendDeductionPage />
          ) : isRoute('/topics/sheet-metal/bending-radius') ? (
            <BendingRadiusPage />
          ) : isRoute('/topics/sheet-metal/flat-pattern') ? (
            <FlatPatternPage />
          ) : isRoute('/topics/sheet-metal/solidworks') ? (
            <SolidWorksPage />
          ) : isRoute('/topics/sheet-metal/industrial-examples') ? (
            <IndustrialExamplesPage />
          ) : isRoute('/topics/sheet-metal/exercises') ? (
            <ExercisesPage />
          ) : isRoute('/topics/sheet-metal/fundamentals') ? (
            <SheetMetalFundamentals />
          ) : (
            <SheetMetalHub />
          ))}
      </main>

      <Footer />
    </div>
  );
}
