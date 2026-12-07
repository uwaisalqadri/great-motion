import { AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Ball, Box, Cyl, Floor, Guy, Outfit, Pose, PsxCanvas, psx, useRand } from "./Psx";
import { Lyric, Move, useLyrics } from "./SamaPanjang";
import { Flames } from "./TheHell";
import { ABIM, ABIM_J, Amp, Bar, clamp, COOL, CREAM, CREW, CREW2, dance, Disco, DULLA, ease, GRADE, hits, KID, punch, Rings, School, Studio, UP, walk, WARM } from "./DiskoNeraka";
import ENV from "./rockstarEnv.json";
import WORDS from "./rockstarWords.json";

export const ROCKSTAR_FRAMES = ENV.env.length;
const FPS = 30;
const END = ROCKSTAR_FRAMES / FPS;
const loud = (frame: number) => ENV.env[Math.min(ENV.env.length - 1, Math.max(0, frame))] ?? 0;

const KID_SWAG: Outfit = { ...ABIM, hair: "slick" };
const ABIM_B: Outfit = { ...ABIM, bling: "#e4e8ee" };
const ABIM_F: Outfit = { ...ABIM, top: "#c8ccd4", topTex: "noise", pants: "#1a1a1e", bling: "#e4e8ee" };
const PILOT: Outfit = { ...ABIM_J, cap: "#5a3a22", glasses: "shades" };
const NIGHT = "linear-gradient(rgba(80,110,200,0.45), rgba(20,20,60,0.5))";
const NEON = "linear-gradient(rgba(255,60,200,0.4), rgba(40,200,255,0.4))";
const SIT: Pose = { legL: [-1.5, 1.5], legR: [-1.5, 1.5] };
const LIE = [-Math.PI / 2, 0, 0] as [number, number, number];

type SceneProps = { f: number; d: number; t: number };

const Boxers: React.FC = () => (
  <>
    <Cyl top={0.312} bot={0.3} h={0.17} p={[0, 0.93, 0]} s={[1, 1, 0.64]} c="#8fb8e8" t="plaid" seg={8} />
    <Cyl top={0.316} bot={0.316} h={0.035} p={[0, 1.02, 0]} s={[1, 1, 0.65]} c="#f4f4f0" seg={8} />
  </>
);

const RedEyes: React.FC<{ k: number }> = ({ k }) => (
  <>
    {[-0.1, 0.1].map((x) => <Ball key={x} rad={0.03 + k * 0.012} p={[x, 1.825, 0.3]} c="#ff2a1a" e={k} />)}
    <pointLight position={[0, 1.85, 0.6]} intensity={k * 6} distance={2} color="#ff2a1a" />
  </>
);

const Phones: React.FC = () => (
  <>
    <Cyl top={0.1} bot={0.1} h={0.12} p={[-0.34, 1.85, 0]} r={[0, 0, Math.PI / 2]} c="#1a1a1c" seg={8} />
    <Cyl top={0.1} bot={0.1} h={0.12} p={[0.34, 1.85, 0]} r={[0, 0, Math.PI / 2]} c="#1a1a1c" seg={8} />
    <mesh position={[0, 2.0, 0]} material={psx("#1a1a1c")}>
      <torusGeometry args={[0.36, 0.035, 4, 12, Math.PI]} />
    </mesh>
  </>
);

const Bubbles: React.FC<{ t: number; at: number; from: [number, number, number]; to: [number, number, number]; n?: number; bounce?: boolean }> = ({ t, at, from, to, n = 5, bounce }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const k = (t - at - i * 0.12) / 0.45;
      if (k < 0) return null;
      const back = bounce && k > 1 ? Math.min(1, k - 1) : 0;
      const q = Math.min(1, k) - back * 1.4;
      const off = (i - n / 2) * 0.25;
      return (
        <group key={i} position={[from[0] + (to[0] - from[0]) * q + off * back, from[1] + (to[1] - from[1]) * q + off * 0.3 + back * 0.6, from[2] + (to[2] - from[2]) * q]} rotation={[0, 0, back * 3 + i]}>
          <Box s={[0.42, 0.26, 0.04]} c="#f4f4f0" e={0.3} />
          <Box s={[0.1, 0.12, 0.04]} p={[-0.12, -0.16, 0]} r={[0, 0, 0.6]} c="#f4f4f0" e={0.3} />
          <Box s={[0.26, 0.04, 0.05]} c="#1a1a1c" />
        </group>
      );
    })}
  </>
);

const Hotel: React.FC<{ t: number; day: number }> = ({ t, day }) => {
  const sky = day % 2 ? "#f2c66a" : "#1a2450";
  return (
    <>
      <Floor c="#6a2a2a" t="noise" />
      <Box s={[12, 5, 0.2]} p={[0, 2.5, -2.4]} c="#c8b48a" />
      <Box s={[1.6, 1.4, 0.05]} p={[1.6, 2.4, -2.28]} c={sky} e={day % 2 ? 0.8 : 0.3} />
      <Box s={[1.7, 0.08, 0.08]} p={[1.6, 2.4, -2.25]} c="#3a2a1a" />
      <Box s={[0.08, 1.5, 0.08]} p={[1.6, 2.4, -2.25]} c="#3a2a1a" />
      <Box s={[2.4, 0.5, 2.2]} p={[-0.6, 0.35, -1.0]} c="#f2efe6" />
      <Box s={[2.5, 1.2, 0.15]} p={[-0.6, 0.8, -2.15]} c="#5a3420" />
      <Box s={[0.7, 0.18, 0.45]} p={[-1.2, 0.68, -1.75]} c="#ffffff" />
      <Box s={[2.42, 0.08, 1.4]} p={[-0.6, 0.62, -0.6]} c="#9a2a30" />
      <Box s={[0.5, 0.6, 0.5]} p={[1.0, 0.3, -1.8]} c="#5a3420" />
      <Cyl top={0.12} bot={0.2} h={0.3} p={[1.0, 0.85, -1.8]} c="#f6e6c0" />
      <pointLight position={[1.0, 1.2, -1.4]} intensity={5} distance={5} color="#ffcf8a" />
      <pointLight position={[0, 3.5, 3]} intensity={10 + (day % 2) * 6} distance={12} color="#ffe2b8" />
    </>
  );
};

const Calendar: React.FC<SceneProps> = ({ f, t }) => {
  const day = Math.min(7, Math.floor(t / 0.38));
  const hit = punch(t, 0, 0.4) + punch(t, 0.6, 0.3);
  return (
    <PsxCanvas bg="#1a1410" light={0.9} grade={GRADE} tint={CREAM} fog={[8, 24]} camera={{ position: [0.4, 3.8, 2.0 - t * 0.2 - hit * 0.4], fov: 56 - hit * 6, target: [-0.8, 0.6, -1.0] }}>
      <Hotel t={t} day={day} />
      <group position={[-2.3, 2.5, -2.25]}>
        <Box s={[0.8, 0.95, 0.04]} c="#f4f1e8" />
        <Box s={[0.8, 0.22, 0.05]} p={[0, 0.37, 0]} c="#c8232c" />
        {Array.from({ length: 7 - day }, (_, i) => <Box key={i} s={[0.1, 0.1, 0.05]} p={[-0.27 + (i % 4) * 0.18, 0.05 - Math.floor(i / 4) * 0.2, 0.01]} c="#1a1a1c" />)}
        {Array.from({ length: day }, (_, i) => {
          const k = Math.min(1, (t - (i + 1) * 0.38) / 0.5);
          return k >= 1 ? null : <Box key={`p${i}`} s={[0.8, 0.7, 0.01]} p={[k * 0.6, -0.1 - k * 1.6, 0.05 + k * 0.6]} r={[k * 2, 0, k * 3]} c="#f4f1e8" />;
        })}
      </group>
      <group position={[-0.6, 0.7, 0.3]} rotation={LIE}>
        <Guy o={ABIM} pose={{ armL: [0, 1.6, -0.6], armR: [-2.6, 0.4, -0.4], headPitch: -0.2 }} />
      </group>
    </PsxCanvas>
  );
};

