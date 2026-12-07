import { AbsoluteFill, Audio, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Ball, Box, Cyl, Floor, Guy, Outfit, Pose, PsxCanvas, psx, useRand } from "./Psx";
import { Lyric, Move, useLyrics } from "./SamaPanjang";
import ENV from "./hellEnv.json";

export const HELL_FRAMES = ENV.env.length;
const FPS = 30;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = (v: number, a: number, b: number, from = 0, to = 1) => interpolate(v, [a, b], [from, to], { ...clamp, easing: Easing.inOut(Easing.cubic) });
const loud = (frame: number) => ENV.env[Math.min(ENV.env.length - 1, Math.max(0, frame))] ?? 0;
const punch = (t: number, at: number, len = 0.35) => (t >= at && t < at + len ? 1 - (t - at) / len : 0);

const C: Outfit = { hair: "long", shaved: true, glasses: "rect", earring: "#eef2f6", top: "#5e5e62", topTex: "plaid", pants: "#d8c9a0", pantsTex: "noise", shoe: "#0e0e10", sole: "#e8e8e4", bling: "#e4e8ee" };
const D: Outfit = { hair: "slick", glasses: "none", top: "#1a1a1d", topTex: "noise", inner: "#8fc6e0", pants: "#141416", pantsTex: "noise", shoe: "#0e0e10", sole: "#2a2a2c" };
const E: Outfit = { hair: "slick", glasses: "none", top: "#d9b640", topTex: "noise", pants: "#7d9bbd", pantsTex: "denim", shoe: "#f0f0ec", sole: "#c9c9c4" };

const GRADE = "saturate(1.05) contrast(1.22) brightness(1.02)";
const CYAN = "linear-gradient(rgba(30,140,190,0.6), rgba(10,60,110,0.6))";
const WARM = "linear-gradient(rgba(255,170,70,0.55), rgba(120,40,10,0.5))";

const walk = (t: number, amp = 0.6): Pose => ({
  legL: [Math.sin(t) * amp, Math.max(0, -Math.sin(t)) * amp],
  legR: [-Math.sin(t) * amp, Math.max(0, Math.sin(t)) * amp],
  armL: [-Math.sin(t) * amp * 0.7, 0.1, -0.3],
  armR: [Math.sin(t) * amp * 0.7, 0.1, -0.3],
});

type SceneProps = { f: number; d: number; t: number };

const Storefront: React.FC<{ f: number }> = ({ f }) => (
  <>
    <Floor c="#6f7478" />
    <Box s={[12, 6, 0.3]} p={[0, 3, -2.2]} c="#1f6fa8" />
    <Box s={[3.4, 3.6, 0.32]} p={[0, 1.8, -2.15]} c="#e9ecef" />
    <Box s={[3.0, 3.3, 0.05]} p={[0, 1.7, -1.95]} c="#f6fbff" e={0.85} />
    <Box s={[0.08, 3.3, 0.1]} p={[0, 1.7, -1.9]} c="#9fb6c6" />
    <Box s={[3.0, 0.08, 0.1]} p={[0, 2.5, -1.9]} c="#9fb6c6" />
    <Box s={[0.05, 0.4, 0.05]} p={[0.25, 1.4, -1.85]} c="#c8ccd0" />
    {[
      [-1.0, 2.9, 0.4, 0.9],
      [-0.55, 2.95, -0.5, 0.7],
      [0.1, 2.85, 0.2, 1.0],
      [0.75, 2.95, -0.3, 0.8],
      [1.1, 2.8, 0.9, 0.5],
    ].map(([x, y, r, w], i) => (
      <Box key={i} s={[w, 0.07, 0.02]} p={[x, y, -1.9]} r={[0, 0, r]} c="#2b3ea8" />
    ))}
    {[-1.2, 0, 1.2].map((x) => (
      <group key={x}>
        <Box s={[0.12, 0.18, 0.12]} p={[x, 3.42, -1.75]} c="#d7dadd" />
        <pointLight position={[x, 3.2, -1.3]} intensity={3} distance={4} color="#eaf6ff" />
      </group>
    ))}
    <Box s={[1.2, 0.5, 0.1]} p={[-3.4, 2.8, -2.0]} c="#c8232c" e={0.6} />
    {Array.from({ length: 7 }, (_, i) => (
      <Box key={i} s={[14, 0.03, 0.03]} p={[0, 4.6 + (i % 3) * 0.15, -1.2 + i * 0.3]} r={[0, 0.05 * (i - 3), 0.03 * Math.sin(i * 2 + f * 0.01)]} c="#0c0c0e" />
    ))}
  </>
);

