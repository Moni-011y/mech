export type CategoryId = 'form' | 'profile' | 'orientation' | 'runout' | 'location';

export interface SymbolContent {
  id: string; // also the GdtSymbolSvg name and the route slug
  name: string;
  category: CategoryId;
  short: string;
  definition: string;
  purpose: string;
  howItWorks: string;
  zone: string;
  example: string;
  applications: string[];
  keyPoints: string[];
  animation: string[]; // what the 3D animation demonstrates
  fcf: { tol: string; diameter: boolean; datums: string[]; note?: string };
  datumNote?: string;
  range: { tol: number; tolMax: number; dev: number; devMax: number };
  camera: [number, number, number];
}

export interface CategoryContent {
  id: CategoryId;
  letter: string;
  title: string;
  blurb: string;
  needsDatum: string;
}

// display order: Form → Profile → Orientation → Runout → Location
export const CATEGORIES: CategoryContent[] = [
  {
    id: 'form',
    letter: 'A',
    title: 'Form Tolerances',
    blurb: 'Control the shape of an individual feature. No datum reference is required.',
    needsDatum: 'No datum',
  },
  {
    id: 'profile',
    letter: 'B',
    title: 'Profile Tolerances',
    blurb: 'Control a line or surface relative to its true (basic) profile. Datums are optional.',
    needsDatum: 'Datum optional',
  },
  {
    id: 'orientation',
    letter: 'C',
    title: 'Orientation Tolerances',
    blurb: 'Control the angle of a feature relative to a datum.',
    needsDatum: 'Datum required',
  },
  {
    id: 'runout',
    letter: 'D',
    title: 'Runout Tolerances',
    blurb: 'Control variation of rotating features measured around a datum axis.',
    needsDatum: 'Datum axis required',
  },
  {
    id: 'location',
    letter: 'E',
    title: 'Location Tolerances',
    blurb: 'Control where a feature sits relative to the specified datums.',
    needsDatum: 'Datum required',
  },
];

