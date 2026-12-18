/**
 * Reads an uploaded 3D model (STEP / STL / OBJ / GLB / glTF) or the model shown in the Gear Lab
 * viewer into a projection request. Everything happens in the browser.
 */
import * as THREE from 'three';
import type { ProjectionRequest, ViewId } from './types';

export type Units = 'auto' | 'mm' | 'cm' | 'm' | 'in';
export type UpAxis = 'auto' | 'z' | 'y';
export const MAX_MB = 300;
export const ACCEPT = '.step,.stp,.stl,.obj,.glb,.gltf,.prt,.sldprt,.asm,.sldasm,.1,.2,.3,.4,.5,.6,.7,.8,.9';

const NATIVE = /\.(prt|asm|drw|sldprt|sldasm|ipt|iam|catpart|catproduct|ipt|par|psm|x_t|x_b|3dm|fcstd)(\.\d+)?$/i;

/** Native CAD files (Creo .prt / .prt.1, SOLIDWORKS .sldprt, ...) are proprietary: no browser or open library can read them. */
async function nativeCadCheck(file: File): Promise<string | null> {
  const head = new TextDecoder('latin1').decode(new Uint8Array(await file.slice(0, 96).arrayBuffer()));
  const creo = /^#UGC/.test(head) || /PRO_(PART|ASSEMBLY|DRAWING)/.test(head);
  const byName = NATIVE.test(file.name) || (/\.\d+$/.test(file.name) && creo);
  if (!byName && !creo) return null;
  const kind = creo || /\.(prt|asm|drw)(\.\d+)?$/i.test(file.name) ? 'Creo Parametric' : /sld/i.test(file.name) ? 'SOLIDWORKS' : 'native CAD';
  const how = kind === 'Creo Parametric' ? 'In Creo: open the part, then File > Save a Copy > Type: STEP (*.stp) > OK, and upload that .stp file here.' : kind === 'SOLIDWORKS' ? 'In SOLIDWORKS: File > Save As > STEP AP214 (*.step), then upload that file here.' : 'Export it from your CAD program as STEP (.step / .stp), then upload that file here.';
  return `${file.name} is a ${kind} native file (a proprietary format: it cannot be read outside that program, and a renamed file would not work). ${how}${kind === 'Creo Parametric' ? " Creo's version number (.1, .2, ...) is only a save counter: export the latest one." : ''}`;
}

export interface Loaded {
  req: ProjectionRequest;
  name: string;
  format: string;
  notes: string[];
}

/** Triangle soup (x,y,z per corner) of every mesh under `root`, in root-local coordinates. */
export function objectPositions(root: THREE.Object3D): Float32Array {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const out: number[] = [];
  const v = new THREE.Vector3();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.geometry || o.userData.noExport || (o as THREE.Mesh).visible === false) return;
    const pos = m.geometry.getAttribute('position');
    if (!pos) return;
    const M = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld);
    const idx = m.geometry.getIndex();
    const n = idx ? idx.count : pos.count;
    for (let i = 0; i < n; i++) {
      const k = idx ? idx.getX(i) : i;
      v.fromBufferAttribute(pos, k).applyMatrix4(M);
      out.push(v.x, v.y, v.z);
    }
  });
  return new Float32Array(out);
}

function transform(p: Float32Array, scale: number, yUp: boolean) {
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i] * scale, y = p[i + 1] * scale, z = p[i + 2] * scale;
    if (yUp) { p[i] = x; p[i + 1] = -z; p[i + 2] = y; } else { p[i] = x; p[i + 1] = y; p[i + 2] = z; }
  }
  return p;
}

const UNIT_K: Record<Exclude<Units, 'auto'>, number> = { mm: 1, cm: 10, m: 1000, in: 25.4 };