const Void: React.FC<{ warm?: string; power?: number; t: number }> = ({ warm = "#ffb060", power = 10, t }) => (
  <>
    <Floor c="#2a1f18" />
    <Box s={[12, 8, 0.3]} p={[0, 4, -3]} c="#1a1410" />
    {[-2, -1, 0, 1, 2].map((x) => (
      <Box key={x} s={[0.6, 6, 0.1]} p={[x * 1.2, 3.5, -2.8]} r={[0, 0, Math.sin(t * 3 + x) * 0.02]} c="#3b3424" />
    ))}
    <pointLight position={[0.6, 2.6, 2.4]} intensity={power} distance={9} color={warm} />
  </>
);

const Rats: React.FC<{ f: number; flee: number; cx: number }> = ({ f, flee, cx }) => {
  const r = useRand(51, 24);
  return (
    <>
      {Array.from({ length: 7 }, (_, i) => {
        const a = r[i] * Math.PI * 2;
        const rad = 0.8 + r[i + 7] * 0.5 + flee * (3 + r[i + 14] * 3);
        return (
          <group key={i} position={[cx + Math.cos(a) * rad, Math.abs(Math.sin(f * 0.8 + i)) * 0.05, Math.sin(a) * rad]} rotation={[0, Math.PI / 2 - a, 0]} scale={1.7}>
            <Ball rad={0.13} s={[0.8, 0.65, 1.4]} p={[0, 0.1, 0]} c="#6c6a68" />
            <Ball rad={0.07} p={[0, 0.13, 0.19]} c="#7a7774" />
            <Ball rad={0.03} p={[0.04, 0.2, 0.17]} c="#d8a4a0" />
            <Box s={[0.02, 0.02, 0.3]} p={[0, 0.06, -0.3]} c="#c79f99" />
          </group>
        );
      })}
    </>
  );
};

const Salam: React.FC<SceneProps> = ({ f, t }) => {
  const z = interpolate(t, [0, 2.4], [-1.6, 0.6], clamp);
  const pose = ease(t, 2.5, 3.0);
  return (
    <PsxCanvas bg="#0a1a2a" grade={GRADE} tint={CYAN} fog={[8, 24]} camera={{ position: [0.4, 0.35, 5.2], fov: 56, target: [0, 1.8, -0.5] }}>
      <Storefront f={f} />
      <Guy o={D} pose={{ x: 1.15, z: -1.4, yaw: -0.4, armR: [0, 1.25, -0.6], legL: [0, 0], legR: [0.15, 0] }} />
      <Guy o={C} pose={{ ...(t < 2.4 ? walk(f * 0.3, 0.5) : {}), x: -0.3, z, headPitch: -0.15 + pose * 0.3, armR: pose ? [-1.3 * pose, -0.4, -1.4 * pose] : undefined, armL: pose ? [0.2, 0.45 * pose, 0] : undefined, lean: pose * 0.18 }} />
    </PsxCanvas>
  );
};

const Truck: React.FC = () => (
  <group position={[0, 0, -0.5]}>
    <Box s={[4.8, 0.9, 2.0]} p={[0, 0.9, 0]} c="#e6e4dd" />
    <Box s={[1.9, 1.3, 1.95]} p={[1.3, 2.0, 0]} c="#7a5a3a" />
    <Box s={[0.5, 0.55, 0.02]} p={[1.3, 2.1, 0.99]} c="#2a3540" e={0.1} />
    {[-0.8, 0.8].map((z) => <Box key={z} s={[1.9, 0.05, 0.05]} p={[1.3, 2.85, z]} c="#c8ccd0" />)}
    {[0.45, 2.15].map((x) => <Box key={x} s={[0.05, 0.25, 1.6]} p={[x, 2.75, 0]} c="#c8ccd0" />)}
    <Box s={[0.08, 0.35, 0.3]} p={[-2.42, 1.1, 0.75]} c="#c41e24" e={0.5} />
    {[-1.6, 1.6].map((x) => [-1.0, 1.0].map((z) => <Cyl key={`${x}${z}`} top={0.4} bot={0.4} h={0.3} p={[x, 0.4, z]} r={[Math.PI / 2, 0, 0]} c="#0b0b0c" seg={10} />))}
  </group>
);

const Rockstar: React.FC<SceneProps> = ({ f, t }) => {
  const legs = ease(t, 4.9, 5.5);
  const strum = Math.sin(f * 0.9) * 0.3;
  return (
    <PsxCanvas bg="#0c1216" light={0.8} grade={GRADE} fog={[8, 26]} camera={{ position: [-2.4, 1.2, 8.4], fov: 52, target: [0.3, 2.5, -0.5] }}>
      <Floor c="#2b2e30" />
      <Box s={[14, 2.6, 0.3]} p={[0, 3.0, -4]} c="#1a2420" />
      {Array.from({ length: 6 }, (_, i) => <Ball key={i} rad={0.9} p={[-5 + i * 0.9, 3.8 + (i % 2) * 0.4, -3.6]} c="#0f1a14" detail={0} />)}
      <pointLight position={[4, 5, 1]} intensity={30} distance={14} color="#dff3ff" />
      <Ball rad={0.25} p={[4, 5, 1]} c="#eaf6ff" e={1} />
      <Truck />
      <Guy o={C} pose={{ x: 1.3, y: 2.65, z: -0.5, yaw: 0.3, legL: [-0.25 * legs, 0], legR: [0.25 * legs, 0], armL: [-1.1, 0.2, -0.9], armR: [-0.6 + strum, 0.1, -1.2], headPitch: -0.2 - Math.abs(strum) * 0.4 }} />
      <Guy o={E} pose={{ x: -0.6, y: 1.35, z: -0.4, yaw: 0.5, armL: [0, 1.1 + Math.sin(f * 0.4) * 0.3, -0.8], armR: [0, 0.9, -1.0], headPitch: -0.4 }} />
      <Guy o={D} pose={{ x: -1.9, y: 1.35, z: -0.6, yaw: 0.2, armL: [-1.2, -0.3, -1.4], armR: [-1.2, -0.3, -1.4] }} />
    </PsxCanvas>
  );
};

