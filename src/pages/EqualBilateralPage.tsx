import { BILATERAL_HOME } from '../components/Tolerance/Bilateral/BilateralLayout';
import BilateralLayout from '../components/Tolerance/Bilateral/BilateralLayout';
import EqualToleranceAnimation from '../components/Tolerance/Bilateral/EqualToleranceAnimation';
import DimensionTable from '../components/Tolerance/Bilateral/DimensionTable';
import ToleranceInputs from '../components/Tolerance/Bilateral/ToleranceInputs';
import { useToleranceInputs } from '../components/Tolerance/Bilateral/bilateralMath';

export default function EqualBilateralPage() {
  const tol = useToleranceInputs({ nominal: 50, upper: 0.05, lower: 0.05 }, true);

  return (
    <BilateralLayout
      crumbs={[
        { label: 'Standards', to: '/standards' },
        { label: 'Tolerance', to: '/standards/tolerance' },
        { label: 'Bilateral Tolerance', to: BILATERAL_HOME },
        { label: 'Equal Bilateral' },
      ]}
      eyebrow="Bilateral Tolerance · Type 1"
      title="Equal Bilateral Tolerance"
      subtitle="Equal Dimensional Variation in Both Directions."
      back={{ to: BILATERAL_HOME, label: 'Back to Bilateral Introduction' }}
      next={{ to: '/standards/tolerance/bilateral/unequal', label: 'Next: Unequal Bilateral' }}
    >
      <section className="bg-white border border-blue-100 rounded-3xl shadow-lg p-6 sm:p-8 space-y-3">
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Introduction</h2>
        <p className="text-slate-700 leading-relaxed">
          Equal bilateral tolerance allows the <strong>same amount</strong> of dimensional variation above and below the nominal dimension.
        </p>
        <div className="inline-block rounded-xl bg-blue-50 border border-blue-200 px-4 py-2 font-mono font-extrabold text-blue-700 text-lg">
          Example: 50.00 ± 0.05 mm
        </div>
      </section>

      <section className="bg-white border border-blue-100 rounded-3xl shadow-lg p-5 sm:p-7 space-y-4">
        <div>
          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-blue-600">3D Animation</div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Equal Bilateral Tolerance — step by step</h2>
        </div>
        <EqualToleranceAnimation values={tol.values} />
        <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[11px] font-semibold text-slate-600">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#2563eb]" /> Nominal dimension</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#16C66A]" /> Exact nominal position</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#FACC15]" /> Acceptable variation</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#F04444]" /> Out of tolerance</span>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2 items-start">
        <DimensionTable values={tol.values} equal={tol.keepEqual || Math.abs(tol.values.upper - tol.values.lower) < 1e-9} />
        <ToleranceInputs
          inputs={tol.inputs}
          onChange={tol.setField}
          error={tol.error}
          onReset={tol.reset}
          equalToggle={{ checked: tol.keepEqual, onChange: tol.setKeepEqual }}
          note="With the option on, changing either deviation updates the other so the zone stays symmetrical. Turn it off to try different values — the animation and table update instantly."
        />
      </div>
    </BilateralLayout>
  );
}
