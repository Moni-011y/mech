import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Box, Car, Check, Cog, Drill, Layers, Refrigerator, Scissors, Wrench, Zap } from 'lucide-react';
import { Reveal, Topic } from './blocks';
import ProcessAnimation, { PANEL_STAGES, panelState } from './ProcessAnimation';
import { PANEL_HALF, countHoles } from './parts';

/* Handbook §1 — Introduction to Sheet Metal */

const PROCESSES = [
  { name: 'Cutting', icon: Scissors },
  { name: 'Bending', icon: Layers },
  { name: 'Punching', icon: Drill },
  { name: 'Forming', icon: Box },
  { name: 'Assembling', icon: Wrench },
];

export const APPS = [
  {
    icon: Zap,
    industry: 'Electrical & electronics',
    items: ['Control panel enclosures', 'Distribution boxes', 'Junction boxes', 'Server racks', 'Equipment cabinets'],
    tone: 'from-amber-500 to-orange-500',
  },
  {
    icon: Car,
    industry: 'Automotive',
    items: ['Vehicle body panels', 'Battery enclosures', 'Engine mounting brackets', 'Protective covers'],
    tone: 'from-blue-500 to-cyan-500',
  },
  {
    icon: Cog,
    industry: 'Industrial machinery',
    items: ['Machine guards', 'Equipment frames', 'Covers', 'Mounting brackets', 'Conveyor components'],
    tone: 'from-slate-600 to-slate-800',
  },
  {
    icon: Refrigerator,
    industry: 'Consumer products',
    items: ['Washing machine panels', 'Refrigerator cabinets', 'Kitchen equipment', 'Metal furniture'],
    tone: 'from-emerald-500 to-teal-500',
  },
];

type Need = 'weight' | 'corrosion' | 'economy' | 'conductivity';
const NEEDS: { id: Need; label: string }[] = [
  { id: 'weight', label: 'Weight reduction' },
  { id: 'corrosion', label: 'Corrosion resistance' },
  { id: 'economy', label: 'Low cost & easy fabrication' },
  { id: 'conductivity', label: 'Electrical / thermal conductivity' },
];

const MATERIALS: { key: string; name: string; tag: string; text: string; fits: Need[] }[] = [
  { key: 'al', name: 'Aluminium', tag: 'Lightweight', text: 'Lightweight and corrosion-resistant; useful where weight reduction is important.', fits: ['weight', 'corrosion'] },
  {
    key: 'ss',
    name: 'Stainless steel',
    tag: 'Durable',
    text: 'Good corrosion resistance, strength and durability; used in food-processing equipment and industrial enclosures.',
    fits: ['corrosion'],
  },
  { key: 'ms', name: 'Mild steel', tag: 'Economical', text: 'Economical, widely available and easy to fabricate; common in general industrial applications.', fits: ['economy'] },
  {
    key: 'cu',
    name: 'Copper',
    tag: 'Conductive',
    text: 'Excellent electrical and thermal conductivity; used in electrical components and specialised applications.',
    fits: ['conductivity'],
  },
];

const SELECTION = ['Strength', 'Corrosion resistance', 'Weight', 'Cost', 'Formability', 'Operating environment'];

