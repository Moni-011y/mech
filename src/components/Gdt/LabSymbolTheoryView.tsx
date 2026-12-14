import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import SymbolAnimationPair from './SymbolAnimationPair';

interface LabSymbolTheoryViewProps {
  symbol: {
    id: string;
    sym: string;
    name: string;
    cat: string;
    catColor: string;
    desc: string;
    fcf?: string;
    toleranceZone?: string;
    datumReq?: string;
    inspection?: string;
  };
  cardData?: any;
  onBackToSymbols: () => void;
  onExploreVideo: () => void;
}

export const LabSymbolTheoryView: React.FC<LabSymbolTheoryViewProps> = ({
  symbol,
  cardData,
  onBackToSymbols,
  onExploreVideo,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    setScrollProgress(max > 0 ? Math.min(100, Math.round((el.scrollTop / max) * 100)) : 100);
  };

  const definition = cardData?.definition || symbol.desc;
  const purpose =
    cardData?.purpose ||
    `Controls ${symbol.name.toLowerCase()} variation on mechanical features so parts assemble and function reliably.`;
  const howItWorks =
    cardData?.howItWorks ||
    symbol.toleranceZone ||
    `Establishes a standardized ${symbol.cat.toLowerCase()} tolerance zone that the actual manufactured feature must lie within.`;
  const toleranceZoneText =
    symbol.toleranceZone ||
    `A ${symbol.cat.toLowerCase()} boundary defined by two parallel planes, coaxial cylinders, or concentric boundaries within which the actual surface or axis must lie.`;
  const inspection =
    symbol.inspection ||
    `Measured using precision CMM probing, surface plates, or dial indicators referenced to the specified datums.`;
  const keyPoints = cardData?.keyPoints || [
    `Category: ${symbol.cat}`,
    symbol.datumReq ? `Datum Requirement: ${symbol.datumReq}` : 'Verify datum precedence in the Feature Control Frame.',
    'Always interpret together with the Feature Control Frame tolerance value and modifiers.',
  ];

  return (
    <motion.div
      ref={scrollRef}
      onScroll={handleScroll}
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      className="fixed inset-0 z-50 w-screen h-screen overflow-y-auto bg-gradient-to-br from-sky-50 via-white to-cyan-50/80 text-slate-900"
    >
      {/* Sticky Top Navigation Bar */}
      <header className="sticky top-0 z-20 border-b border-cyan-200/80 bg-white/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToSymbols}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-800 hover:border-cyan-300 hover:bg-cyan-50 transition"
          >
            <span>←</span>
            <span>Back to Symbols</span>
          </button>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-300 bg-cyan-50 text-2xl font-bold text-cyan-700">
              {symbol.sym}
            </div>
            <div>
              <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-cyan-700">
                GD&amp;T Fundamentals · {symbol.cat}
              </div>
              <h1 className="text-base sm:text-xl font-extrabold text-slate-900 leading-tight">
                {symbol.name}
              </h1>
            </div>
          </div>

          <div className="hidden sm:block text-xs font-mono font-semibold text-slate-500">
            {scrollProgress}% Read
          </div>
        </div>
        {/* Reading Progress Bar */}
        <div className="h-1 w-full bg-slate-100">
          <div
            className="h-full bg-gradient-to-r from-cyan-500 to-blue-600 transition-all duration-150"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>
      </header>

      {/* Main Full-Screen Theory Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-8">
        {/* Hero Overview */}
        <div className="rounded-3xl border border-cyan-200 bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-cyan-300 bg-sky-50 text-5xl font-bold text-cyan-700">
              {symbol.sym}
            </div>
            <div className="space-y-1.5">
              <span
                className="inline-block rounded-full px-3 py-0.5 text-xs font-mono font-bold uppercase tracking-wider text-white"
                style={{ backgroundColor: symbol.catColor || '#0284c7' }}
              >
                {symbol.cat} TOLERANCE
              </span>
              <h2 className="text-2xl sm:text-4xl font-black text-slate-900">{symbol.name}</h2>
            </div>
          </div>
          <p className="mt-5 text-base sm:text-lg font-medium text-slate-800 leading-relaxed">{definition}</p>
        </div>

        {/* Structured Theory Sections */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-cyan-900">
              What is {symbol.name}?
            </h3>
            <p className="mt-2.5 text-sm sm:text-base font-medium text-slate-700 leading-relaxed">{definition}</p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-cyan-900">
              Purpose of {symbol.name}
            </h3>
            <p className="mt-2.5 text-sm sm:text-base font-medium text-slate-700 leading-relaxed">{purpose}</p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-cyan-900">
              How {symbol.name} Works
            </h3>
            <p className="mt-2.5 text-sm sm:text-base font-medium text-slate-700 leading-relaxed">{howItWorks}</p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-cyan-900">
              {symbol.name} Tolerance Zone
            </h3>
            <p className="mt-2.5 text-sm sm:text-base font-medium text-slate-700 leading-relaxed">{toleranceZoneText}</p>
          </section>
        </div>

        {/* Engineering Drawing Interpretation & Manufacturing/Inspection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="rounded-2xl border border-cyan-200 bg-sky-50/60 p-6">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-cyan-950">
              Engineering Drawing Interpretation
            </h3>
            <p className="mt-2 text-sm font-medium text-slate-800">
              Specified on engineering drawings using a standardized Feature Control Frame:
            </p>
            <div className="mt-4 inline-block rounded-xl border-2 border-slate-900 bg-white px-5 py-2.5 font-mono text-base font-bold text-slate-900 shadow-xs">
              {symbol.fcf || `${symbol.sym} | 0.05 | A`}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-cyan-900">
              Manufacturing &amp; Inspection Applications
            </h3>
            <p className="mt-2.5 text-sm sm:text-base font-medium text-slate-700 leading-relaxed">{inspection}</p>
          </section>
        </div>

        {/* Important Points to Remember */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
            Important Points to Remember
          </h3>
          <ul className="mt-3 space-y-2.5 text-sm sm:text-base font-medium text-slate-700">
            {keyPoints.map((pt: string, i: number) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-500" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* 3D (left) and 2D (right) animations, directly above Explore Video */}
        <SymbolAnimationPair key={symbol.id} id={symbol.id} name={symbol.name} />

        {/* Bottom Video CTA */}
        <section className="rounded-3xl border border-cyan-300 bg-gradient-to-r from-slate-900 via-slate-800 to-cyan-950 p-6 sm:p-8 text-white shadow-lg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1.5">
              <h3 className="text-xl sm:text-2xl font-extrabold">Ready to Explore {symbol.name}?</h3>
              <p className="text-sm text-cyan-100/90 max-w-xl">
                Watch a visual explanation to understand how this GD&amp;T concept works in real engineering applications.
              </p>
            </div>
            <button
              type="button"
              onClick={onExploreVideo}
              className="inline-flex shrink-0 items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-cyan-500/30 hover:from-cyan-400 hover:to-blue-500 hover:scale-[1.02] active:scale-[0.99] transition-all"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z" />
              </svg>
              <span>Explore Video</span>
            </button>
          </div>
        </section>
      </main>
    </motion.div>
  );
};

export default LabSymbolTheoryView;
