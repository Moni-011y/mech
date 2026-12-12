import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight, BrainCircuit, Briefcase, Building, ChartLine, CircleCheck, CodeXml, Cog, FolderKanban, Hand, MapPin,
  MonitorCog, Palette, UserCheck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/*
 * "About LASAK EDU" homepage introduction.
 * Content follows the institute's own site (lasakedu.in — home, /about, /courses):
 * location, training areas, teaching approach and licensed tools. No figures beyond what the site states.
 */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const TRAINING_AREAS: { label: string; icon: LucideIcon }[] = [
  { label: 'Mechanical CAD / CAM / CAE', icon: Cog },
  { label: 'IT & Software Development', icon: CodeXml },
  { label: 'Civil BIM & Revit', icon: Building },
  { label: 'Data Analytics & Python', icon: ChartLine },
  { label: 'AI & Generative AI', icon: BrainCircuit },
  { label: 'Digital Arts & Media', icon: Palette },
];

const HIGHLIGHTS: { title: string; desc: string; icon: LucideIcon }[] = [
  { title: 'Practical Learning', desc: 'Around 80% practical sessions in dedicated computer labs.', icon: Hand },
  { title: 'Real-World Projects', desc: 'Project assignments matched to industry requirements.', icon: FolderKanban },
  { title: 'Industry-Standard Tools', desc: 'Licensed SolidWorks, AutoCAD, CATIA, Revit and Python.', icon: MonitorCog },
  { title: 'Technical Mentorship', desc: 'Regular skill assessments with mentor feedback.', icon: UserCheck },
  { title: 'Placement Assistance', desc: 'Dedicated placement assistance for students.', icon: Briefcase },
];

const TOOLS = ['SolidWorks', 'AutoCAD', 'CATIA', 'ANSYS', 'Revit', 'Python'];

