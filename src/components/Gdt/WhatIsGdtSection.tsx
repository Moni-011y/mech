import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

type VariationState = 'nominal' | 'acceptable' | 'unacceptable';

const VARIATION_STATES: Record<
  VariationState,
  {
    label: string;
    badge: string;
    color: string;
    bg: string;
    border: string;
    glow: string;
    deviationLabel: string;
    actualDim: string;
    statusText: string;
    probeY: number;
    surfacePath: string;
  }
> = {
  nominal: {
    label: 'Nominal Reference',
    badge: 'PERFECT GEOMETRY',
    color: 'text-cyan-700',
    bg: 'bg-cyan-50',
    border: 'border-cyan-300',
    glow: 'shadow-cyan-200/70',
    deviationLabel: '0.000 mm',
    actualDim: '50.000 mm',
    statusText: 'Ideal CAD theoretical target — virtually impossible to hold exactly in production.',
    probeY: 96,
    surfacePath: 'M 70 100 L 290 100',
  },
  acceptable: {
    label: 'Acceptable Variation',
    badge: 'WITHIN TOLERANCE',
    color: 'text-emerald-700',
    bg: 'bg-emerald-50',
    border: 'border-emerald-300',
    glow: 'shadow-emerald-200/70',
    deviationLabel: '+0.018 mm',
    actualDim: '50.018 mm',
    statusText: 'Slight machining waviness within ±0.05 mm zone — passes inspection & assembles cleanly.',
    probeY: 92,
    surfacePath: 'M 70 100 Q 125 94 180 99 T 290 96',
  },
  unacceptable: {
    label: 'Unacceptable Variation',
    badge: 'OUT OF TOLERANCE',
    color: 'text-rose-700',
    bg: 'bg-rose-50',
    border: 'border-rose-300',
    glow: 'shadow-rose-200/70',
    deviationLabel: '+0.085 mm',
    actualDim: '50.085 mm',
    statusText: 'Excessive tool deflection exceeds ±0.05 mm limit — rejected to prevent assembly failure.',
    probeY: 78,
    surfacePath: 'M 70 100 Q 130 74 185 88 T 290 76',
  },
};

