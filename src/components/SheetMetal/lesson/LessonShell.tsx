import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Box, Calculator, CheckCircle2, Film, Layers, PenTool, Play, Video } from 'lucide-react';
import { Reveal } from '../blocks';
import { scrollToId } from '../outline';
import { useInViewAutoplay } from '../../../hooks/useInViewAutoplay';

/* Shared layout for the Sheet Metal lesson pages (Bend Allowance, Bend Deduction, …):
   hero → sticky section tabs → Theory · 2D Animation · 3D Animation · Video · Calculator */

export const LESSONS = [
  { path: '/topics/sheet-metal/bend-allowance', title: 'Bend Allowance' },
  { path: '/topics/sheet-metal/bend-deduction', title: 'Bend Deduction' },
  { path: '/topics/sheet-metal/bending-radius', title: 'Bending Radius' },
  { path: '/topics/sheet-metal/flat-pattern', title: 'Flat Pattern' },
  { path: '/topics/sheet-metal/solidworks', title: 'SolidWorks Workflow' },
  { path: '/topics/sheet-metal/industrial-examples', title: 'Industrial Examples' },
  { path: '/topics/sheet-metal/exercises', title: 'Exercises' },
];

const SECTIONS = [
  { key: 'theory', label: 'Theory', icon: BookOpen },
  { key: '2d', label: '2D Animation', icon: PenTool },
  { key: '3d', label: '3D Animation', icon: Box },
  { key: 'video', label: 'Video', icon: Film },
  { key: 'calc', label: 'Calculator', icon: Calculator },
] as const;

function SectionHead({ id, num, icon: Icon, title, sub }: { id: string; num: string; icon: typeof BookOpen; title: string; sub: string }) {
  return (
    <div id={id} className="sm-topic sm-chapter-head">
      <div className="sm-chapter-num">
        <Icon size={24} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="font-mono text-[11.5px] font-extrabold uppercase tracking-[0.18em] text-cyan-200">Section {num}</div>
        <h2 className="text-[clamp(1.3rem,2.3vw,1.8rem)] font-black leading-tight">{title}</h2>
        <div className="mt-0.5 text-[13px] text-blue-100">{sub}</div>
      </div>
    </div>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <Reveal>
      <div className={`sm-card sm-glow p-5 sm:p-7 ${className}`}>{children}</div>
    </Reveal>
  );
}

export function SubHead({ n, children }: { n: string; children: ReactNode }) {
  return (
    <h3 className="flex items-baseline gap-2 text-[clamp(1.1rem,1.6vw,1.3rem)] font-black text-[#0b2545]">
      <span className="font-mono text-[13px] text-blue-600">{n}</span>
      {children}
    </h3>
  );
}

export function VideoSlot({ src, title }: { src: string; title: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useInViewAutoplay(ref);
  if (!src) {
    return (
      <div className="sm-viewport relative grid aspect-video w-full place-items-center overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(37,99,235,.12),transparent_60%)]" />
        <div className="relative flex flex-col items-center gap-3 px-6 text-center">
          <div className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-lg">
            <Video size={30} />
          </div>
          <div className="text-[18px] font-black text-[#0b2545]">{title} video</div>
          <div className="max-w-sm text-[14px] text-slate-500">The lesson video will appear here.</div>
        </div>
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-2xl border border-blue-100 bg-black shadow-[0_20px_50px_-30px_rgba(11,37,69,.8)]">
      <video ref={ref} src={src} className="aspect-video w-full" controls muted playsInline loop preload="metadata" />
    </div>
  );
}

function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const onScroll = () => {
      let cur = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < 200) cur = id;
      }
      setActive(cur);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.join(',')]);
  return active;
}

