import { AbsoluteFill, Audio, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Ball, Box, Cyl, Floor, Guy, Outfit, Pose, PsxCanvas, psx, useRand } from "./Psx";
import { Lyric, Move, useLyrics } from "./SamaPanjang";
import { Flames } from "./TheHell";
import ENV from "./diskoEnv.json";
import WORDS from "./diskoWords.json";

export const DISKO_FRAMES = ENV.env.length;
const FPS = 30;
const END = DISKO_FRAMES / FPS;

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const ease = (v: number, a: number, b: number, from = 0, to = 1) => interpolate(v, [a, b], [from, to], { ...clamp, easing: Easing.inOut(Easing.cubic) });
const loud = (frame: number) => ENV.env[Math.min(ENV.env.length - 1, Math.max(0, frame))] ?? 0;
export const punch = (t: number, at: number, len = 0.35) => (t >= at && t < at + len ? 1 - (t - at) / len : 0);
export const hits = (t: number, at: number[], len = 0.35) => at.reduce((s, a) => s + punch(t, a, len), 0);

export const SILVER = "#d6d9de";
export const ABIM: Outfit = { hair: "mop", shaved: true, glasses: "round", chain: SILVER, top: "#141416", topTex: "noise", pants: "#2c2e30", pantsTex: "noise", shoe: "#0e0e10", sole: "#2a2a2c" };
export const ABIM_J: Outfit = { ...ABIM, top: "#4b5a3c", inner: "#5a2f8c", cuff: "#5a2f8c" };
export const DULLA: Outfit = { hair: "slick", cap: "#151518", glasses: "none", top: "#1c1c1e", topTex: "noise", inner: "#2e2e32", pants: "#6b6a5c", pantsTex: "noise", shoe: "#0e0e10", sole: "#2a2a2c" };
export const CREW: Outfit = { hair: "slick", glasses: "none", top: "#2b2b2e", topTex: "noise", pants: "#18181a", shoe: "#0e0e10", sole: "#2a2a2c" };
export const CREW2: Outfit = { ...CREW, hair: "mop", top: "#3a3436", pants: "#4a4a40" };
export const KID: Outfit = { hair: "slick", glasses: "none", top: "#f2f2ee", pants: "#7a7d84", shoe: "#1a1a1c", sole: "#3a3a3e" };

export const GRADE = "saturate(1.05) contrast(1.2) brightness(1.04)";
export const WARM = "linear-gradient(rgba(255,170,70,0.5), rgba(120,40,10,0.45))";
export const COOL = "linear-gradient(rgba(150,170,180,0.45), rgba(60,70,80,0.45))";
export const CREAM = "linear-gradient(rgba(255,240,205,0.5), rgba(230,215,180,0.4))";

export const walk = (t: number, amp = 0.6): Pose => ({
  legL: [Math.sin(t) * amp, Math.max(0, -Math.sin(t)) * amp],
  legR: [-Math.sin(t) * amp, Math.max(0, Math.sin(t)) * amp],
  armL: [-Math.sin(t) * amp * 0.7, 0.1, -0.3],
  armR: [Math.sin(t) * amp * 0.7, 0.1, -0.3],
});
export const dance = (f: number, k = 0): Pose => ({
  lean: Math.abs(Math.sin(f * 0.25 + k)) * 0.15,
  headPitch: Math.abs(Math.sin(f * 0.25 + k)) * 0.3 - 0.1,
  armL: [-1.0 + Math.sin(f * 0.25 + k) * 0.6, 0.4, -1.2],
  armR: [-1.0 - Math.sin(f * 0.25 + k) * 0.6, 0.4, -1.2],
  legL: [Math.max(0, Math.sin(f * 0.25 + k)) * -0.4, Math.max(0, Math.sin(f * 0.25 + k)) * 0.6],
});
export const UP: [number, number, number] = [-2.7, 0.3, -0.1];
export const MIC: [number, number, number] = [-0.5, -0.15, -2.3];

type SceneProps = { f: number; d: number; t: number };

export const Rings: React.FC<{ t: number; at: number[]; p: [number, number, number]; c: string; size?: number }> = ({ t, at, p, c, size = 3 }) => (
  <>
    {at.map((a) => {
      const k = t >= a && t < a + 0.8 ? (t - a) / 0.8 : -1;
      return k < 0 ? null : (
        <mesh key={a} position={p} scale={0.3 + k * size} material={psx(c, 1 - k)}>
          <torusGeometry args={[1, 0.04, 4, 18]} />
        </mesh>
      );
    })}
  </>
);

const Elevator: React.FC<{ t: number; glow?: number }> = ({ t, glow = 0 }) => (
  <>
    <Floor c="#3a3836" />
    <Box s={[3.4, 3.4, 0.2]} p={[0, 1.7, -1.6]} c="#8a8780" />
    <Box s={[0.2, 3.4, 4]} p={[-1.7, 1.7, 0]} c="#7e7b75" />
    <Box s={[0.2, 3.4, 4]} p={[1.7, 1.7, 0]} c="#7e7b75" />
    <Box s={[3.4, 0.2, 4]} p={[0, 3.4, 0]} c="#2a2826" />
    <Box s={[1.2, 0.05, 0.6]} p={[0, 3.28, -0.4]} c="#f6f0e0" e={0.9} />
    <Box s={[3.3, 0.5, 0.05]} p={[0, (5 - ((t * 2) % 5)) - 0.5, -1.48]} c="#141312" />
    <Box s={[0.35, 0.18, 0.05]} p={[1.2, 2.9, -1.48]} c="#2a0a08" />
    <Ball rad={0.05} p={[1.2, 2.9, -1.44]} c="#ff3a2a" e={1} />
    <pointLight position={[0, 2.9, 0]} intensity={6} distance={6} color="#f6f0e0" />
    <pointLight position={[0, 1.4, 3.5]} intensity={glow * 30} distance={9} color="#ff6a1f" />
  </>
);

export const Disco: React.FC<{ f: number; t: number; heat?: number }> = ({ f, t, heat = 1 }) => {
  const r = useRand(31, 40);
  const beat = Math.floor(t * 4);
  const tiles = ["#ff2a6a", "#2a8aff", "#ffcf4a", "#7a2aff"];
  return (
    <>
      <Floor c="#160806" />
      {Array.from({ length: 25 }, (_, i) => {
        const x = (i % 5) - 2;
        const z = Math.floor(i / 5) - 2.5;
        const on = (i + beat) % 3 === 0;
        return <Box key={i} s={[0.95, 0.04, 0.95]} p={[x, 0.02, z]} c={on ? tiles[(i + beat) % 4] : "#24100c"} e={on ? 0.8 : 0} />;
      })}
      <group scale={[1.3 * heat, 1.1 * heat, 1.1]} position={[0, 0, -3.0]}>
        <Flames f={f} n={16} burst={0} r={r} />
      </group>
      <group position={[0, 4.2, -0.5]} rotation={[0, f * 0.08, 0]}>
        <Box s={[0.04, 1.2, 0.04]} p={[0, 0.9, 0]} c="#3a3a3a" />
        <Ball rad={0.5} c="#e6e8ee" e={0.25} detail={1} />
      </group>
      <pointLight position={[Math.sin(t * 3) * 2.5, 3.5, 1]} intensity={14} distance={9} color={tiles[beat % 4]} />
      <pointLight position={[0, 1.2, 1.8]} intensity={16} distance={9} color="#ff5a1f" />
    </>
  );
};

