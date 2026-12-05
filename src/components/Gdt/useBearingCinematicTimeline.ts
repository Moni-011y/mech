import { useEffect, useRef } from 'react';
import gsap from 'gsap';

export interface BearingTimelineState {
  /** 0 → assembled, 1 → fully exploded */
  explode: number;
  /** camera distance along Z */
  camZ: number;
  /** camera height along Y */
  camY: number;
  /** overall intro reveal opacity (0 → 1) */
  introOpacity: number;
  /** overall intro reveal scale (0.7 → 1) */
  introScale: number;
  /** technical-annotation label opacity (0 → 1) */
  annotation: number;
  /** final cyan settle-glow pulse (0 → 1) */
  glow: number;
}

/**
 * Drives the 5-stage cinematic sequence (intro reveal → rotate/zoom →
 * explode → technical annotation → reassemble) with a looping GSAP
 * timeline. GSAP tweens a plain state object rather than the DOM; the
 * R3F scene reads the latest values each frame inside useFrame.
 */
export function useBearingCinematicTimeline(active: boolean) {
  const state = useRef<BearingTimelineState>({
    explode: 0,
    camZ: 8.4,
    camY: 2.6,
    introOpacity: 0,
    introScale: 0.7,
    annotation: 0,
    glow: 0,
  });

  useEffect(() => {
    if (!active) return;

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reduceMotion) {
      state.current.introOpacity = 1;
      state.current.introScale = 1;
      state.current.camZ = 4.2;
      state.current.camY = 1.2;
      return;
    }

    const s = state.current;
    const tl = gsap.timeline({ repeat: -1, defaults: { ease: 'power2.inOut' } });

    // Stage 1 — Introduction: dark reveal, lights/bearing fade & settle in.
    tl.to(s, { introOpacity: 1, introScale: 1, camZ: 6.6, camY: 1.9, duration: 2.2, ease: 'power2.out' });

    // Stage 2 — 3D rotation + slow cinematic zoom toward the bearing.
    tl.to(s, { camZ: 5.2, camY: 1.5, duration: 4.6, ease: 'sine.inOut' });

    // Stage 3 — Exploded view: components separate, camera eases back.
    tl.to(s, { explode: 1, camZ: 6.8, camY: 2.05, duration: 3.6, ease: 'power3.inOut' });

    // Stage 4 — Technical visualization: hold exploded, labels fade in then out.
    tl.to(s, { annotation: 1, duration: 0.6 });
    tl.to(s, { annotation: 1, duration: 2.4 }); // hold for readability
    tl.to(s, { annotation: 0, duration: 0.6 });

    // Stage 5 — Reassembly: parts return, settle, cyan glow pulse.
    tl.to(s, { explode: 0, camZ: 5.2, camY: 1.5, duration: 3.8, ease: 'power3.inOut' });
    tl.to(s, { glow: 1, duration: 0.5, ease: 'power2.out' });
    tl.to(s, { glow: 0, duration: 1.1, ease: 'power2.in' });

    return () => {
      tl.kill();
    };
  }, [active]);

  return state;
}

export default useBearingCinematicTimeline;
