import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';

export type ScopeTopicId =
  | 'dimensioning'
  | 'tolerancing'
  | 'gdt'
  | 'datum'
  | 'fcf'
  | 'modifiers';

const CYCLE_DURATION = 10; // 10-second cinematic loop

function useWebGLAvailable(): boolean {
  const [available, setAvailable] = useState(true);
  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = (canvas.getContext('webgl2') || canvas.getContext('webgl')) as WebGLRenderingContext | null;
      gl?.getExtension('WEBGL_lose_context')?.loseContext(); // free the probe context right away
      setAvailable(!!gl);
    } catch {
      setAvailable(false);
    }
  }, []);
  return available;
}

/* ─── 1. DIMENSIONING 3D SCENE ─────────────────────────────────────── */
const Dimensioning3D: React.FC<{ cycleKey: number }> = ({ cycleKey }) => {
  const groupRef = useRef<THREE.Group>(null);
  const capRef = useRef<THREE.Mesh>(null);
  const [phase, setPhase] = useState(0);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    startRef.current = null;
  }, [cycleKey]);

  useFrame(({ clock, camera }) => {
    if (startRef.current === null) startRef.current = clock.getElapsedTime();
    const t = (clock.getElapsedTime() - startRef.current) % CYCLE_DURATION;

    // Smooth cinematic camera orbit & transition to 2D-like front-top view
    const angle = t < 5 ? (t / 5) * 0.7 - 0.35 : 0.35 - ((t - 5) / 5) * 0.35;
    const dist = t < 3 ? 4.4 - t * 0.25 : 3.65;
    camera.position.set(Math.sin(angle) * dist, 1.85 - (t > 6 ? (t - 6) * 0.15 : 0), Math.cos(angle) * dist);
    camera.lookAt(0, 0, 0);

    // Exploded cap motion
    if (capRef.current) {
      const explode = t > 2.5 && t < 7.5 ? Math.sin(((t - 2.5) / 5) * Math.PI) * 0.55 : 0;
      capRef.current.position.y = 0.52 + explode;
    }

    const nextPhase = t < 3 ? 0 : t < 6.5 ? 1 : 2;
    if (nextPhase !== phase) setPhase(nextPhase);
  });

  return (
    <group ref={groupRef}>
      {/* Precision Machined Base Block */}
      <mesh position={[0, -0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 0.7, 1.3]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.78} roughness={0.25} />
      </mesh>
      {/* Top Stepped Cap */}
      <mesh ref={capRef} position={[0, 0.52, 0]} castShadow>
        <boxGeometry args={[1.4, 0.35, 0.9]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.18} />
      </mesh>
      {/* Center Bore */}
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.28, 0.28, 0.85, 32]} />
        <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.4} />
      </mesh>

      {/* Laser-like Cyan Dimension Lines */}
      {phase >= 1 && (
        <group>
          <Line points={[[-1.1, -0.62, 0.75], [1.1, -0.62, 0.75]]} color="#06b6d4" lineWidth={2} />
          <Line points={[[-1.1, -0.45, 0.75], [-1.1, -0.7, 0.75]]} color="#0284c7" lineWidth={1.5} />
          <Line points={[[1.1, -0.45, 0.75], [1.1, -0.7, 0.75]]} color="#0284c7" lineWidth={1.5} />
          <Html position={[0, -0.82, 0.75]} center>
            <div className="rounded bg-slate-900/90 px-2 py-0.5 text-[10px] font-mono font-bold text-cyan-300 border border-cyan-400/50 whitespace-nowrap shadow">
              L = 120.00 mm · W = 60.00 mm
            </div>
          </Html>
        </group>
      )}
    </group>
  );
};

