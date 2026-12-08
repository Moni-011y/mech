import { useMemo, useRef, useState, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import {
  Calculator as CalculatorIcon,
  Lightbulb,
  ShieldCheck,
  Target,
  Gauge,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';

interface ToleranceValues {
  nominal: number;
  upperDev: number;
  lowerDev: number;
}

type ToleranceStatus = 'over' | 'under' | 'warn' | 'ok' | null;

const DEFAULTS: ToleranceValues = { nominal: 50, upperDev: 0.05, lowerDev: 0.05 };

// the "near limit" band mirrors the yellow zone drawn in ToleranceZoneDiagram (30% of the
// total tolerance band, inset from each edge), so both views agree on where yellow starts
function getStatus(values: ToleranceValues, actual: number | null): ToleranceStatus {
  if (actual === null) return null;
  const max = values.nominal + values.upperDev;
  const min = values.nominal - values.lowerDev;
  if (actual > max) return 'over';
  if (actual < min) return 'under';
  const total = Math.max(max - min, 0.0001);
  const yellowBand = total * 0.3;
  if (actual > max - yellowBand || actual < min + yellowBand) return 'warn';
  return 'ok';
}

const STATUS_COLOR: Record<Exclude<ToleranceStatus, null>, string> = {
  over: '#F04444',
  under: '#F04444',
  warn: '#FFC928',
  ok: '#16C66A',
};

// ═════════════════════════════════════════════════════════════════
// 3D MODEL — precision-machined flange with a raised hollow boss
// ═════════════════════════════════════════════════════════════════

function HollowBoss({
  outerRadius,
  innerRadius,
  height,
  color,
}: {
  outerRadius: number;
  innerRadius: number;
  height: number;
  color: string;
}) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, outerRadius, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, innerRadius, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    // bevelEnabled stays off: beveling the inner hole contour (along with the outer one)
    // creates a sloped lip around the bore that reads as a dark, gap-like ring under lighting
    return new THREE.ExtrudeGeometry(shape, {
      depth: height,
      bevelEnabled: false,
      curveSegments: 64,
    });
  }, [outerRadius, innerRadius, height]);

  return (
    <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
      <meshStandardMaterial color={color} metalness={0.85} roughness={0.3} />
    </mesh>
  );
}

