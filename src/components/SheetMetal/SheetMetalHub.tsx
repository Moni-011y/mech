import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock3, PlayCircle } from 'lucide-react';
import { Reveal } from './blocks';
import { CHAPTERS, useSmProgress } from './outline';

const LESSON_TAG: Record<string, string> = {
  '/topics/sheet-metal/bend-allowance': 'BA lesson',
  '/topics/sheet-metal/bend-deduction': 'BD lesson',
  '/topics/sheet-metal/bending-radius': 'Radius lesson',
  '/topics/sheet-metal/flat-pattern': 'Flat pattern lesson',
  '/topics/sheet-metal/solidworks': 'SolidWorks lesson',
};

const NEXT: { n: string; title: string; main: string; link?: string }[] = [
  { n: '04', title: 'Bend Allowance', main: 'Theory, 2D & 3D animation, video', link: '/topics/sheet-metal/bend-allowance' },
  { n: '05', title: 'Bend Deduction', main: 'Setback and deduction', link: '/topics/sheet-metal/bend-deduction' },
  { n: '06', title: 'Bending Radius', main: 'Radius selection and manufacturing', link: '/topics/sheet-metal/bending-radius' },
  { n: '07', title: 'Flat Pattern', main: 'Developed length calculations', link: '/topics/sheet-metal/flat-pattern' },
  { n: '08', title: 'SolidWorks', main: 'Sheet metal features and settings', link: '/topics/sheet-metal/solidworks' },
  { n: '09', title: 'Industrial Examples', main: 'L, U, Z brackets and enclosures', link: '/topics/sheet-metal/industrial-examples' },
  { n: '10', title: 'Exercises', main: 'Engineering problems with answers', link: '/topics/sheet-metal/exercises' },
];

/** static CAD-style illustration: flat blank → L-bracket */
function FoldIllustration() {
  return (
    <svg viewBox="0 0 420 220" className="sm-svg w-full h-auto" role="img" aria-label="Flat sheet folding into a bracket">
      <defs>
        <linearGradient id="smh-metal" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#eef2f6" />
          <stop offset=".5" stopColor="#c3ccd6" />
          <stop offset="1" stopColor="#e5e9ee" />
        </linearGradient>
      </defs>
      {/* flat blank (isometric) */}
      <polygon points="20,150 150,110 205,135 75,175" fill="url(#smh-metal)" stroke="#0b2545" strokeWidth="1.6" />
      <polygon points="75,175 205,135 205,140 75,180" fill="#94a3b8" stroke="#0b2545" strokeWidth="1.2" />
      <line x1="85" y1="130" x2="140" y2="155" stroke="#2563eb" strokeWidth="1.6" strokeDasharray="6 4" />
      <ellipse cx="60" cy="152" rx="9" ry="5" fill="#fff" stroke="#0b2545" />
      <ellipse cx="165" cy="130" rx="9" ry="5" fill="#fff" stroke="#0b2545" />
      <text x="112" y="204" textAnchor="middle" fontSize="12" fontWeight="800" fill="#475569">FLAT PATTERN</text>
      {/* arrow */}
      <path d="M215 120 C 240 100, 255 100, 270 112" fill="none" stroke="#2563eb" strokeWidth="2.4" markerEnd="url(#smh-a)" />
      <marker id="smh-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
        <path d="M0,1 L10,5 L0,9 z" fill="#2563eb" />
      </marker>
      {/* bent bracket */}
      <polygon points="270,160 340,138 392,160 322,182" fill="url(#smh-metal)" stroke="#0b2545" strokeWidth="1.6" />
      <polygon points="340,138 340,58 392,80 392,160" fill="#d5dce4" stroke="#0b2545" strokeWidth="1.6" />
      <polygon points="322,182 392,160 392,165 322,187" fill="#94a3b8" stroke="#0b2545" strokeWidth="1.2" />
      <ellipse cx="366" cy="104" rx="6" ry="9" fill="#fff" stroke="#0b2545" />
      <ellipse cx="300" cy="162" rx="8" ry="4.5" fill="#fff" stroke="#0b2545" />
      <text x="335" y="210" textAnchor="middle" fontSize="12" fontWeight="800" fill="#475569">BENT COMPONENT</text>
    </svg>
  );
}

