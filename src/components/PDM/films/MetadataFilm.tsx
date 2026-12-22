import * as THREE from 'three';
import { buildPump } from '../../PLM/visuals/pumpModel';
import { Chip, Kicker, MiniFilm, Stage, link, seg, sheet, shaft, useFilmTime, useKit, useTimed, win, type CamKey, type Step } from './kit';

/* 2.5 Metadata and part numbering: properties attach to the shaft, three numbering methods are compared,
   and file references link the pump assembly, the shaft part and its drawing; a rename outside PDM
   breaks the link, a rename inside PDM keeps it. */

const D = 20;
const PART = new THREE.Vector3(0, 1.3, 0);
const ASM = new THREE.Vector3(-2.7, 0, -0.4);
const DWG = new THREE.Vector3(2.6, 1.4, -0.2);

const STEPS: Step[] = [
  { t: 0, title: 'Properties describe the part', text: 'Every item gets a unique part number and descriptive properties stored with the file.', doing: 'Part number, description, material, revision and status attach to the shaft.', why: 'Metadata lets anyone find and identify the part without opening the file.', terms: ['Metadata', 'Part number', 'Properties'] },
  { t: 5, title: 'Three ways to number parts', text: 'Significant numbers carry meaning, non-significant numbers are simple running numbers, semi-significant numbers mix both.', doing: 'Three part-number cards light up one after another.', why: 'Significant numbers are easy to read but hard to maintain as product families grow.', terms: ['Significant', 'Non-significant', 'Semi-significant'] },
  { t: 10, title: 'Files refer to each other', text: 'The assembly refers to its part files and the drawing refers to the model it shows. PDM records these links.', doing: 'Glowing links join the pump assembly, the shaft and the drawing.', why: 'Change one file and PDM knows which other files depend on it.', terms: ['File reference', 'Relationship', 'Assembly'] },
  { t: 14.5, title: 'Rename outside vs inside PDM', text: 'Renamed in Windows Explorer, the assembly can no longer find the part. Renamed inside PDM, the references are updated.', doing: 'The link breaks and turns red, then reconnects green after a PDM rename.', why: 'Always manage files through PDM so relationships stay intact.', terms: ['Rename', 'Broken reference'] },
];
const CAMERA: CamKey[] = [
  { t: 0, pos: [1.2, 1.9, 4.3], target: [0, 1.3, 0] },
  { t: 4.6, pos: [-0.8, 1.9, 4.2], target: [0, 1.4, 0] },
  { t: 9.4, pos: [0.4, 2.0, 4.6], target: [0, 1.5, 0] },
  { t: 11, pos: [0.2, 2.8, 7.8], target: [-0.1, 1.1, -0.2] },
  { t: 20, pos: [1.2, 1.9, 4.3], target: [0, 1.3, 0] },
];

