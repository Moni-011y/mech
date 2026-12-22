import * as THREE from 'three';
import { Chip, Kicker, MiniFilm, Stage, arc, desk, packet, seg, sheet, shaft, shield, useFilmTime, useKit, useTimed, vault, win, type CamKey, type Step } from './kit';

/* 2.3 Check-in and check-out: engineer A checks the shaft out and the vault master locks; engineer B's edit
   is blocked and B gets a view-only copy; A widens the keyway and checks in with a comment; v1 → v2. */

const D = 18;
const S = 0.74;
const VPOS = new THREE.Vector3(0, 0, -1.4);
const DOOR = new THREE.Vector3(0, 1.35 * S, -1.4 + 0.5 * S);
const A = new THREE.Vector3(-2.7, 0, 0.7);
const B = new THREE.Vector3(2.7, 0, 0.7);
const A_HOLD = new THREE.Vector3(-2.25, 1.75, 1.15);
const B_HOLD = new THREE.Vector3(2.25, 1.75, 1.15);
const HOLO = new THREE.Vector3(-2.7, 2.35, 0.55);

const STEPS: Step[] = [
  { t: 0, title: 'Engineer A checks out', text: 'A checks out PMP-SH-001. A working copy goes to A and the vault master is locked.', doing: 'The file travels to A; the vault light turns amber with a lock.', why: 'Check-out locks the file so only one user can edit it.', terms: ['Check-out', 'Lock'] },
  { t: 4, title: 'Engineer B is blocked', text: 'B tries to edit the same file. The lock blocks the edit; B can still open a view-only copy.', doing: 'B’s request hits a red shield; a translucent view copy reaches B.', why: 'No second save can erase the first engineer’s work.', terms: ['View-only', 'Access'] },
  { t: 8, title: 'A edits the model', text: 'A widens the keyway from 6 mm to 8 mm to suit a new coupling.', doing: 'The keyway on A’s shaft model grows wider.', why: 'Only the person holding the lock changes the data.', terms: ['Edit', 'Working copy'] },
  { t: 12, title: 'Check-in with a comment', text: 'A checks in with a useful comment. A new version is saved and the lock is released.', doing: 'The file returns to the vault; the light turns green; v1 becomes v2.', why: 'A clear comment tells the next engineer what changed and why.', terms: ['Check-in', 'Version', 'Comment'] },
];
const CAMERA: CamKey[] = [
  { t: 0, pos: [-0.6, 2.8, 7.6], target: [-0.6, 1.2, -0.2] },
  { t: 3.8, pos: [0.2, 2.8, 7.6], target: [0.4, 1.2, -0.2] },
  { t: 7.6, pos: [0.8, 2.6, 7.2], target: [0.8, 1.2, -0.2] },
  { t: 8.6, pos: [-1.4, 2.5, 3.6], target: [-2.5, 2.0, 0.4] },
  { t: 11.6, pos: [-1.6, 2.5, 3.5], target: [-2.6, 2.0, 0.4] },
  { t: 13.2, pos: [-0.4, 2.9, 7.8], target: [-0.6, 1.3, -0.2] },
  { t: 18, pos: [-0.6, 2.8, 7.6], target: [-0.6, 1.2, -0.2] },
];