const RockSet: React.FC<{ light?: number }> = () => (
  <>
    <Floor c="#2b2e30" />
    <Box s={[14, 2.6, 0.3]} p={[0, 3.0, -4]} c="#1a2420" />
    {Array.from({ length: 6 }, (_, i) => <Ball key={i} rad={0.9} p={[-5 + i * 0.9, 3.8 + (i % 2) * 0.4, -3.6]} c="#0f1a14" detail={0} />)}
    <pointLight position={[4, 5, 1]} intensity={30} distance={14} color="#dff3ff" />
    <Ball rad={0.25} p={[4, 5, 1]} c="#eaf6ff" e={1} />
    <Truck />
  </>
);

const Leher: React.FC<SceneProps> = ({ f, t }) => {
  const k = ease(t, 4.5, 5.0);
  return (
    <PsxCanvas bg="#0c1216" light={0.9} grade={GRADE} fog={[8, 26]} camera={{ position: [1.3 + 0.7 - k * 1.2, 3.75, 1.5], fov: 34, target: [1.3, 4.0, -0.5] }}>
      <RockSet />
      <pointLight position={[1.6, 4.4, 0.6]} intensity={8} distance={3} color="#ffffff" />
      <Guy o={C} pose={{ x: 1.3, y: 2.65, z: -0.5, headPitch: -0.3 - k * 0.1, headYaw: 0.3 - k * 0.5, armL: [-1.1, 0.2, -0.9], armR: [-0.6, 0.1, -1.2] }} />
    </PsxCanvas>
  );
};

const STOMPS = [5.0, 5.48, 5.85];

const Boots: React.FC<SceneProps> = ({ f, t }) => {
  const step = STOMPS.filter((s) => s <= t).length;
  const hit = STOMPS.reduce((a, s) => a + punch(t, s, 0.25), 0);
  const x = 0.4 + step * 0.35;
  const lift = (i: number) => (step % 2 === i ? 0 : -0.6 * (1 - hit));
  return (
    <PsxCanvas bg="#0c1216" light={0.9} grade={GRADE} fog={[8, 26]} camera={{ position: [x + 1.2, 2.85 + hit * 0.05, 1.2], fov: 46 + hit * 6, target: [x, 2.85, -0.5] }}>
      <RockSet />
      <Guy o={C} pose={{ x, y: 2.65, z: -0.5, yaw: Math.PI / 2 - 0.3, legL: [lift(0), -lift(0) * 1.2], legR: [lift(1), -lift(1) * 1.2], armL: [-0.4, 0.3, -0.6], armR: [0.4, 0.3, -0.6] }} />
      {STOMPS.map((s) => {
        const k = t >= s && t < s + 0.4 ? (t - s) / 0.4 : -1;
        return k < 0 ? null : (
          <mesh key={s} position={[0.4 + STOMPS.indexOf(s) * 0.35 + 0.35, 2.67, -0.5]} rotation={[-Math.PI / 2, 0, 0]} scale={0.2 + k * 1.2} material={psx("#eaf6ff", 1 - k)}>
            <torusGeometry args={[1, 0.04, 4, 16]} />
          </mesh>
        );
      })}
    </PsxCanvas>
  );
};

