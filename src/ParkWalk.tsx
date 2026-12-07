import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { ClayHead } from "./ClayHead";

export const PARK_FRAMES = 300;
const SPEED = 0.11;
const START_Z = 8;
const STEP = 15;
const HORIZON = "#f08a8a";
const SKY_CSS = "linear-gradient(180deg, #4b1f8f 0%, #7a2fa0 22%, #b2449e 40%, #e0707f 50%, #f59a6a 58%, #f59a6a 100%)";

export const rand = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const checker = (a: string, b: string, repeat: [number, number]) => {
  const ca = new THREE.Color(a);
  const cb = new THREE.Color(b);
  const data = new Uint8Array(16);
  [ca, cb, cb, ca].forEach((c, i) =>
    data.set([c.r * 255, c.g * 255, c.b * 255, 255], i * 4),
  );
  const tex = new THREE.DataTexture(data, 2, 2);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(...repeat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
};

export const Flat: React.FC<{ color: string }> = ({ color }) => (
  <meshLambertMaterial color={color} flatShading />
);

type V3 = [number, number, number];
const CANOPY = ["#ff7ab8", "#7fe0c0", "#ffd84d", "#9b7bff", "#5fd36a", "#ff9a5c"];
const FLOWERS = ["#ff3d9a", "#ffe14d", "#ffffff", "#3fc7ff", "#a86bff", "#ff8a3d"];

export const Tree: React.FC<{ p: V3; s: number; c: string; round: boolean }> = ({ p, s, c, round }) => (
  <group position={p} scale={s}>
    <mesh position={[0, 0.7, 0]}>
      <cylinderGeometry args={[0.15, 0.22, 1.4, 5]} />
      <Flat color="#6b3f5a" />
    </mesh>
    {round ? (
      <mesh position={[0, 2.2, 0]}>
        <icosahedronGeometry args={[1.1, 1]} />
        <Flat color={c} />
      </mesh>
    ) : (
      <>
        <mesh position={[0, 2.0, 0]}>
          <coneGeometry args={[1.0, 1.8, 6]} />
          <Flat color={c} />
        </mesh>
        <mesh position={[0, 2.9, 0]}>
          <coneGeometry args={[0.7, 1.4, 6]} />
          <Flat color={c} />
        </mesh>
      </>
    )}
  </group>
);

const Lamp: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <mesh position={[0, 1.4, 0]}>
      <cylinderGeometry args={[0.06, 0.09, 2.8, 5]} />
      <Flat color="#2a1f5c" />
    </mesh>
    <mesh position={[0, 2.95, 0]}>
      <octahedronGeometry args={[0.25, 0]} />
      <meshBasicMaterial color="#ffe9a8" />
    </mesh>
  </group>
);

const Hall: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p} rotation={[0, Math.PI, 0]}>
    {[0, 1, 2].map((k) => (
      <mesh key={k} position={[0, 0.2 + k * 0.4, k * 0.5]}>
        <boxGeometry args={[14 - k * 0.8, 0.4, 6 - k]} />
        <Flat color="#f2eee8" />
      </mesh>
    ))}
    {Array.from({ length: 6 }, (_, i) => (
      <mesh key={i} position={[-5 + i * 2, 4.2, 1.6]}>
        <cylinderGeometry args={[0.42, 0.48, 6.4, 10]} />
        <Flat color="#fbf8f2" />
      </mesh>
    ))}
    <mesh position={[0, 4.2, -0.2]}>
      <boxGeometry args={[11.4, 6.4, 3]} />
      <Flat color="#ddd6e8" />
    </mesh>
    <mesh position={[0, 7.8, 1]}>
      <boxGeometry args={[12.8, 0.9, 4.6]} />
      <Flat color="#f2eee8" />
    </mesh>
    <mesh position={[0, 9.3, 1]} rotation={[-Math.PI / 2, 0, 0]} scale={[6.4, 4.6, 2.1]}>
      <cylinderGeometry args={[1, 1, 1, 3]} />
      <Flat color="#fbf8f2" />
    </mesh>
  </group>
);

