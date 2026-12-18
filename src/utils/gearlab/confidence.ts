/**
 * Confidence of a model rebuilt from a drawing, from the evidence actually used.
 * Every size carries where it came from, so a model built mostly from measured pixels is never shown as HIGH.
 */
import type { Validation } from './solidFromViews';

/** read = printed on the drawing (OCR); measured = from the picture; inferred = assumed (e.g. hole through all); user = typed in */
export type Source = 'read' | 'measured' | 'inferred' | 'user' | 'unknown';

export interface SizeItem {
  label: string;
  value: number | null;
  unit: 'mm' | '°' | '';
  source: Source;
  view?: string;
  /** a size the solid depends on (overall sizes, diameters, depths) */
  key?: boolean;
}

export interface Grade {
  level: 'HIGH' | 'MEDIUM' | 'LOW';
  reasons: string[];
}

export const SOURCE_LABEL: Record<Source, string> = {
  read: 'read from drawing',
  measured: 'measured from picture',
  inferred: 'assumed',
  user: 'entered by you',
  unknown: 'unknown',
};

export function gradeModel(o: {
  views: number;
  /** one section view of a round part (complete by itself) */
  roundSingle: boolean;
  isoMatch: number | null;
  items: SizeItem[];
  validation?: Validation;
  warnings: string[];
}): Grade {
  const low: string[] = [], med: string[] = [];
  const v = o.validation;
  if (!v) low.push('The solid could not be checked.');
  else {
    if (!v.valid) low.push('The geometry checker found invalid faces or edges.');
    if (v.step && !v.step.ok) low.push(v.step.error ? `The STEP file could not be read back (${v.step.error}).` : 'The STEP file read back differs from the model.');
    if (v.solids > 1) med.push(`${v.solids} separate bodies.`);
  }
  if (o.views < 2 && !o.roundSingle) low.push('Only one view: depth and hidden features are not known from the drawing.');
  if (o.isoMatch !== null) {
    if (o.isoMatch < 0.5) low.push(`The model matches the isometric view only ${(o.isoMatch * 100).toFixed(0)}%.`);
    else if (o.isoMatch < 0.65) med.push(`Isometric match ${(o.isoMatch * 100).toFixed(0)}%.`);
  }
  const keys = o.items.filter((i) => i.key);
  const firm = keys.filter((i) => i.source === 'read' || i.source === 'user').length;
  const unknown = keys.filter((i) => i.source === 'unknown');
  if (unknown.length) low.push(`Unknown: ${unknown.map((i) => i.label).join(', ')}.`);
  const meas = keys.filter((i) => i.source === 'measured');
  const inf = keys.filter((i) => i.source === 'inferred');
  if (keys.length && firm / keys.length < 0.34) low.push(`Only ${firm} of ${keys.length} key sizes come from the drawing or from you; the rest are measured from the picture.`);
  else if (meas.length) med.push(`Measured from the picture (drawings are often not to scale): ${meas.map((i) => i.label).join(', ')}.`);
  if (inf.length) med.push(`Assumed: ${inf.map((i) => i.label).join(', ')}.`);
  if (o.warnings.length) med.push(...o.warnings);
  if (low.length) return { level: 'LOW', reasons: [...low, ...med] };
  if (med.length) return { level: 'MEDIUM', reasons: med };
  return { level: 'HIGH', reasons: ['All key sizes come from the drawing or from you, the views agree, and the solid and its STEP file check out.'] };
}
