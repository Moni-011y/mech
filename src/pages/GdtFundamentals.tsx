import { useState, useRef, useEffect, Suspense, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Text, Line, Environment, ContactShadows, Html } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';

// Realistic machined-metal material: higher clearcoat + env reflections instead of a flat matte standard material.
function RealisticMetal({ color, roughness = 0.28, metalness = 0.92 }: { color: string; roughness?: number; metalness?: number }) {
  return (
    <meshPhysicalMaterial
      color={color}
      metalness={metalness}
      roughness={roughness}
      clearcoat={0.35}
      clearcoatRoughness={0.25}
      envMapIntensity={1.3}
    />
  );
}
import Navbar from '../components/Navigation/Navbar';
import Footer from '../components/Navigation/Footer';
import { FadeIn, TextReveal, SectionTransition, JITTER_EASE } from '../components/Motion/MotionPrimitives';
import GdtSymbolStudio from '../components/Gdt/GdtSymbolStudio';
import GdtCardsSection from '../components/Gdt/GdtCardsSection';
import GdtTheorySection from '../components/Gdt/GdtTheorySection';
import LabSymbolTheoryView from '../components/Gdt/LabSymbolTheoryView';
import FlatnessVideoPlayer from '../components/Gdt/FlatnessVideoPlayer';
import CircularityVideoPlayer from '../components/Gdt/CircularityVideoPlayer';
import CircularRunoutVideoPlayer from '../components/Gdt/CircularRunoutVideoPlayer';
import CylindricityVideoPlayer from '../components/Gdt/CylindricityVideoPlayer';
import StraightnessVideoPlayer from '../components/Gdt/StraightnessVideoPlayer';
import ProfileLineVideoPlayer from '../components/Gdt/ProfileLineVideoPlayer';
import ProfileSurfaceVideoPlayer from '../components/Gdt/ProfileSurfaceVideoPlayer';
import PerpendicularityVideoPlayer from '../components/Gdt/PerpendicularityVideoPlayer';
import ParallelismVideoPlayer from '../components/Gdt/ParallelismVideoPlayer';
import AngularityVideoPlayer from '../components/Gdt/AngularityVideoPlayer';
import PositionVideoPlayer from '../components/Gdt/PositionVideoPlayer';
import ConcentricityVideoPlayer from '../components/Gdt/ConcentricityVideoPlayer';
import SymmetryVideoPlayer from '../components/Gdt/SymmetryVideoPlayer';
import TotalRunoutVideoPlayer from '../components/Gdt/TotalRunoutVideoPlayer';
import { GDT_SYMBOLS_DATA, GDT_CATEGORIES_METADATA, type GdtSymbolCardData } from '../components/Gdt/gdtData';
import { GdtSymbolSvg } from '../components/Gdt/GdtSymbolSvg';
import SymbolCardNotesPanel from '../components/Gdt/SymbolCardNotesPanel';
import { GdtPracticeQuiz } from '../components/Gdt/GdtPracticeQuiz';

// ═══════════════════════════════════════════════════
// GD&T SYMBOL METADATA
// ═══════════════════════════════════════════════════
const GDT_LIBRARY = [
  {
    id: 'flatness', cat: 'FORM', catColor: '#14b8a6', sym: '⏥', name: 'FLATNESS',
    desc: 'Controls how flat a surface is. The entire surface must lie between two parallel planes separated by the tolerance value.',
    zone: 'Two parallel planes', datum: false,
    example: 'Machined base plate: ⏥ 0.02 mm — surface within 2 parallel planes 0.02 mm apart.',
    note: 'Form control — no datum needed.',
  },
  {
    id: 'circularity', cat: 'FORM', catColor: '#14b8a6', sym: '○', name: 'CIRCULARITY',
    desc: 'At any cross-section perpendicular to the axis, the actual circle must lie between two concentric circles.',
    zone: 'Two concentric circles (annular zone)', datum: false,
    example: 'Shaft cross-section circularity 0.01 mm — any slice must be within 0.01 mm of a perfect circle.',
    note: 'Form control — no datum needed.',
  },
  {
    id: 'cylindricity', cat: 'FORM', catColor: '#14b8a6', sym: '⌭', name: 'CYLINDRICITY',
    desc: 'Controls the entire cylindrical surface — combines circularity, straightness, and taper simultaneously.',
    zone: 'Two coaxial cylinders', datum: false,
    example: 'Bearing journal: ⌭ 0.03 mm — entire surface within two cylinders 0.03 mm apart.',
    note: 'Most comprehensive form control for cylinders.',
  },
  {
    id: 'straightness', cat: 'FORM', catColor: '#14b8a6', sym: '⏤', name: 'STRAIGHTNESS',
    desc: 'Controls how straight a line element or axis is. Each line element (or axis) must lie within the tolerance zone.',
    zone: 'Two parallel lines / Cylinder (for axis)', datum: false,
    example: 'Shaft axis straightness 0.05 mm — axis must lie within a cylinder Ø0.05 mm.',
    note: 'Can apply to surface lines or feature axes.',
  },
  {
    id: 'profile-line', cat: 'PROFILE', catColor: '#6366f1', sym: '⌒', name: 'PROFILE OF A LINE',
    desc: 'Controls the shape of a 2D cross-sectional profile. The profile must lie within a tolerance band offset equally on each side.',
    zone: 'Two offset curves (crescent zones)', datum: false,
    example: 'Cam follower profile: ⌒ 0.1 — each cross-section must match within 0.1 mm.',
    note: 'Can reference a datum for location.',
  },
  {
    id: 'profile-surface', cat: 'PROFILE', catColor: '#6366f1', sym: '⌓', name: 'PROFILE OF A SURFACE',
    desc: 'Controls the 3D shape of any surface. The entire surface must lie within a 3D tolerance zone.',
    zone: 'Two offset surfaces', datum: false,
    example: 'Turbine blade: ⌓ 0.05 A — entire surface within 0.05 mm offset zone.',
    note: 'Most powerful profile control.',
  },
  {
    id: 'perpendicularity', cat: 'ORIENTATION', catColor: '#f59e0b', sym: '⊾', name: 'PERPENDICULARITY',
    desc: 'Controls a surface or axis that must be exactly 90° to the datum. Orientation control — requires datum.',
    zone: 'Two parallel planes / Cylindrical zone', datum: true,
    example: 'Hole axis ⊾ 0.03 A — axis within Ø0.03 mm cylinder perpendicular to datum A.',
    note: 'Requires datum reference.',
  },
  {
    id: 'parallelism', cat: 'ORIENTATION', catColor: '#f59e0b', sym: '∥', name: 'PARALLELISM',
    desc: 'Controls a surface or axis that must be exactly parallel to the datum.',
    zone: 'Two parallel planes / Cylindrical zone', datum: true,
    example: 'Top surface ∥ 0.02 A — surface within two planes 0.02 mm apart, parallel to datum A.',
    note: 'Requires datum reference.',
  },
  {
    id: 'angularity', cat: 'ORIENTATION', catColor: '#f59e0b', sym: '∠', name: 'ANGULARITY',
    desc: 'Controls a surface or axis at a specified basic angle to the datum. The tolerance zone is parallel to the true angle.',
    zone: 'Two parallel planes at basic angle', datum: true,
    example: 'Inclined surface at 45° basic angle: ∠ 0.05 A — zone parallel to true 45° position.',
    note: 'Requires datum and basic angle dimension.',
  },
  {
    id: 'position', cat: 'LOCATION', catColor: '#ec4899', sym: '⊕', name: 'POSITION',
    desc: 'Controls the location of a feature relative to datums. The tolerance zone is cylindrical (Ø). Most widely used GD&T symbol.',
    zone: 'Cylindrical zone (Ø)', datum: true,
    example: 'Bolt hole pattern ⊕ Ø0.05 A|B|C — each hole center within Ø0.05 mm of true position.',
    note: 'Requires datum reference. Most common GD&T callout.',
  },
  {
    id: 'concentricity', cat: 'LOCATION', catColor: '#ec4899', sym: '◎', name: 'CONCENTRICITY',
    desc: 'Controls the median points of a feature (all mid-points of diametrically opposed surface elements) relative to a datum axis.',
    zone: 'Cylindrical zone coaxial with datum', datum: true,
    example: 'Inner bore ◎ 0.02 A — all median points within Ø0.02 cylinder coaxial with datum A.',
    note: 'Difficult to measure. Often replaced by Runout.',
  },
  {
    id: 'symmetry', cat: 'LOCATION', catColor: '#ec4899', sym: '⌯', name: 'SYMMETRY',
    desc: 'Controls the median plane of a feature relative to the datum median plane.',
    zone: 'Two parallel planes symmetric about datum', datum: true,
    example: 'Slot ⌯ 0.04 B — median plane of slot within 0.04 mm of datum B median plane.',
    note: 'Difficult to measure. Often replaced by Position.',
  },
  {
    id: 'circular-runout', cat: 'RUNOUT', catColor: '#f97316', sym: '↗', name: 'CIRCULAR RUNOUT',
    desc: 'At any single cross-section perpendicular to the datum axis, surface variation must not exceed tolerance during one full rotation.',
    zone: 'Annular zone at each cross-section', datum: true,
    example: 'Shaft surface ↗ 0.05 A — at any cross-section, total indicator movement ≤ 0.05 mm.',
    note: 'Measured one cross-section at a time.',
  },
  {
    id: 'total-runout', cat: 'RUNOUT', catColor: '#f97316', sym: '⇗', name: 'TOTAL RUNOUT',
    desc: 'Simultaneously controls the entire surface relative to the datum axis during full rotation and axial traverse.',
    zone: 'Cylindrical zone over entire surface', datum: true,
    example: 'Shaft ⇗ 0.1 A — entire surface within 0.1 mm total as dial traverses full length.',
    note: 'Controls circularity + straightness + taper simultaneously.',
  },
];

// ═══════════════════════════════════════════════════
// ALL 14 THREE.JS ANIMATED MODELS
// ═══════════════════════════════════════════════════

// 1 — FLATNESS
function FlatnessModel() {
  const meshRef = useRef<THREE.Mesh>(null!);
  useFrame(({ clock }) => {
    if (meshRef.current) {
      meshRef.current.position.y = Math.sin(clock.elapsedTime * 0.7) * 0.08;
    }
  });
  return (
    <group>
      <mesh ref={meshRef} castShadow receiveShadow>
        <boxGeometry args={[3.5, 0.18, 2.2]} />
        <RealisticMetal color="#64748b" />
      </mesh>
      {/* Upper tolerance plane */}
      <mesh position={[0, 0.28, 0]}>
        <boxGeometry args={[3.7, 0.012, 2.4]} />
        <meshStandardMaterial color="#14b8a6" transparent opacity={0.5} />
      </mesh>
      {/* Lower tolerance plane */}
      <mesh position={[0, -0.28, 0]}>
        <boxGeometry args={[3.7, 0.012, 2.4]} />
        <meshStandardMaterial color="#14b8a6" transparent opacity={0.5} />
      </mesh>
      <Line points={[[-1.9, 0.28, 1.3], [1.9, 0.28, 1.3]]} color="#14b8a6" lineWidth={2} />
      <Line points={[[-1.9, -0.28, 1.3], [1.9, -0.28, 1.3]]} color="#14b8a6" lineWidth={2} />
      <Text position={[0, 0.55, 0]} fontSize={0.2} color="#14b8a6" font={undefined}>⏥ FLATNESS  0.02 mm</Text>
      <Text position={[-2.0, 0, 0]} fontSize={0.14} color="#94a3b8" font={undefined}>DATUM A</Text>
    </group>
  );
}

// 2 — CIRCULARITY
function CircularityModel() {
  const shaftRef = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    if (shaftRef.current) shaftRef.current.rotation.y = clock.elapsedTime * 1.2;
  });
  return (
    <group>
      <group ref={shaftRef}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.6, 0.6, 3, 32]} />
          <RealisticMetal color="#64748b" />
        </mesh>
      </group>
      {/* Cross-section rings at mid-point */}
      <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.6, 0.01, 8, 64]} />
        <meshStandardMaterial color="#14b8a6" />
      </mesh>
      {/* Outer tolerance ring */}
      <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.65, 0.008, 8, 64]} />
        <meshStandardMaterial color="#14b8a6" transparent opacity={0.5} />
      </mesh>
      {/* Inner tolerance ring */}
      <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.55, 0.008, 8, 64]} />
        <meshStandardMaterial color="#14b8a6" transparent opacity={0.5} />
      </mesh>
      <Text position={[0, 2.1, 0]} fontSize={0.2} color="#14b8a6" font={undefined}>○ CIRCULARITY  0.01 mm</Text>
      <Text position={[0, -2.1, 0]} fontSize={0.14} color="#94a3b8" font={undefined}>Any cross-section — 2 concentric circles</Text>
    </group>
  );
}

// 3 — CYLINDRICITY
function CylindricityModel() {
  const ref = useRef<THREE.Mesh>(null!);
  useFrame(({ clock }) => { if (ref.current) ref.current.rotation.y = clock.elapsedTime * 0.6; });
  return (
    <group>
      <mesh ref={ref} castShadow receiveShadow>
        <cylinderGeometry args={[0.55, 0.55, 3.2, 40]} />
        <RealisticMetal color="#64748b" />
      </mesh>
      {/* Outer tolerance cylinder */}
      <mesh>
        <cylinderGeometry args={[0.65, 0.65, 3.4, 40]} />
        <meshStandardMaterial color="#14b8a6" transparent opacity={0.12} wireframe />
      </mesh>
      {/* Inner tolerance cylinder */}
      <mesh>
        <cylinderGeometry args={[0.45, 0.45, 3.4, 40]} />
        <meshStandardMaterial color="#6366f1" transparent opacity={0.08} wireframe />
      </mesh>
      <Text position={[0, 2.2, 0]} fontSize={0.2} color="#14b8a6" font={undefined}>⌭ CYLINDRICITY  0.03 mm</Text>
      <Text position={[0, -2.2, 0]} fontSize={0.14} color="#94a3b8" font={undefined}>Two coaxial cylinders — circularity + straightness + taper</Text>
    </group>
  );
}

