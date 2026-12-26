import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';

const Mmc3DScene: React.FC = () => {
  const holeRef = useRef<THREE.Mesh>(null);
  const shaftRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock, camera }) => {
    const t = clock.getElapsedTime();
    camera.position.set(Math.sin(t * 0.22) * 0.8, 1.8, 3.8);
    camera.lookAt(0, 0, 0);

    const p = (Math.sin(t * 0.9) + 1) / 2; // 0..1
    // Hole shrinks toward MMC (smallest = 9.8mm)
    if (holeRef.current) {
      const s = 1.15 - p * 0.3;
      holeRef.current.scale.set(s, 1, s);
    }
    // Shaft grows toward MMC (largest = 10.2mm)
    if (shaftRef.current) {
      const s = 0.85 + p * 0.3;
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
            <meshStandardMaterial color="#06b6d4" metalness={0} roughness={0.5} side={THREE.DoubleSide} />
          </mesh>
        </mesh>
        <Html position={[0, 0.55, 0]} center>
          <div className="rounded bg-slate-900/90 px-2 py-0.5 text-[10px] font-mono font-bold text-cyan-300 border border-cyan-400/50 whitespace-nowrap">
            HOLE MMC = SMALLEST (9.8 mm)
          </div>
        </Html>
      </group>

      {/* Right: Cylindrical Shaft */}
      <group position={[1.1, 0, 0]}>
        <mesh ref={shaftRef} position={[0, 0.05, 0]}>
          <cylinderGeometry args={[0.35, 0.35, 1.1, 32]} />
          <meshStandardMaterial color="#34d399" metalness={0.15} roughness={0.45} />
        </mesh>
        <Html position={[0, 0.78, 0]} center>
          <div className="rounded bg-slate-900/90 px-2 py-0.5 text-[10px] font-mono font-bold text-emerald-300 border border-emerald-400/50 whitespace-nowrap">
            SHAFT MMC = LARGEST (10.2 mm)
          </div>
        </Html>
      </group>
    </group>
  );
};

export const MmcSection: React.FC = () => {
  const [cond, setCond] = useState<'MMC' | 'LMC'>('MMC');

  const holeDia = cond === 'MMC' ? '9.8 mm' : '10.2 mm';
  const shaftDia = cond === 'MMC' ? '10.2 mm' : '9.8 mm';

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
          Ⓜ Material Condition Modifier
        </div>
        <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900">
          MMC – Maximum Material Condition
        </h2>
        <p className="text-sm sm:text-base font-medium text-slate-700 leading-relaxed max-w-4xl">
          <strong className="text-slate-900">MMC stands for Maximum Material Condition.</strong> MMC is a material
          condition modifier in GD&amp;T that represents the condition in which a feature contains the maximum amount of
          material within its specified size limits.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 max-w-3xl">
          <div className="rounded-xl border border-cyan-200 bg-white p-4 text-sm font-medium text-slate-700">
            <strong className="text-cyan-900">For a Hole:</strong> MMC occurs when the hole is at its{' '}
            <strong>smallest</strong> permitted diameter.
          </div>
          <div className="rounded-xl border border-cyan-200 bg-white p-4 text-sm font-medium text-slate-700">
            <strong className="text-cyan-900">For a Shaft:</strong> MMC occurs when the shaft is at its{' '}
            <strong>largest</strong> permitted diameter.
          </div>
        </div>
      </motion.section>

      {/* 2. 3D ANIMATED VISUAL EXPLANATION */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
            3D Animated Visual Explanation — MMC
          </h3>
          <p className="text-sm text-slate-600 mt-1">
            Watch how the hole shrinks to its smallest diameter and the shaft grows to its largest diameter at MMC.
          </p>
        </div>
        <div className="aspect-video w-full overflow-hidden rounded-2xl border border-cyan-200 bg-sky-50">
          <Canvas camera={{ position: [0, 1.8, 3.8], fov: 42 }}>
            <color attach="background" args={['#f0f9ff']} />
            <ambientLight intensity={0.7} />
            <hemisphereLight args={['#ffffff', '#cbd5e1', 0.6]} />
            <directionalLight position={[4, 6, 4]} intensity={1.4} />
            <directionalLight position={[-4, 3, -2]} intensity={0.4} />
            <Mmc3DScene />
          </Canvas>
        </div>
      </section>

      {/* 3. HOLE & SHAFT EXAMPLES (10 ± 0.2 mm) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
          <h3 className="text-lg font-extrabold text-slate-900">MMC Hole Example (10 ± 0.2 mm)</h3>
          <ul className="space-y-1.5 text-sm font-medium text-slate-700">
            <li>• Minimum hole diameter = <strong className="text-cyan-800">9.8 mm → MMC</strong></li>
            <li>• Maximum hole diameter = <strong>10.2 mm → LMC</strong></li>
          </ul>
          <p className="text-sm text-slate-600">
            The smaller the hole, the more material remains in the component.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
          <h3 className="text-lg font-extrabold text-slate-900">MMC Shaft Example (10 ± 0.2 mm)</h3>
          <ul className="space-y-1.5 text-sm font-medium text-slate-700">
            <li>• Maximum shaft diameter = <strong className="text-cyan-800">10.2 mm → MMC</strong></li>
            <li>• Minimum shaft diameter = <strong>9.8 mm → LMC</strong></li>
          </ul>
          <p className="text-sm text-slate-600">
            The larger the shaft, the more material it contains.
          </p>
        </section>
      </div>

      {/* 4. WHY IS MMC USED + REMEMBER CARD */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
          <h3 className="text-lg font-extrabold text-slate-900">Why is MMC used in GD&amp;T?</h3>
          <ul className="space-y-2 text-sm font-medium text-slate-700">
            <li>• Ensures proper assembly between mating components.</li>
            <li>• Allows additional geometric tolerance when the feature departs from MMC.</li>
            <li>• Helps maintain functional requirements during manufacturing and inspection.</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-cyan-200 bg-sky-50/70 p-6 space-y-3">
          <h3 className="text-lg font-extrabold text-slate-900">MMC Remember Card</h3>
          <div className="grid grid-cols-2 gap-2 text-sm font-bold">
            <div className="rounded-lg bg-white p-3 border border-slate-200">Hole → Smallest size</div>
            <div className="rounded-lg bg-white p-3 border border-slate-200">Shaft → Largest size</div>
          </div>
          <p className="text-xs sm:text-sm font-semibold text-cyan-950">
            Key Point: MMC is the condition where a feature contains the maximum amount of material within its specified
            size limits.
          </p>
        </section>
      </div>

      {/* 5. INTERACTIVE MMC vs LMC COMPARISON */}
      <section className="rounded-3xl border border-cyan-300 bg-slate-900 p-6 sm:p-8 text-white space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h3 className="text-xl font-extrabold">Interactive MMC vs LMC Comparison</h3>
          <div className="flex gap-2">
            {(['MMC', 'LMC'] as const).map((c) => (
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
              {cond === 'MMC' ? 'Smallest diameter = MMC' : 'Largest diameter = LMC'}
            </div>
          </div>
          <div className="rounded-xl border border-slate-700 bg-slate-800/80 p-4">
            <div className="text-emerald-400 text-xs">SHAFT (10 ± 0.2 mm)</div>
            <div className="text-2xl font-bold mt-1">{shaftDia}</div>
            <div className="text-xs text-slate-300 mt-1">
              {cond === 'MMC' ? 'Largest diameter = MMC' : 'Smallest diameter = LMC'}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default MmcSection;
