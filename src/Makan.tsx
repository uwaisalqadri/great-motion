import { AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Ball, Box, Cyl, Floor, Guy, Outfit, Pose, PsxCanvas, psx, useRand } from "./Psx";
import { Lyric, Move, useLyrics } from "./SamaPanjang";
import { Amp, clamp, ease, punch, Rings, walk } from "./DiskoNeraka";
import { Glint, Gold, orbit as swing } from "./MySwag";
import ENV from "./makanEnv.json";
import WORDS from "./makanWords.json";

export const MAKAN_FRAMES = ENV.env.length;
const FPS = 30;
const END = MAKAN_FRAMES / FPS;

type V3 = [number, number, number];
type SceneProps = { f: number; d: number; t: number };

const SKIN = "#ecc9ad";
const HOOD: Outfit = { hair: "curls", cap: "#22305f", snapback: true, glasses: "none", chinBeard: true, baggy: true, skin: SKIN, top: "#5b3fa0", topTex: "noise", pants: "#ecebe6", pantsTex: "noise", shoe: "#f2f2ee", sole: "#e0e0dc" };
const TEE: Outfit = { ...HOOD, cap: "#c0392f", top: "#2f55b0", sole: "#2f6a4a" };
const WHITE: Outfit = { ...HOOD, cap: "#d9622b", top: "#f1eee6", chain: "#c9a66b" };
const IKAT: Outfit = { ...HOOD, cap: "#141416", top: "#f1eee6" };
const ELDER: Outfit = { hair: "slick", cap: "#a8703a", glasses: "none", skin: "#8a5a3c", top: "#f2f0ea", pants: "#1e2130", pantsTex: "plaid", shoe: "#1a1a1c", sole: "#2a2a2c" };
const RICH: Outfit = { hair: "slick", glasses: "round", earring: "#e8bf45", chain: "#e8bf45", top: "#1c1c22", inner: "#f1eee6", pants: "#1c1c22", shoe: "#0e0e10", sole: "#2a2a2c" };

const HAIRS = ["slick", "mop", "curls", "long"] as const;
const GLASSES = ["none", "none", "round", "shades", "none", "rect"] as const;
const CAPS = ["#1c1c22", "#c0392f", "#2f6a4a", "#e8bf45", "#f0eee8", "#2f55b0"];
const TOPS = ["#e46b2b", "#2d4fa3", "#f1eee6", "#19191c", "#5f9a5a", "#d98aa0", "#8a7a5c", "#b8352c", "#e8d27a", "#5d6b7a", "#7a3f8c", "#3fa0a0"];
const BOTTOMS = ["#2b3140", "#18181c", "#6b6650", "#e9e7e1", "#4a4a40", "#3a4a6a", "#7a5a3a"];
const SHOES = ["#f2f2ee", "#141416", "#b8352c", "#e8d27a"];
const SKINS = ["#a06d50", "#c48d68", "#8a5a3c", "#e0b896", "#b47e5e", "#6e4630"];
const crowd = (i: number): Outfit => ({
  hair: HAIRS[(i * 3) % 4],
  cap: i % 3 === 0 ? CAPS[(i * 5) % CAPS.length] : undefined,
  snapback: i % 6 === 0,
  glasses: GLASSES[(i * 5) % GLASSES.length],
  goatee: i % 4 === 3,
  earring: i % 5 === 1 ? "#e8bf45" : undefined,
  top: TOPS[(i * 7) % TOPS.length],
  topTex: i % 4 === 1 ? "plaid" : "noise",
  inner: i % 5 === 2 ? "#f1eee6" : undefined,
  pants: BOTTOMS[(i * 3) % BOTTOMS.length],
  pantsTex: i % 3 === 1 ? "denim" : "noise",
  baggy: i % 2 === 0,
  shoe: SHOES[(i * 3) % SHOES.length],
  sole: i % 2 ? "#e0e0dc" : "#2a2a2c",
  chain: i % 7 === 4 ? "#d6d9de" : undefined,
  skin: SKINS[(i * 5) % SKINS.length],
});
const HEADCLOTH = ["#a8703a", "#8c4a2a", "#c9a24a", "#7a3a2a", "#b5793a"];
const SARONG = ["#1e2130", "#2a1e30", "#1e2a24", "#30201a", "#16182a"];
const elder = (i: number): Outfit => ({ ...ELDER, cap: HEADCLOTH[(i * 3) % 5], pants: SARONG[(i * 2) % 5], skin: SKINS[[2, 0, 5, 4, 2, 0][i % 6]], goatee: i % 3 === 1, chain: i % 4 === 2 ? "#d9622b" : undefined });

type Cam = { position: V3; fov: number; target: V3 };
const SP_REACH = 7.5 * Math.tan((24 * Math.PI) / 180);
const orbit = (c: Cam, _ang?: number, _push?: number, _rise?: number): Cam => {
  const [x, y, z] = c.position;
  const [tx, ty, tz] = c.target;
  const d = Math.hypot(x - tx, y - ty, z - tz);
  const k = SP_REACH / Math.tan((c.fov * Math.PI) / 360) / d;
  return { ...c, position: [tx + (x - tx) * k, ty + (y - ty) * k, tz + (z - tz) * k] };
};
const close = (c: Cam, _ang?: number, _push?: number, _rise?: number) => swing(c, 0, 0);

const SKY = "linear-gradient(#3f7fd6, #9cc4ee)";
const TEAL_SKY = "linear-gradient(#7fbfa6, #d2e8d8)";
const BRIGHT_SKY = "linear-gradient(#6aa8ee, #cfe6fb)";
const BRIGHT = "saturate(1.08) contrast(1.06) brightness(1.18)";
const LOOK = "saturate(1.05) contrast(1.14) brightness(1.04)";
const WARM = "linear-gradient(rgba(255,190,110,0.45), rgba(150,70,20,0.4))";
const TEALT = "linear-gradient(rgba(90,170,150,0.45), rgba(30,80,70,0.4))";

const THINK: Pose = { armR: [-2.0, -0.5, -2.2], armL: [-0.3, 0.1, -0.4] };
const CLASP: Pose = { armL: [-0.45, -0.1, -1.1], armR: [-0.45, -0.1, -1.1] };
const POINT_UP: Pose = { armR: [-3.0, 0.15, 0], armL: [0, 0.2, 0] };
const CROSS_ARMS: Pose = { armL: [-0.35, -0.25, -1.55], armR: [-0.3, -0.25, -1.62] };
const SIT: Pose = { y: 0.13, legL: [-1.45, 1.45], legR: [-1.45, 1.45], armL: [-0.7, 0.15, -0.7], armR: [-0.7, 0.15, -0.7] };

const Lot: React.FC = () => (
  <>
    <Floor c="#bdbcb6" />
    <Box s={[24, 2.4, 0.2]} p={[0, 1.2, -4]} c="#151618" />
    <Box s={[24, 0.5, 0.25]} p={[0, 2.65, -4.1]} c="#b08a6a" />
    {Array.from({ length: 16 }, (_, i) => (
      <Box key={i} s={[0.06, 0.6, 0.06]} p={[-9 + i * 1.2, 3.0, -3.9]} c="#151618" />
    ))}
  </>
);