export const School: React.FC<{ ring?: number }> = ({ ring = 0 }) => (
  <>
    <Floor c="#8a8478" />
    <Box s={[12, 5, 0.2]} p={[0, 2.5, -2.4]} c="#e6dcc0" />
    <Box s={[12, 1, 0.22]} p={[0, 0.5, -2.38]} c="#6f8a6a" />
    <Box s={[3.2, 1.5, 0.08]} p={[0.4, 2.3, -2.25]} c="#2f4a3a" />
    {[[-0.6, 2.6, 0.9], [0.5, 2.3, 1.2], [1.2, 2.0, 0.6]].map(([x, y, w], i) => (
      <Box key={i} s={[w, 0.05, 0.02]} p={[x, y, -2.2]} r={[0, 0, (i - 1) * 0.1]} c="#e8e8e0" />
    ))}
    <group position={[-2.4, 3.2, -2.2]} rotation={[0, 0, Math.sin(ring * 40) * 0.15 * Math.min(1, ring)]}>
      <Cyl top={0.12} bot={0.35} h={0.3} r={[Math.PI / 2, 0, 0]} c="#c8232c" />
      <Ball rad={0.06} p={[0, 0, 0.18]} c="#e8e8e0" />
    </group>
    <Box s={[0.12, 0.12, 0.05]} p={[-2.4, 1.5, -2.25]} c="#c8232c" />
    <Box s={[0.03, 1.5, 0.03]} p={[-2.4, 2.3, -2.25]} c="#3a3a3a" />
  </>
);

export const Desk: React.FC<{ p: [number, number, number]; r?: [number, number, number] }> = ({ p, r = [0, 0, 0] }) => (
  <group position={p} rotation={r}>
    <Box s={[1.0, 0.07, 0.6]} p={[0, 0.75, 0]} c="#8a5a32" />
    {[-0.42, 0.42].map((x) => [-0.24, 0.24].map((z) => <Box key={`${x}${z}`} s={[0.05, 0.72, 0.05]} p={[x, 0.37, z]} c="#3a3a3a" />))}
  </group>
);

export const Bar: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Floor c="#3a2418" />
    <Box s={[12, 5, 0.2]} p={[0, 2.5, -2.4]} c="#7a4a2a" />
    {Array.from({ length: 9 }, (_, i) => <Box key={i} s={[0.06, 5, 0.04]} p={[-4 + i, 2.5, -2.28]} c="#55321c" />)}
    <Box s={[0.08, 5, 0.06]} p={[-3.4, 2.5, -2.2]} c="#3aff7a" e={0.9} />
    {[[-2.2, "#d9a84a", "#3a5a8a"], [1.9, "#d9a84a", "#c86a3a"]].map(([x, fr, art]) => (
      <group key={x as number} position={[x as number, 2.7, -2.25]}>
        <Box s={[1.0, 1.3, 0.06]} c={fr as string} />
        <Box s={[0.8, 1.1, 0.04]} p={[0, 0, 0.03]} c={art as string} />
        <Ball rad={0.22} p={[0, 0.1, 0.06]} s={[1, 1, 0.2]} c="#e6c07a" />
      </group>
    ))}
    <mesh position={[-0.1, 2.9, -2.2]} material={psx("#ff2a2a", 0.6 + Math.abs(Math.sin(t * 2)) * 0.4)}>
      <torusGeometry args={[0.6, 0.04, 4, 20]} />
    </mesh>
    <pointLight position={[-0.1, 2.9, -1.6]} intensity={6} distance={5} color="#ff3a3a" />
    <Box s={[3, 0.5, 0.8]} p={[-2.6, 0.45, -1.6]} c="#7a2020" />
    <Box s={[3, 0.9, 0.25]} p={[-2.6, 1.0, -2.05]} c="#6a1a1a" />
    <Box s={[1.6, 0.08, 0.9]} p={[-2.2, 0.85, -0.6]} c="#4a2a16" />
    <Cyl top={0.08} bot={0.07} h={0.25} p={[-2.5, 1.0, -0.6]} c="#d8c890" />
    <Cyl top={0.07} bot={0.07} h={0.3} p={[-1.9, 1.02, -0.5]} c="#1a1a1c" />
    <pointLight position={[1, 3, 2]} intensity={10} distance={10} color="#ffd8a0" />
  </>
);

export const Studio: React.FC = () => (
  <>
    <Floor c="#8a8c8e" t="noise" />
    <Box s={[14, 7, 0.2]} p={[0, 3.5, -3]} c="#6a6d70" />
    <group position={[0, 0, -1.3]}>
      <Box s={[3.4, 0.45, 1.1]} p={[0, 1.05, 0]} c="#c9cdd2" e={0.08} />
      {[-1.3, 0, 1.3].map((x) => <Box key={x} s={[0.7, 0.85, 0.9]} p={[x, 0.42, 0]} c="#b8bcc2" />)}
      {[-1.1, -0.4, 0.5, 1.2].map((x, i) => <Ball key={x} rad={0.22} p={[x, 0.95 + (i % 2) * 0.12, 0.5]} s={[1.3, 0.7, 0.5]} c="#dfe2e6" />)}
    </group>
    <pointLight position={[0, 4, 3]} intensity={12} distance={12} color="#f2f4f6" />
  </>
);

const Gives = [3.2, 4.5, 6.4, 8.4, 9.9];

const Lift: React.FC<{ door: number; lit?: number }> = ({ door, lit = 1 }) => (
  <group>
    <Box s={[3.4, 0.15, 3.4]} p={[0, 0.07, 0]} c="#3a3836" />
    <Box s={[3.4, 3.4, 0.2]} p={[0, 1.7, -1.6]} c="#8a8780" />
    <Box s={[0.2, 3.4, 3.4]} p={[-1.7, 1.7, 0]} c="#7e7b75" />
    <Box s={[0.2, 3.4, 3.4]} p={[1.7, 1.7, 0]} c="#7e7b75" />
    <Box s={[3.6, 0.25, 3.6]} p={[0, 3.5, 0]} c="#2a2826" />
    <Box s={[1.2, 0.05, 0.6]} p={[0, 3.36, -0.4]} c="#f6f0e0" e={0.9 * lit} />
    <pointLight position={[0, 2.9, 0]} intensity={6 * lit} distance={6} color="#f6f0e0" />
    {[-1, 1].map((sd) => <Box key={sd} s={[1.7, 3.4, 0.08]} p={[sd * (0.85 + door * 1.6), 1.7, 1.72]} c="#9a978f" />)}
    {[-1, 1].map((sd) => <Box key={`p${sd}`} s={[0.3, 3.6, 0.3]} p={[sd * 1.85, 1.8, 1.7]} c="#2a2826" />)}
  </group>
);

