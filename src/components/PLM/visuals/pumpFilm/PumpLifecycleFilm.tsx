import { Component, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type MutableRefObject, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, ToneMapping, Vignette, SMAA } from '@react-three/postprocessing';
import { ToneMappingMode, type DepthOfFieldEffect } from 'postprocessing';
import * as THREE from 'three';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Factory, FlaskConical, Lightbulb, Pause, PenTool, Play, Recycle, ShoppingBag, type LucideIcon } from 'lucide-react';
import { STAGES } from '../../outline';
import { FilmCtx, seg, type FilmCtl, type Quality, type StageDef } from './core';
import { STAGE_DEFS, STAGE_TEXT } from './defs';

/* Interactive cinematic of a water pump's product lifecycle: six real-time 3D scenes (concept studio, CAD,
   test laboratory, factory, delivery & service, recycling) driven by one film clock. Each stage scene is its own
   lazily loaded module; only the current one is mounted. */

const ICONS: LucideIcon[] = [Lightbulb, PenTool, FlaskConical, Factory, ShoppingBag, Recycle];

const SCENES: ComponentType[] = [
  lazy(() => import('./stages/IdeaStage')),
  lazy(() => import('./stages/DesignStage')),
  lazy(() => import('./stages/TestStage')),
  lazy(() => import('./stages/ManufactureStage')),
  lazy(() => import('./stages/ServiceStage')),
  lazy(() => import('./stages/RecycleStage')),
];

/** first guess at what the device can afford; PerformanceMonitor refines it while playing */
function initialQuality(): Quality {
  if (typeof window === 'undefined') return 'medium';
  const coarse = window.matchMedia?.('(pointer: coarse)').matches;
  const small = window.innerWidth < 900;
  const cores = navigator.hardwareConcurrency ?? 4;
  return coarse || small || cores <= 4 ? 'medium' : 'high';
}

/** drives the clock, camera, depth-of-field focus and the black veil (stage fades and shot cuts) */
function Driver({ ctl, def, veil, onTick, onEnd, dof }: { ctl: MutableRefObject<FilmCtl>; def: StageDef; veil: MutableRefObject<HTMLDivElement | null>; onTick: (t: number) => void; onEnd: () => void; dof: MutableRefObject<DepthOfFieldEffect | null> }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const invalidate = useThree((s) => s.invalidate);
  const lastUi = useRef(-1);
  const ended = useRef(false);
  useEffect(() => {
    ctl.current.invalidate = invalidate;
    ended.current = false;
  }, [ctl, invalidate, def]);

  useFrame((_, dtRaw) => {
    const c = ctl.current;
    const dt = Math.min(dtRaw, 0.05);
    c.dt = c.playing && c.ready ? dt * c.speed : 0;
    if (c.playing && c.ready) {
      c.t = Math.min(def.duration, c.t + c.dt);
      if (c.t >= def.duration && !ended.current) {
        ended.current = true;
        onEnd();
      }
    }
    const t = c.t;
    const pose = def.cam.at(t);
    camera.position.set(...pose.p);
    camera.lookAt(...pose.q);
    if (Math.abs(camera.fov - pose.fov) > 0.01) {
      camera.fov = pose.fov;
      camera.updateProjectionMatrix();
    }
    c.focus.set(...pose.q);
    if (dof.current?.target) dof.current.target.copy(c.focus);

    // veil: fade in at the stage start, out at its end, quick dip at every shot cut
    let v = c.ready ? Math.max(1 - seg(t, 0.05, 0.75), seg(t, def.duration - 0.55, def.duration)) : 1;
    for (const k of def.cam.cuts) v = Math.max(v, 1 - Math.min(1, Math.abs(t - k) / 0.28));
    if (veil.current) veil.current.style.opacity = v.toFixed(3);

    const qt = Math.floor(t * 10);
    if (qt !== lastUi.current) {
      lastUi.current = qt;
      onTick(t);
    }
    if (c.playing) invalidate();
  });
  return null;
}

function Effects({ quality, dof }: { quality: Quality; dof: MutableRefObject<DepthOfFieldEffect | null> }) {
  const gl = useThree((st) => st.gl);
  const ctx = gl.getContext();
  if (ctx.isContextLost() || !ctx.getContextAttributes()) return null;
  if (quality === 'high')
    return (
      <EffectComposer multisampling={0}>
        <SMAA />
        <DepthOfField ref={dof} target={[0, 0, 0]} worldFocusRange={2.6} bokehScale={2.2} resolutionScale={0.5} />
        <Bloom intensity={0.6} luminanceThreshold={0.9} luminanceSmoothing={0.2} mipmapBlur radius={0.65} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <Vignette offset={0.28} darkness={0.6} />
      </EffectComposer>
    );
  return (
    <EffectComposer multisampling={0}>
      <Bloom intensity={0.45} luminanceThreshold={0.92} luminanceSmoothing={0.2} mipmapBlur radius={0.5} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.3} darkness={0.55} />
    </EffectComposer>
  );
}