const Lobby: React.FC = () => (
  <>
    <Floor c="#d8d4cc" t="checker" />
    <Box s={[12, 5, 0.2]} p={[0, 2.5, -2.4]} c="#3a2a22" />
    {Array.from({ length: 12 }, (_, i) => <Box key={i} s={[0.12, 0.16, 0.04]} p={[-1.3 + (i % 6) * 0.5, 2.2 + Math.floor(i / 6) * 0.4, -2.28]} c="#e8bf45" e={0.2} />)}
    <Box s={[3.6, 1.1, 0.8]} p={[0, 0.55, -0.6]} c="#5a3420" />
    <Box s={[3.7, 0.08, 0.9]} p={[0, 1.12, -0.6]} c="#e8e4da" />
    <Box s={[3.6, 0.25, 0.05]} p={[0, 0.85, -0.18]} c="#e8bf45" e={0.3} />
    <pointLight position={[0, 3.2, 1.5]} intensity={12} distance={10} color="#ffe2b8" />
  </>
);

const CheckIn: React.FC<SceneProps> = ({ f, t }) => {
  const slap = punch(t, 2.8, 0.35);
  const key = ease(t, 3.3, 3.6);
  return (
    <PsxCanvas bg="#2a1e18" light={0.9} grade={GRADE} tint={CREAM} fog={[8, 24]} camera={{ position: [2.4, 1.9, 3.4 - slap * 0.6], fov: 50, target: [0, 1.4, -0.4] }}>
      <Lobby />
      <Cyl top={0.05} bot={0.14} h={0.12} p={[-0.3, 1.22, -0.3]} c="#e8bf45" />
      <Ball rad={0.025} p={[-0.3, 1.3 - slap * 0.04, -0.3]} c="#e8bf45" />
      <Rings t={t} at={[2.8, 3.36]} p={[-0.3, 1.35, -0.3]} c="#ffd76a" size={1.6} />
      <Guy o={CREW} pose={{ z: -1.4, armR: [-1.4 * key, 0.1, -0.1], headPitch: 0.1 }} />
      <Box s={[0.16, 0.24, 0.02]} p={[0.4, 1.3 + key * 0.1, -1.4 + key * 0.9]} c="#e8bf45" e={0.4} />
      <Guy o={ABIM_J} pose={{ x: -0.4, z: 0.25, yaw: Math.PI, armR: [-1.1 + slap * 0.6, -0.2, -0.5], armL: [-0.3, 0.1, -0.3], headPitch: 0.15 }} />
    </PsxCanvas>
  );
};

const Tub: React.FC<{ f: number; t: number }> = ({ f, t }) => {
  const r = useRand(14, 30);
  return (
    <>
      <Floor c="#2a3438" t="checker" />
      <Box s={[12, 5, 0.2]} p={[0, 2.5, -2.6]} c="#20282c" />
      {[-2.5, 2.5].map((x) => <Box key={x} s={[0.1, 2.0, 0.06]} p={[x, 2.0, -2.45]} c="#4af0ff" e={0.9} />)}
      <Box s={[3.2, 0.6, 2.4]} p={[0, 0.3, -0.4]} c="#e8e4da" />
      <Box s={[2.8, 0.04, 2.0]} p={[0, 0.58, -0.4]} c="#3ab8d8" e={0.6} />
      {Array.from({ length: 12 }, (_, i) => <Ball key={i} rad={0.05} p={[(r[i] - 0.5) * 2.6, 0.6 + ((t * 0.8 + r[i + 12]) % 1) * 0.3, -1.3 + r[i + 6] * 1.8]} c="#e8faff" e={0.5} />)}
      {Array.from({ length: 5 }, (_, i) => <Ball key={`s${i}`} rad={0.12 + ((t * 0.3 + r[i]) % 1) * 0.12} p={[(r[i + 20] - 0.5) * 2.8, 1.0 + ((t * 0.3 + r[i]) % 1) * 1.6, -1.4]} c="#e8eef2" e={0.2} detail={0} />)}
      <pointLight position={[0, 1.2, 0.8]} intensity={10} distance={6} color="#6ae8ff" />
      <pointLight position={[0, 3.5, 3]} intensity={8} distance={12} color="#fff2e0" />
    </>
  );
};

const Soak: React.FC<SceneProps> = ({ f, t }) => (
  <PsxCanvas bg="#0e1418" light={0.9} grade={GRADE} tint={COOL} fog={[8, 22]} camera={{ position: [0.4, 2.4, 3.6 - (t - 4.7) * 0.5], fov: 54, target: [0, 1.0, -0.6] }}>
    <Tub f={f} t={t} />
    <Guy o={ABIM} pose={{ y: -0.75, z: -0.9, ...SIT, armL: [0, 1.35, -0.2], armR: [0, 1.35, -0.2], headPitch: -0.15, headYaw: Math.sin(t * 2) * 0.2 }} />
  </PsxCanvas>
);

const Tombok: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(8, 30);
  const adds = [6.13, 6.81, 7.3].filter((a) => a <= t).length;
  const add = hits(t, [6.13, 6.81, 7.3], 0.35);
  const rain = Math.max(0, t - 6.81);
  return (
    <PsxCanvas bg="#0e1418" light={0.9} grade={GRADE} tint={COOL} fog={[8, 22]} camera={{ position: [2.4, 2.2, 3.4 - add * 0.3], fov: 54, target: [0.4, 1.0, -0.4] }}>
      <Tub f={f} t={t} />
      {Array.from({ length: 2 + adds * 2 }, (_, i) => <Box key={i} s={[0.34, 0.12, 0.18]} p={[1.3 - (i % 2) * 0.4, 0.66 + Math.floor(i / 2) * 0.13, 0.75]} c="#4a8a4a" e={0.15} />)}
      {rain
        ? Array.from({ length: 16 }, (_, i) => <Box key={`r${i}`} s={[0.22, 0.01, 0.1]} p={[(r[i] - 0.5) * 3, 3.6 - ((rain * 1.6 + r[i + 16] * 3) % 3), -0.4 + (r[i + 8] - 0.5) * 2]} r={[f * 0.2 + i, i, 0]} c="#6aa86a" e={0.2} />)
        : null}
      <Guy o={ABIM} pose={{ y: -0.75, z: -0.9, ...SIT, armL: [0, 1.35, -0.2], armR: [-1.6 - add * 0.6, 0.3, -0.3], headPitch: -0.1 }} />
      <Guy o={DULLA} pose={{ x: 2.2, z: 0.7, yaw: -1.4, armR: [-1.2 - add * 0.3, 0.1, -0.3], armL: [-1.2, -0.1, -0.3], lean: 0.25 }} />
    </PsxCanvas>
  );
};

const NewKid: React.FC<SceneProps> = ({ f, t }) => {
  const z = interpolate(t, [7.75, 8.9], [-1.2, 0.9], clamp);
  const arm = ease(t, 8.5, 8.85);
  return (
    <PsxCanvas bg="#140402" light={0.6} grade={GRADE} tint={WARM} fog={[7, 20]} camera={{ position: [0.4, 1.7, 5.6], fov: 54, target: [0, 1.5, 0] }}>
      <Disco f={f} t={t} />
      <Guy o={KID} pose={{ ...walk(f * 0.3, 0.4), x: -0.3, z, headYaw: Math.sin(t * 5) * 0.6, armL: [-0.2, 0.05, -1.2], armR: [-0.2, 0.05, -1.2] }} />
      <Guy o={ABIM} pose={{ x: 0.9, z: 0.9, yaw: -0.6 + arm * 0.2, armL: [-0.4 - arm * 0.6, 0.6 + arm * 0.8, -0.4], armR: [-0.3, 0.1, -0.3] }} />
      <Guy o={CREW} pose={{ ...dance(f, 1), x: -1.6, z: -0.6, yaw: 0.4 }} />
      <Guy o={CREW2} pose={{ ...dance(f, 3), x: 1.7, z: -0.8, yaw: -0.4 }} />
    </PsxCanvas>
  );
};

