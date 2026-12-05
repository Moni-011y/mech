import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, Html, Line } from '@react-three/drei';
import { EffectComposer, Bloom, DepthOfField, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import type { BearingTimelineState } from './useBearingCinematicTimeline';

const BALL_COUNT = 10;
const BALL_ORBIT_RADIUS = 0.92;

// ── Camera rig: eases toward the timeline's target distance/height each frame ──
const CameraRig: React.FC<{ timeline: React.MutableRefObject<BearingTimelineState> }> = ({ timeline }) => {
  const { camera } = useThree();
  useFrame((_, delta) => {
    const t = timeline.current;
    const lerp = 1 - Math.pow(0.001, delta);
    camera.position.z += (t.camZ - camera.position.z) * lerp;
    camera.position.y += (t.camY - camera.position.y) * lerp;
    camera.position.x = Math.sin(performance.now() * 0.00012) * 0.35;
    camera.lookAt(0, 0.05, 0);
  });
  return null;
};

interface AnnotationProps {
  label: string;
  localAnchor: [number, number, number];
  localLabel: [number, number, number];
  opacityRef: React.MutableRefObject<BearingTimelineState>;
  color?: string;
}

const Annotation: React.FC<AnnotationProps> = ({ label, localAnchor, localLabel, opacityRef, color = '#22d3ee' }) => {
  const htmlWrapRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<any>(null);
  useFrame(() => {
    const op = opacityRef.current.annotation;
    if (htmlWrapRef.current) htmlWrapRef.current.style.opacity = String(op);
    if (lineRef.current?.material) lineRef.current.material.opacity = op;
  });
  return (
    <group>
      <Line ref={lineRef} points={[localAnchor, localLabel]} color={color} lineWidth={1.2} transparent opacity={0} />
      <Html position={localLabel} center distanceFactor={6} style={{ pointerEvents: 'none' }}>
        <div ref={htmlWrapRef} style={{ opacity: 0, transition: 'opacity 0.1s linear' }}>
          <div className="rounded border border-cyan-400/60 bg-slate-950/90 px-2.5 py-1 text-[10px] font-mono font-bold tracking-wider text-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.35)] whitespace-nowrap">
            {label}
          </div>
        </div>
      </Html>
    </group>
  );
};

// ── The bearing itself: outer race, inner race, cage, and rolling elements ──
const BearingModel: React.FC<{ timeline: React.MutableRefObject<BearingTimelineState> }> = ({ timeline }) => {
  const rootRef = useRef<THREE.Group>(null);
  const outerRef = useRef<THREE.Group>(null);
  const innerRef = useRef<THREE.Group>(null);
  const cageRef = useRef<THREE.Group>(null);
  const ballRefs = useRef<THREE.Group[]>([]);
  const glowRef = useRef<THREE.PointLight>(null);

  const ballAngles = useMemo(
    () => Array.from({ length: BALL_COUNT }, (_, i) => (i / BALL_COUNT) * Math.PI * 2),
    []
  );

  useFrame((_, delta) => {
    const t = timeline.current;
    const annotationSlow = 1 - t.annotation * 0.9;
    if (rootRef.current) {
      rootRef.current.rotation.y += delta * 0.42 * annotationSlow;
      rootRef.current.scale.setScalar(t.introScale);
    }
    if (outerRef.current) outerRef.current.position.y = t.explode * 0.95;
    if (innerRef.current) innerRef.current.position.y = -t.explode * 0.95;
    if (cageRef.current) cageRef.current.position.y = t.explode * 0.3;

    ballRefs.current.forEach((g, i) => {
      if (!g) return;
      const a = ballAngles[i];
      const r = BALL_ORBIT_RADIUS + t.explode * 0.55;
      g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    });

    if (glowRef.current) {
      glowRef.current.intensity = 0.4 + t.glow * 3.2;
    }
  });

  return (
    <group ref={rootRef}>
      {/* intro + settle glow point light at the hub */}
      <pointLight ref={glowRef} position={[0, 0, 0]} color="#22d3ee" intensity={0.4} distance={4} />

      {/* ── outer race ── */}
      <group ref={outerRef}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[1.15, 0.22, 24, 72]} />
          <meshStandardMaterial color="#cbd5e1" metalness={1} roughness={0.22} envMapIntensity={1.3} />
        </mesh>
        <Annotation
          label="OUTER RING"
          localAnchor={[1.3, 0.1, 0]}
          localLabel={[1.9, 0.55, 0]}
          opacityRef={timeline}
        />
      </group>

      {/* ── inner race ── */}
      <group ref={innerRef}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.62, 0.17, 20, 64]} />
          <meshStandardMaterial color="#e2e8f0" metalness={1} roughness={0.2} envMapIntensity={1.3} />
        </mesh>
        <Annotation
          label="INNER RING"
          localAnchor={[-0.75, -0.1, 0]}
          localLabel={[-1.75, -0.6, 0]}
          opacityRef={timeline}
        />
      </group>

      {/* ── cage / retainer ── */}
      <group ref={cageRef}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[BALL_ORBIT_RADIUS, 0.045, 12, 64]} />
          <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.55} envMapIntensity={0.8} />
        </mesh>
        {ballAngles.map((a, i) => (
          <mesh
            key={`spoke-${i}`}
            position={[Math.cos(a) * BALL_ORBIT_RADIUS, 0, Math.sin(a) * BALL_ORBIT_RADIUS]}
            rotation={[0, -a, 0]}
          >
            <boxGeometry args={[0.1, 0.09, 0.3]} />
            <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.6} />
          </mesh>
        ))}
        <Annotation
          label="CAGE"
          localAnchor={[0, 0.05, 1.0]}
          localLabel={[0.1, 0.85, 1.7]}
          opacityRef={timeline}
        />
      </group>

      {/* ── ball bearings ── */}
      {ballAngles.map((a, i) => (
        <group
          key={`ball-${i}`}
          ref={(el) => {
            if (el) ballRefs.current[i] = el;
          }}
          position={[Math.cos(a) * BALL_ORBIT_RADIUS, 0, Math.sin(a) * BALL_ORBIT_RADIUS]}
        >
          <mesh castShadow>
            <sphereGeometry args={[0.165, 32, 32]} />
            <meshStandardMaterial color="#f8fafc" metalness={1} roughness={0.06} envMapIntensity={1.8} />
          </mesh>
          {i === 0 && (
            <Annotation
              label="BALL BEARING"
              localAnchor={[0, 0.18, 0]}
              localLabel={[0.55, 0.95, 0.2]}
              opacityRef={timeline}
            />
          )}
        </group>
      ))}
    </group>
  );
};