const WHY_GDT_CARDS = [
  {
    id: 'machining',
    title: 'Machining Operations',
    desc: 'Cutting and machining processes introduce dimensional and geometrical variations.',
    icon: (
      <svg viewBox="0 0 64 64" className="w-12 h-12">
        <rect x="8" y="38" width="48" height="16" rx="2" fill="#e2e8f0" stroke="#1e293b" strokeWidth="2" />
        <path d="M 8 38 L 56 38" stroke="#0891b2" strokeWidth="2" strokeDasharray="3 2" />
        <path d="M 28 10 L 36 10 L 36 28 L 32 36 L 28 28 Z" fill="#94a3b8" stroke="#0f172a" strokeWidth="2" />
        <path d="M 24 18 L 40 18" stroke="#0284c7" strokeWidth="2" />
      </svg>
    ),
  },
  {
    id: 'tools',
    title: 'Cutting Tools',
    desc: 'Tool wear and cutting conditions affect the final geometry.',
    icon: (
      <svg viewBox="0 0 64 64" className="w-12 h-12">
        <rect x="26" y="8" width="12" height="24" rx="2" fill="#cbd5e1" stroke="#0f172a" strokeWidth="2" />
        <path d="M 26 32 L 38 32 L 32 50 Z" fill="#0ea5e9" fillOpacity="0.25" stroke="#0284c7" strokeWidth="2" />
        <path d="M 16 52 L 48 52" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="32" cy="48" r="3" fill="#f43f5e" />
      </svg>
    ),
  },
  {
    id: 'accuracy',
    title: 'Machine Accuracy',
    desc: 'Machine positioning and alignment affect manufacturing precision.',
    icon: (
      <svg viewBox="0 0 64 64" className="w-12 h-12">
        <rect x="12" y="14" width="40" height="36" rx="4" fill="#f1f5f9" stroke="#1e293b" strokeWidth="2" />
        <line x1="32" y1="18" x2="32" y2="46" stroke="#0891b2" strokeWidth="1.5" strokeDasharray="3 2" />
        <line x1="16" y1="32" x2="48" y2="32" stroke="#0891b2" strokeWidth="1.5" strokeDasharray="3 2" />
        <circle cx="32" cy="32" r="7" fill="none" stroke="#0284c7" strokeWidth="2" />
        <circle cx="32" cy="32" r="2" fill="#0f172a" />
      </svg>
    ),
  },
  {
    id: 'material',
    title: 'Material Properties',
    desc: 'Material deformation and thermal changes influence dimensions.',
    icon: (
      <svg viewBox="0 0 64 64" className="w-12 h-12">
        <path d="M 12 24 L 52 24 L 52 44 L 12 44 Z" fill="#e2e8f0" stroke="#1e293b" strokeWidth="2" />
        <path d="M 12 30 Q 32 26 52 30" fill="none" stroke="#0891b2" strokeWidth="1.5" />
        <path d="M 12 38 Q 32 42 52 38" fill="none" stroke="#0891b2" strokeWidth="1.5" />
        <path d="M 22 14 L 22 22 M 42 14 L 42 22" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'temperature',
    title: 'Temperature Changes',
    desc: 'Thermal expansion and contraction can change component dimensions.',
    icon: (
      <svg viewBox="0 0 64 64" className="w-12 h-12">
        <rect x="27" y="10" width="10" height="30" rx="5" fill="#f1f5f9" stroke="#1e293b" strokeWidth="2" />
        <circle cx="32" cy="44" r="9" fill="#f43f5e" fillOpacity="0.2" stroke="#e11d48" strokeWidth="2" />
        <rect x="30" y="20" width="4" height="22" rx="2" fill="#e11d48" />
        <path d="M 46 22 L 54 22 M 46 30 L 52 30" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'processes',
    title: 'Manufacturing Processes',
    desc: 'Different production methods create variations in form and size.',
    icon: (
      <svg viewBox="0 0 64 64" className="w-12 h-12">
        <circle cx="24" cy="32" r="11" fill="#e2e8f0" stroke="#1e293b" strokeWidth="2" />
        <circle cx="24" cy="32" r="4" fill="#0891b2" />
        <circle cx="43" cy="24" r="7" fill="#cbd5e1" stroke="#1e293b" strokeWidth="2" />
        <circle cx="43" cy="42" r="7" fill="#cbd5e1" stroke="#1e293b" strokeWidth="2" />
      </svg>
    ),
  },
];

export const WhatIsGdtSection: React.FC = () => {
  const [variationState, setVariationState] = useState<VariationState>('acceptable');
  const [autoCycle, setAutoCycle] = useState<boolean>(true);
  const [isZonePlaying, setIsZonePlaying] = useState<boolean>(true);
  const [toleranceWidth, setToleranceWidth] = useState<number>(22);

  useEffect(() => {
    if (!autoCycle) return;
    const order: VariationState[] = ['nominal', 'acceptable', 'unacceptable'];
    const id = window.setInterval(() => {
      setVariationState((prev) => order[(order.indexOf(prev) + 1) % order.length]);
    }, 3400);
    return () => window.clearInterval(id);
  }, [autoCycle]);

  const activeVar = VARIATION_STATES[variationState];

  return (
    <div className="space-y-10">
      {/* ═══════════════════════════════════════════════════
          1. PREMIUM INTRO HERO
      ═══════════════════════════════════════════════════ */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55 }}
        className="relative overflow-hidden rounded-3xl border border-cyan-200/80 bg-gradient-to-br from-sky-50 via-white to-cyan-50/80 p-6 sm:p-10 shadow-sm"
      >
        {/* Subtle Engineering Grid Background */}
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(14,165,233,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(14,165,233,0.12) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan-300/20 blur-3xl" />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/80 bg-white/90 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-cyan-800 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-cyan-500 animate-pulse" />
              ASME Y14.5 &amp; ISO 1101 Engineering Standard
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold tracking-tight text-slate-900 leading-tight">
              GD&amp;T Fundamentals Guide
            </h2>

            <p className="text-lg sm:text-xl font-medium text-cyan-800">
              Understanding the Language of Precision Engineering
            </p>

            <p className="text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
              Explore how modern mechanical engineers communicate exact functional intent, control real-world
              manufacturing variations, and guarantee seamless part assembly.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              {['Standardized Symbols', 'Tolerance Zones', 'Functional Assembly'].map((pill) => (
                <span
                  key={pill}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-500" />
                  {pill}
                </span>
              ))}
            </div>
          </div>

          {/* Realistic 3D-style CAD Mechanical Component Illustration */}
          <div className="lg:col-span-5">
            <div className="relative rounded-2xl border border-cyan-200/90 bg-white/85 backdrop-blur-md p-4 shadow-lg shadow-cyan-100/60">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mb-2">
                <span>CAD-MODEL // HOUSING_FLANGE_01</span>
                <span className="text-cyan-700 font-semibold">ISO-2768-mK</span>
              </div>
              <svg viewBox="0 0 360 220" className="w-full h-auto">
                <defs>
                  <linearGradient id="cadMetal" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#f8fafc" />
                    <stop offset="50%" stopColor="#cbd5e1" />
                    <stop offset="100%" stopColor="#94a3b8" />
                  </linearGradient>
                  <linearGradient id="cadFace" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#e2e8f0" />
                    <stop offset="100%" stopColor="#cbd5e1" />
                  </linearGradient>
                </defs>

                {/* Isometric 3D Mechanical Block with Bore */}
                <polygon points="75,90 190,45 295,85 180,130" fill="url(#cadMetal)" stroke="#1e293b" strokeWidth="2" />
                <polygon points="75,90 180,130 180,175 75,135" fill="url(#cadFace)" stroke="#1e293b" strokeWidth="2" />
                <polygon points="180,130 295,85 295,130 180,175" fill="#94a3b8" stroke="#1e293b" strokeWidth="2" />

                {/* Center Precision Bore */}
                <ellipse cx="185" cy="88" rx="34" ry="16" fill="#0f172a" stroke="#0891b2" strokeWidth="2" />
                <ellipse cx="185" cy="92" rx="28" ry="12" fill="#334155" />

                {/* Dimension Lines */}
                <line x1="75" y1="150" x2="75" y2="195" stroke="#0284c7" strokeWidth="1.2" strokeDasharray="3 2" />
                <line x1="180" y1="180" x2="180" y2="205" stroke="#0284c7" strokeWidth="1.2" strokeDasharray="3 2" />
                <line x1="78" y1="188" x2="177" y2="188" stroke="#0284c7" strokeWidth="1.5" />
                <rect x="103" y="178" width="50" height="18" rx="3" fill="#ecfeff" stroke="#06b6d4" strokeWidth="1" />
                <text x="128" y="191" textAnchor="middle" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#0e7490">
                  60.00
                </text>

                {/* Feature Control Frame Callout */}
                <line x1="212" y1="78" x2="252" y2="34" stroke="#0284c7" strokeWidth="1.5" />
                <circle cx="212" cy="78" r="3" fill="#06b6d4" />
                <g transform="translate(232, 12)">
                  <rect x="0" y="0" width="114" height="24" rx="3" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
                  <line x1="26" y1="0" x2="26" y2="24" stroke="#0f172a" strokeWidth="1.2" />
                  <line x1="72" y1="0" x2="72" y2="24" stroke="#0f172a" strokeWidth="1.2" />
                  <line x1="93" y1="0" x2="93" y2="24" stroke="#0f172a" strokeWidth="1.2" />
                  {/* Position Symbol */}
                  <circle cx="13" cy="12" r="5" fill="none" stroke="#0284c7" strokeWidth="1.5" />
                  <line x1="5" y1="12" x2="21" y2="12" stroke="#0284c7" strokeWidth="1.2" />
                  <line x1="13" y1="4" x2="13" y2="20" stroke="#0284c7" strokeWidth="1.2" />
                  <text x="49" y="16" textAnchor="middle" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#0f172a">
                    Ø0.05
                  </text>
                  <text x="82.5" y="16" textAnchor="middle" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#0f172a">
                    A
                  </text>
                  <text x="103.5" y="16" textAnchor="middle" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#0f172a">
                    B
                  </text>
                </g>

                {/* Datum A Triangle */}
                <polygon points="122,153 134,153 128,142" fill="#0284c7" />
                <rect x="120" y="156" width="16" height="16" rx="2" fill="#ffffff" stroke="#0284c7" strokeWidth="1.5" />
                <text x="128" y="168" textAnchor="middle" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#0284c7">
                  A
                </text>
              </svg>
            </div>
          </div>
        </div>
      </motion.section>

      {/* ═══════════════════════════════════════════════════
          2. WHAT IS GD&T? – INTERACTIVE LEARNING CARD
      ═══════════════════════════════════════════════════ */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5 }}
        className="rounded-3xl border border-slate-200 bg-white/95 p-6 sm:p-8 shadow-sm"
      >
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
            1. What is GD&amp;T? – Geometric Dimensioning and Tolerancing
          </h3>
          <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-800">
            Core Definition
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Side */}
          <div className="lg:col-span-5 space-y-5 rounded-2xl border border-cyan-100 bg-gradient-to-b from-sky-50/90 to-white p-6">
            <div>
              <div className="text-4xl sm:text-5xl font-black tracking-tight text-slate-900">
                GD<span className="text-cyan-600">&amp;</span>T
              </div>
              <p className="mt-2 rounded-xl border border-cyan-200 bg-cyan-50/80 px-4 py-3 text-sm font-semibold text-cyan-950">
                GD&amp;T stands for Geometric Dimensioning and Tolerancing.
              </p>
            </div>

            {/* Mechanical Component with Dimension Arrows & Tolerance Symbols */}
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <svg viewBox="0 0 300 150" className="w-full h-auto">
                <rect x="45" y="42" width="210" height="62" rx="4" fill="#e2e8f0" stroke="#1e293b" strokeWidth="2" />
                <circle cx="110" cy="73" r="14" fill="#ffffff" stroke="#0284c7" strokeWidth="2" />
                <circle cx="195" cy="73" r="14" fill="#ffffff" stroke="#0284c7" strokeWidth="2" />
                {/* Dimension Arrows */}
                <line x1="45" y1="26" x2="255" y2="26" stroke="#0891b2" strokeWidth="1.5" />
                <polygon points="45,26 53,22 53,30" fill="#0891b2" />
                <polygon points="255,26 247,22 247,30" fill="#0891b2" />
                <rect x="115" y="15" width="70" height="20" rx="3" fill="#ecfeff" stroke="#06b6d4" strokeWidth="1" />
                <text x="150" y="29" textAnchor="middle" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#0e7490">
                  100 ±0.05
                </text>

                {/* Perpendicularity Symbol Callout */}
                <rect x="108" y="118" width="84" height="22" rx="3" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
                <line x1="132" y1="118" x2="132" y2="140" stroke="#0f172a" strokeWidth="1.2" />
                <line x1="168" y1="118" x2="168" y2="140" stroke="#0f172a" strokeWidth="1.2" />
                <path d="M 114 134 L 126 134 M 120 134 L 120 123" stroke="#0284c7" strokeWidth="1.8" />
                <text x="150" y="133" textAnchor="middle" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#0f172a">
                  0.02
                </text>
                <text x="180" y="133" textAnchor="middle" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#0f172a">
                  A
                </text>
              </svg>
            </div>
          </div>

          {/* Right Side */}
          <div className="lg:col-span-7 space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed">
            <p>
              GD&amp;T is a{' '}
              <span className="rounded bg-cyan-50 px-1.5 py-0.5 font-semibold text-cyan-900 border border-cyan-200/70">
                Standardized Engineering Language
              </span>{' '}
              used in mechanical engineering drawings to define and communicate the acceptable{' '}
              <span className="rounded bg-sky-50 px-1.5 py-0.5 font-semibold text-sky-900 border border-sky-200/70">
                Geometrical Variations
              </span>{' '}
              of a manufactured component.
            </p>

            <p>
              In any manufacturing industry, designing a component with exact dimensions is not always practically
              possible. Due to machining operations, cutting tools, machine accuracy, material properties, temperature
              changes, and manufacturing processes, small variations can occur in the dimensions and geometry of a
              component.
            </p>

            <p>
              GD&amp;T provides a systematic method to control these variations by specifying{' '}
              <span className="rounded bg-cyan-50 px-1.5 py-0.5 font-semibold text-cyan-900 border border-cyan-200/70">
                Manufacturing Tolerance
              </span>{' '}
              — how much deviation is acceptable in the component&apos;s geometry without affecting its{' '}
              <span className="font-semibold text-slate-900 underline decoration-cyan-400 decoration-2 underline-offset-2">
                Functionality
              </span>
              ,{' '}
              <span className="font-semibold text-slate-900 underline decoration-cyan-400 decoration-2 underline-offset-2">
                Quality
              </span>
              , or{' '}
              <span className="font-semibold text-slate-900 underline decoration-cyan-400 decoration-2 underline-offset-2">
                Assembly
              </span>
              .
            </p>

            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 text-sm text-slate-700">
              <span className="font-bold text-slate-900">In simple words: </span>
              GD&amp;T defines how accurate a component should be manufactured and how much variation is allowed while
              maintaining its intended function.
            </div>
          </div>
        </div>
      </motion.section>

      {/* ═══════════════════════════════════════════════════
          3. MANUFACTURING VARIATION VISUALIZATION
      ═══════════════════════════════════════════════════ */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5 }}
        className="rounded-3xl border border-cyan-200/80 bg-gradient-to-br from-white via-sky-50/40 to-white p-6 sm:p-8 shadow-sm"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
              Manufacturing Variation Visualization
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              &ldquo;Exact dimensions are difficult to achieve in real manufacturing. GD&amp;T defines acceptable
              variation while maintaining functional requirements.&rdquo;
            </p>
          </div>

          <button
            type="button"
            onClick={() => setAutoCycle((v) => !v)}
            className="self-start md:self-auto rounded-lg border border-cyan-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-cyan-800 hover:bg-cyan-50 transition"
          >
            {autoCycle ? 'Pause Auto-Inspect' : 'Resume Auto-Inspect'}
          </button>
        </div>

        {/* Interactive State Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
          {(['nominal', 'acceptable', 'unacceptable'] as VariationState[]).map((key) => {
            const item = VARIATION_STATES[key];
            const isSelected = variationState === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setAutoCycle(false);
                  setVariationState(key);
                }}
                className={`text-left rounded-xl border p-3.5 transition-all ${
                  isSelected
                    ? `${item.bg} ${item.border} shadow-md ${item.glow}`
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold uppercase tracking-wider ${item.color}`}>{item.badge}</span>
                  <span className="text-xs font-mono font-semibold text-slate-600">{item.deviationLabel}</span>
                </div>
                <div className="mt-1 font-bold text-slate-900 text-sm">{item.label}</div>
              </button>
            );
          })}
        </div>

        {/* Animated Precision Inspection Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center rounded-2xl border border-slate-200 bg-slate-900 p-5 text-white">
          <div className="lg:col-span-8">
            <svg viewBox="0 0 360 190" className="w-full h-auto">
              {/* Tolerance Zone Band */}
              <rect x="65" y="86" width="230" height="28" fill="rgba(16, 185, 129, 0.14)" />
              <line x1="65" y1="86" x2="295" y2="86" stroke="#10b981" strokeWidth="1" strokeDasharray="4 3" />
              <line x1="65" y1="114" x2="295" y2="114" stroke="#10b981" strokeWidth="1" strokeDasharray="4 3" />
              <text x="300" y="90" fontSize="8.5" fontFamily="monospace" fill="#6ee7b7">
                +0.05
              </text>
              <text x="300" y="117" fontSize="8.5" fontFamily="monospace" fill="#6ee7b7">
                -0.05
              </text>

              {/* Nominal Reference Line */}
              <line x1="65" y1="100" x2="295" y2="100" stroke="#22d3ee" strokeWidth="1.2" strokeDasharray="5 3" />

              {/* Manufactured Part Body */}
              <path
                d={`${activeVar.surfacePath} L 290 155 L 70 155 Z`}
                fill="#334155"
                stroke={
                  variationState === 'nominal'
                    ? '#22d3ee'
                    : variationState === 'acceptable'
                    ? '#34d399'
                    : '#fb7185'
                }
                strokeWidth="2.5"
              />

              {/* Animated Precision Dial Indicator / CMM Probe */}
              <motion.g
                animate={{ x: [0, 150, 0], y: activeVar.probeY - 96 }}
                transition={{ x: { repeat: Infinity, duration: 3.2, ease: 'easeInOut' }, y: { duration: 0.4 } }}
              >
                <rect x="92" y="20" width="24" height="36" rx="4" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.5" />
                <circle cx="104" cy="36" r="7" fill="#0f172a" stroke="#22d3ee" strokeWidth="1.2" />
                <line x1="104" y1="56" x2="104" y2="92" stroke="#cbd5e1" strokeWidth="3" />
                <circle cx="104" cy="94" r="4" fill="#f43f5e" />
              </motion.g>
            </svg>
          </div>

          <div className="lg:col-span-4 space-y-3 rounded-xl border border-slate-700 bg-slate-800/80 p-4">
            <div className="text-xs font-mono uppercase tracking-wider text-cyan-400">Inspection Readout</div>
            <div className="text-2xl font-mono font-bold text-white">{activeVar.actualDim}</div>
            <div className="text-xs text-slate-300 leading-relaxed">{activeVar.statusText}</div>
          </div>
        </div>
      </motion.section>

      {/* ═══════════════════════════════════════════════════
          4. WHY GD&T IS REQUIRED – TECHNICAL INFORMATION CARDS
      ═══════════════════════════════════════════════════ */}
      <section className="space-y-5">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold text-slate-900">Why GD&amp;T is Required</h3>
          <p className="text-sm text-slate-600 mt-1">
            Six real-world manufacturing factors that make geometric tolerances essential.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {WHY_GDT_CARDS.map((card, idx) => (
            <motion.div
              key={card.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: idx * 0.05 }}
              whileHover={{ y: -4 }}
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-cyan-300 hover:shadow-md hover:shadow-cyan-100/60 transition-all"
            >
              <div className="mb-3 inline-flex rounded-xl border border-sky-100 bg-sky-50/70 p-2.5 group-hover:bg-cyan-50 transition">
                {card.icon}
              </div>
              <h4 className="text-base font-bold text-slate-900">{card.title}</h4>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{card.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════
          5. HOW GD&T CONTROLS VARIATION – ANIMATED EXPLANATION
      ═══════════════════════════════════════════════════ */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5 }}
        className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900">How GD&amp;T Controls Variation</h3>
            <p className="text-sm text-slate-600 mt-1">
              &ldquo;GD&amp;T defines permissible geometrical variation without compromising the component&apos;s
              intended function.&rdquo;
            </p>
          </div>

          <div className="flex items-center gap-3">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-2">
              Tolerance Zone
              <input
                type="range"
                min={12}
                max={34}
                value={toleranceWidth}
                onChange={(e) => setToleranceWidth(Number(e.target.value))}
                className="accent-cyan-600"
              />
            </label>
            <button
              type="button"
              onClick={() => setIsZonePlaying((p) => !p)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              {isZonePlaying ? 'Pause' : 'Play'}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-cyan-100 bg-sky-50/50 p-4">
          <svg viewBox="0 0 640 210" className="w-full h-auto">
            {/* Functional Assembly Reference */}
            <rect x="40" y="30" width="560" height="22" rx="3" fill="#e2e8f0" stroke="#475569" strokeWidth="1.5" />
            <text x="320" y="45" textAnchor="middle" fontSize="11" fontFamily="monospace" fontWeight="bold" fill="#334155">
              FUNCTIONAL ASSEMBLY REFERENCE (MATING PART)
            </text>

            {/* Tolerance Zone */}
            <rect
              x="70"
              y={105 - toleranceWidth / 2}
              width="440"
              height={toleranceWidth}
              fill="rgba(6, 182, 212, 0.16)"
              stroke="#0891b2"
              strokeWidth="1.2"
              strokeDasharray="4 3"
            />

            {/* Nominal Dimension Line */}
            <line x1="70" y1="105" x2="510" y2="105" stroke="#0284c7" strokeWidth="1.5" strokeDasharray="6 4" />

            {/* Animated Actual Manufactured Surface */}
            <motion.path
              initial={{ d: 'M 70 105 Q 180 96 290 105 T 510 105' }}
              d="M 70 105 Q 180 96 290 105 T 510 105"
              fill="none"
              stroke="#059669"
              strokeWidth="3.5"
              animate={
                isZonePlaying
                  ? {
                      d: [
                        `M 70 ${105 - toleranceWidth * 0.25} Q 180 ${105 + toleranceWidth * 0.3} 290 ${105 - toleranceWidth * 0.2} T 510 ${105 + toleranceWidth * 0.25}`,
                        `M 70 ${105 + toleranceWidth * 0.25} Q 180 ${105 - toleranceWidth * 0.3} 290 ${105 + toleranceWidth * 0.2} T 510 ${105 - toleranceWidth * 0.25}`,
                        `M 70 ${105 - toleranceWidth * 0.25} Q 180 ${105 + toleranceWidth * 0.3} 290 ${105 - toleranceWidth * 0.2} T 510 ${105 + toleranceWidth * 0.25}`,
                      ],
                    }
                  : { d: 'M 70 105 Q 180 96 290 105 T 510 105' }
              }
              transition={{ repeat: Infinity, duration: 3.5, ease: 'easeInOut' }}
            />

            {/* Component Base */}
            <rect x="70" y="135" width="440" height="45" rx="4" fill="#cbd5e1" stroke="#1e293b" strokeWidth="2" />
            <text x="290" y="162" textAnchor="middle" fontSize="11" fontFamily="monospace" fontWeight="bold" fill="#0f172a">
              GEOMETRIC FEATURE (MANUFACTURED COMPONENT)
            </text>

            {/* Annotations */}
            <text x="522" y="108" fontSize="10" fontFamily="monospace" fontWeight="bold" fill="#0e7490">
              Tolerance Zone
            </text>
          </svg>
        </div>
      </motion.section>

      {/* ═══════════════════════════════════════════════════
          6. SIMPLE UNDERSTANDING – HIGHLIGHTED SUMMARY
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
            <span className="inline-block rounded-full bg-cyan-500/20 border border-cyan-400/40 px-3 py-1 text-xs font-semibold text-cyan-300">
              Key Takeaway
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">GD&amp;T in Simple Words</h3>
            <p className="text-base sm:text-lg text-cyan-50 leading-relaxed">
              &ldquo;GD&amp;T defines how accurate a component should be manufactured and how much geometrical variation
              is allowed while maintaining its intended function.&rdquo;
            </p>
          </div>

          {/* Mechanical Assembly Illustration */}
          <div className="lg:col-span-5 rounded-2xl border border-cyan-500/30 bg-slate-900/70 p-4">
            <svg viewBox="0 0 280 130" className="w-full h-auto">
              {/* Housing Part */}
              <path d="M 30 30 L 130 30 L 130 52 L 95 52 L 95 82 L 130 82 L 130 105 L 30 105 Z" fill="#334155" stroke="#38bdf8" strokeWidth="2" />
              {/* Mating Shaft Part */}
              <motion.g
                animate={{ x: [18, 0, 18] }}
                transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
              >
                <rect x="98" y="55" width="125" height="24" rx="2" fill="#22d3ee" fillOpacity="0.25" stroke="#22d3ee" strokeWidth="2" />
                <rect x="223" y="42" width="24" height="50" rx="3" fill="#475569" stroke="#22d3ee" strokeWidth="2" />
              </motion.g>
              <text x="140" y="122" textAnchor="middle" fontSize="9.5" fontFamily="monospace" fill="#67e8f9">
                SEAMLESS ASSEMBLY DESPITE TOLERANCE
              </text>
            </svg>
          </div>
        </div>
      </motion.section>
    </div>
  );
};

export default WhatIsGdtSection;
