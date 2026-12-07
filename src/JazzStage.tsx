import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";

type V3 = [number, number, number];
export type Member = "hero" | "piano" | "bass" | "drums" | "horn" | "all";

const GOLD = "#d9a440";
const BLACK = "#16161c";
const WOOD = "#8b4a22";
const BACKDROP = "linear-gradient(180deg, #1c0f1f 0%, #2a1326 55%, #3a1a22 100%)";

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const stripes = (colors: string[], repeat: [number, number], vertical: boolean) => {
  const n = colors.length;
  const data = new Uint8Array(n * 4);
  colors.forEach((c, i) => data.set([...hex(c), 255], i * 4));
  const t = new THREE.DataTexture(data, vertical ? n : 1, vertical ? 1 : n);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
};

const Mat: React.FC<{ c: string; r?: number; m?: number }> = ({ c, r = 0.7, m = 0 }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={m} />
);

const tube = (pts: V3[], radius: number) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), pts.length * 10, radius, 10, false);

export const Sax: React.FC = () => {
  const g = useMemo(
    () => ({
      mouth: tube([[0, 0.5, 0.8], [0.01, 0.46, 0.95], [0.03, 0.42, 1.04]], 0.045),
      neck: tube([[0.03, 0.42, 1.04], [0.1, 0.36, 1.18], [0.24, 0.3, 1.22]], 0.035),
      body: tube(
        [[0.24, 0.3, 1.22], [0.42, 0.08, 1.2], [0.58, -0.12, 1.14], [0.7, -0.22, 1.08], [0.86, -0.24, 1.02], [0.98, -0.12, 0.98], [1.04, 0.04, 0.95], [1.06, 0.14, 0.94]],
        0.085,
      ),
    }),
    [],
  );
  return (
    <group>
      <mesh geometry={g.mouth}>
        <Mat c={BLACK} r={0.4} />
      </mesh>
      <mesh geometry={g.neck}>
        <Mat c={GOLD} r={0.35} m={0.3} />
      </mesh>
      <mesh geometry={g.body}>
        <Mat c={GOLD} r={0.35} m={0.3} />
      </mesh>
      <mesh position={[1.07, 0.25, 0.94]} rotation={[0, 0, -0.15]}>
        <cylinderGeometry args={[0.26, 0.1, 0.22, 20, 1, true]} />
        <meshStandardMaterial color={GOLD} roughness={0.35} metalness={0.3} side={THREE.DoubleSide} />
      </mesh>
      {[[0.36, 0.15, 1.27], [0.47, 0.0, 1.25], [0.57, -0.1, 1.2]].map((p, i) => (
        <mesh key={i} position={p as V3} scale={[0.045, 0.045, 0.02]}>
          <sphereGeometry args={[1, 10, 8]} />
          <Mat c="#f3ead8" r={0.3} />
        </mesh>
      ))}
    </group>
  );
};

type Look = { skin: string; hat?: "fedora" | "beret" | "beanie"; shades?: boolean; afro?: boolean; hatColor?: string };

