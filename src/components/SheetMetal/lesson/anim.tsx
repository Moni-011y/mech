import type { ReactNode } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useNearViewport } from '../SmViewport';
import { stageAt, useLoopClock, type Stage } from '../ProcessAnimation';
import { SheetPart, type SheetSpec } from '../sheetGeometry';

export const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** looping staged timeline with play / pause / replay / step chips; pauses off-screen */
export function useStages(stages: Stage[]) {
  const total = stages.reduce((s, x) => s + x.dur, 0);
  const near = useNearViewport<HTMLDivElement>('100px');
  const clock = useLoopClock(total, true, near.near);
  const { index, p } = stageAt(stages, clock.time);
  const starts = stages.map((_, i) => stages.slice(0, i).reduce((a, x) => a + x.dur, 0));
  const controls: ReactNode = (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="sm-btn sm-btn-primary" onClick={() => clock.setPlaying(!clock.playing)}>
          {clock.playing ? <Pause size={16} /> : <Play size={16} />} {clock.playing ? 'Pause' : 'Play'}
        </button>
        <button type="button" className="sm-btn" onClick={() => { clock.seek(0); clock.setPlaying(true); }}>
          <RotateCcw size={16} /> Replay
        </button>
        <div className="flex flex-wrap gap-1.5">
          {stages.map((st, i) => (
            <button key={st.id} type="button" onClick={() => clock.seek(starts[i] + 0.01)} className={`sm-step ${i === index ? 'is-on' : i < index ? 'is-done' : ''}`}>
              <span className="sm-step-n">{i + 1}</span>
              {st.label}
            </button>
          ))}
        </div>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-blue-100">
        <div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-500" style={{ width: `${(clock.time / total) * 100}%` }} />
      </div>
    </div>
  );
  const caption = (extra?: string) => (
    <div className="pointer-events-none absolute left-3 top-3 z-10 max-w-[82%] rounded-xl border border-blue-100 bg-white/95 px-3 py-2 shadow-sm">
      <div className="font-mono text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-blue-600">
        Step {index + 1}/{stages.length}
        {extra ? ` · ${extra}` : ''}
      </div>
      <div className="text-[15px] font-extrabold text-slate-900">{stages[index].label}</div>
      <div className="text-[12.5px] leading-snug text-slate-600">{stages[index].caption}</div>
    </div>
  );
  return { ref: near.ref, index, p, id: stages[index].id, clock, controls, caption };
}

/** a single-bend (or any) part that folds about its neutral axis — the blank length never changes */
export function FoldingPart({ spec, angle, scale, position = [0, 0, 0] }: { spec: SheetSpec; angle: number; scale: number; position?: [number, number, number] }) {
  return (
    <group position={position} scale={scale}>
      <SheetPart spec={spec} angles={spec.segments.filter((s) => s.type === 'bend').map(() => Math.max(angle, 0.01))} unfold look={{ edges: true }} />
    </group>
  );
}

type V = [number, number];

/**
 * Neutral-line profile of a chain flat(a) → bend(θ) → flat(c), unfolding with a constant neutral
 * length `ba` (the bend allowance at full angle). Returns points from the start of flat a.
 */
export function chain(a: number, c: number, angleDeg: number, ba: number): { pts: V[]; arc: V[] } {
  const th = Math.max(angleDeg, 0.001) * (Math.PI / 180);
  const rn = ba / th;
  const arc: V[] = Array.from({ length: 41 }, (_, i) => {
    const phi = (th * i) / 40;
    return [a + rn * Math.sin(phi), rn - rn * Math.cos(phi)];
  });
  const e = arc[arc.length - 1];
  const end: V = [e[0] + c * Math.cos(th), e[1] + c * Math.sin(th)];
  return { pts: [[0, 0], ...arc, end], arc };
}
