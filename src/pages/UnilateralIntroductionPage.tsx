import { Link } from 'react-router-dom';
import BilateralLayout, { TYPES_HOME } from '../components/Tolerance/Bilateral/BilateralLayout';

const TYPES = [
  {
    to: '/standards/tolerance/unilateral/positive',
    tag: 'UNILATERAL – POSITIVE',
    text: 'Permitted variation lies completely above the nominal dimension. The lower deviation is zero.',
    example: '50.00 +0.10 / 0 mm',
    max: '50.10',
    min: '50.00',
    cta: 'EXPLORE POSITIVE UNILATERAL →',
  },
  {
    to: '/standards/tolerance/unilateral/negative',
    tag: 'UNILATERAL – NEGATIVE',
    text: 'Permitted variation lies completely below the nominal dimension. The upper deviation is zero.',
    example: '50.00 0 / −0.10 mm',
    max: '50.00',
    min: '49.90',
    cta: 'EXPLORE NEGATIVE UNILATERAL →',
  },
];

const APPLICATIONS = ['Drilled Holes', 'Reamed Holes', 'Broached Bores', 'Press-fit Bearing Seats', 'Dowel Pin Holes'];

const ADVANTAGES = [
  { icon: '🛡️', title: 'Protects the Fit', text: 'Keeps the critical limit exactly at the nominal size' },
  { icon: '🛠️', title: 'Suits Fixed-Size Tooling', text: 'Matches drills, reamers and broaches that wear in one direction' },
  { icon: '📏', title: 'Simple to Check', text: 'One limit equals nominal, so only one side needs gauging' },
];

export default function UnilateralIntroductionPage() {
  return (
    <BilateralLayout
      crumbs={[
        { label: 'Standards', to: '/standards' },
        { label: 'Tolerance', to: '/standards/tolerance' },
        { label: 'Unilateral Tolerance' },
      ]}
      eyebrow="Types of Dimensional Tolerance · Type B"
      title="Unilateral Tolerance"
      subtitle="Understanding Dimensional Variation Permitted in Only One Direction."
      back={{ to: TYPES_HOME, label: 'Back to Types of Dimensional Tolerance' }}
    >
      {/* Introduction */}
      <section className="bg-white border border-blue-100 rounded-3xl shadow-lg p-6 sm:p-8 space-y-3">
        <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-blue-600">Introduction</div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">What is unilateral tolerance?</h2>
        <p className="text-slate-700 leading-relaxed">
          A <strong>unilateral tolerance</strong> permits dimensional variation in{' '}
          <strong>only one direction</strong> from the nominal dimension — either positive or negative. The deviation in the other direction is
          zero, so the nominal size itself becomes one of the two limits.
        </p>
        <p className="text-slate-700 leading-relaxed">
          Unilateral tolerances are used where the part must never cross the nominal size in one direction — for example holes made with
          fixed-size drills, reamers and broaches, or mating features where interference must be prevented.
        </p>
      </section>

      <div className="bg-[#09111e] border border-cyan-500/30 rounded-3xl p-6 sm:p-8 space-y-7 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/60 pb-4">
          <span className="text-[11px] font-mono font-bold text-cyan-400">TYPE B · INTRODUCTION</span>
          <span className="text-xs font-mono text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-full">
            One-Direction Variation
          </span>
        </div>

        <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
          In unilateral tolerancing, variation is allowed in{' '}
          <strong className="text-cyan-300">only one direction — either positive (+) or negative (−)</strong> from the basic dimension. The other
          deviation is zero.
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
            🏭 INDUSTRIAL APPLICATIONS:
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
            ⭐ KEY ADVANTAGES:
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
