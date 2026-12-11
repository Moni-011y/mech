export type FitId = 'clearance' | 'transition' | 'interference';
export type FitView = 'auto' | 'exploded' | 'assembled';
export type TransitionCase = 'clearance' | 'interference';

export interface FitInfo {
  id: FitId;
  name: string;
  short: string;
  iso: string; // example ISO 286 designation for Ø40 mm
  accent: string;
  definition: string;
  characteristics: string[];
  examples: string[];
  applications: string[];
  formulaTitle: string;
  formula: string[];
  /** sample actual sizes (mm) used for the dimension labels in the 3D view */
  hole: number;
  shaft: number;
  holeTol: string;
  shaftTol: string;
  result: string;
  cases?: Record<TransitionCase, { hole: number; shaft: number; result: string }>;
}

/* Values: Ø40 mm, ISO 286 — H7 = 40.000…40.025; g6 = 39.975…39.991; k6 = 40.002…40.018; p6 = 40.026…40.042 */
export const FITS: Record<FitId, FitInfo> = {
  clearance: {
    id: 'clearance',
    name: 'Clearance Fit',
    short: 'Always a positive gap',
    iso: 'Ø40 H7/g6',
    accent: '#0891b2',
    definition:
      'Clearance Fit is a type of fit in which there is always a positive gap between the shaft and the hole after assembly. The hole diameter is always greater than the shaft diameter, allowing free movement between the components.',
    characteristics: [
      'Hole diameter is always greater than shaft diameter.',
      'Provides free movement between mating components.',
      'Easy to assemble and disassemble.',
      'Allows rotation or sliding movement.',
    ],
    examples: ['Shaft rotating inside a bearing.', 'Piston moving inside a cylinder.', 'Sliding guide mechanisms.'],
    applications: ['Bearings and rotating shafts.', 'Sliding machine components.', 'Linear motion systems.', 'Guide mechanisms.'],
    formulaTitle: 'Formula',
    formula: ['Clearance = Hole Size − Shaft Size'],
    hole: 40.025,
    shaft: 39.98,
    holeTol: 'H7',
    shaftTol: 'g6',
    result: 'Clearance = 40.025 − 39.980 = 0.045 mm',
  },
  transition: {
    id: 'transition',
    name: 'Transition Fit',
    short: 'Clearance or interference',
    iso: 'Ø40 H7/k6',
    accent: '#d97706',
    definition:
      'Transition Fit is a type of fit in which the assembly may result in either a small clearance or a small interference between the shaft and the hole. It provides accurate positioning with a relatively tight fit.',
    characteristics: [
      'May produce either clearance or interference.',
      'Provides accurate alignment and positioning.',
      'Requires moderate assembly force in some cases.',
      'Offers a close and precise fit.',
    ],
    examples: ['Gear mounted on a shaft.', 'Couplings and hubs.', 'Precision machine components.'],
    applications: ['Locating components.', 'Gear assemblies.', 'Precision engineering equipment.', 'Machine tool assemblies.'],
    formulaTitle: 'Condition',
    formula: ['Minimum Clearance < 0', 'Maximum Clearance > 0'],
    hole: 40.012,
    shaft: 40.008,
    holeTol: 'H7',
    shaftTol: 'k6',
    result: 'Max clearance = 40.025 − 40.002 = +0.023 mm · Min clearance = 40.000 − 40.018 = −0.018 mm',
    cases: {
      clearance: { hole: 40.012, shaft: 40.004, result: 'Case A · Clearance = 40.012 − 40.004 = +0.008 mm' },
      interference: { hole: 40.012, shaft: 40.016, result: 'Case B · Interference = 40.016 − 40.012 = 0.004 mm' },
    },
  },
  interference: {
    id: 'interference',
    name: 'Interference Fit',
    short: 'Shaft always larger',
    iso: 'Ø40 H7/p6',
    accent: '#ea580c',
    definition:
      'Interference Fit is a type of fit in which the shaft diameter is always greater than the hole diameter. Assembly requires force, pressing, or thermal methods to join the components securely.',
    characteristics: [
      'Shaft diameter is always greater than hole diameter.',
      'Creates a tight and secure connection.',
      'Prevents relative movement between components.',
      'Requires pressing or heating/cooling methods for assembly.',
    ],
    examples: ['Railway wheel mounted on an axle.', 'Bearing inner ring fitted onto a shaft.', 'Press-fitted gears and bushings.'],
    applications: ['Heavy machinery.', 'Automotive assemblies.', 'Railway engineering.', 'Permanent mechanical joints.'],
    formulaTitle: 'Formula',
    formula: ['Interference = Shaft Size − Hole Size'],
    hole: 40.01,
    shaft: 40.035,
    holeTol: 'H7',
    shaftTol: 'p6',
    result: 'Interference = 40.035 − 40.010 = 0.025 mm',
  },
};

export const FIT_ORDER: FitId[] = ['clearance', 'transition', 'interference'];