// 4 — STRAIGHTNESS
function StraightnessModel() {
  const t = useRef(0);
  useFrame(({ clock }) => {
    t.current = clock.elapsedTime;
  });
  // Use a custom curve for the wavy shaft
  const curve = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const x = (i / 40) * 4 - 2;
      const y = Math.sin((i / 40) * Math.PI * 2) * 0.14;
      pts.push(new THREE.Vector3(x, y, 0));
    }
    return new THREE.CatmullRomCurve3(pts);
  }, []);
  return (
    <group>
      {/* Wavy shaft line */}
      <Line
        points={curve.getPoints(60).map((p) => [p.x, p.y, p.z] as [number, number, number])}
        color="#64748b"
        lineWidth={10}
      />
      {/* Upper tolerance line */}
      <Line points={[[-2, 0.18, 0], [2, 0.18, 0]]} color="#14b8a6" lineWidth={2} dashed dashScale={10} />
      {/* Lower tolerance line */}
      <Line points={[[-2, -0.18, 0], [2, -0.18, 0]]} color="#14b8a6" lineWidth={2} dashed dashScale={10} />
      {/* Perfect axis */}
      <Line points={[[-2.2, 0, 0], [2.2, 0, 0]]} color="#f59e0b" lineWidth={1} dashed dashScale={15} />
      <Text position={[0, 0.6, 0]} fontSize={0.2} color="#14b8a6" font={undefined}>⏤ STRAIGHTNESS  0.05 mm</Text>
      <Text position={[0, -0.6, 0]} fontSize={0.14} color="#94a3b8" font={undefined}>Actual axis must lie within tolerance zone</Text>
      <Text position={[2.3, 0.05, 0]} fontSize={0.13} color="#f59e0b" font={undefined}>TRUE AXIS</Text>
    </group>
  );
}

// 5 — PROFILE OF A LINE
function ProfileLineModel() {
  const profilePts: [number, number, number][] = useMemo(() => {
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 50; i++) {
      const x = (i / 50) * 4 - 2;
      const y = Math.sin((i / 50) * Math.PI * 2.5) * 0.5 + Math.sin((i / 50) * Math.PI * 5) * 0.18;
      pts.push([x, y, 0]);
    }
    return pts;
  }, []);
  const upperPts: [number, number, number][] = profilePts.map(([x, y, z]) => [x, y + 0.18, z]);
  const lowerPts: [number, number, number][] = profilePts.map(([x, y, z]) => [x, y - 0.18, z]);
  const ref = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = Math.sin(clock.elapsedTime * 0.4) * 0.3;
  });
  return (
    <group ref={ref}>
      <Line points={profilePts} color="#64748b" lineWidth={8} />
      <Line points={upperPts} color="#6366f1" lineWidth={2} />
      <Line points={lowerPts} color="#6366f1" lineWidth={2} />
      <Text position={[0, 1.2, 0]} fontSize={0.2} color="#6366f1" font={undefined}>⌒ PROFILE OF A LINE  0.1 mm</Text>
      <Text position={[0, -1.0, 0]} fontSize={0.14} color="#94a3b8" font={undefined}>Purple lines = tolerance band (bilateral)</Text>
    </group>
  );
}

// 6 — PROFILE OF A SURFACE
function ProfileSurfaceModel() {
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(3.5, 2.5, 30, 20);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      pos.setZ(i, Math.sin(x * 1.5) * 0.2 + Math.sin(y * 2) * 0.15);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);
  const ref = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.x = Math.sin(clock.elapsedTime * 0.4) * 0.2 + 0.3;
  });
  return (
    <group ref={ref}>
      {/* Actual surface */}
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshPhysicalMaterial color="#64748b" metalness={0.6} roughness={0.35} clearcoat={0.25} envMapIntensity={1.2} side={THREE.DoubleSide} />
      </mesh>
      {/* Offset upper tolerance surface */}
      <mesh>
        <planeGeometry args={[3.7, 2.7, 1, 1]} />
        <meshStandardMaterial color="#6366f1" transparent opacity={0.15} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[0, 0, 0]} position={[0, 0, -0.18]}>
        <planeGeometry args={[3.7, 2.7, 1, 1]} />
        <meshStandardMaterial color="#6366f1" transparent opacity={0.15} side={THREE.DoubleSide} />
      </mesh>
      <Text position={[0, 1.7, 0.3]} fontSize={0.2} color="#6366f1" font={undefined}>⌓ PROFILE OF A SURFACE</Text>
    </group>
  );
}

// 7 — PERPENDICULARITY
function PerpendicularityModel() {
  const axisRef = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    if (axisRef.current) {
      axisRef.current.rotation.z = Math.sin(clock.elapsedTime * 0.7) * 0.1;
    }
  });
  return (
    <group>
      {/* Datum A — horizontal base */}
      <mesh position={[0, -1.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[4, 0.22, 1.8]} />
        <RealisticMetal color="#334155" roughness={0.4} metalness={0.7} />
      </mesh>
      <Text position={[-2.2, -1.2, 0]} fontSize={0.18} color="#f59e0b" font={undefined}>DATUM A</Text>
      {/* Axis / shaft */}
      <group ref={axisRef} position={[0, -0.1, 0]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.18, 0.18, 2.4, 24]} />
          <RealisticMetal color="#14b8a6" roughness={0.2} metalness={0.8} />
        </mesh>
        {/* Tolerance zone */}
        <mesh>
          <cylinderGeometry args={[0.3, 0.3, 2.5, 24]} />
          <meshStandardMaterial color="#6366f1" transparent opacity={0.13} wireframe />
        </mesh>
      </group>
      {/* 90° indicator line */}
      <Line points={[[0, -1.1, 0], [0.35, -1.1, 0], [0.35, -0.75, 0]]} color="#f59e0b" lineWidth={2} />
      <Text position={[0, 1.5, 0]} fontSize={0.2} color="#14b8a6" font={undefined}>⊾ PERPENDICULARITY  0.03 A</Text>
    </group>
  );
}

// 8 — PARALLELISM
function ParallelismModel() {
  const topRef = useRef<THREE.Mesh>(null!);
  useFrame(({ clock }) => {
    if (topRef.current) {
      topRef.current.rotation.z = Math.sin(clock.elapsedTime * 0.6) * 0.08;
    }
  });
  return (
    <group>
      {/* Datum surface — bottom */}
      <mesh position={[0, -1.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.6, 0.22, 1.8]} />
        <RealisticMetal color="#334155" roughness={0.4} metalness={0.7} />
      </mesh>
      <Text position={[-2.0, -1.0, 0]} fontSize={0.18} color="#f59e0b" font={undefined}>DATUM A</Text>
      {/* Measured surface — top with tilt */}
      <mesh ref={topRef} position={[0, 0.8, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.6, 0.22, 1.8]} />
        <RealisticMetal color="#14b8a6" roughness={0.3} metalness={0.7} />
      </mesh>
      {/* Tolerance zone planes */}
      <mesh position={[0, 1.14, 0]}>
        <boxGeometry args={[3.8, 0.012, 2.0]} />
        <meshStandardMaterial color="#6366f1" transparent opacity={0.4} />
      </mesh>
      <mesh position={[0, 0.44, 0]}>
        <boxGeometry args={[3.8, 0.012, 2.0]} />
        <meshStandardMaterial color="#6366f1" transparent opacity={0.4} />
      </mesh>
      <Text position={[0, 1.8, 0]} fontSize={0.2} color="#f59e0b" font={undefined}>∥ PARALLELISM  0.02 A</Text>
    </group>
  );
}

// 9 — ANGULARITY
function AngularityModel() {
  const surfRef = useRef<THREE.Mesh>(null!);
  const [angle, setAngle] = useState(45);
  useFrame(({ clock }) => {
    const a = 30 + Math.abs(Math.sin(clock.elapsedTime * 0.3)) * 45;
    setAngle(Math.round(a));
    if (surfRef.current) surfRef.current.rotation.z = (a * Math.PI) / 180;
  });
  const rad = (angle * Math.PI) / 180;
  return (
    <group>
      {/* Datum A — base */}
      <mesh position={[0, -1.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[4, 0.22, 1.8]} />
        <RealisticMetal color="#334155" roughness={0.4} metalness={0.7} />
      </mesh>
      <Text position={[-2.1, -1.2, 0]} fontSize={0.18} color="#f59e0b" font={undefined}>DATUM A</Text>
      {/* Angled surface */}
      <mesh ref={surfRef} position={[-0.5, -0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.4, 0.18, 1.6]} />
        <RealisticMetal color="#14b8a6" roughness={0.3} metalness={0.7} />
      </mesh>
      {/* Angle arc indicator */}
      <mesh position={[0, -1.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.55, 0.018, 8, 32, rad]} />
        <meshStandardMaterial color="#f97316" />
      </mesh>
      <Text position={[0.5, -0.6, 0]} fontSize={0.18} color="#f97316" font={undefined}>{angle}°</Text>
      <Text position={[0, 1.8, 0]} fontSize={0.2} color="#f59e0b" font={undefined}>∠ ANGULARITY  0.05 A</Text>
      <Text position={[0, -2.0, 0]} fontSize={0.14} color="#94a3b8" font={undefined}>Basic angle animating 30°→75°</Text>
    </group>
  );
}

// 10 — POSITION
function PositionModel() {
  const holeRef = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    if (holeRef.current) {
      holeRef.current.position.x = Math.sin(clock.elapsedTime * 0.9) * 0.22;
      holeRef.current.position.z = Math.cos(clock.elapsedTime * 0.9) * 0.18;
    }
  });
  return (
    <group>
      {/* Base plate */}
      <mesh position={[0, 0, -0.18]} castShadow receiveShadow>
        <boxGeometry args={[4, 3, 0.25]} />
        <RealisticMetal color="#1e293b" roughness={0.5} metalness={0.5} />
      </mesh>
      {/* True position marker */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[0.38, 0.38, 0.06, 32]} />
        <meshStandardMaterial color="#14b8a6" transparent opacity={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.04]}>
        <cylinderGeometry args={[0.055, 0.055, 0.06, 16]} />
        <meshStandardMaterial color="#14b8a6" />
      </mesh>
      {/* Actual hole position — orbiting */}
      <group ref={holeRef}>
        <mesh position={[0, 0, 0.04]}>
          <cylinderGeometry args={[0.13, 0.13, 0.08, 32]} />
          <meshStandardMaterial color="#ec4899" />
        </mesh>
      </group>
      {/* Tolerance zone ring */}
      <mesh position={[0, 0, 0.01]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.38, 0.016, 8, 64]} />
        <meshStandardMaterial color="#14b8a6" transparent opacity={0.6} />
      </mesh>
      <Text position={[0, 1.8, 0]} fontSize={0.2} color="#ec4899" font={undefined}>⊕ POSITION  Ø0.05 A|B|C</Text>
      <Text position={[0, -1.8, 0]} fontSize={0.14} color="#94a3b8" font={undefined}>Pink = actual hole orbiting true position</Text>
    </group>
  );
}

// 11 — CONCENTRICITY
function ConcentricityModel() {
  const innerRef = useRef<THREE.Mesh>(null!);
  useFrame(({ clock }) => {
    if (innerRef.current) {
      innerRef.current.position.x = Math.sin(clock.elapsedTime * 0.8) * 0.08;
      innerRef.current.position.z = Math.cos(clock.elapsedTime * 0.8) * 0.06;
      innerRef.current.rotation.y = clock.elapsedTime * 0.4;
    }
  });
  return (
    <group>
      {/* Datum axis (outer cylinder) */}
      <mesh>
        <cylinderGeometry args={[1.0, 1.0, 3, 40]} />
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.4} transparent opacity={0.7} />
      </mesh>
      {/* Datum axis line */}
      <Line points={[[0, -1.8, 0], [0, 1.8, 0]]} color="#f59e0b" lineWidth={2} />
      <Text position={[1.3, 1.5, 0]} fontSize={0.16} color="#f59e0b" font={undefined}>DATUM AXIS A</Text>
      {/* Inner bore — slightly off-center */}
      <mesh ref={innerRef} castShadow receiveShadow>
        <cylinderGeometry args={[0.48, 0.48, 3.2, 32]} />
        <RealisticMetal color="#ec4899" roughness={0.2} metalness={0.8} />
      </mesh>
      {/* Tolerance zone */}
      <mesh>
        <cylinderGeometry args={[0.1, 0.1, 3.2, 32]} />
        <meshStandardMaterial color="#ec4899" transparent opacity={0.2} wireframe />
      </mesh>
      <Text position={[0, 2.2, 0]} fontSize={0.2} color="#ec4899" font={undefined}>◎ CONCENTRICITY  0.02 A</Text>
    </group>
  );
}

// 12 — SYMMETRY
function SymmetryModel() {
  const slotRef = useRef<THREE.Mesh>(null!);
  useFrame(({ clock }) => {
    if (slotRef.current) {
      slotRef.current.position.x = Math.sin(clock.elapsedTime * 0.8) * 0.12;
    }
  });
  return (
    <group>
      {/* Main block */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[3.5, 2.0, 1.2]} />
        <RealisticMetal color="#334155" roughness={0.5} metalness={0.6} />
      </mesh>
      {/* Datum median plane */}
      <mesh>
        <boxGeometry args={[3.7, 2.2, 0.01]} />
        <meshStandardMaterial color="#f59e0b" transparent opacity={0.25} />
      </mesh>
      <Text position={[2.2, 1.2, 0]} fontSize={0.16} color="#f59e0b" font={undefined}>DATUM B</Text>
      {/* Slot (moving) */}
      <mesh ref={slotRef} position={[0, 0, 0.61]} castShadow receiveShadow>
        <boxGeometry args={[0.7, 1.8, 0.25]} />
        <RealisticMetal color="#ec4899" roughness={0.3} metalness={0.7} />
      </mesh>
      {/* Tolerance zone planes */}
      <mesh position={[0.12, 0, 0.61]}>
        <boxGeometry args={[0.01, 2.0, 0.3]} />
        <meshStandardMaterial color="#6366f1" transparent opacity={0.4} />
      </mesh>
      <mesh position={[-0.12, 0, 0.61]}>
        <boxGeometry args={[0.01, 2.0, 0.3]} />
        <meshStandardMaterial color="#6366f1" transparent opacity={0.4} />
      </mesh>
      <Text position={[0, 1.4, 0.6]} fontSize={0.18} color="#ec4899" font={undefined}>⌯ SYMMETRY  0.04 B</Text>
    </group>
  );
}