const Pilot: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(51, 30);
  const roll = Math.sin((t - 8.97) * 3) * 0.35;
  return (
    <PsxCanvas bg="#7ab8e8" light={1.1} grade={GRADE} fog={[10, 40]} camera={{ position: [3.2, 2.6, 4.6], fov: 52, target: [0, 1.1, 0] }}>
      {Array.from({ length: 10 }, (_, i) => (
        <Ball key={i} rad={0.8 + r[i] * 0.8} s={[1.8, 0.6, 1]} p={[((r[i + 10] * 30 - f * 0.25) % 30) + 15 - 30, -1.5 + r[i + 20] * 4, -6 + r[i] * 4]} c="#f4f6f8" detail={1} />
      ))}
      <directionalLight position={[3, 6, 4]} intensity={2} />
      <group position={[0, 1 + Math.sin(f * 0.15) * 0.1, 0]} rotation={[0, 0, roll]}>
        <Box s={[3.4, 0.6, 0.7]} p={[0, 0, 0]} c="#c8232c" />
        <Box s={[0.6, 0.06, 4.6]} p={[0.3, 0.1, 0]} c="#f2f2ee" />
        <Box s={[0.4, 0.06, 1.4]} p={[-1.6, 0.2, 0]} c="#f2f2ee" />
        <Box s={[0.4, 0.6, 0.06]} p={[-1.6, 0.5, 0]} c="#c8232c" />
        <Box s={[0.06, 1.1, 0.12]} p={[1.75, 0, 0]} r={[f * 1.3, 0, 0]} c="#1a1a1c" />
        <Ball rad={0.12} p={[1.74, 0, 0]} c="#e8bf45" e={0.3} />
        <Guy o={PILOT} scale={0.6} pose={{ x: 0.6, y: -0.6, yaw: Math.PI / 2, ...SIT, armL: [-1.2, 0, -0.4], armR: [-1.2, 0, -0.4] }} />
        <Guy o={KID} scale={0.6} pose={{ x: -0.4, y: -0.6, yaw: Math.PI / 2, ...SIT, armL: UP, armR: UP, headYaw: Math.sin(t * 6) * 0.4 }} />
      </group>
    </PsxCanvas>
  );
};

const Sag: React.FC<SceneProps> = ({ f, t }) => {
  const yank = punch(t, 10.57, 0.4);
  const down = t >= 10.57;
  return (
    <PsxCanvas bg="#5c5f62" grade={GRADE} fog={[10, 30]} camera={{ position: [0.3, 1.3, 4.4 - yank * 0.5], fov: 54, target: [0, 1.2, 0] }}>
      <Studio />
      <Guy o={KID} pose={{ x: -0.35, z: 0.4, y: -yank * 0.1, headPitch: down ? 0.35 : 0, armL: down ? [-0.6, 0.5, -0.6] : [0, 0.1, 0], armR: down ? [-0.6, 0.5, -0.6] : [0, 0.1, 0], legL: down ? [0, 0.1] : [0, 0], legR: down ? [0, 0.1] : [0, 0] }}>
        {down ? <Boxers /> : null}
      </Guy>
      <Guy o={ABIM} pose={{ x: 0.75, z: 0.2, yaw: -0.8, lean: 0.2 + yank * 0.2, armL: [-0.9 + yank * 0.6, 0.1, -0.2], armR: [-0.8 + yank * 0.6, -0.1, -0.2] }} />
      <Rings t={t} at={[10.57]} p={[-0.35, 0.9, 0.6]} c="#8fb8e8" size={1.5} />
    </PsxCanvas>
  );
};

const waddle = (f: number): Pose => ({ legL: [Math.sin(f * 0.4) * 0.3, 0.3], legR: [-Math.sin(f * 0.4) * 0.3, 0.3], armL: [-0.2, 0.45, -0.6], armR: [-0.2, 0.45, -0.6], lean: 0.1 });

const SagWalk: React.FC<SceneProps> = ({ f, t }) => {
  const stomp = hits(t, [10.76, 11.14], 0.3);
  const z = interpolate(t, [10.76, 11.6], [-1.0, 1.0], clamp);
  return (
    <PsxCanvas bg="#140402" light={0.6} grade={GRADE} tint={WARM} fog={[7, 20]} camera={{ position: [0, 0.7 + stomp * 0.1, 4.4], fov: 58 - stomp * 6, target: [0, 1.3, 0] }}>
      <Disco f={f} t={t} />
      <Guy o={KID} pose={{ ...waddle(f), z }}>
        <Boxers />
      </Guy>
      <Guy o={ABIM} pose={{ ...walk(f * 0.3, 0.4), x: 1.2, z: z - 0.8, yaw: 0 }} />
      <Guy o={CREW2} pose={{ ...walk(f * 0.3 + 1, 0.4), x: -1.2, z: z - 0.9 }} />
    </PsxCanvas>
  );
};

const Teach: React.FC<SceneProps> = ({ f, t }) => {
  const lines = Math.floor((t - 11.6) * 5);
  return (
    <PsxCanvas bg="#c8c0a8" grade={GRADE} tint={CREAM} fog={[9, 26]} camera={{ position: [-1.2, 1.9, 4.6], fov: 54, target: [0, 1.8, -1.2] }}>
      <School />
      {Array.from({ length: Math.min(8, lines) }, (_, i) => <Box key={i} s={[0.3 + (i % 3) * 0.2, 0.05, 0.02]} p={[-0.6 + (i % 3) * 0.7, 2.75 - Math.floor(i / 3) * 0.3, -2.18]} r={[0, 0, (i % 2 ? 0.2 : -0.15)]} c="#ffd76a" e={0.5} />)}
      <Guy o={ABIM_J} pose={{ x: -0.6, z: -1.5, yaw: 0.5, armR: [-2.2, -0.4, -0.2], armL: [-0.3, 0.1, -0.3], headYaw: 0.5 }} />
      <Box s={[1.0, 0.07, 0.6]} p={[1.5, 0.75, 0.0]} c="#8a5a32" />
      <Guy o={KID} pose={{ x: 1.5, z: 0.3, y: -0.3, yaw: Math.PI + 0.4, ...SIT, armL: [-1.2, 0.1, -0.8], armR: [-1.2, 0.1, -0.8], headPitch: -0.2 }} />
    </PsxCanvas>
  );
};

const Swag: React.FC<SceneProps> = ({ f, t }) => {
  const flash = punch(t, 12.77, 0.4);
  const pose = ease(t, 12.77, 12.95);
  return (
    <AbsoluteFill>
      <PsxCanvas bg="#5c5f62" grade={GRADE} fog={[10, 30]} camera={{ position: [0, 1.7, 3.4 - flash * 0.8], fov: 50, target: [0, 1.5, 0] }}>
        <Studio />
        <pointLight position={[0, 2, 2]} intensity={flash * 40} distance={6} color="#ffffff" />
        <Rings t={t} at={[12.77]} p={[0, 1.5, 0.2]} c="#ffffff" size={4} />
        <Guy o={ABIM_B} pose={{ z: 0.3, yaw: -0.4 * pose, lean: -0.1 * pose, headYaw: 0.4 * pose, headPitch: -0.15 * pose, armR: [-2.4 * pose, 0.3, -0.4], armL: [-0.2, 0.5 * pose, -1.8 * pose] }} />
      </PsxCanvas>
      <AbsoluteFill style={{ background: "#ffffff", opacity: flash * 0.6 }} />
    </AbsoluteFill>
  );
};

const FLASHES = [13.36, 13.64, 14.0];

