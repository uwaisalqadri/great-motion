import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Flat, Tree, checker, rand } from "./ParkWalk";

type V3 = [number, number, number];

export const SPEED = 0.11;
export const WALKER_Z0 = 8;
const CAM_H = 1.7;
export const HEAD_DIST = 4.4;
const FROM = 340;
const TO = -215;
const LEN = FROM - TO;
const MID = (FROM + TO) / 2;
const SKY = "linear-gradient(180deg, #86a9d6 0%, #b6c2df 28%, #efc6ad 46%, #f6b192 52%, #f6b192 100%)";
const HAZE = "#f1bea3";
const LIT = "#ffd98a";
const TOWERS: [string, string][] = [
  ["#5f8fbf", "#d9dde6"],
  ["#3f5f8a", "#2c3a52"],
  ["#8fc1c9", "#e9eef0"],
  ["#5a6f86", "#e7dccb"],
  ["#6b7f99", "#b9a79a"],
];
const RUKO = ["#f3efe6", "#f2dfc4", "#e9d3d0", "#d8e3d6", "#f6e7b8"];
const SIGNS = ["#d9443a", "#2f6fd6", "#f2b632", "#2fa36b", "#7a4bd6"];
const TREES = ["#2f7d4a", "#3c8f52", "#25693f"];

export const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

export const facade = (r: () => number, cols: number, rows: number, glass: string, frame: string, lit: number) => {
  const W = cols * 2;
  const H = rows * 2;
  const map = new Uint8Array(W * H * 4);
  const glow = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const win = x % 2 === 0 && y % 2 === 0;
      const on = win && r() < lit;
      map.set([...hex(win ? (on ? LIT : glass) : frame), 255], (y * W + x) * 4);
      glow.set([...(on ? hex(LIT) : [0, 0, 0]), 255], (y * W + x) * 4);
    }
  return [map, glow].map((data) => {
    const t = new THREE.DataTexture(data, W, H);
    t.magFilter = t.minFilter = THREE.NearestFilter;
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  });
};

export const stripe = (a: string, b: string, repeat: number) => {
  const t = new THREE.DataTexture(new Uint8Array([...hex(a), 255, ...hex(b), 255]), 1, 2);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
};

export type Block = { p: V3; size: V3; map: THREE.Texture; glow: THREE.Texture };

export const Box: React.FC<Block> = ({ p, size, map, glow }) => (
  <mesh position={p}>
    <boxGeometry args={size} />
    <meshLambertMaterial map={map} emissive="#ffffff" emissiveMap={glow} emissiveIntensity={0.85} />
  </mesh>
);

const Lamp: React.FC<{ p: V3 }> = ({ p }) => {
  const toRoad = -Math.sign(p[0]);
  return (
    <group position={p}>
      <mesh position={[0, 3.6, 0]}>
        <cylinderGeometry args={[0.08, 0.12, 7.2, 6]} />
        <Flat color="#59607a" />
      </mesh>
      <mesh position={[toRoad * 0.9, 7.1, 0]}>
        <boxGeometry args={[1.8, 0.1, 0.12]} />
        <Flat color="#59607a" />
      </mesh>
      <mesh position={[toRoad * 1.7, 6.95, 0]}>
        <boxGeometry args={[0.6, 0.18, 0.35]} />
        <meshBasicMaterial color="#fff1c4" />
      </mesh>
    </group>
  );
};