/* ─── 2. TOLERANCING 3D SCENE ──────────────────────────────────────── */
const Tolerancing3D: React.FC<{ cycleKey: number }> = ({ cycleKey }) => {
  const gaugeRef = useRef<THREE.Group>(null);
  const shaftRef = useRef<THREE.Mesh>(null);
  const [measured, setMeasured] = useState('25.00');
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    startRef.current = null;
  }, [cycleKey]);

  useFrame(({ clock, camera }) => {
    if (startRef.current === null) startRef.current = clock.getElapsedTime();
    const t = (clock.getElapsedTime() - startRef.current) % CYCLE_DURATION;

    camera.position.set(Math.sin(t * 0.25) * 0.6, 1.35, 3.6);
    camera.lookAt(0, 0, 0);

    // Micrometer gauge scanning along shaft
    if (gaugeRef.current) {
      gaugeRef.current.position.x = Math.sin(t * 0.9) * 0.85;
    }
    // Subtle shaft diameter variation within tolerance
    const delta = Math.sin(t * 1.4) * 0.03;
    if (shaftRef.current) {
      const s = 1 + delta * 0.6;
      shaftRef.current.scale.set(1, s, s);
    }
    setMeasured((25.0 + delta).toFixed(2));
  });

  return (
    <group>
      {/* Cylindrical Shaft */}
      <mesh ref={shaftRef} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.48, 0.48, 2.5, 40]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.18} />
      </mesh>

      {/* Translucent Blue Acceptable Tolerance Zone */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.56, 0.56, 2.52, 40]} />
        <meshStandardMaterial color="#06b6d4" transparent opacity={0.18} depthWrite={false} />
      </mesh>

      {/* Digital Micrometer Gauge */}
      <group ref={gaugeRef} position={[0, 0.68, 0]}>
        <mesh>
          <boxGeometry args={[0.42, 0.28, 0.22]} />
          <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.22, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.22, 16]} />
          <meshStandardMaterial color="#38bdf8" metalness={0.7} roughness={0.2} />
        </mesh>
        <Html position={[0, 0.28, 0]} center>
          <div className="rounded bg-slate-900/95 px-2 py-0.5 text-[10px] font-mono font-bold text-emerald-300 border border-emerald-400/60 whitespace-nowrap">
            Ø{measured} mm (PASS)
          </div>
        </Html>
      </group>
    </group>
  );
};

/* ─── 3. GD&T 3D SCENE ─────────────────────────────────────────────── */
const Gdt3D: React.FC<{ cycleKey: number }> = ({ cycleKey }) => {
  const partRef = useRef<THREE.Group>(null);
  const scanRef = useRef<THREE.Mesh>(null);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    startRef.current = null;
  }, [cycleKey]);

  useFrame(({ clock, camera }) => {
    if (startRef.current === null) startRef.current = clock.getElapsedTime();
    const t = (clock.getElapsedTime() - startRef.current) % CYCLE_DURATION;

    camera.position.set(Math.sin(t * 0.35) * 0.9, 1.55, 3.6);
    camera.lookAt(0, 0, 0);

    if (scanRef.current) {
      scanRef.current.position.x = Math.sin(t * 1.3) * 0.95;
    }
  });

  return (
    <group ref={partRef}>
      <mesh position={[0, -0.15, 0]}>
        <boxGeometry args={[2.1, 0.65, 1.2]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.82} roughness={0.22} />
      </mesh>
      {/* Translucent 3D Flatness Tolerance Zone */}
      <mesh position={[0, 0.24, 0]}>
        <boxGeometry args={[2.14, 0.14, 1.24]} />
        <meshStandardMaterial color="#06b6d4" transparent opacity={0.26} depthWrite={false} />
      </mesh>
      {/* Scanning Laser Plane */}
      <mesh ref={scanRef} position={[0, 0.24, 0]}>
        <boxGeometry args={[0.04, 0.28, 1.32]} />
        <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={1.5} />
      </mesh>
      <Html position={[0, 0.68, 0]} center>
        <div className="rounded bg-white/95 px-2.5 py-1 text-[10px] font-mono font-bold text-slate-900 border border-cyan-500 shadow whitespace-nowrap">
          ⏥ 0.04 | A — 3D TOLERANCE ZONE
        </div>
      </Html>
    </group>
  );
};

