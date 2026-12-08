import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Ball, Box, Cyl, Floor, Guy, Outfit, Pose, PsxCanvas, psx } from "./Psx";
import { Lyric, Move, useLyrics } from "./SamaPanjang";
import { ease, punch, walk } from "./DiskoNeraka";
import { Glint } from "./MySwag";
import { Burst, Cam, handPos, KEN, pp, Shards, Stick, V3, wide } from "./ThreePoint";
import ENV from "./enakEnv.json";
import WORDS from "./enakWords.json";

export const ENAK_FRAMES = ENV.env.length;
const FPS = 30;
const END = ENAK_FRAMES / FPS;
const PI = Math.PI;

type SceneProps = { f: number; d: number; t: number };

const rnd = (s: number) => {
  let x = s;
  return () => ((x = (x * 16807) % 2147483647) / 2147483647);
};
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixC = (a: string, b: string, k: number) => {
  const A = hex(a);
  const B = hex(b);
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * Math.min(1, Math.max(0, k))).toString(16).padStart(2, "0")).join("");
};
const jit = (f: number, s: number, amt: number) => Math.sin(f * 2.3 + s * 7.1) * amt;
const sky = (cols: string[]) => `linear-gradient(${cols[0]}, ${cols[1]} 46%, ${cols[2]})`;
const mixSky = (a: string[], b: string[], k: number) => sky(a.map((c, i) => mixC(c, b[i], k)));

const COVER = ["#36c4bc", "#a2d8a0", "#f0a8c0"];
const RED = ["#4a0810", "#b82a1c", "#f07a4a"];
const GOLDEN = ["#f6a05a", "#ffd08a", "#ffe8c0"];
const NIGHT = ["#10163a", "#2a2e5c", "#4a3c6a"];
const DAWN = ["#f2a6a0", "#ffd6b0", "#fff0d8"];
const DRY = ["#d8602a", "#f0a050", "#f6d08a"];
const LOOK = "saturate(1.12) contrast(1.12) brightness(1.04)";
const SEA = "#4d8682";

const DEVIL: Outfit = { hair: "slick", glasses: "none", skin: "#b8261c", top: "#0c0c0e", inner: "#f2f0ea", pants: "#0c0c0e", shoe: "#0a0a0a", sole: "#1a1a1a", earring: "#e8bf45" };
const ARMOR: Outfit = { hair: "slick", glasses: "none", shaved: true, skin: "#141416", top: "#5e687a", topTex: "noise", pants: "#2a2e38", shoe: "#1a1a1e", sole: "#0e0e10", baggy: true };
const BAPAK: Outfit = { hair: "slick", glasses: "rect", goatee: true, skin: "#a06d50", top: "#6b4a2a", topTex: "plaid", placket: true, pants: "#2a2420", pantsTex: "plaid", shoe: "#3a2a1e", sole: "#2a1e16" };
const IBU: Outfit = { hair: "long", glasses: "none", skin: "#b47e5e", top: "#7a3f5c", topTex: "plaid", pants: "#3a2e4a", pantsTex: "plaid", shoe: "#5a3a2a", sole: "#3a2a1e" };

const STAND: Pose = { armL: [0, 0.1, 0], armR: [0, 0.1, 0] };
const SIT: Pose = { y: -0.6, legL: [-1.4, 0.35], legR: [-1.4, 0.5] };
const SEIZA: Pose = { y: -0.5, legL: [0.05, 1.6], legR: [0.05, 1.6] };

const FOAM = (() => {
  const r = rnd(5);
  return Array.from({ length: 70 }, () => [(r() - 0.5) * 90, -1 - r() * 75, r()] as V3);
})();
const StormSea: React.FC<{ f: number; y?: number; c?: string; rough?: number; scroll?: number }> = ({ f, y = 0, c = SEA, rough = 1, scroll = 0 }) => (
  <>
    <mesh rotation={[-PI / 2, 0, 0]} position={[0, y, -30]} material={psx(c, 0.08, "noise", 50)}>
      <planeGeometry args={[240, 220]} />
    </mesh>
    {FOAM.map(([x, z, k], i) => {
      const h = Math.max(0, Math.sin(f * 0.09 + i * 1.7)) * 0.35 * rough;
      const xx = ((x + scroll + 45) % 90 + 90) % 90 - 45;
      return <Box key={i} s={[1.4 + k * 1.8, 0.16 + h, 0.5 + k * 0.3]} p={[xx + Math.sin(f * 0.03 + i) * 0.8, y + 0.04 + h * 0.5, z]} r={[0, k * 2, 0]} c={k > 0.5 ? "#eef6f0" : "#c6e0d6"} e={0.15} />;
    })}
  </>
);

const PEAKS: [number, number, number][] = [[-38, -80, 22], [-22, -92, 30], [-6, -86, 20], [12, -96, 32], [30, -84, 24], [46, -94, 28]];
const Peaks: React.FC<{ red?: number }> = ({ red = 0 }) => (
  <>
    {PEAKS.map(([x, z, h], i) => (
      <mesh key={i} position={[x, h / 2 - 1, z]} material={psx(mixC(["#e06aac", "#f28cc2", "#c85898"][i % 3], "#7a1a2a", red), 0.1)}>
        <coneGeometry args={[h * 0.62, h, 5]} />
      </mesh>
    ))}
  </>
);

const SWIRLS = (() => {
  const r = rnd(9);
  return Array.from({ length: 7 }, (_, i) => ({ x: (i - 3) * 12 + (r() - 0.5) * 4, y: 17 + r() * 9, z: -58 - r() * 10, s: 2.2 + r() * 1.5 }));
})();
const SkyEyes: React.FC<{ f: number; open?: number; red?: number }> = ({ f, open = 0.45, red = 0 }) => (
  <>
    {SWIRLS.map((w, i) => (
      <group key={i} position={[w.x, w.y, w.z]} scale={w.s} rotation={[0, 0, f * 0.004 * (i % 2 ? 1 : -1)]}>
        {[0, 1, 2, 3, 4].map((j) => {
          const a = j * 1.26 + i;
          return <Ball key={j} rad={0.9} p={[Math.cos(a) * 1.2, Math.sin(a) * 0.6, 0]} s={[1.5, 0.7, 0.6]} c={mixC(j % 2 ? "#8c7a34" : "#a8582e", "#5a0a0c", red)} e={0.15} />;
        })}
        {[0, 1, 2].map((j) => (
          <group key={`e${j}`} position={[(j - 1) * 1.0, (j % 2) * 0.45 - 0.1, 0.6]} scale={Math.max(0.01, open)}>
            <Ball rad={0.3} c={red > 0.5 ? "#ff3a1a" : "#ffb048"} e={1} />
            <Ball rad={0.12} p={[0, 0, 0.24]} c="#1a0a06" />
          </group>
        ))}
      </group>
    ))}
  </>
);

const SPK = ["#4a4448", "#5c5258", "#3c3638", "#6a6064", "#544a4e"];
const Speaker: React.FC<{ p: V3; s: V3; i: number; pump: number }> = ({ p, s, i, pump }) => {
  const r = Math.min(s[0], s[1]) * 0.33;
  return (
    <group position={p}>
      <Box s={s} c={SPK[((i % 5) + 5) % 5]} />
      <Cyl top={r} bot={r} h={0.05} p={[0, 0, s[2] / 2 + 0.02]} r={[PI / 2, 0, 0]} s={[1 + pump * 0.3, 1, 1 + pump * 0.3]} c="#1c1a1c" seg={10} />
      <Cyl top={r * 0.32} bot={r * 0.32} h={0.08} p={[0, 0, s[2] / 2 + 0.05]} r={[PI / 2, 0, 0]} c="#8a8488" seg={8} />
    </group>
  );
};
const TORII_TOP = 6.56;
const Torii: React.FC<{ p: V3; s?: number; yaw?: number; pump?: number }> = ({ p, s = 1, yaw = 0, pump = 0 }) => (
  <group position={p} scale={s} rotation={[0, yaw, 0]}>
    {[-2.6, 2.6].map((x, k) => [0, 1, 2, 3, 4, 5].map((j) => <Speaker key={`${k}${j}`} i={j + k * 2} p={[x + (j % 2 ? 0.08 : -0.05), j * 0.95 + 0.45, 0]} s={[1.15 - (j % 3) * 0.08, 0.92, 0.9]} pump={pump} />))}
    {[-3, -2, -1, 0, 1, 2, 3].map((j) => <Speaker key={`n${j}`} i={j + 7} p={[j * 0.95, 4.35, 0.05]} s={[0.92, 0.6, 0.7]} pump={pump} />)}
    {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((j) => <Speaker key={`k${j}`} i={j + 11} p={[j * 0.98, 6.05 + j * j * 0.025, 0]} s={[0.96, 0.78, 0.95]} pump={pump} />)}
    <Box s={[9.4, 0.12, 1.0]} p={[0, 6.5, 0]} c="#2a2628" />
  </group>
);

const STEEL = "#7c879a";
const SILVER = "#c9ced6";
const TEETH = Array.from({ length: 8 }, (_, i) => -0.7 + i * 0.2);
export const Kabuto: React.FC<{ p: V3; s?: number; r?: V3; open?: number; red?: number }> = ({ p, s = 1, r = [0, 0, 0], open = 0.5, red = 0 }) => (
  <group position={p} scale={s} rotation={r}>
    <mesh material={psx(STEEL, 0.08)}>
      <sphereGeometry args={[1, 14, 8, 0, PI * 2, 0, PI / 2]} />
    </mesh>
    <Cyl top={1.04} bot={1.04} h={0.14} p={[0, 0.02, 0]} c={SILVER} seg={14} />
    <Box s={[1.6, 0.08, 0.55]} p={[0, 0.0, 1.0]} r={[0.22, 0, 0]} c="#5e687a" />
    {[0, 1, 2].map((row) =>
      Array.from({ length: 8 }, (_, j) => {
        const b = -1.5 + j * (3 / 7);
        const rad = 1.08 + row * 0.13;
        return <Box key={`${row}-${j}`} s={[0.5, 0.26, 0.08]} p={[Math.sin(b) * rad, -0.15 - row * 0.25, -Math.cos(b) * rad]} r={[0, -b, 0]} c={row % 2 ? "#3a3e48" : "#4a5060"} />;
      }),
    )}
    {[-1, 1].map((k) => (
      <group key={k} position={[k * 1.12, 0.0, 0.3]} rotation={[0, 0, k * PI / 2]}>
        <Cyl top={0.34} bot={0.34} h={0.08} c={SILVER} seg={10} />
        <Cyl top={0.13} bot={0.13} h={0.14} c="#9aa0aa" seg={8} />
      </group>
    ))}
    <Box s={[1.3, 0.16, 0.24]} p={[0, -0.14, 0.86]} c="#14161c" />
    <Box s={[0.5, 0.05, 0.02]} p={[-0.22, -0.11, 0.99]} c={red > 0.5 ? "#ff3a1a" : "#ffffff"} e={0.8} />
    <Box s={[0.36, 0.05, 0.02]} p={[0.3, -0.13, 0.99]} c={red > 0.5 ? "#ff3a1a" : "#ffffff"} e={0.8} />
    <Ball rad={0.8} s={[1.05, 0.42, 0.95]} p={[0, -0.36, 0.22]} c={SILVER} />
    <Box s={[1.1, 0.12 + open * 0.7, 0.6]} p={[0, -0.62 - open * 0.3, 0.5]} c="#3a0c0c" />
    {TEETH.map((b, i) => <Box key={i} s={[0.15, 0.17, 0.08]} p={[Math.sin(b) * 0.72, -0.56, 0.24 + Math.cos(b) * 0.74]} r={[0, b, 0]} c={i === 2 || i === 5 ? "#e8bf45" : "#f4ecd0"} e={i === 2 || i === 5 ? 0.3 : 0} />)}
    <group position={[0, -0.6, 0]} rotation={[open * 0.8, 0, 0]}>
      <Ball rad={0.78} s={[1.0, 0.32, 1.0]} p={[0, -0.22, 0.22]} c={SILVER} />
      {TEETH.map((b, i) => <Box key={i} s={[0.14, 0.15, 0.08]} p={[Math.sin(b) * 0.68, -0.02, 0.24 + Math.cos(b) * 0.7]} r={[0, b, 0]} c={i === 4 ? "#e8bf45" : "#f4ecd0"} />)}
    </group>
  </group>
);

const NOODLE = ["#f2cc58", "#e8b840", "#fbe08a"];
const WATER = ["#9fe6e6", "#d8f6f2", "#6cc8d0"];
const Stream: React.FC<{ a: V3; b: V3; f: number; n?: number; w?: number; arch?: number; on?: number; cols?: string[] }> = ({ a, b, f, n = 40, w = 0.45, arch = 0.8, on = 1, cols = NOODLE }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const k = (i / n + f * 0.015) % 1;
      if (k > on) return null;
      const sp = w * (0.4 + k * 0.7);
      return (
        <group key={i} position={[a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + arch * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k]}>
          {[0, 1, 2].map((j) => (
            <Box key={j} s={[0.06, 0.48, 0.06]} p={[Math.sin(i * 3.1 + j * 2) * sp, Math.cos(i * 1.7 + j) * sp * 0.5, Math.sin(i * 2.3 + j * 4) * sp]} r={[f * 0.1 + i + j, j * 1.3 + i * 0.7, f * 0.07 + j]} c={cols[(i + j) % 3]} e={0.35} />
          ))}
        </group>
      );
    })}
  </>
);

