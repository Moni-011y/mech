import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';

type FcfPartId = 'symbol' | 'tolerance' | 'modifier' | 'datum';

const FCF_PARTS: Record<
  FcfPartId,
  {
    num: string;
    title: string;
    token: string;
    desc: string;
    exampleNote: string;
  }
> = {
  symbol: {
    num: '01',
    title: 'Geometric Characteristic Symbol',
    token: '⌖',
    desc: 'Identifies the type of geometric control required, such as Position, Flatness, Parallelism, or Perpendicularity.',
    exampleNote: 'Position symbol (⌖) indicates positional control.',
  },
  tolerance: {
    num: '02',
    title: 'Tolerance Value',
    token: 'Ø 0.2',
    desc: 'Specifies the permissible variation allowed for the feature.',
    exampleNote: 'Ø0.2 indicates a cylindrical tolerance zone of 0.2 mm.',
  },
  modifier: {
    num: '03',
    title: 'Material Condition Modifier',
    token: 'Ⓜ',
    desc: 'Indicates whether the tolerance applies at MMC, LMC, or RFS, where applicable.',
    exampleNote: 'Ⓜ indicates Maximum Material Condition (MMC).',
  },
  datum: {
    num: '04',
    title: 'Datum Reference',
    token: 'A | B | C',
    desc: 'Identifies the reference surfaces or features used to establish the measurement and inspection setup.',
    exampleNote: 'A, B, and C identify the primary, secondary, and tertiary datum references.',
  },
};

const FcfExample3D: React.FC = () => {
  const axisRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock, camera }) => {
    const t = clock.getElapsedTime();
    camera.position.set(Math.sin(t * 0.28) * 1.1, 1.75, 3.6);
    camera.lookAt(0, 0, 0);

    // Slight deviation of actual hole axis within Ø0.2 cylindrical tolerance zone
    if (axisRef.current) {
      axisRef.current.position.x = Math.sin(t * 1.4) * 0.08;
      axisRef.current.position.z = Math.cos(t * 1.4) * 0.08;
    }
  });

  return (
    <group>
      {/* Machined Plate */}
      <mesh position={[0, -0.15, 0]}>
        <boxGeometry args={[2.2, 0.5, 1.4]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.82} roughness={0.22} />
      </mesh>

      {/* Precision Hole */}
      <mesh position={[0, -0.14, 0]}>
        <cylinderGeometry args={[0.26, 0.26, 0.52, 32]} />
        <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.4} />
      </mesh>

      {/* Cylindrical Tolerance Zone (Ø0.2 mm) */}
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 1.0, 32]} />
        <meshStandardMaterial color="#06b6d4" transparent opacity={0.28} depthWrite={false} />
      </mesh>

      {/* Actual Hole Axis (Deviating slightly inside zone) */}
      <mesh ref={axisRef} position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 1.05, 16]} />
        <meshStandardMaterial color="#10b981" emissive="#059669" emissiveIntensity={0.9} />
      </mesh>

      {/* Datum A (Bottom), B (Back), C (Left) */}
      <mesh position={[0, -0.42, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.5, 1.7]} />
        <meshStandardMaterial color="#0284c7" transparent opacity={0.2} side={THREE.DoubleSide} />
      </mesh>
      <Line points={[[0, 0.78, 0], [0.8, 0.95, 0]]} color="#0891b2" lineWidth={1.8} />
      <Html position={[0.95, 1.02, 0]} center>
        <div className="rounded border-2 border-slate-900 bg-white px-2 py-0.5 text-[10px] font-mono font-bold text-slate-900 shadow whitespace-nowrap">
          ⌖ | Ø0.2 Ⓜ | A | B | C
        </div>
      </Html>
    </group>
  );
};