const Cap: React.FC<{ p: V3; r: V3; s: number }> = ({ p, r, s }) => (
  <group position={p} rotation={r} scale={s}>
    <mesh>
      <boxGeometry args={[1, 0.06, 1]} />
      <Flat color="#1f2a6e" />
    </mesh>
    <mesh position={[0, -0.18, 0]}>
      <cylinderGeometry args={[0.36, 0.38, 0.32, 8]} />
      <Flat color="#18225a" />
    </mesh>
    <mesh position={[0.42, -0.2, 0.42]}>
      <boxGeometry args={[0.05, 0.4, 0.05]} />
      <meshBasicMaterial color="#ffd23f" />
    </mesh>
  </group>
);

const RING_COLORS = ["#ff4fa8", "#fff4d6", "#5a4bd6", "#3fc7ff"];

const Rings: React.FC<{ frame: number; step: number }> = ({ frame, step }) => {
  const last = Math.floor(frame / step);
  return (
    <>
      {[0, 1].map((k) => {
        const n = last - k;
        if (n < 0) return null;
        const age = frame - n * step;
        const z = START_Z - n * step * SPEED;
        return (
          <mesh key={n} position={[0, 0.1 + age * 0.06, z]} rotation={[-Math.PI / 2, 0, 0]} scale={0.8 + age * 0.04}>
            <torusGeometry args={[1, 0.09, 6, 24]} />
            <meshBasicMaterial color={RING_COLORS[n % 4]} transparent opacity={Math.max(0, 1 - age / (2 * step))} depthWrite={false} fog={false} />
          </mesh>
        );
      })}
    </>
  );
};

const Caps: React.FC<{ frame: number }> = ({ frame }) => {
  const caps = useMemo(() => {
    const r = rand(23);
    return Array.from({ length: 22 }, () => ({
      x: (r() - 0.5) * 22,
      y0: 1 + r() * 8,
      dz: 4 + r() * 26,
      v: 0.02 + r() * 0.03,
      spin: [r() * 0.08, r() * 0.05, r() * 0.08] as V3,
      s: 0.7 + r() * 0.5,
    }));
  }, []);
  const headZ = START_Z - frame * SPEED;
  return (
    <>
      {caps.map((c, i) => (
        <Cap
          key={i}
          p={[c.x + Math.sin(frame / 40 + i) * 0.5, c.y0 + ((frame * c.v) % 12), headZ + c.dz]}
          r={[frame * c.spin[0] + i, frame * c.spin[1], frame * c.spin[2]]}
          s={c.s}
        />
      ))}
    </>
  );
};

const Park: React.FC<{ end: number }> = ({ end }) => {
  const tex = useMemo(
    () => ({
      grass: checker("#59c96a", "#4ab85e", [120, 120]),
      path: checker("#fff6ea", "#ffdcea", [2, (100 * (10 - end)) / 70]),
    }),
    [end],
  );
  const items = useMemo(() => {
    const r = rand(7);
    const trees: { p: V3; s: number; c: string; round: boolean }[] = [];
    for (let z = 34; z > end; z -= 2.2) {
      for (const side of [-1, 1]) {
        if (r() < 0.75)
          trees.push({
            p: [side * (4.5 + r() * 16), 0, z + r() * 2],
            s: 0.8 + r() * 0.7,
            c: CANOPY[Math.floor(r() * CANOPY.length)],
            round: r() < 0.7,
          });
      }
    }
    const flowers: { p: V3; c: string }[] = [];
    for (let i = 0; i < Math.round((320 * (34 - end)) / 94); i++) {
      const side = r() < 0.5 ? -1 : 1;
      flowers.push({ p: [side * (1.6 + r() * 7), 0.12, 34 - r() * (34 - end)], c: FLOWERS[Math.floor(r() * FLOWERS.length)] });
    }
    const clouds = Array.from({ length: 16 }, () => ({
      p: [(r() - 0.5) * 160, 16 + r() * 22, 70 + r() * 60] as V3,
      s: 5 + r() * 6,
      c: ["#c25fc2", "#a64bb0", "#e07ac8", "#8a3fa8"][Math.floor(r() * 4)],
    }));
    return { trees: trees.filter((t) => !(Math.abs(t.p[0]) < 9 && t.p[2] > 26)), flowers, clouds };
  }, [end]);

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[400, 400]} />
        <meshLambertMaterial map={tex.grass} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, (50 + end) / 2]}>
        <planeGeometry args={[2.6, 10 - end]} />
        <meshLambertMaterial map={tex.path} />
      </mesh>
      <Hall p={[0, 0, 36]} />
      {items.trees.map((t, i) => (
        <Tree key={i} {...t} />
      ))}
      {items.flowers.map((f, i) => (
        <mesh key={i} position={f.p}>
          <octahedronGeometry args={[0.13, 0]} />
          <meshBasicMaterial color={f.c} />
        </mesh>
      ))}
      {Array.from({ length: Math.round((8 - end) / 8.5) }, (_, i) => (
        <Lamp key={i} p={[i % 2 ? -1.8 : 1.8, 0, 28 - i * 8.5]} />
      ))}
      {[-1, 1].map((side) =>
        [0, 1, 2].map((k) => (
          <mesh key={`${side}${k}`} position={[side * (28 + k * 26), -8, 75 + k * 18]} scale={[22, 18, 12]}>
            <icosahedronGeometry args={[1, 0]} />
            <Flat color={["#5fc48a", "#e87ab8", "#7a6be0"][k]} />
          </mesh>
        )),
      )}
      {items.clouds.map((c, i) => (
        <group key={i} position={c.p} scale={c.s}>
          {[-1.2, -0.4, 0.4, 1.2].map((x, k) => (
            <mesh key={x} position={[x, k % 2 ? 0.35 : 0, 0]} scale={[1, 0.7, 0.8]}>
              <icosahedronGeometry args={[0.8, 1]} />
              <meshBasicMaterial color={c.c} fog={false} />
            </mesh>
          ))}
        </group>
      ))}
    </>
  );
};