/* ─── 4. DATUM REFERENCE SYSTEM 3D SCENE ───────────────────────────── */
const DatumReference3D: React.FC<{ cycleKey: number }> = ({ cycleKey }) => {
  const blockRef = useRef<THREE.Mesh>(null);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    startRef.current = null;
  }, [cycleKey]);

  useFrame(({ clock, camera }) => {
    if (startRef.current === null) startRef.current = clock.getElapsedTime();
    const t = (clock.getElapsedTime() - startRef.current) % CYCLE_DURATION;

    camera.position.set(2.3 * Math.cos(t * 0.22), 1.7, 2.8 + Math.sin(t * 0.22) * 0.4);
    camera.lookAt(0, 0, 0);

    // Block settles onto Datum A
    if (blockRef.current) {
      const drop = t < 2.5 ? (1 - t / 2.5) * 0.55 : 0;
      blockRef.current.position.y = 0.05 + drop;
    }
  });

  return (
    <group>
      {/* Machined Metal Block */}
      <mesh ref={blockRef} position={[0, 0.05, 0]}>
        <boxGeometry args={[1.4, 0.8, 1.0]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.82} roughness={0.22} />
      </mesh>

      {/* Primary Datum A (Bottom Plane) */}
      <mesh position={[0, -0.38, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.4, 1.8]} />
        <meshStandardMaterial color="#0284c7" transparent opacity={0.22} side={THREE.DoubleSide} />
      </mesh>
      {/* Secondary Datum B (Back Plane) */}
      <mesh position={[0, 0.2, -0.54]}>
        <planeGeometry args={[2.2, 1.3]} />
        <meshStandardMaterial color="#06b6d4" transparent opacity={0.18} side={THREE.DoubleSide} />
      </mesh>
      {/* Tertiary Datum C (Left Plane) */}
      <mesh position={[-0.74, 0.2, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.6, 1.3]} />
        <meshStandardMaterial color="#0ea5e9" transparent opacity={0.18} side={THREE.DoubleSide} />
      </mesh>

      <Html position={[0.9, -0.4, 0.7]} center>
        <div className="rounded bg-cyan-600 px-1.5 py-0.5 text-[9px] font-mono font-bold text-white shadow">
          DATUM A · B · C (X,Y,Z)
        </div>
      </Html>
    </group>
  );
};

/* ─── 5. FEATURE CONTROL FRAMES 3D SCENE ───────────────────────────── */
const FeatureControlFrame3D: React.FC<{ cycleKey: number }> = ({ cycleKey }) => {
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    startRef.current = null;
  }, [cycleKey]);

  useFrame(({ clock, camera }) => {
    if (startRef.current === null) startRef.current = clock.getElapsedTime();
    const t = (clock.getElapsedTime() - startRef.current) % CYCLE_DURATION;

    camera.position.set(Math.sin(t * 0.25) * 0.7, 1.5, 3.6);
    camera.lookAt(0, 0, 0);
  });

  return (
    <group>
      <mesh position={[0, -0.15, 0]}>
        <boxGeometry args={[2.0, 0.55, 1.2]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.82} roughness={0.22} />
      </mesh>
      {/* Highlighted Controlled Bore */}
      <mesh position={[0, 0.14, 0]}>
        <cylinderGeometry args={[0.3, 0.3, 0.1, 32]} />
        <meshStandardMaterial color="#06b6d4" emissive="#0284c7" emissiveIntensity={0.8} />
      </mesh>
      <Line points={[[0, 0.2, 0], [0, 0.72, 0]]} color="#0891b2" lineWidth={2} />
      <Html position={[0, 0.84, 0]} center>
        <div className="flex items-center rounded border-2 border-slate-900 bg-white text-[10px] font-mono font-bold text-slate-900 shadow-md">
          <span className="px-2 py-0.5 border-r border-slate-900 text-cyan-700">⌖</span>
          <span className="px-2 py-0.5 border-r border-slate-900">Ø0.05 Ⓜ</span>
          <span className="px-2 py-0.5 border-r border-slate-900">A</span>
          <span className="px-2 py-0.5">B</span>
        </div>
      </Html>
    </group>
  );
};