const BandHead: React.FC<{ p: V3; look: Look; nod: number; tilt: number; yaw?: number; children?: React.ReactNode }> = ({ p, look, nod, tilt, yaw = 0, children }) => (
  <group position={p} rotation={[nod, yaw, tilt]}>
    {look.afro && (
      <mesh position={[0, 0.34, -0.28]} scale={[0.78, 0.66, 0.68]}>
        <icosahedronGeometry args={[1, 2]} />
        <Mat c="#1b1614" r={0.9} />
      </mesh>
    )}
    <mesh scale={[0.6, 0.68, 0.6]}>
      <sphereGeometry args={[1, 28, 20]} />
      <Mat c={look.skin} r={0.85} />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 0.59, 0.02, 0]} scale={[0.07, 0.13, 0.1]}>
        <sphereGeometry args={[1, 12, 8]} />
        <Mat c={look.skin} r={0.85} />
      </mesh>
    ))}
    {look.shades ? (
      <mesh position={[0, 0.1, 0.55]}>
        <boxGeometry args={[0.72, 0.15, 0.06]} />
        <Mat c="#0d0d10" r={0.25} />
      </mesh>
    ) : (
      [-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.2, 0.1, 0.565]} rotation={[0, 0, s * 0.12]}>
          <boxGeometry args={[0.16, 0.028, 0.02]} />
          <Mat c="#1a1412" />
        </mesh>
      ))
    )}
    <mesh position={[0, -0.3, 0.535]}>
      <boxGeometry args={[0.17, 0.026, 0.02]} />
      <Mat c="#1a1412" />
    </mesh>
    {look.hat === "fedora" && (
      <group position={[0, 0.5, 0]} rotation={[0, 0, 0.08]}>
        <mesh>
          <cylinderGeometry args={[0.95, 0.95, 0.05, 28]} />
          <Mat c={look.hatColor ?? "#2b2b33"} />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.6, 0.6, 0.11, 24]} />
          <Mat c="#8c1f2b" />
        </mesh>
        <mesh position={[0, 0.24, 0]}>
          <cylinderGeometry args={[0.5, 0.59, 0.42, 24]} />
          <Mat c={look.hatColor ?? "#2b2b33"} />
        </mesh>
      </group>
    )}
    {look.hat === "beret" && (
      <mesh position={[0.1, 0.56, 0]} rotation={[0, 0, -0.25]} scale={[0.74, 0.2, 0.74]}>
        <sphereGeometry args={[1, 24, 12]} />
        <Mat c={look.hatColor ?? "#1d1d24"} />
      </mesh>
    )}
    {look.hat === "beanie" && (
      <group position={[0, 0.26, 0]}>
        <mesh scale={[0.64, 0.62, 0.64]}>
          <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <Mat c={look.hatColor ?? "#c9472f"} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.62, 0.08, 8, 28]} />
          <Mat c={look.hatColor ?? "#c9472f"} />
        </mesh>
      </group>
    )}
    {children}
  </group>
);

const GrandPiano: React.FC<{ p: V3; ry: number }> = ({ p, ry }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <mesh position={[0, 1.15, -1.2]}>
      <boxGeometry args={[2.0, 0.45, 2.6]} />
      <Mat c={BLACK} r={0.2} />
    </mesh>
    <mesh position={[0.62, 1.95, -1.2]} rotation={[0, 0, 0.62]}>
      <boxGeometry args={[2.0, 0.04, 2.5]} />
      <Mat c={BLACK} r={0.2} />
    </mesh>
    <mesh position={[0, 1.16, 0.32]}>
      <boxGeometry args={[1.9, 0.08, 0.4]} />
      <Mat c="#f4f1ea" r={0.4} />
    </mesh>
    {Array.from({ length: 14 }, (_, i) => (i % 7 === 2 || i % 7 === 6 ? null : (
      <mesh key={i} position={[-0.86 + i * 0.13, 1.23, 0.22]}>
        <boxGeometry args={[0.07, 0.06, 0.22]} />
        <Mat c={BLACK} r={0.3} />
      </mesh>
    )))}
    {[[-0.85, -0.2], [0.85, -0.2], [0, -2.3]].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.47, z]}>
        <cylinderGeometry args={[0.07, 0.05, 0.95, 8]} />
        <Mat c={BLACK} r={0.3} />
      </mesh>
    ))}
  </group>
);

const UprightBass: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p} rotation={[0, 0.3, 0.12]}>
    <mesh position={[0, 0.95, 0]} scale={[0.62, 0.7, 0.24]}>
      <sphereGeometry args={[1, 24, 16]} />
      <Mat c={WOOD} r={0.35} />
    </mesh>
    <mesh position={[0, 1.75, 0]} scale={[0.46, 0.55, 0.22]}>
      <sphereGeometry args={[1, 24, 16]} />
      <Mat c={WOOD} r={0.35} />
    </mesh>
    <mesh position={[0, 2.85, 0.1]}>
      <boxGeometry args={[0.13, 1.8, 0.1]} />
      <Mat c="#2a1a12" r={0.5} />
    </mesh>
    <mesh position={[0, 3.8, 0.1]} rotation={[0, Math.PI / 2, 0]}>
      <torusGeometry args={[0.1, 0.045, 8, 16]} />
      <Mat c="#3a2416" />
    </mesh>
    <mesh position={[0, 0.12, 0]}>
      <cylinderGeometry args={[0.02, 0.02, 0.3, 6]} />
      <Mat c="#888" />
    </mesh>
  </group>
);