const Drop: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(88, 40);
  const k = Math.min(1, t / 2.0);
  const y = t < 2.0 ? 16 * (1 - k * k) : punch(t, 2.0, 0.3) * 0.4;
  const hit = punch(t, 2.0, 0.4);
  const shake = Math.sin(f * 2.7) * (t < 2.0 ? 0.04 : hit * 0.3);
  return (
    <AbsoluteFill>
      <PsxCanvas bg="#140402" light={0.7} grade={GRADE} tint={WARM} fog={[7, 22]} camera={{ position: [shake + 0.6, y * 0.75 + 1.4 + shake, 6.4 - hit], fov: 58 + hit * 8, target: [0, y * 0.75 + 1.9, 0] }}>
        <Floor c="#2a120a" />
        {Array.from({ length: 9 }, (_, i) => (
          <group key={i}>
            <Box s={[0.3, 0.3, 6]} p={[-2.6, 2 + i * 2, -1]} c="#3a3430" />
            <Box s={[0.3, 0.3, 6]} p={[2.6, 2 + i * 2, -1]} c="#3a3430" />
            <Box s={[5.4, 0.3, 0.3]} p={[0, 2 + i * 2, -2.2]} c="#2a2420" />
          </group>
        ))}
        <group scale={[1.5, 1 + hit * 1.4, 1.2]} position={[0, 0, -0.4]}>
          <Flames f={f} n={14} burst={hit} r={r} />
        </group>
        <pointLight position={[0, 1.5, 3]} intensity={18 + hit * 40} distance={12} color="#ff5a1f" />
        <group position={[0, y, 0]}>
          <Lift door={1} lit={Math.floor(f / 2) % 3 ? 1 : 0.2} />
          <Guy o={CREW} pose={{ x: -0.9, z: -0.4, yaw: 0.3, armL: UP, armR: UP, headPitch: -0.5 }} />
          <Guy o={DULLA} pose={{ x: 0.9, z: -0.5, yaw: -0.3, armL: [-0.5, 1.2, -0.3], armR: [-0.5, 1.2, -0.3], headPitch: -0.4 }} />
          <Guy o={ABIM} pose={{ z: 0.3, armL: [-0.35, -0.25, -1.55], armR: [-0.3, -0.25, -1.62], headPitch: 0.1 }} />
          {t < 2.0
            ? Array.from({ length: 8 }, (_, i) => (
                <Box key={i} s={[0.05, 0.05, 0.2]} p={[(i % 2 ? 1.8 : -1.8) + (r[i] - 0.5) * 0.3, 3.4 + ((f * 0.4 + r[i + 8] * 3) % 3), (r[i + 16] - 0.5) * 2]} c="#ffd76a" e={1} />
              ))
            : null}
        </group>
      </PsxCanvas>
      <AbsoluteFill style={{ background: "#fff2dc", opacity: hit * 0.8 }} />
    </AbsoluteFill>
  );
};

const Intro: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(19, 40);
  const door = ease(t, 2.4, 2.9);
  const give = hits(t, Gives, 0.6);
  const zoom = hits(t, Gives, 0.3);
  const out = interpolate(t, [5.9, 7.2], [0, 1.6], clamp);
  return (
    <PsxCanvas bg="#140402" light={0.7} grade={GRADE} tint={WARM} fog={[7, 22]} camera={{ position: [Math.sin(t * 0.5) * 0.8, 1.7, 6.6 - out * 0.6], fov: 56 - zoom * 14, target: [0, 1.8, out] }}>
      <Floor c="#2a120a" />
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * 3.4, 0, 0.8]} scale={[0.6, 1 + zoom * 0.8, 0.6]}>
          <Flames f={f + sd * 7} n={8} burst={zoom} r={r} />
        </group>
      ))}
      <pointLight position={[0, 1.5, 3.5]} intensity={16 + zoom * 30} distance={10} color="#ff5a1f" />
      <Lift door={door} />
      <Guy o={DULLA} pose={{ x: 0.95, z: -0.6, yaw: -0.3, headYaw: -0.3, ...dance(f, 1), armL: undefined }} />
      <Guy o={CREW} pose={{ x: -1.0, z: -0.4, yaw: 0.4, ...dance(f, 2.5) }} />
      <Guy o={CREW2} pose={{ x: 0.3, z: -1.2, yaw: -0.2, ...dance(f, 4) }} />
      <Guy o={ABIM} pose={{ ...(out > 0 && out < 1.6 ? walk(f * 0.3, 0.5) : {}), x: -0.1, z: -0.3 + out, armL: [-0.3, -0.1, -0.6], armR: give ? [-1.5 * give - 0.1, 0, -0.1] : [-0.3, -0.1, -0.6], lean: give * 0.12, headPitch: -0.05 }} />
    </PsxCanvas>
  );
};

const DiskoHell: React.FC<SceneProps> = ({ f, t }) => (
  <PsxCanvas bg="#140402" light={0.5} grade={GRADE} tint={WARM} fog={[7, 20]} camera={{ position: [Math.sin(t * 0.6) * 1.5, 1.6, 5.6], fov: 56, target: [0, 1.7, 0] }}>
    <Disco f={f} t={t} />
    <Guy o={ABIM} pose={{ ...dance(f), z: 0.9 }} />
    <Guy o={DULLA} pose={{ ...dance(f, 1.5), x: -1.3, z: 0.2, yaw: 0.3 }} />
    <Guy o={CREW} pose={{ ...dance(f, 3), x: 1.3, z: 0.2, yaw: -0.3 }} />
  </PsxCanvas>
);

const Bell: React.FC<SceneProps> = ({ f, t }) => {
  const pull = hits(t, [14.1, 15.9], 0.6);
  const ring = t > 14.2 ? t - 14.2 : 0;
  return (
    <PsxCanvas bg="#c8c0a8" grade={GRADE} tint={CREAM} fog={[9, 26]} camera={{ position: [-0.6, 1.8, 4.8], fov: 54, target: [-1.4, 2.0, -1.2] }}>
      <School ring={ring} />
      <Rings t={t} at={[14.3, 16.1]} p={[-2.4, 3.2, -2.0]} c="#ffd76a" />
      <Guy o={DULLA} pose={{ x: -2.0, z: -1.6, yaw: 0.5, armR: [-0.9 - pull * 0.6, -0.4, -0.6], headPitch: -0.2 }} />
      <Guy o={ABIM} pose={{ x: -0.3, z: -0.4, yaw: -0.4, armL: [-1.4, 0.1, -0.2], headYaw: -0.3 }} />
    </PsxCanvas>
  );
};

