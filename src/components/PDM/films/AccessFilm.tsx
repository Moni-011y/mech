import * as THREE from 'three';
import { Chip, Kicker, MiniFilm, Stage, arc, desk, packet, seg, shield, useFilmTime, useKit, useTimed, vault, win, type CamKey, type Step } from './kit';

/* 2.11 Access control: the designer edits (data both ways), the manager approves, production receives
   released drawings only (a work-in-progress request is blocked), the supplier sees only its own files. */

const D = 18;
const S = 0.7;
const DOOR = new THREE.Vector3(0, 1.35 * S, -1.6 + 0.5 * S);
const ROLES = [
  { name: 'Design engineer', perm: 'Create and edit', pos: new THREE.Vector3(-3.4, 0, 0.6), rot: 0.75, c: '#22c55e', tone: 'green' as const },
  { name: 'Manager', perm: 'Review and approve', pos: new THREE.Vector3(-1.2, 0, 1.9), rot: 0.25, c: '#f59e0b', tone: 'amber' as const },
  { name: 'Production', perm: 'View released only', pos: new THREE.Vector3(1.2, 0, 1.9), rot: -0.25, c: '#38bdf8', tone: 'blue' as const },
  { name: 'Supplier', perm: 'View selected files', pos: new THREE.Vector3(3.4, 0, 0.6), rot: -0.75, c: '#a78bfa', tone: 'dark' as const },
];
const T0 = [0, 4, 8, 12];

const STEPS: Step[] = [
  { t: 0, title: 'Design engineer: create and edit', text: 'Designers may create new items and edit work in progress.', doing: 'Data flows both ways between the vault and the designer.', why: 'People who own the design can change it.', terms: ['Access control', 'Edit permission'] },
  { t: 4, title: 'Manager: review and approve', text: 'Managers review designs and approve or reject them. They do not edit.', doing: 'The drawing goes to the manager and an approval comes back.', why: 'Approval rights are separate from editing rights.', terms: ['Approve permission', 'Role'] },
  { t: 8, title: 'Production: released only', text: 'Production can view released drawings only. A request for work in progress is blocked.', doing: 'Released data reaches production; a WIP request hits a shield.', why: 'The shop floor never builds from unfinished data.', terms: ['View permission', 'Released'] },
  { t: 12, title: 'Supplier: selected files only', text: 'A supplier sees only the files for its own parts, view-only.', doing: 'One file reaches the supplier; the rest of the vault stays closed.', why: 'Each user gets only the access the job needs, which protects the company’s data.', terms: ['Least access', 'Supplier portal', 'Data security'] },
];
const CAMERA: CamKey[] = [
  { t: 0, pos: [-1.6, 2.8, 6.6], target: [-1.4, 1.1, -0.2] },
  { t: 4, pos: [-0.6, 3.0, 7.0], target: [-0.6, 1.1, 0] },
  { t: 8, pos: [0.8, 3.0, 7.0], target: [0.6, 1.1, 0] },
  { t: 12, pos: [1.8, 2.8, 6.6], target: [1.4, 1.1, -0.2] },
  { t: 16, pos: [0, 3.6, 8.4], target: [0, 1.0, 0] },
  { t: 17.3, pos: [0, 3.6, 8.4], target: [0, 1.0, 0] },
  { t: 18, pos: [-1.6, 2.8, 6.6], target: [-1.4, 1.1, -0.2] },
];