const Rig: React.FC<{ frame: number; tall: boolean; front: boolean }> = ({ frame, tall, front }) => {
  const camera = useThree((s) => s.camera);
  const z = START_Z - frame * SPEED;
  camera.position.set(front ? 0 : 1.4 + Math.sin(frame / 70) * (tall ? 0.5 : 0.8), front ? 1.7 : tall ? 3.1 : 2.3, z - (front ? (tall ? 7 : 5.2) : tall ? 5.8 : 6.5));
  camera.lookAt(0, front ? 1.3 : tall ? 1.25 : 1.5, z);
  return null;
};

const Walker: React.FC<{ frame: number; step: number }> = ({ frame, step }) => {
  const z = START_Z - frame * SPEED;
  const phase = (frame / step) * Math.PI;
  const hop = Math.abs(Math.sin(phase));
  const land = Math.pow(1 - hop, 6);
  return (
    <group position={[0, 0, z]} rotation={[0, Math.PI, 0]}>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.03, 0]}
        scale={1 - hop * 0.3}
      >
        <circleGeometry args={[0.75, 8]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.35} />
      </mesh>
      <ClayHead
        x={Math.sin(phase) * 0.06}
        y={0.12 + hop * 0.38}
        pitch={0.04 - hop * 0.05}
        yaw={Math.sin(frame / 45) * 0.3}
        roll={Math.cos(phase) * 0.09}
        squash={land * 0.08}
        boil={frame / 2}
        size={0.75}
      />
    </group>
  );
};

export const ParkWalk: React.FC<{ front?: boolean; step?: number; end?: number }> = ({ front = false, step = STEP, end = -60 }) => {
  const frame = Math.floor(useCurrentFrame() / 2) * 2;
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: SKY_CSS }}>
      <ThreeCanvas
        width={width}
        height={height}
        flat
        camera={{ fov: height > width ? 62 : 50, near: 0.1, far: 300 }}
      >
        <fog attach="fog" args={[HORIZON, 30, 120]} />
        <hemisphereLight args={["#ffd0ea", "#6a4a9a", 1.2]} />
        <ambientLight intensity={0.45} />
        <directionalLight
          position={[-6, 10, -4]}
          intensity={1.8}
          color="#ffc8a0"
        />
        <Rig frame={frame} tall={height > width} front={front} />
        <Park end={end} />
        <Caps frame={frame} />
        <Rings frame={frame} step={step} />
        <Walker frame={frame} step={step} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
