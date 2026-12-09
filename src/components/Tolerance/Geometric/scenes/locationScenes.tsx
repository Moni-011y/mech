import * as THREE from 'three';
import { Line } from '@react-three/drei';
import {
  BoundaryPlane,
  DatumPlane,
  DashedLine,
  Label,
  Profile,
  STATUS_COL,
  StatusTag,
  STEEL,
  featureMat,
  useGeo,
  type SceneProps,
} from './common';

// ───────────── 8. POSITION ─────────────
export function PositionScene({ dv, tz, status, hl, devMm, tolMm }: SceneProps) {
  const W = 5.4;
  const D = 4.0;
  const T = 0.5;
  const hr = 0.34;
  const fixed: [number, number][] = [
    [-1.6, 0.9],
    [-1.6, -0.9],
    [1.6, -0.9],
  ];
  const o = (dv / 2) * Math.SQRT1_2; // radial offset = dv/2, along the diagonal
  const moved: [number, number] = [1.6 + o, 0.9 + o];
  const geo = useGeo(() => {
    const s = new THREE.Shape();
    s.moveTo(-W / 2, -D / 2);
    s.lineTo(W / 2, -D / 2);
    s.lineTo(W / 2, D / 2);
    s.lineTo(-W / 2, D / 2);
    s.closePath();
    [...fixed, moved].forEach(([x, y]) => {
      const h = new THREE.Path();
      h.absarc(x, y, hr, 0, Math.PI * 2, true);
      s.holes.push(h);
    });
    const g = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false, curveSegments: 40 });
    g.rotateX(-Math.PI / 2);
    return g;
  }, [dv]);
  const col = STATUS_COL[status];
  const tx = 1.6;
  const tzPos = -0.9; // world z of the theoretical centre
  const ax = moved[0];
  const az = -moved[1];
  const mat = featureMat(status, hl);
  return (
    <group position={[0, -0.25, 0]}>
      <mesh geometry={geo}>
        <meshStandardMaterial {...STEEL} />
      </mesh>
      {/* the toleranced hole ring */}
      <mesh position={[ax, T + 0.004, az]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[hr, hr + 0.09, 48]} />
        <meshStandardMaterial color={mat.color} emissive={mat.emissive} emissiveIntensity={mat.emissiveIntensity + 0.2} />
      </mesh>
      {/* theoretical centre cross-hair */}
      <Line points={[[tx - 0.55, T + 0.01, tzPos], [tx + 0.55, T + 0.01, tzPos]]} color="#0f172a" lineWidth={1.6} />
      <Line points={[[tx, T + 0.01, tzPos - 0.55], [tx, T + 0.01, tzPos + 0.55]]} color="#0f172a" lineWidth={1.6} />
      {/* cylindrical tolerance zone */}
      <mesh position={[tx, T / 2 + 0.05, tzPos]}>
        <cylinderGeometry args={[tz / 2, tz / 2, T + 0.9, 48]} />
        <meshBasicMaterial color="#2f7df6" transparent opacity={hl === 'tolerance' ? 0.55 : 0.28} depthWrite={false} />
      </mesh>
      {/* actual axis */}
      <mesh position={[ax, T / 2 + 0.05, az]}>
        <cylinderGeometry args={[0.035, 0.035, T + 1.1, 12]} />
        <meshBasicMaterial color={col} />
      </mesh>
      <Line points={[[tx, T + 0.02, tzPos], [ax, T + 0.02, az]]} color={col} lineWidth={2.4} />
      <Label position={[tx - 0.1, T + 1.1, tzPos]} color="#1d5fd0" size={11} bg>
        ⌀{tolMm.toFixed(2)} zone
      </Label>
      <Label position={[tx + 0.05, T + 0.3, tzPos + 1.5]} color="#0f172a" size={11}>
        Theoretical position
      </Label>
      {/* datum edges */}
      <DatumPlane position={[0, T / 2, D / 2 + 0.03]} size={[W, T + 0.3, 0.04]} label="B" hl={hl} labelPos={[-W / 2 + 0.5, T + 0.4, D / 2 + 0.2]} />
      <DatumPlane position={[-W / 2 - 0.03, T / 2, 0]} size={[0.04, T + 0.3, D]} label="C" hl={hl} labelPos={[-W / 2 - 0.2, T + 0.4, D / 2 - 0.4]} />
      <DatumPlane position={[0, -0.03, 0]} size={[W + 0.8, 0.04, D + 0.8]} label="A" hl={hl} labelPos={[W / 2 - 0.4, -0.15, D / 2 + 0.5]} />
      <StatusTag status={status} devMm={devMm} tolMm={tolMm} position={[0, -0.7, D / 2 + 0.7]} />
    </group>
  );
}