const Cymbal: React.FC<{ p: V3; r: number; tilt: number }> = ({ p, r, tilt }) => (
  <group position={p}>
    <mesh position={[0, -p[1] / 2, 0]}>
      <cylinderGeometry args={[0.025, 0.025, p[1], 6]} />
      <Mat c="#9a9aa4" r={0.4} m={0.4} />
    </mesh>
    <mesh rotation={[tilt, 0, 0]}>
      <cylinderGeometry args={[r, r, 0.025, 28]} />
      <Mat c="#d6b356" r={0.3} m={0.4} />
    </mesh>
  </group>
);

const DrumKit: React.FC<{ p: V3; hit: number }> = ({ p, hit }) => (
  <group position={p}>
    <mesh position={[0, 0.58, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1 + hit * 0.04, 1]}>
      <cylinderGeometry args={[0.58, 0.58, 0.5, 28]} />
      <Mat c="#7a1d2a" r={0.35} />
    </mesh>
    <mesh position={[0, 0.58, 0.26]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.5, 0.5, 0.02, 28]} />
      <Mat c="#efe8da" r={0.6} />
    </mesh>
    {[[-0.32, 1.3, -0.05, 0.24], [0.32, 1.3, -0.05, 0.26]].map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y, z]} rotation={[0.35, 0, 0]}>
        <cylinderGeometry args={[r, r, 0.24, 24]} />
        <Mat c="#7a1d2a" r={0.35} />
      </mesh>
    ))}
    <mesh position={[-0.85, 0.9, 0.25]} rotation={[0.25, 0, 0]}>
      <cylinderGeometry args={[0.3, 0.3, 0.16, 24]} />
      <Mat c="#d9d4ca" r={0.4} m={0.2} />
    </mesh>
    <mesh position={[0.9, 0.5, 0.1]}>
      <cylinderGeometry args={[0.36, 0.36, 0.46, 24]} />
      <Mat c="#7a1d2a" r={0.35} />
    </mesh>
    <Cymbal p={[1.05, 1.75, -0.2]} r={0.5} tilt={0.3} />
    <Cymbal p={[-1.25, 1.3, 0.1]} r={0.3} tilt={0.1} />
    <Cymbal p={[-0.7, 1.95, -0.3]} r={0.38} tilt={0.4} />
  </group>
);

const Trumpet: React.FC = () => {
  const g = useMemo(() => tube([[0, -0.28, 0.55], [0.05, -0.32, 0.9], [0.12, -0.38, 1.3], [0.18, -0.44, 1.6]], 0.04), []);
  return (
    <group>
      <mesh geometry={g}>
        <Mat c={GOLD} r={0.35} m={0.3} />
      </mesh>
      <mesh position={[0.2, -0.46, 1.72]} rotation={[Math.PI / 2 + 0.12, 0, 0]}>
        <cylinderGeometry args={[0.2, 0.05, 0.3, 18, 1, true]} />
        <meshStandardMaterial color={GOLD} roughness={0.35} metalness={0.3} side={THREE.DoubleSide} />
      </mesh>
      {[0.95, 1.08, 1.21].map((z, i) => (
        <mesh key={i} position={[0.1, -0.28, z]}>
          <cylinderGeometry args={[0.035, 0.035, 0.22, 8]} />
          <Mat c={GOLD} r={0.35} m={0.3} />
        </mesh>
      ))}
    </group>
  );
};

const Spot: React.FC<{ p: V3; on: number }> = ({ p, on }) => (
  <mesh position={[p[0], 4.2, p[2]]}>
    <coneGeometry args={[1.5, 8.4, 28, 1, true]} />
    <meshBasicMaterial color="#ffd9a0" transparent opacity={0.04 + on * 0.14} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
  </mesh>
);

