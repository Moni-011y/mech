import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Chip, Kicker, MiniFilm, Stage, seg, sheet, useFilmTime, useKit, useTimed, win, type CamKey, type Step } from './kit';

/* 2.10 ECR and ECO: a 5 mm machine bracket bends under its motor load; an ECR asks for 8 mm; the change is
   reviewed; the ECO authorizes it; the bracket thickens to 8 mm (Rev B) and holds the load. */

const D = 21;
const CX = -1.15;
const CY = 0.85;
const TH_A = 0.06; // 5 mm, drawn larger so the change is visible
const TH_B = 0.1; // 8 mm

const STEPS: Step[] = [
  { t: 0, title: 'The bracket bends', text: 'A 5 mm mild-steel bracket carries a motor. During operation it bends under the 500 N load.', doing: 'The flange deflects and glows red where it is overstressed.', why: 'A real problem in service starts the change process.', terms: ['Problem report', 'Deflection'] },
  { t: 4, title: 'Engineering Change Request', text: 'ECR-0311 asks to increase the bracket thickness from 5 mm to 8 mm, with the reason.', doing: 'The change request is raised next to the bracket.', why: 'An ECR asks for a change and starts its evaluation; nobody edits the released design yet.', terms: ['ECR', 'Change request'] },
  { t: 8, title: 'Review the impact', text: 'Design, cost and manufacturing check the change: stress, price, and whether the press brake can bend 8 mm.', doing: 'Three reviewers tick the request.', why: 'A change is evaluated before it is approved, not after parts are made.', terms: ['Impact analysis', 'Change board'] },
  { t: 12, title: 'Engineering Change Order', text: 'ECO-0144 authorizes the approved change. The drawing is revised to Rev B, 8 mm.', doing: 'The bracket grows to 8 mm and the drawing changes revision.', why: 'An ECO authorizes an approved change; only then is the design modified.', terms: ['ECO', 'Revision B'] },
  { t: 16, title: 'Rev B holds the load', text: 'The 8 mm bracket carries the same 500 N without bending. The change history is kept.', doing: 'The load comes on again; the bracket stays straight and turns green.', why: 'The ECR → ECO record explains why the bracket changed and who approved it.', terms: ['Change history', 'Traceability'] },
];
const CAMERA: CamKey[] = [
  { t: 0, pos: [1.6, 1.6, 3.4], target: [-0.6, 1.0, 0] },
  { t: 3.6, pos: [1.2, 1.5, 3.0], target: [-0.5, 0.95, 0] },
  { t: 8, pos: [2.0, 2.2, 4.4], target: [-0.2, 1.2, 0] },
  { t: 12.2, pos: [0.4, 1.3, 3.0], target: [-0.6, 0.9, 0] },
  { t: 16.4, pos: [1.8, 1.5, 3.2], target: [-0.5, 0.95, 0] },
  { t: 20.3, pos: [1.8, 1.5, 3.2], target: [-0.5, 0.95, 0] },
  { t: 21, pos: [1.6, 1.6, 3.4], target: [-0.6, 1.0, 0] },
];