const OpenLeg: React.FC<SceneProps> = ({ f, t }) => {
  const air = interpolate(t, [6.2, 6.68], [0, 1], clamp);
  const land = punch(t, 6.68, 0.45);
  const split = ease(t, 6.55, 6.72);
  const y = t < 6.68 ? 2.65 * (1 - air) + Math.sin(air * Math.PI) * 1.2 : -0.36 * split;
  const z = -0.5 + air * 2.2;
  const k = t >= 6.68 && t < 7.3 ? (t - 6.68) / 0.6 : -1;
  return (
    <AbsoluteFill>
      <PsxCanvas bg="#0c1216" light={0.9} grade={GRADE} fog={[8, 26]} camera={{ position: [-0.4 + land * 0.2, 0.8 + land * 0.15, 6.0 - land * 0.6], fov: 54 + land * 8, target: [1.3, 1.9 - air * 0.7, 1.0] }}>
        <RockSet />
        <pointLight position={[1.3, 1.5, 3]} intensity={land * 40} distance={8} color="#ffffff" />
        <Guy o={C} pose={{ x: 1.3, y, z, yaw: -0.9, lean: split * 0.1, legL: [-1.0 * split, 0.05], legR: [1.0 * split, 0.05], armL: [0, 1.3 + land * 0.2, -0.2], armR: [0, 1.3 + land * 0.2, -0.2], headPitch: -0.2 }} />
        <Guy o={E} pose={{ x: -0.8, y: 0, z: 0.4, yaw: 0.6, lean: -land * 0.4, armL: [-1.6, 0.4, -0.3], armR: [-1.6, 0.4, -0.3], headPitch: -0.3 }} />
        <Guy o={D} pose={{ x: -1.9, z: -0.2, yaw: 0.3, armL: [-2.6, 0.3, -0.1], armR: [-2.6, 0.3, -0.1] }} />
        {k < 0 ? null : (
          <mesh position={[1.3, 0.05, 1.7]} rotation={[-Math.PI / 2, 0, 0]} scale={0.3 + k * 3} material={psx("#ffd76a", 1 - k)}>
            <torusGeometry args={[1, 0.05, 4, 18]} />
          </mesh>
        )}
      </PsxCanvas>
      <AbsoluteFill style={{ background: "#ffffff", opacity: land * 0.3 }} />
    </AbsoluteFill>
  );
};

const Misi: React.FC<SceneProps> = ({ f, t }) => {
  const check = ease(t, 8.2, 8.6);
  const look = t > 9.2 ? Math.sin((t - 9.2) * 5) * 0.7 : 0;
  const q = ease(t, 9.3, 9.6);
  return (
    <PsxCanvas bg="#100c08" light={0.5} grade={GRADE} tint={WARM} fog={[7, 20]} camera={{ position: [0.3, 1.8, 5.8], fov: 50, target: [0, 1.8, 0] }}>
      <Void t={t} />
      <group position={[-0.95, 3.0, -1.2]}>
        <Box s={[1.0, 0.08, 0.08]} p={[0, 0.46, 0]} c="#efe6cf" e={0.3} />
        <Box s={[1.0, 0.08, 0.08]} p={[0, -0.46, 0]} c="#efe6cf" e={0.3} />
        <Box s={[0.08, 1.0, 0.08]} p={[0.46, 0, 0]} c="#efe6cf" e={0.3} />
        <Box s={[0.08, 1.0, 0.08]} p={[-0.46, 0, 0]} c="#efe6cf" e={0.3} />
        <group scale={check}>
          <Box s={[0.12, 0.45, 0.1]} p={[-0.15, -0.08, 0.05]} r={[0, 0, 0.7]} c="#3fd16a" e={0.8} />
          <Box s={[0.12, 0.85, 0.1]} p={[0.15, 0.08, 0.05]} r={[0, 0, -0.55]} c="#3fd16a" e={0.8} />
        </group>
      </group>
      <group position={[1.0, 3.0, -1.0]} scale={q}>
        <Box s={[0.5, 0.1, 0.1]} p={[0, 0.5, 0]} c="#ffcf4a" e={0.8} />
        <Box s={[0.1, 0.35, 0.1]} p={[0.22, 0.32, 0]} c="#ffcf4a" e={0.8} />
        <Box s={[0.35, 0.1, 0.1]} p={[0.08, 0.12, 0]} c="#ffcf4a" e={0.8} />
        <Box s={[0.1, 0.25, 0.1]} p={[-0.05, -0.05, 0]} c="#ffcf4a" e={0.8} />
        <Box s={[0.12, 0.12, 0.12]} p={[-0.05, -0.35, 0]} c="#ffcf4a" e={0.8} />
      </group>
      <Guy o={C} pose={{ headYaw: look, armR: check > 0 && t < 9.2 ? [-2.2 + check * 0.6, 0.3, -0.3] : [0, 0.12, 0], armL: t > 9.2 ? [-0.2, 0.5, -1.2] : undefined }} />
    </PsxCanvas>
  );
};