function Scene() {
  const k = useKit((k) => {
    const v = vault(k);
    v.group.position.set(0, 0, -1.6);
    v.group.scale.setScalar(S);
    const desks = ROLES.map((r) => {
      const d = desk(k, r.name.toUpperCase(), r.perm, r.c);
      d.position.copy(r.pos);
      d.rotation.y = r.rot;
      return d;
    });
    const out = ROLES.map((r) => packet(k, r.c));
    const back = [packet(k, '#22c55e'), packet(k, '#f59e0b')];
    const wip = packet(k, '#f43f5e');
    const shields = [shield(k), shield(k)];
    shields[0].m.position.set(0.7, 1.4, 0.4);
    shields[0].m.rotation.y = -0.3;
    shields[1].m.position.set(1.9, 1.4, -0.2);
    shields[1].m.rotation.y = -0.9;
    const blocked = [packet(k, '#a78bfa'), packet(k, '#a78bfa')];
    return { v, desks, out, back, wip, shields, blocked, tmp: new THREE.Vector3() };
  });

  const ui = useTimed((t) => ({ on: ROLES.map((_, i) => t >= T0[i] + 0.4), active: t < 4 ? 0 : t < 8 ? 1 : t < 12 ? 2 : t < 16 ? 3 : -1, wipBlocked: t >= 9.8 && t < 12, supBlocked: t >= 14.4 && t < 16.4, vault: t < 0.6 || t >= 16.4 }));

  useFilmTime((t) => {
    k.v.set(0.35 + 0.35 * Math.sin(t * 0.8) ** 2, 'ok');
    const hold = (i: number) => k.tmp.set(ROLES[i].pos.x * 0.88, 1.5, ROLES[i].pos.z * 0.8);
    ROLES.forEach((_, i) => {
      const u = seg(t, T0[i] + 0.5, T0[i] + 1.7);
      arc(DOOR, hold(i), u, 1.0, k.out[i].position);
      k.out[i].visible = u > 0.01 && u < 0.99;
    });
    [0, 1].forEach((i) => {
      const u = seg(t, T0[i] + 2.2, T0[i] + 3.4);
      arc(hold(i).clone(), DOOR, u, 1.0, k.back[i].position);
      k.back[i].visible = u > 0.01 && u < 0.99;
    });
    // production asks for WIP: stopped at the shield
    const w = seg(t, 9.2, 9.9);
    arc(hold(2).clone(), DOOR, w * 0.5, 0.4, k.wip.position);
    k.wip.visible = t > 9.2 && t < 10.4;
    k.shields[0].mat.opacity = 0.5 * win(t, 9.8, 10.0, 11.2, 11.8);
    // supplier: other files bounce off
    k.blocked.forEach((b, i) => {
      const u = seg(t, 13.8 + i * 0.4, 14.5 + i * 0.4);
      arc(DOOR, hold(3).clone(), u * 0.55, 0.6 + i * 0.3, b.position);
      b.visible = u > 0.01 && t < 15.2 + i * 0.4;
    });
    k.shields[1].mat.opacity = 0.5 * win(t, 14.3, 14.5, 15.8, 16.4);
  });

  return (
    <Stage>
      <primitive object={k.v.group} />
      {k.desks.map((d, i) => (
        <primitive key={i} object={d} />
      ))}
      {[...k.out, ...k.back, k.wip, ...k.blocked].map((p, i) => (
        <primitive key={i} object={p} />
      ))}
      {k.shields.map((s, i) => (
        <primitive key={i} object={s.m} />
      ))}
      {ROLES.map((r, i) => (
        <Chip key={r.name} at={[r.pos.x, 2.35, r.pos.z]} show={ui.on[i]} tone={ui.active === i ? r.tone : 'dark'}>
          <div className="font-bold">{r.name}</div>
          <div className="opacity-80">{r.perm}</div>
        </Chip>
      ))}
      <Chip at={[0.8, 0.75, 0.8]} show={ui.wipBlocked} tone="red">
        <div className="font-bold">✕ Work in progress: no access</div>
      </Chip>
      <Chip at={[2.1, 0.75, 0.2]} show={ui.supBlocked} tone="red">
        <div className="font-bold">✕ Not the supplier’s parts</div>
      </Chip>
      <Chip at={[0, 2.4, -1.4]} show={ui.vault}>
        <Kicker>Vault</Kicker>
        <div className="font-bold">Who may view, edit, approve, delete</div>
      </Chip>
    </Stage>
  );
}

export default function AccessFilm() {
  return (
    <MiniFilm title="Access control · roles and permissions" duration={D} steps={STEPS} camera={CAMERA} subject="the data">
      <Scene />
    </MiniFilm>
  );
}
