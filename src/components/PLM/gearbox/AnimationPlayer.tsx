import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, Pause, Play, RotateCcw, ScanSearch, Timer } from 'lucide-react';
import { useNearViewport } from '../../SheetMetal/SmViewport';

/* Shared player for the PLM film-style 3D animations: deterministic timeline (scrub, replay, slow motion),
   keyframed camera that hands over to the learner on drag, fullscreen, and an on-demand render loop. */

export interface Step {
  t: number;
  title: string;
  text: string;
  /** optional teaching detail, shown in a panel under the film when present */
  doing?: string;
  why?: string;
  terms?: string[];
  /** where a jump to this step lands (default: its start), e.g. just after a fade-in */
  at?: number;
}
export interface CamKey {
  t: number;
  pos: [number, number, number];
  target: [number, number, number];
}

interface Ctl {
  t: number;
  playing: boolean;
  speed: number;
  autoCam: boolean;
  invalidate: () => void;
}
const CtlCtx = createContext<MutableRefObject<Ctl> | null>(null);

/** read the current film time inside a <Canvas> child */
export function useFilmTime(cb: (t: number) => void) {
  const ctl = useContext(CtlCtx)!;
  useFrame(() => cb(ctl.current.t));
}

const ease = (x: number) => x * x * (3 - 2 * x);
function camAt(keys: CamKey[], t: number) {
  if (t <= keys[0].t) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i].t) {
      const a = keys[i - 1], b = keys[i];
      const u = ease((t - a.t) / (b.t - a.t));
      const mix = (p: number[], q: number[]) => p.map((v, k) => v + (q[k] - v) * u) as [number, number, number];
      // orbit around the target (radius, azimuth by the shortest way round, height) so the model never gets closer mid-move
      const pol = (k: CamKey) => {
        const dx = k.pos[0] - k.target[0], dz = k.pos[2] - k.target[2];
        return { r: Math.hypot(dx, dz), th: Math.atan2(dx, dz), h: k.pos[1] - k.target[1] };
      };
      const pa = pol(a), pb = pol(b);
      let d = pb.th - pa.th;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      const tg = mix(a.target, b.target);
      const r = pa.r + (pb.r - pa.r) * u, th = pa.th + d * u, h = pa.h + (pb.h - pa.h) * u;
      return { t, pos: [tg[0] + r * Math.sin(th), tg[1] + h, tg[2] + r * Math.cos(th)] as [number, number, number], target: tg };
    }
  }
  return keys[keys.length - 1];
}

function Driver({ ctl, duration, keys, cameraAt, onUi }: { ctl: MutableRefObject<Ctl>; duration: number; keys: CamKey[]; cameraAt?: (t: number) => CamKey; onUi: (t: number, playing: boolean) => void }) {
  const invalidate = useThree((s) => s.invalidate);
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null;
  const lastUi = useRef(-1);

  useEffect(() => {
    ctl.current.invalidate = invalidate;
    invalidate();
  }, [ctl, invalidate]);

  useEffect(() => {
    if (!controls) return;
    const stop = () => {
      ctl.current.autoCam = false;
    };
    controls.addEventListener('start', stop);
    return () => controls.removeEventListener('start', stop);
  }, [controls, ctl]);

  useFrame((_, dt) => {
    const c = ctl.current;
    if (c.playing) {
      c.t = Math.min(duration, c.t + Math.min(dt, 0.1) * c.speed);
      if (c.t >= duration) {
        c.playing = false;
        onUi(c.t, false);
      }
    }
    if (c.autoCam && controls) {
      const k = cameraAt ? cameraAt(c.t) : camAt(keys, c.t);
      camera.position.set(...k.pos);
      controls.target.set(...k.target);
      controls.update();
    }
    const q = Math.floor(c.t * 10);
    if (q !== lastUi.current) {
      lastUi.current = q;
      onUi(c.t, c.playing);
    }
    if (c.playing) invalidate(); // drei's OrbitControls requests its own frames while damping
  });
  return null;
}

