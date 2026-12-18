import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { Boxes, Cog, Cpu, Factory, Layers, Maximize2, Minimize2, MousePointerClick, Package } from 'lucide-react';
import SmViewport from '../../SheetMetal/SmViewport';

const ink = '#0b2545';
const blue = '#2563eb';
const cyan = '#06b6d4';

/* ═════════════════ 1 · Hero ═════════════════ */

/** Compact lesson hero: title, the one definition, and an animated product assembling from its parts. */
export function ProductHero({ id, title }: { id: string; title: string }) {
  return (
    <section className="plm-hero">
      <div className="min-w-0 space-y-3.5">
        <h1 className="plm-title">
          <span className="plm-title-num">{id}</span>
          {title}
        </h1>
        <p className="plm-hero-def">
          A product is any physical item or service developed to <b>satisfy a particular customer requirement</b> or <b>solve a specific problem</b>.
        </p>
        <div>
          <div className="mb-1.5 font-mono text-[11px] font-extrabold uppercase tracking-[0.12em] text-slate-500">Manufactured using</div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { t: 'Materials', i: Layers },
              { t: 'Components', i: Boxes },
              { t: 'Machines', i: Factory },
              { t: 'Technologies', i: Cpu },
            ].map(({ t, i: I }, k) => (
              <motion.span key={t} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + k * 0.08 }} className="plm-pill">
                <I size={14} /> {t}
              </motion.span>
            ))}
          </div>
        </div>
      </div>
      <HeroAssembly />
    </section>
  );
}

/** Water-pump parts slide in and lock together, then the impeller spins — loops gently. */
function HeroAssembly() {
  const [k, setK] = useState(0);
  const parts: { n: string; from: [number, number]; el: ReactNode; lx: number; ly: number; tx: number; ty: number }[] = [
    {
      n: 'Casing',
      from: [-40, 0],
      lx: 36,
      ly: 22,
      tx: 70,
      ty: 52,
      el: (
        <g>
          <path d="M62 50 a40 40 0 1 0 64 32 l0 -40 h-16 z" fill="url(#hc)" stroke={ink} strokeWidth={2} strokeLinejoin="round" />
          <rect x={104} y={26} width={22} height={22} rx={3} fill="url(#hc)" stroke={ink} strokeWidth={2} />
        </g>
      ),
    },
    {
      n: 'Impeller',
      from: [0, -46],
      lx: 92,
      ly: 156,
      tx: 92,
      ty: 120,
      el: (
        <g className={k >= 4 ? 'plm-svg-spin' : undefined}>
          <circle cx={92} cy={90} r={27} fill="none" />
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <path key={a} d="M92 90 Q104 80 100 66" transform={`rotate(${a} 92 90)`} fill="none" stroke={blue} strokeWidth={3.2} strokeLinecap="round" />
          ))}
          <circle cx={92} cy={90} r={7} fill={ink} />
        </g>
      ),
    },
    {
      n: 'Shaft',
      from: [60, 0],
      lx: 214,
      ly: 72,
      tx: 196,
      ty: 86,
      el: <rect x={92} y={86} width={150} height={8} rx={3} fill="#94a3b8" stroke={ink} strokeWidth={1.5} />,
    },
    {
      n: 'Bearings',
      from: [0, 46],
      lx: 168,
      ly: 140,
      tx: 168,
      ty: 106,
      el: (
        <g>
          {[150, 186].map((x) => (
            <g key={x}>
              <rect x={x - 9} y={74} width={18} height={32} rx={4} fill="#e0f2fe" stroke={ink} strokeWidth={1.8} />
              <circle cx={x} cy={90} r={4.5} fill="#fff" stroke={cyan} strokeWidth={1.5} />
            </g>
          ))}
        </g>
      ),
    },
  ];
  // k: 0..3 parts arriving, 4 = assembled + running; loop
  useEffect(() => {
    const t = window.setInterval(() => setK((v) => (v >= 6 ? 0 : v + 1)), 900);
    return () => window.clearInterval(t);
  }, []);
  return (
    <figure className="plm-hero-art" aria-label="A water pump assembled from its components">
      <svg viewBox="0 0 260 176" className="h-full w-full">
        <defs>
          <linearGradient id="hc" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#f0f7ff" />
            <stop offset="1" stopColor="#bfdbfe" />
          </linearGradient>
          <pattern id="hgrid" width="13" height="13" patternUnits="userSpaceOnUse">
            <path d="M13 0H0V13" fill="none" stroke="#dbeafe" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="260" height="176" rx="14" fill="url(#hgrid)" />
        <line x1={20} y1={90} x2={250} y2={90} stroke="#93c5fd" strokeDasharray="5 4" strokeWidth={1} />
        {parts.map((p, i) => {
          const shown = k > i;
          return (
            <motion.g key={p.n} initial={false} animate={{ x: shown ? 0 : p.from[0], y: shown ? 0 : p.from[1], opacity: shown ? 1 : 0 }} transition={{ type: 'spring', stiffness: 140, damping: 16 }}>
              {p.el}
            </motion.g>
          );
        })}
        {parts.map((p, i) => (
          <motion.g key={p.n + 'l'} initial={false} animate={{ opacity: k > i && k < 5 ? 1 : 0 }} transition={{ duration: 0.3 }}>
            <line x1={p.lx} y1={p.ly + (p.ly > p.ty ? -9 : 4)} x2={p.tx} y2={p.ty} stroke={cyan} strokeWidth={1} />
            <circle cx={p.tx} cy={p.ty} r={2.2} fill={cyan} />
            <text x={p.lx} y={p.ly} textAnchor="middle" fontSize={10.5} fontWeight={800} fill={ink}>
              {p.n}
            </text>
          </motion.g>
        ))}
        <motion.g initial={false} animate={{ opacity: k >= 5 ? 1 : 0, y: k >= 5 ? 0 : 6 }}>
          <rect x={150} y={146} width={100} height={22} rx={11} fill="#ecfdf5" stroke="#6ee7b7" />
          <text x={200} y={161} textAnchor="middle" fontSize={10.5} fontWeight={800} fill="#047857">
            ✓ Product ready
          </text>
        </motion.g>
      </svg>
      <figcaption>Components → one product</figcaption>
    </figure>
  );
}

