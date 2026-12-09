import { Play, Pause, RotateCcw, SkipBack, SkipForward, ListOrdered } from 'lucide-react';

interface Props {
  playing: boolean;
  stepMode: boolean;
  onToggleStepMode: () => void;
  onPlay: () => void;
  onPause: () => void;
  onReplay: () => void;
  onPrev: () => void;
  onNext: () => void;
  activeStep: number;
  totalSteps: number;
  caption: string;
}

const btn =
  'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition border disabled:opacity-40 disabled:cursor-not-allowed';

export default function AnimationControls({
  playing,
  stepMode,
  onToggleStepMode,
  onPlay,
  onPause,
  onReplay,
  onPrev,
  onNext,
  activeStep,
  totalSteps,
  caption,
}: Props) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {playing ? (
          <button type="button" onClick={onPause} className={`${btn} bg-blue-600 text-white border-blue-600 hover:bg-blue-700`}>
            <Pause size={14} /> Pause
          </button>
        ) : (
          <button type="button" onClick={onPlay} className={`${btn} bg-blue-600 text-white border-blue-600 hover:bg-blue-700`}>
            <Play size={14} /> Play
          </button>
        )}
        <button type="button" onClick={onReplay} className={`${btn} bg-white text-slate-700 border-slate-200 hover:bg-slate-50`}>
          <RotateCcw size={14} /> Replay
        </button>

        <span className="mx-1 h-6 w-px bg-slate-200" />

        <button
          type="button"
          onClick={onToggleStepMode}
          aria-pressed={stepMode}
          className={`${btn} ${stepMode ? 'bg-amber-50 text-amber-800 border-amber-300' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}
        >
          <ListOrdered size={14} /> Step-by-step mode
        </button>
        {stepMode && (
          <>
            <button type="button" onClick={onPrev} disabled={activeStep <= 0} className={`${btn} bg-white text-slate-700 border-slate-200 hover:bg-slate-50`}>
              <SkipBack size={14} /> Prev
            </button>
            <button type="button" onClick={onNext} disabled={activeStep >= totalSteps && !playing} className={`${btn} bg-white text-slate-700 border-slate-200 hover:bg-slate-50`}>
              Next <SkipForward size={14} />
            </button>
          </>
        )}

        <span className="ml-auto text-[11px] font-mono font-bold text-slate-500">
          STEP {activeStep} / {totalSteps}
        </span>
      </div>

      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
        <div className="h-full rounded-full bg-blue-600 transition-all duration-300" style={{ width: `${(activeStep / totalSteps) * 100}%` }} />
      </div>

      <p className="text-sm font-semibold text-slate-700 min-h-[1.5rem]">{caption}</p>
    </div>
  );
}
