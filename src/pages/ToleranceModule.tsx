import GeometricToleranceSection from '../components/Tolerance/Geometric/GeometricToleranceSection';
import { useState, useRef, useCallback, useLayoutEffect, useEffect, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, Text } from '@react-three/drei';
import * as THREE from 'three';
import {
  BookOpen, Scale, LayoutGrid, ClipboardList, Settings2,
  FlaskConical, ChevronRight, GraduationCap, ArrowRight, Calculator,
} from 'lucide-react';
import ToleranceCalculatorSection from '../components/Tolerance/Calculator/ToleranceCalculatorSection';
import Navbar from '../components/Navigation/Navbar';
import Footer from '../components/Navigation/Footer';
import {
  Chapter9CoreSection,
  DimensionalToleranceTypesSection,
  DimVsGeomSection,
  GeneralToleranceSection,
} from '../components/Tolerance/Chapter9ToleranceSections';

// ─────────────────────────────────────────────
// SHAFT ENTRY ANIMATION MODEL
// ─────────────────────────────────────────────
function ShaftEntryAnimation({ mode }: { mode: 'clearance' | 'transition' | 'interference' }) {
  const shaftRef = useRef<THREE.Group>(null!);
  useFrame((state) => {
    if (!shaftRef.current) return;
    const t = state.clock.elapsedTime;
    // Oscillate shaft in/out of hole
    shaftRef.current.position.y = Math.sin(t * 0.7) * 1.2;
    if (mode === 'interference') shaftRef.current.position.y = Math.sin(t * 0.5) * 0.3;
    if (mode === 'clearance') shaftRef.current.position.y = Math.sin(t * 0.8) * 1.5;
  });

  const colors = { clearance: '#14b8a6', transition: '#f59e0b', interference: '#ef4444' };
  const holeR = 0.8;
  const shaftR = mode === 'clearance' ? 0.65 : mode === 'transition' ? 0.79 : 0.87;

  return (
    <group>
      {/* Hole body */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[holeR + 0.5, holeR + 0.5, 2.5, 32]} />
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.4} transparent opacity={0.75} />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[holeR, holeR, 2.5, 32]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      {/* Moving shaft */}
      <group ref={shaftRef}>
        <mesh castShadow>
          <cylinderGeometry args={[shaftR, shaftR, 3.5, 32]} />
          <meshStandardMaterial color={colors[mode]} metalness={0.9} roughness={0.15} />
        </mesh>
        <Text position={[0, 2.0, 0]} fontSize={0.2} color={colors[mode]} font={undefined}>{mode.toUpperCase()} FIT</Text>
      </group>
    </group>
  );
}

