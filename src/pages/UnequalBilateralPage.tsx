import { BILATERAL_HOME } from '../components/Tolerance/Bilateral/BilateralLayout';
import BilateralLayout from '../components/Tolerance/Bilateral/BilateralLayout';
import UnequalToleranceAnimation from '../components/Tolerance/Bilateral/UnequalToleranceAnimation';
import DimensionTable from '../components/Tolerance/Bilateral/DimensionTable';
import ToleranceInputs from '../components/Tolerance/Bilateral/ToleranceInputs';
import { useToleranceInputs } from '../components/Tolerance/Bilateral/bilateralMath';

export default function UnequalBilateralPage() {
  const tol = useToleranceInputs({ nominal: 50, upper: 0.08, lower: 0.03 }, false);
  const isEqual = Math.abs(tol.values.upper - tol.values.lower) < 1e-9;

  return (
    <BilateralLayout
      crumbs={[
        { label: 'Standards', to: '/standards' },
        { label: 'Tolerance', to: '/standards/tolerance' },
        { label: 'Bilateral Tolerance', to: BILATERAL_HOME },
        { label: 'Unequal Bilateral' },
      ]}
      eyebrow="Bilateral Tolerance · Type 2"
      title="Unequal Bilateral Tolerance"
      subtitle="Different Dimensional Variation in Positive and Negative Directions."
      back={{ to: BILATERAL_HOME, label: 'Back to Bilateral Introduction' }}
      prev={{ to: '/standards/tolerance/bilateral/equal', label: 'Previous: Equal Bilateral' }}
    >
      <section className="bg-white border border-blue-100 rounded-3xl shadow-lg p-6 sm:p-8 space-y-3">
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Introduction</h2>
        <p className="text-slate-700 leading-relaxed">
          Unequal bilateral tolerance allows <strong>different amounts</strong> of variation in the positive and negative directions from the nominal
          dimension.
        </p>
        <div className="inline-block rounded-xl bg-amber-50 border border-amber-200 px-4 py-2 font-mono font-extrabold text-amber-800 text-lg">
          Example: 50.00 +0.08 / −0.03 mm
        </div>
      </section>

      <section className="bg-white border border-blue-100 rounded-3xl shadow-lg p-5 sm:p-7 space-y-4">
        <div>
          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-blue-600">2D Animation</div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Unequal Bilateral Tolerance — step by step</h2>
        </div>
        <UnequalToleranceAnimation values={tol.values} />
        <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[11px] font-semibold text-slate-600">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#2563eb]" /> Nominal dimension</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#16C66A]" /> Exact nominal position</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#FACC15]" /> Acceptable variation</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#F04444]" /> Out of tolerance</span>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2 items-start">
        <DimensionTable values={tol.values} equal={isEqual} />
        <ToleranceInputs
          inputs={tol.inputs}
          onChange={tol.setField}
          error={tol.error}
          onReset={tol.reset}
          note={
            isEqual
              ? 'The two deviations are currently equal, so this is the symmetrical case. Make them different to see an unequal bilateral zone.'
              : 'Edit the upper and lower deviations independently — arrow lengths and the zone are drawn in exact proportion to the values.'
          }
        />
      </div>
    </BilateralLayout>
  );
}
