import { useEffect, useMemo, type ReactNode } from 'react';
import * as THREE from 'three';
import { Edges, Line } from '@react-three/drei';

/*
 * Sheet-metal part built as a chain of flat flanges and bends (all bends share one axis, the Z axis).
 * Units are millimetres; scenes scale the result down.
 *
 * Local frame of every segment: the sheet runs along +X, its thickness along +Y (bottom surface y = 0,
 * top surface y = t) and its width along Z (-W/2 … +W/2).
 *
 * Bend "up"   (dir = +1): the top surface is the inside of the bend (centre at y = t + R).
 * Bend "down" (dir = -1): the bottom surface is the inside of the bend (centre at y = -R).
 *
 * In `unfold` mode a bend keeps its neutral-axis arc length (BA) constant while the angle changes, which is
 * exactly how CAD unfolds a part: the developed (flat) length is identical in every state.
 */

export type Hole =
  | { kind: 'circle'; x: number; z: number; r: number }
  | { kind: 'rect'; x: number; z: number; w: number; h: number; r?: number };

export type Segment =
  | { type: 'flat'; length: number; holes?: Hole[] }
  | { type: 'bend'; angle: number; dir?: 1 | -1 };

export interface SheetSpec {
  t: number; // thickness
  R: number; // inside bend radius
  K: number; // K-factor
  W: number; // width (along Z)
  segments: Segment[];
}

export const DEG = Math.PI / 180;

/** Bend allowance: arc length of the neutral axis, BA = θ(rad) × (R + K·t) */
export const bendAllowance = (angleDeg: number, R: number, K: number, t: number) => angleDeg * DEG * (R + K * t);

/** developed (flat) length of a spec: straight flanges + bend allowances */
export function developedLength(spec: SheetSpec) {
  return spec.segments.reduce(
    (s, seg) => s + (seg.type === 'flat' ? seg.length : bendAllowance(seg.angle, spec.R, spec.K, spec.t)),
    0,
  );
}

function roundedRect(shape: THREE.Path, x: number, y: number, w: number, h: number, r = 0) {
  const rr = Math.min(r, w / 2, h / 2);
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  shape.moveTo(x0 + rr, y0);
  shape.lineTo(x0 + w - rr, y0);
  if (rr) shape.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + rr);
  shape.lineTo(x0 + w, y0 + h - rr);
  if (rr) shape.quadraticCurveTo(x0 + w, y0 + h, x0 + w - rr, y0 + h);
  shape.lineTo(x0 + rr, y0 + h);
  if (rr) shape.quadraticCurveTo(x0, y0 + h, x0, y0 + h - rr);
  shape.lineTo(x0, y0 + rr);
  if (rr) shape.quadraticCurveTo(x0, y0, x0 + rr, y0);
}

/** flat plate: x 0…length, y 0…t, z -W/2…W/2, with through-holes */
export function plateGeometry(length: number, W: number, t: number, holes: Hole[] = []) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -W / 2);
  shape.lineTo(length, -W / 2);
  shape.lineTo(length, W / 2);
  shape.lineTo(0, W / 2);
  shape.closePath();
  for (const h of holes) {
    const p = new THREE.Path();
    if (h.kind === 'circle') p.absarc(h.x, h.z, h.r, 0, Math.PI * 2, true);
    else roundedRect(p, h.x, h.z, h.w, h.h, h.r ?? 0);
    shape.holes.push(p);
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 28 });
  g.rotateX(-Math.PI / 2); // extrusion → +Y, shape-y → -Z (holes are mirrored, fine for symmetric layouts)
  return g;
}

export interface BendGeom {
  cy: number;
  rTop: number;
  rBot: number;
  s: number;
  theta: number;
  flat: boolean;
  flatLen: number;
}

/** radii and centre of a bend; `effR` overrides the inside radius (used while unfolding) */
export function bendGeom(angleDeg: number, dir: 1 | -1, R: number, t: number, effR?: number): BendGeom {
  const theta = Math.abs(angleDeg) * DEG;
  const r = effR ?? R;
  const s = dir;
  if (s === 1) return { cy: t + r, rTop: r, rBot: r + t, s, theta, flat: false, flatLen: 0 };
  return { cy: -r, rTop: r + t, rBot: r, s, theta, flat: false, flatLen: 0 };
}

export const arcPt = (g: BendGeom, r: number, phi: number): [number, number] => [r * Math.sin(phi), g.cy - g.s * r * Math.cos(phi)];

/** annular-sector cross-section between radii r1 and r2, extruded across the width */
export function sectorGeometry(g: BendGeom, r1: number, r2: number, W: number, steps = 40) {
  const shape = new THREE.Shape();
  const n = Math.max(2, Math.ceil(steps * (g.theta / Math.PI)) + 2);
  const p0 = arcPt(g, r1, 0);
  shape.moveTo(p0[0], p0[1]);
  for (let i = 1; i <= n; i++) {
    const [x, y] = arcPt(g, r1, (g.theta * i) / n);
    shape.lineTo(x, y);
  }
  for (let i = n; i >= 0; i--) {
    const [x, y] = arcPt(g, r2, (g.theta * i) / n);
    shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: W, bevelEnabled: false });
  geo.translate(0, 0, -W / 2);
  return geo;
}

export interface PartLook {
  color?: string;
  metalness?: number;
  roughness?: number;
  edges?: boolean;
  opacity?: number;
}

export interface BendPaint {
  /** colour the bend region: inside half (compression) and outside half (tension) */
  regions?: 'none' | 'compression' | 'tension' | 'both';
  neutral?: boolean;
}