const Bubar: React.FC<SceneProps> = ({ f, t }) => {
  const flip = ease(t, 17.4, 17.8);
  const flip2 = ease(t, 19.2, 19.6);
  const sweep = hits(t, [17.4, 19.2], 0.6);
  return (
    <PsxCanvas bg="#c8c0a8" grade={GRADE} tint={CREAM} fog={[9, 26]} camera={{ position: [0.8, 1.5, 5.4], fov: 54, target: [0, 1.4, -0.5] }}>
      <School ring={1} />
      <Desk p={[-1.0 - flip * 0.8, flip * 0.4, 0.3]} r={[0, 0, flip * 1.9]} />
      <Desk p={[1.0 + flip2 * 0.8, flip2 * 0.4, 0.3]} r={[0, 0, -flip2 * 1.9]} />
      <Desk p={[-1.0, 0, -1.2]} />
      <Desk p={[1.0, 0, -1.2]} />
      <Guy o={ABIM} pose={{ z: 0.6, armL: [-1.2, 0.8 * sweep + 0.1, -0.2], armR: [-1.2, 0.8 * sweep + 0.1, -0.2], lean: sweep * 0.15, headPitch: -0.1 }} />
    </PsxCanvas>
  );
};

const CABUTS = [21.4, 22.0, 23.07, 24.23];

const Cabut: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(77, 24);
  const pump = hits(t, CABUTS, 0.45);
  const last = CABUTS.filter((c) => c <= t).length;
  return (
    <PsxCanvas bg="#c8c0a8" grade={GRADE} tint={CREAM} fog={[9, 26]} camera={{ position: [0, 1.4, 6.2 - pump * 0.5], fov: 56 - pump * 6, target: [0, 1.1, -0.5] }}>
      <School ring={1} />
      {CABUTS.flatMap((c, w) =>
        t < c
          ? []
          : [0, 1, 2].map((j) => {
              const i = w * 3 + j;
              const side = (i % 2 ? 1 : -1);
              const run = t - c;
              return <Guy key={i} o={KID} scale={0.62} pose={{ ...walk(f * 0.8 + i, 0.8), x: (r[i] - 0.5) * 0.8 + side * run * (2.2 + r[i + 12]), z: -1.5 + j * 0.5, yaw: side * Math.PI / 2, lean: 0.3 }} />;
            }),
      )}
      <Guy o={ABIM} pose={{ z: 0.8, armR: last % 2 ? [-2.5 * Math.max(pump, 0.3), 0.2, -0.2] : [-0.3, 0.1, -0.3], armL: last && last % 2 === 0 ? [-2.5 * Math.max(pump, 0.3), 0.2, -0.2] : [-0.3, 0.1, -0.3], lean: pump * 0.1, headYaw: Math.sin(t * 3) * 0.4 }} />
    </PsxCanvas>
  );
};

const BILAL = [24.75, 25.0, 25.25, 25.4, 25.56, 26.12, 26.31];

const Suara: React.FC<SceneProps> = ({ f, t }) => {
  const turn = ease(t, 25.5, 26.1);
  return (
    <PsxCanvas bg="#1a0e08" light={0.8} grade={GRADE} fog={[8, 22]} camera={{ position: [1.0 - (t - 24.6) * 0.3, 1.7, 4.6 - (t - 24.6) * 0.3], fov: 54, target: [0, 1.8, -0.4] }}>
      <Bar t={t} />
      <Rings t={t} at={BILAL} p={[0.05, 1.85, 0.6]} c="#fff2c8" size={2.5} />
      <Guy o={ABIM_J} pose={{ z: 0.2, armR: MIC, armL: [-0.2, 0.1, -0.3], headPitch: -0.1 }} />
      <Ball rad={0.06} p={[0.13, 1.72, 0.48]} c="#1a1a1c" />
      {[[-1.6, -0.6, CREW], [1.6, -0.4, DULLA], [-0.9, -1.4, CREW2], [1.0, -1.5, CREW]].map(([x, z, o], i) => (
        <Guy key={i} o={o as Outfit} pose={{ x: x as number, z: z as number, yaw: (x as number) > 0 ? -0.6 - turn * 0.6 : 0.6 + turn * 0.6, headYaw: (x as number) > 0 ? -turn * 0.5 : turn * 0.5 }} />
      ))}
    </PsxCanvas>
  );
};

const Menang: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(9, 30);
  const boom = punch(t, 27.22, 0.5);
  const pump = hits(t, [28.82, 29.76], 0.4);
  return (
    <AbsoluteFill>
      <PsxCanvas bg="#1a0e08" light={0.85} grade={GRADE} fog={[8, 22]} camera={{ position: [-0.8, 0.9, 5.4 - boom * 0.8], fov: 58 - pump * 8, target: [0, 2.0, -0.4] }}>
        <Bar t={t} />
        <pointLight position={[0, 3, 1.5]} intensity={8 + boom * 30} distance={8} color="#ffd76a" />
        <Guy o={ABIM_J} pose={{ z: 0.2, y: boom * 0.3, armR: MIC, armL: [-2.6, 0.3, -0.1], headPitch: -0.3 }} />
        <Ball rad={0.06} p={[0.13, 1.72 + boom * 0.3, 0.48]} c="#1a1a1c" />
        {[[-1.6, -0.6, CREW], [1.6, -0.4, DULLA], [-0.9, -1.4, CREW2], [1.0, -1.5, CREW]].map(([x, z, o], i) => (
          <Guy key={i} o={o as Outfit} pose={{ x: x as number, z: z as number, yaw: -(x as number) * 0.3, armL: UP, armR: [UP[0], UP[1] + pump * 0.4, UP[2] + Math.sin(f * 0.4 + i) * 0.3], y: Math.abs(Math.sin(f * 0.35 + i)) * 0.15 + boom * 0.4 }} />
        ))}
        {Array.from({ length: 18 }, (_, i) => (
          <Box key={i} s={[0.08, 0.08, 0.01]} p={[(r[i] - 0.5) * 5, 4.2 - ((t - 26.8 + r[i + 12] * 2) * 1.4) % 4.2, -0.5 + r[i] * 1.5]} r={[f * 0.2 + i, i, 0]} c={i % 2 ? "#e8bf45" : "#fff2c8"} e={0.6} />
        ))}
      </PsxCanvas>
      <AbsoluteFill style={{ background: "#fff2dc", opacity: boom * 0.35 }} />
    </AbsoluteFill>
  );
};

const Trophy: React.FC<{ p: [number, number, number]; s: number }> = ({ p, s }) => (
  <group position={p} scale={s}>
    <Cyl top={0.3} bot={0.12} h={0.4} p={[0, 0.55, 0]} c="#e8bf45" seg={9} />
    <Box s={[0.06, 0.2, 0.06]} p={[0, 0.25, 0]} c="#e8bf45" e={0.3} />
    <Box s={[0.3, 0.08, 0.3]} p={[0, 0.1, 0]} c="#3a2a1a" />
    {[-0.32, 0.32].map((x) => (
      <mesh key={x} position={[x, 0.6, 0]} material={psx("#e8bf45", 0.3)}>
        <torusGeometry args={[0.1, 0.025, 4, 8]} />
      </mesh>
    ))}
  </group>
);