const SYMBOL_LIST: SymbolContent[] = [
  // ───────────── FORM ─────────────
  {
    id: 'straightness',
    name: 'Straightness',
    category: 'form',
    short: 'How straight a line element or axis must be.',
    definition:
      'Straightness controls how much a line element or axis can deviate from a theoretically perfect straight line.',
    purpose:
      'Ensures that a surface line or cylindrical axis remains straight within the specified tolerance.',
    howItWorks:
      'The inspector checks that every point of the line element (or the derived axis) lies between two boundaries. When the tolerance is applied to an axis, the diameter symbol ⌀ turns the zone into a cylinder.',
    zone: 'Two parallel lines (or a cylinder when ⌀ is used) separated by the tolerance value, enclosing the whole line element or axis.',
    example:
      'A Ø25 transmission shaft must slide through two bearings. Its axis must stay straight within 0.10 mm over the full length, even though its diameter is within size limits.',
    applications: ['Transmission shafts', 'Guide rods and pins', 'Hydraulic piston rods', 'Machine tool slideways'],
    keyPoints: [
      'A form control — it needs no datum.',
      'Applied to a surface line element or to a derived median line (axis).',
      'A part can be within its size limits and still fail straightness.',
      'The tolerance must be smaller than the size tolerance when applied to a surface line.',
    ],
    animation: [
      'A realistic cylindrical shaft with its theoretically perfect straight centerline.',
      'The centerline bends gradually.',
      'Two parallel boundary lines show the tolerance zone and the maximum permitted deviation.',
      'The shaft changes colour from acceptable to unacceptable when the deviation exceeds the tolerance.',
    ],
    fcf: { tol: '0.10', diameter: false, datums: [] },
    range: { tol: 0.1, tolMax: 0.3, dev: 0.06, devMax: 0.4 },
    camera: [0, 1.6, 9],
  },
  {
    id: 'flatness',
    name: 'Flatness',
    category: 'form',
    short: 'How flat a surface must be.',
    definition: 'Flatness controls how much a surface can deviate from a perfectly flat plane.',
    purpose: 'Ensures proper contact between mating surfaces.',
    howItWorks:
      'Every point of the surface must lie between two parallel planes. The planes are not tied to any datum — they simply float to enclose the surface with the smallest possible gap.',
    zone: 'Two parallel planes separated by the tolerance value that enclose the entire surface.',
    example:
      'The sealing face of a gearbox cover must be flat within 0.05 mm so that the gasket seals evenly and oil cannot leak.',
    applications: ['Gasket and sealing faces', 'Machine tables and surface plates', 'Mounting flanges', 'Cylinder-head faces'],
    keyPoints: [
      'A form control — it needs no datum.',
      'Flatness must be smaller than the size tolerance of the feature.',
      'It controls the whole surface, not just a single line.',
      'A bulged or warped surface fails even if its thickness is correct.',
    ],
    animation: [
      'A realistic rectangular metal plate that starts perfectly flat.',
      'A small bulge gradually develops on the top surface.',
      'Two parallel planes enclose the entire surface and show the permitted variation.',
      'The plate changes colour when the bulge exceeds the tolerance.',
    ],
    fcf: { tol: '0.10', diameter: false, datums: [] },
    range: { tol: 0.1, tolMax: 0.3, dev: 0.06, devMax: 0.4 },
    camera: [4.2, 3.4, 6.2],
  },
  {
    id: 'circularity',
    name: 'Circularity / Roundness',
    category: 'form',
    short: 'How round a cross-section must be.',
    definition: 'Circularity controls how much a circular cross-section can deviate from a perfect circle.',
    purpose: 'Ensures accurate circular shape in shafts, holes, and cylindrical components.',
    howItWorks:
      'At every cross-section taken perpendicular to the axis, the profile must lie between two concentric circles. Each section is judged on its own.',
    zone: 'Two concentric circles in the cross-section plane, whose radial separation equals the tolerance value.',
    example:
      'A bearing journal measures the same diameter in two directions but is slightly lobed (oval). Circularity catches the lobing that a micrometer misses.',
    applications: ['Bearing journals', 'Piston and cylinder bores', 'Shaft seal seats', 'Rolling-element races'],
    keyPoints: [
      'A form control — it needs no datum.',
      'Applies to one cross-section at a time (2D control).',
      'Lobing (egg-shaped or three-lobed sections) fails circularity.',
      'Circularity must be within the size tolerance.',
    ],
    animation: [
      'A rotating cylindrical shaft.',
      'A highlighted cross-section shows the distorted circular profile.',
      'Two concentric circles represent the tolerance zone.',
      'The profile turns red when it touches outside the zone.',
    ],
    fcf: { tol: '0.05', diameter: false, datums: [] },
    range: { tol: 0.05, tolMax: 0.2, dev: 0.03, devMax: 0.3 },
    camera: [3.4, 2.2, 5.6],
  },
  {
    id: 'cylindricity',
    name: 'Cylindricity',
    category: 'form',
    short: 'How accurate the whole cylindrical surface must be.',
    definition:
      'Cylindricity controls the entire cylindrical surface, ensuring that all points remain within two coaxial cylindrical boundaries.',
    purpose: 'Ensures the accuracy of cylindrical components.',
    howItWorks:
      'Every point on the cylindrical surface must lie between two coaxial cylinders. It combines circularity, straightness and taper into one control.',
    zone: 'Two coaxial cylinders whose radial separation equals the tolerance value, enclosing the full surface.',
    example:
      'A hydraulic piston must fit its bore along the entire length. Cylindricity of 0.05 mm limits bending, taper and lobing together.',
    applications: ['Hydraulic pistons', 'Precision bores', 'Bearing seats', 'Spindle journals'],
    keyPoints: [
      'A form control — it needs no datum.',
      'A 3D control: it covers the whole surface, not a single section.',
      'It is the strictest form control for a cylinder.',
      'It automatically limits circularity, straightness and taper.',
    ],
    animation: [
      'A realistic cylindrical shaft with two coaxial cylindrical tolerance boundaries.',
      'The surface deforms slightly along its length and around its circumference.',
      'The entire cylindrical surface is highlighted.',
      'The shaft must stay inside the cylindrical zone to pass.',
    ],
    fcf: { tol: '0.05', diameter: false, datums: [] },
    range: { tol: 0.05, tolMax: 0.2, dev: 0.03, devMax: 0.3 },
    camera: [4.4, 2.6, 9.4],
  },

  // ───────────── ORIENTATION ─────────────
  {
    id: 'parallelism',
    name: 'Parallelism',
    category: 'orientation',
    short: 'How parallel a feature must be to a datum.',
    definition:
      'Parallelism controls the orientation of a surface, axis, or center plane relative to a datum.',
    purpose: 'Ensures that two features remain parallel within a specified tolerance.',
    howItWorks:
      'The toleranced surface must lie between two planes that are parallel to the datum and separated by the tolerance value.',
    zone: 'Two parallel planes, parallel to the datum plane, separated by the tolerance value.',
    example:
      'The top face of a machine base must be parallel to its mounting face within 0.10 mm so that a rail mounted on it runs level.',
    applications: ['Machine bases and tables', 'Guide rails', 'Press plates', 'Mating bearing housings'],
    keyPoints: [
      'An orientation control — it needs a datum.',
      'It also limits the flatness of the surface.',
      'The zone is fixed in orientation to the datum but may float in position.',
      'A tilted surface fails even when the thickness is within limits.',
    ],
    animation: [
      'A rectangular block with a datum base surface and its datum reference plane.',
      'The upper surface gradually tilts.',
      'Two parallel tolerance planes show the allowed zone.',
      'The block changes colour between acceptable and unacceptable.',
    ],
    fcf: { tol: '0.10', diameter: false, datums: ['A'] },
    range: { tol: 0.1, tolMax: 0.3, dev: 0.06, devMax: 0.4 },
    camera: [4.4, 3.4, 6],
  },
  {
    id: 'perpendicularity',
    name: 'Perpendicularity',
    category: 'orientation',
    short: 'How close to exactly 90° a feature must be.',
    definition:
      'Perpendicularity controls how close a surface, axis, or center plane is to exactly 90 degrees relative to a datum.',
    purpose: 'Ensures accurate right-angle relationships between components.',
    howItWorks:
      'The toleranced surface must lie between two parallel planes that are exactly 90° to the datum and separated by the tolerance value.',
    zone: 'Two parallel planes perpendicular to the datum, separated by the tolerance value.',
    example:
      'The locating wall of a fixture must be square to its base within 0.10 mm so that a workpiece clamped against it is held at a true right angle.',
    applications: ['Fixture walls', 'Square shoulders on shafts', 'Bearing housing faces', 'Welded frame corners'],
    keyPoints: [
      'An orientation control — it needs a datum.',
      'The basic angle (90°) is theoretically exact.',
      'It also limits the flatness of the surface.',
      'The angular error equals the tilt that fits within the zone.',
    ],
    animation: [
      'A metal block with a datum base and a vertical surface at exactly 90°.',
      'The vertical surface slightly tilts.',
      'Two parallel tolerance planes perpendicular to the datum show the zone.',
      'The angular deviation is displayed live.',
    ],
    fcf: { tol: '0.10', diameter: false, datums: ['A'] },
    range: { tol: 0.1, tolMax: 0.3, dev: 0.06, devMax: 0.4 },
    camera: [4.6, 3.2, 6.2],
  },
  {
    id: 'angularity',
    name: 'Angularity',
    category: 'orientation',
    short: 'How close to a specified angle a feature must be.',
    definition:
      'Angularity controls a surface, axis, or center plane at a specified basic angle relative to a datum.',
    purpose: 'Maintains the required angular relationship between features.',
    howItWorks:
      'The toleranced surface must lie between two parallel planes that are inclined at the basic angle to the datum and separated by the tolerance value.',
    zone: 'Two parallel planes inclined at the basic angle (for example 45°) to the datum, separated by the tolerance value.',
    example:
      'A 45° chamfer face on a gear-shaft shoulder must stay within 0.10 mm of the true 45° plane so that the mating part seats correctly.',
    applications: ['Dovetail slides', 'Chamfers and tapered seats', 'Inclined mounting pads', 'Gear housing ramps'],
    keyPoints: [
      'An orientation control — it needs a datum.',
      'The angle is shown as a basic (boxed) dimension.',
      'The zone is inclined, not perpendicular or parallel.',
      'The zone width is a linear value, not an angular value.',
    ],
    animation: [
      'A machined component with an inclined surface and its datum reference plane.',
      'The basic angle, 45°, is displayed.',
      'The inclined surface slightly rotates away from the basic angle.',
      'The inclined tolerance zone shows acceptable and unacceptable results.',
    ],
    fcf: { tol: '0.10', diameter: false, datums: ['A'], note: 'The 45° angle is a basic dimension.' },
    range: { tol: 0.1, tolMax: 0.3, dev: 0.06, devMax: 0.4 },
    camera: [4.6, 3.2, 6.4],
  },

  // ───────────── LOCATION ─────────────
  {
    id: 'position',
    name: 'Position',
    category: 'location',
    short: 'How accurately a feature is located.',
    definition:
      'Position controls the allowable variation in the location of a feature relative to theoretically exact coordinates.',
    purpose: 'Ensures accurate positioning of holes, pins, and other features.',
    howItWorks:
      'The axis (or centre) of the feature must lie inside a zone centred on the theoretically exact location, which is fixed by basic dimensions from the datums.',
    zone: 'A cylinder of diameter equal to the tolerance value, centred on the theoretical position, when the ⌀ symbol is used.',
    example:
      'Four bolt holes in a flange must each lie within a ⌀0.10 zone around their true positions so that the flange bolts to its mating part without binding.',
    applications: ['Bolt-hole patterns', 'Dowel and locating pins', 'Drilled plates', 'Gear-housing bores'],
    keyPoints: [
      'A location control — it needs datums.',
      'Theoretical positions come from basic (boxed) dimensions.',
      'The ⌀ symbol means the zone is a cylinder, so the allowed shift is half the tolerance in every direction.',
      'It can be combined with MMC to gain bonus tolerance.',
    ],
    animation: [
      'A rectangular metal plate with multiple drilled holes.',
      'The theoretical hole centre is marked.',
      'One hole slowly moves away from its theoretical location.',
      'A cylindrical tolerance zone surrounds the theoretical position, and the actual hole axis shows its deviation.',
    ],
    fcf: { tol: '0.10', diameter: true, datums: ['A', 'B', 'C'] },
    range: { tol: 0.1, tolMax: 0.3, dev: 0.06, devMax: 0.3 },
    camera: [0.2, 6.4, 5.4],
  },
  {
    id: 'concentricity',
    name: 'Concentricity',
    category: 'location',
    short: 'How well median points stay on a datum axis.',
    definition:
      'Concentricity controls the relationship between the median points of a feature and a referenced datum axis.',
    purpose: 'Controls the alignment of cylindrical features relative to a common datum axis.',
    howItWorks:
      'The median points of the feature’s cross-sections must all lie inside a cylindrical zone that is coaxial with the datum axis.',
    zone: 'A cylinder of diameter equal to the tolerance value, coaxial with the datum axis, containing all median points.',
    example:
      'The middle journal of a stepped shaft must stay coaxial with the end bearing seats. Concentricity of ⌀0.05 limits how far its centre points wander from the datum axis.',
    applications: ['Stepped shafts', 'Balanced rotors', 'Turbine spindles', 'Precision turned parts'],
    keyPoints: [
      'A location control — it needs a datum axis.',
      'It works on median points, which are hard to measure.',
      'Many designers prefer position or runout for easier inspection.',
      'The zone is always a cylinder, so ⌀ is always shown.',
    ],
    animation: [
      'A stepped cylindrical shaft with its datum axis.',
      'The centre points of several cross-sections are shown.',
      'The median points are displaced slightly from the datum axis.',
      'The allowed cylindrical tolerance region is displayed around the axis.',
    ],
    fcf: { tol: '0.05', diameter: true, datums: ['A'] },
    range: { tol: 0.05, tolMax: 0.25, dev: 0.03, devMax: 0.3 },
    camera: [0.5, 2.6, 8.4],
  },
  {
    id: 'symmetry',
    name: 'Symmetry',
    category: 'location',
    short: 'How balanced a feature is about a center plane.',
    definition:
      'Symmetry controls the allowable variation of the median points of a feature relative to a datum center plane.',
    purpose: 'Ensures balanced and symmetric feature positioning.',
    howItWorks:
      'The median plane of the feature (for example a slot or a tab) must lie between two parallel planes that are equally spaced about the datum center plane.',
    zone: 'Two parallel planes, separated by the tolerance value and centred on the datum center plane.',
    example:
      'The keyway slot of a hub must be centred on the hub’s axial plane within 0.10 mm so the key carries load evenly.',
    applications: ['Keyways and slots', 'Tabs and ribs', 'Symmetric brackets', 'Spline and gear-hub features'],
    keyPoints: [
      'A location control — it needs a datum center plane.',
      'It works on the median plane of the feature.',
      'Position is often used instead in modern practice.',
      'The feature may shift by half the tolerance either side of the center plane.',
    ],
    animation: [
      'A machined component with a slot that should be centred.',
      'The theoretical center plane is displayed.',
      'The slot shifts slightly sideways.',
      'Two parallel tolerance planes around the center plane show acceptable and unacceptable conditions.',
    ],
    fcf: { tol: '0.10', diameter: false, datums: ['A'] },
    range: { tol: 0.1, tolMax: 0.3, dev: 0.06, devMax: 0.4 },
    camera: [3.4, 4.2, 6],
  },

  // ───────────── RUNOUT ─────────────
  {
    id: 'circular-runout',
    name: 'Circular Runout',
    category: 'runout',
    short: 'Variation at each circle during one rotation.',
    definition:
      'Circular runout controls the variation of a circular surface at each circular measurement location during one complete rotation around a datum axis.',
    purpose: 'Controls the circular accuracy of rotating components.',
    howItWorks:
      'The part is rotated 360° about the datum axis while a dial indicator touches one fixed position. The full indicator movement (FIM) must not exceed the tolerance. This is repeated at each position.',
    zone: 'At each cross-section, the allowed variation (full indicator movement) is the tolerance value, measured relative to the datum axis.',
    example:
      'A bearing seat on a motor shaft is checked between centres. One revolution of the shaft must not move the indicator by more than 0.05 mm.',
    applications: ['Bearing seats', 'Pulley and gear bores', 'Brake discs', 'Motor and spindle shafts'],
    keyPoints: [
      'A runout control — it needs a datum axis.',
      'Checked one cross-section at a time, with the part rotating.',
      'It combines circularity and coaxiality of that section.',
      'Easy to inspect with a dial indicator, so it is very common.',
    ],
    animation: [
      'A realistic shaft mounted between supports.',
      'A dial indicator touches the shaft surface.',
      'The shaft rotates through 360° and the indicator reading is animated.',
      'The permitted variation is marked on the dial and turns red when exceeded.',
    ],
    fcf: { tol: '0.05', diameter: false, datums: ['A-B'] },
    range: { tol: 0.05, tolMax: 0.2, dev: 0.03, devMax: 0.3 },
    camera: [1.2, 3.2, 8.6],
  },
  {
    id: 'total-runout',
    name: 'Total Runout',
    category: 'runout',
    short: 'Variation over the entire rotating surface.',
    definition:
      'Total runout controls the cumulative variation of the entire surface during rotation and movement of the measuring instrument along the feature.',
    purpose: 'Controls the overall accuracy of rotating cylindrical surfaces.',
    howItWorks:
      'The part rotates about the datum axis while the indicator is moved along the whole length of the surface. The total indicator reading across all positions must not exceed the tolerance.',
    zone: 'The whole surface must lie within the tolerance value of radial variation (two coaxial cylinders) relative to the datum axis.',
    example:
      'A long roller or machine-tool spindle must have a total runout of 0.10 mm along its entire working length so that it runs true everywhere.',
    applications: ['Long shafts and spindles', 'Printing and conveyor rollers', 'Gear blanks', 'Turned rotor surfaces'],
    keyPoints: [
      'A runout control — it needs a datum axis.',
      'Controls the whole surface, not just individual sections.',
      'It includes straightness, taper, circularity and coaxiality of the surface.',
      'It is stricter than circular runout.',
    ],
    animation: [
      'A long cylindrical shaft rotating around its datum axis.',
      'A dial indicator contacts the surface.',
      'The indicator moves along the shaft length while the shaft rotates.',
      'The surface variation across the full length is compared against the tolerance.',
    ],
    fcf: { tol: '0.10', diameter: false, datums: ['A-B'] },
    range: { tol: 0.1, tolMax: 0.2, dev: 0.06, devMax: 0.4 },
    camera: [1.2, 3.2, 9.4],
  },
  // ───────────── PROFILE ─────────────
  {
    id: 'profile-line',
    name: 'Profile of a Line',
    category: 'profile',
    short: 'How closely each line element follows its true curve.',
    definition:
      'Profile of a line controls how much each individual line element (cross-section) of a feature may deviate from its true profile, defined by basic dimensions.',
    purpose: 'Ensures curved or irregular cross-sections, such as cam and airfoil sections, match the designed shape.',
    howItWorks:
      'At every cross-section the actual line element must lie between two curves offset from the true profile. By default the zone is bilateral: half the tolerance on each side of the true profile.',
    zone: 'Two curves offset equally from the true profile in each cross-section, separated by the tolerance value.',
    example:
      'A cam follower track is checked section by section: every profile line must stay within 0.10 mm of the basic curve so the follower moves smoothly.',
    applications: ['Cam profiles', 'Turbine and fan blade sections', 'Extruded profiles', 'Curved guide rails'],
    keyPoints: [
      'Checks one line element (cross-section) at a time, not the whole surface.',
      'The true profile is defined by basic dimensions.',
      'With no datum it controls form only; with datums it also controls orientation and location.',
      'The zone is bilateral and equal unless the drawing specifies otherwise.',
    ],
    animation: [
      'A block with a curved top built from its true (basic) profile.',
      'A single cross-section sweeps across the part, showing two boundary curves.',
      'The actual line element develops waviness about the true profile.',
      'The part changes colour when a line element leaves the zone.',
    ],
    fcf: { tol: '0.10', diameter: false, datums: ['A'] },
    range: { tol: 0.1, tolMax: 0.3, dev: 0.06, devMax: 0.4 },
    camera: [3.4, 3.2, 8.2],
  },
  {
    id: 'profile-surface',
    name: 'Profile of a Surface',
    category: 'profile',
    short: 'How closely an entire surface follows its true shape.',
    definition:
      'Profile of a surface controls how much an entire surface may deviate from its true profile in three dimensions, defined by basic dimensions.',
    purpose: 'Ensures complex 3D surfaces, such as castings, moulded parts and body panels, match the designed shape.',
    howItWorks:
      'Every point of the surface must lie between two surfaces offset from the true profile. It controls the whole surface at once, so it can also include form, orientation and location when datums are referenced.',
    zone: 'Two surfaces offset equally from the true profile, separated by the tolerance value, covering the entire surface.',
    example:
      'The curved mating face of a die-cast housing must lie within 0.10 mm of its CAD surface relative to datum A so it seals against the cover.',
    applications: ['Car body panels', 'Die-cast and moulded housings', 'Curved mating faces', 'Aerodynamic surfaces'],
    keyPoints: [
      'Controls the entire surface, not single cross-sections.',
      'The true surface is defined by basic dimensions or the CAD model.',
      'Datums are optional; adding them also controls orientation and location.',
      'The most versatile geometric control for complex shapes.',
    ],
    animation: [
      'A block with a curved top surface built from its true (basic) shape.',
      'A translucent shell between two offset surfaces covers the whole face.',
      'The actual surface becomes wavy about the true profile.',
      'The part changes colour when the surface leaves the zone.',
    ],
    fcf: { tol: '0.10', diameter: false, datums: ['A'] },
    range: { tol: 0.1, tolMax: 0.3, dev: 0.06, devMax: 0.4 },
    camera: [4.2, 3.6, 7.8],
  },
];