export async function loadModelFile(file: File, units: Units, up: UpAxis, views: ViewId[]): Promise<Loaded> {
  if (file.size > MAX_MB * 1024 * 1024) throw new Error(`The file is ${(file.size / 1048576).toFixed(0)} MB; the limit is ${MAX_MB} MB.`);
  if (!file.size) throw new Error('The file is empty.');
  const nativeMsg = await nativeCadCheck(file);
  if (nativeMsg) throw new Error(nativeMsg);
  const ext = (file.name.split('.').pop() ?? '').toLowerCase();
  const name = file.name.replace(/\.[^.]+$/, '');
  const notes: string[] = [];
  if (ext === 'step' || ext === 'stp') {
    const text = await file.text();
    if (!/ISO-10303-21/.test(text.slice(0, 2000))) throw new Error('This is not a STEP file (ISO-10303-21 header missing).');
    if (units !== 'auto' || up !== 'auto') notes.push('STEP files carry their own units and orientation; the unit and up-axis settings are not applied.');
    return { req: { kind: 'step', text, views }, name, format: 'STEP', notes };
  }
  let root: THREE.Object3D;
  let defUnits: Exclude<Units, 'auto'> = 'mm';
  let defUp: 'z' | 'y' = 'z';
  if (ext === 'stl') {
    const { STLLoader } = await import('three/examples/jsm/loaders/STLLoader.js');
    const g = new STLLoader().parse(await file.arrayBuffer());
    root = new THREE.Mesh(g);
  } else if (ext === 'obj') {
    const { OBJLoader } = await import('three/examples/jsm/loaders/OBJLoader.js');
    root = new OBJLoader().parse(await file.text());
    defUp = 'y';
  } else if (ext === 'glb' || ext === 'gltf') {
    const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
    const data = ext === 'glb' ? await file.arrayBuffer() : await file.text();
    if (ext === 'gltf' && /"uri"\s*:\s*"(?!data:)/.test(data as string)) throw new Error('This .gltf refers to separate .bin or image files. Export it as a single .glb (or embedded .gltf) and upload that.');
    const gltf = await new GLTFLoader().parseAsync(data, '');
    root = gltf.scene;
    defUnits = 'm';
    defUp = 'y';
  } else throw new Error(`Unsupported file type .${ext}. Use STEP, STL, OBJ, GLB or glTF.`);
  const pos = objectPositions(root);
  if (pos.length < 9) throw new Error('No triangles were found in the file.');
  for (let i = 0; i < pos.length; i++) if (!Number.isFinite(pos[i])) throw new Error('The file contains invalid coordinates.');
  const u = units === 'auto' ? defUnits : units;
  const yUp = (up === 'auto' ? defUp : up) === 'y';
  transform(pos, UNIT_K[u], yUp);
  notes.push(`Read as ${u === 'mm' ? 'millimetres' : u === 'cm' ? 'centimetres' : u === 'm' ? 'metres' : 'inches'}, ${yUp ? 'Y' : 'Z'} axis up${units === 'auto' || up === 'auto' ? ' (default for this format: change it if the sizes or views look wrong)' : ''}.`);
  return { req: { kind: 'mesh', positions: pos, views }, name, format: ext.toUpperCase(), notes };
}

let worker: Worker | null = null;
export function runProjection(req: ProjectionRequest): Promise<import('./types').ProjectionResult> {
  if (!worker) worker = new Worker(new URL('./drawWorker.ts', import.meta.url), { type: 'module' });
  const w = worker;
  return new Promise((resolve, reject) => {
    w.onmessage = (e: MessageEvent<{ ok: boolean; result?: import('./types').ProjectionResult; error?: string }>) => (e.data.ok ? resolve(e.data.result!) : reject(new Error(e.data.error)));
    w.onerror = (e) => { worker = null; w.terminate(); reject(new Error(e.message || 'The projection worker crashed.')); };
    if (req.kind === 'mesh') w.postMessage(req, [req.positions.buffer]);
    else w.postMessage(req);
  });
}

/** The Gear Lab page registers a getter for the model shown in its viewer. */
let viewerModel: (() => THREE.Object3D | null) | null = null;
export const setViewerModelGetter = (f: (() => THREE.Object3D | null) | null) => { viewerModel = f; };
export const getViewerModel = () => viewerModel?.() ?? null;
