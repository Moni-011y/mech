/* Content + configuration for the Specialized Wheelchair 3D showcase.
 * Values are design targets of this teaching project (taken from the chapter's
 * prototype spec), not certified test results. No patent number or grant status
 * is claimed: the work is presented as a patent-oriented development. */

export type PartId =
  | 'frame'
  | 'xbrace'
  | 'seat'
  | 'backrest'
  | 'armrests'
  | 'footrests'
  | 'rearWheels'
  | 'casters'
  | 'brakes'
  | 'antiTip';

export interface PartInfo {
  id: PartId;
  ref: string; // patent-drawing style reference numeral
  name: string;
  role: string;
  material: string;
  spec: { k: string; v: string }[];
}

export const PARTS: PartInfo[] = [
  {
    id: 'frame',
    ref: '10',
    name: 'Tubular Side Frames',
    role: 'Left and right load-bearing side frames carry the seat, wheels and casters, and hold the axle and caster housings in alignment.',
    material: 'Aluminium 6061-T6 tube, 1.5 mm wall',
    spec: [
      { k: 'Tube Ø', v: '25.4 mm' },
      { k: 'Joints', v: 'TIG-welded gussets' },
      { k: 'Finish', v: 'Hard anodised' },
    ],
  },
  {
    id: 'xbrace',
    ref: '16',
    name: 'Foldable X-Linkage',
    role: 'Scissor cross-brace with a central pivot. Lifting the seat rails closes the scissor and draws both side frames together for transport.',
    material: 'Aluminium 6061-T6 + stainless pivot pin',
    spec: [
      { k: 'Pivot', v: 'Ø10 mm SS pin, nylon bush' },
      { k: 'Operation', v: 'Tool-free, one motion' },
      { k: 'Lock', v: 'Seat rails seat in saddle clips' },
    ],
  },
  {
    id: 'seat',
    ref: '22',
    name: 'Ergonomic Seat',
    role: 'Tensioned seat panel with a contoured cushion, so load spreads evenly and pressure under the thighs stays low.',
    material: 'Breathable nylon sling + HR foam cushion',
    spec: [
      { k: 'Seat width', v: '420 mm' },
      { k: 'Seat depth', v: '420 mm' },
      { k: 'Seat height', v: '≈ 500 mm' },
    ],
  },
  {
    id: 'backrest',
    ref: '18',
    name: 'Ergonomic Backrest',
    role: 'Backrest upholstery between the rear canes, with lumbar support and push handles for an attendant.',
    material: 'Padded nylon + foam lumbar insert',
    spec: [
      { k: 'Back height', v: '≈ 420 mm above seat' },
      { k: 'Recline', v: '≈ 8° rearward' },
      { k: 'Handles', v: 'Ergonomic foam grips' },
    ],
  },
  {
    id: 'armrests',
    ref: '24',
    name: 'Armrests',
    role: 'Desk-length armrests support the forearms and give a firm push-off point when the user transfers in or out.',
    material: 'Aluminium post + PU foam pad',
    spec: [
      { k: 'Pad length', v: '≈ 280 mm' },
      { k: 'Height above seat', v: '≈ 220 mm' },
      { k: 'Mount', v: 'Socket on side frame' },
    ],
  },
  {
    id: 'footrests',
    ref: '26',
    name: 'Adjustable Footrests',
    role: 'Hangers with flip-up footplates. Footplate height adjusts to the user\'s leg length, and the plates fold up for transfers and folding.',
    material: 'Aluminium hanger + glass-filled nylon plate',
    spec: [
      { k: 'Adjustment', v: '± 40 mm (model range)' },
      { k: 'Footplate', v: 'Flip-up hinge' },
      { k: 'Angle', v: '≈ 70° hanger' },
    ],
  },
  {
    id: 'rearWheels',
    ref: '12',
    name: 'Rear Drive Wheels',
    role: 'Large self-propelling wheels with spokes and push handrims. They carry most of the load at the rear axle.',
    material: 'Alloy rim, SS spokes, pneumatic tyre',
    spec: [
      { k: 'Diameter', v: '24" (≈ 610 mm)' },
      { k: 'Spokes', v: '24, crossed lacing' },
      { k: 'Axle', v: 'Quick-release' },
    ],
  },
  {
    id: 'casters',
    ref: '14',
    name: 'Front Swivel Casters',
    role: 'Casters swivel 360° about a vertical stem. The trail offset makes the wheel self-align with the direction of travel for easy steering.',
    material: 'Alloy fork, PU tyre, sealed bearings',
    spec: [
      { k: 'Wheel Ø', v: '≈ 190 mm' },
      { k: 'Swivel', v: '360°' },
      { k: 'Trail', v: '≈ 40 mm' },
    ],
  },
  {
    id: 'brakes',
    ref: '20',
    name: 'Wheel Locks',
    role: 'Lever-operated locks press on the rear tyres to hold the chair still during transfers.',
    material: 'Steel linkage + rubber-tipped lever',
    spec: [
      { k: 'Type', v: 'Push-to-lock toggle' },
      { k: 'Reach', v: 'Within armrest range' },
      { k: 'Action', v: 'Single-hand' },
    ],
  },
  {
    id: 'antiTip',
    ref: '28',
    name: 'Anti-Tip Stabilisers',
    role: 'Small rear rollers behind the drive wheels. They limit backward tipping when the chair climbs a slope or a kerb.',
    material: 'Steel tube + PU roller',
    spec: [
      { k: 'Ground gap', v: '≈ 40 mm' },
      { k: 'Position', v: 'Behind axle' },
      { k: 'Roller Ø', v: '≈ 50 mm' },
    ],
  },
];

