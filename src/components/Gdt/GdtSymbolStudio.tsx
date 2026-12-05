import { useState } from 'react';
import Gdt3dSymbolCanvas from './Gdt3dSymbolCanvas';
import type { MaterialPreset } from './Gdt3dSymbolCanvas';
import Gdt3dFcf from './Gdt3dFcf';
import GdtSymbolSvg from './GdtSymbolSvg';

export interface GdtSymbolItem {
  id: string;
  cat: 'FORM' | 'PROFILE' | 'ORIENTATION' | 'LOCATION' | 'RUNOUT';
  catColor: string;
  sym: string;
  name: string;
  desc: string;
  zone: string;
  datum: boolean;
  example: string;
  note: string;
}

export const GDT_SYMBOLS: GdtSymbolItem[] = [
  {
    id: 'flatness',
    cat: 'FORM',
    catColor: '#14b8a6',
    sym: '⏥',
    name: 'FLATNESS',
    desc: 'Controls surface planarity. The entire surface must lie between two parallel planes separated by the tolerance value.',
    zone: 'Two parallel planes',
    datum: false,
    example: 'Engine block sealing surface: ⏥ 0.02 mm — prevents oil and coolant leakage.',
    note: 'Form control — no datum reference permitted.',
  },
  {
    id: 'circularity',
    cat: 'FORM',
    catColor: '#14b8a6',
    sym: '○',
    name: 'CIRCULARITY',
    desc: 'At any cross-section perpendicular to axis, actual circle must lie between two concentric circles.',
    zone: 'Two concentric circles (annular zone)',
    datum: false,
    example: 'Hydraulic piston rod cross-section circularity 0.01 mm.',
    note: 'Evaluates single cross-sections individually.',
  },
  {
    id: 'cylindricity',
    cat: 'FORM',
    catColor: '#14b8a6',
    sym: '⌭',
    name: 'CYLINDRICITY',
    desc: 'Comprehensive 3D control of cylindrical surface — combines circularity, straightness, and taper simultaneously.',
    zone: 'Two coaxial cylinders',
    datum: false,
    example: 'Precision bearing journal: ⌭ 0.015 mm.',
    note: 'Most stringent form control for cylinders.',
  },
  {
    id: 'straightness',
    cat: 'FORM',
    catColor: '#14b8a6',
    sym: '⏤',
    name: 'STRAIGHTNESS',
    desc: 'Controls straightness of surface line elements or feature axis within a cylindrical or planar tolerance zone.',
    zone: 'Cylinder zone (axis) / 2 Parallel lines',
    datum: false,
    example: 'Guide pin axis straightness ⏤ Ø0.05 mm.',
    note: 'Applies to derived median line or surface elements.',
  },
  {
    id: 'profile-line',
    cat: 'PROFILE',
    catColor: '#6366f1',
    sym: '⌒',
    name: 'PROFILE OF A LINE',
    desc: 'Controls 2D cross-sectional contour of a feature relative to true profile.',
    zone: 'Two offset curves',
    datum: false,
    example: 'Aerofoil section profile line ⌒ 0.1 mm.',
    note: 'Evaluates individual 2D line slices.',
  },
  {
    id: 'profile-surface',
    cat: 'PROFILE',
    catColor: '#6366f1',
    sym: '⌓',
    name: 'PROFILE OF A SURFACE',
    desc: 'Controls complete 3D shape of complex surfaces. Highly versatile geometric control.',
    zone: 'Two 3D offset surface envelopes',
    datum: true,
    example: 'Automotive body panel: ⌓ 0.5 A|B|C.',
    note: 'Can control form, orientation, location, and size simultaneously.',
  },
  {
    id: 'perpendicularity',
    cat: 'ORIENTATION',
    catColor: '#f59e0b',
    sym: '⊾',
    name: 'PERPENDICULARITY',
    desc: 'Controls surface or feature axis required to be at 90° exact angle to datum reference plane/axis.',
    zone: 'Two parallel planes / Cylindrical zone at 90°',
    datum: true,
    example: 'Cylinder head mounting face ⊾ 0.03 A.',
    note: 'Requires primary datum reference.',
  },
  {
    id: 'parallelism',
    cat: 'ORIENTATION',
    catColor: '#f59e0b',
    sym: '∥',
    name: 'PARALLELISM',
    desc: 'Controls surface or axis parallel to datum reference plane/axis.',
    zone: 'Two parallel planes / Cylindrical zone',
    datum: true,
    example: 'Gearbox top plate ∥ 0.02 A.',
    note: 'Requires datum reference.',
  },
  {
    id: 'angularity',
    cat: 'ORIENTATION',
    catColor: '#f59e0b',
    sym: '∠',
    name: 'ANGULARITY',
    desc: 'Controls surface or axis at specified basic angle relative to datum plane.',
    zone: 'Two parallel planes inclined at basic angle',
    datum: true,
    example: 'Bevel gear mounting angle ∠ 0.04 A at 45° basic.',
    note: 'Requires basic angle dimension on drawing.',
  },
  {
    id: 'position',
    cat: 'LOCATION',
    catColor: '#ec4899',
    sym: '⊕',
    name: 'POSITION',
    desc: 'Controls location of feature center, axis, or center plane relative to true position and datums. Most common GD&T control.',
    zone: 'Cylindrical zone (Ø)',
    datum: true,
    example: 'Flange bolt hole circle: ⊕ Ø0.05 A|B|C MMC.',
    note: 'Supports MMC / LMC material condition modifiers for bonus tolerance.',
  },
  {
    id: 'concentricity',
    cat: 'LOCATION',
    catColor: '#ec4899',
    sym: '◎',
    name: 'CONCENTRICITY',
    desc: 'Controls median points of diametrically opposed elements relative to datum axis.',
    zone: 'Cylindrical zone coaxial with datum axis',
    datum: true,
    example: 'High-speed motor rotor journal ◎ 0.01 A.',
    note: 'Difficult to measure; often substituted with Position or Runout.',
  },
  {
    id: 'symmetry',
    cat: 'LOCATION',
    catColor: '#ec4899',
    sym: '⌯',
    name: 'SYMMETRY',
    desc: 'Controls median points of feature opposite sides relative to datum center plane.',
    zone: 'Two parallel planes symmetric about datum plane',
    datum: true,
    example: 'Keyway slot symmetry ⌯ 0.03 A.',
    note: 'Evaluates median points of opposing elements.',
  },
  {
    id: 'circular-runout',
    cat: 'RUNOUT',
    catColor: '#f97316',
    sym: '↗',
    name: 'CIRCULAR RUNOUT',
    desc: 'Controls circular variation during 360° rotation at any single circular cross-section.',
    zone: 'Annular zone at each cross-section',
    datum: true,
    example: 'Shaft coupling shoulder ↗ 0.02 A.',
    note: 'Measured section-by-section with dial indicator.',
  },
  {
    id: 'total-runout',
    cat: 'RUNOUT',
    catColor: '#f97316',
    sym: '⇗',
    name: 'TOTAL RUNOUT',
    desc: 'Simultaneously controls entire surface during full 360° rotation while traversing indicator along feature.',
    zone: 'Cylindrical zone over entire surface length',
    datum: true,
    example: 'Turbine shaft main journal ⇗ 0.01 A-B.',
    note: 'Combines circularity, straightness, coaxiality, and taper.',
  },
];

