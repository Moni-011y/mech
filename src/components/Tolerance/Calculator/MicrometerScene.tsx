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
// Outside micrometer: the shaft is clamped between the anvil (left face) and the spindle (right face)
const ANVIL_L = 0.35;
const L_BOSS_X = SHAFT_X0 - ANVIL_L - 0.2; // frame tip that carries the anvil
const R_BOSS_X = SHAFT_X1 + 0.35 + 0.2; // frame tip that carries the spindle
const ARC = { cx: (L_BOSS_X + R_BOSS_X) / 2, rc: (R_BOSS_X - L_BOSS_X) / 2, half: 0.44, depth: 0.42 };
const PLATFORM_Y = -(ARC.rc + ARC.half) - 0.1;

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

/** Front of the digital unit: LCD + button legends. Redrawn when the reading changes. */
function drawFace(c: HTMLCanvasElement, text: string) {
  const g = c.getContext('2d')!;
  const W = c.width, H = c.height;
  g.clearRect(0, 0, W, H);
  const body = g.createLinearGradient(0, 0, 0, H);
  body.addColorStop(0, '#323a46');
  body.addColorStop(0.5, '#1d232c');
  body.addColorStop(1, '#14181f');
  g.fillStyle = body;
  roundRect(g, 0, 0, W, H, 60);
  g.fill();
  // dark bezel + LCD
  g.fillStyle = '#0a0d12';
  roundRect(g, 34, 30, W - 68, 250, 26);
  g.fill();
  const lcd = g.createLinearGradient(0, 48, 0, 262);
  lcd.addColorStop(0, '#d6e0db');
  lcd.addColorStop(1, '#aebcb5');
  g.fillStyle = lcd;
  roundRect(g, 52, 48, W - 104, 214, 14);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.32)';
  roundRect(g, 58, 54, W - 116, 40, 12);
  g.fill();
  // digits, shrunk until the whole reading fits
  const maxW = W - 104 - 60;
  let size = 150;
  do {
    g.font = `italic 700 ${size}px "Courier New", monospace`;
    if (g.measureText(text).width <= maxW) break;
    size -= 4;
  } while (size > 40);
  g.fillStyle = '#16201c';
  g.textAlign = 'right';
  g.textBaseline = 'alphabetic';
  g.fillText(text, W - 78, 222);
  g.font = '700 32px Inter, Arial, sans-serif';
  g.fillText('mm', W - 70, 254);
  g.textAlign = 'left';
  g.font = '600 22px Inter, Arial, sans-serif';
  g.fillStyle = '#3d4b45';
  g.fillText('0.001', 72, 86);
  // legends above the blue buttons (the buttons are meshes)
  g.fillStyle = '#e5e7eb';
  g.font = '800 26px Inter, Arial, sans-serif';
  g.textAlign = 'center';
  ['ORIGIN', 'ZERO/ABS', 'HOLD'].forEach((t, i) => g.fillText(t, W * (0.2 + i * 0.3), H - 92));
  g.font = '700 22px Inter, Arial, sans-serif';
  g.fillStyle = '#9ca3af';
  g.fillText('IP65  •  0–75 mm  •  0.001 mm', W / 2, H - 26);
}

function makePadTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#16181c';
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#2c3038';
  for (let y = 4; y < 64; y += 8) for (let x = (y / 8) % 2 ? 8 : 4; x < 64; x += 8) { g.beginPath(); g.arc(x, y, 2.2, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2.5, 2.5);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** flat ring segment in the XY plane, extruded along +z */
function arcSlab(rIn: number, rOut: number, a0: number, a1: number, depth: number, holes: { a: number; r: number }[] = []) {
  const s = new THREE.Shape();
  s.absarc(ARC.cx, 0, rOut, a0, a1, false);
  s.absarc(ARC.cx, 0, rIn, a1, a0, true);
  s.closePath();
  for (const h of holes) {
    const p = new THREE.Path();
    p.absarc(ARC.cx + Math.cos(h.a) * ARC.rc, Math.sin(h.a) * ARC.rc, h.r, 0, Math.PI * 2, true);
    s.holes.push(p);
  }
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 4, curveSegments: 72 });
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

const D = THREE.MathUtils.degToRad;
const UNIT = { x0: R_BOSS_X + 0.25, w: 1.6, h: 1.46, cy: 0.06 };