const Rock: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <Ball rad={1} s={[1.5, 0.9, 1.3]} p={[0, -0.35, 0]} c="#3e4448" />
    <Ball rad={0.7} s={[1, 0.8, 1]} p={[0.9, -0.4, 0.4]} c="#4a5054" />
    <Ball rad={0.6} p={[-0.9, -0.45, -0.3]} c="#353a3e" />
  </group>
);

const Beam: React.FC<{ p: V3; h?: number; r?: number; c?: string; o?: number }> = ({ p, h = 22, r = 1.6, c = "#fff0b0", o = 0.3 }) => (
  <mesh position={[p[0], p[1] + h / 2, p[2]]}>
    <coneGeometry args={[r, h, 12, 1, true]} />
    <meshBasicMaterial color={c} transparent opacity={o} depthWrite={false} side={THREE.DoubleSide} />
  </mesh>
);

const Cover: React.FC<{ f: number; open?: number; red?: number; rough?: number; torii?: V3 | null; pump?: number; scroll?: number }> = ({ f, open, red = 0, rough = 1, torii = [5, 0, -16], pump = 0, scroll = 0 }) => (
  <>
    <StormSea f={f} rough={rough} c={mixC(SEA, "#4a1c1c", red)} scroll={scroll} />
    <Peaks red={red} />
    <SkyEyes f={f} open={open} red={red} />
    {torii ? <Torii p={torii} pump={pump} /> : null}
  </>
);

const Lying: React.FC<{ p: V3; yaw?: number; children: React.ReactNode }> = ({ p, yaw = 0, children }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <group rotation={[-PI / 2, 0, 0]}>{children}</group>
  </group>
);

const Bubbles: React.FC<{ t: number; at: number; p: V3 }> = ({ t, at, p }) => (
  <>
    {[0, 1, 2].map((i) => {
      const k = (t - at - i * 0.12) / 0.9;
      return k < 0 || k > 1 ? null : <Ball key={i} rad={0.06 + i * 0.04} p={[p[0] + i * 0.15, p[1] + k * 1.2 + i * 0.2, p[2]]} c="#eaf4ff" e={0.6} />;
    })}
  </>
);

const Sweat: React.FC<{ f: number; p: V3; on: boolean }> = ({ f, p, on }) =>
  on ? (
    <>
      {[0, 1, 2, 3].map((i) => {
        const k = ((f * 0.06 + i / 4) % 1);
        const side = i % 2 ? 1 : -1;
        return <Ball key={i} rad={0.045} p={[p[0] + side * (0.25 + k * 0.5), p[1] + k * 0.4 - k * k * 0.8, p[2] + 0.1]} c="#bfeaff" e={0.6} />;
      })}
    </>
  ) : null;

const Raft: React.FC = () => (
  <group>
    {[-1.2, -0.6, 0, 0.6, 1.2].map((x, i) => <Cyl key={i} top={0.15} bot={0.15} h={2.8} p={[x, 0.08, 0]} r={[PI / 2, 0, 0]} c={i % 2 ? "#8a5a36" : "#7a4c2c"} seg={6} />)}
    <Box s={[1.1, 0.08, 0.7]} p={[0, 0.58, 0.62]} c="#3a1e14" />
    {[-0.45, 0.45].map((x) => [0.35, 0.9].map((z) => <Box key={`${x}${z}`} s={[0.06, 0.36, 0.06]} p={[x, 0.38, z]} c="#2a140c" />))}
  </group>
);
const Bowl: React.FC<{ p: V3; f: number }> = ({ p, f }) => (
  <group position={p}>
    <Cyl top={0.2} bot={0.11} h={0.14} c="#b8261c" seg={10} />
    <Cyl top={0.17} bot={0.17} h={0.03} p={[0, 0.07, 0]} c="#f2cc58" seg={10} />
    {[0, 1, 2].map((i) => <Box key={i} s={[0.05, 0.03, 0.22]} p={[Math.sin(f * 0.2 + i) * 0.06, 0.09, (i - 1) * 0.04]} r={[0, i, 0]} c="#fbe08a" e={0.3} />)}
  </group>
);

const Hook: React.FC<SceneProps> = ({ f, t }) => {
  const shot = t < 4.95 ? 0 : t < 6.1 ? 1 : t < 6.75 ? 2 : t < 7.5 ? 3 : 4;
  const RY = 0.2;
  const bowl: V3 = [0, 0.7, 0.6];
  const eat = shot === 1 ? Math.abs(Math.sin((t - 4.95) * 6)) : 0;
  const drink = shot === 2 ? ease(t, 6.1, 6.35) - ease(t, 6.6, 6.75) : 0;
  const content = shot === 3 ? ease(t, 6.75, 6.95) : 0;
  const pose: Pose =
    shot === 0
      ? { ...SIT, y: SIT.y! + RY, armR: [-0.85, -0.1, -1.0], armL: [-0.85, 0.25, -1.0], headPitch: -0.25, headYaw: -0.45 + ease(t, 3.8, 4.7) * 0.45 }
      : shot === 1
      ? { ...SIT, y: SIT.y! + RY, armR: [-1.2 - eat * 0.6, -0.1, -1.3 - eat * 0.3], armL: [-0.85, 0.25, -1.0], headPitch: 0.3 - eat * 0.2 }
      : shot === 2
        ? { ...SIT, y: SIT.y! + RY, armL: [-0.9 - drink * 0.9, -0.3 * drink, -1.2 - drink * 0.6], armR: [-0.4, 0.3, -0.5], headPitch: 0.2 - drink * 0.55 }
        : { ...SIT, y: SIT.y! + RY, lean: -0.25 * content, armL: [-0.2, 0.7 * content, -0.4], armR: [-0.2, 0.7 * content, -0.4], headPitch: -0.35 * content };
  const cup = handPos(-1, pose.armL as V3, pose);
  const sticks = handPos(1, pose.armR as V3, pose);
  const lie = shot === 4;
  const hel: V3 = [-6.5, 4.6, -7];
  const mouth: V3 = [-5.2, 3.0, -5.6];
  const cam: Cam =
    shot === 0
      ? { position: [8 - ease(t, 0, 4.95) * 4, 12 - ease(t, 0, 4.95) * 8.8, 22 - ease(t, 0, 4.95) * 9], fov: 48, target: [-2 + ease(t, 0, 4.95) * 1, 5 - ease(t, 0, 4.95) * 2, -6 + ease(t, 0, 4.95) * 2] }
      : shot === 1
        ? wide({ position: [1.7, 1.6, 4.4], fov: 50, target: [-0.3, 1.1, 0] })
        : shot === 2
          ? wide({ position: [-2.8, 1.5, 3.4], fov: 50, target: [0.3, 1.1, 0] })
          : shot === 3
            ? wide({ position: [0.9, 1.3, 3.8], fov: 50, target: [0, 1.0, 0] })
            : { position: [0.8, 4.6, 2.6], fov: 50, target: [0, 0.4, -0.3] };
  return (
    <AbsoluteFill>
      <PsxCanvas bg={sky(COVER)} light={1.05} grade={LOOK} fog={[16, 90]} camera={cam}>
        <Cover f={f} rough={0.7} />
        <Kabuto p={hel} s={2.6} r={[0.15, 0.7, 0.1]} open={0.55 + Math.sin(f * 0.08) * 0.05 + ease(t, 7.95, 8.25) * 0.4} />
        <Stream a={mouth} b={shot === 1 ? bowl : shot === 0 ? [-2.5, -0.3, -3.5] : [0.4, 0, -2]} f={f} n={46} arch={1.2} />
        <Raft />
        <Bowl p={bowl} f={f} />
        {lie ? (
          <>
            <Box s={[0.9, 0.2, 0.5]} p={[0, 0.3, -1.0]} c="#f2f0ea" />
            <Lying p={[0, 0.48, 0.9]}>
              <Guy o={KEN} pose={{ armL: [0, 0.35, 0], armR: [-0.3, 0.6, -1.4] }} />
            </Lying>
            <Bubbles t={t} at={7.9} p={[0.2, 1.0, -0.9]} />
            <Bubbles t={t} at={8.05} p={[-0.1, 1.0, -0.9]} />
          </>
        ) : (
          <Guy o={KEN} pose={pose} />
        )}
        {shot <= 1 ? (
          <>
            <Stick a={sticks} b={[sticks[0] - 0.1, sticks[1] + 0.05, sticks[2] + 0.32]} c="#c8a070" r={0.012} />
            <Stick a={[sticks[0] + 0.04, sticks[1], sticks[2]]} b={[sticks[0] - 0.05, sticks[1] + 0.02, sticks[2] + 0.33]} c="#c8a070" r={0.012} />
          </>
        ) : null}
        {shot === 2 ? (
          <>
            <Cyl top={0.09} bot={0.07} h={0.16} p={cup} c="#f2f0ea" seg={8} />
            <Stream a={[3.2, -0.2, 1.4]} b={[cup[0], cup[1] + 0.1, cup[2]]} f={f} n={30} w={0.25} arch={1.4} on={ease(t, 6.1, 6.25)} cols={WATER} />
          </>
        ) : null}
        <Burst t={t} at={5.55} p={[0, 1.9, 0.3]} c="#ffd860" size={1.4} />
        <Burst t={t} at={6.75} p={[0, 1.9, 0.3]} c="#ffd860" size={1.6} />
        <Glint p={[0.15, 1.95, 0.35]} f={f} size={shot === 1 || shot === 3 ? 0.4 : 0} />
      </PsxCanvas>
    </AbsoluteFill>
  );
};

const Kejar: React.FC<SceneProps> = ({ f, t }) => {
  if (t < 8.63) {
    const shake = jit(f, 1, 0.12);
    return (
      <PsxCanvas bg={sky(COVER)} light={1.05} grade={LOOK} fog={[16, 90]} camera={{ position: [shake, 2.6 + shake, 5], fov: 52, target: [0, 2.2, -6] }}>
        <Cover f={f} torii={null} />
        <Kabuto p={[0, 3.4, -6]} s={2.8} r={[0.1, 0, 0]} open={1} />
        <Burst t={t} at={8.25} p={[0, 1.8, -3.4]} c="#ffe08a" size={4} len={0.4} />
        <Burst t={t} at={8.4} p={[0, 1.8, -3.4]} c="#ffffff" size={4} len={0.4} />
        <Stream a={[0, 1.7, -4]} b={[0, -1, 6]} f={f} n={40} w={0.8} arch={0.2} />
      </PsxCanvas>
    );
  }
  if (t < 8.96) {
    const run = walk(f * 0.55, 0.9);
    return (
      <PsxCanvas bg={sky(COVER)} light={1.05} grade={LOOK} fog={[16, 90]} camera={wide({ position: [0.9, 1.1, 4], fov: 52, target: [0, 1.2, 0] })}>
        <Cover f={f} torii={null} scroll={0} />
        {Array.from({ length: 30 }, (_, i) => <Box key={i} s={[0.08, 0.04, 0.9]} p={[(i % 5 - 2) * 0.28, 0.05, ((i * 0.9 + f * 0.6) % 27) - 22]} c={NOODLE[i % 3]} e={0.35} />)}
        <Box s={[1.6, 0.05, 60]} p={[0, 0.02, -10]} c="#d8a838" e={0.2} />
        <Guy o={KEN} pose={{ ...run, lean: 0.35 }} />
        <Kabuto p={[0, 3.2, -16]} s={2.4} open={0.9} />
        <Stream a={[0, 2.2, -14]} b={[0, 0.2, -4]} f={f} n={30} arch={0.6} />
      </PsxCanvas>
    );
  }
  const jumpA = 9.79;
  const jumpB = 11.04;
  const runX = -12 + Math.min(t, jumpA) * 0 + (Math.min(t, jumpA) - 8.96) * 12;
  const k = Math.min(1, Math.max(0, (t - jumpA) / (jumpB - jumpA)));
  const x = t < jumpA ? runX : -2 + k * 5;
  const y = t < jumpA ? 0.05 : k * (1 - k) * 4 * 2.6 + k * 0.72;
  const landed = t >= jumpB;
  const pose: Pose = landed
    ? { ...STAND, x: 3, y: 0.72, yaw: PI / 2, armL: [-0.2, 0.9, -0.2], armR: [-0.2, 0.9, -0.2], legL: [-0.5, 0.9], legR: [-0.3, 0.7] }
    : t < jumpA
      ? { ...walk(f * 0.6, 0.95), x, y, yaw: PI / 2, lean: 0.4 }
      : { x, y, yaw: PI / 2, lean: 0.2, armL: [-2.4, 0.5, -0.3], armR: [-2.4, 0.5, -0.3], legL: [-1.2, 1.4], legR: [0.4, 0.6] };
  const cx = Math.max(-11, Math.min(2.5, x));
  const front = t >= 9.28 && t < 9.79;
  const cam: Cam = front
    ? wide({ position: [x + 3.5, 1.3, 1.6], fov: 52, target: [x, 1.3, 0] })
    : { position: [cx + 1.2, 2.2, 7.4], fov: 50, target: [cx, 1.6, 0] };
  const pump = t >= 8.96 && t < 9.79 ? Math.abs(Math.sin(f * 0.7)) : 0;
  return (
    <PsxCanvas bg={sky(COVER)} light={1.05} grade={LOOK} fog={[16, 90]} camera={cam}>
      <Cover f={f} torii={[-7, 0, 0]} pump={pump} />
      <group rotation={[0, PI / 2, 0]} position={[-7, 0, 0]}>
        <Torii p={[0, 0, 0]} pump={pump} />
      </group>
      <Box s={[22, 0.06, 1.4]} p={[-13, 0.02, 0]} c="#d8a838" e={0.2} />
      {Array.from({ length: 40 }, (_, i) => <Box key={i} s={[0.7, 0.04, 0.07]} p={[-23.5 + i * 0.55, 0.06, ((i * 7) % 5 - 2) * 0.26]} r={[0, (i % 3) * 0.2, 0]} c={NOODLE[i % 3]} e={0.35} />)}
      <Rock p={[3, 0, 0]} s={1.4} />
      <Guy o={KEN} pose={pose} />
      <Sweat f={f} p={[x, y + 2.0, 0]} on={front} />
      <Burst t={t} at={10.56} p={[x, y + 1.2, 0]} c="#ffd860" size={2.2} face={[0, PI / 2, 0]} />
      <Burst t={t} at={jumpB} p={[3, 0.75, 0]} c="#ffffff" size={2.4} face={[-PI / 2, 0, 0]} />
      <Shards t={t} at={jumpB} p={[3, 0.8, 0]} c="#e8f6f0" n={12} seed={4} />
      <Glint p={[3.1, 2.4, 0.3]} f={f} size={landed ? 0.5 : 0} />
    </PsxCanvas>
  );
};

