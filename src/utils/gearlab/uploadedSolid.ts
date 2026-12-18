import * as THREE from 'three';

export interface UploadedSolid {
  name: string;
  stepText: string;
  meshes: { vertices: number[]; normals: number[]; triangles: number[] }[];
  bbox: [number, number, number];
  warnings: string[];
  /** the uploaded drawing (PNG data URL), shown beside the model for comparison */
  drawingUrl?: string;
}

let current: UploadedSolid | null = null;
export const getUploadedSolid = () => current;
export const setUploadedSolid = (s: UploadedSolid | null) => {
  current = s;
};

export function solidGeometries(s: UploadedSolid): THREE.BufferGeometry[] {
  return s.meshes.map((m) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(m.vertices, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(m.normals, 3));
    g.setIndex(m.triangles);
    return g;
  });
}
