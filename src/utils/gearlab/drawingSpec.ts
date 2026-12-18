/**
 * Parametric description of an uploaded drawing (produced by the AI helper, validated here)
 * and its conversion to extruded solids used by both the 3D preview and the STEP writer.
 */
import * as THREE from 'three';
import { prism } from './build';
import { circle } from './profile';
import type { PrismSpec } from './stepExport';
import type { V2, V3 } from './types';

export interface SpecPart {
  name: string;
  shape: 'box' | 'cylinder' | 'prism';
  center: V3;
  size?: V3;
  axis?: 'x' | 'y' | 'z';
  diameter?: number;
  length?: number;
  boreDiameter?: number;
  polygon?: V2[];
  thickness?: number;
  holes?: { x: number; y: number; d: number }[];
  holeLoops?: V2[][];
}

export interface DrawingSpec {
  name: string;
  assumptions: string[];
  parts: SpecPart[];
}

const LIMIT = 5000; // mm, sanity bound on any coordinate or size
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= LIMIT;
const pos = (v: unknown, what: string): number => {
  if (!isNum(v) || v <= 0) throw new Error(`Invalid ${what}.`);
  return v;
};
const vec3 = (v: unknown, what: string): V3 => {
  if (!Array.isArray(v) || v.length !== 3 || !v.every(isNum)) throw new Error(`Invalid ${what}.`);
  return [v[0], v[1], v[2]];
};
const clean = (s: unknown, fallback: string) => (typeof s === 'string' && s.trim() ? s.trim().replace(/[^\w .\-()]/g, '').slice(0, 40) || fallback : fallback);

/** Throws if anything is malformed; never trusts the AI output. */
export function validateSpec(raw: unknown): DrawingSpec {
  const r = raw as { name?: unknown; assumptions?: unknown; parts?: unknown };
  if (!r || !Array.isArray(r.parts) || r.parts.length === 0) throw new Error('The AI returned no parts.');
  if (r.parts.length > 40) throw new Error('Too many parts (max 40).');
  const parts: SpecPart[] = r.parts.map((p: Record<string, unknown>, i: number) => {
    const name = clean(p.name, `Part_${i + 1}`);
    const center = vec3(p.center, `${name} centre`);
    if (p.shape === 'box') {
      const size = vec3(p.size, `${name} size`);
      if (size.some((x) => x <= 0)) throw new Error(`Invalid ${name} size.`);
      return { name, shape: 'box', center, size };
    }
    if (p.shape === 'cylinder') {
      const axis = p.axis === 'x' || p.axis === 'y' || p.axis === 'z' ? p.axis : 'z';
      const diameter = pos(p.diameter, `${name} diameter`);
      const length = pos(p.length, `${name} length`);
      const bore = isNum(p.boreDiameter) && p.boreDiameter > 0 && p.boreDiameter < diameter * 0.98 ? p.boreDiameter : undefined;
      return { name, shape: 'cylinder', center, axis, diameter, length, boreDiameter: bore };
    }
    if (p.shape === 'prism') {
      const poly = p.polygon;
      if (!Array.isArray(poly) || poly.length < 3 || poly.length > 3000 || !poly.every((q) => Array.isArray(q) && q.length === 2 && q.every(isNum))) throw new Error(`Invalid ${name} outline.`);
      const thickness = pos(p.thickness, `${name} thickness`);
      const holes = (Array.isArray(p.holes) ? p.holes : []).filter((h: { x: unknown; y: unknown; d: unknown }) => isNum(h?.x) && isNum(h?.y) && isNum(h?.d) && h.d > 0).slice(0, 60);
      const loops = (Array.isArray(p.holeLoops) ? p.holeLoops : []).filter((l): l is V2[] => Array.isArray(l) && l.length >= 3 && l.length <= 3000 && l.every((q) => Array.isArray(q) && q.length === 2 && q.every(isNum))).slice(0, 100);
      return { name, shape: 'prism', center, polygon: poly as V2[], thickness, holes: holes as { x: number; y: number; d: number }[], holeLoops: loops };
    }
    throw new Error(`Unknown shape in ${name}.`);
  });
  const assumptions = Array.isArray(r.assumptions) ? r.assumptions.filter((a): a is string => typeof a === 'string').map((a) => a.slice(0, 300)).slice(0, 20) : [];
  return { name: clean(r.name, 'Uploaded drawing'), assumptions, parts };
}

const ccw = (pts: V2[]): V2[] => {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % pts.length];
    a += x0 * y1 - x1 * y0;
  }
  return a < 0 ? [...pts].reverse() : pts;
};

export function specToPrisms(spec: DrawingSpec): PrismSpec[] {
  return spec.parts.map((p) => {
    if (p.shape === 'box') {
      const [sx, sy, sz] = p.size!;
      return { name: p.name, outer: [[-sx / 2, -sy / 2], [sx / 2, -sy / 2], [sx / 2, sy / 2], [-sx / 2, sy / 2]], holes: [], z0: -sz / 2, z1: sz / 2, offset: p.center };
    }
    if (p.shape === 'cylinder') {
      const holes = p.boreDiameter ? [circle(p.boreDiameter / 2, 48)] : [];
      return { name: p.name, outer: circle(p.diameter! / 2, 64), holes, z0: -p.length! / 2, z1: p.length! / 2, axis: p.axis, offset: p.center };
    }
    const t = p.thickness!;
    return {
      name: p.name,
      outer: ccw(p.polygon!),
      holes: [...(p.holes ?? []).map((h) => circle(h.d / 2, 40, h.x, h.y)), ...(p.holeLoops ?? []).map(ccw)],
      z0: -t / 2,
      z1: t / 2,
      offset: p.center,
    };
  });
}

/** Three.js geometry for a PrismSpec, placed exactly as the STEP writer places it. */
export function prismGeometry(s: PrismSpec): THREE.BufferGeometry {
  const g = prism([s.outer, ...s.holes], s.z0, s.z1);
  const m = new THREE.Matrix4();
  if (s.axis === 'x') m.makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0));
  else if (s.axis === 'y') m.makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0));
  const o = s.offset ?? [0, 0, 0];
  m.setPosition(o[0], o[1], o[2]);
  g.applyMatrix4(m);
  return g;
}

/* ---- current uploaded drawing (module state, persisted) ---- */
const KEY = 'mech.gearlab.upload.v1';
let current: DrawingSpec | null = null;
try {
  const raw = localStorage.getItem(KEY);
  if (raw) current = validateSpec(JSON.parse(raw));
} catch {
  current = null;
}
export const getUploadedSpec = () => current;
export function setUploadedSpec(s: DrawingSpec | null) {
  current = s;
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch {
    /* storage full */
  }
}