export const FcfSection: React.FC = () => {
  const [activePart, setActivePart] = useState<FcfPartId>('symbol');

  return (
    <div className="space-y-10">
      {/* 1. HERO SECTION */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative overflow-hidden rounded-3xl border border-cyan-200 bg-gradient-to-br from-sky-50 via-white to-cyan-50/70 p-6 sm:p-10 shadow-sm"
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(2,132,199,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(2,132,199,0.12) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="relative space-y-4 max-w-4xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300 bg-white/90 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-cyan-800">
            <span className="h-2 w-2 rounded-full bg-cyan-500 animate-pulse" />
            GD&amp;T Fundamentals · Feature Control Frame
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900">
            Feature Control Frame (FCF) in GD&amp;T
          </h2>
          <p className="text-sm sm:text-base font-medium text-slate-700 leading-relaxed">
            A <strong className="text-slate-900">Feature Control Frame (FCF)</strong> is a rectangular box used in an
            engineering drawing to define the geometric tolerance of a component.
          </p>
          <p className="text-sm sm:text-base font-medium text-slate-700 leading-relaxed">
            It tells the manufacturer and quality inspector{' '}
            <span className="rounded bg-cyan-50 px-1.5 py-0.5 font-semibold text-cyan-900 border border-cyan-200">
              what geometric characteristic must be controlled, how much variation is allowed, and which datum
              references should be used.
            </span>
          </p>
        </div>
      </motion.section>

      {/* 2. STRUCTURE OF A FEATURE CONTROL FRAME */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
            Structure of a Feature Control Frame
          </h3>
          <p className="text-sm text-slate-600 mt-1">
            Hover or click any compartment below to inspect its role in the Feature Control Frame.
          </p>
        </div>

        {/* Interactive Animated FCF Diagram */}
        <div className="flex justify-center py-4 overflow-x-auto">
          <div className="inline-flex items-stretch rounded-xl border-2 border-slate-900 bg-white shadow-md overflow-hidden">
            {(
              [
                { id: 'symbol', label: '⌖' },
                { id: 'tolerance', label: 'Ø 0.2' },
                { id: 'modifier', label: 'Ⓜ' },
                { id: 'datum', label: 'A | B | C' },
              ] as { id: FcfPartId; label: string }[]
            ).map((cell, idx) => {
              const isActive = activePart === cell.id;
              return (
                <motion.button
                  key={cell.id}
                  type="button"
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.35, delay: idx * 0.1 }}
                  onMouseEnter={() => setActivePart(cell.id)}
                  onClick={() => setActivePart(cell.id)}
                  className={`px-5 sm:px-7 py-4 text-lg sm:text-2xl font-mono font-black border-r last:border-r-0 border-slate-900 transition-colors ${
                    isActive
                      ? 'bg-cyan-600 text-white'
                      : 'bg-white text-slate-900 hover:bg-sky-50'
                  }`}
                >
                  {cell.label}
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* 4 Compartment Explanations */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(['symbol', 'tolerance', 'modifier', 'datum'] as FcfPartId[]).map((id) => {
            const item = FCF_PARTS[id];
            const isActive = activePart === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActivePart(id)}
                className={`text-left rounded-2xl border p-4 transition-all ${
                  isActive
                    ? 'border-cyan-500 bg-sky-50/80 shadow-md shadow-cyan-100'
                    : 'border-slate-200 bg-white hover:border-cyan-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-cyan-700">{item.num}</span>
                  <span className="font-mono font-bold text-slate-900">{item.token}</span>
                </div>
                <h4 className="mt-1.5 text-sm font-extrabold text-slate-900">{item.title}</h4>
                <p className="mt-1.5 text-xs sm:text-sm font-medium text-slate-600 leading-relaxed">{item.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. ENGINEERING EXAMPLE (3D SIMULATION) */}
      <section className="rounded-3xl border border-cyan-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <div>
          <h3 className="text-xl sm:text-2xl font-bold text-slate-900">Engineering Example</h3>
          <p className="text-sm text-slate-600 mt-1">
            Machined plate with a precision hole controlled by <code className="font-mono font-bold text-cyan-800">⌖ | Ø0.2 Ⓜ | A | B | C</code>
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 aspect-video w-full overflow-hidden rounded-2xl border border-cyan-200 bg-sky-50">
            <Canvas camera={{ position: [0, 1.75, 3.6], fov: 42 }}>
              <color attach="background" args={['#f0f9ff']} />
              <ambientLight intensity={0.85} />
              <directionalLight position={[4, 6, 4]} intensity={1.3} />
              <FcfExample3D />
            </Canvas>
          </div>

          <div className="lg:col-span-5 space-y-3">
            {(['symbol', 'tolerance', 'modifier', 'datum'] as FcfPartId[]).map((id) => {
              const item = FCF_PARTS[id];
              return (
                <div
                  key={id}
                  className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-sm font-medium text-slate-700"
                >
                  <span className="font-mono font-bold text-cyan-800 mr-2">{item.token}</span>
                  {item.exampleNote}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. SIMPLE EXPLANATION SECTION */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45 }}
        className="rounded-3xl border border-cyan-300 bg-gradient-to-r from-slate-900 via-slate-800 to-cyan-950 p-6 sm:p-8 text-white shadow-lg"
      >
        <div className="space-y-3 max-w-4xl">
          <span className="inline-block rounded-full bg-cyan-500/20 border border-cyan-400/40 px-3 py-1 text-xs font-semibold text-cyan-300">
            In simple words
          </span>
          <p className="text-lg sm:text-xl font-medium text-cyan-50 leading-relaxed">
            A Feature Control Frame is the instruction box in a GD&amp;T drawing that tells us{' '}
            <strong className="text-cyan-300">what to control</strong>,{' '}
            <strong className="text-cyan-300">how much variation is permitted</strong>, and{' '}
            <strong className="text-cyan-300">what datum references to use</strong>.
          </p>
        </div>
      </motion.section>
    </div>
  );
};

export default FcfSection;