const ROCK_Y = 0.75;
const RockSet: React.FC<{ f: number; red?: number; open?: number }> = ({ f, red = 0, open }) => (
  <>
    <Cover f={f} red={red} open={open} torii={[9, 0, -22]} />
    <Kabuto p={[-14, 5, -30]} s={3} r={[0.1, 0.5, 0]} open={0.5} red={red} />
    <Stream a={[-12.5, 3.1, -27.5]} b={[-8, -0.5, -20]} f={f} n={30} w={0.7} arch={0.6} />
    <Rock p={[0, 0, 0]} s={1.4} />
  </>
);

const Sesali: React.FC<SceneProps> = ({ f, t }) => {
  const chest = ease(t, 11.75, 12.0);
  const pose: Pose = { ...STAND, y: ROCK_Y, armR: [-0.3 * chest, -0.65 * chest, -1.35 * chest], headYaw: t > 11.75 && t < 12.37 ? Math.sin((t - 11.75) * 14) * 0.25 : 0, headPitch: t >= 12.37 && t < 13.4 ? 0.35 : 0 };
  const cam: Cam =
    t < 12.37
      ? wide({ position: [1.6, 1.7, 6], fov: 50, target: [0, 1.9, 0] })
      : t < 12.99
        ? { position: [0.9, 0.5, 3.6], fov: 52, target: [0, 1.9, 0] }
        : t < 13.4
          ? { position: [1.0, 1.0, 2.5], fov: 40, target: [0, 0.95, 0] }
          : { position: [2 + ease(t, 13.4, 14) * 5, 4 + ease(t, 13.4, 14) * 10, 9 + ease(t, 13.4, 14) * 14], fov: 50, target: [0, 0.6, -4] };
  return (
    <PsxCanvas bg={sky(COVER)} light={1.05} grade={LOOK} fog={[18, 95]} camera={cam}>
      <RockSet f={f} />
      <Guy o={KEN} pose={pose} />
      <Shards t={t} at={11.44} p={[1.2, 0.3, 0.6]} c="#eef6f0" n={12} seed={6} spread={3} />
      <Shards t={t} at={12.05} p={[-1.2, 0.3, 0.4]} c="#eef6f0" n={12} seed={7} spread={3} />
      <Shards t={t} at={13.0} p={[0.6, 0.6, 0.8]} c="#eef6f0" n={10} seed={8} spread={2} />
    </PsxCanvas>
  );
};

const GLYPHS = Array.from({ length: 14 }, (_, i) => ({ w: 0.12 + ((i * 37) % 10) * 0.035, a: i * 0.9, r: 0.55 + (i % 4) * 0.12, y: (i % 5) * 0.12 }));
const Kalimat: React.FC<SceneProps> = ({ f, t }) => {
  const head: V3 = [0, ROCK_Y + 1.84, 0.3];
  const spiral = ease(t, 14.7, 15.05);
  const born = t >= 15.1;
  const egg: V3 = [0, 2.5, 1.4];
  const sink = ease(t, 15.6, 16.0);
  const rise = ease(t, 16.1, 16.6);
  const dv: V3 = [0, -2.2 + rise * 2.1, 3.4];
  const bags = t >= 17.3;
  const devPose: Pose = t >= 16.7 && t < 17.3 ? { x: dv[0], y: dv[1], z: dv[2], yaw: PI, armL: [-1.3, -0.5, -1.3], armR: [-1.3, -0.5, -1.3], headPitch: 0.2 } : { ...STAND, x: dv[0], y: dv[1], z: dv[2], yaw: PI, armL: [-0.15, 0.25, -0.2], armR: [-0.15, 0.25, -0.2], headPitch: -0.15, lean: bags ? -0.1 : 0 };
  const cam: Cam =
    t < 14.7
      ? { position: [0.7, 2.7, 2.6], fov: 46, target: [0, 2.5, 0.3] }
      : t < 16.1
        ? wide({ position: [1.6, 2.2, 5], fov: 50, target: [0, 2.0, 0.6] })
        : t < 16.7
          ? { position: [4.2, 0.9, 5.4], fov: 52, target: [0, 1.3, 2.6] }
          : t < 17.3
            ? { position: [0.9, 2.6, -0.4], fov: 48, target: [0, 1.5, 3.4] }
            : wide({ position: [4.5, 1.8, 4.6], fov: 50, target: [0, 1.4, 2.0] });
  return (
    <PsxCanvas bg={mixSky(COVER, RED, ease(t, 15.6, 16.4) * 0.45)} light={1.0} grade={LOOK} fog={[18, 95]} camera={cam}>
      <RockSet f={f} red={ease(t, 15.6, 16.4) * 0.45} />
      <Guy o={KEN} pose={{ ...STAND, y: ROCK_Y, headPitch: t < 14.7 ? -0.1 : 0.15, armL: [-0.4, 0.3, -0.6], armR: [-0.4, 0.3, -0.6] }} />
      {t < 15.1
        ? GLYPHS.map((g, i) => {
            const out = Math.min(1, Math.max(0, (t - 14.02 - i * 0.04) / 0.4));
            if (out <= 0) return null;
            const a = g.a + f * 0.06;
            const rr = g.r * out * (1 - spiral) + 0.05;
            const c: V3 = [head[0] + (egg[0] - head[0]) * spiral, head[1] + (egg[1] - head[1]) * spiral, head[2] + (egg[2] - head[2]) * spiral];
            return <Box key={i} s={[g.w, 0.045, 0.02]} p={[c[0] + Math.cos(a) * rr, c[1] + g.y * out * (1 - spiral) - 0.2, c[2] + Math.sin(a) * rr * 0.6 + out * 0.4 * (1 - spiral)]} r={[0, -a, 0]} c="#ffe08a" e={0.9} />;
          })
        : null}
      {t >= 14.9 && !born ? <Ball rad={0.22} s={[0.8, 1, 0.8]} p={egg} c="#f6e6b0" e={0.6} /> : null}
      {born && t < 15.6 ? (
        <>
          <Ball rad={0.22} s={[0.8, 0.5, 0.8]} p={[egg[0] - (t - 15.1) * 0.6, egg[1] - 0.15 - (t - 15.1) * 0.8, egg[2]]} c="#f6e6b0" e={0.4} />
          <Ball rad={0.22} s={[0.8, 0.5, 0.8]} p={[egg[0] + (t - 15.1) * 0.6, egg[1] + 0.15 + (t - 15.1) * 0.4, egg[2]]} c="#f6e6b0" e={0.4} />
        </>
      ) : null}
      {born && sink < 1 ? <Ball rad={0.16 + pp(t, 15.1) * 0.06} p={[egg[0], egg[1] - sink * 3, egg[2] + sink * 2]} c="#ffffff" e={1} /> : null}
      <Glint p={egg} f={f} size={born && t < 15.6 ? 0.6 : 0} />
      <Burst t={t} at={15.1} p={egg} c="#fff2b0" size={1.6} />
      <Burst t={t} at={15.95} p={[0, 0.05, 3.4]} c="#ff3a1a" size={3} face={[-PI / 2, 0, 0]} />
      {t >= 16.1 ? (
        <Guy o={DEVIL} pose={devPose}>
          {[-1, 1].map((k) => (
            <mesh key={k} position={[k * 0.17, 2.2, 0.02]} rotation={[0, 0, -k * 0.45]} material={psx("#1a0c0a", 0)}>
              <coneGeometry args={[0.07, 0.32, 5]} />
            </mesh>
          ))}
          <Box s={[0.07, 0.3, 0.03]} p={[0, 1.3, 0.215]} r={[-0.09, 0, 0]} c="#8a1410" />
        </Guy>
      ) : null}
      {t >= 16.1 ? <Stick a={[dv[0], dv[1] + 0.85, dv[2] + 0.2]} b={[dv[0] + 0.3, dv[1] + 0.35, dv[2] + 0.6]} c="#8a1410" r={0.025} /> : null}
      {bags
        ? [-1, 1].map((k) => {
            const h = handPos(k, devPose[k < 0 ? "armL" : "armR"] as V3, devPose);
            return (
              <group key={k} position={[h[0], h[1] - 0.25, h[2]]} scale={pp(t, 17.3)}>
                <Box s={[0.34, 0.38, 0.14]} c={k < 0 ? "#141416" : "#f2f0ea"} />
                <Box s={[0.18, 0.12, 0.02]} p={[0, 0.25, 0]} c={k < 0 ? "#141416" : "#c9c4b8"} />
              </group>
            );
          })
        : null}
      <Glint p={[0.3, 1.2, 3.1]} f={f} size={bags ? 0.45 : 0} />
      <pointLight position={[0, 0.5, 4.5]} intensity={rise * 6} distance={7} color="#ff3a1a" />
    </PsxCanvas>
  );
};

const BAG_SPOTS = Array.from({ length: 16 }, (_, i) => ({ a: i * 2.4, r: 0.8 + (i % 4) * 0.35, y: Math.floor(i / 6) * 0.4, at: 17.8 + (i < 5 ? i * 0.07 : 0.4 + i * 0.03), c: i % 3 === 0 ? "#f2f0ea" : i % 3 === 1 ? "#141416" : "#b8261c" }));
const Ibadah: React.FC<SceneProps> = ({ f, t }) => {
  const dv: V3 = [0, -0.1, 3.4];
  if (t < 19.0) {
    const zap = ease(t, 18.6, 18.95);
    return (
      <PsxCanvas bg={mixSky(COVER.map((c, i) => mixC(c, RED[i], 0.45)), GOLDEN, zap)} light={1.0 + zap * 0.2} grade={LOOK} fog={[18, 95]} camera={wide({ position: [3.6, 2.2, 8.6], fov: 50, target: [0, 1.2, 3] })}>
        <RockSet f={f} red={0.45 * (1 - zap)} open={0.45 + zap * 0.6} />
        <Guy o={KEN} pose={{ ...STAND, y: ROCK_Y }} />
        {zap < 1 ? (
          <group position={dv} scale={1 - zap}>
            <Guy o={DEVIL} pose={{ ...STAND, yaw: PI, armL: [-0.15, 0.25, -0.2], armR: [-0.15, 0.25, -0.2] }}>
              {[-1, 1].map((k) => (
                <mesh key={k} position={[k * 0.17, 2.2, 0.02]} rotation={[0, 0, -k * 0.45]} material={psx("#1a0c0a", 0)}>
                  <coneGeometry args={[0.07, 0.32, 5]} />
                </mesh>
              ))}
            </Guy>
          </group>
        ) : null}
        {BAG_SPOTS.map((b, i) => (
          <group key={i} position={[dv[0] + Math.cos(b.a) * b.r, dv[1] + 0.2 + b.y, dv[2] + Math.sin(b.a) * b.r]} scale={pp(t, b.at) * (1 - zap)}>
            <Box s={[0.34, 0.38, 0.14]} r={[0, b.a, 0]} c={b.c} />
          </group>
        ))}
        {t >= 18.6 ? <Beam p={[dv[0], 0, dv[2]]} r={1.4 + zap} o={0.35} /> : null}
        <Burst t={t} at={18.9} p={[dv[0], 1.2, dv[2]]} c="#fff2b0" size={3} />
        <Shards t={t} at={18.9} p={[dv[0], 1.0, dv[2]]} c="#141416" n={14} seed={11} spread={4} />
      </PsxCanvas>
    );
  }
  const bow = ease(t, 19.8, 20.15);
  const raise: V3 = [-1.25, 0.35, -1.0];
  const pose: Pose = { ...SEIZA, y: ROCK_Y + SEIZA.y!, lean: bow * 0.95, headPitch: -0.35 * (1 - bow) + bow * 0.3, armL: bow > 0 ? [-1.2 * (1 - bow) - 0.6 * bow, 0.3, -0.6] : raise, armR: bow > 0 ? [-1.2 * (1 - bow) - 0.6 * bow, 0.3, -0.6] : raise };
  const cam: Cam = t < 19.3 ? wide({ position: [0.8, 1.6, 5.2], fov: 50, target: [0, 1.4, 0] }) : t < 19.8 ? { position: [0.5, 2.3, 2.0], fov: 46, target: [0, 1.9, 0.3] } : wide({ position: [4.6, 1.6, 2.6], fov: 50, target: [0, 1.2, 0] });
  const palmL = handPos(-1, raise, pose);
  const palmR = handPos(1, raise, pose);
  return (
    <PsxCanvas bg={sky(GOLDEN)} light={1.15} grade={LOOK} fog={[18, 95]} camera={cam}>
      <Cover f={f} open={1.05} torii={[9, 0, -22]} rough={0.6} />
      <Kabuto p={[-14, 5, -30]} s={3} r={[0.1, 0.5, 0]} open={0.3} />
      <Rock p={[0, 0, 0]} s={1.4} />
      <Box s={[0.9, 0.03, 1.4]} p={[0, ROCK_Y - 0.02, 0.15]} c="#2f6a4a" t="checker" />
      <Guy o={KEN} pose={pose} />
      <Beam p={[0, ROCK_Y, 0]} r={1.3} o={0.3} />
      {bow === 0 ? (
        <>
          <Ball rad={0.09} p={palmL} c="#fff2b0" e={1} />
          <Ball rad={0.09} p={palmR} c="#fff2b0" e={1} />
        </>
      ) : null}
      <Glint p={[0, 2.6, 0.4]} f={f} size={t >= 19.3 && t < 19.8 ? 0.5 : 0} />
      <Burst t={t} at={19.8} p={[0, 1.2, 0]} c="#fff2b0" size={2.5} face={[-PI / 2, 0, 0]} />
    </PsxCanvas>
  );
};