const TRex: React.FC<SceneProps> = ({ f, t }) => {
  const roar = ease(t, 13.0, 13.3);
  const reach = Math.abs(Math.sin(f * 0.25));
  return (
    <PsxCanvas bg="#0a1a2a" grade={GRADE} tint={CYAN} fog={[8, 24]} camera={{ position: [2.2, 1.4, 5.4], fov: 52, target: [0, 1.5, -0.6] }}>
      <Storefront f={f} />
      <Guy o={D} pose={{ x: 1.0, z: -1.2, yaw: -0.6, armL: [-0.3, -0.2, -1.4], armR: [-0.3, -0.2, -1.4], headYaw: -0.4 }} />
      <group position={[-1.1, 0, -0.3]} rotation={[0, 0.9, 0]}>
        <Box s={[0.9, 1.0, 1.7]} p={[0, 1.4, 0]} r={[0.35, 0, 0]} c="#4f8a3a" />
        <Box s={[0.5, 0.5, 1.6]} p={[0, 1.05, -1.3]} r={[-0.3, 0, 0]} c="#4f8a3a" />
        <Box s={[0.3, 0.3, 1.0]} p={[0, 0.7, -2.3]} r={[-0.5, 0, 0]} c="#4f8a3a" />
        <group position={[0, 2.1, 0.85]} rotation={[-0.2 - roar * 0.2, 0, 0]}>
          <Box s={[0.6, 0.35, 0.9]} p={[0, 0.1, 0.35]} c="#5a9a42" />
          <group position={[0, -0.08, -0.05]} rotation={[roar * 0.7, 0, 0]}>
            <Box s={[0.55, 0.14, 0.85]} p={[0, -0.07, 0.4]} c="#4f8a3a" />
          </group>
          <Box s={[0.5, 0.05, 0.05]} p={[0, -0.05, 0.78]} c="#f2f2ee" />
          <Ball rad={0.05} p={[0.2, 0.25, 0.4]} c="#f5d33a" e={0.6} />
          <Ball rad={0.05} p={[-0.2, 0.25, 0.4]} c="#f5d33a" e={0.6} />
        </group>
        {[-0.3, 0.3].map((x) => (
          <group key={x} position={[x, 1.55, 0.85]} rotation={[-0.6 - reach * 0.9, 0, 0]}>
            <Box s={[0.08, 0.25, 0.08]} p={[0, -0.12, 0]} c="#5a9a42" />
          </group>
        ))}
        {[-0.3, 0.3].map((x) => <Box key={x} s={[0.28, 1.0, 0.4]} p={[x, 0.5, -0.1]} c="#467d33" />)}
      </group>
    </PsxCanvas>
  );
};

const RatScene: React.FC<SceneProps> = ({ f, t }) => {
  const stomp = punch(t, 15.5, 0.5);
  const flee = ease(t, 15.6, 17.2);
  return (
    <PsxCanvas bg="#100c08" light={0.5} grade={GRADE} tint={WARM} fog={[7, 20]} camera={{ position: [0.5, 1.4 + Math.sin(f) * 0.02, 4.8], fov: 54, target: [0, 0.9, 0] }}>
      <Void t={t} power={14} />
      <Rats f={f} flee={flee} cx={0} />
      <Guy o={C} pose={{ legR: [-0.9 * stomp, 0.8 * stomp], armL: [0, 0.5, -0.5], armR: [0, 0.5, -0.5], headPitch: 0.35, lean: stomp * 0.15 }} />
    </PsxCanvas>
  );
};

const Belt: React.FC<SceneProps> = ({ f, t }) => {
  const drop = ease(t, 19.6, 20.1);
  const raise = ease(t, 20.1, 20.5);
  const beltY = 4.5 - drop * 2.6 + raise * 1.0;
  return (
    <PsxCanvas bg="#0a1a2a" grade={GRADE} tint={CYAN} fog={[8, 24]} camera={{ position: [0, 0.6, 4.6], fov: 54, target: [0, 2.0, -0.4] }}>
      <Storefront f={f} />
      <Guy o={D} pose={{ x: 1.3, z: -1.2, armL: [0, 0.9, -0.5], armR: [0, 0.9, -0.5] }} />
      <Guy o={C} pose={{ x: -0.1, z: 0.2, armL: [-2.4 * Math.max(drop, raise) - raise * 0.5, 0.3, -0.2], armR: [-2.4 * Math.max(drop, raise) - raise * 0.5, 0.3, -0.2], headPitch: -0.3 }} />
      <group position={[-0.1, beltY, 0.45]} rotation={[0, 0, Math.sin(f * 0.3) * 0.05 * (1 - drop)]}>
        <Box s={[1.4, 0.18, 0.04]} c="#1a1a1c" />
        <Box s={[0.55, 0.42, 0.06]} p={[0, 0, 0.03]} c="#e8bf45" e={0.35} />
        <Ball rad={0.1} p={[0, 0, 0.08]} s={[1, 1, 0.4]} c="#c8232c" e={0.4} />
        {[-0.45, 0.45].map((x) => <Box key={x} s={[0.22, 0.24, 0.05]} p={[x, 0, 0.03]} c="#e8bf45" e={0.35} />)}
      </group>
    </PsxCanvas>
  );
};

