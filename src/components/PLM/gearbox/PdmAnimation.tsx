import { useEffect, useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { Check, Lock, X } from 'lucide-react';
import AnimationPlayer, { useFilmTime, type CamKey, type Step } from './AnimationPlayer';
import { buildGearbox, poseModel, type GearboxModel } from './bomModel';

/* PLM 2.1 — Product Data Management: one secure vault, check-out with locking, access control,
   a new revision, check-in with history, approval and release to every department. */

const DURATION = 24;
const FLOOR = -1.62;
const TABLE_Y = -0.85;
const GB_SCALE = 0.55;
const GB_LIFT = 0.83; // gearbox bottom is ~1.5 below its origin; at scale 0.55 the origin sits this far above the table

const VAULT_X = -5.4;
const PEDESTAL: [number, number, number] = [-2.7, TABLE_Y + GB_LIFT, 0.2];
const DESK_A: [number, number, number] = [1.5, TABLE_Y + GB_LIFT, 0.2];
const DESK_B_X = 5.2;

const STEPS: Step[] = [
  { t: 0, title: 'One vault, one source of truth', text: 'All GB-100 gearbox data lives in the PDM vault. Rev A is released, and everyone works from this one controlled copy.' },
  { t: 3, title: 'Check-out locks the file', text: 'The design engineer checks the model out. A working copy goes to their workstation and the vault master is locked.' },
  { t: 6.5, title: 'Access control', text: 'Manufacturing tries to check out the same file. Permissions say they may only view it, and it is locked anyway, so the request is denied.' },
  { t: 10, title: 'Modify and create Rev B', text: 'The engineer enlarges the shaft coupling end. When the file is saved, it becomes revision B.' },
  { t: 14, title: 'Check-in and revision history', text: 'The new revision goes back to the vault. Rev A is kept in the history, nothing is overwritten, and the lock is released.' },
  { t: 17.5, title: 'Approval workflow', text: 'Design, quality and the release manager approve Rev B in turn. Only then does it become the released revision.' },
  { t: 21, title: 'Released to every department', text: 'Manufacturing, purchasing and quality now see Rev B. Nobody can pick up an old drawing by mistake.' },
];

const CAMERA: CamKey[] = [
  { t: 0, pos: [-0.5, 3.0, 15.5], target: [-0.3, -0.3, 0] },
  { t: 2.5, pos: [-3.4, 2.2, 9.5], target: [-3.6, -0.1, 0] },
  { t: 4.5, pos: [-1.0, 2.8, 12.5], target: [-0.6, -0.1, 0] },
  { t: 6.8, pos: [3.4, 2.4, 11.8], target: [3.4, -0.2, 0] },
  { t: 9.2, pos: [3.4, 2.4, 11.8], target: [3.4, -0.2, 0] },
  { t: 10.8, pos: [1.7, 2.1, 8.8], target: [1.5, -0.2, 0] },
  { t: 13.2, pos: [1.7, 2.1, 8.8], target: [1.5, -0.2, 0] },
  { t: 15.2, pos: [-1.0, 2.8, 12.5], target: [-0.8, -0.1, 0] },
  { t: 18, pos: [-4.0, 2.3, 9.8], target: [-4.0, -0.1, 0] },
  { t: 21, pos: [4.6, 2.5, 11.0], target: [4.2, -0.2, 0] },
  { t: 24, pos: [-0.5, 3.0, 15.5], target: [-0.3, -0.3, 0] },
];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};

type VaultState = 'released' | 'locked' | 'review' | 'releasedB';
function vaultAt(t: number): VaultState {
  if (t < 3.2) return 'released';
  if (t < 14.8) return 'locked';
  if (t < 19.6) return 'review';
  return 'releasedB';
}

const VAULT_TEXT: Record<VaultState, { a: string; b: string; tone: string }> = {
  released: { a: 'PDM vault · GB-100', b: 'Rev A · Released', tone: 'border-emerald-400 text-emerald-700' },
  locked: { a: 'PDM vault · GB-100', b: 'Locked · checked out by Design', tone: 'border-rose-400 text-rose-600' },
  review: { a: 'PDM vault · GB-100', b: 'Rev B · In review', tone: 'border-amber-400 text-amber-600' },
  releasedB: { a: 'PDM vault · GB-100', b: 'Rev B · Released', tone: 'border-emerald-400 text-emerald-700' },
};

