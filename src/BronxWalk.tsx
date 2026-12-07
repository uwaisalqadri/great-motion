import { ThreeCanvas } from "@remotion/three";
import { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Block, Box, HEAD_DIST, Rig, SPEED, WALKER_Z0, facade, stripe } from "./JakartaWalk";
import { Flat, rand } from "./ParkWalk";

type V3 = [number, number, number];

const FROM = 340;
const TO = -215;
const LEN = FROM - TO;
const MID = (FROM + TO) / 2;
const SKY = "linear-gradient(180deg, #0b0d1e 0%, #1c1733 30%, #3a2440 46%, #6a3a2e 52%, #6a3a2e 100%)";
const HAZE = "#2c2032";
const BRICK = ["#6e3326", "#7d3c2b", "#5b2a22", "#8a4b36", "#4a2620"];
const AWNING = ["#b3262b", "#1f7a3e", "#e0a91f", "#2a55b8", "#c2462a"];
const STEEL = "#3a4a3d";
const EL_X = 12;
const TRAIN_V = 1.2;
const TRAINS = [205, 1000];
const STEAM = [60, 125, 30, -40, -110, -170];

const graffiti = (seed: number) => {
  const r = rand(seed);
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 192;
  const g = c.getContext("2d")!;
  const colors = ["#ff3fa4", "#3fd0ff", "#ffe14d", "#7cff5c", "#ff7a2f", "#b07cff"];
  g.lineCap = "round";
  g.lineJoin = "round";
  for (let k = 0; k < 4; k++) {
    const pts = Array.from({ length: 6 }, (_, i) => [40 + i * 85 + r() * 30, 40 + r() * 110]);
    for (const [w, col] of [[34, "#111"], [22, colors[Math.floor(r() * colors.length)]]] as [number, string][]) {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
      g.stroke();
    }
  }
  for (let k = 0; k < 7; k++) {
    g.fillStyle = colors[Math.floor(r() * colors.length)];
    g.fillRect(30 + r() * 450, 120 + r() * 30, 5, 18 + r() * 40);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

const Tenement: React.FC<Block & { side: number; awning: string; escape: boolean; shutter: boolean; tag?: THREE.Texture; mural?: THREE.Texture }> = ({ side, awning, escape, shutter, tag, mural, ...b }) => {
  const [w, h, d] = b.size;
  const face = b.p[0] - side * (w / 2);
  const floors = Math.floor((h - 4) / 3);
  return (
    <group>
      <Box {...b} />
      <mesh position={[face + side * 0.25, 1.8, b.p[2]]}>
        <boxGeometry args={[0.5, 3.6, d * 0.9]} />
        <Flat color="#17151c" />
      </mesh>
      <mesh position={[face + side * 0.51, 1.65, b.p[2]]} rotation={[0, (-side * Math.PI) / 2, 0]}>
        <planeGeometry args={[d * 0.72, 2.5]} />
        {shutter ? <meshLambertMaterial color="#5c5f66" /> : <meshBasicMaterial color="#f2b866" />}
      </mesh>
      <mesh position={[face + side * 0.8, 3.75, b.p[2]]} rotation={[0, 0, side * 0.35]}>
        <boxGeometry args={[1.7, 0.12, d * 0.85]} />
        <Flat color={awning} />
      </mesh>
      <mesh position={[b.p[0], h + 0.3, b.p[2]]}>
        <boxGeometry args={[w + 0.6, 0.6, d + 0.2]} />
        <Flat color="#2a1a16" />
      </mesh>
      {mural && (
        <mesh position={[b.p[0], 3, b.p[2] - d / 2 - 0.02]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[w * 0.9, 5]} />
          <meshLambertMaterial map={mural} transparent emissive="#ffffff" emissiveMap={mural} emissiveIntensity={0.35} />
        </mesh>
      )}
      {shutter && tag && (
        <mesh position={[face + side * 0.53, 1.65, b.p[2]]} rotation={[0, (-side * Math.PI) / 2, 0]}>
          <planeGeometry args={[d * 0.72, 2.5]} />
          <meshLambertMaterial map={tag} transparent />
        </mesh>
      )}
      {escape &&
        Array.from({ length: floors }, (_, f) => {
          const y = 6.6 + f * 3;
          const ew = Math.min(d * 0.6, 5);
          return (
            <group key={f} position={[face + side * 0.6, y, b.p[2]]}>
              <mesh>
                <boxGeometry args={[1.2, 0.08, ew]} />
                <Flat color="#141417" />
              </mesh>
              <mesh position={[side * 0.6, 0.45, 0]}>
                <boxGeometry args={[0.05, 0.85, ew]} />
                <Flat color="#141417" />
              </mesh>
              {f < floors - 1 && (
                <mesh position={[0, 1.5, 0]} rotation={[0.8, 0, 0]}>
                  <boxGeometry args={[0.5, 0.06, 3.6]} />
                  <Flat color="#141417" />
                </mesh>
              )}
            </group>
          );
        })}
    </group>
  );
};

const Lamp: React.FC<{ z: number }> = ({ z }) => (
  <group position={[-9.6, 0, z]}>
    <mesh position={[0, 3.8, 0]}>
      <cylinderGeometry args={[0.09, 0.13, 7.6, 6]} />
      <Flat color="#2b2e36" />
    </mesh>
    <mesh position={[1.1, 7.5, 0]}>
      <boxGeometry args={[2.2, 0.1, 0.12]} />
      <Flat color="#2b2e36" />
    </mesh>
    <mesh position={[2.1, 7.35, 0]}>
      <boxGeometry args={[0.7, 0.2, 0.4]} />
      <meshBasicMaterial color="#ffb24f" />
    </mesh>
  </group>
);

const Car: React.FC<{ p: V3; c: string }> = ({ p, c }) => (
  <group position={p}>
    <mesh position={[0, 0.7, 0]}>
      <boxGeometry args={[1.9, 0.8, 4.4]} />
      <Flat color={c} />
    </mesh>
    <mesh position={[0, 1.35, -0.2]}>
      <boxGeometry args={[1.7, 0.6, 2.4]} />
      <meshLambertMaterial color="#1a1d26" />
    </mesh>
  </group>
);

const El: React.FC = () => (
  <group>
    {Array.from({ length: Math.ceil(LEN / 10) }, (_, i) => FROM - i * 10).flatMap((z) =>
      [EL_X - 1.4, EL_X + 3].map((x) => (
        <mesh key={`${x}${z}`} position={[x, 3.1, z]}>
          <boxGeometry args={[0.45, 6.2, 0.45]} />
          <Flat color={STEEL} />
        </mesh>
      )),
    )}
    <mesh position={[EL_X + 0.85, 6.6, MID]}>
      <boxGeometry args={[4.9, 0.8, LEN]} />
      <Flat color={STEEL} />
    </mesh>
    {[EL_X - 1.55, EL_X + 3.25].map((x) => (
      <mesh key={x} position={[x, 7.35, MID]}>
        <boxGeometry args={[0.15, 0.7, LEN]} />
        <Flat color="#2c3a2f" />
      </mesh>
    ))}
  </group>
);

const Train: React.FC<{ front: number }> = ({ front }) => (
  <group>
    {Array.from({ length: 5 }, (_, k) => {
      const z = front + 7 + k * 14.4;
      return (
        <group key={k} position={[EL_X, 8.6, z]}>
          <mesh>
            <boxGeometry args={[3.2, 2.9, 14]} />
            <meshLambertMaterial color="#aeb4bf" />
          </mesh>
          <mesh position={[-1.62, 0.3, 0]}>
            <boxGeometry args={[0.04, 0.8, 12.6]} />
            <meshLambertMaterial color="#20232b" emissive="#fff2c8" emissiveIntensity={0.9} />
          </mesh>
          <mesh position={[0, -0.9, 0]}>
            <boxGeometry args={[3.25, 0.25, 14]} />
            <Flat color="#5a1d2a" />
          </mesh>
        </group>
      );
    })}
  </group>
);

const Steam: React.FC<{ p: V3; frame: number }> = ({ p, frame }) => (
  <group position={p}>
    {Array.from({ length: 6 }, (_, i) => {
      const t = ((frame / 90 + i / 6) % 1 + 1) % 1;
      return (
        <mesh key={i} position={[Math.sin(i * 2.1 + frame / 40) * 0.3 * t, t * 4.2, 0]} scale={0.4 + t * 1.3}>
          <icosahedronGeometry args={[1, 1]} />
          <meshBasicMaterial color="#d9d4e6" transparent opacity={0.22 * (1 - t)} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

const City: React.FC = () => {
  const items = useMemo(() => {
    const r = rand(29);
    const tags = [11, 12, 13].map(graffiti);
    const blocks: (Block & { side: number; awning: string; escape: boolean; shutter: boolean; tag?: THREE.Texture; mural?: THREE.Texture })[] = [];
    for (const side of [-1, 1]) {
      const face = side * (side > 0 ? 16 : 14);
      for (let z = FROM; z > TO; ) {
        const d = 7 + r() * 5;
        const h = 14 + r() * 8;
        const w = 12;
        const [map, glow] = facade(r, Math.max(3, Math.round(d / 2.2)), Math.round(h / 3), "#2a3140", BRICK[Math.floor(r() * BRICK.length)], 0.32);
        blocks.push({
          p: [face + (side * w) / 2, h / 2, z - d / 2],
          size: [w, h, d],
          map,
          glow,
          side,
          awning: AWNING[Math.floor(r() * AWNING.length)],
          escape: r() < 0.55,
          shutter: r() < 0.45,
          tag: r() < 0.75 ? tags[Math.floor(r() * tags.length)] : undefined,
        });
        const alley = r() < 0.22;
        if (alley) blocks[blocks.length - 1].mural = tags[Math.floor(r() * tags.length)];
        z -= d + (alley ? 4 + r() * 3 : 0.1);
      }
    }
    const cars = [];
    for (let z = FROM; z > TO; z -= 9 + r() * 10)
      cars.push({ p: [(r() < 0.5 ? -1 : 1) * 7.6, 0, z] as V3, c: ["#1d2a44", "#5e1a1a", "#d9b12a", "#2a2a2e", "#47504f"][Math.floor(r() * 5)] });
    const hydrants: V3[] = [];
    for (let z = FROM; z > TO; z -= 35 + r() * 20) hydrants.push([(r() < 0.5 ? -1 : 1) * 9.8, 0.15, z]);
    const bags: V3[] = [];
    for (let z = FROM; z > TO; z -= 6 + r() * 14) bags.push([(r() < 0.5 ? -1 : 1) * (10 + r() * 2.5), 0.45, z]);
    return { blocks, cars, hydrants, bags };
  }, []);
  const tex = useMemo(() => ({ lines: stripe("#e0b23a", "#26262c", LEN / 6), walk: stripe("#5b5a60", "#4f4e54", LEN / 2) }), []);

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, MID]}>
        <planeGeometry args={[400, LEN + 200]} />
        <meshLambertMaterial color="#1e1b21" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, MID]}>
        <planeGeometry args={[20, LEN]} />
        <meshLambertMaterial color="#26262c" />
      </mesh>
      {[-0.15, 0.15].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.01, MID]}>
          <planeGeometry args={[0.12, LEN]} />
          <meshLambertMaterial map={tex.lines} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (side > 0 ? 13 : 12), 0.075, MID]}>
          <boxGeometry args={[side > 0 ? 6 : 4, 0.15, LEN]} />
          <meshLambertMaterial map={tex.walk} />
        </mesh>
      ))}
      {items.blocks.map((b, i) => (
        <Tenement key={i} {...b} />
      ))}
      {Array.from({ length: Math.ceil(LEN / 24) }, (_, i) => (
        <Lamp key={i} z={FROM - i * 24} />
      ))}
      {items.cars.map((c, i) => (
        <Car key={i} {...c} />
      ))}
      {items.hydrants.map((p, i) => (
        <mesh key={i} position={p}>
          <cylinderGeometry args={[0.18, 0.22, 0.8, 8]} />
          <Flat color="#c4262b" />
        </mesh>
      ))}
      {items.bags.map((p, i) => (
        <mesh key={i} position={p} scale={[0.55, 0.45, 0.5]}>
          <icosahedronGeometry args={[1, 0]} />
          <meshLambertMaterial color="#121214" flatShading />
        </mesh>
      ))}
      <El />
    </>
  );
};

