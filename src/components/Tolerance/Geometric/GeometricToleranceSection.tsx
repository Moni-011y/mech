import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import GdtSymbolSvg from '../../Gdt/GdtSymbolSvg';
import { CATEGORIES, symbolsOf, type CategoryId } from './gdtContent';

export const GEOM_HOME = '/standards/tolerance?lesson=dim-vs-geom';

const OBJECTIVES = [
  'Understand the basic principles of GD&T.',
  'Identify and interpret standard GD&T symbols.',
  'Visualize geometric tolerance zones in 3D.',
  'Learn how GD&T is applied in real engineering components.',
];

const CAT_TONE: Record<CategoryId, { ring: string; chip: string; sel: string }> = {
  form: { ring: 'hover:border-sky-400', chip: 'bg-sky-500', sel: 'border-sky-500 bg-sky-50' },
  profile: { ring: 'hover:border-indigo-400', chip: 'bg-indigo-500', sel: 'border-indigo-500 bg-indigo-50' },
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
  const category = CATEGORIES.find((c) => c.id === cat)!;
  const symbols = symbolsOf(cat);

  return (
    <div className="space-y-8">
      {/* 1 · Title & introduction */}
      <header className="rounded-3xl lx-glow lx-shine p-6 sm:p-9 space-y-4">
        <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-blue-600">Chapter 09 · Tolerance</div>
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900">Geometrical Tolerance (GD&amp;T)</h1>
        <p className="text-base sm:text-lg leading-relaxed text-slate-700">
          Geometrical Dimensioning and Tolerancing (GD&amp;T) is an engineering language used to define the allowable variations in the geometry of a
          manufactured component. It controls the form, profile, orientation, runout and location of features to ensure accurate manufacturing, proper
          assembly, and interchangeability.
        </p>
        <p className="text-base sm:text-lg leading-relaxed text-slate-700">
          Unlike dimensional tolerances, which control the <strong>size</strong> of a component, geometrical tolerances control the{' '}
          <strong>geometric characteristics</strong> of its features.
        </p>
      </header>

      {/* 2 · Learning objectives */}
      <section className="rounded-3xl lx-glow p-6 sm:p-8">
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
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {CATEGORIES.map((c) => {
            const tone = CAT_TONE[c.id];
            const on = c.id === cat;
            const syms = symbolsOf(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCat(c.id)}
                className={`rounded-2xl border-2 p-4 text-left lx-shine lx-shine-edge hover:-translate-y-0.5 ${on ? tone.sel : `border-slate-200 bg-white ${tone.ring}`}`}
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
              className="group rounded-2xl lx-glow lx-lift lx-shine p-5"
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
      </section>

    </div>
  );
}
