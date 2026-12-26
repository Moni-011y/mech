import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';

const Lmc3DScene: React.FC = () => {
  const holeRef = useRef<THREE.Mesh>(null);
  const shaftRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock, camera }) => {
    const t = clock.getElapsedTime();
    camera.position.set(Math.sin(t * 0.22) * 0.8, 1.8, 3.8);
    camera.lookAt(0, 0, 0);

    const p = (Math.sin(t * 0.9) + 1) / 2; // 0..1
    // Hole grows toward LMC (largest = 10.2mm)
    if (holeRef.current) {
      const s = 0.85 + p * 0.35;
      holeRef.current.scale.set(s, 1, s);
    }
    // Shaft shrinks toward LMC (smallest = 9.8mm)
    if (shaftRef.current) {
      const s = 1.15 - p * 0.35;
      shaftRef.current.scale.set(s, 1, s);
    }
  });

  return (
    <group>
      {/* Left: Machined Plate with Hole */}
      <group position={[-1.1, 0, 0]}>
        <mesh position={[0, -0.1, 0]}>
          <boxGeometry args={[1.4, 0.45, 1.2]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.15} roughness={0.55} />
        </mesh>
        <mesh ref={holeRef} position={[0, -0.09, 0]}>
          <cylinderGeometry args={[0.32, 0.32, 0.47, 32]} />
          {/* hole bore: deep blue so it reads clearly against the light plate */}
          <meshStandardMaterial color="#1d4ed8" metalness={0} roughness={0.8} />
          {/* coloured rim marking the hole edge (scales with the hole) */}
          <mesh position={[0, 0.236, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.3, 0.345, 48]} />
            <meshStandardMaterial color="#f59e0b" metalness={0} roughness={0.5} side={THREE.DoubleSide} />
          </mesh>
        </mesh>
        <Html position={[0, 0.55, 0]} center>
          <div className="rounded bg-slate-900/90 px-2 py-0.5 text-[10px] font-mono font-bold text-amber-300 border border-amber-400/50 whitespace-nowrap">
            HOLE LMC = LARGEST (10.2 mm)
          </div>
        </Html>
      </group>

      {/* Right: Cylindrical Shaft */}
      <group position={[1.1, 0, 0]}>
        <mesh ref={shaftRef} position={[0, 0.05, 0]}>
          <cylinderGeometry args={[0.35, 0.35, 1.1, 32]} />
          <meshStandardMaterial color="#38bdf8" metalness={0.15} roughness={0.45} />
        </mesh>
        <Html position={[0, 0.78, 0]} center>
          <div className="rounded bg-slate-900/90 px-2 py-0.5 text-[10px] font-mono font-bold text-cyan-300 border border-cyan-400/50 whitespace-nowrap">
            SHAFT LMC = SMALLEST (9.8 mm)
          </div>
        </Html>
      </group>
    </group>
  );
};