const CABLE_Y = TORII_TOP;
const Tightrope: React.FC<{ f: number; t: number; red: number; open: number; bolt: number }> = ({ f, t, red, open, bolt }) => {
  const kx = -3 + (t - 21.6) * 1.1;
  const wob = Math.sin(t * 5) * 0.12 + (t >= 23.3 && t < 23.8 ? Math.sin((t - 23.3) * 14) * 0.45 * (1 - (t - 23.3) / 0.5) : 0);
  const step = walk(f * 0.18, 0.35);
  const close = t >= 22.9 && t < 23.3;
  const cam: Cam = close ? { position: [kx + 1.4, CABLE_Y + 0.7, 3.4], fov: 48, target: [kx, CABLE_Y + 0.5, 0] } : { position: [kx + 1.6, CABLE_Y + 0.6, 7.6], fov: 52, target: [kx, CABLE_Y + 0.6, 0] };
  return (
    <PsxCanvas bg={mixSky(COVER, RED, red)} light={1.05 - red * 0.15} grade={LOOK} fog={[16, 90]} camera={cam}>
      <Cover f={f} red={red} open={open} torii={null} rough={1 + red * 1.5} />
      <group position={[-12, 0, 0]} rotation={[0, PI / 2, 0]}>
        <Torii p={[0, 0, 0]} />
      </group>
      <group position={[12, 0, 0]} rotation={[0, PI / 2, 0]}>
        <Torii p={[0, 0, 0]} />
      </group>
      <Stick a={[-12, CABLE_Y, 0]} b={[12, CABLE_Y, 0]} c="#141416" r={0.04} />
      <group position={[kx, CABLE_Y, 0]} rotation={[0, 0, wob]}>
        <Guy o={KEN} pose={{ ...step, yaw: PI / 2, armL: [0, 1.45, 0], armR: [0, 1.45, 0], headPitch: 0.25 }}>
          <Ball rad={0.09 + pp(t, 21.1) * 0.03} p={[0.08, 1.35, 0.22]} c="#ff4a6a" e={1} />
        </Guy>
      </group>
      {bolt > 0
        ? [-6, 3, 9].map((bx, i) => (
            <group key={i}>
              {Array.from({ length: 6 }, (_, j) => {
                const y0 = 20 - j * 3.4;
                const xa = bx + ((j * 37 + i * 11) % 7 - 3) * 0.5;
                const xb = bx + (((j + 1) * 37 + i * 11) % 7 - 3) * 0.5;
                return <Stick key={j} a={[xa, y0, -6 - i * 3]} b={[xb, y0 - 3.4, -6 - i * 3]} c="#fff8c0" e={1} r={0.12} />;
              })}
            </group>
          ))
        : null}
    </PsxCanvas>
  );
};

const Batin: React.FC<SceneProps> = ({ f, t }) => {
  if (t >= 21.6) return <Tightrope f={f} t={t} red={ease(t, 23.5, 23.85) * 0.4} open={0.45} bolt={0} />;
  const heart = ease(t, 20.7, 20.95);
  const beat = 1 + pp(t, 21.1, 0.15) * 0.5 + pp(t, 21.35, 0.15) * 0.4;
  const pose: Pose = { ...SEIZA, y: ROCK_Y + SEIZA.y!, armL: [-0.5, 0.2, -0.9], armR: [-0.5, 0.2, -0.9], headPitch: 0.25 };
  return (
    <PsxCanvas bg={sky(GOLDEN)} light={1.1} grade={LOOK} fog={[18, 95]} camera={{ position: [0.6, 2.0, 2.8], fov: 46, target: [0, 1.6, 0] }}>
      <Cover f={f} open={1.05} torii={[9, 0, -22]} rough={0.6} />
      <Rock p={[0, 0, 0]} s={1.4} />
      <Guy o={KEN} pose={pose}>
        <Ball rad={0.1 * heart * beat} p={[0.08, 1.35, 0.24]} c="#ff4a6a" e={1} />
      </Guy>
      <Beam p={[0, ROCK_Y, 0]} r={1.3 * (1 - heart * 0.7)} o={0.3} />
      <Burst t={t} at={21.1} p={[0.08, ROCK_Y + SEIZA.y! + 1.35, 0.3]} c="#ff6a8a" size={1.2} len={0.35} />
      <Burst t={t} at={21.35} p={[0.08, ROCK_Y + SEIZA.y! + 1.35, 0.3]} c="#ff6a8a" size={1.2} len={0.35} />
      <pointLight position={[0, 1.6, 0.8]} intensity={heart * 4} distance={4} color="#ff6a8a" />
    </PsxCanvas>
  );
};

const HELMS = [0, 1, 2, 3, 4, 5];
const Kiamat: React.FC<SceneProps> = ({ f, t }) => {
  const red = 0.4 + ease(t, 23.9, 24.3) * 0.6;
  const open = 0.45 + ease(t, 24.2, 24.4) * 1.0;
  if (t < 24.56) return <Tightrope f={f} t={t} red={red} open={open} bolt={0} />;
  if (t < 24.99) return <Tightrope f={f} t={t} red={1} open={open} bolt={1} />;
  const adv = ease(t, 24.99, 26.4);
  const side = t >= 25.94;
  const cam: Cam = side ? { position: [-14 + (t - 25.94) * 6, 2.2, 6], fov: 52, target: [-6 + (t - 25.94) * 6, 1.8, -12] } : { position: [6, 1.4, 9], fov: 52, target: [0, 2.5, -20] };
  return (
    <PsxCanvas bg={sky(RED)} light={0.95} grade={LOOK} fog={[16, 90]} camera={cam}>
      <Cover f={f} red={1} open={open} torii={[14, 0, -30]} rough={2.2} />
      <Rock p={[4, 0, 5]} s={1.4} />
      <Guy o={KEN} pose={{ ...STAND, x: 4, y: ROCK_Y, z: 5, yaw: PI + 0.3 }} />
      {HELMS.map((i) => {
        const z = -55 + adv * 34 + (i % 2) * 3;
        const x = -24 + i * 8;
        return <Kabuto key={i} p={[x, 0.8 + Math.sin(f * 0.1 + i) * 0.25, z]} s={2.2} r={[0.05, 0, Math.sin(f * 0.08 + i) * 0.06]} open={t >= 25.51 ? 0.6 + Math.sin(f * 0.3 + i) * 0.3 : 0.2} red={1} />;
      })}
      {HELMS.map((i) => <Box key={`w${i}`} s={[4.4, 0.35, 1.2]} p={[-24 + i * 8, 0.15, -55 + adv * 34 + (i % 2) * 3 + 2.4]} c="#eef6f0" e={0.2} />)}
    </PsxCanvas>
  );
};

const Katana: React.FC<{ a: V3; dir: V3 }> = ({ a, dir }) => <Stick a={a} b={[a[0] + dir[0], a[1] + dir[1], a[2] + dir[2]]} c="#d6d9de" e={0.3} r={0.02} />;
const Dove: React.FC<{ p: V3; f: number }> = ({ p, f }) => {
  const w = Math.sin(f * 0.9) * 0.7;
  return (
    <group position={p}>
      <Ball rad={0.14} s={[1, 0.8, 1.6]} c="#ffffff" e={0.3} />
      <Ball rad={0.08} p={[0, 0.08, 0.2]} c="#ffffff" e={0.3} />
      <Box s={[0.4, 0.03, 0.18]} p={[0.2, 0.04, 0]} r={[0, 0, w]} c="#f2f2ee" />
      <Box s={[0.4, 0.03, 0.18]} p={[-0.2, 0.04, 0]} r={[0, 0, -w]} c="#f2f2ee" />
    </group>
  );
};
const ArmorHead: React.FC<{ glow: boolean }> = ({ glow }) => (
  <>
    <Kabuto p={[0, 2.08, 0]} s={0.3} open={0.1} />
    {[-1, 1].map((k) => <Box key={k} s={[0.32, 0.36, 0.34]} p={[k * 0.55, 1.4, 0]} r={[0, 0, k * 0.3]} c={STEEL} />)}
    {glow ? [-1, 1].map((k) => <Box key={`e${k}`} s={[0.08, 0.03, 0.02]} p={[k * 0.09, 1.86, 0.27]} c="#ffb048" e={1} />) : null}
  </>
);
const Sand: React.FC = () => (
  <mesh position={[0, -0.9, 0]} material={psx("#e8d2a0", 0.05, "ground", 6)}>
    <cylinderGeometry args={[6, 8, 2, 12]} />
  </mesh>
);

const Perang: React.FC<SceneProps> = ({ f, t }) => {
  const rise = ease(t, 26.5, 27.1);
  const clash = t >= 27.31 && t < 27.83;
  const bow = ease(t, 27.83, 28.1) * (1 - ease(t, 28.5, 28.7));
  const kx = -1.2;
  const ax = 1.2;
  const kPose: Pose = clash ? { x: kx + 0.2, yaw: PI / 2 - 0.3, lean: 0.15, armR: [-1.55, 0.05, 0], armL: [-1.4, -0.3, -0.6], legL: [-0.7, 0.6], legR: [0.45, 0.1] } : { x: kx, yaw: PI / 2 - 0.3, lean: bow * 0.55, armR: [-0.4, 0.1, -0.3], armL: [0, 0.15, 0] };
  const aPose: Pose = clash ? { x: ax - 0.2, yaw: -PI / 2 + 0.3, lean: 0.15, armR: [-1.55, 0.05, 0], armL: [-1.4, -0.3, -0.6], legL: [-0.7, 0.6], legR: [0.45, 0.1] } : { x: ax, y: -2.6 + rise * 2.6, yaw: -PI / 2 + 0.3, lean: bow * 0.55, armR: [-0.4, 0.1, -0.3], armL: [0, 0.15, 0] };
  const kh = handPos(1, kPose.armR as V3, kPose);
  const ah = handPos(1, aPose.armR as V3, aPose);
  const book = t >= 28.52;
  const drop = ease(t, 28.52, 28.85);
  const shut = ease(t, 28.85, 29.04);
  const bk: V3 = [0, 8 - drop * 7.6, -2.6];
  const cam: Cam = t < 27.31 ? wide({ position: [0.6, 1.8, 7], fov: 50, target: [0, 1.4, 0] }) : t < 27.83 ? { position: [0.4, 1.7, 3.2], fov: 50, target: [0, 1.5, 0] } : t < 28.52 ? wide({ position: [0.5, 1.6, 6.5], fov: 50, target: [0, 1.7, 0] }) : { position: [1.5, 3.4, 10.5], fov: 52, target: [0, 1.6, -1.6] };
  return (
    <PsxCanvas bg={mixSky(RED, COVER, ease(t, 27.83, 28.4))} light={1.0} grade={LOOK} fog={[16, 90]} camera={cam}>
      <Cover f={f} red={1 - ease(t, 27.83, 28.4)} torii={[0, 0, -14]} rough={1.4} />
      <Sand />
      <Guy o={KEN} pose={kPose} />
      <Katana a={kh} dir={clash ? [1.0, 0.25, -0.1] : [0.3, -0.85, 0.2]} />
      <Guy o={ARMOR} pose={aPose}>
        <ArmorHead glow={t < 27.83} />
      </Guy>
      {aPose.y === undefined || aPose.y > -1.5 ? <Katana a={ah} dir={clash ? [-1.0, 0.25, -0.1] : [-0.3, -0.85, 0.2]} /> : null}
      <Burst t={t} at={26.6} p={[ax, 0.1, 0]} c="#eef6f0" size={2.5} face={[-PI / 2, 0, 0]} />
      <Shards t={t} at={26.6} p={[ax, 0.3, 0]} c="#cfe4dc" n={12} seed={13} />
      <Burst t={t} at={27.35} p={[0, 1.7, 0]} c="#ffb048" size={1.4} face={[0, PI / 2, 0]} />
      <Shards t={t} at={27.35} p={[0, 1.7, 0]} c="#ffd060" n={14} seed={14} />
      <Glint p={[0, 1.7, 0.2]} f={f} size={clash ? 0.5 : 0} />
      {t >= 28.08 && t < 28.9 ? <Dove p={[0, 1.6 + (t - 28.08) * 2.6, 0.3 + (t - 28.08) * 0.6]} f={f} /> : null}
      {book ? (
        <group position={bk}>
          <Box s={[3.4, 0.7, 4.4]} p={[0, 0.35, 0]} c="#f4ecd6" />
          <group position={[-1.7, 0.72, 0]} rotation={[0, 0, (1 - shut) * 1.6]}>
            <Box s={[3.5, 0.12, 4.5]} p={[1.75, 0, 0]} c="#6a1a18" />
          </group>
          <Box s={[3.5, 0.12, 4.5]} p={[0, -0.04, 0]} c="#6a1a18" />
          <Box s={[0.14, 0.86, 4.5]} p={[-1.72, 0.35, 0]} c="#4a1210" />
        </group>
      ) : null}
      <Burst t={t} at={29.04} p={[0, 0.8, -2.6]} c="#ffffff" size={4} face={[-PI / 2, 0, 0]} />
      <Shards t={t} at={29.04} p={[0, 0.5, -2.6]} c="#e8d2a0" n={16} seed={15} spread={5} />
    </PsxCanvas>
  );
};

