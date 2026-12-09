import { ArrowUpRight, ArrowDownRight, Ruler, Maximize2, Minimize2, Sigma } from 'lucide-react';
import BilateralLayout from '../components/Tolerance/Bilateral/BilateralLayout';
import BilateralTypeCard from '../components/Tolerance/Bilateral/BilateralTypeCard';

const PRINCIPLE = [
  { icon: Ruler, label: 'Nominal Dimension', text: 'The ideal size shown on the drawing, e.g. 50.00 mm.', tone: 'text-blue-600 bg-blue-50 border-blue-200' },
  { icon: ArrowUpRight, label: 'Positive Deviation', text: 'Allowed increase above the nominal size (upper deviation, +).', tone: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  { icon: ArrowDownRight, label: 'Negative Deviation', text: 'Allowed decrease below the nominal size (lower deviation, −).', tone: 'text-rose-600 bg-rose-50 border-rose-200' },
  { icon: Maximize2, label: 'Maximum Limit', text: 'Largest acceptable size = nominal + upper deviation.', tone: 'text-amber-600 bg-amber-50 border-amber-200' },
  { icon: Minimize2, label: 'Minimum Limit', text: 'Smallest acceptable size = nominal − lower deviation.', tone: 'text-amber-600 bg-amber-50 border-amber-200' },
  { icon: Sigma, label: 'Total Tolerance', text: 'Difference between the limits = upper + lower deviation.', tone: 'text-violet-600 bg-violet-50 border-violet-200' },
];

export default function BilateralIntroductionPage() {
  return (
    <BilateralLayout
      crumbs={[
        { label: 'Standards', to: '/standards' },
        { label: 'Tolerance', to: '/standards/tolerance' },
        { label: 'Bilateral Tolerance' },
      ]}
      eyebrow="Chapter 09 · Tolerance"
      title="Bilateral Tolerance"
      subtitle="Understanding Dimensional Variation in Both Positive and Negative Directions."
      back={{ to: '/standards/tolerance', label: 'Back to Tolerance' }}
      next={{ to: '/standards/tolerance/bilateral/equal', label: 'Start: Equal Bilateral' }}
    >
      {/* A. Introduction */}
      <section className="bg-white border border-blue-100 rounded-3xl shadow-lg p-6 sm:p-8 space-y-3">
        <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-blue-600">A · Introduction</div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">What is bilateral tolerance?</h2>
        <p className="text-slate-700 leading-relaxed">
          A <strong>bilateral tolerance</strong> permits dimensional variation in <strong>both the positive and the negative directions</strong>{' '}
          from the nominal dimension. The finished part may be slightly larger or slightly smaller than the nominal size, as long as it stays between
          the maximum and minimum limits.
        </p>
        <p className="text-slate-700 leading-relaxed">
          Because the zone straddles the nominal size, bilateral tolerances are the most common way of dimensioning features where a part can safely err
          in either direction — shaft diameters, hole centres, lengths and thicknesses.
        </p>
      </section>

      {/* B. Working principle */}
      <section className="space-y-4">
        <div>
          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-blue-600">B · Working Principle</div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">How a bilateral tolerance is built</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PRINCIPLE.map((p) => {
            const Icon = p.icon;
            return (
              <div key={p.label} className="bg-white border border-blue-100 rounded-2xl p-5 shadow-md space-y-2.5">
                <div className={`h-10 w-10 rounded-full border flex items-center justify-center ${p.tone}`}>
                  <Icon size={18} />
                </div>
                <div className="text-sm font-extrabold text-slate-900">{p.label}</div>
                <p className="text-sm text-slate-600 leading-relaxed">{p.text}</p>
              </div>
            );
          })}
        </div>
        <div className="rounded-2xl bg-slate-900 text-slate-100 px-5 py-4 font-mono text-sm leading-relaxed">
          <div>Maximum Limit = Nominal + Upper Deviation</div>
          <div>Minimum Limit = Nominal − Lower Deviation</div>
          <div>Total Tolerance = Maximum Limit − Minimum Limit</div>
        </div>
      </section>

      {/* C. Types */}
      <section className="space-y-4">
        <div>
          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-blue-600">C · Types of Bilateral Tolerance</div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Choose a type to explore</h2>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <BilateralTypeCard
            to="/standards/tolerance/bilateral/equal"
            accent="blue"
            badge="Symmetrical"
            title="Equal Bilateral Tolerance"
            example="50.00 ± 0.05 mm"
            features={['Equal positive deviation (+0.05 mm)', 'Equal negative deviation (−0.05 mm)', 'Symmetrical tolerance zone']}
            maxLabel="50.05 mm"
            minLabel="49.95 mm"
            buttonLabel="EXPLORE EQUAL BILATERAL"
            upper={0.05}
            lower={0.05}
          />
          <BilateralTypeCard
            to="/standards/tolerance/bilateral/unequal"
            accent="amber"
            badge="Asymmetrical"
            title="Unequal Bilateral Tolerance"
            example="50.00 +0.08 / −0.03 mm"
            features={['Different positive deviation (+0.08 mm)', 'Different negative deviation (−0.03 mm)', 'Asymmetrical tolerance zone']}
            maxLabel="50.08 mm"
            minLabel="49.97 mm"
            buttonLabel="EXPLORE UNEQUAL BILATERAL"
            upper={0.08}
            lower={0.03}
          />
        </div>
      </section>
    </BilateralLayout>
  );
}