export const PART_BY_ID = Object.fromEntries(PARTS.map((p) => [p.id, p])) as Record<PartId, PartInfo>;

export interface FeatureInfo {
  id: string;
  title: string;
  icon: 'frame' | 'seat' | 'wheel' | 'innovation' | 'access' | 'safety' | 'material' | 'mfg';
  summary: string;
  detail: string;
  points: string[];
  parts: PartId[];
  explode?: boolean;
  runDemo?: boolean;
}

export const FEATURES: FeatureInfo[] = [
  {
    id: 'structure',
    title: 'Structural Frame Design',
    icon: 'frame',
    summary: 'Two welded tubular side frames joined by a folding cross-brace.',
    detail:
      'Each side frame forms a closed triangle from the rear cane, the lower rail and the front post, so the seat load travels straight down to the axle and the caster stem. The X-linkage ties the two sides together and still lets them fold.',
    points: ['Triangulated load paths', 'Axle plate welded to the rear cane', 'Saddle clips locate the seat rails'],
    parts: ['frame', 'xbrace'],
  },
  {
    id: 'seating',
    title: 'Ergonomic Seating System',
    icon: 'seat',
    summary: 'Seat, backrest and armrests sized around a neutral sitting posture.',
    detail:
      'The seat height, seat depth and backrest recline keep the hips, knees and ankles near 90°. Armrests at elbow height ease the shoulders, and the backrest lumbar support keeps the spine in its natural curve.',
    points: ['≈ 500 mm seat height', '≈ 8° backrest recline', 'Pressure-distributing cushion'],
    parts: ['seat', 'backrest', 'armrests'],
  },
  {
    id: 'wheels',
    title: 'Wheel and Steering Mechanism',
    icon: 'wheel',
    summary: '24" rear drive wheels with push handrims, plus 360° front casters.',
    detail:
      'The large rear wheels give good push leverage and roll easily over small bumps. Each caster\'s stem axis sits ahead of its wheel contact point (trail), so the casters self-align and the user steers by pushing the handrims at different speeds.',
    points: ['Spoked wheels with handrims', 'Trail offset for self-centring', 'Sealed cartridge bearings'],
    parts: ['rearWheels', 'casters'],
  },
  {
    id: 'innovation',
    title: 'Mechanical Innovation',
    icon: 'innovation',
    summary: 'A scissor X-linkage that folds the frame width in one motion.',
    detail:
      'The central pivot constrains both cross members. When the user lifts the seat rails, the scissor closes and both side frames slide inward together, and the footplates flip up out of the way. The demo above plays the full sequence.',
    points: ['Single pivot, no tools', 'Side frames stay parallel', 'Footplates flip clear'],
    parts: ['xbrace', 'seat'],
    runDemo: true,
  },
  {
    id: 'access',
    title: 'User Accessibility',
    icon: 'access',
    summary: 'Transfers, reach and fit for users of different builds.',
    detail:
      'Flip-up footplates clear the floor in front of the seat for side and front transfers. Footplate height adjusts to leg length, and the wheel locks and handrims are within the reach of a seated user.',
    points: ['Height-adjustable footplates', 'Locks within easy reach', 'Clear transfer zone'],
    parts: ['footrests', 'armrests', 'brakes'],
  },
  {
    id: 'safety',
    title: 'Safety and Stability',
    icon: 'safety',
    summary: 'Wide wheelbase, wheel locks and rear anti-tip rollers.',
    detail:
      'The combined centre of gravity sits ahead of the rear axle and inside the wheelbase. Anti-tip rollers behind the axle catch the chair before it can tip backwards, and wheel locks hold it still during transfers.',
    points: ['Anti-tip rollers behind the axle', 'Positive wheel locks', 'Low centre of gravity'],
    parts: ['antiTip', 'brakes', 'rearWheels'],
  },
  {
    id: 'material',
    title: 'Material Selection',
    icon: 'material',
    summary: 'Light, corrosion-resistant alloys and breathable textiles.',
    detail:
      'Aluminium 6061-T6 gives a good strength-to-weight ratio and welds well. Stainless steel is used for the pins and spokes for wear and corrosion resistance. The upholstery is breathable nylon that is easy to clean.',
    points: ['Al 6061-T6 frame', 'Stainless pins and spokes', 'Breathable nylon upholstery'],
    parts: ['frame', 'rearWheels', 'seat'],
  },
  {
    id: 'mfg',
    title: 'Manufacturing and Assembly',
    icon: 'mfg',
    summary: 'Modular sub-assemblies joined with standard fasteners.',
    detail:
      'The frames are CNC tube-bent and TIG-welded. Wheels, casters, footrests, armrests and upholstery bolt on as separate modules, which keeps assembly simple and makes parts easy to service. Selecting this card opens the exploded view.',
    points: ['CNC bending + TIG welding', 'Bolt-on modules', 'Quick-release wheels'],
    parts: ['frame', 'rearWheels', 'casters', 'footrests', 'armrests', 'seat', 'backrest'],
    explode: true,
  },
];

