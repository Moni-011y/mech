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

      <div className="bg-[#09111e] border border-cyan-500/30 rounded-3xl p-6 sm:p-8 space-y-7 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/60 pb-4">
          <span className="text-[11px] font-mono font-bold text-cyan-400">TYPE A · INTRODUCTION</span>
          <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-full">
            Most Common Industrial Standard
          </span>
        </div>

        <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
          In bilateral tolerancing, variation is allowed in{' '}
          <strong className="text-cyan-300">both positive (+) and negative (−) directions</strong> from the basic dimension.
        </p>

        {/* Types — each opens its own lesson page */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {TYPES.map((t) => (
            <Link
              key={t.tag}
              to={t.to}
              className="group block bg-white p-5 rounded-2xl border border-cyan-500/20 space-y-3 transition hover:border-cyan-400 hover:-translate-y-1 hover:shadow-xl hover:shadow-cyan-500/20"
            >
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-cyan-500" />
                <span className="text-xs font-mono font-bold text-cyan-600">{t.tag}</span>
              </div>
              <p className="text-sm text-slate-600">{t.text}</p>
              <div className="p-3 rounded-lg bg-slate-900 font-mono text-center text-base font-bold text-cyan-200">{t.example}</div>
              <div className="text-xs font-mono text-slate-600 flex justify-between">
                <span>Basic: 50 mm</span>
                <span>Max: {t.max} mm</span>
                <span>Min: {t.min} mm</span>
              </div>
              <div className="text-xs font-mono font-bold text-cyan-600 group-hover:text-cyan-500">{t.cta}</div>
            </Link>
          ))}
        </div>

        <div className="space-y-2.5">
          <span className="text-xs font-mono font-bold text-blue-400 uppercase tracking-wider block">
            🏭 INDUSTRIAL APPLICATIONS CITED IN THE BOOK:
          </span>
          <div className="flex flex-wrap gap-2">
            {APPLICATIONS.map((a) => (
              <span key={a} className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-mono text-slate-100 flex items-center gap-1.5">
                <span className="text-cyan-400">✓</span> {a}
              </span>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          <span className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wider block">
            ⭐ KEY ADVANTAGES CITED IN THE BOOK:
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {ADVANTAGES.map((a) => (
              <div key={a.title} className="bg-white p-4 rounded-xl border border-emerald-500/20 text-center">
                <div className="text-lg mb-1">{a.icon}</div>
                <div className="text-sm font-bold text-emerald-600">{a.title}</div>
                <div className="text-xs text-slate-600 mt-0.5">{a.text}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </BilateralLayout>
  );
}
