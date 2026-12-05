import { useEffect, useRef } from 'react';
import gsap from 'gsap';

export interface GdtSceneState {
  introOpacity: number;
  introScale: number;
  camZ: number;
  camY: number;
  /** 0 → fully assembled, settles at ~0.55 for the final "hub" look */
  explode: number;
  /** 0 → platforms hidden/collapsed, 1 → fully revealed in final layout */
  platformsReveal: number;
  /** 0 → no platform selected, 1 → a platform is focused (bearing eases back/scales down) */
  focus: number;
  glow: number;
}

/**
 * One-shot cinematic intro (no looping): dark reveal → rotate → explode →
 * six platforms reveal → settles into a permanently-interactive steady
 * state. Selection focus is driven separately via `setFocus`.
 */
export function useGdtSceneTimeline(active: boolean) {
  const state = useRef<GdtSceneState>({
    introOpacity: 0,
    introScale: 0.7,
    camZ: 9.2,
    camY: 2.7,
    explode: 0,
    platformsReveal: 0,
    focus: 0,
    glow: 0,
  });

  useEffect(() => {
    if (!active) return;

    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const s = state.current;

    if (reduceMotion) {
      s.introOpacity = 1;
      s.introScale = 1;
      s.camZ = 7.6;
      s.camY = 2.0;
      s.explode = 0.55;
      s.platformsReveal = 1;
      return;
    }

    const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });

    // Scene 1 — Initial reveal: dark background, circuit lines, bearing fades/settles in.
    tl.to(s, { introOpacity: 1, introScale: 1, camZ: 6.4, camY: 1.6, duration: 1.8, ease: 'power2.out' });

    // Scene 2 — Bearing rotation (isometric hold; rotation itself runs continuously in useFrame).
    tl.to(s, { camZ: 5.0, camY: 1.3, duration: 3.2, ease: 'sine.inOut' });

    // Scene 3 — Exploded view: components separate and settle (not fully apart).
    tl.to(s, { explode: 0.55, duration: 2.8, ease: 'power3.out' });
    tl.to(s, { glow: 1, duration: 0.4 }, '<');
    tl.to(s, { glow: 0, duration: 0.9 });

    // Scene 4 — Six topic platforms emerge, camera eases back to reveal the full composition.
    tl.to(s, { platformsReveal: 1, camZ: 7.4, camY: 2.05, duration: 2.0, ease: 'power3.out' });

    // Scene 5 — settled; continuous subtle motion is handled per-frame outside gsap.

    return () => {
      tl.kill();
    };
  }, [active]);

  const setFocus = (focused: boolean) => {
    gsap.to(state.current, { focus: focused ? 1 : 0, duration: 0.6, ease: 'power2.inOut' });
  };

  return { state, setFocus };
}

export default useGdtSceneTimeline;