/* ═════════════════ 2 · Product showcase ═════════════════ */

const SHOWCASE = [
  { name: 'Automobile', text: 'Thousands of mechanical, electrical, and electronic components working together.', tag: 'Complex product', art: <CarArt /> },
  { name: 'Water Pump', text: 'An assembly consisting of an impeller, shaft, casing, and bearings.', tag: 'Mechanical assembly', art: <PumpArt /> },
  { name: 'Smartphone', text: 'Combines electronic, mechanical, and software components.', tag: 'Electronic product', art: <PhoneArt /> },
  { name: 'CNC Machine', text: 'An integrated system containing mechanical, electrical, and control components.', tag: 'Industrial machine', art: <CncArt /> },
];

export function ProductShowcase() {
  return (
    <section className="space-y-3">
      <SectionHead n="01" title="Products around us" sub="Hover a product to bring it to life." />
      <div className="grid gap-3.5 @lg:grid-cols-2 @3xl:grid-cols-4">
        {SHOWCASE.map((p, i) => (
          <motion.article
            key={p.name}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ delay: i * 0.08, duration: 0.4 }}
            className="plm-prod group"
          >
            <div className="plm-prod-art">{p.art}</div>
            <div className="p-3.5 pt-3">
              <div className="font-mono text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-cyan-700">{p.tag}</div>
              <h3 className="mt-0.5 text-[16px] font-black text-[#0b2545]">{p.name}</h3>
              <p className="mt-1 text-[13.5px] leading-snug text-slate-600">{p.text}</p>
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
}

function ArtDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-b`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#dbeafe" />
        <stop offset="1" stopColor="#93c5fd" />
      </linearGradient>
      <linearGradient id={`${id}-s`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#f8fafc" />
        <stop offset="1" stopColor="#cbd5e1" />
      </linearGradient>
    </defs>
  );
}

function CarArt() {
  return (
    <svg viewBox="0 0 200 120" className="h-full w-full">
      <ArtDefs id="car" />
      <ellipse cx={100} cy={96} rx={80} ry={5} fill="#0b254514" />
      <g className="plm-art-move">
        <path d="M22 82 L28 62 Q32 52 46 50 L70 47 L88 30 Q95 24 108 24 L134 25 Q146 26 153 36 L166 52 Q180 55 180 68 L180 82 Z" fill="url(#car-b)" stroke={ink} strokeWidth={2} strokeLinejoin="round" />
        <path d="M78 47 L94 33 L116 33 L116 47 Z M122 47 L122 33 L134 33 Q142 34 147 41 L151 47 Z" fill="#f0f9ff" stroke={blue} strokeWidth={1.5} />
        <rect x={168} y={60} width={10} height={6} rx={2} fill="#fde68a" stroke={ink} strokeWidth={1} />
        <line x1={100} y1={52} x2={100} y2={78} stroke="#60a5fa" strokeWidth={1.2} />
        <line x1={108} y1={56} x2={116} y2={56} stroke={ink} strokeWidth={1.5} strokeLinecap="round" />
      </g>
      {[56, 150].map((x) => (
        <g key={x}>
          <circle cx={x} cy={83} r={14} fill={ink} />
          <g className="plm-art-spin" style={{ transformOrigin: `${x}px 83px` }}>
            <circle cx={x} cy={83} r={7} fill="url(#car-s)" />
            {[0, 72, 144, 216, 288].map((a) => (
              <line key={a} x1={x} y1={83} x2={x} y2={77} stroke={ink} strokeWidth={1.4} transform={`rotate(${a} ${x} 83)`} />
            ))}
          </g>
        </g>
      ))}
    </svg>
  );
}

function PumpArt() {
  return (
    <svg viewBox="0 0 200 120" className="h-full w-full">
      <ArtDefs id="pmp" />
      <rect x={16} y={88} width={170} height={9} rx={2} fill="url(#pmp-s)" stroke="#94a3b8" />
      <rect x={20} y={46} width={66} height={40} rx={7} fill="url(#pmp-b)" stroke={ink} strokeWidth={2} />
      {[30, 40, 50, 60, 70, 78].map((x) => (
        <line key={x} x1={x} y1={50} x2={x} y2={82} stroke="#eff6ff" strokeWidth={2} />
      ))}
      <rect x={86} y={60} width={22} height={11} fill="url(#pmp-s)" stroke={ink} strokeWidth={1.5} />
      <circle cx={136} cy={62} r={26} fill="url(#pmp-b)" stroke={ink} strokeWidth={2} />
      <rect x={128} y={20} width={18} height={20} rx={2} fill="url(#pmp-b)" stroke={ink} strokeWidth={2} />
      <rect x={162} y={54} width={22} height={16} rx={2} fill="url(#pmp-b)" stroke={ink} strokeWidth={2} />
      <circle cx={136} cy={62} r={17} fill="#f0f9ff" stroke={blue} strokeWidth={1} />
      <g className="plm-art-spin" style={{ transformOrigin: '136px 62px' }}>
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <path key={a} d="M136 62 Q145 56 143 47" transform={`rotate(${a} 136 62)`} fill="none" stroke={blue} strokeWidth={2.6} strokeLinecap="round" />
        ))}
        <circle cx={136} cy={62} r={4} fill={ink} />
      </g>
      <g className="plm-art-flow">
        <path d="M137 18 V6" stroke={cyan} strokeWidth={3} strokeLinecap="round" strokeDasharray="3 5" />
      </g>
    </svg>
  );
}

function PhoneArt() {
  return (
    <svg viewBox="0 0 200 120" className="h-full w-full">
      <ArtDefs id="ph" />
      <ellipse cx={100} cy={108} rx={36} ry={4} fill="#0b254514" />
      <g className="plm-art-move">
        <rect x={72} y={8} width={56} height={98} rx={11} fill={ink} />
        <rect x={76} y={14} width={48} height={86} rx={7} fill="url(#ph-b)" />
        <rect x={92} y={16} width={16} height={4} rx={2} fill={ink} />
        {[0, 1, 2].map((r) =>
          [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={81 + c * 14} y={30 + r * 16} width={10} height={10} rx={3} fill={['#2563eb', '#06b6d4', '#60a5fa'][(r + c) % 3]} opacity={0.85} />),
        )}
        <rect x={81} y={82} width={38} height={8} rx={4} fill="#eff6ff" />
      </g>
      <g stroke="#93c5fd" strokeWidth={1.2} fill="none" className="plm-art-flow">
        <path d="M140 30 q8 8 0 16" />
        <path d="M146 24 q14 14 0 28" />
      </g>
    </svg>
  );
}

function CncArt() {
  return (
    <svg viewBox="0 0 200 120" className="h-full w-full">
      <ArtDefs id="cnc" />
      <rect x={24} y={88} width={152} height={14} rx={3} fill="url(#cnc-s)" stroke={ink} strokeWidth={1.8} />
      <rect x={130} y={14} width={34} height={76} rx={4} fill="url(#cnc-b)" stroke={ink} strokeWidth={1.8} />
      <rect x={62} y={18} width={74} height={16} rx={3} fill="url(#cnc-b)" stroke={ink} strokeWidth={1.8} />
      <g className="plm-art-move-y">
        <rect x={74} y={34} width={20} height={26} rx={3} fill="url(#cnc-s)" stroke={ink} strokeWidth={1.6} />
        <rect x={81} y={60} width={6} height={14} fill="#64748b" />
        <path d="M81 74 L84 80 L87 74 Z" fill={ink} />
      </g>
      <g className="plm-art-move-x">
        <rect x={42} y={80} width={92} height={8} rx={2} fill="#bfdbfe" stroke={ink} strokeWidth={1.5} />
        <rect x={68} y={72} width={34} height={8} rx={1} fill="#e2e8f0" stroke={ink} strokeWidth={1.2} />
      </g>
      <rect x={168} y={34} width={22} height={30} rx={3} fill={ink} />
      <rect x={171} y={38} width={16} height={10} rx={1.5} fill={cyan} opacity={0.8} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={174 + i * 5} cy={56} r={1.6} fill="#93c5fd" />
      ))}
    </svg>
  );
}

/* ═════════════════ 3 · Simple vs complex (3D) ═════════════════ */

type Mode = 'simple' | 'complex';
type PumpPart = 'Casing' | 'Impeller' | 'Shaft' | 'Bearings';
const PUMP_PARTS: { n: PumpPart; note: string }[] = [
  { n: 'Casing', note: 'Component 1 of the pump assembly.' },
  { n: 'Impeller', note: 'Component 2 of the pump assembly.' },
  { n: 'Shaft', note: 'The same single component — here it is one part of the assembly.' },
  { n: 'Bearings', note: 'Component 4 of the pump assembly.' },
];
const OFF: Record<PumpPart, [number, number, number]> = {
  Casing: [-1.35, 0, 0],
  Impeller: [-0.5, 0.05, 0],
  Shaft: [0.55, -0.62, 0],
  Bearings: [0.45, 0.62, 0],
};
const LBL: Record<PumpPart, [number, number, number]> = {
  Casing: [-0.75, 0.95, 0],
  Impeller: [-0.75, 0.6, 0],
  Shaft: [0.95, -0.22, 0],
  Bearings: [0.55, 0.42, 0],
};

export function SimpleVsComplex() {
  const [mode, setMode] = useState<Mode>('complex');
  const [exploded, setExploded] = useState(true);
  const [sel, setSel] = useState<PumpPart | null>(null);
  const simple = mode === 'simple';
  return (
    <section className="space-y-3">
      <SectionHead n="02" title="Simple or complex?" sub="A product can be a single component or an assembly of many. Switch between them and click the parts." />
      <div className="plm-fig plm-fig-lg">
        <div className="plm-fig-head">
          <div className="plm-seg" role="tablist" aria-label="Product type">
            {(
              [
                ['simple', 'Simple', 'Shaft'],
                ['complex', 'Complex', 'Water pump'],
              ] as const
            ).map(([m, a, b]) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                className={mode === m ? 'is-on' : ''}
                onClick={() => {
                  setMode(m);
                  setSel(m === 'simple' ? 'Shaft' : null);
                }}
              >
                {m === 'simple' ? <Package size={14} /> : <Cog size={14} />} {a} · {b}
              </button>
            ))}
          </div>
          {!simple && (
            <button type="button" className="sm-chip !py-1" onClick={() => setExploded((v) => !v)}>
              {exploded ? <Minimize2 size={13} /> : <Maximize2 size={13} />} {exploded ? 'Assemble' : 'Explode'}
            </button>
          )}
        </div>
        <div className="grid @2xl:grid-cols-[minmax(0,1fr)_250px]">
          <div className="relative border-b border-[#e3edf9] @2xl:border-b-0 @2xl:border-r">
            <SmViewport camera={simple ? [1.55, 1.05, 2.75] : exploded ? [2.7, 1.55, 3.3] : [1.75, 1.0, 2.2]} target={simple ? [0.25, 0, 0] : exploded ? [-0.25, 0, 0] : [-0.25, 0, 0]} className="h-[15.5rem] @lg:h-[18rem]" shadowY={-0.95} hint={false}>
              <PumpModel simple={simple} exploded={!simple && exploded} sel={simple ? 'Shaft' : sel} onPick={(p) => !simple && setSel((s) => (s === p ? null : p))} />
            </SmViewport>
            <div className="pointer-events-none absolute bottom-2 left-3 flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-500">
              <MousePointerClick size={13} /> Drag to rotate{!simple && ' · click a part'}
            </div>
          </div>
          <div className="p-3.5">
            <AnimatePresence mode="wait">
              {simple ? (
                <motion.div key="s" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} className="space-y-3">
                  <Count n="1" label="component" />
                  <div>
                    <div className="text-[15px] font-black text-[#0b2545]">Shaft</div>
                    <p className="text-[13.5px] leading-snug text-slate-600">A simple product — a single component with nothing to assemble.</p>
                  </div>
                  <button type="button" className="plm-link-btn" onClick={() => setMode('complex')}>
                    See it inside a water pump →
                  </button>
                </motion.div>
              ) : (
                <motion.div key="c" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} className="space-y-3">
                  <Count n="4" label="main components" />
                  <ul className="space-y-1.5">
                    {PUMP_PARTS.map((p) => (
                      <li key={p.n}>
                        <button type="button" className={`plm-part ${sel === p.n ? 'is-on' : ''}`} onClick={() => setSel((s) => (s === p.n ? null : p.n))}>
                          <span className="plm-part-dot" />
                          <span className="min-w-0">
                            <span className="block text-[13.5px] font-extrabold text-[#0b2545]">{p.n}</span>
                            {sel === p.n && <span className="block text-[12.5px] leading-snug text-slate-600">{p.note}</span>}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

function Count({ n, label }: { n: string; label: string }) {
  return (
    <div className="flex items-baseline gap-2">
      <motion.span key={n} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-[34px] font-black leading-none text-blue-600">
        {n}
      </motion.span>
      <span className="font-mono text-[11.5px] font-extrabold uppercase tracking-[0.1em] text-slate-500">{label}</span>
    </div>
  );
}

function M3({ color, on, dim, opacity = 1 }: { color: string; on: boolean; dim: boolean; opacity?: number }) {
  return (
    <meshStandardMaterial
      color={on ? '#2563eb' : color}
      emissive={on ? '#1d4ed8' : '#000'}
      emissiveIntensity={on ? 0.3 : 0}
      metalness={0.4}
      roughness={0.4}
      transparent
      opacity={dim ? Math.min(opacity, 0.22) : opacity}
      depthWrite={opacity >= 1 && !dim}
    />
  );
}

function Slot({ name, active, exploded, sel, onPick, children }: { name: PumpPart; active: boolean; exploded: boolean; sel: PumpPart | null; onPick: (p: PumpPart) => void; children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const target = new THREE.Vector3();
  useFrame(() => {
    if (!g.current) return;
    const o = OFF[name];
    const k = exploded ? 1 : 0;
    target.set(o[0] * k, o[1] * k, o[2] * k);
    g.current.position.lerp(target, 0.1);
    const s = active ? 1 : 0.001;
    g.current.scale.lerp(new THREE.Vector3(s, s, s), 0.14);
  });
  return (
    <group
      ref={g}
      onClick={(e) => {
        e.stopPropagation();
        onPick(name);
      }}
    >
      {children}
      {active && (sel === name || (exploded && !sel)) && (
        <Html center position={LBL[name]} style={{ pointerEvents: 'none' }}>
          <div className={`sm-3d-label ${sel === name ? 'is-blue' : ''}`}>{name}</div>
        </Html>
      )}
    </group>
  );
}

function PumpModel({ simple, exploded, sel, onPick }: { simple: boolean; exploded: boolean; sel: PumpPart | null; onPick: (p: PumpPart) => void }) {
  const spin = useRef<THREE.Group>(null);
  const shaftSpin = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const v = simple ? 0.6 : exploded ? 0.4 : 3.2;
    if (spin.current) spin.current.rotation.x += dt * v;
    if (shaftSpin.current) shaftSpin.current.rotation.x += dt * v;
  });
  const dim = (p: PumpPart) => !!sel && sel !== p && !simple;
  const on = (p: PumpPart) => sel === p && !simple;
  return (
    <group>
      {/* Casing — volute + outlet + inlet, translucent so the impeller stays visible */}
      <Slot name="Casing" active={!simple} exploded={exploded} sel={sel} onPick={onPick}>
        <group position={[-0.75, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.62, 0.62, 0.46, 48, 1, true]} />
            <M3 color="#7dd3fc" on={on('Casing')} dim={dim('Casing')} opacity={0.42} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]} position={[-0.23, 0, 0]}>
            <circleGeometry args={[0.62, 48]} />
            <M3 color="#7dd3fc" on={on('Casing')} dim={dim('Casing')} opacity={0.42} />
          </mesh>
          <mesh position={[0, 0.72, 0.28]}>
            <cylinderGeometry args={[0.17, 0.17, 0.42, 24]} />
            <M3 color="#38bdf8" on={on('Casing')} dim={dim('Casing')} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]} position={[-0.42, 0, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.36, 24]} />
            <M3 color="#38bdf8" on={on('Casing')} dim={dim('Casing')} />
          </mesh>
        </group>
      </Slot>

      {/* Impeller — back plate + six blades, spins on the shaft axis */}
      <Slot name="Impeller" active={!simple} exploded={exploded} sel={sel} onPick={onPick}>
        <group position={[-0.72, 0, 0]}>
          <group ref={spin}>
            <mesh rotation={[0, 0, Math.PI / 2]} position={[-0.14, 0, 0]}>
              <cylinderGeometry args={[0.48, 0.48, 0.04, 40]} />
              <M3 color="#2563eb" on={on('Impeller')} dim={dim('Impeller')} />
            </mesh>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <group key={i} rotation={[(i * Math.PI) / 3, 0, 0]}>
                <mesh position={[0, 0.26, 0]} rotation={[0.35, 0, 0]}>
                  <boxGeometry args={[0.24, 0.36, 0.035]} />
                  <M3 color="#3b82f6" on={on('Impeller')} dim={dim('Impeller')} />
                </mesh>
              </group>
            ))}
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.1, 0.1, 0.3, 24]} />
              <M3 color="#1e3a8a" on={on('Impeller')} dim={dim('Impeller')} />
            </mesh>
          </group>
        </group>
      </Slot>

      {/* Shaft — the one part shown in both modes */}
      <Slot name="Shaft" active exploded={exploded} sel={sel} onPick={onPick}>
        <group ref={shaftSpin} position={[0.25, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.075, 0.075, 2.1, 32]} />
            <M3 color="#94a3b8" on={on('Shaft')} dim={dim('Shaft')} />
          </mesh>
          <mesh position={[0.86, 0.075, 0]}>
            <boxGeometry args={[0.28, 0.03, 0.05]} />
            <M3 color="#475569" on={false} dim={dim('Shaft')} />
          </mesh>
        </group>
      </Slot>

      {/* Bearings — two rings around the shaft */}
      <Slot name="Bearings" active={!simple} exploded={exploded} sel={sel} onPick={onPick}>
        {[0.15, 0.62].map((x) => (
          <group key={x} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <mesh>
              <torusGeometry args={[0.17, 0.06, 16, 40]} />
              <M3 color="#0891b2" on={on('Bearings')} dim={dim('Bearings')} />
            </mesh>
            <mesh>
              <torusGeometry args={[0.1, 0.025, 12, 32]} />
              <M3 color="#cbd5e1" on={on('Bearings')} dim={dim('Bearings')} />
            </mesh>
          </group>
        ))}
      </Slot>
    </group>
  );
}

/* ═════════════════ shared ═════════════════ */

export function SectionHead({ n, title, sub }: { n: string; title: string; sub: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="plm-sec-num">{n}</span>
      <div>
        <h2 className="text-[18px] font-black leading-tight text-[#0b2545]">{title}</h2>
        <p className="text-[13.5px] text-slate-500">{sub}</p>
      </div>
    </div>
  );
}