/* ─── 6. MATERIAL CONDITION MODIFIERS 3D SCENE ─────────────────────── */
const MaterialCondition3D: React.FC<{ cycleKey: number }> = ({ cycleKey }) => {
  const pinRef = useRef<THREE.Mesh>(null);
  const [mode, setMode] = useState<'MMC Ⓜ' | 'LMC Ⓛ' | 'RFS'>('MMC Ⓜ');
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    startRef.current = null;
  }, [cycleKey]);

  useFrame(({ clock, camera }) => {
    if (startRef.current === null) startRef.current = clock.getElapsedTime();
    const t = (clock.getElapsedTime() - startRef.current) % CYCLE_DURATION;

    camera.position.set(Math.sin(t * 0.28) * 0.7, 1.45, 3.5);
    camera.lookAt(0, 0, 0);

    if (pinRef.current) {
      pinRef.current.position.y = 0.25 + Math.sin(t * 1.1) * 0.28;
    }
    const nextMode = t < 3.3 ? 'MMC Ⓜ' : t < 6.6 ? 'LMC Ⓛ' : 'RFS';
    if (nextMode !== mode) setMode(nextMode);
  });

  return (
    <group>
      {/* Plate with Precision Hole */}
      <mesh position={[0, -0.25, 0]}>
        <boxGeometry args={[2.0, 0.45, 1.2]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} />
      </mesh>
      {/* Mating Pin */}
      <mesh ref={pinRef} position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.26, 0.26, 0.9, 32]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.15} />
      </mesh>
      {/* Bonus Tolerance Zone */}
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.42, 0.42, 0.6, 32]} />
        <meshStandardMaterial color="#10b981" transparent opacity={0.22} depthWrite={false} />
      </mesh>
      <Html position={[0, 0.85, 0]} center>
        <div className="rounded bg-slate-900/95 px-2.5 py-0.5 text-[10px] font-mono font-bold text-cyan-300 border border-cyan-400/60 whitespace-nowrap">
          {mode} · BONUS TOLERANCE
        </div>
      </Html>
    </group>
  );
};

/* ─── MAIN 16:9 CINEMATIC STAGE WRAPPER ────────────────────────────── */
export const CinematicScopeStage: React.FC<{ topicId: ScopeTopicId }> = ({ topicId }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [cycleKey, setCycleKey] = useState(0);
  const webglAvailable = useWebGLAvailable();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative aspect-video w-full overflow-hidden rounded-xl border border-cyan-200/80 bg-gradient-to-br from-sky-50 via-white to-cyan-50/70"
    >
      {isVisible && webglAvailable ? (
        <Canvas shadows dpr={[1, 1.5]} camera={{ position: [0, 1.6, 3.6], fov: 42 }}>
          <color attach="background" args={['#f0f9ff']} />
          <ambientLight intensity={0.85} />
          <directionalLight position={[4, 6, 4]} intensity={1.3} castShadow />
          <directionalLight position={[-4, 3, -3]} intensity={0.5} color="#38bdf8" />
          {topicId === 'dimensioning' && <Dimensioning3D cycleKey={cycleKey} />}
          {topicId === 'tolerancing' && <Tolerancing3D cycleKey={cycleKey} />}
          {topicId === 'gdt' && <Gdt3D cycleKey={cycleKey} />}
          {topicId === 'datum' && <DatumReference3D cycleKey={cycleKey} />}
          {topicId === 'fcf' && <FeatureControlFrame3D cycleKey={cycleKey} />}
          {topicId === 'modifiers' && <MaterialCondition3D cycleKey={cycleKey} />}
        </Canvas>
      ) : (
        <div className="flex h-full w-full items-center justify-center text-xs font-mono text-cyan-800">
          3D CAD Simulation ({topicId.toUpperCase()})
        </div>
      )}

      {/* Replay Button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setCycleKey((k) => k + 1);
        }}
        className="absolute bottom-2 right-2 z-10 rounded-lg border border-cyan-300 bg-white/90 px-2.5 py-1 text-[10px] font-mono font-bold text-cyan-800 shadow-xs hover:bg-cyan-50 transition"
      >
        ↻ Replay
      </button>
    </div>
  );
};

export default CinematicScopeStage;
