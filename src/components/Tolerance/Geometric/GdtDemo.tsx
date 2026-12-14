import { Suspense, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Pause, Play, RotateCcw, RefreshCw } from 'lucide-react';
import type { SymbolContent } from './gdtContent';
import { K, STATUS_COL, getStatus, type Highlight, type SceneProps } from './scenes/common';
import { StraightnessScene, FlatnessScene, CircularityScene, CylindricityScene } from './scenes/formScenes';
import { ParallelismScene, PerpendicularityScene, AngularityScene } from './scenes/orientationScenes';
import { PositionScene, ConcentricityScene, SymmetryScene } from './scenes/locationScenes';
import { CircularRunoutScene, TotalRunoutScene } from './scenes/runoutScenes';
import { ProfileLineScene, ProfileSurfaceScene } from './scenes/profileScenes';

export const SCENES: Record<string, ComponentType<SceneProps>> = {
  straightness: StraightnessScene,
  flatness: FlatnessScene,
  circularity: CircularityScene,
  cylindricity: CylindricityScene,
  'profile-line': ProfileLineScene,
  'profile-surface': ProfileSurfaceScene,
  parallelism: ParallelismScene,
  perpendicularity: PerpendicularityScene,
  angularity: AngularityScene,
  position: PositionScene,
  concentricity: ConcentricityScene,
  symmetry: SymmetryScene,
  'circular-runout': CircularRunoutScene,
  'total-runout': TotalRunoutScene,
};

const ease = (t: number) => 1 - Math.pow(1 - t, 3);

// shared lit studio (procedural — no network fetch)
export function Studio() {
  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[5, 8, 6]} intensity={1.3} />
      <directionalLight position={[-6, 3, -4]} intensity={0.5} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.4} position={[0, 7, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[16, 16, 1]} />
        <Lightformer form="rect" intensity={2.2} position={[0, 4, 6]} scale={[14, 5, 1]} />
        <Lightformer form="rect" intensity={1.4} position={[0, 3, -6]} rotation={[0, Math.PI, 0]} scale={[14, 5, 1]} />
        <Lightformer form="rect" intensity={1.6} position={[-6, 2, 3]} scale={[4, 6, 1]} />
        <Lightformer form="rect" intensity={1.4} position={[6, 1, -3]} scale={[4, 6, 1]} />
        <Lightformer form="rect" intensity={0.9} position={[0, -3, 5]} scale={[10, 2, 1]} />
      </Environment>
    </>
  );
}