export default function SheetMetalHub() {
  const { done, pct } = useSmProgress();
  const navigate = useNavigate();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return (
    <div className="sm-view space-y-8">
      <section className="sm-hero">
        <div className="max-w-3xl space-y-3">
          <div className="sm-eyebrow">
            <span className="h-2 w-2 rounded-full bg-blue-600" /> Sheet Metal Design &amp; Engineering
          </div>
          <h1 className="sm-h1">
            Sheet <span>Metal</span>
          </h1>
          <p className="sm-sub">
            Detailed engineering theory, technical diagrams, mathematical calculations and industrial applications — from the first flat sheet to a
            manufacturing-ready flat pattern.
          </p>
        </div>
      </section>

      {/* featured module */}
      <Reveal>
        <Link to="/topics/sheet-metal/fundamentals" className="group block">
          <article className="sm-card sm-glow sm-lift overflow-hidden">
            <div className="grid items-center gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="sm-eyebrow">Module 01 · Chapters 1–{CHAPTERS.length}</span>
                  {pct > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[12px] font-extrabold text-emerald-700">
                      <CheckCircle2 size={14} /> {pct}% complete
                    </span>
                  )}
                </div>
                <h2 className="text-[clamp(1.6rem,3vw,2.3rem)] font-black leading-tight tracking-tight text-[#0b2545]">FUNDAMENTALS OF SHEET METAL</h2>
                <p className="sm-lead">
                  Understand the engineering principles behind sheet metal design, material deformation, bending geometry and manufacturing.
                </p>
                <ul className="space-y-1.5">
                  {CHAPTERS.map((c) => {
                    const lessons = c.topics.filter((t) => t.page);
                    return (
                    <li key={c.id} className="flex flex-wrap items-center gap-2.5 text-[15px] font-bold text-slate-800">
                      <span className={`grid h-7 w-7 place-items-center rounded-lg font-mono text-[12px] font-black ${done.includes(c.id) ? 'bg-emerald-500 text-white' : 'bg-blue-50 text-blue-700'}`}>
                        {done.includes(c.id) ? '✓' : c.num}
                      </span>
                      {c.title}
                      <span className="text-[13px] font-semibold text-slate-400">· {c.topics.length} topics</span>
                      {lessons.map((t) => (
                        <span
                          key={t.id}
                          role="link"
                          tabIndex={0}
                          className="cursor-pointer rounded bg-blue-600 px-1.5 py-px text-[10px] font-extrabold uppercase tracking-wide text-white hover:bg-blue-700"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            navigate(t.page!);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              e.stopPropagation();
                              navigate(t.page!);
                            }
                          }}
                        >
                          {LESSON_TAG[t.page!] ?? 'Lesson'}
                        </span>
                      ))}
                    </li>
                    );
                  })}
                </ul>
                <span className="sm-btn sm-btn-primary sm-btn-lg">
                  <PlayCircle size={19} /> {pct > 0 ? 'Continue Learning' : 'Start Learning'}
                  <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
                </span>
              </div>
              <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-sky-50 via-white to-blue-50 p-4">
                <FoldIllustration />
              </div>
            </div>
          </article>
        </Link>
      </Reveal>

      {/* roadmap */}
      <section className="space-y-4">
        <div>
          <div className="sm-label">
            <i /> Handbook roadmap
          </div>
          <h2 className="mt-1 text-[clamp(1.35rem,2.2vw,1.75rem)] font-black text-[#0b2545]">Coming next in the handbook</h2>
          <p className="sm-lead">Every calculation chapter will contain a basic example, an intermediate example and a real industrial design example.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {NEXT.map((c, i) => {
            const body = (
              <div className={`sm-card h-full p-4 ${c.link ? 'sm-lift !border-blue-300 ring-2 ring-blue-100' : ''}`}>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[13px] font-black text-blue-600">CH {c.n}</span>
                  {c.link ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-2 py-0.5 text-[11px] font-extrabold text-white">
                      <PlayCircle size={12} /> Open lesson
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-extrabold text-amber-700">
                      <Clock3 size={12} /> Soon
                    </span>
                  )}
                </div>
                <div className="mt-2 flex items-center gap-1.5 text-[16px] font-extrabold text-slate-900">
                  {c.title}
                  {c.link && <ArrowRight size={16} className="text-blue-600 transition-transform group-hover:translate-x-1" />}
                </div>
                <div className="text-[13.5px] text-slate-600">{c.main}</div>
              </div>
            );
            return (
              <Reveal key={c.n} delay={i * 0.04}>
                {c.link ? (
                  <Link to={c.link} className="group block h-full">
                    {body}
                  </Link>
                ) : (
                  body
                )}
              </Reveal>
            );
          })}
        </div>
      </section>
    </div>
  );
}