const Field: React.FC = () => {
  const r = useRand(7, 120);
  return (
    <>
      <Floor c="#5c9a3e" />
      {Array.from({ length: 40 }, (_, i) => (
        <mesh key={i} position={[(r[i] - 0.5) * 8, 0.06, (r[i + 40] - 0.5) * 6 - 0.5]} rotation={[0, r[i + 80] * 3, 0]} material={psx(i % 3 ? "#4e8a34" : "#6fae48")}>
          <coneGeometry args={[0.05, 0.14, 4]} />
        </mesh>
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <Ball key={`f${i}`} rad={0.035} p={[(r[i + 10] - 0.5) * 6, 0.05, (r[i + 50] - 0.5) * 4]} c={i % 2 ? "#f2f2ee" : "#f2c230"} />
      ))}
      {[[-6, -9, 4], [3, -12, 6], [10, -10, 5]].map(([x, z, h], i) => (
        <Ball key={`h${i}`} rad={h} s={[2.2, 0.5, 1]} p={[x, -h * 0.15, z]} c="#4e8a34" />
      ))}
      {[[-3.5, -5], [4.5, -6.5], [-1, -8]].map(([x, z], i) => (
        <group key={`t${i}`} position={[x, 0, z]}>
          <Cyl top={0.12} bot={0.16} h={1.4} p={[0, 0.7, 0]} c="#6e4428" />
          <Ball rad={0.9} s={[1, 1.1, 1]} p={[0, 1.9, 0]} c="#3e7a2c" />
        </group>
      ))}
    </>
  );
};

const Promenade: React.FC<{ shift?: number }> = ({ shift = 0 }) => (
  <>
    <Floor c="#8a7560" size={16} />
    <Box s={[60, 0.1, 40]} p={[0, -0.08, -24]} c="#86aba2" />
    {Array.from({ length: 14 }, (_, i) => {
      const z = ((i * 1.6 + shift) % 22.4) - 18;
      return <Box key={i} s={[0.08, 1.0, 0.08]} p={[-3.2, 0.5, z]} c="#2a2a2c" />;
    })}
    <Box s={[0.05, 0.05, 30]} p={[-3.2, 1.0, -6]} c="#2a2a2c" />
    {Array.from({ length: 8 }, (_, i) => (
      <Box key={`r${i}`} s={[0.08, 1.0, 0.08]} p={[-6 + i * 1.6, 0.5, -7.8]} c="#2a2a2c" />
    ))}
    <Box s={[14, 0.05, 0.05]} p={[0, 1.0, -7.8]} c="#2a2a2c" />
  </>
);

const Truss: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    {[-0.3, 0.3].map((x) => [-0.3, 0.3].map((z) => <Box key={`${x}${z}`} s={[0.06, 5, 0.06]} p={[x, 2.5, z]} c="#1c1c1e" />))}
    {Array.from({ length: 8 }, (_, i) => (
      <Box key={i} s={[0.05, 0.85, 0.05]} p={[0, 0.3 + i * 0.6, 0.3]} r={[0, 0, i % 2 ? 0.8 : -0.8]} c="#1c1c1e" />
    ))}
  </group>
);

const DiningRoom: React.FC<{ dim?: boolean }> = ({ dim }) => (
  <>
    <Floor c="#6e4a30" />
    <Box s={[14, 5, 0.3]} p={[0, 2.5, -3.2]} c={dim ? "#5a4a3a" : "#d9c7a6"} />
    <Box s={[0.3, 5, 10]} p={[-4.2, 2.5, 0]} c={dim ? "#4e4032" : "#cdbb9a"} />
    <Box s={[1.8, 1.4, 0.1]} p={[2.2, 2.2, -3.0]} c="#2a3a50" e={0.2} />
    <Box s={[1.9, 0.08, 0.14]} p={[2.2, 2.2, -2.95]} c="#4a3020" />
    <Box s={[0.08, 1.5, 0.14]} p={[2.2, 2.2, -2.95]} c="#4a3020" />
  </>
);

const NightGround: React.FC = () => (
  <>
    <Floor c="#2a2622" />
    <pointLight position={[0, 4.5, 2.5]} intensity={16} distance={10} color="#fff1d6" />
  </>
);

const Elders: React.FC<{ f: number; z?: number }> = ({ f, z = -1.4 }) => (
  <>
    {[-3.2, -2.4, -1.6, -0.8, 0.8, 1.6, 2.4, 3.2].map((x, i) => (
      <Guy key={i} o={elder(i)} pose={{ ...CLASP, x, z: z - Math.abs(x) * 0.25, yaw: -x * 0.08, headYaw: Math.sin(f / 30 + i) * 0.05 }} />
    ))}
    {[-2.8, -2.0, -1.2, -0.4, 0.4, 1.2, 2.0, 2.8].map((x, i) => (
      <Guy key={`b${i}`} o={elder(i + 8)} pose={{ ...CLASP, x, z: z - 1.0 - Math.abs(x) * 0.25, yaw: -x * 0.08, headYaw: Math.sin(f / 26 + i) * 0.05 }} />
    ))}
  </>
);

const Scarf: React.FC = () => (
  <group>
    <Box s={[0.66, 0.1, 0.62]} p={[0, 2.18, -0.02]} c="#2a2230" t="plaid" />
    <Box s={[0.1, 0.95, 0.5]} p={[-0.34, 1.75, -0.02]} c="#2a2230" t="plaid" />
    <Box s={[0.1, 0.95, 0.5]} p={[0.34, 1.75, -0.02]} c="#2a2230" t="plaid" />
    <Box s={[0.15, 0.95, 0.05]} p={[-0.2, 1.05, 0.24]} c="#3a2a40" t="plaid" />
    <Box s={[0.15, 0.95, 0.05]} p={[0.2, 1.05, 0.24]} c="#3a2a40" t="plaid" />
  </group>
);

const Bird: React.FC<{ p: V3; yaw?: number; flap: number; peck?: number; s?: number }> = ({ p, yaw = 0, flap, peck = 0, s = 1 }) => (
  <group position={p} rotation={[0, yaw, 0]} scale={s}>
    <Ball rad={0.22} s={[0.8, 0.8, 1.3]} p={[0, 0.3, 0]} c="#5a3c2a" />
    <group position={[0, 0.48, 0.24]} rotation={[peck * 0.9, 0, 0]}>
      <Ball rad={0.13} c="#4a2e20" />
      <Box s={[0.05, 0.05, 0.16]} p={[0, -0.02, 0.15]} c="#e8a030" />
    </group>
    <Box s={[0.45, 0.04, 0.22]} p={[-0.25, 0.36, 0]} r={[0, 0, -flap]} c="#3e2a1e" />
    <Box s={[0.45, 0.04, 0.22]} p={[0.25, 0.36, 0]} r={[0, 0, flap]} c="#3e2a1e" />
    <Box s={[0.02, 0.15, 0.02]} p={[-0.06, 0.08, 0]} c="#e8a030" />
    <Box s={[0.02, 0.15, 0.02]} p={[0.06, 0.08, 0]} c="#e8a030" />
  </group>
);

const Worm: React.FC<{ p: V3; f: number; up?: number; s?: number; shades?: boolean }> = ({ p, f, up = 0, s = 1, shades }) => (
  <group position={p} scale={s}>
    {Array.from({ length: 5 }, (_, i) => (
      <Ball key={i} rad={0.07} p={[Math.sin(f * 0.3 + i) * 0.03 * (1 - up), i * 0.1 * (0.4 + up), Math.cos(i + f * 0.2) * 0.02]} c={i === 4 ? "#e48a96" : "#d97888"} />
    ))}
    {shades ? <Box s={[0.13, 0.03, 0.02]} p={[0, 0.4 * (0.4 + up) + 0.02, 0.065]} c="#0b0b0d" /> : null}
  </group>
);

