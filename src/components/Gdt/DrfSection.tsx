import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';

type DrfStep = 'all' | 'A' | 'B' | 'C';

const Drf3DScene: React.FC<{ step: DrfStep; cycleKey: number }> = ({ step }) => {
  const blockRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock, camera }) => {
    const t = clock.getElapsedTime();
    camera.position.set(2.4 * Math.cos(t * 0.22), 1.85, 3.0 + Math.sin(t * 0.22) * 0.4);
    camera.lookAt(0, 0, 0);

    if (blockRef.current) {
      const cycle = t % 8;
      const drop = cycle < 1.5 ? (1 - cycle / 1.5) * 0.45 : 0;
      blockRef.current.position.y = 0.08 + drop;
    }
  });

  const showA = step === 'all' || step === 'A' || step === 'B' || step === 'C';
  const showB = step === 'all' || step === 'B' || step === 'C';
  const showC = step === 'all' || step === 'C';

  return (
    <group>
      {/* Inspection Table */}
      <mesh position={[0, -0.42, 0]} receiveShadow>
        <boxGeometry args={[3.4, 0.12, 2.4]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.35} roughness={0.6} />
      </mesh>

      {/* Machined Rectangular Metal Block */}
      <mesh ref={blockRef} position={[0, 0.08, 0]} castShadow>
        <boxGeometry args={[1.6, 0.85, 1.1]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
      </mesh>

      {/* Primary Datum A (Bottom) */}
      {showA && (
        <mesh position={[0, -0.35, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.5, 1.8]} />
          <meshStandardMaterial color="#0284c7" transparent opacity={0.28} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Secondary Datum B (Side) */}
      {showB && (
        <mesh position={[0, 0.2, -0.58]}>
          <planeGeometry args={[2.3, 1.3]} />
          <meshStandardMaterial color="#06b6d4" transparent opacity={0.22} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Tertiary Datum C (End) */}
      {showC && (
        <mesh position={[-0.84, 0.2, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[1.6, 1.3]} />
          <meshStandardMaterial color="#10b981" transparent opacity={0.22} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Datum Labels */}
      {showA && (
        <Html position={[0.95, -0.35, 0.7]} center>
          <div className="rounded bg-blue-600 px-2 py-0.5 text-[10px] font-mono font-bold text-white shadow whitespace-nowrap">
            PRIMARY DATUM A
          </div>
        </Html>
      )}
      {showB && (
        <Html position={[0, 0.72, -0.6]} center>
          <div className="rounded bg-cyan-600 px-2 py-0.5 text-[10px] font-mono font-bold text-white shadow whitespace-nowrap">
            SECONDARY DATUM B
          </div>
        </Html>
      )}
      {showC && (
        <Html position={[-0.95, 0.4, 0.45]} center>
          <div className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-mono font-bold text-white shadow whitespace-nowrap">
            TERTIARY DATUM C
          </div>
        </Html>
      )}
    </group>
  );
};

export const DrfSection: React.FC = () => {
  const [drfStep, setDrfStep] = useState<DrfStep>('all');
  const [cycleKey, setCycleKey] = useState(0);
  const [compareMode, setCompareMode] = useState<'without' | 'with'>('with');

  return (
    <div className="space-y-10">
      {/* 1. HERO SECTION */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative overflow-hidden rounded-3xl border border-cyan-200 bg-gradient-to-br from-sky-50 via-white to-cyan-50/70 p-6 sm:p-10 shadow-sm"
      >
        <div className="space-y-4 max-w-4xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300 bg-white/90 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-cyan-800">
            <span className="h-2 w-2 rounded-full bg-cyan-500 animate-pulse" />
            GD&amp;T Fundamentals · Datum Reference Frame
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900">
            1. What is a Datum Reference Frame (DRF) in GD&amp;T?
          </h2>
          <p className="text-sm sm:text-base font-medium text-slate-700 leading-relaxed">
            A <strong className="text-slate-900">Datum Reference Frame (DRF)</strong> is a fixed{' '}
            <span className="rounded bg-cyan-50 px-1.5 py-0.5 font-semibold text-cyan-900 border border-cyan-200">
              Reference System
            </span>{' '}
            used to{' '}
            <span className="rounded bg-sky-50 px-1.5 py-0.5 font-semibold text-sky-900 border border-sky-200">
              Position
            </span>{' '}
            and{' '}
            <span className="rounded bg-sky-50 px-1.5 py-0.5 font-semibold text-sky-900 border border-sky-200">
              Measure
            </span>{' '}
            a component correctly.
          </p>
          <div className="rounded-xl border border-cyan-200 bg-white/90 p-4 text-sm font-medium text-slate-800">
            <strong className="text-slate-900">In simple words: </strong>
            A Datum Reference Frame helps us identify where a component should be placed and how it should be measured
            during inspection.
          </div>
        </div>
      </motion.section>

      {/* 2. SIMPLE EXAMPLE – ESTABLISHING DATUM A, B, AND C */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
              2. Simple Example – Establishing Datum A, B, and C
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Imagine a rectangular metal block placed on a flat table. We use three surfaces as references:
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['all', 'A', 'B', 'C'] as DrfStep[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setDrfStep(s)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold border transition ${
                  drfStep === s
                    ? 'bg-cyan-600 text-white border-cyan-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-sky-50'
                }`}
              >
                {s === 'all' ? 'All Datums (A·B·C)' : `Datum ${s}`}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setCycleKey((k) => k + 1)}
              className="rounded-lg px-3 py-1.5 text-xs font-bold border border-cyan-300 bg-cyan-50 text-cyan-800 hover:bg-cyan-100 transition"
            >
              ↻ Replay
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 aspect-video w-full overflow-hidden rounded-2xl border border-cyan-200 bg-sky-50">
            <Canvas shadows camera={{ position: [2.2, 1.85, 3.0], fov: 42 }}>
              <color attach="background" args={['#f0f9ff']} />
              <ambientLight intensity={0.85} />
              <directionalLight position={[4, 6, 4]} intensity={1.3} castShadow />
              <Drf3DScene step={drfStep} cycleKey={cycleKey} />
            </Canvas>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4">
              <div className="text-xs font-mono font-bold text-blue-700">PRIMARY DATUM (A)</div>
              <p className="mt-1 text-sm font-medium text-slate-700">Bottom surface. It supports the component.</p>
            </div>
            <div className="rounded-2xl border border-cyan-200 bg-cyan-50/50 p-4">
              <div className="text-xs font-mono font-bold text-cyan-700">SECONDARY DATUM (B)</div>
              <p className="mt-1 text-sm font-medium text-slate-700">Side surface. It helps position the component.</p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
              <div className="text-xs font-mono font-bold text-emerald-700">TERTIARY DATUM (C)</div>
              <p className="mt-1 text-sm font-medium text-slate-700">End surface. It fixes the remaining position.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. WHY DO WE NEED A DATUM REFERENCE FRAME? */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
              3. Why Do We Need a Datum Reference Frame?
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Imagine two inspectors measuring the same component. Compare their results with and without a common DRF.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setCompareMode('without')}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold border transition ${
                compareMode === 'without'
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              Without Common DRF
            </button>
            <button
              type="button"
              onClick={() => setCompareMode('with')}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold border transition ${
                compareMode === 'with'
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              With Common DRF (A, B, C)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div
            className={`rounded-2xl border p-5 transition-all ${
              compareMode === 'without' ? 'border-rose-300 bg-rose-50/60 shadow-sm' : 'border-slate-200 bg-slate-50/50'
            }`}
          >
            <div className="text-xs font-mono font-bold uppercase text-rose-700">
              Scene 1: Without a Common DRF
            </div>
            <p className="mt-2 text-sm font-medium text-slate-700 leading-relaxed">
              If both inspectors use different reference surfaces, they position the component differently and get
              inconsistent measurement results.
            </p>
            <div className="mt-3 font-mono text-xs font-bold text-rose-700">
              Inspector 1: 24.85 mm ≠ Inspector 2: 25.12 mm
            </div>
          </div>

          <div
            className={`rounded-2xl border p-5 transition-all ${
              compareMode === 'with' ? 'border-emerald-300 bg-emerald-50/60 shadow-sm' : 'border-slate-200 bg-slate-50/50'
            }`}
          >
            <div className="text-xs font-mono font-bold uppercase text-emerald-700">
              Scene 2: With a Common DRF
            </div>
            <p className="mt-2 text-sm font-medium text-slate-700 leading-relaxed">
              By using the same Datum Reference Frame (A, B, and C), both inspectors align and measure the component
              consistently.
            </p>
            <div className="mt-3 font-mono text-xs font-bold text-emerald-700">
              Inspector 1: 25.01 mm === Inspector 2: 25.01 mm
            </div>
          </div>
        </div>
      </section>

      {/* 4. REMEMBER – DATUM ORDER */}
      <section className="rounded-3xl border border-cyan-200 bg-sky-50/60 p-6 sm:p-8 space-y-4">
        <h3 className="text-xl font-bold text-slate-900">4. Remember – Datum Order</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { letter: 'A', label: 'First Reference', color: 'bg-blue-600' },
            { letter: 'B', label: 'Second Reference', color: 'bg-cyan-600' },
            { letter: 'C', label: 'Third Reference', color: 'bg-emerald-600' },
          ].map((item) => (
            <div
              key={item.letter}
              className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.color} text-lg font-mono font-black text-white`}
              >
                {item.letter}
              </span>
              <div className="text-sm font-bold text-slate-900">
                {item.letter} = {item.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. KEY POINT */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45 }}
        className="rounded-3xl border border-cyan-300 bg-gradient-to-r from-slate-900 via-slate-800 to-cyan-950 p-6 sm:p-8 text-white shadow-lg"
      >
        <span className="inline-block rounded-full bg-cyan-500/20 border border-cyan-400/40 px-3 py-1 text-xs font-semibold text-cyan-300 mb-3">
          Key Point
        </span>
        <p className="text-lg sm:text-xl font-bold text-cyan-50 leading-relaxed">
          A Datum Reference Frame is a common reference system that helps manufacturers and inspectors position and
          measure a component accurately.
        </p>
      </motion.section>
    </div>
  );
};

export default DrfSection;