function Scene() {
  const k = useKit((k) => {
    const g = new THREE.Group();
    k.mesh(k.g(new THREE.BoxGeometry(0.12, 2.6, 2.4)), k.m(new THREE.MeshStandardMaterial({ color: '#3b4553', roughness: 0.8, metalness: 0.2 })), g, [CX - 0.08, 1.3, 0]);
    const steel = k.m(new THREE.MeshStandardMaterial({ color: '#9aa6b4', metalness: 0.85, roughness: 0.38, emissive: new THREE.Color('#000000') }));
    const unit = k.g(new THREE.BoxGeometry(1, 1, 1));
    const vert = k.mesh(unit, steel, g);
    const hinge = new THREE.Group();
    hinge.position.set(CX, CY, 0);
    g.add(hinge);
    const horiz = k.mesh(unit, steel, hinge);
    const boltHead = k.g(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 6));
    const bolts = [0.35, -0.35].map((z) => {
      const b = k.mesh(boltHead, k.darkSteel(), g);
      b.rotation.z = Math.PI / 2;
      b.userData.z = z;
      return b;
    });
    // motor sitting on the flange tip
    const motor = new THREE.Group();
    const mp = k.paint('#1d4ed8');
    const body = k.mesh(k.g(new THREE.CylinderGeometry(0.2, 0.2, 0.46, 32)), mp, motor, [0, 0.24, 0]);
    body.rotation.x = Math.PI / 2;
    for (let i = 0; i < 8; i++) {
      const fin = k.mesh(k.g(new THREE.BoxGeometry(0.42, 0.012, 0.03)), mp, motor, [0, 0.24, 0]);
      fin.rotation.x = (i / 8) * Math.PI;
      fin.rotation.y = Math.PI / 2;
    }
    k.mesh(k.g(new RoundedBoxGeometry(0.36, 0.06, 0.4, 2, 0.01)), k.darkSteel(), motor, [0, 0.03, 0]);
    hinge.add(motor);
    const arrow = new THREE.Group();
    const am = k.glow('#f59e0b', 1.6);
    k.mesh(k.g(new THREE.CylinderGeometry(0.025, 0.025, 0.45, 12)), am, arrow, [0, 0.32, 0]);
    k.mesh(k.g(new THREE.ConeGeometry(0.07, 0.16, 16)), am, arrow, [0, 0.04, 0]).rotation.x = Math.PI;
    const dwg = sheet(k, 'BRACKET BR-220 · REV A', '5 mm mild steel', '#1d4ed8', 'bracket');
    dwg.m.position.set(0.9, 1.55, -0.6);
    dwg.m.rotation.y = -0.4;
    const dwgB = sheet(k, 'BRACKET BR-220 · REV B', '8 mm mild steel', '#16a34a', 'bracket');
    dwgB.m.position.set(0.9, 1.55, -0.6);
    dwgB.m.rotation.y = -0.4;
    return { g, steel, vert, hinge, horiz, bolts, motor, arrow, dwg, dwgB };
  });

  const ui = useTimed((t) => ({ load: (t >= 0.8 && t < 4) || t >= 16.6, ecr: t >= 4.4 && t < 12, rev: t < 8.6 ? 0 : t < 9.6 ? 1 : t < 10.6 ? 2 : 3, eco: t >= 12.4 && t < 16, ok: t >= 17.6 }));

  useFilmTime((t) => {
    const th = TH_A + (TH_B - TH_A) * seg(t, 13.0, 14.4);
    k.vert.scale.set(th, 0.9 + th, 0.8);
    k.vert.position.set(CX + th / 2, CY - th + (0.9 + th) / 2, 0);
    k.horiz.scale.set(1.1, th, 0.8);
    k.horiz.position.set(0.55, -th / 2, 0);
    k.bolts.forEach((b) => b.position.set(CX + th + 0.02, CY + 0.5, b.userData.z as number));
    const loadA = win(t, 0.8, 2.2, 3.6, 4.6);
    const loadB = seg(t, 16.6, 17.6);
    const bend = 0.2 * loadA + 0.012 * loadB;
    k.hinge.rotation.z = -bend;
    k.motor.position.set(0.85, 0, 0);
    k.motor.visible = true;
    const strain = loadA;
    k.steel.emissive.set(t >= 17.4 ? '#16a34a' : '#e11d48').multiplyScalar(t >= 17.4 ? 0.25 * seg(t, 17.4, 18.2) : 0.6 * strain);
    // load arrow above the motor
    const show = Math.max(loadA, loadB);
    const tip = new THREE.Vector3(0.85, 0.62, 0).applyEuler(k.hinge.rotation).add(k.hinge.position);
    k.arrow.position.set(tip.x, tip.y + 0.05, 0);
    k.arrow.scale.setScalar(Math.max(0.001, show));
    k.dwg.m.visible = t < 14.0;
    k.dwgB.m.visible = t >= 14.0;
    k.dwgB.m.scale.setScalar(seg(t, 14.0, 14.6));
  });

  return (
    <Stage>
      <primitive object={k.g} />
      <primitive object={k.arrow} />
      <primitive object={k.dwg.m} />
      <primitive object={k.dwgB.m} />
      <Chip at={[0.2, 1.75, 0.2]} show={ui.load} tone={ui.ok ? 'green' : 'amber'}>
        <div className="font-bold">500 N motor load</div>
        <div className="opacity-80">{ui.ok ? '8 mm: no visible bending ✓' : '5 mm: bends in operation'}</div>
      </Chip>
      <Chip at={[-1.75, 1.95, 0.5]} center={false} show={ui.ecr} tone="red" wide>
        <Kicker c="text-rose-300">ECR-0311 · raised</Kicker>
        <div className="font-bold">Increase thickness 5 → 8 mm</div>
        <div className="text-rose-200/80">Reason: bracket bends during operation</div>
        {ui.rev > 0 && (
          <div className="mt-1 space-y-0.5 text-[10.5px] font-bold">
            {['Design: stress OK at 8 mm', 'Cost: small increase, accepted', 'Manufacturing: press brake OK'].map((r, i) => (
              <div key={r} className={i < ui.rev ? 'text-emerald-300' : 'text-rose-200/40'}>
                {i < ui.rev ? '✓' : '○'} {r}
              </div>
            ))}
          </div>
        )}
      </Chip>
      <Chip at={[-1.75, 1.95, 0.5]} center={false} show={ui.eco} tone="green" wide>
        <Kicker c="text-emerald-300">ECO-0144 · approved</Kicker>
        <div className="font-bold">Bracket BR-220 → Rev B, 8 mm</div>
        <div className="text-emerald-200/80">Authorizes the approved change</div>
      </Chip>
    </Stage>
  );
}

export default function EcrFilm() {
  return (
    <MiniFilm title="ECR and ECO · bracket 5 mm → 8 mm" duration={D} steps={STEPS} camera={CAMERA} subject="the bracket">
      <Scene />
    </MiniFilm>
  );
}
