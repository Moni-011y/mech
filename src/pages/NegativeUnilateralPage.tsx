import { UNILATERAL_HOME } from '../components/Tolerance/Bilateral/BilateralLayout';
import BilateralLayout from '../components/Tolerance/Bilateral/BilateralLayout';
import UnilateralToleranceAnimation from '../components/Tolerance/Bilateral/UnilateralToleranceAnimation';
import DimensionTable from '../components/Tolerance/Bilateral/DimensionTable';
import ToleranceInputs from '../components/Tolerance/Bilateral/ToleranceInputs';
import { useToleranceInputs } from '../components/Tolerance/Bilateral/bilateralMath';

export default function NegativeUnilateralPage() {
  const tol = useToleranceInputs({ nominal: 50, upper: 0, lower: 0.1 }, false);

  return (
    <BilateralLayout
      crumbs={[
        { label: 'Standards', to: '/standards' },
        { label: 'Tolerance', to: '/standards/tolerance' },
        { label: 'Unilateral Tolerance', to: UNILATERAL_HOME },
        { label: 'Negative Unilateral' },
      ]}
      eyebrow="Unilateral Tolerance · Type 2"
      title="Negative Unilateral Tolerance"
      subtitle="Variation Permitted Only in the Negative Direction."
      back={{ to: UNILATERAL_HOME, label: 'Back to Unilateral Introduction' }}
      prev={{ to: '/standards/tolerance/unilateral/positive', label: 'Previous: Positive Unilateral' }}
    >
      <section className="bg-white border border-blue-100 rounded-3xl shadow-lg p-6 sm:p-8 space-y-3">
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Introduction</h2>
        <p className="text-slate-700 leading-relaxed">
          Negative unilateral tolerance allows variation <strong>only below</strong> the nominal dimension. The upper deviation is zero, so the nominal size is the maximum limit.
        </p>
        <div className="inline-block rounded-xl bg-amber-50 border border-amber-200 px-4 py-2 font-mono font-extrabold text-amber-800 text-lg">
          Example: 50.00 0 / −0.10 mm
        </div>
      </section>

      <section className="bg-white border border-blue-100 rounded-3xl shadow-lg p-5 sm:p-7 space-y-4">
        <div>
          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-blue-600">3D Animation</div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Negative Unilateral Tolerance — step by step</h2>
        </div>
        <UnilateralToleranceAnimation values={tol.values} side="negative" />
        <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[11px] font-semibold text-slate-600">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#2563eb]" /> Nominal dimension</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#16C66A]" /> Exact nominal position</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#FACC15]" /> Acceptable variation</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#F04444]" /> Out of tolerance</span>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2 items-start">
        <DimensionTable values={tol.values} equal={false} />
        <ToleranceInputs
          inputs={tol.inputs}
          onChange={tol.setField}
          error={tol.error}
          onReset={tol.reset}
          lockedField="upper"
          note="The positive deviation is fixed at 0 — change the negative deviation and the zone grows downward from the nominal line."
        />
      </div>
    </BilateralLayout>
  );
}
