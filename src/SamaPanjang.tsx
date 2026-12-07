import { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Ball, Box, Floor, Guy, Pose, PsxCanvas, psx, useRand } from "./Psx";
import ENV from "./samaEnv.json";

export const SAMA_FRAMES = ENV.env.length;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = (f: number, a: number, b: number, from = 0, to = 1) => interpolate(f, [a, b], [from, to], { ...clamp, easing: Easing.inOut(Easing.cubic) });
const loud = (frame: number) => ENV.env[Math.min(ENV.env.length - 1, Math.max(0, frame))] ?? 0;
const walk = (t: number, amp = 0.6): Pose => ({
  legL: [Math.sin(t) * amp, Math.max(0, -Math.sin(t)) * amp],
  legR: [-Math.sin(t) * amp, Math.max(0, Math.sin(t)) * amp],
  armL: [-Math.sin(t) * amp * 0.8, 0.08, -0.3],
  armR: [Math.sin(t) * amp * 0.8, 0.08, -0.3],
});

type SceneProps = { f: number; d: number; g: number };

const Clouds: React.FC<{ f: number }> = ({ f }) => {
  const r = useRand(3, 30);
  return (
    <>
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} position={[((r[i] * 14 + f * 0.01) % 14) - 7, 4 + r[i + 5] * 3, -6 - r[i + 10] * 4]}>
          <Ball rad={0.7} c="#ffffff" />
          <Ball rad={0.5} p={[0.7, -0.1, 0]} c="#f4f7ff" />
          <Ball rad={0.5} p={[-0.7, -0.15, 0]} c="#eef2ff" />
        </group>
      ))}
    </>
  );
};

const Coins: React.FC<{ h: number; x: number }> = ({ h, x }) => {
  const n = Math.floor(h / 0.12);
  return (
    <group position={[x, 0, 0]}>
      {Array.from({ length: n }, (_, i) => (
        <mesh key={i} position={[(i % 3) * 0.01, 0.06 + i * 0.12, 0]} material={psx(i % 2 ? "#f7c51e" : "#e0a810")}>
          <cylinderGeometry args={[0.32, 0.32, 0.1, 7]} />
        </mesh>
      ))}
    </group>
  );
};

const Candle: React.FC<{ h: number; x: number; f: number }> = ({ h, x, f }) => (
  <group position={[x, 0, 0]}>
    <mesh position={[0, h / 2, 0]} scale={[1, Math.max(h, 0.01), 1]} material={psx("#fff6e6")}>
      <cylinderGeometry args={[0.22, 0.24, 1, 6]} />
    </mesh>
    <mesh position={[0, h + 0.2, 0]} scale={[1, 1 + Math.sin(f * 0.7) * 0.15, 1]} material={psx("#ffb22e", 1)}>
      <coneGeometry args={[0.1, 0.32, 5]} />
    </mesh>
  </group>
);

const Umur: React.FC<SceneProps> = ({ f, d }) => {
  const h = ease(f, 6, d - 10, 0.1, 2.6);
  const pray: Pose = { armL: [-0.9, -0.5, -1.4], armR: [-0.9, -0.5, -1.4], headPitch: 0.15 + Math.sin(f / 9) * 0.04 };
  return (
    <PsxCanvas bg="linear-gradient(#3e8fe8, #a9d6ff)" camera={{ position: [0, 2.1, 7.5], fov: 48, target: [0, 1.4, 0] }}>
      <Clouds f={f} />
      <Floor c="#e8e2d0" />
      <Guy pose={pray} />
      <Candle h={h} x={-1.15} f={f} />
      <Coins h={h} x={1.15} />
      <Box s={[3, 0.04, 0.04]} p={[0, h + 0.5, 0]} c="#ffffff" e={0.6} />
    </PsxCanvas>
  );
};