// ───────────── 9. CONCENTRICITY ─────────────
const PATTERN = [0.15, 0.35, 0.75, 1, 0.75, 0.35, 0.15];
export function ConcentricityScene({ dv, tz, status, hl, devMm, tolMm }: SceneProps) {
  const Rend = 0.95;
  const Rmid = 0.62;
  const xm = 1.3;
  const e = dv / 2;
  const geo = useGeo(() => {
    const pts = PATTERN.map((p, i) => new THREE.Vector3(-xm + (2 * xm * i) / (PATTERN.length - 1), p * e, 0));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, Rmid, 32, false);
  }, [dv]);
  const col = STATUS_COL[status];
  const mat = featureMat(status, hl);
  const medians = [0.35, 0.75, 1, 0.75, 0.35];
  return (
    <group>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 2.25, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[Rend, Rend, 1.9, 48]} />
          <meshStandardMaterial {...STEEL} />
        </mesh>
      ))}
      <mesh geometry={geo}>
        <meshStandardMaterial {...mat} metalness={0.85} roughness={0.3} />
      </mesh>
      {/* datum axis + cylindrical zone */}
      <DashedLine points={[[-3.6, 0, 0], [3.6, 0, 0]]} />
      <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[tz / 2, tz / 2, 2 * xm + 0.2, 40, 1, false]} />
        <meshBasicMaterial color="#2f7df6" transparent opacity={hl === 'tolerance' ? 0.6 : 0.34} depthWrite={false} />
      </mesh>
      {/* median points */}
      {medians.map((p, i) => (
        <mesh key={i} position={[-0.97 + i * 0.485, p * e, 0]}>
          <sphereGeometry args={[0.085, 18, 18]} />
          <meshBasicMaterial color={col} />
        </mesh>
      ))}
      <DatumPlane position={[-3.15, 0, 0]} size={[0.04, 2.6, 2.6]} label="A (axis)" hl={hl} labelPos={[-3.15, 1.6, 0]} />
      <Label position={[3.3, 0.5, 0]} color="#0f172a" size={11}>
        Datum axis A
      </Label>
      <Label position={[0, 1.55, 0]} color="#1d5fd0" size={11} bg>
        Cylindrical zone ⌀{tolMm.toFixed(2)} mm
      </Label>
      <StatusTag status={status} devMm={devMm} tolMm={tolMm} position={[0, -1.7, 0]} />
    </group>
  );
}

// ───────────── 10. SYMMETRY ─────────────
export function SymmetryScene({ dv, tz, status, hl, devMm, tolMm }: SceneProps) {
  const s = dv / 2;
  const SW = 0.5; // slot half width
  const H = 1.7;
  const DEPTH = 2.4;
  return (
    <group position={[0, -0.9, 0]}>
      <Profile
        pts={[
          [-2.6, 0],
          [2.6, 0],
          [2.6, H],
          [s + SW, H],
          [s + SW, 0.75],
          [s - SW, 0.75],
          [s - SW, H],
          [-2.6, H],
        ]}
        depth={DEPTH}
        status={status}
        hl={hl}
      />
      {/* datum centre plane */}
      <DatumPlane position={[0, H / 2 + 0.2, 0]} size={[0.02, H + 1.1, DEPTH + 0.9]} label="A (centre plane)" hl={hl} labelPos={[0, H + 0.95, 0]} />
      {[-1, 1].map((sg) => (
        <BoundaryPlane key={sg} position={[(sg * tz) / 2, H / 2 + 0.2, 0]} size={[0.012, H + 0.9, DEPTH + 0.6]} hl={hl} />
      ))}
      {/* median plane of the slot */}
      <mesh position={[s, 1.2, 0]} scale={[0.02, 0.95, DEPTH + 0.1]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color={STATUS_COL[status]} transparent opacity={0.8} />
      </mesh>
      <Label position={[2.0, H + 0.7, 0]} color="#1d5fd0" size={11}>
        Zone {tolMm.toFixed(2)} mm about centre plane
      </Label>
      <Label position={[s, 0.45, DEPTH / 2 + 0.3]} color="#0f172a" size={11}>
        Slot median plane
      </Label>
      <StatusTag status={status} devMm={devMm} tolMm={tolMm} position={[0, -0.5, DEPTH / 2 + 0.6]} />
    </group>
  );
}
