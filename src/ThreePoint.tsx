import * as THREE from "three";
import { AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Ball, Box, Cyl, Floor, Guy, Outfit, Pose, PsxCanvas, psx, useRand } from "./Psx";
import { Lyric, Move, useLyrics } from "./SamaPanjang";
import { Amp, clamp, ease, MIC, punch } from "./DiskoNeraka";
import { Glint } from "./MySwag";
import ENV from "./threepointEnv.json";
import WORDS from "./threepointWords.json";

export const THREEPOINT_FRAMES = ENV.env.length;
const FPS = 30;
const END = THREEPOINT_FRAMES / FPS;

export type V3 = [number, number, number];
type SceneProps = { f: number; d: number; t: number };
export type Cam = { position: V3; fov: number; target: V3 };

export const KEN: Outfit = { hair: "fringe", glasses: "none", shaved: true, baggy: true, skin: "#e8c4a0", top: "#141416", topTex: "noise", pants: "#151517", pantsTex: "noise", shoe: "#0e0e10", sole: "#2a2a2c" };
const STONE: Outfit = { ...KEN, skin: "#9a968e" };
const ASTRO: Outfit = { ...KEN, top: "#eceae4", pants: "#eceae4", shoe: "#f2f2ee", sole: "#b9b6ae" };
const OPP: Outfit = { hair: "slick", glasses: "none", shaved: true, skin: "#a3a099", top: "#8e8b84", topTex: "noise", pants: "#77746e", pantsTex: "noise", shoe: "#6a6862", sole: "#55534e" };
const FENCER: Outfit = { hair: "slick", glasses: "none", top: "#f2f0ea", topTex: "noise", pants: "#f2f0ea", shoe: "#f2f2ee", sole: "#d0cec8" };

const HAIRS: Outfit["hair"][] = ["slick", "mop", "curls", "long", "fringe"];
const DARK_TOPS = ["#1c1c20", "#2a2a30", "#3a2e2a", "#232a33", "#5a1e1e", "#1e2a22", "#f0ede6", "#4a4038"];
const BOTTOMS = ["#18181c", "#2b3140", "#3a3a34", "#6b6650"];
const SKINS = ["#a06d50", "#c48d68", "#e0b896", "#8a5a3c", "#e8c4a0", "#b47e5e"];
const fan = (i: number): Outfit => ({
  hair: HAIRS[i % 5],
  cap: i % 4 === 1 ? ["#141416", "#c0392f", "#2f55b0"][i % 3] : undefined,
  glasses: i % 5 === 2 ? "round" : i % 7 === 3 ? "shades" : "none",
  goatee: i % 6 === 4,
  skin: SKINS[(i * 5) % 6],
  top: DARK_TOPS[(i * 3) % 8],
  topTex: "noise",
  pants: BOTTOMS[i % 4],
  pantsTex: "noise",
  baggy: i % 2 === 0,
  shoe: i % 3 ? "#141416" : "#f2f2ee",
  sole: "#2a2a2c",
  chain: i % 6 === 2 ? "#d6d9de" : undefined,
});

const SP_REACH = 7.5 * Math.tan((24 * Math.PI) / 180);
export const wide = (c: Cam): Cam => {
  const [x, y, z] = c.position;
  const [tx, ty, tz] = c.target;
  const d = Math.hypot(x - tx, y - ty, z - tz);
  const k = SP_REACH / Math.tan((c.fov * Math.PI) / 360) / d;
  return { ...c, position: [tx + (x - tx) * k, ty + (y - ty) * k, tz + (z - tz) * k] };
};

const LOOK = "saturate(1.05) contrast(1.14) brightness(1.04)";
const GREY_SKY = "linear-gradient(#8ea7b5, #dfe5e3)";
const SEA_SKY = "linear-gradient(#7fa6c4, #d4e2ea)";

export const pp = (t: number, at: number, len = 0.12) => {
  const k = Math.min(1, Math.max(0, (t - at) / len));
  return k * (1 + 0.35 * Math.sin(k * Math.PI));
};
const jit = (f: number, s: number, amt: number) => Math.sin(f * 2.3 + s * 7.1) * amt;

const rx = (v: V3, a: number): V3 => [v[0], v[1] * Math.cos(a) - v[2] * Math.sin(a), v[1] * Math.sin(a) + v[2] * Math.cos(a)];
const rz = (v: V3, a: number): V3 => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]];
export const handPos = (side: number, a: V3, pose: Pose, scale = 1): V3 => {
  const fore = rx([0, -0.48, 0.01], a[2]);
  const w = rx(rz([fore[0], fore[1] - 0.42, fore[2]], side * a[1]), a[0]);
  const l: V3 = [(side * 0.4 + w[0]) * scale, (1.44 + w[1]) * scale, w[2] * scale];
  const y = pose.yaw ?? 0;
  return [(pose.x ?? 0) + l[0] * Math.cos(y) + l[2] * Math.sin(y), (pose.y ?? 0) + l[1], (pose.z ?? 0) - l[0] * Math.sin(y) + l[2] * Math.cos(y)];
};

export const Stick: React.FC<{ a: V3; b: V3; r?: number; c: string; e?: number }> = ({ a, b, r = 0.015, c, e = 0 }) => {
  const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return (
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} quaternion={q} material={psx(c, e)}>
      <cylinderGeometry args={[r, r, len, 5]} />
    </mesh>
  );
};

export const Burst: React.FC<{ t: number; at: number; p: V3; c: string; size?: number; len?: number; face?: V3 }> = ({ t, at, p, c, size = 2, len = 0.45, face = [0, 0, 0] }) => {
  const k = (t - at) / len;
  return k < 0 || k >= 1 ? null : (
    <mesh position={p} rotation={face} scale={0.2 + k * size} material={psx(c, 1 - k)}>
      <torusGeometry args={[1, 0.05, 4, 18]} />
    </mesh>
  );
};

export const Shards: React.FC<{ t: number; at: number; p: V3; c: string; n?: number; seed?: number; spread?: number }> = ({ t, at, p, c, n = 10, seed = 1, spread = 2.5 }) => {
  const r = useRand(seed, n * 3);
  const dt = t - at;
  if (dt < 0 || dt > 0.9) return null;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const vx = (r[i] - 0.5) * spread;
        const vz = (r[i + n] - 0.5) * spread;
        const vy = 1.5 + r[i + n * 2] * 2;
        return <Box key={i} s={[0.12, 0.12, 0.12]} p={[p[0] + vx * dt, p[1] + vy * dt - 4.9 * dt * dt, p[2] + vz * dt]} r={[dt * 9 + i, dt * 7, 0]} c={c} />;
      })}
    </>
  );
};

const Peaks: React.FC = () => (
  <>
    {[[-9, -18, 7], [-2, -22, 9], [7, -19, 8], [14, -24, 10]].map(([x, z, h], i) => (
      <mesh key={i} position={[x, h / 2 - 2, z]} material={psx(i % 2 ? "#6f7d86" : "#7f8b92")}>
        <coneGeometry args={[h * 0.7, h, 5]} />
      </mesh>
    ))}
  </>
);

const Slope: React.FC<{ a: number }> = ({ a }) => (
  <group rotation={[0, 0, -a]}>
    <Box s={[24, 0.8, 9]} p={[0, -0.4, 0]} c="#7d6c5a" t="ground" />
    {[[-1.8, 0.7], [-3.2, -1.0], [1.6, -0.8], [-5, 1.2], [3, 1.4], [-7, -0.4]].map(([x, z], i) => (
      <Box key={i} s={[0.6, 0.4, 0.55]} p={[x, 0.12, z]} r={[0.3 * i, i, 0.2]} c="#685a4c" />
    ))}
  </group>
);

const Ledge: React.FC<{ wood: boolean }> = ({ wood }) =>
  wood ? (
    <>
      <Box s={[3, 0.3, 2]} p={[0, -0.15, -1]} c="#9a6a3e" t="noise" />
      {[-0.6, -0.2, 0.2, 0.6].map((x) => (
        <Box key={x} s={[0.02, 0.31, 2]} p={[x, -0.15, -1]} c="#4a301c" />
      ))}
      <Box s={[3, 1.6, 0.3]} p={[0, -1.1, 0.12]} c="#5a3a24" t="noise" />
    </>
  ) : (
    <>
      <Box s={[3, 0.4, 2]} p={[0, -0.2, -1]} r={[0, 0, 0.03]} c="#7a6a5a" t="ground" />
      <Box s={[3, 1.8, 0.4]} p={[0, -1.2, 0.1]} r={[0.08, 0, 0]} c="#6e6052" t="ground" />
    </>
  );

const BigHand: React.FC<{ curl: number; callus: number; lift: number; skin?: string }> = ({ curl, callus, lift, skin = KEN.skin! }) => (
  <group position={[0, lift, 0]}>
    <Cyl top={0.11} bot={0.13} h={0.7} p={[0.04, -0.6, 0.18]} r={[0.15, 0, 0.08]} c="#141416" t="noise" />
    <Box s={[0.36, 0.3, 0.08]} p={[0, -0.1, 0.1]} r={[-0.15, 0, 0]} c={skin} t="skin" />
    {[-0.135, -0.045, 0.045, 0.135].map((x, i) => (
      <group key={x} position={[x, 0.0, 0.07]} rotation={[0.9 - curl * 0.9, 0, 0]}>
        <Box s={[0.064, 0.06, 0.17]} p={[0, 0.03, -0.05]} c={skin} t="skin" />
        <Box s={[0.058, 0.055, 0.12 - Math.abs(x) * 0.2]} p={[0, 0.025, -0.17]} r={[-0.25 * curl, 0, 0]} c={skin} t="skin" />
        <Ball rad={0.04 * callus} p={[0, 0.04, -0.15 + Math.abs(x) * 0.12]} s={[1, 0.5, 1]} c="#f0d890" e={0.25} />
        {i === 0 ? <Ball rad={0.03 * callus} p={[0, 0.04, -0.05]} s={[1, 0.5, 1]} c="#f0d890" e={0.25} /> : null}
      </group>
    ))}
    <Box s={[0.07, 0.07, 0.16]} p={[0.2, -0.06, 0.1]} r={[-0.4, 0.5, 0]} c={skin} t="skin" />
  </group>
);