// symbols in the same order as the categories
export const SYMBOLS: SymbolContent[] = CATEGORIES.flatMap((c) => SYMBOL_LIST.filter((s) => s.category === c.id));

export function symbolsOf(cat: CategoryId) {
  return SYMBOLS.filter((s) => s.category === cat);
}

export function findSymbol(id: string | undefined) {
  return SYMBOLS.find((s) => s.id === id);
}

// ───────────── Feature control frame cells ─────────────
export const DATUM_ROLES: Record<string, { title: string; text: string }> = {
  A: {
    title: 'Primary datum A',
    text: 'The first reference. The part sits on datum A, which locks 3 degrees of freedom (3 contact points).',
  },
  B: {
    title: 'Secondary datum B',
    text: 'The second reference, perpendicular to A. It locks 2 more degrees of freedom (2 contact points).',
  },
  C: {
    title: 'Tertiary datum C',
    text: 'The third reference, perpendicular to A and B. It locks the final degree of freedom (1 contact point).',
  },
  'A-B': {
    title: 'Datum axis A-B',
    text: 'Two datum features (for example two bearing journals) together establish a common datum axis about which the part rotates.',
  },
};

// ───────────── Knowledge checks ─────────────
export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
  explanation: string;
}

export const QUIZZES: Record<CategoryId, QuizQuestion[]> = {
  profile: [
    {
      q: 'What defines the true profile in a profile tolerance?',
      options: ['Basic dimensions', 'The size tolerance', 'The surface finish', 'The material'],
      answer: 0,
      explanation: 'The true profile is a theoretically exact shape defined by basic (boxed) dimensions or the CAD model.',
    },
    {
      q: 'How is the profile tolerance zone placed by default?',
      options: ['Bilateral and equal about the true profile', 'Entirely outside the material', 'Entirely inside the material', 'Around a datum axis'],
      answer: 0,
      explanation: 'Unless the drawing says otherwise, half of the tolerance lies on each side of the true profile.',
    },
  ],
  form: [
    {
      q: 'Which of these controls does NOT need a datum reference?',
      options: ['Flatness', 'Perpendicularity', 'Position', 'Circular runout'],
      answer: 0,
      explanation: 'Form tolerances (straightness, flatness, circularity, cylindricity) control a feature on its own, so no datum is used.',
    },
    {
      q: 'The tolerance zone for flatness is…',
      options: ['A cylinder', 'Two concentric circles', 'Two parallel planes', 'Two coaxial cylinders'],
      answer: 2,
      explanation: 'Flatness uses two parallel planes, separated by the tolerance value, that enclose the whole surface.',
    },
    {
      q: 'Which control limits bending, taper and lobing of a cylinder all at once?',
      options: ['Circularity', 'Cylindricity', 'Straightness', 'Flatness'],
      answer: 1,
      explanation: 'Cylindricity uses two coaxial cylinders over the whole surface, so it covers circularity, straightness and taper together.',
    },
    {
      q: 'A shaft has perfect diameter at every section but its axis is bowed. Which control detects this?',
      options: ['Size tolerance only', 'Straightness', 'Flatness', 'Symmetry'],
      answer: 1,
      explanation: 'A size tolerance cannot see bow. Straightness of the axis (or a line element) limits it.',
    },
  ],
  orientation: [
    {
      q: 'Which tolerance keeps a surface exactly 90° to a datum?',
      options: ['Parallelism', 'Perpendicularity', 'Angularity', 'Flatness'],
      answer: 1,
      explanation: 'Perpendicularity uses two parallel planes that are 90° to the datum.',
    },
    {
      q: 'In angularity, the basic angle (e.g. 45°) is…',
      options: ['Toleranced with ±', 'Theoretically exact', 'Optional', 'Measured by a micrometer'],
      answer: 1,
      explanation: 'The angle is a basic dimension — theoretically exact — and the zone width carries the tolerance.',
    },
    {
      q: 'The zone for parallelism is…',
      options: [
        'Two planes parallel to the datum',
        'A cylinder around the axis',
        'Two concentric circles',
        'A single plane',
      ],
      answer: 0,
      explanation: 'Parallelism uses two planes parallel to the datum, separated by the tolerance value.',
    },
    {
      q: 'Orientation tolerances always require…',
      options: ['A datum', 'A diameter symbol', 'MMC', 'A dial indicator'],
      answer: 0,
      explanation: 'Orientation is relative to something, so a datum reference is required.',
    },
  ],
  location: [
    {
      q: 'What does the ⌀ in a position tolerance mean?',
      options: [
        'The feature is a hole',
        'The zone is a cylinder of that diameter',
        'The size tolerance is ±',
        'The hole is threaded',
      ],
      answer: 1,
      explanation: 'The diameter symbol makes the tolerance zone a cylinder, so the axis may shift by half the tolerance in any direction.',
    },
    {
      q: 'Theoretical hole positions are defined by…',
      options: ['Plus/minus tolerances', 'Basic dimensions', 'The surface finish', 'The material'],
      answer: 1,
      explanation: 'Basic (boxed) dimensions give theoretically exact locations from the datums.',
    },
    {
      q: 'Concentricity controls the relationship between…',
      options: [
        'Two flat surfaces',
        'Median points and a datum axis',
        'A surface and a datum plane',
        'Hole size and shaft size',
      ],
      answer: 1,
      explanation: 'Concentricity limits how far the median points of a feature may sit from the datum axis.',
    },
    {
      q: 'The symmetry zone is centred on…',
      options: ['The datum center plane', 'The hole axis', 'The surface normal', 'The outer diameter'],
      answer: 0,
      explanation: 'Two parallel planes equally spaced about the datum center plane form the symmetry zone.',
    },
  ],
  runout: [
    {
      q: 'Circular runout is checked…',
      options: [
        'Along the whole surface at once',
        'At each cross-section during one rotation',
        'Without rotating the part',
        'With a micrometer',
      ],
      answer: 1,
      explanation: 'The part is rotated 360° about the datum axis while the indicator stays at one position, then repeated at other positions.',
    },
    {
      q: 'Which control is stricter for a long shaft?',
      options: ['Circular runout', 'Total runout', 'Both equal', 'Neither'],
      answer: 1,
      explanation: 'Total runout controls the whole surface, including straightness and taper, so it is stricter.',
    },
    {
      q: 'FIM in a runout check stands for…',
      options: ['Full indicator movement', 'Fixed inspection mark', 'Form in motion', 'Feature index mark'],
      answer: 0,
      explanation: 'Full indicator movement is the total swing of the dial indicator, which must stay within the tolerance.',
    },
    {
      q: 'A runout control must reference…',
      options: ['A datum axis', 'A datum plane only', 'No datum', 'A thread'],
      answer: 0,
      explanation: 'The part rotates about a datum axis, so runout is always tied to one.',
    },
  ],
};