function Desk({ x, label, screen, screenMat }: { x: number; label: string; screen: THREE.Material; screenMat?: never }) {
  void label;
  void screenMat;
  return (
    <group position={[x, 0, 0.2]}>
      <mesh position={[0, TABLE_Y - 0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.7, 0.08, 1.5]} />
        <meshStandardMaterial color="#f2f5f9" roughness={0.45} metalness={0.1} />
      </mesh>
      {[-1.2, 1.2].flatMap((dx) => [-0.62, 0.62].map((dz) => (
        <mesh key={`${dx}${dz}`} position={[dx, (TABLE_Y + FLOOR) / 2 - 0.04, dz]} castShadow>
          <boxGeometry args={[0.07, TABLE_Y - FLOOR - 0.08, 0.07]} />
          <meshStandardMaterial color="#59667a" roughness={0.4} metalness={0.8} />
        </mesh>
      )))}
      {/* monitor */}
      <mesh position={[0, TABLE_Y + 0.02, -0.5]} castShadow>
        <cylinderGeometry args={[0.2, 0.24, 0.04, 24]} />
        <meshStandardMaterial color="#2b3340" roughness={0.4} metalness={0.7} />
      </mesh>
      <mesh position={[0, TABLE_Y + 0.28, -0.5]} castShadow>
        <boxGeometry args={[0.07, 0.5, 0.05]} />
        <meshStandardMaterial color="#2b3340" roughness={0.4} metalness={0.7} />
      </mesh>
      <mesh position={[0, TABLE_Y + 0.82, -0.5]} castShadow>
        <boxGeometry args={[1.25, 0.76, 0.06]} />
        <meshStandardMaterial color="#1b222d" roughness={0.35} metalness={0.6} />
      </mesh>
      <mesh position={[0, TABLE_Y + 0.82, -0.465]}>
        <planeGeometry args={[1.15, 0.66]} />
        <primitive object={screen} attach="material" />
      </mesh>
      {/* keyboard */}
      <mesh position={[0, TABLE_Y + 0.02, 0.55]} castShadow>
        <boxGeometry args={[0.8, 0.03, 0.26]} />
        <meshStandardMaterial color="#2b3340" roughness={0.55} metalness={0.4} />
      </mesh>
    </group>
  );
}