const Grip: React.FC<{ t: number; f: number; wood: boolean; from: number }> = ({ t, f, wood, from }) => {
  const curl = ease(t, from, from + 0.15, 0.2, 1);
  const callus = wood ? 1 : pp(t, 1.51);
  const lift = wood ? ease(t, 2.05, 2.35, 0, 0.35) : 0;
  return (
    <PsxCanvas bg={wood ? SEA_SKY : GREY_SKY} grade={LOOK} fog={[6, 26]} camera={{ position: [0.45, 0.32, 1.05], fov: 48, target: [0, -0.08, -0.05] }}>
      {wood ? <Floor c="#2f6f8f" y={-3} t="noise" /> : <Peaks />}
      <Ledge wood={wood} />
      <BigHand curl={curl} callus={callus} lift={lift} />
      <Burst t={t} at={1.51} p={[0, 0.06, -0.05]} c="#f0d890" size={0.6} face={[-Math.PI / 2, 0, 0]} />
      {!wood && t > 1.51 ? Array.from({ length: 6 }, (_, i) => <Ball key={i} rad={0.025} p={[-0.2 + i * 0.08, 0.05 + (t - 1.51) * (0.4 + (i % 3) * 0.2), -0.1 + jit(i, i, 0.1)]} c="#b8a890" />) : null}
    </PsxCanvas>
  );
};

const Bukit: React.FC<SceneProps> = ({ f, t }) => {
  if (t >= 1.13) return <Grip t={t} f={f} wood={false} from={1.13} />;
  const a = 0.42 + ease(t, 0.4, 0.58) * 0.38;
  const step = Math.sin(f * 0.3);
  return (
    <PsxCanvas bg={GREY_SKY} grade={LOOK} fog={[12, 40]} camera={wide({ position: [1.4, 1.3, 6.5], fov: 50, target: [-0.4, 1.2, 0] })}>
      <Peaks />
      <Slope a={a} />
      <Guy o={KEN} pose={{ yaw: -Math.PI / 2 + 0.75, lean: 0.3 + (a - 0.42) * 0.6, legL: [-1.0 - step * 0.3, 1.2], legR: [0.25 + step * 0.3, 0.3], armL: [-2.5 + step * 0.4, 0.2, -0.3], armR: [-1.5 - step * 0.4, 0.1, -0.6], headPitch: -0.25 }} />
      {[0, 1, 2, 3].map((i) => {
        const s = -6 + Math.max(0, t - 0.4 - i * 0.1) * 13;
        return t < 0.4 + i * 0.1 ? null : <Box key={i} s={[0.35, 0.3, 0.32]} p={[s * Math.cos(a), -s * Math.sin(a) + 0.2 + Math.abs(Math.sin(s * 2)) * 0.3, 0.9 + i * 0.45]} r={[s * 2, s, 0]} c="#6a5c4e" />;
      })}
      <Burst t={t} at={0.4} p={[-1, 1, 0]} c="#e9e2d0" size={2.5} />
    </PsxCanvas>
  );
};

const CRATES: [number, number, number][] = [[2.8, -0.9, -2.3], [3.0, 0.85, -2.9], [3.2, -0.8, 1.7]];
const Crate: React.FC<{ p: V3; s?: number }> = ({ p, s = 0.6 }) => (
  <group position={p}>
    <Box s={[s, s, s]} c="#b5864e" t="noise" />
    <Box s={[s + 0.02, 0.06, s + 0.02]} p={[0, s * 0.3, 0]} c="#6a4426" />
    <Box s={[s + 0.02, 0.06, s + 0.02]} p={[0, -s * 0.3, 0]} c="#6a4426" />
  </group>
);

const HeadClose: React.FC<{ f: number; t: number; dark: boolean }> = ({ f, t, dark }) => {
  const stone = t >= 4.78;
  const possessed = t >= 5.79;
  const shake = possessed && t < 6.53 ? jit(f, 1, 0.28) : 0;
  return (
    <PsxCanvas bg={dark ? "linear-gradient(#07080e, #12141e)" : SEA_SKY} light={dark ? 0.8 : 1} grade={LOOK} fog={[6, 30]} camera={{ position: [0.35, 2.05, 1.7], fov: 40, target: [0, 1.95, 0] }}>
      {dark ? <pointLight position={[0.4, 3.2, 1.2]} intensity={10} distance={6} color="#e6ecff" /> : <Floor c="#2f6f8f" y={-2} t="noise" />}
      {dark ? null : <Cyl top={0.09} bot={0.11} h={6} p={[-1.4, 2.5, -2.5]} c="#6e4428" />}
      <Guy o={stone ? STONE : KEN} pose={{ headYaw: shake, headPitch: possessed ? -0.12 : 0 }}>
        {possessed ? (
          <>
            <Box s={[0.1, 0.045, 0.02]} p={[-0.098, 1.825, 0.268]} c="#ff2a1a" e={1} />
            <Box s={[0.1, 0.045, 0.02]} p={[0.098, 1.825, 0.268]} c="#ff2a1a" e={1} />
          </>
        ) : null}
        {stone ? (
          <>
            <Box s={[0.012, 0.16, 0.012]} p={[0.1, 1.98, 0.26]} r={[0, 0, 0.5]} c={possessed ? "#ff3a1a" : "#5a5650"} e={possessed ? 0.9 : 0} />
            <Box s={[0.012, 0.12, 0.012]} p={[-0.14, 1.72, 0.25]} r={[0, 0, -0.4]} c={possessed ? "#ff3a1a" : "#5a5650"} e={possessed ? 0.9 : 0} />
          </>
        ) : null}
      </Guy>
      <Burst t={t} at={4.78} p={[0, 1.95, 0]} c="#d8d4cc" size={1.2} />
      <Burst t={t} at={5.79} p={[0, 1.95, 0]} c="#ff3a1a" size={1.4} />
      <Burst t={t} at={6.1} p={[0, 1.95, 0]} c="#ff3a1a" size={1.4} />
    </PsxCanvas>
  );
};

const Kapal: React.FC<SceneProps> = ({ f, t }) => {
  if (t < 2.35) return <Grip t={t} f={f} wood from={2.0} />;
  if (t >= 4.78) return <HeadClose f={f} t={t} dark={false} />;
  const sink = ease(t, 3.4, 3.7) * 0.35;
  const roll = Math.sin(t * 1.6) * 0.04 + ease(t, 3.4, 3.6) * 0.05;
  const hold = t >= 3.4 && t < 4.4;
  const big = 2.55 + (1 - ease(t, 3.4, 3.55)) * 5 - ease(t, 4.25, 4.4) * 0.35;
  const pose: Pose = hold
    ? { y: -0.1, legL: [-0.35, 0.7], legR: [-0.35, 0.7], armL: [-2.75, 0.3, -0.5], armR: [-2.75, 0.3, -0.5], headPitch: -0.2 }
    : t >= 4.4
      ? { headPitch: 0.1 + punch(t, 4.4, 0.3) * 0.4, armL: [-0.2, 0.25, -0.3], armR: [-0.2, 0.25, -0.3] }
      : { headPitch: -0.3 + punch(t, 2.8, 0.2) * 0.2, armL: [0, 0.15, 0], armR: [0, 0.15, 0] };
  return (
    <PsxCanvas bg={SEA_SKY} grade={LOOK} fog={[12, 45]} camera={wide({ position: [3.6, 3.0, 6.4], fov: 50, target: [0, 2.0, 0] })}>
      <Floor c="#2f6f8f" t="noise" size={80} />
      {Array.from({ length: 10 }, (_, i) => (
        <Box key={i} s={[0.8, 0.05, 0.12]} p={[-8 + i * 1.9, 0.03 + Math.sin(t * 2 + i) * 0.04, -4 + (i % 3) * 3.5]} c="#e6f0f4" />
      ))}
      <group position={[0, -sink, 0]} rotation={[0, 0, roll]}>
        <Box s={[3.2, 1.4, 9]} p={[0, 0.25, 0]} c="#5a3a24" t="noise" />
        <Box s={[3.0, 0.08, 8.8]} p={[0, 0.95, 0]} c="#a7784a" t="noise" />
        {[-1.5, 1.5].map((x) => (
          <Box key={x} s={[0.06, 0.06, 8.8]} p={[x, 1.45, 0]} c="#4a301c" />
        ))}
        {Array.from({ length: 9 }, (_, i) => [-1.5, 1.5].map((x) => <Box key={`${i}${x}`} s={[0.06, 0.5, 0.06]} p={[x, 1.2, -4 + i]} c="#4a301c" />))}
        <Cyl top={0.09} bot={0.11} h={6} p={[0, 3.9, -2.2]} c="#6e4428" />
        <Box s={[2.6, 2.6, 0.04]} p={[0, 4.3, -2.1]} c="#e9e2cf" t="noise" />
        <group position={[0, 0.99, 0]}>
          {CRATES.map(([at, x, z], i) => (t < at ? null : <Crate key={i} p={[x, 0.3 + (1 - ease(t, at, at + 0.15)) * 5, z]} />))}
          {CRATES.map(([at, x, z], i) => <Burst key={`b${i}`} t={t} at={at + 0.15} p={[x, 0.05, z]} c="#e9e2cf" size={1} face={[-Math.PI / 2, 0, 0]} />)}
          <Guy o={KEN} pose={pose} />
          {hold ? <Crate p={[0, big, 0.05]} s={0.95} /> : null}
          <Shards t={t} at={4.4} p={[0, 2.3, 0]} c="#b5864e" n={12} seed={4} />
          <Burst t={t} at={4.4} p={[0, 2.2, 0]} c="#ffffff" size={2} />
        </group>
      </group>
    </PsxCanvas>
  );
};

