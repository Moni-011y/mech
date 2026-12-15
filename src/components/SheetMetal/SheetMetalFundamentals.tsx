import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, ChevronDown, Circle, ListTree, PlayCircle } from 'lucide-react';
import SmViewport, { useNearViewport } from './SmViewport';
import { MirroredPart, useLoopClock } from './ProcessAnimation';
import { U_BRACKET_HALF, halfDeveloped, fmt } from './parts';
import { CHAPTERS, scrollToId, useSmProgress, type ChapterRef } from './outline';
import Chapter1 from './Chapter1';
import Chapter2 from './Chapter2';
import Chapter3 from './Chapter3';
import Chapter4 from './Chapter4';
import Chapter5 from './Chapter5';
import Chapter6 from './Chapter6';
import Chapter7 from './Chapter7';

const CHAPTER_BODIES = [Chapter1, Chapter2, Chapter3, Chapter4, Chapter5, Chapter6, Chapter7];
const TOPIC_COUNT = CHAPTERS.reduce((n, c) => n + c.topics.length, 0);
const APPROACH = ['Understand the concept', 'Perform the calculation', 'Build the 3D model', 'Generate the flat pattern', 'Verify the result'];

const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** flat sheet → bent component → back to flat, looping */
function HeroModel() {
  const near = useNearViewport<HTMLDivElement>('100px');
  const clock = useLoopClock(9, true, near.near);
  const t = clock.time;
  const angle = t < 1.4 ? 0 : t < 4 ? 90 * smooth((t - 1.4) / 2.6) : t < 6.2 ? 90 : t < 8.2 ? 90 * (1 - smooth((t - 6.2) / 2)) : 0;
  const label = angle < 1 ? 'Flat sheet' : angle > 89 ? 'Bent component' : 'Bending…';
  return (
    <div ref={near.ref}>
    <SmViewport
      camera={[2.6, 2.6, 4.2]}
      className="h-[17rem] sm:h-[22rem] lg:h-[25rem]"
      autoRotate
      hint={false}
      overlay={
        <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-full border border-blue-100 bg-white/90 px-3 py-1.5 text-[12.5px] font-extrabold text-slate-800 shadow-sm">
          <span className="h-2 w-2 animate-pulse rounded-full bg-blue-600" />
          {label} · {Math.round(angle)}°
        </div>
      }
    >
      <MirroredPart half={U_BRACKET_HALF} angle={angle} scale={0.032} />
    </SmViewport>
    </div>
  );
}

function ProgressRing({ pct }: { pct: number }) {
  return (
    <div className="sm-ring" style={{ ['--p' as string]: pct }}>
      <span>{pct}%</span>
    </div>
  );
}

function useActiveTopic() {
  const [active, setActive] = useState<string>(CHAPTERS[0].topics[0].id);
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('[data-topic]'));
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (vis[0]) setActive((vis[0].target as HTMLElement).dataset.topic!);
      },
      { rootMargin: '-140px 0px -55% 0px', threshold: 0 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return active;
}

