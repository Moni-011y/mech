import { calcTolerance, fmt, type ToleranceValues } from './bilateralMath';

export const TOTAL_STEPS = 9;

export const EQUAL_STEP_CAPTIONS = [
  'Press Play to start the animation.',
  '1 · Draw the horizontal nominal dimension line.',
  '2 · Mark the nominal value at the exact nominal position.',
  '3 · The upper deviation arrow rises to the positive deviation.',
  '4 · The lower deviation arrow drops to the negative deviation.',
  '5 · Both arrows travel the same distance from the nominal line.',
  '6 · The symmetrical tolerance zone expands on both sides.',
  '7 · The permitted zone is highlighted; everything outside is out of tolerance.',
  '8 · The maximum and minimum limits are marked.',
  '9 · Total tolerance = upper deviation + lower deviation.',
];

export const UNEQUAL_STEP_CAPTIONS = [
  'Press Play to start the animation.',
  '1 · Draw the nominal dimension line.',
  '2 · Mark the nominal position at the centre.',
  '3 · The upper deviation arrow rises to the positive deviation.',
  '4 · The lower deviation arrow drops to the (smaller / different) negative deviation.',
  '5 · The two deviations are different — compare the arrow lengths.',
  '6 · The tolerance zone expands asymmetrically.',
  '7 · The permitted zone is highlighted; everything outside is out of tolerance.',
  '8 · The maximum and minimum limits are marked.',
  '9 · Total tolerance = upper deviation + lower deviation.',
];

// palette: blue = nominal dimension, green = exact nominal position,
// yellow = acceptable variation, red = out of tolerance
const BLUE = '#2563eb';
const NAVY = '#1e3a8a';
const GREEN = '#16C66A';
const YELLOW = '#FACC15';
const YELLOW_DARK = '#B7860B';
const RED = '#F04444';

const W = 1000;
const H = 480;
const Y0 = 240;
const EXT = 130; // pixel length of the larger deviation — the other is scaled proportionally

const LINE_X1 = 70;
const LINE_X2 = 690;
const ZONE_X1 = 130;
const ZONE_X2 = 630;
const CX = 380;
const UP_X = 230;
const LOW_X = 530;
const BRACKET_X = 880;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

interface Props {
  values: ToleranceValues;
  progress: number;
  variant: 'equal' | 'unequal';
}

