import { getUploadedSpec, prismGeometry, specToPrisms } from '../drawingSpec';
import type { ModelDef } from '../types';
import { getUploadedSolid, solidGeometries } from '../uploadedSolid';

/** Model built from an uploaded drawing (spec comes from the AI helper). `rev` forces a rebuild. */
export const upload: ModelDef = {
  id: 'upload',
  name: 'Uploaded drawing',
  category: 'Components',
  description: 'Model built from an uploaded drawing (DXF, PDF or image). Verify dimensions against the drawing.',
  animated: false,
  params: [{ kind: 'number', key: 'rev', label: 'Revision', min: 0, max: 2000000000, step: 1, default: 0, visible: () => false }],
  calc() {
    const sol = getUploadedSolid();
    if (sol) {
      return {
        info: [
          { label: 'Drawing', value: sol.name },
          { label: 'Length X', value: sol.bbox[0], unit: 'mm', digits: 2 },
          { label: 'Depth Y', value: sol.bbox[1], unit: 'mm', digits: 2 },
          { label: 'Height Z', value: sol.bbox[2], unit: 'mm', digits: 2 },
        ],
        issues: [{ level: 'warning' as const, message: 'Reconstructed from traced drawing views. Check the sizes against the drawing.' }, ...sol.warnings.map((m) => ({ level: 'warning' as const, message: m }))],
        assumptions: ['Solid built by intersecting the extruded views (OpenCascade). Round holes are true cylinders; curved outlines are faceted.', 'Scale comes from the front-view width you entered.'],
      };
    }
    const s = getUploadedSpec();
    if (!s) return { info: [], issues: [{ level: 'error', message: 'Upload a drawing (PDF or image) to generate the model.' }], assumptions: [] };
    return {
      info: [
        { label: 'Drawing', value: s.name },
        { label: 'Parts', value: s.parts.length, digits: 0 },
      ],
      issues: [{ level: 'warning', message: 'Dimensions were estimated by AI from the drawing. Check them against the original before use.' }],
      assumptions: s.assumptions.length ? s.assumptions : ['No assumptions were reported by the AI.'],
    };
  },
  build() {
    const sol = getUploadedSolid();
    if (sol) return { parts: solidGeometries(sol).map((geometry, i) => ({ name: `Solid_${i + 1}`, geometry })), dims: [] };
    const s = getUploadedSpec();
    if (!s) throw new Error('No drawing uploaded');
    return { parts: specToPrisms(s).map((p) => ({ name: p.name, geometry: prismGeometry(p) })), dims: [] };
  },
};
