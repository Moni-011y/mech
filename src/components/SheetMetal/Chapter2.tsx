import { useEffect, useRef, useState } from 'react';
import { Check, Play, RotateCcw } from 'lucide-react';
import { Calc, Expand, Formula, Slider, Stat, Topic } from './blocks';
import SmViewport from './SmViewport';
import { AngleScene, BendRegionsScene, BracketScene, ThicknessScene } from './scenes';
import { AngleSvg, BendSectionSvg } from './diagrams';
import ProcessAnimation, { FLAT_PATTERN_STAGES, flatPatternState } from './ProcessAnimation';
import { U_BRACKET_HALF, countHoles, fmt } from './parts';
import { DEG, bendAllowance } from './sheetGeometry';

const K44 = 0.44;

/* ───────── 2.1 thickness ───────── */
function ThicknessLab() {
  const [t, setT] = useState(2);
  const R = 2;
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <SmViewport camera={[3.7, 1.15, 3.3]} target={[1.5, 0.05, 0.7]} className="h-[17rem] sm:h-[21rem]">
        <ThicknessScene t={t} />
      </SmViewport>
      <div className="sm-card space-y-4 p-4">
        <Slider label="Material thickness t" value={t} min={1} max={6} step={0.5} onChange={setT} />
        <div className="text-[13.5px] leading-relaxed text-slate-600">
          With the inside radius fixed at R = 2 mm, K = 0.44 and a 90° bend, see how thickness feeds straight into the bend geometry:
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Outside radius Ro" value={`${fmt(R + t, 1)} mm`} />
          <Stat label="Neutral radius Rn" value={`${fmt(R + K44 * t)} mm`} tone="amber" />
          <Stat label="Bend allowance" value={`${fmt(bendAllowance(90, R, K44, t))} mm`} tone="ink" />
          <Stat label="K × t" value={`${fmt(K44 * t)} mm`} tone="green" />
        </div>
      </div>
    </div>
  );
}