export interface LessonProps {
  /** short id prefix for section anchors, e.g. 'ba' */
  slug: string;
  /** route of this lesson (must be listed in LESSONS) */
  path: string;
  /** plain name, e.g. 'Bend Allowance' */
  name: string;
  /** first and second word of the big heading */
  title: [string, string];
  /** shown in the top-right crumb, e.g. 'Chapter 04 · Topic 5' */
  crumb: string;
  sub: string;
  heroFormula?: ReactNode;
  heroVisual: ReactNode;
  theory: ReactNode;
  anim2d: ReactNode;
  anim3d: ReactNode;
  video: string;
  calc: ReactNode;
  takeaway: ReactNode;
  subs: { theory: string; anim2d: string; anim3d: string; video: string; calc: string };
  calcTitle?: string;
}

export default function LessonShell(p: LessonProps) {
  const ids = SECTIONS.map((s) => `${p.slug}-${s.key}`);
  const active = useActiveSection(ids);
  const here = LESSONS.findIndex((l) => l.path === p.path);
  const next = LESSONS[here + 1];
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [p.slug]);

  const body = [p.theory, p.anim2d, p.anim3d, <VideoSlot key="v" src={p.video} title={p.name} />, p.calc];
  const subs = [p.subs.theory, p.subs.anim2d, p.subs.anim3d, p.subs.video, p.subs.calc];

  return (
    <div className="sm-view space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/topics/sheet-metal" className="sm-btn">
          <ArrowLeft size={16} /> Back to Sheet Metal
        </Link>
        <div className="flex items-center gap-2 text-[13px] font-bold text-slate-500">
          <Layers size={15} className="text-blue-600" /> Sheet Metal · {p.crumb}
        </div>
      </div>

      <section className="sm-hero">
        <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="space-y-4">
            <div className="sm-eyebrow">
              <span className="h-2 w-2 rounded-full bg-blue-600" /> Lesson · Theory · 2D · 3D · Video
            </div>
            <h1 className="sm-h1">
              {p.title[0]} <span>{p.title[1]}</span>
            </h1>
            <p className="sm-sub">{p.sub}</p>
            {p.heroFormula && <div className="sm-formula !justify-start !text-[clamp(1.1rem,2vw,1.45rem)]">{p.heroFormula}</div>}
            <div className="flex flex-wrap gap-2">
              <button type="button" className="sm-btn sm-btn-primary sm-btn-lg" onClick={() => scrollToId(ids[0])}>
                <BookOpen size={18} /> Start with theory
              </button>
              <button type="button" className="sm-btn sm-btn-lg" onClick={() => scrollToId(ids[1])}>
                <Play size={18} /> Watch the animation
              </button>
            </div>
          </div>
          <div className="sm-card p-3">{p.heroVisual}</div>
        </div>
      </section>

      <div className="sticky top-[76px] z-30">
        <div className="sm-nav flex gap-1.5 overflow-x-auto p-2">
          {SECTIONS.map((s, i) => (
            <button key={s.key} type="button" onClick={() => scrollToId(ids[i])} className={`sm-chip flex-none ${active === ids[i] ? 'is-on' : ''}`}>
              <s.icon size={14} />
              {s.key === 'calc' && p.calcTitle ? p.calcTitle : s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-12">
        {SECTIONS.map((s, i) => (
          <section key={s.key} className="space-y-5">
            <SectionHead id={ids[i]} num={String(i + 1).padStart(2, '0')} icon={s.icon} title={s.key === 'calc' && p.calcTitle ? p.calcTitle : s.label} sub={subs[i]} />
            {s.key === 'theory' ? body[i] : <Card>{body[i]}</Card>}
          </section>
        ))}

        <div className="sm-card flex flex-wrap items-center gap-3 p-4">
          <Link to="/topics/sheet-metal" className="sm-btn">
            <ArrowLeft size={16} /> Back to Sheet Metal
          </Link>
          <div className="sm-takeaway flex-1 !py-2.5">
            <CheckCircle2 size={18} className="mt-0.5 flex-none text-amber-300" />
            <span className="text-[14.5px]">
              <b>Key takeaway · </b>
              {p.takeaway}
            </span>
          </div>
          {next && (
            <Link to={next.path} className="sm-btn sm-btn-primary">
              Next: {next.title} <ArrowRight size={16} />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