function Scene() {
  const k = useKit((k) => {
    const part = shaft(k);
    part.group.position.copy(PART);
    const pump = buildPump();
    pump.drops.visible = false;
    pump.root.position.copy(ASM);
    pump.root.scale.setScalar(0.85);
    pump.root.rotation.y = 0.5;
    k.extra.push(pump.dispose);
    const dwg = sheet(k, 'PMP-SH-001 DRAWING', 'PMP-SH-001.slddrw');
    dwg.m.position.copy(DWG);
    dwg.m.scale.setScalar(1.4);
    dwg.m.rotation.y = -0.4;
    const a = link(k, new THREE.Vector3(ASM.x + 0.4, 1.05, ASM.z + 0.2), new THREE.Vector3(-1.25, PART.y, 0), '#22d3ee', 0.8);
    const b = link(k, new THREE.Vector3(DWG.x - 0.35, DWG.y, DWG.z), new THREE.Vector3(1.25, PART.y, 0), '#22d3ee', 0.6);
    return { part, pump, dwg, a, b };
  });

  const ui = useTimed((t) => ({
    props: Math.max(0, Math.min(5, Math.floor((t - 0.6) / 0.8) + 1)),
    num: t < 5.4 ? 0 : t < 6.8 ? 1 : t < 8.2 ? 2 : 3,
    refs: t >= 10.6,
    broken: t >= 15 && t < 17.6,
    fixed: t >= 17.6,
    name: t < 15 ? 'PMP-SH-001.sldprt' : t < 17.6 ? 'shaft_new.sldprt' : 'PMP-SH-001A.sldprt',
  }));

  useFilmTime((t) => {
    k.part.group.rotation.x = t * 0.35;
    k.a.grow(seg(t, 10.4, 11.6));
    k.b.grow(seg(t, 11.0, 12.2));
    const broken = win(t, 15.0, 15.3, 17.4, 17.8);
    k.a.mat.color.set(broken > 0.5 ? '#f43f5e' : t > 17.6 ? '#22c55e' : '#22d3ee');
    k.a.mat.emissive.copy(k.a.mat.color);
    k.a.mat.opacity = broken > 0.5 ? 0.35 + 0.3 * Math.abs(Math.sin(t * 9)) : 1;
    k.b.mat.color.set(t > 17.6 ? '#22c55e' : '#22d3ee');
    k.b.mat.emissive.copy(k.b.mat.color);
  });

  const PROPS = [
    ['Part number', 'PMP-SH-001'],
    ['Description', 'Pump shaft'],
    ['Material', 'Stainless Steel 304'],
    ['Revision', 'B'],
    ['Status', 'Released'],
  ];
  const NUMS = [
    ['Significant', 'PMP-SH-001', 'pump · shaft · 001'],
    ['Non-significant', '100457', 'meaning stored in metadata'],
    ['Semi-significant', 'SH-100457', 'class code + running number'],
  ];

  return (
    <Stage>
      <primitive object={k.part.group} />
      <primitive object={k.pump.root} />
      <primitive object={k.dwg.m} />
      <primitive object={k.a.m} />
      <primitive object={k.b.m} />
      <Chip at={[1.5, 2.05, 0.2]} center={false} show={ui.props > 0 && ui.num === 0} wide>
        <Kicker>Metadata</Kicker>
        {PROPS.map(([a, b], i) => (
          <div key={a} className={`flex justify-between gap-2 transition-opacity duration-300 ${i < ui.props ? 'opacity-100' : 'opacity-0'}`}>
            <span className="text-slate-400">{a}</span>
            <b>{b}</b>
          </div>
        ))}
      </Chip>
      {NUMS.map(([a, b, c], i) => (
        <Chip key={a} at={[-1.6 + i * 1.6, 2.25, 0.3]} show={ui.num > i && !ui.refs} tone={ui.num === i + 1 ? 'blue' : 'dark'}>
          <Kicker c="text-sky-300">{a}</Kicker>
          <div className="font-mono text-[13px] font-extrabold">{b}</div>
          <div className="text-slate-300">{c}</div>
        </Chip>
      ))}
      <Chip at={[ASM.x, 2.0, ASM.z]} show={ui.refs}>
        <Kicker>Assembly</Kicker>
        <div className="font-bold">PMP-100.sldasm</div>
      </Chip>
      <Chip at={[0, 1.85, 0]} show={ui.refs} tone={ui.broken ? 'red' : ui.fixed ? 'green' : 'dark'}>
        <Kicker c={ui.broken ? 'text-rose-300' : 'text-cyan-300'}>Part</Kicker>
        <div className="font-mono font-bold">{ui.name}</div>
      </Chip>
      <Chip at={[DWG.x, 2.15, DWG.z]} show={ui.refs}>
        <Kicker>Drawing</Kicker>
        <div className="font-bold">refers to the part</div>
      </Chip>
      <Chip at={[-1.2, 2.75, 0]} show={ui.broken} tone="red">
        <div className="font-bold">Renamed in Windows Explorer</div>
        <div className="text-rose-200/80">Assembly can’t find the part</div>
      </Chip>
      <Chip at={[-1.2, 2.75, 0]} show={ui.fixed} tone="green">
        <div className="font-bold">Renamed inside PDM</div>
        <div className="text-emerald-200/80">References updated automatically</div>
      </Chip>
    </Stage>
  );
}

export default function MetadataFilm() {
  return (
    <MiniFilm title="Metadata, part numbers and file references" duration={D} steps={STEPS} camera={CAMERA} subject="the part">
      <Scene />
    </MiniFilm>
  );
}
