import React, { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import BearingCircuitBackdrop from './BearingCircuitBackdrop';
import BearingCinematicScene from './BearingCinematicScene';
import { useBearingCinematicTimeline } from './useBearingCinematicTimeline';

function useWebGLAvailable(): boolean {
  const [available, setAvailable] = useState(true);
  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      setAvailable(!!gl);
    } catch {
      setAvailable(false);
    }
  }, []);
  return available;
}

export const BearingCinematicHero: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const webglAvailable = useWebGLAvailable();
  const timeline = useBearingCinematicTimeline(isVisible && webglAvailable);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setIsVisible(entry.isIntersecting), {
      threshold: 0.1,
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Drive the DOM-level cinematic reveal fade from the same GSAP-tweened
  // timeline object, outside the R3F render loop.
  useEffect(() => {
    if (!isVisible || !webglAvailable) return;
    let raf: number;
    const tick = () => {
      if (canvasWrapRef.current) {
        canvasWrapRef.current.style.opacity = String(timeline.current.introOpacity);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isVisible, webglAvailable, timeline]);

  return (
    <div
      ref={containerRef}
      className="relative w-full overflow-hidden rounded-2xl border border-cyan-500/20 shadow-[0_18px_60px_-15px_rgba(8,47,73,0.55)]"
      style={{ height: 'clamp(300px, 46vw, 520px)' }}
    >
      <BearingCircuitBackdrop />

      {isVisible && webglAvailable ? (
        <div ref={canvasWrapRef} className="absolute inset-0" style={{ opacity: 0 }}>
          <Canvas
            dpr={[1, 1.5]}
            gl={{ alpha: true, antialias: true }}
            camera={{ position: [0, 2.6, 8.4], fov: 36 }}
            style={{ background: 'transparent' }}
          >
            <Suspense fallback={null}>
              <BearingCinematicScene timeline={timeline} />
            </Suspense>
          </Canvas>
        </div>
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-40 w-40 rounded-full border-4 border-cyan-400/50 shadow-[0_0_40px_10px_rgba(34,211,238,0.25)]" />
        </div>
      )}

      {/* corner engineering readout, matching the industrial HUD aesthetic */}
      <div className="absolute top-4 left-4 flex flex-col gap-0.5 font-mono text-[10px] text-cyan-300/80 tracking-widest pointer-events-none">
        <span>PRECISION ASSEMBLY // DEEP-GROOVE BALL BEARING</span>
        <span className="text-cyan-500/60">ISO 15 · ASME Y14.5 CAD VISUALIZATION</span>
      </div>
      <div className="absolute bottom-4 right-4 font-mono text-[10px] text-cyan-400/70 tracking-widest pointer-events-none">
        LIVE 3D RENDER
      </div>
    </div>
  );
};

export default BearingCinematicHero;
