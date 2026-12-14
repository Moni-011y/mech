/* Procedural 3D assembly of the specialized folding wheelchair (units: metres).
 * x = width (right +), y = up, z = forward. Real proportions: 24" rear wheels,
 * ≈ 500 mm seat height, 420 mm seat width, folding X-linkage between the side frames. */
import { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import type { MutableRefObject, ReactNode } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import { ContactShadows, Environment, Grid, Html, Lightformer, OrbitControls, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import {
  DEMO_DURATION, FOLDED_HALF_WIDTH, OPEN_HALF_WIDTH, PART_BY_ID, WHEEL_OUTSET, demoFold, demoGhost, demoStepAt, overallWidthMm,
} from './wheelchairData';
import type { PartId } from './wheelchairData';

type V3 = [number, number, number];

/* ───────── shared animation state ───────── */
export interface Sim {
  fold: number; // 0 open → 1 folded (eased)
  explode: number; // 0 assembled → 1 exploded (eased)
  ghost: number; // 0–1 fade of parts outside the focus set
  focusGlow: number; // 0–1 glow on focus parts (demo)
  spin: number; // rear wheel roll angle (rad)
  swivel: number; // caster swivel (rad)
  foot: number; // footplate height adjust (-1..1)
  w: number; // current half width of the side frames
  top: number; // seat-rail height
  time: number;
}

export interface DemoState {
  active: boolean;
  playing: boolean;
  t: number;
}

export type CamView = 'default' | 'exploded' | 'front';

export interface SceneConfig {
  exploded: boolean;
  folded: boolean;
  spinning: boolean;
  swivelDeg: number;
  footAdjust: number;
  autoRotate: boolean;
  labels: boolean;
  highlight: PartId[];
  camRequest: { id: number; view: CamView };
}

interface Ctx {
  sim: MutableRefObject<Sim>;
  highlight: Set<PartId>;
  focus: Set<PartId>;
  labels: boolean;
  hover: MutableRefObject<PartId | null>;
  onSelect: (id: PartId) => void;
}
const SceneCtx = createContext<Ctx | null>(null);
const useScene = () => useContext(SceneCtx)!;

/* ───────── materials (one set per part instance so each can glow / fade independently) ───────── */
interface Mats {
  frame: THREE.MeshPhysicalMaterial;
  chrome: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  fabric: THREE.MeshStandardMaterial;
  foam: THREE.MeshStandardMaterial;
  plastic: THREE.MeshStandardMaterial;
  accent: THREE.MeshStandardMaterial;
  guard: THREE.MeshPhysicalMaterial;
}
function makeMats(): Mats {
  return {
    frame: new THREE.MeshPhysicalMaterial({ color: '#33475f', metalness: 0.78, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.25 }),
    chrome: new THREE.MeshStandardMaterial({ color: '#e3eaf2', metalness: 1, roughness: 0.16 }),
    rubber: new THREE.MeshStandardMaterial({ color: '#1b1f26', metalness: 0, roughness: 0.82 }),
    fabric: new THREE.MeshStandardMaterial({ color: '#233042', metalness: 0, roughness: 0.95 }),
    foam: new THREE.MeshStandardMaterial({ color: '#2b3a4e', metalness: 0, roughness: 0.78 }),
    plastic: new THREE.MeshStandardMaterial({ color: '#141b26', metalness: 0.1, roughness: 0.45 }),
    accent: new THREE.MeshStandardMaterial({ color: '#0ea5e9', metalness: 0.55, roughness: 0.3 }),
    guard: new THREE.MeshPhysicalMaterial({ color: '#1e293b', metalness: 0.2, roughness: 0.3, transparent: true, opacity: 0.55 }),
  };
}
const MatCtx = createContext<Mats | null>(null);
const useMats = () => useContext(MatCtx)!;
const GLOW = new THREE.Color('#38bdf8');

/* ───────── geometry helpers ───────── */
const Y_AXIS = new THREE.Vector3(0, 1, 0);
function rodTransform(a: THREE.Vector3, b: THREE.Vector3, obj: THREE.Object3D) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  obj.position.copy(a).add(b).multiplyScalar(0.5);
  obj.quaternion.setFromUnitVectors(Y_AXIS, dir.normalize());
  obj.scale.set(1, len, 1);
}

function Rod({ a, b, r = 0.0127, m }: { a: V3; b: V3; r?: number; m: THREE.Material }) {
  const ref = useRef<THREE.Mesh>(null);
  useEffect(() => {
    if (ref.current) rodTransform(new THREE.Vector3(...a), new THREE.Vector3(...b), ref.current);
  });
  return (
    <mesh ref={ref} material={m} castShadow>
      <cylinderGeometry args={[r, r, 1, 18]} />
    </mesh>
  );
}

function Bend({ pts, r = 0.0127, m }: { pts: V3[]; r?: number; m: THREE.Material }) {
  const key = JSON.stringify(pts);
  const geo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal', 0.5);
    return new THREE.TubeGeometry(curve, 64, r, 16, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, r]);
  return <mesh geometry={geo} material={m} castShadow />;
}