const Suitcase: React.FC<{ p: V3; s?: number; lid?: number }> = ({ p, s = 1, lid = 0 }) => (
  <group position={p} scale={s}>
    <Box s={[1.0, 0.3, 0.7]} p={[0, 0.15, 0]} c="#6a1a18" />
    <group position={[0, 0.3, -0.35]} rotation={[-lid * 1.7, 0, 0]}>
      <Box s={[1.0, 0.28, 0.7]} p={[0, 0.14, 0.35]} c="#7a2220" />
    </group>
    <Box s={[0.3, 0.06, 0.06]} p={[0, 0.62 - lid * 0.3, 0.05]} c="#2a1410" />
  </group>
);
const Keranda: React.FC<{ p: V3; lid: number }> = ({ p, lid }) => (
  <group position={p}>
    {[-1, 1].map((k) => <Stick key={k} a={[k * 0.42, 0.55, -1.6]} b={[k * 0.42, 0.55, 1.6]} c="#6a4428" r={0.04} />)}
    {[[-0.4, -0.9], [0.4, -0.9], [-0.4, 0.9], [0.4, 0.9]].map(([x, z], i) => <Box key={i} s={[0.06, 0.55, 0.06]} p={[x, 0.27, z]} c="#5a3a22" />)}
    <Box s={[0.9, 0.06, 2.0]} p={[0, 0.58, 0]} c="#7a4c2c" />
    <group position={[0, 0.6, 0]} scale={[1, Math.max(0.01, lid), 1]}>
      <mesh rotation={[0, 0, PI / 2]} position={[0, 0, 0]} material={psx("#1e6a3a", 0.05)}>
        <cylinderGeometry args={[0.45, 0.45, 2.05, 10, 1, false, 0, PI]} />
      </mesh>
      <Box s={[0.94, 0.04, 2.1]} p={[0, 0.02, 0]} c="#e8bf45" e={0.3} />
    </group>
  </group>
);
const Kemas: React.FC<SceneProps> = ({ f, t }) => {
  const shrink = ease(t, 29.68, 30.0);
  const lid = t < 30.6 ? 1 : 1 - ease(t, 30.6, 30.8);
  const packing = t < 30.92;
  const doubt = ease(t, 31.32, 31.5);
  const intoBox = ease(t, 31.8, 32.05);
  const close = ease(t, 32.0, 32.2);
  const cloud: V3 = [0 + intoBox * 1.6, 2.4 + doubt * 0.4 - intoBox * 1.6, 0.2 + intoBox * 0.2];
  const pose: Pose = packing ? { ...SEIZA, armL: [-1.1 + Math.sin(f * 0.3) * 0.3, 0.1, -0.8], armR: [-1.1 - Math.sin(f * 0.3) * 0.3, 0.1, -0.8], headPitch: 0.45 } : { ...STAND, armR: t >= 31.4 ? [-2.6 + intoBox * 1.2, 0.2, -0.3] : [0, 0.1, 0], headPitch: t >= 31.32 && t < 31.8 ? -0.35 : 0 };
  const cam: Cam = t < 30.92 ? wide({ position: [1.4, 1.6, 5.4], fov: 50, target: [0, 0.9, 0.4] }) : t < 31.8 ? { position: [0.7, 2.4, 2.4], fov: 46, target: [0, 2.2, 0] } : wide({ position: [3.6, 2.0, 4.8], fov: 50, target: [0.9, 0.9, 0.3] });
  return (
    <PsxCanvas bg={sky(COVER)} light={1.05} grade={LOOK} fog={[16, 90]} camera={cam}>
      <Cover f={f} torii={[0, 0, -14]} rough={0.8} />
      <Sand />
      {shrink < 1 ? (
        <group position={[0, 0, 0.9]} scale={1 - shrink * 0.75}>
          <Box s={[3.5, 0.95, 4.5]} p={[0, 0.47, 0]} c="#6a1a18" />
        </group>
      ) : null}
      {shrink >= 1 && t < 31.8 ? <Suitcase p={[0, 0, 0.9]} lid={lid} /> : null}
      {t >= 31.8 ? <Suitcase p={[-1.4, 0, 0.6]} /> : null}
      {packing && lid > 0.5 ? [0, 1, 2].map((i) => <Box key={i} s={[0.5, 0.06, 0.4]} p={[0, 0.32 + i * 0.06 * ease(t, 30.0 + i * 0.15, 30.2 + i * 0.15), 0.9]} c={["#f2f0ea", "#2f55b0", "#141416"][i]} />) : null}
      <Guy o={KEN} pose={pose} />
      {doubt > 0 && intoBox < 1 ? (
        <group position={cloud} scale={doubt * 0.45 * (1 - intoBox * 0.6)}>
          <Ball rad={0.5} c="#6a6e76" e={0.05} />
          <Ball rad={0.38} p={[0.45, -0.08, 0]} c="#5a5e66" />
          <Ball rad={0.36} p={[-0.45, -0.1, 0.05]} c="#5a5e66" />
          {[0, 1, 2].map((i) => <Box key={i} s={[0.03, 0.18, 0.03]} p={[(i - 1) * 0.3, -0.6 - ((f * 0.1 + i * 0.3) % 0.6), 0]} c="#9ab4d0" e={0.4} />)}
        </group>
      ) : null}
      {t >= 31.6 ? <Keranda p={[1.6, 0, 0.4]} lid={close} /> : null}
      <Burst t={t} at={32.1} p={[1.6, 0.7, 0.4]} c="#e8d2a0" size={2} face={[-PI / 2, 0, 0]} />
      <Shards t={t} at={32.1} p={[1.6, 0.6, 0.4]} c="#e8d2a0" n={10} seed={17} />
    </PsxCanvas>
  );
};

const CRACKS = (() => {
  const r = rnd(21);
  return Array.from({ length: 60 }, () => ({ x: (r() - 0.5) * 30, z: (r() - 0.5) * 30 - 4, a: r() * PI, l: 0.8 + r() * 2.4 }));
})();
const SPROUTS = Array.from({ length: 22 }, (_, i) => {
  const a = i * 2.39;
  const r = 0.9 + Math.sqrt(i) * 0.9;
  return { x: Math.cos(a) * r + 1.6, z: Math.sin(a) * r + 0.6, d: r };
});
const CHROME = "#dfe4ea";
const Tap: React.FC<{ p: V3; s: number; turn: number; wob?: number }> = ({ p, s, turn, wob = 0 }) => (
  <group position={p} scale={s} rotation={[0, 0, wob]}>
    <Cyl top={0.6} bot={0.75} h={0.22} p={[0, 0.11, 0]} c="#9aa3b2" seg={14} />
    <Cyl top={0.34} bot={0.4} h={2.6} p={[0, 1.5, 0]} c={CHROME} seg={12} />
    {[0.6, 1.4, 2.2].map((y) => <Cyl key={y} top={0.42} bot={0.42} h={0.08} p={[0, y, 0]} c="#9aa3b2" seg={12} />)}
    <Box s={[0.05, 2.4, 0.05]} p={[-0.2, 1.5, 0.3]} c="#ffffff" e={0.6} />
    <Ball rad={0.6} s={[1, 0.85, 1]} p={[0, 3.0, 0]} c={CHROME} detail={2} />
    <mesh position={[0.9, 3.0, 0]} material={psx(CHROME, 0.08)}>
      <torusGeometry args={[0.9, 0.24, 8, 16, PI]} />
    </mesh>
    <Cyl top={0.24} bot={0.24} h={0.4} p={[1.8, 2.8, 0]} c={CHROME} seg={10} />
    <Cyl top={0.29} bot={0.29} h={0.12} p={[1.8, 2.55, 0]} c="#9aa3b2" seg={10} />
    <Cyl top={0.2} bot={0.2} h={0.03} p={[1.8, 2.48, 0]} c="#3a3e48" seg={10} />
    <group position={[0, 3.45, 0]} rotation={[0, turn * PI * 3, 0]}>
      <Cyl top={0.12} bot={0.16} h={0.4} p={[0, 0.2, 0]} c={CHROME} seg={8} />
      {[0, 1, 2, 3].map((i) => (
        <group key={i} rotation={[0, (i * PI) / 2, 0]}>
          <Cyl top={0.08} bot={0.1} h={0.7} p={[0.4, 0.42, 0]} r={[0, 0, PI / 2]} c={CHROME} seg={6} />
          <Ball rad={0.13} p={[0.78, 0.42, 0]} c={CHROME} />
        </group>
      ))}
      <Cyl top={0.15} bot={0.15} h={0.08} p={[0, 0.46, 0]} c="#b8261c" seg={10} />
    </group>
  </group>
);
const DROPS = [33.05, 33.45, 33.75, 34.1, 34.4, 34.7, 35.0, 35.3];
const DRIP_G = 14;
const Keran: React.FC<SceneProps> = ({ f, t }) => {
  const rise = ease(t, 32.33, 32.75);
  const pop = pp(t, 32.33, 0.5);
  const sc = 0.15 + 0.85 * Math.min(1.1, pop);
  const dry = t >= 34.04;
  const tapP: V3 = [1.6, -3.4 * (1 - rise), 0.4];
  const spoutY = tapP[1] + 2.45 * sc;
  const spout: V3 = [tapP[0] + 1.8 * sc, spoutY, tapP[2]];
  const fallT = Math.sqrt((2 * Math.max(0.1, spoutY)) / DRIP_G);
  const wob = DROPS.reduce((w, d) => w + punch(t, d, 0.25) * 0.025 * Math.sin((t - d) * 40), 0) + punch(t, 32.75, 0.4) * 0.06 * Math.sin((t - 32.75) * 30);
  const pool = DROPS.filter((d) => t > d + fallT).length;
  const cam: Cam = t < 32.6 ? { position: [4.4, 1.6, 4.4], fov: 50, target: [1.8, 0.6 + rise * 2.0, 0.4] } : dry ? { position: [7.5, 3.0, 11], fov: 52, target: [2.4, 1.6, 0] } : wide({ position: [6.0, 2.4, 7.2], fov: 50, target: [2.4, 1.9, 0.4] });
  return (
    <PsxCanvas bg={dry ? sky(DRY) : sky(COVER)} light={dry ? 1.15 : 1.05} grade={dry ? DRY_LOOK : LOOK} fog={dry ? [18, 80] : [16, 90]} camera={cam}>
      {dry ? <DryGround /> : (
        <>
          <Cover f={f} torii={[0, 0, -14]} rough={0.8} />
          <Sand />
        </>
      )}
      {!dry && t < 32.75 ? (
        <group position={[0, -rise * 1.2, 0]} rotation={[0, 0, rise * 0.5]}>
          <Keranda p={[1.6 - rise * 1.4, 0, 0.4]} lid={1} />
        </group>
      ) : null}
      <Shards t={t} at={32.4} p={[1.6, 0.2, 0.4]} c="#e8d2a0" n={14} seed={31} spread={4} />
      <Burst t={t} at={32.4} p={[1.6, 0.05, 0.4]} c="#e8d2a0" size={3} face={[-PI / 2, 0, 0]} />
      <Tap p={tapP} s={sc} turn={ease(t, 32.6, 33.0)} wob={wob} />
      <Guy o={KEN} pose={dry ? { ...SEIZA, x: -0.6, z: 1.8, yaw: 0.6, headPitch: 0.35, armL: [-0.9, 0.2, -0.6], armR: [-0.9, 0.2, -0.6] } : { ...STAND, x: -1.4, z: 0.6, yaw: 0.9, headPitch: -0.3 - rise * 0.2 }} />
      {DROPS.map((d, i) => {
        const form = (t - (d - 0.22)) / 0.22;
        if (form < 0) return null;
        if (t < d) return <Ball key={i} rad={0.17 * Math.min(1, form)} s={[1, 1.15 + form * 0.3, 1]} p={[spout[0], spout[1] - 0.12 - form * 0.08, spout[2]]} c="#f2c84a" e={0.8} />;
        const dt = t - d;
        if (dt > fallT) return null;
        return <Ball key={i} rad={0.17} s={[0.85, 1.5, 0.85]} p={[spout[0], spout[1] - 0.2 - 0.5 * DRIP_G * dt * dt, spout[2]]} c="#f2c84a" e={0.8} />;
      })}
      {DROPS.map((d, i) => <Burst key={`b${i}`} t={t} at={d + fallT} p={[spout[0], 0.05, spout[2]]} c="#ffd860" size={1.1} face={[-PI / 2, 0, 0]} />)}
      {DROPS.map((d, i) => <Shards key={`s${i}`} t={t} at={d + fallT} p={[spout[0], 0.1, spout[2]]} c="#ffd860" n={6} seed={40 + i} spread={1.6} />)}
      {pool > 0 ? <Cyl top={0.25 + pool * 0.12} bot={0.25 + pool * 0.12} h={0.03} p={[spout[0], 0.03, spout[2]]} c="#f2c84a" seg={14} /> : null}
      {dry
        ? SPROUTS.map((s, i) => {
            const g = pp(t, 34.6 + s.d * 0.08, 0.25);
            return g <= 0 ? null : (
              <group key={i} position={[s.x, 0, s.z]} scale={g}>
                <Cyl top={0.03} bot={0.05} h={0.5} p={[0, 0.25, 0]} c="#e8bf45" />
                <Ball rad={0.13} p={[0, 0.55, 0]} c="#ffd860" e={0.7} />
                <Box s={[0.3, 0.03, 0.12]} p={[0.12, 0.3, 0]} r={[0, 0, 0.4]} c="#e8bf45" e={0.4} />
              </group>
            );
          })
        : null}
      <Glint p={[tapP[0] - 0.2 * sc, tapP[1] + 3.2 * sc, tapP[2] + 0.5]} f={f} size={t >= 32.75 && !dry ? 0.5 : 0} />
    </PsxCanvas>
  );
};