function ChapterNav({ active, done, onPick }: { active: string; done: string[]; onPick?: () => void }) {
  const navigate = useNavigate();
  const activeCh = CHAPTERS.find((c) => c.topics.some((t) => t.id === active))?.id;
  const [open, setOpen] = useState<string[]>([CHAPTERS[0].id]);
  useEffect(() => {
    if (activeCh) setOpen((o) => (o.includes(activeCh) ? o : [...o, activeCh]));
  }, [activeCh]);
  return (
    <nav aria-label="Chapters" className="space-y-1">
      {CHAPTERS.map((c) => {
        const isOpen = open.includes(c.id);
        const isDone = done.includes(c.id);
        return (
          <div key={c.id}>
            <button
              type="button"
              className={`sm-nav-ch ${activeCh === c.id ? 'is-on' : ''}`}
              onClick={() => setOpen((o) => (o.includes(c.id) ? o.filter((x) => x !== c.id) : [...o, c.id]))}
              aria-expanded={isOpen}
            >
              <span className={`sm-nav-num ${isDone ? 'is-done' : ''}`}>{isDone ? '✓' : c.num}</span>
              <span className="flex-1 leading-tight">{c.title}</span>
              <ChevronDown size={16} className={`flex-none text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && (
              <div className="py-1 sm-fade">
                {c.topics.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`sm-nav-topic ${active === t.id ? 'is-on' : ''}`}
                    onClick={() => {
                      if (t.page) navigate(t.page);
                      else scrollToId(t.id);
                      onPick?.();
                    }}
                  >
                    <span className="mr-1.5 font-mono text-[11.5px] text-slate-400">{t.num}</span>
                    {t.title}
                    {t.page && <span className="ml-1.5 rounded bg-blue-600 px-1.5 py-px align-middle text-[10px] font-extrabold uppercase tracking-wide text-white">Lesson</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}

function ChapterBlock({ ch, index, done, toggle, children }: { ch: ChapterRef; index: number; done: string[]; toggle: (id: string) => void; children: ReactNode }) {
  const prev = CHAPTERS[index - 1];
  const next = CHAPTERS[index + 1];
  const isDone = done.includes(ch.id);
  return (
    <section id={ch.id} className="sm-topic space-y-6">
      <div className="sm-chapter-head">
        <div className="sm-chapter-num">{ch.num}</div>
        <div className="min-w-0 flex-1">
          <div className="font-mono text-[11.5px] font-extrabold uppercase tracking-[0.18em] text-cyan-200">Chapter {ch.num}</div>
          <h2 className="text-[clamp(1.35rem,2.4vw,1.9rem)] font-black leading-tight">{ch.title}</h2>
          <div className="mt-0.5 text-[13px] text-blue-100">{ch.topics.length} topics</div>
        </div>
        {isDone && (
          <span className="hidden items-center gap-1.5 rounded-full bg-emerald-400/20 px-3 py-1 text-[12.5px] font-extrabold text-emerald-200 sm:inline-flex">
            <CheckCircle2 size={15} /> Completed
          </span>
        )}
      </div>
      {children}
      <div className="sm-card flex flex-wrap items-center gap-3 p-4">
        <button type="button" className="sm-btn" disabled={!prev} onClick={() => prev && scrollToId(prev.id)}>
          <ArrowLeft size={16} /> {prev ? `Chapter ${prev.num}` : 'Previous'}
        </button>
        <button type="button" className={`sm-btn mx-auto ${isDone ? 'sm-btn-done' : 'sm-btn-primary'}`} onClick={() => toggle(ch.id)}>
          {isDone ? <CheckCircle2 size={16} /> : <Circle size={16} />}
          {isDone ? 'Completed — click to undo' : 'Mark as Completed'}
        </button>
        {next ? (
          <button type="button" className="sm-btn" onClick={() => scrollToId(next.id)}>
            Chapter {next.num} <ArrowRight size={16} />
          </button>
        ) : (
          <Link to="/topics/sheet-metal" className="sm-btn">
            Back to Sheet Metal <ArrowRight size={16} />
          </Link>
        )}
      </div>
    </section>
  );
}

export default function SheetMetalFundamentals() {
  const { done, toggle, pct } = useSmProgress();
  const active = useActiveTopic();
  const [mobileNav, setMobileNav] = useState(false);
  const activeCh = CHAPTERS.find((c) => c.topics.some((t) => t.id === active)) ?? CHAPTERS[0];
  const activeTopic = activeCh.topics.find((t) => t.id === active);
  const firstOpen = CHAPTERS.find((c) => !done.includes(c.id));
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="sm-view space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/topics/sheet-metal" className="sm-btn">
          <ArrowLeft size={16} /> Back to Sheet Metal
        </Link>
        <div className="flex items-center gap-2 text-[13px] font-bold text-slate-500">
          <BookOpen size={15} className="text-blue-600" /> Lasak Edu · Sheet Metal Design &amp; Engineering Handbook
        </div>
      </div>

      {/* ───── hero ───── */}
      <section className="sm-hero">
        <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          <div className="space-y-5">
            <div className="sm-eyebrow">
              <span className="h-2 w-2 rounded-full bg-blue-600" /> Lasak Edu handbook · {CHAPTERS.length} chapters · {TOPIC_COUNT} topics
            </div>
            <h1 className="sm-h1">
              SHEET METAL <span>DESIGN &amp; ENGINEERING</span>
            </h1>
            <p className="sm-sub">From basic concepts to advanced calculations — design smarter, build better.</p>
            <p className="sm-lead">
              A design engineer must understand how metal behaves during bending, how material thickness affects the final component, how to calculate bend
              allowance, how to determine flat patterns and how to prepare accurate manufacturing drawings. SolidWorks Sheet Metal turns those concepts into
              manufacturing-ready components.
            </p>
            <div className="rounded-2xl border border-blue-100 bg-white/80 p-3">
              <div className="mb-2 font-mono text-[11px] font-extrabold uppercase tracking-[0.16em] text-blue-600">Learning approach</div>
              <ol className="flex flex-wrap items-center gap-1.5">
                {APPROACH.map((a, i) => (
                  <li key={a} className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[12.5px] font-extrabold text-blue-900">
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-blue-600 font-mono text-[10.5px] text-white">{i + 1}</span>
                      {a}
                    </span>
                    {i < APPROACH.length - 1 && <ArrowRight size={13} className="text-blue-300" />}
                  </li>
                ))}
              </ol>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className="sm-btn sm-btn-primary sm-btn-lg" onClick={() => scrollToId(firstOpen ? (firstOpen.id === CHAPTERS[0].id ? CHAPTERS[0].topics[0].id : firstOpen.id) : CHAPTERS[0].topics[0].id)}>
                <PlayCircle size={19} /> {pct > 0 && pct < 100 ? 'Continue Learning' : 'Start Learning'}
              </button>
              <span className="text-[13px] font-semibold text-slate-500">
                Blank shown: U-bracket, t = 2 mm, R = 2 mm, K = 0.44 · developed length {fmt(2 * halfDeveloped(U_BRACKET_HALF))} mm
              </span>
            </div>
            {/* chapter progress */}
            <div className="sm-card flex items-center gap-4 p-3 sm:p-4">
              <ProgressRing pct={pct} />
              <div className="flex-1 space-y-2">
                <div className="text-[13px] font-extrabold uppercase tracking-wider text-slate-500">Chapter progress</div>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                  {CHAPTERS.map((c) => {
                    const d = done.includes(c.id);
                    return (
                      <button key={c.id} type="button" onClick={() => scrollToId(c.id)} className={`rounded-xl border px-2 py-1.5 text-left transition ${d ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 bg-white hover:border-blue-300'}`}>
                        <div className={`font-mono text-[11px] font-extrabold ${d ? 'text-emerald-700' : 'text-blue-600'}`}>{d ? '✓ DONE' : `CH ${c.num}`}</div>
                        <div className="truncate text-[11.5px] font-bold text-slate-800">{c.short}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
          <HeroModel />
        </div>
      </section>

      {/* ───── mobile / tablet chapter bar ───── */}
      <div className="sticky top-[76px] z-30 lg:hidden">
        <div className="sm-nav p-2">
          <button type="button" className="flex w-full items-center gap-3 px-2 py-1 text-left" onClick={() => setMobileNav(!mobileNav)} aria-expanded={mobileNav}>
            <ListTree size={18} className="flex-none text-blue-600" />
            <span className="min-w-0 flex-1">
              <span className="block font-mono text-[11px] font-extrabold text-blue-600">CHAPTER {activeCh.num} · {pct}% COMPLETE</span>
              <span className="block truncate text-[14px] font-extrabold text-slate-900">
                {activeTopic ? `${activeTopic.num} ${activeTopic.title}` : activeCh.title}
              </span>
            </span>
            <ChevronDown size={18} className={`flex-none text-slate-500 transition-transform ${mobileNav ? 'rotate-180' : ''}`} />
          </button>
          {mobileNav && (
            <div className="mt-2 max-h-[60vh] overflow-y-auto border-t border-slate-100 pt-2">
              <ChapterNav active={active} done={done} onPick={() => setMobileNav(false)} />
            </div>
          )}
        </div>
      </div>

      {/* ───── body ───── */}
      <div className="grid gap-6 lg:grid-cols-[270px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sm-nav sticky top-[118px] max-h-[calc(100vh-132px)] overflow-y-auto p-3">
            <div className="mb-2 flex items-center gap-3 px-1">
              <ProgressRing pct={pct} />
              <div>
                <div className="text-[12px] font-extrabold uppercase tracking-wider text-slate-500">Your progress</div>
                <div className="text-[14px] font-extrabold text-slate-900">
                  {done.filter((d) => CHAPTERS.some((c) => c.id === d)).length} / {CHAPTERS.length} chapters
                </div>
              </div>
            </div>
            <ChapterNav active={active} done={done} />
            <Link to="/topics/sheet-metal" className="sm-btn mt-3 w-full justify-center">
              <ArrowLeft size={15} /> Back to Sheet Metal
            </Link>
          </div>
        </aside>

        <div className="min-w-0 space-y-12">
          {CHAPTERS.map((ch, i) => {
            const Body = CHAPTER_BODIES[i];
            return (
              <ChapterBlock key={ch.id} ch={ch} index={i} done={done} toggle={toggle}>
                <Body />
              </ChapterBlock>
            );
          })}
        </div>
      </div>
    </div>
  );
}