const PopOut: React.FC<SceneProps> = ({ f, t }) => {
  const pops = [30.6, 30.9, 31.2, 31.5];
  const win = ease(t, 33.0, 33.4);
  const crew: [number, Outfit][] = [[-1.8, CREW], [-0.9, DULLA], [0.9, CREW2], [1.8, CREW]];
  return (
    <PsxCanvas bg="#5c5f62" grade={GRADE} fog={[10, 30]} camera={{ position: [0, 1.9, 6.4], fov: 54, target: [0, 1.6, -0.6] }}>
      <Studio />
      <Trophy p={[0, 3.05, 0.6]} s={win * 0.9} />
      <Rings t={t} at={[33.2]} p={[0, 3.4, 0.6]} c="#ffd76a" />
      {crew.map(([x, o], i) => {
        const up = ease(t, pops[i], pops[i] + 0.25);
        return <Guy key={i} o={o} pose={{ x, z: 0.2, y: -2.2 + up * 2.2, yaw: -x * 0.15, armL: win ? UP : undefined, armR: win ? UP : undefined }} />;
      })}
      <Guy o={ABIM} pose={{ z: 0.6, y: -2.2 + ease(t, 30.5, 30.75) * 2.2, armR: win ? UP : [-0.3, 0.1, -0.3], armL: win ? UP : [-0.3, 0.1, -0.3] }} />
    </PsxCanvas>
  );
};

const Car: React.FC<{ f: number }> = ({ f }) => (
  <group>
    <Box s={[4.0, 0.8, 1.9]} p={[0, 0.8, 0]} c="#e6e4dd" />
    <Box s={[0.08, 0.45, 1.7]} p={[0.55, 1.4, 0]} r={[0, 0, -0.4]} c="#2a3540" e={0.1} />
    <Ball rad={0.13} p={[2.02, 0.95, 0.65]} s={[0.4, 1, 1]} c="#fff6d8" e={0.9} />
    <Ball rad={0.13} p={[2.02, 0.95, -0.65]} s={[0.4, 1, 1]} c="#fff6d8" e={0.9} />
    {[-1.3, 1.3].map((x) => [-0.9, 0.9].map((z) => <Cyl key={`${x}${z}`} top={0.38} bot={0.38} h={0.3} p={[x, 0.38, z]} r={[Math.PI / 2, 0, f * 0.5]} c="#0b0b0c" seg={8} />))}
  </group>
);

const Croc: React.FC<{ f: number; snap: number }> = ({ f, snap }) => (
  <group>
    <Box s={[2.4, 0.4, 0.7]} p={[0, 0.3, 0]} c="#4a6a32" />
    {Array.from({ length: 6 }, (_, i) => <Box key={i} s={[0.12, 0.1, 0.12]} p={[-1 + i * 0.35, 0.53, 0]} c="#3a5426" />)}
    <Box s={[1.4, 0.25, 0.4]} p={[-1.8, 0.25, 0]} r={[0, Math.sin(f * 0.5) * 0.3, 0]} c="#4a6a32" />
    <group position={[1.2, 0.35, 0]}>
      <Box s={[1.0, 0.16, 0.5]} p={[0.5, 0.08 + snap * 0.0, 0]} r={[0, 0, snap * 0.6]} c="#56783a" />
      <Box s={[1.0, 0.12, 0.48]} p={[0.5, -0.08, 0]} r={[0, 0, -snap * 0.2]} c="#4a6a32" />
      <Box s={[0.9, 0.04, 0.44]} p={[0.5, 0.0, 0]} c="#f2f2ee" />
      <Ball rad={0.06} p={[0.15, 0.22, 0.15]} c="#f5d33a" e={0.6} />
      <Ball rad={0.06} p={[0.15, 0.22, -0.15]} c="#f5d33a" e={0.6} />
    </group>
    {[-0.7, 0.7].map((x) => [-0.4, 0.4].map((z) => <Box key={`${x}${z}`} s={[0.18, 0.25, 0.12]} p={[x, 0.12, z]} r={[0, 0, Math.sin(f * 0.8 + x * 3) * 0.6]} c="#3a5426" />))}
  </group>
);

const Rollin: React.FC<SceneProps> = ({ f, t }) => {
  const snap = punch(t, 36.3, 0.7);
  return (
    <PsxCanvas bg="#0c1014" light={0.85} grade={GRADE} fog={[8, 26]} camera={{ position: [5.8, 2.8, 7.4], fov: 50, target: [0.2, 0.9, 1.0] }}>
      <Floor c="#2a2c2e" />
      {Array.from({ length: 10 }, (_, i) => <Box key={i} s={[1.2, 0.02, 0.15]} p={[((i * 3 - f * 0.4) % 30) - 15, 0.01, 1.6]} c="#e8e0b0" e={0.3} />)}
      <pointLight position={[3, 5, 3]} intensity={24} distance={14} color="#dff3ff" />
      <group position={[0, Math.abs(Math.sin(f * 0.6)) * 0.04, 0]}>
        <Car f={f} />
        {[[-0.7, 0.4, ABIM], [-0.7, -0.4, DULLA], [0.4, 0.4, CREW]].map(([x, z, o], i) => (
          <Guy key={i} o={o as Outfit} scale={0.8} pose={{ x: x as number, z: z as number, y: 0.2, yaw: Math.PI / 2, headYaw: i === 0 ? -0.8 : 0, armR: i === 0 && t > 36 ? [-2.4, 0.4, -0.2] : undefined }} />
        ))}
      </group>
      <group position={[0.5, 0, 2.5]}>
        <Croc f={f} snap={snap} />
      </group>
    </PsxCanvas>
  );
};

const Drip: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(5, 40);
  const pool = ease(t, 37.2, 38.6);
  return (
    <PsxCanvas bg="#5c5f62" grade={GRADE} fog={[10, 30]} camera={{ position: [0, 2.6, 5.4], fov: 54, target: [0, 1.2, 0] }}>
      <Studio />
      <mesh position={[0, 0.03, 0.4]} scale={[0.3 + pool * 4, 1, 0.3 + pool * 2.4]} material={psx("#4aa8d8", 0.35)}>
        <cylinderGeometry args={[1, 1, 0.04, 10]} />
      </mesh>
      {Array.from({ length: 16 }, (_, i) => {
        const y = 4.5 - ((t * 3 + r[i] * 4.5) % 4.5);
        return <Ball key={i} rad={0.07} s={[0.8, 1.3, 0.8]} p={[(r[i + 16] - 0.5) * 3, y, 0.4 + (r[i] - 0.5) * 1.6]} c="#8fd0f0" e={0.5} />;
      })}
      <Guy o={ABIM} pose={{ z: 0.4, armL: [-0.4, 0.9, -0.3], armR: [-0.4, 0.9, -0.3], headPitch: -0.2, yaw: Math.sin(f * 0.1) * 0.4 }} />
    </PsxCanvas>
  );
};