const DryGround: React.FC = () => (
  <>
    <Floor c="#c8945a" t="ground" />
    {CRACKS.map((c, i) => <Box key={i} s={[c.l, 0.02, 0.06]} p={[c.x, 0.02, c.z]} r={[0, c.a, 0]} c="#5a3a22" />)}
    <mesh position={[-10, 14, -60]} material={psx("#ff5a2a", 1)}>
      <sphereGeometry args={[9, 16, 12]} />
    </mesh>
    <Peaks red={0.6} />
  </>
);
const DRY_LOOK = "saturate(1.2) contrast(1.15) brightness(1.05) sepia(0.15)";
const Nail: React.FC<{ p: V3; up: number; gold?: boolean }> = ({ p, up, gold }) => (
  <group position={[p[0], p[1] + up, p[2]]}>
    <Cyl top={0.05} bot={0.03} h={0.7} p={[0, -0.25, 0]} c={gold ? "#e8bf45" : "#9aa0aa"} />
    <Cyl top={0.14} bot={0.14} h={0.05} p={[0, 0.1, 0]} c={gold ? "#ffd860" : "#b8bec8"} />
  </group>
);
const HAM_L = 2.7;
const Palu: React.FC = () => (
  <>
    <Cyl top={0.08} bot={0.1} h={HAM_L} p={[-HAM_L / 2, 0, 0]} r={[0, 0, PI / 2]} c="#a06a3a" seg={8} />
    <Cyl top={0.12} bot={0.12} h={0.9} p={[-0.45, 0, 0]} r={[0, 0, PI / 2]} c="#2a2628" seg={8} />
    {[0.15, 0.4, 0.65].map((x) => <Cyl key={x} top={0.13} bot={0.13} h={0.05} p={[-x, 0, 0]} r={[0, 0, PI / 2]} c="#b8261c" seg={8} />)}
    <group position={[-HAM_L, 0, 0]}>
      <Box s={[0.38, 0.34, 0.38]} c="#5e687a" />
      <Cyl top={0.2} bot={0.24} h={0.32} p={[0, -0.33, 0]} c="#7c879a" seg={10} />
      <Cyl top={0.26} bot={0.26} h={0.06} p={[0, -0.5, 0]} c={SILVER} seg={10} />
      {[-1, 1].map((k) => (
        <group key={k}>
          <Box s={[0.12, 0.42, 0.11]} p={[0.08, 0.33, k * 0.09]} r={[0, 0, -0.35]} c="#5e687a" />
          <Box s={[0.1, 0.24, 0.09]} p={[0.3, 0.58, k * 0.1]} r={[0, 0, -1.0]} c="#4a5060" />
        </group>
      ))}
      <Box s={[0.4, 0.04, 0.4]} p={[0, 0.17, 0]} c="#ffffff" e={0.3} />
    </group>
  </>
);
const Paku: React.FC<SceneProps> = ({ f, t }) => {
  const stick = ease(t, 36.15, 36.35);
  const swing = Math.min(1, Math.max(0, (t - 36.3) / 0.22));
  const hit = t >= 36.52;
  const ang = t < 36.3 ? -1.2 - ease(t, 35.9, 36.3) * 0.75 + Math.sin(t * 6) * 0.04 : !hit ? -1.95 * (1 - swing * swing) : t < 36.8 ? -0.35 * Math.abs(Math.sin(((t - 36.52) / 0.28) * PI)) : -0.05 - ease(t, 36.8, 37.3) * 1.0;
  const nailUp = hit ? Math.max(0, 0.05 * Math.sin(((t - 36.52) / 0.15) * PI)) * (t < 36.67 ? 1 : 0) : stick * 0.45;
  const nx = 0.8;
  const bpX = -2.4 + ease(t, 36.98, 37.35) * 1.2;
  const wag = t >= 37.35 ? Math.sin(t * 16) * 0.35 : 0;
  const shake = punch(t, 36.52, 0.3) * 0.15;
  const cam: Cam =
    t < 36.15
      ? { position: [nx + 1.2, 0.7, 2.0], fov: 46, target: [nx, 0.3, 0] }
      : t < 36.52
      ? wide({ position: [nx + 0.6, 1.6, 6.0], fov: 50, target: [nx + 1.4, 1.5, 0] })
      : t < 36.98
        ? wide({ position: [3.4 + shake, 1.6 + shake, 4.6], fov: 50, target: [0.4, 1.0, 0] })
        : { position: [3.2, 1.9, 0.6], fov: 50, target: [-1.2, 1.5, -0.2] };
  const bPose: Pose = { ...STAND, x: bpX, z: -0.3, yaw: 0.9, armR: [-2.2, 0.3, -0.8 + wag], armL: [0, 0.15, 0], headPitch: 0.05 };
  return (
    <PsxCanvas bg={sky(DRY)} light={1.15} grade={DRY_LOOK} fog={[18, 80]} camera={cam}>
      <DryGround />
      {[-1.2, -0.6, 0, 0.6, 1.4, 2.0].map((x, i) => <Nail key={i} p={[x, 0, 0.5]} up={0.02} gold />)}
      <Nail p={[nx, 0, 0]} up={nailUp} gold />
      <group position={[nx + HAM_L, 0.5, 0]} rotation={[0, 0, ang]}>
        <Palu />
      </group>
      {t >= 36.3 && t < 36.52
        ? [0.25, 0.5, 0.75].map((k) => {
            const a2 = -1.95 * (1 - (swing * 0.9 + k * 0.1) ** 2);
            return <Box key={k} s={[0.6, 0.04, 0.04]} p={[nx + HAM_L - Math.cos(a2) * (HAM_L + 0.3), 0.5 - Math.sin(a2) * (HAM_L + 0.3), 0.3]} r={[0, 0, a2 + PI / 2]} c="#ffffff" e={1 - k * 0.5} />;
          })
        : null}
      <Shards t={t} at={36.52} p={[nx, 0.15, 0]} c="#ffd860" n={10} seed={33} spread={4} />
      {hit ? [0.4, 1.3, 2.2, 3.1, 4.0, 5.0].map((a, i) => <Box key={i} s={[0.9 * ease(t, 36.52, 36.7), 0.02, 0.05]} p={[nx + Math.cos(a) * 0.5, 0.025, Math.sin(a) * 0.5]} r={[0, -a, 0]} c="#3a2214" />) : null}
      <Burst t={t} at={36.52} p={[nx, 0.1, 0]} c="#ffffff" size={2.4} face={[-PI / 2, 0, 0]} />
      <Shards t={t} at={36.52} p={[nx, 0.2, 0]} c="#c8945a" n={12} seed={19} />
      <Guy o={KEN} pose={{ ...STAND, x: 0.4, z: 1.2, yaw: t >= 36.98 ? -2.2 : -0.4, lean: punch(t, 36.52, 0.4) * -0.3, headPitch: t >= 37.8 ? Math.abs(Math.sin(t * 9)) * 0.3 : 0 }} />
      {t >= 36.98 ? (
        <Guy o={BAPAK} pose={bPose}>
          <Cyl top={0.27} bot={0.28} h={0.18} p={[0, 2.13, 0]} s={[1, 1, 0.8]} c="#141416" />
        </Guy>
      ) : null}
      {[37.8, 38.0, 38.2, 38.4, 38.6].map((a, i) => {
        const k = (t - a) / 0.5;
        return k < 0 || k > 1 ? null : (
          <mesh key={i} position={[bpX + 0.3 + k * 1.2, 1.85, -0.1 + k * 0.6]} rotation={[0, PI / 2 - 0.3, 0]} scale={0.15 + k * 0.5} material={psx("#ffffff", 1 - k)}>
            <torusGeometry args={[1, 0.06, 4, 16]} />
          </mesh>
        );
      })}
    </PsxCanvas>
  );
};

