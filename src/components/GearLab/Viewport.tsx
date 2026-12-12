import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Grid, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { Box, Eye, Grid3x3, Pause, Play, RotateCcw, Ruler, Scan } from 'lucide-react';
import type { BuildResult, MaterialKind, Part } from '../../utils/gearlab/types';
import Annotations from './Annotations';
import { useGearLab, type ViewName } from './useGearLabStore';

const MATERIALS: Record<MaterialKind, { color: string; metalness: number; roughness: number }> = {
  steel: { color: '#c5ced9', metalness: 0.9, roughness: 0.3 },
  blue: { color: '#86aee6', metalness: 0.75, roughness: 0.32 },
  dark: { color: '#7c8796', metalness: 0.85, roughness: 0.38 },
  brass: { color: '#d1aa55', metalness: 0.9, roughness: 0.3 },
  light: { color: '#e3e8ef', metalness: 0.55, roughness: 0.45 },
};

export interface Bounds {
  center: THREE.Vector3;
  radius: number;
  minY: number;
}

export interface ViewportHandle {
  getModel: () => THREE.Object3D | null;
}

/* ---------------- Model with animation ---------------- */

function PartMesh({ part, wireframe, setRefs }: { part: Part; wireframe: boolean; setRefs: (outer: THREE.Group | null, inner: THREE.Mesh | null) => void }) {
  const outer = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Mesh>(null);
  const m = MATERIALS[part.material ?? 'steel'];
  useLayoutEffect(() => {
    setRefs(outer.current, inner.current);
    return () => setRefs(null, null);
  }, [setRefs]);
  return (
    <group ref={outer} position={part.position ?? [0, 0, 0]} quaternion={part.quaternion ? new THREE.Quaternion(...part.quaternion) : undefined}>
      <mesh ref={inner} geometry={part.geometry} name={part.name} castShadow>
        <meshStandardMaterial color={wireframe ? '#2563eb' : m.color} metalness={wireframe ? 0 : m.metalness} roughness={m.roughness} wireframe={wireframe} envMapIntensity={1.1} />
      </mesh>
    </group>
  );
}

