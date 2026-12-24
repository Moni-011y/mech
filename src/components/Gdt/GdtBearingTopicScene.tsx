import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, Html, Line } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import gsap from 'gsap';
import BearingCircuitBackdrop from './BearingCircuitBackdrop';
import { useGdtSceneTimeline, type GdtSceneState } from './useGdtSceneTimeline';

export interface GdtTopic {
  id: string;
  number: number;
  label: string;
}

const BALL_COUNT = 10;
const BALL_ORBIT_RADIUS = 0.78;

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

// ── Camera: top-down (bird's-eye), eases toward the timeline's target each frame ──
const DESIGN_ASPECT = 1.7;
const DESIGN_VERTICAL_FOV_DEG = 42;

const CameraRig: React.FC<{ timeline: React.MutableRefObject<GdtSceneState> }> = ({ timeline }) => {
  const { camera, size } = useThree();

  // Keep the HORIZONTAL field of view constant across aspect ratios so the
  // six platforms (laid out radially, not vertically) never fall outside the
  // frustum on narrow/portrait viewports — only the vertical fov grows.
  useEffect(() => {
    const persp = camera as THREE.PerspectiveCamera;
    if (!persp.isPerspectiveCamera) return;
    const aspect = size.width / size.height;
    const designVfovRad = (DESIGN_VERTICAL_FOV_DEG * Math.PI) / 180;
    const designHfovRad = 2 * Math.atan(Math.tan(designVfovRad / 2) * DESIGN_ASPECT);
    const newVfovRad = 2 * Math.atan(Math.tan(designHfovRad / 2) / aspect);
    persp.fov = THREE.MathUtils.radToDeg(Math.min(newVfovRad, (75 * Math.PI) / 180));
    persp.updateProjectionMatrix();
  }, [camera, size.width, size.height]);

  useFrame(({ clock }, delta) => {
    const t = timeline.current;
    const lerp = 1 - Math.pow(0.0015, delta);
    const breathe = Math.sin(clock.elapsedTime * 0.1) * 0.15;
    camera.position.z += (t.camZ + breathe - camera.position.z) * lerp;
    camera.position.y += (t.camY - camera.position.y) * lerp;
    camera.position.x += (Math.sin(clock.elapsedTime * 0.07) * 0.35 - camera.position.x) * lerp * 0.5;
    camera.lookAt(0, 0, 0);
  });
  return null;
};

