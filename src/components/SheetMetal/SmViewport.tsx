import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Studio } from '../Tolerance/Geometric/GdtDemo';

/** mounts its children only while the box is near the viewport (keeps WebGL contexts low) */
export function useNearViewport<T extends HTMLElement>(margin = '300px') {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [margin]);
  return { ref, near };
}

function CameraRig({ camera, target }: { camera: [number, number, number]; target: [number, number, number] }) {
  const cam = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null;
  const key = [...camera, ...target].join(',');
  useEffect(() => {
    cam.position.set(...camera);
    if (controls) {
      controls.target.set(...target);
      controls.update();
    } else cam.lookAt(...target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, controls]);
  return null;
}

export default function SmViewport({
  camera,
  target = [0, 0, 0],
  children,
  className = 'h-[20rem] sm:h-[24rem]',
  hint = true,
  autoRotate = false,
  shadowY = -0.02,
  overlay,
}: {
  camera: [number, number, number];
  target?: [number, number, number];
  children: ReactNode;
  className?: string;
  hint?: boolean;
  autoRotate?: boolean;
  shadowY?: number | null;
  overlay?: ReactNode;
}) {
  const { ref, near } = useNearViewport<HTMLDivElement>();
  return (
    <div ref={ref} className={`sm-viewport relative w-full overflow-hidden ${className}`}>
      {near ? (
        <Canvas camera={{ position: camera, fov: 36 }} dpr={[1, 2]} gl={{ antialias: true }}>
          <Suspense fallback={null}>
            <Studio />
            {children}
            {shadowY !== null && <ContactShadows position={[0, shadowY, 0]} opacity={0.32} scale={14} blur={2.4} far={4} />}
          </Suspense>
          <CameraRig camera={camera} target={target} />
          <OrbitControls
            makeDefault
            enablePan={false}
            enableZoom={false}
            minDistance={1.5}
            maxDistance={14}
            enableDamping
            autoRotate={autoRotate}
            autoRotateSpeed={0.6}
            target={target}
          />
        </Canvas>
      ) : (
        <div className="grid h-full place-items-center text-xs font-mono font-bold text-blue-400">LOADING 3D VIEW…</div>
      )}
      {overlay}
      {hint && (
        <div className="pointer-events-none absolute bottom-2 right-3 rounded-md border border-blue-100 bg-white/85 px-2 py-0.5 text-[10.5px] font-bold tracking-wide text-blue-700">
          DRAG TO ROTATE
        </div>
      )}
    </div>
  );
}
