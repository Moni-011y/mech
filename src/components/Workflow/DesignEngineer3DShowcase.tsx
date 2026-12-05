import { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';

interface DesignEngineer3DShowcaseProps {
  activeStageId: number;
  onSelectStage: (id: number) => void;
  stageName: string;
}

function Stage3DGeometry({ stageId, isPlaying }: { stageId: number; isPlaying: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const toolRef = useRef<THREE.Mesh>(null);
  const tRef = useRef(0);

  useFrame((_, delta) => {
    if (isPlaying && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.45;
    }
    if (isPlaying && toolRef.current) {
      tRef.current += delta * 2.0;
      toolRef.current.position.x = Math.sin(tRef.current) * 0.65;
    }
  });

  return (
    <group ref={groupRef} position={[0, 0.05, 0]}>
      {/* Stage 01: Customer Requirement Document + Coupling */}
      {stageId === 1 && (
        <group>
          <mesh position={[-0.75, 0, 0]} rotation={[0, 0.25, 0]}>
            <boxGeometry args={[0.9, 1.2, 0.08]} />
            <meshStandardMaterial color="#ffffff" roughness={0.4} />
          </mesh>
          <mesh position={[0.65, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.45, 0.45, 1.0, 28]} />
            <meshStandardMaterial color="#1677FF" metalness={0.65} roughness={0.28} />
          </mesh>
        </group>
      )}

      {/* Stage 02: 3 Concept Alternatives */}
      {stageId === 2 && (
        <group>
          <mesh position={[-1.2, 0, 0]}>
            <boxGeometry args={[0.65, 0.75, 0.45]} />
            <meshStandardMaterial color="#94a3b8" wireframe />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.48, 0.48, 0.8, 24]} />
            <meshStandardMaterial color="#1677FF" metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[1.2, 0, 0]}>
            <torusGeometry args={[0.35, 0.14, 14, 28]} />
            <meshStandardMaterial color="#36C5F0" wireframe />
          </mesh>
        </group>
      )}

      {/* Stage 03: Design Calculation Shaft + Force Arrow */}
      {stageId === 3 && (
        <group>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.32, 0.32, 2.4, 28]} />
            <meshStandardMaterial color="#36C5F0" metalness={0.7} roughness={0.25} />
          </mesh>
          {[-0.9, 0.9].map((x, i) => (
            <mesh key={i} position={[x, -0.22, 0]}>
              <boxGeometry args={[0.36, 0.65, 0.7]} />
              <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.35} />
            </mesh>
          ))}
          <mesh position={[0, 0.8, 0]}>
            <cylinderGeometry args={[0.05, 0.05, 0.6, 12]} />
            <meshStandardMaterial color="#dc2626" />
          </mesh>
          <mesh position={[0, 0.45, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.15, 0.28, 16]} />
            <meshStandardMaterial color="#dc2626" />
          </mesh>
        </group>
      )}

      {/* Stage 04: 3D CAD Modeling Flanged Hub */}
      {stageId === 4 && (
        <group>
          <mesh position={[0, -0.25, 0]}>
            <cylinderGeometry args={[1.15, 1.15, 0.25, 36]} />
            <meshStandardMaterial color="#1677FF" metalness={0.65} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.18, 0]}>
            <cylinderGeometry args={[0.55, 0.55, 0.65, 32]} />
            <meshStandardMaterial color="#36C5F0" metalness={0.7} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.26, 0.26, 0.85, 24]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
        </group>
      )}

      {/* Stage 05: Engineering Drawing Orthographic Planes */}
      {stageId === 5 && (
        <group>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.9, 0.6, 0.6]} />
            <meshStandardMaterial color="#1677FF" metalness={0.55} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.1, -1.2]}>
            <planeGeometry args={[1.5, 1.1]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.88} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, -0.8, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.5, 1.1]} />
            <meshBasicMaterial color="#E8F3FF" transparent opacity={0.88} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}

      {/* Stage 06: GD&T Application Block + Tolerance Zone */}
      {stageId === 6 && (
        <group>
          <mesh>
            <boxGeometry args={[1.6, 0.7, 1.1]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.65} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.44, 0]}>
            <boxGeometry args={[1.66, 0.12, 1.16]} />
            <meshStandardMaterial color="#36C5F0" transparent opacity={0.42} />
          </mesh>
          <mesh position={[0.25, 0, 0]}>
            <cylinderGeometry args={[0.22, 0.22, 0.74, 24]} />
            <meshStandardMaterial color="#1677FF" />
          </mesh>
        </group>
      )}

      {/* Stage 07: BOM Creation Exploded Assembly */}
      {stageId === 7 && (
        <group>
          <mesh position={[0, -0.45, 0]}>
            <boxGeometry args={[1.4, 0.5, 1.0]} />
            <meshStandardMaterial color="#64748b" metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.2, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.35, 0.35, 0.26, 24]} />
            <meshStandardMaterial color="#1677FF" metalness={0.7} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.85, 0]}>
            <boxGeometry args={[1.45, 0.14, 1.05]} />
            <meshStandardMaterial color="#36C5F0" metalness={0.6} roughness={0.28} />
          </mesh>
        </group>
      )}

      {/* Stage 08: FEA Stress Analysis Cantilever */}
      {stageId === 8 && (
        <group>
          <mesh position={[-1.0, 0, 0]}>
            <boxGeometry args={[0.24, 1.3, 0.9]} />
            <meshStandardMaterial color="#475569" />
          </mesh>
          {[0, 1, 2, 3, 4].map((i) => {
            const cols = ['#ef4444', '#f97316', '#f59e0b', '#36C5F0', '#1677FF'];
            return (
              <mesh
                key={i}
                position={[-0.65 + i * 0.42, -(i * i) * 0.015, 0]}
                rotation={[0, 0, -i * 0.035]}
              >
                <boxGeometry args={[0.42, 0.28, 0.55]} />
                <meshStandardMaterial color={cols[i]} metalness={0.4} roughness={0.35} />
              </mesh>
            );
          })}
        </group>
      )}

      {/* Stage 09: Prototype CNC Machining */}
      {stageId === 9 && (
        <group>
          <mesh position={[0, -0.25, 0]}>
            <boxGeometry args={[1.8, 0.55, 1.2]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[1.0, 0.2, 0.7]} />
            <meshStandardMaterial color="#1677FF" />
          </mesh>
          <mesh ref={toolRef} position={[0, 0.6, 0]}>
            <cylinderGeometry args={[0.08, 0.08, 0.7, 16]} />
            <meshStandardMaterial color="#36C5F0" metalness={0.85} roughness={0.2} />
          </mesh>
        </group>
      )}

      {/* Stage 10: Testing & Validation Shaft + Dial Probe */}
      {stageId === 10 && (
        <group>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.28, 0.28, 2.2, 28]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.18} />
          </mesh>
          <mesh position={[0, 0.65, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.6, 12]} />
            <meshStandardMaterial color="#1677FF" />
          </mesh>
          <mesh position={[0, 1.05, 0]}>
            <cylinderGeometry args={[0.3, 0.3, 0.1, 24]} />
            <meshStandardMaterial color="#10b981" />
          </mesh>
        </group>
      )}

      {/* Stage 11: Final Production Rotating Assembly */}
      {stageId === 11 && (
        <group>
          <mesh>
            <boxGeometry args={[1.6, 0.85, 1.1]} />
            <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.2} transparent opacity={0.65} />
          </mesh>
          <mesh position={[-0.3, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.34, 0.34, 0.26, 24]} />
            <meshStandardMaterial color="#1677FF" metalness={0.78} roughness={0.2} />
          </mesh>
          <mesh position={[0.35, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.42, 0.42, 0.26, 24]} />
            <meshStandardMaterial color="#36C5F0" metalness={0.78} roughness={0.2} />
          </mesh>
        </group>
      )}

      <Html position={[0, 1.35, 0]} center distanceFactor={8}>
        <div className="pointer-events-none select-none px-2.5 py-1 rounded-md bg-white/95 border border-[#DCEBFA] text-[10px] font-mono font-bold text-[#102A43] whitespace-nowrap shadow-xs">
          STAGE {String(stageId).padStart(2, '0')} · 3D ENGINEERING TWIN
        </div>
      </Html>
    </group>
  );
}

