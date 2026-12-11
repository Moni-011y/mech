import { lazy, Suspense, useCallback, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeftRight, BookOpenText, Boxes, CheckCircle2, Expand, Factory, Lock, Pause, Play, Shrink, Sigma, Wrench,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { FIT_ORDER, FITS } from './fitsData';
import FitsDifferenceTable from './FitsDifferenceTable';
import type { FitId, FitView, TransitionCase } from './fitsData';

const FitsScene = lazy(() => import('./FitsScene'));

const FIT_ICON: Record<FitId, LucideIcon> = { clearance: ArrowLeftRight, transition: Shrink, interference: Lock };

function Card({ icon: Icon, title, accent, children }: { icon: LucideIcon; title: string; accent: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white/90 p-4 shadow-[0_6px_18px_-12px_rgba(15,23,42,0.35)]">
      <div className="mb-2.5 flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg" style={{ background: `${accent}14`, color: accent }}>
          <Icon size={15} strokeWidth={2.2} />
        </span>
        <h4 className="text-[12px] font-extrabold uppercase tracking-[0.12em] text-slate-700">{title}</h4>
      </div>
      {children}
    </div>
  );
}

function Bullets({ items, accent }: { items: string[]; accent: string }) {
  return (
    <ul className="space-y-1.5">
      {items.map((t) => (
        <li key={t} className="flex gap-2 text-[13.5px] leading-snug text-slate-600">
          <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: accent }} />
          {t}
        </li>
      ))}
    </ul>
  );
}

