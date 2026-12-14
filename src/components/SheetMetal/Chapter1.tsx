import { Car, Check, Cpu, Factory, Plane, Refrigerator, Scissors, Zap } from 'lucide-react';
import { Reveal, Topic } from './blocks';
import ProcessAnimation, { PANEL_STAGES, panelState } from './ProcessAnimation';
import { PANEL_HALF, countHoles } from './parts';

const PROCESSES = ['Cutting', 'Bending', 'Punching', 'Stamping', 'Forming', 'Welding'];

const APPS = [
  { icon: Car, industry: 'Automobile', items: 'Car body panels, brackets and chassis covers', tone: 'from-blue-500 to-cyan-500' },
  { icon: Zap, industry: 'Electrical', items: 'Control panels and electrical enclosures', tone: 'from-amber-500 to-orange-500' },
  { icon: Plane, industry: 'Aerospace', items: 'Aircraft panels and structural components', tone: 'from-sky-500 to-indigo-500' },
  { icon: Factory, industry: 'Industrial Machinery', items: 'Machine covers and guards', tone: 'from-slate-600 to-slate-800' },
  { icon: Cpu, industry: 'Electronics', items: 'Computer cabinets and equipment housings', tone: 'from-violet-500 to-fuchsia-500' },
  { icon: Refrigerator, industry: 'Home Appliances', items: 'Washing machine bodies and refrigerator panels', tone: 'from-emerald-500 to-teal-500' },
];

const MATERIALS = [
  {
    key: 'al',
    name: 'Aluminium',
    tag: 'Lightweight',
    props: ['Lightweight material', 'Good corrosion resistance', 'Easy to form in suitable grades'],
    uses: 'Automotive and aerospace applications',
  },
  {
    key: 'ms',
    name: 'Mild Steel (MS)',
    tag: 'Economical',
    props: ['Good strength and formability', 'Economical and widely available'],
    uses: 'Brackets, machine covers and enclosures',
  },
  {
    key: 'ss',
    name: 'Stainless Steel',
    tag: 'Corrosion resistant',
    props: ['Good corrosion resistance', 'Available in different grades'],
    uses: 'Food equipment, medical equipment and industrial enclosures',
  },
  {
    key: 'cu',
    name: 'Copper',
    tag: 'Conductive',
    props: ['Excellent electrical conductivity', 'Excellent thermal conductivity'],
    uses: 'Electrical components, busbars and heat exchangers',
  },
];

export default function Chapter1() {
  return (
    <>
      <Topic
        id="sm-1-1"
        num="1.1"
        title="What is Sheet Metal?"
        intro={
          <>
            <b>Sheet metal</b> is a flat piece of metal manufactured in a specific thickness. It can be converted into different shapes and
            components using manufacturing processes.
          </>
        }
        explain={
          <>
            <div className="flex flex-wrap gap-2 py-1">
              {PROCESSES.map((p) => (
                <span key={p} className="sm-chip !cursor-default">
                  <Scissors size={13} className="text-blue-600" />
                  {p}
                </span>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4">
                <div className="text-[13px] font-extrabold uppercase tracking-wider text-blue-700">Sheet metal manufacturing</div>
                <p className="mt-1 text-[15px] text-slate-700">Generally uses a thin sheet and <b>changes its shape</b> to produce the required component.</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="text-[13px] font-extrabold uppercase tracking-wider text-slate-600">Machining</div>
                <p className="mt-1 text-[15px] text-slate-700">Material is <b>removed</b> from a solid block to produce the component.</p>
              </div>
            </div>
          </>
        }
        why="Because the part is formed from a sheet instead of being cut out of a solid block, the designer must think in terms of thickness, bends and the flat blank — the ideas that the rest of this module builds on."
        visual={<ProcessAnimation half={PANEL_HALF} stages={PANEL_STAGES} state={panelState(countHoles(PANEL_HALF))} scale={0.024} camera={[3.3, 3.6, 4.6]} title="Control panel" y={0.55} />}
        exampleLabel="Worked example"
        example={
          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-[15px] leading-relaxed text-slate-700">
            <b>Example — electrical control panel:</b> the panel is manufactured from a flat metal sheet. The sheet is <b>cut</b>, holes are{' '}
            <b>punched</b>, edges are <b>bent</b> and the final component is <b>assembled</b>.
          </div>
        }
        application="Electrical control panels and enclosures are a classic sheet-metal product: the cut-outs for meters, push buttons and lamps are made while the sheet is flat, and the bent edges give the panel its stiffness."
        takeaway="Sheet metal parts are made by changing the shape of a flat sheet of known thickness — not by removing material from a solid block."
      />

      <Topic
        id="sm-1-2"
        num="1.2"
        title="Applications of Sheet Metal"
        intro="Sheet metal components are used across almost every engineering industry."
        visual={
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {APPS.map((a, i) => (
              <Reveal key={a.industry} delay={i * 0.05}>
                <div className="sm-card sm-lift h-full p-4">
                  <div className={`grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br text-white shadow ${a.tone}`}>
                    <a.icon size={22} />
                  </div>
                  <div className="mt-3 text-[17px] font-extrabold text-slate-900">{a.industry}</div>
                  <p className="mt-1 text-[14.5px] leading-snug text-slate-600">{a.items}</p>
                </div>
              </Reveal>
            ))}
          </div>
        }
        why="Knowing where sheet metal is used shows why the same fundamentals — thickness, bend radius, bend angle and flat pattern — appear in automotive, electrical, aerospace and appliance design alike."
        takeaway="From car body panels to refrigerator panels, sheet metal is the standard way to make strong, light, enclosed shapes."
      />

      <Topic
        id="sm-1-3"
        num="1.3"
        title="Common Sheet Metal Materials"
        intro="Four materials cover most sheet-metal work. Each is chosen for a different combination of weight, strength, corrosion resistance and conductivity."
        visual={
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {MATERIALS.map((m, i) => (
              <Reveal key={m.key} delay={i * 0.06}>
                <div className="group sm-card sm-lift h-full overflow-hidden p-3">
                  <div className={`sm-metal sm-metal-${m.key}`}>
                    <span className="absolute left-2 top-2 rounded-md bg-white/85 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-700">
                      {i + 1} · {m.tag}
                    </span>
                  </div>
                  <div className="px-1 pt-3">
                    <div className="text-[17px] font-extrabold text-slate-900">{m.name}</div>
                    <ul className="mt-2 space-y-1">
                      {m.props.map((p) => (
                        <li key={p} className="flex items-start gap-2 text-[14px] text-slate-700">
                          <Check size={15} className="mt-0.5 flex-none text-emerald-600" />
                          {p}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 rounded-lg bg-slate-50 px-2.5 py-2 text-[13px] text-slate-600">
                      <b className="text-slate-800">Used in:</b> {m.uses}
                    </div>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        }
        why="The material decides how the sheet behaves when it is bent and where the finished part can be used, so it is chosen before any bend calculation is made."
        application="A food-processing machine guard is typically stainless steel for corrosion resistance, a general machine cover is often mild steel for economy, and a busbar is copper for conductivity."
        takeaway="Aluminium for light weight, mild steel for economy and strength, stainless steel for corrosion resistance, copper for conductivity."
      />
    </>
  );
}
