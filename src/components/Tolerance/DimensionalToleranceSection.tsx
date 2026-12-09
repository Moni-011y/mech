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

// ═════════════════════════════════════════════════════════════════
// FIXED ENGINEERING SPEC — nominal diameter and allowable deviations
// never change based on user input; only the two deviation TEST
// inputs below (Upper Deviation / Lower Deviation) are editable.
// ═════════════════════════════════════════════════════════════════

const FIXED_NOMINAL = 50; // mm
const FIXED_UPPER_LIMIT = 0.05; // mm, max allowed upper deviation
const FIXED_LOWER_LIMIT = 0.03; // mm, max allowed lower deviation magnitude
const FIXED_UPPER_BOUND = FIXED_NOMINAL + FIXED_UPPER_LIMIT; // 50.05 mm
const FIXED_LOWER_BOUND = FIXED_NOMINAL - FIXED_LOWER_LIMIT; // 49.97 mm

// floating-point guard so e.g. 0.050000001 isn't wrongly flagged NOT OK
const EPSILON = 1e-6;

type DeviationStatus = 'ok' | 'not-ok';

function getDeviationStatus(deviation: number, limit: number): DeviationStatus {
  return deviation <= limit + EPSILON ? 'ok' : 'not-ok';
}

const STATUS_COLOR: Record<DeviationStatus, string> = {
  ok: '#16C66A',
  'not-ok': '#F04444',
};

const STATUS_LABEL: Record<DeviationStatus, string> = {
  ok: 'OK',
  'not-ok': 'NOT OK',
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
      <meshStandardMaterial color={color} metalness={0.88} roughness={0.32} envMapIntensity={0.9} />
    </mesh>
  );
}

