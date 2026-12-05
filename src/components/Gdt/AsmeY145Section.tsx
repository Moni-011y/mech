import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import CinematicScopeStage from './CinematicScopeStage';

interface ScopeCardItem {
  id: string;
  title: string;
  summary: string;
  details: string;
  visual: React.ReactNode;
}

const SCOPE_CARDS: ScopeCardItem[] = [
  {
    id: 'dimensioning',
    title: 'Dimensioning',
    summary:
      'Defines how dimensions such as length, width, height, diameter, radius, and angles should be represented in engineering drawings.',
    details:
      'Standardizes extension lines, dimension lines, arrowheads, leader lines, and angular/radial callouts so every geometric size is unambiguous across CAD and 2D prints.',
    visual: <CinematicScopeStage topicId="dimensioning" />,
  },
  {
    id: 'tolerancing',
    title: 'Tolerancing',
    summary:
      'Defines the permissible variation in component dimensions and geometry to ensure that manufactured parts meet design requirements.',
    details:
      'Establishes bilateral (±), unilateral (+0.05 / -0.00), and limit tolerances so machinists know the exact acceptable window without over-tightening manufacturing costs.',
    visual: <CinematicScopeStage topicId="tolerancing" />,
  },
  {
    id: 'gdt',
    title: 'Geometric Dimensioning & Tolerancing',
    summary:
      'Establishes rules for specifying geometric controls such as form, orientation, location, profile, and runout.',
    details:
      'Replaces ambiguous plus/minus coordinate boxes with 14 standardized geometric symbols that directly reflect functional mating conditions.',
    visual: <CinematicScopeStage topicId="gdt" />,
  },
  {
    id: 'datum',
    title: 'Datum Reference System',
    summary:
      'Explains how reference features are established to control the position and orientation of a component during manufacturing and inspection.',
    details:
      'Uses the 3-2-1 principle (Primary Datum A, Secondary Datum B, Tertiary Datum C) to lock all six degrees of freedom in a repeatable coordinate frame.',
    visual: <CinematicScopeStage topicId="datum" />,
  },
  {
    id: 'fcf',
    title: 'Feature Control Frames',
    summary:
      'Defines how geometric tolerances, tolerance values, modifiers, and datum references are communicated using standardized rectangular symbols and compartments.',
    details:
      'Reads from left to right: [Geometric Symbol] | [Tolerance Zone & Modifiers] | [Primary Datum] | [Secondary Datum] | [Tertiary Datum].',
    visual: <CinematicScopeStage topicId="fcf" />,
  },
  {
    id: 'modifiers',
    title: 'Material Condition Modifiers',
    summary:
      'Defines the application of MMC (Maximum Material Condition), LMC (Least Material Condition), and RFS (Regardless of Feature Size) in geometric tolerancing.',
    details:
      'MMC (Ⓜ) grants bonus tolerance as a feature departs from its heaviest/tightest size, maximizing manufacturability while guaranteeing assembly.',
    visual: <CinematicScopeStage topicId="modifiers" />,
  },
];

const FUNDAMENTAL_RULES = [
  {
    num: '01',
    title: 'Clear Design Requirements',
    desc: 'Every dimension should clearly communicate the intended design requirement.',
    visualTag: 'DESIGN INTENT → PRINT',
  },
  {
    num: '02',
    title: 'Avoid Duplicate Dimensions',
    desc: 'Each dimension should be specified only once, avoiding unnecessary duplication.',
    visualTag: 'SINGLE SOURCE OF TRUTH',
  },
  {
    num: '03',
    title: 'Nominal Geometry',
    desc: 'Dimensions should define the nominal geometry of the component.',
    visualTag: 'EXACT CAD TARGET',
  },
  {
    num: '04',
    title: 'Appropriate Tolerances',
    desc: 'Appropriate tolerances must be provided for dimensions and geometric requirements.',
    visualTag: '±TOLERANCE WINDOW',
  },
  {
    num: '05',
    title: 'Basic Dimensions',
    desc: 'Basic dimensions represent theoretically exact values.',
    visualTag: '[ 50.00 ] BOXED BASIC',
  },
  {
    num: '06',
    title: 'Geometric Control',
    desc: 'Geometric tolerances control permissible variations in component geometry.',
    visualTag: 'FORM · ORIENT · LOC',
  },
  {
    num: '07',
    title: 'Datum References',
    desc: 'Datum references establish the coordinate reference system for geometric control.',
    visualTag: 'DATUM [A][B][C]',
  },
  {
    num: '08',
    title: 'Unambiguous Drawings',
    desc: 'Engineering drawings should clearly communicate design intent without ambiguity.',
    visualTag: 'ZERO INTERPRETATION GAP',
  },
];

