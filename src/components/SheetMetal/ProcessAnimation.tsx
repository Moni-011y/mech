import { useEffect, useMemo, useRef, useState } from 'react';
import { Html, Line } from '@react-three/drei';
import { Pause, Play, RotateCcw } from 'lucide-react';
import SmViewport, { useNearViewport } from './SmViewport';
import { SheetPart, bendAllowance, type PartLook, type SheetSpec } from './sheetGeometry';
import { countHoles, fmt, halfDeveloped } from './parts';

export interface Stage {
  id: string;
  label: string;
  /** seconds */
  dur: number;
  caption: string;
}

export interface ProcessState {
  holes: number;
  angle: number;
  bendLines: boolean;
}

const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** looping clock; `seek` jumps to a time */
export function useLoopClock(total: number, initialPlaying = true, active = true) {
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(initialPlaying);
  const raf = useRef(0);
  useEffect(() => {
    if (!playing || !active) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setTime((t) => (t + dt) % total);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [playing, total, active]);
  return { time, playing, setPlaying, seek: setTime };
}

/** mirrored half-part (base flange stays centred) */
export function MirroredPart({
  half,
  angle,
  holes,
  look,
  scale,
  bendLines,
  y = 0,
}: {
  half: SheetSpec;
  angle: number;
  holes?: number;
  look?: PartLook;
  scale: number;
  bendLines?: boolean;
  y?: number;
}) {
  const nBends = half.segments.filter((s) => s.type === 'bend').length;
  const angles = new Array(nBends).fill(Math.round(angle * 2) / 2);
  const lines = useMemo(() => {
    if (!bendLines) return [];
    const out: number[] = [];
    let x = 0;
    for (const seg of half.segments) {
      if (seg.type === 'flat') x += seg.length;
      else {
        const ba = bendAllowance(seg.angle, half.R, half.K, half.t);
        out.push(x + ba / 2);
        x += ba;
      }
    }
    return out;
  }, [bendLines, half]);
  const side = (mirror: boolean) => (
    <group scale={[mirror ? -1 : 1, 1, 1]}>
      <SheetPart spec={half} angles={angles} unfold holesVisible={holes} look={look} />
    </group>
  );
  const L = 2 * halfDeveloped(half);
  return (
    <group scale={scale} position={[0, y, 0]}>
      {side(false)}
      {side(true)}
      {/* bend lines drawn un-mirrored (fat lines are culled under a negative scale) */}
      {lines.flatMap((lx) => [lx, -lx]).map((lx) => (
        <Line
          key={lx}
          points={[
            [lx, half.t + 0.15, -half.W / 2 - 3],
            [lx, half.t + 0.15, half.W / 2 + 3],
          ]}
          color="#2563eb"
          lineWidth={2}
          dashed
          dashSize={2.2}
          gapSize={1.4}
        />
      ))}
      {bendLines && (
        <>
          <Line points={[[-L / 2, half.t + 0.2, half.W / 2 + 8], [L / 2, half.t + 0.2, half.W / 2 + 8]]} color="#0b2545" lineWidth={1.6} />
          <Line points={[[-L / 2, half.t + 0.2, half.W / 2], [-L / 2, half.t + 0.2, half.W / 2 + 11]]} color="#64748b" lineWidth={1} />
          <Line points={[[L / 2, half.t + 0.2, half.W / 2], [L / 2, half.t + 0.2, half.W / 2 + 11]]} color="#64748b" lineWidth={1} />
          <Html position={[0, half.t + 0.2, half.W / 2 + 14]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
            <div className="sm-3d-label is-blue">Developed length L = {fmt(L)} mm</div>
          </Html>
          <Html position={[lines[0] ?? 0, half.t + 0.2, -half.W / 2 - 8]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
            <div className="sm-3d-label">Bend line</div>
          </Html>
        </>
      )}
    </group>
  );
}

/** maps a time inside the stage list to the visual state */
export function stageAt(stages: Stage[], time: number) {
  let acc = 0;
  for (let i = 0; i < stages.length; i++) {
    if (time < acc + stages[i].dur) return { index: i, p: (time - acc) / stages[i].dur, start: acc };
    acc += stages[i].dur;
  }
  return { index: stages.length - 1, p: 1, start: acc - stages[stages.length - 1].dur };
}

export default function ProcessAnimation({
  half,
  stages,
  state,
  scale,
  camera,
  look,
  title,
  className,
  y,
}: {
  half: SheetSpec;
  stages: Stage[];
  /** visual state for a stage id + local progress */
  state: (id: string, p: number) => ProcessState;
  scale: number;
  camera: [number, number, number];
  look?: PartLook;
  title: string;
  className?: string;
  y?: number;
}) {
  const total = stages.reduce((s, x) => s + x.dur, 0);
  const near = useNearViewport<HTMLDivElement>('100px');
  const clock = useLoopClock(total, true, near.near);
  const { index, p } = stageAt(stages, clock.time);
  const st = state(stages[index].id, smooth(p));
  const L = 2 * halfDeveloped(half);
  const holes = countHoles(half);

  return (
    <div className="sm-anim" ref={near.ref}>
      <SmViewport
        camera={camera}
        className={className ?? 'h-[19rem] sm:h-[23rem]'}
        overlay={
          <div className="pointer-events-none absolute left-3 top-3 max-w-[78%] rounded-xl border border-blue-100 bg-white/90 px-3 py-2 shadow-sm">
            <div className="text-[10.5px] font-mono font-extrabold uppercase tracking-[0.14em] text-blue-600">
              {title} · Step {index + 1}/{stages.length}
            </div>
            <div className="text-[15px] font-extrabold text-slate-900">{stages[index].label}</div>
            <div className="text-[12.5px] leading-snug text-slate-600">{stages[index].caption}</div>
          </div>
        }
      >
        <MirroredPart half={half} angle={st.angle} holes={st.holes} look={look} scale={scale} bendLines={st.bendLines} y={y} />
      </SmViewport>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className="sm-btn sm-btn-primary" onClick={() => clock.setPlaying(!clock.playing)}>
          {clock.playing ? <Pause size={16} /> : <Play size={16} />}
          {clock.playing ? 'Pause' : 'Play'}
        </button>
        <button type="button" className="sm-btn" onClick={() => { clock.seek(0); clock.setPlaying(true); }}>
          <RotateCcw size={16} /> Replay
        </button>
        <div className="ml-auto text-[12.5px] font-mono font-bold text-slate-500">
          Developed length = <span className="text-blue-700">{fmt(L)} mm</span> · {holes * 2} cut features
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {stages.map((s, i) => {
          const start = stages.slice(0, i).reduce((a, x) => a + x.dur, 0);
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => clock.seek(start + 0.01)}
              className={`sm-step ${i === index ? 'is-on' : i < index ? 'is-done' : ''}`}
            >
              <span className="sm-step-n">{i + 1}</span>
              {s.label}
            </button>
          );
        })}
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-blue-100">
        <div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-500" style={{ width: `${(clock.time / total) * 100}%` }} />
      </div>
    </div>
  );
}

/* ---------- ready-made storyboards ---------- */

export const FLAT_PATTERN_STAGES: Stage[] = [
  { id: 'flat', label: 'Flat sheet', dur: 2.2, caption: 'A blank is sheared to the developed length of the part.' },
  { id: 'cut', label: 'Cut features', dur: 3, caption: 'Holes and the slot are laser-cut / punched while the sheet is still flat.' },
  { id: 'bend', label: 'Bending', dur: 3.2, caption: 'Both sides are bent 90° on the press brake.' },
  { id: 'done', label: 'Finished component', dur: 2.6, caption: 'The U-bracket — same blank, same holes, now folded.' },
  { id: 'unfold', label: 'Unfolding', dur: 3, caption: 'CAD unfolds the bends about the neutral axis.' },
  { id: 'pattern', label: 'Flat pattern', dur: 3.2, caption: 'Identical to the blank: bend lines + cutting dimensions.' },
];

export function flatPatternState(holes: number) {
  return (id: string, p: number): ProcessState => {
    switch (id) {
      case 'flat':
        return { holes: 0, angle: 0, bendLines: false };
      case 'cut':
        return { holes: Math.floor(p * (holes + 0.999)), angle: 0, bendLines: false };
      case 'bend':
        return { holes, angle: 90 * p, bendLines: false };
      case 'done':
        return { holes, angle: 90, bendLines: false };
      case 'unfold':
        return { holes, angle: 90 * (1 - p), bendLines: false };
      default:
        return { holes, angle: 0, bendLines: true };
    }
  };
}

export const PANEL_STAGES: Stage[] = [
  { id: 'flat', label: 'Flat sheet', dur: 2, caption: 'The panel starts as a flat sheet of known thickness.' },
  { id: 'cut', label: 'Cut & punch', dur: 3.4, caption: 'Meter cut-out, push-button and lamp holes are cut and punched.' },
  { id: 'bend', label: 'Bend edges', dur: 3.2, caption: 'The edges are bent to form stiffening return flanges.' },
  { id: 'done', label: 'Panel component', dur: 3, caption: 'Ready for assembly with meters, switches and lamps.' },
];

export function panelState(holes: number) {
  return (id: string, p: number): ProcessState => {
    if (id === 'flat') return { holes: 0, angle: 0, bendLines: false };
    if (id === 'cut') return { holes: Math.floor(p * (holes + 0.999)), angle: 0, bendLines: false };
    if (id === 'bend') return { holes, angle: 90 * p, bendLines: false };
    return { holes, angle: 90, bendLines: false };
  };
}
