import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Chip, Kicker, MiniFilm, Stage, arc, pad, packet, rack, seg, useFilmTime, useKit, useTimed, vault, win, type CamKey, type Kit, type Step } from './kit';

/* 3.8 / 4.7 / 7.1 Collaboration and integration: released data flows from the vault to manufacturing,
   purchase, quality, service and management; released BOMs pass to ERP; a design team in India and a
   plant in Germany work from the same released revision. */

const D = 18;
const S = 0.7;
const DOOR = new THREE.Vector3(0, 1.35 * S, -1.2 + 0.5 * S);
const DEPTS = [
  { name: 'Manufacturing', gets: 'Released drawings, BOM', pos: new THREE.Vector3(-3.6, 0, 0.5) },
  { name: 'Purchase', gets: 'Correct material and quantity', pos: new THREE.Vector3(-1.85, 0, 2.0) },
  { name: 'Quality', gets: 'Current specification', pos: new THREE.Vector3(0, 0, 2.5) },
  { name: 'Service', gets: 'Correct spare part', pos: new THREE.Vector3(1.85, 0, 2.0) },
  { name: 'Management', gets: 'Status of design work', pos: new THREE.Vector3(3.6, 0, 0.5) },
];
const ERP = new THREE.Vector3(3.0, 0, -2.0);
const INDIA = new THREE.Vector3(-4.8, 0, -2.6);
const GERMANY = new THREE.Vector3(5.4, 0, -0.9);

function icon(k: Kit, i: number) {
  const g = new THREE.Group();
  if (i === 0) {
    k.mesh(k.g(new RoundedBoxGeometry(0.7, 0.6, 0.5, 2, 0.03)), k.paint('#e5e7eb'), g, [0, 0.38, 0]);
    k.mesh(k.g(new THREE.BoxGeometry(0.72, 0.06, 0.52)), k.paint('#2563eb'), g, [0, 0.7, 0]);
  } else if (i === 1) {
    const c = k.m(new THREE.MeshStandardMaterial({ color: '#a47148', roughness: 0.9 }));
    const b = k.g(new RoundedBoxGeometry(0.34, 0.26, 0.3, 2, 0.02));
    k.mesh(b, c, g, [-0.18, 0.21, 0]);
    k.mesh(b, c, g, [0.18, 0.21, 0]);
    k.mesh(b, c, g, [0, 0.47, 0]);
  } else if (i === 2) {
    k.mesh(k.g(new THREE.BoxGeometry(0.8, 0.14, 0.55)), k.m(new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.35 })), g, [0, 0.17, 0]);
    k.mesh(k.g(new THREE.BoxGeometry(0.06, 0.6, 0.06)), k.steel(), g, [-0.3, 0.54, -0.18]);
    k.mesh(k.g(new THREE.BoxGeometry(0.5, 0.05, 0.06)), k.steel(), g, [-0.08, 0.82, -0.18]);
    k.mesh(k.g(new THREE.CylinderGeometry(0.015, 0.015, 0.26, 8)), k.steel(), g, [0.14, 0.67, -0.18]);
    k.mesh(k.g(new THREE.SphereGeometry(0.03, 12, 8)), k.glow('#f43f5e', 1.2), g, [0.14, 0.53, -0.18]);
  } else if (i === 3) {
    k.mesh(k.g(new RoundedBoxGeometry(0.66, 0.3, 0.32, 2, 0.03)), k.paint('#dc2626'), g, [0, 0.27, 0]);
    k.mesh(k.g(new THREE.TorusGeometry(0.12, 0.02, 8, 24, Math.PI)), k.darkSteel(), g, [0, 0.42, 0]);
  } else {
    k.mesh(k.g(new THREE.BoxGeometry(0.06, 0.3, 0.06)), k.darkSteel(), g, [0, 0.27, 0]);
    k.mesh(k.g(new THREE.BoxGeometry(0.7, 0.42, 0.04)), k.m(new THREE.MeshStandardMaterial({ color: '#0f2744', emissive: new THREE.Color('#2563eb'), emissiveIntensity: 0.8 })), g, [0, 0.6, 0]);
  }
  return g;
}