const IMPORTANCE_CARDS = [
  {
    num: '01',
    title: 'Drawing Consistency',
    desc: 'Maintain consistency in engineering drawings.',
  },
  {
    num: '02',
    title: 'Clear Communication',
    desc: 'Communicate manufacturing requirements clearly.',
  },
  {
    num: '03',
    title: 'Variation Control',
    desc: 'Control dimensional and geometrical variations.',
  },
  {
    num: '04',
    title: 'Proper Assembly',
    desc: 'Ensure proper fitting and assembly of components.',
  },
  {
    num: '05',
    title: 'Reduced Rejection',
    desc: 'Reduce manufacturing errors and component rejection.',
  },
  {
    num: '06',
    title: 'Inspection Accuracy',
    desc: 'Improve quality inspection and measurement accuracy.',
  },
];

export const AsmeY145Section: React.FC = () => {
  const [expandedScopeId, setExpandedScopeId] = useState<string | null>('dimensioning');
  const [activeRuleIdx, setActiveRuleIdx] = useState<number>(0);

  return (
    <div className="space-y-12">
      {/* ═══════════════════════════════════════════════════
          1. SECTION INTRODUCTION – ASME Y14.5
      ═══════════════════════════════════════════════════ */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55 }}
        className="relative overflow-hidden rounded-3xl border border-cyan-200 bg-gradient-to-br from-sky-50 via-white to-cyan-50/70 p-6 sm:p-10 shadow-sm"
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(2,132,199,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(2,132,199,0.12) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-3">
              {/* Distinct ASME Y14.5 Standards Document + FCF Icon */}
              <div className="shrink-0 rounded-2xl border border-cyan-300 bg-white p-2.5 shadow-sm shadow-cyan-100">
                <svg viewBox="0 0 48 48" className="w-10 h-10" aria-label="ASME Y14.5 Standard Icon">
                  <rect x="8" y="4" width="28" height="38" rx="3" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
                  <path d="M28 4 L36 12 L28 12 Z" fill="#bae6fd" stroke="#0f172a" strokeWidth="1.5" />
                  <line x1="13" y1="16" x2="30" y2="16" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
                  <line x1="13" y1="22" x2="26" y2="22" stroke="#64748b" strokeWidth="1.6" strokeLinecap="round" />
                  {/* Embedded Feature Control Frame */}
                  <rect x="12" y="28" width="24" height="9" rx="1.5" fill="#ecfeff" stroke="#0891b2" strokeWidth="1.5" />
                  <line x1="20" y1="28" x2="20" y2="37" stroke="#0891b2" strokeWidth="1.2" />
                  <circle cx="16" cy="32.5" r="2.2" fill="none" stroke="#0284c7" strokeWidth="1.3" />
                  <line x1="23" y1="32.5" x2="33" y2="32.5" stroke="#0f172a" strokeWidth="1.3" />
                </svg>
              </div>
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300 bg-white/90 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-cyan-800 shadow-xs">
                <span className="h-2 w-2 rounded-full bg-cyan-500 animate-pulse" />
                American National Standard
              </div>
            </div>

            <div className="text-4xl sm:text-5xl font-black tracking-tight text-slate-900 leading-none">
              ASME <span className="text-cyan-600">Y14.5</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              ASME Y14.5 – Dimensioning and Tolerancing Standard
            </h2>

            <p className="text-base sm:text-lg font-medium text-cyan-800">
              The Standardized Language of Engineering Design, Manufacturing and Inspection.
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-cyan-200 bg-white/90 p-4 shadow-lg shadow-cyan-100/60">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mb-2">
                <span>STD-DOC // ASME Y14.5-2018 (R2024)</span>
                <span className="text-cyan-700 font-semibold">ACTIVE</span>
              </div>
              <svg viewBox="0 0 340 190" className="w-full h-auto">
                {/* Standards Document Visual */}
                <rect x="20" y="18" width="110" height="145" rx="6" fill="#f8fafc" stroke="#0284c7" strokeWidth="1.8" />
                <line x1="34" y1="38" x2="112" y2="38" stroke="#0f172a" strokeWidth="2.5" />
                <line x1="34" y1="52" x2="96" y2="52" stroke="#64748b" strokeWidth="1.6" />
                <line x1="34" y1="64" x2="106" y2="64" stroke="#64748b" strokeWidth="1.6" />
                <rect x="34" y="80" width="80" height="24" rx="2" fill="#ecfeff" stroke="#06b6d4" strokeWidth="1.4" />
                <text x="74" y="96" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fontWeight="bold" fill="#0e7490">
                  ASME Y14.5
                </text>

                {/* 3D Mechanical Component */}
                <polygon points="170,70 250,40 315,65 235,95" fill="#e2e8f0" stroke="#1e293b" strokeWidth="1.8" />
                <polygon points="170,70 235,95 235,140 170,115" fill="#cbd5e1" stroke="#1e293b" strokeWidth="1.8" />
                <polygon points="235,95 315,65 315,110 235,140" fill="#94a3b8" stroke="#1e293b" strokeWidth="1.8" />
                <ellipse cx="242" cy="68" rx="20" ry="9" fill="#0f172a" stroke="#06b6d4" strokeWidth="2" />

                {/* Glowing Dimension Line */}
                <line x1="170" y1="154" x2="235" y2="154" stroke="#06b6d4" strokeWidth="2" />
                <text x="202" y="169" textAnchor="middle" fontSize="9" fontFamily="monospace" fontWeight="bold" fill="#0e7490">
                  Ø25.00 ±0.02
                </text>
              </svg>
            </div>
          </div>
        </div>
      </motion.section>

      {/* ═══════════════════════════════════════════════════
          2. WHAT IS ASME Y14.5?
      ═══════════════════════════════════════════════════ */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5 }}
        className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm"
      >
        <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mb-6 border-b border-slate-100 pb-4">
          1. What is ASME Y14.5?
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed">
            <p>
              ASME Y14.5 is the{' '}
              <span className="rounded bg-cyan-50 px-1.5 py-0.5 font-semibold text-cyan-900 border border-cyan-200">
                American National Standard
              </span>{' '}
              for{' '}
              <span className="rounded bg-sky-50 px-1.5 py-0.5 font-semibold text-sky-900 border border-sky-200">
                Dimensioning
              </span>{' '}
              and{' '}
              <span className="rounded bg-sky-50 px-1.5 py-0.5 font-semibold text-sky-900 border border-sky-200">
                Tolerancing
              </span>
              .
            </p>
            <p>
              Y14.5 is a standard developed to establish a common set of rules, symbols, definitions, and practices for
              specifying dimensions and tolerances in engineering drawings.
            </p>
            <p>
              It provides a standardized method for communicating the{' '}
              <span className="font-semibold text-slate-900 underline decoration-cyan-400 decoration-2 underline-offset-2">
                Design Requirements
              </span>{' '}
              of mechanical components between design engineers, manufacturing engineers, and quality inspectors.
            </p>
            <div className="rounded-xl border border-cyan-200 bg-cyan-50/60 p-4 text-sm text-slate-800">
              <span className="font-bold text-slate-900">In simple words: </span>
              ASME Y14.5 tells engineers how to specify the dimensions and geometrical tolerances of a component so that
              it can be manufactured and inspected correctly.
            </div>

            {/* ASME Abbreviation Explanation Panel */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex items-center gap-4">
              <div className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-black tracking-wider text-cyan-400">
                ASME
              </div>
              <div className="text-sm text-slate-700">
                <span className="font-bold text-slate-900">ASME</span> stands for{' '}
                <span className="font-semibold text-cyan-800">American Society of Mechanical Engineers</span>.
              </div>
            </div>
          </div>

          {/* Right: Animated Engineering Drawing */}
          <div className="lg:col-span-5 rounded-2xl border border-cyan-100 bg-sky-50/50 p-4">
            <svg viewBox="0 0 320 220" className="w-full h-auto">
              <rect x="40" y="55" width="240" height="100" rx="4" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
              <circle cx="110" cy="105" r="22" fill="#e2e8f0" stroke="#0284c7" strokeWidth="2" />
              <circle cx="210" cy="105" r="22" fill="#e2e8f0" stroke="#0284c7" strokeWidth="2" />
              <motion.line
                x1="40"
                y1="32"
                x2="280"
                y2="32"
                stroke="#0891b2"
                strokeWidth="1.8"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 1.1 }}
              />
              <rect x="122" y="20" width="76" height="22" rx="3" fill="#ecfeff" stroke="#06b6d4" strokeWidth="1.2" />
              <text x="160" y="35" textAnchor="middle" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#0e7490">
                120.00 ±0.05
              </text>
              <text x="160" y="185" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fill="#475569">
                STANDARDIZED ENGINEERING DRAWING
              </text>
            </svg>
          </div>
        </div>
      </motion.section>

      {/* ═══════════════════════════════════════════════════
          3. SCOPE OF ASME Y14.5
      ═══════════════════════════════════════════════════ */}
      <section className="space-y-5">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold text-slate-900">2. Scope of ASME Y14.5</h3>
          <p className="text-sm sm:text-base text-slate-600 mt-1">
            The scope of ASME Y14.5 covers the principles and requirements of dimensioning and tolerancing used in
            engineering drawings and digital product definitions.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {SCOPE_CARDS.map((card) => {
            const isExpanded = expandedScopeId === card.id;
            return (
              <motion.div
                key={card.id}
                whileHover={{ y: -4 }}
                onClick={() => setExpandedScopeId(isExpanded ? null : card.id)}
                className={`cursor-pointer rounded-2xl border p-5 transition-all ${
                  isExpanded
                    ? 'border-cyan-400 bg-sky-50/50 shadow-md shadow-cyan-100/70'
                    : 'border-slate-200 bg-white hover:border-cyan-300 hover:shadow-md hover:shadow-cyan-100/50'
                }`}
              >
                <div className="mb-3 rounded-xl border border-slate-100 bg-white p-2">{card.visual}</div>
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-base font-bold text-slate-900">{card.title}</h4>
                  <span className="text-xs font-semibold text-cyan-700">{isExpanded ? 'Hide' : 'Details'}</span>
                </div>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{card.summary}</p>
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <p className="mt-3 pt-3 border-t border-cyan-200/70 text-xs sm:text-sm text-cyan-950 leading-relaxed">
                        {card.details}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          4. FUNDAMENTAL RULES OF ASME Y14.5
      ═══════════════════════════════════════════════════ */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold text-slate-900">3. Fundamental Rules of ASME Y14.5</h3>
          <p className="text-sm sm:text-base text-slate-600 mt-1">
            ASME Y14.5 establishes fundamental rules that engineers must follow when creating and interpreting
            engineering drawings.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* 8-Step Interactive Timeline */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {FUNDAMENTAL_RULES.map((rule, idx) => {
              const active = idx === activeRuleIdx;
              return (
                <button
                  key={rule.num}
                  type="button"
                  onClick={() => setActiveRuleIdx(idx)}
                  className={`text-left rounded-xl border p-3.5 transition-all ${
                    active
                      ? 'border-cyan-400 bg-cyan-50/70 shadow-sm shadow-cyan-100'
                      : 'border-slate-200 bg-white hover:border-cyan-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex h-6 w-8 items-center justify-center rounded text-xs font-mono font-bold ${
                        active ? 'bg-cyan-600 text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {rule.num}
                    </span>
                    <span className="font-bold text-sm text-slate-900">{rule.title}</span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{rule.desc}</p>
                </button>
              );
            })}
          </div>

          {/* Selected Rule Technical Illustration */}
          <div className="lg:col-span-5 rounded-2xl border border-cyan-200 bg-slate-900 p-5 text-white space-y-4">
            <div className="flex items-center justify-between text-xs font-mono text-cyan-400">
              <span>RULE {FUNDAMENTAL_RULES[activeRuleIdx].num}</span>
              <span>{FUNDAMENTAL_RULES[activeRuleIdx].visualTag}</span>
            </div>
            <h4 className="text-lg font-bold text-white">{FUNDAMENTAL_RULES[activeRuleIdx].title}</h4>
            <p className="text-sm text-slate-300 leading-relaxed">{FUNDAMENTAL_RULES[activeRuleIdx].desc}</p>
            <div className="rounded-xl border border-slate-700 bg-slate-800/80 p-3 text-xs font-mono text-cyan-200">
              These rules help maintain consistency between design, manufacturing, and inspection.
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          5. CURRENT STATUS OF ASME Y14.5
      ═══════════════════════════════════════════════════ */}
      <section className="rounded-3xl border border-cyan-200 bg-gradient-to-br from-sky-50/80 via-white to-cyan-50/50 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900">4. Current Status of ASME Y14.5</h3>
            <p className="text-sm text-slate-600 mt-1">Current reaffirmed edition</p>
          </div>
          <div className="rounded-2xl border border-cyan-400 bg-slate-900 px-5 py-3 text-white shadow-md">
            <div className="text-xs font-mono text-cyan-300">CURRENT EDITION</div>
            <div className="text-xl sm:text-2xl font-black tracking-tight">
              ASME Y14.5-2018 <span className="text-cyan-400">(R2024)</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg bg-slate-50 p-3">
                <div className="text-xs text-slate-500">Standard name</div>
                <div className="font-bold text-slate-900">Dimensioning and Tolerancing</div>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <div className="text-xs text-slate-500">Published edition</div>
                <div className="font-bold text-slate-900">2018</div>
              </div>
              <div className="rounded-lg bg-cyan-50 p-3 border border-cyan-200">
                <div className="text-xs text-cyan-700">Reaffirmed year</div>
                <div className="font-bold text-cyan-900">2024</div>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <div className="text-xs text-slate-500">Previous edition</div>
                <div className="font-bold text-slate-900">ASME Y14.5-2009</div>
              </div>
              <div className="sm:col-span-2 rounded-lg bg-slate-50 p-3">
                <div className="text-xs text-slate-500">Publisher</div>
                <div className="font-bold text-slate-900">American Society of Mechanical Engineers (ASME)</div>
              </div>
            </div>

            {/* Horizontal Standards Timeline */}
            <div className="flex items-center justify-between gap-2 pt-2 text-xs sm:text-sm font-mono font-bold">
              <span className="rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-slate-700">2009</span>
              <span className="text-cyan-600">→</span>
              <span className="rounded-lg border border-cyan-300 bg-cyan-50 px-3 py-1.5 text-cyan-900">2018</span>
              <span className="text-cyan-600">→</span>
              <span className="rounded-lg border border-cyan-500 bg-cyan-600 px-3 py-1.5 text-white">
                2024 Reaffirmation
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-cyan-200 bg-white p-5 space-y-3">
            <div className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-700">
              WHAT DOES R2024 MEAN?
            </div>
            <ul className="space-y-2.5 text-sm text-slate-700">
              <li>• 2018 represents the year the standard edition was published.</li>
              <li>• R2024 means the standard was reviewed and reaffirmed in 2024.</li>
              <li>• It is not a new 2024 technical edition.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          6. WHY IS ASME Y14.5 IMPORTANT?
      ═══════════════════════════════════════════════════ */}
      <section className="space-y-6">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold text-slate-900">5. Why is ASME Y14.5 Important?</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {IMPORTANCE_CARDS.map((card) => (
            <motion.div
              key={card.num}
              whileHover={{ y: -3 }}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-cyan-300 hover:shadow-md transition-all"
            >
              <div className="text-xs font-mono font-bold text-cyan-700">{card.num}</div>
              <h4 className="mt-1 text-base font-bold text-slate-900">{card.title}</h4>
              <p className="mt-1.5 text-sm text-slate-600">{card.desc}</p>
            </motion.div>
          ))}
        </div>

        {/* Continuous Engineering Workflow */}
        <div className="rounded-2xl border border-cyan-200 bg-sky-50/60 p-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center text-center">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-mono text-cyan-700">STAGE 01</div>
              <div className="font-bold text-slate-900 mt-1">Design Engineer</div>
              <div className="text-xs text-slate-500 mt-0.5">Specifies ASME Y14.5 tolerances</div>
            </div>
            <div className="rounded-xl border border-cyan-300 bg-white p-4 shadow-xs">
              <div className="text-xs font-mono text-cyan-700">STAGE 02</div>
              <div className="font-bold text-slate-900 mt-1">Manufacturing Machine</div>
              <div className="text-xs text-slate-500 mt-0.5">Produces parts within tolerance zone</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-mono text-cyan-700">STAGE 03</div>
              <div className="font-bold text-slate-900 mt-1">Quality Inspector</div>
              <div className="text-xs text-slate-500 mt-0.5">Verifies against datum reference frame</div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          7. CONCLUSION – ASME Y14.5
      ═══════════════════════════════════════════════════ */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5 }}
        className="rounded-3xl border border-cyan-300 bg-gradient-to-r from-slate-900 via-slate-800 to-cyan-950 p-6 sm:p-8 text-white shadow-lg"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-3">
            <h3 className="text-2xl sm:text-3xl font-extrabold">Conclusion</h3>
            <p className="text-sm sm:text-base text-cyan-50 leading-relaxed">
              ASME Y14.5 is an important engineering standard that provides a common language for dimensioning and
              tolerancing. It ensures that design engineers, manufacturing engineers, and quality inspectors interpret
              component requirements consistently, resulting in accurate manufacturing, proper assembly, and improved
              product quality.
            </p>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-cyan-500/30 bg-slate-900/80 p-4">
            <svg viewBox="0 0 300 110" className="w-full h-auto">
              {/* Drawing */}
              <rect x="12" y="25" width="64" height="58" rx="4" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.5" />
              <text x="44" y="58" textAnchor="middle" fontSize="8.5" fontFamily="monospace" fill="#bae6fd">
                DRAWING
              </text>

              {/* Component */}
              <rect x="118" y="30" width="64" height="48" rx="4" fill="#334155" stroke="#22d3ee" strokeWidth="2" />
              <text x="150" y="58" textAnchor="middle" fontSize="8.5" fontFamily="monospace" fill="#ffffff">
                PART
              </text>

              {/* Inspection */}
              <rect x="224" y="25" width="64" height="58" rx="4" fill="#1e293b" stroke="#34d399" strokeWidth="1.5" />
              <text x="256" y="58" textAnchor="middle" fontSize="8.5" fontFamily="monospace" fill="#a7f3d0">
                INSPECT
              </text>

              {/* Animated Cyan Flow Lines */}
              <motion.line
                x1="76"
                y1="54"
                x2="118"
                y2="54"
                stroke="#22d3ee"
                strokeWidth="2"
                strokeDasharray="4 3"
                animate={{ strokeDashoffset: [0, -14] }}
                transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
              />
              <motion.line
                x1="182"
                y1="54"
                x2="224"
                y2="54"
                stroke="#22d3ee"
                strokeWidth="2"
                strokeDasharray="4 3"
                animate={{ strokeDashoffset: [0, -14] }}
                transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
              />
            </svg>
          </div>
        </div>
      </motion.section>
    </div>
  );
};

export default AsmeY145Section;