function Micrometer({ reading }: { reading: number }) {
  const spindle = useRef<THREE.Group>(null!);
  const thimble = useRef<THREE.Group>(null!);
  const shown = useRef(0);
  const lastText = useRef('');
  const knurl = useMemo(makeKnurlTexture, []);
  const barrel = useMemo(makeBarrelTexture, []);
  const pad = useMemo(makePadTexture, []);
  const face = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 600; c.height = 552;
    drawFace(c, '0.000');
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return { c, t };
  }, []);

  const geos = useMemo(() => {
    const { rc, half, depth } = ARC;
    // C-frame below the part, tips rising to the anvil / spindle axis, with lightening holes
    const holes = [
      { a: D(203), r: 0.2 }, { a: D(252), r: 0.26 }, { a: D(275), r: 0.22 },
      { a: D(298), r: 0.26 }, { a: D(321), r: 0.2 }, { a: D(341), r: 0.15 },
    ];
    const frame = arcSlab(rc - half, rc + half, D(172), D(368), depth, holes);
    frame.translate(0, 0, -depth / 2);
    // black heat-insulating grip pad on the left-hand side of the frame (front and back)
    const padGeo = arcSlab(rc - half - 0.04, rc + half + 0.04, D(212), D(244), 0.08);
    // housing of the digital unit
    const { w, h } = UNIT, r = 0.2;
    const sh = new THREE.Shape();
    sh.moveTo(r, -h / 2);
    sh.lineTo(w - r, -h / 2); sh.quadraticCurveTo(w, -h / 2, w, -h / 2 + r);
    sh.lineTo(w, h / 2 - r); sh.quadraticCurveTo(w, h / 2, w - r, h / 2);
    sh.lineTo(r, h / 2); sh.quadraticCurveTo(0, h / 2, 0, h / 2 - r);
    sh.lineTo(0, -h / 2 + r); sh.quadraticCurveTo(0, -h / 2, r, -h / 2);
    const unit = new THREE.ExtrudeGeometry(sh, { depth: 0.56, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 6, curveSegments: 16 });
    unit.translate(0, 0, -0.28);
    return { frame, padGeo, unit };
  }, []);
  useEffect(() => () => {
    knurl.dispose(); barrel.dispose(); pad.dispose(); face.t.dispose();
    geos.frame.dispose(); geos.padGeo.dispose(); geos.unit.dispose();
  }, [knurl, barrel, pad, face, geos]);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    // spindle advances onto the part during the first 1.4 s while the thimble turns
    const p = Math.min(1, t / 1.4);
    const e = 1 - Math.pow(1 - p, 3);
    if (spindle.current) spindle.current.position.x = (1 - e) * 0.3;
    if (thimble.current) thimble.current.rotation.x = -(1 - e) * Math.PI * 3;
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

  const steel = { color: '#e6ebf0', metalness: 1, roughness: 0.16 } as const;
  const satin = { color: '#c3c9d0', metalness: 0.85, roughness: 0.3 } as const;
  const paint = { color: '#24272b', metalness: 0.85, roughness: 0.42 } as const; // black mild steel (black-oxide finish)
  const along = [0, 0, Math.PI / 2] as [number, number, number];
  const X = (x: number) => [x, 0, 0] as [number, number, number];
  const faceZ = 0.28 + 0.08 + 0.003;
  const ux = (u: number) => UNIT.x0 + u * UNIT.w;
  return (
    <group>
      {/* C-frame (satin steel) */}
      <mesh geometry={geos.frame} castShadow>
        <meshPhysicalMaterial {...paint} clearcoat={0.2} clearcoatRoughness={0.5} />
      </mesh>
      {[ARC.depth / 2 + 0.05, -ARC.depth / 2 - 0.05 - 0.08].map((z) => (
        <mesh key={z} geometry={geos.padGeo} position={[0, 0, z]}>
          <meshStandardMaterial map={pad} roughness={0.85} metalness={0} />
        </mesh>
      ))}
      {/* anvil side: frame boss + carbide-faced anvil touching the part's left face */}
      <mesh position={X(L_BOSS_X)} rotation={along}>
        <cylinderGeometry args={[0.33, 0.33, 0.5, 48]} />
        <meshPhysicalMaterial {...paint} clearcoat={0.2} clearcoatRoughness={0.5} />
      </mesh>
      <mesh position={X(SHAFT_X0 - ANVIL_L / 2 - 0.05)} rotation={along}>
        <cylinderGeometry args={[0.15, 0.15, ANVIL_L + 0.1, 40]} />
        <meshStandardMaterial {...steel} />
      </mesh>
      {/* spindle side: frame boss */}
      <mesh position={X(R_BOSS_X)} rotation={along}>
        <cylinderGeometry args={[0.33, 0.33, 0.5, 48]} />
        <meshPhysicalMaterial {...paint} clearcoat={0.2} clearcoatRoughness={0.5} />
      </mesh>
      {/* spindle (advances onto the part's right face) */}
      <group ref={spindle}>
        <mesh position={X(SHAFT_X1 + 0.3)} rotation={along}>
          <cylinderGeometry args={[0.15, 0.15, 0.6, 40]} />
          <meshStandardMaterial {...steel} />
        </mesh>
      </group>
      {/* digital unit */}
      <mesh geometry={geos.unit} position={[UNIT.x0, UNIT.cy, 0]}>
        <meshPhysicalMaterial color="#1c2129" metalness={0.3} roughness={0.35} clearcoat={0.8} clearcoatRoughness={0.15} />
      </mesh>
      <mesh position={[UNIT.x0 + UNIT.w / 2, UNIT.cy, faceZ]}>
        <planeGeometry args={[UNIT.w + 0.12, UNIT.h + 0.12]} />
        <meshStandardMaterial map={face.t} roughness={0.35} metalness={0.1} />
      </mesh>
      {[0.2, 0.5, 0.8].map((u) => (
        <mesh key={u} position={[UNIT.x0 - 0.06 + u * (UNIT.w + 0.12), UNIT.cy + (UNIT.h + 0.12) / 2 - 0.73 * (UNIT.h + 0.12), faceZ + 0.025]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.075, 0.08, 0.05, 28]} />
          <meshPhysicalMaterial color="#0f1318" roughness={0.4} metalness={0.2} clearcoat={0.6} />
        </mesh>
      ))}
      {/* spindle lock lever on top */}
      <mesh position={[ux(0.12), UNIT.cy + UNIT.h / 2 + 0.16, 0.05]}>
        <cylinderGeometry args={[0.13, 0.15, 0.22, 32]} />
        <meshPhysicalMaterial color="#111418" roughness={0.45} clearcoat={0.5} />
      </mesh>
      {/* sleeve with graduations */}
      <mesh position={X(ux(1) + 0.38)} rotation={along}>
        <cylinderGeometry args={[0.23, 0.23, 0.6, 64, 1, true]} />
        <meshStandardMaterial map={barrel} metalness={0.85} roughness={0.28} />
      </mesh>
      <mesh position={X(ux(1) + 0.1)} rotation={along}>
        <cylinderGeometry args={[0.3, 0.3, 0.12, 48]} />
        <meshStandardMaterial {...satin} />
      </mesh>
      {/* thimble + ratchet (turn while the spindle advances) */}
      <group ref={thimble} position={X(ux(1) + 1.05)}>
        <mesh position={X(-0.32)} rotation={[0, 0, -Math.PI / 2]}>
          <cylinderGeometry args={[0.26, 0.33, 0.1, 64]} />
          <meshStandardMaterial {...steel} />
        </mesh>
        <mesh position={X(-0.1)} rotation={along}>
          <cylinderGeometry args={[0.33, 0.33, 0.34, 64]} />
          <meshStandardMaterial map={barrel} metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={X(0.26)} rotation={along}>
          <cylinderGeometry args={[0.34, 0.34, 0.38, 64]} />
          <meshStandardMaterial color="#b8c0ca" map={knurl} bumpMap={knurl} bumpScale={3} metalness={0.9} roughness={0.42} />
        </mesh>
        <mesh position={X(0.58)} rotation={along}>
          <cylinderGeometry args={[0.22, 0.22, 0.26, 48]} />
          <meshStandardMaterial color="#b8c0ca" map={knurl} bumpMap={knurl} bumpScale={1.5} metalness={0.9} roughness={0.4} />
        </mesh>
        <mesh position={X(0.75)} rotation={along}>
          <cylinderGeometry args={[0.17, 0.22, 0.08, 48]} />
          <meshStandardMaterial {...steel} />
        </mesh>
      </group>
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
    <group position={[ARC.cx, PLATFORM_Y, 0]} scale={1.05}>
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
        <color attach="background" args={['#6f7f95']} />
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
    <Canvas camera={{ position: [-2.4, 2.0, 16.4], fov: 29 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }}>
      <Suspense fallback={null}>
        <Studio />
        <group position={[-0.35, 0, 0]}>
          <Shaft />
          <ToleranceBand ok={inTolerance} />
          <DimensionArrow label={label} />
          <Micrometer reading={reading} />
          <Platform />
        </group>
      </Suspense>
      <OrbitControls enableZoom={false} enablePan={false} target={[0.2, -0.75, 0]} minPolarAngle={Math.PI / 4} maxPolarAngle={Math.PI / 1.9} />
    </Canvas>
  );
}