const RollClock: React.FC<{ p: V3; roll: number; spin: number }> = ({ p, roll, spin }) => (
  <group position={p} rotation={[0, 0, roll]}>
    <Cyl top={2.2} bot={2.2} h={0.5} r={[PI / 2, 0, 0]} c="#2a2628" seg={16} />
    <Cyl top={2.0} bot={2.0} h={0.52} r={[PI / 2, 0, 0]} c="#f6f0e0" seg={16} />
    {Array.from({ length: 12 }, (_, i) => <Box key={i} s={[0.12, 0.34, 0.1]} p={[Math.sin((i * PI) / 6) * 1.7, Math.cos((i * PI) / 6) * 1.7, 0.27]} r={[0, 0, -(i * PI) / 6]} c="#2a2628" />)}
    <group position={[0, 0, 0.3]} rotation={[0, 0, -spin]}>
      <Box s={[0.12, 1.5, 0.05]} p={[0, 0.7, 0]} c="#b8261c" />
    </group>
    <group position={[0, 0, 0.32]} rotation={[0, 0, -spin * 0.08]}>
      <Box s={[0.16, 1.0, 0.05]} p={[0, 0.45, 0]} c="#141416" />
    </group>
  </group>
);
const Watch: React.FC<{ p: V3; r?: V3; s?: number; f: number }> = ({ p, r = [0, 0, 0], s = 1, f }) => (
  <group position={p} rotation={r} scale={s}>
    <Cyl top={0.12} bot={0.12} h={0.05} r={[PI / 2, 0, 0]} c="#e8bf45" seg={12} />
    <Cyl top={0.1} bot={0.1} h={0.056} r={[PI / 2, 0, 0]} c="#f6f0e0" seg={12} />
    <Box s={[0.012, 0.08, 0.01]} p={[0, 0.03, 0.032]} r={[0, 0, -f * 0.2]} c="#141416" />
    <Box s={[0.014, 0.055, 0.01]} p={[0.018, 0.01, 0.033]} c="#b8261c" />
    <Box s={[0.04, 0.03, 0.03]} p={[0.135, 0, 0]} c="#e8bf45" />
    <mesh position={[0, 0, -0.11]} rotation={[0, PI / 2, 0]} scale={[1, 1.05, 1]} material={psx("#4a2a18", 0)}>
      <torusGeometry args={[0.12, 0.028, 4, 14]} />
    </mesh>
    <Box s={[0.05, 0.03, 0.04]} p={[0, -0.13, -0.18]} c="#c9ced6" />
  </group>
);
const SNAP = 40.86;
const DROP_G = 16;
const RUN_V = 7.5;
const LOOK_ARM: V3 = [-1.4, -0.35, -1.5];
const Lari: React.FC<SceneProps> = ({ f, t }) => {
  const wrist = t >= 40.11;
  const snap = t >= SNAP;
  const run = walk(f * 0.55, 0.9);
  const pose: Pose = !wrist ? { ...run, lean: 0.35 } : snap ? { ...run, lean: 0.25, armL: [-0.75 - ease(t, SNAP, SNAP + 0.25) * 0.35, 0.15, -0.15], headPitch: 0.55, headYaw: 0.5 * ease(t, 41.05, 41.35) } : { ...run, lean: 0.25, armL: LOOK_ARM, headPitch: 0.35 };
  const wristP = handPos(-1, pose.armL as V3, pose);
  const f0 = Math.round(((SNAP - 38.85) * FPS) / 2) * 2;
  const w0 = handPos(-1, LOOK_ARM, { ...walk(f0 * 0.55, 0.9), lean: 0.25, armL: LOOK_ARM });
  const clockZ = -4.6 + ease(t, SNAP, 41.45) * 1.9;
  const front = clockZ + 0.3;
  const dt = t - SNAP;
  const tl = Math.sqrt((2 * Math.max(0.05, w0[1] - 0.07)) / DROP_G);
  const land: V3 = [w0[0] - tl * 2.2, 0.07, w0[2] + tl * 1.2];
  let wp: V3 = [wristP[0], wristP[1] + 0.06, wristP[2]];
  let wr: V3 = [0, 0, 0];
  let crushed = false;
  let tc = 99;
  for (let k = 0; k < 60; k++) {
    const tt = SNAP + tl + k / 30;
    if (land[2] - (k / 30) * RUN_V <= -4.6 + ease(tt, SNAP, 41.45) * 1.9 + 0.3) {
      tc = tt;
      break;
    }
  }
  if (snap) {
    if (dt < tl) {
      wp = [w0[0] - dt * 2.2, w0[1] - 0.5 * DROP_G * dt * dt, w0[2] + dt * 1.2];
      wr = [dt * 16, dt * 9, dt * 6];
    } else {
      const d2 = dt - tl;
      const hop = d2 < 0.2 ? Math.sin((d2 / 0.2) * PI) * 0.18 : d2 < 0.32 ? Math.sin(((d2 - 0.2) / 0.12) * PI) * 0.05 : 0;
      wp = [land[0], land[1] + hop, land[2] - d2 * RUN_V];
      wr = [-PI / 2 + (d2 < 0.32 ? Math.sin(d2 * 30) * 0.4 : 0), 0, d2 * 7];
      crushed = wp[2] <= front;
    }
  }
  const cam: Cam = !wrist
    ? wide({ position: [0.6, 0.9, 4.2], fov: 54, target: [0, 1.4, -1] })
    : !snap
      ? { position: [wristP[0] - 0.7, wristP[1] + 0.35, wristP[2] + 1.1], fov: 46, target: [wristP[0], wristP[1], wristP[2]] }
      : { position: [-2.8, 1.2, 2.6], fov: 54, target: [-0.2, 0.7, -1.0] };
  return (
    <PsxCanvas bg={sky(DRY)} light={1.15} grade={DRY_LOOK} fog={[18, 80]} camera={cam}>
      <Floor c="#c8945a" t="ground" />
      {CRACKS.map((c, i) => <Box key={i} s={[c.l, 0.02, 0.06]} p={[c.x, 0.02, ((((c.z - (f / FPS) * RUN_V) % 30) + 30) % 30) - 22]} r={[0, c.a, 0]} c="#5a3a22" />)}
      <mesh position={[-10, 14, -60]} material={psx("#ff5a2a", 1)}>
        <sphereGeometry args={[9, 16, 12]} />
      </mesh>
      <Peaks red={0.6} />
      <Guy o={KEN} pose={pose} />
      <RollClock p={[0, 2.2, clockZ + Math.sin(f * 0.2) * 0.1]} roll={f * 0.12} spin={f * 0.5} />
      {!crushed ? <Watch p={wp} r={wr} s={snap ? 1.7 : 1.3} f={f} /> : null}
      {!snap ? null : <Glint p={[w0[0], w0[1], w0[2] + 0.15]} f={f} size={dt < 0.15 ? 0.35 : 0} />}
      <Burst t={t} at={SNAP + tl} p={[land[0], 0.06, land[2]]} c="#ffffff" size={0.45} len={0.3} face={[-PI / 2, 0, 0]} />
      <Burst t={t} at={tc} p={[land[0], 0.3, front]} c="#ffffff" size={0.6} len={0.35} face={[0, PI / 2, 0]} />
      <Shards t={t} at={tc} p={[land[0], 0.2, front]} c="#e8bf45" n={12} seed={23} spread={2.4} />
      <Shards t={t} at={tc} p={[land[0], 0.2, front]} c="#f6f0e0" n={6} seed={24} spread={2} />
      <Glint p={[wristP[0], wristP[1] + 0.1, wristP[2] + 0.1]} f={f} size={wrist && !snap ? 0.25 : 0} />
    </PsxCanvas>
  );
};

const Gear: React.FC<{ p: V3; r: number; spin: number; c: string }> = ({ p, r, spin, c }) => {
  const n = Math.round(r * 7);
  return (
    <group position={p} rotation={[0, 0, spin]}>
      <Cyl top={r} bot={r} h={0.4} r={[PI / 2, 0, 0]} c={c} seg={16} />
      <Cyl top={r * 0.25} bot={r * 0.25} h={0.5} r={[PI / 2, 0, 0]} c="#2a2628" seg={8} />
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * PI * 2;
        return <Box key={i} s={[0.35, 0.4, 0.4]} p={[Math.cos(a) * (r + 0.15), Math.sin(a) * (r + 0.15), 0]} r={[0, 0, a]} c={c} />;
      })}
    </group>
  );
};
const SLOPE = 0.26;
const Proses: React.FC<SceneProps> = ({ f, t }) => {
  if (t < 42.95) {
    const crush = ease(t, 42.25, 42.5);
    return (
      <PsxCanvas bg={sky(DRY)} light={1.1} grade={DRY_LOOK} fog={[18, 80]} camera={wide({ position: [1.4, 2.0, 7.4], fov: 52, target: [0, 2.2, -2] })}>
        <DryGround />
        <Gear p={[-2.1, 3.0, -3]} r={2.0} spin={f * 0.05} c="#8a7a5a" />
        <Gear p={[2.0, 3.0, -3]} r={1.9} spin={-f * 0.05 + 0.2} c="#9a8a6a" />
        <Gear p={[-4.6, 5.6, -3.6]} r={1.4} spin={-f * 0.07} c="#6a5a40" />
        <Gear p={[4.4, 5.8, -3.6]} r={1.5} spin={f * 0.07} c="#6a5a40" />
        {crush < 1 ? <Ball rad={0.7} s={[1, 1 - crush * 0.7, 1]} p={[0, 3.0 - crush * 0.3, -2.6]} c="#6a6e76" /> : null}
        <Shards t={t} at={42.5} p={[0, 2.6, -2.4]} c="#6a6e76" n={14} seed={25} spread={4} />
        <Guy o={KEN} pose={{ ...STAND, yaw: 0.2, headPitch: -0.35, lean: -0.1 }} />
      </PsxCanvas>
    );
  }
  const push = (t - 42.95) * 0.55;
  const max = t >= 43.55;
  const shake = max ? jit(f, 3, 0.06) : 0;
  const pose: Pose = { x: push - 1.25, y: 0, yaw: PI / 2, lean: 0.85, armL: [-1.4, 0.1, -0.3], armR: [-1.4, 0.1, -0.3], legL: [-0.2 + Math.sin(f * 0.25) * 0.4, 0.4], legR: [0.5 - Math.sin(f * 0.25) * 0.4, 0.2], headPitch: -0.4 };
  return (
    <PsxCanvas bg={sky(DRY)} light={1.1} grade={DRY_LOOK} fog={[18, 80]} camera={wide({ position: [0.6 + shake, 2.2 + shake, 7.6], fov: 50, target: [0.4, 1.8, 0] })}>
      <DryGround />
      <group rotation={[0, 0, SLOPE]}>
        <Box s={[30, 0.4, 6]} p={[0, -0.2, 0]} c="#b8844a" t="ground" />
        <Ball rad={1.3} p={[push + 0.6, 1.3, 0]} c="#6a6e76" />
        <Guy o={KEN} pose={pose} />
        <Sweat f={f} p={[push - 0.5, 2.3, 0]} on />
      </group>
      <Burst t={t} at={43.55} p={[0, 1.6, 0.4]} c="#ffffff" size={2.6} />
    </PsxCanvas>
  );
};

const EYE_Y = 1.825;
const Eyes: React.FC<{ lid: number; f: number }> = ({ lid, f }) => (
  <>
    {[-1, 1].map((k) => (
      <group key={k} position={[k * 0.098, EYE_Y, 0.272]}>
        <Box s={[0.1, 0.07, 0.01]} c="#ffffff" />
        <Box s={[0.035, 0.035, 0.01]} p={[Math.sin(f * 0.4) * 0.015, 0, 0.006]} c="#141416" />
        <Box s={[0.11, 0.075 * lid, 0.012]} p={[0, 0.035 - 0.0375 * lid, 0.01]} c={KEN.skin!} />
      </group>
    ))}
  </>
);
const Mata: React.FC<SceneProps> = ({ f, t }) => {
  if (t < 44.78) {
    const up = ease(t, 44.22, 44.75);
    return (
      <PsxCanvas bg={mixSky(DRY, NIGHT, up)} light={1.1 - up * 0.25} grade={LOOK} fog={[18, 80]} camera={{ position: [1.5, 1.0, 7], fov: 54, target: [0, 3 + up * 4, -2] }}>
        <DryGround />
        <group rotation={[0, 0, SLOPE]}>
          <Box s={[30, 0.4, 6]} p={[0, -0.2, 0]} c="#b8844a" t="ground" />
        </group>
        <Ball rad={1.3} p={[0.6, 1.6 + up * 7, -2]} c={mixC("#6a6e76", "#f4f0d8", up)} e={up} detail={2} />
        <Guy o={KEN} pose={{ ...STAND, x: -1.6, headPitch: -0.5, armL: [0, 0.2, 0], armR: [0, 0.2, 0] }} />
      </PsxCanvas>
    );
  }
  const tryClose = ease(t, 45.04, 45.25) * (1 - ease(t, 45.4, 45.45));
  const hands = t >= 46.1;
  const force = ease(t, 46.54, 46.98);
  const lid = hands ? Math.min(1, 0.3 + force * 0.7 + jit(f, 2, 0.08)) : tryClose;
  const shake = hands && t < 46.98 ? jit(f, 4, 0.03) : 0;
  const armUp: V3 = [-2.6, -0.45, -1.6];
  const pose: Pose = { armL: hands ? armUp : [0, 0.2, 0], armR: hands ? armUp : [0, 0.2, 0], headYaw: shake };
  const extreme = t >= 45.74 && t < 46.1;
  const cam: Cam = extreme ? { position: [0.05, 1.7, -0.2], fov: 40, target: [0, 0.72, -0.84] } : { position: [0.9, 3.2, 0.3], fov: 50, target: [0, 0.6, -0.5] };
  const fade = ease(t, 47.1, 47.7);
  return (
    <AbsoluteFill>
      <PsxCanvas bg={sky(NIGHT)} light={0.85} grade={LOOK} fog={[8, 30]} camera={cam}>
        <Floor c="#2a2a4a" t="noise" />
        <Box s={[1.4, 0.4, 2.6]} p={[0, 0.2, 0]} c="#4a3a2a" />
        <Box s={[1.3, 0.14, 2.5]} p={[0, 0.45, 0]} c="#e8e6f0" />
        <Box s={[0.9, 0.14, 0.45]} p={[0, 0.58, -1.0]} c="#ffffff" />
        <Box s={[1.36, 0.08, 1.4]} p={[0, 0.72, 0.5]} c="#3a4a8a" t="checker" />
        <Lying p={[0, 0.72, 1.0]}>
          <Guy o={KEN} pose={pose}>
            <Eyes lid={lid} f={f} />
          </Guy>
        </Lying>
        <Box s={[6, 4, 0.2]} p={[0, 2, -2.2]} c="#262a50" />
        <Box s={[1.4, 1.2, 0.05]} p={[1.6, 2.4, -2.08]} c="#0e1230" />
        <Ball rad={0.3} p={[1.7, 2.5, -2.04]} s={[1, 1, 0.2]} c="#f4f0d8" e={1} />
        <pointLight position={[1.2, 3, 0.5]} intensity={6} distance={8} color="#b0c0ff" />
      </PsxCanvas>
      <AbsoluteFill style={{ background: "#000", opacity: fade }} />
    </AbsoluteFill>
  );
};

