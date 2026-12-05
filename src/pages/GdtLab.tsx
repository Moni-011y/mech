import { useState, useMemo } from 'react';
import Navbar from '../components/Navigation/Navbar';
import MechanicalViewer from '../components/MechanicalViewer/MechanicalViewer';
import Gdt3dSymbolCanvas from '../components/Gdt/Gdt3dSymbolCanvas';
import GdtSymbolSvg from '../components/Gdt/GdtSymbolSvg';
import CadFeatureControlFrame from '../components/Gdt/CadFeatureControlFrame';

export default function GdtLab() {
  const [characteristic, setCharacteristic] = useState('Position');
  const [toleranceVal, setToleranceVal] = useState(0.05);
  const [modifier, setModifier] = useState('MMC');
  const [datumA, setDatumA] = useState('A');
  const [datumB, setDatumB] = useState('B');
  const [datumC, setDatumC] = useState('C');
  const [featureSize, setFeatureSize] = useState(10.02);
  const [mmcSize] = useState(10.00);
  const [lmcSize] = useState(10.15);

  // Calculate Bonus Tolerance & Virtual Condition
  const bonusTolerance = useMemo(() => {
    if (modifier === 'MMC') {
      return Math.max(0, featureSize - mmcSize);
    } else if (modifier === 'LMC') {
      return Math.max(0, lmcSize - featureSize);
    }
    return 0;
  }, [modifier, featureSize, mmcSize, lmcSize]);

  const totalAllowedTolerance = toleranceVal + bonusTolerance;
  const virtualCondition = mmcSize - toleranceVal;

  const symbols: Record<string, string> = {
    Position: '⌖',
    Flatness: '⏛',
    Perpendicularity: '⟂',
    Parallelism: '⫽',
    Cylindricity: '⌭',
    Concentricity: '◎',
  };

  const datumsList = ['A', 'B', 'C', 'D', 'E', 'F'];

  return (
    <div className="flex flex-col min-h-screen lg:h-screen bg-slate-50 text-slate-900 lg:overflow-hidden">
      <Navbar />

      {/* Main Layout */}
      <div className="flex flex-col lg:flex-row flex-1 lg:overflow-hidden">
        {/* Sidebar Controls */}
        <aside className="w-full lg:w-96 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 p-4 sm:p-5 lg:overflow-y-auto flex flex-col gap-6 shrink-0">
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
              Geometric Control Select
            </h2>
            <div className="grid grid-cols-2 gap-2 mb-4">
              {Object.keys(symbols).map((key) => (
                <button
                  key={key}
                  onClick={() => setCharacteristic(key)}
                  className={`p-2.5 rounded-lg border text-xs font-semibold flex items-center gap-2.5 transition ${
                    characteristic === key
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-blue-300 hover:bg-blue-50/50'
                  }`}
                >
                  <GdtSymbolSvg
                    name={key.toLowerCase()}
                    size={18}
                    color={characteristic === key ? '#ffffff' : '#2563eb'}
                    strokeWidth={2.4}
                  />
                  <span>{key}</span>
                </button>
              ))}
            </div>

            {/* 3D Animated Symbol Preview */}
            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-600 uppercase mb-2 flex items-center justify-between">
                <span>3D Animated Symbol</span>
                <span className="text-[10px] text-blue-600 font-mono font-bold">3D WebGL</span>
              </label>
              <Gdt3dSymbolCanvas
                symbolId={characteristic.toLowerCase()}
                materialPreset="titanium"
                autoRotate={true}
                showToleranceZone={true}
                className="w-full h-44 rounded-xl border border-slate-200"
              />
            </div>

            {/* Feature Control Frame (FCF) Preview */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 my-4">
              <label className="block text-xs font-semibold text-slate-600 uppercase mb-2">
                Live Feature Control Frame (FCF)
              </label>
              <div className="pt-1 flex justify-start">
                <CadFeatureControlFrame
                  symbolName={characteristic.toLowerCase()}
                  tolerance={`⌀${toleranceVal.toFixed(2)}`}
                  modifier={modifier}
                  primaryDatum={datumA}
                  secondaryDatum={datumB}
                  tertiaryDatum={datumC}
                  size="md"
                />
              </div>
            </div>

            {/* Datum Reference Frame Selectors */}
            <div className="grid grid-cols-3 gap-2 my-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Primary Datum</label>
                <select
                  value={datumA}
                  onChange={(e) => setDatumA(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-900 focus:border-blue-500 outline-none"
                >
                  {datumsList.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Secondary Datum</label>
                <select
                  value={datumB}
                  onChange={(e) => setDatumB(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-900 focus:border-blue-500 outline-none"
                >
                  {datumsList.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Tertiary Datum</label>
                <select
                  value={datumC}
                  onChange={(e) => setDatumC(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-900 focus:border-blue-500 outline-none"
                >
                  {datumsList.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Parameters */}
            <div className="space-y-3 mt-4">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
                <div className="flex justify-between text-xs font-semibold text-slate-800">
                  <span>Specified Geometric Tolerance</span>
                  <span className="text-blue-600 font-mono">⌀{toleranceVal.toFixed(2)} mm</span>
                </div>
                <input
                  type="range"
                  min={0.01}
                  max={0.5}
                  step={0.01}
                  value={toleranceVal}
                  onChange={(e) => setToleranceVal(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <label className="block text-xs font-semibold text-slate-800 mb-1.5">Material Condition Modifier</label>
                <div className="grid grid-cols-3 gap-2">
                  {['MMC', 'LMC', 'RFS'].map((m) => (
                    <button
                      key={m}
                      onClick={() => setModifier(m)}
                      className={`py-1.5 rounded-lg text-xs font-bold border transition ${
                        modifier === m
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:border-blue-300'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
                <div className="flex justify-between text-xs font-semibold text-slate-800">
                  <span>Produced Feature Size</span>
                  <span className="text-blue-600 font-mono">{featureSize.toFixed(2)} mm</span>
                </div>
                <input
                  type="range"
                  min={mmcSize}
                  max={lmcSize}
                  step={0.01}
                  value={featureSize}
                  onChange={(e) => setFeatureSize(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>
            </div>
          </div>

          {/* Tolerance Calculations */}
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600"></span>
              Tolerance Boundary Analysis
            </h2>
            <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 space-y-2 text-xs font-mono">
              <div className="flex justify-between py-1 border-b border-slate-200/70">
                <span className="text-slate-600">MMC Size Limit (Hole)</span>
                <span className="text-slate-900 font-bold">{mmcSize.toFixed(2)} mm</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/70">
                <span className="text-slate-600">LMC Size Limit (Hole)</span>
                <span className="text-slate-900 font-bold">{lmcSize.toFixed(2)} mm</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/70">
                <span className="text-slate-600">Bonus Tolerance ({modifier})</span>
                <span className="text-blue-600 font-bold">+{bonusTolerance.toFixed(3)} mm</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/70">
                <span className="text-slate-600">Total Permissible Tolerance</span>
                <span className="text-indigo-600 font-bold">⌀{totalAllowedTolerance.toFixed(3)} mm</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-600">Virtual Condition (VC)</span>
                <span className="text-slate-900 font-bold">{virtualCondition.toFixed(2)} mm</span>
              </div>
            </div>
          </div>
        </aside>

        {/* 3D Tolerance Zone Preview */}
        <main className="flex-1 p-4 bg-slate-100 min-h-[480px] lg:min-h-0 overflow-hidden relative">
          <MechanicalViewer>
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[20, 10, 20]} />
              <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
            </mesh>
            {/* Cylinder Hole Representing Feature */}
            <mesh position={[0, 0, 0]}>
              <cylinderGeometry args={[featureSize / 2, featureSize / 2, 10.2, 32]} />
              <meshStandardMaterial color="#2563EB" transparent opacity={0.65} />
            </mesh>
            {/* Cylindrical Tolerance Zone Wireframe */}
            <mesh position={[0, 0, 0]}>
              <cylinderGeometry args={[totalAllowedTolerance / 2 + 1, totalAllowedTolerance / 2 + 1, 10.4, 32]} />
              <meshStandardMaterial color="#60A5FA" wireframe />
            </mesh>
          </MechanicalViewer>
        </main>
      </div>
    </div>
  );
}