const Shoot: React.FC<SceneProps> = ({ f, t }) => {
  const flash = hits(t, FLASHES, 0.2);
  const n = FLASHES.filter((x) => x <= t).length;
  return (
    <AbsoluteFill>
      <PsxCanvas bg="#5c5f62" grade={GRADE} fog={[10, 30]} camera={{ position: [-2.2, 1.6, 4.8], fov: 52, target: [0.2, 1.4, 0] }}>
        <Studio />
        <Box s={[3.6, 3.6, 0.05]} p={[0, 1.8, -0.6]} c="#f2f2ee" />
        <pointLight position={[-1.5, 1.8, 2.5]} intensity={flash * 40} distance={8} color="#ffffff" />
        <Guy o={ABIM} pose={{ x: 0.2, z: 0.2, yaw: n % 2 ? -0.4 : 0.3, armL: n % 2 ? [-0.3, 0.6, -1.6] : [-2.5, 0.2, -0.3], armR: n % 2 ? UP : [-0.3, 0.5, -1.6], headYaw: n % 2 ? 0.3 : -0.2 }} />
        <Guy o={CREW} pose={{ x: -1.6, z: 2.0, yaw: Math.PI * 0.85, armL: [-1.4, -0.2, -0.6], armR: [-1.4, 0.2, -0.6], lean: 0.15 }} />
        <Box s={[0.3, 0.22, 0.2]} p={[-1.45, 1.65, 1.55]} c="#1a1a1c" />
      </PsxCanvas>
      <AbsoluteFill style={{ background: "#ffffff", opacity: flash * 0.5 }} />
    </AbsoluteFill>
  );
};

const Twin: React.FC<SceneProps> = ({ f, t }) => {
  const k = ease(t, 14.3, 14.5);
  const p = (s: number): Pose => ({ x: s * 0.7, z: 0.3, yaw: -s * 0.3, lean: -0.08, armL: s < 0 ? [-0.3, 0.6, -1.6] : UP, armR: s < 0 ? UP : [-0.3, 0.6, -1.6], headYaw: -s * 0.2, headPitch: -0.1, y: Math.abs(Math.sin(f * 0.3)) * 0.05 });
  return (
    <PsxCanvas bg="#5c5f62" grade={GRADE} fog={[10, 30]} camera={{ position: [0, 1.6, 4.8 - k * 0.6], fov: 52, target: [0, 1.4, 0] }}>
      <Studio />
      <Rings t={t} at={[14.3]} p={[0, 1.5, 0]} c="#ffd76a" size={5} />
      <Guy o={ABIM} pose={p(-1)} />
      <Guy o={KID_SWAG} pose={p(1)} />
    </PsxCanvas>
  );
};

const SagRow: React.FC<SceneProps> = ({ f, t }) => {
  const z = interpolate(t, [15.0, 15.9], [-1.4, 0.4], clamp);
  return (
    <PsxCanvas bg="#140402" light={0.6} grade={GRADE} tint={WARM} fog={[7, 20]} camera={{ position: [0, 1.4, 5.6], fov: 56, target: [0, 1.1, 0] }}>
      <Disco f={f} t={t} />
      {[-2, -1, 0, 1, 2].map((x) => (
        <Guy key={x} o={x === 0 ? KID_SWAG : KID} pose={{ ...waddle(f), x: x * 0.85, z: z - Math.abs(x) * 0.3 }}>
          <Boxers />
        </Guy>
      ))}
    </PsxCanvas>
  );
};

const SagLow: React.FC<SceneProps> = ({ f, t }) => {
  const stomp = hits(t, [15.86, 16.23], 0.3);
  return (
    <PsxCanvas bg="#140402" light={0.6} grade={GRADE} tint={WARM} fog={[7, 20]} camera={{ position: [1.2 - (t - 15.86) * 1.5, 0.4 + stomp * 0.1, 2.6], fov: 60, target: [0, 0.9, 0] }}>
      <Disco f={f} t={t} />
      <Rings t={t} at={[15.86, 16.23]} p={[0, 0.05, 0.3]} c="#8fb8e8" size={2} />
      <Guy o={KID_SWAG} pose={{ ...waddle(f), z: 0.3, y: -stomp * 0.08 }}>
        <Boxers />
      </Guy>
      <Guy o={KID} pose={{ ...waddle(f + 6), x: -1.2, z: -0.6 }}>
        <Boxers />
      </Guy>
      <Guy o={KID} pose={{ ...waddle(f + 3), x: 1.2, z: -0.6 }}>
        <Boxers />
      </Guy>
    </PsxCanvas>
  );
};

const Runway: React.FC<{ f: number; t: number }> = ({ f, t }) => {
  const r = useRand(66, 30);
  return (
    <>
      <Floor c="#141416" />
      <Box s={[1.8, 0.3, 14]} p={[0, 0.15, -3]} c="#e8e4da" />
      {[-0.92, 0.92].map((x) => <Box key={x} s={[0.04, 0.05, 14]} p={[x, 0.31, -3]} c="#ffd76a" e={0.9} />)}
      {Array.from({ length: 14 }, (_, i) => {
        const on = Math.sin(f * 0.9 + r[i] * 20) > 0.85;
        return <Ball key={i} rad={on ? 0.12 : 0.05} p={[(i % 2 ? 1 : -1) * (1.6 + r[i] * 0.6), 1.5 + r[i + 14] * 0.6, 1.5 - Math.floor(i / 2) * 1.2]} c="#ffffff" e={on ? 1 : 0.2} />;
      })}
      <pointLight position={[0, 4, 2]} intensity={14} distance={12} color="#ffffff" />
    </>
  );
};

const Catwalk: React.FC<SceneProps> = ({ f, t }) => {
  const z = interpolate(t, [16.7, 17.63], [-2.4, 0.6], clamp);
  return (
    <PsxCanvas bg="#0c0c0e" light={0.9} grade={GRADE} fog={[8, 24]} camera={{ position: [0, 1.8, 4.6], fov: 52, target: [0, 1.6, 0] }}>
      <Runway f={f} t={t} />
      <Guy o={KID_SWAG} pose={{ ...walk(f * 0.3, 0.45), y: 0.3, z, armL: [-0.2, 0.5, -1.5] }} />
      {[[-2.0, CREW], [2.0, DULLA], [-2.2, CREW2]].map(([x, o], i) => <Guy key={i} o={o as Outfit} pose={{ x: x as number, z: -0.5 - i * 1.2, yaw: (x as number) > 0 ? -1.2 : 1.2, headYaw: (x as number) > 0 ? -0.4 : 0.4 }} />)}
    </PsxCanvas>
  );
};

const Pamer: React.FC<SceneProps> = ({ f, t }) => {
  const show = ease(t, 17.63, 17.85);
  const crowd: [number, number, Outfit][] = [[-1.0, 1.7, CREW], [1.0, 1.8, DULLA], [-1.9, 1.2, CREW2], [1.9, 1.3, CREW]];
  return (
    <PsxCanvas bg="#0c0c0e" light={0.9} grade={GRADE} fog={[8, 24]} camera={{ position: [0, 2.4, 4.8], fov: 50, target: [0, 1.6, 0] }}>
      <Runway f={f} t={t} />
      <Guy o={{ ...KID_SWAG, bling: "#e4e8ee" }} pose={{ y: 0.3, z: 0.2, armL: [-1.6 * show, -0.3, -1.4 * show], armR: [-0.3, 0.7, -1.4], headPitch: -0.2, yaw: Math.sin(t * 3) * 0.2 }} />
      {crowd.map(([x, z, o], i) => (
        <group key={i}>
          <Guy o={o} pose={{ x, z, yaw: Math.PI - x * 0.2, armR: [-2.4, 0.2, -0.2] }} />
          <Box s={[0.14, 0.24, 0.02]} p={[x + (Math.cos(Math.PI - x * 0.2) * 0.4), 2.65, z - 0.15]} c="#1a1a1c" />
          <Box s={[0.11, 0.2, 0.01]} p={[x + (Math.cos(Math.PI - x * 0.2) * 0.4), 2.65, z - 0.165]} c="#bfe8ff" e={0.9} />
        </group>
      ))}
    </PsxCanvas>
  );
};

const Gallery: React.FC = () => (
  <>
    <Floor c="#d8d4cc" t="noise" />
    <Box s={[14, 6, 0.2]} p={[0, 3, -2.6]} c="#f4f2ec" />
    <Box s={[0.2, 6, 10]} p={[-4, 3, 0]} c="#ecebe4" />
    {[[-2.4, "#c8232c"], [2.4, "#2a5ac8"]].map(([x, c]) => (
      <group key={x as number} position={[x as number, 2.2, -2.45]}>
        <Box s={[1.2, 1.5, 0.06]} c="#1a1a1c" />
        <Box s={[1.0, 1.3, 0.04]} p={[0, 0, 0.03]} c={c as string} />
        <Ball rad={0.3} p={[0, 0, 0.06]} s={[1, 1, 0.2]} c="#f2f2ee" />
      </group>
    ))}
    <pointLight position={[0, 4.5, 1]} intensity={14} distance={12} color="#ffffff" />
  </>
);