function Scene({ onState }: { onState: (s: VaultState) => void }) {
  const model = useMemo<GearboxModel>(() => buildGearbox(), []);
  const kit = useMemo(() => {
    const reg = model.reg;
    const screenA = reg.m(new THREE.MeshStandardMaterial({ color: '#0f2744', emissive: new THREE.Color('#2563eb'), emissiveIntensity: 0.9, roughness: 0.3 }));
    const screenB = reg.m(new THREE.MeshStandardMaterial({ color: '#0f2744', emissive: new THREE.Color('#2563eb'), emissiveIntensity: 0.9, roughness: 0.3 }));
    const led = reg.m(new THREE.MeshStandardMaterial({ color: '#16a34a', emissive: new THREE.Color('#16a34a'), emissiveIntensity: 1.6 }));
    const glow = reg.m(new THREE.MeshStandardMaterial({ color: '#c4c9cf', metalness: 1, roughness: 0.3, emissive: new THREE.Color('#16a34a'), emissiveIntensity: 0.6 }));
    const packet = reg.m(new THREE.MeshBasicMaterial({ color: '#22d3ee' }));
    const packetGeo = reg.g(new THREE.SphereGeometry(0.07, 12, 12));
    const ghostBox = reg.g(new THREE.BoxGeometry(1.95, 1.5, 1.55));
    const ghostEdges = reg.g(new THREE.EdgesGeometry(ghostBox));
    const ghostFill = reg.m(new THREE.MeshBasicMaterial({ color: '#f43f5e', transparent: true, opacity: 0.1, depthWrite: false }));
    const ghostLine = reg.m(new THREE.LineBasicMaterial({ color: '#e11d48' }));
    const inB = model.make('shaftInB');
    const shaftA = model.first.get(4)!.obj;
    poseModel(model, 0, 0);
    inB.position.copy(shaftA.position);
    inB.visible = false;
    model.root.add(inB);
    return { screenA, screenB, led, glow, packet, packetGeo, ghostBox, ghostEdges, ghostFill, ghostLine, inB, shaftA };
  }, [model]);
  useEffect(() => () => model.dispose(), [model]);

  const door = useRef<THREE.Group>(null);
  const ghost = useRef<THREE.Group>(null);
  const packets = useRef<THREE.Group>(null);
  const lastState = useRef<VaultState | null>(null);
  const [st, setSt] = useState<VaultState>('released');
  const [bState, setBState] = useState(0); // 0 idle, 1 denied, 2 synced
  const lastB = useRef(0);

  const paint = (g: THREE.Object3D, mat: THREE.Material | null) =>
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      if (!m.userData.base) m.userData.base = m.material;
      m.material = mat ?? m.userData.base;
    });

  const arc = (a: readonly number[], b: readonly number[], u: number, lift: number): [number, number, number] => [
    a[0] + (b[0] - a[0]) * u,
    a[1] + (b[1] - a[1]) * u + Math.sin(Math.PI * u) * lift,
    a[2] + (b[2] - a[2]) * u,
  ];

  const A_POS = useMemo(() => new THREE.Vector3(...DESK_A), []);
  const P_POS = useMemo(() => new THREE.Vector3(...PEDESTAL), []);

  useFilmTime((t) => {
    // --- gearbox working copy: pedestal -> desk A -> pedestal
    const out = smooth((t - 3.6) / 2.2);
    const back = smooth((t - 14.2) / 2.2);
    let pos: [number, number, number];
    if (t < 14.2) pos = arc(PEDESTAL, DESK_A, out, 1.3);
    else pos = arc(DESK_A, PEDESTAL, back, 1.3);
    model.root.position.set(...pos);
    model.root.scale.setScalar(GB_SCALE);

    // --- Rev B shaft appears during the edit, glows green until it is checked in
    const rev = t >= 11.6;
    kit.shaftA.visible = !rev;
    kit.inB.visible = rev;
    paint(kit.inB, t >= 11.6 && t < 14.2 ? kit.glow : null);

    // --- ghost bounding box shows the locked master while the copy is away
    if (ghost.current) ghost.current.visible = t >= 3.8 && t < 16.0;

    // --- vault door: open while a copy leaves / returns
    const open = Math.max(smooth((t - 2.6) / 0.9) * (1 - smooth((t - 5.4) / 0.9)), smooth((t - 14.0) / 0.9) * (1 - smooth((t - 16.4) / 0.9)));
    if (door.current) door.current.rotation.y = -open * 1.25;

    // --- status LED and screens
    const s = vaultAt(t);
    const ledCol = s === 'locked' ? '#e11d48' : s === 'review' ? '#f59e0b' : '#16a34a';
    kit.led.color.set(ledCol);
    kit.led.emissive.set(ledCol);
    const denied = t >= 6.8 && t < 9.9;
    const synced = t >= 21;
    const bwant = denied ? 1 : synced ? 2 : 0;
    kit.screenB.emissive.set(denied ? '#e11d48' : synced ? '#16a34a' : '#2563eb');
    kit.screenA.emissive.set(t >= 3.6 && t < 14.4 ? '#2563eb' : '#1e3a8a');
    if (s !== lastState.current) {
      lastState.current = s;
      setSt(s);
      onState(s);
    }
    if (bwant !== lastB.current) {
      lastB.current = bwant;
      setBState(bwant);
    }

    // --- data packets: vault -> A (check-out), A -> vault (check-in), vault -> B (release)
    const pk = packets.current;
    if (pk) {
      let from: THREE.Vector3 | null = null;
      let to: THREE.Vector3 | null = null;
      if (t >= 3.2 && t < 5.8) { from = new THREE.Vector3(VAULT_X + 1.2, 0.2, 0.2); to = A_POS.clone().setY(0.9); }
      else if (t >= 14.0 && t < 16.6) { from = A_POS.clone().setY(0.9); to = new THREE.Vector3(VAULT_X + 1.2, 0.2, 0.2); }
      else if (t >= 6.8 && t < 9.9) { from = new THREE.Vector3(DESK_B_X, 0.9, 0.2); to = new THREE.Vector3(VAULT_X + 1.2, 0.2, 0.2); }
      else if (t >= 20.0 && t < 23.0) { from = new THREE.Vector3(VAULT_X + 1.2, 0.2, 0.2); to = new THREE.Vector3(DESK_B_X, 0.9, 0.2); }
      pk.visible = !!from;
      if (from && to) {
        const aTo = to;
        const aFrom = from;
        pk.children.forEach((c, i) => {
          const u = (t * 0.55 + i / pk.children.length) % 1;
          c.position.lerpVectors(aFrom, aTo, u);
          c.position.y += Math.sin(Math.PI * u) * 0.9;
        });
      }
    }
    void P_POS;
  });

  const chip = VAULT_TEXT[st];
  return (
    <>
      <primitive object={model.root} />

      {/* vault cabinet */}
      <group position={[VAULT_X, 0, 0.2]}>
        <mesh position={[0, (FLOOR + 1.6) / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.8, 1.6 - FLOOR, 1.4]} />
          <meshStandardMaterial color="#8c9bb2" roughness={0.4} metalness={0.55} />
        </mesh>
        {/* inner cavity visible when the door is open */}
        <mesh position={[0, (FLOOR + 1.6) / 2, 0.66]}>
          <boxGeometry args={[1.55, 1.6 - FLOOR - 0.25, 0.1]} />
          <meshStandardMaterial color="#0b1220" roughness={0.8} />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[0, FLOOR + 0.35 + i * 0.55, 0.72]}>
            <boxGeometry args={[1.35, 0.4, 0.04]} />
            <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.4} emissive="#0e7490" emissiveIntensity={0.25} />
          </mesh>
        ))}
        {/* door, hinged on the left edge */}
        <group ref={door} position={[-0.9, 0, 0.72]}>
          <mesh position={[0.9, (FLOOR + 1.6) / 2, 0.03]} castShadow>
            <boxGeometry args={[1.76, 1.6 - FLOOR - 0.06, 0.07]} />
            <meshStandardMaterial color="#a9b6c9" roughness={0.35} metalness={0.6} />
          </mesh>
          <mesh position={[1.45, 0.2, 0.09]} castShadow>
            <cylinderGeometry args={[0.12, 0.12, 0.05, 24]} />
            <meshStandardMaterial color="#c9d1db" roughness={0.25} metalness={1} />
          </mesh>
          <mesh position={[1.45, 0.2, 0.12]} rotation-x={Math.PI / 2}>
            <boxGeometry args={[0.04, 0.2, 0.03]} />
            <meshStandardMaterial color="#c9d1db" roughness={0.25} metalness={1} />
          </mesh>
          <mesh position={[0.9, 1.35, 0.075]}>
            <sphereGeometry args={[0.08, 16, 16]} />
            <primitive object={kit.led} attach="material" />
          </mesh>
        </group>
        <Html position={[0, 2.4, 0.2]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
          <div className={`whitespace-nowrap rounded-lg border-2 bg-white px-2.5 py-1.5 shadow-lg ${chip.tone.split(' ')[0]}`}>
            <div className="font-mono text-[10.5px] font-extrabold uppercase text-slate-500">{chip.a}</div>
            <div className={`flex items-center gap-1 text-[12.5px] font-extrabold ${chip.tone.split(' ')[1]}`}>
              {st === 'locked' && <Lock size={12} />}
              {chip.b}
            </div>
          </div>
        </Html>
      </group>

      {/* transfer pedestal and ghost of the locked master */}
      <group position={[PEDESTAL[0], 0, PEDESTAL[2]]}>
        <mesh position={[0, TABLE_Y - 0.04, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.4, 0.08, 1.7]} />
          <meshStandardMaterial color="#dfe6ef" roughness={0.45} metalness={0.2} />
        </mesh>
        <mesh position={[0, (TABLE_Y + FLOOR) / 2 - 0.04, 0]} castShadow>
          <boxGeometry args={[0.7, TABLE_Y - FLOOR - 0.08, 0.7]} />
          <meshStandardMaterial color="#59667a" roughness={0.4} metalness={0.8} />
        </mesh>
        <group ref={ghost} position={[0, TABLE_Y + 0.78, 0]} visible={false}>
          <mesh>
            <primitive object={kit.ghostBox} attach="geometry" />
            <primitive object={kit.ghostFill} attach="material" />
          </mesh>
          <lineSegments>
            <primitive object={kit.ghostEdges} attach="geometry" />
            <primitive object={kit.ghostLine} attach="material" />
          </lineSegments>
          {st === 'locked' && (
            <Html center position={[0, 1.15, 0]} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
              <div className="flex items-center gap-1 whitespace-nowrap rounded-md border border-rose-300 bg-white/95 px-2 py-1 text-[11.5px] font-extrabold text-rose-600 shadow">
                <Lock size={11} /> Master locked
              </div>
            </Html>
          )}
        </group>
      </group>

      <Desk x={DESK_A[0]} label="A" screen={kit.screenA} />
      <Desk x={DESK_B_X} label="B" screen={kit.screenB} />
      <Html position={[DESK_A[0], 1.55, 0.2]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
        <div className="whitespace-nowrap rounded-lg border border-blue-300 bg-white px-2.5 py-1.5 text-center shadow-lg">
          <div className="font-mono text-[10.5px] font-extrabold uppercase text-blue-700">Design engineer</div>
          <div className="text-[12px] font-extrabold text-slate-900">Read · write · check-in</div>
        </div>
      </Html>
      <Html position={[DESK_B_X, 1.55, 0.2]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
        <div className={`whitespace-nowrap rounded-lg border bg-white px-2.5 py-1.5 text-center shadow-lg ${bState === 1 ? 'border-rose-400' : bState === 2 ? 'border-emerald-400' : 'border-blue-300'}`}>
          <div className={`font-mono text-[10.5px] font-extrabold uppercase ${bState === 1 ? 'text-rose-600' : bState === 2 ? 'text-emerald-600' : 'text-blue-700'}`}>Manufacturing</div>
          <div className="flex items-center justify-center gap-1 text-[12px] font-extrabold text-slate-900">
            {bState === 1 ? <><X size={12} /> Check-out denied</> : bState === 2 ? <><Check size={12} /> Rev B received</> : 'Read-only access'}
          </div>
        </div>
      </Html>

      <group ref={packets} visible={false}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i}>
            <primitive object={kit.packetGeo} attach="geometry" />
            <primitive object={kit.packet} attach="material" />
          </mesh>
        ))}
      </group>

      <mesh position={[0, FLOOR + 0.006, 0.2]} receiveShadow>
        <boxGeometry args={[15.5, 0.012, 3.6]} />
        <meshStandardMaterial color="#cdd8e6" roughness={0.8} />
      </mesh>
    </>
  );
}

