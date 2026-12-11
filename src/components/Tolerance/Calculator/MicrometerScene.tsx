import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Html, Lightformer, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

// Scene units: the 50 mm shaft is drawn 4.2 units long.
const SHAFT_L = 4.2;
const SHAFT_R = 1.0;
const SHAFT_X0 = -3.0; // left end
const SHAFT_X1 = SHAFT_X0 + SHAFT_L; // right end (micrometer contact)
const BAND_X = SHAFT_X0 + SHAFT_L * 0.5;
const PLATFORM_Y = -1.18;

export interface MicrometerSceneProps {
  /** label shown on the dimension arrow, e.g. "50 ± 0.05 mm" */
  label: string;
  /** value shown on the micrometer display (mm) */
  reading: number;
  /** true when the reading lies inside the limits */
  inTolerance: boolean;
}

/* ───────────── textures ───────────── */

function makeKnurlTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#9aa3ad';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#4a525c';
  g.lineWidth = 3;
  for (let i = -128; i < 256; i += 16) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke();
    g.beginPath(); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(10, 3);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeBarrelTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createLinearGradient(0, 0, 0, 128);
  grd.addColorStop(0, '#dfe4ea'); grd.addColorStop(0.5, '#b9c1cb'); grd.addColorStop(1, '#dfe4ea');
  g.fillStyle = grd;
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = '#1f2937';
  g.fillRect(0, 62, 512, 3); // datum line
  for (let i = 0; i <= 25; i++) {
    const x = 12 + i * 19.5;
    const major = i % 5 === 0;
    g.fillRect(x, major ? 30 : 44, 2.2, major ? 32 : 18);
    g.fillRect(x + 9.75, 65, 2.2, 14); // half-mm marks below the line
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeGlowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, 'rgba(120,190,255,0.85)');
  grd.addColorStop(0.45, 'rgba(60,140,255,0.35)');
  grd.addColorStop(1, 'rgba(60,140,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

/** Front plate of the digital micrometer: LCD + button legends. Redrawn when the reading changes. */
function drawFace(c: HTMLCanvasElement, text: string) {
  const g = c.getContext('2d')!;
  const W = c.width, H = c.height;
  g.clearRect(0, 0, W, H);
  // body
  const body = g.createLinearGradient(0, 0, 0, H);
  body.addColorStop(0, '#2b323d');
  body.addColorStop(1, '#161b23');
  g.fillStyle = body;
  roundRect(g, 0, 0, W, H, 48);
  g.fill();
  // bezel
  g.fillStyle = '#0d1117';
  roundRect(g, 34, 34, W - 68, 250, 26);
  g.fill();
  // LCD glass
  const lcd = g.createLinearGradient(0, 50, 0, 270);
  lcd.addColorStop(0, '#dfe9e6');
  lcd.addColorStop(1, '#b7c7c3');
  g.fillStyle = lcd;
  roundRect(g, 52, 52, W - 104, 214, 16);
  g.fill();
  // digits
  g.fillStyle = '#1b2626';
  g.font = 'italic 700 150px "Courier New", monospace';
  g.textAlign = 'right';
  g.textBaseline = 'alphabetic';
  g.fillText(text, W - 92, 214);
  g.font = '700 38px Inter, Arial, sans-serif';
  g.fillText('mm', W - 76, 254);
  g.textAlign = 'left';
  g.font = '600 22px Inter, Arial, sans-serif';
  g.fillStyle = '#41504f';
  g.fillText('0.001', 74, 92);
  // button legends
  g.fillStyle = '#e5e7eb';
  g.font = '700 30px Inter, Arial, sans-serif';
  g.textAlign = 'center';
  ['ON/OFF', 'ZERO', 'mm/in'].forEach((t, i) => g.fillText(t, W * (0.22 + i * 0.28), H - 34));
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/* ───────────── parts ───────────── */

function Shaft() {
  // turned bar with small chamfers on both ends, built as a lathe profile
  const geo = useMemo(() => {
    const ch = 0.06;
    const h = SHAFT_L / 2;
    const pts = [
      new THREE.Vector2(0, -h),
      new THREE.Vector2(SHAFT_R - ch, -h),
      new THREE.Vector2(SHAFT_R, -h + ch),
      new THREE.Vector2(SHAFT_R, h - ch),
      new THREE.Vector2(SHAFT_R - ch, h),
      new THREE.Vector2(0, h),
    ];
    return new THREE.LatheGeometry(pts, 96);
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo} position={[SHAFT_X0 + SHAFT_L / 2, 0, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
      <meshPhysicalMaterial color="#d9e0e8" metalness={0.95} roughness={0.2} clearcoat={0.5} clearcoatRoughness={0.2} />
    </mesh>
  );
}

function circle(x: number, r: number, n = 96) {
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push([x, Math.cos(a) * r, Math.sin(a) * r]);
  }
  return pts;
}

function ToleranceBand({ ok }: { ok: boolean }) {
  const mat = useRef<THREE.MeshPhysicalMaterial>(null!);
  const col = ok ? '#38a8ff' : '#ff5a5a';
  useFrame(({ clock }) => {
    const s = 0.5 + 0.5 * Math.sin(clock.elapsedTime * 2.2);
    if (mat.current) {
      mat.current.opacity = 0.32 + 0.14 * s;
      mat.current.emissiveIntensity = 0.55 + 0.45 * s;
    }
  });
  const w = 0.95;
  return (
    <group>
      <mesh position={[BAND_X, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[SHAFT_R + 0.07, SHAFT_R + 0.07, w, 96, 1, true]} />
        <meshPhysicalMaterial ref={mat} color={col} emissive={col} transparent opacity={0.4} roughness={0.1} transmission={0.2} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {[-w / 2, w / 2].map((dx) => (
        <mesh key={dx} position={[BAND_X + dx, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[SHAFT_R + 0.075, 0.018, 12, 120]} />
          <meshBasicMaterial color={ok ? '#9fd8ff' : '#ffb4b4'} toneMapped={false} />
        </mesh>
      ))}
      {[-w / 4, w / 4].map((dx) => (
        <Line key={dx} points={circle(BAND_X + dx, SHAFT_R + 0.08)} color={ok ? '#dff2ff' : '#ffe0e0'} lineWidth={1.4} dashed dashSize={0.07} gapSize={0.06} />
      ))}
      {/* dashed centre line dropping to the platform */}
      <Line points={[[BAND_X, SHAFT_R + 0.1, 0.02], [BAND_X, PLATFORM_Y, 0.02]]} color="#7cc4ff" lineWidth={1} dashed dashSize={0.08} gapSize={0.07} transparent opacity={0.7} />
    </group>
  );
}

function DimensionArrow({ label }: { label: string }) {
  const y = SHAFT_R + 0.85;
  const col = '#1d4ed8';
  return (
    <group>
      <Line points={[[SHAFT_X0, SHAFT_R + 0.08, 0], [SHAFT_X0, y + 0.22, 0]]} color={col} lineWidth={1.6} />
      <Line points={[[SHAFT_X1, SHAFT_R + 0.08, 0], [SHAFT_X1, y + 0.22, 0]]} color={col} lineWidth={1.6} />
      <Line points={[[SHAFT_X0 + 0.2, y, 0], [SHAFT_X1 - 0.2, y, 0]]} color={col} lineWidth={2.2} />
      <mesh position={[SHAFT_X0 + 0.12, y, 0]} rotation={[0, 0, Math.PI / 2]}>
        <coneGeometry args={[0.08, 0.25, 16]} />
        <meshBasicMaterial color={col} />
      </mesh>
      <mesh position={[SHAFT_X1 - 0.12, y, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.08, 0.25, 16]} />
        <meshBasicMaterial color={col} />
      </mesh>
      <Html position={[(SHAFT_X0 + SHAFT_X1) / 2, y + 0.42, 0]} center zIndexRange={[20, 0]}>
        <div
          className="whitespace-nowrap text-[26px] sm:text-[32px] font-extrabold tracking-tight text-[#1d4ed8] select-none"
          style={{ fontFamily: 'Inter, system-ui, sans-serif', textShadow: '0 0 12px rgba(255,255,255,0.95), 0 0 24px rgba(147,197,253,0.8)' }}
        >
          {label}
        </div>
      </Html>
    </group>
  );
}

function Micrometer({ reading }: { reading: number }) {
  const group = useRef<THREE.Group>(null!);
  const shown = useRef(0);
  const lastText = useRef('');
  const knurl = useMemo(makeKnurlTexture, []);
  const barrel = useMemo(makeBarrelTexture, []);
  const face = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 640; c.height = 520;
    drawFace(c, '0.000');
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return { c, t };
  }, []);
  useEffect(() => () => { knurl.dispose(); barrel.dispose(); face.t.dispose(); }, [knurl, barrel, face]);

  // C-frame body: rounded plate, extruded
  const frameGeo = useMemo(() => {
    const w = 1.7, h = 1.55, r = 0.28;
    const s = new THREE.Shape();
    s.moveTo(r, 0);
    s.lineTo(w - r, 0); s.quadraticCurveTo(w, 0, w, r);
    s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h);
    s.lineTo(r, h); s.quadraticCurveTo(0, h, 0, h - r);
    s.lineTo(0, r); s.quadraticCurveTo(0, 0, r, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 4, curveSegments: 16 });
    g.translate(0, 0, -0.25);
    return g;
  }, []);
  useEffect(() => () => frameGeo.dispose(), [frameGeo]);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    // slide in and seat against the shaft face during the first 1.4 s
    const p = Math.min(1, t / 1.4);
    const e = 1 - Math.pow(1 - p, 3);
    if (group.current) group.current.position.x = SHAFT_X1 + (1 - e) * 1.2;
    // display counts towards the reading
    const target = p < 1 ? reading * e : reading;
    shown.current += (target - shown.current) * Math.min(1, dt * 8);
    if (Math.abs(target - shown.current) < 0.0005) shown.current = target;
    const txt = shown.current.toFixed(3);
    if (txt !== lastText.current) {
      lastText.current = txt;
      drawFace(face.c, txt);
      face.t.needsUpdate = true;
    }
  });

  const steel = { color: '#d6dce3', metalness: 1, roughness: 0.25 } as const;
  return (
    <group ref={group} position={[SHAFT_X1, 0, 0]}>
      {/* spindle (contact face at x = 0) */}
      <mesh position={[0.22, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.15, 0.15, 0.44, 40]} />
        <meshStandardMaterial {...steel} />
      </mesh>
      {/* frame + display */}
      <mesh geometry={frameGeo} position={[0.42, -1.18, 0]}>
        <meshPhysicalMaterial color="#3a4250" metalness={0.55} roughness={0.42} clearcoat={0.6} clearcoatRoughness={0.3} />
      </mesh>
      <mesh position={[0.42 + 0.85, -1.18 + 0.775, 0.315]}>
        <planeGeometry args={[1.62, 1.32]} />
        <meshStandardMaterial map={face.t} roughness={0.35} metalness={0.1} />
      </mesh>
      {/* buttons */}
      {[0.22, 0.5, 0.78].map((u) => (
        <mesh key={u} position={[0.42 + 0.04 + u * 1.62, -1.18 + 0.36, 0.33]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.06, 24]} />
          <meshStandardMaterial color="#1a1f27" roughness={0.5} metalness={0.2} />
        </mesh>
      ))}
      {/* lock nut */}
      <mesh position={[2.22, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.24, 0.24, 0.16, 6]} />
        <meshStandardMaterial {...steel} roughness={0.3} />
      </mesh>
      {/* barrel / sleeve with graduations */}
      <mesh position={[2.72, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.2, 0.2, 0.86, 48, 1, true]} />
        <meshStandardMaterial map={barrel} metalness={0.85} roughness={0.3} />
      </mesh>
      {/* thimble (bevelled lead + knurled grip) */}
      <mesh position={[3.25, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <cylinderGeometry args={[0.24, 0.27, 0.2, 48]} />
        <meshStandardMaterial {...steel} />
      </mesh>
      <mesh position={[3.68, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.29, 0.29, 0.68, 64]} />
        <meshStandardMaterial color="#b8c0ca" map={knurl} bumpMap={knurl} bumpScale={3} metalness={0.9} roughness={0.4} />
      </mesh>
      {/* ratchet */}
      <mesh position={[4.15, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.2, 0.2, 0.26, 40]} />
        <meshStandardMaterial {...steel} />
      </mesh>
      <mesh position={[4.34, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.16, 0.2, 0.12, 40]} />
        <meshStandardMaterial {...steel} />
      </mesh>
    </group>
  );
}