const Hang: React.FC<SceneProps> = ({ f, t }) => {
  const up = ease(t, 18.5, 19.2);
  const z = interpolate(t, [18.2, 18.9], [1.2, -1.6], clamp);
  return (
    <PsxCanvas bg="#e8e6e0" light={0.9} grade={GRADE} fog={[10, 30]} camera={{ position: [1.4, 1.8, 5.2], fov: 54, target: [0, 1.8, -1.2] }}>
      <Gallery />
      <Guy o={ABIM_J} pose={{ ...(t < 18.9 ? walk(f * 0.3, 0.4) : {}), z, yaw: Math.PI, armL: [-2.0 - up * 0.6, 0.3, -0.2], armR: [-2.0 - up * 0.6, 0.3, -0.2] }} />
      <group position={[0, 1.9 + up * 0.6, z - 0.55]}>
        <Box s={[1.4, 1.1, 0.06]} c="#e8bf45" e={0.2} />
        <Box s={[1.2, 0.9, 0.04]} p={[0, 0, -0.03]} c="#7a2aff" />
      </group>
    </PsxCanvas>
  );
};

const Pedestal: React.FC<SceneProps> = ({ f, t }) => {
  const k = ease(t, 19.34, 19.6);
  return (
    <PsxCanvas bg="#e8e6e0" light={0.9} grade={GRADE} fog={[10, 30]} camera={{ position: [-1.2, 1.9, 5.4 - k * 0.6], fov: 54, target: [0, 1.9, -0.6] }}>
      <Gallery />
      <Box s={[1.1, 0.9, 1.1]} p={[0, 0.45, -1.0]} c="#f8f8f4" />
      <pointLight position={[0, 4, -0.2]} intensity={k * 14} distance={5} color="#fff6e0" />
      <Guy o={KID_SWAG} pose={{ y: 0.9, z: -1.0, yaw: 0.2, armL: [-0.3, 0.6, -1.6], armR: UP, headPitch: -0.15, lean: -0.05 }}>
        <Boxers />
      </Guy>
      <Guy o={CREW} pose={{ x: -1.6, z: 0.6, yaw: Math.PI - 0.5, armL: [0.3, 0.1, -0.6], armR: [0.3, 0.1, -0.6], headPitch: -0.3 }} />
      <Guy o={CREW2} pose={{ x: 1.5, z: 0.9, yaw: Math.PI + 0.5, headPitch: -0.3, armR: [-0.9, 0.1, -1.6] }} />
      <Guy o={ABIM} pose={{ x: -1.4, z: -1.2, yaw: 0.8, armR: [-1.5, -0.4, -0.1] }} />
    </PsxCanvas>
  );
};

const Hater: React.FC<SceneProps> = ({ f, t }) => {
  const yap = Math.abs(Math.sin(f * 0.7));
  return (
    <PsxCanvas bg="#1a0e08" light={0.85} grade={GRADE} fog={[8, 22]} camera={{ position: [-1.8, 1.8, 3.8], fov: 54, target: [0.4, 1.7, -0.2] }}>
      <Bar t={t} />
      <Guy o={DULLA} pose={{ x: 0.9, z: -0.1, yaw: -1.2, lean: 0.15 + yap * 0.1, headPitch: -yap * 0.3, armR: [-1.6, -0.2 + yap * 0.3, -0.2], armL: [-0.6, 0.6, -1.2] }} />
      <Guy o={ABIM_J} pose={{ x: -0.5, z: 0, yaw: 1.2, armL: [-0.3, 0.1, -0.3], armR: [-0.3, 0.1, -0.3] }} />
      <Bubbles t={t} at={20.15} from={[0.7, 2.2, 0]} to={[-0.3, 2.6, 0.2]} n={4} />
    </PsxCanvas>
  );
};

const Glare: React.FC<SceneProps> = ({ f, t }) => {
  const k = ease(t, 20.82, 21.12);
  const shake = Math.sin(f * 3) * 0.01 * k;
  return (
    <PsxCanvas bg="#120404" light={0.8} grade={GRADE} tint={WARM} fog={[6, 18]} camera={{ position: [shake, 1.84, 2.8 - k * 0.9], fov: 46 - k * 8, target: [0, 1.8, 0] }}>
      <Bar t={t} />
      <pointLight position={[0, 2.5, 1.5]} intensity={6 + k * 10} distance={5} color="#ff3a2a" />
      <Guy o={ABIM_J} pose={{ headPitch: 0.12 }}>
        <RedEyes k={k} />
      </Guy>
    </PsxCanvas>
  );
};

const Yell: React.FC<SceneProps> = ({ f, t }) => {
  const yap = (i: number) => Math.abs(Math.sin(f * 0.7 + i));
  const crew: [number, number, Outfit][] = [[-1.4, 0.2, CREW], [1.4, 0.2, DULLA], [0, -1.3, CREW2]];
  return (
    <PsxCanvas bg="#1a0e08" light={0.85} grade={GRADE} fog={[8, 22]} camera={{ position: [0, 2.6, 4.4], fov: 54, target: [0, 1.5, -0.2] }}>
      <Bar t={t} />
      <Guy o={KID_SWAG} pose={{ z: 0.1, headPitch: 0.3, armL: [-0.3, 0.3, -0.4], armR: [-0.3, 0.3, -0.4], lean: 0.1 }} />
      {crew.map(([x, z, o], i) => (
        <group key={i}>
          <Guy o={o} pose={{ x, z, yaw: Math.atan2(-x, 0.1 - z), lean: 0.2 + yap(i) * 0.15, headPitch: -yap(i) * 0.3, armR: [-1.5, 0, -0.2] }} />
          <Bubbles t={t} at={21.6 + i * 0.15} from={[x, 2.2, z]} to={[x * 0.3, 2.0, z * 0.3 + 0.1]} n={3} />
        </group>
      ))}
    </PsxCanvas>
  );
};

const Block: React.FC<SceneProps> = ({ f, t }) => {
  const on = ease(t, 22.34, 22.55);
  return (
    <PsxCanvas bg="#1a0e08" light={0.85} grade={GRADE} fog={[8, 22]} camera={{ position: [0.4, 1.9, 3.8], fov: 52, target: [0, 1.7, 0] }}>
      <Bar t={t} />
      <Guy o={KID_SWAG} pose={{ z: 0.1, ...dance(f), armL: [-1.6 * on, 0, -0.1], headPitch: -0.1 }}>
        {on > 0.5 ? <Phones /> : null}
      </Guy>
      <Guy o={ABIM} pose={{ x: 1.0, z: -0.3, yaw: -0.5, armL: [-1.6 + on * 0.6, 0.6, -0.4], headYaw: -0.3 }} />
      <Bubbles t={t} at={22.4} from={[-2.2, 2.0, 0.6]} to={[-0.6, 1.9, 0.5]} n={5} bounce />
      <Rings t={t} at={[22.55, 22.95]} p={[-0.55, 1.6, 0.5]} c="#ff5a8a" size={1.4} />
    </PsxCanvas>
  );
};

const STRUNG = (f: number, cut: number): Pose => ({
  y: 0.25 - cut * 0.25,
  armL: [0, 1.25 + Math.sin(f * 0.5) * 0.25 * (1 - cut), -0.2],
  armR: [0, 1.25 + Math.cos(f * 0.5) * 0.25 * (1 - cut), -0.2],
  legL: [Math.max(0, Math.sin(f * 0.5)) * -0.6 * (1 - cut), 0.4 * (1 - cut)],
  legR: [Math.max(0, -Math.sin(f * 0.5)) * -0.6 * (1 - cut), 0.4 * (1 - cut)],
  headPitch: 0.3 * (1 - cut),
});