const Mic: React.FC<SceneProps> = ({ f, t }) => {
  const hair = ease(t, 40.5, 40.9);
  const flip = t > 40.6 ? Math.sin((t - 40.6) * 9) * 0.6 : 0;
  return (
    <PsxCanvas bg="#1a0e08" light={0.8} grade={GRADE} fog={[8, 22]} camera={{ position: [0.6 - hair * 0.5, 1.7 + hair * 0.4, 4.6 - hair * 2.4], fov: 54 - hair * 10, target: [0, 1.8 + hair * 0.2, -0.2] }}>
      <Bar t={t} />
      <Rings t={t} at={[38.8, 39.4, 40.0]} p={[0.05, 1.85, 0.6]} c="#fff2c8" size={2.5} />
      <Guy o={ABIM_J} pose={{ z: 0.2, armR: MIC, armL: [-0.3, 0.2, -0.4], headYaw: flip, headPitch: flip ? -0.15 : 0 }} />
      <Ball rad={0.06} p={[0.13, 1.72, 0.48]} c="#1a1a1c" />
      <Guy o={CREW} pose={{ x: -1.4, z: -0.8, yaw: 0.7, headPitch: -0.1, armR: [-1.1, 0.0, -1.6] }} />
      <Guy o={DULLA} pose={{ x: 1.5, z: -0.9, yaw: -0.7, armL: [-1.4, 0.1, -0.2] }} />
    </PsxCanvas>
  );
};

const Cards: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(21, 60);
  const boom = Math.max(0, t - 44.5);
  const flip = ease(t, 43.0, 43.5);
  return (
    <PsxCanvas bg="#1a0e08" light={0.85} grade={GRADE} fog={[8, 22]} camera={{ position: [-0.4, 2.2 + boom * 0.1, 4.2 + boom * 0.4], fov: 54, target: [-0.6, 1.3, -0.4] }}>
      <Bar t={t} />
      <Guy o={ABIM} pose={{ x: -0.4, z: 0.2, armR: [-0.9, -0.2, -0.9], armL: [-0.9, 0.2, -0.9], headPitch: boom ? -0.2 : 0.35 }} />
      <Guy o={CREW2} pose={{ x: 1.2, z: -0.6, yaw: -0.8, headPitch: 0.2, lean: boom ? -0.2 : 0 }} />
      {Array.from({ length: boom ? 24 : 2 }, (_, i) => {
        const a = r[i] * Math.PI * 2;
        const v = 1.5 + r[i + 24] * 2;
        const pos: [number, number, number] = boom
          ? [-0.4 + Math.cos(a) * v * Math.min(boom, 1.2), Math.max(0.05, 1.3 + (r[i + 36] * 3 - 1) * Math.min(boom, 1.2) - boom * boom * 0.8), 0.6 + Math.sin(a) * v * Math.min(boom, 1.2) * 0.5]
          : [-0.55 + i * 0.3, 1.32 + i * 0.25 * flip, 0.62];
        return (
          <group key={i} position={pos} rotation={[boom ? f * 0.3 + i : -0.4, boom ? f * 0.2 + i : i * flip * Math.PI, 0]}>
            <Box s={[0.18, 0.26, 0.01]} c="#f4f1e8" />
            <Box s={[0.07, 0.07, 0.012]} p={[0, 0, 0.003]} r={[0, 0, Math.PI / 4]} c={i % 2 ? "#c8232c" : "#1a1a1c"} />
          </group>
        );
      })}
    </PsxCanvas>
  );
};

const Peradaban: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(44, 40);
  return (
    <PsxCanvas bg="#5c5f62" grade={GRADE} fog={[10, 30]} camera={{ position: [Math.sin(t * 0.8) * 2, 2.6, 6.4], fov: 56, target: [0, 1.6, -0.5] }}>
      <Studio />
      {Array.from({ length: 12 }, (_, i) => {
        const a = Math.PI + (i / 11) * Math.PI;
        const h = (1.6 + r[i] * 3.0) * ease(t, 46.2 + i * 0.1, 46.6 + i * 0.1);
        return <Box key={i} s={[0.5, h, 0.5]} p={[Math.cos(a) * 3.2, h / 2, Math.sin(a) * 1.4 - 0.6]} c={i % 3 ? "#d8d4c8" : "#e8bf45"} e={i % 3 ? 0 : 0.2} />;
      })}
      <Guy o={ABIM} pose={{ z: 0.4, armL: [-1.3, 0.9, -0.2], armR: [-1.3, 0.9, -0.2], headPitch: -0.2 }} />
    </PsxCanvas>
  );
};

export const Amp: React.FC<{ p: [number, number, number] }> = ({ p }) => (
  <group position={p}>
    <Box s={[1.0, 1.6, 0.6]} p={[0, 0.8, 0]} c="#141416" />
    {[0.45, 1.15].map((y) => <Cyl key={y} top={0.26} bot={0.26} h={0.04} p={[0, y, 0.31]} r={[Math.PI / 2, 0, 0]} c="#3a3a3e" seg={9} />)}
  </group>
);

const Metal: React.FC<SceneProps> = ({ f, t }) => {
  const blast = ease(t, 50.6, 51.0);
  const wave = punch(t, 50.6, 0.6);
  const bang = Math.abs(Math.sin(f * 0.45));
  const shake = Math.sin(f * 2.3) * 0.05 * (0.5 + wave);
  return (
    <PsxCanvas bg="#140404" light={0.9} grade={GRADE} tint={WARM} fog={[7, 20]} camera={{ position: [shake, 1.5 + shake, 5.4 - wave], fov: 56, target: [0, 1.6, 0] }}>
      <Floor c="#1e1010" />
      <Amp p={[-2.2, 0, -1.2]} />
      <Amp p={[2.2, 0, -1.2]} />
      <Amp p={[-2.2, 1.6, -1.2]} />
      <Amp p={[2.2, 1.6, -1.2]} />
      <pointLight position={[0, 3, 1.5]} intensity={20 + wave * 40} distance={10} color="#ff2a1a" />
      <pointLight position={[0, 2, 4]} intensity={10} distance={8} color="#ffd8b0" />
      <Rings t={t} at={[50.6]} p={[0, 1.5, 0]} c="#ffcf4a" size={6} />
      <Guy o={ABIM} pose={{ lean: bang * 0.25, headPitch: bang * 0.6 - 0.1, armL: [-1.0, 0.3, -1.0], armR: [-1.0, 0.3, -1.0] }} />
      {[[-1.4, CREW], [1.4, DULLA]].map(([x, o], i) => (
        <Guy key={i} o={o as Outfit} pose={{ x: (x as number) * (1 + blast * 1.6), z: 0.6 - blast * 0.4, y: Math.sin(blast * Math.PI) * 0.8, yaw: (x as number) > 0 ? -0.5 : 0.5, lean: -blast * 0.9, armL: blast ? UP : [-0.8, 0.3, -1.0], armR: blast ? UP : [-0.8, 0.3, -1.0] }} />
      ))}
    </PsxCanvas>
  );
};

const SLAPS = [53.9, 56.4, 57.2];