// unified brushed-silver-steel palette — one neutral family of greys (no blue tint) so the
// flange, neck, collars and boss all read as a single machined metal part, not stacked discs
const STEEL = {
  flange: '#c8ccd1',
  neck: '#cdd1d5',
  collar: '#d1d5d9',
  boss: '#d6dadd',
  dark: '#4b5158',
  bore: '#20242b',
};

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
        <meshStandardMaterial color={STEEL.flange} metalness={0.88} roughness={0.32} envMapIntensity={0.9} />
      </mesh>

      {boltHoles.map(([x, z], i) => (
        <mesh key={i} position={[x, flangeHeight / 2 + 0.01, z]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.08, 20]} />
          <meshStandardMaterial color={STEEL.dark} metalness={0.85} roughness={0.35} />
        </mesh>
      ))}

      {/* solid collar straddling the flange/shoulder seam — same texture as the neck above it, closing the step between the flange's and neck's radii */}
      <mesh position={[0, flangeHeight, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[flangeRadius * 0.86, flangeRadius * 0.86, 0.1, 72]} />
        <meshStandardMaterial color={STEEL.neck} metalness={0.88} roughness={0.32} envMapIntensity={0.9} />
      </mesh>

      {/* straight connecting cylinder (neck) — same radius top and bottom, running the full span between
          the flange and the boss, so the part reads as one continuous machined cylinder, not stacked discs */}
      <mesh position={[0, flangeHeight + 0.22, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[outerRadius, outerRadius, 0.44, 72]} />
        <meshStandardMaterial color={STEEL.neck} metalness={0.88} roughness={0.32} envMapIntensity={0.9} />
      </mesh>

      {/* solid collar straddling the neck/boss seam — hides any shading seam from the boss's bevel */}
      <mesh position={[0, flangeHeight + 0.44, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[outerRadius, outerRadius, 0.14, 72]} />
        <meshStandardMaterial color={STEEL.collar} metalness={0.88} roughness={0.32} envMapIntensity={0.9} />
      </mesh>

      {/* raised hollow boss (the measured cylindrical bore) */}
      <group position={[0, flangeHeight + 0.44 + bossHeight / 2, 0]}>
        <HollowBoss outerRadius={outerRadius} innerRadius={innerRadius} height={bossHeight} color={STEEL.boss} />
        <mesh>
          <cylinderGeometry args={[innerRadius, innerRadius, bossHeight - 0.02, 64, 1, true]} />
          <meshStandardMaterial color={STEEL.bore} metalness={0.3} roughness={0.8} side={THREE.BackSide} />
        </mesh>
        {/* small filler collar right at the bore's top rim — closes off any seam between the bore wall and the boss top */}
        <mesh position={[0, bossHeight / 2 - 0.015, 0]} castShadow>
          <cylinderGeometry args={[innerRadius + 0.02, innerRadius, 0.03, 64, 1, true]} />
          <meshStandardMaterial color={STEEL.boss} metalness={0.88} roughness={0.32} envMapIntensity={0.9} side={THREE.DoubleSide} />
        </mesh>
        {/* glow ring marking the inspected diameter — colored by combined OK / NOT OK status */}
        <mesh ref={glowRef} position={[0, bossHeight / 2 + 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[innerRadius + 0.02, outerRadius + 0.06, 72]} />
          <meshBasicMaterial color={ringColor} transparent opacity={0.6} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

function DimensionalToleranceModel({
  upperDeviation,
  lowerDeviation,
  upperActual,
  lowerActual,
  upperStatus,
  lowerStatus,
}: {
  upperDeviation: number;
  lowerDeviation: number;
  upperActual: number;
  lowerActual: number;
  upperStatus: DeviationStatus;
  lowerStatus: DeviationStatus;
}) {
  const overallOk = upperStatus === 'ok' && lowerStatus === 'ok';
  const ringColor = overallOk ? STATUS_COLOR.ok : STATUS_COLOR['not-ok'];

  return (
    <div className="relative bg-gradient-to-br from-sky-50 via-white to-blue-100 border border-blue-100 rounded-2xl overflow-hidden shadow-lg">
      <div className="absolute top-3 left-3 z-10 flex flex-col items-start gap-1.5">
        <span className="px-2.5 py-1 rounded-lg bg-white/90 border border-blue-200 backdrop-blur shadow-sm text-[10px] font-mono font-bold text-blue-700 uppercase tracking-wider">
          Live 3D · Dimensional Inspection
        </span>
        <span
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border shadow-sm text-[10px] font-mono font-bold uppercase tracking-wider"
          style={{
            color: STATUS_COLOR[upperStatus],
            borderColor: STATUS_COLOR[upperStatus],
            background: `${STATUS_COLOR[upperStatus]}1A`,
          }}
        >
          {upperStatus === 'ok' ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}
          UPPER {upperActual.toFixed(2)} mm · {STATUS_LABEL[upperStatus]}
        </span>
        <span
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border shadow-sm text-[10px] font-mono font-bold uppercase tracking-wider"
          style={{
            color: STATUS_COLOR[lowerStatus],
            borderColor: STATUS_COLOR[lowerStatus],
            background: `${STATUS_COLOR[lowerStatus]}1A`,
          }}
        >
          {lowerStatus === 'ok' ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}
          LOWER {lowerActual.toFixed(2)} mm · {STATUS_LABEL[lowerStatus]}
        </span>
      </div>

      <div className="absolute top-3 right-3 z-10 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs sm:text-sm font-bold font-mono shadow-md">
        {FIXED_NOMINAL.toFixed(2)} +{FIXED_UPPER_LIMIT.toFixed(2)} / −{FIXED_LOWER_LIMIT.toFixed(2)} mm
      </div>

      <div className="w-full aspect-video max-h-[26rem]">
        <Canvas camera={{ position: [2.4, 1.6, 5.4], fov: 36 }} shadows dpr={[1, 2]}>
          <color attach="background" args={['#eef2f6']} />
          <fog attach="fog" args={['#eef2f6', 9, 20]} />
          <ambientLight intensity={0.6} />
          <directionalLight position={[4, 6, 5]} intensity={1.5} castShadow shadow-mapSize={[1024, 1024]} />
          <directionalLight position={[-5, 3, -3]} intensity={0.5} color="#ffffff" />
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
            Upper Limit : {FIXED_UPPER_BOUND.toFixed(2)} mm
          </span>
        </div>
        <div className="flex items-center gap-2 justify-end">
          <span className="h-px w-6 border-t border-dashed border-blue-400/70" />
          <span className="px-2.5 py-1 rounded-md bg-slate-900 text-white text-[11px] font-bold font-mono shadow whitespace-nowrap">
            Nominal : {FIXED_NOMINAL.toFixed(2)} mm
          </span>
        </div>
        <div className="flex items-center gap-2 justify-end">
          <span className="h-px w-6 border-t border-dashed border-blue-400/70" />
          <span className="px-2.5 py-1 rounded-md bg-blue-600 text-white text-[11px] font-bold font-mono shadow whitespace-nowrap">
            Lower Limit : {FIXED_LOWER_BOUND.toFixed(2)} mm
          </span>
        </div>
        <div className="flex items-center gap-2 justify-end">
          <span className="h-px w-6 border-t border-dashed" style={{ borderColor: `${STATUS_COLOR[upperStatus]}b3` }} />
          <span
            className="px-2.5 py-1 rounded-md text-white text-[11px] font-bold font-mono shadow whitespace-nowrap"
            style={{ background: STATUS_COLOR[upperStatus] }}
          >
            Upper Actual : {upperActual.toFixed(2)} mm
          </span>
        </div>
        <div className="flex items-center gap-2 justify-end">
          <span className="h-px w-6 border-t border-dashed" style={{ borderColor: `${STATUS_COLOR[lowerStatus]}b3` }} />
          <span
            className="px-2.5 py-1 rounded-md text-white text-[11px] font-bold font-mono shadow whitespace-nowrap"
            style={{ background: STATUS_COLOR[lowerStatus] }}
          >
            Lower Actual : {lowerActual.toFixed(2)} mm
          </span>
        </div>
      </div>

      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[9px] font-mono text-blue-700/80 z-10">
        <span>Ring color reflects combined inspection result</span>
        <span>DRAG TO ORBIT</span>
      </div>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════
// CALCULATOR
// ═════════════════════════════════════════════════════════════════

function ToleranceCalculator({
  upperDeviation,
  lowerDeviation,
  upperActual,
  lowerActual,
  upperStatus,
  lowerStatus,
  onChangeDeviations,
}: {
  upperDeviation: number;
  lowerDeviation: number;
  upperActual: number;
  lowerActual: number;
  upperStatus: DeviationStatus;
  lowerStatus: DeviationStatus;
  onChangeDeviations: (upperDeviation: number, lowerDeviation: number) => void;
}) {
  const [upperInput, setUpperInput] = useState(String(upperDeviation));
  const [lowerInput, setLowerInput] = useState(String(lowerDeviation));
  const [error, setError] = useState<string | null>(null);

  // live-applies a valid pair of deviations immediately, so the pipe/model update as the
  // user types — only a genuinely invalid (NaN or negative) value blocks the update
  const applyIfValid = (upperStr: string, lowerStr: string) => {
    const u = parseFloat(upperStr);
    const l = parseFloat(lowerStr);
    if (Number.isNaN(u) || Number.isNaN(l)) return;
    if (u < 0 || l < 0) {
      setError('Deviation values cannot be negative.');
      return;
    }
    setError(null);
    onChangeDeviations(u, l);
  };

  const handleUpperChange = (v: string) => {
    setUpperInput(v);
    applyIfValid(v, lowerInput);
  };

  const handleLowerChange = (v: string) => {
    setLowerInput(v);
    applyIfValid(upperInput, v);
  };

  const handleCalculate = () => {
    const u = parseFloat(upperInput);
    const l = parseFloat(lowerInput);
    if (Number.isNaN(u) || Number.isNaN(l)) {
      setError('Enter valid numeric values for both deviations.');
      return;
    }
    if (u < 0 || l < 0) {
      setError('Deviation values cannot be negative.');
      return;
    }
    setError(null);
    onChangeDeviations(u, l);
  };

  const handleReset = () => {
    setUpperInput(String(FIXED_UPPER_LIMIT));
    setLowerInput(String(FIXED_LOWER_LIMIT));
    setError(null);
    onChangeDeviations(FIXED_UPPER_LIMIT, FIXED_LOWER_LIMIT);
  };

  return (
    <div className="bg-white border border-blue-100 rounded-2xl shadow-lg overflow-hidden h-full flex flex-col">
      <div className="bg-gradient-to-r from-blue-700 to-blue-600 px-5 py-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-white font-bold text-xs sm:text-sm">
          <CalculatorIcon size={18} />
          TOLERANCE CALCULATOR
        </div>
        <button
          onClick={handleReset}
          className="text-[11px] font-semibold text-blue-50 bg-white/15 hover:bg-white/25 transition px-2.5 py-1 rounded-full flex items-center gap-1 shrink-0"
        >
          <Sparkles size={12} /> Try Example
        </button>
      </div>

      <div className="p-5 space-y-4 flex-1 flex flex-col">
        <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-center">
          <div>
            <div className="text-[9px] font-semibold text-slate-500 uppercase">Nominal</div>
            <div className="text-xs font-extrabold text-slate-900 font-mono">{FIXED_NOMINAL.toFixed(2)} mm</div>
          </div>
          <div>
            <div className="text-[9px] font-semibold text-slate-500 uppercase">Upper Limit</div>
            <div className="text-xs font-extrabold text-blue-700 font-mono">{FIXED_UPPER_BOUND.toFixed(2)} mm</div>
          </div>
          <div>
            <div className="text-[9px] font-semibold text-slate-500 uppercase">Lower Limit</div>
            <div className="text-xs font-extrabold text-blue-700 font-mono">{FIXED_LOWER_BOUND.toFixed(2)} mm</div>
          </div>
        </div>

        <label className="block">
          <span className="text-xs font-semibold text-slate-600">
            Upper Deviation (+) (mm) <span className="font-normal text-slate-400">· allowed ≤ {FIXED_UPPER_LIMIT.toFixed(2)} mm</span>
          </span>
          <div className="mt-1 flex items-center gap-2">
            <input
              type="number"
              step="0.01"
              value={upperInput}
              onChange={(e) => handleUpperChange(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            <span
              className="flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold font-mono shrink-0"
              style={{ color: STATUS_COLOR[upperStatus], background: `${STATUS_COLOR[upperStatus]}1A` }}
            >
              {upperStatus === 'ok' ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}
              {STATUS_LABEL[upperStatus]}
            </span>
          </div>
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-slate-600">
            Lower Deviation (−) (mm){' '}
            <span className="font-normal text-slate-400">
              · enter as a positive value · allowed ≤ {FIXED_LOWER_LIMIT.toFixed(2)} mm
            </span>
          </span>
          <div className="mt-1 flex items-center gap-2">
            <input
              type="number"
              step="0.01"
              value={lowerInput}
              onChange={(e) => handleLowerChange(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            <span
              className="flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold font-mono shrink-0"
              style={{ color: STATUS_COLOR[lowerStatus], background: `${STATUS_COLOR[lowerStatus]}1A` }}
            >
              {lowerStatus === 'ok' ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}
              {STATUS_LABEL[lowerStatus]}
            </span>
          </div>
          <span className="mt-1 block text-[11px] font-mono text-slate-400">
            Displayed as −{(Number.isNaN(parseFloat(lowerInput)) ? 0 : parseFloat(lowerInput)).toFixed(2)} mm
          </span>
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
          <div className="grid grid-cols-2 gap-2 text-center">
            <div>
              <div className="text-[10px] font-semibold text-slate-500">Upper Actual Diameter</div>
              <div className="text-sm sm:text-base font-extrabold text-blue-700 font-mono">
                {upperActual.toFixed(2)} mm
              </div>
            </div>
            <div>
              <div className="text-[10px] font-semibold text-slate-500">Lower Actual Diameter</div>
              <div className="text-sm sm:text-base font-extrabold text-blue-700 font-mono">
                {lowerActual.toFixed(2)} mm
              </div>
            </div>
          </div>

          <div
            className="flex items-center gap-2 rounded-lg border px-3 py-2 text-[11px] font-bold"
            style={{
              color: STATUS_COLOR[upperStatus],
              borderColor: `${STATUS_COLOR[upperStatus]}55`,
              background: `${STATUS_COLOR[upperStatus]}14`,
            }}
          >
            {upperStatus === 'ok' ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
            {upperStatus === 'ok'
              ? `Upper deviation ${upperDeviation.toFixed(2)} mm (${upperActual.toFixed(2)} mm) is OK.`
              : `Upper deviation ${upperDeviation.toFixed(2)} mm (${upperActual.toFixed(2)} mm) exceeds the +${FIXED_UPPER_LIMIT.toFixed(2)} mm limit — NOT OK.`}
          </div>
          <div
            className="flex items-center gap-2 rounded-lg border px-3 py-2 text-[11px] font-bold"
            style={{
              color: STATUS_COLOR[lowerStatus],
              borderColor: `${STATUS_COLOR[lowerStatus]}55`,
              background: `${STATUS_COLOR[lowerStatus]}14`,
            }}
          >
            {lowerStatus === 'ok' ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
            {lowerStatus === 'ok'
              ? `Lower deviation −${lowerDeviation.toFixed(2)} mm (${lowerActual.toFixed(2)} mm) is OK.`
              : `Lower deviation −${lowerDeviation.toFixed(2)} mm (${lowerActual.toFixed(2)} mm) exceeds the −${FIXED_LOWER_LIMIT.toFixed(2)} mm limit — NOT OK.`}
          </div>
        </div>
      </div>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════
// TOLERANCE ZONE DIAGRAM
// ═════════════════════════════════════════════════════════════════

const ZONE_GRADIENT: Record<'steel' | 'red' | 'green', string> = {
  steel: 'linear-gradient(to bottom, #f1f5f9 0%, #cbd5e1 28%, #94a3b8 55%, #64748b 85%, #475569 100%)',
  red: 'linear-gradient(to bottom, #ffb3b3 0%, #F04444 32%, #c62f2f 60%, #8f2020 100%)',
  green: 'linear-gradient(to bottom, #86edb0 0%, #16C66A 32%, #0f9d52 60%, #0a6e39 100%)',
};

// the fixed spec never changes, so the bar's geometry (boundaries, caps, nominal
// position) is computed once from constants — only the two indicator dots move
const ZONE_MIN = FIXED_LOWER_BOUND;
const ZONE_MAX = FIXED_UPPER_BOUND;
const ZONE_TOTAL = Math.max(ZONE_MAX - ZONE_MIN, 0.0001);
const ZONE_PAD = ZONE_TOTAL * 1.1;
const ZONE_CAP_PAD = ZONE_TOTAL * 0.7;
const ZONE_BAR_MIN = ZONE_MIN - ZONE_PAD - ZONE_CAP_PAD;
const ZONE_BAR_MAX = ZONE_MAX + ZONE_PAD + ZONE_CAP_PAD;
const ZONE_BAR_RANGE = ZONE_BAR_MAX - ZONE_BAR_MIN;

function zonePct(v: number) {
  return Math.min(100, Math.max(0, ((v - ZONE_BAR_MIN) / ZONE_BAR_RANGE) * 100));
}

const MIN_PCT = zonePct(ZONE_MIN);
const MAX_PCT = zonePct(ZONE_MAX);
const NOMINAL_PCT = zonePct(FIXED_NOMINAL);
const CAP_LEFT_PCT = zonePct(ZONE_BAR_MIN + ZONE_CAP_PAD);
const CAP_RIGHT_PCT = zonePct(ZONE_BAR_MAX - ZONE_CAP_PAD);

function ToleranceZoneDiagram({
  upperActual,
  lowerActual,
  upperStatus,
  lowerStatus,
}: {
  upperActual: number;
  lowerActual: number;
  upperStatus: DeviationStatus;
  lowerStatus: DeviationStatus;
}) {
  const upperPct = zonePct(upperActual);
  const lowerPct = zonePct(lowerActual);

  return (
    <div className="bg-white border border-blue-100 rounded-2xl shadow-lg p-5 sm:p-6 space-y-5">
      <div className="flex items-center gap-2">
        <Target size={16} className="text-blue-700" />
        <h4 className="text-sm sm:text-base font-extrabold text-slate-900">Tolerance Zone</h4>
      </div>

      <div className="relative pt-14 pb-20 px-2">
        <span
          className="absolute top-7 px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-white text-[11px] font-bold font-mono -translate-x-1/2 whitespace-nowrap"
          style={{ left: `${NOMINAL_PCT}%` }}
        >
          Nominal {FIXED_NOMINAL.toFixed(2)} mm
        </span>

        {/* upper deviation callout — sits above the bar, on the nominal-or-right side */}
        <div className="absolute top-0 flex flex-col items-center -translate-x-1/2" style={{ left: `${upperPct}%` }}>
          <span
            className="px-2 py-0.5 rounded-md text-white text-[11px] font-bold font-mono whitespace-nowrap shadow"
            style={{ background: STATUS_COLOR[upperStatus] }}
          >
            Upper {upperActual.toFixed(2)} mm · {STATUS_LABEL[upperStatus]}
          </span>
          <span
            className="mt-0.5 h-0 w-0 border-l-[5px] border-r-[5px] border-t-[6px] border-l-transparent border-r-transparent"
            style={{ borderTopColor: STATUS_COLOR[upperStatus] }}
          />
        </div>

        {/* ground shadow beneath the shaft for a grounded, 3D feel */}
        <div className="absolute left-2 right-2 top-[2.6rem] h-7 rounded-full bg-slate-900/15 blur-md" />

        <div className="relative h-7">
          <div
            className="absolute inset-0 rounded-full overflow-hidden border border-slate-400/60"
            style={{ boxShadow: 'inset 0 2px 3px rgba(255,255,255,0.6), inset 0 -3px 4px rgba(0,0,0,0.35), 0 3px 6px rgba(15,23,42,0.18)' }}
          >
          <div className="absolute inset-y-0" style={{ left: '0%', width: `${CAP_LEFT_PCT}%`, background: ZONE_GRADIENT.steel }} />
          <div
            className="absolute inset-y-0"
            style={{ left: `${CAP_LEFT_PCT}%`, width: `${MIN_PCT - CAP_LEFT_PCT}%`, background: ZONE_GRADIENT.red }}
          />
          {/* the allowed tolerance region — fixed between the lower and upper limits, never resizes */}
          <div
            className="absolute inset-y-0"
            style={{ left: `${MIN_PCT}%`, width: `${MAX_PCT - MIN_PCT}%`, background: ZONE_GRADIENT.green }}
          />
          <div
            className="absolute inset-y-0"
            style={{ left: `${MAX_PCT}%`, width: `${CAP_RIGHT_PCT - MAX_PCT}%`, background: ZONE_GRADIENT.red }}
          />
          <div className="absolute inset-y-0" style={{ left: `${CAP_RIGHT_PCT}%`, right: 0, background: ZONE_GRADIENT.steel }} />

          {/* specular highlight running the full length, unifying the cylinder's sheen across zones */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[40%] bg-gradient-to-b from-white/80 to-transparent mix-blend-overlay" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[30%] bg-gradient-to-t from-black/30 to-transparent" />

          {/* thin limit markers at the fixed min/max boundary */}
          <div className="absolute inset-y-0 w-px bg-slate-900/40" style={{ left: `${MIN_PCT}%` }} />
          <div className="absolute inset-y-0 w-px bg-slate-900/40" style={{ left: `${MAX_PCT}%` }} />

          {/* fixed nominal reference pin — never moves */}
          <div className="absolute inset-y-0 w-0.5 bg-slate-900/60" style={{ left: `${NOMINAL_PCT}%` }} />

          {/* upper deviation indicator */}
          <div
            className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_10px_2px_rgba(15,23,42,0.45)] transition-[left,background-color] duration-300"
            style={{ left: `${upperPct}%`, background: STATUS_COLOR[upperStatus] }}
          />
          {/* lower deviation indicator */}
          <div
            className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_10px_2px_rgba(15,23,42,0.45)] transition-[left,background-color] duration-300"
            style={{ left: `${lowerPct}%`, background: STATUS_COLOR[lowerStatus] }}
          />
          </div>

          <div className="absolute top-full mt-1 -translate-x-1/2 flex flex-col items-center" style={{ left: `${MIN_PCT}%` }}>
            <span className="h-2 w-px bg-red-400" />
            <span className="text-[10px] font-bold text-red-600 font-mono whitespace-nowrap">{ZONE_MIN.toFixed(2)} mm</span>
            <span className="text-[9px] text-red-500 whitespace-nowrap">(Lower Limit)</span>
          </div>
          <div className="absolute top-full mt-1 -translate-x-1/2 flex flex-col items-center" style={{ left: `${MAX_PCT}%` }}>
            <span className="h-2 w-px bg-red-400" />
            <span className="text-[10px] font-bold text-red-600 font-mono whitespace-nowrap">{ZONE_MAX.toFixed(2)} mm</span>
            <span className="text-[9px] text-red-500 whitespace-nowrap">(Upper Limit)</span>
          </div>

          {/* lower deviation callout — sits below the lower-limit labels */}
          <div className="absolute top-full mt-9 flex flex-col items-center -translate-x-1/2" style={{ left: `${lowerPct}%` }}>
            <span
              className="mb-0.5 h-0 w-0 border-l-[5px] border-r-[5px] border-b-[6px] border-l-transparent border-r-transparent"
              style={{ borderBottomColor: STATUS_COLOR[lowerStatus] }}
            />
            <span
              className="px-2 py-0.5 rounded-md text-white text-[11px] font-bold font-mono whitespace-nowrap shadow"
              style={{ background: STATUS_COLOR[lowerStatus] }}
            >
              Lower {lowerActual.toFixed(2)} mm · {STATUS_LABEL[lowerStatus]}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-4 pt-1 flex-wrap">
        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
          <span className="h-2.5 w-2.5 rounded-full bg-[#16C66A]" /> Within Allowed Deviation
        </span>
        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
          <span className="h-2.5 w-2.5 rounded-full bg-[#F04444]" /> Exceeds Allowed Deviation
        </span>
      </div>
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════
// KEY INSIGHTS
// ═════════════════════════════════════════════════════════════════

function ToleranceInsightCards() {
  const total = FIXED_UPPER_LIMIT + FIXED_LOWER_LIMIT;
  const precision = total / 2;

  const cards = [
    {
      icon: ShieldCheck,
      label: 'Fits Perfectly',
      value: `Within ${FIXED_LOWER_BOUND.toFixed(2)} – ${FIXED_UPPER_BOUND.toFixed(2)} mm`,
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
  const [upperDeviation, setUpperDeviation] = useState(FIXED_UPPER_LIMIT);
  const [lowerDeviation, setLowerDeviation] = useState(FIXED_LOWER_LIMIT);

  const upperActual = FIXED_NOMINAL + upperDeviation;
  const lowerActual = FIXED_NOMINAL - lowerDeviation;
  const upperStatus = getDeviationStatus(upperDeviation, FIXED_UPPER_LIMIT);
  const lowerStatus = getDeviationStatus(lowerDeviation, FIXED_LOWER_LIMIT);

  const handleChangeDeviations = (nextUpper: number, nextLower: number) => {
    setUpperDeviation(nextUpper);
    setLowerDeviation(nextLower);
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
        a correct, interchangeable fit. The nominal diameter (50.00 mm) and its allowable deviations (+0.05 / −0.03
        mm) are fixed by the drawing spec; enter a measured upper or lower deviation below to check it against them.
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
              upperDeviation={upperDeviation}
              lowerDeviation={lowerDeviation}
              upperActual={upperActual}
              lowerActual={lowerActual}
              upperStatus={upperStatus}
              lowerStatus={lowerStatus}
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
            upperDeviation={upperDeviation}
            lowerDeviation={lowerDeviation}
            upperActual={upperActual}
            lowerActual={lowerActual}
            upperStatus={upperStatus}
            lowerStatus={lowerStatus}
            onChangeDeviations={handleChangeDeviations}
          />
        </div>

        <div className="relative grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-5 mt-5">
          <ToleranceZoneDiagram
            upperActual={upperActual}
            lowerActual={lowerActual}
            upperStatus={upperStatus}
            lowerStatus={lowerStatus}
          />
          <ToleranceInsightCards />
        </div>
      </div>
    </div>
  );
}