// re-aims the camera when the symbol changes (a Canvas only reads its camera prop once)
function CameraRig({ camera, target }: { camera: [number, number, number]; target: [number, number, number] }) {
  const cam = useThree((st) => st.camera);
  const controls = useThree((st) => st.controls) as OrbitControlsImpl | null;
  const key = [...camera, ...target].join(',');
  useEffect(() => {
    cam.position.set(camera[0], camera[1], camera[2]);
    if (controls) {
      controls.target.set(target[0], target[1], target[2]);
      controls.update();
    } else {
      cam.lookAt(target[0], target[1], target[2]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, controls]);
  return null;
}

// moves the camera along its current view ray so its distance is (default distance / zoom)
function ZoomRig({ zoom, camera, target }: { zoom: number; camera: [number, number, number]; target: [number, number, number] }) {
  const cam = useThree((st) => st.camera);
  const controls = useThree((st) => st.controls) as OrbitControlsImpl | null;
  useEffect(() => {
    const t = controls ? controls.target : { x: target[0], y: target[1], z: target[2] };
    const base = Math.hypot(camera[0] - target[0], camera[1] - target[1], camera[2] - target[2]);
    const dx = cam.position.x - t.x;
    const dy = cam.position.y - t.y;
    const dz = cam.position.z - t.z;
    const cur = Math.hypot(dx, dy, dz) || 1;
    const k = base / zoom / cur;
    cam.position.set(t.x + dx * k, t.y + dy * k, t.z + dz * k);
    controls?.update();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom, controls]);
  return null;
}

export function GdtViewport({
  camera,
  children,
  className = 'h-[24rem] sm:h-[30rem]',
  target = [0, 0, 0],
  zoom,
  viewKey = 0,
}: {
  camera: [number, number, number];
  children: ReactNode;
  className?: string;
  target?: [number, number, number];
  /** optional zoom factor (1 = the default framing), driven by on-screen buttons */
  zoom?: number;
  /** bump to restore the default camera framing */
  viewKey?: number;
}) {
  return (
    <div className={`relative w-full overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-br from-sky-50 via-white to-blue-50 ${className}`}>
      <Canvas camera={{ position: camera, fov: 38 }} dpr={[1, 2]}>
        <Suspense fallback={null}>
          <Studio />
          {children}
        </Suspense>
        <CameraRig key={viewKey} camera={camera} target={target} />
        {zoom !== undefined && <ZoomRig zoom={zoom} camera={camera} target={target} />}
        <OrbitControls makeDefault enablePan enableZoom={false} enableDamping target={target} />
      </Canvas>
      <div className="pointer-events-none absolute bottom-2 right-3 rounded bg-blue-50 border border-blue-100 px-2 py-0.5 text-[10px] sm:text-[11px] font-bold text-blue-700">
        DRAG TO ROTATE · RIGHT-DRAG TO PAN
      </div>
    </div>
  );
}

export function useGdtAnimation(rate = 0.4) {
  const [s, setS] = useState({ p: 0, time: 0, playing: true });
  const [speed, setSpeed] = useState(1);
  const speedRef = useRef(1);
  speedRef.current = speed;

  useEffect(() => {
    if (!s.playing) return;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setS((cur) => ({ ...cur, p: Math.min(1, cur.p + dt * speedRef.current * rate), time: cur.time + dt * speedRef.current }));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [s.playing]);

  return {
    p: s.p,
    time: s.time,
    playing: s.playing,
    speed,
    setSpeed,
    play: () => setS((c) => ({ ...c, playing: true })),
    pause: () => setS((c) => ({ ...c, playing: false })),
    replay: () => setS({ p: 0, time: 0, playing: true }),
    reset: () => setS({ p: 0, time: 0, playing: false }),
  };
}

export const btn =
  'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-bold border transition shadow-sm';

export function StatusPill({ status, dev, tol }: { status: 'ok' | 'warn' | 'fail'; dev: number; tol: number }) {
  const label = status === 'fail' ? 'FAIL — outside the tolerance zone' : status === 'warn' ? 'PASS — within tolerance (near the limit)' : 'PASS — well within tolerance';
  const tone =
    status === 'fail'
      ? 'bg-red-50 border-red-200 text-red-700'
      : status === 'warn'
        ? 'bg-amber-50 border-amber-200 text-amber-800'
        : 'bg-emerald-50 border-emerald-200 text-emerald-700';
  return (
    <div className={`rounded-2xl border px-4 py-3 ${tone}`}>
      <div className="flex items-center gap-2 text-base font-extrabold">
        <span className="h-3 w-3 rounded-full" style={{ background: STATUS_COL[status] }} />
        {label}
      </div>
      <div className="mt-1 text-sm font-semibold opacity-90">
        Actual deviation {dev.toFixed(3)} mm · permitted {tol.toFixed(3)} mm
        {status !== 'fail' && dev >= tol - 1e-9 && dev > 0 ? ' · exactly on the boundary (acceptable)' : ''}
      </div>
    </div>
  );
}

export default function GdtDemo({ sym, hl, className }: { sym: SymbolContent; hl: Highlight; className?: string }) {
  const [tol, setTol] = useState(sym.range.tol);
  const [dev, setDev] = useState(sym.range.dev);
  const anim = useGdtAnimation();
  const Scene = SCENES[sym.id];

  useEffect(() => {
    setTol(sym.range.tol);
    setDev(sym.range.dev);
    anim.replay();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sym.id]);

  const shown = dev * ease(anim.p);
  const status = getStatus(shown, tol);

  const slider = 'w-full accent-blue-600';
  return (
    <div className={`space-y-4 ${className ?? ''}`}>
      <GdtViewport camera={sym.camera}>
        <Scene dv={shown * K} tz={tol * K} status={status} time={anim.time} hl={hl} devMm={shown} tolMm={tol} />
      </GdtViewport>

      <div className="flex flex-wrap items-center gap-2.5">
        {anim.playing ? (
          <button type="button" onClick={anim.pause} className={`${btn} bg-blue-600 border-blue-600 text-white hover:bg-blue-700`}>
            <Pause size={16} /> Pause
          </button>
        ) : (
          <button type="button" onClick={anim.play} className={`${btn} bg-blue-600 border-blue-600 text-white hover:bg-blue-700`}>
            <Play size={16} /> Play
          </button>
        )}
        <button type="button" onClick={anim.replay} className={`${btn} bg-white border-blue-200 text-blue-700 hover:bg-blue-50`}>
          <RefreshCw size={16} /> Replay
        </button>
        <button
          type="button"
          onClick={() => {
            setTol(sym.range.tol);
            setDev(sym.range.dev);
            anim.reset();
          }}
          className={`${btn} bg-white border-slate-200 text-slate-700 hover:bg-slate-50`}
        >
          <RotateCcw size={16} /> Reset
        </button>
        <label className="ml-auto flex items-center gap-2 text-sm font-bold text-slate-700">
          Speed
          <input type="range" min={0.25} max={3} step={0.25} value={anim.speed} onChange={(e) => anim.setSpeed(parseFloat(e.target.value))} className="w-28 accent-blue-600" />
          <span className="w-10 font-mono text-blue-700">{anim.speed.toFixed(2)}×</span>
        </label>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm space-y-4">
          <div className="text-sm font-extrabold text-slate-900">Real-time tolerance simulator</div>
          <label className="block">
            <div className="flex justify-between text-sm font-bold text-slate-700">
              <span>Tolerance value</span>
              <span className="font-mono text-blue-700">{tol.toFixed(2)} mm</span>
            </div>
            <input type="range" min={0.02} max={sym.range.tolMax} step={0.01} value={tol} onChange={(e) => setTol(parseFloat(e.target.value))} className={slider} />
          </label>
          <label className="block">
            <div className="flex justify-between text-sm font-bold text-slate-700">
              <span>Actual deviation</span>
              <span className="font-mono text-blue-700">{dev.toFixed(2)} mm</span>
            </div>
            <input
              type="range"
              min={0}
              max={sym.range.devMax}
              step={0.01}
              value={dev}
              onChange={(e) => setDev(parseFloat(e.target.value))}
              className={slider}
            />
          </label>
          <p className="text-[13px] text-slate-500 leading-relaxed">
            Deviations are magnified on screen so they are easy to see. Move the sliders and the 3D model updates instantly.
          </p>
        </div>
        <div className="space-y-3">
          <StatusPill status={status} dev={shown} tol={tol} />
          <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm text-sm font-semibold text-slate-600 space-y-2">
            <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: STATUS_COL.ok }} /> Green — well within the zone</div>
            <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: STATUS_COL.warn }} /> Yellow — inside the zone, measurable deviation</div>
            <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: STATUS_COL.fail }} /> Red — outside the zone (the boundary itself passes)</div>
            <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-[#2f7df6]" /> Blue — tolerance zone</div>
          </div>
        </div>
      </div>
    </div>
  );
}
