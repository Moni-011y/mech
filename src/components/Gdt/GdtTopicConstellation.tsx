import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import BearingCircuitBackdrop from './BearingCircuitBackdrop';

export type TopicShape = 'document' | 'seal' | 'fcf' | 'datum' | 'mmc' | 'lmc';

export interface ConstellationTopic {
  id: string;
  number: number;
  label: string;
  shape: TopicShape;
}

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

// ── Slow isometric orbit + zoom-breathing camera — never a front-on view ──
const OrbitCamera: React.FC = () => {
  const { camera } = useThree();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const baseAzimuth = Math.PI * 0.28;
    const baseElevation = Math.PI * 0.3;
    const azimuth = baseAzimuth + t * 0.015 + Math.sin(t * 0.1) * 0.12;
    const elevation = baseElevation + Math.sin(t * 0.07) * 0.045;
    const radius = 8.4 + Math.sin(t * 0.09) * 0.55;
    camera.position.set(
      radius * Math.cos(elevation) * Math.cos(azimuth),
      radius * Math.sin(elevation),
      radius * Math.cos(elevation) * Math.sin(azimuth)
    );
    camera.lookAt(0, 0.15, 0);
  });
  return null;
};

// ── Unique mechanical geometry per topic — distinct visual identity ──
const ShapeGeometry: React.FC<{ shape: TopicShape; glow: number }> = ({ shape, glow }) => {
  const steelProps = { metalness: 0.9, roughness: 0.25, envMapIntensity: 1.1 } as const;
  const accentColor = '#38bdf8';

  switch (shape) {
    case 'document':
      return (
        <group>
          <mesh castShadow>
            <boxGeometry args={[0.95, 1.2, 0.07]} />
            <meshStandardMaterial color="#e2e8f0" {...steelProps} />
          </mesh>
          <mesh position={[0, 0.32, 0.045]}>
            <torusGeometry args={[0.17, 0.035, 12, 32]} />
            <meshStandardMaterial
              color={accentColor}
              emissive={accentColor}
              emissiveIntensity={0.6 + glow * 1.6}
              metalness={0.6}
              roughness={0.3}
            />
          </mesh>
          {[-0.28, -0.1, 0.08].map((y, i) => (
            <mesh key={i} position={[0, y - 0.15, 0.045]}>
              <boxGeometry args={[0.6, 0.035, 0.01]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.4} roughness={0.5} />
            </mesh>
          ))}
        </group>
      );

    case 'seal':
      return (
        <group>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.58, 0.58, 0.2, 6]} />
            <meshStandardMaterial color="#cbd5e1" {...steelProps} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.11, 0]}>
            <cylinderGeometry args={[0.4, 0.4, 0.02, 6]} />
            <meshStandardMaterial
              color={accentColor}
              emissive={accentColor}
              emissiveIntensity={0.5 + glow * 1.6}
              metalness={0.7}
              roughness={0.2}
            />
          </mesh>
        </group>
      );

    case 'fcf':
      return (
        <group>
          <mesh position={[0, 0, -0.05]} castShadow>
            <boxGeometry args={[1.25, 0.46, 0.06]} />
            <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.5} />
          </mesh>
          {[-0.4, 0, 0.4].map((x, i) => (
            <mesh key={i} position={[x, 0, 0.02]} castShadow>
              <boxGeometry args={[0.36, 0.38, 0.08]} />
              <meshStandardMaterial
                color={i === 1 ? accentColor : '#e2e8f0'}
                emissive={i === 1 ? accentColor : '#000000'}
                emissiveIntensity={i === 1 ? 0.5 + glow * 1.4 : 0}
                {...steelProps}
              />
            </mesh>
          ))}
        </group>
      );

    case 'datum':
      return (
        <group rotation={[0, Math.PI / 4, 0]}>
          <mesh position={[0, -0.35, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.1, 1.1]} />
            <meshStandardMaterial color="#0284c7" transparent opacity={0.28 + glow * 0.25} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0, -0.55]}>
            <planeGeometry args={[1.1, 0.7]} />
            <meshStandardMaterial color="#06b6d4" transparent opacity={0.22 + glow * 0.25} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[-0.55, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[1.1, 0.7]} />
            <meshStandardMaterial color="#0ea5e9" transparent opacity={0.22 + glow * 0.25} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[-0.42, -0.22, -0.42]}>
            <boxGeometry args={[0.32, 0.32, 0.32]} />
            <meshStandardMaterial color="#cbd5e1" {...steelProps} />
          </mesh>
        </group>
      );

    case 'mmc':
      return (
        <group>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.46, 0.12, 16, 40]} />
            <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.5} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.4, 0.4, 0.34, 32]} />
            <meshStandardMaterial
              color={accentColor}
              emissive={accentColor}
              emissiveIntensity={0.4 + glow * 1.4}
              metalness={0.85}
              roughness={0.2}
            />
          </mesh>
        </group>
      );

    case 'lmc':
      return (
        <group>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.46, 0.12, 16, 40]} />
            <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.5} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.22, 0.34, 32]} />
            <meshStandardMaterial
              color={accentColor}
              emissive={accentColor}
              emissiveIntensity={0.4 + glow * 1.4}
              metalness={0.85}
              roughness={0.2}
            />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.31, 0.012, 8, 40]} />
            <meshStandardMaterial color="#67e8f9" transparent opacity={0.5 + glow * 0.4} />
          </mesh>
        </group>
      );

    default:
      return null;
  }
};

