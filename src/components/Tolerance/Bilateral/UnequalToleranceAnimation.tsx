import AnimationControls from './AnimationControls';
import Tolerance3D from './Tolerance3D';
import { UNEQUAL_STEP_CAPTIONS, TOTAL_STEPS } from './steps';
import { useStepAnimation } from './useStepAnimation';
import { useState } from 'react';
import type { ToleranceValues } from './bilateralMath';

export default function UnequalToleranceAnimation({ values }: { values: ToleranceValues }) {
  const anim = useStepAnimation(TOTAL_STEPS);
  const [stepMode, setStepMode] = useState(false);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-blue-100 overflow-hidden bg-gradient-to-br from-sky-50 via-white to-blue-50">
        <Tolerance3D values={values} progress={anim.progress} variant="unequal" />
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
        caption={UNEQUAL_STEP_CAPTIONS[anim.activeStep]}
      />
    </div>
  );
}