const REVS = [
  { rev: 'A', note: 'Initial release · coupling end Ø20', by: 'Design', date: '2026-10-12' },
  { rev: 'B', note: 'Coupling end Ø25 for higher torque', by: 'Design', date: '2026-12-19' },
];

const ROLES: { role: string; view: boolean; edit: boolean; checkin: boolean; approve: boolean; from: number; to: number }[] = [
  { role: 'Design engineer', view: true, edit: true, checkin: true, approve: false, from: 3.2, to: 17.5 },
  { role: 'Manufacturing', view: true, edit: false, checkin: false, approve: false, from: 6.8, to: 9.9 },
  { role: 'Quality / approver', view: true, edit: false, checkin: false, approve: true, from: 17.5, to: 21 },
  { role: 'Purchasing', view: true, edit: false, checkin: false, approve: false, from: 21, to: 24 },
];

const APPROVALS = [
  { at: 18.2, who: 'Design lead' },
  { at: 19.0, who: 'Quality' },
  { at: 19.8, who: 'Release manager' },
];

export default function PdmAnimation() {
  const [, setSt] = useState<VaultState>('released');
  return (
    <AnimationPlayer
      title="Product data management · gearbox GB-100 in the PDM vault"
      duration={DURATION}
      steps={STEPS}
      camera={CAMERA}
      aside={(t, seek) => {
        const inReview = t >= 14.8 && t < 19.6;
        const relB = t >= 19.6;
        const yes = <Check size={14} className="mx-auto text-emerald-600" />;
        const no = <span className="block text-center text-slate-300">–</span>;
        return (
          <div className="grid gap-3 lg:grid-cols-2">
            <div className="overflow-hidden rounded-2xl border border-blue-100 bg-white">
              <div className="border-b border-blue-100 bg-blue-50/60 px-3.5 py-2 font-mono text-[11px] font-extrabold uppercase tracking-[0.12em] text-slate-600">Revision history · GB-100 gearbox model</div>
              <table className="w-full border-collapse text-left text-[12.5px]">
                <thead className="text-[10.5px] uppercase tracking-wider text-slate-500">
                  <tr><th className="px-3 py-2">Rev</th><th className="px-2 py-2">Change</th><th className="px-2 py-2">Status</th></tr>
                </thead>
                <tbody>
                  {REVS.map((r) => {
                    const isB = r.rev === 'B';
                    const exists = !isB || t >= 14.8;
                    const status = !isB ? (relB ? 'Superseded' : t >= 3.2 && t < 14.8 ? 'Released · locked' : 'Released') : t < 14.8 ? (t >= 11.6 ? 'In work' : '—') : inReview ? 'In review' : 'Released';
                    return (
                      <tr key={r.rev} className={`border-t border-slate-100 ${isB && relB ? 'bg-emerald-50' : isB && inReview ? 'bg-amber-50' : ''} ${exists ? '' : 'text-slate-300'}`}>
                        <td className="px-3 py-1.5 font-mono font-black">{r.rev}</td>
                        <td className="px-2 py-1.5">{exists ? r.note : 'Not created yet'}<div className="text-[11px] text-slate-400">{exists ? `${r.by} · ${r.date}` : ''}</div></td>
                        <td className="px-2 py-1.5 font-bold">{status}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <ul className="border-t border-slate-100">
                {APPROVALS.map((a) => (
                  <li key={a.who}>
                    <button type="button" onClick={() => seek(a.at - 0.2)} className="flex w-full items-center gap-2 px-3.5 py-1.5 text-left text-[12.5px] hover:bg-blue-50">
                      <span className={`grid h-4 w-4 place-items-center rounded-full ${t >= a.at ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-400'}`}>{t >= a.at ? <Check size={10} /> : null}</span>
                      <span className={t >= a.at ? 'font-bold text-slate-800' : 'text-slate-500'}>Rev B approved by {a.who}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div className="overflow-hidden rounded-2xl border border-blue-100 bg-white">
              <div className="border-b border-blue-100 bg-blue-50/60 px-3.5 py-2 font-mono text-[11px] font-extrabold uppercase tracking-[0.12em] text-slate-600">Access permissions</div>
              <table className="w-full border-collapse text-[12.5px]">
                <thead className="text-[10.5px] uppercase tracking-wider text-slate-500">
                  <tr><th className="px-3 py-2 text-left">Role</th><th>View</th><th>Edit</th><th>Check-in</th><th className="pr-2">Approve</th></tr>
                </thead>
                <tbody>
                  {ROLES.map((r) => {
                    const on = t >= r.from && t < r.to;
                    return (
                      <tr key={r.role} className={`border-t border-slate-100 ${on ? (r.edit || r.approve || r.role === 'Purchasing' ? 'bg-blue-50' : 'bg-rose-50') : ''}`}>
                        <td className="px-3 py-1.5 font-bold">{r.role}</td>
                        <td>{r.view ? yes : no}</td>
                        <td>{r.edit ? yes : no}</td>
                        <td>{r.checkin ? yes : no}</td>
                        <td className="pr-2">{r.approve ? yes : no}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="border-t border-slate-100 px-3.5 py-2 text-[12px] text-slate-500">
                <b>Key terms:</b> <b>check-out</b> (take an editable copy and lock the master), <b>check-in</b> (store the change as a new revision and unlock), <b>vault</b> (secure storage of all product files), <b>revision</b> (a controlled version of a file).
              </p>
            </div>
          </div>
        );
      }}
    >
      <Scene onState={setSt} />
    </AnimationPlayer>
  );
}
