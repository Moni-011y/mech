import { Link } from 'react-router-dom';
import BilateralLayout, { TYPES_HOME } from '../components/Tolerance/Bilateral/BilateralLayout';

const TYPES = [
  {
    to: '/standards/tolerance/bilateral/equal',
    tag: 'BILATERAL – EQUAL',
    text: 'Equal variation allowed on both positive and negative sides of the basic dimension.',
    example: '50 ± 0.05 mm',
    max: '50.05',
    min: '49.95',
    cta: 'EXPLORE EQUAL BILATERAL →',
  },
  {
    to: '/standards/tolerance/bilateral/unequal',
    tag: 'BILATERAL – UNEQUAL',
    text: 'Different permissible variation on each side of the basic dimension.',
    example: '50.00 +0.08 / −0.03 mm',
    max: '50.08',
    min: '49.97',
    cta: 'EXPLORE UNEQUAL BILATERAL →',
  },
];

const APPLICATIONS = ['Shafts', 'Bushes', 'General Machining', 'CNC Components', 'Automotive Parts'];

const ADVANTAGES = [
  { icon: '⚙️', title: 'Easy to Manufacture', text: 'Provides machinist with two-sided buffer' },
  { icon: '🔍', title: 'Easy to Inspect', text: 'Symmetric tolerance band easy to gauge' },
  { icon: '⚖️', title: 'Balanced Machining Allowance', text: 'Targets mean dimension safely' },
];

export default function BilateralIntroductionPage() {
  return (
    <BilateralLayout
      crumbs={[
        { label: 'Standards', to: '/standards' },
        { label: 'Tolerance', to: '/standards/tolerance' },
        { label: 'Bilateral Tolerance' },
      ]}
      eyebrow="Types of Dimensional Tolerance · Type A"
      title="Bilateral Tolerance"
      subtitle="Understanding Dimensional Variation in Both Positive and Negative Directions."
      back={{ to: TYPES_HOME, label: 'Back to Types of Dimensional Tolerance' }}
    >
      {/* Introduction */}
      <section className="bg-white border border-blue-100 rounded-3xl shadow-lg p-6 sm:p-8 space-y-3">
        <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-blue-600">Introduction</div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">What is bilateral tolerance?</h2>
        <p className="text-slate-700 leading-relaxed">
          A <strong>bilateral tolerance</strong> permits dimensional variation in{' '}
          <strong>both the positive and the negative directions</strong> from the nominal dimension. The finished part may be slightly larger or
          slightly smaller than the nominal size, as long as it stays between the maximum and minimum limits.
        </p>
        <p className="text-slate-700 leading-relaxed">
          Because the tolerance zone straddles the nominal size, bilateral tolerances are the most common way of dimensioning features where a part can
          safely err in either direction — shaft diameters, hole centres, lengths and thicknesses.
        </p>
      </section>

      <div className="bg-white border border-blue-100 rounded-3xl p-6 sm:p-9 space-y-9 shadow-lg font-tech">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-100 pb-5">
          <span className="text-sm font-bold tracking-widest text-blue-600">TYPE A · INTRODUCTION</span>
          <span className="text-sm sm:text-base font-bold text-emerald-700 bg-emerald-50 border-emerald-200 border px-4 py-1.5 rounded-full">
            Most Common Industrial Standard
          </span>
        </div>

        <p className="text-lg sm:text-xl text-slate-700 font-medium leading-relaxed">
          In bilateral tolerancing, variation is allowed in{' '}
          <strong className="text-blue-700">both positive (+) and negative (−) directions</strong> from the basic dimension.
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
                <span>Basic: 50 mm</span>
                <span>Max: {t.max} mm</span>
                <span>Min: {t.min} mm</span>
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