const RedEyes: React.FC<{ t: number }> = ({ t }) => {
  const r = useRand(13, 42);
  return (
    <>
      {Array.from({ length: 14 }, (_, i) => {
        const s = pp(t, 6.94 + i * 0.02, 0.1);
        const p: V3 = [(r[i] - 0.5) * 9, 0.8 + r[i + 14] * 3, -2 - r[i + 28] * 3];
        return s <= 0 ? null : (
          <group key={i} position={p} scale={s}>
            <Box s={[0.12, 0.05, 0.02]} p={[-0.1, 0, 0]} c="#ff2a1a" e={1} />
            <Box s={[0.12, 0.05, 0.02]} p={[0.1, 0, 0]} c="#ff2a1a" e={1} />
          </group>
        );
      })}
    </>
  );
};

const Gelap: React.FC<SceneProps> = ({ f, t }) => {
  if (t < 6.53) return <HeadClose f={f} t={t} dark />;
  const lit = t < 6.94;
  const shout = t >= 7.56;
  return (
    <PsxCanvas bg="linear-gradient(#05060a, #10121a)" light={lit ? 0.9 : 0.7} grade={LOOK} fog={[8, 24]} camera={wide({ position: [1.2, 1.8, 6.6], fov: 50, target: [0, 1.3, 0] })}>
      <Floor c="#1a1b22" t="noise" />
      {lit ? <pointLight position={[0, 4.2, 0.6]} intensity={26} distance={7} color="#f2f0ff" /> : <pointLight position={[-2, 2.4, 2.2]} intensity={14} distance={8} color="#7a8ad0" />}
      {lit ? (
        <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} material={psx("#cfd2e0", 0.4)}>
          <circleGeometry args={[1.1, 12]} />
        </mesh>
      ) : null}
      <Guy o={STONE} pose={shout ? { headPitch: -0.4, armL: [-0.3, 1.1, 0], armR: [-0.3, 1.1, 0], lean: -0.1 } : { headPitch: 0.25, armL: [0, 0.12, 0], armR: [0, 0.12, 0] }}>
        <Box s={[0.1, 0.045, 0.02]} p={[-0.098, 1.825, 0.268]} c="#ff2a1a" e={1} />
        <Box s={[0.1, 0.045, 0.02]} p={[0.098, 1.825, 0.268]} c="#ff2a1a" e={1} />
      </Guy>
      {t >= 6.94 ? <RedEyes t={t} /> : null}
      {[7.56, 7.66, 7.76].map((a, i) => {
        if (t < a) return null;
        const grow = Math.min(t, 7.85) - a;
        const fall = Math.max(0, t - 7.85);
        return (
          <mesh key={i} position={[0, 1.75 - fall * fall * 6, 0.4 + grow * 2]} rotation={[fall * 3, 0, fall * (i - 1) * 2]} scale={0.2 + grow * 3} material={psx("#cfd6ff", 0.6)}>
            <torusGeometry args={[1, 0.04, 4, 18]} />
          </mesh>
        );
      })}
      {t >= 7.9 ? <Ball rad={0.25 * pp(t, 7.9)} p={[0, 2.4, -2]} c="#ff2a1a" e={1} /> : null}
    </PsxCanvas>
  );
};

const Headphones: React.FC = () => (
  <>
    <Box s={[0.6, 0.05, 0.09]} p={[0, 2.17, 0]} c="#1c1c1e" />
    <Box s={[0.05, 0.25, 0.09]} p={[-0.3, 2.04, 0]} c="#1c1c1e" />
    <Box s={[0.05, 0.25, 0.09]} p={[0.3, 2.04, 0]} c="#1c1c1e" />
    <Cyl top={0.1} bot={0.1} h={0.08} p={[-0.31, 1.86, 0]} r={[0, 0, Math.PI / 2]} c="#2a2a2e" seg={10} />
    <Cyl top={0.1} bot={0.1} h={0.08} p={[0.31, 1.86, 0]} r={[0, 0, Math.PI / 2]} c="#2a2a2e" seg={10} />
  </>
);

const Clock: React.FC<{ t: number }> = ({ t }) => {
  const spin = t < 10.5 ? -Math.pow(Math.max(0, t - 9.55), 2) * 40 - 1.2 : 0;
  const glow = ease(t, 10.65, 11.0);
  const face = glow > 0 ? "#f6b45a" : "#f2efe6";
  return (
    <group position={[-1.6, 2.6, -1.88]}>
      <Cyl top={0.62} bot={0.62} h={0.06} r={[Math.PI / 2, 0, 0]} c="#1c1c1e" seg={18} />
      <mesh position={[0, 0, 0.04]} rotation={[Math.PI / 2, 0, 0]} material={psx(face, glow)}>
        <cylinderGeometry args={[0.56, 0.56, 0.02, 18]} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => (
        <Box key={i} s={[0.03, 0.08, 0.02]} p={[Math.sin((i * Math.PI) / 6) * 0.47, Math.cos((i * Math.PI) / 6) * 0.47, 0.06]} r={[0, 0, (-i * Math.PI) / 6]} c="#1c1c1e" />
      ))}
      <group rotation={[0, 0, spin / 12]} position={[0, 0, 0.07]}>
        <Box s={[0.05, 0.28, 0.02]} p={[0, 0.14, 0]} c="#1c1c1e" />
      </group>
      <group rotation={[0, 0, spin]} position={[0, 0, 0.08]}>
        <Box s={[0.035, 0.42, 0.02]} p={[0, 0.21, 0]} c="#b8221c" />
      </group>
    </group>
  );
};

const Booth: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const rec = t >= 9.17 ? 0.5 + 0.5 * Math.abs(Math.sin(f * 0.25)) : 0.3;
  const reel = Math.pow(Math.max(0, t - 8.4), 1.5) * 18;
  return (
    <>
      <Floor c="#2c2a30" t="noise" />
      <Box s={[9, 4.2, 0.2]} p={[0, 2.1, -2]} c="#3c3c46" t="checker" />
      <Box s={[0.2, 4.2, 7]} p={[-3.4, 2.1, 1]} c="#34343c" t="checker" />
      <Box s={[0.2, 4.2, 7]} p={[3.4, 2.1, 1]} c="#34343c" t="checker" />
      <Box s={[0.9, 0.32, 0.06]} p={[1.0, 3.4, -1.88]} c="#2a0806" />
      <Ball rad={0.1 + pp(t, 9.17) * 0.06} p={[0.7, 3.4, -1.82]} c="#ff2a1a" e={rec} />
      <Box s={[0.4, 0.06, 0.02]} p={[1.15, 3.4, -1.84]} c="#ff2a1a" e={rec * 0.8} />
      <Clock t={t} />
      <Box s={[1.7, 0.85, 0.8]} p={[2.1, 0.42, -0.7]} c="#1c1c20" />
      <Box s={[1.4, 0.7, 0.08]} p={[2.1, 1.2, -0.95]} c="#2a2a30" />
      {[1.75, 2.45].map((x) => (
        <group key={x} position={[x, 1.25, -0.88]} rotation={[0, 0, -reel]}>
          <Cyl top={0.24} bot={0.24} h={0.03} r={[Math.PI / 2, 0, 0]} c="#c9c6be" seg={12} />
          <Box s={[0.44, 0.05, 0.035]} c="#4a4a50" />
          <Box s={[0.05, 0.44, 0.035]} c="#4a4a50" />
        </group>
      ))}
      <Box s={[0.7, 0.02, 0.02]} p={[2.1, 1.02, -0.86]} c="#5a3a24" />
      <Cyl top={0.025} bot={0.025} h={1.7} p={[0.5, 0.85, 0.75]} c="#1c1c1e" />
      <Cyl top={0.2} bot={0.25} h={0.04} p={[0.5, 0.02, 0.75]} c="#1c1c1e" seg={8} />
      <Cyl top={0.06} bot={0.05} h={0.22} p={[0.4, 1.8, 0.62]} r={[0.5, 0, 0.4]} c="#cfcfd4" seg={8} />
      <mesh position={[0.3, 1.85, 0.48]} rotation={[0, 0.4, 0]} material={psx("#151517")}>
        <torusGeometry args={[0.12, 0.012, 4, 14]} />
      </mesh>
      <pointLight position={[0, 3.6, 1.5]} intensity={10} distance={8} color="#ffe4c0" />
      <pointLight position={[0.7, 3.3, -1.4]} intensity={rec * 6} distance={4} color="#ff3a2a" />
    </>
  );
};

const Rekam: React.FC<SceneProps> = ({ f, t }) => {
  const on = ease(t, 8.1, 8.2, 0.3, 1);
  const rap = t >= 8.94;
  const ken = <Guy o={KEN} pose={rap ? { yaw: 0.3, armR: MIC, armL: [-0.5 + Math.sin(f * 0.4) * 0.3, 0.3, -0.9], headPitch: Math.sin(f * 0.5) * 0.08 } : { yaw: 0.2, armL: [0, 0.12, 0], armR: [0, 0.12, 0] }}><Headphones /></Guy>;
  const cam: Cam =
    t >= 9.55
      ? { position: [-1.55, 2.55, -0.45], fov: 46, target: [-1.6, 2.6, -1.9] }
      : t >= 8.48 && t < 8.94
        ? { position: [2.0, 1.45, 0.35], fov: 46, target: [2.1, 1.2, -0.9] }
        : wide({ position: [1.8, 1.8, 6.5], fov: 50, target: [0.2, 1.45, 0] });
  return (
    <AbsoluteFill>
      <PsxCanvas bg="linear-gradient(#14141a, #24242c)" light={on} grade={LOOK} fog={[10, 30]} camera={cam}>
        <Booth t={t} f={f} />
        {ken}
        <Burst t={t} at={9.17} p={[0.7, 3.4, -1.75]} c="#ff3a2a" size={1} />
        <Burst t={t} at={10.5} p={[-1.6, 2.6, -1.8]} c="#ffffff" size={1.2} />
        <Glint p={[-1.6, 2.6, -1.78]} f={f} size={t >= 10.5 ? 0.6 : 0} />
      </PsxCanvas>
      <AbsoluteFill style={{ background: "#ff2a1a", opacity: punch(t, 9.17, 0.3) * 0.25, mixBlendMode: "screen" }} />
      <AbsoluteFill style={{ background: "#fff6e0", opacity: punch(t, 10.5, 0.25) * 0.6 }} />
    </AbsoluteFill>
  );
};

