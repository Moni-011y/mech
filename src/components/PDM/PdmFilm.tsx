import { useEffect, useMemo, useRef, useState } from 'react';
import { Environment, Html, Lightformer } from '@react-three/drei';
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';
import AnimationPlayer, { useFilmTime, type CamKey, type Step } from '../PLM/gearbox/AnimationPlayer';
import { AXIS_Y, VOL, buildPump } from '../PLM/visuals/pumpModel';

/* PDM in one film: pump shaft PMP-SH-001 goes from scattered files to a controlled vault, check-out and access
   control, review and release of Rev A, an ECR, a where-used check, the ECO and Rev B, and release to every
   department. Everything is procedural and local: no downloaded models, textures or remote assets. */

const DURATION = 40;
const VAULT: [number, number, number] = [-4.4, 0, 0];
const DOOR = new THREE.Vector3(-4.4, 1.35, 0.45);
const DESK_A = new THREE.Vector3(3.5, 0, 1.0);
const DESK_B = new THREE.Vector3(3.5, 0, -1.9);
const ROOT_Y = 0.3; // pump base sits on the plinth, shaft axis at ROOT_Y + AXIS_Y
const AXIS = ROOT_Y + AXIS_Y;
const DEPTS = [
  { x: -3.3, name: 'Manufacturing', gets: 'Drawings, BOM, CNC programs' },
  { x: -1.1, name: 'Purchase', gets: 'Released part list' },
  { x: 1.1, name: 'Quality', gets: 'Inspection plan, tolerances' },
  { x: 3.3, name: 'Service', gets: 'Spare part number, Rev B' },
];
const DEPT_Z = 2.9;

const STEPS: Step[] = [
  {
    t: 0,
    title: 'Without PDM: scattered files',
    text: 'Shaft drawings sit on personal computers with names like "shaft_final_new2". Nobody knows which one is current.',
    doing: 'Twelve copies of the pump shaft data float around the shop: drafts, old revisions and duplicates.',
    why: 'An old drawing on the shop floor makes wrong parts, even when the machines and people work perfectly.',
    terms: ['Uncontrolled copy', 'Duplicate part', 'Latest revision'],
  },
  {
    t: 4.5,
    title: 'One secure vault',
    text: 'All files go into the PDM vault. The database records part number, owner, revision and status for each one.',
    doing: 'The vault door opens and every file is filed into one controlled location; the door seals behind them.',
    why: 'A single source of data means everyone works from the same controlled copy.',
    terms: ['Data vault', 'Database', 'Metadata', 'Single source of truth'],
    at: 5,
  },
  {
    t: 9,
    title: 'Check-out locks the file',
    text: 'The design engineer checks out PMP-SH-001. The vault master locks. Manufacturing may only view it, so its edit request is denied.',
    doing: 'The shaft file travels to the design workstation; a lock appears on the vault; a request from manufacturing bounces back.',
    why: 'Only one person can edit at a time, so nobody overwrites anybody else, and each user gets only the access the job needs.',
    terms: ['Check-out', 'Check-in', 'Lock', 'Access control', 'Version'],
  },
  {
    t: 14,
    title: 'Review workflow',
    text: 'Checked in with a comment and submitted: the design manager, quality and the release manager approve in turn.',
    doing: 'The shaft moves from Work in Progress to In Review, and each approval is ticked off and recorded.',
    why: 'A workflow makes sure nothing reaches production without the right checks, and records who approved it.',
    terms: ['Workflow', 'Lifecycle state', 'In Review', 'Approval'],
  },
  {
    t: 18.5,
    title: 'Rev A released',
    text: 'PMP-SH-001 Rev A, Ø30 mm, stainless steel 304, is released. Production may now use it.',
    doing: 'The shaft glows green and its metadata card shows the released revision.',
    why: 'Only released data goes to the shop floor; work in progress stays inside engineering.',
    terms: ['Revision', 'Released', 'Part number', 'Metadata'],
  },
  {
    t: 22,
    title: 'Engineering Change Request',
    text: 'A customer needs more power. ECR-0457 asks to increase the shaft diameter from 30 mm to 32 mm.',
    doing: 'The shaft journal is marked in red and the change request is raised for evaluation.',
    why: 'An ECR starts the change formally, so it is evaluated before anybody edits a released design.',
    terms: ['ECR', 'Change evaluation'],
  },
  {
    t: 26,
    title: 'Where-used check',
    text: 'Before changing it, the engineer checks where the shaft is used: the rotor sub-assembly of pumps P-100, P-125 and P-125S.',
    doing: 'The bearings and impeller slide off the shaft. The impeller bore is Ø30, so a Ø32 shaft would not fit.',
    why: 'Related parts must be changed together; a where-used search stops a change breaking other designs.',
    terms: ['Where-used', 'Product structure', 'Impact analysis'],
  },
  {
    t: 30.5,
    title: 'ECO authorizes Rev B',
    text: 'ECO-0212 approves the change. The shaft grows to Ø32, the impeller bore is updated, and Rev B is released. Rev A stays in history.',
    doing: 'The shaft diameter increases, the impeller bore turns green, and the parts slide back together.',
    why: 'Nothing is overwritten: the old revision is kept as superseded, so older pumps can still be serviced.',
    terms: ['ECO', 'Rev B', 'Superseded', 'Revision history'],
  },
  {
    t: 35,
    title: 'Released to every department',
    text: 'Manufacturing, purchase, quality and service all receive Rev B, and the complete pump is built from the released data.',
    doing: 'Data packets leave the vault for each department pad, and the pump frame and casing assemble around the rotor.',
    why: 'Every department works from the same released information, so the right part is made, bought, checked and serviced.',
    terms: ['Release', 'ERP integration', 'Single source of truth'],
  },
];

