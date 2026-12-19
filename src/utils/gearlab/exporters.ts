/**
 * Export the generated geometry (exactly what is rendered) to STL (binary, mm, Z-up)
 * and GLB (glTF 2.0 binary, metres, Y-up per the glTF spec).
 */
import * as THREE from 'three';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { OBJExporter } from 'three/examples/jsm/exporters/OBJExporter.js';

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Clone of the model group with world transforms relative to the model root baked in. */
function bakedClone(model: THREE.Object3D): THREE.Group {
  const root = new THREE.Group();
  model.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(model.matrixWorld).invert();
  model.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry || o.userData.noExport) return;
    const g = mesh.geometry.clone();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, mesh.matrixWorld));
    g.normalizeNormals();
    const src = mesh.material as THREE.MeshStandardMaterial;
    const mat = new THREE.MeshStandardMaterial({ color: src.color?.clone() ?? new THREE.Color('#b8c2cf'), metalness: src.metalness ?? 0.8, roughness: src.roughness ?? 0.35 });
    const m = new THREE.Mesh(g, mat);
    m.name = mesh.name || 'part';
    root.add(m);
  });
  return root;
}

export function stlBytes(model: THREE.Object3D): ArrayBuffer {
  const root = bakedClone(model);
  const data = new STLExporter().parse(root, { binary: true }) as unknown as DataView;
  dispose(root);
  return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
}

export async function glbBytes(model: THREE.Object3D): Promise<ArrayBuffer> {
  const inner = bakedClone(model);
  // mm, Z-up  ->  metres, Y-up
  const root = new THREE.Group();
  root.name = 'gear-lab-model';
  inner.rotation.x = -Math.PI / 2;
  inner.scale.setScalar(0.001);
  root.add(inner);
  const out = await new GLTFExporter().parseAsync(root, { binary: true });
  dispose(inner);
  return out as ArrayBuffer;
}

export function exportSTL(model: THREE.Object3D, name: string) {
  download(new Blob([stlBytes(model)], { type: 'model/stl' }), `${name}.stl`);
}

export async function exportGLB(model: THREE.Object3D, name: string) {
  download(new Blob([await glbBytes(model)], { type: 'model/gltf-binary' }), `${name}.glb`);
}

/** Wavefront OBJ (text, millimetres, Z-up like the STL): one object per part. */
export function objText(model: THREE.Object3D): string {
  const root = bakedClone(model);
  const text = new OBJExporter().parse(root);
  dispose(root);
  return `# Lasak Edu Gear Lab, units: mm, Z up\n${text}`;
}

export function exportOBJ(model: THREE.Object3D, name: string) {
  download(new Blob([objText(model)], { type: 'model/obj' }), `${name}.obj`);
}

export function exportJSON(data: unknown, name: string) {
  download(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `${name}.json`);
}

function dispose(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
  });
}