function Model({ result, wireframe, onBounds, modelRef }: { result: BuildResult; wireframe: boolean; onBounds: (b: Bounds) => void; modelRef: React.RefObject<THREE.Group | null> }) {
  const animate = useGearLab((s) => s.animate);
  const speed = useGearLab((s) => s.speed);
  const angle = useRef(0);
  const refs = useRef<{ outer: THREE.Group | null; inner: THREE.Mesh | null }[]>([]);

  const setters = useMemo(
    () =>
      result.parts.map((_, i) => (outer: THREE.Group | null, inner: THREE.Mesh | null) => {
        refs.current[i] = { outer, inner };
      }),
    [result],
  );

  const apply = (a: number) => {
    result.parts.forEach((p, i) => {
      const r = refs.current[i];
      if (!r?.outer || !r.inner) return;
      const mo = p.motion?.(a);
      const pos = mo?.position ?? p.position ?? [0, 0, 0];
      r.outer.position.set(pos[0], pos[1], pos[2]);
      r.inner.rotation.z = mo?.spin ?? 0;
    });
  };

  useLayoutEffect(() => {
    apply(angle.current);
    const g = modelRef.current;
    if (g) {
      g.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(g);
      if (!box.isEmpty()) {
        const sphere = box.getBoundingSphere(new THREE.Sphere());
        const size = box.getSize(new THREE.Vector3());
        // Fit radius: a flat disc's bounding sphere overestimates its projected size by ~√2.
        const r = Math.min(sphere.radius, 0.5 * Math.max(size.x, size.y, size.z) * 1.12);
        onBounds({ center: sphere.center.clone(), radius: Math.max(r, 1), minY: box.min.y });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  useFrame((_, dt) => {
    if (!animate) return;
    angle.current += Math.min(dt, 0.05) * speed * 1.2;
    apply(angle.current);
  });

  return (
    <group ref={modelRef} rotation-x={-Math.PI / 2}>
      {result.parts.map((p, i) => (
        <PartMesh key={i} part={p} wireframe={wireframe} setRefs={setters[i]} />
      ))}
    </group>
  );
}

/* ---------------- Soft shadow (key light + shadow-catcher ground) ---------------- */

function SoftShadow({ bounds }: { bounds: Bounds }) {
  const light = useRef<THREE.DirectionalLight>(null);
  const { center: c, radius: r, minY } = bounds;
  useLayoutEffect(() => {
    const l = light.current;
    if (!l) return;
    l.target.position.copy(c);
    l.target.updateMatrixWorld();
    const cam = l.shadow.camera;
    cam.left = -r * 1.6;
    cam.right = r * 1.6;
    cam.top = r * 1.6;
    cam.bottom = -r * 1.6;
    cam.near = r * 0.5;
    cam.far = r * 8;
    cam.updateProjectionMatrix();
    l.shadow.normalBias = r * 0.003;
    l.shadow.needsUpdate = true;
  }, [c, r]);
  return (
    <>
      <directionalLight ref={light} position={[c.x - r * 1.0, c.y + r * 3.2, c.z - r * 0.6]} intensity={1.4} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0005} shadow-radius={6}>
        <object3D attach="target" />
      </directionalLight>
      <mesh rotation-x={-Math.PI / 2} position={[c.x, minY - 0.03, c.z]} receiveShadow renderOrder={-1}>
        <planeGeometry args={[r * 10, r * 10]} />
        <shadowMaterial transparent opacity={0.17} color="#1e3a8a" depthWrite={false} />
      </mesh>
    </>
  );
}

/* ---------------- Camera rig ---------------- */

const VIEW_DIRS: Record<ViewName, THREE.Vector3> = {
  iso: new THREE.Vector3(1, 0.85, 1.15).normalize(),
  front: new THREE.Vector3(0, 0, 1),
  top: new THREE.Vector3(0.0001, 1, 0.0001).normalize(),
  side: new THREE.Vector3(1, 0, 0),
};

function CameraRig({ bounds }: { bounds: Bounds | null }) {
  const view = useGearLab((s) => s.view);
  const { camera, controls } = useThree() as unknown as { camera: THREE.PerspectiveCamera; controls: { target: THREE.Vector3; update: () => void } | null };
  const anim = useRef<{ from: THREE.Vector3; to: THREE.Vector3; tFrom: THREE.Vector3; tTo: THREE.Vector3; t: number; near: number; far: number } | null>(null);
  const lastNonce = useRef(-1);
  const fitUntil = useRef(0);
  const fitted = useRef<{ name: ViewName; radius: number } | null>(null);

  useEffect(() => {
    if (!bounds || !controls) return;
    const now = performance.now();
    let name: ViewName | null = null;
    if (view.nonce !== lastNonce.current) {
      lastNonce.current = view.nonce;
      name = view.name === 'fit' ? 'iso' : view.name;
      if (view.name === 'fit') fitUntil.current = now + 600;
    } else if (fitted.current && (now < fitUntil.current || bounds.radius > fitted.current.radius * 2.2 || bounds.radius < fitted.current.radius * 0.45)) {
      name = fitted.current.name;
    } else if (!fitted.current) name = 'iso';
    if (!name) return;
    fitted.current = { name, radius: bounds.radius };
    const fov = (camera.fov * Math.PI) / 180;
    const aspect = Math.max(0.5, Math.min(camera.aspect, 2));
    const dist = (bounds.radius / Math.sin(fov / 2)) * (aspect < 1 ? 1.05 / aspect : 0.98);
    const to = bounds.center.clone().addScaledVector(VIEW_DIRS[name], dist);
    anim.current = { from: camera.position.clone(), to, tFrom: controls.target.clone(), tTo: bounds.center.clone(), t: 0, near: Math.max(0.05, dist / 200), far: dist * 40 };
  }, [view, bounds, camera, controls]);

  useFrame((state, dt) => {
    const a = anim.current;
    if (!a || !controls) return;
    const cam = state.camera as THREE.PerspectiveCamera;
    if (a.t === 0) {
      cam.near = a.near;
      cam.far = a.far;
      cam.updateProjectionMatrix();
    }
    a.t = Math.min(1, a.t + dt / 0.45);
    const e = 1 - Math.pow(1 - a.t, 3);
    cam.position.lerpVectors(a.from, a.to, e);
    controls.target.lerpVectors(a.tFrom, a.tTo, e);
    controls.update();
    if (a.t >= 1) anim.current = null;
  });
  return null;
}

/* ---------------- Viewport ---------------- */

interface Props {
  result: BuildResult | null;
  stale: boolean;
  modelName: string;
  animated: boolean;
}

const Viewport = forwardRef<ViewportHandle, Props>(function Viewport({ result, stale, modelName, animated }, ref) {
  const { wireframe, dims, grid, animate, speed, toggle, setSpeed, requestView } = useGearLab();
  const modelRef = useRef<THREE.Group>(null);
  const [bounds, setBounds] = useState<Bounds | null>(null);
  useImperativeHandle(ref, () => ({ getModel: () => modelRef.current }), []);

  const tris = useMemo(() => {
    if (!result) return 0;
    return result.parts.reduce((n, p) => n + (p.geometry.index ? p.geometry.index.count : p.geometry.getAttribute('position').count) / 3, 0);
  }, [result]);

  const cell = bounds ? (bounds.radius > 150 ? 10 : bounds.radius > 40 ? 5 : bounds.radius > 12 ? 1 : 0.5) : 1;
  const btn = 'gl-tool';
  const on = (v: boolean) => (v ? `${btn} gl-tool--on` : btn);

  return (
    <div data-gl-viewport className="relative h-full w-full overflow-hidden rounded-xl border border-blue-100 bg-gradient-to-b from-white via-[#f4f8ff] to-[#e3edfb]">
      <Canvas shadows="soft" dpr={[1, 2]} camera={{ fov: 35, position: [120, 100, 140], near: 0.5, far: 5000 }} gl={{ antialias: true, alpha: true }} style={{ touchAction: 'none' }}>
        <hemisphereLight args={['#ffffff', '#c9dbf5', 0.55]} />
        <directionalLight position={[-80, 40, -60]} intensity={0.45} />
        <Environment resolution={256} frames={1}>
          <Lightformer intensity={2.2} position={[0, 6, -9]} scale={[12, 12, 1]} />
          <Lightformer intensity={1.4} rotation-y={Math.PI / 2} position={[-6, 1, -1]} scale={[12, 2.5, 1]} />
          <Lightformer intensity={1.4} rotation-y={-Math.PI / 2} position={[8, 1, 0]} scale={[16, 2.5, 1]} />
          <Lightformer form="ring" color="#bcd4ff" intensity={3} scale={8} position={[-12, 5, 12]} target={[0, 0, 0]} />
          <Lightformer intensity={0.8} rotation-x={Math.PI / 2} position={[0, -6, 0]} scale={[20, 20, 1]} color="#dbe7fb" />
        </Environment>
        <OrbitControls makeDefault enableDamping dampingFactor={0.08} enablePan screenSpacePanning />
        <CameraRig bounds={bounds} />
        {result && <Model result={result} wireframe={wireframe} onBounds={setBounds} modelRef={modelRef} />}
        {result && dims && bounds && (
          <group rotation-x={-Math.PI / 2}>
            <Annotations dims={result.dims} scale={bounds.radius} />
          </group>
        )}
        {bounds && grid && (
          <Grid
            position={[bounds.center.x, bounds.minY - 0.02, bounds.center.z]}
            args={[10, 10]}
            infiniteGrid
            cellSize={cell}
            sectionSize={cell * 10}
            cellThickness={0.6}
            sectionThickness={1.1}
            cellColor="#c7d6ee"
            sectionColor="#7ea3dc"
            fadeDistance={bounds.radius * 9}
            fadeStrength={1.4}
          />
        )}
        {bounds && !wireframe && <SoftShadow bounds={bounds} />}
      </Canvas>

      {/* Top-left: views */}
      <div className="pointer-events-none absolute left-2 top-2 flex flex-wrap gap-1.5">
        <div className="gl-toolbar pointer-events-auto">
          {(['iso', 'front', 'top', 'side'] as ViewName[]).map((v) => (
            <button key={v} className={btn} onClick={() => requestView(v)} title={`${v} view`}>
              {v === 'iso' ? <Box className="h-3.5 w-3.5" /> : null}
              <span className="capitalize">{v}</span>
            </button>
          ))}
          <button className={btn} onClick={() => requestView('fit')} title="Reset view (fit model)">
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Top-right: display toggles */}
      <div className="pointer-events-none absolute bottom-2 right-2 flex justify-end sm:bottom-auto sm:top-2">
        <div className="gl-toolbar pointer-events-auto">
          <button className={on(!wireframe)} onClick={() => toggle('wireframe')} title="Solid / wireframe" aria-pressed={!wireframe}>
            {wireframe ? <Scan className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{wireframe ? 'Wire' : 'Solid'}</span>
          </button>
          <button className={on(dims)} onClick={() => toggle('dims')} title="Dimension annotations" aria-pressed={dims}>
            <Ruler className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Dims</span>
          </button>
          <button className={on(grid)} onClick={() => toggle('grid')} title="Grid" aria-pressed={grid}>
            <Grid3x3 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Grid</span>
          </button>
        </div>
      </div>

      {/* Bottom-left: animation */}
      {animated && (
        <div className="pointer-events-none absolute bottom-2 left-2">
          <div className="gl-toolbar pointer-events-auto">
            <button className={on(animate)} onClick={() => toggle('animate')} aria-pressed={animate} title="Meshing / motion animation">
              {animate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{animate ? 'Pause' : 'Animate'}</span>
            </button>
            <input type="range" min={0.1} max={4} step={0.1} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="w-16 accent-blue-600 sm:w-24" aria-label="Animation speed" />
          </div>
        </div>
      )}

      {/* Bottom-right: status */}
      <div className="pointer-events-none absolute bottom-2 right-2 hidden flex-col items-end gap-1 sm:flex">
        <div className="rounded-md border border-blue-100 bg-white/85 px-2 py-1 font-mono text-[10px] text-slate-500 shadow-sm backdrop-blur">
          {modelName} · {Math.round(tris).toLocaleString()} tris · mm
        </div>
      </div>

      {stale && (
        <div className="absolute inset-x-2 top-12 mx-auto max-w-md rounded-lg border border-red-200 bg-red-50/95 px-3 py-2 text-center text-xs font-semibold text-red-700 shadow">
          Model not regenerated — fix the errors listed in the checks panel. {result ? 'Showing the last valid geometry.' : ''}
        </div>
      )}
    </div>
  );
});

export default Viewport;