const CAMERA: CamKey[] = [
  { t: 0, pos: [1.2, 3.3, 10.2], target: [-0.4, 1.3, 0] },
  { t: 3.8, pos: [-0.4, 3.0, 9.4], target: [-1.6, 1.3, 0] },
  { t: 5.2, pos: [-2.6, 2.5, 6.6], target: [-3.6, 1.35, 0] },
  { t: 8.4, pos: [-2.2, 2.4, 6.2], target: [-3.4, 1.35, 0] },
  { t: 10.2, pos: [0.2, 3.0, 8.8], target: [0.2, 1.2, -0.3] },
  { t: 13.4, pos: [0.4, 3.0, 8.6], target: [0.3, 1.2, -0.3] },
  { t: 15.0, pos: [0.6, 2.1, 5.0], target: [-0.3, 1.15, 0] },
  { t: 18.2, pos: [0.9, 2.0, 4.6], target: [-0.3, 1.1, 0] },
  { t: 19.8, pos: [1.7, 1.55, 3.3], target: [-0.3, 1.05, 0] },
  { t: 22.6, pos: [-1.6, 1.45, 2.7], target: [-0.6, 1.05, 0] },
  { t: 25.6, pos: [-1.4, 1.5, 2.8], target: [-0.5, 1.05, 0] },
  { t: 27.2, pos: [0.6, 2.0, 4.0], target: [-0.1, 1.05, 0] },
  { t: 30.2, pos: [0.8, 1.9, 3.8], target: [-0.1, 1.05, 0] },
  { t: 31.6, pos: [1.9, 1.35, 2.6], target: [0.1, 1.05, 0] },
  { t: 34.4, pos: [2.0, 1.45, 2.8], target: [0.0, 1.05, 0] },
  { t: 36.4, pos: [0.6, 4.2, 10.6], target: [0.0, 1.0, 1.2] },
  { t: 40, pos: [1.2, 3.3, 10.2], target: [-0.4, 1.3, 0] },
];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};
const seg = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const FILE_NAMES = [
  'shaft_final.dwg',
  'shaft_final_new2.dwg',
  'SHAFT - copy (3).step',
  'pump_shaft_OLD.pdf',
  'shaft rev B .dwg',
  'impeller_v7.sldprt',
  'bearing_spec.xlsx',
  'pump_BOM_FINAL2.xlsx',
  'casing_john.step',
  'shaft_draft.dwg',
  'pmp_shaft_ok.pdf',
  'impeller_new.sldprt',
];

/** a document sheet: paper, title strip, a small shaft drawing, lines of text and the file name */
function docTexture(name: string, controlled: boolean) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 340;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f7f9fc';
  g.fillRect(0, 0, 256, 340);
  g.fillStyle = controlled ? '#1d4ed8' : '#94a3b8';
  g.fillRect(0, 0, 256, 34);
  g.fillStyle = '#ffffff';
  g.font = 'bold 15px monospace';
  g.fillText(controlled ? 'PMP-SH-001 · REV A' : 'UNCONTROLLED COPY', 12, 22);
  // shaft drawing
  g.strokeStyle = '#1e3a8a';
  g.lineWidth = 2;
  g.strokeRect(28, 86, 150, 26);
  g.strokeRect(178, 92, 46, 14);
  g.strokeRect(14, 80, 14, 38);
  g.setLineDash([6, 4]);
  g.beginPath();
  g.moveTo(8, 99);
  g.lineTo(240, 99);
  g.stroke();
  g.setLineDash([]);
  g.fillStyle = '#1e3a8a';
  g.font = 'bold 13px monospace';
  g.fillText('Ø30', 92, 74);
  g.fillStyle = '#cbd5e1';
  for (let i = 0; i < 8; i++) g.fillRect(16, 150 + i * 16, 120 + ((i * 37) % 100), 6);
  g.strokeStyle = '#94a3b8';
  g.lineWidth = 1.5;
  g.strokeRect(130, 270, 112, 40);
  g.fillStyle = controlled ? '#1d4ed8' : '#475569';
  g.font = 'bold 12px monospace';
  g.fillText(name.length > 30 ? name.slice(0, 29) + '…' : name, 12, 330);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** CAD screen for the workstations */
