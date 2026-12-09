import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Edges, Html, Line, OrbitControls } from '@react-three/drei';
import { calcTolerance, fmt, type ToleranceValues } from './bilateralMath';

// palette: blue = nominal dimension, green = exact nominal position,
// yellow = acceptable variation, red = out of tolerance
const BLUE = '#2563eb';
const NAVY = '#1e3a8a';
const GREEN = '#16C66A';
const YELLOW = '#FACC15';
const YELLOW_DARK = '#B7860B';
const RED = '#F04444';

const EXT = 1.6; // world-units length of the larger deviation — the other is scaled proportionally
const ZONE_W = 5;
const ZONE_D = 1.6;
const RED_H = 0.9;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

function Label({
  position,
  children,
  opacity = 1,
  color = NAVY,
  size = 13,
  align = 'center',
}: {
  position: [number, number, number];
  children: React.ReactNode;
  opacity?: number;
  color?: string;
  size?: number;
  align?: 'left' | 'center' | 'right';
}) {
  if (opacity < 0.02) return null;
  const tx = align === 'left' ? '0%' : align === 'right' ? '-100%' : '-50%';
  return (
    <Html position={position} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
      <div
        style={{
          transform: `translate(${tx}, -50%)`,
          opacity,
          color,
          fontSize: size,
          fontFamily: 'ui-monospace, monospace',
          fontWeight: 800,
          whiteSpace: 'nowrap',
          textShadow: '0 0 4px #fff, 0 0 4px #fff, 0 0 6px #fff',
          lineHeight: 1.1,
        }}
      >
        {children}
      </div>
    </Html>
  );
}

function Arrow({ dir, length, x, z }: { dir: 1 | -1; length: number; x: number; z: number }) {
  if (length < 0.02) return null;
  const head = Math.min(0.24, length * 0.5);
  const shaft = Math.max(length - head, 0.001);
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, (dir * shaft) / 2, 0]} scale={[1, shaft, 1]}>
        <cylinderGeometry args={[0.04, 0.04, 1, 20]} />
        <meshStandardMaterial color={NAVY} metalness={0.3} roughness={0.4} />
      </mesh>
      <mesh position={[0, dir * (length - head / 2), 0]} rotation={[dir === 1 ? 0 : Math.PI, 0, 0]}>
        <coneGeometry args={[0.1, head, 24]} />
        <meshStandardMaterial color={NAVY} metalness={0.3} roughness={0.4} />
      </mesh>
      {/* moving measurement marker at the tip */}
      <mesh position={[0, dir * length, 0]}>
        <sphereGeometry args={[0.07, 20, 20]} />
        <meshStandardMaterial color="#ffffff" emissive={NAVY} emissiveIntensity={0.5} />
      </mesh>
    </group>
  );
}

interface Props {
  values: ToleranceValues;
  progress: number;
  variant: 'equal' | 'unequal' | 'unilateral' | 'limit';
}

