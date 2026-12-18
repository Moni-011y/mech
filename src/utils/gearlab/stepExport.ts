/**
 * Minimal STEP AP214 writer for extruded polygon solids with holes (planar-faced B-rep).
 * Used for the Creo download: geometry only, no feature history.
 * Gear flanks are the same polylines the Gear Lab draws, so flank faces are planar facets.
 */
import type { V2 } from './types';

export interface PrismSpec {
  name: string;
  outer: V2[]; // CCW
  holes: V2[][]; // each CCW
  z0: number;
  z1: number;
  /** Extrusion axis in the world (default z). Local (u,v,w) maps cyclically: x -> (w,u,v), y -> (v,w,u). */
  axis?: 'x' | 'y' | 'z';
  offset?: [number, number, number];
}

const f = (n: number) => {
  const s = (Math.abs(n) < 1e-12 ? 0 : n).toFixed(6);
  return s.includes('.') ? s : s + '.';
};

export function stepFile(productName: string, solids: PrismSpec[]): string {
  const out: string[] = [];
  let id = 0;
  const add = (body: string) => {
    out.push(`#${++id}=${body};`);
    return id;
  };

  // ---- product structure + units ----
  const appCtx = add(`APPLICATION_CONTEXT('core data for automotive mechanical design processes')`);
  add(`APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,#${appCtx})`);
  const pdc = add(`PRODUCT_DEFINITION_CONTEXT('part definition',#${appCtx},'design')`);
  const pc = add(`PRODUCT_CONTEXT('',#${appCtx},'mechanical')`);
  const prod = add(`PRODUCT('${productName}','${productName}','',(#${pc}))`);
  const pdf = add(`PRODUCT_DEFINITION_FORMATION_WITH_SPECIFIED_SOURCE('',' ',#${prod},.NOT_KNOWN.)`);
  const pd = add(`PRODUCT_DEFINITION('design','',#${pdf},#${pdc})`);
  const pds = add(`PRODUCT_DEFINITION_SHAPE('','',#${pd})`);
  const lu = add(`(LENGTH_UNIT() NAMED_UNIT(*) SI_UNIT(.MILLI.,.METRE.))`);
  const au = add(`(NAMED_UNIT(*) PLANE_ANGLE_UNIT() SI_UNIT($,.RADIAN.))`);
  const su = add(`(NAMED_UNIT(*) SI_UNIT($,.STERADIAN.) SOLID_ANGLE_UNIT())`);
  const unc = add(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-05),#${lu},'distance_accuracy_value','')`);
  const ctx = add(`(GEOMETRIC_REPRESENTATION_CONTEXT(3) GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((#${unc})) GLOBAL_UNIT_ASSIGNED_CONTEXT((#${lu},#${au},#${su})) REPRESENTATION_CONTEXT('${productName}','3D'))`);

  let axisMode: 'x' | 'y' | 'z' = 'z';
  let off: [number, number, number] = [0, 0, 0];
  const perm = (x: number, y: number, z: number): [number, number, number] => (axisMode === 'x' ? [z, x, y] : axisMode === 'y' ? [y, z, x] : [x, y, z]);
  const pt = (x: number, y: number, z: number) => {
    const q = perm(x, y, z);
    return add(`CARTESIAN_POINT('',(${f(q[0] + off[0])},${f(q[1] + off[1])},${f(q[2] + off[2])}))`);
  };
  const dir = (x: number, y: number, z: number) => {
    const q = perm(x, y, z);
    return add(`DIRECTION('',(${f(q[0])},${f(q[1])},${f(q[2])}))`);
  };
  const place = (o: [number, number, number], n: [number, number, number], r: [number, number, number]) =>
    add(`AXIS2_PLACEMENT_3D('',#${pt(...o)},#${dir(...n)},#${dir(...r)})`);

  const brepIds: number[] = [];
  for (const sp of solids) {
    axisMode = sp.axis ?? 'z';
    off = sp.offset ?? [0, 0, 0];
    // vertices & edges are local to each solid
    const vtx = new Map<string, { vid: number; p: [number, number, number] }>();
    const getV = (key: string, p: [number, number, number]) => {
      let v = vtx.get(key);
      if (!v) {
        v = { vid: add(`VERTEX_POINT('',#${pt(...p)})`), p };
        vtx.set(key, v);
      }
      return v;
    };
    const edges = new Map<string, { id: number; a: string; uses: number[] }>();
    const oriented = (ka: string, pa: [number, number, number], kb: string, pb: [number, number, number]) => {
      const lo = ka < kb ? ka : kb;
      const key = lo === ka ? `${ka}|${kb}` : `${kb}|${ka}`;
      let e = edges.get(key);
      const forward = lo === ka;
      if (!e) {
        const va = getV(ka, pa);
        const vb = getV(kb, pb);
        const s = forward ? va : vb;
        const t = forward ? vb : va;
        const d: [number, number, number] = [t.p[0] - s.p[0], t.p[1] - s.p[1], t.p[2] - s.p[2]];
        const len = Math.hypot(...d) || 1;
        const line = add(`LINE('',#${pt(...s.p)},#${add(`VECTOR('',#${dir(d[0] / len, d[1] / len, d[2] / len)},${f(len)})`)})`);
        e = { id: add(`EDGE_CURVE('',#${s.vid},#${t.vid},#${line},.T.)`), a: lo, uses: [] };
        edges.set(key, e);
      }
      e.uses.push(forward ? 1 : -1);
      return add(`ORIENTED_EDGE('',*,*,#${e.id},${forward ? '.T.' : '.F.'})`);
    };

    type Node = { k: string; p: [number, number, number] };
    const loop = (nodes: Node[]) => {
      const oe: string[] = [];
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        const b = nodes[(i + 1) % nodes.length];
        oe.push('#' + oriented(a.k, a.p, b.k, b.p));
      }
      return add(`EDGE_LOOP('',(${oe.join(',')}))`);
    };
    const ring = (tag: string, pts: V2[], z: number): Node[] => pts.map((q, i) => ({ k: `${tag}${i}@${z}`, p: [q[0], q[1], z] }));

    const faces: number[] = [];
    const planeFace = (bounds: number[], origin: [number, number, number], n: [number, number, number], r: [number, number, number]) => {
      const pl = add(`PLANE('',#${place(origin, n, r)})`);
      faces.push(add(`ADVANCED_FACE('',(${bounds.map((b) => '#' + b).join(',')}),#${pl},.T.)`));
    };

    const rings: { tag: string; pts: V2[]; isHole: boolean }[] = [
      { tag: 'o', pts: sp.outer, isHole: false },
      ...sp.holes.map((h, i) => ({ tag: `h${i}`, pts: h, isHole: true })),
    ];

    // top (+Z): outer CCW, holes CW
    {
      const bs: number[] = [];
      for (const r of rings) {
        const nodes = ring(r.tag, r.pts, sp.z1);
        const l = loop(r.isHole ? [...nodes].reverse() : nodes);
        bs.push(add(r.isHole ? `FACE_BOUND('',#${l},.T.)` : `FACE_OUTER_BOUND('',#${l},.T.)`));
      }
      planeFace(bs, [0, 0, sp.z1], [0, 0, 1], [1, 0, 0]);
    }
    // bottom (-Z): outer CW in XY, holes CCW in XY
    {
      const bs: number[] = [];
      for (const r of rings) {
        const nodes = ring(r.tag, r.pts, sp.z0);
        const l = loop(r.isHole ? nodes : [...nodes].reverse());
        bs.push(add(r.isHole ? `FACE_BOUND('',#${l},.T.)` : `FACE_OUTER_BOUND('',#${l},.T.)`));
      }
      planeFace(bs, [0, 0, sp.z0], [0, 0, -1], [1, 0, 0]);
    }
    // sides
    for (const r of rings) {
      const n = r.pts.length;
      const lo = ring(r.tag, r.pts, sp.z0);
      const hi = ring(r.tag, r.pts, sp.z1);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        // outer: travel i->j ; hole: travel j->i (outward normal of the material points into the hole)
        const [s, t] = r.isHole ? [j, i] : [i, j];
        const a0 = lo[s], b0 = lo[t], b1 = hi[t], a1 = hi[s];
        const dx = b0.p[0] - a0.p[0];
        const dy = b0.p[1] - a0.p[1];
        const len = Math.hypot(dx, dy) || 1;
        const l = loop([a0, b0, b1, a1]);
        planeFace([add(`FACE_OUTER_BOUND('',#${l},.T.)`)], a0.p, [dy / len, -dx / len, 0], [dx / len, dy / len, 0]);
      }
    }

    // sanity: every edge must be used exactly twice, once in each direction
    for (const [key, e] of edges) {
      if (e.uses.length !== 2 || e.uses[0] + e.uses[1] !== 0) throw new Error(`STEP topology check failed on edge ${key}`);
    }

    const shell = add(`CLOSED_SHELL('',(${faces.map((x) => '#' + x).join(',')}))`);
    brepIds.push(add(`MANIFOLD_SOLID_BREP('${sp.name}',#${shell})`));
  }

  axisMode = 'z';
  off = [0, 0, 0];
  const world = place([0, 0, 0], [0, 0, 1], [1, 0, 0]);
  const rep = add(`ADVANCED_BREP_SHAPE_REPRESENTATION('',(#${world},${brepIds.map((x) => '#' + x).join(',')}),#${ctx})`);
  add(`SHAPE_DEFINITION_REPRESENTATION(#${pds},#${rep})`);

  const header = `ISO-10303-21;
HEADER;
FILE_DESCRIPTION(('${productName} - geometry only, no feature history'),'2;1');
FILE_NAME('${productName}.stp','${new Date().toISOString().slice(0, 19)}',('Lasak Edu Gear Lab'),(''),'Lasak Edu STEP writer','','');
FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));
ENDSEC;
DATA;
`;
  return header + out.join('\n') + '\nENDSEC;\nEND-ISO-10303-21;\n';
}
