import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import GdtSymbolSvg from './GdtSymbolSvg';
import CadFeatureControlFrame from './CadFeatureControlFrame';
import Gdt3dSymbolCanvas from './Gdt3dSymbolCanvas';
import { JITTER_EASE } from '../Motion/MotionPrimitives';
import {
  GDT_SYMBOLS_DATA,
  GDT_CATEGORIES_METADATA,
  type GdtSymbolCardData,
  type GdtCategory,
} from './gdtData';

export const GdtCardsSection: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<GdtCategory | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedSymbol, setExpandedSymbol] = useState<GdtSymbolCardData | null>(null);
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);

  // Filtered symbols
  const filteredSymbols = useMemo(() => {
    return GDT_SYMBOLS_DATA.filter((sym) => {
      const matchesCat = selectedCategory === 'ALL' || sym.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        sym.name.toLowerCase().includes(q) ||
        sym.whatItControls.toLowerCase().includes(q) ||
        sym.categoryLabel.toLowerCase().includes(q) ||
        sym.typicalApplication.some((app) => app.toLowerCase().includes(q));
      return matchesCat && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  // Group by category for visually separated layout
  const categoriesList: GdtCategory[] = ['FORM', 'PROFILE', 'ORIENTATION', 'LOCATION', 'RUNOUT'];

  return (
    <section className="w-full flex flex-col gap-10">
      {/* ── SECTION HEADER & BLUEPRINT BANNER ── */}
      <div className="relative rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 overflow-hidden shadow-sm">
        {/* Engineering CAD Grid Background Pattern */}
        <div
          className="absolute inset-0 pointer-events-none opacity-40"
          style={{
            backgroundImage: `
              linear-gradient(rgba(37, 99, 235, 0.05) 1px, transparent 1px),
              linear-gradient(90deg, rgba(37, 99, 235, 0.05) 1px, transparent 1px)
            `,
            backgroundSize: '24px 24px',
          }}
        />

        {/* Blueprint Corner Registration Marks */}
        <div className="absolute top-2.5 left-3 text-[10px] font-mono text-blue-600/40">+ [0,0]</div>
        <div className="absolute top-2.5 right-3 text-[10px] font-mono text-blue-600/40">[CAD_REF] +</div>

        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 pt-2">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-mono font-bold tracking-wider">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping" />
              SECTION 14 · INTERACTIVE GD&amp;T SYMBOL MATRIX
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 font-tech">
              ENGINEERING GD&amp;T <span className="text-blue-600">CHARACTERISTICS</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Explore all 14 standard Geometric Dimensioning &amp; Tolerancing symbols formatted as CAD engineering cards.
              Each card features vector linework, ASME/ISO definitions, controls, tolerance examples, datum rules, and live Feature Control Frames.
            </p>
          </div>

          {/* Quick Stats Pill Counters */}
          <div className="grid grid-cols-3 gap-3 self-stretch lg:self-auto shrink-0 font-mono">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
              <span className="block text-2xl font-black text-blue-600">14</span>
              <span className="text-[10px] text-slate-500 uppercase tracking-widest">Symbols</span>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
              <span className="block text-2xl font-black text-indigo-600">5</span>
              <span className="text-[10px] text-slate-500 uppercase tracking-widest">Categories</span>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
              <span className="block text-2xl font-black text-emerald-600">3D</span>
              <span className="text-[10px] text-slate-500 uppercase tracking-widest">Interactive</span>
            </div>
          </div>
        </div>

        {/* Controls Bar: Category Filters & Search */}
        <div className="relative z-10 mt-6 pt-6 border-t border-slate-100 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 font-mono">
            <button
              onClick={() => setSelectedCategory('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                selectedCategory === 'ALL'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
              }`}
            >
              <span>ALL</span>
              <span className="text-[10px] opacity-80">(14)</span>
            </button>

            {categoriesList.map((catKey) => {
              const meta = GDT_CATEGORIES_METADATA[catKey];
              const count = GDT_SYMBOLS_DATA.filter((s) => s.category === catKey).length;
              const isSelected = selectedCategory === catKey;
              return (
                <button
                  key={catKey}
                  onClick={() => setSelectedCategory(catKey)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 border ${
                    isSelected
                      ? 'shadow-sm ring-1'
                      : 'bg-slate-50 text-slate-600 hover:text-slate-900 border-slate-200 hover:border-slate-300'
                  }`}
                  style={{
                    backgroundColor: isSelected ? `${meta.color}25` : undefined,
                    borderColor: isSelected ? meta.color : undefined,
                    color: isSelected ? meta.color : undefined,
                  }}
                >
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
                  <span>{meta.name.replace(' Controls', '')}</span>
                  <span className="text-[10px] opacity-75">({count})</span>
                </button>
              );
            })}
          </div>

          {/* Search Input Box */}
          <div className="relative w-full md:w-64 shrink-0 font-mono">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search symbol, control, or application..."
              className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 rounded-lg px-3.5 py-1.5 text-xs text-slate-900 placeholder-slate-400 outline-none transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1.5 text-xs text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── VISUALLY SEPARATED CATEGORIES CONTAINER ── */}
      <div className="space-y-12">
        {categoriesList.map((catKey) => {
          const categoryMeta = GDT_CATEGORIES_METADATA[catKey];
          const symbolsInCat = filteredSymbols.filter((s) => s.category === catKey);

          // If filtering and this category has no items matching, hide it
          if (symbolsInCat.length === 0) return null;

          return (
            <div key={catKey} className="space-y-4">
              {/* Category Header with Engineering Title Block */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200 gap-2">
                <div className="flex items-center gap-3">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center font-black font-mono text-sm border bg-cyan-50 border-cyan-200 text-cyan-700"
                  >
                    0{categoryMeta.code === 'FORM' ? 1 : categoryMeta.code === 'PROFILE' ? 2 : categoryMeta.code === 'ORIENTATION' ? 3 : categoryMeta.code === 'LOCATION' ? 4 : 5}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-black text-slate-900 uppercase tracking-wider font-mono">
                        {categoryMeta.name}
                      </h3>
                      <span
                        className="text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase bg-teal-50 text-teal-700 border border-teal-200"
                      >
                        {symbolsInCat.length} {symbolsInCat.length === 1 ? 'Symbol' : 'Symbols'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">{categoryMeta.description}</p>
                  </div>
                </div>

                {/* Datum rule reminder pill */}
                <div className="self-start sm:self-auto text-[11px] font-mono px-3 py-1 rounded bg-slate-100 border border-slate-200 text-slate-600">
                  <span className="text-slate-500 mr-1.5">Rule:</span>
                  <span className="text-slate-800 font-semibold">{categoryMeta.requiresDatumSummary}</span>
                </div>
              </div>

              {/* Engineering Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-5">
                {symbolsInCat.map((item, idx) => {
                  const isHovered = hoveredCardId === item.id;
                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.08 }}
                      transition={{ duration: 0.4, delay: Math.min(idx * 0.05, 0.2), ease: JITTER_EASE }}
                      onMouseEnter={() => setHoveredCardId(item.id)}
                      onMouseLeave={() => setHoveredCardId(null)}
                      className={`relative bg-white rounded-xl border border-slate-200 transition-all duration-200 flex flex-col justify-between overflow-hidden group shadow-sm ${
                        isHovered ? '-translate-y-0.5 shadow-md' : ''
                      }`}
                      style={{
                        borderColor: isHovered ? '#06b6d4' : undefined,
                      }}
                    >
                      {/* Top CAD Reticle & Corner Accents */}
                      <div className="absolute top-3 right-3 flex items-center gap-1 font-mono text-[10px] text-slate-400 group-hover:text-cyan-600 transition">
                        <span>#0{item.symbolNumber}</span>
                      </div>

                      {/* Card Content Top Body */}
                      <div className="p-5 space-y-4">
                        {/* Symbol Header Bezel */}
                        <div className="flex items-start gap-3.5">
                          {/* CAD Bezel Icon Container */}
                          <div
                            className="w-12 h-12 rounded-lg flex items-center justify-center shrink-0 border border-cyan-200 bg-cyan-50/80 transition-colors duration-200 group-hover:bg-cyan-100/70"
                          >
                            <GdtSymbolSvg
                              name={item.svgName}
                              size={28}
                              color="#0891b2"
                              strokeWidth={2.4}
                              className="transition-transform duration-200 group-hover:scale-105"
                            />
                          </div>

                          {/* Symbol Name & Category */}
                          <div className="min-w-0 flex-1 pr-6">
                            <span
                              className="inline-block text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded mb-1 bg-teal-50 text-teal-700 border border-teal-200/80"
                            >
                              {item.category}
                            </span>
                            <h4 className="text-base font-bold text-slate-900 tracking-tight group-hover:text-cyan-700 transition truncate">
                              {item.name}
                            </h4>
                            <div className="text-[11px] font-mono mt-0.5 line-clamp-1">
                              {item.datumRequired ? (
                                <span className="text-amber-700 flex items-center gap-1 font-medium">
                                  <span>⚠</span> Datum Required
                                </span>
                              ) : (
                                <span className="text-teal-700 flex items-center gap-1 font-medium">
                                  <span>✓</span> No Datum Required
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Controls Field */}
                        <div className="space-y-1">
                          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block font-bold">
                            What It Controls
                          </span>
                          <p className="text-xs text-slate-800 leading-snug font-medium line-clamp-2">
                            {item.whatItControls}
                          </p>
                        </div>

                        {/* Simple Explanation */}
                        <div className="space-y-1">
                          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block font-bold">
                            Simple Explanation
                          </span>
                          <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                            {item.simpleExplanation}
                          </p>
                        </div>

                        {/* Typical Applications Tags */}
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block font-bold">
                            Typical Applications
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {item.typicalApplication.slice(0, 3).map((app, i) => (
                              <span
                                key={i}
                                className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200"
                              >
                                {app}
                              </span>
                            ))}
                            {item.typicalApplication.length > 3 && (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 border border-slate-200">
                                +{item.typicalApplication.length - 3}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Example Tolerance Callout */}
                        <div className="p-2.5 rounded-lg bg-cyan-50/70 border border-cyan-200/80 font-mono text-xs flex items-center justify-between">
                          <span className="text-slate-600 text-[10px] uppercase font-bold">Tol Ex:</span>
                          <span className="text-cyan-800 font-bold">{item.exampleTolerance}</span>
                        </div>

                        {/* Feature Control Frame (FCF) Component */}
                        <div className="space-y-1">
                          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block font-bold">
                            Example Feature Control Frame
                          </span>
                          <div className="pt-1">
                            <CadFeatureControlFrame
                              symbolName={item.svgName}
                              tolerance={item.featureControlFrame.tolerance}
                              modifier={item.featureControlFrame.modifier}
                              primaryDatum={item.featureControlFrame.primaryDatum}
                              secondaryDatum={item.featureControlFrame.secondaryDatum}
                              tertiaryDatum={item.featureControlFrame.tertiaryDatum}
                              size="sm"
                              withLeader={true}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Card Bottom: Click to Expand Button */}
                      <div className="p-4 pt-3 border-t border-slate-100 bg-slate-50/70">
                        <button
                          onClick={() => setExpandedSymbol(item)}
                          className="w-full py-2 px-3 rounded-lg bg-white hover:bg-cyan-50 text-cyan-700 hover:text-cyan-800 border border-cyan-300 text-xs font-mono font-bold flex items-center justify-center gap-2 transition shadow-xs"
                        >
                          <span>Click to Expand CAD Details</span>
                          <span className="transition-transform group-hover:translate-x-0.5">→</span>
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── CLICK-TO-EXPAND DETAILS MODAL / DRAWER ── */}
      <AnimatePresence>
      {expandedSymbol && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: JITTER_EASE }}
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/40 backdrop-blur-sm"
        >
          {/* Modal Card Backdrop Dismiss */}
          <div
            className="absolute inset-0"
            onClick={() => setExpandedSymbol(null)}
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.26, ease: JITTER_EASE }}
            className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-2xl z-10 flex flex-col font-mono text-slate-800"
          >
            {/* Modal Blueprint Grid Background */}
            <div
              className="absolute inset-0 pointer-events-none opacity-40"
              style={{
                backgroundImage: `
                  linear-gradient(rgba(8, 145, 178, 0.05) 1px, transparent 1px),
                  linear-gradient(90deg, rgba(8, 145, 178, 0.05) 1px, transparent 1px)
                `,
                backgroundSize: '20px 20px',
              }}
            />

            {/* Modal Header */}
            <div className="relative z-10 sticky top-0 bg-white/95 backdrop-blur-md border-b border-slate-200 p-5 sm:p-6 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-cyan-50 border border-cyan-200 flex items-center justify-center shrink-0">
                  <GdtSymbolSvg
                    name={expandedSymbol.svgName}
                    size={28}
                    color="#0891b2"
                    strokeWidth={2.4}
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200">
                      {expandedSymbol.category} CONTROL
                    </span>
                    <span className="text-slate-500 text-xs">ASME / ISO</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-0.5">
                    {expandedSymbol.name}
                  </h3>
                </div>
              </div>

              {/* Close Button */}
              <button
                onClick={() => setExpandedSymbol(null)}
                className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 hover:text-slate-900 flex items-center justify-center text-sm transition"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="relative z-10 p-6 space-y-6">
              {/* Top Overview 2-Column: Live 3D Canvas & Feature Control Frame */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* 3D WebGL Live Preview (5 Cols) */}
                <div className="lg:col-span-5 bg-slate-950 rounded-xl border border-slate-200 p-3 flex flex-col gap-2 shadow-sm">
                  <div className="flex items-center justify-between px-2 pt-1 text-[11px] text-slate-400">
                    <span className="flex items-center gap-1.5 text-cyan-400 font-bold">
                      <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                      3D WebGL Symbol
                    </span>
                    <span className="text-[10px] text-slate-500">Interactive Orbit</span>
                  </div>
                  <Gdt3dSymbolCanvas
                    symbolId={expandedSymbol.id}
                    materialPreset="titanium"
                    autoRotate={true}
                    showToleranceZone={true}
                    className="w-full h-52 rounded-lg"
                  />
                  <div className="text-[10px] text-center text-slate-500 pb-1">
                    Left-click to orbit · Scroll to zoom
                  </div>
                </div>

                {/* Technical Callout & FCF Blueprint (7 Cols) */}
                <div className="lg:col-span-7 flex flex-col justify-between gap-4 bg-slate-50 p-5 rounded-xl border border-slate-200">
                  <div className="space-y-3">
                    <div className="text-xs font-bold text-cyan-700 uppercase tracking-wider flex items-center justify-between">
                      <span>Drawing Callout Specification</span>
                      <span className="text-[10px] text-slate-500">{expandedSymbol.deepDive.asmeStandard}</span>
                    </div>

                    {/* Prominent FCF Box with leader line */}
                    <div className="p-4 bg-white rounded-xl border border-cyan-200 shadow-xs flex flex-col items-center justify-center gap-2">
                      <CadFeatureControlFrame
                        symbolName={expandedSymbol.svgName}
                        tolerance={expandedSymbol.featureControlFrame.tolerance}
                        modifier={expandedSymbol.featureControlFrame.modifier}
                        primaryDatum={expandedSymbol.featureControlFrame.primaryDatum}
                        secondaryDatum={expandedSymbol.featureControlFrame.secondaryDatum}
                        tertiaryDatum={expandedSymbol.featureControlFrame.tertiaryDatum}
                        size="lg"
                        withLeader={true}
                      />
                      <p className="text-[11px] text-slate-600 text-center max-w-md mt-1 leading-snug">
                        {expandedSymbol.featureControlFrame.description}
                      </p>
                    </div>
                  </div>

                  {/* Datum requirement status */}
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 bg-white rounded-xl border border-slate-200">
                      <span className="text-[10px] text-slate-500 uppercase block font-bold">Datum Reference</span>
                      <span className={`font-bold mt-0.5 block ${expandedSymbol.datumRequired ? 'text-amber-700' : 'text-teal-700'}`}>
                        {expandedSymbol.datumRequirementText}
                      </span>
                    </div>
                    <div className="p-3 bg-white rounded-xl border border-slate-200">
                      <span className="text-[10px] text-slate-500 uppercase block font-bold">Example Tolerance</span>
                      <span className="text-cyan-700 font-bold mt-0.5 block">
                        {expandedSymbol.exampleTolerance}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Comprehensive Engineering Sections */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {/* Tolerance Zone Blueprint */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center gap-2 text-cyan-700 font-bold uppercase tracking-wider">
                    <span>📐</span>
                    <span>Tolerance Zone Geometry</span>
                  </div>
                  <p className="text-slate-700 leading-relaxed">
                    {expandedSymbol.deepDive.toleranceZone}
                  </p>
                </div>

                {/* Inspection & Measurement Method */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center gap-2 text-teal-700 font-bold uppercase tracking-wider">
                    <span>🔬</span>
                    <span>Inspection & Metrology Setup</span>
                  </div>
                  <p className="text-slate-700 leading-relaxed">
                    {expandedSymbol.deepDive.inspectionMethod}
                  </p>
                </div>

                {/* CAD Callout Guide */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center gap-2 text-amber-700 font-bold uppercase tracking-wider">
                    <span>✏️</span>
                    <span>CAD Callout Best Practice</span>
                  </div>
                  <p className="text-slate-700 leading-relaxed">
                    {expandedSymbol.deepDive.cadCalloutGuide}
                  </p>
                </div>

                {/* Key Engineering Takeaway */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center gap-2 text-indigo-700 font-bold uppercase tracking-wider">
                    <span>💡</span>
                    <span>Design Rule & Pitfall Avoidance</span>
                  </div>
                  <p className="text-slate-700 leading-relaxed">
                    {expandedSymbol.deepDive.keyTakeaway}
                  </p>
                </div>
              </div>

              {/* Applications List */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold block">
                  Real-World Industrial Applications
                </span>
                <div className="flex flex-wrap gap-2">
                  {expandedSymbol.typicalApplication.map((app, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 rounded-lg bg-white border border-slate-200 text-cyan-800 text-xs font-semibold"
                    >
                      ✓ {app}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="relative z-10 border-t border-slate-200 p-4 bg-slate-50 flex items-center justify-between text-xs">
              <span className="text-slate-600">
                Standard Reference: <strong className="text-slate-900">{expandedSymbol.deepDive.asmeStandard}</strong>
              </span>
              <button
                onClick={() => setExpandedSymbol(null)}
                className="px-5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white font-bold tracking-wide transition shadow-sm"
              >
                CLOSE SPECIFICATION
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </section>
  );
};

export default GdtCardsSection;