const HOLD: Pose = { armL: [-0.95, -0.2, -1.05], armR: [-0.95, -0.2, -1.05] };
const RAISE: Pose = { armR: [-2.7, 0.1, -0.2], armL: [0, 0.15, 0] };

const Roof: React.FC<{ t: number }> = ({ t }) => {
  const r = useRand(51, 30);
  const sunY = 0.4 + ease(t, 11.1, 13.9) * 1.2 + ease(t, 14.03, 14.35) * 3.2;
  return (
    <>
      <Floor c="#a09a90" t="noise" />
      {Array.from({ length: 9 }, (_, i) => (
        <Box key={i} s={[0.06, 1.1, 0.06]} p={[-4 + i, 0.55, -1.0]} c="#2a2a2c" />
      ))}
      <Box s={[9, 0.06, 0.08]} p={[0, 1.1, -1.0]} c="#2a2a2c" />
      <Box s={[9, 1.0, 0.03]} p={[0, 0.55, -1.02]} c="#b9c8cc" e={0.15} />
      {Array.from({ length: 14 }, (_, i) => {
        const h = 2 + r[i] * 6;
        return <Box key={i} s={[1.6 + r[i + 14] * 1.5, h, 1.5]} p={[-13 + i * 2, h / 2 - 6, -18 - (i % 3) * 2.5]} c={i % 2 ? "#3e4a6a" : "#4a5474"} />;
      })}
      <Ball rad={2.2} p={[2.5, sunY, -26]} c="#ffb35a" e={1} detail={2} />
      {t < 11.5 ? (
        <group position={[2.5, sunY, -23.7]} scale={1 - ease(t, 11.1, 11.5)}>
          <Box s={[0.2, 1.4, 0.05]} p={[0, 0.7, 0]} c="#6a3010" />
          <Box s={[0.9, 0.2, 0.05]} p={[0.45, 0, 0]} c="#6a3010" />
        </group>
      ) : null}
      <pointLight position={[2.5, sunY, -6]} intensity={8 + ease(t, 14.03, 14.3) * 30} distance={30} color="#ffb070" />
    </>
  );
};

export const Flames: React.FC<{ f: number; s: number }> = ({ f, s }) => (
  <>
    {[-0.16, -0.06, 0.05, 0.15].map((x, i) => (
      <mesh key={x} position={[x, 0.02, 0.0]} scale={[s, s * (0.8 + Math.abs(Math.sin(f * 0.7 + i)) * 0.6), s]} material={psx(i % 2 ? "#ffb02a" : "#ff6a1a", 1)}>
        <coneGeometry args={[0.07, 0.3, 5]} />
      </mesh>
    ))}
  </>
);

const Kalam: React.FC<SceneProps> = ({ f, t }) => {
  const pose: Pose = t >= 13.67 ? { ...RAISE, z: 0.2 } : { ...HOLD, z: 0.2, headPitch: 0.35 };
  const hl = handPos(-1, pose.armL as V3, pose);
  const hr = handPos(1, pose.armR as V3, pose);
  const mid: V3 = [(hl[0] + hr[0]) / 2, (hl[1] + hr[1]) / 2 + 0.12, (hl[2] + hr[2]) / 2 + 0.05];
  const fallP: V3 = [mid[0] + Math.sin(t * 9) * 0.4 * (1 - ease(t, 11.6, 12.1)), mid[1] + (1 - ease(t, 11.6, 12.1)) * 3, mid[2]];
  const paperP: V3 = t >= 13.67 ? [hr[0], hr[1] + 0.15, hr[2]] : t < 12.14 ? fallP : mid;
  const burn = ease(t, 12.95, 13.9);
  const lines = Math.floor(interpolate(t, [12.14, 12.9], [0, 6], clamp));
  const close = t >= 12.14 && t < 13.67;
  const cam: Cam = close ? { position: [mid[0] + 0.1, mid[1] + 0.75, mid[2] + 0.75], fov: 44, target: mid } : wide({ position: [0.6, 1.6, 6.6], fov: 50, target: [0, 1.4, 0] });
  const bright = ease(t, 14.03, 14.3);
  return (
    <AbsoluteFill>
      <PsxCanvas bg={bright > 0.5 ? "linear-gradient(#6f8ac0, #f6c890)" : "linear-gradient(#2e3a6a, #e89a68)"} light={0.85 + bright * 0.45} grade={LOOK} tint="linear-gradient(rgba(255,170,90,0.35), rgba(120,60,40,0.25))" fog={[14, 40]} camera={cam}>
        <Roof t={t} />
        <Guy o={KEN} pose={pose} />
        {t >= 11.6 ? (
          <group position={paperP} rotation={[close ? -0.9 : -0.3, 0, t < 12.14 ? Math.sin(t * 7) * 0.5 : 0]}>
            <group position={[0, -0.28 * burn, 0]} scale={[1, 1 - burn * 0.95, 1]}>
              <Box s={[0.42, 0.56, 0.01]} p={[0, 0, 0]} c="#f4f1e8" e={0.1} />
              {Array.from({ length: lines }, (_, i) => (
                <Box key={i} s={[0.3 - (i % 2) * 0.06, 0.018, 0.012]} p={[-0.02, 0.2 - i * 0.075, 0.008]} c="#1c1c1e" />
              ))}
            </group>
            {t >= 12.95 ? (
              <group position={[0, 0.28 - burn * 0.56, 0.02]}>
                <Flames f={f} s={0.6 + burn * 0.8} />
              </group>
            ) : null}
          </group>
        ) : null}
        {close && t < 12.95 ? (
          <group position={[mid[0] - 0.12 + ((t * 2.6) % 0.36), mid[1] + 0.12 - lines * 0.04, mid[2] + 0.15]} rotation={[0.6, 0, -0.5]}>
            <Cyl top={0.018} bot={0.008} h={0.36} c="#1c1c1e" />
            <Cyl top={0.02} bot={0.02} h={0.05} p={[0, 0.12, 0]} c="#e8bf45" />
          </group>
        ) : null}
        {t >= 12.95
          ? Array.from({ length: 10 }, (_, i) => {
              const k = ((t - 12.95) * 0.9 + i * 0.1) % 1;
              return <Ball key={i} rad={0.025} p={[paperP[0] + jit(i, i, 0.3), paperP[1] + k * 1.6, paperP[2] + jit(i, i + 3, 0.2)]} c="#ffb02a" e={1} />;
            })
          : null}
      </PsxCanvas>
      <AbsoluteFill style={{ background: "#ffe0b0", opacity: punch(t, 14.03, 0.35) * 0.55 }} />
    </AbsoluteFill>
  );
};

const Skeleton: React.FC = () => {
  const B = "#f4f4ee";
  return (
    <group>
      <Ball rad={0.27} p={[0, 2.0, 0]} s={[0.95, 1.1, 1]} c={B} e={0.5} />
      <Box s={[0.08, 0.06, 0.02]} p={[-0.1, 2.0, 0.26]} c="#000000" />
      <Box s={[0.08, 0.06, 0.02]} p={[0.1, 2.0, 0.26]} c="#000000" />
      <Box s={[0.2, 0.08, 0.16]} p={[0, 1.76, 0.08]} c={B} e={0.5} />
      {Array.from({ length: 8 }, (_, i) => (
        <Box key={i} s={[0.09, 0.06, 0.08]} p={[0, 0.95 + i * 0.09, -0.05]} c={B} e={0.5} />
      ))}
      {Array.from({ length: 4 }, (_, i) => (
        <Box key={`r${i}`} s={[0.5 - i * 0.05, 0.04, 0.26]} p={[0, 1.5 - i * 0.11, 0.02]} c={B} e={0.5} />
      ))}
      <Box s={[0.46, 0.14, 0.2]} p={[0, 0.88, 0]} c={B} e={0.5} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Box s={[0.3, 0.04, 0.06]} p={[s * 0.2, 1.62, 0]} c={B} e={0.5} />
          <Stick a={[s * 0.38, 1.6, 0]} b={[s * 0.62, 1.95, 0.1]} r={0.03} c={B} e={0.5} />
          <Stick a={[s * 0.62, 1.95, 0.1]} b={[s * 0.72, 2.4, 0.15]} r={0.025} c={B} e={0.5} />
          <Stick a={[s * 0.15, 0.85, 0]} b={[s * 0.17, 0.43, 0.02]} r={0.035} c={B} e={0.5} />
          <Stick a={[s * 0.17, 0.43, 0.02]} b={[s * 0.17, 0.05, 0]} r={0.03} c={B} e={0.5} />
        </group>
      ))}
    </group>
  );
};

const NoSign: React.FC<{ s: number; e: number }> = ({ s, e }) => (
  <group position={[0, 2.6, -3.85]} scale={s}>
    <mesh material={psx("#ff2a1a", e)}>
      <torusGeometry args={[0.55, 0.07, 4, 20]} />
    </mesh>
    <Box s={[1.05, 0.13, 0.06]} r={[0, 0, -Math.PI / 4]} c="#ff2a1a" e={e} />
  </group>
);

const SPOTS: [number, number][] = Array.from({ length: 12 }, (_, i) => {
  const a = Math.PI * (1.08 + (i / 11) * 0.84);
  const rad = 2.3 + (i % 2) * 0.8;
  return [Math.cos(a) * rad, Math.sin(a) * rad * 0.8 - 0.3];
});