const Bell: React.FC<SceneProps> = ({ f, t }) => {
  const swing = Math.sin(t * 6) * 0.45;
  const rings = [20.4, 22.3, 23.6];
  return (
    <PsxCanvas bg="#100c08" light={0.5} grade={GRADE} tint={WARM} fog={[7, 20]} camera={{ position: [0.4, 1.2, 5.6], fov: 54, target: [0, 2.0, 0] }}>
      <Void t={t} power={14} />
      <group position={[0, 4.3, -0.8]} rotation={[0, 0, swing]}>
        <Box s={[0.06, 0.6, 0.06]} p={[0, -0.3, 0]} c="#3a2a1e" />
        <Cyl top={0.3} bot={0.75} h={0.9} p={[0, -1.0, 0]} c="#e8bf45" seg={10} />
        <Ball rad={0.14} p={[Math.sin(t * 12) * 0.25, -1.45, 0]} c="#b08a2a" />
      </group>
      {rings.map((at) => {
        const k = t >= at && t < at + 0.8 ? (t - at) / 0.8 : -1;
        return k < 0 ? null : (
          <mesh key={at} position={[0, 3.3, -0.8]} scale={0.5 + k * 4} material={psx("#ffd76a", 1 - k)}>
            <torusGeometry args={[1, 0.03, 4, 18]} />
          </mesh>
        );
      })}
      <Guy o={C} pose={{ headPitch: Math.abs(Math.sin(f * 0.45)) * 0.5 - 0.1, lean: Math.abs(Math.sin(f * 0.45)) * 0.15, armL: [0, 0.3, -0.4], armR: [-0.8, 0.2, -1.4] }} />
    </PsxCanvas>
  );
};

const Street: React.FC<{ t: number }> = ({ t }) => {
  const red = Math.floor(t * 6) % 2 === 0;
  return (
    <>
      <Floor c="#2b2e30" />
      <Box s={[14, 5, 0.3]} p={[0, 2.5, -2.4]} c="#14171c" />
      <Box s={[14, 0.05, 0.4]} p={[0, 0.02, 1.4]} c="#d8d4c0" e={0.2} />
      <Box s={[1.4, 0.18, 0.4]} p={[2.6, 2.4, -1.6]} c="#18181a" />
      <Box s={[0.6, 0.16, 0.36]} p={[2.3, 2.52, -1.6]} c={red ? "#ff2a2a" : "#3a1010"} e={red ? 1 : 0} />
      <Box s={[0.6, 0.16, 0.36]} p={[2.9, 2.52, -1.6]} c={red ? "#10183a" : "#2a62ff"} e={red ? 0 : 1} />
      <pointLight position={[1.4, 2.6, 1]} intensity={24} distance={9} color={red ? "#ff3030" : "#3060ff"} />
      <pointLight position={[-1, 3, 3]} intensity={16} distance={10} color="#dfe6ff" />
    </>
  );
};

const PHONE: Pose = { armR: [-1.2, -0.2, -1.4], armL: [-0.3, 0.1, -0.4], headPitch: 0.35 };

const Biasa: React.FC<SceneProps> = ({ f, t }) => (
  <PsxCanvas bg="#05080c" light={0.9} grade={GRADE} fog={[7, 22]} camera={{ position: [0.9 - (t - 24) * 0.4, 1.6, 4.0], fov: 50, target: [0, 1.6, -1.2] }}>
    <Street t={t} />
    <Guy o={C} pose={{ ...PHONE, z: -1.6, yaw: -0.2, lean: -0.08 }}>
      <Box s={[0.12, 0.22, 0.02]} p={[0.18, 1.32, 0.42]} r={[-0.6, 0, 0]} c="#0c0c0e" />
      <Box s={[0.1, 0.18, 0.005]} p={[0.18, 1.33, 0.432]} r={[-0.6, 0, 0]} c="#8fd0ff" e={0.9} />
    </Guy>
  </PsxCanvas>
);

const Ambulance: React.FC<{ x: number; t: number }> = ({ x, t }) => {
  const red = Math.floor(t * 8) % 2 === 0;
  return (
    <group position={[x, 0, 0.6]}>
      <Box s={[3.6, 1.6, 1.8]} p={[0, 1.2, 0]} c="#f2f2ee" />
      <Box s={[1.2, 1.1, 1.75]} p={[2.3, 0.95, 0]} c="#f2f2ee" />
      <Box s={[0.6, 0.5, 1.77]} p={[2.4, 1.2, 0]} c="#2a3540" e={0.1} />
      <Box s={[3.62, 0.18, 1.82]} p={[0, 1.0, 0]} c="#d8262c" />
      <Box s={[0.4, 0.15, 0.3]} p={[1.5, 2.08, 0.4]} c={red ? "#ff2a2a" : "#3a1010"} e={red ? 1 : 0} />
      <Box s={[0.4, 0.15, 0.3]} p={[1.5, 2.08, -0.4]} c={red ? "#10183a" : "#2a62ff"} e={red ? 0 : 1} />
      {[-1.1, 1.1, 2.3].map((wx) => [-0.85, 0.85].map((z) => <Cyl key={`${wx}${z}`} top={0.36} bot={0.36} h={0.25} p={[wx, 0.36, z]} r={[Math.PI / 2, 0, 0]} c="#0b0b0c" seg={8} />))}
    </group>
  );
};

