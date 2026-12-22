import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Html, Lightformer } from '@react-three/drei';
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import { AXIS_Y, VOL, buildPump, dropAt, type V3 } from './pumpModel';

/* "What is a Product?" — a short, looping cinematic: a centrifugal water pump is assembled from its components
   (base and bearing frame, ball bearings, shaft, impeller, volute casing, suction cover), then a cutaway shows the
   impeller spinning and water moving through it. Everything is generated locally; no external assets. */

const LOOP = 18;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const sm = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};
const ramp = (t: number, a: number, b: number) => sm((t - a) / (b - a));

/* ---------------------------------------------------------------- timeline */

const PHASE = {
  frame: [1.6, 2.8],
  bearings: [3.0, 4.2],
  shaft: [4.4, 5.8],
  impeller: [6.0, 7.2],
  casing: [7.4, 8.6],
  cover: [8.8, 10.0],
  cutIn: [10.3, 11.1],
  run: [11.1, 15.4],
  cutOut: [15.4, 16.2],
} as const;
type Key = keyof typeof PHASE;
const at = (t: number, k: Key) => ramp(t, PHASE[k][0], PHASE[k][1]);

const LABELS: { k: Key; text: string; sub: string; p: [number, number, number]; flip?: boolean }[] = [
  { k: 'frame', text: 'Base & bearing frame', sub: 'cast iron', p: [-0.55, 0.42, 0.25], flip: true },
  { k: 'bearings', text: 'Ball bearings ×2', sub: 'support the shaft', p: [-1.7, AXIS_Y + 0.12, 0.1], flip: true },
  { k: 'shaft', text: 'Shaft', sub: 'carries the torque', p: [-1.2, AXIS_Y + 0.08, 0.05], flip: true },
  { k: 'impeller', text: 'Impeller', sub: 'bronze, 6 vanes', p: [0.47, AXIS_Y + 0.3, 0.1] },
  { k: 'casing', text: 'Volute casing', sub: 'collects the flow', p: [0.47, AXIS_Y + 0.62, -0.3] },
  { k: 'cover', text: 'Suction cover', sub: 'water enters here', p: [0.9, AXIS_Y + 0.2, 0.05] },
];

/* camera: one slow continuous move that starts and ends on the same frame so the loop is seamless */
const CAM: { t: number; p: V3; q: V3 }[] = [
  { t: 0, p: [4.2, 2.3, 6.2], q: [0.2, 0.62, 0] },
  { t: 3.2, p: [1.2, 1.7, 6.0], q: [-0.2, 0.66, 0] },
  { t: 6.4, p: [-2.4, 1.5, 4.9], q: [0.1, 0.7, 0] },
  { t: 9.4, p: [3.6, 1.55, 4.3], q: [0.2, 0.7, 0] },
  { t: 11.6, p: [2.1, 1.1, 2.9], q: [0.25, 0.74, 0] },
  { t: 14.4, p: [0.4, 1.25, 3.4], q: [0.0, 0.72, 0] },
  { t: 16.6, p: [3.4, 1.95, 5.4], q: [0.1, 0.64, 0] },
  { t: LOOP, p: [4.2, 2.3, 6.2], q: [0.2, 0.62, 0] },
];
function cam(t: number) {
  let i = 0;
  while (i < CAM.length - 2 && t > CAM[i + 1].t) i++;
  const u = (t - CAM[i].t) / (CAM[i + 1].t - CAM[i].t);
  const k0 = CAM[Math.max(0, i - 1)];
  const k1 = CAM[i];
  const k2 = CAM[i + 1];
  const k3 = CAM[Math.min(CAM.length - 1, i + 2)];
  const cr = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
  return {
    p: [0, 1, 2].map((j) => cr(k0.p[j], k1.p[j], k2.p[j], k3.p[j])) as V3,
    q: [0, 1, 2].map((j) => cr(k0.q[j], k1.q[j], k2.q[j], k3.q[j])) as V3,
  };
}