const Plate: React.FC<{ p: V3; food?: number; s?: number }> = ({ p, food = 1, s = 1 }) => (
  <group position={p} scale={s}>
    <Cyl top={0.32} bot={0.24} h={0.04} c="#f4f4f0" seg={12} />
    {food > 0 ? <Ball rad={0.16} s={[1, 0.6 * food, 1]} p={[-0.05, 0.05, 0]} c="#f6f4ec" /> : null}
    {food > 0 ? <Ball rad={0.08} s={[1.4, 0.7, 1]} p={[0.15, 0.06, 0.05]} c="#a8541e" /> : null}
  </group>
);

const Note: React.FC<{ p: V3; c?: string }> = ({ p, c = "#f2d16b" }) => (
  <group position={p}>
    <Ball rad={0.06} s={[1.3, 1, 0.6]} c={c} e={0.6} />
    <Box s={[0.02, 0.22, 0.02]} p={[0.07, 0.11, 0]} c={c} e={0.6} />
  </group>
);

const EarlyBird: React.FC<SceneProps> = ({ f, t }) => {
  const pecks = [0.55, 1.0, 1.5];
  const peck = pecks.reduce((s, a) => s + punch(t, a, 0.25), 0);
  const up = ease(t, 1.5, 1.9);
  return (
    <PsxCanvas bg={BRIGHT_SKY} light={1.35} grade={BRIGHT} fog={[12, 40]} camera={close({ position: [1.2, 0.5, 3.0], fov: 46, target: [0, 0.6, 0] }, ease(t, 0, 2, -0.5, 0.4), ease(t, 0, 2, 0, 0.25), ease(t, 0, 2, 0.4, 0))}>
      <Field />
      <Bird p={[-0.1, 0, 0.3]} yaw={Math.PI / 2} flap={Math.abs(Math.sin(f * 0.6)) * 0.3} peck={peck} s={1.2} />
      <Worm p={[0.42, 0, 0.3]} f={f} up={up} />
      <Guy o={HOOD} pose={{ x: 1.6, z: -1.2, yaw: -0.5, headPitch: 0.35, armL: [-0.3, 0.1, -0.5], armR: [-0.3, 0.1, -0.5] }} />
    </PsxCanvas>
  );
};

const WormWatch: React.FC<SceneProps> = ({ f, t }) => {
  const look = Math.sin(t * 5) * 0.6;
  const shadow = interpolate(t, [2.4, 3.3], [-3, 3], clamp);
  return (
    <PsxCanvas bg={BRIGHT_SKY} light={1.35} grade={BRIGHT} fog={[10, 34]} camera={close({ position: [0, 0.6, 2.6], fov: 42, target: [0, 0.35, 0] }, ease(t, 2, 3.47, 0.5, -0.3), ease(t, 2, 3.47, 0, 0.2))}>
      <Field />
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} material={psx("#c9302c", 0.3)}>
        <ringGeometry args={[0.7, 0.8, 16]} />
      </mesh>
      <group rotation={[0, look, 0]}>
        <Worm p={[0, 0, 0]} f={f} up={1} s={1.4} shades />
      </group>
      <mesh position={[shadow, 0.015, -0.3]} rotation={[-Math.PI / 2, 0, 0]} material={psx("#1a1a1c", 0, "noise")}>
        <circleGeometry args={[0.45, 8]} />
      </mesh>
    </PsxCanvas>
  );
};

const Dodge: React.FC<SceneProps> = ({ f, t }) => {
  const dive = ease(t, 3.6, 4.15);
  const rise = ease(t, 4.5, 5.2);
  const dodge = ease(t, 4.0, 4.2);
  const crawl = Math.max(0, t - 4.7) * 0.55;
  const wx = dodge * 0.45 + crawl;
  const inch = Math.abs(Math.sin(f * 0.35)) * (t > 4.7 ? 1 : 0);
  const stab = punch(t, 4.15, 0.4);
  return (
    <PsxCanvas bg={BRIGHT_SKY} light={1.35} grade={BRIGHT} fog={[10, 34]} camera={close({ position: [0.4 + wx, 0.8, 2.8], fov: 46, target: [0.3 + wx, 0.35, 0] }, ease(t, 3.47, 6, 0.4, -0.3), ease(t, 4.0, 4.3, 0, 0.2) + stab * 0.08)}>
      <Field />
      <Bird p={[interpolate(dive, [0, 1], [-1.6, 0.05]) + rise * 1.8, interpolate(dive, [0, 1], [3.2, 0.05]) + rise * 2.6, 0]} yaw={Math.PI / 2} flap={Math.sin(f * 0.9) * (0.3 + rise * 0.5)} peck={stab * 1.2 + (dive > 0.9 && rise < 0.1 ? 0.6 : 0)} s={1.3} />
      {stab > 0
        ? Array.from({ length: 6 }, (_, i) => <Box key={i} s={[0.05, 0.05, 0.05]} p={[0.25 + Math.cos(i) * (1 - stab) * 0.35, 0.05 + (1 - stab) * 0.25 * Math.abs(Math.sin(i * 2)), Math.sin(i) * (1 - stab) * 0.35]} c="#8a8478" />)
        : null}
      <group position={[0.25 + wx, 0, 0.05]} rotation={[0, 0, -dodge * 0.5 * (1 - ease(t, 4.4, 4.7))]}>
        <group rotation={[0, -Math.PI / 2, 0]}>
          {Array.from({ length: 6 }, (_, i) => (
            <Ball key={i} rad={0.07} p={[0, 0.07 + Math.sin((i / 5) * Math.PI) * inch * 0.12 + (i === 5 ? 0.06 : 0), -i * 0.1 * (1 - inch * 0.25)]} c={i === 5 ? "#e48a96" : "#d97888"} />
          ))}
          <Box s={[0.13, 0.03, 0.02]} p={[0, 0.17 + inch * 0.0, -0.5 * (1 - inch * 0.25) - 0.065]} r={[0, Math.PI, 0]} c="#0b0b0d" />
        </group>
      </group>
    </PsxCanvas>
  );
};

const GENERAL: Outfit = { hair: "slick", glasses: "none", skin: "#d8b08c", top: "#7a1e1e", topTex: "noise", pants: "#2a1a14", pantsTex: "noise", baggy: true, shoe: "#141416", sole: "#2a2a2c" };

const Armor: React.FC = () => (
  <group>
    <Gold k="cyl" s={[0.62, 0.05, 0.62]} p={[0, 1.99, 0]} />
    <mesh position={[0, 2.14, 0]} material={psx("#c9a24a", 0.15)}>
      <coneGeometry args={[0.31, 0.32, 8]} />
    </mesh>
    <Ball rad={0.09} s={[0.7, 1.6, 0.7]} p={[0, 2.38, 0]} c="#c0231c" />
    <Gold s={[0.06, 0.24, 0.26]} p={[-0.3, 1.86, -0.02]} />
    <Gold s={[0.06, 0.24, 0.26]} p={[0.3, 1.86, -0.02]} />
    <Box s={[0.16, 0.34, 0.06]} p={[0, 1.5, 0.27]} c="#2a2624" />
    <Box s={[0.34, 0.03, 0.03]} p={[0, 1.69, 0.29]} r={[0, 0, 0]} c="#2a2624" />
    <Gold s={[0.62, 0.5, 0.08]} p={[0, 1.2, 0.2]} />
    {[1.33, 1.2, 1.07].map((y) => <Box key={y} s={[0.64, 0.02, 0.09]} p={[0, y, 0.21]} c="#7a5a1a" />)}
    <Gold s={[0.32, 0.1, 0.34]} p={[-0.43, 1.55, 0]} r={[0, 0, 0.35]} />
    <Gold s={[0.32, 0.1, 0.34]} p={[0.43, 1.55, 0]} r={[0, 0, -0.35]} />
    <Box s={[0.72, 0.36, 0.48]} p={[0, 0.72, 0.02]} c="#5a1414" />
    {[-0.22, 0, 0.22].map((x) => <Gold key={x} s={[0.18, 0.3, 0.03]} p={[x, 0.72, 0.27]} />)}
    <Box s={[0.78, 1.25, 0.04]} p={[0, 0.98, -0.27]} r={[-0.06, 0, 0]} c="#a8231c" />
  </group>
);