const STEPS: Step[] = [
  { t: 0, title: 'Released data in the vault', text: 'Pump P-100 Rev B is released. Every department will work from this one controlled revision.', doing: 'The vault opens with the released revision.', why: 'One source of released data for everybody.', terms: ['Released', 'Single source of truth'] },
  { t: 3, title: 'Each department gets what it needs', text: 'Manufacturing, purchase, quality, service and management each receive the released information for their work.', doing: 'Data packets reach each department pad in turn.', why: 'Every department benefits from the same correct data.', terms: ['Collaboration', 'Department'] },
  { t: 10, title: 'Integration with ERP', text: 'Released part and BOM data pass to the ERP system, which handles stock, purchase orders and planning.', doing: 'The BOM flows from the vault to the ERP server.', why: 'Integration avoids retyping, so the order matches the design.', terms: ['ERP', 'Integration', 'BOM transfer'] },
  { t: 14, title: 'Two sites, same data', text: 'A design team in India releases a change; the plant in Germany works from the same revision, with permissions.', doing: 'The change travels India → vault → Germany.', why: 'Teams in different places work from the same released data.', terms: ['Global teams', 'Access permissions'] },
];
const CAMERA: CamKey[] = [
  { t: 0, pos: [0.4, 2.4, 4.2], target: [0, 1.1, -1.0] },
  { t: 3.2, pos: [0, 4.2, 8.4], target: [0, 0.8, 0.4] },
  { t: 9.6, pos: [0.4, 4.2, 8.4], target: [0.2, 0.8, 0.2] },
  { t: 11.2, pos: [2.8, 2.6, 3.4], target: [1.6, 1.1, -1.4] },
  { t: 14.4, pos: [0.4, 4.8, 9.6], target: [0.2, 0.8, -1.2] },
  { t: 17.3, pos: [0.4, 4.8, 9.6], target: [0.2, 0.8, -1.2] },
  { t: 18, pos: [0.4, 2.4, 4.2], target: [0, 1.1, -1.0] },
];