/** cylinder whose axis runs along x */
function AxleX({ p, r, len, m }: { p: V3; r: number; len: number; m: THREE.Material }) {
  return (
    <mesh position={p} rotation={[0, 0, Math.PI / 2]} material={m} castShadow>
      <cylinderGeometry args={[r, r, len, 24]} />
    </mesh>
  );
}
/** cylinder whose axis runs along z */
function AxleZ({ p, r, len, m }: { p: V3; r: number; len: number; m: THREE.Material }) {
  return (
    <mesh position={p} rotation={[Math.PI / 2, 0, 0]} material={m} castShadow>
      <cylinderGeometry args={[r, r, len, 24]} />
    </mesh>
  );
}

/* ───────── selectable part wrapper ───────── */
interface PartProps {
  id: PartId;
  side?: 1 | -1 | 0;
  offset: V3; // explode offset (x is outward for sided parts)
  anchor: V3; // label position (part-local)
  follow?: (sim: Sim, g: THREE.Group) => void; // extra per-frame placement
  children: ReactNode;
}

function Part({ id, side = 0, offset, anchor, follow, children }: PartProps) {
  const { sim, highlight, focus, labels, hover, onSelect } = useScene();
  const mats = useMemo(makeMats, []);
  const group = useRef<THREE.Group>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const transparentState = useRef(false);
  const info = PART_BY_ID[id];
  const isSel = highlight.has(id);
  const showLabel = (labels || isSel) && side !== -1;

  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);

  useFrame(() => {
    const s = sim.current;
    const g = group.current;
    if (!g) return;
    const sx = side === 0 ? 1 : side;
    g.position.set(offset[0] * sx * s.explode, offset[1] * s.explode, offset[2] * s.explode);
    follow?.(s, g);

    const inFocus = focus.has(id);
    const hovered = hover.current === id;
    const pulse = 0.5 + 0.5 * Math.sin(s.time * 4);
    let glow = 0;
    if (isSel) glow = 0.55 + 0.3 * pulse;
    else if (inFocus && s.focusGlow > 0) glow = s.focusGlow * (0.55 + 0.3 * pulse);
    if (hovered) glow = Math.max(glow, 0.35);
    const opacity = inFocus || isSel ? 1 : 1 - 0.78 * s.ghost;
    const transparent = opacity < 0.995;

    for (const [name, m] of Object.entries(mats) as [keyof Mats, THREE.MeshStandardMaterial][]) {
      m.emissive.copy(GLOW);
      m.emissiveIntensity = glow;
      const base = name === 'guard' ? 0.55 : 1;
      m.opacity = base * opacity;
      if (name !== 'guard' && transparent !== transparentState.current) {
        m.transparent = transparent;
        m.needsUpdate = true;
      }
      if (name !== 'guard') m.depthWrite = opacity > 0.6;
    }
    transparentState.current = transparent;
    if (labelRef.current) labelRef.current.style.opacity = String(opacity < 0.5 ? 0.25 : 1);
  });

  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    hover.current = id;
    document.body.style.cursor = 'pointer';
  };
  const onOut = () => {
    if (hover.current === id) hover.current = null;
    document.body.style.cursor = '';
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 5) return; // it was a drag, not a click
    onSelect(id);
  };

  return (
    <MatCtx.Provider value={mats}>
      <group ref={group} onPointerOver={onOver} onPointerOut={onOut} onClick={onClick}>
        {children}
        {showLabel && (
          <Html position={anchor} center zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}>
            <div
              ref={labelRef}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-bold shadow-lg backdrop-blur-md transition-opacity ${
                isSel ? 'border-sky-400 bg-sky-500/90 text-white' : 'border-white/70 bg-white/85 text-slate-700'
              }`}
            >
              <span className={`flex h-4 w-4 items-center justify-center rounded-full font-mono text-[9.5px] ${isSel ? 'bg-white text-sky-600' : 'bg-slate-800 text-white'}`}>
                {info.ref}
              </span>
              {info.name}
            </div>
          </Html>
        )}
      </group>
    </MatCtx.Provider>
  );
}

/* ───────── sub-assemblies ───────── */
const CANE: V3[] = [
  [0, 0.2, -0.165],
  [0, 0.55, -0.214],
  [0, 0.86, -0.258],
  [0, 0.905, -0.29],
  [0, 0.915, -0.345],
];

function SideFrame({ s }: { s: 1 | -1 }) {
  const m = useMats();
  return (
    <>
      <Bend pts={CANE} m={m.frame} />
      <Rod a={[0, 0.2, -0.165]} b={[0, 0.2, 0.3]} m={m.frame} />
      <Rod a={[0, 0.2, 0.3]} b={[0, 0.445, 0.262]} m={m.frame} />
      <Rod a={[0, 0.445, 0.262]} b={[0, 0.445, -0.2]} m={m.frame} />
      {/* diagonal gusset + caster housing bracket */}
      <Rod a={[0, 0.2, 0.05]} b={[0, 0.445, -0.06]} r={0.009} m={m.frame} />
      <Rod a={[0, 0.215, 0.29]} b={[0, 0.25, 0.33]} r={0.011} m={m.frame} />
      {/* axle plate */}
      <RoundedBox args={[0.012, 0.085, 0.1]} radius={0.004} position={[s * 0.014, 0.3, -0.14]} material={m.frame} />
      <Rod a={[0, 0.2, -0.13]} b={[0, 0.27, -0.14]} r={0.009} m={m.frame} />
      {/* saddle clips that locate the X-linkage seat rails */}
      {[-0.1, 0.16].map((z) => (
        <RoundedBox key={z} args={[0.034, 0.022, 0.045]} radius={0.006} position={[0, 0.462, z]} material={m.accent} />
      ))}
      {/* push-handle grip */}
      <AxleZ p={[0, 0.915, -0.335]} r={0.017} len={0.1} m={m.foam} />
      {/* end caps */}
      <AxleZ p={[0, 0.2, 0.302]} r={0.014} len={0.01} m={m.plastic} />
    </>
  );
}

function RearWheel({ s }: { s: 1 | -1 }) {
  const m = useMats();
  const { sim } = useScene();
  const spinRef = useRef<THREE.Group>(null);
  useFrame(() => {
    if (spinRef.current) spinRef.current.rotation.z = sim.current.spin * s;
  });
  const spokes = useMemo(() => {
    const out: { a: V3; b: V3 }[] = [];
    const n = 24;
    for (let i = 0; i < n; i++) {
      const ah = (i / n) * Math.PI * 2;
      const flange = i % 2 === 0 ? 0.022 : -0.022;
      const ar = ah + (i % 4 < 2 ? 0.42 : -0.42);
      out.push({ a: [Math.cos(ah) * 0.034, Math.sin(ah) * 0.034, flange], b: [Math.cos(ar) * 0.266, Math.sin(ar) * 0.266, 0] });
    }
    return out;
  }, []);
  const standoffs = useMemo(() => Array.from({ length: 6 }, (_, i) => (i / 6) * Math.PI * 2), []);

  return (
    <group position={[s * WHEEL_OUTSET, 0.305, -0.13]} rotation={[0, Math.PI / 2, 0]}>
      <group ref={spinRef}>
        <mesh material={m.rubber} castShadow>
          <torusGeometry args={[0.288, 0.017, 20, 96]} />
        </mesh>
        <mesh material={m.chrome}>
          <torusGeometry args={[0.27, 0.011, 12, 96]} />
        </mesh>
        {spokes.map((sp, i) => (
          <Rod key={i} a={sp.a} b={sp.b} r={0.0016} m={m.chrome} />
        ))}
        <mesh rotation={[Math.PI / 2, 0, 0]} material={m.chrome}>
          <cylinderGeometry args={[0.036, 0.036, 0.05, 28]} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={m.frame}>
          <cylinderGeometry args={[0.022, 0.022, 0.08, 20]} />
        </mesh>
        {/* push handrim on the outer side */}
        <mesh position={[0, 0, s * 0.042]} material={m.chrome} castShadow>
          <torusGeometry args={[0.258, 0.0095, 14, 96]} />
        </mesh>
        {standoffs.map((a) => (
          <Rod key={a} a={[Math.cos(a) * 0.268, Math.sin(a) * 0.268, 0]} b={[Math.cos(a) * 0.258, Math.sin(a) * 0.258, s * 0.042]} r={0.0045} m={m.chrome} />
        ))}
      </group>
      {/* quick-release axle cap */}
      <mesh position={[0, 0, s * 0.05]} rotation={[Math.PI / 2, 0, 0]} material={m.accent}>
        <cylinderGeometry args={[0.014, 0.014, 0.02, 18]} />
      </mesh>
    </group>
  );
}

function Caster() {
  const m = useMats();
  const { sim } = useScene();
  const fork = useRef<THREE.Group>(null);
  const wheel = useRef<THREE.Group>(null);
  useFrame(() => {
    if (fork.current) fork.current.rotation.y = sim.current.swivel;
    if (wheel.current) wheel.current.rotation.x = sim.current.spin * (0.305 / 0.095);
  });
  return (
    <group position={[0, 0, 0.33]}>
      {/* stem housing */}
      <mesh position={[0, 0.268, 0]} material={m.frame} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.07, 24]} />
      </mesh>
      <mesh position={[0, 0.307, 0]} material={m.plastic}>
        <cylinderGeometry args={[0.022, 0.022, 0.01, 24]} />
      </mesh>
      <group ref={fork} position={[0, 0.232, 0]}>
        <RoundedBox args={[0.068, 0.012, 0.075]} radius={0.004} position={[0, 0, -0.022]} material={m.chrome} />
        {[-0.026, 0.026].map((x) => (
          <RoundedBox key={x} args={[0.007, 0.15, 0.03]} radius={0.003} position={[x, -0.07, -0.04]} material={m.chrome} />
        ))}
        <group ref={wheel} position={[0, -0.137, -0.04]}>
          <mesh rotation={[0, 0, Math.PI / 2]} material={m.rubber} castShadow>
            <cylinderGeometry args={[0.095, 0.095, 0.032, 40]} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]} material={m.chrome}>
            <cylinderGeometry args={[0.06, 0.06, 0.036, 6]} />
          </mesh>
          <AxleX p={[0, 0, 0]} r={0.007} len={0.062} m={m.chrome} />
        </group>
      </group>
    </group>
  );
}

function Footrest({ s }: { s: 1 | -1 }) {
  const m = useMats();
  const { sim } = useScene();
  const lower = useRef<THREE.Group>(null);
  const plate = useRef<THREE.Group>(null);
  useFrame(() => {
    const st = sim.current;
    if (lower.current) lower.current.position.y = st.foot * 0.04;
    if (plate.current) {
      const flip = Math.min(1, st.fold * 2.2);
      const e = flip * flip * (3 - 2 * flip);
      plate.current.rotation.z = -s * e * Math.PI * 0.47;
    }
  });
  const x = -s * 0.012;
  return (
    <>
      <Rod a={[x, 0.445, 0.262]} b={[x, 0.3, 0.335]} r={0.0115} m={m.frame} />
      <AxleX p={[0, 0.445, 0.262]} r={0.016} len={0.04} m={m.accent} />
      <group ref={lower}>
        <Rod a={[x, 0.33, 0.32]} b={[x, 0.15, 0.405]} r={0.0095} m={m.chrome} />
        <group ref={plate} position={[x, 0.142, 0.43]}>
          <RoundedBox args={[0.15, 0.012, 0.115]} radius={0.005} position={[-s * 0.075, 0, 0]} material={m.plastic} castShadow />
          <AxleZ p={[0, 0, 0]} r={0.008} len={0.12} m={m.chrome} />
        </group>
      </group>
    </>
  );
}

function Armrest({ s }: { s: 1 | -1 }) {
  const m = useMats();
  return (
    <>
      <Rod a={[s * 0.012, 0.445, -0.1]} b={[s * 0.012, 0.7, -0.1]} r={0.011} m={m.frame} />
      <Rod a={[s * 0.012, 0.445, 0.16]} b={[s * 0.012, 0.7, 0.16]} r={0.011} m={m.frame} />
      <RoundedBox args={[0.055, 0.036, 0.3]} radius={0.014} smoothness={4} position={[s * 0.012, 0.72, 0.03]} material={m.foam} castShadow />
      {/* clothing guard between seat and wheel */}
      <RoundedBox args={[0.004, 0.17, 0.25]} radius={0.002} position={[s * 0.03, 0.56, 0.02]} material={m.guard} />
    </>
  );
}

function Brake({ s }: { s: 1 | -1 }) {
  const m = useMats();
  return (
    <>
      <RoundedBox args={[0.03, 0.04, 0.07]} radius={0.006} position={[s * 0.022, 0.43, 0.2]} material={m.plastic} />
      <RoundedBox args={[0.022, 0.03, 0.022]} radius={0.004} position={[s * 0.052, 0.405, 0.172]} material={m.chrome} />
      <Rod a={[s * 0.03, 0.43, 0.21]} b={[s * 0.045, 0.53, 0.285]} r={0.006} m={m.chrome} />
      <mesh position={[s * 0.045, 0.535, 0.29]} material={m.rubber}>
        <sphereGeometry args={[0.014, 16, 12]} />
      </mesh>
    </>
  );
}

function AntiTip() {
  const m = useMats();
  return (
    <>
      <Rod a={[0, 0.21, -0.17]} b={[0, 0.125, -0.465]} r={0.0105} m={m.chrome} />
      <RoundedBox args={[0.03, 0.05, 0.02]} radius={0.004} position={[0, 0.1, -0.475]} material={m.plastic} />
      <AxleX p={[0, 0.065, -0.48]} r={0.025} len={0.022} m={m.rubber} />
      <AxleX p={[0, 0.065, -0.48]} r={0.006} len={0.036} m={m.chrome} />
    </>
  );
}

/* X-linkage: geometry is solved each frame from the current half width (constant member length). */
const X_BOTTOM = 0.215;
const X_TOP_OPEN = 0.48;
const X_HALF_LEN = Math.hypot(OPEN_HALF_WIDTH, (X_TOP_OPEN - X_BOTTOM) / 2);
const XZ = 0.03;

function XLinkage() {
  const m = useMats();
  const { sim } = useScene();
  const memA = useRef<THREE.Mesh>(null);
  const memB = useRef<THREE.Mesh>(null);
  const pivot = useRef<THREE.Group>(null);
  const railL = useRef<THREE.Group>(null);
  const railR = useRef<THREE.Group>(null);
  const bushL = useRef<THREE.Mesh>(null);
  const bushR = useRef<THREE.Mesh>(null);
  const a = useMemo(() => new THREE.Vector3(), []);
  const b = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const { w, top } = sim.current;
    const py = (X_BOTTOM + top) / 2;
    if (memA.current) rodTransform(a.set(w, X_BOTTOM, XZ), b.set(-w, top, XZ), memA.current);
    if (memB.current) rodTransform(a.set(-w, X_BOTTOM, XZ + 0.026), b.set(w, top, XZ + 0.026), memB.current);
    pivot.current?.position.set(0, py, XZ + 0.013);
    railL.current?.position.set(-w, top, 0);
    railR.current?.position.set(w, top, 0);
    bushL.current?.position.set(-w, X_BOTTOM, XZ + 0.026);
    bushR.current?.position.set(w, X_BOTTOM, XZ);
  });

  return (
    <>
      <mesh ref={memA} material={m.frame} castShadow>
        <cylinderGeometry args={[0.0115, 0.0115, 1, 18]} />
      </mesh>
      <mesh ref={memB} material={m.frame} castShadow>
        <cylinderGeometry args={[0.0115, 0.0115, 1, 18]} />
      </mesh>
      <group ref={pivot}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={m.accent}>
          <cylinderGeometry args={[0.014, 0.014, 0.07, 24]} />
        </mesh>
        <mesh position={[0, 0, 0.038]} rotation={[Math.PI / 2, 0, 0]} material={m.chrome}>
          <cylinderGeometry args={[0.02, 0.02, 0.006, 6]} />
        </mesh>
      </group>
      <mesh ref={bushL} rotation={[Math.PI / 2, 0, 0]} material={m.accent}>
        <cylinderGeometry args={[0.016, 0.016, 0.04, 20]} />
      </mesh>
      <mesh ref={bushR} rotation={[Math.PI / 2, 0, 0]} material={m.accent}>
        <cylinderGeometry args={[0.016, 0.016, 0.04, 20]} />
      </mesh>
      {[railL, railR].map((r, i) => (
        <group key={i} ref={r}>
          <AxleZ p={[0, 0, 0.04]} r={0.0135} len={0.44} m={m.frame} />
          <AxleZ p={[0, 0, 0.262]} r={0.0145} len={0.012} m={m.plastic} />
          <AxleZ p={[0, 0, -0.182]} r={0.0145} len={0.012} m={m.plastic} />
        </group>
      ))}
    </>
  );
}

/* sling panels that fold in a V between the two rails (half width of fabric is constant) */
const SLING_HALF = OPEN_HALF_WIDTH;

function Seat() {
  const m = useMats();
  const { sim } = useScene();
  const halves = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)];
  useFrame(() => {
    const { w, top } = sim.current;
    const phi = Math.acos(Math.min(1, w / SLING_HALF));
    halves.forEach((h, i) => {
      const s = i === 0 ? 1 : -1;
      if (!h.current) return;
      h.current.position.set(s * w, top + 0.014, 0.04);
      h.current.rotation.z = s * phi;
    });
  });
  return (
    <>
      {halves.map((h, i) => {
        const s = i === 0 ? 1 : -1;
        return (
          <group key={i} ref={h}>
            <RoundedBox args={[SLING_HALF, 0.012, 0.43]} radius={0.005} position={[-s * SLING_HALF / 2, 0, 0]} material={m.fabric} castShadow />
            <RoundedBox args={[SLING_HALF - 0.01, 0.05, 0.41]} radius={0.02} smoothness={4} position={[-s * (SLING_HALF / 2 + 0.003), 0.031, 0.005]} material={m.foam} castShadow />
          </group>
        );
      })}
    </>
  );
}

function Backrest() {
  const m = useMats();
  const { sim } = useScene();
  const halves = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)];
  useFrame(() => {
    const { w } = sim.current;
    const phi = Math.acos(Math.min(1, w / SLING_HALF));
    halves.forEach((h, i) => {
      const s = i === 0 ? 1 : -1;
      if (!h.current) return;
      h.current.position.x = s * w;
      h.current.rotation.y = -s * phi;
    });
  });
  // canes lean back ≈ 8°: hinge axis tilted about x
  return (
    <group position={[0, 0.69, -0.233]} rotation={[-0.14, 0, 0]}>
      {halves.map((h, i) => {
        const s = i === 0 ? 1 : -1;
        return (
          <group key={i} ref={h}>
            <RoundedBox args={[SLING_HALF, 0.36, 0.014]} radius={0.006} position={[-s * SLING_HALF / 2, 0, 0.004]} material={m.fabric} castShadow />
            <RoundedBox args={[SLING_HALF - 0.02, 0.15, 0.03]} radius={0.012} smoothness={4} position={[-s * (SLING_HALF / 2 + 0.006), -0.08, 0.024]} material={m.foam} />
          </group>
        );
      })}
    </group>
  );
}

/* ───────── controller: drives fold / explode / demo timeline ───────── */
const ease = (x: number) => x * x * (3 - 2 * x);

function Controller({
  cfgRef, demoRef, sim, onTick, onDemoEnd,
}: {
  cfgRef: MutableRefObject<SceneConfig>;
  demoRef: MutableRefObject<DemoState>;
  sim: MutableRefObject<Sim>;
  onTick: (t: number, widthMm: number) => void;
  onDemoEnd: () => void;
}) {
  const lin = useRef({ fold: 0, explode: 0 });
  const lastTick = useRef(0);
  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const cfg = cfgRef.current;
    const d = demoRef.current;
    const s = sim.current;
    s.time = state.clock.elapsedTime;

    if (d.active && d.playing) {
      d.t = Math.min(DEMO_DURATION, d.t + dt);
      if (d.t >= DEMO_DURATION) {
        d.playing = false;
        onDemoEnd();
      }
    }

    const step = (cur: number, target: number, speed: number) =>
      cur < target ? Math.min(target, cur + speed * dt) : Math.max(target, cur - speed * dt);
    lin.current.explode = step(lin.current.explode, d.active ? 0 : cfg.exploded ? 1 : 0, 0.8);
    s.explode = ease(lin.current.explode);

    if (d.active) {
      s.fold = demoFold(d.t);
      lin.current.fold = s.fold;
      const g = demoGhost(d.t);
      s.ghost = g;
      s.focusGlow = Math.min(1, g * 1.6);
    } else {
      lin.current.fold = step(lin.current.fold, cfg.folded ? 1 : 0, 0.42);
      s.fold = ease(lin.current.fold);
      s.ghost = Math.max(0, s.ghost - dt * 2);
      s.focusGlow = Math.max(0, s.focusGlow - dt * 2);
    }

    s.w = OPEN_HALF_WIDTH + (FOLDED_HALF_WIDTH - OPEN_HALF_WIDTH) * s.fold;
    s.top = X_BOTTOM + 2 * Math.sqrt(Math.max(0, X_HALF_LEN * X_HALF_LEN - s.w * s.w));

    const rolling = cfg.spinning || (d.active && d.playing && d.t < 4);
    if (rolling) s.spin += dt * 0.85;
    const swivelTarget = (cfg.swivelDeg * Math.PI) / 180;
    s.swivel += (swivelTarget - s.swivel) * (1 - Math.exp(-8 * dt));
    s.foot += (cfg.footAdjust - s.foot) * (1 - Math.exp(-8 * dt));

    if (s.time - lastTick.current > 0.08) {
      lastTick.current = s.time;
      onTick(d.t, overallWidthMm(s.fold));
    }
  });
  return null;
}

/* ───────── camera rig: reset / view requests and the scripted demo camera ───────── */
const VIEWS: Record<CamView, { pos: V3; target: V3 }> = {
  default: { pos: [1.55, 1.05, 1.75], target: [0, 0.42, 0] },
  exploded: { pos: [2.05, 1.35, 2.35], target: [0, 0.45, 0] },
  front: { pos: [0.2, 0.95, 2.1], target: [0, 0.45, 0] },
};
const DEMO_CAM: { t: number; pos: V3; target: V3 }[] = [
  { t: 0, pos: [2.0, 1.15, 1.25], target: [0, 0.45, 0] },
  { t: 4, pos: [1.2, 1.0, 2.0], target: [0, 0.45, 0] },
  { t: 5.6, pos: [0.78, 0.62, 1.3], target: [0, 0.4, 0.03] },
  { t: 8, pos: [0.6, 0.6, 1.32], target: [0, 0.42, 0.03] },
  { t: 9.6, pos: [0.25, 0.95, 2.05], target: [0, 0.45, 0] },
  { t: 14, pos: [0.12, 0.98, 2.0], target: [0, 0.47, 0] },
  { t: 16.5, pos: [1.3, 1.25, 1.4], target: [0, 0.5, 0] },
  { t: 19, pos: [1.45, 1.1, 1.3], target: [0, 0.46, 0] },
  { t: 21.5, pos: [-1.3, 1.0, 1.75], target: [0, 0.45, 0] },
  { t: 24.5, pos: [1.55, 1.05, 1.75], target: [0, 0.42, 0] },
  { t: 26, pos: [1.66, 1.08, 1.86], target: [0, 0.42, 0] },
];
function demoCam(t: number, pos: THREE.Vector3, target: THREE.Vector3) {
  let i = DEMO_CAM.findIndex((k) => k.t > t);
  if (i === -1) i = DEMO_CAM.length - 1;
  const k1 = DEMO_CAM[i];
  const k0 = DEMO_CAM[Math.max(0, i - 1)];
  const u = k1.t === k0.t ? 1 : ease(Math.min(1, Math.max(0, (t - k0.t) / (k1.t - k0.t))));
  pos.set(...k0.pos).lerp(new THREE.Vector3(...k1.pos), u);
  target.set(...k0.target).lerp(new THREE.Vector3(...k1.target), u);
}

function CameraRig({
  cfgRef, demoRef, controls,
}: {
  cfgRef: MutableRefObject<SceneConfig>;
  demoRef: MutableRefObject<DemoState>;
  controls: MutableRefObject<any>;
}) {
  const { camera } = useThree();
  const goal = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const lastReq = useRef(-1);
  const tmp = useMemo(() => ({ pos: new THREE.Vector3(), target: new THREE.Vector3() }), []);

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const cancel = () => {
      goal.current = null;
    };
    c.addEventListener('start', cancel);
    return () => c.removeEventListener('start', cancel);
  }, [controls]);

  useFrame((_, dt) => {
    const c = controls.current;
    if (!c) return;
    const cfg = cfgRef.current;
    const d = demoRef.current;
    if (cfg.camRequest.id !== lastReq.current) {
      const first = lastReq.current === -1;
      lastReq.current = cfg.camRequest.id;
      const v = VIEWS[cfg.camRequest.view];
      if (first) {
        camera.position.set(...v.pos);
        c.target.set(...v.target);
      } else goal.current = { pos: new THREE.Vector3(...v.pos), target: new THREE.Vector3(...v.target) };
    }
    const driving = d.active && d.playing;
    c.enabled = !driving;
    let rate = 3.2;
    let g = goal.current;
    if (driving) {
      demoCam(d.t, tmp.pos, tmp.target);
      g = tmp;
      rate = 2.4;
    }
    if (!g) return;
    const k = 1 - Math.exp(-rate * Math.min(dt, 0.05));
    camera.position.lerp(g.pos, k);
    c.target.lerp(g.target, k);
    c.update();
    if (!driving && goal.current && camera.position.distanceTo(goal.current.pos) < 0.004) goal.current = null;
  });
  return null;
}

/** widen the field of view on narrow (portrait / mobile) viewports so the whole chair stays in frame */
function AdaptiveFov() {
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / Math.max(1, size.height);
    cam.fov = aspect < 1.15 ? Math.min(60, (35 * 1.15) / aspect) : 35;
    cam.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

/* ───────── in-scene engineering annotations ───────── */
function Annotations({ sim, demoActive, stepIdx, showDim }: { sim: MutableRefObject<Sim>; demoActive: boolean; stepIdx: number; showDim: boolean }) {
  const dimRod = useRef<THREE.Mesh>(null);
  const tickL = useRef<THREE.Mesh>(null);
  const tickR = useRef<THREE.Mesh>(null);
  const dimLabelPos = useRef<THREE.Group>(null);
  const dimText = useRef<HTMLSpanElement>(null);
  const pivotGroup = useRef<THREE.Group>(null);
  const a = useMemo(() => new THREE.Vector3(), []);
  const b = useMemo(() => new THREE.Vector3(), []);
  const lastMm = useRef(0);

  useFrame(() => {
    const s = sim.current;
    const half = s.w + WHEEL_OUTSET + 0.016 + s.explode * 0.36;
    const y = 0.012;
    const z = 0.6;
    if (dimRod.current) rodTransform(a.set(-half, y, z), b.set(half, y, z), dimRod.current);
    tickL.current?.position.set(-half, y + 0.03, z);
    tickR.current?.position.set(half, y + 0.03, z);
    dimLabelPos.current?.position.set(0, y + 0.07, z);
    pivotGroup.current?.position.set(0, (X_BOTTOM + s.top) / 2, XZ + 0.05);
    const mm = overallWidthMm(s.fold);
    if (dimText.current && mm !== lastMm.current) {
      lastMm.current = mm;
      dimText.current.textContent = `${mm} mm`;
    }
  });

  const showPivot = demoActive && (stepIdx === 1 || stepIdx === 2);
  return (
    <>
      <group visible={showDim}>
        <mesh ref={dimRod}>
          <cylinderGeometry args={[0.0025, 0.0025, 1, 8]} />
          <meshBasicMaterial color="#0284c7" />
        </mesh>
        {[tickL, tickR].map((r, i) => (
          <mesh key={i} ref={r}>
            <boxGeometry args={[0.004, 0.06, 0.004]} />
            <meshBasicMaterial color="#0284c7" />
          </mesh>
        ))}
        <group ref={dimLabelPos}>
          {showDim && (
            <Html center zIndexRange={[35, 0]} style={{ pointerEvents: 'none' }}>
              <div className="whitespace-nowrap rounded-md border border-sky-300 bg-white/90 px-2 py-0.5 font-mono text-[11px] font-black text-sky-700 shadow">
                OVERALL WIDTH <span ref={dimText}>{overallWidthMm(sim.current.fold)} mm</span>
              </div>
            </Html>
          )}
        </group>
      </group>
      <group ref={pivotGroup}>
        {showPivot && (
          <Html center zIndexRange={[35, 0]} style={{ pointerEvents: 'none' }}>
            <div className="-translate-y-10 translate-x-24 whitespace-nowrap rounded-lg border border-sky-400 bg-sky-500/95 px-2.5 py-1 text-[11px] font-bold text-white shadow-lg">
              ◀ 16 · Central pivot pin + cross members
            </div>
          </Html>
        )}
      </group>
    </>
  );
}

/* ───────── scene root ───────── */
export interface WheelchairSceneProps {
  cfg: SceneConfig;
  demoRef: MutableRefObject<DemoState>;
  stepIdx: number;
  demoActive: boolean;
  onSelect: (id: PartId) => void;
  onTick: (t: number, widthMm: number) => void;
  onDemoEnd: () => void;
}

export default function WheelchairScene({ cfg, demoRef, stepIdx, demoActive, onSelect, onTick, onDemoEnd }: WheelchairSceneProps) {
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;
  const sim = useRef<Sim>({
    fold: 0, explode: 0, ghost: 0, focusGlow: 0, spin: 0, swivel: 0, foot: 0, w: OPEN_HALF_WIDTH, top: X_TOP_OPEN, time: 0,
  });
  const hover = useRef<PartId | null>(null);
  const controls = useRef<any>(null);

  const highlight = useMemo(() => new Set(cfg.highlight), [cfg.highlight]);
  const focus = useMemo(() => new Set<PartId>(demoActive ? ['xbrace'] : []), [demoActive]);
  const ctx = useMemo<Ctx>(() => ({ sim, highlight, focus, labels: cfg.labels, hover, onSelect }), [highlight, focus, cfg.labels, onSelect]);

  useEffect(() => () => {
    document.body.style.cursor = '';
  }, []);

  const sideFollow = (s: 1 | -1) => (st: Sim, g: THREE.Group) => {
    g.position.x = s * (st.w + st.explode * 0.1);
  };

  const showDim = (demoActive && stepIdx >= 2) || cfg.folded;

  return (
    <SceneCtx.Provider value={ctx}>
      <Controller cfgRef={cfgRef} demoRef={demoRef} sim={sim} onTick={onTick} onDemoEnd={onDemoEnd} />
      <CameraRig cfgRef={cfgRef} demoRef={demoRef} controls={controls} />
      <AdaptiveFov />
      <OrbitControls
        ref={controls}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={0.9}
        maxDistance={5}
        maxPolarAngle={Math.PI * 0.495}
        autoRotate={cfg.autoRotate && !demoActive}
        autoRotateSpeed={0.7}
        enablePan={false}
      />

      <hemisphereLight args={['#f4f9ff', '#9db4cc', 0.55]} />
      <directionalLight position={[2.5, 4, 2.2]} intensity={1.6} />
      <directionalLight position={[-3, 2, -2]} intensity={0.6} color="#cfe3ff" />
      <Environment resolution={256} frames={1}>
        <group rotation={[-Math.PI / 2, 0, 0]}>
          <Lightformer intensity={3} rotation-x={Math.PI / 2} position={[0, 5, -9]} scale={[10, 10, 1]} />
          {[2, 0, 2, 0, 2, 0].map((x, i) => (
            <Lightformer key={i} form="circle" intensity={2} rotation={[Math.PI / 2, 0, 0]} position={[x, 4, i * 4 - 10]} scale={[4, 1, 1]} />
          ))}
          <Lightformer intensity={1.5} rotation-y={Math.PI / 2} position={[-5, 1, -1]} scale={[50, 2, 1]} />
          <Lightformer intensity={1.5} rotation-y={-Math.PI / 2} position={[10, 1, 0]} scale={[50, 2, 1]} color="#dbeafe" />
        </group>
      </Environment>

      {/* sided sub-assemblies follow the fold (side frames slide inward together) */}
      {([1, -1] as const).map((s) => (
        <group key={s}>
          <Part id="frame" side={s} offset={[0, 0, 0]} anchor={[0, 0.98, -0.3]} follow={sideFollow(s)}>
            <SideFrame s={s} />
          </Part>
          <SidedGroup s={s}>
            <Part id="rearWheels" side={s} offset={[0.26, 0, -0.03]} anchor={[0.07, 0.64, -0.13]}>
              <RearWheel s={s} />
            </Part>
            <Part id="casters" side={s} offset={[0.08, -0.04, 0.2]} anchor={[0, 0.34, 0.36]}>
              <Caster />
            </Part>
            <Part id="footrests" side={s} offset={[0.05, -0.02, 0.3]} anchor={[-0.06, 0.1, 0.47]}>
              <Footrest s={s} />
            </Part>
            <Part id="armrests" side={s} offset={[0.07, 0.26, 0]} anchor={[0.01, 0.78, 0.05]}>
              <Armrest s={s} />
            </Part>
            <Part id="brakes" side={s} offset={[0.15, 0.08, 0.08]} anchor={[0.05, 0.58, 0.3]}>
              <Brake s={s} />
            </Part>
            <Part id="antiTip" side={s} offset={[0, -0.02, -0.24]} anchor={[0, 0.14, -0.5]}>
              <AntiTip />
            </Part>
          </SidedGroup>
        </group>
      ))}

      <Part id="xbrace" offset={[0, 0, 0]} anchor={[0.12, 0.3, 0.12]}>
        <XLinkage />
      </Part>
      <Part id="seat" offset={[0, 0.34, 0.05]} anchor={[0, 0.6, 0.12]}>
        <Seat />
      </Part>
      <Part id="backrest" offset={[0, 0.2, -0.24]} anchor={[0, 0.92, -0.27]}>
        <Backrest />
      </Part>

      <Annotations sim={sim} demoActive={demoActive} stepIdx={stepIdx} showDim={showDim} />

      <ContactShadows position={[0, 0.001, 0]} scale={3.2} blur={2.4} opacity={0.42} far={1.2} resolution={512} color="#1e3a5f" />
      <Grid
        position={[0, 0, 0]}
        args={[12, 12]}
        cellSize={0.1}
        cellThickness={0.6}
        cellColor="#b9d3ee"
        sectionSize={0.5}
        sectionThickness={1.1}
        sectionColor="#7fb0e0"
        fadeDistance={6}
        fadeStrength={1.4}
        infiniteGrid
      />
    </SceneCtx.Provider>
  );
}

/** positions a side's bolt-on modules with the side frame (fold + explode spread) */
function SidedGroup({ s, children }: { s: 1 | -1; children: ReactNode }) {
  const { sim } = useScene();
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    const st = sim.current;
    if (g.current) g.current.position.x = s * (st.w + st.explode * 0.1);
  });
  return <group ref={g}>{children}</group>;
}

export { demoStepAt };