function MaterialPicker() {
  const [need, setNeed] = useState<Need | null>(null);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[13px] font-extrabold uppercase tracking-wider text-slate-500">My design needs:</span>
        {NEEDS.map((n) => (
          <button key={n.id} type="button" className={`sm-chip ${need === n.id ? 'is-on' : ''}`} onClick={() => setNeed(need === n.id ? null : n.id)}>
            {n.label}
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {MATERIALS.map((m, i) => {
          const match = need ? m.fits.includes(need) : true;
          return (
            <Reveal key={m.key} delay={i * 0.06}>
              <div className={`sm-card h-full overflow-hidden p-3 transition-all duration-300 ${match ? (need ? '!border-blue-500 ring-2 ring-blue-100 -translate-y-1' : '') : 'opacity-45 grayscale'}`}>
                <div className={`sm-metal sm-metal-${m.key}`}>
                  <span className="absolute left-2 top-2 rounded-md bg-white/85 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-700">{m.tag}</span>
                  {need && match && (
                    <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-emerald-500 text-white shadow">
                      <Check size={14} />
                    </span>
                  )}
                </div>
                <div className="px-1 pt-3">
                  <div className="text-[17px] font-extrabold text-slate-900">{m.name}</div>
                  <p className="mt-1 text-[14px] leading-snug text-slate-600">{m.text}</p>
                </div>
              </div>
            </Reveal>
          );
        })}
      </div>
    </div>
  );
}

export default function Chapter1() {
  return (
    <>
      <Topic
        id="sm-1-1"
        num="1.1"
        title="What is Sheet Metal?"
        intro={
          <>
            <b>Sheet metal</b> is a flat, thin piece of metal manufactured in different thicknesses. It can be converted into useful engineering components
            through cutting, bending, punching, forming and assembling.
          </>
        }
        explain={
          <>
            <div className="flex flex-wrap items-center gap-2 py-1">
              {PROCESSES.map((p, i) => (
                <motion.span
                  key={p.name}
                  className="sm-chip !cursor-default"
                  initial={{ opacity: 0, scale: 0.85 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 }}
                >
                  <p.icon size={14} className="text-blue-600" />
                  {p.name}
                  {i < PROCESSES.length - 1 && <ArrowRight size={12} className="ml-1 text-slate-300" />}
                </motion.span>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4">
                <div className="text-[13px] font-extrabold uppercase tracking-wider text-blue-700">Sheet metal manufacturing</div>
                <p className="mt-1 text-[15px] text-slate-700">
                  Generally <b>transforms an existing sheet</b> into the desired component.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="text-[13px] font-extrabold uppercase tracking-wider text-slate-600">Conventional machining</div>
                <p className="mt-1 text-[15px] text-slate-700">
                  Material is <b>removed</b> to achieve the required shape.
                </p>
              </div>
            </div>
          </>
        }
        visual={<ProcessAnimation half={PANEL_HALF} stages={PANEL_STAGES} state={panelState(countHoles(PANEL_HALF))} scale={0.024} camera={[3.3, 3.6, 4.6]} title="Control panel enclosure" y={0.55} />}
        exampleLabel="Worked example"
        example={
          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-[15px] leading-relaxed text-slate-700">
            <b>Electrical control panel enclosure:</b> a flat sheet is converted into the enclosure by <b>cutting</b> the required profile,{' '}
            <b>bending</b> its edges and providing <b>holes</b> for mounting and assembly.
          </div>
        }
        takeaway="Sheet metal parts are produced by transforming a flat sheet of known thickness — not by removing material from a solid block."
      />

      <Topic
        id="sm-1-2"
        num="1.2"
        title="Industrial Applications"
        intro="Sheet metal design is used in automotive manufacturing, electrical equipment, industrial machinery, aerospace, consumer products and fabrication."
        visual={
          <div className="grid gap-3 sm:grid-cols-2">
            {APPS.map((a, i) => (
              <Reveal key={a.industry} delay={i * 0.06}>
                <div className="group sm-card sm-lift h-full p-4">
                  <div className="flex items-center gap-3">
                    <div className={`grid h-11 w-11 flex-none place-items-center rounded-xl bg-gradient-to-br text-white shadow transition-transform group-hover:scale-110 ${a.tone}`}>
                      <a.icon size={22} />
                    </div>
                    <div className="text-[17px] font-extrabold text-slate-900">{a.industry}</div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {a.items.map((it) => (
                      <span key={it} className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[13px] font-semibold text-slate-700">
                        {it}
                      </span>
                    ))}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        }
        why="In modern manufacturing, sheet metal components are designed to achieve the right combination of strength, weight, functionality, cost and manufacturability."
        takeaway="Enclosures, panels, brackets, guards and cabinets across four major industry groups all start as flat sheet."
      />

      <Topic
        id="sm-1-3"
        num="1.3"
        title="Common Sheet Metal Materials"
        intro="Four materials cover most sheet metal work. Pick a design need to see which material suits it."
        visual={<MaterialPicker />}
        explain={
          <>
            <p>Material selection depends on:</p>
            <div className="flex flex-wrap gap-2">
              {SELECTION.map((s) => (
                <span key={s} className="rounded-full bg-blue-50 px-3 py-1 text-[13.5px] font-bold text-blue-800">
                  {s}
                </span>
              ))}
            </div>
          </>
        }
        application="Stainless steel for food-processing equipment and industrial enclosures; copper for electrical components; mild steel for general industrial parts; aluminium where weight reduction matters."
        takeaway="Aluminium for light weight, stainless steel for corrosion resistance and durability, mild steel for economy, copper for conductivity."
      />
    </>
  );
}