const Handshake: React.FC<SceneProps> = ({ f, t }) => {
  const shake = Math.sin(f * 0.7) * 0.12 * (t > 7.0 ? 1 : 0);
  const reach = ease(t, 6.75, 7.05);
  const hand: [number, number, number] = [-0.2 - reach * 1.1 + shake, -0.05, -0.25 * reach];
  return (
    <PsxCanvas bg={SKY} grade={LOOK} fog={[12, 40]} camera={orbit({ position: [0.2, 1.5, 4.4], fov: 48, target: [0, 1.25, -0.4] }, 0)}>
      <Lot />
      <Guy o={HOOD} pose={{ x: -0.48, z: -0.4, yaw: Math.PI / 2 - 0.5, armR: hand, armL: [0, 0.12, 0] }} />
      <Guy o={GENERAL} pose={{ x: 0.48, z: -0.4, yaw: -Math.PI / 2 + 0.5, armL: hand, armR: [0, 0.12, 0] }}>
        <Armor />
      </Guy>
      <Glint p={[0.5, 2.4, -0.1]} f={f} seed={2} size={0.35} />
    </PsxCanvas>
  );
};

const SunTzu: React.FC<SceneProps> = (props) => (props.t >= 6.6 ? <Handshake {...props} /> : <SunTzuChess {...props} />);

const SunTzuChess: React.FC<SceneProps> = ({ f, t }) => {
  const move = ease(t, 7.3, 7.6);
  const hit = punch(t, 7.44, 0.4);
  return (
    <PsxCanvas bg={SKY} grade={LOOK} fog={[10, 36]} camera={orbit({ position: [1.6, 1.9, 4.4], fov: 46, target: [0, 1.0, 0] }, ease(t, 6, 8.07, -0.6, 0.3), ease(t, 6, 8.07, 0, 0.2) + hit * 0.15)}>
      <Lot />
      <Box s={[0.9, 0.6, 0.9]} p={[0, 0.3, 0.5]} c="#9a7a52" />
      <Box s={[0.7, 0.03, 0.7]} p={[0, 0.615, 0.5]} c="#f0eee6" t="checker" />
      {[[-0.2, 0.3], [0.1, 0.6], [0.25, 0.4], [-0.15, 0.7]].map(([x, z], i) => (
        <Cyl key={i} top={0.03} bot={0.05} h={0.14} p={[x, 0.7, z]} c={i % 2 ? "#151518" : "#f2f2ee"} />
      ))}
      <Cyl top={0.05} bot={0.06} h={0.18} p={[interpolate(move, [0, 1], [0.0, -0.18]), 0.72 + Math.sin(move * Math.PI) * 0.2, interpolate(move, [0, 1], [0.25, 0.5])]} c="#151518" />
      <Cyl top={0.05} bot={0.05} h={0.6} p={[-0.6, 0.65, 0.4]} r={[0, 0, Math.PI / 2]} c="#e8dcb8" />
      <Guy o={HOOD} pose={{ ...SIT, ...(t < 7.25 ? THINK : { armR: [-1.3, 0.1, -0.4], armL: [-0.6, 0.1, -0.6] }), y: 0.13, z: -0.35, headPitch: 0.35 }} />
      <Box s={[0.6, 0.45, 0.6]} p={[0, 0.22, -0.4]} c="#7a6040" />
    </PsxCanvas>
  );
};

const OnAndOn: React.FC<SceneProps> = ({ f, t }) => (
  <PsxCanvas bg={TEAL_SKY} grade={LOOK} tint={TEALT} fog={[10, 30]} camera={orbit({ position: [0.6, 1.5, 4.0], fov: 52, target: [0, 1.3, 0] }, Math.sin(t * 2) * 0.35, 0, Math.sin(t * 3) * 0.2)}>
    <Promenade shift={(t - 8) * 3.2} />
    <Guy o={TEE} pose={{ ...walk(f * 0.4, 0.6), z: 0, yaw: 0, armL: [Math.sin(f * 0.4) * 0.3, 0.1, -0.2], armR: t > 8.85 && t < 9.35 ? [-1.75, -0.45, -2.35] : [-0.15, 0.18, -0.9] }}>
      <group position={t > 8.85 && t < 9.35 ? [-0.02, 1.64, 0.36] : [0.52, 0.8, 0.58]} rotation={[0, 0.5, 0]}>
        <Box s={[0.035, 0.035, 0.2]} c="#f4f1e8" />
        <Box s={[0.038, 0.038, 0.03]} p={[0, 0, 0.1]} c="#ff6a2a" e={1} />
      </group>
      {Array.from({ length: 6 }, (_, i) => {
        const k = (t - 9.35) * 1.2 - i * 0.12;
        return k > 0 && k < 1 ? <Ball key={i} rad={0.04 + k * 0.12} p={[0.2 + k * 0.55, 1.7 + k * 0.6, 0.45 + k * 0.1]} c="#d9dcdc" detail={1} /> : null;
      })}
    </Guy>
    {[1.3, 2.3, 1.8, 2.8, -1.5, -2.3].map((x, i) => {
      const toward = i % 2 === 0;
      const z = (((t - 8) * (toward ? 4.4 : 2.0) + i * 2.3) % 13) - 10;
      return <Guy key={i} o={crowd(i + 1)} pose={{ ...walk(f * 0.4 + i, 0.5), x, z, yaw: toward ? 0 : Math.PI }} />;
    })}
  </PsxCanvas>
);

const ZoneOut: React.FC<SceneProps> = ({ f, t }) => {
  const step = interpolate(t, [10.9, 11.7], [0, 1], clamp);
  const r = useRand(13, 20);
  return (
    <PsxCanvas bg={TEAL_SKY} grade={LOOK} tint={TEALT} fog={[10, 30]} camera={orbit({ position: [0, 3.6, 5.6], fov: 50, target: [0, 0.7, 0] }, ease(t, 9.83, 12.07, -0.4, 0.5), ease(t, 9.83, 12.07, 0, 0.25))}>
      <Promenade />
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} material={psx("#c9302c", 0.3)}>
        <ringGeometry args={[1.6, 1.75, 20]} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const outer = i >= 5;
        const a = outer ? ((i - 5) / 7) * Math.PI * 2 + 0.2 : (i / 5) * Math.PI * 2 + 0.4;
        const rad = outer ? 1.35 : 0.85;
        if (!outer && Math.sin(a) > 0.7) return null;
        return <Guy key={i} o={crowd(i + 10)} pose={{ x: Math.cos(a) * rad, z: Math.sin(a) * rad, yaw: -a - Math.PI / 2 + r[i % 20], headYaw: step * (Math.sin(a) > 0 ? 0.6 : -0.6) }} />;
      })}
      <Guy o={TEE} pose={{ ...(step > 0 && step < 1 ? walk(f * 0.4, 0.6) : {}), x: 0, z: interpolate(step, [0, 1], [0, 2.6]), yaw: 0 }} />
    </PsxCanvas>
  );
};

