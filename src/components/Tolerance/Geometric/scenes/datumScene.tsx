import * as THREE from 'three';
import { Label, STEEL, useGeo, type Highlight } from './common';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

const W = 3.2; // x
const H = 1.2; // y
const D = 2.2; // z

// part seated against datum planes A (floor), B (side wall), C (end wall)
export function DatumScene({ p, hl }: { p: number; hl: Highlight }) {
  const sA = ease(clamp01(p / 0.34));
  const sB = ease(clamp01((p - 0.34) / 0.33));
  const sC = ease(clamp01((p - 0.67) / 0.33));
  const offY = 1.6 * (1 - sA);
  const offX = 1.5 * (1 - sB);
  const offZ = 1.5 * (1 - sC);

  const geo = useGeo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(W, 0);
    s.lineTo(W, D);
    s.lineTo(0, D);
    s.closePath();
    const h1 = new THREE.Path();
    h1.absarc(W * 0.7, D * 0.5, 0.34, 0, Math.PI * 2, true);
    s.holes.push(h1);
    const h2 = new THREE.Path();
    h2.absarc(W * 0.3, D * 0.5, 0.22, 0, Math.PI * 2, true);
    s.holes.push(h2);
    const g = new THREE.ExtrudeGeometry(s, { depth: H, bevelEnabled: false, curveSegments: 36 });
    g.rotateX(-Math.PI / 2); // shape Y -> -Z, extrude Z -> +Y
    g.translate(0, 0, D);
    return g;
  }, []);

  const hA = hl === 'datum' ? 0.55 : 0.32;
  return (
    <group>
      {/* fixture planes */}
      <mesh position={[W / 2, -0.02, D / 2]} scale={[W + 1.6, 0.04, D + 1.6]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.22 + 0.18 * sA} depthWrite={false} />
      </mesh>
      <mesh position={[-0.02, H / 2 + 0.2, D / 2]} scale={[0.04, H + 1.4, D + 1.6]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#34d399" transparent opacity={0.2 + 0.2 * sB} depthWrite={false} />
      </mesh>
      <mesh position={[W / 2, H / 2 + 0.2, -0.02]} scale={[W + 1.6, H + 1.4, 0.04]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#fb923c" transparent opacity={0.2 + 0.2 * sC} depthWrite={false} />
      </mesh>

      {/* the part */}
      <group position={[offX, offY, offZ]}>
        <mesh geometry={geo}>
          <meshStandardMaterial {...STEEL} />
        </mesh>
        {/* datum feature patches */}
        <mesh position={[W / 2, 0.004, D / 2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[W, D]} />
          <meshBasicMaterial color="#0ea5e9" transparent opacity={hA} depthWrite={false} />
        </mesh>
        <mesh position={[0.004, H / 2, D / 2]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[D, H]} />
          <meshBasicMaterial color="#10b981" transparent opacity={hA + 0.1} depthWrite={false} />
        </mesh>
        <mesh position={[W / 2, H / 2, 0.004]}>
          <planeGeometry args={[W, H]} />
          <meshBasicMaterial color="#f97316" transparent opacity={hA + 0.1} depthWrite={false} />
        </mesh>
        <Label position={[W * 0.55, -0.05, D + 0.5]} color="#0369a1" bg>
          ▽ A · primary (3 points)
        </Label>
        <Label position={[-0.55, H + 0.25, D * 0.5]} color="#047857" bg>
          ▽ B · secondary (2 points)
        </Label>
        <Label position={[W * 0.5, H + 0.25, -0.5]} color="#c2410c" bg>
          ▽ C · tertiary (1 point)
        </Label>
      </group>
      <Label position={[W / 2, 2.55, D / 2]} color="#1e3a8a" size={12} bg>
        {p < 0.34 ? 'Step 1 — seat the part on datum A' : p < 0.67 ? 'Step 2 — slide it against datum B' : p < 1 ? 'Step 3 — push it to datum C' : 'Part fully located by A → B → C'}
      </Label>
    </group>
  );
}