export interface DemoStep {
  key: string;
  title: string;
  caption: string;
  start: number;
  end: number;
}

/** Innovation demonstration timeline (seconds). Every step finishes its motion before the next begins. */
export const DEMO_STEPS: DemoStep[] = [
  { key: 'normal', title: 'Normal configuration', caption: 'The complete, fully assembled wheelchair, ready for use.', start: 0, end: 4 },
  { key: 'highlight', title: 'Highlight the mechanism', caption: 'The folding X-linkage under the seat. Two cross members share one central pivot pin.', start: 4, end: 8 },
  { key: 'fold', title: 'Mechanism in motion', caption: 'Lifting the seat rails closes the scissor. Both side frames slide inward together and the footplates flip up.', start: 8, end: 14 },
  { key: 'benefit', title: 'Accessibility benefit', caption: 'Folded: much narrower, so it fits a car boot or a doorway and is easier to carry.', start: 14, end: 19 },
  { key: 'restore', title: 'Return to assembled', caption: 'Pressing the seat rails down re-opens the frame into a rigid, ready-to-use wheelchair.', start: 19, end: 26 },
];

export const DEMO_DURATION = DEMO_STEPS[DEMO_STEPS.length - 1].end;

const cl = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, t: number) => {
  const x = cl((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};

/** fold amount (0 open → 1 folded) at demo time t */
export function demoFold(t: number) {
  return smooth(8.6, 13.2, t) - smooth(19.4, 23.4, t);
}

/** 0–1 emphasis on the mechanism (others ghosted) */
export function demoGhost(t: number) {
  return smooth(4.2, 5.2, t) - 0.6 * smooth(8.2, 9, t) - 0.4 * smooth(19.4, 20.6, t);
}

export function demoStepAt(t: number) {
  const i = DEMO_STEPS.findIndex((s) => t < s.end);
  return i === -1 ? DEMO_STEPS.length - 1 : i;
}

/* geometry constants (metres) shared by the model and the UI read-outs */
export const OPEN_HALF_WIDTH = 0.235;
export const FOLDED_HALF_WIDTH = 0.075;
export const WHEEL_OUTSET = 0.06; // centre of side frame to tyre centre
export const TYRE_HALF = 0.016;

export function overallWidthMm(fold: number) {
  const w = OPEN_HALF_WIDTH + (FOLDED_HALF_WIDTH - OPEN_HALF_WIDTH) * fold;
  return Math.round((w + WHEEL_OUTSET + TYRE_HALF) * 2 * 1000);
}
