import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, ToneMapping, Vignette, SMAA } from '@react-three/postprocessing';
import { ToneMappingMode, type DepthOfFieldEffect } from 'postprocessing';
import * as THREE from 'three';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Factory, FlaskConical, Lightbulb, Maximize2, Minimize2, Pause, PenTool, Play, Recycle, Repeat, RotateCcw, ShoppingBag, Sparkles, Timer, type LucideIcon } from 'lucide-react';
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

function fmt(t: number) {
  const s = Math.max(0, Math.floor(t));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export default function PumpLifecycleFilm() {
  const [stage, setStage] = useState(0);
  const [ui, setUi] = useState({ t: 0, playing: false });
  const [auto, setAuto] = useState(true);
  const [slow, setSlow] = useState(false);
  const [quality, setQuality] = useState<Quality>(initialQuality);
  const [fs, setFs] = useState(false);
  const [visible, setVisible] = useState(false);
  const ctl = useRef<FilmCtl>({ t: 0, dt: 0, playing: false, speed: 1, ready: false, quality, focus: new THREE.Vector3(), invalidate: () => {} });
  const veil = useRef<HTMLDivElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const dof = useRef<DepthOfFieldEffect | null>(null);
  const autoRef = useRef(auto);
  autoRef.current = auto;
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

  const onEnd = useCallback(() => {
    if (autoRef.current) {
      setStage((s) => {
        const k = (s + 1) % 6;
        const c = ctl.current;
        c.t = 0;
        c.ready = false;
        return k;
      });
      setUi((u) => ({ ...u, t: 0 }));
    } else {
      ctl.current.playing = false;
      setUi((u) => ({ ...u, playing: false }));
    }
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
  const replay = () => {
    const c = ctl.current;
    c.t = 0;
    c.playing = true;
    setUi({ t: 0, playing: true });
    c.invalidate();
  };
  const seek = (t: number) => {
    const c = ctl.current;
    c.t = Math.min(def.duration - 0.05, Math.max(0, t));
    setUi((u) => ({ ...u, t: c.t }));
    c.invalidate();
  };
  const toggleSlow = () => {
    ctl.current.speed = slow ? 1 : 0.4;
    setSlow(!slow);
  };
  const toggleFs = () => {
    const el = wrap.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  };

  useEffect(() => {
    const on = () => setFs(document.fullscreenElement === wrap.current);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);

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
  const frac = Math.min(1, ui.t / def.duration);
  const Icon = ICONS[stage];
  const btn = 'inline-flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 text-[12.5px] font-bold text-slate-700 transition hover:border-blue-300 hover:text-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500';

  return (
    <div className="space-y-3" onKeyDown={onKey}>
      <div ref={wrap} className={`overflow-hidden rounded-2xl border border-[#cfe0f5] bg-white shadow-[0_24px_50px_-30px_rgba(10,30,70,.7)] ${fs ? 'flex flex-col' : ''}`}>
        {/* stage stepper */}
        <div className="border-b border-[#e3edf9] px-3 pb-3 pt-3 sm:px-4">
          <div className="mb-2 grid grid-cols-6 gap-1.5 text-center font-mono text-[9.5px] font-extrabold uppercase tracking-[0.08em]">
            <div className="col-span-4 rounded-full bg-blue-50 py-1 text-blue-700">Before it reaches the market</div>
            <div className="col-span-2 rounded-full bg-cyan-50 py-1 text-cyan-700">After it is sold</div>
          </div>
          <div className="relative grid grid-cols-6 gap-1.5" role="tablist" aria-label="Lifecycle stages">
            <div className="absolute left-[8%] right-[8%] top-[19px] h-[3px] rounded bg-slate-200" />
            <div className="absolute left-[8%] top-[19px] h-[3px] rounded bg-gradient-to-r from-blue-600 to-cyan-500 transition-[width] duration-300" style={{ width: `${(Math.min(stage + frac, 5) / 5) * 84}%` }} />
            {STAGES.map((s, n) => {
              const I = ICONS[n];
              const on = n === stage;
              return (
                <button key={s.short} type="button" role="tab" aria-selected={on} onClick={() => go(n)} className="group relative z-[1] flex flex-col items-center gap-1" title={`Play stage ${n + 1}: ${s.title}`}>
                  <span className={`grid h-10 w-10 place-items-center rounded-full border-2 transition ${on ? 'scale-110 border-blue-600 bg-blue-600 text-white shadow-[0_8px_18px_-8px_rgba(37,99,235,.9)]' : n < stage ? 'border-blue-300 bg-white text-blue-600' : 'border-slate-200 bg-white text-slate-400 group-hover:border-blue-300'}`}>
                    <I size={17} />
                  </span>
                  <span className={`hidden text-[11.5px] font-extrabold leading-tight sm:block ${on ? 'text-[#0b2545]' : 'text-slate-500'}`}>
                    {n + 1}. {s.short}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* viewport */}
        <div ref={view} className={`relative w-full overflow-hidden ${fs ? 'min-h-0 flex-1' : 'aspect-[4/3] sm:aspect-video'}`} style={{ background: def.bg }}>
          {visible && (
            <FilmCtx.Provider value={ctl}>
              <Canvas
                key={quality}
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
                <PerformanceMonitor onDecline={() => ctl.current.ready && ctl.current.t > 2 && setQuality('medium')} flipflops={2} />
                <color attach="background" args={[def.bg]} />
                <Driver ctl={ctl} def={def} veil={veil} onTick={onTick} onEnd={onEnd} dof={dof} />
                <Suspense fallback={null}>
                  <Scene key={stage} />
                </Suspense>
                <Effects quality={quality} dof={dof} />
              </Canvas>
            </FilmCtx.Provider>
          )}
          <div ref={veil} aria-hidden className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: 1 }} />

          {/* overlays */}
          <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 sm:left-4 sm:top-4">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-lg">
              <Icon size={16} />
            </span>
            <div className="rounded-lg bg-black/45 px-2.5 py-1 backdrop-blur-sm">
              <div className="font-mono text-[10px] font-extrabold uppercase tracking-[0.14em] text-cyan-300">Stage {stage + 1} / 6</div>
              <div className="text-[13px] font-extrabold leading-tight text-white">{STAGES[stage].title.charAt(0).toUpperCase() + STAGES[stage].title.slice(1)}</div>
            </div>
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-3 pb-3 pt-10 sm:px-5 sm:pb-4">
            <AnimatePresence mode="wait">
              <motion.div key={`${stage}-${beatIdx}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.35 }} className="max-w-[40rem]">
                <div className="font-mono text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-cyan-300">
                  {String(beatIdx + 1).padStart(2, '0')} · {beat.title}
                </div>
                <p className="mt-0.5 text-[13px] leading-snug text-slate-100 sm:text-[14px]">{beat.text}</p>
              </motion.div>
            </AnimatePresence>
          </div>
          {def.tags?.filter((g) => ui.t >= g.t0 && ui.t < g.t1).map((g) => (
            <div key={g.text + g.t0} className="pointer-events-none absolute right-3 top-3 flex items-center gap-1.5 rounded-md bg-black/50 px-2 py-1 font-mono text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-amber-200 backdrop-blur-sm sm:right-4 sm:top-4">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-300" /> {g.text}
            </div>
          ))}
          {!ui.playing && ctl.current.ready && (
            <button type="button" onClick={play} className="absolute left-1/2 top-1/2 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-black/40 text-white backdrop-blur transition hover:scale-105" aria-label="Play">
              <Play size={22} className="translate-x-[1px]" />
            </button>
          )}
        </div>

        {/* controls */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[#e3edf9] bg-slate-50/70 px-3 py-2.5">
          <button type="button" className={btn} aria-label={ui.playing ? 'Pause' : 'Play'} onClick={ui.playing ? pause : play}>
            {ui.playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button type="button" className={btn} aria-label="Previous stage" title="Previous stage" onClick={() => go(stage - 1)}>
            <ChevronLeft size={16} />
          </button>
          <button type="button" className={btn} aria-label="Next stage" title="Next stage" onClick={() => go(stage + 1)}>
            <ChevronRight size={16} />
          </button>
          <button type="button" className={btn} aria-label="Replay this stage" title="Replay this stage" onClick={replay}>
            <RotateCcw size={16} />
          </button>
          <div className="flex min-w-[9rem] flex-1 items-center gap-2">
            <input type="range" min={0} max={def.duration} step={0.05} value={ui.t} onChange={(e) => seek(Number(e.target.value))} aria-label="Stage timeline" className="h-2 w-full cursor-pointer accent-blue-600" />
            <span className="whitespace-nowrap font-mono text-[11px] font-bold text-slate-500">
              {fmt(ui.t)} / {fmt(def.duration)}
            </span>
          </div>
          <button type="button" className={`${btn} ${auto ? '!border-blue-400 !bg-blue-50 !text-blue-700' : ''}`} aria-pressed={auto} onClick={() => setAuto(!auto)} title="Continue automatically through all six stages">
            <Repeat size={15} /> <span className="hidden sm:inline">Auto lifecycle</span>
          </button>
          <button type="button" className={`${btn} ${slow ? '!border-blue-400 !bg-blue-50 !text-blue-700' : ''}`} aria-pressed={slow} aria-label="Slow motion" title="Slow motion (0.4×)" onClick={toggleSlow}>
            <Timer size={16} />
          </button>
          <button type="button" className={`${btn} ${quality === 'high' ? '!border-blue-400 !bg-blue-50 !text-blue-700' : ''}`} aria-pressed={quality === 'high'} title={quality === 'high' ? 'Cinematic quality (depth of field, anti-aliasing). Click for faster rendering.' : 'Fast rendering. Click for cinematic quality.'} onClick={() => setQuality(quality === 'high' ? 'medium' : 'high')}>
            <Sparkles size={15} /> <span className="hidden md:inline">{quality === 'high' ? 'Cinematic' : 'Fast'}</span>
          </button>
          <button type="button" className={btn} aria-label={fs ? 'Exit fullscreen' : 'Fullscreen'} onClick={toggleFs}>
            {fs ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>
      </div>

      {/* synchronized explanation */}
      <section aria-live="polite" className="rounded-2xl border border-[#cfe0f5] bg-white p-4 shadow-[0_10px_30px_-24px_rgba(15,40,80,.6)]">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-mono text-[11px] font-extrabold uppercase tracking-[0.14em] text-cyan-700">Stage {stage + 1} of 6 · {STAGES[stage].short}</span>
          <h3 className="text-[17px] font-black text-[#0b2545]">{STAGES[stage].title.charAt(0).toUpperCase() + STAGES[stage].title.slice(1)}</h3>
        </div>
        <p className="mt-1.5 text-[14.5px] leading-relaxed text-slate-700">{STAGE_TEXT[stage]}</p>
        <ol className="mt-3 grid gap-1.5 sm:grid-cols-2">
          {def.beats.map((b, i) => (
            <li key={b.title}>
              <button type="button" onClick={() => seek(b.t + 0.3)} className={`flex w-full items-start gap-2 rounded-lg border px-2.5 py-1.5 text-left transition ${i === beatIdx ? 'border-blue-300 bg-blue-50' : i < beatIdx ? 'border-slate-200 bg-slate-50/60' : 'border-slate-200 bg-white hover:border-blue-200'}`}>
                <span className={`mt-[1px] grid h-5 min-w-5 place-items-center rounded font-mono text-[10.5px] font-black ${i <= beatIdx ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-500'}`}>{i + 1}</span>
                <span className="text-[12.5px] font-bold leading-snug text-slate-800">{b.title}</span>
              </button>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