const StiltHouse: React.FC<{ p: V3; c: string; yaw?: number }> = ({ p, c, yaw = 0 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    {[[-0.9, -0.7], [0.9, -0.7], [-0.9, 0.7], [0.9, 0.7]].map(([x, z], i) => <Cyl key={i} top={0.07} bot={0.07} h={1.0} p={[x, 0.5, z]} c="#5a3a22" />)}
    <Box s={[2.2, 1.3, 1.8]} p={[0, 1.65, 0]} c={c} />
    <Box s={[0.4, 0.7, 0.05]} p={[0, 1.45, 0.92]} c="#3a2214" />
    <Box s={[0.4, 0.35, 0.05]} p={[0.65, 1.75, 0.92]} c="#2a3440" />
    <mesh position={[0, 2.85, 0]} rotation={[0, PI / 4, 0]} material={psx("#6a3a22", 0)}>
      <coneGeometry args={[1.85, 1.1, 4]} />
    </mesh>
  </group>
);
const Palm: React.FC<{ p: V3; f: number; s?: number }> = ({ p, f, s = 1 }) => (
  <group position={p} scale={s}>
    <Cyl top={0.08} bot={0.13} h={3.6} p={[0, 1.8, 0]} r={[0, 0, 0.08]} c="#7a5a3a" />
    {[0, 1, 2, 3, 4].map((i) => <Box key={i} s={[1.5, 0.05, 0.32]} p={[Math.cos(i * 1.26) * 0.65 + 0.15, 3.5, Math.sin(i * 1.26) * 0.65]} r={[0, -i * 1.26, -0.45 + Math.sin(f * 0.05 + i) * 0.06]} c="#3f8a45" />)}
  </group>
);
const Rantang: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    {[0, 1, 2].map((i) => (
      <group key={i}>
        <Cyl top={0.13} bot={0.13} h={0.1} p={[0, i * 0.11, 0]} c="#3f8a5a" seg={10} />
        <Cyl top={0.135} bot={0.135} h={0.02} p={[0, i * 0.11 + 0.05, 0]} c="#f2f0ea" seg={10} />
      </group>
    ))}
    <Stick a={[-0.14, 0.3, 0]} b={[-0.14, 0.05, 0]} c="#c9ced6" r={0.012} />
    <Stick a={[0.14, 0.3, 0]} b={[0.14, 0.05, 0]} c="#c9ced6" r={0.012} />
    <Stick a={[-0.14, 0.3, 0]} b={[0.14, 0.3, 0]} c="#c9ced6" r={0.012} />
  </group>
);
const HOUSE_SPOTS: [number, number, string, number][] = [[-3.4, -2.6, "#b8844a", 0.3], [3.2, -3.2, "#a06a3a", -0.4], [-7, -6, "#8a5a36", 0.6], [7.5, -6.5, "#c09060", -0.2], [0, -8, "#9a6a40", 0], [-11, -10, "#b07a48", 0.4], [11, -11, "#8a5a36", -0.5]];
const Kampung: React.FC<SceneProps> = ({ f, t }) => {
  const pat = Math.abs(Math.sin((t - 47.84) * 9)) * (t < 48.7 ? 1 : 0);
  const give = ease(t, 48.77, 49.12);
  const walkOff = t >= 49.55;
  const kz = walkOff ? 0.4 + (t - 49.55) * 1.2 : 0.4;
  const kPose: Pose = walkOff ? { ...walk(f * 0.22, 0.5), x: -0.1, z: kz, yaw: 0 } : { ...STAND, x: -0.1, z: 0.4, yaw: -0.9, armL: give > 0 ? [-1.1 * give, 0.1, -0.5] : [0, 0.1, 0], armR: give > 0 ? [-1.1 * give, -0.1, -0.5] : [0, 0.1, 0] };
  const iPose: Pose = { ...STAND, x: -1.3, z: -0.4, yaw: 0.9, armR: give < 1 ? [-1.5 - pat * 0.25, -0.2, -0.4] : [0, 0.1, 0], armL: give < 1 && t >= 48.77 ? [-1.1, 0.1, -0.5] : [0, 0.15, 0] };
  const iHand = handPos(1, iPose.armR as V3, iPose);
  const kHand = handPos(-1, kPose.armL as V3, kPose);
  const tin: V3 = t < 48.77 ? [iHand[0], iHand[1] - 0.3, iHand[2]] : walkOff ? [kHand[0], kHand[1] - 0.3, kHand[2]] : [iHand[0] + (kHand[0] - iHand[0]) * give, iHand[1] - 0.3 + (kHand[1] - iHand[1]) * give, iHand[2] + (kHand[2] - iHand[2]) * give];
  const up = ease(t, 49.55, 50.4);
  const cam: Cam = t < 48.77 ? wide({ position: [1.6, 1.7, 5.4], fov: 50, target: [-0.7, 1.4, 0] }) : t < 49.55 ? { position: [1.2, 1.6, 2.8], fov: 46, target: [-0.7, 1.2, 0] } : { position: [1 + up * 3, 2 + up * 11, 7 + up * 10], fov: 52, target: [0, 0.5, 2 + up * 6] };
  return (
    <AbsoluteFill>
      <PsxCanvas bg={sky(DAWN)} light={1.1} grade={LOOK} fog={[20, 90]} camera={cam}>
        <Floor c="#d8c090" t="ground" />
        <mesh rotation={[-PI / 2, 0, 0]} position={[0, 0.02, 40]} material={psx("#5ab0b8", 0.1, "noise", 30)}>
          <planeGeometry args={[200, 60]} />
        </mesh>
        <Box s={[1.2, 0.03, 12]} p={[0, 0.03, 6]} c="#b8a070" />
        {HOUSE_SPOTS.map(([x, z, c, y], i) => <StiltHouse key={i} p={[x, 0, z]} c={c} yaw={y} />)}
        {[[-5, 1], [5.4, 0.5], [-9, -2], [9.6, -1.5], [-2.6, 6], [3, 7]].map(([x, z], i) => <Palm key={i} p={[x, 0, z]} f={f} s={0.9 + (i % 3) * 0.15} />)}
        <Torii p={[6, -0.4, 34]} s={0.9} yaw={PI} />
        <mesh position={[-14, 4, -40]} material={psx("#fff0c0", 1)}>
          <sphereGeometry args={[4, 14, 10]} />
        </mesh>
        <Guy o={KEN} pose={kPose} />
        <Guy o={IBU} pose={iPose} />
        <Rantang p={tin} />
        <Glint p={[tin[0], tin[1] + 0.2, tin[2] + 0.2]} f={f} size={t >= 48.77 && t < 49.55 ? 0.4 : 0} />
      </PsxCanvas>
      <AbsoluteFill style={{ background: "#000", opacity: 1 - ease(t, 47.8, 48.2) }} />
    </AbsoluteFill>
  );
};

const Kepal: React.FC<SceneProps> = ({ f, t }) => {
  const fist = ease(t, 50.6, 50.95);
  const pocket = ease(t, 51.88, 52.3);
  const pump = t >= 51.37 ? Math.abs(Math.sin(f * 0.5)) * (1 - ease(t, 52.2, 52.8)) + punch(t, 51.37, 0.5) : 0;
  const pose: Pose = { ...STAND, y: TORII_TOP, armR: [-3.0 * fist, 0.15, -0.15 * fist], armL: pocket > 0 ? [0.25 * pocket, -0.18 * pocket, -0.55 * pocket] : [0, 0.1, 0], headPitch: -0.15 };
  const fistP = handPos(1, pose.armR as V3, pose);
  const pull = ease(t, 53.2, 54.6);
  const cam: Cam =
    t < 51.88
      ? { position: [1.6, 3.4, 4.6], fov: 54, target: [0, TORII_TOP + 1.6, 0] }
      : t < 53.2
        ? wide({ position: [1.4, TORII_TOP + 1.3, 3.6], fov: 50, target: [0, TORII_TOP + 1.1, 0] })
        : { position: [3 + pull * 10, TORII_TOP + 1 + pull * 4, 6 + pull * 22], fov: 50, target: [-1 - pull * 2, TORII_TOP - pull * 2, -2] };
  const fade = ease(t, 54.3, 54.8);
  return (
    <AbsoluteFill>
      <PsxCanvas bg={sky(COVER)} light={1.05} grade={LOOK} fog={[16, 95]} camera={cam}>
        <Cover f={f} open={0.45 + pp(t, 51.37, 0.3) * 0.5} torii={null} />
        <Torii p={[0, 0, 0]} pump={pump} />
        <Kabuto p={[-9, 6.5, -10]} s={3.2} r={[0.15, 0.6, 0.1]} open={0.6 + Math.sin(f * 0.1) * 0.08 + punch(t, 51.37, 0.6) * 0.3} />
        <Stream a={[-7.4, 4.2, -8.3]} b={[-3, -0.5, 2]} f={f} n={50} w={0.9} arch={1.0} />
        <Guy o={KEN} pose={pose}>
          {t >= 50.47 ? (
            <Kabuto p={[0, 1.97 + (1 - ease(t, 50.47, 50.85)) * 2.4, 0.02]} s={0.34} open={0.35 + punch(t, 51.37, 0.6) * 0.6} red={t >= 51.37 ? 1 : 0} />
          ) : null}
          <group scale={pp(t, 50.85, 0.18)}>
            {[-1, 1].map((k) => (
              <group key={k} position={[k * 0.56, 1.42, 0]} rotation={[0, 0, k * 0.35]}>
                {[0, 1, 2].map((j) => <Box key={j} s={[0.36, 0.13, 0.4]} p={[k * j * 0.03, -j * 0.12, 0]} c={j % 2 ? "#3a3e48" : STEEL} />)}
              </group>
            ))}
            <Box s={[0.66, 0.42, 0.06]} p={[0, 1.25, 0.24]} r={[-0.08, 0, 0]} c="#9aa3b2" />
            <Box s={[0.66, 0.05, 0.07]} p={[0, 1.07, 0.25]} c="#e8bf45" />
            <Stick a={[-0.35, 0.75, -0.3]} b={[0.4, 1.9, -0.3]} c="#141416" r={0.03} />
            <Stick a={[0.4, 1.9, -0.3]} b={[0.62, 2.25, -0.3]} c="#d6d9de" r={0.025} />
          </group>
        </Guy>
        <Burst t={t} at={50.85} p={[0, TORII_TOP + 1.9, 0]} c="#c9ced6" size={1.6} />
        <Rantang p={[0.55, TORII_TOP, 0.2]} />
        <Burst t={t} at={51.37} p={fistP} c="#ffd860" size={2.4} />
        <Burst t={t} at={51.45} p={[0, TORII_TOP + 0.1, 0]} c="#ffffff" size={4} face={[-PI / 2, 0, 0]} />
        <Glint p={fistP} f={f} size={fist > 0.9 && t < 51.88 ? 0.5 : 0} />
        <Glint p={[-0.3, TORII_TOP + 0.9, 0.25]} f={f} seed={2} size={t >= 53.02 && t < 53.6 ? 0.4 : 0} />
      </PsxCanvas>
      <AbsoluteFill style={{ background: "#000", opacity: fade }} />
    </AbsoluteFill>
  );
};

const STARTS = [0.0, 8.25, 11.4, 14.0, 17.75, 20.25, 23.85, 26.5, 29.68, 32.33, 35.55, 38.85, 41.68, 44.22, 47.8, 50.47];
const SCENE_LIST = [Hook, Kejar, Sesali, Kalimat, Ibadah, Batin, Kiamat, Perang, Kemas, Keran, Paku, Lari, Proses, Mata, Kampung, Kepal];
const SCENES = SCENE_LIST.map((scene, i) => ({ scene, from: STARTS[i], to: STARTS[i + 1] ?? END }));
const FLASHES = [8.25, 10.56, 11.04, 15.1, 18.9, 24.2, 24.56, 27.35, 29.04, 36.52, 43.55, 51.37];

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
  m(240, { dy: 120, color: "#fff3b0" }),
  m(1500, { dx: -220, shake: true }),
  m(1500, { dy: 140 }),
  m(240, { dy: 120, color: "#ffd6d0" }),
  m(240, { dy: -140, color: "#fff3b0" }),
  m(1500, { dx: 200, rot: 0.2 }),
  m(240, { s0: 2.0, shake: true, color: "#ffd0c8" }),
  m(1500, { shake: true }),
  m(240, { dy: 140 }),
  m(1500, { dy: 160, color: "#fff3b0" }),
  m(240, { dy: 160, shake: true }),
  m(1500, { dx: -220 }),
  m(240, { s0: 1.8, shake: true }),
  m(1500, { s0: 0.4 }),
  m(1500, { dy: -120, color: "#fff0d8" }),
  m(240, { dy: -160, s0: 1.6, color: "#fff3b0" }),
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

const Flash: React.FC = () => {
  const t = (Math.floor(useCurrentFrame() / 2) * 2) / FPS;
  const k = FLASHES.reduce((s, a) => s + punch(t, a, 0.15), 0);
  return <AbsoluteFill style={{ background: "#ffffff", opacity: Math.min(1, k) * 0.22 }} />;
};

export const Enak: React.FC = () => {
  const lyrics = useLyrics("enak-lyrics.txt");
  const show = lyrics.length === STARTS.length;
  const LS = [4.95, ...STARTS.slice(1)];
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
      <Flash />
      {show
        ? LS.map((s, i) => {
            const a = Math.round(s * FPS);
            const b = Math.round((LS[i + 1] ?? END) * FPS);
            return (
              <Sequence key={`l${i}`} from={a} durationInFrames={b - a}>
                <Lyric text={lyrics[i]} m={MOVES[i]} d={b - a} times={wordTimes(lyrics[i].split(/\s+/).length, s, LS[i + 1] ?? END)} />
              </Sequence>
            );
          })
        : null}
      <div style={{ position: "absolute", bottom: 120, left: 0, right: 0, textAlign: "center", fontFamily: "'Apple Garamond', Garamond, Georgia, serif", fontSize: 34, letterSpacing: 1, color: "#ffffff", opacity: 0.4, textShadow: "1px 1px 0 rgba(0,0,0,0.6)" }}>@kamuslarik808</div>
      <Audio src={staticFile("enak.m4a")} />
    </AbsoluteFill>
  );
};