function Scene() {
  const k = useKit((k) => {
    const v = vault(k);
    v.group.position.set(0, 0, -1.2);
    v.group.scale.setScalar(S);
    const pods = DEPTS.map((d, i) => {
      const p = pad(k, '#22d3ee', 0.7);
      p.group.position.copy(d.pos);
      const ic = icon(k, i);
      ic.position.set(0, 0.08, 0);
      p.group.add(ic);
      return p;
    });
    const pk = DEPTS.map(() => packet(k));
    const erp = rack(k, 6);
    erp.group.position.copy(ERP);
    erp.group.scale.setScalar(0.8);
    erp.group.rotation.y = -0.5;
    const erpPk = [packet(k, '#a78bfa'), packet(k, '#a78bfa'), packet(k, '#a78bfa')];
    const sites = [INDIA, GERMANY].map((p) => {
      const s = pad(k, '#fbbf24', 0.9);
      s.group.position.copy(p);
      return s;
    });
    const sitePk = packet(k, '#fbbf24');
    return { v, pods, pk, erp, erpPk, sites, sitePk, tmp: new THREE.Vector3() };
  });

  const ui = useTimed((t) => ({ got: DEPTS.map((_, i) => t >= 4.6 + i * 1.1), cur: t < 4.6 || t >= 10.4 ? -1 : Math.min(4, Math.floor((t - 4.6) / 1.1)), depts: t < 10.4, erp: t >= 11.4 && t < 14.4, sites: t >= 14.4, sync: t >= 16.8 }));

  useFilmTime((t) => {
    k.v.set(Math.max(win(t, 0.4, 1.2, 9.8, 10.6), win(t, 10.6, 11.0, 13.6, 14.0), win(t, 14.6, 15.0, 17.2, 17.8)), 'ok');
    DEPTS.forEach((d, i) => {
      const u = seg(t, 3.6 + i * 1.1, 4.6 + i * 1.1);
      arc(DOOR, k.tmp.set(d.pos.x, 0.6, d.pos.z), u, 1.6, k.pk[i].position);
      k.pk[i].visible = u > 0.01 && u < 0.99;
      k.pods[i].mat.emissiveIntensity = t >= 4.6 + i * 1.1 ? 1.3 : 0.2;
    });
    k.erpPk.forEach((p, i) => {
      const u = seg(t, 10.6 + i * 0.5, 11.6 + i * 0.5);
      arc(DOOR, k.tmp.set(ERP.x, 1.4, ERP.z + 0.3), u, 0.8, p.position);
      p.visible = u > 0.01 && u < 0.99;
    });
    k.erp.rows.forEach((m, i) => (m.emissiveIntensity = t >= 11.4 + i * 0.25 ? 1.1 : 0.05));
    const a = seg(t, 14.6, 15.8);
    const b = seg(t, 15.8, 17.0);
    if (b > 0) arc(DOOR, k.tmp.set(GERMANY.x, 0.6, GERMANY.z), b, 1.8, k.sitePk.position);
    else arc(k.tmp.set(INDIA.x, 0.6, INDIA.z), DOOR, a, 1.8, k.sitePk.position);
    k.sitePk.visible = t > 14.6 && t < 17;
    k.sites[0].mat.emissiveIntensity = t > 14.4 ? 1.4 : 0.2;
    k.sites[1].mat.emissiveIntensity = t > 16.9 ? 1.4 : 0.2;
  });

  return (
    <Stage fog={[13, 34]}>
      <primitive object={k.v.group} />
      {k.pods.map((p, i) => (
        <primitive key={i} object={p.group} />
      ))}
      {[...k.pk, ...k.erpPk, k.sitePk].map((p, i) => (
        <primitive key={i} object={p} />
      ))}
      <primitive object={k.erp.group} />
      {k.sites.map((s, i) => (
        <primitive key={i} object={s.group} />
      ))}
      <Chip at={[0, 2.4, -1.0]} show={!ui.sites}>
        <Kicker>Vault</Kicker>
        <div className="font-bold">Pump P-100 · Rev B released</div>
      </Chip>
      {DEPTS.map((d, i) => (
        <Chip key={d.name} at={[d.pos.x, i % 2 ? 0.95 : 1.45, d.pos.z]} show={ui.got[i] && ui.depts} tone={ui.cur === i ? 'blue' : 'dark'}>
          <div className="font-bold">✓ {d.name}</div>
          {ui.cur === i && <div className="text-sky-200/80">{d.gets}</div>}
        </Chip>
      ))}
      <Chip at={[ERP.x, 2.2, ERP.z]} show={ui.erp} tone="blue">
        <Kicker c="text-sky-300">ERP</Kicker>
        <div className="font-bold">Stock · purchase orders · planning</div>
      </Chip>
      <Chip at={[INDIA.x, 0.9, INDIA.z]} show={ui.sites} tone="amber">
        <div className="font-bold">Design team · India</div>
      </Chip>
      <Chip at={[GERMANY.x, 0.9, GERMANY.z]} show={ui.sites} tone={ui.sync ? 'green' : 'amber'}>
        <div className="font-bold">Plant · Germany{ui.sync ? ' ✓ Rev B' : ''}</div>
      </Chip>
    </Stage>
  );
}

export default function DepartmentsFilm() {
  return (
    <MiniFilm title="One source of data for every department" duration={D} steps={STEPS} camera={CAMERA} subject="the released data">
      <Scene />
    </MiniFilm>
  );
}
