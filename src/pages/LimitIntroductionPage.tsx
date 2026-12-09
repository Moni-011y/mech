import { Link } from 'react-router-dom';
import BilateralLayout, { TYPES_HOME } from '../components/Tolerance/Bilateral/BilateralLayout';

const TYPES = [
  {
    to: '/standards/tolerance/limit/stacked',
    tag: 'LIMIT – STACKED FORM',
    text: 'The upper limit is written above the lower limit, one over the other.',
    example: '50.05 / 49.95 mm',
    max: '50.05',
    min: '49.95',
    cta: 'EXPLORE STACKED LIMITS →',
  },
  {
    to: '/standards/tolerance/limit/single-line',
    tag: 'LIMIT – SINGLE-LINE FORM',
    text: 'Both limits are written in one line, lower limit first, separated by a dash.',
    example: '49.95 – 50.05 mm',
    max: '50.05',
    min: '49.95',
    cta: 'EXPLORE SINGLE-LINE LIMITS →',
  },
];

const APPLICATIONS = ['Go / No-Go Gauged Parts', 'Mass-Production Components', 'Inspection Drawings', 'Plug & Snap Gauge Setting', 'Interchangeable Parts'];

const ADVANTAGES = [
  { icon: '🧮', title: 'No Calculation Needed', text: 'Limits are read straight off the drawing' },
  { icon: '🎯', title: 'Direct Gauge Setting', text: 'Gauges are set to the printed numbers' },
  { icon: '✅', title: 'Fewer Shop-floor Errors', text: 'No adding or subtracting deviations' },
];

export default function LimitIntroductionPage() {
  return (
    <BilateralLayout
      crumbs={[
        { label: 'Standards', to: '/standards' },
        { label: 'Tolerance', to: '/standards/tolerance' },
        { label: 'Limit Tolerance' },
      ]}
      eyebrow="Types of Dimensional Tolerance · Type C"
      title="Limit Tolerance"
      subtitle="Understanding Tolerance Written as Direct Upper and Lower Limits."
      back={{ to: TYPES_HOME, label: 'Back to Types of Dimensional Tolerance' }}
    >
      {/* Introduction */}
      <section className="bg-white border border-blue-100 rounded-3xl shadow-lg p-6 sm:p-8 space-y-3">
        <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-blue-600">Introduction</div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">What is limit tolerance?</h2>
        <p className="text-slate-700 leading-relaxed">
          In a <strong>limit tolerance</strong> the drawing <strong>states the upper and lower limits directly</strong> instead of a nominal size
          with plus/minus deviations. The part is acceptable when its measured size lies between the two limits.
        </p>
        <p className="text-slate-700 leading-relaxed">
          Because the machinist or inspector never has to add or subtract deviations, limit dimensions remove calculation mistakes and let
          Go / No-Go gauges be set directly to the numbers printed on the drawing.
        </p>
      </section>

      <div className="bg-white border border-blue-100 rounded-3xl p-6 sm:p-9 space-y-9 shadow-lg font-tech">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-100 pb-5">
          <span className="text-sm font-bold tracking-widest text-blue-600">TYPE C · INTRODUCTION</span>
          <span className="text-sm sm:text-base font-bold text-amber-700 bg-amber-50 border-amber-200 border px-4 py-1.5 rounded-full">
            Direct Limit Values
          </span>
        </div>

        <p className="text-lg sm:text-xl text-slate-700 font-medium leading-relaxed">
          In limit tolerancing, the drawing{' '}
          <strong className="text-blue-700">specifies the lower and upper limits directly</strong>. No addition or subtraction is needed to
          find the permissible boundaries.
        </p>


        {/* Types — each opens its own lesson page */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {TYPES.map((t) => (
            <Link
              key={t.tag}
              to={t.to}
              className="group block bg-gradient-to-br from-white to-blue-50 p-6 rounded-2xl border border-blue-200 space-y-4 transition hover:border-blue-500 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-500/15"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                <span className="text-sm sm:text-base font-extrabold tracking-wide text-blue-700">{t.tag}</span>
              </div>
              <p className="text-base sm:text-lg text-slate-700 leading-snug">{t.text}</p>
              <div className="py-3.5 px-3 rounded-xl bg-blue-600 text-center text-xl sm:text-2xl font-extrabold text-white shadow-inner">{t.example}</div>
              <div className="text-sm sm:text-base font-semibold text-slate-600 flex flex-wrap justify-between gap-x-4 gap-y-1">
                <span>Tolerance: 0.10 mm</span>
                <span>Upper: {t.max} mm</span>
                <span>Lower: {t.min} mm</span>
              </div>
              <div className="text-sm sm:text-base font-extrabold tracking-wide text-blue-700 group-hover:text-blue-500">{t.cta}</div>
            </Link>
          ))}
        </div>

        <div className="space-y-3.5">
          <span className="text-base sm:text-lg font-extrabold text-blue-700 uppercase tracking-wide block">
            🏭 Industrial Applications
          </span>
          <div className="flex flex-wrap gap-3">
            {APPLICATIONS.map((a) => (
              <span key={a} className="px-4 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-base font-semibold text-slate-800 flex items-center gap-2">
                <span className="text-blue-600 font-bold">✓</span> {a}
              </span>
            ))}
          </div>
        </div>

        <div className="space-y-3.5">
          <span className="text-base sm:text-lg font-extrabold text-emerald-700 uppercase tracking-wide block">
            ⭐ Key Advantages
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {ADVANTAGES.map((a) => (
              <div key={a.title} className="bg-emerald-50/60 p-5 rounded-2xl border border-emerald-200 text-center">
                <div className="text-3xl mb-2">{a.icon}</div>
                <div className="text-lg font-extrabold text-emerald-700">{a.title}</div>
                <div className="text-base text-slate-600 mt-1 leading-snug">{a.text}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </BilateralLayout>
  );
}
