import Navbar from '../components/Navigation/Navbar';
import MechanicalViewer from '../components/MechanicalViewer/MechanicalViewer';
import GearMesh from '../components/Gear/GearMesh';
import { useGearStore } from '../store/gearStore';
import {
  calculatePitchDiameter,
  calculateOutsideDiameter,
  calculateDedendum,
  calculateRootDiameter,
  calculateCircularPitch,
  calculateToothThickness,
  calculateGearRatio,
  calculateDrivenSpeed,
} from '../utils/engineering/gearCalculations';

export default function GearLab() {
  const {
    teeth,
    module,
    pressureAngle,
    bore,
    faceWidth,
    setTeeth,
    setModule,
    setPressureAngle,
    setBore,
    setFaceWidth,
  } = useGearStore();

  // Derived engineering metrics
  const pitchDiameter = calculatePitchDiameter(module, teeth);
  const outsideDiameter = calculateOutsideDiameter(pitchDiameter, module);
  const dedendum = calculateDedendum(module);
  const rootDiameter = calculateRootDiameter(pitchDiameter, dedendum);
  const circularPitch = calculateCircularPitch(module);
  const toothThickness = calculateToothThickness(circularPitch);

  const driverTeeth = 20;
  const driverRPM = 1500;
  const gearRatio = calculateGearRatio(driverTeeth, teeth);
  const drivenRPM = calculateDrivenSpeed(driverRPM, driverTeeth, teeth);

  const controlSlider = (
    label: string,
    value: number,
    setter: (v: number) => void,
    min: number,
    max: number,
    step = 1,
    unit = 'mm'
  ) => (
    <div className="space-y-1.5 bg-surface-elevated/50 p-3 rounded-lg border border-border/50">
      <div className="flex justify-between items-center text-xs font-semibold text-text-primary">
        <span>{label}</span>
        <span className="font-mono text-accent bg-accent/10 px-2 py-0.5 rounded border border-accent/20">
          {value} {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => setter(Number(e.target.value))}
        className="w-full accent-accent bg-surface cursor-pointer"
      />
    </div>
  );

  return (
    <div className="flex flex-col min-h-screen lg:h-screen bg-slate-50 text-slate-900 lg:overflow-hidden">
      <Navbar />

      {/* Main Content Layout */}
      <div className="flex flex-col lg:flex-row flex-1 lg:overflow-hidden">
        {/* Left Sidebar - Controls & Metrics */}
        <aside className="w-full lg:w-96 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 p-4 sm:p-5 lg:overflow-y-auto flex flex-col gap-6 shrink-0">
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
              Geometric Parameters
            </h2>
            <div className="space-y-3">
              {controlSlider('Teeth Count (Z)', teeth, setTeeth, 10, 120, 1, '')}
              {controlSlider('Module (m)', module, setModule, 0.5, 10, 0.1, 'mm')}
              {controlSlider('Pressure Angle (α)', pressureAngle, setPressureAngle, 10, 30, 1, '°')}
              {controlSlider('Central Bore (d_b)', bore, setBore, 5, 30, 1, 'mm')}
              {controlSlider('Face Width (b)', faceWidth, setFaceWidth, 5, 50, 1, 'mm')}
            </div>
          </div>

          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600"></span>
              Computed Metrics
            </h2>
            <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 space-y-2 text-xs font-mono">
              <div className="flex justify-between py-1 border-b border-slate-200/70">
                <span className="text-slate-600">Pitch Diameter (d)</span>
                <span className="text-slate-900 font-bold">{pitchDiameter.toFixed(2)} mm</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/70">
                <span className="text-slate-600">Outside Diameter (d_a)</span>
                <span className="text-slate-900 font-bold">{outsideDiameter.toFixed(2)} mm</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/70">
                <span className="text-slate-600">Root Diameter (d_f)</span>
                <span className="text-slate-900 font-bold">{rootDiameter.toFixed(2)} mm</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/70">
                <span className="text-slate-600">Circular Pitch (p)</span>
                <span className="text-slate-900 font-bold">{circularPitch.toFixed(3)} mm</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/70">
                <span className="text-slate-600">Tooth Thickness (s)</span>
                <span className="text-slate-900 font-bold">{toothThickness.toFixed(3)} mm</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/70">
                <span className="text-slate-600">Gear Ratio (20T driver)</span>
                <span className="text-blue-600 font-bold">{gearRatio.toFixed(3)} : 1</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-600">Driven Speed (1500 RPM)</span>
                <span className="text-blue-600 font-bold">{drivenRPM.toFixed(1)} RPM</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Right 3D Viewport */}
        <main className="flex-1 p-4 bg-slate-100 min-h-[480px] lg:min-h-0 overflow-hidden relative">
          <MechanicalViewer>
            <GearMesh />
          </MechanicalViewer>
        </main>
      </div>
    </div>
  );
}