function Platform() {
  const glow = useMemo(makeGlowTexture, []);
  const rings = useRef<THREE.Group>(null!);
  useEffect(() => () => glow.dispose(), [glow]);
  useFrame(({ clock }) => {
    if (rings.current) rings.current.rotation.y = clock.elapsedTime * 0.15;
    rings.current?.children.forEach((m, i) => {
      const mat = (m as THREE.Mesh).material as THREE.MeshBasicMaterial;
      mat.opacity = 0.45 + 0.35 * Math.sin(clock.elapsedTime * 1.6 - i * 0.9) ** 2;
    });
  });
  return (
    <group position={[BAND_X + 0.4, PLATFORM_Y, 0]} scale={0.82}>
      {/* brushed metal disc */}
      <mesh position={[0, -0.09, 0]}>
        <cylinderGeometry args={[3.4, 3.55, 0.16, 96]} />
        <meshStandardMaterial color="#dbe4ef" metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[3.35, 96]} />
        <meshStandardMaterial color="#eef4fb" metalness={0.6} roughness={0.35} />
      </mesh>
      {/* glow pool */}
      <mesh position={[-0.4, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.5, 5.5]} />
        <meshBasicMaterial map={glow} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* holographic rings */}
      <group ref={rings}>
        {[1.35, 2.0, 2.65, 3.2].map((r, i) => (
          <mesh key={r} position={[0, 0.02 + i * 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[r, r + (i % 2 ? 0.025 : 0.05), 128, 1, 0, i === 1 ? Math.PI * 1.6 : Math.PI * 2]} />
            <meshBasicMaterial color="#4aa8ff" transparent opacity={0.7} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Studio() {
  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 8, 6]} intensity={1.6} />
      <directionalLight position={[-6, 3, -4]} intensity={0.6} color="#bcd7ff" />
      <pointLight position={[BAND_X, 0.5, 2.5]} intensity={6} distance={5} color="#5fb4ff" />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#9db1cb']} />
        <Lightformer form="rect" intensity={2.6} position={[0, 6, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[18, 18, 1]} />
        <Lightformer form="rect" intensity={3} position={[0, 2.5, 6]} scale={[16, 1.4, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[0, -1.5, 6]} scale={[16, 1, 1]} color="#9cc8ff" />
        <Lightformer form="rect" intensity={1.6} position={[-8, 2, 0]} rotation={[0, Math.PI / 2, 0]} scale={[10, 4, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[8, 2, -2]} rotation={[0, -Math.PI / 2, 0]} scale={[10, 4, 1]} color="#dbe8ff" />
      </Environment>
    </>
  );
}

export default function MicrometerScene({ label, reading, inTolerance }: MicrometerSceneProps) {
  return (
    <Canvas camera={{ position: [-4.7, 2.8, 10.0], fov: 29 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }}>
      <Suspense fallback={null}>
        <Studio />
        <group position={[-0.4, 0, 0]}>
          <Shaft />
          <ToleranceBand ok={inTolerance} />
          <DimensionArrow label={label} />
          <Micrometer reading={reading} />
          <Platform />
        </group>
      </Suspense>
      <OrbitControls enableZoom={false} enablePan={false} target={[1.0, -0.05, 0]} minPolarAngle={Math.PI / 4} maxPolarAngle={Math.PI / 1.9} />
    </Canvas>
  );
}