/* ───────── 2.2 deformation regions ───────── */
type RegionMode = 'both' | 'compression' | 'tension' | 'neutral';
function BendingLab() {
  const [mode, setMode] = useState<RegionMode>('both');
  const [angle, setAngle] = useState(90);
  const [anim, setAnim] = useState(false);
  const raf = useRef(0);
  useEffect(() => {
    if (!anim) return;
    const t0 = performance.now();
    const run = (now: number) => {
      const p = Math.min(1, (now - t0) / 2600);
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      setAngle(Math.max(0.5, 90 * e));
      if (p < 1) raf.current = requestAnimationFrame(run);
      else setAnim(false);
    };
    raf.current = requestAnimationFrame(run);
    return () => cancelAnimationFrame(raf.current);
  }, [anim]);

  const R = 2;
  const t = 2;
  const th = angle * DEG;
  const regions = mode === 'neutral' ? 'none' : mode;
  const neutral = mode === 'neutral' || mode === 'both';
  const chips: { id: RegionMode; label: string; dot: string }[] = [
    { id: 'both', label: 'All regions', dot: 'bg-gradient-to-r from-blue-600 to-red-500' },
    { id: 'compression', label: 'A · Inside — compression', dot: 'bg-blue-600' },
    { id: 'tension', label: 'B · Outside — tension', dot: 'bg-red-500' },
    { id: 'neutral', label: 'C · Neutral axis', dot: 'bg-amber-500' },
  ];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {chips.map((c) => (
          <button key={c.id} type="button" className={`sm-chip ${mode === c.id ? 'is-on' : ''}`} onClick={() => setMode(c.id)}>
            <span className={`h-2.5 w-2.5 rounded-full ${c.dot}`} />
            {c.label}
          </button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <SmViewport camera={[0.75, -0.2, 4.6]} target={[0.3, -0.55, 0]} className="h-[19rem] sm:h-[23rem]">
          <BendRegionsScene angle={angle} paint={{ regions, neutral }} />
        </SmViewport>
        <div className="sm-card space-y-3 p-4">
          <BendSectionSvg R={R} t={t} K={K44} angle={Math.max(angle, 1)} show={{ regions, neutral }} flange={6} height={230} />
          <Slider label="Bend angle" value={Math.round(angle)} min={1} max={180} step={1} unit="°" digits={0} onChange={(v) => setAngle(v)} />
          <div className="flex gap-2">
            <button type="button" className="sm-btn sm-btn-primary" onClick={() => setAnim(true)} disabled={anim}>
              <Play size={15} /> Bend the sheet
            </button>
            <button type="button" className="sm-btn" onClick={() => setAngle(90)}>
              <RotateCcw size={15} /> 90°
            </button>
          </div>
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <Stat label="Inside arc  θ·R" value={`${fmt(th * R)} mm`} tone="blue" />
        <Stat label="Neutral arc  θ·(R + K·t)" value={`${fmt(th * (R + K44 * t))} mm`} tone="amber" />
        <Stat label="Outside arc  θ·(R + t)" value={`${fmt(th * (R + t))} mm`} tone="red" />
      </div>
      <p className="text-[13.5px] text-slate-600">
        R = 2 mm, t = 2 mm, K = 0.44. The inside fibre is shorter than the neutral layer (compressed) and the outside fibre is longer (stretched);
        the neutral layer keeps its length, which is why it is used for the developed length.
      </p>
    </div>
  );
}

/* ───────── 2.3 radius ───────── */
function RadiusLab() {
  const [R, setR] = useState(3);
  const [t, setT] = useState(2);
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div className="sm-card p-3">
        <BendSectionSvg R={R} t={t} K={K44} show={{ radii: true, thickness: true }} flange={Math.max(6, R + t + 2)} height={320} />
      </div>
      <div className="sm-card space-y-4 p-4">
        <Slider label="Inside bend radius R" value={R} min={0.5} max={10} step={0.5} onChange={setR} />
        <Slider label="Material thickness t" value={t} min={0.5} max={6} step={0.5} onChange={setT} />
        <div className="rounded-xl bg-slate-900 px-4 py-3 font-mono text-[15px] text-slate-200">
          Ro = R + t = {fmt(R, 1)} + {fmt(t, 1)} = <b className="text-cyan-300">{fmt(R + t, 1)} mm</b>
        </div>
        <button type="button" className="sm-btn" onClick={() => { setR(3); setT(2); }}>
          <RotateCcw size={15} /> Load the worked example (R = 3, t = 2)
        </button>
      </div>
    </div>
  );
}

/* ───────── 2.4 angle ───────── */
function AngleLab() {
  const [angle, setAngle] = useState(90);
  const presets = [
    { a: 45, name: 'Acute bend' },
    { a: 90, name: 'Right-angle bend' },
    { a: 180, name: 'Hem or fold' },
  ];
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <SmViewport camera={[1.7, 2.5, 6.4]} target={[0.05, 0.35, 0]} className="h-[19rem] sm:h-[23rem]">
          <AngleScene angle={angle} />
        </SmViewport>
        <div className="sm-card space-y-3 p-4">
          <AngleSvg angle={angle} />
          <Slider label="Bend angle (angular change)" value={angle} min={0} max={180} step={1} unit="°" digits={0} onChange={setAngle} />
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Bend angle" value={`${angle}°`} />
            <Stat label="Inside included angle" value={`${180 - angle}°`} tone="green" />
          </div>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {presets.map((p) => (
          <button key={p.a} type="button" onClick={() => setAngle(p.a)} className={`sm-card sm-lift p-4 text-left ${angle === p.a ? '!border-blue-500 ring-2 ring-blue-100' : ''}`}>
            <div className="font-mono text-[26px] font-black text-blue-700">{p.a}°</div>
            <div className="text-[15px] font-extrabold text-slate-900">{p.name}</div>
            <div className="text-[13px] text-slate-500">Included angle {180 - p.a}°</div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ───────── 2.5 flange length ───────── */
function FlangeLab() {
  const [A1, setA1] = useState(50);
  const [A2, setA2] = useState(30);
  const t = 2;
  const R = 2;
  const BA = bendAllowance(90, R, K44, t);
  const OSSB = Math.tan(45 * DEG) * (R + t);
  const BD = 2 * OSSB - BA;
  const flat = A1 + A2 - BD;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <SmViewport camera={[0.9, 1.3, 6.9]} target={[0.3, 0.35, 0]} className="h-[19rem] sm:h-[23rem]">
          <BracketScene A1={A1} A2={A2} t={t} R={R} />
        </SmViewport>
        <div className="sm-card space-y-4 p-4">
          <Slider label="First flange length A1" value={A1} min={30} max={70} step={1} digits={0} onChange={setA1} />
          <Slider label="Second flange length A2" value={A2} min={20} max={50} step={1} digits={0} onChange={setA2} />
          <div className="grid grid-cols-2 gap-2">
            <Stat label="A1 + A2" value={`${A1 + A2} mm`} tone="red" />
            <Stat label="True flat length" value={`${fmt(flat)} mm`} tone="green" />
          </div>
          <p className="text-[13.5px] leading-relaxed text-slate-600">
            t = 2 mm, R = 2 mm, K = 0.44, 90°. A1 and A2 are measured to the outside virtual sharp. Simply adding them over-states the blank by{' '}
            <b>{fmt(BD)} mm</b> — the bend region has to be accounted for.
          </p>
        </div>
      </div>
      <Expand title="Preview: how Bend Allowance and Bend Deduction fix the flat length">
        <div className="space-y-2">
          <p>
            <b>Bend Allowance (BA)</b> is the length of the neutral axis through the bend: BA = θ(rad) × (R + K·t) = (π/2) × (2 + 0.44 × 2) ={' '}
            <b>{fmt(BA)} mm</b>.
          </p>
          <p>
            <b>Bend Deduction (BD)</b> is what you subtract from A1 + A2 (measured to the outside virtual sharp): BD = 2 × (R + t) × tan(θ/2) − BA = 2 ×
            4 × tan 45° − {fmt(BA)} = <b>{fmt(BD)} mm</b>.
          </p>
          <p>
            Flat length = A1 + A2 − BD = {A1} + {A2} − {fmt(BD)} = <b>{fmt(flat)} mm</b>. Both methods are covered in detail in the Bend Allowance and Bend
            Deduction chapters.
          </p>
        </div>
      </Expand>
    </div>
  );
}

/* ───────── 2.6 bend region ───────── */
function NeutralLab() {
  const [R, setR] = useState(2);
  const [t, setT] = useState(2);
  const [K, setK] = useState(0.44);
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div className="sm-card p-3">
        <BendSectionSvg R={R} t={t} K={K} show={{ radii: true, neutral: true, kt: true, thickness: true }} flange={Math.max(9, R + t + 4)} height={330} />
      </div>
      <div className="sm-card space-y-4 p-4">
        <Slider label="Inside radius R" value={R} min={0.5} max={8} step={0.5} onChange={setR} />
        <Slider label="Thickness t" value={t} min={0.5} max={6} step={0.5} onChange={setT} />
        <Slider label="K-factor" value={K} min={0.3} max={0.5} step={0.01} unit="" digits={2} onChange={setK} />
        <div className="rounded-xl bg-slate-900 px-4 py-3 font-mono text-[14.5px] text-slate-200">
          Rn = R + K × t = {fmt(R, 1)} + ({K.toFixed(2)} × {fmt(t, 1)}) = <b className="text-amber-300">{fmt(R + K * t)} mm</b>
        </div>
        <button type="button" className="sm-btn" onClick={() => { setR(2); setT(2); setK(0.44); }}>
          <RotateCcw size={15} /> Load the worked example
        </button>
      </div>
    </div>
  );
}

const FP_WHY = [
  'To calculate the correct cutting dimensions.',
  'To prepare laser cutting programs.',
  'To avoid material wastage.',
  'To ensure the final component dimensions are accurate.',
  'To prepare manufacturing drawings.',
];

export default function Chapter2() {
  return (
    <>
      <Topic
        id="sm-2-1"
        num="2.1"
        title="Understanding Sheet Thickness"
        intro={
          <>
            <b>Sheet thickness</b> is the distance between the two parallel surfaces of a metal sheet. It is represented by <b>t</b> (material thickness).
          </>
        }
        explain={
          <p>
            If a steel sheet has <b>t = 2 mm</b>, the distance between its top and bottom surfaces is 2 mm. This chapter is one of the most important,
            because all bending calculations depend on these basic terms — and thickness appears in almost every one of them.
          </p>
        }
        why={
          <ul className="grid gap-1 sm:grid-cols-2">
            {['Bending force', 'Minimum bending radius', 'Springback', 'Bend allowance', 'Final flat pattern dimensions'].map((x) => (
              <li key={x} className="flex items-center gap-2">
                <Check size={15} className="text-sky-600" /> Thickness affects <b>{x.toLowerCase()}</b>
              </li>
            ))}
          </ul>
        }
        visual={<ThicknessLab />}
        formula={
          <Formula note="Example: t = 2 mm → the top and bottom surfaces of the sheet are 2 mm apart.">
            <var>t</var> = Material thickness
          </Formula>
        }
        application="Thickness is the first value entered for a sheet-metal part in CAD and on the drawing; the fabricator also uses it to choose press-brake tooling for the bend."
        takeaway="t is the distance between the two parallel faces of the sheet — and it drives bending force, minimum radius, springback, bend allowance and the flat pattern."
      />

      <Topic
        id="sm-2-2"
        num="2.2"
        title="What Happens When Sheet Metal Is Bent?"
        intro="When a flat metal sheet is bent, three different deformation conditions occur across its thickness."
        explain={
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4">
              <div className="text-[13px] font-extrabold uppercase tracking-wider text-blue-700">A · Inside surface — compression</div>
              <ul className="mt-2 space-y-1 text-[14.5px] text-slate-700">
                <li>• Experiences compressive stress.</li>
                <li>• The material is compressed.</li>
                <li>• Its length tends to decrease.</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4">
              <div className="text-[13px] font-extrabold uppercase tracking-wider text-red-600">B · Outside surface — tension</div>
              <ul className="mt-2 space-y-1 text-[14.5px] text-slate-700">
                <li>• Experiences tensile stress.</li>
                <li>• The material is stretched.</li>
                <li>• Its length tends to increase.</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
              <div className="text-[13px] font-extrabold uppercase tracking-wider text-amber-700">C · Neutral axis</div>
              <ul className="mt-2 space-y-1 text-[14.5px] text-slate-700">
                <li>• An imaginary layer inside the material.</li>
                <li>• Its length is approximately unchanged in the idealized bending model.</li>
                <li>• It separates the tensile and compressive regions.</li>
              </ul>
            </div>
          </div>
        }
        why="The neutral axis is very important because it is used to calculate the developed flat length: its length is the same before and after bending."
        visual={<BendingLab />}
        application="Cracks on tight bends appear on the outside surface, where the material is stretched; CAD sheet-metal tools place the neutral axis (through the K-factor) to compute the blank."
        takeaway="Inside = compression (shorter), outside = tension (longer), neutral axis = unchanged length — and that unchanged length gives the flat length."
      />

      <Topic
        id="sm-2-3"
        num="2.3"
        title="Understanding Bending Radius"
        intro="Bending radius is the radius of the curved portion created when a sheet is bent. There are two important radii."
        explain={
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4">
              <div className="font-mono text-[20px] font-black text-blue-700">R</div>
              <div className="text-[15px] font-extrabold text-slate-900">Inside bend radius</div>
              <p className="text-[14.5px] text-slate-600">Measured from the centre of the bend to the inside surface.</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="font-mono text-[20px] font-black text-slate-800">Ro</div>
              <div className="text-[15px] font-extrabold text-slate-900">Outside bend radius</div>
              <p className="text-[14.5px] text-slate-600">Measured from the centre of the bend to the outside surface.</p>
            </div>
          </div>
        }
        why="Both surfaces share the same centre, so the two radii always differ by exactly the thickness."
        visual={<RadiusLab />}
        formula={
          <Formula note="Ro = outside radius, R = inside radius, t = material thickness.">
            <var>R</var>
            <sub>o</sub> = <var>R</var> + <var>t</var>
          </Formula>
        }
        example={<Calc given={['Inside radius R = 3 mm', 'Material thickness t = 2 mm']} steps={['Ro = R + t', 'Ro = 3 + 2']} answer="Ro = 5 mm — the outside radius is 5 mm" />}
        application="The inside radius is specified on the drawing and in the CAD sheet-metal settings; the outside radius follows from it and the thickness."
        takeaway="Inside radius R is measured to the inside surface; outside radius Ro = R + t."
      />

      <Topic
        id="sm-2-4"
        num="2.4"
        title="Understanding Bend Angle"
        intro="Bend angle is the angular rotation of the sheet during the bending operation."
        explain={
          <p>
            Common bending angles are <b>45°</b> (acute bend), <b>90°</b> (right-angle bend) and <b>180°</b> (hem or fold). Drag the slider to bend the
            bracket and watch both angles update together.
          </p>
        }
        why={
          <>
            <b>A very important distinction:</b> the bend angle used in calculations is the <b>amount of angular change through the bend</b>. Some drawings
            instead specify the <b>inside included angle</b>. For example, a 90° bend has a 90° angular change, while a <b>135° inside included angle
            corresponds to a 45° bend</b>.
          </>
        }
        visual={<AngleLab />}
        formula={
          <Formula note="Always convert an included angle on a drawing into the angular change before using it in bend calculations.">
            Bend angle = 180° − Inside included angle
          </Formula>
        }
        application="90° bends form brackets and enclosure flanges; 180° hems fold an edge back on itself on appliance and cabinet panels."
        takeaway="Calculations use the angular change through the bend — a 135° included angle is a 45° bend, not a 135° one."
      />

      <Topic
        id="sm-2-5"
        num="2.5"
        title="Understanding Flange Length"
        intro={
          <>
            A <b>flange</b> is the straight portion of a sheet metal component extending from a bend. An L-shaped bracket has two flange lengths:{' '}
            <b>A1</b> (first flange length) and <b>A2</b> (second flange length).
          </>
        }
        explain={
          <p>
            The overall flat length <b>cannot simply be calculated by adding the two flange lengths</b>, because the bend region must also be considered.
            This is why we need <b>Bend Allowance</b> and <b>Bend Deduction</b>.
          </p>
        }
        why="If the blank is cut to A1 + A2, the finished bracket comes out too long — every bend on the part adds to the error."
        visual={<FlangeLab />}
        application="L-brackets used to mount sensors, motors and panels in machine frames are dimensioned by their flange lengths; the blank is cut to the developed length."
        takeaway="Flat length ≠ A1 + A2. The bend region must be accounted for, using Bend Allowance or Bend Deduction."
      />

      <Topic
        id="sm-2-6"
        num="2.6"
        title="Understanding the Bend Region"
        intro={
          <>
            The <b>bend region</b> is the curved portion connecting two straight flanges. It contains three important dimensions:{' '}
            <b>inside bend radius</b>, <b>outside bend radius</b> and <b>neutral axis radius</b>.
          </>
        }
        explain={
          <ul className="grid gap-1 sm:grid-cols-2">
            <li>
              <b>Rn</b> = neutral axis radius
            </li>
            <li>
              <b>R</b> = inside bend radius
            </li>
            <li>
              <b>K</b> = K-factor
            </li>
            <li>
              <b>t</b> = material thickness
            </li>
          </ul>
        }
        why="The neutral axis is the layer whose length does not change, so its radius Rn is the one used to calculate the bend allowance and the flat pattern."
        visual={<NeutralLab />}
        formula={
          <Formula>
            <var>R</var>
            <sub>n</sub> = <var>R</var> + <var>K</var> × <var>t</var>
          </Formula>
        }
        example={
          <Calc
            given={['Inside radius R = 2 mm', 'Thickness t = 2 mm', 'K-factor K = 0.44']}
            steps={['Rn = 2 + (0.44 × 2)', 'Rn = 2 + 0.88']}
            answer="Rn = 2.88 mm — the neutral axis is 0.88 mm from the inside surface"
          />
        }
        application="In CAD sheet-metal features the bend radius and K-factor are entered once in the gauge or bend table, and every flat pattern is computed from the resulting neutral radius."
        takeaway="The neutral axis sits K × t from the inside surface: Rn = R + K·t."
      />

      <Topic
        id="sm-2-7"
        num="2.7"
        title="What is a Flat Pattern?"
        intro={
          <>
            A <b>flat pattern</b> is the developed, unfolded shape of a sheet metal component before bending. An L-shaped bracket, for example, is
            initially manufactured from a flat sheet; after bending it becomes an L-shaped component.
          </>
        }
        explain={
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="text-[13px] font-extrabold uppercase tracking-wider text-slate-600">Folded state</div>
              <p className="mt-1 text-[14.5px] text-slate-700">The finished, bent component as it is assembled and used.</p>
            </div>
            <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4">
              <div className="text-[13px] font-extrabold uppercase tracking-wider text-blue-700">Unfolded state (flat pattern)</div>
              <p className="mt-1 text-[14.5px] text-slate-700">The same component developed flat — the shape that is actually cut from the sheet.</p>
            </div>
          </div>
        }
        why={
          <ul className="space-y-1">
            {FP_WHY.map((w) => (
              <li key={w} className="flex items-start gap-2">
                <Check size={15} className="mt-1 flex-none text-sky-600" />
                {w}
              </li>
            ))}
          </ul>
        }
        visual={
          <ProcessAnimation
            half={U_BRACKET_HALF}
            stages={FLAT_PATTERN_STAGES}
            state={flatPatternState(countHoles(U_BRACKET_HALF))}
            scale={0.032}
            camera={[2.4, 3.1, 4.4]}
            title="Flat pattern"
            y={0}
          />
        }
        application="The flat pattern is exported (for example as a DXF) to program the laser cutter or punch press, and it is shown on the manufacturing drawing with its bend lines."
        takeaway="The flat pattern is the unfolded component — it fixes the cutting size, the laser program, the material used and the final accuracy."
      />
    </>
  );
}