export default function TypesOfFitsSection() {
  const [fit, setFit] = useState<FitId>('clearance');
  const [view, setView] = useState<FitView>('auto');
  const [tcase, setTcase] = useState<TransitionCase>('clearance');
  const phaseRef = useRef<HTMLSpanElement>(null);
  const shaftLabelRef = useRef<HTMLSpanElement>(null);
  const f = FITS[fit];

  const selectFit = (id: FitId) => {
    setFit(id);
    setView('auto');
    setTcase('clearance');
  };
  // called by the scene at the end of each automatic cycle: the transition fit alternates its two cases
  const onCycle = useCallback(() => {
    setTcase((c) => (c === 'clearance' ? 'interference' : 'clearance'));
  }, []);

  const result = fit === 'transition' ? f.cases![tcase].result : f.result;
  const zoneIsInterf = fit === 'interference' || (fit === 'transition' && tcase === 'interference');

  return (
    <section className="space-y-6">
      {/* header */}
      <div>
        <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.16em] text-blue-700">
          <span className="h-1.5 w-1.5 rounded-full bg-blue-600" /> Chapter 09 · Limits &amp; Fits
        </div>
        <h2 className="mt-3 text-[28px] font-black tracking-tight text-slate-900 sm:text-[32px]">Types of Fits</h2>
        <p className="mt-1 max-w-2xl text-[14.5px] text-slate-600">
          How a shaft and a hole go together depends on their actual sizes. Select a fit to study it and watch the assembly in 3D.
        </p>
      </div>

      {/* fit selectors */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" role="tablist" aria-label="Fit type">
        {FIT_ORDER.map((id) => {
          const it = FITS[id];
          const Icon = FIT_ICON[id];
          const active = fit === id;
          return (
            <button
              key={id}
              role="tab"
              aria-selected={active}
              onClick={() => selectFit(id)}
              className={`group relative overflow-hidden rounded-2xl border bg-white px-4 py-3.5 text-left transition-all duration-300 ${
                active ? '-translate-y-0.5 shadow-[0_14px_30px_-16px_rgba(15,23,42,0.45)]' : 'border-slate-200 hover:-translate-y-0.5 hover:shadow-md'
              }`}
              style={active ? { borderColor: it.accent, boxShadow: `0 0 0 1px ${it.accent}, 0 14px 30px -16px ${it.accent}88` } : undefined}
            >
              <div className="flex items-center gap-3">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors"
                  style={{ background: active ? it.accent : `${it.accent}14`, color: active ? '#fff' : it.accent }}
                >
                  <Icon size={19} strokeWidth={2.2} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[15px] font-extrabold text-slate-900">{it.name}</span>
                  <span className="block text-[12px] font-medium text-slate-500">{it.short} · {it.iso}</span>
                </span>
              </div>
              {active && <motion.span layoutId="fit-active-bar" className="absolute inset-x-0 bottom-0 h-[3px]" style={{ background: it.accent }} />}
            </button>
          );
        })}
      </div>

      {/* split view */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        {/* LEFT — content */}
        <div className="order-2 xl:order-1 xl:h-[640px] xl:overflow-y-auto xl:pr-1 [scrollbar-width:thin]">
          <AnimatePresence mode="wait">
            <motion.div
              key={fit}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              className="space-y-3.5"
            >
              <div className="rounded-2xl border p-5" style={{ borderColor: `${f.accent}55`, background: `linear-gradient(135deg, ${f.accent}10, #ffffff 60%)` }}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-[22px] font-black tracking-tight text-slate-900">{f.name}</h3>
                  <span className="rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold" style={{ background: `${f.accent}18`, color: f.accent }}>
                    e.g. {f.iso}
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em]" style={{ color: f.accent }}>
                  <BookOpenText size={14} /> Definition
                </div>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-slate-700">{f.definition}</p>
              </div>

              <Card icon={CheckCircle2} title="Key Characteristics" accent={f.accent}>
                <Bullets items={f.characteristics} accent={f.accent} />
              </Card>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Card icon={Wrench} title="Examples" accent={f.accent}>
                  <Bullets items={f.examples} accent={f.accent} />
                </Card>
                <Card icon={Factory} title="Applications" accent={f.accent}>
                  <Bullets items={f.applications} accent={f.accent} />
                </Card>
              </div>

              <Card icon={Sigma} title={f.formulaTitle} accent={f.accent}>
                <div className="space-y-1.5">
                  {f.formula.map((line) => (
                    <div key={line} className="rounded-lg border px-3 py-2 text-center font-mono text-[15px] font-bold" style={{ borderColor: `${f.accent}40`, background: `${f.accent}0d`, color: '#0f172a' }}>
                      {line}
                    </div>
                  ))}
                </div>
                <p className="mt-2.5 text-[12.5px] leading-relaxed text-slate-500">
                  <span className="font-semibold text-slate-600">Worked example ({f.iso}):</span> {f.result}
                </p>
              </Card>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* RIGHT — 3D */}
        <div className="order-1 xl:order-2">
          <div className="relative h-[440px] overflow-hidden rounded-2xl border border-sky-200 bg-gradient-to-b from-[#f4f9ff] via-[#e6f1ff] to-[#d3e6fb] shadow-[0_18px_40px_-24px_rgba(30,64,175,0.45)] sm:h-[520px] xl:h-[640px]">
            {/* blueprint grid */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-60"
              style={{
                backgroundImage:
                  'linear-gradient(rgba(59,130,246,0.09) 1px, transparent 1px), linear-gradient(90deg, rgba(59,130,246,0.09) 1px, transparent 1px)',
                backgroundSize: '28px 28px',
              }}
            />
            <Suspense fallback={<div className="absolute inset-0 grid place-items-center text-[13px] font-semibold text-blue-700">Loading 3D assembly…</div>}>
              <FitsScene fit={fit} view={view} tcase={tcase} onCycle={onCycle} phaseRef={phaseRef} shaftLabelRef={shaftLabelRef} />
            </Suspense>

            {/* overlays */}
            <div className="pointer-events-none absolute left-3 top-3 right-3 z-20 flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="rounded-lg border border-blue-200 bg-white/90 px-3 py-1.5 shadow-sm">
                  <div className="text-[9.5px] font-bold uppercase tracking-[0.16em]" style={{ color: f.accent }}>{f.name} · 3D assembly</div>
                  <span ref={phaseRef} className="block text-[12.5px] font-bold text-slate-800">Exploded view · parts before assembly</span>
                </div>
                {fit === 'transition' && (
                  <div className="pointer-events-auto mt-1.5 flex w-fit gap-1 rounded-lg border border-amber-200 bg-white/90 p-1 shadow-sm">
                    {(['clearance', 'interference'] as const).map((c) => (
                      <button
                        key={c}
                        onClick={() => setTcase(c)}
                        className={`rounded-md px-2 py-1 text-[11px] font-bold transition ${tcase === c ? (c === 'clearance' ? 'bg-cyan-600 text-white' : 'bg-orange-500 text-white') : 'text-slate-600 hover:bg-slate-100'}`}
                      >
                        {c === 'clearance' ? 'Case A · clearance' : 'Case B · interference'}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="pointer-events-auto flex gap-1 rounded-lg border border-blue-200 bg-white/90 p-1 shadow-sm">
                {([
                  ['auto', view === 'auto' ? Pause : Play, 'Animate'],
                  ['exploded', Expand, 'Exploded'],
                  ['assembled', Boxes, 'Assembled'],
                ] as const).map(([v, Icon, label]) => (
                  <button
                    key={v}
                    onClick={() => setView(view === 'auto' && v === 'auto' ? 'assembled' : v)}
                    className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold transition ${view === v ? 'text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                    style={view === v ? { background: f.accent } : undefined}
                  >
                    <Icon size={13} /> {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-end justify-between gap-2">
              <div className="rounded-lg border border-blue-200 bg-white/90 px-3 py-1.5 text-[11.5px] font-semibold text-slate-700 shadow-sm">
                <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: zoneIsInterf ? '#f97316' : '#22d3ee' }} />
                {result}
              </div>
              <div className="rounded-md bg-slate-900/70 px-2 py-1 text-[10px] font-semibold tracking-wide text-white">
                Drag to rotate · scroll to zoom · gap exaggerated for clarity
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* comparison table */}
      <FitsDifferenceTable />
    </section>
  );
}