const Slap: React.FC<SceneProps> = ({ f, t }) => {
  const swing = hits(t, SLAPS, 0.3);
  const cheek = ease(t, 55.2, 55.6);
  const close = ease(t, 52.2, 52.6) * (1 - ease(t, 53.3, 53.6));
  const envy = ease(t, 57.9, 58.4);
  return (
    <PsxCanvas bg="#121010" light={0.8} grade={GRADE} tint={COOL} fog={[7, 18]} camera={{ position: [0.9 - close * 0.6, 1.8 + close * 0.1, 3.8 - close * 2.0], fov: 54 - close * 12, target: [0.3, 1.85, -0.5] }}>
      <Elevator t={0} />
      <pointLight position={[1.4, 1.8, 0.6]} intensity={envy * 10} distance={3} color="#5aff5a" />
      <Guy o={ABIM} pose={{ x: -0.1, z: -0.5, yaw: 0.35, headYaw: cheek * 0.9 + swing * 0.06, ...(t > 56.2 ? { armL: [-0.35, -0.25, -1.55], armR: [-0.3, -0.25, -1.62] } : {}) }} />
      <Guy o={DULLA} pose={{ x: 0.95, z: -0.3, yaw: -0.9, armR: [-1.3, 0.2 + swing * 0.8, -0.3 + swing * 0.3], armL: [-0.2, 0.1, -0.3], headPitch: envy * 0.4, lean: envy * 0.15 }} />
      <Guy o={CREW2} pose={{ x: -1.1, z: -1.1, yaw: 0.5, headYaw: 0.4 }} />
    </PsxCanvas>
  );
};

const Geram: React.FC<SceneProps> = ({ f, t }) => {
  const limp = ease(t, 61.8, 62.3);
  const shake = Math.sin(f * 3.1) * 0.08 * (1 - limp);
  const r = useRand(61, 20);
  return (
    <PsxCanvas bg="#121010" light={0.8} grade={GRADE} tint={WARM} fog={[7, 18]} camera={{ position: [0.2, 1.7, 3.4], fov: 54, target: [0.4, 1.6, -0.4] }}>
      <Elevator t={0} />
      <Guy o={DULLA} pose={{ x: 0.55, z: -0.3, yaw: -0.2, lean: 0.1 * (1 - limp) + limp * 0.25, headPitch: limp * 0.5, armL: [-0.6 + shake - limp * -0.6, 0.3 - limp * 0.25, -1.6 * (1 - limp)], armR: [-0.6 - shake + limp * 0.6, 0.3 - limp * 0.25, -1.6 * (1 - limp)] }} />
      {Array.from({ length: 6 }, (_, i) => {
        const k = ((t * 1.5 + r[i]) % 1);
        return <Ball key={i} rad={0.12 + k * 0.15} p={[0.55 + (r[i + 6] - 0.5) * 0.6, 2.4 + k * 1.0, -0.3]} c="#d8d4d0" e={0.2} detail={0} />;
      })}
      <Guy o={ABIM} pose={{ x: -0.9, z: -0.9, yaw: 0.3, armL: [-0.35, -0.25, -1.55], armR: [-0.3, -0.25, -1.62] }} />
    </PsxCanvas>
  );
};

const Invite: React.FC<SceneProps> = ({ f, t }) => {
  const z = interpolate(t, [63.8, 66.2], [4.2, 0.4], clamp);
  const drop = ease(t, 64.2, 64.6);
  return (
    <PsxCanvas bg="#140402" light={0.5} grade={GRADE} tint={WARM} fog={[7, 20]} camera={{ position: [1.8, 1.7, 7.2], fov: 52, target: [0, 1.5, 1.5] }}>
      <Disco f={f} t={t} />
      {[-0.9, 0.9].map((x) => (
        <group key={x}>
          <Cyl top={0.06} bot={0.06} h={1.0} p={[x, 0.5, 3.2]} c="#e8bf45" />
          <Ball rad={0.1} p={[x, 1.05, 3.2]} c="#e8bf45" e={0.3} />
        </group>
      ))}
      <group position={[-0.9, 1.0, 3.2]} rotation={[0, 0, -drop * 1.3]}>
        <Box s={[1.8, 0.06, 0.06]} p={[0.9, 0, 0]} c="#8a1a2a" />
      </group>
      <Guy o={ABIM} pose={{ ...(t < 66.2 ? walk(f * 0.3, 0.5) : dance(f)), z, yaw: Math.PI * 0 }} />
      <Guy o={CREW} pose={{ ...dance(f, 2), x: -1.6, z: -0.4, yaw: 0.4 }} />
      <Guy o={CREW2} pose={{ ...dance(f, 4), x: 1.6, z: -0.6, yaw: -0.4 }} />
    </PsxCanvas>
  );
};

const NoSchool: React.FC<SceneProps> = ({ f, t }) => {
  const thump = loud(Math.round(t * FPS));
  return (
    <PsxCanvas bg="#c8c0a8" grade={GRADE} tint={CREAM} fog={[9, 26]} camera={{ position: [-1.2, 1.6, 5.0], fov: 54, target: [0, 1.4, -0.6] }}>
      <School ring={0} />
      <Desk p={[0, 0, -0.4]} />
      <Desk p={[-1.6, 0, -1.2]} r={[0, 0.4, 1.6]} />
      <Desk p={[1.6, 0, -1.4]} />
      <Guy o={ABIM} pose={{ y: 0.78, z: -0.35, legL: [-1.45, 1.45], legR: [-1.45, 1.45], armL: [-0.2, 0.3, -0.3], armR: [-0.8, 0.2, -1.2], headPitch: Math.abs(Math.sin(f * 0.25)) * 0.3 - 0.1 }} />
      <group position={[1.2, 0.78, 0.2]} scale={1 + thump * 0.15}>
        <Box s={[0.9, 0.45, 0.3]} p={[0, 0.25, 0]} c="#1a1a1c" />
        {[-0.25, 0.25].map((x) => <Cyl key={x} top={0.15} bot={0.15} h={0.03} p={[x, 0.25, 0.16]} r={[Math.PI / 2, 0, 0]} c="#5a5a60" seg={8} />)}
        <Box s={[0.6, 0.04, 0.04]} p={[0, 0.52, 0]} c="#c8ccd0" />
      </group>
      <Rings t={t} at={[67.4, 68.6, 69.8]} p={[1.2, 1.1, 0.4]} c="#ff5a8a" size={2} />
    </PsxCanvas>
  );
};

const Pin: React.FC<{ f: number; y: number }> = ({ f, y }) => (
  <group position={[0, y, 0.9]} rotation={[0, f * 0.1, 0]}>
    <Ball rad={0.5} p={[0, 0.5, 0]} c="#e0332e" e={0.35} />
    <Ball rad={0.2} p={[0, 0.5, 0.38]} c="#f2f2ee" e={0.4} />
    <mesh position={[0, -0.15, 0]} rotation={[Math.PI, 0, 0]} material={psx("#e0332e", 0.35)}>
      <coneGeometry args={[0.38, 0.8, 6]} />
    </mesh>
  </group>
);