const Strings: React.FC<{ f: number; cut: number; t: number }> = ({ f, cut, t }) => {
  const sway = Math.sin(f * 0.5) * 0.15;
  const fall = cut ? Math.min(3, (t - 24.95) * 6) : 0;
  return (
    <>
      <group position={[sway, 4.6 + fall * 0.4, 0.2]}>
        <Box s={[2.8, 0.1, 0.1]} c="#8a5a32" />
        <Box s={[0.1, 0.1, 1.2]} c="#8a5a32" />
      </group>
      {[[-1.24, 1.15], [1.24, 1.15], [0, 2.4]].map(([x, y], i) => {
        const len = 4.6 - y - 0.25;
        const top = len * (cut ? 0.5 : 1);
        return (
          <group key={i}>
            <Box s={[0.012, top, 0.012]} p={[x + sway * 0.5, 4.6 - top / 2 + fall * 0.4, 0.2]} c="#f4f4f0" e={0.6} />
            {cut ? <Box s={[0.012, top, 0.012]} p={[x, y + 0.25 + top / 2 - fall * 0.5, 0.2]} r={[0, 0, fall * 0.3]} c="#f4f4f0" e={0.6} /> : null}
          </group>
        );
      })}
    </>
  );
};

const Puppet: React.FC<SceneProps> = ({ f, t }) => (
  <PsxCanvas bg="#0c0a10" light={0.9} grade={GRADE} tint={COOL} fog={[8, 22]} camera={{ position: [0, 2.2, 5.6], fov: 56, target: [0, 2.0, 0] }}>
    <Floor c="#2a1e16" />
    <Box s={[8, 0.6, 0.4]} p={[0, 5.6, -0.6]} c="#7a1a20" />
    {[-3.2, 3.2].map((x) => <Box key={x} s={[1.2, 6, 0.3]} p={[x, 3, -0.8]} c="#7a1a20" />)}
    <pointLight position={[0, 4.5, 2.5]} intensity={18} distance={10} color="#fff2d8" />
    <Strings f={f} cut={0} t={t} />
    <Guy o={KID_SWAG} pose={{ ...STRUNG(f, 0), z: 0.2 }} />
  </PsxCanvas>
);

const Snap: React.FC<SceneProps> = ({ f, t }) => {
  const cut = t >= 24.95 ? 1 : 0;
  const flash = punch(t, 24.95, 0.4);
  const jump = punch(t, 25.4, 0.6);
  const free = t > 25.8;
  return (
    <AbsoluteFill>
      <PsxCanvas bg="#0c0a10" light={0.9} grade={GRADE} tint={COOL} fog={[8, 22]} camera={{ position: [0, 2.0 - flash * 0.2, 5.2 - flash], fov: 56, target: [0, 1.8, 0] }}>
        <Floor c="#2a1e16" />
        <Box s={[8, 0.6, 0.4]} p={[0, 5.6, -0.6]} c="#7a1a20" />
        {[-3.2, 3.2].map((x) => <Box key={x} s={[1.2, 6, 0.3]} p={[x, 3, -0.8]} c="#7a1a20" />)}
        <pointLight position={[0, 4.5, 2.5]} intensity={18 + flash * 30} distance={10} color="#fff2d8" />
        <Strings f={t < 24.95 ? f : 0} cut={cut} t={t} />
        <Rings t={t} at={[24.95, 25.4]} p={[0, 1.4, 0.2]} c="#ffd76a" size={4} />
        <Guy o={KID_SWAG} pose={free ? { ...dance(f), z: 0.2 } : { ...STRUNG(t < 24.95 ? f : 0, cut), z: 0.2, y: jump * 0.8, armL: cut ? UP : STRUNG(f, 0).armL, armR: cut ? UP : STRUNG(f, 0).armR }} />
        {free ? <Guy o={ABIM} pose={{ ...dance(f, 2), x: 1.3, z: -0.2, yaw: -0.4 }} /> : null}
      </PsxCanvas>
      <AbsoluteFill style={{ background: "#fff2dc", opacity: flash * 0.5 }} />
    </AbsoluteFill>
  );
};

const Stage: React.FC = () => (
  <>
    <Floor c="#1e1010" />
    <Amp p={[-2.2, 0, -1.2]} />
    <Amp p={[2.2, 0, -1.2]} />
    <Amp p={[-2.2, 1.6, -1.2]} />
    <Amp p={[2.2, 1.6, -1.2]} />
    <pointLight position={[0, 2, 4]} intensity={22} distance={9} color="#ffd8b0" />
  </>
);

const Guitar: React.FC<{ broke?: number }> = ({ broke = 0 }) => (
  <group>
    <Box s={[0.5, 0.36, 0.1]} p={[-broke * 0.4, -broke * 0.3, 0]} r={[0, 0, broke * 2]} c="#c8232c" />
    <Box s={[0.9, 0.07, 0.05]} p={[0.65 + broke * 0.5, broke * 0.6, 0]} r={[0, 0, broke * -3]} c="#3a2418" />
    <Box s={[0.16, 0.1, 0.05]} p={[1.15 + broke * 0.8, broke * 0.9, 0]} c="#1a1a1c" />
  </group>
);

const GuitarScene: React.FC<SceneProps> = ({ f, t }) => {
  const up = ease(t, 27.1, 27.6);
  const strum = Math.sin(f * 1.2) * 0.3 * (1 - up);
  return (
    <PsxCanvas bg="#140404" light={0.9} grade={GRADE} tint={WARM} fog={[7, 20]} camera={{ position: [0.8, 1.5, 4.6 - up * 0.6], fov: 54, target: [0, 1.7, 0] }}>
      <Stage />
      <pointLight position={[0, 3, 1.5]} intensity={20} distance={10} color="#ff2a1a" />
      <Guy o={ABIM} pose={{ lean: Math.abs(Math.sin(f * 0.4)) * 0.15 * (1 - up), headPitch: -up * 0.3, armL: [-1.0 - up * 1.7, 0.3, -0.8 + up * 0.6], armR: [-0.6 - up * 2.1 + strum, -0.3, -1.2 + up * 0.9] }}>
        <group position={[0, 1.05 + up * 1.6, 0.35 - up * 0.2]} rotation={[0, 0, 0.45 + up * 1.0]}>
          <Guitar />
        </group>
      </Guy>
    </PsxCanvas>
  );
};

const Smash: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(27, 40);
  const hit = punch(t, 28.26, 0.5);
  const after = Math.max(0, t - 28.26);
  const swing = ease(t, 27.9, 28.26);
  const tip = ease(t, 28.3, 28.7);
  const shake = Math.sin(f * 2.5) * 0.08 * hit;
  return (
    <AbsoluteFill>
      <PsxCanvas bg="#140404" light={0.9} grade={GRADE} tint={WARM} fog={[7, 20]} camera={{ position: [-1.4 + shake, 1.0 + shake, 4.0 - hit * 0.6], fov: 58, target: [0, 1.1, 0] }}>
        <Floor c="#1e1010" />
        {[[-2.2, 1], [2.2, -1]].map(([x, s]) => (
          <group key={x} position={[x, 0, -1.2]} rotation={[0, 0, s * tip * 1.2]}>
            <Amp p={[0, 0, 0]} />
            <Amp p={[0, 1.6, 0]} />
          </group>
        ))}
        <pointLight position={[0, 2, 2]} intensity={14 + hit * 40} distance={10} color="#ff5a1f" />
        <pointLight position={[-1, 2, 4]} intensity={22} distance={9} color="#ffd8b0" />
        <Guy o={ABIM} pose={{ lean: swing * 0.5, headPitch: swing * 0.4, armL: [-2.7 + swing * 2.6, 0.3, -0.2], armR: [-2.7 + swing * 2.6, 0.3, -0.2] }}>
          {t < 28.26 ? (
            <group position={[0, 2.4 - swing * 1.9, 0.3 + swing * 0.7]} rotation={[0, 0, Math.PI / 2 + swing * 0.3]}>
              <Guitar />
            </group>
          ) : null}
        </Guy>
        {t >= 28.26 ? (
          <group position={[0.1, 0.2, 1.0]}>
            <Guitar broke={Math.min(1, after * 3)} />
          </group>
        ) : null}
        {after
          ? Array.from({ length: 16 }, (_, i) => {
              const a = r[i] * Math.PI * 2;
              const k = Math.min(after, 0.8);
              return <Box key={i} s={[0.07, 0.07, 0.07]} p={[Math.cos(a) * k * 2.5, 0.2 + (r[i + 16] * 3) * k - k * k * 2, 1.0 + Math.sin(a) * k]} c={i % 2 ? "#ffd76a" : "#c8232c"} e={0.8} />;
            })
          : null}
      </PsxCanvas>
      <AbsoluteFill style={{ background: "#fff2dc", opacity: hit * 0.45 }} />
    </AbsoluteFill>
  );
};