const Lubang: React.FC<SceneProps> = ({ f, d }) => {
  const x = interpolate(f, [0, d], [-4.2, 3.2], clamp);
  const jumpT = interpolate(x, [-1.3, 1.0], [0, 1], clamp);
  const y = Math.sin(jumpT * Math.PI) * 1.1;
  const air = jumpT > 0 && jumpT < 1;
  const pose: Pose = air
    ? { x, y, yaw: Math.PI / 2, legL: [-0.9, 1.4], legR: [0.5, 0.9], armL: [-2.6, 0.3, -0.2], armR: [-2.6, 0.3, -0.2] }
    : { x, y, yaw: Math.PI / 2, ...walk(f * 0.55), headPitch: x < -1.3 ? interpolate(x, [-2.5, -1.4], [0, 0.5], clamp) : 0 };
  return (
    <PsxCanvas bg="#f1e40e" camera={{ position: [0, 2.4, 8], fov: 42, target: [0, 1, 0] }}>
      <Floor c="#7a5a3a" />
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} material={psx("#060404")}>
        <circleGeometry args={[0.9, 7]} />
      </mesh>
      <Guy pose={pose} />
    </PsxCanvas>
  );
};

const Doors: React.FC<{ z0: number; n: number }> = ({ z0, n }) => (
  <>
    {Array.from({ length: n }, (_, i) => (
      <group key={i} position={[0, 0, z0 - i * 4]}>
        <Box s={[0.3, 3.2, 0.3]} p={[-1.6, 1.6, 0]} c="#f4efe6" />
        <Box s={[0.3, 3.2, 0.3]} p={[1.6, 1.6, 0]} c="#f4efe6" />
        <Box s={[3.5, 0.3, 0.3]} p={[0, 3.2, 0]} c="#f4efe6" />
        <Box s={[1.4, 3, 0.1]} p={[-2.1, 1.5, 0.7]} r={[0, -1.2, 0]} c="#8b4a2b" />
      </group>
    ))}
  </>
);

const slidePose = (f: number): Pose => ({ lean: -0.9, legL: [-1.5, 0], legR: [-1.2, 0.3], armL: [-0.4, 1.3, -0.2], armR: [-2.4, 0.4, -0.3], headPitch: -0.3, y: -0.45 + Math.sin(f) * 0.02 });

const Peluang: React.FC<SceneProps> = ({ f, d, g }) => {
  const z = interpolate(f, [0, d], [6, -14], clamp);
  const huh = Math.exp(-Math.max(0, f - d * 0.82) / 5) * (f > d * 0.82 ? 1 : 0);
  return (
    <PsxCanvas bg="#e3241c" camera={{ position: [2.6 - huh * 1.2, 1.6, z + 4.5 - huh * 2], fov: 50, target: [0, 0.8, z] }}>
      <Floor c="#b9b4aa" size={80} />
      <Doors z0={2} n={6} />
      <Guy pose={{ ...slidePose(g * 0.9), z, yaw: Math.PI }} />
    </PsxCanvas>
  );
};

const Bills: React.FC<{ f: number; n: number; seed: number; color: string; spread?: number }> = ({ f, n, seed, color, spread = 6 }) => {
  const r = useRand(seed, n * 4);
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const y = 6 - ((f * (0.05 + r[i] * 0.04) + r[i + n] * 6) % 7);
        return <Box key={i} s={[0.5, 0.02, 0.25]} p={[(r[i + 2 * n] - 0.5) * spread, y, (r[i + 3 * n] - 0.5) * 4]} r={[f * 0.1 + i, f * 0.07, i]} c={color} />;
      })}
    </>
  );
};

