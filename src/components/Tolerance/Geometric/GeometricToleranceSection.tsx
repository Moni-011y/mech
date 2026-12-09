import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import GdtSymbolSvg from '../../Gdt/GdtSymbolSvg';
import { CATEGORIES, QUIZZES, symbolsOf, type CategoryId } from './gdtContent';
import { GdtViewport } from './GdtDemo';
import { PositionScene } from './scenes/locationScenes';
import { K, getStatus, type Highlight } from './scenes/common';
import FcfPanel from './FcfPanel';
import DatumSection from './DatumSection';
import QuizCard from './QuizCard';

export const GEOM_HOME = '/standards/tolerance?lesson=dim-vs-geom';

const OBJECTIVES = [
  'Understand the basic principles of GD&T.',
  'Identify and interpret standard GD&T symbols.',
  'Understand datum references and feature control frames.',
  'Visualize geometric tolerance zones in 3D.',
  'Learn how GD&T is applied in real engineering components.',
];

const CAT_TONE: Record<CategoryId, { ring: string; chip: string; sel: string }> = {
  form: { ring: 'hover:border-sky-400', chip: 'bg-sky-500', sel: 'border-sky-500 bg-sky-50' },
  orientation: { ring: 'hover:border-emerald-400', chip: 'bg-emerald-500', sel: 'border-emerald-500 bg-emerald-50' },
  location: { ring: 'hover:border-amber-400', chip: 'bg-amber-500', sel: 'border-amber-500 bg-amber-50' },
  runout: { ring: 'hover:border-violet-400', chip: 'bg-violet-500', sel: 'border-violet-500 bg-violet-50' },
};

function initialCategory(): CategoryId {
  if (typeof window === 'undefined') return 'form';
  const c = new URLSearchParams(window.location.search).get('cat');
  return CATEGORIES.some((x) => x.id === c) ? (c as CategoryId) : 'form';
}