const Surf: React.FC<SceneProps> = ({ f, t }) => {
  const x = interpolate(t, [28.9, 30.7], [-2.6, 2.2], clamp);
  const crew: [number, number, Outfit][] = [[-2.2, 0.4, CREW], [-1.1, 0.6, DULLA], [0, 0.4, CREW2], [1.1, 0.6, CREW], [2.2, 0.4, KID], [-1.6, -0.6, KID], [0.6, -0.5, CREW2], [1.8, -0.6, DULLA]];
  return (
    <PsxCanvas bg="#140402" light={0.6} grade={GRADE} tint={WARM} fog={[7, 20]} camera={{ position: [x * 0.4, 2.6, 6.2], fov: 56, target: [x * 0.4, 2.4, 0] }}>
      <Disco f={f} t={t} />
      {crew.map(([cx, cz, o], i) => <Guy key={i} o={o} pose={{ x: cx, z: cz, armL: UP, armR: UP, y: Math.abs(Math.sin(f * 0.3 + i)) * 0.1, headPitch: -0.4 }} />)}
      <group position={[x + 1.0, 2.75 + Math.sin(f * 0.4) * 0.05, 0.1]} rotation={[0, 0, Math.PI / 2]}>
        <Guy o={ABIM} pose={{ armL: [-2.8, 0.4, 0], armR: [-2.8, 0.4, 0], headPitch: -0.3 }} />
      </group>
    </PsxCanvas>
  );
};

const PYRO = [30.7, 31.6];

const Pyro: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(73, 40);
  const burst = hits(t, PYRO, 0.6);
  return (
    <AbsoluteFill>
      <PsxCanvas bg="#140402" light={0.6} grade={GRADE} tint={WARM} fog={[7, 20]} camera={{ position: [Math.sin((t - 30.7) * 0.8) * 1.6, 1.4, 5.6 - burst * 0.6], fov: 56 - burst * 6, target: [0, 1.8, 0] }}>
        <Disco f={f} t={t} heat={1 + burst * 0.6} />
        {[-2.4, -1.2, 1.2, 2.4].map((x, i) => (
          <group key={x} position={[x, 0, -0.6]} scale={[0.5, 0.6 + burst * 2.2, 0.5]}>
            <Flames f={f + i * 5} n={6} burst={burst} r={r} />
          </group>
        ))}
        <pointLight position={[0, 2, 2.5]} intensity={10 + burst * 40} distance={10} color="#ffb040" />
        <Guy o={ABIM_B} pose={{ z: 0.9, armL: UP, armR: UP, headPitch: -0.3, y: burst * 0.2 }} />
        <Guy o={DULLA} pose={{ ...dance(f, 1), x: -1.6, z: 0.3, yaw: 0.3 }} />
        <Guy o={CREW} pose={{ ...dance(f, 2.5), x: 1.6, z: 0.3, yaw: -0.3 }} />
      </PsxCanvas>
      <AbsoluteFill style={{ background: "#ffd8a0", opacity: burst * 0.25 }} />
    </AbsoluteFill>
  );
};

const Pool: React.FC<{ f: number }> = ({ f }) => (
  <>
    <Floor c="#c8c4bc" t="checker" />
    <Box s={[5, 0.06, 4]} p={[0, 0.01, -0.6]} c="#2a8ad8" e={0.55} />
    {Array.from({ length: 6 }, (_, i) => <Box key={i} s={[4.8, 0.01, 0.04]} p={[0, 0.05, -2.4 + i * 0.7 + Math.sin(f * 0.1 + i) * 0.1]} c="#9fe0ff" e={0.7} />)}
    <Box s={[14, 0.02, 3]} p={[0, 0, 2.9]} c="#d8d4cc" />
    {[-3.6, 3.6].map((x) => <Box key={x} s={[0.1, 3.4, 0.1]} p={[x, 1.7, -2.6]} c="#3a3a3e" />)}
    {[-3.6, 3.6].map((x) => <Ball key={`l${x}`} rad={0.18} p={[x, 3.4, -2.6]} c="#fff2c8" e={1} />)}
    <pointLight position={[0, 1, 0]} intensity={10} distance={6} color="#4ab8ff" />
    <pointLight position={[0, 4, 3]} intensity={10} distance={12} color="#dfe8ff" />
  </>
);

const Splash: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(39, 30);
  const fall = ease(t, 32.3, 32.75);
  const hit = t >= 32.75 ? Math.min(1, (t - 32.75) / 0.6) : 0;
  return (
    <PsxCanvas bg="#0a0e20" light={0.9} grade={GRADE} tint={NIGHT} fog={[8, 26]} camera={{ position: [3.6, 2.4, 3.4], fov: 54, target: [0, 1.0, 0.2] }}>
      <Pool f={f} />
      <group position={[0, -fall * 0.2, 1.4 - fall * 1.4]} rotation={[-fall * Math.PI / 2, 0, 0]}>
        <Guy o={ABIM} pose={{ armL: UP, armR: UP, headPitch: -0.3 - fall * 0.3 }} />
      </group>
      {hit && hit < 1
        ? Array.from({ length: 14 }, (_, i) => {
            const a = r[i] * Math.PI * 2;
            return <Ball key={i} rad={0.12} p={[Math.cos(a) * hit * 1.4, Math.sin(hit * Math.PI) * (1 + r[i + 14] * 1.4), -0.4 + Math.sin(a) * hit * 1.0]} c="#e8faff" e={0.5} />;
          })
        : null}
      <Rings t={t} at={[32.75]} p={[0, 0.05, -0.4]} c="#e8faff" size={2.5} />
    </PsxCanvas>
  );
};

const Laugh: React.FC<SceneProps> = ({ f, t }) => {
  const ha = Math.sin(f * 0.9);
  return (
    <PsxCanvas bg="#0a0e20" light={0.9} grade={GRADE} tint={NIGHT} fog={[8, 26]} camera={{ position: [0.4, 3.2, 3.4], fov: 54, target: [0, 0.4, -0.6] }}>
      <Pool f={f} />
      <mesh position={[0, 0.1, -0.6]} rotation={[Math.PI / 2, 0, 0]} material={psx("#ff5a8a", 0.25)}>
        <torusGeometry args={[0.75, 0.2, 6, 12]} />
      </mesh>
      <group position={[0, 0.25 + Math.sin(f * 0.2) * 0.04, -0.4]} rotation={[-Math.PI / 2 + 0.3, 0, Math.sin(f * 0.1) * 0.2]}>
        <Guy o={ABIM} pose={{ y: -0.9, armL: [0, 1.3, -0.4], armR: [0, 1.3, -0.4], headPitch: -0.2 + ha * 0.15, legL: [-0.3, 0.2], legR: [-0.1, 0.1] }} />
      </group>
      {[[-1.8, 1.8, CREW], [1.8, 1.9, DULLA]].map(([x, z, o], i) => (
        <Guy key={i} o={o as Outfit} pose={{ x: x as number, z: z as number, yaw: Math.PI + (x as number) * 0.2, lean: 0.2 + Math.abs(Math.sin(f * 0.9 + i)) * 0.2, armL: [-0.9, 0.3, -1.4], armR: [-0.9, 0.3, -1.4], headPitch: -0.3 }} />
      ))}
    </PsxCanvas>
  );
};