/** keeps a 3D failure inside the film (instead of taking the whole page down) and offers a retry */
class SceneBoundary extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** reports when the browser drops the WebGL context (too many 3D views open, GPU reset, …) */
function ContextWatch({ onLost }: { onLost: () => void }) {
  const gl = useThree((st) => st.gl);
  useEffect(() => {
    const el = gl.domElement;
    const lost = (e: Event) => {
      e.preventDefault();
      onLost();
    };
    el.addEventListener('webglcontextlost', lost);
    return () => el.removeEventListener('webglcontextlost', lost);
  }, [gl, onLost]);
  return null;
}

export default function PumpLifecycleFilm() {
  const [stage, setStage] = useState(0);
  const [ui, setUi] = useState({ t: 0, playing: false });
  const [quality, setQuality] = useState<Quality>(initialQuality);
  const [visible, setVisible] = useState(false);
  const [glDown, setGlDown] = useState(false);
  const [glTry, setGlTry] = useState(0);
  const onGlDown = useCallback(() => setGlDown(true), []);
  const ctl = useRef<FilmCtl>({ t: 0, dt: 0, playing: false, speed: 1, ready: false, quality, focus: new THREE.Vector3(), invalidate: () => {} });
  const veil = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const dof = useRef<DepthOfFieldEffect | null>(null);
  const started = useRef(false);
  const def = STAGE_DEFS[stage];
  const Scene = SCENES[stage];
  ctl.current.quality = quality;

  const go = useCallback((n: number, play = true) => {
    const k = (n + 6) % 6;
    const c = ctl.current;
    c.t = 0;
    c.ready = false;
    c.playing = play;
    if (veil.current) veil.current.style.opacity = '1';
    setStage(k);
    setUi({ t: 0, playing: play });
    c.invalidate();
  }, []);

  // the film runs on through all six stages and loops back to the idea
  const onEnd = useCallback(() => {
    setStage((st) => {
      const k = (st + 1) % 6;
      const c = ctl.current;
      c.t = 0;
      c.ready = false;
      return k;
    });
    setUi((u) => ({ ...u, t: 0 }));
  }, []);
  const onTick = useCallback((t: number) => setUi((u) => (u.t === t ? u : { ...u, t })), []);

  const play = () => {
    const c = ctl.current;
    if (c.t >= def.duration - 0.01) c.t = 0;
    c.playing = true;
    setUi((u) => ({ ...u, playing: true }));
    c.invalidate();
  };
  const pause = () => {
    ctl.current.playing = false;
    setUi((u) => ({ ...u, playing: false }));
  };
  // mount the canvas only near the viewport; start playing the first time it is well in view
  useEffect(() => {
    const el = view.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) {
      setVisible(true);
      return;
    }
    const near = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '200px' });
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !started.current) {
          started.current = true;
          if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
          ctl.current.playing = true;
          setUi((u) => ({ ...u, playing: true }));
          ctl.current.invalidate();
        }
      },
      { threshold: 0.55 },
    );
    near.observe(el);
    io.observe(el);
    return () => {
      near.disconnect();
      io.disconnect();
    };
  }, []);

  // keyboard: space play/pause, arrows change stage (only while the player has focus)
  const onKey = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).tagName === 'INPUT') return;
    if (e.key === ' ') {
      e.preventDefault();
      if (ui.playing) pause();
      else play();
    } else if (e.key === 'ArrowRight') go(stage + 1);
    else if (e.key === 'ArrowLeft') go(stage - 1);
  };

  const beat = useMemo(() => {
    let b = def.beats[0];
    for (const x of def.beats) if (ui.t >= x.t) b = x;
    return b;
  }, [def, ui.t]);
  const beatIdx = def.beats.indexOf(beat);
  const title = STAGES[stage].title.charAt(0).toUpperCase() + STAGES[stage].title.slice(1);
  const btn = 'inline-flex h-10 min-w-10 items-center justify-center rounded-full border border-slate-200 bg-white px-3 text-slate-700 transition hover:border-blue-300 hover:text-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500';

  return (
    <div className="@container overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_18px_40px_-32px_rgba(11,37,69,.55)]" onKeyDown={onKey}>
      {/* stages */}
      <div className="grid grid-cols-6 border-b border-slate-200" role="tablist" aria-label="Lifecycle stages">
        {STAGES.map((st, n) => {
          const I = ICONS[n];
          const on = n === stage;
          return (
            <button
              key={st.short}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => go(n)}
              title={st.title}
              className={`relative flex flex-col items-center gap-1 px-1 py-3 text-[12.5px] font-semibold transition-colors ${on ? 'text-blue-700' : 'text-slate-500 hover:text-slate-800'}`}
            >
              <I size={17} />
              <span className="hidden leading-tight sm:block">{st.short}</span>
              <span className={`absolute inset-x-2 bottom-0 h-[2px] rounded-full transition-colors ${on ? 'bg-blue-600' : 'bg-transparent'}`} />
            </button>
          );
        })}
      </div>

      {/* viewport */}
      {/* 16:9 (4:3 on phones), but never taller than the screen allows: tabs + video + controls stay in view together */}
      <div ref={view} className="relative w-full overflow-hidden [--ar:75cqw] sm:[--ar:56.25cqw]" style={{ background: def.bg, height: 'min(var(--ar), calc(100svh - 265px))', minHeight: 220 }}>
        {visible && !glDown && (
          <SceneBoundary key={glTry} onFail={onGlDown}>
          <FilmCtx.Provider value={ctl}>
            <Canvas
              key={`${quality}-${glTry}`}
              frameloop="demand"
              shadows={{ type: THREE.PCFSoftShadowMap }}
              dpr={quality === 'high' ? [1, 1.75] : [1, 1.25]}
              camera={{ fov: 32, position: [6, 3, 8], near: 0.05, far: 160 }}
              gl={{ antialias: false, powerPreference: 'high-performance', toneMapping: THREE.NoToneMapping, stencil: false }}
              onCreated={({ gl }) => {
                gl.localClippingEnabled = true;
              }}
              aria-label={`3D animation: ${STAGES[stage].title}`}
            >
              <ContextWatch onLost={onGlDown} />
              <PerformanceMonitor onDecline={() => ctl.current.ready && ctl.current.t > 2 && setQuality('medium')} flipflops={2} />
              <color attach="background" args={[def.bg]} />
              <Driver ctl={ctl} def={def} veil={veil} onTick={onTick} onEnd={onEnd} dof={dof} />
              <Suspense fallback={null}>
                <Scene key={stage} />
              </Suspense>
              <Effects quality={quality} dof={dof} />
            </Canvas>
          </FilmCtx.Provider>
          </SceneBoundary>
        )}
        <div ref={veil} aria-hidden className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: 1 }} />
        {glDown && (
          <div className="absolute inset-0 z-20 grid place-items-center bg-slate-50 p-6 text-center">
            <div className="max-w-sm space-y-3">
              <p className="text-sm font-semibold text-slate-800">The 3D view was paused by the browser.</p>
              <p className="text-[13px] text-slate-500">This can happen when several 3D views are open at once. The stage text and controls below still work.</p>
              <button
                type="button"
                onClick={() => {
                  setGlDown(false);
                  setGlTry((k) => k + 1);
                }}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-[13px] font-semibold text-white hover:bg-blue-700"
              >
                Reload 3D view
              </button>
            </div>
          </div>
        )}
        {/* what is happening right now */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-4 pb-3 pt-10 sm:px-5 sm:pb-4">
          <AnimatePresence mode="wait">
            <motion.p key={`${stage}-${beatIdx}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="max-w-[40rem] text-[13px] leading-snug text-slate-100 sm:text-[14px]">
              <b className="font-semibold text-white">{beat.title}.</b> {beat.text}
            </motion.p>
          </AnimatePresence>
        </div>
        {!ui.playing && ctl.current.ready && (
          <button type="button" onClick={play} className="absolute left-1/2 top-1/2 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-black/40 text-white backdrop-blur transition hover:scale-105" aria-label="Play">
            <Play size={22} className="translate-x-[1px]" />
          </button>
        )}
      </div>

      {/* stage name, explanation and controls */}
      <div className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:gap-6 sm:px-5" aria-live="polite">
        <div className="min-w-0 flex-1">
          <h3 className="text-[17px] font-bold text-[#0b2545]">{title}</h3>
          <p className="mt-1 text-[14.5px] leading-relaxed text-slate-600">{STAGE_TEXT[stage]}</p>
        </div>
        <div className="flex flex-none items-center gap-2">
          <button type="button" className={btn} aria-label="Previous stage" title="Previous stage" onClick={() => go(stage - 1)}>
            <ChevronLeft size={18} />
          </button>
          <button type="button" className={`${btn} !border-blue-600 !bg-blue-600 !text-white hover:!bg-blue-700`} aria-label={ui.playing ? 'Pause' : 'Play'} onClick={ui.playing ? pause : play}>
            {ui.playing ? <Pause size={18} /> : <Play size={18} className="translate-x-[1px]" />}
          </button>
          <button type="button" className={btn} aria-label="Next stage" title="Next stage" onClick={() => go(stage + 1)}>
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
