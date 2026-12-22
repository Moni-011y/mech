import * as THREE from 'three';
import { Chip, Kicker, MiniFilm, Stage, arc, desk, rack, rand, seg, sheet, useFilmTime, useKit, useTimed, vault, win, type CamKey, type Step } from './kit';

/* 2.1 Data vault: files go into the vault, the database writes a record for each, a property search finds
   one, and a local copy goes to the engineer's working folder while the master stays in the vault. */

const D = 17;
const VX = -2.3;
const S = 0.82; // vault scale
const DOOR = new THREE.Vector3(VX, 1.35 * S, 0.5 * S);
const RACK = new THREE.Vector3(0.7, 0, -0.9);
const DESK = new THREE.Vector3(3.0, 0, 0.9);
const NAMES = ['PMP-SH-001 shaft.sldprt', 'PMP-IM-002 impeller.sldprt', 'PMP-CS-003 casing.step', 'PMP-BR-004 bearing.pdf', 'PMP-SL-005 seal.pdf', 'PMP-BOM-100.xlsx'];

const STEPS: Step[] = [
  { t: 0, title: 'Files go into the vault', text: 'Every model, drawing and document is stored in one secure vault instead of personal folders.', doing: 'Six pump files fly into the vault and the door seals.', why: 'One controlled location is the single source of data.', terms: ['Data vault', 'Single source of truth'] },
  { t: 4, title: 'The database records each file', text: 'For every file the database stores properties, relationships and history: the metadata.', doing: 'A record row lights up in the server rack for each file.', why: 'Metadata lets anyone find a file without opening it.', terms: ['Database', 'Metadata', 'Server'] },
  { t: 8, title: 'Search by properties', text: 'An engineer searches "material: SS 304, status: Released". The database finds the matching record first.', doing: 'The matching record row pulses amber in the rack.', why: 'Searching properties is minutes faster than opening folders one by one.', terms: ['Search', 'Properties'] },
  { t: 12, title: 'Local copy, master stays', text: "The file is fetched from the vault and a local copy is placed in the engineer's working folder.", doing: 'A copy of the shaft drawing travels to the workstation; the master stays in the vault.', why: 'Everybody works from controlled data; the vault master is never edited directly.', terms: ['Working folder', 'Local copy', 'Client software'] },
];
const CAMERA: CamKey[] = [
  { t: 0, pos: [0.4, 2.6, 7.6], target: [-0.6, 1.2, 0] },
  { t: 3.6, pos: [-0.6, 2.2, 6.4], target: [-1.6, 1.2, 0] },
  { t: 5, pos: [1.6, 2.1, 5.2], target: [0.6, 1.25, -0.6] },
  { t: 11.5, pos: [1.9, 2.0, 4.9], target: [0.7, 1.25, -0.6] },
  { t: 13.5, pos: [1.2, 2.8, 8.2], target: [0.4, 1.2, 0] },
  { t: 17, pos: [0.4, 2.6, 7.6], target: [-0.6, 1.2, 0] },
];

function Scene() {
  const k = useKit((k) => {
    const v = vault(k);
    v.group.position.set(VX, 0, 0);
    v.group.scale.setScalar(S);
    const r = rack(k, 6);
    r.group.position.copy(RACK);
    const d = desk(k, 'WORKING FOLDER · C:\\Work', 'PMP-SH-001 (local copy)');
    d.position.copy(DESK);
    d.rotation.y = -0.55;
    const files = NAMES.map((n, i) => {
      const s = sheet(k, 'UNFILED', n, '#64748b');
      const home = new THREE.Vector3(-0.9 + rand(i) * 2.6, 0.7 + rand(i + 9) * 1.5, 0.4 + rand(i + 19) * 1.6);
      return { ...s, home, ry: (rand(i + 29) - 0.5) * 1.4 };
    });
    const copy = sheet(k, 'PMP-SH-001 · REV A', 'local copy', '#1d4ed8');
    return { v, r, d, files, copy, tmp: new THREE.Vector3() };
  });

  const ui = useTimed((t) => ({ rec: Math.min(6, Math.max(0, Math.floor((t - 4.3) / 0.55) + 1)), search: t >= 8.2 && t < 12.2, found: t >= 9.6 && t < 12.2, copy: t >= 13.2 }));

  useFilmTime((t) => {
    const open = Math.max(win(t, 0.3, 1.0, 3.6, 4.2), win(t, 12.0, 12.5, 14.6, 15.2));
    k.v.set(open, t > 9.6 && t < 12.2 ? 'busy' : 'ok');
    k.files.forEach((f, i) => {
      const u = seg(t, 0.9 + i * 0.36, 2.2 + i * 0.36);
      arc(f.home, DOOR, u, 0.8, f.m.position);
      f.m.position.y += Math.sin(t * 1.1 + i) * 0.05 * (1 - u);
      f.m.rotation.set(0, f.ry * (1 - u), 0);
      f.m.scale.setScalar(1 - u * 0.7);
      f.m.visible = u < 0.99;
    });
    k.r.rows.forEach((m, i) => {
      const on = t >= 4.3 + i * 0.55;
      const hit = i === 0 && t >= 9.6 && t < 12.2;
      m.emissive.set(hit ? '#f59e0b' : '#22d3ee');
      m.emissiveIntensity = hit ? 1.4 + Math.sin(t * 8) * 0.6 : on ? 1.1 : 0.05;
    });
    const u = seg(t, 12.6, 14.2);
    arc(DOOR, k.tmp.set(DESK.x - 0.45, 1.6, DESK.z + 0.5), u, 1.2, k.copy.m.position);
    k.copy.m.rotation.set(0, -0.5 * u, 0);
    k.copy.m.scale.setScalar(0.4 + u * 0.6);
    k.copy.m.visible = t > 12.5;
  });

  return (
    <Stage>
      <primitive object={k.v.group} />
      <primitive object={k.r.group} />
      <primitive object={k.d} />
      {k.files.map((f, i) => (
        <primitive key={i} object={f.m} />
      ))}
      <primitive object={k.copy.m} />
      <Chip at={[VX, 2.75, 0.3]}>
        <Kicker>Vault</Kicker>
        <div className="font-bold">Stores the files</div>
      </Chip>
      <Chip at={[RACK.x, 2.5, RACK.z]}>
        <Kicker>Database</Kicker>
        <div className="font-bold">{ui.rec} of 6 records written</div>
      </Chip>
      <Chip at={[RACK.x + 1.15, 1.6, RACK.z + 0.4]} center={false} show={ui.rec > 0 && !ui.copy} wide>
        <Kicker>Record · PMP-SH-001</Kicker>
        <div>Pump shaft · SS 304</div>
        <div>Rev A · Released · owner: Design</div>
      </Chip>
      <Chip at={[0.2, 2.9, 0]} show={ui.search} tone="amber">
        <div className="font-mono font-bold">🔍 material: SS 304 · status: Released</div>
        <div className={ui.found ? 'text-amber-200' : 'text-amber-200/40'}>{ui.found ? '1 match: PMP-SH-001 shaft' : 'searching the database…'}</div>
      </Chip>
      <Chip at={[DESK.x, 2.3, DESK.z]} show={ui.copy} tone="blue">
        <div className="font-bold">Local copy in working folder</div>
        <div className="text-sky-200/80">Master stays in the vault</div>
      </Chip>
    </Stage>
  );
}

export default function VaultFilm() {
  return (
    <MiniFilm title="Data vault · files, database and search" duration={D} steps={STEPS} camera={CAMERA} subject="the vault">
      <Scene />
    </MiniFilm>
  );
}
