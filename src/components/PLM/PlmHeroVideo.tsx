import { useEffect, useRef, useState } from 'react';
import { Maximize2, Pause, Play, Volume2, VolumeX } from 'lucide-react';

/* PLM first page: the lifecycle film — one aircraft carried through concept, design, simulation,
   manufacturing and the continuous lifecycle loop. The stage chips follow the film's playback time. */

const VIDEO = '/plm_lifecycle.mp4';

const STAGES: { from: number; label: string }[] = [
  { from: 0, label: 'Concept' },
  { from: 0.7, label: 'Design' },
  { from: 1.8, label: 'Simulation' },
  { from: 3.6, label: 'Manufacturing' },
  { from: 5.2, label: 'Lifecycle loop' },
];

export default function PlmHeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const tick = () => setT(v.currentTime);
    const on = () => setPlaying(true);
    const off = () => setPlaying(false);
    v.addEventListener('timeupdate', tick);
    v.addEventListener('play', on);
    v.addEventListener('pause', off);
    return () => {
      v.removeEventListener('timeupdate', tick);
      v.removeEventListener('play', on);
      v.removeEventListener('pause', off);
    };
  }, []);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) void v.play();
    else v.pause();
  };
  const sound = () => {
    const v = ref.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };
  const full = () => {
    const el = wrap.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  };

  let active = 0;
  STAGES.forEach((s, i) => {
    if (t >= s.from) active = i;
  });

  return (
    <div className="col-span-3 space-y-2">
      <div ref={wrap} className="group relative aspect-video w-full overflow-hidden rounded-2xl border border-blue-200 bg-[#06182e] shadow-lg">
        <video ref={ref} src={VIDEO} className="h-full w-full object-cover" autoPlay muted loop playsInline preload="metadata" aria-label="Aircraft moving through the product lifecycle: concept, design, simulation, manufacturing and continuous improvement" />
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-black/60 to-transparent px-3 pb-2.5 pt-8 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
          <button type="button" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'} className="grid h-8 w-8 place-items-center rounded-lg bg-white/90 text-slate-900 hover:bg-white">
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
            <div className="h-full rounded-full bg-cyan-400" style={{ width: `${Math.min(100, (t / (ref.current?.duration || 10)) * 100)}%` }} />
          </div>
          <button type="button" onClick={sound} aria-label={muted ? 'Turn sound on' : 'Turn sound off'} className="grid h-8 w-8 place-items-center rounded-lg bg-white/90 text-slate-900 hover:bg-white">
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <button type="button" onClick={full} aria-label="Fullscreen" className="grid h-8 w-8 place-items-center rounded-lg bg-white/90 text-slate-900 hover:bg-white">
            <Maximize2 size={15} />
          </button>
        </div>
      </div>
      <ol className="flex flex-wrap items-center gap-1.5" aria-label="Stages shown in the film">
        {STAGES.map((s, i) => (
          <li key={s.label} className={`rounded-full border px-2.5 py-1 font-mono text-[10.5px] font-extrabold uppercase tracking-wide transition ${i === active ? 'border-blue-600 bg-blue-600 text-white' : 'border-blue-100 bg-white text-slate-500'}`}>
            {i + 1} · {s.label}
          </li>
        ))}
      </ol>
    </div>
  );
}
