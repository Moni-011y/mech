/** Shared types for the 3D model -> 2D orthographic drawing generator. */
export type V2 = [number, number];
export type V3 = [number, number, number];

export type ViewId = 'front' | 'top' | 'right' | 'left' | 'bottom' | 'rear' | 'iso';
export const VIEW_IDS: ViewId[] = ['front', 'top', 'right', 'left', 'bottom', 'rear', 'iso'];
export const VIEW_LABEL: Record<ViewId, string> = {
  front: 'FRONT VIEW',
  top: 'TOP VIEW',
  right: 'RIGHT SIDE VIEW',
  left: 'LEFT SIDE VIEW',
  bottom: 'BOTTOM VIEW',
  rear: 'REAR VIEW',
  iso: 'ISOMETRIC VIEW',
};

/**
 * Viewing frames (model is Z-up, front is seen from -Y).
 * n points from the part toward the viewer, x is the drawing's right, up = n x x.
 */
export const VIEW_FRAME: Record<ViewId, { n: V3; x: V3 }> = {
  front: { n: [0, -1, 0], x: [1, 0, 0] },
  top: { n: [0, 0, 1], x: [1, 0, 0] },
  right: { n: [1, 0, 0], x: [0, 1, 0] },
  left: { n: [-1, 0, 0], x: [0, -1, 0] },
  bottom: { n: [0, 0, -1], x: [1, 0, 0] },
  rear: { n: [0, 1, 0], x: [-1, 0, 0] },
  iso: { n: [1 / Math.sqrt(3), -1 / Math.sqrt(3), 1 / Math.sqrt(3)], x: [1 / Math.SQRT2, 1 / Math.SQRT2, 0] },
};

export interface Circle2 {
  c: V2;
  r: number;
  hidden: boolean;
  /** arc limits in radians (counter-clockwise from a0 to a1); absent for a full circle */
  a0?: number;
  a1?: number;
  /** true when fitted to mesh facets rather than read from exact geometry */
  approx?: boolean;
  /** B-rep only: the circle is the end of a hole (not a boss), with its depth or THRU flag */
  hole?: boolean;
  thru?: boolean;
  depth?: number;
}

export interface ProjectedView {
  id: ViewId;
  visible: V2[][];
  hidden: V2[][];
  circles: Circle2[];
  /** axis lines of cylinders seen side-on (for centre lines) */
  axes: [V2, V2][];
  /** view extents in model mm */
  box: { x0: number; y0: number; x1: number; y1: number };
}

export interface ProjectionResult {
  source: 'brep' | 'mesh';
  views: Partial<Record<ViewId, ProjectedView>>;
  bbox3: { min: V3; max: V3 };
  notes: string[];
  stats: { faces?: number; triangles?: number; cylinders?: number; ms: number };
}

export type ProjectionRequest =
  | { kind: 'step'; text: string; views: ViewId[] }
  | { kind: 'mesh'; positions: Float32Array; views: ViewId[] };
