import { useState } from 'react';
import { useParams, Navigate } from 'react-router-dom';
import BilateralLayout from '../components/Tolerance/Bilateral/BilateralLayout';
import GdtSymbolSvg from '../components/Gdt/GdtSymbolSvg';
import GdtDemo from '../components/Tolerance/Geometric/GdtDemo';
import FcfPanel from '../components/Tolerance/Geometric/FcfPanel';
import { GEOM_HOME } from '../components/Tolerance/Geometric/GeometricToleranceSection';
import { CATEGORIES, SYMBOLS, findSymbol } from '../components/Tolerance/Geometric/gdtContent';
import type { Highlight } from '../components/Tolerance/Geometric/scenes/common';

const card = 'rounded-3xl border border-blue-100 bg-white p-6 sm:p-7 shadow-md';
const h = 'text-xl sm:text-2xl font-extrabold text-slate-900';
const p = 'mt-2 text-base sm:text-[17px] leading-relaxed text-slate-700';

export default function GdtSymbolPage() {
  const { symbolId } = useParams();
  const sym = findSymbol(symbolId);
  const [hl, setHl] = useState<Highlight>('symbol');
  if (!sym) return <Navigate to={GEOM_HOME} replace />;

  const idx = SYMBOLS.findIndex((s) => s.id === sym.id);
  const prev = SYMBOLS[idx - 1];
  const next = SYMBOLS[idx + 1];
  const cat = CATEGORIES.find((c) => c.id === sym.category)!;
  const backTo = `${GEOM_HOME}&cat=${sym.category}`;

  return (
    <BilateralLayout
      crumbs={[
        { label: 'Standards', to: '/standards' },
        { label: 'Tolerance', to: '/standards/tolerance' },
        { label: 'Geometrical Tolerance', to: backTo },
        { label: sym.name },
      ]}
      eyebrow={`${cat.title} · Symbol ${idx + 1} of ${SYMBOLS.length}`}
      title={sym.name}
      subtitle={sym.short}
      back={{ to: backTo, label: 'Back to Geometrical Tolerance' }}
      prev={prev ? { to: `/standards/tolerance/geometrical/${prev.id}`, label: `Previous: ${prev.name}` } : undefined}
      next={next ? { to: `/standards/tolerance/geometrical/${next.id}`, label: `Next: ${next.name}` } : undefined}
    >
      {/* symbol + definition + purpose */}
      <section className={`${card} grid gap-6 md:grid-cols-[auto_1fr] items-center`}>
        <div className="grid h-28 w-28 place-items-center rounded-3xl border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-white text-blue-700 shadow-inner">
          <GdtSymbolSvg name={sym.id} size={68} strokeWidth={2.2} />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <h2 className={h}>Definition</h2>
            <p className={p}>{sym.definition}</p>
          </div>
          <div>
            <h2 className={h}>Purpose</h2>
            <p className={p}>{sym.purpose}</p>
          </div>
        </div>
      </section>

      {/* FCF + 3D animation */}
      <section className={`${card} space-y-5`}>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-blue-600">Feature control frame &amp; 3D demonstration</div>
          <h2 className={h}>See the tolerance in action</h2>
        </div>
        <FcfPanel
          key={sym.id}
          spec={{
            symbolId: sym.id,
            symbolName: sym.name,
            definition: sym.definition,
            tol: sym.fcf.tol,
            diameter: sym.fcf.diameter,
            datums: sym.fcf.datums,
            note: sym.fcf.note,
          }}
          onHighlight={setHl}
        />
        <GdtDemo sym={sym} hl={hl} />
        <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
          <div className="text-sm font-extrabold text-slate-900">What the animation shows</div>
          <ul className="mt-2 grid gap-1.5 text-[15px] text-slate-700 sm:grid-cols-2">
            {sym.animation.map((a) => (
              <li key={a} className="flex gap-2">
                <span className="text-blue-600 font-bold">•</span>
                {a}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* how it works + zone */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className={card}>
          <h2 className={h}>How it works</h2>
          <p className={p}>{sym.howItWorks}</p>
        </div>
        <div className={card}>
          <h2 className={h}>Tolerance zone</h2>
          <p className={p}>{sym.zone}</p>
        </div>
      </section>

      {/* example + applications */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className={card}>
          <h2 className={h}>Engineering example</h2>
          <p className={p}>{sym.example}</p>
        </div>
        <div className={card}>
          <h2 className={h}>Applications in manufacturing</h2>
          <ul className="mt-3 flex flex-wrap gap-2.5">
            {sym.applications.map((a) => (
              <li key={a} className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-[15px] font-semibold text-slate-800">
                ✓ {a}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* key points */}
      <section className={card}>
        <h2 className={h}>Key learning points</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {sym.keyPoints.map((k) => (
            <li key={k} className="flex gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-[15px] text-slate-700">
              <span className="font-bold text-emerald-600">✔</span>
              {k}
            </li>
          ))}
        </ul>
      </section>
    </BilateralLayout>
  );
}
