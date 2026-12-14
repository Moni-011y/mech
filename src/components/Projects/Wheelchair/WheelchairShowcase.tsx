import { Suspense, useCallback, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Accessibility, Boxes, Cog, Combine, Factory, Gem, Layers, MousePointerClick, Pause, Play, RefreshCw, RotateCcw, RotateCw,
  ShieldCheck, Sofa, Sparkles, Tag, Wrench, X, ZoomIn, ZoomOut, Expand, Shrink, Lightbulb, Ruler,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import WheelchairScene from './WheelchairModel';
import type { CamView, DemoState, SceneConfig } from './WheelchairModel';
import {
  DEMO_DURATION, DEMO_STEPS, FEATURES, PARTS, PART_BY_ID, demoStepAt, overallWidthMm,
} from './wheelchairData';
import type { FeatureInfo, PartId } from './wheelchairData';
import SpecializedWheelchairVideoPlayer from '../SpecializedWheelchairVideoPlayer';
import { Reveal, SectionHeader } from '../ProjectLayoutKit';

const FEATURE_ICONS: Record<FeatureInfo['icon'], LucideIcon> = {
  frame: Boxes,
  seat: Sofa,
  wheel: Cog,
  innovation: Lightbulb,
  access: Accessibility,
  safety: ShieldCheck,
  material: Gem,
  mfg: Factory,
};

const glass =
  'border border-white/70 bg-white/70 shadow-[0_18px_40px_-26px_rgba(30,64,175,.55)] backdrop-blur-xl';

function ToolBtn({ active, onClick, icon: Icon, label, title }: { active?: boolean; onClick: () => void; icon: LucideIcon; label?: string; title: string }) {
  return (
    <button
      onClick={onClick}
      title={title}
      aria-label={title}
      aria-pressed={active}
      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-bold transition ${
        active
          ? 'bg-sky-600 text-white shadow-[0_0_0_3px_rgba(56,189,248,.25),0_8px_18px_-8px_rgba(2,132,199,.9)]'
          : 'text-slate-700 hover:bg-white hover:text-sky-700'
      }`}
    >
      <Icon className="h-4 w-4" strokeWidth={2.2} />
      {label && <span className="hidden sm:inline">{label}</span>}
    </button>
  );
}

export default function WheelchairShowcase() {
  const [mode, setMode] = useState<'3d' | 'video'>('3d');
  const [selected, setSelected] = useState<PartId | null>(null);
  const [featureId, setFeatureId] = useState<string | null>(null);
  const [exploded, setExploded] = useState(false);
  const [folded, setFolded] = useState(false);
  const [labels, setLabels] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [swivelDeg, setSwivelDeg] = useState(0);
  const [footAdjust, setFootAdjust] = useState(0);
  const [camRequest, setCamRequest] = useState<{ id: number; view: CamView }>({ id: 0, view: 'default' });

  const demoRef = useRef<DemoState>({ active: false, playing: false, t: 0 });
  const [demo, setDemo] = useState({ active: false, playing: false });
  const [demoT, setDemoT] = useState(0);
  const [widthMm, setWidthMm] = useState(overallWidthMm(0));
  const stepIdx = demoStepAt(demoT);

  const viewportRef = useRef<HTMLDivElement>(null);
  const downPos = useRef<{ x: number; y: number } | null>(null);
  const canvasWrap = useRef<HTMLDivElement>(null);

  const feature = FEATURES.find((f) => f.id === featureId) ?? null;
  const highlight = useMemo<PartId[]>(() => (feature ? feature.parts : selected ? [selected] : []), [feature, selected]);

  const requestCam = (view: CamView) => setCamRequest((r) => ({ id: r.id + 1, view }));

  const ensureViewportVisible = () => {
    const el = viewportRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top < 60 || r.bottom > window.innerHeight) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const stopDemo = () => {
    demoRef.current = { active: false, playing: false, t: 0 };
    setDemo({ active: false, playing: false });
    setDemoT(0);
  };

  const selectPart = useCallback((id: PartId) => {
    if (demoRef.current.active && demoRef.current.playing) return;
    setFeatureId(null);
    setSelected((cur) => (cur === id ? null : id));
  }, []);

  const pickFeature = (f: FeatureInfo) => {
    if (demoRef.current.active) stopDemo();
    setMode('3d');
    setSelected(null);
    setFeatureId((cur) => (cur === f.id ? null : f.id));
    if (f.explode && featureId !== f.id) {
      setExploded(true);
      setFolded(false);
      requestCam('exploded');
    } else if (!f.explode && exploded) {
      setExploded(false);
      requestCam('default');
    }
    ensureViewportVisible();
  };

  const startDemo = (fromStep = 0) => {
    setMode('3d');
    setSelected(null);
    setFeatureId(null);
    setExploded(false);
    setFolded(false);
    setAutoRotate(false);
    setSpinning(false);
    setSwivelDeg(0);
    setFootAdjust(0);
    demoRef.current = { active: true, playing: true, t: DEMO_STEPS[fromStep].start };
    setDemo({ active: true, playing: true });
    setDemoT(demoRef.current.t);
    ensureViewportVisible();
  };

  const togglePlay = () => {
    const d = demoRef.current;
    if (!d.active) return startDemo(0);
    if (d.t >= DEMO_DURATION) return startDemo(0);
    d.playing = !d.playing;
    setDemo({ active: true, playing: d.playing });
  };

  const onTick = useCallback((t: number, mm: number) => {
    setDemoT((prev) => (Math.abs(prev - t) > 0.001 ? t : prev));
    setWidthMm((prev) => (prev !== mm ? mm : prev));
  }, []);
  const onDemoEnd = useCallback(() => setDemo({ active: true, playing: false }), []);

  const resetView = () => {
    stopDemo();
    setSelected(null);
    setFeatureId(null);
    setExploded(false);
    setFolded(false);
    setSpinning(false);
    setAutoRotate(false);
    setSwivelDeg(0);
    setFootAdjust(0);
    requestCam('default');
  };

  const zoom = (factor: number) => {
    // dolly the camera toward / away from the orbit target
    const el = canvasWrap.current?.querySelector('canvas');
    if (!el) return;
    el.dispatchEvent(new WheelEvent('wheel', { deltaY: factor > 1 ? 240 : -240, bubbles: true, cancelable: true }));
  };

  const cfg: SceneConfig = useMemo(
    () => ({ exploded, folded, spinning, swivelDeg, footAdjust, autoRotate, labels, highlight, camRequest }),
    [exploded, folded, spinning, swivelDeg, footAdjust, autoRotate, labels, highlight, camRequest],
  );

  const part = selected ? PART_BY_ID[selected] : null;
  const progress = Math.min(1, demoT / DEMO_DURATION);
  const demoDone = demo.active && !demo.playing && demoT >= DEMO_DURATION - 0.01;

  return (
    <section className="re-project relative space-y-7 overflow-hidden rounded-[28px] p-4 sm:p-7 lg:p-9">
      {/* soft glow accents */}
      <span aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-sky-300/30 blur-3xl" />
      <span aria-hidden className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-blue-200/40 blur-3xl" />

      {/* header */}
      <div className="relative flex flex-col items-start justify-between gap-5 border-b border-sky-100 pb-6 lg:flex-row lg:items-end">
        <div>
          <span className="re-eyebrow"><Accessibility className="h-4 w-4" /> BOOK PRACTICAL EXAMPLE · PATENT-ORIENTED DEVELOPMENT</span>
          <h2 className="mt-3 font-tech text-[clamp(1.575rem,2.88vw,2.16rem)] font-black leading-tight tracking-tight text-slate-900">
            SPECIALIZED WHEELCHAIR DEVELOPMENT
          </h2>
          <p className="mt-2 text-[clamp(0.956rem,1.215vw,1.125rem)] text-slate-600">Interactive 3D Patent Innovation Model &amp; Demonstration</p>
        </div>
        <div className={`flex items-center rounded-[12px] p-1 ${glass}`}>
          {(['3d', 'video'] as const).map((m) => (
            <button
              key={m}
              onClick={() => {
                if (m === 'video') stopDemo();
                setMode(m);
              }}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13.5px] font-bold transition-all ${
                mode === m ? 'bg-[var(--color-accent)] text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <span>{m === '3d' ? '🧊' : '🎬'}</span>
              <span>{m === '3d' ? 'Interactive 3D CAD' : 'Patent Video'}</span>
            </button>
          ))}
        </div>
      </div>

      {/* viewport + inspector */}
      <div className="relative grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div ref={viewportRef} className="lg:col-span-8">
          <div
            className="relative h-[400px] overflow-hidden rounded-2xl border border-sky-200 shadow-[0_30px_60px_-36px_rgba(2,132,199,.7)] sm:h-[500px] lg:h-[600px]"
            style={{
              background:
                'linear-gradient(rgba(14,165,233,.07) 1px, transparent 1px) 0 0/24px 24px, linear-gradient(90deg, rgba(14,165,233,.07) 1px, transparent 1px) 0 0/24px 24px, radial-gradient(120% 90% at 50% 10%, #ffffff 0%, #eaf4ff 55%, #d6e9fb 100%)',
            }}
          >
            {mode === 'video' ? (
              <SpecializedWheelchairVideoPlayer className="h-full w-full" onSwitchTo3d={() => setMode('3d')} show3dToggle />
            ) : (
              <>
                <div
                  ref={canvasWrap}
                  className="absolute inset-0"
                  onPointerDown={(e) => {
                    downPos.current = { x: e.clientX, y: e.clientY };
                  }}
                >
                  <Canvas
                    dpr={[1, 2]}
                    gl={{ antialias: true, alpha: true, toneMapping: 4 /* ACESFilmic */, toneMappingExposure: 1.05 }}
                    camera={{ fov: 35, near: 0.05, far: 50, position: [1.55, 1.05, 1.75] }}
                    onPointerMissed={(e) => {
                      const d = downPos.current;
                      if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) {
                        setSelected(null);
                        setFeatureId(null);
                      }
                    }}
                  >
                    <Suspense fallback={null}>
                      <WheelchairScene cfg={cfg} demoRef={demoRef} stepIdx={stepIdx} demoActive={demo.active} onSelect={selectPart} onTick={onTick} onDemoEnd={onDemoEnd} />
                    </Suspense>
                  </Canvas>
                </div>

                {/* toolbar */}
                <div className={`absolute left-3 top-3 z-10 flex max-w-[calc(100%-1.5rem)] flex-wrap gap-1 rounded-xl p-1 ${glass}`}>
                  <ToolBtn
                    icon={exploded ? Combine : Expand}
                    label={exploded ? 'Assemble' : 'Explode'}
                    title={exploded ? 'Assemble all parts' : 'Exploded assembly view'}
                    active={exploded}
                    onClick={() => {
                      stopDemo();
                      setExploded(!exploded);
                      requestCam(exploded ? 'default' : 'exploded');
                    }}
                  />
                  <ToolBtn
                    icon={Shrink}
                    label={folded ? 'Unfold' : 'Fold'}
                    title={folded ? 'Unfold the X-linkage' : 'Fold the X-linkage'}
                    active={folded}
                    onClick={() => {
                      stopDemo();
                      setExploded(false);
                      setFolded(!folded);
                    }}
                  />
                  <ToolBtn icon={Tag} label="Labels" title="Show part labels" active={labels} onClick={() => setLabels(!labels)} />
                  <ToolBtn icon={RotateCw} label="Orbit" title="Auto-rotate the model" active={autoRotate} onClick={() => setAutoRotate(!autoRotate)} />
                  <ToolBtn icon={RotateCcw} label="Reset" title="Reset camera and model" onClick={resetView} />
                </div>

                {/* zoom */}
                <div className={`absolute bottom-3 right-3 z-10 flex flex-col gap-1 rounded-xl p-1 ${glass}`}>
                  <ToolBtn icon={ZoomIn} title="Zoom in" onClick={() => zoom(0.8)} />
                  <ToolBtn icon={ZoomOut} title="Zoom out" onClick={() => zoom(1.25)} />
                </div>

                {/* live read-out */}
                <div className={`absolute right-3 top-3 z-10 hidden rounded-xl px-3 py-2 text-right sm:block ${glass}`}>
                  <div className="font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] text-slate-500">Overall width</div>
                  <div className="font-mono text-[18px] font-black text-sky-700">{widthMm} mm</div>
                  <div className="font-mono text-[10.5px] font-bold text-slate-500">
                    {demo.active ? `DEMO · STEP ${stepIdx + 1}/5` : exploded ? 'EXPLODED VIEW' : folded ? 'FOLDED' : 'ASSEMBLED'}
                  </div>
                </div>

                {/* hint / demo caption */}
                <div className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex justify-start pr-14">
                  <AnimatePresence mode="wait">
                    {demo.active ? (
                      <motion.div
                        key={stepIdx}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.35 }}
                        className={`max-w-md rounded-xl px-4 py-3 ${glass}`}
                      >
                        <div className="font-mono text-[11px] font-black tracking-[0.14em] text-sky-600">STEP {stepIdx + 1} · {DEMO_STEPS[stepIdx].title.toUpperCase()}</div>
                        <div className="mt-1 text-[13.5px] font-semibold leading-snug text-slate-800">{DEMO_STEPS[stepIdx].caption}</div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="hint"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-[11.5px] font-bold text-slate-600 ${glass}`}
                      >
                        <MousePointerClick className="h-4 w-4 text-sky-600" />
                        Drag to rotate · Scroll to zoom · Click a part
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            )}
          </div>
        </div>

        {/* inspector */}
        <aside className={`relative flex flex-col rounded-2xl p-5 lg:col-span-4 lg:h-[600px] ${glass}`}>
          <div className="mb-3 flex items-center justify-between">
            <span className="font-mono text-[11px] font-black uppercase tracking-[0.16em] text-sky-600">Engineering Inspector</span>
            {(part || feature) && (
              <button
                onClick={() => {
                  setSelected(null);
                  setFeatureId(null);
                }}
                className="rounded-md p-1 text-slate-400 hover:bg-white hover:text-slate-700"
                aria-label="Clear selection"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto pr-1 [scrollbar-width:thin]">
            <AnimatePresence mode="wait">
              <motion.div
                key={part?.id ?? feature?.id ?? 'none'}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                {part ? (
                  <>
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-600 font-mono text-[13px] font-black text-white shadow-[0_0_0_5px_rgba(56,189,248,.22)]">
                        {part.ref}
                      </span>
                      <div>
                        <h3 className="text-[1.12rem] font-black leading-tight text-slate-900">{part.name}</h3>
                        <p className="mt-0.5 text-[12.5px] font-semibold text-sky-700">{part.material}</p>
                      </div>
                    </div>
                    <p className="text-[14px] leading-relaxed text-slate-700">{part.role}</p>
                    <dl className="grid grid-cols-1 gap-2">
                      {part.spec.map((r) => (
                        <div key={r.k} className="flex items-center justify-between rounded-lg border border-sky-100 bg-white/80 px-3 py-2">
                          <dt className="text-[12.5px] font-bold text-slate-500">{r.k}</dt>
                          <dd className="font-mono text-[12.5px] font-black text-slate-800">{r.v}</dd>
                        </div>
                      ))}
                    </dl>

                    {/* component-specific controls */}
                    {part.id === 'casters' && (
                      <label className="block rounded-xl border border-sky-100 bg-white/80 p-3">
                        <span className="flex justify-between text-[12.5px] font-bold text-slate-600">
                          Caster swivel <span className="font-mono text-sky-700">{swivelDeg}°</span>
                        </span>
                        <input type="range" min={-90} max={90} value={swivelDeg} onChange={(e) => setSwivelDeg(Number(e.target.value))} className="mt-2 w-full accent-sky-600" />
                      </label>
                    )}
                    {part.id === 'footrests' && (
                      <label className="block rounded-xl border border-sky-100 bg-white/80 p-3">
                        <span className="flex justify-between text-[12.5px] font-bold text-slate-600">
                          Footplate height <span className="font-mono text-sky-700">{footAdjust > 0 ? '+' : ''}{Math.round(footAdjust * 40)} mm</span>
                        </span>
                        <input type="range" min={-1} max={1} step={0.05} value={footAdjust} onChange={(e) => setFootAdjust(Number(e.target.value))} className="mt-2 w-full accent-sky-600" />
                      </label>
                    )}
                    {(part.id === 'rearWheels' || part.id === 'casters') && (
                      <button
                        onClick={() => setSpinning(!spinning)}
                        className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-[13px] font-bold transition ${spinning ? 'bg-sky-600 text-white' : 'border border-sky-200 bg-white text-sky-700 hover:bg-sky-50'}`}
                      >
                        <RefreshCw className="h-4 w-4" /> {spinning ? 'Stop wheel rotation' : 'Roll wheels'}
                      </button>
                    )}
                    {part.id === 'xbrace' && (
                      <button onClick={() => startDemo(1)} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-3 py-2 text-[13px] font-bold text-white hover:bg-sky-700">
                        <Play className="h-4 w-4" /> Demonstrate the folding mechanism
                      </button>
                    )}
                  </>
                ) : feature ? (
                  <>
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white shadow-[0_0_0_5px_rgba(56,189,248,.22)]">
                        {(() => {
                          const I = FEATURE_ICONS[feature.icon];
                          return <I className="h-5 w-5" />;
                        })()}
                      </span>
                      <div>
                        <h3 className="text-[1.12rem] font-black leading-tight text-slate-900">{feature.title}</h3>
                        <p className="mt-0.5 text-[12.5px] font-semibold text-sky-700">{feature.summary}</p>
                      </div>
                    </div>
                    <p className="text-[14px] leading-relaxed text-slate-700">{feature.detail}</p>
                    <ul className="space-y-1.5">
                      {feature.points.map((pt) => (
                        <li key={pt} className="flex items-start gap-2 text-[13.5px] font-semibold text-slate-700">
                          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-sky-500" /> {pt}
                        </li>
                      ))}
                    </ul>
                    <div>
                      <div className="mb-1.5 font-mono text-[10.5px] font-black uppercase tracking-[0.14em] text-slate-500">Highlighted on model</div>
                      <div className="flex flex-wrap gap-1.5">
                        {feature.parts.map((id) => (
                          <span key={id} className="rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11.5px] font-bold text-sky-700">
                            {PART_BY_ID[id].ref} · {PART_BY_ID[id].name}
                          </span>
                        ))}
                      </div>
                    </div>
                    {feature.runDemo && (
                      <button onClick={() => startDemo(0)} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-3 py-2 text-[13px] font-bold text-white hover:bg-sky-700">
                        <Play className="h-4 w-4" /> Play the innovation demonstration
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-sky-600 shadow ring-1 ring-sky-100">
                        <MousePointerClick className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="text-[1.05rem] font-black leading-tight text-slate-900">Select a component</h3>
                        <p className="mt-0.5 text-[13px] text-slate-600">Click a part on the model or pick one below. It glows blue, and its function, material and specifications appear here.</p>
                      </div>
                    </div>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* component list */}
          <div className="mt-4 border-t border-sky-100 pt-4">
            <div className="mb-2 flex items-center gap-1.5 font-mono text-[10.5px] font-black uppercase tracking-[0.14em] text-slate-500">
              <Layers className="h-3.5 w-3.5" /> Assembly tree · {PARTS.length} components
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PARTS.map((p) => {
                const on = highlight.includes(p.id);
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      if (demoRef.current.active) stopDemo();
                      selectPart(p.id);
                    }}
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[11.5px] font-bold transition ${
                      on ? 'border-sky-500 bg-sky-600 text-white shadow-[0_0_14px_rgba(56,189,248,.55)]' : 'border-slate-200 bg-white/80 text-slate-600 hover:border-sky-300 hover:text-sky-700'
                    }`}
                  >
                    <span className="font-mono text-[10px] opacity-80">{p.ref}</span> {p.name}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      {/* PATENT INNOVATION DEMONSTRATION */}
      <Reveal>
        <div className={`relative space-y-5 rounded-2xl p-5 sm:p-6 ${glass}`}>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <span className="re-eyebrow"><Lightbulb className="h-4 w-4" /> PATENT INNOVATION DEMONSTRATION</span>
              <h3 className="mt-2 text-[clamp(1.15rem,1.9vw,1.45rem)] font-black text-slate-900">Foldable X-Linkage: one motion from rigid chair to compact package</h3>
              <p className="mt-1 max-w-3xl text-[13.5px] leading-relaxed text-slate-600">
                A five-step engineering demonstration on the live 3D model. Each motion reaches its final position before the next step begins.
                <span className="font-semibold text-slate-700"> This is a patent-oriented development; no patent number or grant status is claimed.</span>
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                onClick={togglePlay}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-[13.5px] font-bold text-white shadow-[0_12px_24px_-12px_rgba(2,132,199,.9)] transition hover:bg-sky-700"
              >
                {demo.active && demo.playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {!demo.active ? 'Play demonstration' : demo.playing ? 'Pause' : demoDone ? 'Replay' : 'Resume'}
              </button>
              {demo.active && (
                <button onClick={stopDemo} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[13px] font-bold text-slate-600 hover:text-slate-900">
                  <X className="h-4 w-4" /> Exit
                </button>
              )}
            </div>
          </div>

          {/* progress */}
          <div className="h-1.5 overflow-hidden rounded-full bg-sky-100">
            <div className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-400 transition-[width] duration-100" style={{ width: `${(demo.active ? progress : 0) * 100}%` }} />
          </div>

          <ol className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
            {DEMO_STEPS.map((st, i) => {
              const active = demo.active && i === stepIdx;
              const done = demo.active && (i < stepIdx || demoDone);
              const local = demo.active ? Math.min(1, Math.max(0, (demoT - st.start) / (st.end - st.start))) : 0;
              return (
                <li key={st.key}>
                  <button
                    onClick={() => startDemo(i)}
                    className={`relative flex h-full w-full flex-col gap-1 overflow-hidden rounded-xl border p-3 text-left transition ${
                      active ? 'border-sky-400 bg-white shadow-[0_0_0_3px_rgba(56,189,248,.2)]' : done ? 'border-sky-200 bg-sky-50/80' : 'border-slate-200 bg-white/70 hover:border-sky-300'
                    }`}
                  >
                    <span className={`font-mono text-[11px] font-black ${active || done ? 'text-sky-600' : 'text-slate-400'}`}>STEP 0{i + 1}</span>
                    <span className="text-[13.5px] font-extrabold leading-snug text-slate-900">{st.title}</span>
                    <span className="text-[12px] leading-snug text-slate-500">{st.caption}</span>
                    <span aria-hidden className="absolute inset-x-0 bottom-0 h-[3px] bg-sky-500 transition-[width] duration-100" style={{ width: `${(done ? 1 : active ? local : 0) * 100}%` }} />
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { icon: Ruler, k: 'Overall width, open', v: `${overallWidthMm(0)} mm` },
              { icon: Shrink, k: 'Overall width, folded', v: `${overallWidthMm(1)} mm` },
              { icon: Wrench, k: 'Tools required to fold', v: 'None, one lift' },
            ].map(({ icon: I, k, v }) => (
              <div key={k} className="flex items-center gap-3 rounded-xl border border-sky-100 bg-white/80 px-4 py-3">
                <I className="h-5 w-5 text-sky-600" />
                <div>
                  <div className="text-[12px] font-bold text-slate-500">{k}</div>
                  <div className="font-mono text-[15px] font-black text-slate-900">{v}</div>
                </div>
              </div>
            ))}
          </div>
          <p className="text-[11.5px] text-slate-500">Widths are measured on this 3D model across the tyre outer faces. They are design values for the teaching prototype, not certified measurements.</p>
        </div>
      </Reveal>

      {/* ENGINEERING DESIGN FEATURES */}
      <div className="space-y-5">
        <SectionHeader
          eyebrow="ENGINEERING DESIGN FEATURES"
          title="Explore the design, feature by feature"
          subtitle="Click a feature card to highlight its parts on the 3D model and open its technical explanation in the inspector."
          icon={Cog}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {FEATURES.map((f, i) => {
            const I = FEATURE_ICONS[f.icon];
            const active = featureId === f.id;
            return (
              <Reveal key={f.id} delay={i * 0.04}>
                <button
                  onClick={() => pickFeature(f)}
                  className={`re-card relative flex h-full w-full flex-col gap-3 overflow-hidden rounded-2xl border p-5 text-left ${active ? 're-card-active' : ''}`}
                >
                  <span className="re-card-watermark">{String(i + 1).padStart(2, '0')}</span>
                  <span className={`relative flex h-11 w-11 items-center justify-center rounded-xl transition ${active ? 'bg-sky-600 text-white shadow-[0_0_18px_rgba(56,189,248,.6)]' : 'bg-sky-50 text-sky-600 ring-1 ring-sky-100'}`}>
                    <I className="h-5 w-5" />
                  </span>
                  <span className="relative text-[1.02rem] font-black leading-snug text-slate-900">{f.title}</span>
                  <span className="relative text-[13.5px] leading-relaxed text-slate-600">{f.summary}</span>
                  <span className={`relative mt-auto text-[12px] font-bold ${active ? 'text-sky-600' : 'text-slate-400'}`}>
                    {active ? '● Highlighted on the 3D model' : 'Click to highlight in 3D →'}
                  </span>
                </button>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
