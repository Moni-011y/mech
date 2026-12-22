import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, ChevronDown, ChevronRight, Circle, Layers, ListTree, PlayCircle, RotateCcw, Sparkles } from 'lucide-react';
import { ALL_SUBS, BASE, PARTS, chapterCount, chapterDone, idFromPath, subPath, usePlmProgress, type Chapter } from './outline';
import { CONTENT } from './content';
import { LifecycleWheel } from './visuals/lifecycle';
const AeroCinematic = lazy(() => import('./gearbox/AeroCinematic'));
import { Panel } from './visuals/diagrams';

/* Product Lifecycle Management — learning environment: sidebar of parts / chapters / subtopics,
   one subtopic at a time with previous / next, completion tracking and key takeaways. */

function Sidebar({ current, done, onPick }: { current: string | null; done: string[]; onPick: (id: string) => void }) {
  const curChapter = ALL_SUBS.find((s) => s.id === current)?.chapter.id;
  const [open, setOpen] = useState<string[]>(curChapter ? [curChapter] : ['ch1']);
  useEffect(() => {
    if (curChapter) setOpen((o) => (o.includes(curChapter) ? o : [...o, curChapter]));
  }, [curChapter]);
  const toggle = (c: Chapter) => setOpen((o) => (o.includes(c.id) ? o.filter((x) => x !== c.id) : [...o, c.id]));
  const total = ALL_SUBS.length;
  const pct = Math.round((done.length / total) * 100);

  return (
    <nav aria-label="PLM chapters" className="space-y-4">
      <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-white to-blue-50/60 p-3">
        <div className="flex items-center justify-between text-[12.5px] font-extrabold text-slate-600">
          <span>Your progress</span>
          <span className="font-mono text-blue-700">
            {done.length}/{total} · {pct}%
          </span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-blue-100">
          <motion.div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-500" animate={{ width: `${pct}%` }} transition={{ duration: 0.5 }} />
        </div>
      </div>

      {PARTS.map((p) => (
        <div key={p.id} className="space-y-1.5">
          <div className="px-1 font-mono text-[11px] font-extrabold uppercase tracking-[0.14em] text-cyan-700">
            Part {p.num} · {p.title}
          </div>
          {p.chapters.map((c) => {
            const isOpen = open.includes(c.id);
            const complete = chapterDone(c, done);
            return (
              <div key={c.id} className="rounded-2xl border border-slate-200 bg-white">
                <button type="button" onClick={() => toggle(c)} aria-expanded={isOpen} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left">
                  <span
                    className={`grid h-7 w-7 flex-none place-items-center rounded-lg font-mono text-[12px] font-black ${complete ? 'bg-emerald-500 text-white' : 'bg-blue-50 text-blue-700'}`}
                  >
                    {complete ? '✓' : c.num}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13.5px] font-extrabold leading-snug text-slate-900">{c.title}</span>
                    <span className="font-mono text-[11px] font-bold text-slate-400">
                      {chapterCount(c, done)}/{c.subs.length} done
                    </span>
                  </span>
                  <ChevronDown size={16} className={`flex-none text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }} className="overflow-hidden">
                      <div className="space-y-0.5 border-t border-slate-100 p-1.5">
                        {c.subs.map((s) => (
                          <button key={s.id} type="button" onClick={() => onPick(s.id)} className={`plm-nav-sub ${current === s.id ? 'is-on' : ''}`} aria-current={current === s.id ? 'page' : undefined}>
                            <span className="plm-nav-num">{s.id}</span>
                            <span className="flex-1">{s.title}</span>
                            {done.includes(s.id) ? (
                              <CheckCircle2 size={15} className={`mt-0.5 flex-none ${current === s.id ? 'text-white' : 'text-emerald-500'}`} />
                            ) : (
                              <Circle size={15} className={`mt-0.5 flex-none ${current === s.id ? 'text-blue-100' : 'text-slate-300'}`} />
                            )}
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function Overview({ done, onPick }: { done: string[]; onPick: (id: string) => void }) {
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
                  <span className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-bold ${chapterDone(c, done) ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                    {chapterCount(c, done)}/{c.subs.length}
                  </span>
                </div>
                <div className="mt-1 text-[16px] font-black leading-snug text-[#0b2545]">{c.title}</div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {c.subs.map((s) => (
                    <span key={s.id} className={`rounded-md px-1.5 py-0.5 font-mono text-[10.5px] font-bold ${done.includes(s.id) ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'}`}>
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

function SubView({ id, done, mark, onPick }: { id: string; done: string[]; mark: (id: string, on?: boolean) => void; onPick: (id: string) => void }) {
  const idx = ALL_SUBS.findIndex((s) => s.id === id);
  const s = ALL_SUBS[idx];
  const prev = ALL_SUBS[idx - 1];
  const next = ALL_SUBS[idx + 1];
  const c = CONTENT[id];
  const isDone = done.includes(id);
  const chN = chapterCount(s.chapter, done);
  const chT = s.chapter.subs.length;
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
          <span className="flex items-center gap-2">
            Chapter progress
            <span className="h-1.5 w-20 overflow-hidden rounded-full bg-blue-100">
              <span className="block h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-500" style={{ width: `${(chN / chT) * 100}%` }} />
            </span>
            <span className="font-mono text-blue-700">
              {chN}/{chT}
            </span>
          </span>
          {isDone && (
            <span className="flex items-center gap-1 text-emerald-600">
              <CheckCircle2 size={14} /> Completed
            </span>
          )}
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

      {/* 8 · completion + previous / next */}
      <footer className="space-y-3 border-t border-[#d6e6fa] pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-slate-500">{isDone ? 'You have completed this lesson.' : 'Finished reading? Mark the lesson complete.'}</span>
          <button type="button" className={`sm-btn !py-1.5 ${isDone ? 'sm-btn-done' : ''}`} onClick={() => mark(id, !isDone)}>
            {isDone ? <CheckCircle2 size={16} /> : <Circle size={16} />} {isDone ? 'Completed' : 'Mark as complete'}
          </button>
        </div>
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
              onClick={() => {
                mark(id, true);
                onPick(next.id);
              }}
            >
              <span className="plm-pager-k">
                Next <ArrowRight size={14} />
              </span>
              <span className="plm-pager-t">
                {next.id} · {next.title}
              </span>
            </button>
          ) : (
            <button type="button" className="plm-pager is-next" onClick={() => mark(id, true)}>
              <span className="plm-pager-k">
                Finish <CheckCircle2 size={14} />
              </span>
              <span className="plm-pager-t">Complete the PLM module</span>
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
  const { done, mark, reset } = usePlmProgress();
  const [navOpen, setNavOpen] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  const asideRef = useRef<HTMLElement>(null);

  const resume = useMemo(() => ALL_SUBS.find((s) => !done.includes(s.id))?.id ?? ALL_SUBS[0].id, [done]);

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
                <button type="button" className="sm-btn sm-btn-primary sm-btn-lg" onClick={() => pick(resume)}>
                  <PlayCircle size={18} /> {done.length ? `Continue · ${resume}` : 'Start learning'}
                </button>
                {done.length > 0 && (
                  <button type="button" className="sm-btn" onClick={reset}>
                    <RotateCcw size={16} /> Reset progress
                  </button>
                )}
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
              <div className="sm-card col-span-3 flex items-center gap-3 p-3">
                <BookOpen size={20} className="flex-none text-blue-600" />
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between text-[12.5px] font-extrabold text-slate-600">
                    <span>Module progress</span>
                    <span className="font-mono text-blue-700">
                      {done.length}/{ALL_SUBS.length}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-blue-100">
                    <div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-500 transition-all" style={{ width: `${(done.length / ALL_SUBS.length) * 100}%` }} />
                  </div>
                </div>
              </div>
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
              {done.length}/{ALL_SUBS.length} <ChevronDown size={14} className={`inline transition-transform ${navOpen ? 'rotate-180' : ''}`} />
            </span>
          </button>
          </div>
          <div className={`${navOpen ? 'block' : 'hidden'} lg:block`}>
            <Sidebar current={current} done={done} onPick={pick} />
            {current && (
              <button type="button" className="sm-btn mt-3 w-full justify-center" onClick={() => navigate(BASE)}>
                <BookOpen size={16} /> Module overview
              </button>
            )}
          </div>
        </aside>
        <div className="min-w-0">
          <AnimatePresence mode="wait">{current ? <SubView key={current} id={current} done={done} mark={mark} onPick={pick} /> : <Overview key="ov" done={done} onPick={pick} />}</AnimatePresence>
        </div>
      </div>
    </div>
  );
}