const CROWD_SPOTS: [number, number][] = [[2.3, -1.4], [2.4, -0.5], [2.2, 0.95], [3.1, -1.0], [3.45, 0.0], [3.1, 0.95], [3.9, -1.4], [4.05, -0.45], [3.9, 0.6], [4.7, -0.9], [4.7, 0.3]];

const Gig: React.FC<{ f: number; cheer?: number }> = ({ f, cheer = 1 }) => (
  <>
    <Promenade />
    <Truss p={[-1.6, 0, -1.6]} />
    <Box s={[4, 0.5, 2]} p={[-0.6, 0.25, -0.4]} c="#2a2a2c" />
    <Amp p={[-1.8, 0.5, -1.0]} />
    {[-1, -0.3, 0.4, 1.1].map((x) => <Box key={x} s={[0.06, 1.0, 1.8]} p={[1.3, 0.5, x - 0.1]} c="#9a9c98" />)}
    <Box s={[0.08, 0.06, 2.0]} p={[1.3, 1.0, 0.1]} c="#9a9c98" />
    <Cyl top={0.02} bot={0.02} h={1.3} p={[-0.2, 1.15, 0.2]} c="#111" />
    <Ball rad={0.07} p={[-0.2, 1.85, 0.2]} c="#2a2a2c" />
    <Guy o={crowd(30)} pose={{ x: -1.1, y: 0.5, z: -0.9, yaw: 0.9, armR: [-2.4, 0.2, -1.8], armL: [0, 0.6 + Math.sin(f * 0.3) * 0.4, 0], headYaw: Math.sin(f * 0.15) * 0.3 }} />
    {CROWD_SPOTS.map(([x, z], i) => (
      <Guy key={i} o={crowd(i + 80)} pose={{ x, y: Math.abs(Math.sin(f * 0.3 + i)) * 0.12 * cheer, z, yaw: -Math.PI / 2, armL: i % 2 ? [-2.7 * cheer, 0.3, -0.1] : [0, 0.2, 0], armR: i % 3 ? [-2.6 * cheer, -0.2, -0.2] : [0, 0.2, 0] }} />
    ))}
  </>
);

const Penonton: React.FC<SceneProps> = ({ f, t }) => {
  const yawn = punch(t, 12.9, 0.9);
  return (
    <PsxCanvas bg={TEAL_SKY} grade={LOOK} tint={TEALT} fog={[10, 30]} camera={orbit({ position: [-1.0, 1.7, 3.4], fov: 50, target: [2.0, 1.3, 0.1] })}>
      <Gig f={f} />
      <Guy o={TEE} pose={{ ...CROSS_ARMS, x: 1.75, z: 0.2, yaw: -Math.PI / 2, ...(yawn > 0 ? { armR: [-2.3, -0.3, -1.9] as V3 } : {}), headPitch: -0.15 - yawn * 0.3, headYaw: Math.sin(f * 0.06) * 0.15, lean: -0.05 }} />
    </PsxCanvas>
  );
};

const Barikade: React.FC<SceneProps> = ({ f, t }) => {
  const run = interpolate(t, [14.0, 14.9], [1.75, 0.2], clamp);
  const hop = Math.sin(interpolate(t, [14.3, 14.75], [0, Math.PI], clamp)) * 1.0;
  const grab = t > 15.2;
  return (
    <PsxCanvas bg={TEAL_SKY} grade={LOOK} tint={TEALT} fog={[10, 30]} camera={orbit({ position: [-2.6, 1.7, 3.0], fov: 54, target: [1.4, 1.3, -0.4] })}>
      <Gig f={f} />
      <Guy o={TEE} pose={{ ...(t < 14.9 ? walk(f * 0.6, 0.9) : {}), x: run, y: hop + (run < 1.2 ? 0.5 : 0), z: 0.2, yaw: -Math.PI / 2 + (grab ? 1.2 : 0), lean: hop * 0.3, armR: grab ? [-2.4, 0.2, -1.8] : undefined, armL: grab ? [-2.7, 0.3, -0.1] : undefined }} />
    </PsxCanvas>
  );
};

const PIRING_HITS = [16.07, 16.41, 16.74, 17.15, 17.64];
const pop = (t: number, at: number) => {
  const k = ease(t, at, at + 0.2);
  return [1 - k, k * (1 + 0.35 * Math.sin(k * Math.PI))];
};

const Drum: React.FC = () => (
  <group>
    <Cyl top={0.24} bot={0.24} h={0.3} p={[0, 0.15, 0]} c="#b8352c" seg={12} />
    <Cyl top={0.25} bot={0.25} h={0.02} p={[0, 0.31, 0]} c="#f4f1e8" seg={12} />
    <Gold k="cyl" s={[0.52, 0.03, 0.52]} p={[0, 0.3, 0]} />
    <Gold k="cyl" s={[0.52, 0.03, 0.52]} p={[0, 0.01, 0]} />
  </group>
);
const Guitar: React.FC = () => (
  <group rotation={[-Math.PI / 2 + 0.2, 0, 0.5]}>
    <Ball rad={0.16} s={[1, 1, 0.4]} p={[0, -0.05, 0]} c="#a8622a" />
    <Ball rad={0.12} s={[1, 1, 0.4]} p={[0, 0.16, 0]} c="#a8622a" />
    <Cyl top={0.04} bot={0.04} h={0.02} p={[0, 0.02, 0.07]} r={[Math.PI / 2, 0, 0]} c="#1a1a1c" />
    <Box s={[0.06, 0.4, 0.04]} p={[0, 0.46, 0]} c="#4a2e1a" />
    <Box s={[0.09, 0.1, 0.04]} p={[0, 0.7, 0]} c="#2a1a10" />
  </group>
);
const Trumpet: React.FC = () => (
  <group rotation={[0, 0.4, 0]}>
    <Gold k="cyl" s={[0.06, 0.5, 0.06]} p={[0, 0.08, 0]} r={[0, 0, Math.PI / 2]} />
    <mesh position={[0.3, 0.08, 0]} rotation={[0, 0, -Math.PI / 2]} material={psx("#e8bf45", 0.2)}>
      <coneGeometry args={[0.12, 0.16, 10, 1, true]} />
    </mesh>
    {[-0.06, 0, 0.06].map((x) => <Gold key={x} k="cyl" s={[0.03, 0.1, 0.03]} p={[x, 0.16, 0]} />)}
  </group>
);
const Maracas: React.FC = () => (
  <group>
    {[-0.1, 0.1].map((x, i) => (
      <group key={x} position={[x, 0.05, 0]} rotation={[0, 0, i ? -0.5 : 0.5]}>
        <Ball rad={0.09} s={[1, 1.2, 1]} p={[0, 0.2, 0]} c={i ? "#2fa05a" : "#e8a030"} />
        <Box s={[0.03, 0.2, 0.03]} c="#7a5a3a" />
      </group>
    ))}
  </group>
);