export default function GeometricToleranceSection() {
  const [cat, setCat] = useState<CategoryId>(initialCategory);
  const [fcfHl, setFcfHl] = useState<Highlight>('symbol');
  const category = CATEGORIES.find((c) => c.id === cat)!;
  const symbols = symbolsOf(cat);

  const dev = 0.07;
  const tol = 0.1;

  return (
    <div className="space-y-8">
      {/* 1 · Title & introduction */}
      <header className="rounded-3xl border border-blue-100 bg-white p-6 sm:p-9 shadow-lg space-y-4">
        <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-blue-600">Chapter 09 · Tolerance</div>
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900">Geometrical Tolerance (GD&amp;T)</h1>
        <p className="text-base sm:text-lg leading-relaxed text-slate-700">
          Geometrical Dimensioning and Tolerancing (GD&amp;T) is an engineering language used to define the allowable variations in the geometry of a
          manufactured component. It controls the shape, orientation, location, and runout of features to ensure accurate manufacturing, proper
          assembly, and interchangeability.
        </p>
        <p className="text-base sm:text-lg leading-relaxed text-slate-700">
          Unlike dimensional tolerances, which control the <strong>size</strong> of a component, geometrical tolerances control the{' '}
          <strong>geometric characteristics</strong> of its features.
        </p>
      </header>

      {/* 2 · Learning objectives */}
      <section className="rounded-3xl border border-blue-100 bg-gradient-to-br from-white to-blue-50 p-6 sm:p-8 shadow-md">
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Learning objectives</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {OBJECTIVES.map((o) => (
            <li key={o} className="flex items-start gap-2.5 text-base text-slate-700">
              <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-blue-600" />
              {o}
            </li>
          ))}
        </ul>
      </section>

      {/* 3 · Category cards */}
      <section id="gdt-categories" className="space-y-4 scroll-mt-28">
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">GD&amp;T symbol categories</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {CATEGORIES.map((c) => {
            const tone = CAT_TONE[c.id];
            const on = c.id === cat;
            const syms = symbolsOf(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCat(c.id)}
                className={`rounded-2xl border-2 p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${on ? tone.sel : `border-slate-200 bg-white ${tone.ring}`}`}
              >
                <div className="flex items-center gap-2.5">
                  <span className={`grid h-9 w-9 place-items-center rounded-lg text-lg font-extrabold text-white ${tone.chip}`}>{c.letter}</span>
                  <span className="text-lg font-extrabold text-slate-900">{c.title}</span>
                </div>
                <p className="mt-2 text-[15px] leading-snug text-slate-600">{c.blurb}</p>
                <div className="mt-3 flex items-center gap-3 text-slate-800">
                  {syms.map((s) => (
                    <GdtSymbolSvg key={s.id} name={s.id} size={26} strokeWidth={2.2} />
                  ))}
                </div>
                <div className="mt-2 text-xs font-bold uppercase tracking-wide text-slate-500">{c.needsDatum}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4 · Individual symbol cards of the selected category */}
      <section className="space-y-4 scroll-mt-28" id={`cat-${cat}`}>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-blue-600">
            Category {category.letter}
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{category.title}</h2>
          <p className="mt-1 text-base text-slate-600">{category.blurb} Click a symbol to open its lesson and 3D animation.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {symbols.map((s) => (
            <Link
              key={s.id}
              to={`/standards/tolerance/geometrical/${s.id}`}
              className="group rounded-2xl border border-blue-100 bg-white p-5 shadow-md transition hover:-translate-y-1 hover:border-blue-400 hover:shadow-xl hover:shadow-blue-500/15"
            >
              <div className="flex items-center gap-4">
                <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border-2 border-blue-200 bg-blue-50 text-blue-700">
                  <GdtSymbolSvg name={s.id} size={38} strokeWidth={2.2} />
                </span>
                <div>
                  <div className="text-lg font-extrabold text-slate-900 leading-tight">{s.name}</div>
                  <div className="text-sm font-semibold text-slate-500">{category.needsDatum}</div>
                </div>
              </div>
              <p className="mt-3 text-[15px] leading-snug text-slate-600">{s.short}</p>
              <div className="mt-3 flex items-center gap-1.5 text-sm font-extrabold text-blue-700 group-hover:text-blue-500">
                Open 3D lesson <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>
          ))}
        </div>
        <QuizCard key={cat} title={`${category.title} quiz`} questions={QUIZZES[cat]} />
      </section>

      {/* 8 · Feature control frame */}
      <section id="feature-control-frame" className="scroll-mt-28 space-y-5 rounded-3xl border border-blue-100 bg-white p-5 sm:p-8 shadow-lg">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-blue-600">Feature control frame</div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Reading a feature control frame</h2>
          <p className="mt-2 text-base sm:text-lg leading-relaxed text-slate-700">
            A feature control frame (FCF) is the rectangular box on a drawing that communicates the geometric characteristic symbol, the tolerance
            value, the diameter symbol where applicable, the datum references where applicable, and any material condition modifiers (such as MMC
            or LMC).
          </p>
        </div>
        <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr] items-start">
          <FcfPanel
            spec={{
              symbolId: 'position',
              symbolName: 'Position',
              definition: 'Position controls the location of a feature relative to theoretically exact coordinates.',
              tol: '0.10',
              diameter: true,
              datums: ['A', 'B', 'C'],
              note: 'Material condition modifiers (Ⓜ MMC, Ⓛ LMC) may follow the tolerance or a datum when they apply.',
            }}
            onHighlight={setFcfHl}
            featureLabel="Drilled hole on the plate"
          />
          <GdtViewport camera={[0.4, 6.4, 5.6]} className="h-[20rem] sm:h-[24rem]">
            <PositionScene dv={dev * K} tz={tol * K} status={getStatus(dev, tol)} time={0} hl={fcfHl} devMm={dev} tolMm={tol} />
          </GdtViewport>
        </div>
      </section>

      {/* 9 · Datum reference system */}
      <DatumSection />
    </div>
  );
}