const Lokasi: React.FC<SceneProps> = ({ f, t }) => {
  const fall = ease(t, 72.4, 72.9);
  const bounce = punch(t, 72.9, 0.4);
  return (
    <PsxCanvas bg="#140402" light={0.55} grade={GRADE} tint={WARM} fog={[7, 20]} camera={{ position: [Math.sin(t * 0.5) * 1.2, 2.4 - fall * 0.6, 6.6 - fall * 0.8], fov: 54, target: [0, 1.9, 0.6] }}>
      <Disco f={f} t={t} />
      <Guy o={ABIM} pose={{ ...(t < 72.9 ? dance(f) : { armL: [-0.35, -0.25, -1.55], armR: [-0.3, -0.25, -1.62] }), z: 0.9, headPitch: fall ? -0.3 : 0 }} />
      <Guy o={DULLA} pose={{ ...dance(f, 1.5), x: -1.4, z: 0.2, yaw: 0.3, headYaw: fall * 0.5 }} />
      <Guy o={CREW} pose={{ ...dance(f, 3), x: 1.4, z: 0.2, yaw: -0.3, headYaw: -fall * 0.5 }} />
      <Pin f={f} y={2.6 + (1 - fall) * 6 + bounce * 0.3} />
      <Rings t={t} at={[72.9]} p={[0, 0.1, 0.9]} c="#e0332e" size={3} />
    </PsxCanvas>
  );
};

const JXL = [75.0, 76.9, 78.6, 80.0];

const Finale: React.FC<SceneProps> = ({ f, t }) => {
  const idx = JXL.filter((h) => h <= t).length;
  const flash = idx ? punch(t, JXL[idx - 1], 0.3) : 0;
  const spin = Math.sin((t - 74.2) * 0.7) * 0.55;
  const fade = interpolate(t, [80.2, 80.8], [0, 1], clamp);
  const crew: [number, number, Outfit][] = [[-1.4, 0.2, DULLA], [1.4, 0.2, CREW], [-0.8, -0.6, CREW2], [0.8, -0.6, CREW]];
  return (
    <AbsoluteFill>
      <PsxCanvas bg="#140402" light={0.55} grade={GRADE} tint={WARM} fog={[7, 20]} camera={{ position: [Math.sin(spin) * 6.4, 2.1, Math.cos(spin) * 6.4 + 0.6], fov: 52 - flash * 10, target: [0, 1.7, 0.6] }}>
        <Disco f={f} t={t} heat={1 + flash * 0.4} />
        <pointLight position={[0, 2.4, 2.4]} intensity={flash * 40} distance={9} color="#ffd8b0" />
        <Guy o={ABIM} pose={{ z: 0.9, armL: [0, 0.9 + flash * 0.6, -0.5], armR: [0, 0.9 + flash * 0.6, -0.5], headPitch: -0.3 * flash, lean: Math.sin(f * 0.4) * 0.08 }} />
        {crew.slice(0, idx + 1).map(([x, z, o], i) => (
          <Guy key={i} o={o} pose={{ ...dance(f, i * 1.3), x, z, yaw: -x * 0.25 }} />
        ))}
      </PsxCanvas>
      <AbsoluteFill style={{ background: "#fff2dc", opacity: flash * 0.3 + fade }} />
    </AbsoluteFill>
  );
};

const SCENES = [
  { scene: Drop, from: 0, to: 2.4 },
  { scene: Intro, from: 2.4, to: 10.4 },
  { scene: DiskoHell, from: 10.4, to: 13.1 },
  { scene: Bell, from: 13.1, to: 16.6 },
  { scene: Bubar, from: 16.6, to: 20.2 },
  { scene: Cabut, from: 20.2, to: 24.6 },
  { scene: Suara, from: 24.6, to: 26.8 },
  { scene: Menang, from: 26.8, to: 30.4 },
  { scene: PopOut, from: 30.4, to: 33.9 },
  { scene: Rollin, from: 33.9, to: 36.9 },
  { scene: Drip, from: 36.9, to: 38.7 },
  { scene: Mic, from: 38.7, to: 42.3 },
  { scene: Cards, from: 42.3, to: 46.0 },
  { scene: Peradaban, from: 46.0, to: 47.7 },
  { scene: Metal, from: 47.7, to: 51.9 },
  { scene: Slap, from: 51.9, to: 60.0 },
  { scene: Geram, from: 60.0, to: 63.7 },
  { scene: Invite, from: 63.7, to: 66.9 },
  { scene: NoSchool, from: 66.9, to: 70.5 },
  { scene: Lokasi, from: 70.5, to: 74.1 },
  { scene: Finale, from: 74.1, to: END },
];

const STARTS = [2.4, 4.1, 5.9, 7.8, 9.6, 10.5, 13.2, 15.0, 16.7, 18.4, 20.3, 24.7, 26.8, 30.5, 34.0, 37.0, 38.8, 40.6, 42.4, 44.4, 46.1, 47.8, 50.4, 52.3, 53.4, 56.2, 57.9, 60.1, 63.8, 67.0, 70.6, 74.2, 76.0, 77.8];

const wordTimes = (n: number, a: number, b: number) => {
  const ws = WORDS.filter((w) => w >= a - 0.05 && w < b - 0.1);
  if (!ws.length) return Array.from({ length: n }, (_, k) => k * 0.15);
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
  m(260, { s0: 1.8 }),
  m(1500, { dx: -160 }),
  m(260, { dx: 160 }),
  m(1500, { s0: 2, shake: true }),
  m(300, { s0: 2.4, shake: true }),
  m(1500, { dy: -160 }),
  m(240, { shake: true }),
  m(240, { dx: 120, shake: true }),
  m(1500, { s0: 2 }),
  m(1500, { s0: 2, rot: -0.2 }),
  m(260, { dx: -220, drift: 3 }),
  m(220, { dy: 120 }),
  m(220, { s0: 1.5 }),
  m(1500, { dy: 160 }),
  m(1500, { dx: -220, drift: 2 }),
  m(220, { dy: -160 }),
  m(1500, { s0: 1.6 }),
  m(240, { rot: 0.15, drift: 2 }),
  m(1500, { dx: 160 }),
  m(260, { rot: 0.3, s0: 1.8, shake: true }),
  m(1500, { dy: 180 }),
  m(240, { s0: 2.2, shake: true }),
  m(1500, { dx: 220, shake: true }),
  m(1520, { s0: 1.6 }),
  m(240, { dx: 200, shake: true }),
  m(1500),
  m(240, { color: "#9be37a" }),
  m(1500, { shake: true }),
  m(240, { dy: -140 }),
  m(1500, { dx: -160 }),
  m(240, { dy: -200 }),
  m(1500, { s0: 2.2 }),
  m(260, { s0: 2.2, shake: true }),
  m(820, { s0: 3, shake: true }),
];

const Shot: React.FC<{ scene: React.FC<SceneProps>; d: number; from: number }> = ({ scene: Scene, d, from }) => {
  const f = useCurrentFrame();
  const bump = loud(from + f) * 0.04;
  const ft = Math.floor(f / 2) * 2;
  return (
    <AbsoluteFill style={{ transform: `scale(${1 + bump})` }}>
      <Scene f={ft} d={d} t={(from + ft) / FPS} />
    </AbsoluteFill>
  );
};

export const DiskoNeraka: React.FC = () => {
  const lyrics = useLyrics("disko-lyrics.txt");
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
      <Audio src={staticFile("disko.m4a")} />
    </AbsoluteFill>
  );
};