const Rig: React.FC<{ now: number }> = ({ now }) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(Math.sin(now * 0.4) * 0.35, 2.1, 9);
  camera.lookAt(0, 1.5, 0);
  return null;
};

const SPOTS: Record<Exclude<Member, "hero" | "all">, V3> = {
  piano: [-4.4, 0, 1.2],
  bass: [-5.5, 0, -2.7],
  drums: [5.0, 0, -2.6],
  horn: [4.6, 0, 0.6],
};

export const JazzStage: React.FC<{ now: number; k: number; s: number; spot: Member; width: number; height: number }> = ({ now, k, s, spot, width, height }) => {
  const tex = useMemo(
    () => ({
      floor: stripes(["#5a3420", "#6b3f26", "#4f2d1b", "#633a23"], [1, 18], false),
      curtain: stripes(["#5c0f1c", "#7a1626", "#4a0b16", "#6a1322"], [26, 1], true),
    }),
    [],
  );
  const beat = now * 4;
  const sway = Math.sin(beat * Math.PI * 0.5);
  const on = (m: Member) => (spot === m || spot === "all" ? 1 : 0);
  return (
    <div style={{ width, height, background: BACKDROP }}>
      <ThreeCanvas width={width} height={height} flat camera={{ fov: 50, near: 0.1, far: 100 }}>
        <hemisphereLight args={["#ffd9b0", "#2a1630", 0.75]} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[2, 7, 9]} intensity={1.5} color="#ffd2a1" />
        <directionalLight position={[-6, 4, -6]} intensity={0.8} color="#9f7bff" />
        <Rig now={now} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -1]}>
          <planeGeometry args={[30, 7]} />
          <meshStandardMaterial map={tex.floor} roughness={0.6} />
        </mesh>
        <mesh position={[0, -0.6, 2.5]}>
          <boxGeometry args={[30, 1.2, 0.1]} />
          <Mat c="#2a160e" />
        </mesh>
        <mesh position={[0, 5, -4.5]}>
          <planeGeometry args={[30, 12]} />
          <meshStandardMaterial map={tex.curtain} roughness={0.9} />
        </mesh>
        {Array.from({ length: 13 }, (_, i) => (
          <mesh key={i} position={[-9 + i * 1.5, 6.6, -4.2]}>
            <sphereGeometry args={[0.09, 10, 8]} />
            <meshBasicMaterial color={i % 2 ? "#ffd27a" : "#ffb35c"} />
          </mesh>
        ))}

        <GrandPiano p={[-5.0, 0, 1.1]} ry={0.55} />
        <BandHead p={[-4.2, 2.2, 1.6]} look={{ skin: "#7c4f3a", afro: true }} nod={0.06 + sway * 0.05} tilt={sway * 0.08} yaw={0.35} />

        <UprightBass p={[-5.9, 0, -2.8]} />
        <BandHead p={[-5.2, 3.45, -2.6]} look={{ skin: "#d9a786", hat: "fedora" }} nod={0.08 + Math.abs(Math.sin(beat * Math.PI)) * 0.08} tilt={-0.1} yaw={0.25} />

        <DrumKit p={[5.0, 0, -2.4]} hit={k} />
        <BandHead p={[5.0, 2.35, -3.05]} look={{ skin: "#8a5a44", hat: "beanie", shades: true }} nod={0.05 + k * 0.16 + s * 0.06} tilt={(s - 0.5) * 0.12} yaw={-0.25} />

        <BandHead p={[4.55, 2.2, 0.65]} look={{ skin: "#c08a6a", hat: "beret", shades: true }} nod={0.04 + sway * 0.04} tilt={-sway * 0.06} yaw={-0.4}>
          <Trumpet />
        </BandHead>

        {(Object.keys(SPOTS) as (keyof typeof SPOTS)[]).map((m) => (
          <Spot key={m} p={SPOTS[m]} on={on(m)} />
        ))}
      </ThreeCanvas>
    </div>
  );
};