function Rise({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.6, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

export default function AboutLasakSection() {
  return (
    <section id="about-lasak-edu" className="lk-about relative flex-1 overflow-hidden py-16 sm:py-24">
      <div aria-hidden className="lk-about-grid pointer-events-none absolute inset-0" />
      <div className="relative mx-auto max-w-7xl space-y-14 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16">
          {/* ── left: introduction ── */}
          <div className="space-y-7">
            <Rise>
              <div className="flex flex-wrap items-center gap-3">
                <span className="lk-eyebrow">
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-500 shadow-[0_0_0_3px_rgba(6,182,212,.2)]" />
                  About LASAK EDU
                </span>
                <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-slate-500">
                  <MapPin className="h-4 w-4 text-cyan-600" /> Peelamedu, Coimbatore
                </span>
              </div>
            </Rise>

            <Rise delay={0.06}>
              <h2 className="font-tech text-[clamp(2.1rem,4.3vw,3.4rem)] font-black leading-[1.07] tracking-tight text-[#0b2545]">
                Engineering Skills.{' '}
                <span className="bg-gradient-to-r from-blue-600 to-cyan-500 bg-clip-text text-transparent">Industry Experience.</span>{' '}
                Future Careers.
              </h2>
            </Rise>

            <Rise delay={0.12}>
              <div className="space-y-4 text-[clamp(1.0625rem,1.3vw,1.25rem)] leading-[1.75] text-slate-600">
                <p>
                  <strong className="font-bold text-[#0b2545]">LASAK EDU</strong> is a technical training institute in Peelamedu, Coimbatore, and the
                  training division of LASAK Technologies Pvt Ltd. It is dedicated to <span className="lk-hl">practical, industry-focused</span> engineering
                  and technology education.
                </p>
                <p>
                  Students learn by doing, not passive theory: <span className="lk-hl">hands-on lab training</span>, real-world project assignments and
                  industry-standard software, treated like working professionals from day one.
                </p>
              </div>
            </Rise>

            {/* training areas */}
            <Rise delay={0.18}>
              <div className="space-y-3">
                <div className="text-[13px] font-bold uppercase tracking-[0.16em] text-slate-500">Training areas</div>
                <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {TRAINING_AREAS.map(({ label, icon: Icon }) => (
                    <li key={label} className="lk-area">
                      <span className="lk-area-icon"><Icon className="h-[18px] w-[18px]" strokeWidth={2.2} /></span>
                      <span className="text-[clamp(0.98rem,1.1vw,1.06rem)] font-bold text-[#0b2545]">{label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Rise>

            <Rise delay={0.24}>
              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href="https://lasakedu.in/about"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-6 py-3.5 text-[16px] font-bold text-white shadow-[0_14px_30px_-14px_rgba(37,99,235,.8)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-14px_rgba(37,99,235,.9)]"
                >
                  Explore LASAK EDU
                  <ArrowUpRight className="h-[18px] w-[18px] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
                <a
                  href="https://lasakedu.in/courses"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-[16px] font-bold text-[#0b2545] shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-400 hover:shadow-md"
                >
                  Explore Courses
                  <ArrowUpRight className="h-[18px] w-[18px] text-cyan-600 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              </div>
            </Rise>
          </div>

          {/* ── right: technical training visual ── */}
          <Rise delay={0.1}>
            <TrainingVisual />
          </Rise>
        </div>

        {/* ── highlights ── */}
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {HIGHLIGHTS.map(({ title, desc, icon: Icon }, i) => (
            <Rise key={title} delay={i * 0.07} className={i === HIGHLIGHTS.length - 1 ? 'sm:col-span-2 lg:col-span-1' : undefined}>
              <li className="lk-card h-full list-none">
                <span className="lk-card-icon"><Icon className="h-6 w-6" strokeWidth={2.1} /></span>
                <h3 className="mt-4 text-[clamp(1.1rem,1.3vw,1.2rem)] font-black text-[#0b2545]">{title}</h3>
                <p className="mt-1.5 text-[clamp(0.98rem,1.1vw,1.04rem)] leading-relaxed text-slate-600">{desc}</p>
              </li>
            </Rise>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ───────────── layered composition: blueprint · CAD workstation · floating cards ───────────── */

const INK = '#1e3a5f';

function TrainingVisual() {
  return (
    <div className="relative mx-auto aspect-[1/0.92] w-full max-w-[600px]">
      {/* back layer: engineering drawing */}
      <div className="lk-sheet absolute left-0 top-0 w-[62%] rotate-[-4deg] p-3">
        <BlueprintDrawing />
      </div>

      {/* main layer: CAD workstation */}
      <div className="lk-monitor absolute bottom-[8%] right-0 w-[78%]">
        <div className="flex items-center gap-1.5 border-b border-slate-200 px-3 py-2">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          <span className="ml-2 truncate font-mono text-[11px] font-semibold text-slate-500">FLANGE_HUB.SLDPRT — 3D CAD Lab</span>
        </div>
        <CadWorkspace />
      </div>

      {/* floating: rotating gear */}
      <svg viewBox="-50 -50 100 100" aria-hidden className="lk-gear absolute right-[2%] top-[-2%] h-[15%] w-[15%] drop-shadow-[0_10px_16px_rgba(30,64,175,.25)]">
        <GearPath teeth={12} r={40} depth={9} fill="#e0f2fe" stroke={INK} />
        <circle r="12" fill="#fff" stroke={INK} strokeWidth="2" />
      </svg>

      {/* floating: skill assessment card */}
      <div className="lk-float lk-chipcard absolute bottom-0 left-0 hidden sm:block w-[40%] min-w-[205px] max-w-[225px] p-3.5">
        <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wider text-cyan-700">
          <UserCheck className="h-4 w-4" /> Skill Assessment
        </div>
        <ul className="mt-2 space-y-1.5">
          {['CAD modeling', 'Engineering drawing', 'Project review'].map((t) => (
            <li key={t} className="flex items-center gap-2 text-[13px] font-semibold text-slate-700">
              <CircleCheck className="h-4 w-4 shrink-0 text-emerald-500" /> {t}
            </li>
          ))}
        </ul>
        <div className="mt-2 text-[12px] font-semibold text-slate-500">with mentor feedback</div>
      </div>

      {/* floating: tool chips */}
      <div className="lk-float-slow absolute left-[3%] top-[40%] hidden flex-col gap-1.5 sm:flex">
        {TOOLS.slice(0, 3).map((t) => <span key={t} className="lk-tool">{t}</span>)}
      </div>
      <div className="lk-float absolute right-[2%] top-[20%] hidden flex-col items-end gap-1.5 sm:flex">
        {TOOLS.slice(3).map((t) => <span key={t} className="lk-tool">{t}</span>)}
      </div>
    </div>
  );
}

function GearPath({ teeth, r, depth, fill, stroke }: { teeth: number; r: number; depth: number; fill: string; stroke: string }) {
  const pts: string[] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const ro = r, ri = r - depth;
    const p = (rad: number, ang: number) => `${(rad * Math.cos(ang)).toFixed(2)},${(rad * Math.sin(ang)).toFixed(2)}`;
    pts.push(p(ri, a), p(ro, a + step * 0.18), p(ro, a + step * 0.48), p(ri, a + step * 0.66));
  }
  return <polygon points={pts.join(' ')} fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />;
}

/** orthographic drawing of a flanged hub with dimensions and a title block */
function BlueprintDrawing() {
  return (
    <svg viewBox="0 0 300 220" className="block h-auto w-full" role="img" aria-label="Engineering drawing of a flanged hub">
      <rect x="4" y="4" width="292" height="212" fill="none" stroke="#7dd3fc" strokeWidth="1" />
      {/* front view */}
      <g stroke="#e0f2fe" fill="none" strokeWidth="1.4">
        <circle cx="80" cy="98" r="52" />
        <circle cx="80" cy="98" r="26" />
        <circle cx="80" cy="98" r="12" />
        {[0, 90, 180, 270].map((a) => (
          <circle key={a} cx={80 + 39 * Math.cos((a * Math.PI) / 180)} cy={98 + 39 * Math.sin((a * Math.PI) / 180)} r="5" />
        ))}
        <line x1="20" y1="98" x2="140" y2="98" strokeDasharray="8 3 2 3" strokeWidth=".8" />
        <line x1="80" y1="38" x2="80" y2="158" strokeDasharray="8 3 2 3" strokeWidth=".8" />
      </g>
      {/* side view (section) */}
      <g stroke="#e0f2fe" strokeWidth="1.4">
        <rect x="180" y="46" width="22" height="104" fill="rgba(125,211,252,.18)" />
        <rect x="202" y="72" width="54" height="52" fill="rgba(125,211,252,.18)" />
        <line x1="170" y1="98" x2="266" y2="98" strokeDasharray="8 3 2 3" strokeWidth=".8" />
        <line x1="202" y1="86" x2="256" y2="86" strokeDasharray="4 3" strokeWidth=".8" />
        <line x1="202" y1="110" x2="256" y2="110" strokeDasharray="4 3" strokeWidth=".8" />
      </g>
      {/* dimensions */}
      <g stroke="#7dd3fc" strokeWidth=".8" fill="#bae6fd" fontFamily="ui-monospace, monospace" fontSize="9" fontWeight="700">
        <line x1="28" y1="166" x2="132" y2="166" />
        <line x1="28" y1="161" x2="28" y2="171" /><line x1="132" y1="161" x2="132" y2="171" />
        <text x="80" y="179" textAnchor="middle" stroke="none">Ø104</text>
        <line x1="180" y1="166" x2="256" y2="166" />
        <line x1="180" y1="161" x2="180" y2="171" /><line x1="256" y1="161" x2="256" y2="171" />
        <text x="218" y="179" textAnchor="middle" stroke="none">76</text>
        <text x="214" y="40" textAnchor="middle" stroke="none">SECTION A-A</text>
      </g>
      {/* title block */}
      <g fontFamily="ui-monospace, monospace" fontWeight="700">
        <rect x="176" y="186" width="116" height="26" fill="rgba(14,30,60,.4)" stroke="#7dd3fc" strokeWidth=".8" />
        <text x="182" y="198" fontSize="8" fill="#e0f2fe">FLANGE HUB</text>
        <text x="182" y="208" fontSize="7" fill="#7dd3fc">SCALE 1:2 · A3</text>
      </g>
    </svg>
  );
}

/** CAD software window: feature tree + isometric shaded part */
function CadWorkspace() {
  const tree = ['Sketch1', 'Extrude-Flange', 'Revolve-Hub', 'Hole Pattern', 'Fillet R2'];
  return (
    <div className="grid grid-cols-[30%_70%]">
      <div className="space-y-1 border-r border-slate-200 bg-slate-50/80 p-2.5">
        <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">Feature tree</div>
        {tree.map((t, i) => (
          <div key={t} className={`truncate rounded-md px-1.5 py-1 font-mono text-[11px] font-semibold ${i === 2 ? 'bg-cyan-100 text-cyan-800' : 'text-slate-600'}`}>
            <span className="mr-1 text-slate-400">▸</span>{t}
          </div>
        ))}
      </div>
      <div className="lk-viewport relative">
        <svg viewBox="0 0 280 200" className="block h-auto w-full" role="img" aria-label="3D CAD model of a flanged hub">
          <defs>
            <linearGradient id="lk-top" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#f8fafc" /><stop offset="1" stopColor="#bfd4ea" />
            </linearGradient>
            <linearGradient id="lk-side" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#93b4d6" /><stop offset="1" stopColor="#4f75a0" />
            </linearGradient>
          </defs>
          <g className="lk-part">
            {/* flange: elliptical disc */}
            <path d="M50 120 a90 36 0 0 0 180 0 v16 a90 36 0 0 1 -180 0 Z" fill="url(#lk-side)" stroke={INK} strokeWidth="1.3" />
            <ellipse cx="140" cy="120" rx="90" ry="36" fill="url(#lk-top)" stroke={INK} strokeWidth="1.3" />
            {[[-62, 6], [62, 6], [0, -26], [0, 26]].map(([dx, dy]) => (
              <ellipse key={`${dx}${dy}`} cx={140 + dx} cy={120 + dy} rx="7" ry="3" fill="#4f75a0" stroke={INK} strokeWidth="1" />
            ))}
            {/* hub: cylinder */}
            <path d="M104 72 v48 a36 14 0 0 0 72 0 v-48 Z" fill="url(#lk-side)" stroke={INK} strokeWidth="1.3" />
            <ellipse cx="140" cy="72" rx="36" ry="14" fill="url(#lk-top)" stroke={INK} strokeWidth="1.3" />
            <ellipse cx="140" cy="72" rx="15" ry="6" fill="#335b86" stroke={INK} strokeWidth="1" />
          </g>
          {/* view triad */}
          <g transform="translate(22 178)" strokeWidth="2" strokeLinecap="round">
            <line x1="0" y1="0" x2="16" y2="0" stroke="#ef4444" />
            <line x1="0" y1="0" x2="0" y2="-16" stroke="#22c55e" />
            <line x1="0" y1="0" x2="-9" y2="9" stroke="#3b82f6" />
          </g>
          <text x="268" y="190" textAnchor="end" fontFamily="ui-monospace, monospace" fontSize="9" fontWeight="700" fill="#64748b">ISOMETRIC</text>
        </svg>
      </div>
    </div>
  );
}