function screenTexture(kind: 'design' | 'view') {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 200;
  const g = c.getContext('2d')!;
  const grd = g.createLinearGradient(0, 0, 0, 200);
  grd.addColorStop(0, '#0f2a4d');
  grd.addColorStop(1, '#0a1a31');
  g.fillStyle = grd;
  g.fillRect(0, 0, 320, 200);
  g.fillStyle = '#1e3a5f';
  g.fillRect(0, 0, 320, 18);
  g.fillRect(0, 18, 46, 182);
  g.fillStyle = '#93c5fd';
  g.font = 'bold 10px monospace';
  g.fillText(kind === 'design' ? 'CAD · PMP-SH-001 · CHECKED OUT' : 'VIEWER · RELEASED DATA ONLY', 6, 12);
  g.strokeStyle = '#7dd3fc';
  g.lineWidth = 2;
  g.strokeRect(80, 92, 150, 22);
  g.strokeRect(230, 97, 50, 12);
  g.strokeRect(66, 86, 14, 34);
  g.setLineDash([5, 4]);
  g.beginPath();
  g.moveTo(60, 103);
  g.lineTo(292, 103);
  g.stroke();
  g.setLineDash([]);
  if (kind === 'view') {
    g.fillStyle = 'rgba(244,63,94,.9)';
    g.font = 'bold 15px monospace';
    g.fillText('VIEW ONLY', 130, 160);
  } else {
    g.fillStyle = '#a7f3d0';
    g.font = 'bold 12px monospace';
    g.fillText('Ø30 h6', 135, 82);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ───── discrete UI state (changes a few times per stage, so React re-renders rarely) ───── */
interface Ui {
  lock: boolean;
  denied: boolean;
  state: 'none' | 'wip' | 'review' | 'released' | 'releasedB';
  rev: 'A' | 'B';
  approvals: number;
  meta: boolean;
  ecr: boolean;
  whereUsed: boolean;
  eco: boolean;
  depts: number;
  files: boolean;
}
const uiAt = (t: number): Ui => ({
  lock: t >= 9.9 && t < 13.3,
  denied: t >= 11.4 && t < 13.0,
  state: t < 9 ? 'none' : t < 14 ? 'wip' : t < 18.4 ? 'review' : t < 31 ? 'released' : t < 33.4 ? 'wip' : 'releasedB',
  rev: t >= 31 ? 'B' : 'A',
  approvals: t < 15.3 ? 0 : t < 16.6 ? 1 : t < 17.8 ? 2 : 3,
  meta: t >= 18.6 && t < 22,
  ecr: t >= 22.4 && t < 30.5,
  whereUsed: t >= 26.6 && t < 30.6,
  eco: t >= 30.6 && t < 35,
  depts: t < 36.4 ? 0 : t < 36.8 ? 1 : t < 37.2 ? 2 : t < 37.6 ? 3 : 4,
  files: t < 4.4,
});
const sameUi = (a: Ui, b: Ui) => (Object.keys(a) as (keyof Ui)[]).every((k) => a[k] === b[k]);

const chip = 'rounded-lg border border-white/15 bg-[#0b1a30]/88 px-2.5 py-1.5 text-white shadow-[0_10px_24px_-10px_rgba(0,0,0,.8)] backdrop-blur-sm';

function Scene() {
  const kit = useMemo(() => {
    const geos: THREE.BufferGeometry[] = [];
    const G = <T extends THREE.BufferGeometry>(g: T) => (geos.push(g), g);
    const mats: THREE.Material[] = [];
    const M = <T extends THREE.Material>(m: T) => (mats.push(m), m);
    const texs: THREE.Texture[] = [];

    const vaultSteel = M(new THREE.MeshStandardMaterial({ color: '#3b4553', metalness: 0.9, roughness: 0.38 }));
    const doorSteel = M(new THREE.MeshStandardMaterial({ color: '#aeb8c4', metalness: 1, roughness: 0.24 }));
    const darkSteel = M(new THREE.MeshStandardMaterial({ color: '#59626e', metalness: 1, roughness: 0.32 }));
    const status = M(new THREE.MeshStandardMaterial({ color: '#16a34a', emissive: new THREE.Color('#22c55e'), emissiveIntensity: 2.2 }));
    const deskTop = M(new THREE.MeshStandardMaterial({ color: '#d9dee5', roughness: 0.5, metalness: 0.1 }));
    const deskLeg = M(new THREE.MeshStandardMaterial({ color: '#2b313a', roughness: 0.5, metalness: 0.6 }));
    const bezel = M(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.4, metalness: 0.3 }));
    const plinth = M(new THREE.MeshStandardMaterial({ color: '#141c28', roughness: 0.45, metalness: 0.6 }));
    const rimGlow = M(new THREE.MeshStandardMaterial({ color: '#0ea5e9', emissive: new THREE.Color('#38bdf8'), emissiveIntensity: 1.6 }));
    const floor = M(new THREE.MeshStandardMaterial({ color: '#0b1626', roughness: 0.55, metalness: 0.35 }));
    const packetMat = M(new THREE.MeshStandardMaterial({ color: '#67e8f9', emissive: new THREE.Color('#22d3ee'), emissiveIntensity: 3 }));
    const deniedMat = M(new THREE.MeshStandardMaterial({ color: '#fb7185', emissive: new THREE.Color('#f43f5e'), emissiveIntensity: 3 }));
    const boreMat = M(new THREE.MeshStandardMaterial({ color: '#f43f5e', emissive: new THREE.Color('#f43f5e'), emissiveIntensity: 2.2, transparent: true }));

    /* pump: only the rotating assembly at first, the rest arrives with the release */
    const pump = buildPump();
    pump.root.position.set(0.35, ROOT_Y, 0);
    pump.drops.visible = false;
    // the shaft gets its own material so its lifecycle state can glow without touching the other parts
    const shaftMat = M(new THREE.MeshStandardMaterial({ color: '#d5dce4', metalness: 1, roughness: 0.2, emissive: new THREE.Color('#000000') }));
    pump.shaft.traverse((o) => {
      if (o instanceof THREE.Mesh && o.geometry.type !== 'BoxGeometry') o.material = shaftMat;
    });
    const later = [pump.base, pump.frame, pump.casing, pump.cover].map((o) => ({ o, y: o.position.y }));
    const bore = new THREE.Mesh(G(new THREE.TorusGeometry(0.056, 0.009, 12, 48)), boreMat);
    bore.rotation.y = Math.PI / 2;
    bore.position.x = -0.07;
    pump.impeller.add(bore);
    const bearingX = pump.bearings.map((b) => b.position.x);

    /* vault */
    const vault = new THREE.Group();
    vault.position.set(...VAULT);
    const body = new THREE.Mesh(G(new RoundedBoxGeometry(2.4, 2.75, 1.1, 4, 0.08)), vaultSteel);
    body.position.set(0, 1.375, -0.3);
    body.castShadow = body.receiveShadow = true;
    vault.add(body);
    const ring = new THREE.Mesh(G(new THREE.TorusGeometry(1.0, 0.07, 16, 64)), darkSteel);
    ring.position.set(0, 1.35, 0.26);
    vault.add(ring);
    for (let i = 0; i < 6; i++) {
      const slat = new THREE.Mesh(G(new THREE.BoxGeometry(0.06, 2.2, 0.02)), darkSteel);
      slat.position.set(1.22, 1.375, -0.6 + i * 0.12);
      slat.rotation.y = Math.PI / 2;
      vault.add(slat);
    }
    const strip = new THREE.Mesh(G(new THREE.BoxGeometry(1.7, 0.06, 0.02)), status);
    strip.position.set(0, 2.6, 0.26);
    vault.add(strip);
    // door on a hinge at its left edge
    const hinge = new THREE.Group();
    hinge.position.set(-0.95, 1.35, 0.3);
    vault.add(hinge);
    const door = new THREE.Group();
    door.position.x = 0.95;
    hinge.add(door);
    const disc = new THREE.Mesh(G(new THREE.CylinderGeometry(0.93, 0.93, 0.16, 64)), doorSteel);
    disc.rotation.x = Math.PI / 2;
    disc.castShadow = true;
    door.add(disc);
    const boltG = G(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 12));
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const b = new THREE.Mesh(boltG, darkSteel);
      b.rotation.x = Math.PI / 2;
      b.position.set(Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0.1);
      door.add(b);
    }
    const hub = new THREE.Mesh(G(new THREE.CylinderGeometry(0.2, 0.22, 0.14, 40)), darkSteel);
    hub.rotation.x = Math.PI / 2;
    hub.position.z = 0.14;
    door.add(hub);
    const wheel = new THREE.Group();
    wheel.position.z = 0.24;
    door.add(wheel);
    const spokeG = G(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 12));
    const knobG = G(new THREE.SphereGeometry(0.05, 16, 12));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const sp = new THREE.Mesh(spokeG, doorSteel);
      sp.rotation.z = a;
      sp.position.set(-Math.sin(a) * 0.25, Math.cos(a) * 0.25, 0);
      wheel.add(sp);
      const kn = new THREE.Mesh(knobG, darkSteel);
      kn.position.set(-Math.sin(a) * 0.5, Math.cos(a) * 0.5, 0);
      wheel.add(kn);
    }

    /* workstations */
    const desk = (at: THREE.Vector3, kind: 'design' | 'view') => {
      const g = new THREE.Group();
      g.position.copy(at);
      g.rotation.y = -0.5;
      const top = new THREE.Mesh(G(new THREE.BoxGeometry(1.7, 0.06, 0.8)), deskTop);
      top.position.y = 0.78;
      top.castShadow = top.receiveShadow = true;
      g.add(top);
      for (const x of [-0.78, 0.78]) {
        const leg = new THREE.Mesh(G(new THREE.BoxGeometry(0.05, 0.76, 0.7)), deskLeg);
        leg.position.set(x, 0.38, 0);
        g.add(leg);
      }
      const stand = new THREE.Mesh(G(new THREE.BoxGeometry(0.06, 0.32, 0.06)), deskLeg);
      stand.position.set(0, 0.97, -0.18);
      g.add(stand);
      const mon = new THREE.Mesh(G(new THREE.BoxGeometry(1.0, 0.62, 0.04)), bezel);
      mon.position.set(0, 1.42, -0.2);
      mon.castShadow = true;
      g.add(mon);
      const tex = screenTexture(kind);
      texs.push(tex);
      const scr = new THREE.Mesh(G(new THREE.PlaneGeometry(0.94, 0.56)), M(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })));
      scr.position.set(0, 1.42, -0.177);
      g.add(scr);
      const kb = new THREE.Mesh(G(new THREE.BoxGeometry(0.55, 0.02, 0.18)), bezel);
      kb.position.set(0, 0.82, 0.14);
      g.add(kb);
      return g;
    };
    const deskA = desk(DESK_A, 'design');
    const deskB = desk(DESK_B, 'view');

    /* documents */
    const sheetG = G(new THREE.BoxGeometry(0.46, 0.61, 0.012));
    const edge = M(new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.8 }));
    const sheet = (name: string, controlled: boolean) => {
      const tex = docTexture(name, controlled);
      texs.push(tex);
      const face = M(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, emissive: new THREE.Color('#ffffff'), emissiveMap: tex, emissiveIntensity: 0.18 }));
      const m = new THREE.Mesh(sheetG, [edge, edge, edge, edge, face, face]);
      m.castShadow = true;
      return m;
    };
    const files = FILE_NAMES.map((n, i) => {
      const m = sheet(n, false);
      const home = new THREE.Vector3(-2.9 + rand(i) * 6.2, 0.55 + rand(i + 20) * 2.1, -1.5 + rand(i + 40) * 3.6);
      return { m, home, rot: new THREE.Euler((rand(i + 60) - 0.5) * 0.8, (rand(i + 80) - 0.5) * 1.6, (rand(i + 99) - 0.5) * 0.7) };
    });
    const working = sheet('PMP-SH-001.sldprt', true);

    /* packets */
    const pG = G(new THREE.SphereGeometry(0.07, 16, 12));
    const reqPacket = new THREE.Mesh(pG, deniedMat);
    const packets = DEPTS.map(() => new THREE.Mesh(pG, packetMat));

    /* department pads */
    const padMats = DEPTS.map(() => M(new THREE.MeshStandardMaterial({ color: '#0e7490', emissive: new THREE.Color('#22d3ee'), emissiveIntensity: 0.15 })));
    const pads = DEPTS.map((d, i) => {
      const g = new THREE.Group();
      g.position.set(d.x, 0, DEPT_Z);
      const base = new THREE.Mesh(G(new THREE.CylinderGeometry(0.62, 0.66, 0.08, 6)), plinth);
      base.position.y = 0.04;
      base.receiveShadow = true;
      g.add(base);
      const glow = new THREE.Mesh(G(new THREE.TorusGeometry(0.56, 0.02, 8, 6)), padMats[i]);
      glow.rotation.x = Math.PI / 2;
      glow.rotation.z = Math.PI / 6;
      glow.position.y = 0.09;
      g.add(glow);
      return g;
    });

    /* stage: floor, plinth under the pump */
    const ground = new THREE.Mesh(G(new THREE.PlaneGeometry(60, 60)), floor);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    const grid = new THREE.GridHelper(40, 80, '#1e3a5f', '#12263f');
    grid.position.y = 0.002;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.55;
    mats.push(grid.material as THREE.Material);
    geos.push(grid.geometry);
    const plinthM = new THREE.Mesh(G(new THREE.CylinderGeometry(1.45, 1.55, ROOT_Y, 64)), plinth);
    plinthM.position.set(-0.05, ROOT_Y / 2, 0);
    plinthM.receiveShadow = plinthM.castShadow = true;
    const plinthRim = new THREE.Mesh(G(new THREE.TorusGeometry(1.46, 0.015, 8, 96)), rimGlow);
    plinthRim.rotation.x = Math.PI / 2;
    plinthRim.position.set(-0.05, ROOT_Y + 0.005, 0);

    return {
      pump, shaftMat, later, bore, boreMat, bearingX, vault, hinge, wheel, strip, status, deskA, deskB, files, working, reqPacket, packets, pads, padMats, ground, grid, plinthM, plinthRim,
      dispose: () => {
        pump.dispose();
        geos.forEach((g) => g.dispose());
        mats.forEach((m) => m.dispose());
        texs.forEach((x) => x.dispose());
      },
    };
  }, []);
  useEffect(() => () => kit.dispose(), [kit]);

  const [ui, setUi] = useState<Ui>(() => uiAt(0));
  const last = useRef<Ui>(ui);
  const tmp = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3() }), []);

  useFilmTime((t) => {
    const k = kit;
    const u = uiAt(t);
    if (!sameUi(u, last.current)) {
      last.current = u;
      setUi(u);
    }

    /* vault door: open to receive files, for check-out, for check-in and for the release */
    const open = Math.max(seg(t, 4.3, 5.1) * (1 - seg(t, 8.2, 9.0)), seg(t, 9.3, 9.8) * (1 - seg(t, 10.5, 11.0)), seg(t, 12.3, 12.8) * (1 - seg(t, 13.4, 13.9)), seg(t, 35.0, 35.5) * (1 - seg(t, 38.6, 39.3)));
    k.hinge.rotation.y = -open * 1.85;
    k.wheel.rotation.z = open * Math.PI * 0.9;
    const locked = u.lock || (t >= 14 && t < 18.4);
    k.status.color.set(locked ? '#f59e0b' : '#16a34a');
    k.status.emissive.set(locked ? '#f59e0b' : '#22c55e');

    /* scattered files fly into the vault */
    k.files.forEach((f, i) => {
      const go = seg(t, 4.8 + i * 0.22, 6.4 + i * 0.22);
      const bob = Math.sin(t * 0.9 + i * 1.7) * 0.08;
      tmp.a.copy(f.home).setY(f.home.y + bob);
      tmp.b.copy(DOOR);
      // arc up and over towards the door
      tmp.c.lerpVectors(tmp.a, tmp.b, go);
      tmp.c.y += Math.sin(go * Math.PI) * 0.9;
      f.m.position.copy(tmp.c);
      f.m.rotation.set(f.rot.x * (1 - go), f.rot.y * (1 - go) + Math.sin(t * 0.4 + i) * 0.15 * (1 - go), f.rot.z * (1 - go));
      const s = 1 - go * 0.75;
      f.m.scale.setScalar(s);
      f.m.visible = go < 0.995 && t < 9;
    });

    /* check-out: the working copy travels to the design desk and back with the check-in */
    const out = seg(t, 9.8, 11.0) * (1 - seg(t, 12.4, 13.4));
    tmp.a.copy(DOOR);
    tmp.b.set(DESK_A.x - 0.35, 1.55, DESK_A.z + 0.55);
    tmp.c.lerpVectors(tmp.a, tmp.b, out);
    tmp.c.y += Math.sin(out * Math.PI) * 1.2;
    k.working.position.copy(tmp.c);
    k.working.rotation.set(0, -0.4 * out, 0);
    k.working.scale.setScalar(0.35 + out * 0.45);
    k.working.visible = t > 9.75 && t < 13.5;

    /* manufacturing asks to edit: denied half-way */
    const r = clamp01((t - 11.0) / 0.9);
    const back = clamp01((t - 11.9) / 0.6);
    const reach = r < 1 ? smooth(r) * 0.55 : 0.55 * (1 - smooth(back));
    tmp.a.set(DESK_B.x - 0.2, 1.3, DESK_B.z + 0.3);
    tmp.c.lerpVectors(tmp.a, DOOR, reach);
    tmp.c.y += Math.sin(reach * Math.PI) * 0.8;
    k.reqPacket.position.copy(tmp.c);
    k.reqPacket.visible = t > 11 && t < 12.5;

    /* shaft lifecycle glow */
    const pulse = 0.5 + 0.5 * Math.sin(t * 4);
    const em = k.shaftMat.emissive;
    if (t < 9) em.set('#000000');
    else if (t < 14) em.set('#1d4ed8').multiplyScalar(0.35);
    else if (t < 18.4) em.set('#f59e0b').multiplyScalar(0.25 + 0.2 * pulse);
    else if (t < 22.2) em.set('#16a34a').multiplyScalar(0.35 + 0.25 * pulse * (1 - seg(t, 20.5, 22.2)));
    else if (t < 30.8) em.set('#e11d48').multiplyScalar(0.3 + 0.25 * pulse);
    else if (t < 33.4) em.set('#1d4ed8').multiplyScalar(0.4);
    else em.set('#16a34a').multiplyScalar(0.45 * (1 - seg(t, 35.5, 37)));

    /* Rev B: Ø30 → Ø32 */
    const grow = 1 + (32 / 30 - 1) * seg(t, 31.0, 32.6);
    k.pump.shaft.scale.set(1, grow, grow);

    /* where-used: bearings and impeller appear, slide off; back on after the ECO */
    const show = seg(t, 25.8, 26.6);
    const apart = seg(t, 26.6, 27.8) * (1 - seg(t, 32.8, 34.0));
    k.pump.impeller.scale.setScalar(Math.max(0.001, show));
    k.pump.impeller.position.x = VOL.X + apart * 0.62;
    // the rotor turns about its axis, so "up" in the rotor frame is counter-rotated to keep the bearings lifted straight up
    const spin = t * 0.35 + seg(t, 37.5, 40) * 6;
    k.pump.bearings.forEach((b, i) => {
      b.scale.setScalar(Math.max(0.001, show));
      b.position.x = k.bearingX[i];
      b.position.y = apart * 0.38 * Math.cos(spin);
      b.position.z = -apart * 0.38 * Math.sin(spin);
    });
    k.bore.visible = t > 27.2 && t < 35;
    k.boreMat.color.set(t < 32.6 ? '#f43f5e' : '#22c55e');
    k.boreMat.emissive.set(t < 32.6 ? '#f43f5e' : '#22c55e');
    k.boreMat.emissiveIntensity = 1.4 + pulse;
    k.boreMat.opacity = 1 - seg(t, 34.2, 35);
    // the rotor turns slowly, faster once the pump is complete
    k.pump.rotor.rotation.x = spin;

    /* release: frame, casing, cover and base settle around the rotor */
    k.later.forEach((l, i) => {
      const s = seg(t, 35.4 + i * 0.35, 36.6 + i * 0.35);
      l.o.visible = s > 0.001;
      l.o.position.y = l.y + (1 - s) * 1.6;
    });

    /* packets to the departments */
    k.packets.forEach((p, i) => {
      const q = clamp01((t - 35.6 - i * 0.4) / 1.0);
      tmp.b.set(DEPTS[i].x, 0.35, DEPT_Z);
      tmp.c.lerpVectors(DOOR, tmp.b, smooth(q));
      tmp.c.y += Math.sin(q * Math.PI) * 1.8;
      p.position.copy(tmp.c);
      p.visible = q > 0 && q < 1;
      k.padMats[i].emissiveIntensity = q >= 1 ? 1.4 + 0.4 * pulse : 0.15;
    });
  });

  const stateLabel: Record<Ui['state'], string> = { none: '', wip: 'Work in Progress', review: 'In Review', released: 'Released', releasedB: 'Released' };
  const states: Ui['state'][] = ['wip', 'review', 'released'];
  const activeState = ui.state === 'releasedB' ? 'released' : ui.state;

  return (
    <>
      <fog attach="fog" args={['#081a30', 11, 34]} />
      <ambientLight intensity={0.22} />
      <hemisphereLight args={['#9cc3ff', '#0a1424', 0.45]} />
      <directionalLight
        position={[5, 9, 6]}
        intensity={2.4}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0004}
      />
      <spotLight position={[-2, 6, -6]} angle={0.6} penumbra={0.8} intensity={40} color="#5ea8ff" />
      <pointLight position={[-4.4, 2.2, 1.8]} intensity={6} distance={6} color="#38bdf8" />
      <spotLight position={[0, 6, 1.2]} angle={0.35} penumbra={0.9} intensity={30} color="#ffffff" />

      <primitive object={kit.ground} />
      <primitive object={kit.grid} />
      <primitive object={kit.plinthM} />
      <primitive object={kit.plinthRim} />
      <primitive object={kit.pump.root} />
      <primitive object={kit.vault} />
      <primitive object={kit.deskA} />
      <primitive object={kit.deskB} />
      {kit.files.map((f, i) => (
        <primitive key={i} object={f.m} />
      ))}
      <primitive object={kit.working} />
      <primitive object={kit.reqPacket} />
      {kit.packets.map((p, i) => (
        <primitive key={i} object={p} />
      ))}
      {kit.pads.map((p, i) => (
        <primitive key={i} object={p} />
      ))}

      {/* vault label and lock */}
      <Html position={[VAULT[0], 3.15, 0.3]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
        <div className={`${chip} whitespace-nowrap text-center`}>
          <div className="font-mono text-[10px] font-extrabold uppercase tracking-[0.16em] text-cyan-300">PDM vault</div>
          <div className="text-[11.5px] font-bold">{ui.lock ? '🔒 PMP-SH-001 checked out' : ui.state === 'review' ? '⏳ PMP-SH-001 in review' : 'Files + database'}</div>
        </div>
      </Html>

      {/* uncontrolled files */}
      {ui.files && (
        <Html position={[0.2, 3.1, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded-lg border border-rose-400/40 bg-rose-950/80 px-2.5 py-1 text-[11.5px] font-bold text-rose-100">Which one is the latest? 12 copies, no control</div>
        </Html>
      )}

      {/* desks */}
      <Html position={[DESK_A.x, 2.15, DESK_A.z]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
        <div className={`${chip} hidden whitespace-nowrap text-[11px] font-bold sm:block`}>Design engineer · edit</div>
      </Html>
      <Html position={[DESK_B.x, 2.15, DESK_B.z]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
        <div className={`${chip} hidden whitespace-nowrap text-[11px] font-bold sm:block`}>Manufacturing · view only</div>
      </Html>
      {ui.denied && (
        <Html position={[0.9, 2.3, -1.0]} center zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}>
          <div className="whitespace-nowrap rounded-lg border border-rose-400/50 bg-rose-950/90 px-2.5 py-1.5 text-[12px] font-extrabold text-rose-100">✕ Edit request denied · file locked, view-only role</div>
        </Html>
      )}

      {/* lifecycle state + revision over the shaft */}
      {ui.state !== 'none' && (
        <Html position={[-0.3, AXIS + 0.95, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div className={`${chip} whitespace-nowrap`}>
            <div className="mb-1 flex items-center justify-between gap-3 font-mono text-[10.5px] font-extrabold">
              <span className="text-cyan-300">PMP-SH-001 · Pump shaft</span>
              <span className={ui.rev === 'B' ? 'rounded bg-emerald-500/25 px-1.5 text-emerald-200' : 'rounded bg-blue-500/25 px-1.5 text-blue-200'}>Rev {ui.rev}</span>
            </div>
            <div className="flex items-center gap-1">
              {states.map((s, i) => (
                <span key={s} className="flex items-center gap-1">
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-extrabold ${
                      s === activeState ? (s === 'released' ? 'bg-emerald-500 text-white' : s === 'review' ? 'bg-amber-500 text-white' : 'bg-blue-600 text-white') : 'bg-white/10 text-slate-400'
                    }`}
                  >
                    {stateLabel[s]}
                  </span>
                  {i < states.length - 1 && <span className="text-slate-500">›</span>}
                </span>
              ))}
            </div>
            {ui.state === 'review' && (
              <div className="mt-1.5 space-y-0.5 text-[10.5px] font-bold">
                {['Design manager', 'Quality', 'Release manager'].map((n, i) => (
                  <div key={n} className={i < ui.approvals ? 'text-emerald-300' : 'text-slate-400'}>
                    {i < ui.approvals ? '✓' : '○'} {n}
                  </div>
                ))}
              </div>
            )}
            {ui.state === 'releasedB' && <div className="mt-1 text-[10.5px] font-bold text-slate-300">Rev A → history (superseded)</div>}
          </div>
        </Html>
      )}

      {/* metadata card at release */}
      {ui.meta && (
        <Html position={[-1.95, AXIS + 0.45, 0.2]} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div className={`${chip} w-44 text-[10.5px]`}>
            <div className="mb-1 font-mono text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">Metadata</div>
            {[
              ['Part no.', 'PMP-SH-001'],
              ['Description', 'Pump shaft'],
              ['Material', 'SS 304'],
              ['Diameter', 'Ø30 mm'],
              ['Revision', 'A'],
              ['Status', 'Released'],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-2">
                <span className="text-slate-400">{k}</span>
                <b>{v}</b>
              </div>
            ))}
          </div>
        </Html>
      )}

      {/* ECR */}
      {ui.ecr && (
        <Html position={[-1.85, AXIS + 0.35, 0.2]} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div className="w-44 rounded-lg border border-rose-400/50 bg-rose-950/90 px-2.5 py-1.5 text-[10.5px] text-rose-50 shadow-lg">
            <div className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-rose-300">ECR-0457 · raised</div>
            <div className="mt-0.5 font-bold">Increase shaft Ø30 → Ø32 mm</div>
            <div className="text-rose-200/80">Reason: customer needs more power</div>
          </div>
        </Html>
      )}

      {/* where-used */}
      {ui.whereUsed && (
        <Html position={[0.55, AXIS - 0.3, 0.5]} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div className={`${chip} w-48 text-[10.5px]`}>
            <div className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-cyan-300">Where-used · PMP-SH-001</div>
            <div className="mt-0.5 font-bold">Rotor sub-assembly</div>
            <div className="pl-2 text-slate-300">↳ Pump P-100 · P-125 · P-125S</div>
            <div className="mt-1 font-bold text-rose-300">Impeller bore Ø30: must change too</div>
            <div className="text-slate-400">Bearings: check bore</div>
          </div>
        </Html>
      )}

      {/* ECO */}
      {ui.eco && (
        <Html position={[-1.95, AXIS + 0.35, 0.2]} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div className="w-44 rounded-lg border border-emerald-400/50 bg-emerald-950/90 px-2.5 py-1.5 text-[10.5px] text-emerald-50 shadow-lg">
            <div className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">ECO-0212 · approved</div>
            <div className="mt-0.5 font-bold">Shaft Rev B · Ø32 mm</div>
            <div className="text-emerald-200/80">Impeller bore updated with it</div>
          </div>
        </Html>
      )}

      {/* departments */}
      {DEPTS.map((d, i) => (
        <Html key={d.name} position={[d.x, 0.75, DEPT_Z]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div className={`${chip} whitespace-nowrap text-center transition-opacity duration-500 ${ui.depts > i ? 'opacity-100' : 'opacity-0'}`}>
            <div className="text-[11.5px] font-extrabold">✓ {d.name}</div>
            <div className="hidden text-[10px] text-slate-300 sm:block">{d.gets}</div>
          </div>
        </Html>
      ))}

      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.4} position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[8, 3, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={1.3} position={[5, 1.8, 3]} rotation-y={-Math.PI / 2.4} scale={[4, 1.5, 1]} color="#ffe9cf" />
        <Lightformer form="rect" intensity={1.0} position={[-5, 1.5, -1]} rotation-y={Math.PI / 2} scale={[4, 1.5, 1]} color="#9cc9ff" />
      </Environment>
      <EffectComposer multisampling={4}>
        <Bloom intensity={0.6} luminanceThreshold={0.85} luminanceSmoothing={0.2} mipmapBlur radius={0.6} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <Vignette offset={0.3} darkness={0.55} />
      </EffectComposer>
    </>
  );
}

export default function PdmFilm({ startRow }: { startRow?: number }) {
  return (
    <AnimationPlayer
      title="PDM film · pump shaft PMP-SH-001 from scattered files to Rev B"
      duration={DURATION}
      steps={STEPS}
      camera={CAMERA}
      startRow={startRow}
      dark
      backdrop="bg-gradient-to-b from-[#030a16] via-[#061427] to-[#0a1d36]"
      fov={36}
      minDistance={2}
      labels={{ module: 'PDM', subject: 'the shaft' }}
    >
      <Scene />
    </AnimationPlayer>
  );
}