// ── Central bearing hub: assembles, rotates, settles into a partial exploded state ──
const BearingHub: React.FC<{ timeline: React.MutableRefObject<GdtSceneState> }> = ({ timeline }) => {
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
    if (rootRef.current) {
      rootRef.current.rotation.y += delta * 0.32;
      const s = (0.72 + t.introScale * 0.28) * (1 - t.focus * 0.22);
      rootRef.current.scale.setScalar(s);
      rootRef.current.position.y = t.focus * 0.35;
    }
    if (outerRef.current) outerRef.current.position.y = t.explode * 0.85;
    if (innerRef.current) innerRef.current.position.y = -t.explode * 0.85;
    if (cageRef.current) cageRef.current.position.y = t.explode * 0.25;

    ballRefs.current.forEach((g, i) => {
      if (!g) return;
      const a = ballAngles[i];
      const r = BALL_ORBIT_RADIUS + t.explode * 0.42;
      g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    });

    if (glowRef.current) glowRef.current.intensity = 0.5 + t.glow * 3.4;
  });

  return (
    <group ref={rootRef}>
      <pointLight ref={glowRef} position={[0, 0, 0]} color="#22d3ee" intensity={0.5} distance={4} />

      <group ref={outerRef}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[1.0, 0.2, 24, 72]} />
          <meshStandardMaterial color="#cbd5e1" metalness={1} roughness={0.22} envMapIntensity={1.3} />
        </mesh>
      </group>

      <group ref={innerRef}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.52, 0.15, 20, 64]} />
          <meshStandardMaterial color="#e2e8f0" metalness={1} roughness={0.2} envMapIntensity={1.3} />
        </mesh>
      </group>

      <group ref={cageRef}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[BALL_ORBIT_RADIUS, 0.04, 12, 64]} />
          <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.55} envMapIntensity={0.8} />
        </mesh>
      </group>

      {ballAngles.map((a, i) => (
        <group
          key={i}
          ref={(el) => {
            if (el) ballRefs.current[i] = el;
          }}
          position={[Math.cos(a) * BALL_ORBIT_RADIUS, 0, Math.sin(a) * BALL_ORBIT_RADIUS]}
        >
          <mesh castShadow>
            <sphereGeometry args={[0.145, 32, 32]} />
            <meshStandardMaterial color="#f8fafc" metalness={1} roughness={0.06} envMapIntensity={1.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

interface PlatformProps {
  topic: GdtTopic;
  basePosition: [number, number, number];
  isActive: boolean;
  isHovered: boolean;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  timeline: React.MutableRefObject<GdtSceneState>;
  index: number;
}

// ── Metallic bearing-ball marker, topped with the topic label ──
const TopicPlatform: React.FC<PlatformProps> = ({
  topic,
  basePosition,
  isActive,
  isHovered,
  onHover,
  onSelect,
  timeline,
  index,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const edgeRef = useRef<THREE.Mesh>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const focus = useRef({ forward: 0, glow: 0, bobPhase: index * 1.3 });

  useEffect(() => {
    gsap.to(focus.current, {
      forward: isActive ? 1 : 0,
      glow: isActive ? 1 : isHovered ? 0.5 : 0,
      duration: 0.55,
      ease: 'back.out(1.5)',
    });
  }, [isActive, isHovered]);

  useFrame(({ clock }) => {
    const t = timeline.current;
    if (!groupRef.current) return;
    const reveal = t.platformsReveal;
    const dir = new THREE.Vector3(basePosition[0], 0, basePosition[2]).normalize();
    const bob = Math.sin(clock.elapsedTime * 0.5 + focus.current.bobPhase) * 0.05 * reveal;
    const forwardOffset = focus.current.forward * 0.55;

    groupRef.current.position.set(
      basePosition[0] * reveal + dir.x * forwardOffset,
      basePosition[1] * reveal + bob + forwardOffset * 0.3,
      basePosition[2] * reveal + dir.z * forwardOffset
    );
    groupRef.current.scale.setScalar(0.35 + reveal * 0.65 + focus.current.forward * 0.12);
    const targetOpacity = reveal;
    groupRef.current.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if ((mesh as any).isMesh) {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && 'opacity' in mat) {
          mat.transparent = true;
          mat.opacity = targetOpacity;
        }
      }
    });

    if (edgeRef.current) {
      const mat = edgeRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = (0.3 + focus.current.glow * 0.7) * reveal;
    }
    if (labelRef.current) labelRef.current.style.opacity = String(reveal);
  });

  return (
    <group
      ref={groupRef}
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
      {/* generous invisible hit-area (unrotated, so it stays easy to hit from any azimuth) */}
      <mesh visible={false}>
        <boxGeometry args={[1.6, 1.0, 1.6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* metallic bearing ball — matches the balls that came out of the hub */}
      <mesh castShadow receiveShadow>
        <sphereGeometry args={[0.42, 32, 32]} />
        <meshStandardMaterial
          color={isActive ? '#bae6fd' : '#e2e8f0'}
          metalness={1}
          roughness={isActive ? 0.08 : 0.15}
          envMapIntensity={1.4}
        />
      </mesh>
      {/* glowing halo ring on the ground beneath the ball */}
      <mesh ref={edgeRef} position={[0, -0.4, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.46, 0.56, 32]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.3} />
      </mesh>

      {/* label — kept world-upright (not fanned) so every topic stays equally readable */}
      <Html
        transform
        occlude={false}
        position={[0, 0.62, 0]}
        rotation={[-Math.PI / 2.05, 0, 0]}
        distanceFactor={3.2}
        style={{ pointerEvents: 'none' }}
      >
        <div ref={labelRef} className="flex flex-col items-center justify-center text-center" style={{ width: 180, opacity: 0 }}>
          <span
            className={`font-mono text-[17px] font-extrabold leading-tight ${
              isActive ? 'text-amber-300' : 'text-white'
            }`}
            style={{
              textShadow: isActive
                ? '0 0 12px rgba(252,211,77,0.9), 0 1px 3px rgba(0,0,0,0.9)'
                : '0 0 8px rgba(34,211,238,0.6), 0 1px 3px rgba(0,0,0,0.9)',
            }}
          >
            {topic.number}. {topic.label}
          </span>
        </div>
      </Html>
    </group>
  );
};

interface SceneProps {
  topics: GdtTopic[];
  activeId: string | null;
  onSelect: (id: string) => void;
  timeline: React.MutableRefObject<GdtSceneState>;
}

const ConstellationScene: React.FC<SceneProps> = ({ topics, activeId, onSelect, timeline }) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const radius = 2.5;

  // Flat-top hexagon vertex layout — pairs at top, sides and bottom, matching reference composition.
  const angles = [-120, -60, 0, 60, 120, 180].map((d) => (d * Math.PI) / 180);
  const positions = useMemo(
    () =>
      angles.map((a) => [Math.cos(a) * radius, 0, Math.sin(a) * radius] as [number, number, number]),
    []
  );

  return (
    <>
      <CameraRig timeline={timeline} />

      <ambientLight intensity={0.16} />
      <directionalLight position={[4, 6, 3]} intensity={1.0} color="#e0f2fe" />
      <pointLight position={[-3, 2, -3]} intensity={0.5} color="#2563eb" />
      <pointLight position={[0, 3, 2]} intensity={0.6} color="#38bdf8" />

      <Environment resolution={256} frames={1}>
        <Lightformer intensity={2} rotation-x={Math.PI / 2} position={[0, 5, 0]} scale={[8, 8, 1]} color="#60a5fa" />
        <Lightformer intensity={1.2} rotation-y={Math.PI / 2} position={[-5, 1, 0]} scale={[4, 4, 1]} color="#22d3ee" />
        <Lightformer intensity={1.2} rotation-y={-Math.PI / 2} position={[5, 1, 0]} scale={[4, 4, 1]} color="#38bdf8" />
      </Environment>

      <BearingHub timeline={timeline} />

      {/* connector lines from hub to each platform, revealed with the platforms */}
      {positions.map((p, i) => (
        <ConnectorLine key={topics[i].id} to={p} timeline={timeline} active={activeId === topics[i].id} />
      ))}

      {topics.map((topic, i) => (
        <TopicPlatform
          key={topic.id}
          topic={topic}
          basePosition={positions[i]}
          isActive={activeId === topic.id}
          isHovered={hoveredId === topic.id}
          onHover={setHoveredId}
          onSelect={onSelect}
          timeline={timeline}
          index={i}
        />
      ))}

      <EffectComposer multisampling={0}>
        <Bloom luminanceThreshold={0.25} luminanceSmoothing={0.85} intensity={0.55} mipmapBlur />
        <Vignette eskil={false} offset={0.25} darkness={0.85} />
      </EffectComposer>
    </>
  );
};

const ConnectorLine: React.FC<{
  to: [number, number, number];
  timeline: React.MutableRefObject<GdtSceneState>;
  active: boolean;
}> = ({ to, timeline, active }) => {
  const lineRef = useRef<any>(null);
  useFrame(() => {
    const op = timeline.current.platformsReveal * (active ? 0.9 : 0.4);
    if (lineRef.current?.material) lineRef.current.material.opacity = op;
  });
  return (
    <Line
      ref={lineRef}
      points={[
        [0, 0, 0],
        to,
      ]}
      color={active ? '#67e8f9' : '#0891b2'}
      lineWidth={active ? 2 : 1}
      transparent
      opacity={0}
    />
  );
};

interface GdtBearingTopicSceneProps {
  topics: GdtTopic[];
  activeId: string | null;
  onSelect: (id: string) => void;
}

/*
 * Intro music: one complete playback per full page load.
 * This state lives at module level, so it survives re-renders, React Strict Mode's double mount,
 * switching tabs or topics, and in-app navigation away and back. Only a full page refresh (which
 * re-evaluates this module) resets it and lets the music play once more.
 */
const introAudio = { finished: false, position: 0 };

export const GdtBearingTopicScene: React.FC<GdtBearingTopicSceneProps> = ({ topics, activeId, onSelect }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [audioMuted, setAudioMuted] = useState(false);
  const [audioFinished, setAudioFinished] = useState(introAudio.finished);
  const webglAvailable = useWebGLAvailable();
  const { state: timeline, setFocus } = useGdtSceneTimeline(isVisible && webglAvailable);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setIsVisible(entry.isIntersecting), { threshold: 0.1 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Play the intro music automatically when the guide opens. Muting pauses it; if it is
  // interrupted (muted, or the guide is left before it ends) it later continues from the same
  // point instead of restarting. Once it has ended it never plays again until a page refresh.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.7;
    if (!audioMuted && !audioFinished) {
      if (introAudio.position > 0 && audio.currentTime < introAudio.position) {
        audio.currentTime = introAudio.position;
      }
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [audioMuted, audioFinished]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const finish = () => {
      introAudio.finished = true;
      introAudio.position = 0;
      setAudioFinished(true);
    };
    audio.addEventListener('ended', finish);
    return () => {
      audio.removeEventListener('ended', finish);
      if (!introAudio.finished) introAudio.position = audio.currentTime;
      audio.pause(); // the single <audio> element goes with this component: no stray instances
    };
  }, []);

  // After a refresh browsers refuse to start sound until the visitor interacts with the page
  // (a click, tap or key press; scrolling does not count). If the music was held back, start
  // it on that first interaction.
  useEffect(() => {
    if (audioMuted || audioFinished) return;
    const tryStart = () => {
      const audio = audioRef.current;
      if (audio && audio.paused && !audio.ended && !introAudio.finished) audio.play().catch(() => {});
    };
    const events: (keyof DocumentEventMap)[] = ['pointerdown', 'keydown', 'touchstart', 'click'];
    events.forEach((evt) => document.addEventListener(evt, tryStart, { passive: true }));
    return () => {
      events.forEach((evt) => document.removeEventListener(evt, tryStart));
    };
  }, [audioMuted, audioFinished]);

  useEffect(() => {
    setFocus(!!activeId);
  }, [activeId, setFocus]);

  useEffect(() => {
    if (!isVisible || !webglAvailable) return;
    let raf: number;
    const tick = () => {
      if (canvasWrapRef.current) canvasWrapRef.current.style.opacity = String(timeline.current.introOpacity);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isVisible, webglAvailable, timeline]);

  return (
    <div
      ref={containerRef}
      className="relative w-full overflow-hidden rounded-2xl border border-cyan-500/20 shadow-[0_18px_60px_-15px_rgba(8,47,73,0.55)]"
      style={{ height: 'clamp(420px, 58vw, 680px)' }}
    >
      <BearingCircuitBackdrop density={12} />

      {isVisible && webglAvailable ? (
        <div ref={canvasWrapRef} className="absolute inset-0" style={{ opacity: 0 }}>
          <Canvas
            dpr={[1, 1.5]}
            gl={{ alpha: true, antialias: true }}
            camera={{ position: [1.2, 13.5, 3.4], fov: 42 }}
            style={{ background: 'transparent' }}
          >
            <ConstellationScene topics={topics} activeId={activeId} onSelect={onSelect} timeline={timeline} />
          </Canvas>
        </div>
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
        GD&amp;T LEARNING SYSTEM // SELECT A TOPIC
      </div>

      <audio ref={audioRef} src="/audio/gdt-bearing-ambience.mp3" preload="auto" />
      {!audioFinished && (
        <button
          type="button"
          onClick={() => setAudioMuted((m) => !m)}
          aria-label={audioMuted ? 'Unmute ambient sound' : 'Mute ambient sound'}
          className="absolute top-4 right-4 flex h-7 w-7 items-center justify-center rounded-full border border-cyan-500/30 bg-slate-900/60 text-cyan-300/80 hover:text-cyan-200 hover:border-cyan-400/60 transition"
        >
          {audioMuted ? '🔇' : '🔊'}
        </button>
      )}
    </div>
  );
};

export default GdtBearingTopicScene;