const Darurat2: React.FC<SceneProps> = ({ f, t }) => {
  const x = interpolate(t, [24.84, 25.5], [9, -9], clamp);
  return (
    <PsxCanvas bg="#05080c" light={0.9} grade={GRADE} fog={[7, 22]} camera={{ position: [Math.sin(f * 1.7) * 0.04, 1.4, 6.2], fov: 54, target: [0, 1.5, -0.6] }}>
      <Street t={t} />
      <Ambulance x={x} t={t} />
      <Guy o={C} pose={{ ...PHONE, z: -1.6, headYaw: x > 0 ? 0.2 : -0.2 }} />
    </PsxCanvas>
  );
};

const Dodge: React.FC<SceneProps> = ({ f, t }) => {
  const k = Math.min(1, Math.max(0, (t - 25.58) / 0.5));
  const y = 7 * (1 - k * k);
  const hit = punch(t, 26.08, 0.3);
  const side = ease(t, 25.8, 26.05);
  return (
    <PsxCanvas bg="#05080c" light={0.9} grade={GRADE} fog={[7, 22]} camera={{ position: [1.2, 1.3 + hit * 0.1, 4.8], fov: 54 + hit * 6, target: [0, 1.6, -0.6] }}>
      <Street t={t} />
      <group position={[0, y, -0.4]}>
        <Box s={[0.9, 0.35, 0.5]} p={[0, 0.55, 0]} c="#3a3a40" />
        <Box s={[0.5, 0.4, 0.4]} p={[0, 0.22, 0]} c="#33333a" />
        <Box s={[1.2, 0.12, 0.5]} p={[0, 0.06, 0]} c="#3a3a40" />
      </group>
      {hit > 0 ? (
        <mesh position={[0, 0.05, -0.4]} rotation={[-Math.PI / 2, 0, 0]} scale={0.4 + (1 - hit) * 1.6} material={psx("#dfe6ff", hit)}>
          <torusGeometry args={[1, 0.05, 4, 16]} />
        </mesh>
      ) : null}
      <Guy o={C} pose={{ ...PHONE, x: side * 1.0, z: -0.4, yaw: -0.3 }} />
    </PsxCanvas>
  );
};

const Darurat: React.FC<SceneProps> = ({ f, t }) => {
  const fly = ease(t, 26.4, 27.2);
  const swat = ease(t, 27.3, 27.55);
  const buoyX = interpolate(fly, [0, 1], [-4, -0.5]) + swat * 3.5;
  const buoyY = 1.4 + Math.sin(fly * Math.PI) * 1.2 + swat * 2;
  return (
    <PsxCanvas bg="#05080c" light={0.85} grade={GRADE} fog={[7, 22]} camera={{ position: [0.6, 1.4, 5.0], fov: 52, target: [0, 1.5, 0] }}>
      <Street t={t} />
      <Guy o={C} pose={{ armL: [-0.15, -0.05, -0.5], armR: t > 27.3 ? [-1.2, 0.9 - swat * 0.8, -0.2] : [-0.15, -0.05, -0.5], headYaw: t > 26.4 ? -0.5 : 0 }} />
      {t > 26.4 ? (
        <mesh position={[buoyX, buoyY, 0.4]} rotation={[0.3, f * 0.2, 0]} material={psx(Math.floor(f / 2) % 2 ? "#ff6a1f" : "#f2f2ee", 0.2)}>
          <torusGeometry args={[0.32, 0.11, 6, 12]} />
        </mesh>
      ) : null}
    </PsxCanvas>
  );
};

export const Flames: React.FC<{ f: number; n: number; burst: number; r: number[] }> = ({ f, n, burst, r }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const rad = 1.4 + r[i] * 1.2;
      const h = (0.8 + r[i + n] * 1.2) * (1 + burst * 0.8) * (0.85 + Math.abs(Math.sin(f * 0.5 + i)) * 0.3);
      return (
        <mesh key={i} position={[Math.cos(a) * rad, h / 2, Math.sin(a) * rad - 0.5]} material={psx(i % 3 ? "#ff6a1f" : "#ffcf4a", 0.9)}>
          <coneGeometry args={[0.28, h, 5]} />
        </mesh>
      );
    })}
  </>
);

const Hell: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(13, 40);
  const burst = punch(t, 30.4, 0.6) + punch(t, 31.5, 0.6);
  const rise = ease(t, 27.7, 28.6);
  const shake = Math.sin(f * 2.3) * 0.06 * (0.4 + burst);
  return (
    <PsxCanvas bg="#140402" light={0.35} grade={GRADE} tint={WARM} fog={[6, 18]} camera={{ position: [shake, 1.0 + shake, 4.2 - burst * 0.8], fov: 54, target: [0, 1.7, 0] }}>
      <Floor c="#2a120a" />
      <pointLight position={[0, 1.2, 1.6]} intensity={18 + burst * 30} distance={9} color="#ff5a1f" />
      <group scale={[1, rise, 1]}>
        <Flames f={f} n={14} burst={burst} r={r} />
      </group>
      <Guy o={C} pose={{ armR: [-1.5, 0.05 + Math.sin(f * 0.6) * 0.1, -0.1], armL: [0, 0.4, -0.4], lean: 0.12 + burst * 0.1, headPitch: 0.1 }} />
    </PsxCanvas>
  );
};

