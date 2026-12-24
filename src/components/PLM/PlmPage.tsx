import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ChevronDown, ChevronRight, ListTree, Sparkles } from 'lucide-react';
import { ALL_SUBS, BASE, PARTS, idFromPath, subPath } from './outline';
import { CONTENT } from './content';
const PumpLifecycleFilm = lazy(() => import('./visuals/pumpFilm/PumpLifecycleFilm'));
const AeroCinematic = lazy(() => import('./gearbox/AeroCinematic'));

/* Product Lifecycle Management — a calm, presentation-style module: an overview (title, the six-stage
   lifecycle film, the topics) and one lesson at a time with a quiet topic list beside it. */

const hasWebGL = () => {
  try {
    const c = document.createElement('canvas');
    const g = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    // release the probe context straight away: browsers only allow a few live contexts per page
    g?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!g;
  } catch {
    return false;
  }
};

function Sidebar({ current, onPick }: { current: string | null; onPick: (id: string) => void }) {
  const curChapter = ALL_SUBS.find((s) => s.id === current)?.chapter.id;
  return (
    <nav aria-label="PLM topics" className="space-y-5">
      {PARTS.map((p) => (
        <div key={p.id} className="space-y-1">
          <div className="px-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-slate-400">{p.title}</div>
          {p.chapters.map((c) => {
            const on = curChapter === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onPick(c.subs[0].id)}
                aria-current={on ? 'page' : undefined}
                className={`block w-full rounded-lg px-3 py-2 text-left text-[14px] leading-snug transition-colors ${on ? 'bg-blue-50 font-semibold text-blue-800' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
              >
                {c.title}
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function Overview({ onPick }: { onPick: (id: string) => void }) {
  const [gl] = useState(() => (typeof document === 'undefined' ? false : hasWebGL()));
  return (
    <div className="space-y-14">
      {/* header */}
      <header className="max-w-3xl space-y-3">
        <h1 className="text-[clamp(1.9rem,3.6vw,2.6rem)] font-bold leading-tight tracking-[-0.02em] text-[#0b2545]">Product Lifecycle Management (PLM)</h1>
        <p className="text-[16.5px] leading-relaxed text-slate-600">
          How a product is planned, designed, tested, made, sold, serviced and finally recycled — and how PLM keeps the information for every one of those stages in one place.
        </p>
      </header>

      {/* aircraft lifecycle film */}
      <section aria-labelledby="plm-aero" className="space-y-4">
        <div className="max-w-3xl">
          <h2 id="plm-aero" className="text-[21px] font-bold text-[#0b2545]">
            An aircraft, from concept to recycling
          </h2>
          <p className="mt-1 text-[15px] text-slate-600">Watch how PLM follows a complex product through every stage of its life.</p>
        </div>
        <Suspense fallback={<div className="grid aspect-video w-full place-items-center rounded-2xl bg-[#05070b] text-sm text-slate-400">Loading 3D aircraft film…</div>}>
          {/* video + its control bar (~90px) fit one screen under the site header */}
          <AeroCinematic fitScreen={195} />
        </Suspense>
      </section>

      {/* the lifecycle — the visual highlight of the page */}
      {gl && (
        <section aria-labelledby="plm-life" className="space-y-4">
          <div className="max-w-3xl">
            <h2 id="plm-life" className="text-[21px] font-bold text-[#0b2545]">
              The product lifecycle
            </h2>
            <p className="mt-1 text-[15px] text-slate-600">Follow a water pump through the six stages of its life, from the first idea to recycling.</p>
          </div>
          <Suspense fallback={<div className="grid aspect-[4/3] w-full place-items-center rounded-2xl border border-slate-200 bg-slate-50 text-sm text-slate-400 sm:aspect-video">Loading animation…</div>}>
            <PumpLifecycleFilm />
          </Suspense>
        </section>
      )}

      {/* topics */}
      <section aria-labelledby="plm-topics" className="space-y-8">
        <h2 id="plm-topics" className="text-[21px] font-bold text-[#0b2545]">
          What you will learn
        </h2>
        {PARTS.map((p) => (
          <div key={p.id} className="space-y-3">
            <h3 className="text-[15px] font-semibold text-slate-500">{p.title}</h3>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {p.chapters.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onPick(c.subs[0].id)}
                  className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-blue-300 hover:shadow-[0_12px_28px_-22px_rgba(37,99,235,.55)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-[16px] font-semibold leading-snug text-[#0b2545]">{c.title}</span>
                    <ArrowRight size={17} className="mt-0.5 flex-none text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-blue-600" />
                  </div>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500">{c.subs.map((x) => x.title.replace(/^Stage \d+ – /, '')).join(' · ')}</p>
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>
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
    <motion.article key={id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }} className="space-y-8">
      <header className="space-y-2 border-b border-slate-200 pb-6">
        <div className="text-[13px] font-semibold text-blue-700">{s.chapter.title}</div>
        {c?.hero ? c.hero({ id: s.id, title: s.title }) : <h1 className="plm-title">{s.title}</h1>}
      </header>

      {c?.aside ? (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_330px] xl:gap-8">
          <div className="@container min-w-0 space-y-6">{c.body()}</div>
          <aside className="@container min-w-0 space-y-3 xl:sticky xl:top-[96px]">{c.aside()}</aside>
        </div>
      ) : (
        <div className={`@container ${c?.hero ? 'space-y-10' : 'space-y-6'}`}>{c?.body()}</div>
      )}

      {c?.after && <div className="@container space-y-6">{c.after()}</div>}

      {c && (
        <div className="plm-takeaway">
          <Sparkles size={17} className="mt-0.5 flex-none text-blue-600" />
          <div className="text-[15px] leading-relaxed">
            <b>Key takeaway: </b>
            {c.takeaway}
          </div>
        </div>
      )}

      <footer className="grid gap-3 border-t border-slate-200 pt-6 sm:grid-cols-2">
        {prev ? (
          <button type="button" className="plm-pager" onClick={() => onPick(prev.id)}>
            <span className="plm-pager-k">
              <ArrowLeft size={14} /> Previous
            </span>
            <span className="plm-pager-t">{prev.title}</span>
          </button>
        ) : (
          <span className="hidden sm:block" />
        )}
        {next ? (
          <button type="button" className="plm-pager is-next" onClick={() => onPick(next.id)}>
            <span className="plm-pager-k">
              Next <ArrowRight size={14} />
            </span>
            <span className="plm-pager-t">{next.title}</span>
          </button>
        ) : (
          <button type="button" className="plm-pager is-next" onClick={onHome}>
            <span className="plm-pager-k">
              Overview <ArrowRight size={14} />
            </span>
            <span className="plm-pager-t">Back to Product Lifecycle Management</span>
          </button>
        )}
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

  if (!current) {
    return (
      <div className="sm-view w-full py-2">
        <Overview onPick={pick} />
      </div>
    );
  }

  return (
    <div className="sm-view">
      <div ref={topRef} className="grid items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)] xl:gap-12">
        <aside ref={asideRef} className="lg:sticky lg:top-[88px] lg:max-h-[calc(100vh-104px)] lg:overflow-y-auto lg:pr-1">
          <div className="lg:hidden">
            <button type="button" className="sm-btn mb-3 w-full justify-between" onClick={() => setNavOpen(!navOpen)} aria-expanded={navOpen}>
              <span className="flex items-center gap-2">
                <ListTree size={16} /> Topics
              </span>
              <ChevronDown size={14} className={`transition-transform ${navOpen ? 'rotate-180' : ''}`} />
            </button>
          </div>
          <div className={`${navOpen ? 'block' : 'hidden'} lg:block`}>
            <button type="button" className="mb-4 flex items-center gap-1 px-3 text-[13.5px] font-semibold text-blue-700 hover:text-blue-900" onClick={() => navigate(BASE)}>
              <ChevronRight size={14} className="rotate-180" /> PLM overview
            </button>
            <Sidebar current={current} onPick={pick} />
          </div>
        </aside>
        <div className="min-w-0">
          <AnimatePresence mode="wait">
            <SubView key={current} id={current} onPick={pick} onHome={() => navigate(BASE)} />
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