// ─────────────────────────────────────────────
// 3D VIEWER WRAPPER
// ─────────────────────────────────────────────
function Viewer3D({ children, height = 360 }: { children: React.ReactNode; height?: number }) {
  return (
    <div
      style={{ height }}
      className="w-full rounded-2xl overflow-hidden border border-sky-200 bg-gradient-to-b from-[#f4f9ff] via-[#e8f2ff] to-[#d7e8fb] relative shadow-sm"
    >
      <Canvas camera={{ position: [4.6, 2.8, 5.6], fov: 45 }} shadows gl={{ antialias: true, alpha: true }}>
        <ambientLight intensity={0.75} />
        <directionalLight position={[5, 8, 5]} intensity={1.5} castShadow />
        <directionalLight position={[-4, 3, -2]} intensity={0.5} color="#dbeafe" />
        <pointLight position={[-4, 4, -4]} intensity={0.4} color="#2563EB" />
        <Suspense fallback={null}>
          {/* soft studio reflections so the metal parts read as steel on a light background */}
          <Environment resolution={128} frames={1}>
            <color attach="background" args={['#b8c9de']} />
            <Lightformer form="rect" intensity={2.4} position={[0, 6, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[14, 14, 1]} />
            <Lightformer form="rect" intensity={2.2} position={[0, 2, 6]} scale={[12, 2, 1]} />
            <Lightformer form="rect" intensity={1.4} position={[-6, 2, 0]} rotation={[0, Math.PI / 2, 0]} scale={[8, 3, 1]} />
            <Lightformer form="rect" intensity={1.2} position={[6, 1, -2]} rotation={[0, -Math.PI / 2, 0]} scale={[8, 3, 1]} color="#dbeafe" />
          </Environment>
          {children}
        </Suspense>
        <OrbitControls makeDefault enablePan enableZoom={false} enableRotate />
        <gridHelper args={[8, 16, '#93c5fd', '#cfe1f7']} />
      </Canvas>
      <div className="absolute top-2.5 left-2.5 text-[10px] font-mono text-blue-700 bg-white/85 border border-blue-200 shadow-sm px-2.5 py-1 rounded-md">
        INTERACTIVE 3D · DRAG TO ORBIT
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────
const LESSONS = [
  { id: 'ch9-core', label: 'Tolerance Core', icon: BookOpen, color: 'text-blue-600', group: 'LEARN' },
  { id: 'types', label: 'Dimensional Tolerance', icon: Scale, color: 'text-amber-600', group: 'LEARN' },
  { id: 'dim-vs-geom', label: 'Geometrical Tolerance', icon: LayoutGrid, color: 'text-blue-600', group: 'LEARN' },
  { id: 'general-tol', label: 'General Tolerance Standards', icon: ClipboardList, color: 'text-slate-500', group: 'LEARN' },
  { id: 'fits', label: 'Fits Animation', icon: Settings2, color: 'text-violet-600', group: 'EXPLORE' },
  { id: 'calculator', label: 'Tolerance Calculator', icon: Calculator, color: 'text-blue-600', group: 'TOOLS' },
];

const LESSON_GROUPS = [
  { key: 'LEARN', label: '01 · LEARN', icon: BookOpen },
  { key: 'EXPLORE', label: '02 · EXPLORE', icon: FlaskConical },
  { key: 'TOOLS', label: '03 · TOOLS', icon: Calculator },
];

export default function ToleranceModule() {
  // returning from the Equal / Unequal lesson pages lands on the Dimensional Tolerance lesson (?lesson=types)
  const initialLesson = (() => {
    const l = new URLSearchParams(window.location.search).get('lesson');
    return LESSONS.some((x) => x.id === l) ? (l as string) : 'ch9-core';
  })();
  const [activeLesson, setActiveLesson] = useState(initialLesson);
  const [navHeight, setNavHeight] = useState(0);

  useLayoutEffect(() => {
    const el = document.querySelector('header');
    if (!el) return;
    const update = () => setNavHeight(el.getBoundingClientRect().height);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const footerRef = useRef<HTMLDivElement>(null);
  // how many px of the footer are currently on screen — the sidebar's bottom edge rises by this
  // amount so the menu always runs from the header down to the top of the footer, never overlapping it
  const [footerOverlap, setFooterOverlap] = useState(0);

  useEffect(() => {
    const update = () => {
      const el = footerRef.current;
      if (!el) return;
      const overlap = Math.max(0, window.innerHeight - el.getBoundingClientRect().top);
      setFooterOverlap((prev) => (prev === overlap ? prev : overlap));
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      observer.disconnect();
    };
  }, []);

  const [visitedLessons, setVisitedLessons] = useState<Set<string>>(() => new Set(['ch9-core', initialLesson]));

  const selectLesson = useCallback((id: string) => {
    setActiveLesson(id);
    setVisitedLessons((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
  }, []);

  // jump to the Types of Dimensional Tolerance section when arriving with a #hash
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;
    const t = window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }), 150);
    return () => window.clearTimeout(t);
  }, []);

  const progressPct = Math.round((visitedLessons.size / LESSONS.length) * 100);

  // Fits mode
  const [fitMode, setFitMode] = useState<'clearance' | 'transition' | 'interference'>('clearance');

  return (
    <div className="min-h-screen flex flex-col bg-background text-text-primary">
      <Navbar />

      {/* Sidebar — truly fixed flush to the left edge of the viewport; never scrolls, only the page content scrolls */}
      <div
        className="hidden lg:block fixed left-0 w-72 z-20"
        style={{ top: navHeight, bottom: footerOverlap }}
      >
        <div className="h-full overflow-y-auto flex flex-col rounded-r-[20px] border border-l-0 border-slate-200 shadow-[0_18px_40px_-20px_rgba(15,23,42,0.25)] bg-white">
            {/* Header box */}
            <div className="bg-gradient-to-br from-blue-700 to-blue-600 rounded-t-[20px] px-5 pt-5 pb-5">
              <div className="text-[10px] font-bold text-blue-200 uppercase tracking-[0.18em]">Chapter 09</div>
              <div className="text-white font-extrabold text-2xl leading-tight mt-1">Tolerance</div>
              <div className="text-blue-100/85 text-xs mt-0.5">Engineering Standards</div>
            </div>

            {/* Progress */}
            <div className="px-5 pt-4 pb-1">
              <div className="flex items-center gap-3">
                <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full rounded-full bg-blue-600 transition-all duration-500" style={{ width: `${progressPct}%` }} />
                </div>
                <span className="text-[11px] font-semibold text-slate-500 shrink-0">{progressPct}% Complete</span>
              </div>
            </div>

            {/* Grouped navigation */}
            <nav className="px-3 pb-3 pt-2 space-y-4 flex-1">
              {LESSON_GROUPS.map((group) => {
                const GroupIcon = group.icon;
                return (
                  <div key={group.key}>
                    <div className="flex items-center gap-1.5 px-2 mb-1 text-[10.5px] font-bold text-slate-400 uppercase tracking-[0.1em]">
                      <GroupIcon size={13} strokeWidth={2.4} />
                      {group.label}
                    </div>
                    <div className="space-y-0.5">
                      {LESSONS.filter((l) => l.group === group.key).map((l) => {
                        const active = activeLesson === l.id;
                        const Icon = l.icon;
                        return (
                          <button
                            key={l.id}
                            onClick={() => selectLesson(l.id)}
                            style={
                              active
                                ? {
                                    // stacked offset shadows read as a solid slab of thickness — the item looks extruded out of the card
                                    boxShadow:
                                      '1px 1px 0 #c7dafc, 2px 2px 0 #b4cdfb, 3px 3px 0 #a0c0f9, 4px 4px 0 #8cb2f7, 7px 9px 16px -4px rgba(37,99,235,0.35)',
                                  }
                                : undefined
                            }
                            className={`relative w-full text-left pl-3 pr-2.5 py-2.5 rounded-lg text-[13px] flex items-center gap-2.5 border transition-all duration-300 ease-out ${
                              active
                                ? 'bg-gradient-to-br from-white to-blue-50 border-blue-300 font-bold text-blue-800 -translate-x-0.5 -translate-y-0.5 scale-[1.02]'
                                : 'border-transparent font-medium text-slate-700 hover:bg-slate-50 hover:-translate-y-px hover:shadow-md'
                            }`}
                          >
                            {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-blue-600" />}
                            <Icon size={16} strokeWidth={2} className={`shrink-0 ${active ? 'text-blue-600' : l.color}`} />
                            <span className="flex-1 truncate">{l.label}</span>
                            <ChevronRight size={14} className={`shrink-0 ${active ? 'text-blue-500' : 'text-slate-300'}`} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </nav>

            {/* Footer CTA */}
            <div className="mx-3 mb-3 rounded-2xl bg-blue-50 border border-blue-100 p-3.5">
              <button
                onClick={() => selectLesson(LESSONS[0].id)}
                className="w-full flex items-center gap-3 text-left"
              >
                <span className="flex items-center justify-center h-9 w-9 rounded-full bg-white border border-blue-200 text-blue-600 shrink-0">
                  <GraduationCap size={18} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[13px] font-bold text-slate-900">Learn. Explore. Apply.</span>
                  <span className="block text-[11px] text-slate-500 truncate">Master Tolerance with Interactive Learning</span>
                </span>
                <span className="flex items-center justify-center h-8 w-8 rounded-full bg-blue-600 text-white shrink-0">
                  <ArrowRight size={15} />
                </span>
              </button>
            </div>
          </div>
        </div>

      {/* Page content — offset past the fixed sidebar on desktop */}
      <div className="lg:pl-72">
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 flex flex-col lg:flex-row gap-6 flex-1">
        {/* Mobile tabs */}
        <div className="lg:hidden flex gap-2 overflow-x-auto pb-2 w-full">
          {LESSONS.map((l) => {
            const active = activeLesson === l.id;
            const Icon = l.icon;
            return (
              <button
                key={l.id}
                onClick={() => selectLesson(l.id)}
                className={`shrink-0 px-3 py-2 rounded-xl text-xs font-bold transition-all duration-300 flex items-center gap-1.5 border ${
                  active
                    ? 'bg-blue-600 text-white border-blue-600 -translate-y-0.5 shadow-[0_1px_0_#1d4ed8,0_2px_0_#1d4ed8,0_3px_0_#1e40af,0_4px_0_#1e40af,0_8px_12px_-2px_rgba(37,99,235,0.45)]'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                <Icon size={14} className={active ? 'text-white' : l.color} />
                <span>{l.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        <main className="flex-1 min-w-0 space-y-8">

          {/* ── CHAPTER 9 CORE & INTRODUCTION ── */}
          {activeLesson === 'ch9-core' && (
            <section className="space-y-8">
              <Chapter9CoreSection />
            </section>
          )}

          {/* ── TYPES OF DIMENSIONAL TOLERANCE ── */}
          {activeLesson === 'types' && (
            <section className="space-y-6">
              <DimensionalToleranceTypesSection />
            </section>
          )}

          {/* ── DIMENSIONAL VS GEOMETRIC (GD&T) ── */}
          {activeLesson === 'dim-vs-geom' && (
            <section className="space-y-6">
              <GeometricToleranceSection />
              <div className="pt-4">
                <DimVsGeomSection />
              </div>
            </section>
          )}

          {/* ── GENERAL TOLERANCE (TITLE BLOCK) ── */}
          {activeLesson === 'general-tol' && (
            <section className="space-y-6">
              <GeneralToleranceSection />
            </section>
          )}

          {/* ── FITS ANIMATION ── */}
          {activeLesson === 'fits' && (
            <section className="space-y-6">
              <div>
                <h2 className="text-xl font-black text-text-primary tracking-wide">SHAFT & HOLE FIT ANIMATION</h2>
                <p className="text-sm text-text-secondary mt-1">Animate shaft entering a hole for each fit condition. Select a fit type:</p>
              </div>
              <div className="flex flex-wrap gap-3">
                {(['clearance', 'transition', 'interference'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setFitMode(m)}
                    className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider border transition ${
                      fitMode === m
                        ? m === 'clearance' ? 'bg-blue-50 border-blue-500 text-blue-700'
                          : m === 'transition' ? 'bg-amber-50 border-amber-500 text-amber-700'
                          : 'bg-red-50 border-red-500 text-red-700'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-blue-300'
                    }`}
                  >
                    {m.replace('-', ' ')} FIT
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                  <div className="text-blue-700 font-bold mb-1">CLEARANCE FIT</div>
                  <div className="text-slate-600">Shaft is always smaller than hole. Free sliding movement. Minimum clearance &gt; 0.</div>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                  <div className="text-amber-700 font-bold mb-1">TRANSITION FIT</div>
                  <div className="text-slate-600">May result in clearance or interference depending on actual sizes. Locating fits.</div>
                </div>
                <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                  <div className="text-red-700 font-bold mb-1">INTERFERENCE FIT</div>
                  <div className="text-slate-600">Shaft is always larger than hole. Requires force or heat to assemble. Maximum clearance &lt; 0.</div>
                </div>
              </div>

              <Viewer3D height={400}>
                <ShaftEntryAnimation mode={fitMode} />
              </Viewer3D>
            </section>
          )}

          {/* ── TOLERANCE CALCULATOR ── */}
          {activeLesson === 'calculator' && (
            <section className="space-y-6">
              <ToleranceCalculatorSection />
            </section>
          )}

        </main>
      </div>
      </div>

      <div ref={footerRef}>
        <Footer />
      </div>
    </div>
  );
}
