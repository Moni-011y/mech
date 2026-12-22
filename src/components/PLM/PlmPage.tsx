import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, BookOpen, ChevronDown, ChevronRight, Layers, ListTree, PlayCircle, Sparkles } from 'lucide-react';
import { ALL_SUBS, BASE, PARTS, idFromPath, subPath } from './outline';
import { CONTENT } from './content';
import { LifecycleWheel } from './visuals/lifecycle';
const AeroCinematic = lazy(() => import('./gearbox/AeroCinematic'));
import { Panel } from './visuals/diagrams';

/* Product Lifecycle Management — learning environment: sidebar of parts / chapters / subtopics,
   one subtopic at a time with previous / next and key takeaways. */

function Sidebar({ current, onPick }: { current: string | null; onPick: (id: string) => void }) {
  // main topics only: each chapter is one entry that opens its first subtopic (subtopics are reached from the page itself)
  const curChapter = ALL_SUBS.find((s) => s.id === current)?.chapter.id;

  return (
    <nav aria-label="PLM chapters" className="space-y-4">
      {PARTS.map((p) => (
        <div key={p.id} className="space-y-1.5">
          <div className="px-1 font-mono text-[11px] font-extrabold uppercase tracking-[0.14em] text-cyan-700">
            Part {p.num} · {p.title}
          </div>
          {p.chapters.map((c) => {
            const on = curChapter === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onPick(c.subs[0].id)}
                aria-current={on ? 'page' : undefined}
                className={`flex w-full items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition-colors ${on ? 'border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-600/20' : 'border-slate-200 bg-white hover:border-blue-200 hover:bg-blue-50/50'}`}
              >
                <span
                  className={`grid h-7 w-7 flex-none place-items-center rounded-lg font-mono text-[12px] font-black ${on ? 'bg-white/20 text-white' : 'bg-blue-50 text-blue-700'}`}
                >
                  {c.num}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-[13.5px] font-extrabold leading-snug ${on ? 'text-white' : 'text-slate-900'}`}>{c.title}</span>
                  <span className={`font-mono text-[11px] font-bold ${on ? 'text-blue-100' : 'text-slate-400'}`}>{c.subs.length} lessons</span>
                </span>
                <ChevronRight size={16} className={`flex-none ${on ? 'text-blue-100' : 'text-slate-400'}`} />
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function Overview({ onPick }: { onPick: (id: string) => void }) {
  return (
    <div className="space-y-6">
      <Panel size="lg" title="The six-stage product lifecycle · click a stage">
        <LifecycleWheel />
      </Panel>
      {PARTS.map((p) => (
        <div key={p.id} className="space-y-3">
          <div className="sm-chapter-head !py-3">
            <div className="sm-chapter-num !h-11 !w-11 !text-[17px]">{p.num}</div>
            <div>
              <div className="font-mono text-[11px] font-extrabold uppercase tracking-[0.16em] text-cyan-200">Part {p.num}</div>
              <div className="text-[clamp(1.1rem,2vw,1.4rem)] font-black leading-tight">{p.title}</div>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {p.chapters.map((c) => (
              <button key={c.id} type="button" onClick={() => onPick(c.subs[0].id)} className="sm-card sm-lift group p-4 text-left">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11.5px] font-extrabold uppercase tracking-wider text-blue-600">Chapter {c.num}</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-500">{c.subs.length} lessons</span>
                </div>
                <div className="mt-1 text-[16px] font-black leading-snug text-[#0b2545]">{c.title}</div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {c.subs.map((s) => (
                    <span key={s.id} className="rounded-md bg-blue-50 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-blue-700">
                      {s.id}
                    </span>
                  ))}
                </div>
                <div className="mt-2 flex items-center gap-1 text-[13px] font-extrabold text-blue-600">
                  Open chapter <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                </div>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function SubView({ id, onPick, onHome }: { id: string; onPick: (id: string) => void; onHome: () => void }) {
  const idx = ALL_SUBS.findIndex((s) => s.id === id);
  const s = ALL_SUBS[idx];
  const prev = ALL_SUBS[idx - 1];
  const next = ALL_SUBS[idx + 1];
  const c = CONTENT[id];
  return (
    <motion.article key={id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }} className="space-y-7">
      {/* 1–2 · breadcrumb + titles */}
      <header className="space-y-2.5 border-b border-[#d6e6fa] pb-5">
        <nav aria-label="Lesson location" className="flex flex-wrap items-center gap-1 text-[12.5px] font-semibold text-slate-500">
          <Link to={BASE} className="rounded px-1 text-blue-700 hover:bg-blue-50">
            PLM
          </Link>
          <ChevronRight size={13} className="text-slate-300" />
          <span className="px-1">
            Part {s.part.num} · {s.part.title}
          </span>
          <ChevronRight size={13} className="text-slate-300" />
          <span className="px-1 text-slate-700">Chapter {s.chapter.num}</span>
        </nav>
        <div className="font-mono text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-cyan-700">{s.chapter.title}</div>
        {c?.hero ? (
          c.hero({ id: s.id, title: s.title })
        ) : (
          <h1 className="plm-title">
            <span className="plm-title-num">{s.id}</span>
            {s.title}
          </h1>
        )}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-0.5 text-[12.5px] font-semibold text-slate-500">
          <span className="flex items-center gap-1.5">
            <BookOpen size={14} className="text-blue-500" /> Lesson {idx + 1} of {ALL_SUBS.length}
          </span>
        </div>
      </header>

      {/* 3–5 · theory, with a compact supporting visual alongside on wide screens */}
      {c?.aside ? (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_330px] xl:gap-8">
          <div className="@container min-w-0 space-y-5">{c.body()}</div>
          <aside className="@container min-w-0 space-y-3 xl:sticky xl:top-[96px]">{c.aside()}</aside>
        </div>
      ) : (
        <div className={`@container ${c?.hero ? 'space-y-9' : 'space-y-5'}`}>{c?.body()}</div>
      )}

      {/* 6 · examples (full width) */}
      {c?.after && <div className="@container space-y-5">{c.after()}</div>}

      {/* 7 · takeaway */}
      {c && (
        <div className="plm-takeaway">
          <Sparkles size={18} className="mt-0.5 flex-none text-cyan-600" />
          <div className="text-[15px] leading-relaxed">
            <b>Key takeaway · </b>
            {c.takeaway}
          </div>
        </div>
      )}

      {/* 8 · previous / next */}
      <footer className="space-y-3 border-t border-[#d6e6fa] pt-5">
        <div className="grid gap-3 sm:grid-cols-2">
          {prev ? (
            <button type="button" className="plm-pager" onClick={() => onPick(prev.id)}>
              <span className="plm-pager-k">
                <ArrowLeft size={14} /> Previous
              </span>
              <span className="plm-pager-t">
                {prev.id} · {prev.title}
              </span>
            </button>
          ) : (
            <span className="hidden sm:block" />
          )}
          {next ? (
            <button
              type="button"
              className="plm-pager is-next"
              onClick={() => onPick(next.id)}
            >
              <span className="plm-pager-k">
                Next <ArrowRight size={14} />
              </span>
              <span className="plm-pager-t">
                {next.id} · {next.title}
              </span>
            </button>
          ) : (
            <button type="button" className="plm-pager is-next" onClick={onHome}>
              <span className="plm-pager-k">
                Finish <ArrowRight size={14} />
              </span>
              <span className="plm-pager-t">Back to the PLM module overview</span>
            </button>
          )}
        </div>
      </footer>
    </motion.article>
  );
}

export default function PlmPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const current = idFromPath(pathname);
  const [navOpen, setNavOpen] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  const asideRef = useRef<HTMLElement>(null);

  const pick = (id: string) => {
    navigate(subPath(id));
    setNavOpen(false);
  };

  // keep the active lesson visible inside the (scrollable) desktop sidebar
  useEffect(() => {
    if (!current) return;
    const t = window.setTimeout(() => {
      const aside = asideRef.current;
      const item = aside?.querySelector<HTMLElement>('[aria-current="page"]');
      if (!aside || !item || aside.scrollHeight <= aside.clientHeight) return;
      const a = aside.getBoundingClientRect();
      const r = item.getBoundingClientRect();
      if (r.top < a.top + 60 || r.bottom > a.bottom - 20) aside.scrollTo({ top: aside.scrollTop + r.top - a.top - 140, behavior: 'smooth' });
    }, 320);
    return () => window.clearTimeout(t);
  }, [current]);

  useEffect(() => {
    if (!current) return;
    const el = topRef.current;
    if (el && el.getBoundingClientRect().top < 0) window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - 90, behavior: 'smooth' });
  }, [current]);

  return (
    <div className="sm-view space-y-6">
      {!current && (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/topics" className="sm-btn">
          <ArrowLeft size={16} /> Back to Topics
        </Link>
        <div className="flex items-center gap-2 text-[13px] font-bold text-slate-500">
          <Layers size={15} className="text-blue-600" /> LASAK Edu · Product Lifecycle Management
        </div>
      </div>
      )}

      {!current && (
        <section className="sm-hero">
          <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            <div className="space-y-4">
              <div className="sm-eyebrow">
                <span className="h-2 w-2 rounded-full bg-cyan-500" /> 3 parts · 7 chapters · {ALL_SUBS.length} lessons
              </div>
              <h1 className="sm-h1">
                PRODUCT LIFECYCLE <span>MANAGEMENT</span>
              </h1>
              <p className="sm-sub">
                PLM from the basic level to industrial applications — structured so that a student with no previous knowledge of PLM can understand the
                concepts and eventually understand how PLM is used in real manufacturing companies.
              </p>
              <p className="text-[14px] text-slate-500">Practical examples from the automotive, mechanical, aerospace, and manufacturing industries.</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="sm-btn sm-btn-primary sm-btn-lg" onClick={() => pick(ALL_SUBS[0].id)}>
                  <PlayCircle size={18} /> Start learning
                </button>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {PARTS.map((p) => (
                <div key={p.id} className="sm-card p-3 text-center">
                  <div className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-cyan-700">Part {p.num}</div>
                  <div className="mt-1 text-[13.5px] font-black leading-snug text-[#0b2545]">{p.title}</div>
                  <div className="mt-1 font-mono text-[11px] text-slate-500">
                    Ch {p.chapters.map((c) => c.num).join(', ')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {!current && (
        <section aria-label="Product lifecycle animation">
          <Suspense
            fallback={
              <div className="grid aspect-video w-full place-items-center rounded-2xl bg-[#05070b] font-mono text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
                <span className="animate-pulse">Loading 3D aircraft film…</span>
              </div>
            }
          >
            <AeroCinematic />
          </Suspense>
        </section>
      )}

      <div ref={topRef} className="grid items-start gap-6 lg:grid-cols-[272px_minmax(0,1fr)] xl:gap-10">
        <aside ref={asideRef} className="lg:sticky lg:top-[88px] lg:max-h-[calc(100vh-104px)] lg:overflow-y-auto lg:pr-1">
          <div className="lg:hidden">
          <button type="button" className="sm-btn mb-3 w-full justify-between" onClick={() => setNavOpen(!navOpen)} aria-expanded={navOpen}>
            <span className="flex items-center gap-2">
              <ListTree size={16} /> Chapters & lessons
            </span>
            <span className="font-mono text-[12px] text-blue-700">
              <ChevronDown size={14} className={`inline transition-transform ${navOpen ? 'rotate-180' : ''}`} />
            </span>
          </button>
          </div>
          <div className={`${navOpen ? 'block' : 'hidden'} lg:block`}>
            <Sidebar current={current} onPick={pick} />
            {current && (
              <button type="button" className="sm-btn mt-3 w-full justify-center" onClick={() => navigate(BASE)}>
                <BookOpen size={16} /> Module overview
              </button>
            )}
          </div>
        </aside>
        <div className="min-w-0">
          <AnimatePresence mode="wait">{current ? <SubView key={current} id={current} onPick={pick} onHome={() => navigate(BASE)} /> : <Overview key="ov" onPick={pick} />}</AnimatePresence>
        </div>
      </div>
    </div>
  );
}