interface TopicNodeProps {
  topic: ConstellationTopic;
  position: [number, number, number];
  isActive: boolean;
  isHovered: boolean;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  phase: number;
}

const TopicNode: React.FC<TopicNodeProps> = ({ topic, position, isActive, isHovered, onHover, onSelect, phase }) => {
  const groupRef = useRef<THREE.Group>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const focus = useRef({ scale: 1, glow: 0, lift: 0 });

  useEffect(() => {
    gsap.to(focus.current, {
      scale: isActive ? 1.28 : isHovered ? 1.12 : 1,
      glow: isActive ? 1 : isHovered ? 0.55 : 0,
      lift: isActive ? 0.42 : 0,
      duration: 0.55,
      ease: 'back.out(1.6)',
    });
  }, [isActive, isHovered]);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    if (groupRef.current) {
      const idle = isActive ? 0 : 1;
      const bob = Math.sin(t * 0.6 + phase) * 0.09 * idle;
      groupRef.current.position.y = position[1] + bob + focus.current.lift;
      groupRef.current.rotation.y += delta * (isActive ? 0.05 : 0.22) * idle + delta * (isActive ? 0.35 : 0);
      const s = groupRef.current.scale.x + (focus.current.scale - groupRef.current.scale.x) * Math.min(1, delta * 8);
      groupRef.current.scale.setScalar(s);
    }
    if (glowRef.current) {
      const mat = glowRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.08 + focus.current.glow * 0.5;
      glowRef.current.scale.setScalar(1 + focus.current.glow * 0.35);
    }
  });

  return (
    <group
      ref={groupRef}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(topic.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(topic.id);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        onHover(null);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* additive glow disc beneath the node */}
      <mesh ref={glowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.42, 0]}>
        <circleGeometry args={[0.85, 32]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.08} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>

      <ShapeGeometry shape={topic.shape} glow={isActive ? 1 : isHovered ? 0.5 : 0} />

      {/* generous invisible hit-area so the node is easy to click/tap regardless of silhouette */}
      <mesh visible={false}>
        <sphereGeometry args={[0.75, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <Html position={[0, -0.95, 0]} center distanceFactor={9} style={{ pointerEvents: 'none' }}>
        <div
          className="flex flex-col items-center gap-0.5 transition-opacity"
          style={{ opacity: 1 }}
        >
          <span
            className={`font-mono text-[9px] sm:text-[10px] font-bold tracking-wide px-2 py-0.5 rounded border text-center leading-tight ${
              isActive
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 shadow-[0_0_14px_rgba(34,211,238,0.5)]'
                : 'bg-slate-950/70 border-cyan-500/30 text-cyan-300/90'
            }`}
            style={{ maxWidth: 'min(46vw, 150px)', width: 'max-content' }}
          >
            {topic.number}. {topic.label}
          </span>
        </div>
      </Html>
    </group>
  );
};

interface SceneProps {
  topics: ConstellationTopic[];
  activeId: string | null;
  onSelect: (id: string) => void;
}