export const BronxStreet: React.FC<{ hop: number; width: number; height: number }> = ({ hop, width, height }) => {
  const frame = Math.floor(useCurrentFrame() / 2) * 2;
  const walkerZ = WALKER_Z0 - frame * SPEED;
  const camZ = walkerZ - HEAD_DIST;
  return (
    <div style={{ width, height, background: SKY }}>
      <ThreeCanvas width={width} height={height} flat camera={{ fov: 50, near: 0.1, far: 600 }}>
        <fog attach="fog" args={[HAZE, 25, 220]} />
        <hemisphereLight args={["#5a6aa8", "#1a1210", 0.55]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[6, 14, 4]} intensity={0.5} color="#8fa6ff" />
        <directionalLight position={[-6, 6, -10]} intensity={0.9} color="#ffad5c" />
        <Rig camZ={camZ} />
        <City />
        {TRAINS.map((arrive) => (
          <Train key={arrive} front={camZ - (frame - arrive) * TRAIN_V - (arrive - frame) * SPEED} />
        ))}
        {STEAM.map((z, i) => (
          <Steam key={z} p={[i % 2 ? 3.2 : -3.2, 0, z]} frame={frame} />
        ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, walkerZ]} scale={1 - hop * 0.3}>
          <circleGeometry args={[0.7, 24]} />
          <meshBasicMaterial color="#000000" transparent opacity={0.3} />
        </mesh>
      </ThreeCanvas>
    </div>
  );
};
