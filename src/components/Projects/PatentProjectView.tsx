import { useState, useRef } from 'react';
import type { CSSProperties } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Accessibility, ArrowRight, Award, ChevronLeft, ChevronRight, FileCheck2, Gauge, Hammer, Landmark, Lightbulb, PenTool,
  Scale, ShieldCheck, Sparkles, Stamp, Target, Workflow,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Caption, IconTile, Reveal, SectionHeader } from './ProjectLayoutKit';
import ProjectHeroBanner from './ProjectHeroBanner';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import MechanicalViewer from '../MechanicalViewer/MechanicalViewer';
import SpecializedWheelchairVideoPlayer from './SpecializedWheelchairVideoPlayer';

// 3D Wheelchair Model based strictly on book's features
function Wheelchair3D({ activeFeature }: { activeFeature: string | null }) {
  const wheelLeftRef = useRef<THREE.Group>(null);
  const wheelRightRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (wheelLeftRef.current && wheelRightRef.current) {
      wheelLeftRef.current.rotation.z += delta * 0.5;
      wheelRightRef.current.rotation.z += delta * 0.5;
    }
  });

  return (
    <group position={[0, -2, 0]}>
      {/* Tubular Main Frame Structure */}
      <group>
        {/* Seat Base Bar */}
        <mesh position={[0, 2, 0]}>
          <boxGeometry args={[4, 0.4, 4]} />
          <meshStandardMaterial color={activeFeature === 'Ergonomic Design' ? '#38BDF8' : '#334155'} />
        </mesh>

        {/* Backrest Frame */}
        <mesh position={[0, 4.5, -1.9]}>
          <boxGeometry args={[3.8, 4.5, 0.3]} />
          <meshStandardMaterial color={activeFeature === 'Ergonomic Design' ? '#38BDF8' : '#1E293B'} />
        </mesh>

        {/* Armrests */}
        <mesh position={[-2.1, 3.2, 0]}>
          <boxGeometry args={[0.3, 0.4, 3.5]} />
          <meshStandardMaterial color="#64748B" />
        </mesh>
        <mesh position={[2.1, 3.2, 0]}>
          <boxGeometry args={[0.3, 0.4, 3.5]} />
          <meshStandardMaterial color="#64748B" />
        </mesh>
      </group>

      {/* Main Drive Wheels (Left & Right) */}
      <group ref={wheelLeftRef} position={[-2.4, 2, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[2.5, 0.2, 16, 32]} />
          <meshStandardMaterial color="#0F172A" roughness={0.9} />
        </mesh>
        {/* Spokes */}
        {Array.from({ length: 8 }).map((_, i) => (
          <mesh key={i} rotation={[0, 0, (i / 8) * Math.PI]}>
            <cylinderGeometry args={[0.05, 0.05, 5, 8]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.9} />
          </mesh>
        ))}
      </group>

      <group ref={wheelRightRef} position={[2.4, 2, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[2.5, 0.2, 16, 32]} />
          <meshStandardMaterial color="#0F172A" roughness={0.9} />
        </mesh>
        {/* Spokes */}
        {Array.from({ length: 8 }).map((_, i) => (
          <mesh key={i} rotation={[0, 0, (i / 8) * Math.PI]}>
            <cylinderGeometry args={[0.05, 0.05, 5, 8]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.9} />
          </mesh>
        ))}
      </group>

      {/* Front Swivel Caster Wheels */}
      <mesh position={[-1.5, 0.6, 2.2]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.6, 0.6, 0.3, 16]} />
        <meshStandardMaterial color="#475569" />
      </mesh>
      <mesh position={[1.5, 0.6, 2.2]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.6, 0.6, 0.3, 16]} />
        <meshStandardMaterial color="#475569" />
      </mesh>

      {/* Foldable Structure Hinge Bar */}
      <mesh position={[0, 1.2, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.2, 0.2, 4.2, 16]} />
        <meshStandardMaterial color={activeFeature === 'Foldable Structure' ? '#F59E0B' : '#16B8A6'} />
      </mesh>

      {/* Feature Callout Labels */}
      {activeFeature && (
        <Html position={[0, 6, 0]} center>
          <div className="bg-surface-elevated/95 border border-accent text-accent px-3 py-1.5 rounded-lg text-xs font-mono font-bold shadow-2xl whitespace-nowrap">
            🎯 FEATURE HIGHLIGHT: {activeFeature}
          </div>
        </Html>
      )}
    </group>
  );
}

const STAGE_ICONS: LucideIcon[] = [Target, Lightbulb, PenTool, Hammer, Gauge, FileCheck2];

/* parts called out on the patent drawing (reference numerals, patent-sheet style) */
const DRAWING_PARTS = [
  { ref: '10', name: 'Tubular main frame' },
  { ref: '12', name: 'Rear drive wheel' },
  { ref: '14', name: 'Front swivel caster' },
  { ref: '16', name: 'Foldable X-linkage' },
  { ref: '18', name: 'Ergonomic backrest' },
  { ref: '20', name: 'Single-hand brake lever' },
];