export default function ToleranceSvg({ values, progress, variant }: Props) {
  const { nominal, upper, lower } = values;
  const { maxLimit, minLimit, total } = calcTolerance(values);

  // one shared px-per-mm scale for both directions, so +0.08 / −0.03 are drawn exactly 8 : 3
  const maxDev = Math.max(upper, lower);
  const scale = maxDev > 0 ? EXT / maxDev : 0;
  const upPx = upper * scale;
  const lowPx = lower * scale;
  const yU = Y0 - upPx;
  const yL = Y0 + lowPx;

  const s = (k: number) => ease(clamp01(progress - (k - 1)));
  const s1 = s(1), s2 = s(2), s3 = s(3), s4 = s(4), s5 = s(5), s6 = s(6), s7 = s(7), s8 = s(8), s9 = s(9);

  const isEqualValues = Math.abs(upper - lower) < 1e-9;

  const halo = { paintOrder: 'stroke', stroke: '#ffffff', strokeWidth: 5, strokeLinejoin: 'round' } as const;

  const pill =
    variant === 'equal' || isEqualValues
      ? `Upper = Lower = ${fmt(upper)} mm  ·  symmetrical`
      : `Upper ${fmt(upper)} ≠ Lower ${fmt(lower)} mm  ·  asymmetrical`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none" role="img" aria-label={`${variant === 'equal' ? 'Equal' : 'Unequal'} bilateral tolerance animation`}>
      <defs>
        <pattern id={`grid-${variant}`} width="25" height="25" patternUnits="userSpaceOnUse">
          <path d="M 25 0 L 0 0 0 25" fill="none" stroke="#dbe7f7" strokeWidth="1" />
        </pattern>
        <filter id={`glow-${variant}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="5" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <rect x="0" y="0" width={W} height={H} rx="18" fill="#f7faff" />
      <rect x="0" y="0" width={W} height={H} rx="18" fill={`url(#grid-${variant})`} />

      {/* comparison pill (step 5) */}
      <g opacity={s5}>
        <rect x={CX - 190} y={14} width={380} height={30} rx={15} fill="#ffffff" stroke={variant === 'equal' ? GREEN : YELLOW_DARK} strokeWidth="1.5" />
        <text x={CX} y={34} textAnchor="middle" fontSize="14" fontWeight="700" fill={NAVY} fontFamily="monospace">{pill}</text>
      </g>

      {/* out-of-tolerance regions (step 7) */}
      <g opacity={s7}>
        <rect x={ZONE_X1} y={62} width={ZONE_X2 - ZONE_X1} height={Math.max(0, yU - 62)} fill={RED} opacity="0.16" />
        <rect x={ZONE_X1} y={yL} width={ZONE_X2 - ZONE_X1} height={Math.max(0, 418 - yL)} fill={RED} opacity="0.16" />
        <text x={ZONE_X1 + 12} y={Math.max(78, yU - 10)} fontSize="12" fontWeight="700" fill="#c62f2f" fontFamily="monospace">OUT OF TOLERANCE (too large)</text>
        <text x={ZONE_X1 + 12} y={Math.min(412, yL + 20)} fontSize="12" fontWeight="700" fill="#c62f2f" fontFamily="monospace">OUT OF TOLERANCE (too small)</text>
      </g>

      {/* tolerance zone (step 6) — grows outward from the nominal line, upper and lower sides independently */}
      <rect
        x={ZONE_X1}
        y={Y0 - upPx * s6}
        width={ZONE_X2 - ZONE_X1}
        height={upPx * s6 + lowPx * s6}
        fill={YELLOW}
        opacity="0.42"
      />
      <rect
        x={ZONE_X1}
        y={Y0 - upPx * s6}
        width={ZONE_X2 - ZONE_X1}
        height={upPx * s6 + lowPx * s6}
        fill="none"
        stroke={YELLOW_DARK}
        strokeWidth="3"
        opacity={s7}
        filter={`url(#glow-${variant})`}
      />
      <text x={ZONE_X2 - 12} y={yU + 20} textAnchor="end" fontSize="12" fontWeight="700" fill={YELLOW_DARK} fontFamily="monospace" opacity={s7}>
        PERMITTED ZONE
      </text>

      {/* nominal dimension line (step 1) */}
      <line x1={LINE_X1} y1={Y0} x2={LINE_X1 + (LINE_X2 - LINE_X1) * s1} y2={Y0} stroke={BLUE} strokeWidth="3.5" strokeLinecap="round" />
      <line x1={LINE_X1} y1={Y0 - 10} x2={LINE_X1} y2={Y0 + 10} stroke={BLUE} strokeWidth="3" opacity={s1} />
      <line x1={LINE_X2} y1={Y0 - 10} x2={LINE_X2} y2={Y0 + 10} stroke={BLUE} strokeWidth="3" opacity={s1 >= 0.99 ? 1 : 0} />
      <text x={LINE_X1} y={Y0 + 28} fontSize="12" fontWeight="700" fill={BLUE} fontFamily="monospace" opacity={s1}>NOMINAL LINE</text>

      {/* nominal value + exact nominal marker (step 2) */}
      <g opacity={s2}>
        <line x1={ZONE_X1} y1={Y0} x2={ZONE_X2} y2={Y0} stroke={GREEN} strokeWidth="4" strokeLinecap="round" opacity="0.9" />
        <circle cx={CX} cy={Y0} r={14 * s2} fill={GREEN} opacity="0.25" />
        <circle cx={CX} cy={Y0} r={8 * s2} fill={GREEN} stroke="#ffffff" strokeWidth="2.5" />
        <text x={CX} y={Y0 - 22} textAnchor="middle" fontSize="26" fontWeight="800" fill={BLUE} fontFamily="monospace" style={halo}>
          {fmt(nominal)} mm
        </text>
        <text x={CX} y={Y0 + 34} textAnchor="middle" fontSize="12" fontWeight="700" fill="#0d9a52" fontFamily="monospace" style={halo}>
          EXACT NOMINAL
        </text>
      </g>

      {/* equal-distance / different-distance guides (step 5) */}
      <g opacity={s5}>
        {upPx > 1 && <line x1={UP_X} y1={yU} x2={LOW_X} y2={yU} stroke={NAVY} strokeWidth="1.5" strokeDasharray="6 5" opacity="0.6" />}
        {lowPx > 1 && <line x1={UP_X} y1={yL} x2={LOW_X} y2={yL} stroke={NAVY} strokeWidth="1.5" strokeDasharray="6 5" opacity="0.6" />}
        {/* d₁ / d₂ distance brackets, drawn to the same scale as the arrows */}
        {upPx > 1 && (
          <g>
            <line x1={172} y1={yU} x2={172} y2={Y0} stroke={NAVY} strokeWidth="2" />
            <line x1={164} y1={yU} x2={180} y2={yU} stroke={NAVY} strokeWidth="2" />
            <line x1={164} y1={Y0} x2={180} y2={Y0} stroke={NAVY} strokeWidth="2" />
            <text x={186} y={Y0 - upPx / 2 + 5} fontSize="14" fontWeight="800" fill={NAVY} fontFamily="monospace" style={halo}>
              {variant === 'equal' ? 'd' : 'd₁'}
            </text>
          </g>
        )}
        {lowPx > 1 && (
          <g>
            <line x1={172} y1={Y0} x2={172} y2={yL} stroke={NAVY} strokeWidth="2" />
            <line x1={164} y1={yL} x2={180} y2={yL} stroke={NAVY} strokeWidth="2" />
            <text x={186} y={Y0 + lowPx / 2 + 5} fontSize="14" fontWeight="800" fill={NAVY} fontFamily="monospace" style={halo}>
              {variant === 'equal' ? 'd' : 'd₂'}
            </text>
          </g>
        )}
      </g>

      {/* upper deviation arrow (step 3) */}
      {upPx > 1 && (
        <g>
          <line x1={UP_X} y1={Y0} x2={UP_X} y2={Y0 - upPx * s3 + (s3 > 0.05 ? 9 : 0)} stroke={NAVY} strokeWidth="3.5" strokeLinecap="round" />
          <polygon
            points={`${UP_X},${Y0 - upPx * s3} ${UP_X - 8},${Y0 - upPx * s3 + 15} ${UP_X + 8},${Y0 - upPx * s3 + 15}`}
            fill={NAVY}
            opacity={s3 > 0.02 ? 1 : 0}
          />
          <circle cx={UP_X} cy={Y0 - upPx * s3} r="5" fill="#ffffff" stroke={NAVY} strokeWidth="2.5" opacity={s3 > 0.02 ? 1 : 0} />
          <text x={UP_X + 16} y={Y0 - (upPx * s3) / 2 + 5} fontSize="17" fontWeight="800" fill={NAVY} fontFamily="monospace" opacity={s3} style={halo}>
            +{fmt(upper)} mm
          </text>
        </g>
      )}

      {/* lower deviation arrow (step 4) */}
      {lowPx > 1 && (
        <g>
          <line x1={LOW_X} y1={Y0} x2={LOW_X} y2={Y0 + lowPx * s4 - (s4 > 0.05 ? 9 : 0)} stroke={NAVY} strokeWidth="3.5" strokeLinecap="round" />
          <polygon
            points={`${LOW_X},${Y0 + lowPx * s4} ${LOW_X - 8},${Y0 + lowPx * s4 - 15} ${LOW_X + 8},${Y0 + lowPx * s4 - 15}`}
            fill={NAVY}
            opacity={s4 > 0.02 ? 1 : 0}
          />
          <circle cx={LOW_X} cy={Y0 + lowPx * s4} r="5" fill="#ffffff" stroke={NAVY} strokeWidth="2.5" opacity={s4 > 0.02 ? 1 : 0} />
          <text x={LOW_X + 16} y={Y0 + (lowPx * s4) / 2 + 5} fontSize="17" fontWeight="800" fill={NAVY} fontFamily="monospace" opacity={s4} style={halo}>
            −{fmt(lower)} mm
          </text>
        </g>
      )}

      {/* max / min limits (step 8) */}
      <g opacity={s8}>
        <line x1={ZONE_X1 - 10} y1={yU} x2={BRACKET_X} y2={yU} stroke={YELLOW_DARK} strokeWidth="2" strokeDasharray="8 5" />
        <line x1={ZONE_X1 - 10} y1={yL} x2={BRACKET_X} y2={yL} stroke={YELLOW_DARK} strokeWidth="2" strokeDasharray="8 5" />
        <text x={ZONE_X2 + 20} y={yU - 8} fontSize="12" fontWeight="700" fill={YELLOW_DARK} fontFamily="monospace">MAX LIMIT</text>
        <text x={ZONE_X2 + 20} y={yU - 26} fontSize="19" fontWeight="800" fill={NAVY} fontFamily="monospace">{fmt(maxLimit)} mm</text>
        <text x={ZONE_X2 + 20} y={yL + 18} fontSize="12" fontWeight="700" fill={YELLOW_DARK} fontFamily="monospace">MIN LIMIT</text>
        <text x={ZONE_X2 + 20} y={yL + 38} fontSize="19" fontWeight="800" fill={NAVY} fontFamily="monospace">{fmt(minLimit)} mm</text>
      </g>

      {/* total tolerance bracket (step 9) */}
      <g opacity={s9}>
        <line x1={BRACKET_X} y1={Y0 - ((Y0 - yU) * s9)} x2={BRACKET_X} y2={Y0 + (yL - Y0) * s9} stroke={RED} strokeWidth="3" />
        <line x1={BRACKET_X - 9} y1={Y0 - ((Y0 - yU) * s9)} x2={BRACKET_X + 9} y2={Y0 - ((Y0 - yU) * s9)} stroke={RED} strokeWidth="3" />
        <line x1={BRACKET_X - 9} y1={Y0 + (yL - Y0) * s9} x2={BRACKET_X + 9} y2={Y0 + (yL - Y0) * s9} stroke={RED} strokeWidth="3" />
        <text x={BRACKET_X + 14} y={Y0 - 4} fontSize="12" fontWeight="700" fill="#c62f2f" fontFamily="monospace">TOTAL</text>
        <text x={BRACKET_X + 14} y={Y0 + 12} fontSize="12" fontWeight="700" fill="#c62f2f" fontFamily="monospace">TOLERANCE</text>
        <text x={BRACKET_X + 14} y={Y0 + 34} fontSize="19" fontWeight="800" fill={NAVY} fontFamily="monospace">{fmt(total)} mm</text>
      </g>

      {/* scale note */}
      <text x={20} y={H - 16} fontSize="12" fill="#64748b" fontFamily="monospace">
        {maxDev > 0
          ? `Deviations magnified for clarity — drawn proportionally: +${fmt(upper)} : −${fmt(lower)} = ${upPx.toFixed(0)} px : ${lowPx.toFixed(0)} px`
          : 'Both deviations are 0 — a zero-width tolerance zone.'}
      </text>
    </svg>
  );
}