const Subkultur: React.FC<SceneProps> = ({ f, t }) => {
  const mosh = t >= 16.03 && t < 17.02;
  const xray = t >= 17.02;
  const haram = t >= 15.22;
  const blink = haram ? 0.6 + 0.4 * Math.abs(Math.sin(f * 0.35)) : 0;
  const cam: Cam = xray
    ? { position: [0, 1.4, 3.6], fov: 46, target: [0, 1.25, 0] }
    : mosh
      ? wide({ position: [-2.2, 0.7, 6], fov: 54, target: [0, 1.6, -0.5] })
      : wide({ position: [0.8, 2.3, 7], fov: 50, target: [0, 1.3, -0.3] });
  return (
    <AbsoluteFill style={{ filter: xray ? "invert(1) hue-rotate(180deg) contrast(1.3)" : undefined }}>
      <PsxCanvas bg="linear-gradient(#1a1414, #2e2422)" light={0.9} grade={LOOK} tint="linear-gradient(rgba(255,80,60,0.35), rgba(90,20,20,0.3))" fog={[10, 26]} camera={cam}>
        <Floor c="#36302c" t="noise" />
        <Box s={[10, 4, 0.2]} p={[0, 2, -4]} c="#4a423e" t="noise" />
        <Box s={[0.2, 4, 10]} p={[-4.6, 2, 0]} c="#443c38" t="noise" />
        <Box s={[0.2, 4, 10]} p={[4.6, 2, 0]} c="#443c38" t="noise" />
        <Amp p={[-3.6, 0, -2.6]} />
        <Amp p={[3.6, 0, -2.6]} />
        {[-2, 0, 2].map((x) => (
          <Ball key={x} rad={0.1} p={[x, 3.4, -1]} c="#ff5a3a" e={1} />
        ))}
        <pointLight position={[0, 3.2, 0]} intensity={14} distance={9} color="#ff8a6a" />
        <pointLight position={[0, 2.4, 3]} intensity={8} distance={8} color="#ffe0d0" />
        {haram ? <NoSign s={pp(t, 15.22)} e={blink} /> : null}
        {haram ? <pointLight position={[0, 2.6, -3]} intensity={blink * 12} distance={8} color="#ff2a1a" /> : null}
        {SPOTS.map(([x, z], i) => {
          const bob = Math.abs(Math.sin(f * 0.32 + i)) * (mosh ? 0.35 : 0.08);
          const sway = mosh ? jit(f * 0.4, i, 0.5) : 0;
          return <Guy key={i} o={fan(i + 3)} pose={{ x: x + (mosh ? jit(f * 0.3, i + 9, 0.25) : 0), z, y: bob, yaw: Math.atan2(-x, -z), lean: sway * 0.5, headPitch: 0.1 + Math.sin(f * 0.32 + i) * 0.15, armL: mosh && i % 2 ? [-2.8, 0.3, 0] : [-0.3, 0.15, -0.5], armR: mosh ? [-2.6, 0.3, -0.2] : [-0.3, 0.15, -0.5] }} />;
        })}
        {xray ? <Skeleton /> : <Guy o={KEN} pose={{ armR: MIC, armL: [-0.8 + Math.sin(f * 0.45) * 0.4, 0.3, -1.0], headPitch: Math.sin(f * 0.5) * 0.1, y: Math.abs(Math.sin(f * 0.32)) * (mosh ? 0.2 : 0.05) }} />}
      </PsxCanvas>
    </AbsoluteFill>
  );
};

const VentRoom: React.FC = () => (
  <>
    <Floor c="#bdbab2" t="noise" />
    <Box s={[12, 6, 0.2]} p={[0, 3, -1.6]} c="#e8e6e0" t="noise" />
    <Box s={[14, 6, 0.2]} p={[0, 3, 9.5]} c="#e8e6e0" t="noise" />
    <Box s={[0.7, 6, 0.5]} p={[2.6, 3, -1.3]} c="#d6d4ce" />
    <group position={[-1.4, 3.6, -1.45]} rotation={[0, 0, 0.5]}>
      <Box s={[3.2, 1.7, 0.08]} c="#d0cec8" />
      {Array.from({ length: 15 }, (_, i) => (
        <Box key={i} s={[3.0, 0.035, 0.1]} p={[0, -0.75 + i * 0.105, 0.03]} c="#7a7a78" />
      ))}
    </group>
  </>
);

const Tulang: React.FC<SceneProps> = ({ f, t }) => {
  const grow = ease(t, 18.14, 18.42) * (1 - ease(t, 18.94, 19.15));
  const sc = 1 + grow * 0.65 + punch(t, 18.42, 0.15) * 0.08;
  const crumple = ease(t, 18.94, 19.2);
  const back = t >= 19.34;
  const crack = t >= 19.84;
  const pose: Pose = back
    ? { y: -0.5, lean: crack ? 1.05 : 0.7, legL: [-0.15, 1.9], legR: [-0.15, 1.9], armL: [-0.6, 0.2, -0.3], armR: [-0.6, 0.2, -0.3], headPitch: 0.4 }
    : t >= 18.94
      ? { y: -0.45 * crumple, lean: 0.75 * crumple, legL: [-1.1 * crumple, 1.6 * crumple], legR: [-0.9 * crumple, 1.5 * crumple], armL: [-0.4, 0.2, -0.2], armR: [-0.4, 0.2, -0.2], headPitch: 0.5 * crumple }
      : { lean: 0.12, armR: [-1.55, 0.05, 0], armL: [0, 0.15, 0], headPitch: -0.1 + punch(t, 17.5, 0.3) * 0.2 };
  const cam: Cam = back ? { position: [0.9, 3.0, -1.4], fov: 50, target: [0, 1.0, 0.5] } : wide({ position: [1.0, 1.9, 6.6], fov: 50, target: [0, 1.75, 0] });
  return (
    <AbsoluteFill>
      <PsxCanvas bg="#e8e6e0" light={1.2} grade="saturate(0.92) contrast(1.12) brightness(1.08)" fog={[14, 40]} camera={cam}>
        <VentRoom />
        <group position={[0, 0, back ? 0.5 : 0]}>
          <Guy o={KEN} pose={pose} scale={sc}>
            {back
              ? Array.from({ length: 8 }, (_, i) => {
                  const on = t >= 19.34 + i * 0.05;
                  return on ? <Box key={i} s={[0.13, 0.06, 0.06]} p={[0, 0.85 + i * (crack ? 0.13 : 0.1), -0.28]} r={[0, 0, crack ? jit(i, i, 0.4) : 0]} c="#bfe8ff" e={1} /> : null;
                })
              : null}
          </Guy>
        </group>
        <Burst t={t} at={18.14} p={[0, 0.05, 0]} c="#ffffff" size={2.5} face={[-Math.PI / 2, 0, 0]} />
        <Burst t={t} at={19.84} p={[0, 1.2, 0.2]} c="#bfe8ff" size={1.6} />
        <Shards t={t} at={19.84} p={[0, 1.3, 0.2]} c="#bfe8ff" n={8} seed={9} spread={1.5} />
      </PsxCanvas>
      <AbsoluteFill style={{ background: "#ffffff", opacity: punch(t, 19.84, 0.25) * 0.5 }} />
    </AbsoluteFill>
  );
};

const SEG: Record<string, string> = { "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcfgd" };
const SEGP: Record<string, [number, number, boolean]> = { a: [0, 0.45, true], d: [0, -0.45, true], g: [0, 0, true], b: [0.22, 0.225, false], c: [0.22, -0.225, false], e: [-0.22, -0.225, false], f: [-0.22, 0.225, false] };
const Digit: React.FC<{ d: string; p: V3; c: string }> = ({ d, p, c }) => (
  <group position={p}>
    {(SEG[d] ?? "").split("").map((k) => {
      const [x, y, h] = SEGP[k];
      return <Box key={k} s={h ? [0.4, 0.08, 0.03] : [0.08, 0.4, 0.03]} p={[x, y, 0]} c={c} e={1} />;
    })}
  </group>
);

const RING_FANS: [number, number][] = [[-4.2, -1.8], [-4.4, 0.2], [-4.0, 2.0], [-2.6, -4.0], [-0.8, -4.2], [1.0, -4.1], [2.8, -3.9], [4.2, -1.6], [4.4, 0.4], [4.0, 2.2]];
const FRONT_FANS = [-2.1, -1.5, -0.9, -0.3, 0.3, 0.9, 1.5, 2.1];

const Arena: React.FC<{ f: number; screen?: string; glitch?: number }> = ({ f, screen, glitch = 0 }) => (
  <>
    <Floor c="#18181c" t="noise" />
    <Box s={[5, 0.5, 5]} p={[0, 0.25, 0]} c="#1e2430" />
    <Box s={[4.9, 0.06, 4.9]} p={[0, 0.53, 0]} c="#e9e6de" t="noise" />
    {[-2.35, 2.35].map((x) => [-2.35, 2.35].map((z) => <Cyl key={`${x}${z}`} top={0.07} bot={0.07} h={1.5} p={[x, 1.25, z]} c="#c9c9cc" />))}
    {[0.95, 1.3, 1.65].map((y) => (
      <group key={y}>
        <Box s={[4.7, 0.04, 0.04]} p={[0, y, 2.35]} c="#c8281e" />
        <Box s={[4.7, 0.04, 0.04]} p={[0, y, -2.35]} c="#c8281e" />
        <Box s={[0.04, 0.04, 4.7]} p={[2.35, y, 0]} c="#c8281e" />
        <Box s={[0.04, 0.04, 4.7]} p={[-2.35, y, 0]} c="#c8281e" />
      </group>
    ))}
    {RING_FANS.map(([x, z], i) => (
      <Guy key={i} o={fan(i + 20)} pose={{ x: x + jit(f, i, glitch * 0.5), z, yaw: Math.atan2(-x, -z), y: Math.abs(Math.sin(f * 0.3 + i)) * 0.08, armL: i % 3 === 0 ? [-2.7, 0.3, 0] : [-0.2, 0.15, -0.3], armR: [-0.2, 0.15, -0.3] }} />
    ))}
    <pointLight position={[0, 6, 1]} intensity={30} distance={14} color="#fff2dc" />
    <Box s={[6, 0.15, 0.15]} p={[0, 7.2, -3.5]} c="#2a2a2e" />
    <group position={[0, 5.4, -3.5]}>
      <Box s={[3.6, 2.4, 0.25]} c="#101014" />
      <Box s={[3.3, 0.45, 0.04]} p={[0, 0.85, 0.14]} c="#c8281e" e={0.6} />
      <Box s={[3.3, 1.6, 0.04]} p={[0, -0.25, 0.14]} c="#f2efe6" e={0.15} />
      {screen
        ? screen.split("").map((d, i) => <Digit key={i} d={d} p={[(i - (screen.length - 1) / 2) * 0.75, -0.25, 0.17]} c="#1c1c1e" />)
        : null}
    </group>
  </>
);

