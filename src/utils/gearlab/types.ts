import type * as THREE from 'three';

export type V2 = [number, number];
export type V3 = [number, number, number];

export type ParamValue = number | boolean | string;
export type Params = Record<string, ParamValue>;

interface ParamBase {
  key: string;
  label: string;
  help?: string;
  group?: string;
}

export interface NumberParam extends ParamBase {
  kind: 'number';
  symbol?: string;
  unit?: string;
  min: number;
  max: number;
  step: number;
  default: number;
  /** Only show when this predicate on the current params is true. */
  visible?: (p: Params) => boolean;
}

export interface SelectParam extends ParamBase {
  kind: 'select';
  options: { value: string; label: string }[];
  default: string;
  visible?: (p: Params) => boolean;
}

export interface BoolParam extends ParamBase {
  kind: 'bool';
  default: boolean;
  visible?: (p: Params) => boolean;
}

export type ParamDef = NumberParam | SelectParam | BoolParam;

export interface InfoRow {
  label: string;
  symbol?: string;
  value: number | string;
  unit?: string;
  formula?: string;
  digits?: number;
}

export type IssueLevel = 'error' | 'warning' | 'info';
export interface Issue {
  level: IssueLevel;
  message: string;
  param?: string;
}

export interface CalcResult {
  info: InfoRow[];
  issues: Issue[];
  assumptions: string[];
}

export interface DiameterDim {
  type: 'diameter';
  center: V3;
  radius: number;
  /** Angle (rad) of the dimension line in the XY plane of the model. */
  angle: number;
  label: string;
  /** How far beyond the circle the label leader extends (mm). */
  leader?: number;
}

export interface LinearDim {
  type: 'linear';
  from: V3;
  to: V3;
  /** Offset vector applied to the dimension line (extension lines are drawn). */
  offset: V3;
  label: string;
}

export interface CircleRef {
  type: 'circle';
  center: V3;
  radius: number;
  label?: string;
  /** Plane normal; default Z. */
  axis?: 'x' | 'y' | 'z';
}

export type Dim = DiameterDim | LinearDim | CircleRef;

export type MaterialKind = 'steel' | 'blue' | 'dark' | 'brass' | 'light';

export interface PartMotion {
  position?: V3;
  /** Rotation (rad) about the part's local Z axis. */
  spin?: number;
}

export interface Part {
  name: string;
  geometry: THREE.BufferGeometry;
  material?: MaterialKind;
  position?: V3;
  /** Quaternion [x, y, z, w] of the part frame. */
  quaternion?: [number, number, number, number];
  /** Motion as a function of the driver angle (rad). */
  motion?: (angle: number) => PartMotion;
}

export interface BuildResult {
  parts: Part[];
  dims: Dim[];
}

export type Category = 'Gears' | 'Gear systems' | 'Components';

export interface ModelDef {
  id: string;
  name: string;
  category: Category;
  description: string;
  params: ParamDef[];
  calc: (p: Params) => CalcResult;
  build: (p: Params) => BuildResult;
  animated: boolean;
}

export const num = (p: Params, k: string): number => {
  const v = p[k];
  return typeof v === 'number' ? v : Number(v) || 0;
};
export const bool = (p: Params, k: string): boolean => p[k] === true;
export const str = (p: Params, k: string): string => String(p[k] ?? '');
