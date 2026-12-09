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

      <div className="bg-white border border-blue-100 rounded-3xl p-6 sm:p-9 space-y-9 shadow-lg font-tech">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-100 pb-5">
          <span className="text-sm font-bold tracking-widest text-blue-600">TYPE B · INTRODUCTION</span>
          <span className="text-sm sm:text-base font-bold text-amber-700 bg-amber-50 border-amber-200 border px-4 py-1.5 rounded-full">
            One-Direction Variation
          </span>
        </div>

        <p className="text-lg sm:text-xl text-slate-700 font-medium leading-relaxed">
          In unilateral tolerancing, variation is allowed in{' '}
          <strong className="text-blue-700">only one direction — either positive (+) or negative (−)</strong> from the basic dimension. The other
          deviation is zero.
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
