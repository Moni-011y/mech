import AnimationControls from './AnimationControls';
import Tolerance3D from './Tolerance3D';
import { UNILATERAL_POSITIVE_CAPTIONS, UNILATERAL_NEGATIVE_CAPTIONS, TOTAL_STEPS } from './steps';
import { useStepAnimation } from './useStepAnimation';
import { useState } from 'react';
import type { ToleranceValues } from './bilateralMath';

export default function UnilateralToleranceAnimation({ values, side }: { values: ToleranceValues; side: 'positive' | 'negative' }) {
  const anim = useStepAnimation(TOTAL_STEPS);
  const [stepMode, setStepMode] = useState(false);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-blue-100 overflow-hidden bg-gradient-to-br from-sky-50 via-white to-blue-50">
        <Tolerance3D values={values} progress={anim.progress} variant="unilateral" />
      </div>
      <AnimationControls
        playing={anim.playing}
        stepMode={stepMode}
        onToggleStepMode={() => {
          if (!stepMode) anim.pause();
          setStepMode((m) => !m);
        }}
        onPlay={anim.play}
        onPause={anim.pause}
        onReplay={anim.replay}
        onPrev={anim.prev}
        onNext={anim.next}
        activeStep={anim.activeStep}
        totalSteps={TOTAL_STEPS}
        caption={(side === 'positive' ? UNILATERAL_POSITIVE_CAPTIONS : UNILATERAL_NEGATIVE_CAPTIONS)[anim.activeStep]}
      />
    </div>
  );
}