const Bridge: React.FC<{ z: number }> = ({ z }) => (
  <group position={[0, 0, z]}>
    <mesh position={[0, 6, 0]}>
      <boxGeometry args={[34, 0.5, 2.6]} />
      <Flat color="#7d8aa3" />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={`r${s}`} position={[0, 6.8, s * 1.25]}>
        <boxGeometry args={[34, 1.1, 0.08]} />
        <Flat color="#c9d2e3" />
      </mesh>
    ))}
    <mesh position={[0, 8.6, 0]}>
      <boxGeometry args={[34.6, 0.25, 3.2]} />
      <Flat color="#3f9d8f" />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={`t${s}`} position={[s * 16.5, 4.3, 0]}>
        <boxGeometry args={[2.2, 8.6, 3.4]} />
        <Flat color="#9aa6bd" />
      </mesh>
    ))}
    {[-1, 1].map((s) => (
      <mesh key={`p${s}`} position={[s * 8, 2.9, 0]}>
        <cylinderGeometry args={[0.25, 0.3, 5.8, 6]} />
        <Flat color="#7d8aa3" />
      </mesh>
    ))}
  </group>
);

const Bajaj: React.FC<{ p: V3; c: string }> = ({ p, c }) => (
  <group position={p}>
    <mesh position={[0, 0.75, 0]}>
      <boxGeometry args={[1.3, 1.1, 2.3]} />
      <Flat color={c} />
    </mesh>
    <mesh position={[0, 1.55, -0.1]}>
      <boxGeometry args={[1.35, 0.12, 2.1]} />
      <Flat color="#1d1f2a" />
    </mesh>
    {[
      [0, 0.28, -1],
      [-0.55, 0.28, 0.8],
      [0.55, 0.28, 0.8],
    ].map((w, i) => (
      <mesh key={i} position={w as V3} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.28, 0.28, 0.2, 8]} />
        <Flat color="#1d1f2a" />
      </mesh>
    ))}
  </group>
);

const Monas: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <mesh position={[0, 3, 0]}>
      <boxGeometry args={[34, 6, 34]} />
      <meshLambertMaterial color="#e6ded2" flatShading fog={false} />
    </mesh>
    <mesh position={[0, 10, 0]} rotation={[0, Math.PI / 4, 0]}>
      <cylinderGeometry args={[16, 11, 8, 4]} />
      <meshLambertMaterial color="#efe8dc" flatShading fog={false} />
    </mesh>
    <mesh position={[0, 46, 0]} rotation={[0, Math.PI / 4, 0]}>
      <cylinderGeometry args={[2.2, 3.4, 64, 4]} />
      <meshLambertMaterial color="#f3ede2" flatShading fog={false} />
    </mesh>
    <mesh position={[0, 79, 0]} rotation={[0, Math.PI / 4, 0]}>
      <cylinderGeometry args={[3, 2.2, 2, 4]} />
      <meshLambertMaterial color="#f3ede2" flatShading fog={false} />
    </mesh>
    <mesh position={[0, 82.5, 0]}>
      <coneGeometry args={[1.6, 5, 7]} />
      <meshBasicMaterial color="#ffc83d" fog={false} />
    </mesh>
  </group>
);