function FlangeAssembly({ ringColor }: { ringColor: string }) {
  const groupRef = useRef<THREE.Group>(null!);
  const glowRef = useRef<THREE.Mesh>(null!);

  const outerRadius = 1.35;
  const innerRadius = 0.78;
  const bossHeight = 0.9;
  const flangeRadius = 1.9;
  const flangeHeight = 0.32;

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(t * 0.18) * 0.35 + 0.15;
    }
    if (glowRef.current) {
      const mat = glowRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.45 + Math.sin(t * 2.2) * 0.3;
    }
  });

  const boltHoles = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        const r = flangeRadius * 0.82;
        return [Math.cos(a) * r, Math.sin(a) * r] as const;
      }),
    [flangeRadius],
  );

  return (
    <group ref={groupRef} position={[0, -0.55, 0]}>
      {/* base mounting flange */}
      <mesh position={[0, flangeHeight / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[flangeRadius, flangeRadius, flangeHeight, 72]} />
        <meshStandardMaterial color="#b8c2d1" metalness={0.9} roughness={0.32} />
      </mesh>

      {boltHoles.map(([x, z], i) => (
        <mesh key={i} position={[x, flangeHeight / 2 + 0.01, z]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.08, 20]} />
          <meshStandardMaterial color="#5b6778" metalness={0.8} roughness={0.4} />
        </mesh>
      ))}

      {/* solid collar straddling the flange/shoulder seam — same texture as the shoulder above it, closing the step between the flange's and shoulder's radii */}
      <mesh position={[0, flangeHeight, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[flangeRadius * 0.86, flangeRadius * 0.86, 0.1, 72]} />
        <meshStandardMaterial color="#c7d0dc" metalness={0.88} roughness={0.3} />
      </mesh>

      {/* transition shoulder — top radius matches the boss exactly so the two meet flush, with no gap or step */}
      <mesh position={[0, flangeHeight + 0.22, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[outerRadius, flangeRadius * 0.86, 0.44, 72]} />
        <meshStandardMaterial color="#c7d0dc" metalness={0.88} roughness={0.3} />
      </mesh>

      {/* solid collar straddling the shoulder/boss seam — hides any shading seam from the boss's bevel */}
      <mesh position={[0, flangeHeight + 0.44, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[outerRadius, outerRadius, 0.14, 72]} />
        <meshStandardMaterial color="#d2d9e3" metalness={0.87} roughness={0.3} />
      </mesh>

      {/* raised hollow boss (the measured cylindrical bore) */}
      <group position={[0, flangeHeight + 0.44 + bossHeight / 2, 0]}>
        <HollowBoss outerRadius={outerRadius} innerRadius={innerRadius} height={bossHeight} color="#d6dde6" />
        <mesh>
          <cylinderGeometry args={[innerRadius, innerRadius, bossHeight - 0.02, 64, 1, true]} />
          <meshStandardMaterial color="#1e293b" metalness={0.2} roughness={0.85} side={THREE.BackSide} />
        </mesh>
        {/* small filler collar right at the bore's top rim — closes off any seam between the bore wall and the boss top */}
        <mesh position={[0, bossHeight / 2 - 0.015, 0]} castShadow>
          <cylinderGeometry args={[innerRadius + 0.02, innerRadius, 0.03, 64, 1, true]} />
          <meshStandardMaterial color="#d6dde6" metalness={0.85} roughness={0.3} side={THREE.DoubleSide} />
        </mesh>
        {/* cyan glow ring marking the inspected diameter */}
        <mesh ref={glowRef} position={[0, bossHeight / 2 + 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[innerRadius + 0.02, outerRadius + 0.06, 72]} />
          <meshBasicMaterial color={ringColor} transparent opacity={0.6} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

const STATUS_LABEL: Record<Exclude<ToleranceStatus, null>, string> = {
  over: 'OVER THE LIMIT',
  under: 'BELOW THE LIMIT',
  warn: 'NEAR LIMIT',
  ok: 'WITHIN LIMIT',
};

function DimensionalToleranceModel({
  nominal,
  upperDev,
  lowerDev,
  actual,
  status,
}: ToleranceValues & { actual: number | null; status: ToleranceStatus }) {
  const maxVal = nominal + upperDev;
  const minVal = nominal - lowerDev;
  const ringColor = status ? STATUS_COLOR[status] : '#22c8f5';

  return (
    <div className="relative bg-gradient-to-br from-sky-50 via-white to-blue-100 border border-blue-100 rounded-2xl overflow-hidden shadow-lg">
      <div className="absolute top-3 left-3 z-10 flex flex-col items-start gap-1.5">
        <span className="px-2.5 py-1 rounded-lg bg-white/90 border border-blue-200 backdrop-blur shadow-sm text-[10px] font-mono font-bold text-blue-700 uppercase tracking-wider">
          Live 3D · Dimensional Inspection
        </span>
        {status && (
          <span
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border shadow-sm text-[10px] font-mono font-bold uppercase tracking-wider"
            style={{
              color: STATUS_COLOR[status],
              borderColor: STATUS_COLOR[status],
              background: `${STATUS_COLOR[status]}1A`,
            }}
          >
            {status === 'ok' ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}
            {STATUS_LABEL[status]}
          </span>
        )}
      </div>

      <div className="absolute top-3 right-3 z-10 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs sm:text-sm font-bold font-mono shadow-md">
        {nominal.toFixed(2)} ± {Math.max(upperDev, lowerDev).toFixed(2)} mm
      </div>

      <div className="w-full aspect-video max-h-[26rem]">
        <Canvas camera={{ position: [2.4, 1.6, 5.4], fov: 36 }} shadows dpr={[1, 2]}>
          <color attach="background" args={['#eef4ff']} />
          <fog attach="fog" args={['#eef4ff', 9, 20]} />
          <ambientLight intensity={0.75} />
          <directionalLight position={[4, 6, 5]} intensity={1.3} castShadow shadow-mapSize={[1024, 1024]} />
          <directionalLight position={[-5, 3, -3]} intensity={0.45} color="#dbeafe" />
          <Suspense fallback={null}>
            <Environment preset="studio" />
            <FlangeAssembly ringColor={ringColor} />
            <ContactShadows position={[0, -1.35, 0]} opacity={0.35} blur={2.2} far={3} scale={9} />
          </Suspense>
          <OrbitControls
            enablePan={false}
            enableZoom={false}
            minPolarAngle={Math.PI / 3.2}
            maxPolarAngle={Math.PI / 1.95}
          />
        </Canvas>
      </div>

      <div className="absolute right-3 top-1/2 -translate-y-1/2 flex flex-col gap-3 z-10">
        <div className="flex items-center gap-2 justify-end">
          <span className="h-px w-6 border-t border-dashed border-blue-400/70" />
          <span className="px-2.5 py-1 rounded-md bg-blue-600 text-white text-[11px] font-bold font-mono shadow whitespace-nowrap">
            Max : {maxVal.toFixed(2)} mm
          </span>
        </div>
        <div className="flex items-center gap-2 justify-end">
          <span className="h-px w-6 border-t border-dashed border-blue-400/70" />
          <span className="px-2.5 py-1 rounded-md bg-slate-900 text-white text-[11px] font-bold font-mono shadow whitespace-nowrap">
            Nominal : {nominal.toFixed(2)} mm
          </span>
        </div>
        <div className="flex items-center gap-2 justify-end">
          <span className="h-px w-6 border-t border-dashed border-blue-400/70" />
          <span className="px-2.5 py-1 rounded-md bg-blue-600 text-white text-[11px] font-bold font-mono shadow whitespace-nowrap">
            Min : {minVal.toFixed(2)} mm
          </span>
        </div>
        {actual !== null && (
          <div className="flex items-center gap-2 justify-end">
            <span className="h-px w-6 border-t border-dashed" style={{ borderColor: `${ringColor}b3` }} />
            <span
              className="px-2.5 py-1 rounded-md text-white text-[11px] font-bold font-mono shadow whitespace-nowrap"
              style={{ background: ringColor }}
            >
              Measured : {actual.toFixed(2)} mm
            </span>
          </div>
        )}
      </div>

      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[9px] font-mono text-blue-700/80 z-10">
        <span>{status ? `Ring color reflects inspection result` : 'Cyan ring marks the measured bore diameter'}</span>
        <span>DRAG TO ORBIT</span>
      </div>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════
// CALCULATOR
// ═════════════════════════════════════════════════════════════════

function ToleranceCalculator({
  nominal,
  upperDev,
  lowerDev,
  actual,
  status,
  onCalculate,
}: ToleranceValues & {
  actual: number | null;
  status: ToleranceStatus;
  onCalculate: (values: ToleranceValues, actual: number | null) => void;
}) {
  const [nominalInput, setNominalInput] = useState(String(DEFAULTS.nominal));
  const [upperInput, setUpperInput] = useState(String(DEFAULTS.upperDev));
  const [lowerInput, setLowerInput] = useState(String(DEFAULTS.lowerDev));
  const [actualInput, setActualInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleCalculate = () => {
    const n = parseFloat(nominalInput);
    const u = parseFloat(upperInput);
    const l = parseFloat(lowerInput);

    if ([n, u, l].some((v) => Number.isNaN(v))) {
      setError('Enter valid numeric values for all fields.');
      return;
    }
    if (u < 0 || l < 0) {
      setError('Deviation values cannot be negative.');
      return;
    }
    if (n <= 0) {
      setError('Nominal size must be greater than zero.');
      return;
    }

    let a: number | null = null;
    if (actualInput.trim() !== '') {
      a = parseFloat(actualInput);
      if (Number.isNaN(a)) {
        setError('Enter a valid measured size, or leave it blank.');
        return;
      }
    }

    setError(null);
    onCalculate({ nominal: n, upperDev: u, lowerDev: l }, a);
  };

  const handleTryExample = () => {
    setNominalInput(String(DEFAULTS.nominal));
    setUpperInput(String(DEFAULTS.upperDev));
    setLowerInput(String(DEFAULTS.lowerDev));
    setActualInput('');
    setError(null);
    onCalculate(DEFAULTS, null);
  };

  return (
    <div className="bg-white border border-blue-100 rounded-2xl shadow-lg overflow-hidden h-full flex flex-col">
      <div className="bg-gradient-to-r from-blue-700 to-blue-600 px-5 py-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-white font-bold text-xs sm:text-sm">
          <CalculatorIcon size={18} />
          TOLERANCE CALCULATOR
        </div>
        <button
          onClick={handleTryExample}
          className="text-[11px] font-semibold text-blue-50 bg-white/15 hover:bg-white/25 transition px-2.5 py-1 rounded-full flex items-center gap-1 shrink-0"
        >
          <Sparkles size={12} /> Try Example
        </button>
      </div>

      <div className="p-5 space-y-4 flex-1 flex flex-col">
        <label className="block">
          <span className="text-xs font-semibold text-slate-600">Nominal Size (mm)</span>
          <input
            type="number"
            value={nominalInput}
            onChange={(e) => setNominalInput(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </label>
        <label className="block">
          <span className="text-xs font-semibold text-slate-600">Upper Deviation (+) (mm)</span>
          <input
            type="number"
            step="0.01"
            value={upperInput}
            onChange={(e) => setUpperInput(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </label>
        <label className="block">
          <span className="text-xs font-semibold text-slate-600">Lower Deviation (−) (mm)</span>
          <input
            type="number"
            step="0.01"
            value={lowerInput}
            onChange={(e) => setLowerInput(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </label>
        <label className="block">
          <span className="text-xs font-semibold text-slate-600">Measured Size (mm) · optional</span>
          <input
            type="number"
            step="0.01"
            placeholder="e.g. 50.08"
            value={actualInput}
            onChange={(e) => setActualInput(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-400 placeholder:font-normal placeholder:text-slate-400"
          />
        </label>

        {error && (
          <div className="text-[11px] font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        <button
          onClick={handleCalculate}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 transition text-white font-bold text-sm py-3 shadow-md"
        >
          <CalculatorIcon size={16} /> Calculate
        </button>

        <div className="pt-2 border-t border-slate-100 space-y-2 mt-auto">
          <div className="flex items-center gap-2 text-emerald-600 text-xs font-bold">
            <ShieldCheck size={14} /> Result
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="text-[10px] font-semibold text-slate-500">Minimum Size</div>
              <div className="text-sm sm:text-base font-extrabold text-blue-700 font-mono">
                {(nominal - lowerDev).toFixed(2)} mm
              </div>
            </div>
            <div>
              <div className="text-[10px] font-semibold text-slate-500">Maximum Size</div>
              <div className="text-sm sm:text-base font-extrabold text-blue-700 font-mono">
                {(nominal + upperDev).toFixed(2)} mm
              </div>
            </div>
            <div>
              <div className="text-[10px] font-semibold text-slate-500">Total Tolerance</div>
              <div className="text-sm sm:text-base font-extrabold text-blue-700 font-mono">
                {(upperDev + lowerDev).toFixed(2)} mm
              </div>
            </div>
          </div>

          {status && actual !== null && (
            <div
              className="flex items-center gap-2 rounded-lg border px-3 py-2 text-[11px] font-bold"
              style={{
                color: STATUS_COLOR[status],
                borderColor: `${STATUS_COLOR[status]}55`,
                background: `${STATUS_COLOR[status]}14`,
              }}
            >
              {status === 'ok' ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
              {status === 'ok' && `${actual.toFixed(2)} mm is within tolerance.`}
              {status === 'warn' && `${actual.toFixed(2)} mm is close to the limit — inspect closely.`}
              {status === 'over' &&
                `${actual.toFixed(2)} mm is OVER the limit by ${(actual - (nominal + upperDev)).toFixed(2)} mm.`}
              {status === 'under' &&
                `${actual.toFixed(2)} mm is BELOW the limit by ${(nominal - lowerDev - actual).toFixed(2)} mm.`}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════
// TOLERANCE ZONE DIAGRAM
// ═════════════════════════════════════════════════════════════════

const ZONE_GRADIENT: Record<'steel' | 'red' | 'yellow' | 'green', string> = {
  steel: 'linear-gradient(to bottom, #f1f5f9 0%, #cbd5e1 28%, #94a3b8 55%, #64748b 85%, #475569 100%)',
  red: 'linear-gradient(to bottom, #ffb3b3 0%, #F04444 32%, #c62f2f 60%, #8f2020 100%)',
  yellow: 'linear-gradient(to bottom, #ffeab0 0%, #FFC928 32%, #d19e0a 60%, #8f6a05 100%)',
  green: 'linear-gradient(to bottom, #86edb0 0%, #16C66A 32%, #0f9d52 60%, #0a6e39 100%)',
};

function ToleranceZoneDiagram({
  nominal,
  upperDev,
  lowerDev,
  actual,
  status,
}: ToleranceValues & { actual: number | null; status: ToleranceStatus }) {
  const min = nominal - lowerDev;
  const max = nominal + upperDev;
  const total = Math.max(max - min, 0.0001);
  const pad = total * 1.1;
  const capPad = total * 0.7;
  const barMin = min - pad - capPad;
  const barMax = max + pad + capPad;
  const barRange = barMax - barMin;
  const yellowBand = total * 0.3;

  const pct = (v: number) => Math.min(100, Math.max(0, ((v - barMin) / barRange) * 100));

  const minPct = pct(min);
  const maxPct = pct(max);
  const yellowLeftPct = pct(min + yellowBand);
  const yellowRightPct = pct(max - yellowBand);
  const nominalPct = pct(nominal);
  const capLeftPct = pct(barMin + capPad);
  const capRightPct = pct(barMax - capPad);
  const actualPct = actual !== null ? pct(actual) : null;
  // when no actual measurement is entered, the indicator sits on the nominal value,
  // which by definition is always acceptable
  const indicatorPct = actualPct ?? nominalPct;
  const indicatorColor = status ? STATUS_COLOR[status] : '#16C66A';

  return (
    <div className="bg-white border border-blue-100 rounded-2xl shadow-lg p-5 sm:p-6 space-y-5">
      <div className="flex items-center gap-2">
        <Target size={16} className="text-blue-700" />
        <h4 className="text-sm sm:text-base font-extrabold text-slate-900">Tolerance Zone</h4>
      </div>

      <div className="relative pt-14 pb-20 px-2">
        <span
          className="absolute top-7 px-2 py-0.5 rounded-md bg-emerald-100 border border-emerald-300 text-emerald-700 text-[11px] font-bold font-mono -translate-x-1/2 whitespace-nowrap"
          style={{ left: `${nominalPct}%` }}
        >
          Nominal {nominal.toFixed(2)} mm
        </span>

        {actualPct !== null && status && (
          <div
            className="absolute top-0 flex flex-col items-center -translate-x-1/2"
            style={{ left: `${actualPct}%` }}
          >
            <span
              className="px-2 py-0.5 rounded-md text-white text-[11px] font-bold font-mono whitespace-nowrap shadow"
              style={{ background: STATUS_COLOR[status] }}
            >
              {actual!.toFixed(2)} mm ·{' '}
              {status === 'ok' ? 'OK' : status === 'warn' ? 'NEAR LIMIT' : status === 'over' ? 'OVER' : 'UNDER'}
            </span>
            <span
              className="mt-0.5 h-0 w-0 border-l-[5px] border-r-[5px] border-t-[6px] border-l-transparent border-r-transparent"
              style={{ borderTopColor: STATUS_COLOR[status] }}
            />
          </div>
        )}

        {/* ground shadow beneath the shaft for a grounded, 3D feel */}
        <div className="absolute left-2 right-2 top-[2.6rem] h-7 rounded-full bg-slate-900/15 blur-md" />

        <div className="relative h-7">
          <div
            className="absolute inset-0 rounded-full overflow-hidden border border-slate-400/60"
            style={{ boxShadow: 'inset 0 2px 3px rgba(255,255,255,0.6), inset 0 -3px 4px rgba(0,0,0,0.35), 0 3px 6px rgba(15,23,42,0.18)' }}
          >
          <div className="absolute inset-y-0" style={{ left: '0%', width: `${capLeftPct}%`, background: ZONE_GRADIENT.steel }} />
          <div
            className="absolute inset-y-0"
            style={{ left: `${capLeftPct}%`, width: `${minPct - capLeftPct}%`, background: ZONE_GRADIENT.red }}
          />
          <div
            className="absolute inset-y-0"
            style={{ left: `${minPct}%`, width: `${yellowLeftPct - minPct}%`, background: ZONE_GRADIENT.yellow }}
          />
          <div
            className="absolute inset-y-0"
            style={{ left: `${yellowLeftPct}%`, width: `${yellowRightPct - yellowLeftPct}%`, background: ZONE_GRADIENT.green }}
          />
          <div
            className="absolute inset-y-0"
            style={{ left: `${yellowRightPct}%`, width: `${maxPct - yellowRightPct}%`, background: ZONE_GRADIENT.yellow }}
          />
          <div
            className="absolute inset-y-0"
            style={{ left: `${maxPct}%`, width: `${capRightPct - maxPct}%`, background: ZONE_GRADIENT.red }}
          />
          <div className="absolute inset-y-0" style={{ left: `${capRightPct}%`, right: 0, background: ZONE_GRADIENT.steel }} />

          {/* specular highlight running the full length, unifying the cylinder's sheen across zones */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[40%] bg-gradient-to-b from-white/80 to-transparent mix-blend-overlay" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[30%] bg-gradient-to-t from-black/30 to-transparent" />

          {/* thin limit markers at the exact min/max boundary */}
          <div className="absolute inset-y-0 w-px bg-slate-900/40" style={{ left: `${minPct}%` }} />
          <div className="absolute inset-y-0 w-px bg-slate-900/40" style={{ left: `${maxPct}%` }} />

          <div
            className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_10px_2px_rgba(15,23,42,0.45)] transition-[left,background-color] duration-500"
            style={{ left: `${indicatorPct}%`, background: indicatorColor }}
          />
          </div>

          <div className="absolute top-full mt-1 -translate-x-1/2 flex flex-col items-center" style={{ left: `${minPct}%` }}>
            <span className="h-2 w-px bg-red-400" />
            <span className="text-[10px] font-bold text-red-600 font-mono whitespace-nowrap">{min.toFixed(2)} mm</span>
            <span className="text-[9px] text-red-500 whitespace-nowrap">(Min Limit)</span>
          </div>
          <div className="absolute top-full mt-1 -translate-x-1/2 flex flex-col items-center" style={{ left: `${maxPct}%` }}>
            <span className="h-2 w-px bg-red-400" />
            <span className="text-[10px] font-bold text-red-600 font-mono whitespace-nowrap">{max.toFixed(2)} mm</span>
            <span className="text-[9px] text-red-500 whitespace-nowrap">(Max Limit)</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-4 pt-1 flex-wrap">
        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
          <span className="h-2.5 w-2.5 rounded-full bg-[#16C66A]" /> Acceptable Range
        </span>
        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
          <span className="h-2.5 w-2.5 rounded-full bg-[#FFC928]" /> Near Limit
        </span>
        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
          <span className="h-2.5 w-2.5 rounded-full bg-[#F04444]" /> Out of Tolerance
        </span>
      </div>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════
// KEY INSIGHTS
// ═════════════════════════════════════════════════════════════════

function ToleranceInsightCards({ nominal, upperDev, lowerDev }: ToleranceValues) {
  const min = nominal - lowerDev;
  const max = nominal + upperDev;
  const total = upperDev + lowerDev;
  const precision = (upperDev + lowerDev) / 2;

  const cards = [
    {
      icon: ShieldCheck,
      label: 'Fits Perfectly',
      value: `Within ${min.toFixed(2)} – ${max.toFixed(2)} mm`,
      accent: 'text-emerald-600 bg-emerald-50 border-emerald-200',
      bar: 'bg-emerald-500',
    },
    {
      icon: Target,
      label: 'Total Tolerance',
      value: `${total.toFixed(2)} mm`,
      accent: 'text-blue-600 bg-blue-50 border-blue-200',
      bar: 'bg-blue-500',
    },
    {
      icon: Gauge,
      label: 'Precision',
      value: `±${precision.toFixed(2)} mm`,
      accent: 'text-violet-600 bg-violet-50 border-violet-200',
      bar: 'bg-violet-500',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <div key={c.label} className="bg-white border border-blue-100 rounded-2xl p-4 shadow-md space-y-2.5">
            <div className={`h-9 w-9 rounded-full border flex items-center justify-center ${c.accent}`}>
              <Icon size={16} />
            </div>
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">{c.label}</div>
            <div className="text-sm font-extrabold text-slate-900 font-mono leading-snug">{c.value}</div>
            <span className={`block h-1 w-10 rounded-full ${c.bar}`} />
          </div>
        );
      })}
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════
// COMPOSITE SECTION
// ═════════════════════════════════════════════════════════════════

export function DimensionalToleranceSection() {
  const [values, setValues] = useState<ToleranceValues>(DEFAULTS);
  const [actual, setActual] = useState<number | null>(null);
  const status = getStatus(values, actual);

  const handleCalculate = (next: ToleranceValues, nextActual: number | null) => {
    setValues(next);
    setActual(nextActual);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <span className="text-blue-700 font-mono text-sm font-bold">SECTION 3.1</span>
        <span className="text-slate-300">|</span>
        <h3 className="text-lg font-black text-slate-900 tracking-wide">DIMENSIONAL TOLERANCE</h3>
      </div>
      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-3xl">
        Dimensional tolerance is the permissible variation in the size of a part — it controls the size and ensures
        a correct, interchangeable fit. Adjust the nominal size and deviations below to see every reading update
        live.
      </p>

      <div className="relative overflow-hidden rounded-3xl border border-blue-100 bg-gradient-to-br from-sky-50 via-white to-blue-50 p-4 sm:p-6">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, #1769E8 0, transparent 55%), radial-gradient(circle at 85% 75%, #1769E8 0, transparent 50%)',
          }}
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-5">
          <div className="space-y-4">
            <DimensionalToleranceModel
              nominal={values.nominal}
              upperDev={values.upperDev}
              lowerDev={values.lowerDev}
              actual={actual}
              status={status}
            />
            <div className="flex items-start gap-3 bg-white border border-blue-100 rounded-2xl p-4 shadow-sm">
              <div className="h-8 w-8 shrink-0 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
                <Lightbulb size={16} />
              </div>
              <div>
                <div className="text-xs font-bold text-blue-800">What is Dimensional Tolerance?</div>
                <p className="text-xs text-slate-600 mt-0.5">It is the allowable variation in the size of a part.</p>
              </div>
            </div>
          </div>

          <ToleranceCalculator
            nominal={values.nominal}
            upperDev={values.upperDev}
            lowerDev={values.lowerDev}
            actual={actual}
            status={status}
            onCalculate={handleCalculate}
          />
        </div>

        <div className="relative grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-5 mt-5">
          <ToleranceZoneDiagram
            nominal={values.nominal}
            upperDev={values.upperDev}
            lowerDev={values.lowerDev}
            actual={actual}
            status={status}
          />
          <ToleranceInsightCards nominal={values.nominal} upperDev={values.upperDev} lowerDev={values.lowerDev} />
        </div>
      </div>
    </div>
  );
}