const Uang: React.FC<SceneProps> = ({ f, d, g }) => {
  const x = interpolate(f, [0, d * 0.55], [-5, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
  const arrived = f > d * 0.55;
  const huh = Math.exp(-Math.max(0, f - d * 0.85) / 5) * (f > d * 0.85 ? 1 : 0);
  const pose: Pose = arrived
    ? { x, y: -0.4, yaw: 0.3, lean: -0.2, legL: [-1.5, 0], legR: [-1.4, 0.2], armL: [-2.8, 0.5, 0], armR: [-2.8, 0.5, 0] }
    : { ...slidePose(g), x, yaw: Math.PI / 2 };
  return (
    <PsxCanvas bg="#22c52b" camera={{ position: [0.5, 2.2, 7 - huh * 1.6], fov: 45, target: [0, 1, 0] }}>
      <Floor c="#d9cfb8" />
      <Box s={[9, 4, 0.2]} p={[0, 2, -2.5]} c="#3a6e3f" />
      {[-2.6, -1.8, 1.9, 2.7].map((sx, i) => (
        <group key={i}>
          {Array.from({ length: 3 + i }, (_, k) => (
            <Box key={k} s={[0.7, 0.22, 0.4]} p={[sx, 0.12 + k * 0.23, -1.2 + (i % 2) * 0.5]} c={k % 2 ? "#5fb85f" : "#4aa24c"} />
          ))}
        </group>
      ))}
      <Bills f={f} n={26} seed={9} color="#7fd97a" />
      <Guy pose={pose} />
    </PsxCanvas>
  );
};

const Bill: React.FC<{ c: string; p: [number, number, number]; r: number }> = ({ c, p, r }) => (
  <group position={p} rotation={[0.2, r, 0.1]}>
    <Box s={[1.6, 0.8, 0.05]} c={c} />
    <Box s={[0.5, 0.5, 0.06]} p={[0.35, 0, 0]} c="#ffffff" />
    <Box s={[0.3, 0.3, 0.07]} p={[0.35, 0, 0]} c={c} />
  </group>
);

const Money: React.FC<SceneProps> = ({ f, d }) => {
  const grab = ease(f, d * 0.55, d * 0.75);
  const yeah = [0.42, 0.9].reduce((a, k) => a + (f > d * k ? Math.exp(-(f - d * k) / 4) : 0), 0);
  const shrug = f < d * 0.5 ? Math.abs(Math.sin(f / 6)) : 0;
  const pose: Pose = {
    armL: grab > 0 ? [-1.6 * grab, 1.1, 0] : [-0.2, 0.6 + shrug * 0.4, -1.6],
    armR: grab > 0 ? [-1.6 * grab, 1.1, 0] : [-0.2, 0.6 + shrug * 0.4, -1.6],
    headYaw: Math.sin(f / 7) * 0.4 * (1 - grab),
    y: shrug * 0.05,
  };
  return (
    <PsxCanvas bg="#de3fbf" camera={{ position: [0, 1.9, 7.5 - yeah * 1.1], fov: 44, target: [0, 1.6, 0] }}>
      <Floor c="#f1d2ea" />
      <Guy pose={pose} />
      <Bill c="#e8344a" p={[interpolate(grab, [0, 1], [-1.5, -1.15]), interpolate(grab, [0, 1], [2.25 + Math.sin(f / 8) * 0.15, 1.3]), 0.3]} r={0.4} />
      <Bill c="#3fa65a" p={[interpolate(grab, [0, 1], [1.5, 1.15]), interpolate(grab, [0, 1], [2.25 + Math.cos(f / 8) * 0.15, 1.3]), 0.3]} r={-0.4} />
    </PsxCanvas>
  );
};

const Shoe: React.FC<{ stripes?: boolean }> = ({ stripes }) => (
  <group>
    <Box s={[0.55, 0.32, 1.1]} p={[0, 0.2, 0]} c="#f4f4f0" />
    <Box s={[0.58, 0.1, 1.14]} p={[0, 0.03, 0]} c="#c9a66b" />
    <Box s={[0.45, 0.18, 0.5]} p={[0, 0.42, -0.25]} c="#f4f4f0" />
    {stripes && [-0.15, 0.05, 0.25].map((z) => <Box key={z} s={[0.6, 0.26, 0.07]} p={[0, 0.22, z]} r={[0.5, 0, 0]} c="#111111" />)}
  </group>
);

const JustDoIt: React.FC<SceneProps> = ({ f, d }) => {
  const kick = ease(f, d * 0.5, d * 0.65);
  const fly = Math.max(0, f - d * 0.6);
  const stepL = Math.max(0, Math.sin(f * 0.35)) * 0.4;
  const stepR = Math.max(0, -Math.sin(f * 0.35)) * 0.4;
  return (
    <PsxCanvas bg="#9be61c" camera={{ position: [0.4, 1.1, 4], fov: 50, target: [0, 0.3, 0] }}>
      <Floor c="#4d4d4d" />
      <group position={[-0.45, stepL, (f * 0.03) % 1 - 0.5]}>
        <Shoe />
      </group>
      <group position={[0.45, stepR + kick * 0.3, (f * 0.03 + 0.5) % 1 - 0.5]} rotation={[-kick * 0.5, 0, 0]}>
        <Shoe />
      </group>
      <group position={[1.6 + fly * 0.12, 0 + Math.sin(Math.min(fly, 20) / 20 * Math.PI) * 1.5, -1.2 - fly * 0.05]} rotation={[fly * 0.2, fly * 0.15, 0]}>
        <Shoe stripes />
      </group>
    </PsxCanvas>
  );
};

const Phone: React.FC = () => (
  <group>
    <Box s={[0.6, 1.1, 0.08]} c="#151515" />
    <Box s={[0.5, 0.95, 0.09]} c="#3fb7ff" e={0.5} />
    <Box s={[0.12, 0.12, 0.12]} p={[0.05, 0.12, 0.06]} r={[0, 0, 0.78]} c="#ff3030" />
    <Box s={[0.4, 0.04, 0.1]} p={[0, -0.15, 0.05]} c="#ffffff" />
  </group>
);

const Guide: React.FC<SceneProps> = ({ f, d, g }) => {
  const drop = ease(f, d * 0.15, d * 0.45);
  const beam = ease(f, d * 0.4, d * 0.6);
  const onGod = f > d * 0.84 ? Math.exp(-(f - d * 0.84) / 5) : 0;
  const walking = f > d * 0.6;
  const z = walking ? interpolate(f, [d * 0.6, d], [0, -2.2], clamp) : 0;
  const pose: Pose = walking ? { ...walk(g * 0.5), z, yaw: Math.PI, headPitch: -0.3 } : { headPitch: -0.6 * beam, armR: [-1.4 * (1 - drop), 0.2, -0.6], z };
  return (
    <PsxCanvas bg="linear-gradient(#070b2a, #1c2a6b)" camera={{ position: [1.6, 2.2 + onGod * 0.3, 5.5 - onGod], fov: 48, target: [0, 1.6, -1] }}>
      <Floor c="#20264f" />
      {Array.from({ length: 9 }, (_, i) => (
        <Box key={i} s={[0.8, 0.02, 0.8]} p={[0, 0.02, -1 - i * 1.1]} c="#ffe68a" e={beam * 0.9} />
      ))}
      <group position={[0.45, 1.7 - drop * 3.2, 0.4]} rotation={[drop * 2.5, 0, drop * 1.5]}>
        <Phone />
      </group>
      <mesh position={[0, 5, -3]} rotation={[0.35, 0, 0]} scale={[1, beam, 1]} material={psx("#fff3b0", 1)}>
        <coneGeometry args={[1.4, 10, 6, 1, true]} />
      </mesh>
      <Guy pose={pose} />
    </PsxCanvas>
  );
};

const Scooter: React.FC = () => (
  <group>
    <Box s={[0.35, 0.35, 1.6]} p={[0, 0.45, 0]} c="#e9e9e9" />
    <Box s={[0.3, 0.9, 0.2]} p={[0, 0.9, 0.75]} r={[-0.3, 0, 0]} c="#e9e9e9" />
    <Box s={[0.9, 0.08, 0.08]} p={[0, 1.35, 0.6]} c="#222222" />
    {[-0.65, 0.65].map((z) => (
      <mesh key={z} position={[0, 0.3, z]} rotation={[0, 0, Math.PI / 2]} material={psx("#111111")}>
        <cylinderGeometry args={[0.3, 0.3, 0.2, 8]} />
      </mesh>
    ))}
  </group>
);

const Eta: React.FC<SceneProps> = ({ f, d }) => {
  const arrive = ease(f, d * 0.6, d * 0.8);
  const z = interpolate(f, [0, d * 0.8], [-20, 0], { ...clamp, easing: Easing.out(Easing.quad) });
  const rush = 1 - arrive;
  return (
    <PsxCanvas bg="#0c1a10" camera={{ position: [0.9, 1.9, z + 4.6], fov: 55, target: [0, 1.1, z] }}>
      <Floor c="#2b2f2b" size={120} />
      {Array.from({ length: 16 }, (_, i) => {
        const lz = -i * 3 + ((f * 0.9 * rush) % 3);
        return (
          <group key={i}>
            <Box s={[0.15, 4, 2.6]} p={[-2.6, 2, lz]} c="#2f4d33" />
            <Box s={[0.15, 4, 2.6]} p={[2.6, 2, lz]} c="#2f4d33" />
            <Box s={[0.2, 0.1, 1.6 + rush * 3]} p={[-2.4, 3.4, lz]} c="#e8ffd6" e={1} />
            <Box s={[0.2, 0.1, 1.6 + rush * 3]} p={[2.4, 3.4, lz]} c="#e8ffd6" e={1} />
            <Box s={[0.15, 0.02, 1.2]} p={[0, 0.02, lz]} c="#f2e14c" />
          </group>
        );
      })}
      <group position={[0, 0, -1.8]}>
        <Box s={[0.08, 2.6, 0.08]} p={[1.4, 1.3, 0]} c="#dddddd" />
        <Box s={[0.9, 0.6, 0.04]} p={[1.85, 2.3, 0]} c={(Math.floor(f / 3) % 2) ? "#ffffff" : "#e23b3b"} />
      </group>
      <group position={[0, 0, z]} rotation={[0, 0, -0.05 * rush * Math.sin(f / 3)]}>
        <Scooter />
        <Guy pose={{ y: 0.25, z: -0.35, lean: 0.25, legL: [-1.4, 1.5], legR: [-1.4, 1.5], armL: [-1.3, 0.2, -0.3], armR: [-1.3, 0.2, -0.3], headYaw: arrive * 0.6 }} />
      </group>
    </PsxCanvas>
  );
};

const Temptation: React.FC<{ k: number }> = ({ k }) => {
  if (k === 0) return <Phone />;
  if (k === 1) return <Bill c="#e8344a" p={[0, 0, 0]} r={0} />;
  if (k === 2)
    return (
      <group>
        <Box s={[0.9, 0.5, 0.4]} c="#222233" />
        <Ball rad={0.12} p={[0.25, 0.05, 0.22]} c="#e23b3b" />
        <Ball rad={0.12} p={[-0.25, 0.05, 0.22]} c="#3b6be2" />
      </group>
    );
  return (
    <group>
      <Ball rad={0.45} c="#c9a227" detail={1} />
      <Box s={[0.3, 0.2, 0.3]} p={[0, 0.5, 0]} c="#8a6b1e" />
    </group>
  );
};

const Fight: React.FC<SceneProps> = ({ f, d, g }) => {
  const hits = [0.18, 0.4, 0.62, 0.82].map((k) => d * k);
  const punchSide = hits.findIndex((h) => f >= h && f < h + 6);
  const jab = (side: number) => (punchSide >= 0 && punchSide % 2 === side ? Math.sin(((f - hits[punchSide]) / 6) * Math.PI) : 0);
  const pose: Pose = {
    lean: 0.15,
    y: Math.abs(Math.sin(g * 0.3)) * 0.05,
    armL: [-1.3 - jab(0) * 0.3, 0.25, -1.8 + jab(0) * 1.8],
    armR: [-1.3 - jab(1) * 0.3, 0.25, -1.8 + jab(1) * 1.8],
    legL: [0.3, 0.2],
    legR: [-0.3, 0.2],
  };
  return (
    <PsxCanvas bg="#ff7a12" camera={{ position: [0, 2, 5], fov: 44, target: [0, 1.5, 0] }}>
      <Floor c="#3a2a22" />
      <Guy pose={pose} />
      {[0, 1, 2, 3].map((k) => {
        const hitF = hits[k];
        const a = f * 0.04 + (k * Math.PI) / 2;
        const gone = Math.max(0, f - hitF);
        const near = interpolate(f, [hitF - 12, hitF], [2.2, 0.9], clamp);
        const dir = k % 2 ? 1 : -1;
        return (
          <group key={k} position={[Math.cos(a) * near + dir * gone * 0.25, 1.5 + Math.sin(a) * 0.5 + gone * 0.08, 0.8 - gone * 0.3]} rotation={[gone * 0.3, a, gone * 0.2]} scale={gone > 0 ? Math.max(0, 1 - gone / 25) : 0.8}>
            <Temptation k={k} />
          </group>
        );
      })}
    </PsxCanvas>
  );
};

const Survive: React.FC<SceneProps> = ({ f, d }) => {
  const climb = ease(f, 0, d * 0.5);
  const raise = ease(f, d * 0.45, d * 0.65);
  const sun = ease(f, 0, d, -1.5, 3.2);
  const pose: Pose = {
    y: 2 * climb,
    z: -1.2 + 1.2 * climb,
    armR: [-2.9 * raise, 0.25, 0],
    armL: [-0.4, 0.3, -0.4],
    headPitch: -0.2 * raise,
  };
  return (
    <PsxCanvas bg="linear-gradient(#ff8a3d, #ffd36b 55%, #ffe9a8)" camera={{ position: [0, 3.2, 9], fov: 46, target: [0, 2.6, 0] }}>
      <Ball rad={1.4} p={[2.2, sun, -8]} c="#fff2a6" e={1} />
      <mesh position={[0, 0, 0]} material={psx("#5d7d3a")}>
        <coneGeometry args={[3.2, 2.05, 6]} />
      </mesh>
      <mesh position={[-4, -0.3, -3]} material={psx("#7c6a4a")}>
        <coneGeometry args={[3, 3.5, 5]} />
      </mesh>
      <mesh position={[4.5, -0.3, -4]} material={psx("#6d5d40")}>
        <coneGeometry args={[3.4, 4, 5]} />
      </mesh>
      <group position={[0, 1.02, 0]}>
        <Guy pose={pose}>
          <group position={[0.38, 1.42, 0]} rotation={[-2.9 * raise, 0, 0.25]}>
            <mesh position={[0, -0.98, 0]} rotation={[Math.PI, 0, 0]} scale={raise} material={psx("#ff5a1f", 1)}>
              <coneGeometry args={[0.16, 0.5 + Math.sin(f * 0.8) * 0.08, 5]} />
            </mesh>
          </group>
        </Guy>
      </group>
    </PsxCanvas>
  );
};

export const LINES: { scene: React.FC<SceneProps>; from: number; to: number }[] = [
  { scene: Umur, from: 0, to: 105 },
  { scene: Lubang, from: 105, to: 192 },
  { scene: Peluang, from: 192, to: 276 },
  { scene: Uang, from: 276, to: 375 },
  { scene: Money, from: 375, to: 468 },
  { scene: JustDoIt, from: 468, to: 555 },
  { scene: Guide, from: 555, to: 644 },
  { scene: Eta, from: 644, to: 741 },
  { scene: Fight, from: 741, to: 825 },
  { scene: Survive, from: 825, to: SAMA_FRAMES },
];


export type Move = { top: number; dx: number; dy: number; s0: number; rot: number; color: string; drift: number; hop?: boolean; shake?: boolean };
const MOVES: Move[] = [
  { top: 250, dx: 0, dy: 90, s0: 1, rot: 0, color: "#fff7e6", drift: 0 },
  { top: 1420, dx: 0, dy: -110, s0: 1, rot: 0, color: "#ffffff", drift: 0, hop: true },
  { top: 820, dx: 180, dy: 0, s0: 1, rot: 0, color: "#ffffff", drift: -1 },
  { top: 260, dx: -180, dy: 0, s0: 1, rot: 0, color: "#fff6c9", drift: 1 },
  { top: 300, dx: 0, dy: 0, s0: 2.2, rot: 0.2, color: "#ffffff", drift: 0 },
  { top: 1500, dx: 0, dy: 0, s0: 0.2, rot: 0, color: "#ffffff", drift: 0 },
  { top: 180, dx: 0, dy: -140, s0: 1, rot: 0, color: "#fff3b0", drift: 0 },
  { top: 1480, dx: 0, dy: 0, s0: 0.05, rot: 0, color: "#ffffff", drift: 0 },
  { top: 300, dx: 0, dy: 0, s0: 2.6, rot: -0.25, color: "#ffffff", drift: 0, shake: true },
  { top: 1300, dx: 0, dy: 140, s0: 1, rot: 0, color: "#fffaf0", drift: -1.5 },
];

export const useLyrics = (file: string) => {
  const [lines, setLines] = useState<string[]>([]);
  const [handle] = useState(() => delayRender("lyrics"));
  useEffect(() => {
    fetch(staticFile(file))
      .then((r) => (r.ok ? r.text() : ""))
      .catch(() => "")
      .then((t) => {
        setLines(t.split("\n").map((l) => l.trim()).filter(Boolean));
        continueRender(handle);
      });
  }, [handle]);
  return lines;
};

export const Lyric: React.FC<{ text: string; m: Move; d: number; times?: number[] }> = ({ text, m, d, times }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.split(/\s+/);
  const span = d * 0.7;
  const out = interpolate(f, [d - 6, d], [1, 0], clamp);
  return (
    <div
      style={{
        position: "absolute",
        top: m.top + m.drift * f,
        left: 60,
        right: 60,
        textAlign: "center",
        fontFamily: "'Apple Garamond', Garamond, Georgia, serif",
        fontSize: 96,
        lineHeight: 1.02,
        letterSpacing: -1,
        color: m.color,
        textShadow: "3px 3px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 0 6px 18px rgba(0,0,0,0.5)",
        opacity: out,
      }}
    >
      {words.map((w, k) => {
        const at = times ? times[k] ?? 0 : (k / Math.max(1, words.length)) * span;
        const p = spring({ frame: f - at, fps, config: times ? { damping: 20, stiffness: 520, mass: 0.5 } : { damping: 15, stiffness: 170 } });
        const hop = m.hop ? Math.sin(Math.min(1, Math.max(0, (f - at) / 10)) * Math.PI) * -28 : 0;
        const shake = m.shake && f - at < 8 && f >= at ? (((f * 7) % 5) - 2) * 6 : 0;
        return (
          <span
            key={k}
            style={{
              display: "inline-block",
              marginRight: 22,
              opacity: f < at ? 0 : 1,
              transform: `translate(${(1 - p) * m.dx + shake}px, ${(1 - p) * m.dy + hop}px) scale(${m.s0 + (1 - m.s0) * p}) rotate(${(1 - p) * m.rot}rad)`,
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};

const Shot: React.FC<{ scene: React.FC<SceneProps>; d: number }> = ({ scene: Scene, d }) => {
  const f = useCurrentFrame();
  const g = useCurrentFrame();
  const bump = loud(f) * 0.04;
  return (
    <AbsoluteFill style={{ transform: `scale(${1 + bump})` }}>
      <Scene f={Math.floor(f / 2) * 2} d={d} g={Math.floor(g / 2) * 2} />
    </AbsoluteFill>
  );
};

export const SamaPanjang: React.FC = () => {
  const lyrics = useLyrics("sama-lyrics.txt");
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {LINES.map(({ scene, from, to }, i) => (
        <Sequence key={i} from={from} durationInFrames={to - from}>
          <Shot scene={scene} d={to - from} />
          {lyrics[i] ? <Lyric text={lyrics[i]} m={MOVES[i]} d={to - from} /> : null}
        </Sequence>
      ))}
      <Audio src={staticFile("sama-panjang.m4a")} />
    </AbsoluteFill>
  );
};
