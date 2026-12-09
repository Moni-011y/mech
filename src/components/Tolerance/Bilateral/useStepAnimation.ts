import { useCallback, useEffect, useRef, useState } from 'react';

const STEPS_PER_SECOND = 0.8;

// Drives a 0..total "progress" value: whole numbers are completed steps, the fraction is the
// step currently drawing. Play/pause/replay and single-step navigation all just move a target.
export function useStepAnimation(total: number) {
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(true);
  const progressRef = useRef(0);
  const targetRef = useRef(total);
  const playingRef = useRef(true);

  const setPlayingBoth = (v: boolean) => {
    playingRef.current = v;
    setPlaying(v);
  };

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const target = targetRef.current;
      let p = progressRef.current;
      if (p < target) p = Math.min(target, p + dt * STEPS_PER_SECOND);
      else if (p > target) p = Math.max(target, p - dt * STEPS_PER_SECOND * 2);
      if (p !== progressRef.current) {
        progressRef.current = p;
        setProgress(p);
      }
      if (p === target && playingRef.current) {
        playingRef.current = false;
        setPlaying(false);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const replay = useCallback(() => {
    progressRef.current = 0;
    setProgress(0);
    targetRef.current = total;
    setPlayingBoth(true);
  }, [total]);

  const play = useCallback(() => {
    if (progressRef.current >= total) {
      replay();
      return;
    }
    targetRef.current = total;
    setPlayingBoth(true);
  }, [total, replay]);

  const pause = useCallback(() => {
    targetRef.current = progressRef.current;
    setPlayingBoth(false);
  }, []);

  const next = useCallback(() => {
    targetRef.current = Math.min(total, Math.floor(progressRef.current + 1e-6) + 1);
    setPlayingBoth(true);
  }, [total]);

  const prev = useCallback(() => {
    targetRef.current = Math.max(0, Math.ceil(progressRef.current - 1e-6) - 1);
    setPlayingBoth(true);
  }, []);

  const activeStep = progress <= 0 ? 0 : Math.min(total, Math.ceil(progress - 1e-6));

  return { progress, playing, activeStep, play, pause, replay, next, prev };
}