const Future: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(92, 30);
  const speed = (t - 34.5) * 8;
  return (
    <PsxCanvas bg="#0a0418" light={0.9} grade={GRADE} tint={NEON} fog={[6, 26]} camera={{ position: [Math.sin(t) * 0.8, 1.6, 4.6], fov: 58, target: [0, 1.8, 0] }}>
      <Floor c="#0e0820" />
      {Array.from({ length: 12 }, (_, i) => <Box key={i} s={[14, 0.02, 0.05]} p={[0, 0.01, 4 - ((i * 2 + speed) % 24)]} c="#ff3ad8" e={0.9} />)}
      {[-6, -3, 0, 3, 6].map((x) => <Box key={x} s={[0.05, 0.02, 40]} p={[x, 0.01, -10]} c="#3ae8ff" e={0.9} />)}
      {Array.from({ length: 10 }, (_, i) => {
        const h = 2 + r[i] * 6;
        return <Box key={`b${i}`} s={[1.2, h, 1.2]} p={[(i % 2 ? 1 : -1) * (3.6 + r[i + 10] * 2), h / 2, 3 - ((i * 3 + speed) % 30)]} c="#c8ccd4" e={0.15} />;
      })}
      <group position={[0, 0.9 + Math.sin(f * 0.2) * 0.12, 0.6]} rotation={[0, 0, Math.sin(f * 0.15) * 0.1]}>
        <Box s={[0.9, 0.08, 2.0]} p={[0, -0.05, 0]} c="#e8eef4" e={0.3} />
        {[-0.7, 0.7].map((z) => <Box key={z} s={[0.7, 0.04, 0.3]} p={[0, -0.12, z]} c="#3ae8ff" e={1} />)}
        <Guy o={ABIM_F} pose={{ legL: [-0.2, 0.3], legR: [0.2, 0.3], armL: [-0.3, 1.0, -0.4], armR: [-0.3, 1.0, -0.4], lean: 0.1 }} />
      </group>
      <pointLight position={[0, 0.5, 1]} intensity={10} distance={4} color="#3ae8ff" />
      <pointLight position={[0, 4, 3]} intensity={10} distance={12} color="#ff8ae8" />
    </PsxCanvas>
  );
};

export const Grill: React.FC<{ f: number; open: number }> = ({ f, open }) => {
  const g = (k: number) => Math.max(0, Math.sin(f * 0.35 + k * 2.1)) ** 6;
  return (
    <group position={[0, 1.664, 0.258]}>
      <Box s={[0.15, 0.03 + open * 0.05, 0.012]} c="#140404" />
      <Box s={[0.13, 0.024 * open, 0.016]} p={[0, 0.012 * open, 0.002]} c="#eef2f6" e={0.8} />
      <Box s={[0.12, 0.02 * open, 0.016]} p={[0, -0.016 * open, 0.002]} c="#eef2f6" e={0.8} />
      {[-0.045, -0.015, 0.015, 0.045].map((x) => <Box key={x} s={[0.004, 0.05 * open, 0.018]} p={[x, 0, 0.003]} c="#5a5e66" />)}
      {[-0.03, 0.04].map((x, i) =>
        g(i) < 0.05 ? null : (
          <group key={x} position={[x, 0.01, 0.02]} scale={g(i)}>
            <Box s={[0.08, 0.008, 0.008]} c="#ffffff" e={1} />
            <Box s={[0.008, 0.08, 0.008]} c="#ffffff" e={1} />
          </group>
        ),
      )}
      <pointLight position={[0, 0, 0.15]} intensity={open * 0.4} distance={0.4} color="#dff2ff" />
    </group>
  );
};

const Bling: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(17, 40);
  const open = ease(t, 36.06, 36.25);
  const k = ease(t, 36.1, 36.6);
  const fade = interpolate(t, [END - 0.3, END], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <PsxCanvas bg="#0a0418" light={0.9} grade={GRADE} tint={NEON} fog={[6, 26]} camera={{ position: [0.2 - k * 0.15, 1.6 + k * 0.1, 2.4 - k * 0.8], fov: 44 - k * 8, target: [0, 1.72 - (1 - k) * 0.25, 0.2] }}>
        <Floor c="#0e0820" />
        <pointLight position={[0.5, 2.2, 2.2]} intensity={9} distance={5} color="#ffffff" />
        {Array.from({ length: 22 }, (_, i) => (
          <Box key={i} s={[0.06, 0.06, 0.06]} p={[(r[i] - 0.5) * 3, 3 - ((t * 1.2 + r[i + 22]) % 1) * 3, -0.6 + r[i + 11] * 1.2]} r={[f * 0.1 + i, i, Math.PI / 4]} c="#eaf6ff" e={0.9} />
        ))}
        <Guy o={ABIM_B} pose={{ armL: [-0.4, 0.7, -1.2], armR: [-0.4, 0.7, -1.2] }}>
          <Grill f={f} open={open} />
        </Guy>
      </PsxCanvas>
      <AbsoluteFill style={{ background: "#ffffff", opacity: fade }} />
    </AbsoluteFill>
  );
};

const SCENES = [
  { scene: Calendar, from: 0, to: 2.8 },
  { scene: CheckIn, from: 2.8, to: 4.7 },
  { scene: Soak, from: 4.7, to: 5.78 },
  { scene: Tombok, from: 5.78, to: 7.75 },
  { scene: NewKid, from: 7.75, to: 8.97 },
  { scene: Pilot, from: 8.97, to: 9.9 },
  { scene: Sag, from: 9.9, to: 10.76 },
  { scene: SagWalk, from: 10.76, to: 11.6 },
  { scene: Teach, from: 11.6, to: 12.77 },
  { scene: Swag, from: 12.77, to: 13.35 },
  { scene: Shoot, from: 13.35, to: 14.3 },
  { scene: Twin, from: 14.3, to: 15.0 },
  { scene: SagRow, from: 15.0, to: 15.86 },
  { scene: SagLow, from: 15.86, to: 16.7 },
  { scene: Catwalk, from: 16.7, to: 17.63 },
  { scene: Pamer, from: 17.63, to: 18.2 },
  { scene: Hang, from: 18.2, to: 19.34 },
  { scene: Pedestal, from: 19.34, to: 20.1 },
  { scene: Hater, from: 20.1, to: 20.82 },
  { scene: Glare, from: 20.82, to: 21.6 },
  { scene: Yell, from: 21.6, to: 22.34 },
  { scene: Block, from: 22.34, to: 23.25 },
  { scene: Puppet, from: 23.25, to: 24.39 },
  { scene: Snap, from: 24.39, to: 26.4 },
  { scene: GuitarScene, from: 26.4, to: 27.72 },
  { scene: Smash, from: 27.72, to: 28.9 },
  { scene: Surf, from: 28.9, to: 30.7 },
  { scene: Pyro, from: 30.7, to: 32.3 },
  { scene: Splash, from: 32.3, to: 33.4 },
  { scene: Laugh, from: 33.4, to: 34.5 },
  { scene: Future, from: 34.5, to: 36.06 },
  { scene: Bling, from: 36.06, to: END },
];

const STARTS = [0.6, 4.7, 7.75, 9.9, 11.6, 13.35, 15.0, 16.7, 18.2, 20.1, 21.6, 23.25, 26.4, 28.9, 32.3, 34.5];

const wordTimes = (n: number, a: number, b: number) => {
  const ws = WORDS.filter((w) => w >= a - 0.05 && w < b - 0.1);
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
  m(1500, { dy: -120 }),
  m(240, { dy: 140 }),
  m(1500, { dx: 160 }),
  m(1520, { dy: 180, shake: true }),
  m(240, { s0: 1.6 }),
  m(260, { s0: 2, rot: -0.15 }),
  m(1520, { dy: 200, shake: true }),
  m(240, { dx: 200, drift: 2 }),
  m(260, { color: "#bfe8ff", s0: 1.8 }),
  m(1500, { s0: 2.2, shake: true }),
  m(240, { s0: 1.6, shake: true }),
  m(1500, { dy: -160 }),
  m(260, { s0: 2.4, rot: 0.2, shake: true }),
  m(1500, { dy: -200 }),
  m(1500, { s0: 2 }),
  m(240, { color: "#eaf6ff", s0: 1.8, shake: true }),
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

export const Rockstar: React.FC = () => {
  const lyrics = useLyrics("rockstar-lyrics.txt");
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
      <Audio src={staticFile("rockstar.m4a")} />
    </AbsoluteFill>
  );
};