export const LmcSection: React.FC = () => {
  const [cond, setCond] = useState<'LMC' | 'MMC'>('LMC');

  const holeDia = cond === 'LMC' ? '10.2 mm' : '9.8 mm';
  const shaftDia = cond === 'LMC' ? '9.8 mm' : '10.2 mm';

  return (
    <div className="space-y-10">
      {/* 1. HERO & DEFINITION */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="rounded-3xl border border-cyan-200 bg-gradient-to-br from-sky-50 via-white to-cyan-50/70 p-6 sm:p-10 shadow-sm space-y-4"
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300 bg-white/90 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-cyan-800">
          Ⓛ Material Condition Modifier
        </div>
        <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900">
          LMC – Least Material Condition
        </h2>
        <p className="text-sm sm:text-base font-medium text-slate-700 leading-relaxed max-w-4xl">
          <strong className="text-slate-900">LMC stands for Least Material Condition.</strong> LMC is a material
          condition modifier in GD&amp;T that represents the condition in which a feature contains the minimum amount of
          material within its specified size limits.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 max-w-3xl">
          <div className="rounded-xl border border-cyan-200 bg-white p-4 text-sm font-medium text-slate-700">
            <strong className="text-cyan-900">For a Hole:</strong> LMC occurs when the hole is at its{' '}
            <strong>largest</strong> permitted diameter.
          </div>
          <div className="rounded-xl border border-cyan-200 bg-white p-4 text-sm font-medium text-slate-700">
            <strong className="text-cyan-900">For a Shaft:</strong> LMC occurs when the shaft is at its{' '}
            <strong>smallest</strong> permitted diameter.
          </div>
        </div>
      </motion.section>

      {/* 2. 3D ANIMATED VISUAL EXPLANATION */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
            3D Animated Visual Explanation — LMC
          </h3>
          <p className="text-sm text-slate-600 mt-1">
            Watch how the hole expands to its largest diameter and the shaft shrinks to its smallest diameter at LMC.
          </p>
        </div>
        <div className="aspect-video w-full overflow-hidden rounded-2xl border border-cyan-200 bg-sky-50">
          <Canvas camera={{ position: [0, 1.8, 3.8], fov: 42 }}>
            <color attach="background" args={['#f0f9ff']} />
            <ambientLight intensity={0.7} />
            <hemisphereLight args={['#ffffff', '#cbd5e1', 0.6]} />
            <directionalLight position={[4, 6, 4]} intensity={1.4} />
            <directionalLight position={[-4, 3, -2]} intensity={0.4} />
            <Lmc3DScene />
          </Canvas>
        </div>
      </section>

      {/* 3. HOLE & SHAFT EXAMPLES (10 ± 0.2 mm) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
          <h3 className="text-lg font-extrabold text-slate-900">LMC Hole Example (10 ± 0.2 mm)</h3>
          <ul className="space-y-1.5 text-sm font-medium text-slate-700">
            <li>• Minimum hole diameter = <strong>9.8 mm → MMC</strong></li>
            <li>• Maximum hole diameter = <strong className="text-cyan-800">10.2 mm → LMC</strong></li>
          </ul>
          <p className="text-sm text-slate-600">
            When the hole diameter increases, less material remains in the component. Therefore, the largest hole
            represents LMC.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
          <h3 className="text-lg font-extrabold text-slate-900">LMC Shaft Example (10 ± 0.2 mm)</h3>
          <ul className="space-y-1.5 text-sm font-medium text-slate-700">
            <li>• Maximum shaft diameter = <strong>10.2 mm → MMC</strong></li>
            <li>• Minimum shaft diameter = <strong className="text-cyan-800">9.8 mm → LMC</strong></li>
          </ul>
          <p className="text-sm text-slate-600">
            When the shaft diameter decreases, less material remains in the component. Therefore, the smallest shaft
            represents LMC.
          </p>
        </section>
      </div>

      {/* 4. WHY IS LMC USED + REMEMBER CARD */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
          <h3 className="text-lg font-extrabold text-slate-900">Why is LMC used in GD&amp;T?</h3>
          <ul className="space-y-2 text-sm font-medium text-slate-700">
            <li>• To maintain minimum wall thickness.</li>
            <li>• To protect the required material around holes and slots.</li>
            <li>• To control the minimum material condition of a component.</li>
            <li>• To ensure functional requirements are maintained during manufacturing.</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-cyan-200 bg-sky-50/70 p-6 space-y-3">
          <h3 className="text-lg font-extrabold text-slate-900">LMC Remember Card</h3>
          <div className="grid grid-cols-2 gap-2 text-sm font-bold">
            <div className="rounded-lg bg-white p-3 border border-slate-200">Hole → Largest size</div>
            <div className="rounded-lg bg-white p-3 border border-slate-200">Shaft → Smallest size</div>
          </div>
          <p className="text-xs sm:text-sm font-semibold text-cyan-950">
            Key Point: LMC is the condition where a feature contains the least amount of material within its specified
            size limits.
          </p>
        </section>
      </div>

      {/* 5. INTERACTIVE MMC vs LMC COMPARISON */}
      <section className="rounded-3xl border border-cyan-300 bg-slate-900 p-6 sm:p-8 text-white space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h3 className="text-xl font-extrabold">Interactive MMC vs LMC Comparison</h3>
          <div className="flex gap-2">
            {(['LMC', 'MMC'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCond(c)}
                className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                  cond === c ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm font-mono">
          <div className="rounded-xl border border-slate-700 bg-slate-800/80 p-4">
            <div className="text-cyan-400 text-xs">HOLE (10 ± 0.2 mm)</div>
            <div className="text-2xl font-bold mt-1">{holeDia}</div>
            <div className="text-xs text-slate-300 mt-1">
              {cond === 'LMC' ? 'Largest diameter = LMC' : 'Smallest diameter = MMC'}
            </div>
          </div>
          <div className="rounded-xl border border-slate-700 bg-slate-800/80 p-4">
            <div className="text-emerald-400 text-xs">SHAFT (10 ± 0.2 mm)</div>
            <div className="text-2xl font-bold mt-1">{shaftDia}</div>
            <div className="text-xs text-slate-300 mt-1">
              {cond === 'LMC' ? 'Smallest diameter = LMC' : 'Largest diameter = MMC'}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default LmcSection;