const Rice: React.FC = () => (
  <group>
    <Cyl top={0.26} bot={0.18} h={0.12} p={[0, 0.06, 0]} c="#d8d4c8" seg={12} />
    <mesh position={[0, 0.3, 0]} material={psx("#f6f4ec")}>
      <coneGeometry args={[0.2, 0.38, 10]} />
    </mesh>
  </group>
);
const Chicken: React.FC = () => (
  <group rotation={[0, 0.5, 0]}>
    <Plate p={[0, 0, 0]} food={0} />
    <Ball rad={0.15} s={[1.3, 0.8, 1]} p={[-0.04, 0.1, 0]} c="#b8622a" />
    <Cyl top={0.025} bot={0.025} h={0.16} p={[0.18, 0.1, 0]} r={[0, 0, Math.PI / 2]} c="#f4f1e8" />
    <Ball rad={0.04} p={[0.27, 0.1, 0]} c="#f4f1e8" />
  </group>
);
const Sate: React.FC = () => (
  <group rotation={[0, 0.4, 0]}>
    <Box s={[0.6, 0.015, 0.015]} p={[0, 0.08, 0]} c="#c9a66b" />
    {[-0.18, -0.06, 0.06, 0.18].map((x) => <Box key={x} s={[0.09, 0.08, 0.08]} p={[x, 0.08, 0]} c="#7a3a1a" />)}
    <Box s={[0.5, 0.02, 0.2]} p={[0, 0.02, 0]} c="#3a7a3a" />
  </group>
);
const Eggs: React.FC = () => (
  <group>
    {[-0.1, 0.1].map((x) => (
      <group key={x} position={[x, 0.02, 0]}>
        <Cyl top={0.1} bot={0.1} h={0.02} c="#f6f4ec" seg={9} />
        <Ball rad={0.045} s={[1, 0.6, 1]} p={[0, 0.02, 0]} c="#f2b51c" />
      </group>
    ))}
  </group>
);

const MORPHS = [
  { x: -0.36, z: -0.25, at: PIRING_HITS[0], A: Drum, B: Rice },
  { x: 0.36, z: -0.25, at: PIRING_HITS[1], A: Guitar, B: Chicken },
  { x: -0.36, z: 0.3, at: PIRING_HITS[2], A: Trumpet, B: Sate },
  { x: 0.36, z: 0.3, at: PIRING_HITS[3], A: Maracas, B: Eggs },
];

const Piring: React.FC<SceneProps> = ({ f, t }) => (
  <PsxCanvas bg="#2a1e16" light={0.9} grade={LOOK} tint={WARM} fog={[10, 26]} camera={close({ position: [0, 2.3, 3.0], fov: 52, target: [0, 0.9, 0] }, 0)}>
    <DiningRoom />
    <Box s={[2.4, 0.1, 1.2]} p={[0, 0.75, 0]} c="#f0e8d8" />
    {[-1.0, 1.0].map((x) => [-0.45, 0.45].map((z) => <Box key={`${x}${z}`} s={[0.08, 0.75, 0.08]} p={[x, 0.37, z]} c="#4a3020" />))}
    {MORPHS.map(({ x, z, at, A, B }, i) => {
      const [sa, sb] = pop(t, at);
      return (
        <group key={i} position={[x, 0.8, z]}>
          {sa > 0.01 ? <group scale={sa}><A /></group> : null}
          {sb > 0.01 ? <group scale={sb}><B /></group> : null}
          <Rings t={t} at={[at]} p={[0, 0.05, 0]} c="#f2d16b" size={0.12} />
          {t - at > 0 && t - at < 1.2 ? <Note p={[0.05, 0.4 + (t - at) * 0.8, 0]} /> : null}
          {sb > 0.5 ? <Glint p={[0.1, 0.4, 0.15]} f={f} seed={i} size={0.2} /> : null}
        </group>
      );
    })}
    <pointLight position={[0, 2.4, 1.2]} intensity={8} distance={5} color="#ffd9a0" />
  </PsxCanvas>
);

const MakanSendiri: React.FC<SceneProps> = ({ f, t }) => {
  const scoop = Math.abs(Math.sin(f * 0.25));
  return (
    <PsxCanvas bg="#2a1e16" light={0.9} grade={LOOK} tint={WARM} fog={[10, 28]} camera={orbit({ position: [2.6, 1.8, 3.6], fov: 50, target: [-0.6, 0.9, 0] }, ease(t, 18.03, 20.07, 0.3, -0.25), ease(t, 18.03, 20.07, 0, 0.3), ease(t, 18.03, 20.07, 0.3, -0.3))}>
      <DiningRoom />
      <Box s={[4.4, 0.1, 1.2]} p={[0, 0.75, 0]} c="#f0e8d8" />
      {[-1.8, 1.8].map((x) => [-0.5, 0.5].map((z) => <Box key={`${x}${z}`} s={[0.08, 0.75, 0.08]} p={[x, 0.37, z]} c="#4a3020" />))}
      {Array.from({ length: 7 }, (_, i) => <Plate key={i} p={[-1.4 + i * 0.5, 0.82, (i % 2) * 0.3 - 0.15]} s={0.9} />)}
      <group position={[0.4, 0.8, -0.05]}><Rice /></group>
      <group position={[-0.6, 0.8, 0.15]}><Chicken /></group>
      <group position={[1.2, 0.8, 0.2]}><Sate /></group>
      <group position={[-1.3, 0.8, -0.2]}><Eggs /></group>
      {[0.2, 1.3, -1.0].map((x, i) => <Gold key={i} k="cyl" s={[0.12, 0.3, 0.12]} p={[x, 0.95, -0.35]} />)}
      <Guy o={RICH} pose={{ ...SIT, x: -2.4, z: 0, yaw: Math.PI / 2, armR: [-1.2 - scoop * 0.5, 0.1, -1.2 + scoop * 0.6], armL: [-1.0, 0.1, -0.6], headPitch: 0.2 - scoop * 0.2 }} />
      <Box s={[0.6, 0.45, 0.6]} p={[-2.5, 0.22, 0]} c="#4a3020" />
      <Glint p={[0.2, 1.15, -0.3]} f={f} />
    </PsxCanvas>
  );
};

const TakPunyaNasi: React.FC<SceneProps> = ({ f, t }) => {
  const share = ease(t, 21.1, 21.7);
  return (
    <PsxCanvas bg="#141820" light={0.85} grade={LOOK} tint={WARM} fog={[10, 28]} camera={orbit({ position: [0, 1.5, 4.6], fov: 50, target: [0, 1.1, 0] }, ease(t, 20.07, 22.1, -0.45, 0.35), ease(t, 21.0, 21.6, 0, 0.25))}>
      <Floor c="#3a342c" />
      <Box s={[10, 3, 0.3]} p={[0, 1.5, -2.6]} c="#5a4a3a" />
      <Box s={[1.6, 1.1, 0.1]} p={[-2.2, 1.8, -2.4]} c="#ffd9a0" e={0.8} />
      <pointLight position={[0, 3, 2]} intensity={9} distance={7} color="#ffd9a0" />
      {[[-1.3, 0], [-0.45, 0], [-2.1, -0.6], [-0.9, -0.9], [-2.7, 0.2]].map(([x, z], i) => (
        <Guy key={i} o={{ ...crowd(i + 60), top: ["#8a7a5c", "#6b6650", "#7b7d84", "#5d6b7a", "#7a5a3a"][i], chain: undefined, earring: undefined, baggy: false }} pose={{ x, z, yaw: 0.4, headPitch: 0.2, armL: [-1.2, -0.2, -0.6], armR: [-1.2, -0.2, -0.6] }}>
          <Cyl top={0.2} bot={0.12} h={0.14} p={[0, 1.15, 0.72]} c="#c9c6bd" />
          {share > 0.5 ? <Ball rad={0.13} s={[1, 0.6 * share, 1]} p={[0, 1.24, 0.72]} c="#f6f4ec" /> : null}
        </Guy>
      ))}
      <Guy o={WHITE} pose={{ x: 1.2, z: 0.4, yaw: -0.8, armL: [-1.3, -0.1, -0.5], armR: [-1.3 - share * 0.3, -0.1, -0.5], lean: share * 0.15 }}>
        <Cyl top={0.3} bot={0.25} h={0.3} p={[0, 1.2, 0.8]} c="#8a8c90" seg={10} />
        <Ball rad={0.24} s={[1, 0.5, 1]} p={[0, 1.36, 0.8]} c="#f6f4ec" />
      </Guy>
    </PsxCanvas>
  );
};

