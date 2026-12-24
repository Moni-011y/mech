import { useRef, useState, useEffect, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import * as THREE from 'three';

// ─── Types ──────────────────────────────────────────────────────────────────

type PanelId = 'cad' | 'assembly' | 'parts' | 'material' | 'specs';
type AnimationPhase =
  | 'idle'
  | 'reveal'
  | 'exploded'
  | 'definition'
  | 'assembling'
  | 'inspection'
  | 'done';

// ─── Part highlight mapping ─────────────────────────────────────────────────

const PANEL_PART_MAP: Record<PanelId, string[]> = {
  cad: ['housing', 'shaft', 'plate', 'bracket'],
  assembly: ['housing', 'shaft'],
  parts: ['bolt1', 'bolt2', 'bolt3', 'bolt4'],
  material: ['shaft', 'housing'],
  specs: ['plate', 'bracket'],
};

// ─── Scene Part Component ────────────────────────────────────────────────────

interface AssemblyPartProps {
  name?: string;
  position?: [number, number, number];
  explodedOffset: THREE.Vector3;
  explodeProgress: number;
  highlighted: boolean;
  color: string;
  roughness?: number;
  metalness?: number;
  children: React.ReactNode;
  onClick?: () => void;
}

function AssemblyPart({
  position = [0, 0, 0],
  explodedOffset,
  explodeProgress,
  highlighted,
  color,
  roughness = 0.25,
  metalness = 0.9,
  children,
  onClick,
}: AssemblyPartProps) {
  const groupRef = useRef<THREE.Group>(null!);
  const [hovered, setHovered] = useState(false);

  useFrame(() => {
    if (!groupRef.current) return;
    const target = new THREE.Vector3(...position).add(explodedOffset.clone().multiplyScalar(explodeProgress));
    groupRef.current.position.lerp(target, 0.08);
  });

  const emissiveIntensity = highlighted ? 0.4 : hovered ? 0.2 : 0;
  const emissiveColor = highlighted || hovered ? color : '#000000';

  return (
    <group ref={groupRef} position={position}>
      <mesh
        castShadow
        receiveShadow
        onClick={(e) => { e.stopPropagation(); onClick?.(); }}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        {children}
        <meshStandardMaterial
          color={color}
          roughness={roughness}
          metalness={metalness}
          emissive={emissiveColor}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>
    </group>
  );
}

// ─── Bolt Component ──────────────────────────────────────────────────────────

function Bolt({
  position,
  explodedOffset,
  explodeProgress,
  highlighted,
  onClick,
}: {
  position: [number, number, number];
  explodedOffset: THREE.Vector3;
  explodeProgress: number;
  highlighted: boolean;
  onClick: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null!);
  const [hovered, setHovered] = useState(false);
  const highlight = highlighted || hovered;

  useFrame(() => {
    if (!groupRef.current) return;
    const base = new THREE.Vector3(...position);
    const target = base.add(explodedOffset.clone().multiplyScalar(explodeProgress));
    groupRef.current.position.lerp(target, 0.08);
  });

  return (
    <group ref={groupRef} position={position}>
      <mesh
        castShadow
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <cylinderGeometry args={[0.055, 0.055, 0.7, 12]} />
        <meshStandardMaterial
          color="#1f2937"
          roughness={0.35}
          metalness={0.6}
          emissive={highlight ? '#a78bfa' : '#000000'}
          emissiveIntensity={highlight ? 0.9 : 0}
        />
      </mesh>
      <mesh
        position={[0, 0.38, 0]}
        castShadow
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <cylinderGeometry args={[0.1, 0.1, 0.12, 6]} />
        <meshStandardMaterial
          color="#111827"
          roughness={0.35}
          metalness={0.6}
          emissive={highlight ? '#a78bfa' : '#000000'}
          emissiveIntensity={highlight ? 0.9 : 0}
        />
      </mesh>
    </group>
  );
}

// ─── Camera Animator ─────────────────────────────────────────────────────────

const CAM_ASSEMBLED = new THREE.Vector3(2.6, 3.4, 6.4);
const CAM_EXPLODED = new THREE.Vector3(0.9, 3.5, 8.3);
const CAM_INSPECT = new THREE.Vector3(2.4, 2.9, 5.2);

function CameraAnimator({ phase, resetKey, explodeProgress }: { phase: AnimationPhase; resetKey: number; explodeProgress: number }) {
  const { camera } = useThree();
  const controls = useThree((st) => st.controls) as unknown as { target: THREE.Vector3; update: () => void } | null;
  const targetPos = useRef(CAM_ASSEMBLED.clone());
  const active = useRef(true);

  // framing follows how far the assembly is opened up (pulls back for the exploded view so every part stays in frame);
  // once it arrives, control goes back to the user's drag/zoom
  useEffect(() => {
    if (phase === 'inspection') targetPos.current.copy(CAM_INSPECT);
    else targetPos.current.copy(CAM_ASSEMBLED).lerp(CAM_EXPLODED, explodeProgress);
    active.current = true;
  }, [phase, resetKey, explodeProgress]);

  useFrame(() => {
    if (!active.current) return;
    camera.position.lerp(targetPos.current, 0.08);
    if (controls) { controls.target.lerp(new THREE.Vector3(0, 0, 0), 0.1); controls.update(); }
    else camera.lookAt(0, 0, 0);
    if (camera.position.distanceTo(targetPos.current) < 0.02) active.current = false;
  });

  return null;
}

// ─── Full Assembly Scene ──────────────────────────────────────────────────────

function AssemblyScene({
  explodeProgress,
  highlightedPanel,
  onPartClick,
  inspectionPhase,
}: {
  explodeProgress: number;
  highlightedPanel: PanelId | null;
  onPartClick: (panel: PanelId) => void;
  inspectionPhase: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null!);
  const liftRef = useRef<THREE.Group>(null!);

  useFrame(({ clock }) => {
    // keep the whole stack centred in frame: the exploded view is taller than the assembled one
    if (liftRef.current) {
      liftRef.current.position.y += (-(0.15 + 0.85 * explodeProgress) - liftRef.current.position.y) * 0.08;
    }
    if (!groupRef.current || !inspectionPhase) return;
    groupRef.current.rotation.y = clock.getElapsedTime() * 0.3;
  });

  const isHighlighted = (partName: string) => {
    if (!highlightedPanel) return false;
    return PANEL_PART_MAP[highlightedPanel]?.includes(partName) ?? false;
  };

  const panelForPart = (parts: string[]): PanelId => {
    for (const [panelId, partNames] of Object.entries(PANEL_PART_MAP)) {
      if (parts.some((p) => partNames.includes(p))) return panelId as PanelId;
    }
    return 'cad';
  };

  return (
    <group ref={groupRef}>
      <hemisphereLight args={['#ffffff', '#cfdced', 0.7]} />
      <directionalLight position={[5, 8, 5]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-5, 4, -3]} intensity={0.5} />

      <group ref={liftRef} position={[0, -0.15, 0]}>
      {/* Ground — sits below the anchor bolts, so nothing passes through it */}
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.25, 0]}>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial color="#eef3f9" roughness={1} metalness={0} />
      </mesh>
      <gridHelper args={[10, 20, '#a9bdd6', '#d3deeb']} position={[0, -1.24, 0]} />

      {/* Mounting Plate — the base; it stays put and everything lifts off it */}
      <AssemblyPart
        name="plate"
        position={[0, -0.56, 0]}
        explodedOffset={new THREE.Vector3(0, 0, 0)}
        explodeProgress={explodeProgress}
        highlighted={isHighlighted('plate')}
        color="#334155"
        roughness={0.55}
        metalness={0.35}
        onClick={() => onPartClick(panelForPart(['plate']))}
      >
        <boxGeometry args={[2.4, 0.12, 2.4]} />
      </AssemblyPart>

      {/* Central Housing — sits on the plate */}
      <AssemblyPart
        name="housing"
        position={[0, 0, 0]}
        explodedOffset={new THREE.Vector3(0, 1.0, 0)}
        explodeProgress={explodeProgress}
        highlighted={isHighlighted('housing')}
        color="#2563eb"
        roughness={0.45}
        metalness={0.25}
        onClick={() => onPartClick(panelForPart(['housing']))}
      >
        <boxGeometry args={[1.6, 1.0, 1.6]} />
      </AssemblyPart>

      {/* Shaft — runs down through the housing bore and stands proud of the top */}
      <AssemblyPart
        name="shaft"
        position={[0, 0.55, 0]}
        explodedOffset={new THREE.Vector3(0, 2.3, 0)}
        explodeProgress={explodeProgress}
        highlighted={isHighlighted('shaft')}
        color="#d4dae2"
        roughness={0.18}
        metalness={0.85}
        onClick={() => onPartClick(panelForPart(['shaft']))}
      >
        <cylinderGeometry args={[0.18, 0.18, 2.2, 32]} />
      </AssemblyPart>

      {/* Bracket — bolted to the side face of the housing */}
      <AssemblyPart
        name="bracket"
        position={[0.975, 0, 0]}
        explodedOffset={new THREE.Vector3(1.6, 1.0, 0)}
        explodeProgress={explodeProgress}
        highlighted={isHighlighted('bracket')}
        color="#f59e0b"
        roughness={0.45}
        metalness={0.2}
        onClick={() => onPartClick(panelForPart(['bracket']))}
      >
        <boxGeometry args={[0.35, 0.8, 1.2]} />
      </AssemblyPart>

      {/* 4 Bolts — heads seated on the plate corners; exploded, they lift clear above it */}
      {[
        { key: 'bolt1', pos: [0.98, -0.82, 0.98] as [number, number, number],   off: new THREE.Vector3(0.55, 1.05, 0.55) },
        { key: 'bolt2', pos: [-0.98, -0.82, 0.98] as [number, number, number],  off: new THREE.Vector3(-0.55, 1.05, 0.55) },
        { key: 'bolt3', pos: [0.98, -0.82, -0.98] as [number, number, number],  off: new THREE.Vector3(0.55, 1.05, -0.55) },
        { key: 'bolt4', pos: [-0.98, -0.82, -0.98] as [number, number, number], off: new THREE.Vector3(-0.55, 1.05, -0.55) },
      ].map((b) => (
        <Bolt
          key={b.key}
          position={b.pos}
          explodedOffset={b.off}
          explodeProgress={explodeProgress}
          highlighted={isHighlighted(b.key)}
          onClick={() => onPartClick('parts')}
        />
      ))}
      </group>
    </group>
  );
}