const NeckBrace: React.FC = () => <Cyl top={0.17} bot={0.2} h={0.17} p={[0, 1.6, 0]} c="#f2f2ee" seg={10} />;
const NECK: Pose = { armL: [-2.9, -0.35, -2.1], armR: [-2.9, -0.35, -2.1] };

const Stunner: React.FC<SceneProps> = ({ f, t }) => {
  const mat = 0.56;
  const drop = ease(t, 20.1, 20.25);
  const cold = t >= 20.38;
  const sit = ease(t, 21.04, 21.14) * (1 - ease(t, 21.5, 21.7));
  const fall = ease(t, 21.12, 21.55);
  const jolt = Math.sin(Math.min(1, Math.max(0, (t - 21.04) / 0.25)) * Math.PI) * 0.4;
  const crowd = t >= 21.87;
  const box = pp(t, 20.59);
  const beat = 1 + Math.abs(Math.sin(f * 0.45)) * 0.12 * (t >= 20.82 ? 1 : 0);
  const kenPose: Pose =
    t >= 21.5
      ? { y: mat, x: -0.4, yaw: 0.25, armL: [-0.35, -0.25, -1.55], armR: [-0.3, -0.25, -1.62] }
      : sit > 0
        ? { y: mat - 0.67 * sit, x: -0.4, yaw: 0.25, legL: [-1.5 * sit, 0], legR: [-1.5 * sit, 0], armL: [-2.2, 0.4, -1.6], armR: [-0.6, 0.3, -0.3], lean: -0.2 * sit }
        : { y: mat, x: -0.4, yaw: 0.25, armL: [-0.4, 0.3, -1.2], armR: [-0.4, 0.3, -1.2], headPitch: cold ? 0.1 : 0 };
  if (crowd) {
    const snap = punch(t, 21.87, 0.3);
    const necks = t >= 22.34;
    const brace = t >= 22.81;
    return (
      <PsxCanvas bg="linear-gradient(#0c0c12, #1a1a24)" light={1} grade={LOOK} fog={[10, 30]} camera={{ position: [0.3, 2.0, 0.6], fov: 54, target: [0, 1.6, 4.2] }}>
        <Arena f={f} />
        {FRONT_FANS.map((x, i) => (
          <Guy key={i} o={fan(i + 40)} pose={{ ...(necks ? NECK : { armL: [-0.2, 0.15, -0.3], armR: [-0.2, 0.15, -0.3] }), x, z: 3.6 + (i % 2) * 0.5, yaw: Math.PI, headPitch: -0.75 * snap + (necks ? 0.25 : 0), headYaw: necks && !brace ? Math.sin(f * 0.5 + i) * 0.3 : 0 }}>
            {brace ? <group scale={pp(t, 22.81 + i * 0.02)}><NeckBrace /></group> : null}
          </Guy>
        ))}
      </PsxCanvas>
    );
  }
  return (
    <AbsoluteFill>
      <PsxCanvas bg="linear-gradient(#0c0c12, #1a1a24)" light={1} grade={LOOK} tint={cold ? "linear-gradient(rgba(120,180,255,0.4), rgba(40,70,120,0.35))" : undefined} fog={[10, 30]} camera={wide({ position: [3.0, 2.5, 6.2], fov: 50, target: [0, 1.7, 0] })}>
        <Arena f={f} />
        <Guy o={KEN} pose={kenPose} />
        <group position={[0.45, mat + (1 - drop) * 5 + jolt, -0.55]} rotation={[-fall * 1.5, 0, 0]}>
          <Guy o={OPP} pose={{ yaw: 0.1, armL: [-0.3 - fall, 0.5, -0.2], armR: [-0.3 - fall, 0.5, -0.2], headPitch: -jolt }} scale={1.08} />
        </group>
        {cold
          ? Array.from({ length: 8 }, (_, i) => (
              <mesh key={i} position={[0.45 + Math.cos(i * 0.8) * 0.6, mat + 0.1, -0.55 + Math.sin(i * 0.8) * 0.6]} rotation={[jit(i, 1, 0.3), 0, jit(i, 2, 0.3)]} scale={pp(t, 20.38 + i * 0.015)} material={psx("#cfeaff", 0.4)}>
                <coneGeometry args={[0.07, 0.35, 4]} />
              </mesh>
            ))
          : null}
        {cold ? [0, 1, 2].map((i) => <Ball key={i} rad={0.05 + ((t * 2 + i * 0.33) % 1) * 0.1} p={[-0.3 + ((t * 2 + i * 0.33) % 1) * 0.3, mat + 1.8, 0.3]} c="#e8f2ff" e={0.3} />) : null}
        {box > 0 ? (
          <group position={[1.9, mat + 0.25, -1.9]} scale={box * beat} rotation={[0, -0.6, 0]}>
            <Box s={[0.9, 0.5, 0.3]} c="#1c1c20" />
            <Cyl top={0.15} bot={0.15} h={0.04} p={[-0.25, 0, 0.16]} r={[Math.PI / 2, 0, 0]} c="#c9c6be" seg={10} />
            <Cyl top={0.15} bot={0.15} h={0.04} p={[0.25, 0, 0.16]} r={[Math.PI / 2, 0, 0]} c="#c9c6be" seg={10} />
            <Box s={[0.5, 0.04, 0.04]} p={[0, 0.3, 0]} c="#c9c6be" />
          </group>
        ) : null}
        <Burst t={t} at={20.25} p={[0.45, mat + 0.05, -0.55]} c="#ffffff" size={2} face={[-Math.PI / 2, 0, 0]} />
        <Burst t={t} at={21.12} p={[-0.2, mat + 1.5, -0.3]} c="#ffffff" size={2.5} />
        <Burst t={t} at={21.55} p={[0.45, mat + 0.05, -1.4]} c="#ffe0a0" size={2.5} face={[-Math.PI / 2, 0, 0]} />
      </PsxCanvas>
      <AbsoluteFill style={{ background: "#ffffff", opacity: punch(t, 21.12, 0.2) * 0.5 }} />
    </AbsoluteFill>
  );
};

const Kabisat: React.FC<SceneProps> = ({ f, t }) => {
  const glitch = t >= 24.02 && t < 24.45 ? 1 : 0;
  const flip = t >= 24.5 && t < 25.15;
  const n = flip ? 1 + (Math.floor((t - 24.5) * 40) % 28) : 28;
  const screen = t >= 25.15 ? "29" : glitch ? String(10 + ((f * 7) % 89)) : String(n).padStart(2, "0");
  const close = t >= 24.5;
  const tear = ease(t, 25.4, 25.7);
  const cam: Cam = close ? { position: [0, 5.3, 0.9], fov: 46, target: [0, 5.3, -3.5] } : wide({ position: [1.8, 0.8, 5.4], fov: 56, target: [0, 3.1, -1.5] });
  const jx = glitch ? jit(f, 3, 40) : 0;
  return (
    <AbsoluteFill style={{ transform: `translateX(${jx}px)`, filter: glitch ? `hue-rotate(${(f * 47) % 360}deg) saturate(2)` : undefined }}>
      <PsxCanvas bg="linear-gradient(#0c0c12, #1a1a24)" light={1} grade={LOOK} fog={[10, 30]} camera={cam}>
        <group position={[0, tear * 9, tear * 2]} rotation={[tear * 1.2, 0, tear * 0.4]}>
          <Arena f={f} screen={screen} glitch={glitch} />
        </group>
        <Guy o={KEN} pose={{ y: 0.56, x: -0.4, yaw: 0.1, armR: [-2.95 + punch(t, 23.3, 0.25) * 0.3, 0.12, 0], armL: [0, 0.15, 0], headPitch: -0.45 }} />
        <group position={[0.6, 0.62, -0.9]} rotation={[-Math.PI / 2, 0, 0.3]}>
          <Guy o={OPP} pose={{ armL: [-0.3, 0.6, 0], armR: [-0.3, 0.6, 0] }} scale={1.08} />
        </group>
        <Burst t={t} at={25.15} p={[0, 5.15, -3.3]} c="#ffe08a" size={2.2} />
        <Glint p={[0.9, 5.7, -3.2]} f={f} size={t >= 25.15 ? 0.7 : 0} />
      </PsxCanvas>
      {glitch ? (
        <>
          {[0, 1, 2, 3].map((i) => (
            <AbsoluteFill key={i} style={{ top: ((f * 131 + i * 487) % 1800), height: 30 + i * 18, background: i % 2 ? "rgba(255,0,180,0.45)" : "rgba(0,255,230,0.45)", transform: `translateX(${jit(f, i, 120)}px)` }} />
          ))}
        </>
      ) : null}
      <AbsoluteFill style={{ background: "#fff6d0", opacity: punch(t, 25.15, 0.3) * 0.5 }} />
    </AbsoluteFill>
  );
};

const Stars: React.FC = () => {
  const r = useRand(77, 270);
  return (
    <>
      {Array.from({ length: 90 }, (_, i) => {
        const th = r[i] * Math.PI * 2;
        const ph = Math.acos(2 * r[i + 90] - 1);
        const R = 16 + r[i + 180] * 4;
        return <Ball key={i} rad={0.05 + r[i + 180] * 0.05} p={[R * Math.sin(ph) * Math.cos(th), R * Math.cos(ph), R * Math.sin(ph) * Math.sin(th)]} c="#ffffff" e={1} detail={0} />;
      })}
    </>
  );
};

const Earth: React.FC = () => (
  <group position={[0, -9.5, -4]}>
    <Ball rad={7} c="#2f6fb8" e={0.12} detail={2} />
    {[[0.3, 0.9, 0.3], [-0.5, 0.8, 0.4], [0.6, 0.7, -0.4], [-0.2, 0.95, -0.3], [0.85, 0.4, 0.3]].map(([x, y, z], i) => (
      <Ball key={i} rad={1.6 + i * 0.3} s={[1, 0.3, 1]} p={[x * 6.4, y * 6.4, z * 6.4]} c="#4f9a46" e={0.1} />
    ))}
  </group>
);