export function IndustrialStage({ children, floorY = -1.62 }: { children: ReactNode; floorY?: number }) {
  return (
    <>
      <ambientLight intensity={0.28} />
      <hemisphereLight args={['#dbeafe', '#8ea4bd', 0.5]} />
      <directionalLight
        position={[5, 9, 6]}
        intensity={2.2}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-camera-near={1}
        shadow-camera-far={30}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-6, 3, -4]} intensity={0.6} color="#bcd7ff" />
      <Environment resolution={256} frames={1}>
        <Lightformer intensity={2.2} rotation-x={Math.PI / 2} position={[0, 6, 0]} scale={[10, 10, 1]} color="#ffffff" />
        <Lightformer intensity={1.4} rotation-y={Math.PI / 2} position={[-6, 2, 0]} scale={[6, 4, 1]} color="#cfe4ff" />
        <Lightformer intensity={1.4} rotation-y={-Math.PI / 2} position={[6, 2, 0]} scale={[6, 4, 1]} color="#ffffff" />
        <Lightformer intensity={0.9} position={[0, 2, -6]} scale={[10, 3, 1]} color="#dbeafe" />
      </Environment>
      {/* assembly floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, floorY, 0]} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#e4edf8" roughness={0.92} metalness={0} />
      </mesh>
      <gridHelper args={[60, 120, '#b3c8e3', '#cddcef']} position={[0, floorY + 0.002, 0]} />
      {children}
    </>
  );
}

function fmt(t: number) {
  const s = Math.floor(t);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export default function AnimationPlayer({
  title,
  duration,
  steps,
  camera,
  children,
  aside,
  fov = 34,
  startRow,
  dark = false,
  backdrop,
  cameraAt,
  minDistance = 2.5,
  maxPolarAngle = Math.PI * 0.49,
  labels = { module: 'PLM', subject: 'the aircraft' },
  fitScreen,
}: {
  title: string;
  duration: number;
  steps: Step[];
  camera: CamKey[];
  children: ReactNode;
  /** content shown beside the film on wide screens (e.g. the structured BOM) */
  aside?: (t: number, seek: (t: number) => void) => ReactNode;
  fov?: number;
  startRow?: number;
  /** dark technical backdrop: the scene supplies its own lights and no floor is drawn */
  dark?: boolean;
  /** tailwind gradient classes replacing the default dark backdrop (only with `dark`) */
  backdrop?: string;
  /** fill the available width but cap the viewport height to the screen minus this many px (so the controls stay visible) */
  fitScreen?: number;
  /** custom camera path (overrides the keyframe interpolation of `camera`, which then only seeds the start) */
  cameraAt?: (t: number) => CamKey;
  minDistance?: number;
  maxPolarAngle?: number;
  /** wording of the teaching panel: module name and what the film follows */
  labels?: { module: string; subject: string };
}) {
  // open at a given stage (e.g. the lesson that this film illustrates)
  const t0 = startRow != null && steps[startRow] ? (steps[startRow].at ?? steps[startRow].t) : 0;
  const ctl = useRef<Ctl>({ t: t0, playing: false, speed: 1, autoCam: true, invalidate: () => {} });
  const [ui, setUi] = useState({ t: t0, playing: false });
  const [slow, setSlow] = useState(false);
  const [fs, setFs] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const { ref: viewRef, near } = useNearViewport<HTMLDivElement>('200px');
  const started = useRef(false);

  const onUi = useCallback((t: number, playing: boolean) => setUi((u) => (u.t === t && u.playing === playing ? u : { t, playing })), []);

  const play = () => {
    const c = ctl.current;
    if (c.t >= duration) c.t = 0;
    c.playing = true;
    setUi((u) => ({ ...u, playing: true }));
    c.invalidate();
  };
  const pause = () => {
    ctl.current.playing = false;
    setUi((u) => ({ ...u, playing: false }));
  };
  const seek = useCallback((t: number) => {
    const c = ctl.current;
    c.t = Math.min(duration, Math.max(0, t));
    c.autoCam = true;
    setUi((u) => ({ ...u, t: c.t }));
    c.invalidate();
  }, [duration]);
  const replay = () => {
    const c = ctl.current;
    c.t = 0;
    c.autoCam = true;
    c.playing = true;
    setUi({ t: 0, playing: true });
    c.invalidate();
  };
  const resetCam = () => {
    ctl.current.autoCam = true;
    ctl.current.invalidate();
  };
  const toggleSlow = () => {
    ctl.current.speed = slow ? 1 : 0.35;
    setSlow(!slow);
  };
  const toggleFs = () => {
    const el = wrap.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  };

  useEffect(() => {
    const on = () => {
      setFs(document.fullscreenElement === wrap.current);
      ctl.current.invalidate();
    };
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);

  // start once when the film scrolls into view (not for people who asked for reduced motion)
  useEffect(() => {
    const el = viewRef.current;
    if (!el || started.current || !('IntersectionObserver' in window)) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !started.current) {
          started.current = true;
          ctl.current.playing = true;
          setUi((u) => ({ ...u, playing: true }));
          ctl.current.invalidate();
        }
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [viewRef]);

  const step = useMemo(() => {
    let cur = steps[0];
    for (const s of steps) if (ui.t >= s.t) cur = s;
    return cur;
  }, [steps, ui.t]);
  const stepIdx = steps.indexOf(step);
  const stepEnd = stepIdx + 1 < steps.length ? steps[stepIdx + 1].t : duration;
  const stepFrac = Math.min(1, Math.max(0, (ui.t - step.t) / Math.max(0.001, stepEnd - step.t)));
  const goStep = (i: number) => {
    const j = Math.min(steps.length - 1, Math.max(0, i));
    seek(steps[j].at ?? steps[j].t + 0.01);
  };
  // previous: back to the start of this stage first, then to the one before
  const prevStep = () => goStep(ui.t - step.t > 1.5 ? stepIdx : stepIdx - 1);
  const nextStep = () => goStep(stepIdx + 1);
  const detailed = steps.some((s) => s.why || s.doing);
  const k0 = camera[0];
  const btn = 'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:border-blue-300 hover:text-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 disabled:cursor-not-allowed disabled:opacity-40';

  return (
    <div className="space-y-3">
      <div ref={wrap} className={`@container overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-[0_18px_40px_-28px_rgba(15,40,80,.6)] ${fs ? 'flex flex-col bg-slate-50' : ''}`}>
        <div className="flex items-center justify-between gap-3 border-b border-blue-100 bg-gradient-to-r from-blue-50 to-white px-3.5 py-2">
          <div className="font-mono text-[11px] font-extrabold uppercase tracking-[0.12em] text-slate-600">{title}</div>
          <div className="flex items-center gap-3 font-mono text-[11px] font-bold text-blue-700">
            {detailed && <span className="hidden text-slate-500 sm:inline">Stage {stepIdx + 1} / {steps.length}</span>}
            <span>{fmt(ui.t)} / {fmt(duration)}</span>
          </div>
        </div>

        <div
          className={fs ? 'min-h-0 flex-1' : fitScreen ? 'w-full [--ar:56.25cqw]' : 'aspect-video w-full'}
          style={!fs && fitScreen ? { height: `min(var(--ar), calc(100svh - ${fitScreen}px))`, minHeight: 240 } : undefined}
        >
          <div ref={viewRef} className={`relative h-full w-full ${dark ? (backdrop ?? 'bg-gradient-to-b from-[#04122a] via-[#071d3d] to-[#0b2c57]') : 'bg-gradient-to-b from-[#eaf3fd] to-[#d7e6f7]'}`}>
            {near && (
              <CtlCtx.Provider value={ctl}>
                <Canvas
                  frameloop="demand"
                  shadows={{ type: THREE.PCFShadowMap }}
                  dpr={[1, 1.75]}
                  camera={{ fov, position: k0.pos, near: 0.1, far: 120 }}
                  gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
                  aria-label={title}
                >
                  <Driver ctl={ctl} duration={duration} keys={camera} cameraAt={cameraAt} onUi={onUi} />
                  {dark ? <>{children}</> : <IndustrialStage>{children}</IndustrialStage>}
                  <OrbitControls makeDefault enablePan={false} enableZoom={fs} enableDamping dampingFactor={0.12} minDistance={minDistance} maxDistance={dark ? 40 : 26} maxPolarAngle={maxPolarAngle} target={k0.target} />
                </Canvas>
              </CtlCtx.Provider>
            )}
            <div className="pointer-events-none absolute inset-x-3 bottom-3 sm:inset-x-4 sm:bottom-4">
              <div className="max-w-[28rem] rounded-xl border border-blue-100 bg-white/90 px-3 py-2 shadow-md backdrop-blur-sm">
                <div className="flex items-center gap-2">
                  <span className="grid h-5 min-w-5 place-items-center rounded-md bg-blue-600 px-1 font-mono text-[11px] font-black text-white">{stepIdx + 1}</span>
                  <span className="text-[13.5px] font-extrabold text-slate-900">{step.title}</span>
                </div>
                <p className="mt-0.5 text-[12px] leading-snug text-slate-600">{step.text}</p>
              </div>
            </div>
            <div className="pointer-events-none absolute right-3 top-3 hidden rounded-md bg-white/80 px-2 py-1 font-mono text-[10.5px] font-bold text-slate-500 sm:block">Drag to orbit{fs ? ' · scroll to zoom' : ''}</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-blue-100 bg-slate-50/70 px-3 py-2.5">
          <button type="button" className={btn} aria-label={ui.playing ? 'Pause' : 'Play'} onClick={ui.playing ? pause : play}>
            {ui.playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button type="button" className={btn} aria-label="Replay from the start" onClick={replay}>
            <RotateCcw size={16} />
          </button>
          <button type="button" className={btn} aria-label="Previous stage" title="Previous stage" onClick={prevStep} disabled={stepIdx === 0 && ui.t - step.t <= 1.5}>
            <ChevronLeft size={16} />
          </button>
          <button type="button" className={btn} aria-label="Next stage" title="Next stage" onClick={nextStep} disabled={stepIdx === steps.length - 1}>
            <ChevronRight size={16} />
          </button>
          <div className="relative min-w-[8rem] flex-1">
            <input
              type="range"
              min={0}
              max={duration}
              step={0.05}
              value={ui.t}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Animation timeline"
              className="h-2 w-full cursor-pointer accent-blue-600"
            />
          </div>
          <button type="button" className={`${btn} ${slow ? '!border-blue-400 !bg-blue-50 !text-blue-700' : ''}`} aria-label="Slow motion" aria-pressed={slow} title="Slow motion (0.35×)" onClick={toggleSlow}>
            <Timer size={16} />
          </button>
          <button type="button" className={btn} aria-label="Reset camera" title="Reset camera" onClick={resetCam}>
            <ScanSearch size={16} />
          </button>
          <button type="button" className={btn} aria-label={fs ? 'Exit fullscreen' : 'Fullscreen'} onClick={toggleFs}>
            {fs ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>
      </div>

      {detailed && (
        <>
          <div className="flex gap-1" aria-hidden>
            {steps.map((s, i) => (
              <div key={s.title} className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                <div className="h-full rounded-full bg-blue-600" style={{ width: `${i < stepIdx ? 100 : i === stepIdx ? stepFrac * 100 : 0}%` }} />
              </div>
            ))}
          </div>
          <section aria-live="polite" className="rounded-2xl border border-blue-100 bg-white p-4 shadow-[0_10px_30px_-24px_rgba(15,40,80,.6)]">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-mono text-[11px] font-extrabold uppercase tracking-[0.14em] text-blue-700">{labels.module} stage {stepIdx + 1} of {steps.length}</span>
              <h3 className="text-[17px] font-extrabold text-slate-900">{step.title}</h3>
            </div>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-700">{step.text}</p>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {step.doing && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <div className="font-mono text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500">What {labels.subject} is doing</div>
                  <p className="mt-1 text-[13px] leading-snug text-slate-700">{step.doing}</p>
                </div>
              )}
              {step.why && (
                <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3">
                  <div className="font-mono text-[10.5px] font-extrabold uppercase tracking-wider text-blue-700">Why it matters in {labels.module}</div>
                  <p className="mt-1 text-[13px] leading-snug text-slate-700">{step.why}</p>
                </div>
              )}
            </div>
            {step.terms && step.terms.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="mr-1 font-mono text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500">Key terms</span>
                {step.terms.map((term) => (
                  <span key={term} className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[12px] font-semibold text-slate-700">
                    {term}
                  </span>
                ))}
              </div>
            )}
          </section>
        </>
      )}
      <ol className={`grid gap-2 sm:grid-cols-2 ${steps.length > 8 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'}`}>
        {steps.map((s, i) => (
          <li key={s.title}>
            <button
              type="button"
              onClick={() => {
                seek(s.at ?? s.t);
                play();
              }}
              className={`h-full w-full rounded-xl border px-3 py-2 text-left transition ${i === stepIdx ? 'border-blue-400 bg-blue-50' : 'border-slate-200 bg-white hover:border-blue-200'}`}
            >
              <div className="font-mono text-[10.5px] font-extrabold uppercase tracking-wider text-blue-700">{detailed ? 'Stage' : 'Step'} {i + 1} · {fmt(s.t)}</div>
              <div className="mt-0.5 text-[13px] font-extrabold leading-snug text-slate-900">{s.title}</div>
            </button>
          </li>
        ))}
      </ol>
      {aside && aside(ui.t, seek)}
    </div>
  );
}
