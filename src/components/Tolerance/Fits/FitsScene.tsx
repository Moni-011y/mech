import { Suspense, useEffect, useMemo, useRef } from 'react';
import type { RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Html, Lightformer, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { FitId, FitView, TransitionCase } from './fitsData';
import { FITS } from './fitsData';

/*
 * Scene units: hole Ø = 1.6 (radius 0.8). Radial differences between shaft and hole are exaggerated
 * so that a 0.01–0.05 mm clearance or interference is visible; the labels show the real values.
 * The shaft axis lies on the world X axis; the bushing is centred on the origin.
 */
const HOLE_R = 0.8;
const HUB_R = 1.5;
const HUB_L = 2.2;
const SHAFT_L = 4.6;
const SHAFT_IN_X = 0.6; // shaft centre when assembled
const SHAFT_OUT_X = -4.9; // shaft centre in the exploded view
const SHAFT_CONTACT_X = -HUB_L / 2 - SHAFT_L / 2; // shaft's leading end touches the bushing face
const CYCLE = 11; // seconds per automatic demonstration

const SHAFT_R: Record<FitId, number | Record<TransitionCase, number>> = {
  clearance: 0.7,
  transition: { clearance: 0.772, interference: 0.83 },
  interference: 0.875,
};

function shaftRadius(fit: FitId, tc: TransitionCase) {
  const r = SHAFT_R[fit];
  return typeof r === 'number' ? r : r[tc];
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/* ───────────── textures & geometry ───────────── */

function makeHatchTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#e9eff7';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#9fb3cc';
  g.lineWidth = 3;
  for (let i = -128; i < 256; i += 18) {
    g.beginPath(); g.moveTo(i, 128); g.lineTo(i + 128, 0); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2.2, 2.2);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** half-section profile of the bushing in (axial, radial) coordinates, with chamfers */
function hubProfile() {
  const h = HUB_L / 2, c = 0.07, cb = 0.05;
  return [
    [-h, HOLE_R + cb], [-h, HUB_R - c], [-h + c, HUB_R], [h - c, HUB_R], [h, HUB_R - c],
    [h, HOLE_R + cb], [h - cb, HOLE_R], [-h + cb, HOLE_R],
  ] as [number, number][];
}

/** Lathe solids revolve around +Y; meshes are rotated so that +Y becomes the world X axis. */
const AXIS_X: [number, number, number] = [0, 0, -Math.PI / 2];

function useHubGeometry() {
  return useMemo(() => {
    const prof = hubProfile();
    const pts = [...prof, prof[0]].map(([a, r]) => new THREE.Vector2(r, a));
    // 270° of revolution: the quarter facing the camera is cut away to show the bore
    const body = new THREE.LatheGeometry(pts, 96, 0, Math.PI * 1.5);
    const shape = new THREE.Shape(prof.map(([a, r]) => new THREE.Vector2(a, r)));
    const section = new THREE.ShapeGeometry(shape);
    return { body, section };
  }, []);
}

function useShaftGeometry() {
  return useMemo(() => {
    const h = SHAFT_L / 2, c = 0.06;
    const pts = [[0, -h], [1 - c, -h], [1, -h + c], [1, h - c], [1 - c, h], [0, h]].map(([r, a]) => new THREE.Vector2(r, a));
    return new THREE.LatheGeometry(pts, 96);
  }, []);
}

/** thin translucent shell between two radii, 1 unit long starting at y = 0 (scaled along the fit length) */
function shellGeometry(r0: number, r1: number) {
  const pts = [[r0, 0], [r1, 0], [r1, 1], [r0, 1], [r0, 0]].map(([r, a]) => new THREE.Vector2(r, a));
  return new THREE.LatheGeometry(pts, 96);
}

/* ───────────── scene parts ───────────── */

const steel = { color: '#dfe5ec', metalness: 1, roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.18 } as const;
const hubSteel = { color: '#b9c3ce', metalness: 0.95, roughness: 0.3, clearcoat: 0.4, clearcoatRoughness: 0.3 } as const;

function Bushing({ hubRef, fit }: { hubRef: RefObject<THREE.Group | null>; fit: FitId }) {
  const { body, section } = useHubGeometry();
  const hatch = useMemo(makeHatchTexture, []);
  useEffect(() => () => { body.dispose(); section.dispose(); hatch.dispose(); }, [body, section, hatch]);
  const f = FITS[fit];
  return (
    <group ref={hubRef}>
      <mesh geometry={body} rotation={AXIS_X} castShadow receiveShadow>
        <meshPhysicalMaterial {...hubSteel} side={THREE.DoubleSide} />
      </mesh>
      {/* hatched section faces of the cutaway (CAD style) */}
      <mesh geometry={section} position={[0, 0, 0.001]}>
        <meshStandardMaterial map={hatch} roughness={0.6} metalness={0.1} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={section} rotation={[Math.PI / 2, 0, 0]} position={[0, -0.001, 0]}>
        <meshStandardMaterial map={hatch} roughness={0.6} metalness={0.1} side={THREE.DoubleSide} />
      </mesh>
      {/* Ø hole dimension on the entry face */}
      <group position={[-HUB_L / 2 - 0.03, 0, 0]}>
        <Line points={[[0, -HOLE_R, 0], [0, HOLE_R, 0]]} color="#1d4ed8" lineWidth={2} />
        <Line points={[[0, HOLE_R, 0], [0, HUB_R + 0.55, 0]]} color="#1d4ed8" lineWidth={1} dashed dashSize={0.06} gapSize={0.05} />
        {[-HOLE_R, HOLE_R].map((y) => (
          <mesh key={y} position={[0, y - Math.sign(y) * 0.07, 0]} rotation={[0, 0, y > 0 ? 0 : Math.PI]}>
            <coneGeometry args={[0.045, 0.14, 12]} />
            <meshBasicMaterial color="#1d4ed8" />
          </mesh>
        ))}
        <Html position={[0, HUB_R + 0.75, 0]} center zIndexRange={[10, 0]}>
          <div className="pointer-events-none select-none whitespace-nowrap rounded-md border border-blue-200 bg-white/90 px-2 py-0.5 text-[11px] font-bold text-blue-700 shadow-sm">
            HOLE Ø{f.hole.toFixed(3)} <span className="font-semibold text-slate-500">{f.holeTol}</span>
          </div>
        </Html>
      </group>
    </group>
  );
}

function Shaft({ shaftRef, radiusRef, fit, labelRef }: {
  shaftRef: RefObject<THREE.Group | null>;
  radiusRef: RefObject<THREE.Group | null>;
  fit: FitId;
  labelRef: RefObject<HTMLSpanElement | null>;
}) {
  const geo = useShaftGeometry();
  useEffect(() => () => geo.dispose(), [geo]);
  const f = FITS[fit];
  return (
    <group ref={shaftRef} position={[SHAFT_OUT_X, 0, 0]}>
      {/* radial scale = shaft radius; the spinning group carries a ground flat so rotation is visible */}
      <group ref={radiusRef}>
        <mesh geometry={geo} rotation={AXIS_X} castShadow>
          <meshPhysicalMaterial {...steel} />
        </mesh>
        <mesh position={[-SHAFT_L / 2 + 0.6, 0.97, 0]}>
          <boxGeometry args={[0.7, 0.06, 0.34]} />
          <meshPhysicalMaterial color="#9aa6b3" metalness={1} roughness={0.35} />
        </mesh>
      </group>
      {/* Ø shaft dimension on the trailing end face */}
      <group position={[-SHAFT_L / 2 - 0.04, 0, 0]}>
        <Line points={[[0, -1, 0], [0, 1, 0]]} color="#0f766e" lineWidth={2} />
        <Line points={[[0, -1, 0], [0, -1.75, 0]]} color="#0f766e" lineWidth={1} dashed dashSize={0.06} gapSize={0.05} />
        <Html position={[0, -1.98, 0]} center zIndexRange={[10, 0]}>
          <div className="pointer-events-none select-none whitespace-nowrap rounded-md border border-teal-200 bg-white/90 px-2 py-0.5 text-[11px] font-bold text-teal-700 shadow-sm">
            SHAFT Ø<span ref={labelRef}>{f.shaft.toFixed(3)}</span> <span className="font-semibold text-slate-500">{f.shaftTol}</span>
          </div>
        </Html>
      </group>
    </group>
  );
}

/* ───────────── animation director ───────────── */

interface DirectorProps {
  fit: FitId;
  view: FitView;
  tcase: TransitionCase;
  onCycle: () => void;
  phaseRef: RefObject<HTMLSpanElement | null>;
  shaftLabelRef: RefObject<HTMLSpanElement | null>;
}

function Assembly({ fit, view, tcase, onCycle, phaseRef, shaftLabelRef }: DirectorProps) {
  const shaft = useRef<THREE.Group>(null!);
  const radius = useRef<THREE.Group>(null!);
  const hub = useRef<THREE.Group>(null!);
  const ram = useRef<THREE.Group>(null!);
  const ramLabel = useRef<HTMLDivElement>(null);
  const zone = useRef<THREE.Mesh>(null!);
  const zoneMat = useRef<THREE.MeshBasicMaterial>(null!);
  const t0 = useRef<number | null>(null);
  const cycleIdx = useRef(0);
  const lastPhase = useRef('');
  const camState = useRef<{ k: number; fitK?: number }>({ k: 0 });
  const { camera, controls, size } = useThree() as unknown as { camera: THREE.PerspectiveCamera; controls: OrbitControlsImpl | null; size: { width: number; height: number } };

  const r = shaftRadius(fit, tcase);
  const isInterf = r > HOLE_R;
  // translucent shell: cyan gap (clearance) or orange overlap (interference)
  const shell = useMemo(() => (isInterf ? shellGeometry(HOLE_R - 0.004, r + 0.006) : shellGeometry(r + 0.004, HOLE_R - 0.004)), [r, isInterf]);
  useEffect(() => () => shell.dispose(), [shell]);

  // restart the demonstration whenever the fit or view changes
  useEffect(() => { t0.current = null; cycleIdx.current = 0; }, [fit, view]);

  const f = FITS[fit];
  useEffect(() => {
    if (shaftLabelRef.current) shaftLabelRef.current.textContent = (fit === 'transition' ? f.cases![tcase].shaft : f.shaft).toFixed(3);
  }, [fit, tcase, f, shaftLabelRef]);

  useFrame((state, dt) => {
    const now = state.clock.elapsedTime;
    if (t0.current === null) t0.current = now;
    let t = now - t0.current;
    if (view === 'auto' && t >= CYCLE) {
      t0.current = now; t = 0;
      cycleIdx.current++;
      onCycle(); // the transition fit alternates between its clearance and interference case
    }

    // --- timeline → insertion progress (0 = exploded, 1 = assembled) ---
    let ins = 0, phase = '', press = 0;
    const tt = view === 'auto' ? t : view === 'assembled' ? 5 : 0;
    const contact = (SHAFT_CONTACT_X - SHAFT_OUT_X) / (SHAFT_IN_X - SHAFT_OUT_X);
    if (tt < 1.6) { ins = 0; phase = 'Exploded view · parts before assembly'; }
    else if (fit === 'interference' && tt < 4.8) {
      if (tt < 2.6) { ins = contact * ease((tt - 1.6) / 1.0); phase = 'Positioning shaft at the bore'; }
      else { press = clamp01((tt - 2.6) / 2.2); ins = contact + (1 - contact) * ease(press); phase = 'Press fit · force applied'; }
    } else if (tt < (fit === 'transition' ? 4.6 : 4.0)) {
      const d = fit === 'transition' ? 3.0 : 2.4;
      ins = ease((tt - 1.6) / d);
      phase = fit === 'transition' ? 'Controlled push · close fit' : 'Shaft slides in freely';
    } else if (tt < 9.4) {
      ins = 1;
      phase = fit === 'clearance' ? 'Assembled · free rotation & sliding'
        : fit === 'transition' ? (tcase === 'clearance' ? 'Assembled · tiny clearance, accurate location' : 'Assembled · slight interference, located')
        : 'Assembled · locked, no relative movement';
    } else { ins = 1 - ease((tt - 9.4) / 1.6); phase = fit === 'interference' ? 'Reset demonstration' : 'Disassembly'; }

    const x = SHAFT_OUT_X + (SHAFT_IN_X - SHAFT_OUT_X) * ins;
    const held = ins >= 0.999;
    // motion inside the bore
    let spin = 0, slide = 0;
    if (held && fit === 'clearance') { spin = now * 1.6; slide = Math.sin(now * 1.3) * 0.22; }
    if (held && fit === 'transition') spin = Math.sin(now * 2.2) * 0.04;
    if (shaft.current) shaft.current.position.x = x + slide;
    if (radius.current) {
      radius.current.scale.set(1, r, r);
      radius.current.rotation.x = spin;
    }
    // press ram follows the shaft's trailing end during the press
    if (ram.current) {
      const showRam = fit === 'interference' && (press > 0 || (view !== 'exploded' && ins > contact * 0.6));
      ram.current.visible = showRam;
      if (ramLabel.current) ramLabel.current.style.display = showRam ? '' : 'none';
      ram.current.position.x = x - SHAFT_L / 2 - 0.22;
    }
    // bushing reacts slightly while being pressed
    if (hub.current) {
      const shake = fit === 'interference' && press > 0 && press < 1 ? Math.sin(now * 60) * 0.006 : 0;
      hub.current.position.y = shake;
    }
    // highlighted zone grows with the engaged length
    const lead = x + slide + SHAFT_L / 2;
    const engaged = Math.max(0, Math.min(HUB_L / 2, lead) - -HUB_L / 2);
    if (zone.current) {
      zone.current.visible = engaged > 0.02;
      zone.current.scale.set(1, Math.max(engaged, 0.001), 1);
    }
    if (zoneMat.current) zoneMat.current.opacity = (isInterf ? 0.5 : 0.32) + (isInterf && held ? 0.18 * Math.sin(now * 3) : 0);

    if (phase !== lastPhase.current) {
      lastPhase.current = phase;
      if (phaseRef.current) phaseRef.current.textContent = phase;
    }

    // --- camera: frame the exploded parts, then glide in on the assembly (keeps the user's orbit & zoom) ---
    const k = camState.current.k + (ins - camState.current.k) * Math.min(1, dt * 2.5);
    const prevTx = THREE.MathUtils.lerp(-2.95, 0.35, camState.current.k);
    // narrow (portrait) canvases need the camera further back to fit the long assembly
    const fitK = Math.max(1, 1.45 / (size.width / size.height));
    const prevD = THREE.MathUtils.lerp(1.42, 1, camState.current.k) * (camState.current.fitK ?? fitK);
    camState.current.k = k;
    const tx = THREE.MathUtils.lerp(-2.95, 0.35, k);
    const dist = THREE.MathUtils.lerp(1.42, 1, k) * fitK;
    camState.current.fitK = fitK;
    if (controls) {
      const dx = tx - prevTx;
      controls.target.x += dx;
      camera.position.x += dx;
      const off = camera.position.clone().sub(controls.target).multiplyScalar(dist / prevD);
      camera.position.copy(controls.target).add(off);
    }
  });

  const zoneColor = isInterf ? '#f97316' : '#22d3ee';
  return (
    <group>
      <Bushing hubRef={hub} fit={fit} />
      <Shaft shaftRef={shaft} radiusRef={radius} fit={fit} labelRef={shaftLabelRef} />
      {/* clearance / interference zone inside the bore */}
      <mesh ref={zone} geometry={shell} rotation={AXIS_X} position={[-HUB_L / 2, 0, 0]} renderOrder={2}>
        <meshBasicMaterial ref={zoneMat} color={zoneColor} transparent opacity={0.45} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      {/* hydraulic press ram (interference fit only) */}
      <group ref={ram} visible={false}>
        <mesh position={[-0.2, 0, 0]} rotation={AXIS_X} castShadow>
          <cylinderGeometry args={[1.05, 1.05, 0.4, 64]} />
          <meshPhysicalMaterial color="#334155" metalness={0.7} roughness={0.35} clearcoat={0.5} />
        </mesh>
        <mesh position={[-1.0, 0, 0]} rotation={AXIS_X}>
          <cylinderGeometry args={[0.38, 0.38, 1.2, 40]} />
          <meshPhysicalMaterial {...steel} />
        </mesh>
        <Html position={[-0.9, 1.45, 0]} center zIndexRange={[10, 0]}>
          <div ref={ramLabel} style={{ display: 'none' }} className="pointer-events-none select-none whitespace-nowrap rounded-md bg-orange-500 px-2 py-0.5 text-[11px] font-extrabold text-white shadow">PRESS FORCE F →</div>
        </Html>
      </group>
    </group>
  );
}

function Studio() {
  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[4, 9, 6]} intensity={1.7} castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-6, 3, -4]} intensity={0.55} color="#bcd7ff" />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#6f7f95']} />
        <Lightformer form="rect" intensity={2.6} position={[0, 6, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[18, 18, 1]} />
        <Lightformer form="rect" intensity={3} position={[0, 2.5, 6]} scale={[16, 1.4, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[0, -1.5, 6]} scale={[16, 1, 1]} color="#9cc8ff" />
        <Lightformer form="rect" intensity={1.6} position={[-8, 2, 0]} rotation={[0, Math.PI / 2, 0]} scale={[10, 4, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[8, 2, -2]} rotation={[0, -Math.PI / 2, 0]} scale={[10, 4, 1]} color="#dbe8ff" />
      </Environment>
    </>
  );
}

export interface FitsSceneProps extends DirectorProps {}

export default function FitsScene(props: FitsSceneProps) {
  return (
    <Canvas shadows dpr={[1, 1.75]} camera={{ position: [-5.5, 5.6, 18.0], fov: 34 }} gl={{ antialias: true, alpha: true }}>
      <Suspense fallback={null}>
        <Studio />
        <Assembly {...props} />
        <ContactShadows position={[0, -HUB_R - 0.25, 0]} opacity={0.35} scale={16} blur={2.4} far={4} color="#1e3a8a" />
      </Suspense>
      <OrbitControls makeDefault enablePan={false} enableDamping dampingFactor={0.08} minDistance={6} maxDistance={28}
        minPolarAngle={Math.PI / 6} maxPolarAngle={Math.PI / 1.85} target={[-2.95, 0, 0]} />
    </Canvas>
  );
}