export default function GdtSymbolStudio() {
  const [selectedSymbolId, setSelectedSymbolId] = useState<string>('flatness');
  const [catFilter, setCatFilter] = useState<string>('ALL');
  const [material, setMaterial] = useState<MaterialPreset>('titanium');
  const [showZone, setShowZone] = useState<boolean>(true);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [toleranceVal, setToleranceVal] = useState<number>(0.05);

  const selectedSymbol = GDT_SYMBOLS.find((s) => s.id === selectedSymbolId) || GDT_SYMBOLS[0];

  const filteredSymbols = GDT_SYMBOLS.filter((s) => (catFilter === 'ALL' ? true : s.cat === catFilter));

  const materialsList: { id: MaterialPreset; label: string; bg: string }[] = [
    { id: 'titanium', label: 'Titanium Blue', bg: 'from-sky-500 to-blue-700' },
    { id: 'gold', label: 'Anodized Gold', bg: 'from-amber-400 to-amber-600' },
    { id: 'chrome', label: 'Cyber Chrome', bg: 'from-slate-200 to-slate-400' },
    { id: 'neon', label: 'Neon Glass', bg: 'from-cyan-400 to-emerald-400' },
    { id: 'cobalt', label: 'Deep Cobalt', bg: 'from-blue-600 to-indigo-800' },
  ];

  return (
    <div className="flex flex-col gap-8 w-full">
      {/* Top Header Banner */}
      <div className="relative bg-white border border-slate-200 rounded-xl p-6 md:p-8 shadow-sm overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-50 border border-cyan-200 text-cyan-700 text-xs font-semibold uppercase tracking-wider mb-3">
              <span className="w-2 h-2 rounded-full bg-cyan-600 animate-ping" />
              ASME Y14.5 / ISO 1101 3D Visualizer
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight">
              Interactive 3D GD&T Symbol Studio
            </h1>
            <p className="text-slate-600 text-sm md:text-base mt-2 max-w-2xl">
              Explore geometric characteristics with real-time 3D rendered extruded symbols, live tolerance zone envelopes, lighting reflections, and 3D Feature Control Frame specification builders.
            </p>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {['ALL', 'FORM', 'PROFILE', 'ORIENTATION', 'LOCATION', 'RUNOUT'].map((cat) => (
              <button
                key={cat}
                onClick={() => setCatFilter(cat)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                  catFilter === cat
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Studio 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: 3D Canvas Viewport & Studio Controls (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-cyan-50 border border-cyan-200 flex items-center justify-center">
                <GdtSymbolSvg name={selectedSymbol.id} size={24} color="#0891b2" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-900 tracking-wide">{selectedSymbol.name}</h3>
                  <span
                    className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded"
                    style={{ backgroundColor: `${selectedSymbol.catColor}18`, color: selectedSymbol.catColor }}
                  >
                    {selectedSymbol.cat}
                  </span>
                </div>
                {(selectedSymbol.id === 'flatness' || selectedSymbol.id === 'circularity' || selectedSymbol.id === 'cylindricity' || selectedSymbol.id === 'total-runout') && (
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-teal-600 animate-pulse" />
                    <span className="text-[11px] font-semibold text-teal-700">
                      Photorealistic Industrial Video Active
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Toggles */}
            <div className="flex items-center gap-3">
              {selectedSymbol.id !== 'flatness' && selectedSymbol.id !== 'circularity' && selectedSymbol.id !== 'cylindricity' && selectedSymbol.id !== 'total-runout' ? (
                <>
                  <button
                    onClick={() => setShowZone(!showZone)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                      showZone
                        ? 'bg-teal-50 border-teal-300 text-teal-700'
                        : 'bg-slate-100 border-slate-200 text-slate-600'
                    }`}
                  >
                    {showZone ? 'Zone: ON' : 'Zone: OFF'}
                  </button>
                  <button
                    onClick={() => setAutoRotate(!autoRotate)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                      autoRotate
                        ? 'bg-cyan-50 border-cyan-300 text-cyan-700'
                        : 'bg-slate-100 border-slate-200 text-slate-600'
                    }`}
                  >
                    {autoRotate ? 'Rotate: ON' : 'Rotate: OFF'}
                  </button>
                </>
              ) : (
                <span className="text-xs font-mono text-teal-700 bg-teal-50 border border-teal-200 px-3 py-1.5 rounded-lg flex items-center gap-2 font-semibold">
                  <span className="w-2 h-2 rounded-full bg-teal-600 animate-ping" />
                  HD 1080P Video
                </span>
              )}
            </div>
          </div>

          {/* 3D Symbol Viewport */}
          <Gdt3dSymbolCanvas
            symbolId={selectedSymbol.id}
            materialPreset={material}
            showToleranceZone={showZone}
            autoRotate={autoRotate}
            className="w-full h-80 md:h-96 rounded-xl border border-slate-200 shadow-sm"
          />

          {/* 3D Material Picker Bar */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
            {selectedSymbol.id === 'flatness' ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 w-full text-xs">
                <div className="flex items-center gap-2 text-slate-700">
                  <span className="text-teal-700 font-bold">🎬 Industrial Simulation:</span>
                  <span>Photorealistic machining & surface plate flatness verification with dial indicator</span>
                </div>
                <span className="text-[11px] font-mono text-teal-700 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded self-start sm:self-auto font-semibold">
                  Tolerance: ⏥ 0.02 mm
                </span>
              </div>
            ) : selectedSymbol.id === 'circularity' ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 w-full text-xs">
                <div className="flex items-center gap-2 text-slate-700">
                  <span className="text-teal-700 font-bold">🎬 Industrial Simulation:</span>
                  <span>Photorealistic precision shaft circularity verification with rotational dial indicator</span>
                </div>
                <span className="text-[11px] font-mono text-teal-700 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded self-start sm:self-auto font-semibold">
                  Tolerance: ○ 0.01 mm
                </span>
              </div>
            ) : selectedSymbol.id === 'total-runout' ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 w-full text-xs">
                <div className="flex items-center gap-2 text-slate-700">
                  <span className="text-orange-700 font-bold">🎬 Industrial Simulation:</span>
                  <span>Full-length rotating shaft total runout verification with traversing dial indicator</span>
                </div>
                <span className="text-[11px] font-mono text-orange-700 bg-orange-50 border border-orange-200 px-2.5 py-0.5 rounded self-start sm:self-auto font-semibold">
                  Tolerance: ⇗ 0.05 A
                </span>
              </div>
            ) : (
              <>
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                  3D Surface Finish Material:
                </span>
                <div className="flex flex-wrap gap-2">
                  {materialsList.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setMaterial(m.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 border transition ${
                        material === m.id
                          ? 'border-cyan-500 bg-cyan-50 text-cyan-900 shadow-xs'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span className={`w-3 h-3 rounded-full bg-gradient-to-tr ${m.bg}`} />
                      {m.label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Column: Specification & 3D FCF Inspector (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Live 3D Feature Control Frame Component */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-cyan-700 uppercase tracking-wider">
                Live 3D Feature Control Frame
              </h4>
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span>Tol:</span>
                <input
                  type="range"
                  min="0.01"
                  max="0.25"
                  step="0.01"
                  value={toleranceVal}
                  onChange={(e) => setToleranceVal(parseFloat(e.target.value))}
                  className="w-20 accent-blue-600"
                />
                <span className="font-mono text-cyan-700 font-bold">{toleranceVal.toFixed(2)} mm</span>
              </div>
            </div>

            <Gdt3dFcf
              characteristicSymbol={selectedSymbol.sym}
              toleranceValue={toleranceVal}
              modifier="MMC"
              datumA="A"
              datumB="B"
              datumC="C"
              className="w-full h-40"
            />
          </div>

          {/* ASME Y14.5 Specification Details */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs flex flex-col gap-4">
            <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-3 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: selectedSymbol.catColor }} />
              Engineering Standard Details
            </h4>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-500 font-bold uppercase block mb-1">Description</span>
                <p className="text-slate-700 leading-relaxed font-medium">{selectedSymbol.desc}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-500 font-bold uppercase block text-[10px]">Tolerance Zone</span>
                  <span className="text-cyan-700 font-semibold">{selectedSymbol.zone}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-500 font-bold uppercase block text-[10px]">Datum Required</span>
                  <span className={selectedSymbol.datum ? 'text-amber-700 font-bold' : 'text-teal-700 font-bold'}>
                    {selectedSymbol.datum ? 'YES (Primary/Secondary)' : 'NO (Form Control)'}
                  </span>
                </div>
              </div>

              <div className="pt-2">
                <span className="text-slate-500 font-bold uppercase block mb-1">Industrial Application Example</span>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-slate-700 font-mono text-[11px]">
                  {selectedSymbol.example}
                </div>
              </div>

              <div className="pt-1">
                <span className="text-amber-700 text-[11px] font-medium flex items-center gap-1.5">
                  <span>💡</span> {selectedSymbol.note}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3D Symbols Interactive Grid */}
      <div className="flex flex-col gap-4 mt-4">
        <h3 className="text-xl font-bold text-slate-900 flex items-center gap-3">
          <span className="w-3 h-3 rounded-full bg-cyan-600" />
          All 14 GD&T Characteristics (Select to View in 3D)
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
          {filteredSymbols.map((item) => {
            const isSelected = item.id === selectedSymbolId;
            return (
              <button
                key={item.id}
                onClick={() => setSelectedSymbolId(item.id)}
                className={`p-4 rounded-xl border text-left flex flex-col justify-between gap-3 transition-all duration-200 group ${
                  isSelected
                    ? 'bg-cyan-50 border-cyan-500 shadow-sm'
                    : 'bg-white border-slate-200 hover:border-cyan-400 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className={`w-9 h-9 rounded-lg border flex items-center justify-center transition ${
                    isSelected ? 'bg-white border-cyan-300' : 'bg-slate-50 border-slate-200 group-hover:border-cyan-300'
                  }`}>
                    <GdtSymbolSvg
                      name={item.id}
                      size={22}
                      color={isSelected ? '#0891b2' : '#475569'}
                      strokeWidth={2.4}
                    />
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span
                      className="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase"
                      style={{ backgroundColor: `${item.catColor}18`, color: item.catColor }}
                    >
                      {item.cat}
                    </span>
                    {(item.id === 'flatness' || item.id === 'circularity' || item.id === 'cylindricity') && (
                      <span className="text-[8px] font-mono font-bold px-1.5 py-0.5 rounded uppercase bg-teal-50 text-teal-700 border border-teal-200">
                        🎥 VIDEO
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-slate-900 group-hover:text-cyan-700">{item.name}</h4>
                  <p className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">{item.zone}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
