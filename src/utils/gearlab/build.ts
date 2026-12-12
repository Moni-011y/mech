/**
 * Mesh builders: a general "sweep" (extrude a set of 2D contours through slices with an arbitrary
 * per-contour transform: twist, scale towards an apex, ...) and a lathe helper.
 * Output geometries are closed (watertight per contour set) with outward normals.
 */
import * as THREE from 'three';
import { toCreasedNormals, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { V2, V3 } from './types';

export type Xf = (x: number, y: number, t: number) => V3;

export interface SweepContour {
  pts: V2[];
  xf?: Xf;
}

const signedArea = (pts: V2[]) => {
  let a = 0;
  for (let i = 0, n = pts.length; i < n; i++) {
    const p = pts[i],
      q = pts[(i + 1) % n];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
};

export interface SweepOptions {
  /** Crease angle for normals (rad). Use 0 for smooth indexed output. */
  crease?: number;
  /** Skip end caps. */
  noCaps?: boolean;
}

/**
 * Sweep contours[0] (outer) with contours[1..] (holes) through slice parameters ts (increasing z).
 */
export function sweep(contours: SweepContour[], ts: number[], xf: Xf, opts: SweepOptions = {}): THREE.BufferGeometry {
  const fixed = contours.map((c, i) => {
    const area = signedArea(c.pts);
    const wantCCW = i === 0;
    const pts = (area > 0) === wantCCW ? c.pts : [...c.pts].reverse();
    return { pts, xf: c.xf ?? xf };
  });

  const pos: number[] = [];
  const idx: number[] = [];
  let base = 0;
  const ringStart: number[][] = [];

  // Side walls (indexed per contour ring).
  for (const c of fixed) {
    const n = c.pts.length;
    const starts: number[] = [];
    for (let k = 0; k < ts.length; k++) {
      starts.push(base);
      for (const p of c.pts) {
        const v = c.xf(p[0], p[1], ts[k]);
        pos.push(v[0], v[1], v[2]);
      }
      base += n;
    }
    for (let k = 0; k < ts.length - 1; k++) {
      const a0 = starts[k],
        a1 = starts[k + 1];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        idx.push(a0 + i, a0 + j, a1 + j, a0 + i, a1 + j, a1 + i);
      }
    }
    ringStart.push(starts);
  }

  // Caps.
  if (!opts.noCaps) {
    for (const end of [0, ts.length - 1]) {
      const outer2 = fixed[0].pts.map((p) => {
        const v = fixed[0].xf(p[0], p[1], ts[end]);
        return new THREE.Vector2(v[0], v[1]);
      });
      const holes2 = fixed.slice(1).map((c) =>
        c.pts.map((p) => {
          const v = c.xf(p[0], p[1], ts[end]);
          return new THREE.Vector2(v[0], v[1]);
        }),
      );
      const faces = THREE.ShapeUtils.triangulateShape(outer2, holes2);
      const map: number[] = [];
      fixed.forEach((c, ci) => {
        for (let i = 0; i < c.pts.length; i++) map.push(ringStart[ci][end] + i);
      });
      const all = [outer2, ...holes2].flat();
      const top = end !== 0;
      for (const f of faces) {
        const [a, b, c] = f;
        const pa = all[a],
          pb = all[b],
          pc = all[c];
        const cross = (pb.x - pa.x) * (pc.y - pa.y) - (pb.y - pa.y) * (pc.x - pa.x);
        const ccw = cross > 0;
        if (ccw === top) idx.push(map[a], map[b], map[c]);
        else idx.push(map[a], map[c], map[b]);
      }
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return finish(g, opts.crease ?? Math.PI / 5);
}

function finish(g: THREE.BufferGeometry, crease: number): THREE.BufferGeometry {
  if (crease <= 0) {
    g.computeVertexNormals();
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
  const out = toCreasedNormals(g, crease);
  g.dispose();
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

/** Evenly spaced slice parameters from a to b (inclusive). */
export function range(a: number, b: number, n: number): number[] {
  const out: number[] = [];
  const steps = Math.max(1, n);
  for (let i = 0; i <= steps; i++) out.push(a + ((b - a) * i) / steps);
  return out;
}

/** Plain prism along Z from z0 to z1. */
export function prism(contours: V2[][], z0: number, z1: number, crease = Math.PI / 5): THREE.BufferGeometry {
  return sweep(
    contours.map((pts) => ({ pts })),
    [z0, z1],
    (x, y, t) => [x, y, t],
    { crease },
  );
}

/** Twisted prism: section rotated by twist(z) radians. */
export function twisted(
  contours: V2[][],
  ts: number[],
  twist: (z: number) => number,
  crease = Math.PI / 5,
): THREE.BufferGeometry {
  return sweep(
    contours.map((pts) => ({ pts })),
    ts,
    (x, y, z) => {
      const a = twist(z);
      const c = Math.cos(a),
        s = Math.sin(a);
      return [x * c - y * s, x * s + y * c, z];
    },
    { crease },
  );
}

/**
 * Revolve a closed (r, z) profile about the Z axis.
 */
export function lathe(profile: V2[], segments = 96, crease = Math.PI / 5): THREE.BufferGeometry {
  const pts = signedArea(profile) > 0 ? profile : [...profile].reverse();
  const closed = [...pts, pts[0]].map(([r, z]) => new THREE.Vector2(Math.max(0, r), z));
  const g = new THREE.LatheGeometry(closed, segments);
  g.rotateX(Math.PI / 2);
  // Weld the seam so creased normals stay smooth across it.
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  const welded = mergeVertices(g, 1e-4);
  g.dispose();
  return finish(welded, crease);
}

/** Annular tube (hub, sleeve) along Z. */
export function tube(rOuter: number, rInner: number, z0: number, z1: number, segments = 72): THREE.BufferGeometry {
  if (rInner <= 0) return lathe([[0, z0], [rOuter, z0], [rOuter, z1], [0, z1]], segments);
  return lathe(
    [
      [rInner, z0],
      [rOuter, z0],
      [rOuter, z1],
      [rInner, z1],
    ],
    segments,
  );
}

export function transformed(g: THREE.BufferGeometry, m: THREE.Matrix4): THREE.BufferGeometry {
  g.applyMatrix4(m);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

export const quatFromBasis = (x: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3): [number, number, number, number] => {
  const m = new THREE.Matrix4().makeBasis(x, y, z);
  const q = new THREE.Quaternion().setFromRotationMatrix(m);
  return [q.x, q.y, q.z, q.w];
};

export const quatAxisAngle = (axis: V3, angle: number): [number, number, number, number] => {
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...axis).normalize(), angle);
  return [q.x, q.y, q.z, q.w];
};