// 13 — CIRCULAR RUNOUT
function CircularRunoutModel() {
  const shaftRef = useRef<THREE.Group>(null!);
  const dialRef = useRef<THREE.Mesh>(null!);
  const angle = useRef(0);
  useFrame((_, delta) => {
    angle.current += delta * 2;
    if (shaftRef.current) {
      shaftRef.current.rotation.y = angle.current;
      // Eccentricity wobble
      shaftRef.current.position.x = Math.cos(angle.current) * 0.06;
      shaftRef.current.position.z = Math.sin(angle.current) * 0.06;
    }
    if (dialRef.current) {
      dialRef.current.rotation.z = Math.sin(angle.current) * 0.5;
    }
  });
  return (
    <group>
      {/* Datum axis */}
      <Line points={[[-2.5, 0, 0], [2.5, 0, 0]]} color="#f59e0b" lineWidth={2} dashed dashScale={8} />
      <Text position={[-2.8, 0.2, 0]} fontSize={0.15} color="#f59e0b" font={undefined}>DATUM A</Text>
      {/* Rotating shaft */}
      <group ref={shaftRef}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
          <cylinderGeometry args={[0.42, 0.42, 4.0, 32]} />
          <RealisticMetal color="#64748b" />
        </mesh>
      </group>
      {/* Measurement indicator at single cross-section */}
      <mesh position={[0, 0.85, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.55, 12]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <mesh ref={dialRef} position={[0, 0.85, 0]}>
        <boxGeometry args={[0.025, 0.3, 0.025]} />
        <meshStandardMaterial color="#f97316" />
      </mesh>
      {/* Cross-section ring */}
      <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.42, 0.015, 8, 64]} />
        <meshStandardMaterial color="#f97316" transparent opacity={0.7} />
      </mesh>
      <Text position={[0, 2.1, 0]} fontSize={0.2} color="#f97316" font={undefined}>↗ CIRCULAR RUNOUT  0.05 A</Text>
      <Text position={[0, -1.6, 0]} fontSize={0.13} color="#94a3b8" font={undefined}>Single cross-section — dial indicator</Text>
    </group>
  );
}

// 14 — TOTAL RUNOUT
function TotalRunoutModel() {
  const shaftRef = useRef<THREE.Group>(null!);
  const dialGroupRef = useRef<THREE.Group>(null!);
  const dialRef = useRef<THREE.Mesh>(null!);
  const angle = useRef(0);
  const traverse = useRef(0);
  useFrame((_, delta) => {
    angle.current += delta * 2.2;
    traverse.current += delta * 0.6;
    if (shaftRef.current) {
      shaftRef.current.rotation.y = angle.current;
      shaftRef.current.position.x = Math.cos(angle.current) * 0.08;
    }
    if (dialGroupRef.current) {
      // Traverse dial along shaft
      dialGroupRef.current.position.z = Math.sin(traverse.current) * 1.8;
    }
    if (dialRef.current) {
      dialRef.current.rotation.z = Math.sin(angle.current) * 0.6;
    }
  });
  return (
    <group>
      <Line points={[[-2.5, 0, 0], [2.5, 0, 0]]} color="#f59e0b" lineWidth={2} dashed dashScale={8} />
      <Text position={[-2.8, 0.2, 0]} fontSize={0.15} color="#f59e0b" font={undefined}>DATUM A</Text>
      {/* Rotating shaft */}
      <group ref={shaftRef}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
          <cylinderGeometry args={[0.42, 0.42, 4.2, 32]} />
          <RealisticMetal color="#64748b" />
        </mesh>
      </group>
      {/* Traversing dial indicator group */}
      <group ref={dialGroupRef} position={[0, 0.85, 0]}>
        <mesh>
          <cylinderGeometry args={[0.1, 0.1, 0.55, 12]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
        <mesh ref={dialRef}>
          <boxGeometry args={[0.025, 0.3, 0.025]} />
          <meshStandardMaterial color="#f97316" />
        </mesh>
      </group>
      {/* Tolerance zone cylinder */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.55, 0.55, 4.4, 32]} />
        <meshStandardMaterial color="#f97316" transparent opacity={0.1} wireframe />
      </mesh>
      <Text position={[0, 2.1, 0]} fontSize={0.2} color="#f97316" font={undefined}>⇗ TOTAL RUNOUT  0.1 A</Text>
      <Text position={[0, -1.6, 0]} fontSize={0.13} color="#94a3b8" font={undefined}>Dial traverses entire surface length</Text>
    </group>
  );
}

// ═══════════════════════════════════════════════════
// MODEL ROUTER
// ═══════════════════════════════════════════════════
function GdtModel({ id }: { id: string }) {
  switch (id) {
    case 'flatness': return <FlatnessModel />;
    case 'circularity': return <CircularityModel />;
    case 'cylindricity': return <CylindricityModel />;
    case 'straightness': return <StraightnessModel />;
    case 'profile-line': return <ProfileLineModel />;
    case 'profile-surface': return <ProfileSurfaceModel />;
    case 'perpendicularity': return <PerpendicularityModel />;
    case 'parallelism': return <ParallelismModel />;
    case 'angularity': return <AngularityModel />;
    case 'position': return <PositionModel />;
    case 'concentricity': return <ConcentricityModel />;
    case 'symmetry': return <SymmetryModel />;
    case 'circular-runout': return <CircularRunoutModel />;
    case 'total-runout': return <TotalRunoutModel />;
    default: return <FlatnessModel />;
  }
}