const City: React.FC = () => {
  const tex = useMemo(
    () => ({
      dash: stripe("#f4f1ea", "#4b4e5a", LEN / 7),
      walk: checker("#cfc6bd", "#bdb3aa", [6, LEN / 1.5]),
    }),
    [],
  );
  const items = useMemo(() => {
    const r = rand(17);
    const blocks: Block[] = [];
    const signs: { p: V3; size: V3; c: string }[] = [];
    for (let z = FROM; z > TO; ) {
      const d = 4 + r() * 3;
      const h = 7 + r() * 5;
      const [map, glow] = facade(r, 3, Math.round(h / 2.6), "#5a6f86", RUKO[Math.floor(r() * RUKO.length)], 0.35);
      blocks.push({ p: [-27, h / 2, z - d / 2], size: [12, h, d], map, glow });
      signs.push({ p: [-20.9, 3.6, z - d / 2], size: [0.15, 0.9, d * 0.85], c: SIGNS[Math.floor(r() * SIGNS.length)] });
      z -= d + 0.15;
    }
    for (const row of [0, 1])
      for (let z = FROM; z > TO; ) {
        const w = row ? 14 + r() * 14 : 9 + r() * 8;
        const d = 9 + r() * 9;
        const h = row ? 45 + r() * 70 : 14 + r() * 36;
        const [glass, frame] = TOWERS[Math.floor(r() * TOWERS.length)];
        const [map, glow] = facade(r, Math.max(2, Math.round(w / 2.2)), Math.max(3, Math.round(h / 3)), glass, frame, 0.3);
        blocks.push({ p: [(row ? 44 : 21) + w / 2, h / 2, z - d / 2], size: [w, h, d], map, glow });
        z -= d + 1 + r() * (row ? 6 : 3);
      }
    const trees = [];
    for (let z = FROM; z > TO; z -= 9.5)
      for (const side of [-1, 1])
        trees.push({ p: [side * 14.8, 0.15, z + r() * 2] as V3, s: 1.1 + r() * 0.5, c: TREES[Math.floor(r() * TREES.length)], round: true });
    const lamps: V3[] = [];
    for (let z = FROM; z > TO; z -= 22) lamps.push([-12.4, 0.15, z], [12.4, 0.15, z - 11]);
    const bajaj = Array.from({ length: 12 }, () => ({
      p: [(r() < 0.5 ? -1 : 1) * 10.6, 0, TO + r() * LEN] as V3,
      c: r() < 0.6 ? "#2f6fd6" : "#ef7d2f",
    }));
    return { blocks, signs, trees, lamps, bajaj };
  }, []);

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, MID]}>
        <planeGeometry args={[400, LEN + 200]} />
        <meshLambertMaterial color="#a39b92" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, MID]}>
        <planeGeometry args={[24, LEN]} />
        <meshLambertMaterial color="#4b4e5a" />
      </mesh>
      {[-8, -4, 4, 8].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.01, MID]}>
          <planeGeometry args={[0.18, LEN]} />
          <meshLambertMaterial map={tex.dash} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 16, 0.075, MID]}>
          <boxGeometry args={[8, 0.15, LEN]} />
          <meshLambertMaterial map={tex.walk} />
        </mesh>
      ))}
      {items.blocks.map((b, i) => (
        <Box key={i} {...b} />
      ))}
      {items.signs.map((s, i) => (
        <mesh key={i} position={s.p}>
          <boxGeometry args={s.size} />
          <Flat color={s.c} />
        </mesh>
      ))}
      {items.trees.map((t, i) => (
        <Tree key={i} {...t} />
      ))}
      {items.lamps.map((p, i) => (
        <Lamp key={i} p={p} />
      ))}
      {items.bajaj.map((b, i) => (
        <Bajaj key={i} {...b} />
      ))}
      {[300, 220, 140, 60, -20, -100, -180].map((z) => (
        <Bridge key={z} z={z} />
      ))}
    </>
  );
};

export const Rig: React.FC<{ camZ: number }> = ({ camZ }) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(0, CAM_H, camZ);
  camera.lookAt(0, CAM_H, camZ + 10);
  return null;
};

export const JakartaStreet: React.FC<{ hop: number; width: number; height: number }> = ({ hop, width, height }) => {
  const frame = Math.floor(useCurrentFrame() / 2) * 2;
  const walkerZ = WALKER_Z0 - frame * SPEED;
  return (
    <div style={{ width, height, background: SKY }}>
      <ThreeCanvas width={width} height={height} flat camera={{ fov: 50, near: 0.1, far: 600 }}>
        <fog attach="fog" args={[HAZE, 30, 340]} />
        <hemisphereLight args={["#ffe2cc", "#5a5f7a", 1.1]} />
        <ambientLight intensity={0.4} />
        <directionalLight position={[-8, 12, 6]} intensity={1.5} color="#ffc89a" />
        <Rig camZ={walkerZ - HEAD_DIST} />
        <City />
        <Monas p={[-95, 0, walkerZ + 230]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, walkerZ]} scale={1 - hop * 0.3}>
          <circleGeometry args={[0.7, 24]} />
          <meshBasicMaterial color="#000000" transparent opacity={0.2} />
        </mesh>
      </ThreeCanvas>
    </div>
  );
};