const Helmet: React.FC = () => (
  <>
    <mesh position={[0, 1.86, 0.08]} material={psx("#f2f2ee", 0.1)}>
      <torusGeometry args={[0.36, 0.06, 5, 16]} />
    </mesh>
    <Box s={[0.55, 0.65, 0.28]} p={[0, 1.2, -0.38]} c="#e2e0da" />
  </>
);

const Antariksa: React.FC<SceneProps> = ({ f, t }) => {
  const thrust = t >= 26.68;
  const flipK = ease(t, 26.98, 27.3);
  const dive = t >= 27.76;
  const pose: Pose = t >= 26.23 && t < 26.68 ? { armL: [-1.7, -0.4, -1.5], armR: [-0.3, 0.4, -0.3], headPitch: 0.45, legL: [-0.3, 0.4], legR: [0.1, 0.2] } : { armL: [-0.4, 0.7, -0.4], armR: [-0.4, 0.7, -0.4], legL: [-0.3, 0.4], legR: [0.15, 0.2], headPitch: dive ? -0.5 : 0 };
  const wrist = handPos(-1, (pose.armL ?? [0, 0, 0]) as V3, {});
  const cam: Cam = dive ? { position: [1.2, 4.6, 3.6], fov: 52, target: [0, 0.2, -0.6] } : wide({ position: [1.4, 2.0, 6.6], fov: 50, target: [0, 1.2, 0] });
  return (
    <PsxCanvas bg="linear-gradient(#05060f, #141a3a)" light={1} grade={LOOK} fog={[30, 60]} camera={cam}>
      <Stars />
      <Earth />
      {dive
        ? Array.from({ length: 16 }, (_, i) => {
            const k = ((t - 27.76) * 2.5 + i / 16) % 1;
            return <Box key={i} s={[0.03, 1.2, 0.03]} p={[jit(i, 1, 3), -3 + k * 8, -0.6 + jit(i, 2, 2.5)]} c="#ffffff" e={1} />;
          })
        : null}
      <group position={[0, 1.1 + Math.sin(t * 2) * 0.1 + (thrust && !dive ? (t - 26.68) * 0.6 : 0), dive ? -0.6 : 0]} rotation={[flipK * Math.PI + (dive ? 0.3 : 0), t * 0.25 * (1 - flipK), 0]}>
        <group position={[0, -1.1, 0]}>
          <Guy o={ASTRO} pose={pose}>
            <Helmet />
            {thrust
              ? [-0.15, 0.15].map((x) => (
                  <mesh key={x} position={[x, 0.75, -0.38]} rotation={[Math.PI, 0, 0]} scale={[1, 0.8 + Math.abs(Math.sin(f * 0.9 + x * 9)) * 0.6, 1]} material={psx("#ff8a2a", 1)}>
                    <coneGeometry args={[0.09, 0.45, 5]} />
                  </mesh>
                ))
              : null}
          </Guy>
          {dive ? (
            <mesh position={[0, 2.6, 0]} rotation={[0, 0, 0]} scale={[1, 1 + Math.abs(Math.sin(f * 0.8)) * 0.3, 1]} material={psx("#ff6a1a", 0.9)}>
              <coneGeometry args={[0.7, 1.2, 7, 1, true]} />
            </mesh>
          ) : null}
        </group>
      </group>
      {t >= 26.23 && t < 26.68 ? <Burst t={t} at={26.25} p={[wrist[0], wrist[1], wrist[2] + 0.1]} c="#ffe08a" size={0.5} len={0.4} /> : null}
      <Burst t={t} at={26.68} p={[0, 0.6, -0.4]} c="#ff9a3a" size={1.6} face={[-Math.PI / 2, 0, 0]} />
    </PsxCanvas>
  );
};

const Hall: React.FC<{ t: number }> = ({ t }) => {
  const open = ease(t, 29.07, 29.35);
  const flipA = t >= 29.2 ? ((t - 29.2) * 3) % 1 : 0;
  return (
    <>
      <Floor c="#a8784a" t="noise" />
      <Box s={[8, 0.02, 1.4]} p={[0, 0.01, 0]} c="#9a9aa0" />
      <Box s={[14, 6, 0.2]} p={[0, 3, -3.4]} c="#e8dcc4" t="noise" />
      {[-4.5, -1.5, 1.5, 4.5].map((x) => (
        <Box key={x} s={[1.2, 2.2, 0.05]} p={[x, 3.4, -3.28]} c="#f6f0dc" e={0.4} />
      ))}
      {[-3, 0, 3].map((x, i) => (
        <Box key={`b${x}`} s={[0.7, 1.8, 0.04]} p={[x, 4.4, -3.25]} c={["#c8281e", "#2f55b0", "#e8bf45"][i]} />
      ))}
      {t >= 29.07 ? (
        <group position={[0, 0.05, -2.4]} scale={pp(t, 29.07, 0.15)}>
          <Box s={[0.12, 2.6, 0.12]} p={[0, 1.3, 0]} c="#5a2a1a" />
          <group rotation={[0, open * 1.25, 0]}>
            <Box s={[1.6, 2.5, 0.06]} p={[-0.8, 1.3, 0]} c="#f2ead2" t="noise" />
          </group>
          <group rotation={[0, -open * 1.25, 0]}>
            <Box s={[1.6, 2.5, 0.06]} p={[0.8, 1.3, 0]} c="#f2ead2" t="noise" />
          </group>
          {open > 0.9 ? (
            <group rotation={[0, -1.25 + flipA * 2.5, 0]}>
              <Box s={[1.55, 2.45, 0.02]} p={[0.78, 1.3, 0.05]} c="#fffaf0" />
            </group>
          ) : null}
        </group>
      ) : null}
      <pointLight position={[0, 4.5, 2]} intensity={14} distance={12} color="#ffe6c0" />
    </>
  );
};

const Shield: React.FC<{ spin: number }> = ({ spin }) => (
  <group rotation={[0, spin, 0]}>
    <Cyl top={0.42} bot={0.42} h={0.06} r={[Math.PI / 2, 0, 0]} c="#b8221c" seg={14} />
    <Cyl top={0.3} bot={0.3} h={0.07} r={[Math.PI / 2, 0, 0]} c="#e8bf45" seg={14} />
    <Ball rad={0.09} p={[0, 0, 0.05]} c="#e8bf45" />
  </group>
);

const Anggar: React.FC<SceneProps> = ({ f, t }) => {
  const land = ease(t, 28.6, 28.75);
  const kx = -1.15;
  const ox = 1.15;
  const kYaw = Math.PI / 2 - 0.5;
  const oYaw = -Math.PI / 2 + 0.5;
  const sword = t >= 30.89;
  const shieldOn = t >= 29.54 && t < 30.89;
  const oLunge = t >= 30.0 && t < 30.6;
  const pitam = t >= 31.32;
  const kPose: Pose = sword
    ? { x: kx + 0.2, yaw: kYaw, lean: 0.15, armR: [-1.55, 0.05, 0], armL: [-2.4, 0.5, -0.8], legL: [-0.7, 0.6], legR: [0.45, 0.1] }
    : shieldOn
      ? { x: kx, yaw: kYaw, armL: [-1.25, -0.35, -1.25], armR: [0, 0.15, 0] }
      : { x: kx, yaw: kYaw, y: (1 - land) * 6, armL: [-0.3, 0.3, -0.2], armR: [-0.3, 0.3, -0.2], legL: [-0.4 * (1 - land), 0.6 * (1 - land)], legR: [-0.4 * (1 - land), 0.6 * (1 - land)] };
  const oPose: Pose = oLunge || sword ? { x: ox - (oLunge ? 0.3 : 0), yaw: oYaw, lean: 0.15, armR: [-1.55, 0.05, 0], armL: [-2.4, 0.5, -0.8], legL: [-0.7, 0.6], legR: [0.45, 0.1] } : { x: ox, yaw: oYaw, armR: [-0.9, 0.1, -0.4], armL: [-0.3, 0.3, -0.6] };
  const kHand = handPos(1, kPose.armR as V3, kPose);
  const oHand = handPos(1, oPose.armR as V3, oPose);
  const sPos: V3 = [kx + 0.62, 1.3, 0.18];
  const shake = pitam ? jit(f, 5, 0.06) : 0;
  const cam: Cam = pitam ? { position: [1.9, 2.0, 2.9], fov: 46, target: [1.0, 1.75, 0] } : wide({ position: [0, 1.8, 7], fov: 50, target: [0, 1.35, 0] });
  const steam = Math.max(0, t - 31.32);
  return (
    <AbsoluteFill>
      <PsxCanvas bg="linear-gradient(#e8dcc4, #f6efe0)" light={1.05} grade={LOOK} fog={[12, 34]} camera={cam}>
        <Hall t={t} />
        <Guy o={KEN} pose={kPose} />
        <Guy o={FENCER} pose={{ ...oPose, x: (oPose.x ?? 0) + shake }}>
          <Ball rad={0.36} p={[0, 1.86, 0.04]} s={[0.95, 1.12, 1.02]} c={pitam ? "#d02a1e" : "#2a2a2e"} e={pitam ? 0.5 : 0} t="checker" />
          <Box s={[0.5, 0.18, 0.06]} p={[0, 1.55, 0.2]} c="#f2f0ea" />
        </Guy>
        {shieldOn ? (
          <group position={sPos} scale={pp(t, 29.54)} rotation={[0, kYaw - Math.PI / 2, 0]}>
            <Shield spin={ease(t, 29.54, 29.9) * Math.PI * 2} />
          </group>
        ) : null}
        {t >= 30.89 ? <Box s={[0.84, 0.84, 0.06]} p={[kx + 0.3, 0.05, 0.6]} r={[-Math.PI / 2, 0, 0]} c="#b8221c" /> : null}
        {sword ? <Stick a={kHand} b={[kHand[0] + 0.95, kHand[1] + 0.05, kHand[2] - 0.15]} c="#d6d9de" e={0.3} /> : null}
        <Stick a={oHand} b={oLunge ? [sPos[0] + 0.08, sPos[1], sPos[2]] : sword ? [oHand[0] - 0.95, oHand[1] + 0.05, oHand[2] - 0.15] : [oHand[0] - 0.7, oHand[1] + 0.4, oHand[2]]} c="#d6d9de" e={0.3} />
        <Burst t={t} at={28.75} p={[kx, 0.05, 0]} c="#ffb060" size={2.4} face={[-Math.PI / 2, 0, 0]} />
        <Shards t={t} at={28.75} p={[kx, 0.1, 0]} c="#7a5434" n={10} seed={21} />
        <Burst t={t} at={30.05} p={sPos} c="#ffe08a" size={0.9} face={[0, Math.PI / 2, 0]} />
        <Burst t={t} at={30.95} p={[0, 1.42, 0.0]} c="#ffffff" size={1.2} face={[0, Math.PI / 2, 0]} />
        <Glint p={[0, 1.45, 0.2]} f={f} size={t >= 30.95 && t < 31.32 ? 0.5 : 0} />
        {pitam
          ? Array.from({ length: 9 }, (_, i) => {
              const k = (steam * 1.4 + i / 9) % 1;
              return <Ball key={i} rad={0.12 + k * 0.3 + steam * 0.4} p={[ox + jit(i, 1, 0.2), 2.3 + k * 1.6, jit(i, 2, 0.2)]} c="#f6f6f2" e={0.4} />;
            })
          : null}
      </PsxCanvas>
      <AbsoluteFill style={{ background: "#ffb060", opacity: (1 - ease(t, 28.6, 29.0)) * 0.55 }} />
      <AbsoluteFill style={{ background: "#ffffff", opacity: ease(t, 31.45, 31.7) * 0.85 }} />
    </AbsoluteFill>
  );
};