function Metal({ look, color }: { look: PartLook; color?: string }) {
  return (
    <meshStandardMaterial
      color={color ?? look.color ?? '#b9c4cf'}
      metalness={look.metalness ?? 0.62}
      roughness={look.roughness ?? 0.34}
      envMapIntensity={1}
      side={THREE.DoubleSide}
      transparent={(look.opacity ?? 1) < 1}
      opacity={look.opacity ?? 1}
    />
  );
}

function FlatSeg({ length, W, t, holes, look }: { length: number; W: number; t: number; holes?: Hole[]; look: PartLook }) {
  const key = JSON.stringify(holes ?? []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const geo = useMemo(() => plateGeometry(length, W, t, holes), [length, W, t, key]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo} castShadow receiveShadow>
      <Metal look={look} />
      {look.edges !== false && <Edges threshold={20} color="#334155" />}
    </mesh>
  );
}

const COMP = '#2563eb';
const TENS = '#ef4444';

function BendSeg({ g, spec, look, paint }: { g: BendGeom; spec: SheetSpec; look: PartLook; paint?: BendPaint }) {
  const { W, t, K } = spec;
  const regions = paint?.regions ?? 'none';
  // neutral radius sits K·t from the inside surface
  const rIn = Math.min(g.rTop, g.rBot);
  const rNeutral = rIn + K * t;
  const rOut = rIn + t;
  const key = [g.cy, g.theta, g.s, rIn, W, t, K, regions].join('|');
  const parts = useMemo(() => {
    if (g.flat) return null;
    if (regions === 'none') return [{ geo: sectorGeometry(g, rIn, rOut, W), color: undefined as string | undefined }];
    return [
      { geo: sectorGeometry(g, rIn, rNeutral, W), color: regions === 'compression' || regions === 'both' ? COMP : undefined },
      { geo: sectorGeometry(g, rNeutral, rOut, W), color: regions === 'tension' || regions === 'both' ? TENS : undefined },
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => () => parts?.forEach((p) => p.geo.dispose()), [parts]);

  const neutralPts = useMemo(() => {
    if (!paint?.neutral) return null;
    const pts: [number, number, number][] = [];
    if (g.flat) {
      const y = g.s === 1 ? t - K * t : K * t;
      pts.push([0, y, W / 2 + 0.35], [g.flatLen, y, W / 2 + 0.35]);
      return pts;
    }
    const n = 40;
    for (let i = 0; i <= n; i++) {
      const [x, y] = arcPt(g, rNeutral, (g.theta * i) / n);
      pts.push([x, y, W / 2 + 0.35]);
    }
    return pts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, paint?.neutral, g.flatLen]);

  return (
    <group>
      {g.flat ? (
        <FlatSeg length={g.flatLen} W={W} t={t} look={look} />
      ) : (
        parts!.map((p, i) => (
          <mesh key={i} geometry={p.geo} castShadow receiveShadow>
            <Metal look={look} color={p.color} />
          </mesh>
        ))
      )}
      {neutralPts && <Line points={neutralPts} color="#facc15" lineWidth={3} dashed dashSize={0.7} gapSize={0.45} />}
    </group>
  );
}

/**
 * Renders the chain. `angles` overrides each bend's angle (same order as the bends in `segments`);
 * `unfold` keeps every bend's neutral length equal to its full-angle bend allowance.
 */
export function SheetPart({
  spec,
  angles,
  unfold = false,
  look = {},
  paint,
  holesVisible,
  children,
}: {
  spec: SheetSpec;
  angles?: number[];
  unfold?: boolean;
  look?: PartLook;
  paint?: BendPaint;
  /** number of holes to show per flat segment (cut animation); undefined = all */
  holesVisible?: number;
  children?: ReactNode;
}) {
  const { t, R, K, W } = spec;
  let bendIdx = 0;
  let holeBudget = holesVisible ?? Infinity;

  const build = (i: number): ReactNode => {
    if (i >= spec.segments.length) return children ?? null;
    const seg = spec.segments[i];
    if (seg.type === 'flat') {
      const all = seg.holes ?? [];
      const shown = all.slice(0, Math.max(0, Math.min(all.length, holeBudget)));
      holeBudget -= all.length;
      return (
        <group>
          <FlatSeg length={seg.length} W={W} t={t} holes={shown} look={look} />
          <group position={[seg.length, 0, 0]}>{build(i + 1)}</group>
        </group>
      );
    }
    const full = seg.angle;
    const a = angles?.[bendIdx] ?? full;
    bendIdx++;
    const dir = seg.dir ?? 1;
    const BA = bendAllowance(full, R, K, t);
    let g: BendGeom;
    if (unfold && Math.abs(a) < 0.05) {
      g = { cy: 0, rTop: 0, rBot: 0, s: dir, theta: 0, flat: true, flatLen: BA };
    } else if (unfold) {
      const th = Math.abs(a) * DEG;
      const effR = Math.max(R, BA / th - K * t);
      g = bendGeom(a, dir, R, t, effR);
    } else {
      g = bendGeom(a, dir, R, t);
    }
    let pos: [number, number, number];
    let rot = 0;
    if (g.flat) {
      pos = [g.flatLen, 0, 0];
    } else {
      const [ex, ey] = arcPt(g, g.rBot, g.theta);
      pos = [ex, ey, 0];
      rot = g.s * g.theta;
    }
    return (
      <group>
        <BendSeg g={g} spec={spec} look={look} paint={paint} />
        <group position={pos} rotation={[0, 0, rot]}>
          {build(i + 1)}
        </group>
      </group>
    );
  };

  return <group>{build(0)}</group>;
}

/** centre offset so a flat spec is centred on the origin */
export const centreOffset = (spec: SheetSpec) => -developedLength(spec) / 2;