const Rumi: React.FC<SceneProps> = ({ f, t }) => {
  const spin = f * 0.35;
  return (
    <PsxCanvas bg="#120c08" light={0.75} grade={LOOK} tint={WARM} fog={[10, 26]} camera={orbit({ position: [1.2, 1.6, 4.8], fov: 50, target: [0.2, 1.2, 0] }, ease(t, 22.1, 24.07, -0.7, 0.6), ease(t, 22.1, 24.07, 0, 0.2), ease(t, 22.1, 24.07, -0.3, 0.6))}>
      <DiningRoom dim />
      <group position={[-0.6, 0, -0.4]} rotation={[0, spin, 0]}>
        <Cyl top={0.2} bot={0.75 + Math.sin(f * 0.5) * 0.05} h={1.1} p={[0, 0.55, 0]} c="#f4f1e8" seg={10} />
        <Box s={[0.4, 0.6, 0.28]} p={[0, 1.35, 0]} c="#f4f1e8" />
        <Ball rad={0.16} p={[0, 1.8, 0]} c="#a06d50" />
        <Cyl top={0.08} bot={0.11} h={0.45} p={[0, 2.1, 0]} c="#7a5a3a" />
        <Box s={[1.4, 0.07, 0.07]} p={[0, 1.6, 0]} r={[0, 0, 0.35]} c="#f4f1e8" />
      </group>
      <Rings t={t} at={[22.3, 23.1, 23.66]} p={[-0.6, 0.05, -0.4]} c="#f2d16b" size={2.4} />
      <Guy o={WHITE} pose={{ ...SIT, x: 1.0, z: 0.4, yaw: -0.9, armL: [-0.9, 0.1, -1.2], armR: [-0.9, 0.1, -1.2], headPitch: 0.1 }}>
        <Box s={[0.45, 0.03, 0.32]} p={[0, 1.05, 0.7]} r={[-0.5, 0, 0]} c="#e8dcb8" e={0.2} />
      </Guy>
      <Box s={[0.6, 0.45, 0.6]} p={[1.05, 0.22, 0.3]} c="#4a3020" />
      <Cyl top={0.04} bot={0.04} h={0.2} p={[0.2, 0.1, 0.8]} c="#f4f1e8" />
      <pointLight position={[0.2, 0.6, 0.8]} intensity={6} distance={4} color="#ffb060" />
      <pointLight position={[0, 3, 1]} intensity={4} distance={6} color="#ffd9a0" />
    </PsxCanvas>
  );
};

const Asah: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(61, 40);
  const grind = t > 25.2;
  return (
    <PsxCanvas bg="#07070a" light={0.8} grade={LOOK} tint={WARM} fog={[10, 28]} camera={orbit({ position: [0, 1.7, 3.2], fov: 48, target: [0, 1.0, 0] }, ease(t, 24.07, 25.83, 0.5, -0.4), ease(t, 25.1, 25.4, 0, 0.25))}>
      <NightGround />
      <Elders f={f} z={-2.4} />
      <Box s={[2.2, 0.1, 0.9]} p={[0, 0.75, 0.2]} c="#6e4428" />
      {Array.from({ length: 5 }, (_, i) => {
        const k = ease(t, 24.1 + i * 0.18, 24.4 + i * 0.18);
        return <Box key={i} s={[0.2, 0.2, 0.2]} p={[interpolate(k, [0, 1], [(r[i] - 0.5) * 2, -0.6 + i * 0.25]), 0.9, interpolate(k, [0, 1], [0.5 + r[i + 5] * 0.3, 0.2])]} r={[0, (1 - k) * r[i + 10] * 3, 0]} c="#f0e8d0" />;
      })}
      <group position={[0.85, 1.1, 0.2]} rotation={[0, 0, grind ? f * 0.8 : 0]}>
        <Cyl top={0.28} bot={0.28} h={0.1} r={[Math.PI / 2, 0, 0]} c="#7a7c80" seg={10} />
      </group>
      {grind
        ? Array.from({ length: 12 }, (_, i) => {
            const k = ((f * 0.07 + r[i + 20]) % 1);
            return <Box key={i} s={[0.04, 0.04, 0.04]} p={[0.6 - k * 1.2, 0.9 + k * 0.6 - k * k * 0.9, 0.25 + (r[i + 30] - 0.5) * 0.3]} c="#ffb040" e={1} />;
          })
        : null}
      <Guy o={IKAT} pose={{ x: 0.2, z: -0.5, armR: grind ? [-1.4, 0.2, -0.6] : [-1.0, 0.1, -0.8], armL: [-1.0, 0.1, -0.8], headPitch: 0.3 }}>
        <Scarf />
      </Guy>
      {grind ? <pointLight position={[0.7, 1.2, 0.6]} intensity={5} distance={3} color="#ffb040" /> : null}
    </PsxCanvas>
  );
};

const Asa: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(83, 30);
  const star = ease(t, 27.0, 27.8);
  return (
    <PsxCanvas bg="#07070a" light={0.8} grade={LOOK} tint={WARM} fog={[10, 28]} camera={orbit({ position: [0, 2.2, 3.4], fov: 50, target: [0, 1.2 + star * 0.8, 0] }, ease(t, 25.83, 28.1, -0.5, 0.45), ease(t, 25.83, 28.1, 0, 0.2), star * 0.6)}>
      <NightGround />
      <Elders f={f} z={-2.0} />
      <Cyl top={0.55} bot={0.35} h={0.45} p={[0, 0.85, 0.2]} c="#8a5a3a" seg={12} />
      {Array.from({ length: 8 }, (_, i) => {
        const k = Math.min(1, Math.max(0, (t - 26.1 - i * 0.1) / 0.4));
        const a = f * 0.2 + i;
        return k > 0 && star < 0.9 ? <Ball key={i} rad={0.08} p={[k < 1 ? (r[i] - 0.5) * 0.6 : Math.cos(a) * 0.3, 2.2 - k * 1.1, k < 1 ? 0.2 : 0.2 + Math.sin(a) * 0.3]} c={["#e23b3b", "#f2c230", "#3db0e8", "#5fbf5a"][i % 4]} e={0.3} /> : null;
      })}
      <group position={[0, 1.2 + star * 1.6, 0.2]} rotation={[0, f * 0.1, 0]} scale={star * 0.9}>
        <Gold k="gem" s={[0.5, 0.5, 0.2]} c="#ffe9a0" />
      </group>
      {star > 0.1 ? <pointLight position={[0, 1.2 + star * 1.6, 0.6]} intensity={12 * star} distance={6} color="#ffe9a0" /> : null}
      {star > 0.3 ? <Glint p={[0.3, 1.5 + star * 1.6, 0.4]} f={f} size={0.5} /> : null}
      <Guy o={IKAT} pose={{ x: 0, z: -0.6, armL: [-1.0 - star * 1.4, 0.2, -0.6], armR: [-1.0 - star * 1.4, -0.2, -0.6], headPitch: -star * 0.4 }}>
        <Scarf />
      </Guy>
    </PsxCanvas>
  );
};