const BananaBunch: React.FC<{ c: string }> = ({ c }) => (
  <group>
    <Cyl top={0.03} bot={0.03} h={0.2} p={[0, 0.12, 0]} c="#5a4a2a" />
    {[-0.12, -0.04, 0.04, 0.12].map((x, i) => (
      <Cyl key={x} top={0.035} bot={0.045} h={0.32} p={[x, -0.02, 0.06]} r={[0.5, 0, x * 2]} c={c} seg={6} />
    ))}
    {[-0.08, 0.0, 0.08].map((x) => (
      <Cyl key={`b${x}`} top={0.035} bot={0.045} h={0.3} p={[x, -0.02, -0.04]} r={[-0.3, 0, x * 2]} c={c} seg={6} />
    ))}
  </group>
);

const Ear: React.FC = () => (
  <group scale={[1, 1.35, 1]}>
    <mesh rotation={[0, 0, -0.5]} material={psx("#e8c4a0", 0, "skin")}>
      <torusGeometry args={[0.2, 0.065, 5, 12, Math.PI * 1.45]} />
    </mesh>
    <Ball rad={0.17} s={[0.85, 1, 0.3]} p={[0.0, 0.0, -0.03]} c="#e8c4a0" t="skin" />
    <Ball rad={0.1} s={[0.8, 1, 0.3]} p={[0.03, -0.02, 0.02]} c="#b07a5a" />
    <Ball rad={0.08} p={[0.05, -0.24, 0]} s={[1, 1, 0.5]} c="#e8c4a0" t="skin" />
  </group>
);

const BananaTree: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <Cyl top={0.13} bot={0.2} h={2.4} p={[0, 1.2, 0]} c="#7a8a3a" />
    {[0, 1.2, 2.4, 3.6, 4.8].map((a, i) => (
      <group key={i} position={[0, 2.4, 0]} rotation={[0, a, 0.9 + (i % 2) * 0.3]}>
        <Box s={[0.5, 1.8, 0.03]} p={[0, 0.9, 0]} c={i % 2 ? "#4f9a3a" : "#5fae44"} />
      </group>
    ))}
  </group>
);

const EAR_SPOTS: [number, number][] = Array.from({ length: 16 }, (_, i) => {
  const a = Math.PI * (0.05 + (i / 15) * 0.9);
  const rad = 1.4 + (i % 3) * 0.75;
  return [Math.cos(a) * rad, Math.sin(a) * rad * 0.9 - 0.3];
});

const Pisang: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(91, 60);
  const ripe = t >= 34.16;
  const pose: Pose = ripe ? { armR: [-2.7, 0.15, -0.2], armL: [-0.4, 0.3, -0.3], headPitch: -0.15 } : { armL: [-1.3, -0.12, -0.25], armR: [-1.3, -0.12, -0.25] };
  const hl = handPos(-1, pose.armL as V3, pose);
  const hr = handPos(1, pose.armR as V3, pose);
  const bunchP: V3 = ripe ? [hr[0], hr[1] + 0.2, hr[2]] : [(hl[0] + hr[0]) / 2, (hl[1] + hr[1]) / 2 + 0.1, (hl[2] + hr[2]) / 2];
  const high = t >= 32.92;
  const cam: Cam = high ? wide({ position: [0.4, 4.2, 6.2], fov: 52, target: [0, 0.8, 0.2] }) : wide({ position: [1.5, 1.8, 6.8], fov: 50, target: [0, 1.3, 0] });
  return (
    <PsxCanvas bg="linear-gradient(#f0b878, #f6e2c0)" light={1.15} grade={LOOK} tint="linear-gradient(rgba(255,200,120,0.3), rgba(150,90,40,0.25))" fog={[14, 40]} camera={cam}>
      <Floor c="#a07c52" t="ground" />
      {[[-3.6, -3.5, 1.1], [-1.2, -4.5, 1.3], [1.8, -4.0, 1.2], [4.0, -3.2, 1.0], [-5, -1, 0.9], [5.2, -0.5, 1.0]].map(([x, z, s], i) => (
        <BananaTree key={i} p={[x, 0, z]} s={s} />
      ))}
      {EAR_SPOTS.map(([x, z], i) => {
        const leaf = ease(t, 33.73 + i * 0.015, 33.95 + i * 0.015);
        return leaf <= 0 ? null : (
          <group key={`l${i}`} position={[x, 0.02, z]} rotation={[0, Math.atan2(x, z) + Math.PI / 2, 0]} scale={[leaf, 1, 1]}>
            <Box s={[1.3, 0.02, 0.55]} c={i % 2 ? "#3f8a32" : "#4f9a3a"} />
            <Box s={[1.3, 0.03, 0.04]} c="#a8c86a" />
          </group>
        );
      })}
      {EAR_SPOTS.map(([x, z], i) => {
        const s = pp(t, 32.92 + i * 0.02, 0.14);
        return s <= 0 ? null : (
          <group key={`e${i}`} position={[x, 0.42 * s, z]} rotation={[0, -x * 0.25, 0]} scale={s * 1.5}>
            <Ear />
          </group>
        );
      })}
      <Guy o={KEN} pose={pose} />
      {t >= 32.19 ? (
        <group position={bunchP} scale={pp(t, 32.19)}>
          <BananaBunch c={ripe ? "#f2d33a" : "#7fb83a"} />
        </group>
      ) : null}
      {ripe
        ? Array.from({ length: 12 }, (_, i) => {
            const at = 34.16 + r[i] * 0.3;
            const k = ease(t, at, at + 0.25);
            const [x, z] = EAR_SPOTS[(i * 5) % 16];
            return t < at ? null : (
              <group key={`p${i}`} position={[x + (r[i + 12] - 0.5) * 0.6, 0.15 + (1 - k) * 5, z + (r[i + 24] - 0.5) * 0.4]} rotation={[0, r[i + 36] * 6, 0]} scale={0.8}>
                <BananaBunch c="#f2d33a" />
              </group>
            );
          })
        : null}
      <Burst t={t} at={32.19} p={bunchP} c="#c8f08a" size={0.8} />
      <Burst t={t} at={34.16} p={[0, 0.05, 0]} c="#fff0a0" size={3} face={[-Math.PI / 2, 0, 0]} />
    </PsxCanvas>
  );
};

const STARTS = [0.0, 2.0, 5.3, 8.1, 11.1, 14.5, 17.5, 20.1, 23.3, 25.7, 28.6, 31.7];
const SCENE_LIST = [Bukit, Kapal, Gelap, Rekam, Kalam, Subkultur, Tulang, Stunner, Kabisat, Antariksa, Anggar, Pisang];
const SCENES = SCENE_LIST.map((scene, i) => ({ scene, from: STARTS[i], to: STARTS[i + 1] ?? END }));
const FLASHES = [3.78, 4.09, 7.35, 8.79, 10.3, 12.59, 13.67, 15.67, 16.66, 18.46, 24.5, 27.4, 30.6, 32.63, 33.36];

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
  m(240, { dy: 140 }),
  m(1500, { dy: -160 }),
  m(260, { shake: true, color: "#ffd6d0" }),
  m(1500, { dx: -200 }),
  m(240, { dy: 120, color: "#ffe2b0" }),
  m(1500, { s0: 2.2, shake: true, color: "#ffd0c8" }),
  m(240, { s0: 0.3 }),
  m(1500, { dy: -180, shake: true }),
  m(1500, { dx: 200, rot: 0.3 }),
  m(240, { dy: 160, color: "#eaf6ff" }),
  m(1500, { dx: -220 }),
  m(240, { s0: 1.8, color: "#fff3b0" }),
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
  const t = Math.floor(useCurrentFrame() / 2) * 2 / FPS;
  const k = FLASHES.reduce((s, a) => s + punch(t, a, 0.15), 0);
  return <AbsoluteFill style={{ background: "#ffffff", opacity: Math.min(1, k) * 0.22 }} />;
};

export const ThreePoint: React.FC = () => {
  const lyrics = useLyrics("threepoint-lyrics.txt");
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
      <Flash />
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
      <Audio src={staticFile("threepoint.m4a")} />
    </AbsoluteFill>
  );
};