function Scene() {
  const k = useKit((k) => {
    const v = vault(k);
    v.group.position.copy(VPOS);
    v.group.scale.setScalar(S);
    const da = desk(k, 'ENGINEER A · CAD', 'PMP-SH-001 checked out');
    da.position.copy(A);
    da.rotation.y = 0.55;
    const db = desk(k, 'ENGINEER B · CAD', 'read-only', '#fda4af');
    db.position.copy(B);
    db.rotation.y = -0.55;
    const work = sheet(k, 'PMP-SH-001 · v1', 'working copy (A)');
    const view = sheet(k, 'VIEW ONLY', 'PMP-SH-001 (B)', '#64748b');
    view.face.opacity = 0.55;
    const req = packet(k, '#f43f5e');
    const sh = shield(k);
    sh.m.position.set(1.15, 1.5, -0.25);
    sh.m.rotation.y = -0.6;
    const model = shaft(k);
    model.group.position.copy(HOLO);
    model.group.scale.setScalar(0.42);
    const keyGlow = k.glow('#f59e0b', 1.2);
    model.key.material = keyGlow;
    return { v, da, db, work, view, req, sh, model, keyGlow, tmp: new THREE.Vector3() };
  });

  const ui = useTimed((t) => ({ lock: t >= 1.4 && t < 14.6, denied: t >= 5.0 && t < 7.8, viewCopy: t >= 6.4 && t < 12, edit: t >= 8.4, ver: t >= 14.4 ? 2 : 1, comment: t >= 12.6 }));

  useFilmTime((t) => {
    const open = Math.max(win(t, 0.2, 0.7, 1.4, 1.9), win(t, 6.0, 6.4, 7.0, 7.4), win(t, 13.0, 13.4, 14.2, 14.7));
    k.v.set(open, t >= 1.4 && t < 14.6 ? 'busy' : 'ok');
    // working copy: vault → A, back at check-in
    const out = seg(t, 0.6, 1.8);
    const back = seg(t, 12.8, 14.2);
    if (back > 0) arc(A_HOLD, DOOR, back, 1.0, k.work.m.position);
    else arc(DOOR, A_HOLD, out, 1.0, k.work.m.position);
    k.work.m.rotation.y = 0.5 * (out - back);
    k.work.m.scale.setScalar(0.4 + 0.6 * out - 0.6 * back);
    k.work.m.visible = t > 0.5 && t < 14.3;
    // B's edit request hits the shield
    const r = seg(t, 4.4, 5.0);
    k.tmp.set(B.x - 0.4, 1.5, B.z + 0.2);
    arc(k.tmp, DOOR, r * 0.55, 0.3, k.req.position);
    k.req.visible = t > 4.4 && t < 5.6;
    k.sh.mat.opacity = 0.55 * win(t, 4.9, 5.1, 6.6, 7.4);
    // view-only copy to B
    const vu = seg(t, 6.4, 7.6);
    arc(DOOR, B_HOLD, vu, 1.0, k.view.m.position);
    k.view.m.rotation.y = -0.5 * vu;
    k.view.m.scale.setScalar(0.4 + 0.6 * vu);
    k.view.m.visible = t > 6.3 && t < 12;
    // A widens the keyway
    const wide = seg(t, 9.2, 10.6);
    k.model.key.scale.set(1, 1, 1 + 0.33 * wide);
    k.keyGlow.emissiveIntensity = 0.2 + 1.6 * win(t, 9.0, 9.4, 11.2, 12.2);
    k.model.group.rotation.x = 0.5 + Math.sin(t * 0.6) * 0.15;
    k.model.group.visible = t > 8.2 && t < 12.6;
    k.model.group.scale.setScalar(0.42 * seg(t, 8.2, 8.8));
  });

  return (
    <Stage>
      <primitive object={k.v.group} />
      <primitive object={k.da} />
      <primitive object={k.db} />
      <primitive object={k.work.m} />
      <primitive object={k.view.m} />
      <primitive object={k.req} />
      <primitive object={k.sh.m} />
      <primitive object={k.model.group} />
      <Chip at={[0, 2.55, -1.2]} tone={ui.lock ? 'amber' : 'dark'}>
        <Kicker c={ui.lock ? 'text-amber-300' : 'text-cyan-300'}>Vault master · v{ui.ver}</Kicker>
        <div className="font-bold">{ui.lock ? '🔒 Checked out by Engineer A' : 'Available'}</div>
      </Chip>
      <Chip at={[A.x, 2.95, A.z]} show={!ui.edit || ui.comment}>
        <div className="font-bold">Engineer A · edit</div>
      </Chip>
      <Chip at={[B.x, 2.35, B.z]}>
        <div className="font-bold">Engineer B</div>
      </Chip>
      <Chip at={[1.35, 1.0, 0.4]} show={ui.denied} tone="red">
        <div className="font-bold">✕ Edit blocked: checked out by A</div>
      </Chip>
      <Chip at={[B.x, 3.25, B.z]} show={ui.viewCopy} tone="blue">
        <div className="font-bold">B can view, not edit</div>
      </Chip>
      <Chip at={[HOLO.x + 0.2, HOLO.y + 0.4, HOLO.z]} show={ui.edit && !ui.comment} tone="amber">
        <div className="font-bold">Keyway width 6 → 8 mm</div>
      </Chip>
      <Chip at={[-0.9, 2.95, 0.3]} show={ui.comment} tone="green" wide>
        <Kicker c="text-emerald-300">Check-in comment</Kicker>
        <div className="font-bold">“Increased keyway width to 8 mm to suit new coupling”</div>
        <div className="text-emerald-200/80">v1 → v2 · lock released</div>
      </Chip>
    </Stage>
  );
}

export default function CheckoutFilm() {
  return (
    <MiniFilm title="Check-in and check-out · one editor at a time" duration={D} steps={STEPS} camera={CAMERA} subject="the file">
      <Scene />
    </MiniFilm>
  );
}