/** key IP terms, all taken from this chapter's content */
const IP_TERMS = [
  { term: 'Patent', text: 'Legal right granted to an inventor for a unique and innovative product or process.' },
  { term: 'Claims', text: 'Legal scope of IP protection.' },
  { term: 'Prior Art Search', text: 'Novelty vs existing patents check.' },
  { term: '20 Years', text: 'Exclusivity from filing date for a granted patent.' },
];

function PatentDrawingIllustration() {
  const [hover, setHover] = useState<string | null>(null);
  const ink = '#1e293b';
  const hl = (ref: string) => (hover === ref ? 'var(--color-accent)' : ink);
  const w = (ref: string) => (hover === ref ? 3 : 1.6);

  return (
    <div className="re-illustration relative overflow-hidden rounded-[28px] px-4 py-7 sm:px-8 sm:py-9">
      <div className="relative mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="re-eyebrow">INVENTION → PROTECTED IP</span>
          <h3 className="mt-2 text-[clamp(1.215rem,2.16vw,1.575rem)] font-black text-slate-900">From a mechanical invention to a patent drawing</h3>
        </div>
        <span className="font-mono text-[11.5px] font-semibold text-slate-500">Hover a reference numeral to trace the part</span>
      </div>

      <div className="relative grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* patent drawing sheet */}
        <motion.figure
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="relative rounded-2xl border border-slate-300 bg-white p-3 shadow-[0_18px_40px_-28px_rgba(15,23,42,.6)] sm:p-4"
        >
          <div className="flex items-center justify-between border-b border-dashed border-slate-300 px-1 pb-2 font-mono text-[12px] font-semibold text-slate-500">
            <span>U.S. / IPO STYLE DRAWING SHEET</span>
            <span>Sheet 1 of 3</span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_200px]">
            <svg viewBox="0 0 300 230" className="h-auto w-full" role="img" aria-label="Patent-style side view drawing of the specialized wheelchair with reference numerals">
              <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                {/* 12 rear wheel */}
                <g stroke={hl('12')} strokeWidth={w('12')}>
                  <circle cx="185" cy="160" r="52" />
                  <circle cx="185" cy="160" r="44" strokeDasharray="2 3" />
                  <circle cx="185" cy="160" r="5" />
                  {Array.from({ length: 8 }).map((_, i) => {
                    const a = (i / 8) * Math.PI * 2;
                    return <line key={i} x1={185 + Math.cos(a) * 5} y1={160 + Math.sin(a) * 5} x2={185 + Math.cos(a) * 44} y2={160 + Math.sin(a) * 44} strokeWidth=".8" />;
                  })}
                </g>
                {/* 14 front caster */}
                <g stroke={hl('14')} strokeWidth={w('14')}>
                  <circle cx="82" cy="200" r="12" />
                  <path d="M82 200 L88 182 L92 176" />
                </g>
                {/* 10 frame: seat rail, front post, footrest */}
                <g stroke={hl('10')} strokeWidth={w('10')}>
                  <path d="M92 124 H200" />
                  <path d="M96 124 L92 176" />
                  <path d="M92 176 L68 182 H54" />
                  <path d="M200 124 L190 160" />
                </g>
                {/* 16 foldable X-linkage */}
                <g stroke={hl('16')} strokeWidth={w('16')} strokeDasharray={hover === '16' ? undefined : '0'}>
                  <path d="M112 128 L168 170" />
                  <path d="M168 128 L112 170" />
                  <circle cx="140" cy="149" r="3" fill={hover === '16' ? 'var(--color-accent)' : '#fff'} />
                </g>
                {/* 18 backrest + push handle */}
                <g stroke={hl('18')} strokeWidth={w('18')}>
                  <path d="M200 124 L214 46" />
                  <path d="M214 46 L236 40" />
                  <path d="M203 108 Q190 86 206 62" strokeDasharray="3 2" />
                </g>
                {/* 20 armrest + brake lever */}
                <g stroke={hl('20')} strokeWidth={w('20')}>
                  <path d="M114 104 H198" />
                  <path d="M120 104 L118 124" />
                  <path d="M170 104 L162 88" />
                  <circle cx="161" cy="86" r="3" />
                </g>
                {/* ground line */}
                <path d="M30 213 H270" stroke="#94a3b8" strokeWidth="1" />
              </g>
              {/* reference numerals with leaders */}
              {[
                { ref: '10', x: 60, y: 120, tx: 96, ty: 124 },
                { ref: '12', x: 262, y: 150, tx: 236, ty: 160 },
                { ref: '14', x: 48, y: 204, tx: 70, ty: 200 },
                { ref: '16', x: 130, y: 196, tx: 140, ty: 162 },
                { ref: '18', x: 250, y: 80, tx: 210, ty: 70 },
                { ref: '20', x: 140, y: 74, tx: 160, ty: 86 },
              ].map((n) => (
                <g key={n.ref} onMouseEnter={() => setHover(n.ref)} onMouseLeave={() => setHover(null)} className="cursor-pointer">
                  <path d={`M${n.x} ${n.y} Q${(n.x + n.tx) / 2} ${n.y - 8} ${n.tx} ${n.ty}`} fill="none" stroke={hover === n.ref ? 'var(--color-accent)' : '#64748b'} strokeWidth="1" />
                  <circle cx={n.x} cy={n.y} r="10" fill={hover === n.ref ? 'var(--color-accent)' : '#fff'} stroke={hover === n.ref ? 'var(--color-accent)' : '#64748b'} />
                  <text x={n.x} y={n.y + 3.5} textAnchor="middle" fontSize="10" fontWeight="800" fontFamily="ui-monospace, monospace" fill={hover === n.ref ? '#fff' : ink}>{n.ref}</text>
                </g>
              ))}
              <text x="150" y="228" textAnchor="middle" fontSize="11" fontWeight="800" fontFamily="ui-serif, Georgia, serif" fill={ink}>FIG. 1</text>
            </svg>

            {/* legend */}
            <ul className="space-y-1.5 self-center">
              {DRAWING_PARTS.map((p) => (
                <li key={p.ref}>
                  <button
                    onMouseEnter={() => setHover(p.ref)}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(p.ref)}
                    onBlur={() => setHover(null)}
                    onClick={() => setHover((h) => (h === p.ref ? null : p.ref))}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-[13.5px] transition ${hover === p.ref ? 'bg-[color-mix(in_srgb,var(--color-accent)_10%,white)] text-slate-900' : 'text-slate-600 hover:bg-slate-50'}`}
                  >
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[11px] font-black ${hover === p.ref ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-white' : 'border-slate-300 text-slate-700'}`}>{p.ref}</span>
                    <span className="font-semibold">{p.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </motion.figure>

        {/* IP terms document card */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.12 }}
          className="pt-doc relative flex flex-col p-5 sm:p-6"
        >
          <div className="mb-4 flex items-center gap-3 border-b border-slate-200 pb-4">
            <span className="re-head-icon flex !h-12 !w-12"><Scale className="h-6 w-6" /></span>
            <div>
              <div className="text-[12.5px] font-bold uppercase tracking-[0.16em] text-[var(--color-accent)]">Key IP terminology</div>
              <div className="text-[clamp(0.99rem,1.26vw,1.125rem)] font-black text-slate-900">What protects the invention</div>
            </div>
          </div>
          <dl className="space-y-3.5">
            {IP_TERMS.map((t, i) => (
              <motion.div
                key={t.term}
                initial={{ opacity: 0, x: 10 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: 0.2 + i * 0.08 }}
                className="flex items-start gap-3"
              >
                <ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-[var(--color-accent)]" />
                <div>
                  <dt className="text-[clamp(0.918rem,1.125vw,1.012rem)] font-extrabold text-slate-900">{t.term}</dt>
                  <dd className="text-[clamp(0.882rem,0.99vw,0.956rem)] leading-snug text-slate-600">{t.text}</dd>
                </div>
              </motion.div>
            ))}
          </dl>
          <div className="mt-auto pt-5">
            <div className="flex items-center gap-2 rounded-xl border border-dashed border-[color-mix(in_srgb,var(--color-accent)_45%,transparent)] bg-[color-mix(in_srgb,var(--color-accent)_6%,white)] px-3 py-2 font-mono text-[11.5px] font-bold text-[var(--color-accent)]">
              <Stamp className="h-4 w-4" /> Indian Patent Office (IPO) / USPTO
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default function PatentProjectView() {
  const [activeStage, setActiveStage] = useState(0);
  const [selectedFeature, setSelectedFeature] = useState<string | null>('Ergonomic Design');
  const [selectedImportance, setSelectedImportance] = useState(0);
  const [selectedBenefit, setSelectedBenefit] = useState(0);
  const [displayMode, setDisplayMode] = useState<'video' | '3d'>('video');

  const patentImportance = [
    {
      title: 'Innovation',
      icon: '💡',
      tag: 'PILLAR 01',
      tagColor: 'text-yellow-400',
      tagBg: 'bg-yellow-400/10 border-yellow-400/30',
      desc: 'Encouraging novel technical solutions for unsolved physical mobility challenges.',
      detail: 'Patents incentivize engineers and designers to solve real unmet needs with new mechanical approaches — rather than copying existing solutions. The patent protection period gives inventors a window to commercialize their innovation exclusively.',
    },
    {
      title: 'Research',
      icon: '🔬',
      tag: 'PILLAR 02',
      tagColor: 'text-sky-400',
      tagBg: 'bg-sky-400/10 border-sky-400/30',
      desc: 'Fostering deep mechanical study, material testing, and kinematic analysis.',
      detail: 'Filing a patent requires rigorous documentation of research findings, including material selection justifications, mechanical analysis, and performance test data — deepening the engineering body of knowledge.',
    },
    {
      title: 'New Product Development',
      icon: '⚙️',
      tag: 'PILLAR 03',
      tagColor: 'text-emerald-400',
      tagBg: 'bg-emerald-400/10 border-emerald-400/30',
      desc: 'Converting laboratory concepts into validated industrial assemblies.',
      detail: 'Patent projects bridge the gap between academic ideation and market-ready products. The structured 6-stage process (Problem → Concept → Design → Prototype → Test → File) ensures the idea reaches commercial viability.',
    },
    {
      title: 'Commercialization',
      icon: '📈',
      tag: 'PILLAR 04',
      tagColor: 'text-violet-400',
      tagBg: 'bg-violet-400/10 border-violet-400/30',
      desc: 'Securing legal exclusivity to safely invest in mass manufacturing.',
      detail: 'Without patent protection, competitors can replicate an innovative product immediately after market launch. A granted patent provides 20 years of exclusivity — enabling the inventor to recoup R&D investment through licensing or direct sales.',
    },
  ];

  const patentProcessStages = [
    { num: '01', title: 'PROBLEM IDENTIFICATION', action: 'Unmet Mobility Need', detail: 'Identify mobility constraints in standard wheelchairs on unpaved terrain.' },
    { num: '02', title: 'CONCEPT DEVELOPMENT', action: 'Ideation & Skewed Geometry', detail: 'Formulate foldable linkage mechanism and ergonomic seating angles.' },
    { num: '03', title: 'DESIGN DEVELOPMENT', action: '3D CAD & Kinematics', detail: 'Build 3D assembly model in SOLIDWORKS, checking pivot clearances and stability.' },
    { num: '04', title: 'PROTOTYPE DEVELOPMENT', action: 'Physical Fabrication', detail: 'Fabricate functional prototype using lightweight alloy tubing and quick-release pins.' },
    { num: '05', title: 'TESTING', action: 'Load & Ergonomic Trial', detail: 'Perform static payload test, drop test, and user comfort trials.' },
    { num: '06', title: 'PATENT FILING', action: 'IP Protection', detail: 'Prepare patent specifications, claims, and orthographic drawings for IP office submission.' },
  ];

  const wheelchairFeatures = [
    { name: 'Ergonomic Design', desc: 'Optimized posture support and lumbar seating angle reducing user fatigue.' },
    { name: 'Foldable Structure', desc: 'Compact folding linkage for easy transport inside compact vehicle trunks.' },
    { name: 'Improved Stability', desc: 'Wider wheelbase center of gravity preventing backward tipping on inclines.' },
    { name: 'User-Friendly Mechanism', desc: 'Intuitive single-lever braking and smooth quick-release wheel locks.' },
  ];

  const patentBenefits = [
    {
      title: 'Intellectual Property Protection',
      icon: '🛡️',
      tag: 'BENEFIT 01',
      tagColor: 'text-emerald-400',
      tagBg: 'bg-emerald-400/10 border-emerald-400/30',
      desc: 'Exclusive legal right to manufacture and market the unique design.',
      detail: 'A granted patent legally prevents any third party from manufacturing, selling, or importing the patented product without the inventor\'s written permission — enforceable in a court of law for 20 years from filing date.',
    },
    {
      title: 'Competitive Advantage',
      icon: '🏆',
      tag: 'BENEFIT 02',
      tagColor: 'text-sky-400',
      tagBg: 'bg-sky-400/10 border-sky-400/30',
      desc: 'Prevents competitors from copying proprietary folding and ergonomic mechanisms.',
      detail: 'Competitors are legally blocked from replicating the patented wheelchair folding linkage, ergonomic seat geometry, or quick-release mechanisms — creating a sustained market lead that cannot be simply copied.',
    },
    {
      title: 'Revenue Generation',
      icon: '💰',
      tag: 'BENEFIT 03',
      tagColor: 'text-amber-400',
      tagBg: 'bg-amber-400/10 border-amber-400/30',
      desc: 'Licensing opportunities to international medical device manufacturers.',
      detail: 'The patent holder can license manufacturing rights to international medical device companies in exchange for royalties — generating passive revenue without managing large-scale production directly.',
    },
    {
      title: 'Brand Value',
      icon: '⭐',
      tag: 'BENEFIT 04',
      tagColor: 'text-violet-400',
      tagBg: 'bg-violet-400/10 border-violet-400/30',
      desc: 'Establishes technical leadership and brand trust in medical equipment engineering.',
      detail: 'Holding patents publicly signals innovation leadership. Healthcare procurement teams and distributors prefer suppliers with patented IP — recognizing them as technically advanced and committed to product quality.',
    },
  ];

  const pillar = patentImportance[selectedImportance];
  const stage = patentProcessStages[activeStage];
  const benefit = patentBenefits[selectedBenefit];

  return (
    <div className="re-view space-y-16 sm:space-y-20" style={{ '--color-accent': '#0891b2' } as CSSProperties}>
      {/* Header Banner */}
      <Reveal>
        <ProjectHeroBanner
          num="03"
          chapter="TEXTBOOK CHAPTER 04 • PROJECT 03"
          title="PATENT PROJECT DEVELOPMENT"
          tagline="Specialized Wheelchair Development & IP Protection"
          size="lg"
        >
          <strong className="text-text-primary font-bold">Textbook Definition:</strong> A <span className="rf-hl">patent</span> is a <span className="rf-hl">legal right</span> granted to an inventor for a unique and innovative product or process.
        </ProjectHeroBanner>
      </Reveal>

      {/* Visual: patent drawing sheet of the invention */}
      <Reveal>
        <PatentDrawingIllustration />
      </Reveal>

      {/* PATENT PROJECT IMPORTANCE */}
      <section className="space-y-7">
        <SectionHeader
          eyebrow="FOUR PILLARS OF PATENT DEVELOPMENT"
          title="Importance of Patent Projects"
          subtitle="Select a pillar to expand its industrial context."
          icon={Landmark}
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {patentImportance.map((item, idx) => {
            const isActive = selectedImportance === idx;
            return (
              <Reveal key={item.title} delay={idx * 0.06}>
                <button
                  onClick={() => setSelectedImportance(idx)}
                  className={`re-card relative flex h-full w-full flex-col gap-4 overflow-hidden rounded-3xl border p-6 text-left ${isActive ? 're-card-active' : ''}`}
                >
                  <span className="re-card-watermark">{String(idx + 1).padStart(2, '0')}</span>
                  <div className="relative flex items-start justify-between gap-2">
                    <IconTile size="lg">{item.icon}</IconTile>
                    <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[12px] font-bold ${item.tagColor.replace('-400', '-600')} ${item.tagBg}`}>{item.tag}</span>
                  </div>
                  <div className="relative flex-1">
                    <h3 className="text-[clamp(1.08rem,1.44vw,1.238rem)] font-black text-slate-900">{item.title}</h3>
                    <p className="mt-2 text-[clamp(0.956rem,1.125vw,1.035rem)] leading-relaxed text-slate-600">{item.desc}</p>
                  </div>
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
            key={selectedImportance}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28 }}
            className="re-detail flex flex-col gap-5 rounded-3xl p-6 sm:flex-row sm:items-start sm:p-8"
          >
            <IconTile size="xl">{pillar.icon}</IconTile>
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="text-[clamp(1.215rem,1.98vw,1.575rem)] font-black text-slate-900">{pillar.title}</h3>
                <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[12px] font-bold ${pillar.tagColor.replace('-400', '-600')} ${pillar.tagBg}`}>{pillar.tag}</span>
              </div>
              <p className="text-[clamp(0.956rem,1.215vw,1.125rem)] leading-[1.8] text-slate-700">{pillar.detail}</p>
            </div>
          </motion.div>
        </AnimatePresence>
      </section>

      {/* PATENT DEVELOPMENT PROCESS */}
      <section className="space-y-7">
        <SectionHeader eyebrow="6-STAGE WORKFLOW" title="Patent Development Process" icon={Workflow} />

        {/* horizontal stepper with connecting line */}
        <Reveal>
          <div className="-mx-1 overflow-x-auto px-1 pb-2 [scrollbar-width:thin]">
            <ol className="relative grid min-w-[780px] grid-cols-6 gap-2">
              <span aria-hidden className="absolute left-[8.3%] right-[8.3%] top-[26px] h-[3px] rounded-full bg-slate-200" />
              <span
                aria-hidden
                className="absolute left-[8.3%] top-[26px] h-[3px] rounded-full bg-[var(--color-accent)] transition-all duration-500"
                style={{ width: `${(activeStage / (patentProcessStages.length - 1)) * 83.4}%` }}
              />
              {patentProcessStages.map((st, idx) => {
                const isActive = activeStage === idx;
                const done = idx < activeStage;
                const Icon = STAGE_ICONS[idx];
                return (
                  <li key={st.num}>
                    <button onClick={() => setActiveStage(idx)} className="group flex w-full flex-col items-center gap-2 px-1 text-center">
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
                      <span className={`text-[clamp(0.828rem,0.918vw,0.9rem)] font-extrabold leading-snug ${isActive ? 'text-slate-900' : 'text-slate-600'}`}>{st.title}</span>
                      <span className="text-[12px] leading-snug text-slate-500">{st.action}</span>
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
            key={activeStage}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28 }}
            className="re-detail relative space-y-6 overflow-hidden rounded-3xl p-6 sm:p-8"
          >
            <span className="re-detail-num">{stage.num}</span>
            <div className="relative grid grid-cols-1 gap-4 border-b border-slate-200 pb-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-end">
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <span className="re-chip">STAGE {stage.num} DETAILS</span>
                  <span className="text-[12.5px] font-semibold text-slate-400">{activeStage + 1} of {patentProcessStages.length}</span>
                </div>
                <h3 className="text-[clamp(1.26rem,2.16vw,1.665rem)] font-black leading-tight text-slate-900">{stage.title}</h3>
              </div>
              <p className="text-[clamp(0.956rem,1.215vw,1.125rem)] leading-[1.7] text-slate-700">
                <strong className="font-bold text-[var(--color-accent)]">{stage.action}</strong> — {stage.detail}
              </p>
            </div>

            <div className="relative">
              {/* Stage 01 – Problem Identification */}
              {activeStage === 0 && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {[
                    { label: 'Real-World Need', icon: '🎯', detail: 'Standard wheelchairs lack stability on uneven terrain, causing user discomfort and tipping risk.' },
                    { label: 'User Study', icon: '👥', detail: 'Interviews with patients and physiotherapists reveal ergonomic pain points and unmet mobility needs.' },
                    { label: 'Gap Analysis', icon: '📊', detail: 'Market analysis confirms no existing product combines foldability with all-terrain stability at an accessible price.' },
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

              {/* Stage 02 – Concept Development */}
              {activeStage === 1 && (
                <div className="space-y-4">
                  <h4 className="re-subhead">Innovative Concepts Generated</h4>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {[
                      { concept: 'Foldable X-Linkage Frame', desc: 'Scissor-type folding mechanism reduces packed width to 28 cm for vehicle transport.' },
                      { concept: 'Adjustable Lumbar Support', desc: 'Sliding backrest rail with locking pins for patient-specific posture angle setting.' },
                      { concept: 'Anti-Tip Rear Stabilizer', desc: 'Spring-loaded rear anti-tip wheels deploy automatically on inclines >10°.' },
                      { concept: 'Single-Hand Braking', desc: 'Linked dual-brake lever on one armrest for single-arm mobility users.' },
                    ].map((c, i) => (
                      <div key={c.concept} className="re-mini flex items-start gap-4 p-5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--color-accent)_14%,white)] font-mono text-[12.5px] font-black text-[var(--color-accent)]">C{i + 1}</span>
                        <div className="space-y-1">
                          <div className="text-[clamp(0.945rem,1.17vw,1.058rem)] font-extrabold text-slate-900">{c.concept}</div>
                          <div className="text-[clamp(0.9rem,1.035vw,0.956rem)] leading-relaxed text-slate-600">{c.desc}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Stage 03 – Design Development */}
              {activeStage === 2 && (
                <div className="space-y-4">
                  <h4 className="re-subhead">CAD Design Deliverables</h4>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                      { item: '3D Assembly Model', tool: 'SOLIDWORKS', icon: '🏗️' },
                      { item: 'Kinematic Analysis', tool: 'Motion Study', icon: '📐' },
                      { item: 'FEA Stress Check', tool: 'SOLIDWORKS Sim', icon: '🔬' },
                      { item: '2D Manufacturing Drawing', tool: 'ISO Drafting', icon: '📄' },
                    ].map((d) => (
                      <div key={d.item} className="re-mini space-y-2 p-5 text-center">
                        <div className="flex justify-center"><IconTile size="lg">{d.icon}</IconTile></div>
                        <div className="text-[clamp(0.918rem,1.125vw,1.012rem)] font-extrabold text-slate-900">{d.item}</div>
                        <div className="font-mono text-[clamp(0.855rem,0.99vw,0.918rem)] text-slate-500">{d.tool}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Stage 04 – Prototype Development */}
              {activeStage === 3 && (
                <div className="space-y-4">
                  <h4 className="re-subhead">Prototype Build Specification</h4>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    {[
                      { part: 'Frame Material', spec: 'Aluminum 6061-T6 Alloy Tubing — 1.5mm wall thickness, lightweight & corrosion resistant' },
                      { part: 'Folding Hardware', spec: 'Quick-release stainless steel pivot pins with self-locking nylon-insert nuts' },
                      { part: 'Wheel Assembly', spec: '24" pneumatic rear wheels + 4" front swivel casters with sealed bearings' },
                    ].map((p) => (
                      <div key={p.part} className="re-mini space-y-2 p-5" style={{ borderTop: '3px solid var(--color-accent)' }}>
                        <div className="text-[clamp(0.945rem,1.17vw,1.058rem)] font-extrabold text-[var(--color-accent)]">{p.part}</div>
                        <div className="text-[clamp(0.9rem,1.035vw,0.956rem)] leading-relaxed text-slate-700">{p.spec}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Stage 05 – Testing */}
              {activeStage === 4 && (
                <div className="space-y-4">
                  <h4 className="re-subhead">Validation Test Results</h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {[
                      { test: 'Static Load Test', result: '120 kg payload', target: '≥100 kg', pass: true },
                      { test: 'Fold / Unfold Cycles', result: '5,000 cycles — no failure', target: '≥2,000', pass: true },
                      { test: 'Incline Stability (Anti-tip)', result: 'Stable to 15°', target: '≥10°', pass: true },
                      { test: 'User Comfort Trial (n=20)', result: '92% positive rating', target: '≥80%', pass: true },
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
                </div>
              )}

              {/* Stage 06 – Patent Filing */}
              {activeStage === 5 && (
                <div className="space-y-4">
                  <h4 className="re-subhead">Patent Filing Documentation Package</h4>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {[
                      { doc: 'Abstract', icon: '📝', desc: 'Technical summary of the invention' },
                      { doc: 'Claims', icon: '⚖️', desc: 'Legal scope of IP protection' },
                      { doc: 'Description', icon: '📄', desc: 'Detailed engineering description' },
                      { doc: 'Orthographic Drawings', icon: '📐', desc: 'Multi-view 2D patent drawings' },
                      { doc: 'Prior Art Search', icon: '🔍', desc: 'Novelty vs existing patents check' },
                      { doc: 'Filing Fee', icon: '💳', desc: 'IP office submission payment' },
                    ].map((d, i) => (
                      <div key={d.doc} className="pt-doc group relative p-5">
                        <span className="absolute right-4 top-3 font-mono text-[12px] font-bold text-slate-300">§{i + 1}</span>
                        <div className="flex items-center gap-3">
                          <IconTile>{d.icon}</IconTile>
                          <div>
                            <div className="text-[clamp(0.945rem,1.17vw,1.058rem)] font-extrabold text-slate-900">{d.doc}</div>
                            <div className="text-[clamp(0.882rem,0.99vw,0.956rem)] leading-snug text-slate-600">{d.desc}</div>
                          </div>
                        </div>
                        <div aria-hidden className="mt-4 space-y-1.5">
                          <span className="block h-1.5 w-full rounded bg-slate-100" />
                          <span className="block h-1.5 w-4/5 rounded bg-slate-100" />
                        </div>
                      </div>
                    ))}
                  </div>
                  <Caption>Submitted to Indian Patent Office (IPO) / USPTO. Grant typically issued within 3–5 years from filing date.</Caption>
                </div>
              )}
            </div>

            <div className="relative flex items-center justify-between border-t border-slate-200 pt-5">
              <button
                onClick={() => setActiveStage((i) => Math.max(0, i - 1))}
                disabled={activeStage === 0}
                className="inline-flex items-center gap-1.5 rounded-[12px] border border-slate-200 bg-white px-4 py-2 text-[13.5px] font-bold text-slate-700 transition hover:border-slate-300 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <button
                onClick={() => setActiveStage((i) => Math.min(patentProcessStages.length - 1, i + 1))}
                disabled={activeStage === patentProcessStages.length - 1}
                className="inline-flex items-center gap-1.5 rounded-[12px] bg-[var(--color-accent)] px-4 py-2 text-[13.5px] font-bold text-white shadow-md transition hover:brightness-110 disabled:opacity-40"
              >
                Next stage <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Book Project Flow — Visual Arrow Strip */}
        <Reveal>
          <div className="re-illustration space-y-4 rounded-3xl p-5 sm:p-7">
            <span className="re-eyebrow">BOOK PROJECT FLOW</span>
            <div className="flex flex-wrap items-center gap-2">
              {[
                'Industrial Problem',
                'Problem Identification',
                'Concept Development',
                'CAD Design',
                'Prototype Development',
                'Testing & Validation',
                'Patent Filing',
              ].map((s, idx, arr) => (
                <motion.span
                  key={s}
                  initial={{ opacity: 0, y: 8 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.3, delay: idx * 0.06 }}
                  className="flex items-center gap-2"
                >
                  <span className={`rounded-xl border px-3.5 py-2 text-[clamp(0.855rem,0.99vw,0.945rem)] font-bold shadow-sm ${
                    idx === 0 ? 'border-red-200 bg-red-50 text-red-600' :
                    idx === arr.length - 1 ? 'border-emerald-200 bg-emerald-50 text-emerald-700' :
                    'border-[color-mix(in_srgb,var(--color-accent)_30%,transparent)] bg-white text-[var(--color-accent)]'
                  }`}>{s}</span>
                  {idx < arr.length - 1 && <ArrowRight className="h-4 w-4 text-slate-400" />}
                </motion.span>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {/* PRACTICAL PATENT PROJECT EXAMPLE */}
      <Reveal>
        <section className="re-project relative space-y-7 overflow-hidden rounded-[28px] p-6 sm:p-9">
          <div className="relative flex flex-col items-start justify-between gap-5 border-b border-slate-200 pb-6 lg:flex-row lg:items-end">
            <div>
              <span className="re-eyebrow"><Accessibility className="h-4 w-4" /> BOOK PRACTICAL EXAMPLE</span>
              <h2 className="mt-3 font-tech text-[clamp(1.575rem,2.88vw,2.16rem)] font-black leading-tight tracking-tight text-slate-900">SPECIALIZED WHEELCHAIR DEVELOPMENT</h2>
              <p className="mt-2 text-[clamp(0.956rem,1.215vw,1.125rem)] text-slate-600">Interactive 3D Patent Innovation Model &amp; Demonstration</p>
            </div>

            {/* View Mode Toggle: Demonstration Video (Default) vs Interactive 3D */}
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
                  <span>{m === 'video' ? 'Patent Video' : 'Interactive 3D CAD'}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="relative grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="h-[300px] overflow-hidden rounded-2xl border border-slate-200 shadow-lg sm:h-[460px] lg:col-span-7">
              {displayMode === 'video' ? (
                <SpecializedWheelchairVideoPlayer className="w-full h-full" onSwitchTo3d={() => setDisplayMode('3d')} show3dToggle={true} />
              ) : (
                <MechanicalViewer>
                  <Wheelchair3D activeFeature={selectedFeature} />
                </MechanicalViewer>
              )}
            </div>

            <div className="space-y-4 lg:col-span-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="flex items-center gap-2 text-[clamp(0.99rem,1.26vw,1.125rem)] font-black uppercase tracking-wide text-slate-900">
                  <Sparkles className="h-5 w-5 text-[var(--color-accent)]" /> Textbook Listed Features
                </h3>
                {displayMode === 'video' && (
                  <button onClick={() => setDisplayMode('3d')} className="shrink-0 text-[12.5px] font-bold text-[var(--color-accent)] hover:underline">
                    View 3D Highlight →
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {wheelchairFeatures.map((feat, i) => {
                  const isSelected = selectedFeature === feat.name;
                  return (
                    <button
                      key={feat.name}
                      onClick={() => setSelectedFeature(feat.name)}
                      className={`re-card flex w-full items-start gap-4 rounded-2xl border p-4 text-left ${isSelected ? 're-card-active' : ''}`}
                    >
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-mono text-[12.5px] font-black ${isSelected ? 'bg-[var(--color-accent)] text-white' : 'bg-slate-100 text-slate-500'}`}>
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[clamp(0.945rem,1.17vw,1.058rem)] font-extrabold text-slate-900">{feat.name}</span>
                          {isSelected && (
                            <span className="font-mono text-[12px] font-bold text-[var(--color-accent)]">
                              {displayMode === '3d' ? '▶ HIGHLIGHTED IN 3D' : '▶ SELECTED FEATURE'}
                            </span>
                          )}
                        </span>
                        <span className="mt-1 block text-[clamp(0.9rem,1.035vw,0.956rem)] leading-relaxed text-slate-600">{feat.desc}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </Reveal>

      {/* PATENT BENEFITS */}
      <section className="space-y-7">
        <SectionHeader
          eyebrow="COMMERCIAL VALUE"
          title="Patent Benefits"
          subtitle="Select a benefit to expand its commercial context."
          icon={Award}
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <div className="space-y-3">
            {patentBenefits.map((b, idx) => {
              const isActive = selectedBenefit === idx;
              return (
                <Reveal key={b.title} delay={idx * 0.05}>
                  <button
                    onClick={() => setSelectedBenefit(idx)}
                    className={`re-card group flex w-full items-center gap-4 rounded-2xl border p-4 text-left sm:p-5 ${isActive ? 're-card-active' : ''}`}
                  >
                    <IconTile>{b.icon}</IconTile>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-[clamp(0.945rem,1.17vw,1.058rem)] font-extrabold text-slate-900">{b.title}</span>
                        <span className={`rounded-full border px-2 py-0.5 font-mono text-[11.5px] font-bold ${b.tagColor.replace('-400', '-600')} ${b.tagBg}`}>{b.tag}</span>
                      </span>
                      <span className="mt-1 block text-[clamp(0.882rem,0.99vw,0.956rem)] leading-snug text-slate-600">{b.desc}</span>
                    </span>
                    <span className={`hidden shrink-0 text-[11.5px] font-bold sm:block ${isActive ? 'text-[var(--color-accent)]' : 'text-slate-400'}`}>
                      {isActive ? '▼ EXPANDED' : 'Click to expand →'}
                    </span>
                  </button>
                </Reveal>
              );
            })}
          </div>

          {/* Expanded Benefit Detail */}
          <div className="lg:sticky lg:top-28 lg:self-start">
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedBenefit}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28 }}
                className="pt-certificate relative overflow-hidden rounded-3xl p-7 sm:p-9"
              >
                <span className="re-detail-num">{String(selectedBenefit + 1).padStart(2, '0')}</span>
                <div className="relative space-y-5">
                  <div className="flex items-center gap-4">
                    <IconTile size="xl">{benefit.icon}</IconTile>
                    <div>
                      <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[12px] font-bold ${benefit.tagColor.replace('-400', '-600')} ${benefit.tagBg}`}>{benefit.tag}</span>
                      <h3 className="mt-2 text-[clamp(1.215rem,1.98vw,1.575rem)] font-black leading-tight text-slate-900">{benefit.title}</h3>
                    </div>
                  </div>
                  <p className="text-[clamp(0.956rem,1.215vw,1.125rem)] leading-[1.8] text-slate-700">{benefit.detail}</p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>
    </div>
  );
}