function Scene({ values, progress, variant }: Props) {
  const { upper, lower, nominal } = values;
  const { maxLimit, minLimit, total } = calcTolerance(values);
  const isLimit = variant === 'limit';

  // one shared scale for both directions, so +0.08 / −0.03 are built exactly 8 : 3
  const maxDev = Math.max(upper, lower);
  const scale = maxDev > 0 ? EXT / maxDev : 0;
  const upH = upper * scale;
  const lowH = lower * scale;

  const s = (k: number) => ease(clamp01(progress - (k - 1)));
  const s1 = s(1), s2 = s(2), s3 = s(3), s4 = s(4), s5 = s(5), s6 = s(6), s7 = s(7), s8 = s(8), s9 = s(9);

  const zoneTop = upH * s6;
  const zoneBot = lowH * s6;
  const zoneHeight = Math.max(zoneTop + zoneBot, 0.0001);
  const zoneCenter = (zoneTop - zoneBot) / 2;

  const arrowUpX = -1.3;
  const arrowLowX = 1.3;
  const bracketX = ZONE_W / 2 + 1.4;
  const guideZ = ZONE_D / 2 + 0.02;

  return (
    <>
      <ambientLight intensity={0.9} />
      <directionalLight position={[4, 6, 5]} intensity={1.2} />
      <directionalLight position={[-4, 2, -3]} intensity={0.4} />

      <gridHelper args={[14, 28, '#9db8dd', '#cfdcf0']} position={[0, -2.45, 0]} />

      {/* out-of-tolerance regions (step 7) */}
      {s7 > 0.01 && (
        <>
          <mesh position={[0, upH + RED_H / 2, 0]} scale={[ZONE_W, RED_H, ZONE_D]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshBasicMaterial color={RED} transparent opacity={0.18 * s7} depthWrite={false} />
          </mesh>
          <mesh position={[0, -lowH - RED_H / 2, 0]} scale={[ZONE_W, RED_H, ZONE_D]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshBasicMaterial color={RED} transparent opacity={0.18 * s7} depthWrite={false} />
          </mesh>
          <Label position={[-ZONE_W / 2 + 0.1, upH + RED_H - 0.12, guideZ]} opacity={s7} color="#c62f2f" size={11} align="left">
            OUT OF TOLERANCE (too large)
          </Label>
          <Label position={[-ZONE_W / 2 + 0.1, -lowH - RED_H + 0.12, guideZ]} opacity={s7} color="#c62f2f" size={11} align="left">
            OUT OF TOLERANCE (too small)
          </Label>
        </>
      )}

      {/* tolerance zone (step 6) — grows outward from the nominal line */}
      {s6 > 0.005 && (
        <mesh position={[0, zoneCenter, 0]} scale={[ZONE_W, zoneHeight, ZONE_D]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color={YELLOW} transparent opacity={0.4} depthWrite={false} />
          {s7 > 0.02 && <Edges color={YELLOW_DARK} />}
        </mesh>
      )}
      <Label position={[ZONE_W / 2 - 0.1, zoneTop - 0.14, guideZ]} opacity={s7} color={YELLOW_DARK} size={11} align="right">
        PERMITTED ZONE
      </Label>

      {/* nominal dimension line (step 1) */}
      <mesh position={[-ZONE_W / 2 - 0.5 + ((ZONE_W + 1) / 2) * s1, 0, 0]} scale={[1, Math.max((ZONE_W + 1) * s1, 0.0001), 1]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.035, 0.035, 1, 16]} />
        <meshStandardMaterial color={BLUE} metalness={0.3} roughness={0.4} />
      </mesh>
      <Label position={[-ZONE_W / 2 - 0.5, -0.25, 0]} opacity={s1} color={BLUE} size={11} align="left">
        {isLimit ? 'REFERENCE LINE' : 'NOMINAL LINE'}
      </Label>

      {/* exact nominal marker + value (step 2) */}
      {s2 > 0.01 && (
        <>
          <mesh position={[0, 0, 0]} scale={[1, Math.max(ZONE_W * s2, 0.0001), 1]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.022, 0.022, 1, 12]} />
            <meshStandardMaterial color={GREEN} emissive={GREEN} emissiveIntensity={0.4} />
          </mesh>
          <mesh scale={s2}>
            <sphereGeometry args={[0.12, 28, 28]} />
            <meshStandardMaterial color={GREEN} emissive={GREEN} emissiveIntensity={0.6} />
          </mesh>
          <Label position={[0, 0.34, 0]} opacity={s2} color={BLUE} size={22}>
            {fmt(nominal)} mm
          </Label>
          <Label position={[0, -0.3, 0]} opacity={s2} color="#0d9a52" size={11}>
            {isLimit ? 'MID-SIZE' : 'EXACT NOMINAL'}
          </Label>
        </>
      )}

      {/* equal / different distance guides + d brackets (step 5) */}
      {s5 > 0.01 && (
        <>
          {upH > 0.02 && (
            <Line points={[[arrowUpX, upH, guideZ], [arrowLowX, upH, guideZ]]} color={NAVY} lineWidth={1.2} dashed dashSize={0.12} gapSize={0.09} transparent opacity={0.6 * s5} />
          )}
          {lowH > 0.02 && (
            <Line points={[[arrowUpX, -lowH, guideZ], [arrowLowX, -lowH, guideZ]]} color={NAVY} lineWidth={1.2} dashed dashSize={0.12} gapSize={0.09} transparent opacity={0.6 * s5} />
          )}
          {upH > 0.02 && (
            <>
              <Line points={[[-ZONE_W / 2 + 0.25, 0, guideZ], [-ZONE_W / 2 + 0.25, upH, guideZ]]} color={NAVY} lineWidth={2} transparent opacity={s5} />
              <Label position={[-ZONE_W / 2 + 0.5, upH / 2, guideZ]} opacity={isLimit ? 0 : s5} size={15}>
                {variant === 'unequal' ? 'd₁' : 'd'}
              </Label>
            </>
          )}
          {lowH > 0.02 && (
            <>
              <Line points={[[-ZONE_W / 2 + 0.25, 0, guideZ], [-ZONE_W / 2 + 0.25, -lowH, guideZ]]} color={NAVY} lineWidth={2} transparent opacity={s5} />
              <Label position={[-ZONE_W / 2 + 0.5, -lowH / 2, guideZ]} opacity={isLimit ? 0 : s5} size={15}>
                {variant === 'unequal' ? 'd₂' : 'd'}
              </Label>
            </>
          )}
        </>
      )}

      {/* upper deviation arrow (step 3) */}
      <Arrow dir={1} length={upH * s3} x={arrowUpX} z={0} />
      <Label position={[arrowUpX + 0.28, upH > 0 ? (upH * s3) / 2 : 0.95, 0]} opacity={isLimit ? 0 : s3} size={16} align="left">
        {upper > 0 ? `+${fmt(upper)} mm` : '0 (no variation)'}
      </Label>

      {/* lower deviation arrow (step 4) */}
      <Arrow dir={-1} length={lowH * s4} x={arrowLowX} z={0} />
      <Label position={[arrowLowX + 0.28, lowH > 0 ? -(lowH * s4) / 2 : -0.9, 0]} opacity={isLimit ? 0 : s4} size={16} align="left">
        {lower > 0 ? `−${fmt(lower)} mm` : '0 (no variation)'}
      </Label>

      {/* max / min limit planes (step 8) */}
      {s8 > 0.01 && (
        <>
          <mesh position={[0, upH, 0]} scale={[ZONE_W + 0.6, 0.014, ZONE_D + 0.2]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshBasicMaterial color={YELLOW_DARK} transparent opacity={0.4 * s8} />
          </mesh>
          <mesh position={[0, -lowH, 0]} scale={[ZONE_W + 0.6, 0.014, ZONE_D + 0.2]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshBasicMaterial color={YELLOW_DARK} transparent opacity={0.4 * s8} />
          </mesh>
          <Label position={[ZONE_W / 2 + 0.4, upH + 0.3, 0]} opacity={s8} color={YELLOW_DARK} size={11} align="left">
            {isLimit ? 'UPPER LIMIT' : 'MAX LIMIT'}
          </Label>
          <Label position={[ZONE_W / 2 + 0.4, upH + 0.1, 0]} opacity={s8} size={18} align="left">
            {fmt(maxLimit)} mm
          </Label>
          <Label position={[ZONE_W / 2 + 0.4, -lowH - 0.1, 0]} opacity={s8} color={YELLOW_DARK} size={11} align="left">
            {isLimit ? 'LOWER LIMIT' : 'MIN LIMIT'}
          </Label>
          <Label position={[ZONE_W / 2 + 0.4, -lowH - 0.3, 0]} opacity={s8} size={18} align="left">
            {fmt(minLimit)} mm
          </Label>
        </>
      )}

      {/* total tolerance bracket (step 9) */}
      {s9 > 0.01 && (
        <>
          <mesh position={[bracketX, (upH * s9 - lowH * s9) / 2, 0]} scale={[1, Math.max(upH * s9 + lowH * s9, 0.001), 1]}>
            <cylinderGeometry args={[0.035, 0.035, 1, 16]} />
            <meshStandardMaterial color={RED} emissive={RED} emissiveIntensity={0.3} />
          </mesh>
          <mesh position={[bracketX, upH * s9, 0]} scale={[0.3, 0.035, 0.035]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color={RED} />
          </mesh>
          <mesh position={[bracketX, -lowH * s9, 0]} scale={[0.3, 0.035, 0.035]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color={RED} />
          </mesh>
          <Label position={[bracketX + 0.3, (upH - lowH) / 2 + 0.2, 0]} opacity={s9} color="#c62f2f" size={11} align="left">
            TOTAL TOLERANCE
          </Label>
          <Label position={[bracketX + 0.3, (upH - lowH) / 2 - 0.05, 0]} opacity={s9} size={18} align="left">
            {fmt(total)} mm
          </Label>
        </>
      )}
    </>
  );
}

export default function Tolerance3D({ values, progress, variant }: Props) {
  const { upper, lower } = values;
  const maxDev = Math.max(upper, lower);
  const scale = maxDev > 0 ? EXT / maxDev : 0;
  const isEqualValues = Math.abs(upper - lower) < 1e-9;
  const s5 = ease(clamp01(progress - 4));

  const pill =
    variant === 'limit'
      ? `Lower limit ${fmt(values.nominal - lower)} · Upper limit ${fmt(values.nominal + upper)}`
      : variant === 'unilateral'
      ? upper > 0 && lower === 0
        ? `Positive side only · +${fmt(upper)} / 0`
        : lower > 0 && upper === 0
          ? `Negative side only · 0 / −${fmt(lower)}`
          : `Upper +${fmt(upper)} · Lower −${fmt(lower)}`
      : variant === 'equal' || isEqualValues
      ? `Upper = Lower = ${fmt(upper)} mm · symmetrical`
      : `Upper ${fmt(upper)} ≠ Lower ${fmt(lower)} mm · asymmetrical`;

  return (
    <div className="relative h-[26rem] sm:h-[31rem] w-full">
      <Canvas camera={{ position: [3.0, 0.9, 8.8], fov: 36 }} dpr={[1, 2]}>
        <Suspense fallback={null}>
          <Scene values={values} progress={progress} variant={variant} />
        </Suspense>
        <OrbitControls
          enablePan={false}
          enableZoom={false}
          target={[0.6, 0, 0]}
          minPolarAngle={Math.PI / 3.4}
          maxPolarAngle={Math.PI / 1.9}
          minAzimuthAngle={-Math.PI / 2.6}
          maxAzimuthAngle={Math.PI / 2.6}
        />
      </Canvas>

      <div
        className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border bg-white/95 px-4 py-1.5 text-[12px] sm:text-sm font-mono font-bold text-blue-900 shadow-sm"
        style={{ opacity: s5, borderColor: variant === 'equal' ? GREEN : YELLOW_DARK }}
      >
        {pill}
      </div>
      <div className="pointer-events-none absolute bottom-2 left-3 right-3 flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-[11px] font-mono text-slate-500">
        <span>
          {maxDev > 0
            ? `Deviations magnified for clarity — built proportionally: +${fmt(upper)} : −${fmt(lower)} = ${(upper * scale).toFixed(2)} : ${(lower * scale).toFixed(2)} units`
            : 'Both deviations are 0 — a zero-thickness tolerance zone.'}
        </span>
        <span className="rounded bg-blue-50 border border-blue-100 px-2 py-0.5 font-bold text-blue-700">DRAG TO ORBIT</span>
      </div>
    </div>
  );
}