const ConstellationScene: React.FC<SceneProps> = ({ topics, activeId, onSelect }) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const radius = 2.7;

  const positions = useMemo(
    () =>
      topics.map((_, i) => {
        const a = (i / topics.length) * Math.PI * 2 - Math.PI / 2;
        return [Math.cos(a) * radius, 0, Math.sin(a) * radius] as [number, number, number];
      }),
    [topics]
  );

  return (
    <>
      <OrbitCamera />

      <ambientLight intensity={0.18} />
      <directionalLight position={[4, 6, 3]} intensity={1.0} color="#e0f2fe" />
      <pointLight position={[-3, 2, -3]} intensity={0.5} color="#2563eb" />
      <pointLight position={[0, 3, 2]} intensity={0.6} color="#38bdf8" />

      <Environment resolution={256} frames={1}>
        <Lightformer intensity={2} rotation-x={Math.PI / 2} position={[0, 5, 0]} scale={[8, 8, 1]} color="#60a5fa" />
        <Lightformer intensity={1.2} rotation-y={Math.PI / 2} position={[-5, 1, 0]} scale={[4, 4, 1]} color="#22d3ee" />
        <Lightformer intensity={1.2} rotation-y={-Math.PI / 2} position={[5, 1, 0]} scale={[4, 4, 1]} color="#38bdf8" />
      </Environment>

      {/* central hub */}
      <group>
        <mesh>
          <octahedronGeometry args={[0.34, 0]} />
          <meshStandardMaterial color="#0ea5e9" emissive="#0ea5e9" emissiveIntensity={0.9} metalness={0.7} roughness={0.25} />
        </mesh>
        <pointLight color="#22d3ee" intensity={1.1} distance={3} />
      </group>

      {/* connector lines from hub to each node, brighter for the active one */}
      {positions.map((p, i) => (
        <Line
          key={topics[i].id}
          points={[
            [0, 0, 0],
            p,
          ]}
          color={activeId === topics[i].id ? '#67e8f9' : '#0891b2'}
          lineWidth={activeId === topics[i].id ? 2 : 1}
          transparent
          opacity={activeId === topics[i].id ? 0.85 : hoveredId === topics[i].id ? 0.6 : 0.3}
        />
      ))}

      {topics.map((topic, i) => (
        <TopicNode
          key={topic.id}
          topic={topic}
          position={positions[i]}
          isActive={activeId === topic.id}
          isHovered={hoveredId === topic.id}
          onHover={setHoveredId}
          onSelect={onSelect}
          phase={i * 1.1}
        />
      ))}
    </>
  );
};

interface GdtTopicConstellationProps {
  topics: ConstellationTopic[];
  activeId: string | null;
  onSelect: (id: string) => void;
}

export const GdtTopicConstellation: React.FC<GdtTopicConstellationProps> = ({ topics, activeId, onSelect }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const webglAvailable = useWebGLAvailable();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setIsVisible(entry.isIntersecting), { threshold: 0.1 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full overflow-hidden rounded-2xl border border-cyan-500/20 shadow-[0_18px_60px_-15px_rgba(8,47,73,0.55)]"
      style={{ height: 'clamp(380px, 52vw, 620px)' }}
    >
      <BearingCircuitBackdrop density={10} />

      {isVisible && webglAvailable ? (
        <Canvas
          dpr={[1, 1.5]}
          gl={{ alpha: true, antialias: true }}
          camera={{ position: [6.6, 4.8, 5.7], fov: 34 }}
          style={{ background: 'transparent', position: 'relative' }}
        >
          <ConstellationScene topics={topics} activeId={activeId} onSelect={onSelect} />
        </Canvas>
      ) : (
        <div className="absolute inset-0 flex flex-wrap items-center justify-center gap-3 p-6">
          {topics.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelect(t.id)}
              className={`px-3 py-2 rounded-lg text-xs font-mono font-bold border ${
                activeId === t.id
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                  : 'bg-slate-900/60 border-cyan-500/30 text-cyan-300'
              }`}
            >
              {t.number}. {t.label}
            </button>
          ))}
        </div>
      )}

      <div className="absolute top-4 left-4 font-mono text-[10px] text-cyan-300/80 tracking-widest pointer-events-none">
        GD&amp;T TOPIC MAP // CLICK TO INSPECT
      </div>
    </div>
  );
};

export default GdtTopicConstellation;