const HELLS = [33.1, 34.2, 35.2, 36.4, 37.9, 38.6];

const TheHellEnd: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(17, 40);
  const idx = HELLS.filter((h) => h <= t).length;
  const last = HELLS[Math.max(0, idx - 1)];
  const flash = idx ? punch(t, last, 0.3) : 0;
  const who = idx % 2 === 0 ? C : D;
  const spin = t * 0.9;
  const fade = interpolate(t, [38.5, 38.9], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <PsxCanvas bg="#140402" light={0.35} grade={GRADE} tint={idx % 2 ? CYAN : WARM} fog={[6, 18]} camera={{ position: [Math.sin(spin) * 5.2, 1.4, Math.cos(spin) * 5.2], fov: 56 - flash * 10, target: [0, 1.5, 0] }}>
        <Floor c="#2a120a" />
        <pointLight position={[0, 1.4, 1.6]} intensity={20 + flash * 40} distance={9} color={idx % 2 ? "#3aa8ff" : "#ff5a1f"} />
        <group scale={[1.7, 1, 1.7]}>
          <Flames f={f} n={16} burst={flash * 0.5} r={r} />
        </group>
        <Guy o={who} pose={{ armL: [0, 0.9 + flash * 0.6, -0.5], armR: [0, 0.9 + flash * 0.6, -0.5], headPitch: -0.3 * flash, lean: Math.sin(f * 0.4) * 0.08 }} />
      </PsxCanvas>
      <AbsoluteFill style={{ background: "#fff2dc", opacity: flash * 0.3 + fade }} />
    </AbsoluteFill>
  );
};

const SCENES = [
  { scene: Salam, from: 0, to: 3.85 },
  { scene: Rockstar, from: 3.85, to: 4.5 },
  { scene: Leher, from: 4.5, to: 5.0 },
  { scene: Boots, from: 5.0, to: 6.2 },
  { scene: OpenLeg, from: 6.2, to: 7.2 },
  { scene: Misi, from: 7.2, to: 10.9 },
  { scene: TRex, from: 10.9, to: 14.1 },
  { scene: RatScene, from: 14.1, to: 17.9 },
  { scene: Belt, from: 17.9, to: 20.7 },
  { scene: Bell, from: 20.7, to: 23.95 },
  { scene: Biasa, from: 23.95, to: 24.84 },
  { scene: Darurat2, from: 24.84, to: 25.58 },
  { scene: Dodge, from: 25.58, to: 26.38 },
  { scene: Darurat, from: 26.38, to: 27.7 },
  { scene: Hell, from: 27.7, to: 32.6 },
  { scene: TheHellEnd, from: 32.6, to: HELL_FRAMES / FPS },
];

const STARTS = [0.0, 3.9, 7.3, 11.0, 14.2, 18.0, 20.8, 24.0, 27.8, 32.7, 35.6];
const LYRIC_END = HELL_FRAMES / FPS;

const m = (top: number, o: Partial<Move> = {}): Move => ({ top, dx: 0, dy: 0, s0: 1, rot: 0, color: "#ffffff", drift: 0, ...o });
const MOVES: Move[] = [
  m(250, { s0: 1.6, rot: 0.15 }),
  m(1480, { s0: 2.2 }),
  m(240, { dx: -180 }),
  m(1500, { dy: -120, shake: true }),
  m(260, { dx: 180, drift: 2 }),
  m(200, { dy: -160 }),
  m(300, { s0: 2, shake: true }),
  m(1500, { shake: true }),
  m(820, { s0: 3, shake: true }),
  m(300, { s0: 2.5, shake: true }),
  m(1480, { s0: 2.5, shake: true }),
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

export const TheHell: React.FC = () => {
  const lyrics = useLyrics("hell-lyrics.txt");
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
            const b = Math.round((STARTS[i + 1] ?? LYRIC_END) * FPS);
            return (
              <Sequence key={`l${i}`} from={a} durationInFrames={b - a}>
                <Lyric text={lyrics[i]} m={MOVES[i]} d={b - a} />
              </Sequence>
            );
          })
        : null}
      <div style={{ position: "absolute", bottom: 120, left: 0, right: 0, textAlign: "center", fontFamily: "'Apple Garamond', Garamond, Georgia, serif", fontSize: 34, letterSpacing: 1, color: "#ffffff", opacity: 0.4, textShadow: "1px 1px 0 rgba(0,0,0,0.6)" }}>@kamuslarik808</div>
      <Audio src={staticFile("the-hell.m4a")} />
    </AbsoluteFill>
  );
};
