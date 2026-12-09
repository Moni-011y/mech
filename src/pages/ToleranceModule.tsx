import GeometricToleranceSection from '../components/Tolerance/Geometric/GeometricToleranceSection';
import { useState, useRef, useCallback, useLayoutEffect, useEffect, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import * as THREE from 'three';
import {
  BookOpen, Scale, LayoutGrid, ClipboardList, Box, BarChart3, Settings2, PlayCircle, PenLine,
  FlaskConical, ChevronRight, GraduationCap, ArrowRight,
} from 'lucide-react';
import Navbar from '../components/Navigation/Navbar';
import Footer from '../components/Navigation/Footer';
import {
  Chapter9CoreSection,
  DimensionalToleranceTypesSection,
  DimVsGeomSection,
  GeneralToleranceSection,
} from '../components/Tolerance/Chapter9ToleranceSections';

// ─────────────────────────────────────────────
// 3D SHAFT + HOLE MODEL
// ─────────────────────────────────────────────
function ShaftHoleModel({
  holeUpper, holeLower,
  shaftUpper, shaftLower,
  actualShaft, actualHole,
}: {
  holeUpper: number; holeLower: number;
  shaftUpper: number; shaftLower: number;
  actualShaft: number; actualHole: number;
}) {
  void shaftUpper; void shaftLower;
  const shaftRef = useRef<THREE.Group>(null!);
  useFrame((state) => {
    if (shaftRef.current) {
      shaftRef.current.rotation.y = state.clock.elapsedTime * 0.4;
    }
  });

  const nominalHoleR = 0.8;
  const holeR = nominalHoleR + (actualHole - 50) * 0.05;
  const shaftR = nominalHoleR - 0.05 + (actualShaft - 49.98) * 0.05;
  const clearance = holeR - shaftR;
  const isInterference = clearance < 0;
  const isTransition = Math.abs(clearance) < 0.005;

  const fitColor = isTransition ? '#f59e0b' : isInterference ? '#ef4444' : '#14b8a6';
  const fitLabel = isTransition ? 'TRANSITION FIT' : isInterference ? 'INTERFERENCE FIT' : 'CLEARANCE FIT';

  return (
    <group>
      {/* HOLE (outer transparent ring) */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[holeR + 0.4, holeR + 0.4, 2.5, 32]} />
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.4} transparent opacity={0.7} />
      </mesh>
      {/* Hole bore */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[holeR, holeR, 2.5, 32]} />
        <meshStandardMaterial color="#0f172a" transparent opacity={0.9} />
      </mesh>
      {/* Tolerance zone cylinders */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[nominalHoleR + (holeUpper - 50) * 0.05 + 0.002, nominalHoleR + (holeUpper - 50) * 0.05 + 0.002, 2.6, 32]} />
        <meshStandardMaterial color="#6366f1" transparent opacity={0.12} wireframe />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[nominalHoleR + (holeLower - 50) * 0.05, nominalHoleR + (holeLower - 50) * 0.05, 2.6, 32]} />
        <meshStandardMaterial color="#6366f1" transparent opacity={0.10} wireframe />
      </mesh>

      {/* SHAFT */}
      <group ref={shaftRef}>
        <mesh position={[0, 0, 0]} castShadow>
          <cylinderGeometry args={[shaftR, shaftR, 4, 32]} />
          <meshStandardMaterial color={fitColor} metalness={0.85} roughness={0.2} />
        </mesh>
      </group>

      {/* Clearance gap visual */}
      {!isInterference && clearance > 0.01 && (
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[holeR, holeR, 0.05, 32]} />
          <meshStandardMaterial color="#14b8a6" transparent opacity={0.5} />
        </mesh>
      )}

      {/* Labels */}
      <Text position={[0, 2.2, 0]} fontSize={0.22} color={fitColor} font={undefined}>{fitLabel}</Text>
      <Text position={[0, -2.2, 0]} fontSize={0.16} color="#94a3b8" font={undefined}>
        {`Clearance: ${(clearance * 20).toFixed(3)} mm`}
      </Text>
      <Text position={[-1.5, 0, 0]} fontSize={0.14} color="#6366f1" font={undefined}>HOLE</Text>
      <Text position={[1.2, 0, 0]} fontSize={0.14} color={fitColor} font={undefined}>SHAFT</Text>
    </group>
  );
}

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
// TOLERANCE ZONE SVG DIAGRAM
// ─────────────────────────────────────────────
function ToleranceDiagram({
  nominal, upper, lower, actual, label
}: {
  nominal: number; upper: number; lower: number; actual: number; label: string;
}) {
  const range = upper - lower;
  const inTol = actual >= lower && actual <= upper;
  const pct = range > 0 ? Math.max(0, Math.min(100, ((actual - lower) / range) * 100)) : 50;

  const pctNominal = range > 0 ? ((nominal - lower) / range) * 100 : 50;

  return (
    <div className="bg-surface border border-border rounded-xl p-5 space-y-4">
      <h4 className="text-xs font-mono font-bold text-accent uppercase tracking-widest">{label} — TOLERANCE ZONE DIAGRAM</h4>

      {/* Vertical tolerance bar */}
      <div className="flex items-start gap-6">
        <div className="relative w-8 flex-shrink-0" style={{ height: 200 }}>
          {/* Zone fill */}
          <div className="absolute left-1/2 -translate-x-1/2 w-3 bg-accent/20 border border-accent/40 rounded" style={{ top: 10, height: 160 }} />
          {/* Nominal line */}
          <div className="absolute left-0 w-8 h-0.5 bg-text-secondary/60" style={{ top: 10 + (1 - pctNominal / 100) * 160 - 1 }} />
          {/* Upper limit */}
          <div className="absolute left-0 w-8 h-0.5 bg-accent" style={{ top: 10 }} />
          {/* Lower limit */}
          <div className="absolute left-0 w-8 h-0.5 bg-accent" style={{ top: 170 }} />
          {/* Actual marker */}
          <div
            className={`absolute left-0 w-8 h-1 rounded transition-all ${inTol ? 'bg-emerald-600' : 'bg-red-600'}`}
            style={{ top: 10 + (1 - pct / 100) * 160 - 2 }}
          />
        </div>

        {/* Labels */}
        <div className="relative flex-1" style={{ height: 200 }}>
          <div className="absolute text-xs font-mono text-blue-600 font-bold" style={{ top: 2 }}>{upper.toFixed(3)} mm — UPPER LIMIT</div>
          <div className="absolute text-xs font-mono text-slate-500" style={{ top: 10 + (1 - pctNominal / 100) * 160 - 8 }}>{nominal.toFixed(3)} mm — NOMINAL</div>
          <div className="absolute text-xs font-mono text-blue-600 font-bold" style={{ top: 162 }}>{lower.toFixed(3)} mm — LOWER LIMIT</div>
          <div
            className={`absolute text-xs font-mono font-bold transition-all ${inTol ? 'text-emerald-700' : 'text-red-700'}`}
            style={{ top: Math.max(8, Math.min(150, 10 + (1 - pct / 100) * 160 - 8)) }}
          >
            ◄ {actual.toFixed(3)} mm — ACTUAL {inTol ? '✓ IN TOLERANCE' : '✗ OUT OF TOLERANCE'}
          </div>
        </div>
      </div>

      <div className={`text-center text-sm font-bold py-2 rounded-lg border ${inTol ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
        {inTol ? '✓ WITHIN TOLERANCE' : '✗ OUT OF TOLERANCE'}
        <span className="text-xs font-mono text-slate-600 ml-2">
          Tolerance = {(upper - lower).toFixed(3)} mm
        </span>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// VIDEO PLACEHOLDER
// ─────────────────────────────────────────────
const TOL_VIDEOS = [
  { id: 1, title: 'What is Tolerance?', desc: 'Introduction to dimensional tolerance — why manufacturing variation is inevitable and how engineering controls it.', duration: '7 min', concepts: ['Definition', 'Why tolerance exists', 'Cost vs tolerance'] },
  { id: 2, title: 'Nominal, Upper and Lower Limits', desc: 'Understanding the three key dimension values and how they define the tolerance zone.', duration: '8 min', concepts: ['Nominal size', 'Upper limit', 'Lower limit'] },
  { id: 3, title: 'Tolerance Zones', desc: 'How to visualize and calculate tolerance zones in engineering drawings.', duration: '9 min', concepts: ['Tolerance zone', 'Bilateral tolerance', 'Unilateral tolerance'] },
  { id: 4, title: 'Clearance and Interference', desc: 'Shaft and hole relationships — clearance fits, interference fits, and transition fits.', duration: '11 min', concepts: ['Clearance fit', 'Interference fit', 'Transition fit'] },
  { id: 5, title: 'Reading Engineering Dimensions', desc: 'How to interpret ±, +/−, and limit-format dimension callouts on engineering drawings.', duration: '8 min', concepts: ['Bilateral tolerance', 'Limit dimensioning', 'ISO vs ASME'] },
  { id: 6, title: 'Tolerance in Manufacturing', desc: 'How tolerance affects manufacturing process selection, cost, and quality control.', duration: '12 min', concepts: ['Process capability', 'Cost relationship', 'SPC basics'] },
];

function VideoCard({ v }: { v: typeof TOL_VIDEOS[0] }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-blue-300 hover:shadow-md transition group shadow-sm">
      <div className="bg-slate-950 h-32 flex flex-col items-center justify-center gap-2 border-b border-slate-200 relative">
        <div className="w-11 h-11 rounded-full bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 text-lg">▶</div>
        <span className="text-[10px] font-mono text-slate-400">Video source will be added.</span>
        <span className="absolute top-2 right-2 text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200">{v.duration}</span>
      </div>
      <div className="p-4">
        <div className="text-[10px] font-mono font-bold text-blue-600 mb-1">VIDEO {String(v.id).padStart(2, '0')}</div>
        <h4 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition">{v.title}</h4>
        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{v.desc}</p>
        <div className="flex flex-wrap gap-1 mt-2">
          {v.concepts.map((c) => (
            <span key={c} className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100">{c}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// PRACTICE EXERCISES
// ─────────────────────────────────────────────
type PracticeQ = {
  nominal: number; upper: number; lower: number; actual: number;
  q: string;
};

function generateQuestions(): PracticeQ[] {
  return [
    { nominal: 20.00, upper: 20.00, lower: 19.98, actual: 19.99, q: 'A shaft: Nominal=20.00 mm, Upper=20.00 mm, Lower=19.98 mm. Is 19.99 mm acceptable?' },
    { nominal: 50.00, upper: 50.02, lower: 50.00, actual: 50.03, q: 'A hole: Nominal=50.00 mm, Upper=50.02 mm, Lower=50.00 mm. Is 50.03 mm acceptable?' },
    { nominal: 25.00, upper: 25.05, lower: 24.95, actual: 24.97, q: 'A shaft: Nominal=25.00 mm, Tolerance ±0.05 mm. Is 24.97 mm acceptable?' },
    { nominal: 12.00, upper: 12.02, lower: 11.98, actual: 12.025, q: 'A bore: Nominal=12.00 mm, Upper=12.02 mm, Lower=11.98 mm. Is 12.025 mm acceptable?' },
    { nominal: 80.00, upper: 80.04, lower: 79.97, actual: 79.98, q: 'A journal: Nominal=80.00 mm, Upper=80.04 mm, Lower=79.97 mm. Is 79.98 mm acceptable?' },
  ];
}

function PracticeSection() {
  const questions = generateQuestions();
  const [qi, setQi] = useState(0);
  const [answered, setAnswered] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const q = questions[qi];
  const correct = q.actual >= q.lower && q.actual <= q.upper;

  const answer = useCallback((choice: boolean) => {
    setAnswered(choice);
    if (choice === correct) setScore((s) => s + 1);
  }, [correct]);

  const next = useCallback(() => {
    if (qi + 1 >= questions.length) setDone(true);
    else { setQi((i) => i + 1); setAnswered(null); }
  }, [qi, questions.length]);

  const reset = useCallback(() => { setQi(0); setAnswered(null); setScore(0); setDone(false); }, []);

  return (
    <div className="bg-surface border border-border rounded-xl p-5 space-y-4">
      {done ? (
        <div className="text-center py-8 space-y-4">
          <div className="text-4xl">📏</div>
          <div className="text-xl font-black text-accent">{score}/{questions.length} CORRECT</div>
          <p className="text-text-secondary text-sm">{score === questions.length ? 'Perfect! You understand tolerance zones.' : 'Review the examples above and try again.'}</p>
          <button onClick={reset} className="px-6 py-2 rounded-lg bg-accent text-background font-bold text-sm hover:bg-accent/90 transition">RETRY</button>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono text-text-secondary">QUESTION {qi + 1} / {questions.length}</span>
            <span className="text-[10px] font-mono text-accent">SCORE: {score}</span>
          </div>
          <div className="h-1.5 bg-surface-elevated rounded-full overflow-hidden">
            <div className="h-full bg-accent transition-all" style={{ width: `${(qi / questions.length) * 100}%` }} />
          </div>
          {/* Question */}
          <div className="bg-surface-elevated border border-border rounded-lg p-4">
            <p className="text-sm text-accent font-semibold">{q.q}</p>
            <div className="grid grid-cols-3 gap-2 mt-3 text-xs font-mono">
              <div className="bg-surface rounded p-2 text-center">
                <div className="text-text-secondary mb-0.5">LOWER</div>
                <div className="text-text-primary font-bold">{q.lower.toFixed(3)} mm</div>
              </div>
              <div className="bg-surface rounded p-2 text-center border border-accent/30">
                <div className="text-text-secondary mb-0.5">NOMINAL</div>
                <div className="text-accent font-bold">{q.nominal.toFixed(3)} mm</div>
              </div>
              <div className="bg-surface rounded p-2 text-center">
                <div className="text-text-secondary mb-0.5">UPPER</div>
                <div className="text-text-primary font-bold">{q.upper.toFixed(3)} mm</div>
              </div>
            </div>
            <div className="mt-3 text-center text-sm font-mono text-text-secondary">
              Measured: <span className="text-text-primary font-bold">{q.actual.toFixed(3)} mm</span>
            </div>
          </div>

          {answered === null ? (
            <div className="flex gap-3">
              <button onClick={() => answer(true)} className="flex-1 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-sm hover:bg-emerald-100 transition">✓ YES — ACCEPTABLE</button>
              <button onClick={() => answer(false)} className="flex-1 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-bold text-sm hover:bg-red-100 transition">✗ NO — REJECT</button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className={`p-4 rounded-xl border ${answered === correct ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
                <div className={`text-sm font-bold mb-2 ${answered === correct ? 'text-emerald-700' : 'text-red-700'}`}>
                  {answered === correct ? '✓ CORRECT' : '✗ INCORRECT'}
                </div>
                <div className="text-xs font-mono text-slate-600 space-y-1">
                  <div>Actual: <span className="text-slate-900 font-semibold">{q.actual.toFixed(3)} mm</span></div>
                  <div>Range: <span className="text-slate-900 font-semibold">{q.lower.toFixed(3)} — {q.upper.toFixed(3)} mm</span></div>
                  <div>Tolerance: <span className="text-slate-900 font-semibold">{(q.upper - q.lower).toFixed(3)} mm</span></div>
                  <div className={`font-bold mt-2 ${correct ? 'text-emerald-700' : 'text-red-700'}`}>
                    {correct
                      ? `${q.actual.toFixed(3)} ≥ ${q.lower.toFixed(3)} AND ${q.actual.toFixed(3)} ≤ ${q.upper.toFixed(3)} → WITHIN TOLERANCE`
                      : `${q.actual.toFixed(3)} is outside [${q.lower.toFixed(3)}, ${q.upper.toFixed(3)}] → OUT OF TOLERANCE`
                    }
                  </div>
                </div>
              </div>
              <button onClick={next} className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-700 transition">
                {qi + 1 >= questions.length ? 'SEE RESULTS' : 'NEXT QUESTION →'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// 3D VIEWER WRAPPER
// ─────────────────────────────────────────────
function Viewer3D({ children, height = 360 }: { children: React.ReactNode; height?: number }) {
  return (
    <div style={{ height }} className="w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 relative shadow-sm">
      <Canvas camera={{ position: [3.5, 2, 4], fov: 45 }} shadows gl={{ antialias: true }}>
        <ambientLight intensity={0.4} />
        <directionalLight position={[5, 8, 5]} intensity={1.2} castShadow />
        <pointLight position={[-4, 4, -4]} intensity={0.4} color="#2563EB" />
        <Suspense fallback={null}>
          {children}
        </Suspense>
        <OrbitControls makeDefault enablePan enableZoom enableRotate />
        <gridHelper args={[8, 16, '#1e293b', '#0f172a']} />
      </Canvas>
      <div className="absolute top-2.5 left-2.5 text-[10px] font-mono text-blue-300 bg-slate-900/85 border border-slate-700 px-2.5 py-1 rounded-md">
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
  { id: 'lab', label: '3D Shaft/Hole Lab', icon: Box, color: 'text-blue-600', group: 'EXPLORE' },
  { id: 'diagram', label: 'Tolerance Diagram', icon: BarChart3, color: 'text-slate-600', group: 'EXPLORE' },
  { id: 'fits', label: 'Fits Animation', icon: Settings2, color: 'text-violet-600', group: 'EXPLORE' },
  { id: 'videos', label: 'Video Learning', icon: PlayCircle, color: 'text-red-500', group: 'PRACTICE' },
  { id: 'practice', label: 'Practice Exercises', icon: PenLine, color: 'text-amber-600', group: 'PRACTICE' },
];

const LESSON_GROUPS = [
  { key: 'LEARN', label: '01 · LEARN', icon: BookOpen },
  { key: 'EXPLORE', label: '02 · EXPLORE', icon: FlaskConical },
  { key: 'PRACTICE', label: '03 · PRACTICE', icon: PlayCircle },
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

  // Hole parameters
  const [holeNominal] = useState(50.00);
  const [holeUpper, setHoleUpper] = useState(50.02);
  const [holeLower, setHoleLower] = useState(50.00);
  const [actualHole, setActualHole] = useState(50.01);

  // Shaft parameters
  const [shaftNominal] = useState(49.98);
  const [shaftUpper, setShaftUpper] = useState(50.00);
  const [shaftLower, setShaftLower] = useState(49.98);
  const [actualShaft, setActualShaft] = useState(49.99);

  // Fits mode
  const [fitMode, setFitMode] = useState<'clearance' | 'transition' | 'interference'>('clearance');

  // Derived values
  const maxClearance = holeUpper - shaftLower;
  const minClearance = holeLower - shaftUpper;
  const fitType = minClearance > 0 ? 'CLEARANCE FIT' : maxClearance < 0 ? 'INTERFERENCE FIT' : 'TRANSITION FIT';
  const fitColor = fitType === 'CLEARANCE FIT' ? '#14b8a6' : fitType === 'INTERFERENCE FIT' ? '#ef4444' : '#f59e0b';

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

          {/* ── 3D SHAFT / HOLE LAB ── */}
          {activeLesson === 'lab' && (
            <section className="space-y-6">
              <div>
                <h2 className="text-xl font-black text-text-primary tracking-wide">3D SHAFT / HOLE LAB</h2>
                <p className="text-sm text-text-secondary mt-1">Adjust hole and shaft dimensions to visualize clearance, transition, and interference fits in 3D.</p>
              </div>

              {/* Derived values display */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'MAX CLEARANCE', val: maxClearance.toFixed(3) + ' mm', color: '#14b8a6' },
                  { label: 'MIN CLEARANCE', val: minClearance.toFixed(3) + ' mm', color: minClearance < 0 ? '#ef4444' : '#14b8a6' },
                  { label: 'FIT TYPE', val: fitType, color: fitColor },
                  { label: 'HOLE TOLERANCE', val: (holeUpper - holeLower).toFixed(3) + ' mm', color: '#6366f1' },
                ].map((item) => (
                  <div key={item.label} className="bg-surface border border-border rounded-lg p-3 text-center">
                    <div className="text-[9px] font-mono text-text-secondary mb-1">{item.label}</div>
                    <div className="text-sm font-bold font-mono" style={{ color: item.color }}>{item.val}</div>
                  </div>
                ))}
              </div>

              {/* Parameter controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {/* HOLE */}
                <div className="bg-surface border border-border rounded-xl p-4 space-y-3">
                  <h3 className="text-xs font-mono font-bold text-accent tracking-widest">HOLE Ø {holeNominal.toFixed(2)} mm</h3>
                  <div>
                    <div className="flex justify-between text-[10px] font-mono text-text-secondary mb-1">
                      <span>UPPER LIMIT</span><span className="text-accent">{holeUpper.toFixed(3)} mm</span>
                    </div>
                    <input type="range" min={50.00} max={50.06} step={0.001} value={holeUpper} onChange={(e) => setHoleUpper(+e.target.value)} className="w-full accent-teal-400" />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] font-mono text-text-secondary mb-1">
                      <span>LOWER LIMIT</span><span className="text-accent">{holeLower.toFixed(3)} mm</span>
                    </div>
                    <input type="range" min={49.97} max={50.00} step={0.001} value={holeLower} onChange={(e) => setHoleLower(+e.target.value)} className="w-full accent-teal-400" />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] font-mono text-text-secondary mb-1">
                      <span>ACTUAL HOLE</span><span className={actualHole >= holeLower && actualHole <= holeUpper ? 'text-emerald-400' : 'text-red-400'}>{actualHole.toFixed(3)} mm</span>
                    </div>
                    <input type="range" min={49.97} max={50.06} step={0.001} value={actualHole} onChange={(e) => setActualHole(+e.target.value)} className="w-full accent-teal-400" />
                  </div>
                </div>

                {/* SHAFT */}
                <div className="bg-surface border border-border rounded-xl p-4 space-y-3">
                  <h3 className="text-xs font-mono font-bold text-accent tracking-widest">SHAFT Ø {shaftNominal.toFixed(2)} mm</h3>
                  <div>
                    <div className="flex justify-between text-[10px] font-mono text-text-secondary mb-1">
                      <span>UPPER LIMIT</span><span className="text-accent">{shaftUpper.toFixed(3)} mm</span>
                    </div>
                    <input type="range" min={49.97} max={50.04} step={0.001} value={shaftUpper} onChange={(e) => setShaftUpper(+e.target.value)} className="w-full accent-teal-400" />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] font-mono text-text-secondary mb-1">
                      <span>LOWER LIMIT</span><span className="text-accent">{shaftLower.toFixed(3)} mm</span>
                    </div>
                    <input type="range" min={49.94} max={50.00} step={0.001} value={shaftLower} onChange={(e) => setShaftLower(+e.target.value)} className="w-full accent-teal-400" />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] font-mono text-text-secondary mb-1">
                      <span>ACTUAL SHAFT</span><span className={actualShaft >= shaftLower && actualShaft <= shaftUpper ? 'text-emerald-400' : 'text-red-400'}>{actualShaft.toFixed(3)} mm</span>
                    </div>
                    <input type="range" min={49.94} max={50.04} step={0.001} value={actualShaft} onChange={(e) => setActualShaft(+e.target.value)} className="w-full accent-teal-400" />
                  </div>
                </div>
              </div>

              <Viewer3D height={380}>
                <ShaftHoleModel
                  holeUpper={holeUpper} holeLower={holeLower}
                  shaftUpper={shaftUpper} shaftLower={shaftLower}
                  actualShaft={actualShaft} actualHole={actualHole}
                />
              </Viewer3D>
            </section>
          )}

          {/* ── TOLERANCE DIAGRAM ── */}
          {activeLesson === 'diagram' && (
            <section className="space-y-6">
              <div>
                <h2 className="text-xl font-black text-text-primary tracking-wide">TOLERANCE ZONE DIAGRAM</h2>
                <p className="text-sm text-text-secondary mt-1">Interactive tolerance zone visualization for hole and shaft. Move the "ACTUAL" sliders to see whether the part is in or out of tolerance.</p>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <ToleranceDiagram
                    nominal={50.00} upper={50.025} lower={49.99}
                    actual={actualHole}
                    label="HOLE"
                  />
                  <div>
                    <div className="flex justify-between text-[10px] font-mono text-text-secondary mb-1">
                      <span>DRAG ACTUAL HOLE SIZE</span><span className="text-accent">{actualHole.toFixed(3)} mm</span>
                    </div>
                    <input type="range" min={49.96} max={50.06} step={0.001} value={actualHole} onChange={(e) => setActualHole(+e.target.value)} className="w-full accent-teal-400" />
                  </div>
                </div>
                <div className="space-y-4">
                  <ToleranceDiagram
                    nominal={49.98} upper={50.00} lower={49.975}
                    actual={actualShaft}
                    label="SHAFT"
                  />
                  <div>
                    <div className="flex justify-between text-[10px] font-mono text-text-secondary mb-1">
                      <span>DRAG ACTUAL SHAFT SIZE</span><span className="text-accent">{actualShaft.toFixed(3)} mm</span>
                    </div>
                    <input type="range" min={49.94} max={50.04} step={0.001} value={actualShaft} onChange={(e) => setActualShaft(+e.target.value)} className="w-full accent-teal-400" />
                  </div>
                </div>
              </div>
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

          {/* ── VIDEOS ── */}
          {activeLesson === 'videos' && (
            <section className="space-y-6">
              <div>
                <h2 className="text-xl font-black text-slate-900 tracking-wide font-tech">VIDEO LEARNING</h2>
                <p className="text-sm text-slate-600 mt-1">Six comprehensive lessons covering dimensional tolerance theory and application.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {TOL_VIDEOS.map((v) => <VideoCard key={v.id} v={v} />)}
              </div>
            </section>
          )}

          {/* ── PRACTICE ── */}
          {activeLesson === 'practice' && (
            <section className="space-y-6">
              <div>
                <h2 className="text-xl font-black text-slate-900 tracking-wide font-tech">PRACTICE EXERCISES</h2>
                <p className="text-sm text-slate-600 mt-1">Is the measured dimension within tolerance? Work through each engineering scenario.</p>
              </div>
              <PracticeSection />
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