export const BearingCinematicScene: React.FC<{ timeline: React.MutableRefObject<BearingTimelineState> }> = ({
  timeline,
}) => {
  return (
    <>
      <CameraRig timeline={timeline} />

      <ambientLight intensity={0.12} />
      <directionalLight position={[3, 5, 4]} intensity={1.1} color="#e0f2fe" />
      <pointLight position={[-3, -1.5, -2]} intensity={0.5} color="#2563eb" />
      <pointLight position={[0, 1.5, 3.2]} intensity={0.7} color="#38bdf8" />

      <Environment resolution={256} frames={1}>
        <Lightformer intensity={2.2} rotation-x={Math.PI / 2} position={[0, 5, 0]} scale={[8, 8, 1]} color="#60a5fa" />
        <Lightformer intensity={1.4} rotation-y={Math.PI / 2} position={[-5, 1, 0]} scale={[4, 4, 1]} color="#22d3ee" />
        <Lightformer intensity={1.4} rotation-y={-Math.PI / 2} position={[5, 1, 0]} scale={[4, 4, 1]} color="#38bdf8" />
        <Lightformer intensity={0.5} position={[0, -3, 0]} scale={[6, 6, 1]} color="#0f172a" />
      </Environment>

      <BearingModel timeline={timeline} />

      <EffectComposer multisampling={0}>
        <Bloom luminanceThreshold={0.25} luminanceSmoothing={0.85} intensity={0.65} mipmapBlur />
        <DepthOfField focusDistance={0.015} focalLength={0.04} bokehScale={2.2} />
        <Vignette eskil={false} offset={0.25} darkness={0.9} />
      </EffectComposer>
    </>
  );
};

export default BearingCinematicScene;