function Pump({ onLabels, veil }: { onLabels: (s: string) => void; veil: React.RefObject<HTMLDivElement | null> }) {
  const { gl, camera } = useThree();
  const kit = useMemo(() => buildPump(), []);
  const time = useRef(0);
  const spin = useRef(0);
  const last = useRef('');
  const tmp = useMemo(() => ({ v: new THREE.Vector3(), m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(1, 1, 1) }), []);

  useEffect(() => {
    gl.localClippingEnabled = true;
    return () => kit.dispose();
  }, [gl, kit]);

  useFrame((_, dt) => {
    time.current = (time.current + Math.min(dt, 0.05)) % LOOP;
    const t = time.current;

    // exploded -> assembled, one component group at a time
    const fr = at(t, 'frame');
    kit.frame.position.y = AXIS_Y - 0.9 * (1 - fr);
    kit.base.position.y = -0.35 * (1 - ramp(t, 0.6, 1.8));
    const br = at(t, 'bearings');
    const sh = at(t, 'shaft');
    const shaftX = -1.9 * (1 - sh);
    kit.shaft.position.x = shaftX;
    kit.bearings[0].position.x = -0.76 + shaftX - 0.9 * (1 - br);
    kit.bearings[1].position.x = -0.04 + shaftX - 1.3 * (1 - br);
    kit.impeller.position.x = VOL.X + 1.5 * (1 - at(t, 'impeller'));
    kit.casing.position.x = 2.0 * (1 - at(t, 'casing'));
    kit.casing.position.y = AXIS_Y + 0.15 * (1 - at(t, 'casing'));
    kit.cover.position.x = 2.6 * (1 - at(t, 'cover'));

    // cutaway opens the near half of the castings while it runs
    const cutK = at(t, 'cutIn') * (1 - at(t, 'cutOut'));
    kit.cut.constant = 0.02 + 1.2 * (1 - cutK);

    // rotor spins up, runs, coasts down
    const runK = ramp(t, PHASE.run[0] - 0.6, PHASE.run[0] + 0.8) * (1 - ramp(t, PHASE.cutOut[0], PHASE.cutOut[1] + 0.6));
    spin.current += dt * 22 * runK;
    kit.rotor.rotation.x = spin.current;
    kit.rotor.position.y = AXIS_Y;
    kit.rotor.position.z = 0;

    // water only while running and visible through the cutaway
    const drops = kit.drops;
    drops.visible = runK > 0.05;
    if (drops.visible) {
      for (let k = 0; k < kit.seed.length; k++) {
        const s = (kit.seed[k] + t * 0.42 * runK) % 1;
        dropAt(s, k, tmp.v);
        tmp.m.compose(tmp.v, tmp.q, tmp.s.setScalar(0.6 + 0.6 * runK));
        drops.setMatrixAt(k, tmp.m);
      }
      drops.instanceMatrix.needsUpdate = true;
    }

    const c = cam(t);
    camera.position.set(...c.p);
    camera.lookAt(...c.q);

    // fade at the loop seam
    if (veil.current) veil.current.style.opacity = String(Math.max(1 - ramp(t, 0, 0.9), ramp(t, LOOP - 0.7, LOOP)));

    // labels: each part named while it arrives
    let shown = '';
    for (const l of LABELS) if (t > PHASE[l.k][0] + 0.2 && t < PHASE[l.k][1] + 1.0) shown += l.k + ',';
    if (t > PHASE.run[0] + 0.4 && t < PHASE.cutOut[1]) shown += 'run,';
    if (shown !== last.current) {
      last.current = shown;
      onLabels(shown);
    }
  });

  return <primitive object={kit.root} />;
}

function Label({ text, sub, p, flip }: { text: string; sub: string; p: V3; flip?: boolean }) {
  return (
    <Html position={p} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
      <div className="relative" style={{ width: 0, height: 0 }}>
        <span className="absolute -left-[3px] -top-[3px] h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_6px_#67e8f9]" />
        <div
          className="absolute whitespace-nowrap rounded-md border border-white/20 bg-slate-950/70 px-1.5 py-0.5 text-white backdrop-blur-sm"
          style={flip ? { right: 8, top: -26 } : { left: 8, top: -26 }}
        >
          <div className="text-[10.5px] font-bold leading-tight">{text}</div>
          <div className="text-[9px] leading-tight text-slate-300">{sub}</div>
        </div>
      </div>
    </Html>
  );
}

export default function ProductFilm() {
  const box = useRef<HTMLDivElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [labels, setLabels] = useState('');
  // render only while on screen
  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={box} className="relative h-full w-full overflow-hidden rounded-[10px]" style={{ background: 'radial-gradient(120% 90% at 60% 35%, #1b2a44 0%, #0b1220 55%, #05080f 100%)' }}>
      <Canvas
        frameloop={visible ? 'always' : 'never'}
        shadows={{ type: THREE.PCFShadowMap }}
        dpr={[1, 1.75]}
        camera={{ fov: 30, position: CAM[0].p, near: 0.05, far: 60 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <fog attach="fog" args={['#0b1220', 7, 16]} />
        <ambientLight intensity={0.15} />
        <spotLight position={[2.6, 4.2, 2.8]} angle={0.5} penumbra={0.7} intensity={70} decay={1.6} color="#fff1dc" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} />
        <spotLight position={[-3.2, 2.2, -2.6]} angle={0.6} penumbra={0.8} intensity={45} decay={1.6} color="#7cb8ff" />
        <directionalLight position={[0.5, 2.5, 4]} intensity={0.35} color="#dbe7ff" />
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <circleGeometry args={[6, 64]} />
          <meshStandardMaterial color="#121a28" roughness={0.55} metalness={0.2} />
        </mesh>
        <Pump onLabels={setLabels} veil={veil} />
        {LABELS.filter((l) => labels.includes(l.k + ',')).map((l) => (
          <Label key={l.k} {...l} />
        ))}
        <Environment resolution={128} frames={1}>
          <Lightformer form="rect" intensity={2.2} position={[0, 4, 0]} rotation-x={Math.PI / 2} scale={[6, 2, 1]} color="#ffffff" />
          <Lightformer form="rect" intensity={1.2} position={[4, 1.5, 2]} rotation-y={-Math.PI / 2.4} scale={[3, 1.5, 1]} color="#ffe9cf" />
          <Lightformer form="rect" intensity={0.8} position={[-4, 1.2, -1]} rotation-y={Math.PI / 2} scale={[3, 1.5, 1]} color="#9cc9ff" />
        </Environment>
        <EffectComposer multisampling={4}>
          <Bloom intensity={0.55} luminanceThreshold={0.85} luminanceSmoothing={0.2} mipmapBlur radius={0.6} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          <Vignette offset={0.3} darkness={0.55} />
        </EffectComposer>
      </Canvas>
      {labels.includes('run,') && (
        <div className="pointer-events-none absolute bottom-2.5 right-2.5 rounded-full border border-emerald-300/40 bg-emerald-500/15 px-2.5 py-1 text-[10.5px] font-extrabold text-emerald-200 backdrop-blur-sm">
          ✓ One product · moves water
        </div>
      )}
      <div ref={veil} aria-hidden className="pointer-events-none absolute inset-0 bg-[#05080f]" style={{ opacity: 1 }} />
    </div>
  );
}