// ═══════════════════════════════════════════════════
// 3D VIEWER
// ═══════════════════════════════════════════════════
function Viewer3D({ id }: { id: string }) {
  const isFlatness = id === 'flatness';
  const isCircularity = id === 'circularity';
  const isCylindricity = id === 'cylindricity';
  const isStraightness = id === 'straightness';
  const isProfileLine = id === 'profile-line';
  const isProfileSurface = id === 'profile-surface';
  const isPerpendicularity = id === 'perpendicularity';
  const isParallelism = id === 'parallelism';
  const isAngularity = id === 'angularity';
  const isPosition = id === 'position';
  const isConcentricity = id === 'concentricity';
  const isSymmetry = id === 'symmetry';
  const isCircularRunout = id === 'circular-runout';
  const isTotalRunout = id === 'total-runout';
  const [flatnessMode, setFlatnessMode] = useState<'video' | '3d'>('video');
  const [circularityMode, setCircularityMode] = useState<'video' | '3d'>('video');
  const [cylindricityMode, setCylindricityMode] = useState<'video' | '3d'>('video');
  const [straightnessMode, setStraightnessMode] = useState<'video' | '3d'>('video');
  const [profileLineMode, setProfileLineMode] = useState<'video' | '3d'>('video');
  const [profileSurfaceMode, setProfileSurfaceMode] = useState<'video' | '3d'>('video');
  const [perpendicularityMode, setPerpendicularityMode] = useState<'video' | '3d'>('video');
  const [parallelismMode, setParallelismMode] = useState<'video' | '3d'>('video');
  const [angularityMode, setAngularityMode] = useState<'video' | '3d'>('video');
  const [positionMode, setPositionMode] = useState<'video' | '3d'>('video');
  const [concentricityMode, setConcentricityMode] = useState<'video' | '3d'>('video');
  const [symmetryMode, setSymmetryMode] = useState<'video' | '3d'>('video');
  const [circularRunoutMode, setCircularRunoutMode] = useState<'video' | '3d'>('video');
  const [totalRunoutMode, setTotalRunoutMode] = useState<'video' | '3d'>('video');

  if (isFlatness && flatnessMode === 'video') {
    return (
      <div className="w-full h-full rounded-2xl overflow-hidden border border-border bg-[#040810] relative">
        <FlatnessVideoPlayer
          className="w-full h-full rounded-2xl"
          onSwitchTo3d={() => setFlatnessMode('3d')}
          show3dToggle={true}
        />
      </div>
    );
  }

  if (isCircularity && circularityMode === 'video') {
    return (
      <div className="w-full h-full rounded-2xl overflow-hidden border border-border bg-[#040810] relative">
        <CircularityVideoPlayer
          className="w-full h-full rounded-2xl"
          onSwitchTo3d={() => setCircularityMode('3d')}
          show3dToggle={true}
        />
      </div>
    );
  }

  if (isCylindricity && cylindricityMode === 'video') {
    return (
      <div className="w-full h-full rounded-2xl overflow-hidden border border-border bg-[#040810] relative">
        <CylindricityVideoPlayer
          className="w-full h-full rounded-2xl"
          onSwitchTo3d={() => setCylindricityMode('3d')}
          show3dToggle={true}
        />
      </div>
    );
  }

  if (isStraightness && straightnessMode === 'video') {
    return (
      <div className="w-full h-full rounded-2xl overflow-hidden border border-border bg-[#040810] relative">
        <StraightnessVideoPlayer
          className="w-full h-full rounded-2xl"
          onSwitchTo3d={() => setStraightnessMode('3d')}
          show3dToggle={true}
        />
      </div>
    );
  }

  if (isProfileLine && profileLineMode === 'video') {
    return (
      <div className="w-full h-full rounded-2xl overflow-hidden border border-border bg-[#040810] relative">
        <ProfileLineVideoPlayer
          className="w-full h-full rounded-2xl"
          onSwitchTo3d={() => setProfileLineMode('3d')}
          show3dToggle={true}
        />
      </div>
    );
  }

  if (isProfileSurface && profileSurfaceMode === 'video') {
    return (
      <div className="w-full h-full rounded-2xl overflow-hidden border border-border bg-[#040810] relative">
        <ProfileSurfaceVideoPlayer
          className="w-full h-full rounded-2xl"
          onSwitchTo3d={() => setProfileSurfaceMode('3d')}
          show3dToggle={true}
        />
      </div>
    );
  }

  if (isPerpendicularity && perpendicularityMode === 'video') {
    return (
      <div className="w-full h-full rounded-2xl overflow-hidden border border-border bg-[#040810] relative">
        <PerpendicularityVideoPlayer
          className="w-full h-full rounded-2xl"
          onSwitchTo3d={() => setPerpendicularityMode('3d')}
          show3dToggle={true}
        />
      </div>
    );
  }

  if (isParallelism && parallelismMode === 'video') {
    return (
      <div className="w-full h-full rounded-2xl overflow-hidden border border-border bg-[#040810] relative">
        <ParallelismVideoPlayer
          className="w-full h-full rounded-2xl"
          onSwitchTo3d={() => setParallelismMode('3d')}
          show3dToggle={true}
        />
      </div>
    );
  }

  if (isCircularRunout && circularRunoutMode === 'video') {
    return (
      <div className="w-full h-full rounded-2xl overflow-hidden border border-border bg-[#040810] relative">
        <CircularRunoutVideoPlayer
          className="w-full h-full rounded-2xl"
          onSwitchTo3d={() => setCircularRunoutMode('3d')}
          show3dToggle={true}
        />
      </div>
    );
  }

  if (isAngularity && angularityMode === 'video') {
    return (
      <div className="w-full h-full rounded-2xl overflow-hidden border border-border bg-[#040810] relative">
        <AngularityVideoPlayer
          className="w-full h-full rounded-2xl"
          onSwitchTo3d={() => setAngularityMode('3d')}
          show3dToggle={true}
        />
      </div>
    );
  }

  if (isPosition && positionMode === 'video') {
    return (
      <div className="w-full h-full rounded-2xl overflow-hidden border border-border bg-[#040810] relative">
        <PositionVideoPlayer
          className="w-full h-full rounded-2xl"
          onSwitchTo3d={() => setPositionMode('3d')}
          show3dToggle={true}
        />
      </div>
    );
  }

  if (isConcentricity && concentricityMode === 'video') {
    return (
      <div className="w-full h-full rounded-2xl overflow-hidden border border-border bg-[#040810] relative">
        <ConcentricityVideoPlayer
          className="w-full h-full rounded-2xl"
          onSwitchTo3d={() => setConcentricityMode('3d')}
          show3dToggle={true}
        />
      </div>
    );
  }

  if (isSymmetry && symmetryMode === 'video') {
    return (
      <div className="w-full h-full rounded-2xl overflow-hidden border border-border bg-[#040810] relative">
        <SymmetryVideoPlayer
          className="w-full h-full rounded-2xl"
          onSwitchTo3d={() => setSymmetryMode('3d')}
          show3dToggle={true}
        />
      </div>
    );
  }

  if (isTotalRunout && totalRunoutMode === 'video') {
    return (
      <div className="w-full h-full rounded-2xl overflow-hidden border border-border bg-[#040810] relative">
        <TotalRunoutVideoPlayer
          className="w-full h-full rounded-2xl"
          onSwitchTo3d={() => setTotalRunoutMode('3d')}
          show3dToggle={true}
        />
      </div>
    );
  }

  return (
    <div className="w-full h-full rounded-2xl overflow-hidden border border-border bg-[#040810] relative">
      {isFlatness && (
        <button
          onClick={() => setFlatnessMode('video')}
          className="absolute top-3 right-3 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-500/90 hover:bg-teal-400 text-slate-950 text-xs font-bold shadow-lg shadow-teal-500/30 transition backdrop-blur-md"
        >
          <span>🎥</span>
          <span>Watch Industrial Video</span>
        </button>
      )}
      {isCircularity && (
        <button
          onClick={() => setCircularityMode('video')}
          className="absolute top-3 right-3 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-500/90 hover:bg-teal-400 text-slate-950 text-xs font-bold shadow-lg shadow-teal-500/30 transition backdrop-blur-md"
        >
          <span>🎥</span>
          <span>Watch Industrial Video</span>
        </button>
      )}
      {isCylindricity && (
        <button
          onClick={() => setCylindricityMode('video')}
          className="absolute top-3 right-3 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-500/90 hover:bg-teal-400 text-slate-950 text-xs font-bold shadow-lg shadow-teal-500/30 transition backdrop-blur-md"
        >
          <span>🎥</span>
          <span>Watch Industrial Video</span>
        </button>
      )}
      {isStraightness && (
        <button
          onClick={() => setStraightnessMode('video')}
          className="absolute top-3 right-3 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-500/90 hover:bg-teal-400 text-slate-950 text-xs font-bold shadow-lg shadow-teal-500/30 transition backdrop-blur-md"
        >
          <span>🎥</span>
          <span>Watch Industrial Video</span>
        </button>
      )}
      {isProfileLine && (
        <button
          onClick={() => setProfileLineMode('video')}
          className="absolute top-3 right-3 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-500/90 hover:bg-indigo-400 text-white text-xs font-bold shadow-lg shadow-indigo-500/30 transition backdrop-blur-md"
        >
          <span>🎥</span>
          <span>Watch Industrial Video</span>
        </button>
      )}
      {isProfileSurface && (
        <button
          onClick={() => setProfileSurfaceMode('video')}
          className="absolute top-3 right-3 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-500/90 hover:bg-indigo-400 text-white text-xs font-bold shadow-lg shadow-indigo-500/30 transition backdrop-blur-md"
        >
          <span>🎥</span>
          <span>Watch Industrial Video</span>
        </button>
      )}
      {isPerpendicularity && (
        <button
          onClick={() => setPerpendicularityMode('video')}
          className="absolute top-3 right-3 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/90 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-lg shadow-amber-500/30 transition backdrop-blur-md"
        >
          <span>🎥</span>
          <span>Watch Industrial Video</span>
        </button>
      )}
      {isParallelism && (
        <button
          onClick={() => setParallelismMode('video')}
          className="absolute top-3 right-3 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/90 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-lg shadow-amber-500/30 transition backdrop-blur-md"
        >
          <span>🎥</span>
          <span>Watch Industrial Video</span>
        </button>
      )}
      {isAngularity && (
        <button
          onClick={() => setAngularityMode('video')}
          className="absolute top-3 right-3 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/90 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-lg shadow-amber-500/30 transition backdrop-blur-md"
        >
          <span>🎥</span>
          <span>Watch Industrial Video</span>
        </button>
      )}
      {isPosition && (
        <button
          onClick={() => setPositionMode('video')}
          className="absolute top-3 right-3 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-pink-500/90 hover:bg-pink-400 text-white text-xs font-bold shadow-lg shadow-pink-500/30 transition backdrop-blur-md"
        >
          <span>🎥</span>
          <span>Watch Industrial Video</span>
        </button>
      )}
      {isConcentricity && (
        <button
          onClick={() => setConcentricityMode('video')}
          className="absolute top-3 right-3 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-pink-500/90 hover:bg-pink-400 text-white text-xs font-bold shadow-lg shadow-pink-500/30 transition backdrop-blur-md"
        >
          <span>🎥</span>
          <span>Watch Industrial Video</span>
        </button>
      )}
      {isSymmetry && (
        <button
          onClick={() => setSymmetryMode('video')}
          className="absolute top-3 right-3 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-pink-500/90 hover:bg-pink-400 text-white text-xs font-bold shadow-lg shadow-pink-500/30 transition backdrop-blur-md"
        >
          <span>🎥</span>
          <span>Watch Industrial Video</span>
        </button>
      )}
      {isTotalRunout && (
        <button
          onClick={() => setTotalRunoutMode('video')}
          className="absolute top-3 right-3 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-500/90 hover:bg-orange-400 text-white text-xs font-bold shadow-lg shadow-orange-500/30 transition backdrop-blur-md"
        >
          <span>🎥</span>
          <span>Watch Industrial Video</span>
        </button>
      )}
      <Canvas camera={{ position: [3.5, 2.5, 4.5], fov: 45 }} shadows gl={{ antialias: true }}>
        <ambientLight intensity={0.3} />
        <directionalLight
          position={[6, 10, 6]}
          intensity={1.6}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-5}
          shadow-camera-right={5}
          shadow-camera-top={5}
          shadow-camera-bottom={-5}
        />
        <pointLight position={[-5, 5, -5]} intensity={0.5} color="#2563EB" />
        <pointLight position={[5, -3, 5]} intensity={0.25} color="#4F46E5" />
        <Suspense fallback={null}>
          <Environment preset="warehouse" />
          <GdtModel id={id} />
        </Suspense>
        <ContactShadows position={[0, -1.95, 0]} opacity={0.5} scale={12} blur={2.2} far={3} color="#000000" />
        <OrbitControls makeDefault enablePan enableZoom enableRotate autoRotate={false} />
        <gridHelper args={[10, 20, '#1e293b', '#0f172a']} />
      </Canvas>
      <div className="absolute top-3 left-3 text-[10px] font-mono text-blue-300 bg-slate-900/85 px-2.5 py-1 rounded-lg border border-slate-700 backdrop-blur">
        LIVE 3D · DRAG TO ORBIT · SCROLL TO ZOOM
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════
// PRACTICE QUIZ
// ═══════════════════════════════════════════════════
const QUIZ: { q: string; a: boolean; exp: string }[] = [
  { q: 'Flatness requires a datum reference.', a: false, exp: 'FALSE. Flatness is a FORM control. It only controls the surface relative to itself — no datum needed.' },
  { q: 'True position tolerance can be specified as a diametral (Ø) zone.', a: true, exp: 'YES. Position uses a cylindrical (Ø) tolerance zone, which is more mathematically precise than a square zone.' },
  { q: 'Total runout controls only a single cross-section of a rotating part.', a: false, exp: 'FALSE. Total runout controls the ENTIRE surface simultaneously. Circular runout controls single cross-sections.' },
  { q: 'Perpendicularity requires a datum reference.', a: true, exp: 'YES. Perpendicularity is an ORIENTATION control and must reference a datum to define what "90°" means.' },
  { q: 'Cylindricity is a combination of circularity, straightness, and taper control.', a: true, exp: 'YES. Cylindricity is the most comprehensive FORM control for cylindrical surfaces.' },
  { q: 'Concentricity is easy to measure with standard CMM tools.', a: false, exp: 'FALSE. Concentricity requires finding median points of opposed elements — very difficult. Runout is usually used instead.' },
  { q: 'Angularity requires both a datum and a basic angle dimension.', a: true, exp: 'YES. The basic angle must be stated on the drawing and the datum must be identified.' },
  { q: 'Profile of a Surface requires a datum reference.', a: false, exp: 'FALSE. Profile can be used without a datum (bilateral equal tolerance). A datum is needed only when location is also controlled.' },
];

function PracticeQuiz() {
  const [qi, setQi] = useState(0);
  const [answered, setAnswered] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const q = QUIZ[qi];

  const answer = useCallback((choice: boolean) => {
    setAnswered(choice);
    if (choice === q.a) setScore((s) => s + 1);
  }, [q]);

  const next = useCallback(() => {
    if (qi + 1 >= QUIZ.length) setDone(true);
    else { setQi((i) => i + 1); setAnswered(null); }
  }, [qi]);

  const reset = useCallback(() => { setQi(0); setAnswered(null); setScore(0); setDone(false); }, []);

  return (
    <div className="bg-surface border border-border rounded-2xl p-6 space-y-4 max-w-2xl mx-auto">
      {done ? (
        <div className="text-center py-10 space-y-4">
          <div className="text-5xl">🎯</div>
          <div className="text-2xl font-black text-accent">{score} / {QUIZ.length}</div>
          <p className="text-text-secondary">{score >= 6 ? 'Excellent GD&T knowledge!' : score >= 4 ? 'Good — review missed answers.' : 'Keep studying and try again.'}</p>
          <button onClick={reset} className="px-8 py-2.5 rounded-xl bg-accent text-background font-bold hover:bg-accent/90 transition">RETRY</button>
        </div>
      ) : (
        <>
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-mono text-text-secondary">Q {qi + 1} / {QUIZ.length}</span>
            <span className="text-[10px] font-mono text-accent">SCORE: {score}</span>
          </div>
          <div className="h-1.5 bg-surface-elevated rounded-full overflow-hidden">
            <div className="h-full bg-accent transition-all duration-300" style={{ width: `${(qi / QUIZ.length) * 100}%` }} />
          </div>
          <div className="bg-surface-elevated border border-border rounded-xl p-4">
            <p className="text-sm font-semibold text-accent">TRUE or FALSE:</p>
            <p className="text-sm text-text-primary mt-1">{q.q}</p>
          </div>
          {answered === null ? (
            <div className="flex gap-3">
              <button onClick={() => answer(true)} className="flex-1 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-sm hover:bg-emerald-100 transition">TRUE</button>
              <button onClick={() => answer(false)} className="flex-1 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-bold text-sm hover:bg-red-100 transition">FALSE</button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className={`p-4 rounded-xl border ${answered === q.a ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
                <div className={`text-sm font-bold mb-1 ${answered === q.a ? 'text-emerald-700' : 'text-red-700'}`}>
                  {answered === q.a ? '✓ CORRECT' : '✗ INCORRECT'}
                </div>
                <p className="text-sm text-slate-700">{q.exp}</p>
              </div>
              <button onClick={next} className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-700 transition">
                {qi + 1 >= QUIZ.length ? 'SEE RESULTS →' : 'NEXT →'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════
// FEATURE CONTROL FRAME BUILDER
// ═══════════════════════════════════════════════════
// ═══════════════════════════════════════════════════
// FCF BUILDER — modifier/datum validity rules + calculation engine
// ═══════════════════════════════════════════════════
type MaterialMod = 'MMC' | 'LMC' | 'RFS';

interface FcfRule {
  /** Can the tolerance value carry a Ø (cylindrical zone) prefix? */
  zoneDiameterAllowed: boolean;
  zoneDiameterDefault: boolean;
  /** Which material-condition modifiers are valid on the tolerance cell. */
  materialModifiers: MaterialMod[];
  /** Datum material-boundary modifier (Ⓜ/Ⓛ) selectable on datum references. */
  datumModifiersAllowed: boolean;
  /** Other standard-recognized modifiers valid for this characteristic. */
  extraModifiers: { code: string; label: string; symbol: string }[];
  isLegacy: boolean;
}

const FCF_RULES: Record<string, FcfRule> = {
  straightness: { zoneDiameterAllowed: true, zoneDiameterDefault: false, materialModifiers: [], datumModifiersAllowed: false, extraModifiers: [{ code: 'T', label: 'Tangent Plane', symbol: 'Ⓣ' }], isLegacy: false },
  flatness: { zoneDiameterAllowed: false, zoneDiameterDefault: false, materialModifiers: [], datumModifiersAllowed: false, extraModifiers: [{ code: 'T', label: 'Tangent Plane', symbol: 'Ⓣ' }], isLegacy: false },
  circularity: { zoneDiameterAllowed: false, zoneDiameterDefault: false, materialModifiers: [], datumModifiersAllowed: false, extraModifiers: [], isLegacy: false },
  cylindricity: { zoneDiameterAllowed: false, zoneDiameterDefault: false, materialModifiers: [], datumModifiersAllowed: false, extraModifiers: [], isLegacy: false },
  'profile-line': { zoneDiameterAllowed: false, zoneDiameterDefault: false, materialModifiers: [], datumModifiersAllowed: true, extraModifiers: [{ code: 'U', label: 'Unequally Disposed Profile', symbol: 'Ⓧ' }], isLegacy: false },
  'profile-surface': { zoneDiameterAllowed: false, zoneDiameterDefault: false, materialModifiers: [], datumModifiersAllowed: true, extraModifiers: [{ code: 'U', label: 'Unequally Disposed Profile', symbol: 'Ⓧ' }, { code: 'F', label: 'Free State', symbol: 'Ⓕ' }], isLegacy: false },
  parallelism: { zoneDiameterAllowed: true, zoneDiameterDefault: false, materialModifiers: ['MMC', 'LMC', 'RFS'], datumModifiersAllowed: true, extraModifiers: [{ code: 'T', label: 'Tangent Plane', symbol: 'Ⓣ' }], isLegacy: false },
  perpendicularity: { zoneDiameterAllowed: true, zoneDiameterDefault: false, materialModifiers: ['MMC', 'LMC', 'RFS'], datumModifiersAllowed: true, extraModifiers: [{ code: 'T', label: 'Tangent Plane', symbol: 'Ⓣ' }], isLegacy: false },
  angularity: { zoneDiameterAllowed: true, zoneDiameterDefault: false, materialModifiers: ['MMC', 'LMC', 'RFS'], datumModifiersAllowed: true, extraModifiers: [], isLegacy: false },
  position: { zoneDiameterAllowed: true, zoneDiameterDefault: true, materialModifiers: ['MMC', 'LMC', 'RFS'], datumModifiersAllowed: true, extraModifiers: [{ code: 'P', label: 'Projected Tolerance Zone', symbol: 'Ⓟ' }], isLegacy: false },
  concentricity: { zoneDiameterAllowed: true, zoneDiameterDefault: true, materialModifiers: [], datumModifiersAllowed: false, extraModifiers: [], isLegacy: true },
  symmetry: { zoneDiameterAllowed: false, zoneDiameterDefault: false, materialModifiers: [], datumModifiersAllowed: false, extraModifiers: [], isLegacy: true },
  'circular-runout': { zoneDiameterAllowed: false, zoneDiameterDefault: false, materialModifiers: [], datumModifiersAllowed: false, extraModifiers: [], isLegacy: false },
  'total-runout': { zoneDiameterAllowed: false, zoneDiameterDefault: false, materialModifiers: [], datumModifiersAllowed: false, extraModifiers: [], isLegacy: false },
};

const MAX_DATUMS_BY_ID: Record<string, number> = {
  straightness: 0, flatness: 0, circularity: 0, cylindricity: 0,
  'profile-line': 3, 'profile-surface': 3,
  parallelism: 1, perpendicularity: 1, angularity: 1,
  position: 3, concentricity: 1, symmetry: 1,
  'circular-runout': 1, 'total-runout': 2,
};

interface CalcResult {
  given: string[];
  formulaLabel: string;
  formula: string;
  steps: string[];
  measured: number;
  allowed: number;
  unit: string;
  pass: boolean;
  explanation: string;
}

function buildCalculation(card: GdtSymbolCardData, tolNum: number, unit: 'mm' | 'in', zoneDiameter: boolean, modifier: MaterialMod | null, actualOverride?: number | null): CalcResult {
  const u = unit;
  const conv = unit === 'in' ? 1 / 25.4 : 1;
  const t = tolNum * conv;
  const id = card.id;
  const hasOverride = actualOverride !== undefined && actualOverride !== null && !Number.isNaN(actualOverride);

  if (hasOverride) {
    const measured = actualOverride as number;
    const bonus = modifier === 'MMC' ? +(t * 0.3).toFixed(4) : 0;
    const allowed = +(t + bonus).toFixed(4);
    return {
      given: [`User-entered actual measured value = ${measured.toFixed(4)} ${u}`, `Specified tolerance = ${t.toFixed(4)} ${u}${modifier ? ` at ${modifier}` : ''}`],
      formulaLabel: 'Direct comparison to entered measurement',
      formula: 'Pass if Measured ≤ Allowed (stated tolerance + any earned bonus tolerance)',
      steps: [
        `Measured value entered by user = ${measured.toFixed(4)} ${u}`,
        ...(bonus > 0 ? [`Bonus tolerance from MMC departure = ${bonus.toFixed(4)} ${u}`, `Allowed = ${t.toFixed(4)} + ${bonus.toFixed(4)} = ${allowed.toFixed(4)} ${u}`] : [`Allowed = ${t.toFixed(4)} ${u}`]),
        `Compare: ${measured.toFixed(4)} ${u} ≤ ${allowed.toFixed(4)} ${u} ?`,
      ],
      measured, allowed, unit: u,
      pass: measured <= allowed,
      explanation: measured <= allowed ? 'The entered measured value is within the allowed tolerance.' : 'The entered measured value exceeds the allowed tolerance — this feature fails.',
    };
  }

  // Simplified, educational worked examples — NOT a substitute for a standards-compliant inspection report.
  switch (id) {
    case 'straightness':
    case 'flatness': {
      const measured = +(t * 0.75).toFixed(4);
      return {
        given: [`Nominal feature length/area per drawing`, `Specified tolerance = ${t.toFixed(4)} ${u}`],
        formulaLabel: 'Full Indicator Movement (FIM)',
        formula: 'FIM = max(reading) − min(reading)',
        steps: [
          'Mount the part on a surface plate / CMM and zero the probe at a reference point.',
          'Sweep the probe across the entire controlled feature, recording the highest and lowest readings.',
          `FIM = ${(measured).toFixed(4)} ${u} (recorded highest − lowest deviation)`,
          `Compare FIM to the stated tolerance: ${measured.toFixed(4)} ${u} ≤ ${t.toFixed(4)} ${u} ?`,
        ],
        measured, allowed: t, unit: u,
        pass: measured <= t,
        explanation: measured <= t ? 'The measured form deviation is within the allowed zone — the feature passes this characteristic.' : 'The measured deviation exceeds the allowed zone — the feature fails this characteristic and should be reworked or rejected.',
      };
    }
    case 'circularity':
    case 'cylindricity': {
      const measured = +(t * 0.6).toFixed(4);
      return {
        given: [`Cross-section radius readings taken on a roundness/CMM instrument`, `Specified tolerance = ${t.toFixed(4)} ${u}`],
        formulaLabel: 'Radial zone width',
        formula: 'Zone width = Rmax − Rmin (per cross-section, or over full envelope for cylindricity)',
        steps: [
          'Rotate the part on a precision spindle (or scan with CMM) and record radius at many angular points.',
          `Rmax − Rmin = ${measured.toFixed(4)} ${u}`,
          id === 'cylindricity' ? 'Repeat across the full axial length; cylindricity uses the single worst radial band across the entire envelope.' : 'Repeat at additional cross-sections if required; circularity is evaluated independently per section.',
          `Compare to tolerance: ${measured.toFixed(4)} ${u} ≤ ${t.toFixed(4)} ${u} ?`,
        ],
        measured, allowed: t, unit: u,
        pass: measured <= t,
        explanation: measured <= t ? 'Radial form variation is within the specified zone.' : 'Radial form variation exceeds the specified zone — part fails.',
      };
    }
    case 'profile-line':
    case 'profile-surface': {
      const measured = +(t * 0.7).toFixed(4);
      return {
        given: [`Actual surface/contour points compared to true (CAD-defined) basic profile`, `Specified tolerance = ${t.toFixed(4)} ${u}`],
        formulaLabel: 'Normal deviation from true profile',
        formula: 'Deviation = |actual point − nearest point on true basic profile|, measured along the surface normal',
        steps: [
          'Scan the actual part surface (CMM point cloud or laser scanner).',
          'Align the scan to the nominal CAD model using the specified datum reference frame.',
          `Largest normal deviation found = ${measured.toFixed(4)} ${u}`,
          `Compare to the tolerance zone (equally disposed ±${(t / 2).toFixed(4)} ${u} unless a Unequally Disposed modifier is applied): ${measured.toFixed(4)} ${u} ≤ ${t.toFixed(4)} ${u} ?`,
        ],
        measured, allowed: t, unit: u,
        pass: measured <= t,
        explanation: measured <= t ? 'The scanned surface stays within the profile tolerance envelope.' : 'The scanned surface exceeds the profile tolerance envelope at its worst point.',
      };
    }
    case 'parallelism':
    case 'perpendicularity':
    case 'angularity': {
      const measured = +(t * 0.65).toFixed(4);
      const bonus = modifier === 'MMC' ? +(t * 0.3).toFixed(4) : 0;
      const allowed = t + bonus;
      return {
        given: [`Feature oriented relative to Datum ${card.featureControlFrame.primaryDatum || 'A'}`, `Specified tolerance = ${t.toFixed(4)} ${u}${modifier ? ` at ${modifier}` : ''}`],
        formulaLabel: modifier === 'MMC' ? 'FIM + bonus tolerance from MMC departure' : 'Full Indicator Movement (FIM)',
        formula: modifier === 'MMC' ? 'Allowed = Stated tolerance + (MMC size − actual produced size)' : 'FIM = max(reading) − min(reading) while referencing the datum',
        steps: [
          `Set the part on Datum ${card.featureControlFrame.primaryDatum || 'A'} on a surface plate / fixture.`,
          'Sweep an indicator across the controlled surface or axis.',
          `Recorded FIM = ${measured.toFixed(4)} ${u}`,
          ...(modifier === 'MMC' ? [`Measured feature size departs from MMC by an amount giving bonus tolerance = ${bonus.toFixed(4)} ${u}`, `Total allowed = ${t.toFixed(4)} + ${bonus.toFixed(4)} = ${allowed.toFixed(4)} ${u}`] : [`Compare directly to stated tolerance: ${measured.toFixed(4)} ${u} ≤ ${t.toFixed(4)} ${u} ?`]),
        ],
        measured, allowed, unit: u,
        pass: measured <= allowed,
        explanation: measured <= allowed ? 'Orientation deviation is within the allowed zone (including any bonus tolerance earned).' : 'Orientation deviation exceeds the allowed zone — part fails.',
      };
    }
    case 'position': {
      const dx = +(t * 0.28).toFixed(4);
      const dy = +(t * 0.22).toFixed(4);
      const tp = +(2 * Math.sqrt(dx * dx + dy * dy)).toFixed(4);
      const bonus = modifier === 'MMC' ? +(t * 0.25).toFixed(4) : 0;
      const allowed = t + bonus;
      return {
        given: [`Measured hole center offset from true position: Δx = ${dx.toFixed(4)} ${u}, Δy = ${dy.toFixed(4)} ${u}`, `Specified tolerance = Ø${t.toFixed(4)} ${u}${modifier ? ` at ${modifier}` : ''}`],
        formulaLabel: 'True Position formula',
        formula: 'TP = 2 × √(Δx² + Δy²)',
        steps: [
          `TP = 2 × √(${dx.toFixed(4)}² + ${dy.toFixed(4)}²) = ${tp.toFixed(4)} ${u}`,
          ...(modifier === 'MMC' ? [`Measured hole departs from MMC size by an amount giving bonus tolerance = ${bonus.toFixed(4)} ${u}`, `Total allowed Ø = ${t.toFixed(4)} + ${bonus.toFixed(4)} = ${allowed.toFixed(4)} ${u}`] : [`Allowed Ø = ${t.toFixed(4)} ${u} (RFS — no bonus tolerance)`]),
          `Compare: TP ${tp.toFixed(4)} ${u} ≤ Allowed Ø ${allowed.toFixed(4)} ${u} ?`,
        ],
        measured: tp, allowed, unit: u,
        pass: tp <= allowed,
        explanation: tp <= allowed ? 'The hole center falls inside its positional tolerance cylinder.' : 'The hole center falls outside its positional tolerance cylinder — part fails and should be scrapped or reworked if possible.',
      };
    }
    case 'concentricity':
    case 'symmetry': {
      const measured = +(t * 0.8).toFixed(4);
      return {
        given: [`Derived median points measured at several diametrically-opposed cross-sections`, `Specified tolerance = ${t.toFixed(4)} ${u}`],
        formulaLabel: 'Median point deviation from datum axis/plane',
        formula: 'Deviation = 2 × |midpoint of opposed readings − datum axis or plane|',
        steps: [
          'Measure diametrically opposed points at multiple cross-sections (CMM point pairs).',
          'Compute the midpoint of each opposed pair — the derived median point.',
          `Largest deviation of a median point from the datum = ${measured.toFixed(4)} ${u}`,
          `Compare to tolerance: ${measured.toFixed(4)} ${u} ≤ ${t.toFixed(4)} ${u} ?`,
        ],
        measured, allowed: t, unit: u,
        pass: measured <= t,
        explanation: (measured <= t ? 'Median points stay within the allowed zone. ' : 'Median points fall outside the allowed zone. ') + 'Note: this characteristic is legacy and notoriously expensive to inspect — Position or Runout is the modern ASME Y14.5-2018 preference.',
      };
    }
    case 'circular-runout':
    case 'total-runout': {
      const measured = +(t * 0.7).toFixed(4);
      return {
        given: [`Dial indicator readings while rotating the part 360° about Datum ${card.featureControlFrame.primaryDatum || 'A'}`, `Specified tolerance = ${t.toFixed(4)} ${u}`],
        formulaLabel: 'Full Indicator Movement (FIM / TIR)',
        formula: id === 'total-runout' ? 'FIM = max − min reading while rotating AND traversing the full feature length' : 'FIM = max − min reading at one fixed cross-section during a single 360° rotation',
        steps: [
          `Mount the part on centers/chuck aligned to Datum ${card.featureControlFrame.primaryDatum || 'A'}.`,
          id === 'total-runout' ? 'Rotate 360° while simultaneously traversing the indicator along the full feature length.' : 'Rotate the part 360° at one fixed cross-section, keeping the indicator stationary.',
          `Recorded FIM = ${measured.toFixed(4)} ${u}`,
          `Compare: ${measured.toFixed(4)} ${u} ≤ ${t.toFixed(4)} ${u} ?`,
        ],
        measured, allowed: t, unit: u,
        pass: measured <= t,
        explanation: measured <= t ? 'Rotational variation stays within the allowed runout zone.' : 'Rotational variation exceeds the allowed runout zone — part fails.',
      };
    }
    default:
      return { given: [], formulaLabel: '', formula: '', steps: [], measured: 0, allowed: t, unit: u, pass: true, explanation: '' };
  }
}

const FCF_ORDER = ['straightness', 'flatness', 'circularity', 'cylindricity', 'profile-line', 'profile-surface', 'parallelism', 'perpendicularity', 'angularity', 'position', 'concentricity', 'symmetry', 'circular-runout', 'total-runout'];

const LEARNING_TABS = [
  { id: 'concept', label: 'Concept' },
  { id: 'zone', label: 'Tolerance Zone' },
  { id: 'calc', label: 'Calculation' },
  { id: 'inspect', label: 'Inspection Method' },
  { id: 'app', label: 'Real-World Application' },
] as const;

// ═══════════════════════════════════════════════════
// MASTER GEARBOX ASSEMBLY — one shared 3D model for all 14 GD&T symbols.
// Each symbol maps to a specific component/feature already present in this
// single exploded assembly; selecting a symbol highlights (and can isolate)
// that component instead of swapping in an unrelated model.
// ═══════════════════════════════════════════════════
type PartId = 'inputShaft' | 'bearing' | 'flangePlate' | 'bearingCover' | 'intermediateShaft' | 'spurGear' | 'helicalGear' | 'bracket' | 'housing' | 'topCover' | 'outputShaft';

const SYMBOL_PART_MAP: Record<string, { partId: PartId; feature: string }> = {
  straightness: { partId: 'inputShaft', feature: 'Shaft axis (single line element)' },
  cylindricity: { partId: 'outputShaft', feature: 'Entire cylindrical surface envelope' },
  circularity: { partId: 'intermediateShaft', feature: 'One circular cross-section' },
  flatness: { partId: 'topCover', feature: 'Flat mating face' },
  'profile-line': { partId: 'helicalGear', feature: 'Single tooth profile (cross-section)' },
  'profile-surface': { partId: 'spurGear', feature: 'Full 3D tooth flank surface' },
  parallelism: { partId: 'topCover', feature: 'Cover face parallel to housing face (Datum A)' },
  perpendicularity: { partId: 'bearingCover', feature: 'Bore axis 90° to mounting face (Datum A)' },
  angularity: { partId: 'bracket', feature: 'Inclined mounting face at basic angle' },
  position: { partId: 'flangePlate', feature: 'Bolt-hole true position' },
  concentricity: { partId: 'bearing', feature: 'Bore axis vs outer-ring datum axis' },
  symmetry: { partId: 'intermediateShaft', feature: 'Keyway slot vs shaft center plane' },
  'circular-runout': { partId: 'outputShaft', feature: 'One cross-section during rotation' },
  'total-runout': { partId: 'outputShaft', feature: 'Entire surface during rotation + traverse' },
};

const PART_POSITIONS: Record<PartId, [number, number, number]> = {
  inputShaft: [-6.4, 0, 0],
  bearing: [-4.9, 0, 0],
  flangePlate: [-3.6, 0, 0],
  bearingCover: [-2.3, 0, 0],
  intermediateShaft: [-0.9, 0, 0],
  spurGear: [0.5, 0, 0],
  helicalGear: [1.7, 0, 0],
  housing: [3.6, 0, 0],
  bracket: [3.0, -1.5, 1.1],
  topCover: [3.6, 2.2, 0],
  outputShaft: [6.0, 0, 0],
};

const PART_LABELS: Record<PartId, string> = {
  inputShaft: 'Input Shaft',
  bearing: 'Ball Bearing',
  flangePlate: 'Mounting Flange Plate',
  bearingCover: 'Bearing Housing Cover',
  intermediateShaft: 'Intermediate Shaft',
  spurGear: 'Spur Gear',
  helicalGear: 'Helical Gear',
  bracket: 'Angled Support Bracket',
  housing: 'Main Gearbox Housing',
  topCover: 'Top Cover Plate',
  outputShaft: 'Output Shaft',
};

const PART_CAMERA: Record<PartId, { pos: [number, number, number]; look: [number, number, number] }> = {
  inputShaft: { pos: [-6.4, 1.2, 3.2], look: [-6.4, 0, 0] },
  bearing: { pos: [-4.9, 1.2, 2.6], look: [-4.9, 0, 0] },
  flangePlate: { pos: [-3.6, 1.0, 3.0], look: [-3.6, 0, 0] },
  bearingCover: { pos: [-2.3, 1.2, 2.6], look: [-2.3, 0, 0] },
  intermediateShaft: { pos: [-0.9, 1.2, 3.0], look: [-0.9, 0, 0] },
  spurGear: { pos: [0.5, 1.2, 2.8], look: [0.5, 0, 0] },
  helicalGear: { pos: [1.7, 1.2, 2.6], look: [1.7, 0, 0] },
  bracket: { pos: [3.0, -0.5, 3.4], look: [3.0, -1.5, 1.1] },
  housing: { pos: [3.6, 1.5, 4.5], look: [3.6, 0, 0] },
  topCover: { pos: [3.6, 3.6, 3.2], look: [3.6, 2.2, 0] },
  outputShaft: { pos: [6.0, 1.2, 3.2], look: [6.0, 0, 0] },
};

const OVERVIEW_CAMERA: { pos: [number, number, number]; look: [number, number, number] } = { pos: [1, 5, 13], look: [0, 0.3, 0] };

function PartHighlightRing({ radius = 0.75 }: { radius?: number }) {
  return (
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <ringGeometry args={[radius, radius + 0.03, 48]} />
      <meshBasicMaterial color="#facc15" transparent opacity={0.9} side={THREE.DoubleSide} />
    </mesh>
  );
}

function BearingPart({ focused }: { focused: boolean }) {
  const ballsRef = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => { if (ballsRef.current) ballsRef.current.rotation.x = clock.elapsedTime * 0.6; });
  const balls = useMemo(() => Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2), []);
  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      <mesh castShadow receiveShadow>
        <torusGeometry args={[0.55, 0.14, 16, 48]} />
        <RealisticMetal color={focused ? '#38bdf8' : '#94a3b8'} roughness={0.2} />
      </mesh>
      <mesh castShadow receiveShadow>
        <torusGeometry args={[0.3, 0.1, 16, 48]} />
        <RealisticMetal color={focused ? '#0ea5e9' : '#64748b'} roughness={0.2} />
      </mesh>
      <group ref={ballsRef}>
        {balls.map((a, i) => (
          <mesh key={i} position={[Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0]} castShadow>
            <sphereGeometry args={[0.08, 16, 16]} />
            <RealisticMetal color="#e2e8f0" roughness={0.1} metalness={1} />
          </mesh>
        ))}
      </group>
      {focused && (
        <>
          <Line points={[[0, 0, -0.9], [0, 0, 0.9]]} color="#f59e0b" lineWidth={2} dashed dashScale={8} />
          <Line points={[[0.06, 0, -0.9], [0.06, 0, 0.9]]} color="#facc15" lineWidth={2} dashed dashScale={8} />
        </>
      )}
    </group>
  );
}

function FlangePlatePart({ focused }: { focused: boolean }) {
  const holeAngles = useMemo(() => Array.from({ length: 4 }, (_, i) => (i / 4) * Math.PI * 2 + Math.PI / 4), []);
  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.85, 0.85, 0.22, 32]} />
        <RealisticMetal color={focused ? '#38bdf8' : '#64748b'} roughness={0.35} />
      </mesh>
      {holeAngles.map((a, i) => (
        <mesh key={i} position={[Math.cos(a) * 0.58, 0, Math.sin(a) * 0.58]} rotation={[0, 0, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 0.26, 16]} />
          <meshStandardMaterial color="#020617" />
        </mesh>
      ))}
      {focused && (
        <group position={[Math.cos(holeAngles[0]) * 0.58, 0.14, Math.sin(holeAngles[0]) * 0.58]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.16, 0.19, 32]} />
            <meshBasicMaterial color="#facc15" transparent opacity={0.9} side={THREE.DoubleSide} />
          </mesh>
          <Line points={[[0, -0.2, 0], [0, 0.4, 0]]} color="#facc15" lineWidth={2} />
        </group>
      )}
    </group>
  );
}

function BearingCoverPart({ focused }: { focused: boolean }) {
  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.7, 0.7, 0.26, 32]} />
        <RealisticMetal color={focused ? '#38bdf8' : '#475569'} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.32, 0.32, 0.3, 24]} />
        <meshStandardMaterial color="#020617" />
      </mesh>
      {focused && (
        <>
          <Line points={[[0, -0.6, 0], [0, 0.6, 0]]} color="#f59e0b" lineWidth={2} dashed dashScale={8} />
          <Line points={[[-0.75, -0.16, 0], [0.75, -0.16, 0]]} color="#facc15" lineWidth={1.5} />
          <mesh position={[0.55, -0.16, 0]} rotation={[0, 0, 0]}>
            <torusGeometry args={[0.12, 0.012, 8, 24, Math.PI / 2]} />
            <meshBasicMaterial color="#facc15" />
          </mesh>
        </>
      )}
    </group>
  );
}

function ShaftPart({ focused, length = 2.0, radius = 0.26, highlight }: { focused: boolean; length?: number; radius?: number; highlight: 'axis' | 'envelope' | 'ring' | 'band' | 'keyway' | null }) {
  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius, length, 32]} />
        <RealisticMetal color={focused ? '#38bdf8' : '#94a3b8'} roughness={0.22} />
      </mesh>
      {highlight === 'axis' && (
        <>
          <Line points={[[0, -length / 2 - 0.2, 0], [0, length / 2 + 0.2, 0]]} color="#f59e0b" lineWidth={2} dashed dashScale={8} />
          <Line points={[[radius + 0.05, -length / 2, 0], [radius + 0.05, length / 2, 0]]} color="#22d3ee" lineWidth={1.5} />
          <Line points={[[-radius - 0.05, -length / 2, 0], [-radius - 0.05, length / 2, 0]]} color="#22d3ee" lineWidth={1.5} />
        </>
      )}
      {highlight === 'envelope' && (
        <>
          <mesh>
            <cylinderGeometry args={[radius + 0.1, radius + 0.1, length + 0.1, 32]} />
            <meshStandardMaterial color="#22d3ee" transparent opacity={0.15} wireframe />
          </mesh>
          <mesh>
            <cylinderGeometry args={[radius - 0.05, radius - 0.05, length + 0.1, 32]} />
            <meshStandardMaterial color="#6366f1" transparent opacity={0.12} wireframe />
          </mesh>
        </>
      )}
      {highlight === 'ring' && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[radius + 0.02, 0.018, 8, 48]} />
          <meshBasicMaterial color="#facc15" />
        </mesh>
      )}
      {highlight === 'band' && (
        <mesh>
          <cylinderGeometry args={[radius + 0.08, radius + 0.08, length - 0.1, 32]} />
          <meshStandardMaterial color="#f97316" transparent opacity={0.18} wireframe />
        </mesh>
      )}
      {highlight === 'keyway' && (
        <>
          <mesh position={[0, 0, radius + 0.03]}>
            <boxGeometry args={[length * 0.4, 0.14, 0.1]} />
            <meshStandardMaterial color="#ec4899" />
          </mesh>
          <Line points={[[0, 0.14, radius], [0, 0.14, radius + 0.5]]} color="#facc15" lineWidth={1.5} />
          <Line points={[[0, -0.14, radius], [0, -0.14, radius + 0.5]]} color="#facc15" lineWidth={1.5} />
        </>
      )}
    </group>
  );
}

function GearPart({ focused, teeth = 16, radius = 0.6, width = 0.3, highlight }: { focused: boolean; teeth?: number; radius?: number; width?: number; highlight: 'surface' | 'profile' | null }) {
  const angles = useMemo(() => Array.from({ length: teeth }, (_, i) => (i / teeth) * Math.PI * 2), [teeth]);
  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius, width, 48]} />
        <RealisticMetal color={focused ? '#38bdf8' : '#78716c'} roughness={0.3} />
      </mesh>
      {angles.map((a, i) => (
        <mesh key={i} position={[Math.cos(a) * (radius + 0.07), Math.sin(a) * (radius + 0.07), 0]} rotation={[0, 0, a]} castShadow>
          <boxGeometry args={[0.1, 0.14, width]} />
          <RealisticMetal color={focused && highlight === 'surface' ? '#facc15' : focused ? '#38bdf8' : '#78716c'} roughness={0.3} />
        </mesh>
      ))}
      {highlight === 'profile' && (
        <Line
          points={[
            [radius - 0.05, 0, width / 2 + 0.02], [radius + 0.05, 0.03, width / 2 + 0.02], [radius + 0.1, 0.07, width / 2 + 0.02],
            [radius + 0.1, 0.1, width / 2 + 0.02], [radius + 0.02, 0.14, width / 2 + 0.02], [radius - 0.06, 0.1, width / 2 + 0.02],
          ]}
          color="#facc15"
          lineWidth={3}
        />
      )}
    </group>
  );
}

function BracketPart({ focused }: { focused: boolean }) {
  return (
    <group rotation={[0, 0, 0.5]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.2, 0.16, 0.8]} />
        <RealisticMetal color={focused ? '#38bdf8' : '#475569'} roughness={0.4} />
      </mesh>
      {focused && (
        <>
          <mesh position={[0, -0.3, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.35, 0.012, 8, 24, 0.5]} />
            <meshBasicMaterial color="#facc15" />
          </mesh>
          <Line points={[[-0.6, -0.3, 0], [0.8, -0.3, 0]]} color="#f59e0b" lineWidth={1.5} dashed dashScale={8} />
        </>
      )}
    </group>
  );
}

function TopCoverPart({ focused, highlight }: { focused: boolean; highlight: 'flatness' | 'parallelism' }) {
  return (
    <group>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.14, 1.1]} />
        <RealisticMetal color={focused ? '#38bdf8' : '#94a3b8'} roughness={0.3} />
      </mesh>
      {[[-0.65, -0.42], [0.65, -0.42], [-0.65, 0.42], [0.65, 0.42]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.08, z]}>
          <cylinderGeometry args={[0.06, 0.06, 0.2, 12]} />
          <meshStandardMaterial color="#020617" />
        </mesh>
      ))}
      {focused && highlight === 'flatness' && (
        <>
          <mesh position={[0, 0.16, 0]}><boxGeometry args={[1.75, 0.012, 1.25]} /><meshStandardMaterial color="#22d3ee" transparent opacity={0.45} /></mesh>
          <mesh position={[0, -0.16, 0]}><boxGeometry args={[1.75, 0.012, 1.25]} /><meshStandardMaterial color="#22d3ee" transparent opacity={0.45} /></mesh>
        </>
      )}
      {focused && highlight === 'parallelism' && (
        <>
          <Line points={[[0, -0.07, 0], [0, -2.2, 0]]} color="#facc15" lineWidth={2} dashed dashScale={8} />
          <mesh position={[0, -2.25, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.8, 1.3]} />
            <meshStandardMaterial color="#facc15" transparent opacity={0.22} side={THREE.DoubleSide} />
          </mesh>
        </>
      )}
    </group>
  );
}

function HousingPart() {
  return (
    <group>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[1.5, 1.7, 2.6, 32]} />
        <RealisticMetal color="#5b7090" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 1.35]}>
        <cylinderGeometry args={[1.0, 1.0, 0.12, 32]} />
        <meshStandardMaterial color="#020617" />
      </mesh>
      <mesh position={[1.1, -1.5, 0.8]}>
        <cylinderGeometry args={[0.18, 0.18, 0.5, 16]} />
        <RealisticMetal color="#334155" roughness={0.5} />
      </mesh>
    </group>
  );
}

function AssemblyPart({ id, selectedId, viewMode }: { id: PartId; selectedId: string; viewMode: 'overview' | 'focused' | 'isolated' }) {
  const mapping = SYMBOL_PART_MAP[selectedId];
  const isTarget = mapping?.partId === id;
  const hiddenInIsolation = viewMode === 'isolated' && !isTarget;
  if (hiddenInIsolation) return null;
  const pos = viewMode === 'isolated' && isTarget ? ([0, 0, 0] as [number, number, number]) : PART_POSITIONS[id];
  const scale = viewMode === 'isolated' && isTarget ? 1.2 : 1;

  let content: React.ReactNode = null;
  switch (id) {
    case 'inputShaft':
      content = <ShaftPart focused={isTarget} length={1.6} radius={0.22} highlight={isTarget ? 'axis' : null} />;
      break;
    case 'outputShaft': {
      const h = isTarget && selectedId === 'cylindricity' ? 'envelope' : isTarget && selectedId === 'circular-runout' ? 'ring' : isTarget && selectedId === 'total-runout' ? 'band' : null;
      content = <ShaftPart focused={isTarget} length={2.2} radius={0.3} highlight={h} />;
      break;
    }
    case 'intermediateShaft': {
      const h = isTarget && selectedId === 'circularity' ? 'ring' : isTarget && selectedId === 'symmetry' ? 'keyway' : null;
      content = <ShaftPart focused={isTarget} length={1.8} radius={0.32} highlight={h} />;
      break;
    }
    case 'bearing':
      content = <BearingPart focused={isTarget} />;
      break;
    case 'flangePlate':
      content = <FlangePlatePart focused={isTarget} />;
      break;
    case 'bearingCover':
      content = <BearingCoverPart focused={isTarget} />;
      break;
    case 'spurGear':
      content = <GearPart focused={isTarget} teeth={18} radius={0.65} width={0.32} highlight={isTarget ? 'surface' : null} />;
      break;
    case 'helicalGear':
      content = <GearPart focused={isTarget} teeth={14} radius={0.5} width={0.26} highlight={isTarget ? 'profile' : null} />;
      break;
    case 'bracket':
      content = <BracketPart focused={isTarget} />;
      break;
    case 'topCover':
      content = <TopCoverPart focused={isTarget} highlight={selectedId === 'parallelism' ? 'parallelism' : 'flatness'} />;
      break;
    case 'housing':
      content = <HousingPart />;
      break;
  }

  return (
    <group position={pos} scale={scale}>
      {content}
      {isTarget && viewMode !== 'isolated' && (
        <Html position={[0, 1.1, 0]} center distanceFactor={8} style={{ pointerEvents: 'none' }}>
          <div className="px-2 py-1 rounded-md bg-slate-900/90 border border-amber-400/60 text-amber-300 text-[10px] font-mono font-bold whitespace-nowrap">
            ▲ {PART_LABELS[id]}
          </div>
        </Html>
      )}
    </group>
  );
}

function AssemblyCameraRig({ selectedId, viewMode }: { selectedId: string; viewMode: 'overview' | 'focused' | 'isolated' }) {
  const { camera } = useThree();
  const controlsRef = useRef<any>(null);
  useEffect(() => {
    const mapping = SYMBOL_PART_MAP[selectedId];
    const target = viewMode === 'overview' || !mapping ? OVERVIEW_CAMERA : viewMode === 'isolated' ? { pos: [1.4, 1.0, 4.4] as [number, number, number], look: [0, 0, 0] as [number, number, number] } : PART_CAMERA[mapping.partId];
    gsap.to(camera.position, { x: target.pos[0], y: target.pos[1], z: target.pos[2], duration: 1.1, ease: 'power2.inOut' });
    if (controlsRef.current) {
      gsap.to(controlsRef.current.target, { x: target.look[0], y: target.look[1], z: target.look[2], duration: 1.1, ease: 'power2.inOut', onUpdate: () => controlsRef.current?.update() });
    }
  }, [selectedId, viewMode, camera]);
  return <OrbitControls ref={controlsRef} makeDefault enablePan enableZoom enableRotate />;
}

const ALL_PART_IDS: PartId[] = ['inputShaft', 'bearing', 'flangePlate', 'bearingCover', 'intermediateShaft', 'spurGear', 'helicalGear', 'bracket', 'housing', 'topCover', 'outputShaft'];

function GdtAssemblyViewer({ selectedId }: { selectedId: string }) {
  const [viewMode, setViewMode] = useState<'overview' | 'focused' | 'isolated'>('focused');
  useEffect(() => { setViewMode((v) => (v === 'isolated' ? 'isolated' : 'focused')); }, [selectedId]);
  const mapping = SYMBOL_PART_MAP[selectedId];

  return (
    <div className="relative w-full h-full">
      <div className="absolute top-3 left-3 z-10 flex flex-wrap gap-1.5 max-w-[70%]">
        <button type="button" onClick={() => setViewMode('focused')} className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border backdrop-blur ${viewMode === 'focused' ? 'bg-accent text-white border-accent' : 'bg-slate-900/70 border-slate-700 text-slate-200 hover:border-accent/60'}`}>Complete Assembly</button>
        <button type="button" onClick={() => setViewMode('isolated')} className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border backdrop-blur ${viewMode === 'isolated' ? 'bg-accent text-white border-accent' : 'bg-slate-900/70 border-slate-700 text-slate-200 hover:border-accent/60'}`}>Isolate Component</button>
        <button type="button" onClick={() => setViewMode('overview')} className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border backdrop-blur ${viewMode === 'overview' ? 'bg-accent text-white border-accent' : 'bg-slate-900/70 border-slate-700 text-slate-200 hover:border-accent/60'}`}>Show All Components</button>
        <button type="button" onClick={() => setViewMode('focused')} className="px-2.5 py-1 rounded-lg text-[10px] font-bold border bg-slate-900/70 border-slate-700 text-slate-200 hover:border-red-400/60">↺ Reset View</button>
      </div>
      <div className="absolute top-3 right-3 z-10 text-right">
        <div className="text-[10px] font-mono text-amber-300 bg-slate-900/80 px-2 py-1 rounded-lg border border-amber-400/40">{mapping ? PART_LABELS[mapping.partId] : ''}</div>
        <div className="text-[9px] font-mono text-slate-300 bg-slate-900/70 px-2 py-0.5 rounded-lg border border-slate-700 mt-1 max-w-[220px]">{mapping?.feature}</div>
      </div>
      <Canvas camera={{ position: OVERVIEW_CAMERA.pos, fov: 42 }} shadows gl={{ antialias: true }}>
        <ambientLight intensity={0.35} />
        <directionalLight position={[6, 10, 6]} intensity={1.5} castShadow shadow-mapSize={[2048, 2048]} />
        <pointLight position={[-6, 4, -4]} intensity={0.4} color="#2563EB" />
        <Suspense fallback={null}>
          <Environment preset="warehouse" />
          {ALL_PART_IDS.map((id) => <AssemblyPart key={id} id={id} selectedId={selectedId} viewMode={viewMode} />)}
        </Suspense>
        <ContactShadows position={[0, -1.6, 0]} opacity={0.45} scale={20} blur={2.4} far={3} color="#000000" />
        <AssemblyCameraRig selectedId={selectedId} viewMode={viewMode} />
        <gridHelper args={[16, 24, '#1e293b', '#0f172a']} position={[0, -1.6, 0]} />
      </Canvas>
      <div className="absolute bottom-3 left-3 text-[10px] font-mono text-blue-300 bg-slate-900/85 px-2.5 py-1 rounded-lg border border-slate-700 backdrop-blur">
        LIVE 3D · DRAG TO ORBIT · SCROLL TO ZOOM
      </div>
    </div>
  );
}

function FcfBuilder() {
  const [standard, setStandard] = useState<'ASME' | 'ISO'>('ASME');
  const [unit, setUnit] = useState<'mm' | 'in'>('mm');
  const [selectedId, setSelectedId] = useState('position');
  const [tolValue, setTolValue] = useState(0.2);
  const [zoneDiameter, setZoneDiameter] = useState(true);
  const [modifier, setModifier] = useState<MaterialMod | ''>('MMC');
  const [extraMods, setExtraMods] = useState<string[]>([]);
  const [datums, setDatums] = useState<string[]>(['A', 'B', 'C']);
  const [learningTab, setLearningTab] = useState<typeof LEARNING_TABS[number]['id']>('concept');
  const [nominalDim, setNominalDim] = useState('');
  const [upperDev, setUpperDev] = useState('');
  const [lowerDev, setLowerDev] = useState('');
  const [actualMeasured, setActualMeasured] = useState('');
  const fcfRef = useRef<HTMLDivElement>(null);

  const card = useMemo(() => GDT_SYMBOLS_DATA.find((c) => c.id === selectedId) || GDT_SYMBOLS_DATA[0], [selectedId]);
  const rule = FCF_RULES[selectedId] || FCF_RULES.flatness;
  const maxDatums = MAX_DATUMS_BY_ID[selectedId] ?? 0;
  const catMeta = GDT_CATEGORIES_METADATA[card.category];

  // Reset dependent selections whenever the selected symbol changes, since each symbol allows a different set.
  const selectSymbol = useCallback((id: string) => {
    const r = FCF_RULES[id] || FCF_RULES.flatness;
    setSelectedId(id);
    setZoneDiameter(r.zoneDiameterDefault);
    setModifier(r.materialModifiers.includes('MMC') ? 'MMC' : '');
    setExtraMods([]);
    setDatums(['A', 'B', 'C'].slice(0, MAX_DATUMS_BY_ID[id] ?? 0));
    setLearningTab('concept');
    setNominalDim('');
    setUpperDev('');
    setLowerDev('');
    setActualMeasured('');
  }, []);

  const tolCellText = `${zoneDiameter ? 'Ø' : ''}${tolValue}${unit === 'in' ? '"' : ''}${modifier ? ` ${modifier === 'MMC' ? 'Ⓜ' : modifier === 'LMC' ? 'Ⓛ' : 'Ⓢ'}` : ''}${extraMods.map((m) => rule.extraModifiers.find((e) => e.code === m)?.symbol || '').join('')}`;

  const fcfCells = [
    { val: <GdtSymbolSvg name={card.svgName} size={20} color="currentColor" />, sub: 'Symbol' },
    { val: tolCellText, sub: 'Tolerance + Modifiers' },
    ...datums.map((d, i) => ({ val: d, sub: i === 0 ? 'Primary Datum' : i === 1 ? 'Secondary Datum' : 'Tertiary Datum' })),
  ];

  const actualOverride = actualMeasured.trim() === '' ? null : parseFloat(actualMeasured);
  const calc = useMemo(
    () => buildCalculation(card, tolValue, unit, zoneDiameter, (modifier || null) as MaterialMod | null, actualOverride),
    [card, tolValue, unit, zoneDiameter, modifier, actualOverride]
  );

  const copyFcf = useCallback(() => {
    const plain = `${card.unicodeChar} | ${tolCellText}${datums.length ? ' | ' + datums.join(' | ') : ''}`;
    navigator.clipboard?.writeText(plain).catch(() => {});
  }, [card, tolCellText, datums]);

  const downloadFcf = useCallback((format: 'svg' | 'png') => {
    const width = 80 + fcfCells.length * 90;
    const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="80" viewBox="0 0 ${width} 80">
      <rect x="0" y="0" width="${width}" height="80" fill="#0b1220" rx="8"/>
      ${fcfCells.map((_, i) => `<rect x="${20 + i * 90}" y="15" width="86" height="50" fill="none" stroke="#38bdf8" stroke-width="2"/>`).join('')}
      ${fcfCells.map((c, i) => `<text x="${20 + i * 90 + 43}" y="46" font-size="18" font-family="monospace" fill="#e2e8f0" text-anchor="middle">${typeof c.val === 'string' ? c.val.replace(/&/g, '&amp;') : card.unicodeChar}</text>`).join('')}
    </svg>`;
    if (format === 'svg') {
      const blob = new Blob([svgMarkup], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fcf-${card.id}.svg`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    const img = new Image();
    const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(svgBlob);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = 80;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `fcf-${card.id}.png`;
      a.click();
    };
    img.src = url;
  }, [fcfCells, card]);

  const resetAll = useCallback(() => selectSymbol('position'), [selectSymbol]);

  return (
    <div className="grid lg:grid-cols-2 gap-6 items-start">
      {/* ── LEFT: CALCULATION & FCF BUILDER PANEL ── */}
      <div className="space-y-5">
        {/* Standard + symbol picker */}
        <div className="flex flex-wrap items-center gap-2 justify-between">
          <div className="flex gap-1.5">
            {(['ASME', 'ISO'] as const).map((s) => (
              <button key={s} type="button" onClick={() => setStandard(s)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${standard === s ? 'bg-accent text-white border-accent' : 'bg-surface border-border text-text-secondary hover:border-accent/60'}`}>
                {s === 'ASME' ? 'ASME Y14.5' : 'ISO 1101'}
              </button>
            ))}
          </div>
          {rule.isLegacy && (
            <span className="text-[10px] font-mono font-bold px-2 py-1 rounded-full border border-amber-400/50 bg-amber-50 text-amber-700">⚠ Legacy — superseded in ASME Y14.5-2018</span>
          )}
        </div>

        <div>
          <label className="block text-[10px] font-mono text-text-secondary mb-1.5 tracking-widest">SELECT GD&amp;T CHARACTERISTIC</label>
          <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5">
            {FCF_ORDER.map((id) => {
              const c = GDT_SYMBOLS_DATA.find((x) => x.id === id);
              if (!c) return null;
              const active = id === selectedId;
              const meta = GDT_CATEGORIES_METADATA[c.category];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => selectSymbol(id)}
                  title={c.name}
                  className={`flex flex-col items-center justify-center gap-1 rounded-lg border px-1.5 py-2 transition ${active ? 'border-accent bg-accent/10' : 'border-border bg-surface hover:border-accent/50'}`}
                  style={active ? { boxShadow: `0 0 0 1px ${meta.color}55 inset` } : undefined}
                >
                  <GdtSymbolSvg name={c.svgName} size={18} color={active ? meta.color : 'currentColor'} />
                  <span className="text-[8px] font-mono text-text-secondary leading-none text-center">{c.name.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface-elevated p-4 space-y-1.5">
          <div className="text-xs font-bold text-text-primary">{card.name}</div>
          <p className="text-[11px] text-text-secondary leading-relaxed">{card.whatItControls}</p>
          <div className="text-[10px] font-mono text-text-secondary pt-1">Applicable to: {card.typicalApplication.slice(0, 3).join(', ')}</div>
        </div>

        {/* Live FCF display */}
        <div className="flex justify-center py-2">
          <div ref={fcfRef} className="flex items-stretch border-2 border-accent rounded-lg overflow-hidden font-mono text-lg shadow-xl shadow-accent/10 bg-[#0b1220]">
            {fcfCells.map((cell, i) => (
              <div key={i} className="relative group">
                <div className="px-4 py-3 text-center min-w-[58px] flex items-center justify-center text-slate-100 border-l first:border-l-0 border-accent/40 group-hover:bg-accent/10 transition-colors">
                  {cell.val}
                </div>
                <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[8px] font-mono text-text-secondary whitespace-nowrap opacity-0 group-hover:opacity-100 transition">
                  {cell.sub}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tolerance value + unit + zone symbol */}
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-[10px] font-mono text-text-secondary mb-1.5">TOLERANCE VALUE</label>
            <input type="number" step="0.001" min="0.001" value={tolValue} onChange={(e) => setTolValue(Math.max(0.001, +e.target.value || 0.001))} className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm text-text-primary font-mono focus:outline-none focus:ring-2 focus:ring-accent" />
          </div>
          <div>
            <label className="block text-[10px] font-mono text-text-secondary mb-1.5">UNIT</label>
            <select value={unit} onChange={(e) => setUnit(e.target.value as 'mm' | 'in')} className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent">
              <option value="mm">mm</option>
              <option value="in">inch</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-mono text-text-secondary mb-1.5">ZONE SHAPE</label>
            <select
              disabled={!rule.zoneDiameterAllowed}
              value={zoneDiameter ? 'dia' : 'width'}
              onChange={(e) => setZoneDiameter(e.target.value === 'dia')}
              className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent disabled:opacity-40"
            >
              <option value="width">Width (planar)</option>
              <option value="dia">Ø Diameter (cylindrical)</option>
            </select>
          </div>
        </div>

        {/* Nominal dimension + deviations + actual measured value */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-[10px] font-mono text-text-secondary mb-1.5">NOMINAL DIM.</label>
            <input type="number" step="0.001" value={nominalDim} onChange={(e) => setNominalDim(e.target.value)} placeholder="e.g. 25.0" className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm text-text-primary font-mono focus:outline-none focus:ring-2 focus:ring-accent" />
          </div>
          <div>
            <label className="block text-[10px] font-mono text-text-secondary mb-1.5">UPPER DEV.</label>
            <input type="number" step="0.001" value={upperDev} onChange={(e) => setUpperDev(e.target.value)} placeholder="+0.05" className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm text-text-primary font-mono focus:outline-none focus:ring-2 focus:ring-accent" />
          </div>
          <div>
            <label className="block text-[10px] font-mono text-text-secondary mb-1.5">LOWER DEV.</label>
            <input type="number" step="0.001" value={lowerDev} onChange={(e) => setLowerDev(e.target.value)} placeholder="-0.05" className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm text-text-primary font-mono focus:outline-none focus:ring-2 focus:ring-accent" />
          </div>
          <div>
            <label className="block text-[10px] font-mono text-text-secondary mb-1.5">ACTUAL MEASURED</label>
            <input type="number" step="0.001" value={actualMeasured} onChange={(e) => setActualMeasured(e.target.value)} placeholder="optional" className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm text-text-primary font-mono focus:outline-none focus:ring-2 focus:ring-accent" />
          </div>
        </div>
        <p className="text-[10px] text-text-secondary -mt-3">Enter an actual measured value to drive the calculation and the 3D annotation directly; leave it blank to see an illustrative example instead.</p>

        {/* Material modifiers */}
        {rule.materialModifiers.length > 0 && (
          <div>
            <label className="block text-[10px] font-mono text-text-secondary mb-1.5 tracking-widest">MATERIAL CONDITION MODIFIER</label>
            <div className="flex gap-1.5 flex-wrap">
              <button type="button" onClick={() => setModifier('')} className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition ${modifier === '' ? 'bg-accent text-white border-accent' : 'bg-surface border-border text-text-secondary hover:border-accent/50'}`}>RFS (default)</button>
              {rule.materialModifiers.filter((m) => m !== 'RFS').map((m) => (
                <button key={m} type="button" onClick={() => setModifier(m)} title={m === 'MMC' ? 'Maximum Material Condition' : 'Least Material Condition'} className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition ${modifier === m ? 'bg-accent text-white border-accent' : 'bg-surface border-border text-text-secondary hover:border-accent/50'}`}>
                  {m === 'MMC' ? 'Ⓜ MMC' : 'Ⓛ LMC'}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Extra standard-recognized modifiers */}
        {rule.extraModifiers.length > 0 && (
          <div>
            <label className="block text-[10px] font-mono text-text-secondary mb-1.5 tracking-widest">ADDITIONAL MODIFIERS</label>
            <div className="flex gap-1.5 flex-wrap">
              {rule.extraModifiers.map((m) => {
                const active = extraMods.includes(m.code);
                return (
                  <button
                    key={m.code}
                    type="button"
                    title={m.label}
                    onClick={() => setExtraMods((prev) => (active ? prev.filter((x) => x !== m.code) : [...prev, m.code]))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition ${active ? 'bg-accent text-white border-accent' : 'bg-surface border-border text-text-secondary hover:border-accent/50'}`}
                  >
                    {m.symbol} {m.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Datum references */}
        {maxDatums > 0 && (
          <div>
            <label className="block text-[10px] font-mono text-text-secondary mb-1.5 tracking-widest">DATUM REFERENCE FRAME</label>
            <div className="flex gap-2 flex-wrap items-center">
              {datums.map((d, i) => (
                <div key={i} className="flex items-center gap-1 rounded-lg border border-border bg-surface px-2 py-1">
                  <select value={d} onChange={(e) => setDatums((prev) => prev.map((x, xi) => (xi === i ? e.target.value : x)))} className="bg-transparent text-sm font-mono text-text-primary focus:outline-none">
                    {['A', 'B', 'C', 'D', 'E'].map((letter) => <option key={letter} value={letter}>{letter}</option>)}
                  </select>
                  <button type="button" onClick={() => setDatums((prev) => prev.filter((_, xi) => xi !== i))} className="text-text-secondary hover:text-red-500 text-xs px-1">✕</button>
                </div>
              ))}
              {datums.length < maxDatums && (
                <button type="button" onClick={() => setDatums((prev) => [...prev, ['A', 'B', 'C', 'D', 'E'][prev.length] || 'A'])} className="text-xs font-mono px-2.5 py-1.5 rounded-lg border border-dashed border-accent/50 text-accent hover:bg-accent/10 transition">+ Add Datum</button>
              )}
            </div>
            <p className="text-[10px] text-text-secondary mt-1.5">{card.datumRequirementText}</p>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex gap-2 flex-wrap pt-1">
          <button type="button" onClick={copyFcf} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-border bg-surface text-text-primary hover:border-accent/60 transition">📋 Copy FCF</button>
          <button type="button" onClick={() => downloadFcf('svg')} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-border bg-surface text-text-primary hover:border-accent/60 transition">⬇ SVG</button>
          <button type="button" onClick={() => downloadFcf('png')} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-border bg-surface text-text-primary hover:border-accent/60 transition">⬇ PNG</button>
          <button type="button" onClick={resetAll} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 transition">↺ Reset</button>
        </div>

        {/* Learning mode tabs */}
        <div className="pt-2">
          <div className="flex gap-1 flex-wrap border-b border-border">
            {LEARNING_TABS.map((t) => (
              <button key={t.id} type="button" onClick={() => setLearningTab(t.id)} className={`px-3 py-2 text-[11px] font-bold border-b-2 transition ${learningTab === t.id ? 'border-accent text-accent' : 'border-transparent text-text-secondary hover:text-text-primary'}`}>
                {t.label}
              </button>
            ))}
          </div>
          <div className="pt-3 text-[12px] text-text-secondary leading-relaxed space-y-2">
            {learningTab === 'concept' && <p>{card.simpleExplanation}</p>}
            {learningTab === 'zone' && <p>{card.deepDive.toleranceZone}</p>}
            {learningTab === 'inspect' && <p>{card.deepDive.inspectionMethod}</p>}
            {learningTab === 'app' && <p>Typical applications: {card.typicalApplication.join(', ')}.</p>}
            {learningTab === 'calc' && (
              <div className="space-y-2.5">
                <p className="text-[10px] font-mono text-amber-600">Simplified educational example with illustrative numbers — not a standards-compliant inspection report.</p>
                <div><span className="font-bold text-text-primary">Given:</span> {calc.given.join('; ')}</div>
                <div><span className="font-bold text-text-primary">Formula ({calc.formulaLabel}):</span> <code className="font-mono">{calc.formula}</code></div>
                <ol className="list-decimal ml-5 space-y-1">
                  {calc.steps.map((s, i) => <li key={i}>{s}</li>)}
                </ol>
                <div className={`rounded-lg px-3 py-2 font-mono text-xs font-bold ${calc.pass ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                  Measured {calc.measured.toFixed(4)} {calc.unit} vs Allowed {calc.allowed.toFixed(4)} {calc.unit} — {calc.pass ? 'PASS' : 'FAIL'}
                </div>
                <p>{calc.explanation}</p>
              </div>
            )}
            <p className="text-[10px] font-mono text-text-secondary/70 pt-1">{card.deepDive.asmeStandard}</p>
          </div>
        </div>
      </div>

      {/* ── RIGHT: SINGLE MASTER 3D GEARBOX ASSEMBLY ── */}
      <div className="lg:sticky lg:top-6 space-y-2">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold text-text-primary flex items-center gap-2">
            <GdtSymbolSvg name={card.svgName} size={16} color={catMeta.color} /> {card.name} — Master Gearbox Assembly
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full" style={{ color: catMeta.color, borderColor: `${catMeta.color}55`, borderWidth: 1 }}>{card.categoryLabel}</span>
        </div>
        <div className="h-[480px] rounded-2xl overflow-hidden border border-border bg-[#040810]">
          <GdtAssemblyViewer selectedId={selectedId} />
        </div>
        <div className="rounded-xl border border-border bg-surface-elevated px-4 py-2.5 font-mono text-xs flex items-center justify-between">
          <span className="text-text-secondary">Nominal <span className="text-text-primary font-bold">{nominalDim || '—'}</span> {unit}{upperDev && ` +${upperDev}`}{lowerDev && ` ${lowerDev}`}</span>
          <span className={`font-bold ${calc.pass ? 'text-emerald-600' : 'text-red-600'}`}>{actualOverride !== null ? `${calc.measured.toFixed(3)} ${unit} — ${calc.pass ? 'PASS' : 'FAIL'}` : 'enter actual value'}</span>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════
// ═══════════════════════════════════════════════════
// MAIN PAGE
// ═══════════════════════════════════════════════════
const TABS = [
  { id: 'theory', label: 'GD&T Fundamentals Guide' },
  { id: 'lab', label: 'Mechanical Part 3D Lab' },
  { id: 'fcf', label: 'FCF Builder' },
  { id: 'practice', label: 'Practice Quiz' },
];

const CAT_ORDER = ['FORM', 'PROFILE', 'ORIENTATION', 'RUNOUT', 'LOCATION'];

const SYMBOL_ORDER_BY_CAT: Record<string, string[]> = {
  FORM: ['straightness', 'flatness', 'circularity', 'cylindricity'],
  PROFILE: ['profile-line', 'profile-surface'],
  ORIENTATION: ['angularity', 'perpendicularity', 'parallelism'],
  RUNOUT: ['circular-runout', 'total-runout'],
  LOCATION: ['position', 'concentricity', 'symmetry'],
};

export default function GdtFundamentals() {
  const [activeTab, setActiveTab] = useState('theory');
  const [selectedId, setSelectedId] = useState('flatness');
  const [isLabTheoryOpen, setIsLabTheoryOpen] = useState(false);
  const [labViewMode, setLabViewMode] = useState<'theory' | 'video'>('theory');
  const selected = GDT_LIBRARY.find((s) => s.id === selectedId)!;
  const cardData = useMemo(() => {
    return GDT_SYMBOLS_DATA.find((c) => c.id === selectedId) || GDT_SYMBOLS_DATA[0];
  }, [selectedId]);

  const grouped = useMemo(() => {
    const map: Record<string, typeof GDT_LIBRARY> = {};
    for (const cat of CAT_ORDER) {
      const order = SYMBOL_ORDER_BY_CAT[cat] || [];
      map[cat] = GDT_LIBRARY.filter((s) => s.cat === cat).sort(
        (a, b) => order.indexOf(a.id) - order.indexOf(b.id)
      );
    }
    return map;
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-background text-text-primary">
      <Navbar />

      {/* ── HERO ── */}
      <div className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-white via-white to-blue-50/50">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">Industrial Standards</span>
                <span className="text-slate-300">›</span>
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">GD&amp;T Fundamentals</span>
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-slate-900 font-tech">
                <TextReveal
                  text="GD&T 3D Symbol Lab"
                  highlightWords={['3D', 'Symbol', 'Lab']}
                  highlightClassName="text-blue-600"
                  delay={0.05}
                  stagger={0.06}
                />
              </h1>
              <FadeIn delay={0.18} yOffset={8}>
                <p className="text-sm text-slate-600 mt-2 max-w-lg leading-relaxed">
                  Every GD&amp;T symbol — animated in real Three.js WebGL. Click any symbol to see its live 3D visualization, tolerance zone, and engineering explanation.
                </p>
                <p className="text-[11px] font-mono text-slate-500 mt-2">
                  Educational visualization — verify against applicable engineering drawing &amp; standard for production use.
                </p>
              </FadeIn>
            </div>
            <div className="flex gap-2 flex-wrap">
              {['ISO 1101', 'ASME Y14.5', '14 Symbols', 'Live WebGL', '3D Animated'].map((tag) => (
                <span key={tag} className="text-[11px] font-mono font-semibold px-3 py-1 rounded-full border border-blue-200 text-blue-700 bg-blue-50">{tag}</span>
              ))}
            </div>
          </div>

          {/* Tab navigation */}
          <div className="flex gap-1.5 mt-7 flex-wrap">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`relative px-4 py-2 rounded-xl text-xs font-bold tracking-wide border transition z-10 ${
                  activeTab === t.id
                    ? 'text-white border-blue-600'
                    : 'bg-white border-slate-200 text-slate-600 hover:border-blue-300 hover:text-slate-900'
                }`}
              >
                {activeTab === t.id && (
                  <motion.span
                    layoutId="gdtTabPill"
                    transition={{ duration: 0.25, ease: JITTER_EASE }}
                    className="absolute inset-0 bg-blue-600 rounded-xl shadow-sm -z-10"
                  />
                )}
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* ══ TAB: GD&T FUNDAMENTALS & THEORY (SECTIONS 1-13) ══ */}
        {activeTab === 'theory' && (
          <SectionTransition transitionKey="theory" className="max-w-7xl mx-auto px-4 py-8 w-full">
            <GdtTheorySection />
          </SectionTransition>
        )}
      </AnimatePresence>

      {/* ══ TAB: 3D SYMBOL LAB ══ */}
      {activeTab === 'lab' && (
        <div className="max-w-7xl mx-auto px-4 py-8">
          {/* INITIAL SYMBOL SELECTION SCREEN — ONLY SYMBOL NAMES */}
          <div className="space-y-8">
            <div className="rounded-2xl border border-cyan-200/80 bg-gradient-to-r from-sky-50 via-white to-cyan-50/60 p-6 shadow-xs">
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                Select a GD&amp;T Symbol to Begin
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Choose any geometric characteristic below to open its full-screen theory module and interactive video explanation.
              </p>
            </div>

            {CAT_ORDER.map((cat) => {
              const items = grouped[cat];
              const catItem = items[0];
              return (
                <div key={cat} className="space-y-3">
                  <div
                    className="text-xs font-mono font-bold tracking-widest uppercase px-1"
                    style={{ color: catItem.catColor }}
                  >
                    {cat}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(item.id);
                          setLabViewMode('theory');
                          setIsLabTheoryOpen(true);
                        }}
                        className="group flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-left shadow-xs hover:border-cyan-400 hover:bg-sky-50/70 hover:shadow-md hover:shadow-cyan-100/60 hover:-translate-y-0.5 transition-all"
                      >
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-200 bg-sky-50 text-2xl font-bold text-cyan-700 group-hover:bg-cyan-100 transition">
                          {item.sym}
                        </span>
                        <span className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-cyan-900 transition">
                          {item.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* FULL-SCREEN EXPANDABLE THEORY & VIDEO OVERLAY */}
          <AnimatePresence>
            {isLabTheoryOpen &&
              (labViewMode === 'theory' ? (
                <LabSymbolTheoryView
                  key={`theory-${selectedId}`}
                  symbol={selected}
                  cardData={cardData}
                  onBackToSymbols={() => setIsLabTheoryOpen(false)}
                  onExploreVideo={() => setLabViewMode('video')}
                />
              ) : (
                <div className="fixed inset-0 z-50 w-screen h-screen bg-slate-950 flex flex-col">
                  <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 sm:px-6 py-3">
                    <button
                      type="button"
                      onClick={() => setLabViewMode('theory')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-500/10 px-3.5 py-1.5 text-xs sm:text-sm font-bold text-cyan-300 hover:bg-cyan-500/20 transition"
                    >
                      ← Back to Theory
                    </button>
                    <div className="text-xs sm:text-sm font-bold text-white">
                      {selected.sym} {selected.name} — Video Explanation
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsLabTheoryOpen(false)}
                      className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-700 transition"
                    >
                      Back to Symbols
                    </button>
                  </div>
                  <div className="flex-1 min-h-0 p-2 sm:p-4">
                    <Viewer3D key={selectedId} id={selectedId} />
                  </div>
                </div>
              ))}
          </AnimatePresence>
        </div>
      )}

      {/* ══ TAB: FCF BUILDER ══ */}
      {activeTab === 'fcf' && (
        <div className="max-w-7xl mx-auto px-4 py-12 space-y-8">
          <div>
            <h2 className="text-2xl font-black text-text-primary">GD&amp;T SYMBOL EXPLORER + FEATURE CONTROL FRAME BUILDER</h2>
            <p className="text-sm text-text-secondary mt-2">
              Select any of the 14 GD&amp;T characteristics to load its dedicated 3D model, build a standards-correct Feature Control Frame, and walk through a worked calculation example.
            </p>
          </div>
          <div className="bg-surface border border-border rounded-2xl p-6">
            <FcfBuilder />
          </div>
          <div className="bg-surface-elevated border border-border rounded-2xl p-5 text-sm text-text-secondary space-y-2">
            <h4 className="text-xs font-mono font-bold text-accent tracking-widest">FCF READING GUIDE</h4>
            <ul className="list-disc ml-5 space-y-1 text-xs leading-relaxed">
              <li><strong className="text-text-primary">Cell 1 — Symbol:</strong> The geometric characteristic being controlled (e.g., ⊕ Position)</li>
              <li><strong className="text-text-primary">Cell 2 — Tolerance:</strong> The tolerance value with optional Ø for cylindrical zone</li>
              <li><strong className="text-text-primary">Cells 3–5 — Datums:</strong> Reference datums in order of precedence (primary, secondary, tertiary)</li>
            </ul>
          </div>
        </div>
      )}

      {/* ══ TAB: PRACTICE ══ */}
      {activeTab === 'practice' && (
        <div className="max-w-4xl mx-auto px-4 py-12 space-y-6">
          <div>
            <h2 className="text-2xl font-black text-slate-900 font-tech">Practice Quiz</h2>
            <p className="text-sm text-slate-600 mt-1">20 questions covering GD&amp;T fundamentals, form, orientation, location, runout, standards, and measurement.</p>
          </div>
          <GdtPracticeQuiz />
        </div>
      )}

      <Footer />
    </div>
  );
}
