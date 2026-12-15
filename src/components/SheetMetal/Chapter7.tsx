import { useState } from 'react';
import { Briefcase, CircleDot, Cog, DraftingCompass, FileText, Factory, Gauge, Layers, Lightbulb, PenTool, Ruler, ScanLine, Scissors, Wrench } from 'lucide-react';
import { Reveal, Topic } from './blocks';

/* Handbook §12 — Industrial best practices, §13 — Career opportunities */

export const PRACTICES = [
  { icon: Layers, title: 'Select the correct material', text: 'Choose material based on strength, weight, corrosion resistance, operating environment and manufacturing cost.' },
  { icon: CircleDot, title: 'Maintain suitable bend radii', text: 'Avoid unnecessarily sharp bends. Follow material and tooling recommendations.' },
  { icon: Scissors, title: 'Consider bend relief', text: 'Provide suitable reliefs where required to prevent tearing, overlapping or interference near bends.' },
  { icon: Ruler, title: 'Check hole-to-bend distances', text: 'Holes placed too close to bend regions may distort during forming. Consider actual tooling and material behaviour.' },
  { icon: ScanLine, title: 'Verify the flat pattern', text: 'Check the developed pattern before releasing a component for production.' },
  { icon: Gauge, title: 'Consider manufacturing tolerances', text: 'Account for material thickness variation, bend angle variation, springback and fabrication tolerances.' },
  {
    icon: FileText,
    title: 'Prepare clear engineering drawings',
    text: 'Include overall dimensions, material specification, sheet thickness, bend angles, bend radius, hole dimensions, applicable surface finish and tolerances.',
  },
];

const ROLES = [
  { icon: Wrench, title: 'Sheet Metal Design Engineer', text: 'Designs sheet metal parts, brackets, enclosures, panels and fabrication components.' },
  { icon: Cog, title: 'Mechanical Design Engineer', text: 'Develops mechanical components and assemblies using CAD tools and engineering design principles.' },
  { icon: DraftingCompass, title: 'CAD Design Engineer', text: 'Creates 2D drawings, 3D models, detailing and manufacturing documentation.' },
  { icon: Lightbulb, title: 'Product Design Engineer', text: 'Works on new product development, component design, prototyping and design validation.' },
  { icon: Factory, title: 'Production Design Engineer', text: 'Coordinates between design and manufacturing teams to improve manufacturability and production efficiency.' },
  { icon: PenTool, title: 'Manufacturing Design Engineer', text: 'Develops manufacturing-ready designs and works on process improvement and production requirements.' },
];

function Practices() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {PRACTICES.map((p, i) => {
        const on = open === i;
        return (
          <Reveal key={p.title} delay={i * 0.04} className={i === PRACTICES.length - 1 ? 'sm:col-span-2' : ''}>
            <button
              type="button"
              onClick={() => setOpen(on ? null : i)}
              aria-expanded={on}
              className={`h-full w-full rounded-2xl border p-4 text-left transition-all duration-300 ${on ? 'border-blue-500 bg-gradient-to-br from-blue-50 via-white to-cyan-50 shadow-[0_14px_34px_-20px_rgba(37,99,235,.8)]' : 'border-slate-200 bg-white hover:-translate-y-0.5 hover:border-blue-300'}`}
            >
              <div className="flex items-center gap-3">
                <span className={`grid h-10 w-10 flex-none place-items-center rounded-xl transition ${on ? 'bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow' : 'bg-blue-50 text-blue-700'}`}>
                  <p.icon size={20} />
                </span>
                <span className="flex-1 text-[15.5px] font-extrabold text-slate-900">
                  <span className="mr-1.5 font-mono text-[12px] text-blue-600">{String(i + 1).padStart(2, '0')}</span>
                  {p.title}
                </span>
              </div>
              {on && <p className="mt-2.5 pl-[52px] text-[14px] leading-relaxed text-slate-700 sm-fade">{p.text}</p>}
            </button>
          </Reveal>
        );
      })}
    </div>
  );
}

export default function Chapter7() {
  return (
    <>
      <Topic
        id="sm-12"
        num="12"
        title="Industrial Best Practices in Sheet Metal Design"
        intro="Seven habits that turn a correct model into a manufacturing-ready component. Open each practice for the detail."
        visual={<Practices />}
        takeaway="Right material, sensible radii, reliefs, safe hole-to-bend distances, a verified flat pattern, realistic tolerances and a complete drawing."
      />

      <Topic
        id="sm-13"
        num="13"
        title="Career Opportunities in Sheet Metal Design"
        intro="Knowledge of sheet metal design and SolidWorks can support career opportunities in several mechanical engineering industries."
        visual={
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {ROLES.map((r, i) => (
              <Reveal key={r.title} delay={i * 0.05}>
                <div className="group sm-card sm-lift relative h-full overflow-hidden p-4">
                  <div className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-gradient-to-br from-blue-100 to-cyan-100 opacity-70 transition-transform duration-500 group-hover:scale-150" />
                  <div className="relative">
                    <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-[#0b2545] to-blue-600 text-white shadow">
                      <r.icon size={21} />
                    </div>
                    <div className="mt-3 text-[16px] font-extrabold text-slate-900">{r.title}</div>
                    <p className="mt-1 text-[14px] leading-snug text-slate-600">{r.text}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        }
        application={
          <span className="inline-flex items-center gap-2">
            <Briefcase size={16} className="text-blue-600" /> Learn • Practice • Excel — Design smarter. Build better.
          </span>
        }
        takeaway="Sheet metal and SolidWorks skills lead into design, CAD, product, production and manufacturing engineering roles."
      />
    </>
  );
}