export default function DesignEngineer3DShowcase({
  activeStageId,
  onSelectStage,
  stageName,
}: DesignEngineer3DShowcaseProps) {
  const [isPlaying, setIsPlaying] = useState(true);

  return (
    <div className="bg-white rounded-3xl border border-[#DCEBFA] p-5 sm:p-7 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#DCEBFA] pb-3.5">
        <div>
          <span className="text-[10px] font-mono font-bold text-[#1677FF] uppercase tracking-wider block">
            Interactive 3D Industrial Design Evolution
          </span>
          <h2 className="text-lg sm:text-xl font-black text-[#102A43] font-tech">
            Stage {String(activeStageId).padStart(2, '0')}: {stageName}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
              isPlaying
                ? 'bg-[#1677FF] text-white border-[#1677FF]'
                : 'bg-[#F0F7FF] text-[#102A43] border-[#DCEBFA]'
            }`}
          >
            {isPlaying ? '⏸ Pause 3D' : '▶ Rotate 3D'}
          </button>
          <button
            type="button"
            onClick={() => onSelectStage(activeStageId > 1 ? activeStageId - 1 : 11)}
            className="px-3 py-1.5 rounded-xl bg-[#F0F7FF] hover:bg-[#E8F3FF] text-[#102A43] border border-[#DCEBFA] text-xs font-bold transition"
          >
            ‹ Prev
          </button>
          <button
            type="button"
            onClick={() => onSelectStage(activeStageId < 11 ? activeStageId + 1 : 1)}
            className="px-3 py-1.5 rounded-xl bg-[#1677FF] hover:bg-[#1677FF]/90 text-white text-xs font-bold transition"
          >
            Next ›
          </button>
        </div>
      </div>

      <div className="relative h-[280px] sm:h-[340px] w-full rounded-2xl overflow-hidden border border-[#DCEBFA] bg-gradient-to-b from-[#F0F7FF] via-[#F8FBFF] to-[#E8F3FF]">
        <Canvas dpr={[1, 2]} camera={{ position: [3.2, 2.2, 3.6], fov: 42 }}>
          <ambientLight intensity={0.8} />
          <hemisphereLight args={['#ffffff', '#cbd5e1', 0.65]} />
          <directionalLight position={[5, 8, 6]} intensity={1.1} />
          <gridHelper args={[12, 24, '#93c5fd', '#dbeafe']} position={[0, -1.1, 0]} />
          <Stage3DGeometry stageId={activeStageId} isPlaying={isPlaying} />
          <OrbitControls makeDefault enableDamping dampingFactor={0.08} minDistance={2.2} maxDistance={8} />
        </Canvas>
        <div className="pointer-events-none absolute bottom-2.5 left-3 px-2.5 py-1 rounded-md bg-white/90 border border-[#DCEBFA] text-[10px] font-mono text-[#52677D]">
          Drag to Orbit · Scroll to Zoom
        </div>
      </div>
    </div>
  );
}