const Jelata: React.FC<SceneProps> = ({ f, t }) => {
  const press = ease(t, 29.0, 29.3) * (1 - ease(t, 29.5, 29.9));
  const marked = t > 29.3;
  return (
    <PsxCanvas bg="#07070a" light={0.85} grade={LOOK} fog={[11, 30]} camera={orbit({ position: [0, 1.2, 5.6], fov: 46, target: [0, 1.5, 0] }, ease(t, 28.1, 30.1, 0.15, -0.15), ease(t, 28.1, 29.3, 0, 0.35) + ease(t, 29.3, 30.1, 0, 0.15))}>
      <NightGround />
      <Elders f={f} z={-1.0} />
      <Guy o={IKAT} pose={{ ...CLASP, z: 0.2 }}>
        <Scarf />
        {marked ? <Box s={[0.22, 0.06, 0.02]} p={[0, 2.02, 0.29]} c="#b8221c" e={0.2} /> : null}
      </Guy>
      <group position={[0, 2.35 + (1 - press) * 2.4, 0.75]} rotation={[Math.PI / 2, 0, 0]}>
        <Cyl top={0.14} bot={0.14} h={0.12} c="#b8221c" seg={10} />
        <Cyl top={0.05} bot={0.05} h={0.5} p={[0, -0.3, 0]} c="#6e4428" />
      </group>
    </PsxCanvas>
  );
};

const Permata: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(29, 30);
  const form = ease(t, 30.6, 31.4);
  const flash = interpolate(t, [31.5, 32.0], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <PsxCanvas bg="linear-gradient(#f3c9a0, #cfe0f0)" grade={LOOK} fog={[12, 40]} camera={orbit({ position: [0.8, 0.3, 3.2], fov: 56, target: [0, 2.0, 0] }, ease(t, 30.1, 32.03, -0.5, 0.4), ease(t, 30.1, 32.03, 0, 0.2))}>
        <Lot />
        <Guy o={WHITE} pose={{ ...POINT_UP, z: 0, yaw: -0.3, headPitch: -0.45 }} />
        {Array.from({ length: 10 }, (_, i) => {
          const k = ((t - 30.1) * 1.3 + r[i]) % 1;
          return form < 0.8 ? <Ball key={i} rad={0.035} s={[1, 1.4, 1]} p={[(r[i + 10] - 0.5) * 0.5, 2.0 - k * 2.0, 0.3 + r[i + 20] * 0.2]} c="#cfefff" e={0.4} /> : null;
        })}
        <group position={[0.35, 2.9 + form * 0.4, 0.2]} rotation={[0, f * 0.12, 0]} scale={0.2 + form * 0.8}>
          <Gold k="gem" s={[0.5, 0.65, 0.5]} c="#cfefff" />
        </group>
        <Glint p={[0.55, 3.2 + form * 0.4, 0.4]} f={f} size={0.45} />
        <Glint p={[0.1, 3.0 + form * 0.4, 0.5]} f={f} seed={3} size={0.35} />
      </PsxCanvas>
      <AbsoluteFill style={{ background: "#fff8ea", opacity: flash }} />
    </AbsoluteFill>
  );
};

const STARTS = [0.1, 2.0, 3.47, 6.0, 8.07, 9.83, 12.07, 14.0, 16.07, 18.03, 20.07, 22.1, 24.07, 25.83, 28.1, 30.1];
const SCENE_LIST = [EarlyBird, WormWatch, Dodge, SunTzu, OnAndOn, ZoneOut, Penonton, Barikade, Piring, MakanSendiri, TakPunyaNasi, Rumi, Asah, Asa, Jelata, Permata];
const SCENES = SCENE_LIST.map((scene, i) => ({ scene, from: i === 0 ? 0 : STARTS[i], to: STARTS[i + 1] ?? END }));

const wordTimes = (n: number, a: number, b: number) => {
  const ws = (WORDS as number[]).filter((w) => w >= a - 0.05 && w < b - 0.1);
  if (!ws.length) return Array.from({ length: n }, (_, k) => k * 0.15 * FPS);
  const tail = Math.min(b - 0.25, ws[ws.length - 1] + 0.25 * Math.max(1, n - ws.length));
  return Array.from({ length: n }, (_, k) => {
    const pos = (k * ws.length) / n;
    const j = Math.floor(pos);
    const next = ws[j + 1] ?? Math.max(tail, ws[j]);
    return Math.max(0, (ws[j] + (pos - j) * (next - ws[j]) - a) * FPS);
  });
};

const m = (top: number, o: Partial<Move> = {}): Move => ({ top, dx: 0, dy: 0, s0: 1, rot: 0, color: "#ffffff", drift: 0, ...o });
const MOVES: Move[] = [
  m(240, { dy: -140 }),
  m(1500, { dy: 120 }),
  m(260, { dx: -200, shake: true }),
  m(1520, { s0: 1.8 }),
  m(240, { dx: 180, drift: 2 }),
  m(1500, { dy: 160 }),
  m(260, { s0: 0.3, drift: -0.5 }),
  m(240, { dy: 180, shake: true }),
  m(1500, { s0: 2.2, shake: true }),
  m(240, { dx: -160 }),
  m(1500, { dy: -120 }),
  m(260, { s0: 1.6, rot: 0.2 }),
  m(1500, { dx: 200, shake: true }),
  m(240, { dy: 160 }),
  m(1520, { s0: 2.4, shake: true }),
  m(260, { color: "#eaf6ff", s0: 1.8, dy: 120 }),
];

const Shot: React.FC<{ scene: React.FC<SceneProps>; d: number; from: number }> = ({ scene: Scene, d, from }) => {
  const f = useCurrentFrame();
  const ft = Math.floor(f / 2) * 2;
  return (
    <AbsoluteFill>
      <Scene f={ft} d={d} t={(from + ft) / FPS} />
    </AbsoluteFill>
  );
};

export const Makan: React.FC = () => {
  const lyrics = useLyrics("makan-lyrics.txt");
  const show = lyrics.length === STARTS.length;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {SCENES.map(({ scene, from, to }, i) => {
        const a = Math.round(from * FPS);
        const b = Math.round(to * FPS);
        return (
          <Sequence key={i} from={a} durationInFrames={b - a}>
            <Shot scene={scene} d={b - a} from={a} />
          </Sequence>
        );
      })}
      {show
        ? STARTS.map((s, i) => {
            const a = Math.round(s * FPS);
            const b = Math.round((STARTS[i + 1] ?? END) * FPS);
            return (
              <Sequence key={`l${i}`} from={a} durationInFrames={b - a}>
                <Lyric text={lyrics[i]} m={MOVES[i]} d={b - a} times={wordTimes(lyrics[i].split(/\s+/).length, s, STARTS[i + 1] ?? END)} />
              </Sequence>
            );
          })
        : null}
      <div style={{ position: "absolute", bottom: 120, left: 0, right: 0, textAlign: "center", fontFamily: "'Apple Garamond', Garamond, Georgia, serif", fontSize: 34, letterSpacing: 1, color: "#ffffff", opacity: 0.4, textShadow: "1px 1px 0 rgba(0,0,0,0.6)" }}>@kamuslarik808</div>
      <Audio src={staticFile("makan.m4a")} />
    </AbsoluteFill>
  );
};