// ─── Main Exported Component ─────────────────────────────────────────────────

export interface EngineeringAssembly3DProps {
  selectedPanel: PanelId | null;
  onPanelSelect: (id: PanelId | null) => void;
}

export default function EngineeringAssembly3D({
  selectedPanel,
  onPanelSelect,
}: EngineeringAssembly3DProps) {
  const [phase, setPhase] = useState<AnimationPhase>('idle');
  const [explodeProgress, setExplodeProgress] = useState(0);
  const [status, setStatus] = useState('Initializing 3D scene…');
  const [webGLError, setWebGLError] = useState(false);
  const [camKey, setCamKey] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
  };

  const animateExplode = useCallback((from: number, to: number, onDone?: () => void) => {
    let p = from;
    const dir = to > from ? 1 : -1;
    const step = () => {
      p += dir * 0.018;
      const clamped = dir > 0 ? Math.min(p, to) : Math.max(p, to);
      setExplodeProgress(clamped);
      if (clamped !== to) {
        timerRef.current = setTimeout(step, 16);
      } else {
        onDone?.();
      }
    };
    step();
  }, []);

  const runAnimation = useCallback(() => {
    clearTimer();
    setExplodeProgress(0);
    setPhase('reveal');
    setStatus('INITIALIZING — Revealing assembly…');

    timerRef.current = setTimeout(() => {
      setPhase('exploded');
      setStatus('EXPLODED VIEW — Separating components…');
      animateExplode(0, 1, () => {
        timerRef.current = setTimeout(() => {
          setPhase('definition');
          setStatus('DEFINITION REVEAL — Engineering panels active');
          timerRef.current = setTimeout(() => {
            setPhase('assembling');
            setStatus('ASSEMBLY ANIMATION — Returning components…');
            animateExplode(1, 0, () => {
              timerRef.current = setTimeout(() => {
                setPhase('inspection');
                setStatus('FINAL INSPECTION — Rotate to explore');
                timerRef.current = setTimeout(() => {
                  setPhase('done');
                  setStatus('INTERACTIVE MODE — Drag · Scroll · Click');
                }, 3000);
              }, 400);
            });
          }, 4000);
        }, 3000);
      });
    }, 2000);
  }, [animateExplode]);

  useEffect(() => {
    const t = setTimeout(runAnimation, 500);
    return () => { clearTimeout(t); clearTimer(); };
  }, [runAnimation]);

  const handleExploded = () => {
    clearTimer(); setPhase('done'); setStatus('EXPLODED VIEW');
    animateExplode(explodeProgress, 1);
  };
  const handleAssembled = () => {
    clearTimer(); setPhase('done'); setStatus('ASSEMBLED VIEW');
    animateExplode(explodeProgress, 0);
  };
  const handleReplay = () => runAnimation();
  const handleResetCamera = () => {
    setPhase('done'); setCamKey((k) => k + 1); setStatus('CAMERA RESET');
    setTimeout(() => setStatus('INTERACTIVE MODE — Drag · Scroll · Click'), 1500);
  };

  const handlePartClick = (panelId: PanelId) => {
    onPanelSelect(panelId === selectedPanel ? null : panelId);
  };

  return (
    <div className="w-full flex flex-col gap-4">
      {/* Canvas */}
      <div
        className="relative w-full rounded-xl overflow-hidden border border-slate-200"
        style={{ height: '380px', background: 'linear-gradient(180deg,#ffffff 0%,#f1f6fc 60%,#e6eef8 100%)' }}
      >
        {webGLError ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-8 space-y-3">
            <div className="text-4xl">⚠️</div>
            <p className="text-sm font-mono text-amber-600">WebGL unavailable</p>
            <p className="text-xs text-slate-500">Enable hardware acceleration to view 3D animation.</p>
          </div>
        ) : (
          <>
            <Canvas
              shadows
              camera={{ position: [2.6, 3.4, 6.4], fov: 45 }}
              gl={{ antialias: true, alpha: true }}
              onCreated={({ gl }) => { gl.setClearColor('#000000', 0); }}
              onError={() => setWebGLError(true)}
            >
              <CameraAnimator phase={phase} resetKey={camKey} explodeProgress={explodeProgress} />
              <AssemblyScene
                explodeProgress={explodeProgress}
                highlightedPanel={selectedPanel}
                onPartClick={handlePartClick}
                inspectionPhase={phase === 'inspection'}
              />
              <OrbitControls makeDefault enablePan={false} minDistance={2.5} maxDistance={12} target={[0, 0, 0]} />
              <Environment preset="city" />
            </Canvas>

            {/* Status bar */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-white/90 border border-blue-200 text-[10px] font-mono text-blue-700 whitespace-nowrap shadow-sm backdrop-blur-sm pointer-events-none">
              {status}
            </div>

            {/* Phase badge */}
            {phase !== 'idle' && phase !== 'done' && (
              <div className="absolute top-3 right-3 flex items-center gap-1.5 px-2 py-1 rounded-md bg-white/90 border border-blue-200 shadow-sm backdrop-blur-sm pointer-events-none">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />
                <span className="text-[9px] font-mono text-blue-700 uppercase tracking-wider">
                  {phase}
                </span>
              </div>
            )}
          </>
        )}
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-2 justify-center">
        {[
          { label: 'EXPLODED VIEW', action: handleExploded, icon: '↗' },
          { label: 'ASSEMBLED VIEW', action: handleAssembled, icon: '⬜' },
          { label: 'REPLAY ANIMATION', action: handleReplay, icon: '▶' },
          { label: 'RESET CAMERA', action: handleResetCamera, icon: '⟳' },
        ].map((btn) => (
          <button
            key={btn.label}
            onClick={btn.action}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50 text-slate-600 hover:text-blue-700 shadow-sm text-[10px] font-mono font-bold uppercase tracking-wider transition-all duration-200"
          >
            <span className="text-blue-600">{btn.icon}</span>
            {btn.label}
          </button>
        ))}
      </div>
    </div>
  );
}
