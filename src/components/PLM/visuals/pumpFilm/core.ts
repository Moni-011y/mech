import { createContext, useContext, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/* Core of the water-pump lifecycle film: timing helpers, the shared film clock (read by every stage scene),
   resource tracking, and the cinematic camera path. */

export type V3 = [number, number, number];
export type Quality = 'high' | 'medium';

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};
/** 0 → 1 between a and b, eased */
export const seg = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
/** 0 → 1 → 0: rises over a..b, falls over c..d */
export const win = (t: number, a: number, b: number, c: number, d: number) => seg(t, a, b) * (1 - seg(t, c, d));
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** deterministic pseudo-random in [0,1) */
export const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/* ───────────── film clock ───────────── */

export interface FilmCtl {
  /** time inside the current stage (s) */
  t: number;
  dt: number;
  playing: boolean;
  speed: number;
  /** the stage scene has built its objects; the clock waits for it */
  ready: boolean;
  quality: Quality;
  /** world point the camera looks at (drives depth of field) */
  focus: THREE.Vector3;
  invalidate: () => void;
}
export const FilmCtx = createContext<MutableRefObject<FilmCtl> | null>(null);
export const useFilm = () => useContext(FilmCtx)!;

/** run every rendered frame with the current stage time */
export function useStageFrame(cb: (t: number, dt: number, q: Quality) => void, priority = 0) {
  const ctl = useFilm();
  useFrame(() => cb(ctl.current.t, ctl.current.dt, ctl.current.quality), priority);
}

/** React state derived from stage time; re-renders only when the value changes */
export function useStageValue<T>(fn: (t: number) => T): T {
  const ctl = useFilm();
  const [v, setV] = useState<T>(() => fn(ctl.current.t));
  const last = useRef(JSON.stringify(v));
  useFrame(() => {
    const n = fn(ctl.current.t);
    const s = JSON.stringify(n);
    if (s !== last.current) {
      last.current = s;
      setV(n);
    }
  });
  return v;
}

/** mark the stage scene ready once mounted (the player keeps the veil closed until then) */
export function useReady() {
  const ctl = useFilm();
  useEffect(() => {
    ctl.current.ready = true;
    ctl.current.invalidate();
  }, [ctl]);
}

/* ───────────── resources ───────────── */

export class Res {
  geos: THREE.BufferGeometry[] = [];
  mats: THREE.Material[] = [];
  texs: THREE.Texture[] = [];
  extra: (() => void)[] = [];
  g<T extends THREE.BufferGeometry>(x: T) {
    this.geos.push(x);
    return x;
  }
  m<T extends THREE.Material>(x: T) {
    this.mats.push(x);
    return x;
  }
  t<T extends THREE.Texture>(x: T) {
    this.texs.push(x);
    return x;
  }
  /** add a shadow-casting mesh (geometry and material are tracked) */
  mesh(geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], parent?: THREE.Object3D, pos?: V3, rot?: V3) {
    this.g(geo);
    const o = new THREE.Mesh(geo, mat);
    o.castShadow = true;
    o.receiveShadow = true;
    if (pos) o.position.set(...pos);
    if (rot) o.rotation.set(...rot);
    parent?.add(o);
    return o;
  }
  dispose() {
    this.extra.forEach((f) => f());
    this.geos.forEach((g) => g.dispose());
    this.mats.forEach((m) => m.dispose());
    this.texs.forEach((x) => x.dispose());
  }
}

/** build scene objects once per mount, dispose on unmount */
export function useRes<T>(build: (r: Res, q: Quality) => T): T {
  const ctl = useFilm();
  const out = useMemo(() => {
    const r = new Res();
    return { r, v: build(r, ctl.current.quality) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => () => out.r.dispose(), [out]);
  return out.v;
}

/* ───────────── camera ───────────── */

export interface CamKey {
  t: number;
  p: V3;
  q: V3;
  fov?: number;
}
export interface CamPose {
  p: V3;
  q: V3;
  fov: number;
}

/** a camera path made of shots; inside a shot the camera glides on a Catmull-Rom spline, between shots it cuts */
export function camPath(shots: CamKey[][], baseFov = 32) {
  const starts = shots.map((s) => s[0].t);
  const fn = (t: number): CamPose => {
    let si = 0;
    while (si < shots.length - 1 && t >= starts[si + 1]) si++;
    const ks = shots[si];
    if (t <= ks[0].t || ks.length === 1) return { p: ks[0].p, q: ks[0].q, fov: ks[0].fov ?? baseFov };
    const last = ks[ks.length - 1];
    if (t >= last.t) return { p: last.p, q: last.q, fov: last.fov ?? baseFov };
    let i = 0;
    while (i < ks.length - 2 && t > ks[i + 1].t) i++;
    const u0 = (t - ks[i].t) / (ks[i + 1].t - ks[i].t);
    // ease in at the first key and out at the last key of a shot; constant glide in between
    const u = i === 0 && ks.length === 2 ? smooth(u0) : i === 0 ? u0 * u0 * (2 - u0) * 0.5 + u0 * 0.5 : i === ks.length - 2 ? u0 * (1 + u0 * (1 - u0)) * 0.5 + u0 * 0.5 : u0;
    const k0 = ks[Math.max(0, i - 1)];
    const k1 = ks[i];
    const k2 = ks[i + 1];
    const k3 = ks[Math.min(ks.length - 1, i + 2)];
    const cr = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
    const f1 = k1.fov ?? baseFov;
    const f2 = k2.fov ?? baseFov;
    return {
      p: [0, 1, 2].map((j) => cr(k0.p[j], k1.p[j], k2.p[j], k3.p[j])) as V3,
      q: [0, 1, 2].map((j) => cr(k0.q[j], k1.q[j], k2.q[j], k3.q[j])) as V3,
      fov: f1 + (f2 - f1) * u,
    };
  };
  return { at: fn, cuts: starts.slice(1) };
}

/** orbit keys around a target: n keys from angle a0 to a1 (radians), radius r, height h */
export function orbitKeys(t0: number, t1: number, q: V3, r: number, h: number, a0: number, a1: number, n = 6, fov?: number): CamKey[] {
  return Array.from({ length: n }, (_, i) => {
    const u = i / (n - 1);
    const a = a0 + (a1 - a0) * u;
    return { t: t0 + (t1 - t0) * u, p: [q[0] + Math.sin(a) * r, q[1] + h, q[2] + Math.cos(a) * r] as V3, q, fov };
  });
}

/* ───────────── stage definition ───────────── */

export interface Beat {
  t: number;
  title: string;
  text: string;
}
export interface StageDef {
  duration: number;
  beats: Beat[];
  cam: ReturnType<typeof camPath>;
  /** background colour behind the canvas (fog matches it) */
  bg: string;
  /** on-screen tags shown between t0 and t1 (e.g. slow motion) */
  tags?: { t0: number; t1: number; text: string }[];
}
