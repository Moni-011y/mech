import BilateralLayout, { LIMIT_HOME } from '../components/Tolerance/Bilateral/BilateralLayout';
import LimitToleranceAnimation from '../components/Tolerance/Bilateral/LimitToleranceAnimation';
import { LimitInputs, LimitTable, limitNotation, useLimitInputs } from '../components/Tolerance/Bilateral/LimitParts';

export default function SingleLineLimitPage() {
  const lim = useLimitInputs({ lower: 49.95, upper: 50.05 });

  return (
    <BilateralLayout
      crumbs={[
        { label: 'Standards', to: '/standards' },
        { label: 'Tolerance', to: '/standards/tolerance' },
        { label: 'Limit Tolerance', to: LIMIT_HOME },
        { label: 'Single-Line Limit Dimensions' },
      ]}
      eyebrow="Limit Tolerance · Type 2"
      title="Single-Line Limit Dimensions"
      subtitle="Both Limits Written in One Line."
      back={{ to: LIMIT_HOME, label: 'Back to Limit Introduction' }}
      prev={{ to: '/standards/tolerance/limit/stacked', label: 'Previous: Stacked Limit' }}
    >
      <section className="bg-white border border-blue-100 rounded-3xl shadow-lg p-6 sm:p-8 space-y-3">
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Introduction</h2>
        <p className="text-slate-700 leading-relaxed">
          In the <strong>single-line form</strong> the two limits are written side by side, usually <strong>lower limit first</strong>, separated by a dash. It is compact and easy to read on a crowded drawing.
        </p>
        <div className="inline-block rounded-xl bg-amber-50 border border-amber-200 px-4 py-2 font-mono font-extrabold text-amber-800 text-lg">
          Example: {limitNotation(lim.limits.lower, lim.limits.upper, 'single')}
        </div>
      </section>

      <section className="bg-white border border-blue-100 rounded-3xl shadow-lg p-5 sm:p-7 space-y-4">
        <div>
          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-blue-600">3D Animation</div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Single-Line Limit Dimensions — step by step</h2>
        </div>
        <LimitToleranceAnimation values={lim.values} />
        <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[11px] font-semibold text-slate-600">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#2563eb]" /> Reference line</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#16C66A]" /> Mid-size</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#FACC15]" /> Acceptable range</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#F04444]" /> Out of tolerance</span>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2 items-start">
        <LimitTable limits={lim.limits} style="single" />
        <LimitInputs inputs={lim.inputs} onChange={lim.setField} error={lim.error} onReset={lim.reset} />
      </div>
    </BilateralLayout>
  );
}
