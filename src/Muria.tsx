import * as THREE from "three";
import { AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Ball, Box, Cyl, Guy, Outfit, Pose, PsxCanvas, psx } from "./Psx";
import { Lyric, Move, useLyrics } from "./SamaPanjang";
import { clamp, ease, walk } from "./DiskoNeraka";
import { Burst, Cam, handPos, pp, Shards, Stick, V3, wide } from "./ThreePoint";
import ENV from "./muriaEnv.json";
import WORDS from "./muriaWords.json";

export const MURIA_FRAMES = ENV.env.length;
const FPS = 30;
const END = MURIA_FRAMES / FPS;
type SceneProps = { f: number; d: number; t: number };

const PAL = ["#f2c14e", "#e86a5a", "#5fb6d9", "#8fd07a", "#f29bb5", "#f6f1e7", "#f08a3c", "#b28ad9", "#4fc1a6"];
const SKINS = ["#a06d50", "#c48d68", "#8a5a3c", "#b47e5e", "#d9a882", "#7a4e34"];

const MURIA: Outfit = { hair: "slick", glasses: "round", goatee: true, earring: "#d6d9de", skin: "#a8714f", top: "#17171a", topTex: "noise", short: true, pants: "#26334d", pantsTex: "denim", baggy: true, shoe: "#c98a3a", sole: "#6b4a2a" };
const YOUNG: Outfit = { ...MURIA, glasses: "none", goatee: false, earring: undefined, top: "#f2efe6", baggy: false };
const TEACHER: Outfit = { hair: "slick", glasses: "rect", skin: "#94654a", top: "#d9cfb6", topTex: "noise", pants: "#4e4538", shoe: "#2a2420", sole: "#1a1614" };
const CREW_A: Outfit = { hair: "mop", cap: "#f2efe6", glasses: "none", skin: "#8a5a3c", top: "#2f55b0", topTex: "noise", short: true, pants: "#18181c", baggy: true, shoe: "#f2f2ee", sole: "#2a2a2c" };
const CREW_B: Outfit = { hair: "curls", glasses: "shades", skin: "#c48d68", top: "#f2efe6", topTex: "noise", short: true, pants: "#2b3140", pantsTex: "denim", baggy: true, shoe: "#141416", sole: "#2a2a2c" };
const folk = (i: number): Outfit => ({
  hair: (["slick", "mop", "curls", "long"] as const)[i % 4],
  cap: i % 5 === 1 ? "#e86a5a" : undefined,
  glasses: i % 6 === 2 ? "round" : "none",
  skin: SKINS[i % 6],
  top: PAL[(i * 3 + 1) % PAL.length],
  topTex: "noise",
  short: i % 2 === 0,
  pants: ["#26334d", "#3a3a34", "#6b6650", "#efe9dc"][i % 4],
  pantsTex: i % 2 ? "denim" : "noise",
  baggy: i % 3 === 0,
  shoe: "#2a2420",
  sole: "#f2f2ee",
});

const DAY = ["#4aa8ea", "#a6dbf6", "#eaf7fb"];
const DAWN = ["#86aee0", "#f7c79f", "#fff1dc"];
const GOLD = ["#f39a55", "#ffcf96", "#fff0d4"];
const RED = ["#9c2236", "#ec6644", "#ffb676"];
const GREY = ["#8e99a2", "#bcc4c9", "#dde1e3"];
const mixC = (a: string, b: string, k: number) => {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return "#" + [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k).toString(16).padStart(2, "0")).join("");
};
const sky = (a: string[], b = a, k = 0) => {
  const c = a.map((x, i) => mixC(x, b[i], k));
  return `linear-gradient(${c[0]}, ${c[1]} 55%, ${c[2]})`;
};

const LOOK = "saturate(1.15) contrast(1.08) brightness(1.06)";
const SUNNY = "linear-gradient(rgba(255,225,170,0.35), rgba(255,180,120,0.2))";
const DUSK = "linear-gradient(rgba(255,150,110,0.4), rgba(170,60,60,0.3))";
const OUT: [number, number] = [30, 160];

const rnd = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const STAND: Pose = { armL: [0, 0.1, 0], armR: [0, 0.1, 0] };
const HOLD: V3 = [-0.95, -0.2, -1.05];
const SIT_EDGE: Pose = { y: -0.77, legL: [-1.5, 1.5], legR: [-1.5, 1.5], armL: [0.35, 0.25, 0], armR: [0.35, 0.25, 0] };
const SIT_CHAIR: Pose = { y: -0.35, legL: [-1.5, 1.5], legR: [-1.5, 1.5] };
const KNEEL: Pose = { y: -0.38, legL: [0.1, 1.55], legR: [-1.5, 1.5] };

const CAPS = (() => {
  const r = rnd(7);
  return Array.from({ length: 36 }, () => [(r() - 0.5) * 70, -4 - r() * 70] as [number, number]);
})();

const Sea: React.FC<{ f: number; y?: number; c?: string }> = ({ f, y = -0.3, c = "#22b4c6" }) => (
  <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, -40]} material={psx(c, 0.12, "noise", 60)}>
      <planeGeometry args={[260, 220]} />
    </mesh>
    {CAPS.map(([x, z], i) => (
      <Box key={i} s={[1.3, 0.03, 0.12]} p={[x + Math.sin(f * 0.04 + i) * 0.6, y + 0.02, z]} c="#e8fbff" e={0.3} />
    ))}
  </>
);

const Peak: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <Ball rad={1} s={[3.2, 7, 3.2]} p={[0, 4, 0]} c="#6e7f67" />
    <Ball rad={1} s={[3.6, 2.4, 3.6]} p={[0, 0.6, 0]} c="#4f8a45" />
  </group>
);

const Sun: React.FC<{ p: V3; r?: number; c?: string }> = ({ p, r = 4, c = "#fff3c0" }) => (
  <mesh position={p} material={psx(c, 1)}>
    <sphereGeometry args={[r, 14, 10]} />
  </mesh>
);

const Boat: React.FC<{ p: V3; f: number; k?: number; s?: number; c?: string }> = ({ p, f, k = 0, s = 1, c = "#2f6fb0" }) => (
  <group position={[p[0], p[1] + Math.sin(f * 0.08 + k) * 0.06, p[2]]} rotation={[0, k, Math.sin(f * 0.07 + k) * 0.05]} scale={s}>
    <Box s={[1.1, 0.36, 2.6]} p={[0, 0.18, 0]} c="#8a5a36" />
    <Box s={[1.14, 0.1, 2.64]} p={[0, 0.3, 0]} c={c} />
    <Box s={[0.9, 0.04, 2.3]} p={[0, 0.34, 0]} c="#6b4428" />
    <Box s={[0.9, 0.06, 0.2]} p={[0, 0.38, 0.4]} c="#a87a50" />
  </group>
);

const Bay: React.FC<{ f: number; y?: number; sea?: string }> = ({ f, y = -0.3, sea }) => (
  <>
    <Sea f={f} y={y} c={sea} />
    <Peak p={[-18, y, -58]} s={1.7} />
    <Peak p={[-7, y, -74]} s={1} />
    <Peak p={[24, y, -66]} s={1.3} />
    <Boat p={[-6, y, -18]} f={f} k={0.4} />
    <Boat p={[5, y, -26]} f={f} k={2.1} c="#e86a5a" />
    <Boat p={[12, y, -14]} f={f} k={4} c="#f2c14e" />
  </>
);

const HOUSES = (() => {
  const r = rnd(29);
  const out: { x: number; y: number; z: number; w: number; h: number; c: string; win: number }[] = [];
  for (let row = 0; row < 5; row++)
    for (let col = 0; col < 8 - row; col++) {
      const x = (col - (7 - row) / 2) * 1.3 + (r() - 0.5) * 0.3;
      out.push({ x, y: row * 0.95 + (r() - 0.5) * 0.2, z: -row * 1.05, w: 1.0 + r() * 0.35, h: 0.85 + r() * 0.45, c: PAL[Math.floor(r() * PAL.length)], win: (r() - 0.5) * 0.4 });
    }
  return out;
})();

const Houses: React.FC<{ p: V3; s?: number; r?: number; t?: number; bloom?: number }> = ({ p, s = 1, r = 0, t = 0, bloom }) => (
  <group position={p} scale={s} rotation={[0, r, 0]}>
    <Ball rad={1} s={[6.5, 4.4, 4.5]} p={[0, -0.6, -3]} c="#5f9a48" />
    {HOUSES.map((h, i) => {
      const fl = bloom === undefined ? 0 : pp(t, bloom + 0.25 + Math.abs(h.x) * 0.04 + h.y * 0.05, 0.2);
      return (
        <group key={i} position={[h.x, h.y, h.z]}>
          <Box s={[h.w, h.h, 1.1]} p={[0, h.h / 2, 0]} c={h.c} />
          <Box s={[0.26, 0.3, 0.04]} p={[h.win, h.h * 0.55, 0.56]} c="#2a3440" />
          <Box s={[h.w + 0.08, 0.08, 1.18]} p={[0, h.h, 0]} c="#d8d2c4" />
          {fl > 0 ? (
            <group position={[0, h.h + 0.08, 0.3]} scale={fl}>
              <Ball rad={0.16} p={[-0.25, 0.08, 0]} c={PAL[(i + 4) % PAL.length]} e={0.25} />
              <Ball rad={0.14} p={[0.2, 0.06, -0.1]} c="#f29bb5" e={0.25} />
              <Ball rad={0.12} p={[0, 0.1, 0.2]} c="#fff1a0" e={0.25} />
            </group>
          ) : null}
        </group>
      );
    })}
  </group>
);

const Palm: React.FC<{ p: V3; s?: number; f: number; k?: number }> = ({ p, s = 1, f, k = 0 }) => (
  <group position={p} scale={s} rotation={[0, k, 0]}>
    {[0, 1, 2, 3, 4].map((i) => (
      <Cyl key={i} top={0.1} bot={0.13} h={0.78} p={[i * i * 0.035, 0.37 + i * 0.72, 0]} r={[0, 0, -0.07 * i]} c="#8a6a48" />
    ))}
    <group position={[0.6, 3.6, 0]} rotation={[0, 0, Math.sin(f * 0.06 + k) * 0.07]}>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <group key={i} rotation={[0, i * 0.9, 0]}>
          <Box s={[1.7, 0.04, 0.34]} p={[0.78, -0.28, 0]} r={[0, 0, -0.42]} c={i % 2 ? "#3f9a3a" : "#55b048"} />
        </group>
      ))}
      <Ball rad={0.18} c="#6b4a2a" />
    </group>
  </group>
);

const Gull: React.FC<{ p: V3; f: number; k?: number; s?: number; yaw?: number }> = ({ p, f, k = 0, s = 1, yaw = 0 }) => {
  const w = Math.sin(f * 0.55 + k) * 0.55;
  return (
    <group position={p} scale={s} rotation={[0, yaw, 0]}>
      <Box s={[0.12, 0.1, 0.32]} c="#f6f6f2" />
      <group rotation={[0, 0, w]}>
        <Box s={[0.42, 0.02, 0.15]} p={[-0.22, 0, 0]} c="#e2e2dc" />
      </group>
      <group rotation={[0, 0, -w]}>
        <Box s={[0.42, 0.02, 0.15]} p={[0.22, 0, 0]} c="#e2e2dc" />
      </group>
    </group>
  );
};

const Page: React.FC<{ p: V3; r?: V3; s?: number }> = ({ p, r = [0, 0, 0], s = 1 }) => (
  <group position={p} rotation={r} scale={s}>
    <Box s={[0.24, 0.32, 0.01]} c="#fbf8ef" e={0.15} />
    {[0.08, 0.02, -0.04, -0.1].map((y) => (
      <Box key={y} s={[0.16, 0.012, 0.012]} p={[0, y, 0.008]} c="#3a4050" />
    ))}
  </group>
);

const Pen: React.FC<{ p: V3; r?: V3; s?: number }> = ({ p, r = [0, 0, 0], s = 1 }) => (
  <group position={p} rotation={r} scale={s}>
    <Cyl top={0.018} bot={0.018} h={0.28} p={[0, 0.06, 0]} c="#141416" />
    <Cyl top={0.018} bot={0.002} h={0.06} p={[0, -0.11, 0]} c="#e8bf45" />
  </group>
);

const Book: React.FC<{ p: V3; r?: V3; s?: number }> = ({ p, r = [0, 0, 0], s = 1 }) => (
  <group position={p} rotation={r} scale={s}>
    <Box s={[0.34, 0.06, 0.26]} c="#b8352c" />
    <Box s={[0.32, 0.05, 0.24]} p={[0.01, 0, 0]} c="#fbf8ef" />
  </group>
);

const HILL_R = 16;
const hillY = (x: number, z: number) => 4 * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / (HILL_R * HILL_R))) - 4;
const Hill: React.FC = () => (
  <mesh position={[0, -4, 0]} scale={[HILL_R, 4, HILL_R]} material={psx("#6dbb4c", 0, "ground", 8)} receiveShadow>
    <sphereGeometry args={[1, 28, 14]} />
  </mesh>
);
const GRASS = (() => {
  const r = rnd(13);
  return Array.from({ length: 90 }, () => [(r() - 0.5) * 9, (r() - 0.5) * 9, 0.25 + r() * 0.3, r()] as [number, number, number, number]);
})();
const Grass: React.FC<{ f: number; grow?: number; wind?: number }> = ({ f, grow = 0, wind = 0.08 }) => (
  <>
    {GRASS.map(([x, z, h, k], i) => {
      const near = Math.hypot(x, z + 0.9) < 2.2 ? grow * 3.2 : grow * 0.6;
      const hh = h * (1 + near);
      return (
        <mesh key={i} position={[x, hillY(x, z) + hh / 2, z]} rotation={[0, k * 3, Math.sin(f * 0.12 + x * 0.8) * wind]} material={psx(k > 0.5 ? "#4f9a3a" : "#7cc858")}>
          <coneGeometry args={[0.07 + near * 0.02, hh, 4]} />
        </mesh>
      );
    })}
  </>
);

const Intro: React.FC<SceneProps> = ({ f, t }) => {
  const bg = sky(DAWN, GOLD, ease(t, 0, 7) * 0.5);
  if (t < 3.5) {
    const cam: Cam = { position: [-3 + t * 0.7, 7.5 - t * 0.3, 13], fov: 55, target: [0, 2, -26] };
    return (
      <PsxCanvas bg={bg} camera={cam} fog={OUT} light={1.1} grade={LOOK} tint={SUNNY}>
        <Bay f={f} />
        <Houses p={[-13, -0.3, -4]} r={0.6} s={1.2} />
        <Houses p={[15, -0.3, -12]} r={-0.7} s={1.4} />
        <Sun p={[5, 3 + t * 0.9, -95]} r={6} />
        {[0, 1, 2, 3, 4].map((i) => (
          <Gull key={i} p={[-6 + i * 2.5 + t * 1.2, 4 + (i % 2) * 0.8, -4 - i * 2]} f={f} k={i} s={1.4} yaw={-Math.PI / 2} />
        ))}
      </PsxCanvas>
    );
  }
  const cam = wide({ position: [1.5, 2.3, 4.6 - (t - 3.5) * 0.18], fov: 50, target: [0, 1.0, -0.6] });
  return (
    <PsxCanvas bg={bg} camera={cam} fog={OUT} light={1.1} grade={LOOK} tint={SUNNY}>
      <Box s={[6, 0.3, 7]} p={[0, -0.15, 3.2]} c="#d9cbb0" t="ground" />
      <Box s={[0.2, 0.5, 7]} p={[-3, 0.25, 3.2]} c="#e86a5a" />
      <Stick a={[-2.6, 1.95, 2.6]} b={[2.6, 1.95, 1.6]} c="#3a3a3a" r={0.01} />
      {[-2.4, -1.7, -1.0].map((x, i) => (
        <group key={x} position={[x, 1.93, 2.6 - (x + 2.6) * 0.19]} rotation={[Math.sin(f * 0.15 + i) * 0.25, 0, 0]}>
          <Box s={[0.6, 0.7, 0.02]} p={[0, -0.36, 0]} c={PAL[i * 2]} />
        </group>
      ))}
      <Guy o={MURIA} pose={{ ...SIT_EDGE, z: -0.15, yaw: Math.PI, headPitch: 0.1, headYaw: Math.sin(t * 0.6) * 0.15 }} />
      <Houses p={[-4, -9, -10]} s={1.3} r={0.3} />
      <Houses p={[7, -10, -16]} s={1.3} r={-0.4} />
      <Bay f={f} y={-10} />
      <Sun p={[4, 4 + t * 0.6, -95]} r={6} />
      {[0, 1, 2].map((i) => (
        <Gull key={i} p={[-5 + (t - 3.5) * 1.5 + i * 1.7, 2.5 + i * 0.4, -6 - i * 1.5]} f={f} k={i * 2} yaw={-Math.PI / 2} />
      ))}
    </PsxCanvas>
  );
};

const PastureWorld: React.FC<{ f: number; grow?: number; wind?: number }> = ({ f, grow, wind }) => (
  <>
    <Hill />
    <Grass f={f} grow={grow} wind={wind} />
    <Bay f={f} y={-3.9} />
    <Houses p={[9, -3.9, -20]} s={1.4} r={-0.3} />
    <Houses p={[-11, -3.9, -24]} s={1.2} r={0.4} />
  </>
);

const Pastura: React.FC<SceneProps> = ({ f, t }) => {
  const lie = ease(t, 8.3, 9.0);
  const grow = ease(t, 9.3, 9.95);
  const bg = sky(DAY);
  const cam: Cam =
    t >= 10.1
      ? { position: [-9 + (t - 10.1) * 0.8, 5, 15], fov: 50, target: [0, -0.5, -10] }
      : t >= 9.3
        ? { position: [2.4, 0.35, 1.2], fov: 50, target: [0, 0.3, -0.9] }
        : t >= 8.3
          ? wide({ position: [0.5, 6, 0.2 - (t - 8.3) * 0.3], fov: 46, target: [0, 0.2, -0.9] })
          : wide({ position: [1.3, 1.6, 6], fov: 48, target: [0, 1.15, 0] });
  return (
    <PsxCanvas bg={bg} camera={cam} fog={OUT} light={1.12} grade={LOOK} tint={SUNNY}>
      <PastureWorld f={f} grow={grow} />
      <group position={[0, 0.12 * lie, 0]} rotation={[(-lie * Math.PI) / 2, 0, 0]}>
        <Guy o={MURIA} pose={{ armL: [0, 0.15 + lie * 1.1, 0], armR: [0, 0.15 + lie * 1.1, 0], headPitch: -0.25 * (1 - lie) }} />
      </group>
      <Sun p={[-20, 30, -90]} r={5} />
    </PsxCanvas>
  );
};

const SIT_GRASS: Pose = { y: -0.6, legL: [-1.4, 0.35], legR: [-1.4, 0.5], armL: HOLD, armR: HOLD };
const PAGES = 9;
const pageAt = (i: number, t: number, base: V3): { p: V3; r: V3 } | null => {
  const at = 10.8 + i * 0.09;
  const dt = t - at;
  if (dt < 0) return null;
  if (t < 12.1) return { p: [base[0] + dt * 2.2 + Math.sin(dt * 4 + i) * 0.2, base[1] + dt * 1.1 + Math.sin(dt * 3 + i * 2) * 0.25, base[2] - dt * 0.6], r: [dt * 4 + i, dt * 3, dt * 2] };
  const s = t - 12.1;
  const a = i * 0.7 + s * 3;
  const rad = 1.2 + i * 0.12 + s * 0.6;
  return { p: [Math.cos(a) * rad, 1.6 + s * 3.5 + i * 0.25, -1 + Math.sin(a) * rad], r: [a, s * 3, i] };
};

const Angin: React.FC<SceneProps> = ({ f, t }) => {
  const pose = SIT_GRASS;
  const hl = handPos(-1, HOLD, pose);
  const hr = handPos(1, HOLD, pose);
  const book: V3 = [(hl[0] + hr[0]) / 2, (hl[1] + hr[1]) / 2 + 0.04, (hl[2] + hr[2]) / 2];
  const bg = sky(DAY);
  if (t >= 12.7) {
    const k = ease(t, 12.7, 13.0);
    const cam: Cam = { position: [4.5, 1.4, 8], fov: 50, target: [0, 0.8, 0] };
    return (
      <PsxCanvas bg={bg} camera={cam} fog={OUT} light={1.12} grade={LOOK} tint={SUNNY}>
        <Bay f={f} y={0} />
        {[[-1.4, 0.4, 0.6, 1.0], [0.2, 0.5, 0.2, 1.3], [1.6, 0.3, 0.8, 0.9], [-0.4, 0.2, 1.8, 0.8], [2.6, 0.2, 2.0, 0.7]].map(([x, y, z, s], i) => (
          <Ball key={i} rad={s} p={[x, y, z]} s={[1.2, 0.8, 1]} c={i % 2 ? "#7d8580" : "#8f9790"} />
        ))}
        <Box s={[8, 2.2 * k, 1.4]} p={[0, -0.2 + k * 0.9, -2.2 + k * 1.2]} c="#2fbccc" e={0.15} />
        {Array.from({ length: 22 }, (_, i) => {
          const a = (i / 22) * Math.PI;
          const dt = Math.max(0, t - 12.8 - (i % 5) * 0.02);
          return dt <= 0 ? null : (
            <Ball key={i} rad={0.22 + (i % 3) * 0.1} p={[Math.cos(a) * 3 * (0.4 + dt), 0.8 + Math.sin(a) * 4 * dt - 6 * dt * dt + 0.6, 0.6 + dt * 2.5]} c="#f4feff" e={0.4} />
          );
        })}
      </PsxCanvas>
    );
  }
  const cam: Cam =
    t >= 12.1
      ? { position: [2.4, 0.6, 1.6], fov: 60, target: [-0.6, 3.4, -2] }
      : t >= 11.4
        ? wide({ position: [-3.8, 1.0, 3.0], fov: 50, target: [0, 1.0, -0.3] })
        : wide({ position: [2.3, 1.3, 4.6], fov: 48, target: [0, 0.8, 0] });
  return (
    <PsxCanvas bg={bg} camera={cam} fog={OUT} light={1.12} grade={LOOK} tint={SUNNY}>
      <PastureWorld f={f} wind={0.22} />
      <Guy o={MURIA} pose={{ ...pose, headPitch: t >= 12.1 ? -0.5 : -0.1, headYaw: t >= 11.4 ? 0.5 : 0.2 }} />
      <Book p={book} r={[0.3, 0, 0]} />
      {Array.from({ length: PAGES }, (_, i) => {
        const q = pageAt(i, t, book);
        return q ? <Page key={i} p={q.p} r={q.r} /> : null;
      })}
      {Array.from({ length: 8 }, (_, i) => {
        const dt = Math.max(0, t - 11.4 - i * 0.05);
        return <Gull key={`g${i}`} p={[-3 + i * 0.9 + dt * 0.6, hillY(-3 + i * 0.9, -3) + 0.1 + dt * (1.8 + (i % 3) * 0.4), -3 - (i % 3) - dt * 1.5]} f={dt > 0 ? f : 0} k={i} yaw={Math.PI} />;
      })}
    </PsxCanvas>
  );
};

const WAVE_STRIPES = (() =>
  Array.from({ length: 10 }, (_, row) =>
    Array.from({ length: 22 }, (_, j) => {
      const x = -11 + j;
      return [x, row * 1.1 - 4 + Math.sin(x * 0.9 + row * 0.4) * 0.35, Math.cos(x * 0.9 + row * 0.4) * 0.35 * 0.9] as V3;
    }),
  ).flat())();
const Promenade: React.FC<{ f: number; sea?: string }> = ({ f, sea }) => (
  <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 2]} material={psx("#f4efe4", 0, "ground", 6)} receiveShadow>
      <planeGeometry args={[26, 12]} />
    </mesh>
    {WAVE_STRIPES.map(([x, z, s], i) => (
      <Box key={i} s={[1.05, 0.012, 0.16]} p={[x, 0.006, z + 2]} r={[0, -Math.atan(s), 0]} c="#1c1c20" />
    ))}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, -9]} material={psx("#f1dfb4", 0, "ground", 10)}>
      <planeGeometry args={[60, 14]} />
    </mesh>
    <Box s={[26, 0.08, 0.08]} p={[0, 1.0, -3.9]} c="#e8e4da" />
    {Array.from({ length: 14 }, (_, i) => (
      <Box key={i} s={[0.08, 1.0, 0.08]} p={[-12 + i * 1.85, 0.5, -3.9]} c="#e8e4da" />
    ))}
    <Palm p={[-3.6, 0, -2.4]} f={f} s={1.1} />
    <Palm p={[4.2, 0, -2.8]} f={f} k={2} s={1.2} />
    <Palm p={[-9, 0, -2.8]} f={f} k={4} />
    <Bay f={f} y={-0.4} sea={sea} />
    <Houses p={[16, -0.4, -12]} r={-0.8} s={1.4} />
  </>
);

const Rewind: React.FC<SceneProps> = ({ f, t }) => {
  if (t < 14.1) {
    const back = 13.2 - (t - 13.2) * 2.2;
    const bar = ((t - 13.2) * 2600) % 2100 - 100;
    return (
      <AbsoluteFill>
        <AbsoluteFill style={{ filter: "saturate(0.75) contrast(1.15) hue-rotate(-8deg)", transform: `translateX(${Math.sin(f * 1.7) * 6}px)` }}>
          <Angin f={Math.round(back * FPS)} d={0} t={back} />
        </AbsoluteFill>
        <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.07) 0 3px, transparent 3px 11px)" }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: bar, height: 70, background: "rgba(255,255,255,0.28)", filter: "blur(6px)" }} />
        <div style={{ position: "absolute", top: 1660, left: 80, fontFamily: "Menlo, monospace", fontSize: 72, color: "#ffffff", textShadow: "3px 3px 0 #000", opacity: f % 16 < 10 ? 1 : 0 }}>◀◀</div>
      </AbsoluteFill>
    );
  }
  const red = ease(t, 14.5, 15.3);
  const bg = sky(GOLD, RED, red);
  const cam = wide({ position: [3.4 - (t - 14.1) * 0.3, 1.75, -1.6], fov: 50, target: [0, 1.35, -3.35] });
  return (
    <PsxCanvas bg={bg} camera={cam} fog={OUT} light={1.1 - red * 0.15} grade={LOOK} tint={red > 0.3 ? DUSK : SUNNY}>
      <Promenade f={f} sea={mixC("#22b4c6", "#c46a5c", red)} />
      <Guy o={MURIA} pose={{ z: -3.35, yaw: Math.PI, armL: [-1.25, 0.05, -0.35], armR: [-1.25, 0.05, -0.35], headPitch: -0.1 + red * 0.15 }} />
      <Sun p={[-6, 9 - red * 8.5, -90]} r={6} c={mixC("#fff3c0", "#ff8a4a", red)} />
    </PsxCanvas>
  );
};

const Room: React.FC<{ f: number; wall?: string; outside: React.ReactNode }> = ({ wall = "#5fa8a0", outside }) => (
  <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} material={psx("#a87a50", 0, "ground", 4)} receiveShadow>
      <planeGeometry args={[8, 8]} />
    </mesh>
    <Box s={[1.6, 3.2, 0.2]} p={[-1.7, 1.6, -2]} c={wall} />
    <Box s={[1.6, 3.2, 0.2]} p={[1.7, 1.6, -2]} c={wall} />
    <Box s={[1.8, 1.0, 0.2]} p={[0, 0.5, -2]} c={wall} />
    <Box s={[1.8, 0.8, 0.2]} p={[0, 2.8, -2]} c={wall} />
    <Box s={[1.9, 0.08, 0.3]} p={[0, 1.02, -1.95]} c="#f2efe6" />
    <Box s={[0.2, 3.2, 6]} p={[-2.5, 1.6, 1]} c={wall} />
    {outside}
  </>
);

const CRUMPLES: V3[] = [[0.9, 0.08, 0.5], [-0.7, 0.08, 0.8], [1.2, 0.08, -0.3], [-1.1, 0.08, -0.1], [0.5, 0.08, 1.1], [-0.3, 0.08, 1.3]];

const Pena: React.FC<SceneProps> = ({ f, t }) => {
  const strike = Math.max(0, Math.sin(Math.min(1, Math.max(0, (t - 16.1) / 0.25)) * Math.PI));
  const write = Math.sin(f * 1.7) * 0.1;
  const armR: V3 = [-1.05 - strike * 0.6 + write, -0.15 + write * 0.6, -1.05 + strike * 0.5];
  const pose: Pose = { ...SIT_CHAIR, z: 0.1, yaw: Math.PI, lean: 0.28, armL: [-0.95, 0.3, -1.2], armR, headPitch: 0.55, headYaw: write * 0.3 };
  const hr = handPos(1, armR, pose);
  const nib: V3 = [hr[0], hr[1] - 0.12, hr[2] + 0.04];
  const paper: V3 = [0.12, 0.815, -0.55];
  const ink = ease(t, 17.4, 17.9);
  const gutter = t >= 16.9 && t < 17.15 ? 0.35 : 1;
  const flick = (0.85 + Math.sin(f * 0.9) * 0.1 + Math.sin(f * 2.3) * 0.05) * gutter * (1 + pp(t, 16.3, 0.2) * 0.6);
  const candle: V3 = [-0.45, 0.81, -0.75];
  const flame: V3 = [candle[0], candle[1] + 0.33, candle[2]];
  const pile = Math.min(9, Math.floor((t - 15.5) * 4));
  const face = t >= 16.9 && t < 17.3;
  const close = t >= 17.3;
  const cam: Cam = close
    ? { position: [0.7, 1.3, -0.1], fov: 40, target: [paper[0], 0.82, paper[2]] }
    : face
      ? { position: [0.35, 1.1, -1.6], fov: 46, target: [0, 1.35, -0.25] }
      : wide({ position: [1.1, 1.55, -2.5], fov: 50, target: [0, 1.0, -0.3] });
  return (
    <PsxCanvas bg="linear-gradient(#0e0a08, #1c130d)" camera={cam} fog={[4, 12]} light={0.66} grade="saturate(1.1) contrast(1.12) brightness(1.12)" tint="linear-gradient(rgba(255,170,80,0.45), rgba(120,50,10,0.4))">
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={psx("#5a3e2a", 0, "ground", 4)} receiveShadow>
        <planeGeometry args={[8, 8]} />
      </mesh>
      <Box s={[6, 3.2, 0.2]} p={[0, 1.6, 1.8]} c="#3a2c24" />
      <Box s={[0.2, 3.2, 6]} p={[-2.2, 1.6, 0]} c="#33271f" />
      <Box s={[1.5, 0.06, 0.75]} p={[0, 0.78, -0.65]} c="#7a4e30" />
      <Box s={[0.06, 0.78, 0.06]} p={[-0.68, 0.39, -0.95]} c="#5a3a22" />
      <Box s={[0.06, 0.78, 0.06]} p={[0.68, 0.39, -0.95]} c="#5a3a22" />
      <Box s={[0.5, 0.06, 0.5]} p={[0, 0.45, 0.1]} c="#5a3a22" />
      <Box s={[0.32, 0.006, 0.42]} p={paper} c="#fbf8ef" e={0.15} />
      {[0.12, 0.06, 0, -0.06, -0.12].map((dz) => (
        <Box key={dz} s={[0.22, 0.004, 0.012]} p={[paper[0], 0.82, paper[2] + dz]} c="#3a4050" />
      ))}
      {Array.from({ length: pile }, (_, i) => (
        <Box key={i} s={[0.3, 0.012, 0.4]} p={[0.5, 0.82 + i * 0.014, -0.7]} r={[0, (i % 3) * 0.15 - 0.15, 0]} c="#f2ecdc" e={0.1} />
      ))}
      {CRUMPLES.map((c, i) => (
        <Ball key={i} rad={0.07} p={c} c="#efe8d6" e={0.1} />
      ))}
      <Cyl top={0.04} bot={0.045} h={0.28} p={[candle[0], candle[1] + 0.14, candle[2]]} c="#f4ecd8" />
      <Cyl top={0.09} bot={0.09} h={0.02} p={[candle[0], candle[1] + 0.01, candle[2]]} c="#8a6a3a" />
      <mesh position={flame} scale={[1, flick, 1]} material={psx("#ffc04a", 1)}>
        <coneGeometry args={[0.035, 0.12, 5]} />
      </mesh>
      <pointLight position={[flame[0], flame[1] + 0.05, flame[2]]} color="#ffb050" intensity={7 * flick} distance={5.5} decay={1.4} />
      <Guy o={YOUNG} pose={pose} />
      <Pen p={close ? [paper[0] + 0.02, 0.92, paper[2] + 0.02] : nib} r={close ? [0.35, 0, -0.2] : [0.5, 0, 0]} s={close ? 0.75 : 1} />
      {ink > 0 ? <mesh position={[paper[0] + 0.02, 0.82, paper[2] + 0.02]} scale={[ink * 0.06, 0.002, ink * 0.06]} material={psx("#14213a")}><sphereGeometry args={[1, 10, 6]} /></mesh> : null}
      {t >= 17.7 ? <Ball rad={0.02} p={[paper[0] + 0.02, 0.86 - (t - 17.7) * 0.15, paper[2] + 0.02]} c="#14213a" /> : null}
      <Burst t={t} at={16.3} p={[paper[0], 0.83, paper[2]]} c="#ffd27a" size={0.6} face={[-Math.PI / 2, 0, 0]} />
    </PsxCanvas>
  );
};

const beamMat = new THREE.MeshBasicMaterial({ color: "#fff6c8", transparent: true, opacity: 0.32, depthWrite: false, fog: false });
const Lighthouse: React.FC<{ p: V3; t: number; s?: number }> = ({ p, t, s = 1 }) => (
  <group position={p} scale={s}>
    {[[-0.8, 0.2, 0.3, 1.2], [0.7, 0.1, -0.2, 1.0], [0, -0.2, 0.9, 1.3]].map(([x, y, z, r], i) => (
      <Ball key={i} rad={r} p={[x, y, z]} s={[1.2, 0.7, 1]} c="#7d8580" />
    ))}
    {[0, 1, 2, 3, 4].map((i) => (
      <Cyl key={i} top={0.5 - i * 0.04 - 0.04} bot={0.5 - i * 0.04} h={0.7} p={[0, 0.6 + i * 0.7, 0]} c={i % 2 ? "#d8392f" : "#f4f1ea"} seg={10} />
    ))}
    <Cyl top={0.34} bot={0.34} h={0.5} p={[0, 4.1, 0]} c="#fff1a0" seg={10} />
    <mesh position={[0, 4.1, 0]} material={psx("#fff1a0", 1)}>
      <sphereGeometry args={[0.3, 8, 6]} />
    </mesh>
    <Cyl top={0.05} bot={0.45} h={0.4} p={[0, 4.55, 0]} c="#d8392f" seg={10} />
    <group position={[0, 4.1, 0]} rotation={[0, t * 1.6, 0]}>
      <mesh position={[0, 0, 9]} rotation={[Math.PI / 2, 0, 0]} material={beamMat}>
        <coneGeometry args={[1.6, 18, 10, 1, true]} />
      </mesh>
    </group>
  </group>
);

const Harapan: React.FC<SceneProps> = ({ f, t }) => {
  const bg = sky(GOLD);
  if (t < 19.9) {
    const cam = wide({ position: [1.8, 1.7, 5.2], fov: 50, target: [0, 1.3, 0] });
    return (
      <PsxCanvas bg={bg} camera={cam} fog={OUT} light={1.08} grade={LOOK} tint={SUNNY}>
        <Bay f={f} y={-0.4} sea="#3aa0b4" />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} material={psx("#8d948e", 0, "ground", 4)}>
          <circleGeometry args={[3, 12]} />
        </mesh>
        <Lighthouse p={[-3.2, -0.2, -7]} t={t} s={1.3} />
        <Guy o={MURIA} pose={{ ...STAND, headYaw: -0.5, headPitch: -0.15 }} />
        <Sun p={[10, 3, -90]} r={6} c="#ffe0a0" />
      </PsxCanvas>
    );
  }
  const slide = ease(t, 19.9, 20.4);
  const jolt = pp(t, 20.4, 0.12) * (t < 20.55 ? 1 : 0);
  const z = -5 + slide * 4.6;
  const cam = wide({ position: [2.4, 1.6, 4.8], fov: 50, target: [0, 0.9, -0.3] });
  return (
    <PsxCanvas bg={bg} camera={cam} fog={OUT} light={1.08} grade={LOOK} tint={SUNNY}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 4]} material={psx("#f1dfb4", 0, "ground", 10)}>
        <planeGeometry args={[60, 16]} />
      </mesh>
      <Bay f={f} y={-0.05} sea="#3aa0b4" />
      <Lighthouse p={[-8, -0.2, -16]} t={t} s={1.5} />
      <group position={[0, 0, z]} rotation={[jolt * 0.12, 0, 0]}>
        <Boat p={[0, 0, 0]} f={slide < 1 ? f : 0} />
        <Guy o={MURIA} pose={{ y: -0.3, z: -0.2, legL: [-1.4, 1.2], legR: [-1.4, 1.2], armL: [-0.3, 0.3, -0.6], armR: [-0.3, 0.3, -0.6], headPitch: 0.15, lean: jolt * 0.3 }} />
      </group>
      <Shards t={t} at={20.4} p={[0, 0.1, z + 1.3]} c="#e6d2a0" n={12} seed={5} spread={2} />
    </PsxCanvas>
  );
};

const Cloud: React.FC<{ p: V3; s?: number; c?: string; e?: number }> = ({ p, s = 1, c = "#ffffff", e = 0.2 }) => (
  <group position={p} scale={s}>
    <Ball rad={0.5} c={c} e={e} />
    <Ball rad={0.38} p={[0.45, -0.08, 0]} c={c} e={e} />
    <Ball rad={0.36} p={[-0.45, -0.1, 0.05]} c={c} e={e} />
    <Ball rad={0.3} p={[0.15, 0.3, 0.1]} c={c} e={e} />
  </group>
);

const DREAMS: { p: V3; k: number }[] = [
  { p: [-1.2, 3.6, -0.8], k: 0 },
  { p: [0.9, 4.2, -1.2], k: 1 },
  { p: [2.8, 3.5, -0.6], k: 2 },
];

const Mimpi: React.FC<SceneProps> = ({ f, t }) => {
  const up = ease(t, 21.8, 22.3);
  const pop = t >= 22.7;
  const cam = wide({ position: [0.9, 2.0, 6.2], fov: 50, target: [0.9, 1.6, 0] });
  const sag = (x: number) => 1.25 - 0.45 * Math.sin(((x + 1.3) / 4.4) * Math.PI);
  return (
    <PsxCanvas bg={sky(DAY)} camera={cam} fog={OUT} light={1.12} grade={LOOK} tint={SUNNY}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} material={psx("#f1dfb4", 0, "ground", 10)}>
        <planeGeometry args={[60, 30]} />
      </mesh>
      <Bay f={f} y={-0.05} />
      <Palm p={[-1.6, 0, -0.2]} f={f} s={1.05} k={3.4} />
      <Palm p={[3.4, 0, -0.2]} f={f} s={1.05} k={0.2} />
      {Array.from({ length: 11 }, (_, i) => {
        const x = -1.3 + i * 0.44;
        return <Box key={i} s={[0.46, 0.05, 0.75]} p={[x, sag(x), -0.2]} r={[0, 0, Math.cos(((x + 1.3) / 4.4) * Math.PI) * -0.3]} c={i % 2 ? "#e86a5a" : "#f2c14e"} />;
      })}
      <group position={[0.9 * up, sag(0.9) + 0.12, -0.2]} rotation={[0, -Math.PI / 2 * (1 - up), 0]}>
        <group rotation={[(-Math.PI / 2) * (1 - up), 0, 0]} position={[0, 0, 0]}>
          <Guy o={MURIA} pose={{ y: -0.82 * up, legL: [-1.5 * up, 1.4 * up], legR: [-1.5 * up, 1.4 * up], armL: [-0.2, 0.3, -0.4], armR: [-0.2, 0.3, -0.4], headPitch: up ? 0.05 : 0 }} />
        </group>
      </group>
      {DREAMS.map(({ p, k }) => {
        const s = pop ? Math.max(0, 1 - (t - 22.7) / 0.12) : 1;
        const pos: V3 = [p[0] + Math.sin(f * 0.04 + k) * 0.3, p[1] + Math.sin(f * 0.06 + k * 2) * 0.12, p[2]];
        return s <= 0 ? null : (
          <group key={k} position={pos} scale={s}>
            <Cloud p={[0, 0, 0]} s={0.9} />
            {k === 0 ? <Box s={[0.3, 0.26, 0.3]} p={[0, 0.05, 0.5]} c="#e86a5a" e={0.3} /> : k === 1 ? <Box s={[0.4, 0.04, 0.4]} p={[0, 0.05, 0.5]} r={[0.4, 0, Math.PI / 4]} c="#f29bb5" e={0.3} /> : <Ball rad={0.16} p={[0, 0.05, 0.5]} c="#fff1a0" e={0.8} />}
          </group>
        );
      })}
      {DREAMS.map(({ p, k }) => (
        <Burst key={`b${k}`} t={t} at={22.7} p={p} c="#ffffff" size={1.2} len={0.35} />
      ))}
    </PsxCanvas>
  );
};

const Trophy: React.FC<{ glow: number }> = ({ glow }) => {
  const c = mixC("#9a9890", "#e8bf45", glow);
  return (
    <group>
      <Box s={[0.6, 1.0, 0.6]} p={[0, 0.5, 0]} c="#f4f1ea" />
      <Cyl top={0.12} bot={0.18} h={0.1} p={[0, 1.05, 0]} c={c} />
      <Cyl top={0.04} bot={0.04} h={0.2} p={[0, 1.2, 0]} c={c} />
      <Cyl top={0.24} bot={0.1} h={0.36} p={[0, 1.48, 0]} c={c} seg={10} />
      <mesh position={[-0.24, 1.5, 0]} rotation={[0, 0, 0]} material={psx(c, glow * 0.6)}>
        <torusGeometry args={[0.1, 0.025, 5, 10]} />
      </mesh>
      <mesh position={[0.24, 1.5, 0]} material={psx(c, glow * 0.6)}>
        <torusGeometry args={[0.1, 0.025, 5, 10]} />
      </mesh>
      <mesh position={[0, 1.48, 0]} material={psx(c, glow * 0.7)}>
        <cylinderGeometry args={[0.245, 0.1, 0.37, 10]} />
      </mesh>
    </group>
  );
};

const Puas: React.FC<SceneProps> = ({ f, t }) => {
  const glow = 1 - ease(t, 24.3, 24.6);
  const x = -1.6 + (t - 23.1) * 1.5;
  const pose: Pose = { ...walk(f * 0.22, 0.5), x, z: 0.6, yaw: Math.PI / 2, headYaw: -0.8, headPitch: 0.2 };
  const cam = wide({ position: [x * 0.5 + 0.6, 1.7, 5.4], fov: 50, target: [x * 0.5, 1.2, 0] });
  return (
    <PsxCanvas bg={sky(DAY)} camera={cam} fog={OUT} light={1.12} grade={LOOK} tint={SUNNY}>
      <Promenade f={f} />
      <group position={[0.3, 0, -0.6]}>
        <Trophy glow={glow} />
        {glow > 0.5 ? <pointLight position={[0, 1.6, 0.6]} color="#ffd25a" intensity={3 * glow} distance={4} /> : null}
      </group>
      <Guy o={MURIA} pose={pose} />
      <Sun p={[-20, 30, -90]} r={5} />
    </PsxCanvas>
  );
};

const STEP_H = 0.25;
const STEP_D = 0.6;
const STREET = (() => {
  const r = rnd(41);
  return Array.from({ length: 16 }, (_, i) => ({ side: i % 2 ? 1 : -1, z: -Math.floor(i / 2) * 1.5, h: 2 + r() * 1.6, c: PAL[Math.floor(r() * PAL.length)], w: 1.4 + r() * 0.4 }));
})();
const Stairs: React.FC = () => (
  <>
    {Array.from({ length: 22 }, (_, i) => (
      <Box key={i} s={[2.6, STEP_H * (i + 1), STEP_D]} p={[0, (STEP_H * (i + 1)) / 2, -i * STEP_D]} c={i % 2 ? "#cfc6b6" : "#d9d0c0"} />
    ))}
    {STREET.map((h, i) => {
      const y = Math.max(0, (-h.z / STEP_D) * STEP_H);
      return (
        <group key={i} position={[h.side * (1.3 + h.w / 2), y, h.z]}>
          <Box s={[h.w, h.h + y * 0.2, 1.45]} p={[0, (h.h + y * 0.2) / 2, 0]} c={h.c} />
          <Box s={[0.04, 0.4, 0.3]} p={[-h.side * (h.w / 2 + 0.01), h.h * 0.55, 0]} c="#2a3440" />
          <Box s={[h.w + 0.1, 0.08, 1.5]} p={[0, h.h + y * 0.2, 0]} c="#d8d2c4" />
        </group>
      );
    })}
    {[2.6, 4.2, 5.8].map((y, i) => (
      <Stick key={i} a={[-2.2, y + i * 0.6, -i * 3]} b={[2.2, y + i * 0.6 + 0.3, -i * 3 - 1]} c="#2a2a2a" r={0.01} />
    ))}
  </>
);
const stepY = (s: number) => Math.max(0, Math.floor(s) + 1) * STEP_H;

const SPOTS = (() => {
  const r = rnd(77);
  return Array.from({ length: 16 }, () => [(r() - 0.5) * 0.8, 0.6 + r() * 0.5, (r() - 0.5) * 1.8, r() > 0.5 ? 1 : -1] as [number, number, number, number]);
})();
const FUR = "#222229";
const Panther: React.FC<{ f: number; roar: number; walking: boolean }> = ({ f, roar, walking }) => {
  const sw = walking ? Math.sin(f * 0.35) * 0.35 : 0;
  return (
    <group>
      <Box s={[0.9, 0.75, 2.1]} p={[0, 0.95, 0]} c={FUR} />
      <Box s={[0.95, 0.55, 0.7]} p={[0, 1.08, 0.7]} c={FUR} />
      {SPOTS.map(([x, y, z, s], i) => (
        <Box key={i} s={[0.12, 0.12, 0.14]} p={[s * 0.46, y + 0.35, z]} c="#24242a" />
      ))}
      <group position={[0, 1.12, 1.15]} rotation={[0.15 - roar * 0.3, 0, 0]}>
        <Box s={[0.74, 0.56, 0.6]} p={[0, 0.05, 0.2]} c={FUR} />
        <Box s={[0.44, 0.24, 0.32]} p={[0, -0.1, 0.6]} c="#1e1e23" />
        <Box s={[0.14, 0.08, 0.06]} p={[0, -0.02, 0.77]} c="#050506" />
        <Box s={[0.14, 0.16, 0.08]} p={[-0.27, 0.34, 0.02]} r={[-0.7, 0, 0.3]} c={FUR} />
        <Box s={[0.14, 0.16, 0.08]} p={[0.27, 0.34, 0.02]} r={[-0.7, 0, -0.3]} c={FUR} />
        <Box s={[0.2, 0.05, 0.06]} p={[-0.17, 0.22, 0.5]} r={[0, 0, -0.45]} c="#050506" />
        <Box s={[0.2, 0.05, 0.06]} p={[0.17, 0.22, 0.5]} r={[0, 0, 0.45]} c="#050506" />
        <Box s={[0.16, 0.07, 0.03]} p={[-0.17, 0.13, 0.52]} r={[0, 0, -0.3]} c="#d4ff3a" e={1} />
        <Box s={[0.16, 0.07, 0.03]} p={[0.17, 0.13, 0.52]} r={[0, 0, 0.3]} c="#d4ff3a" e={1} />
        <Box s={[0.05, 0.07, 0.035]} p={[-0.17, 0.13, 0.535]} c="#050506" />
        <Box s={[0.05, 0.07, 0.035]} p={[0.17, 0.13, 0.535]} c="#050506" />
        {roar > 0.15 ? <Box s={[0.34, 0.22, 0.24]} p={[0, -0.3, 0.55]} c="#8a1a1e" /> : null}
        <Box s={[0.05, 0.12 + roar * 0.1, 0.05]} p={[-0.13, -0.24 - roar * 0.05, 0.72]} c="#f4f1e6" />
        <Box s={[0.05, 0.12 + roar * 0.1, 0.05]} p={[0.13, -0.24 - roar * 0.05, 0.72]} c="#f4f1e6" />
        <group position={[0, -0.22, 0.35]} rotation={[roar * 0.8, 0, 0]}>
          <Box s={[0.4, 0.1, 0.42]} p={[0, -0.03, 0.18]} c="#1e1e23" />
          {roar > 0.15 ? (
            <>
              <Box s={[0.045, 0.1, 0.045]} p={[-0.12, 0.06, 0.36]} c="#f4f1e6" />
              <Box s={[0.045, 0.1, 0.045]} p={[0.12, 0.06, 0.36]} c="#f4f1e6" />
            </>
          ) : null}
        </group>
      </group>
      <pointLight position={[0, 1.3, 1.9]} color="#d4ff3a" intensity={1.5} distance={2.5} />
      {[[-0.32, 0.75], [0.32, 0.75], [-0.32, -0.75], [0.32, -0.75]].map(([x, z], i) => (
        <group key={i} position={[x, 0.75, z]} rotation={[(i % 3 ? 1 : -1) * sw, 0, 0]}>
          <Cyl top={0.13} bot={0.1} h={0.72} p={[0, -0.36, 0]} c={FUR} />
          <Box s={[0.22, 0.1, 0.28]} p={[0, -0.72, 0.06]} c="#0e0e11" />
        </group>
      ))}
      <Cyl top={0.05} bot={0.09} h={1.5} p={[0, 1.3, -1.6]} r={[-1.1 + Math.sin(f * 0.2) * 0.25, 0, 0]} c={FUR} />
    </group>
  );
};

const STREET_FOLK: [number, number, number][] = [[-0.95, 0, 1], [1.0, 1, 1], [-1.0, 3.2, 1], [1.0, -1, 1], [1.0, 3.5, -1]];

const Jalanan: React.FC<SceneProps> = ({ f, t }) => {
  const s = 2 + Math.min(t - 24.8, 2.4) * 1.3;
  const me: Pose = t < 27.2 ? { ...walk(f * 0.22, 0.45), x: 0.2, y: stepY(s), z: -s * STEP_D, yaw: Math.PI } : { ...STAND, x: 0.2, y: stepY(s), z: -s * STEP_D, yaw: Math.PI, armL: [-0.6, 0.4, -0.2], armR: [-0.6, 0.4, -0.2], headPitch: -0.2 };
  const cyc = t >= 26.4 && t < 27.2 ? (t - 26.4) / 0.8 : 0;
  const phase = cyc > 0 ? (Math.sin(cyc * Math.PI * 4 - Math.PI / 2) + 1) / 2 : 0;
  const bg = cyc > 0 ? sky(DAY, RED, phase) : t >= 27.2 ? sky(DAY, GREY, 0.45) : sky(DAY);
  const light = t >= 27.2 ? 0.95 : 1.12 - phase * 0.25;
  const beast = t >= 27.2;
  const jz = -s * STEP_D - 7 + ease(t, 27.2, 28.2) * 3.6;
  const roar = ease(t, 27.55, 27.75) - ease(t, 28.9, 29.2);
  const scatter = ease(t, 27.4, 28.0);
  const cam: Cam = beast
    ? { position: [1.0, me.y! + 1.7, me.z! + 2.3], fov: 56, target: [0, me.y! + 2.3, jz + 1.5] }
    : wide({ position: [0.8, me.y! + 3.4, me.z! - 3.4], fov: 50, target: [0.2, me.y! + 1.2, me.z!] });
  return (
    <PsxCanvas bg={bg} camera={cam} fog={OUT} light={light} grade={LOOK} tint={phase > 0.5 ? DUSK : SUNNY}>
      <Stairs />
      <Bay f={f} y={-6} />
      {STREET_FOLK.map(([x, si, dir], i) => {
        const st = si + (dir * (t - 24.8)) / 1.2;
        const sx = x + Math.sign(x || 1) * scatter * 1.0;
        return <Guy key={i} o={folk(i)} pose={{ ...walk(f * 0.22 + i, 0.4), x: sx, y: stepY(st), z: -st * STEP_D, yaw: dir > 0 ? Math.PI : 0 }} />;
      })}
      <Guy o={MURIA} pose={me} />
      {cyc > 0 ? <Sun p={[Math.cos(cyc * Math.PI * 4) * 20, 10 + Math.sin(cyc * Math.PI * 4) * 8, -60]} r={4} c={mixC("#fff3c0", "#ff7a4a", phase)} /> : null}
      {beast ? (
        <group position={[0, stepY(-jz / STEP_D) - 0.05, jz]} rotation={[Math.atan(STEP_H / STEP_D) * 0.6, 0, 0]} scale={1.9}>
          <Panther f={f} roar={roar} walking={t < 28.2} />
        </group>
      ) : null}
      <Burst t={t} at={27.6} p={[0, stepY(-jz / STEP_D) + 2.6, jz + 1.5]} c="#d4ff3a" size={3} len={0.5} />
    </PsxCanvas>
  );
};

const Castle: React.FC<{ split: number; melt: number }> = ({ split, melt }) => (
  <group scale={[1, Math.max(0.12, 1 - melt * 0.88), 1]}>
    {[-1, 1].map((side) => (
      <group key={side} position={[side * split * 0.45, 0, 0]} rotation={[0, 0, side * split * 0.25]}>
        <Box s={[0.6, 0.35, 1.0]} p={[side * 0.3, 0.17, 0]} c="#e6cd94" t="ground" />
        <Cyl top={0.12} bot={0.15} h={0.55} p={[side * 0.45, 0.6, 0.35]} c="#e6cd94" t="ground" />
        <Cyl top={0.12} bot={0.15} h={0.55} p={[side * 0.45, 0.6, -0.35]} c="#e6cd94" t="ground" />
        <mesh position={[side * 0.45, 0.98, 0.35]} material={psx("#dcbf84")}>
          <coneGeometry args={[0.15, 0.22, 6]} />
        </mesh>
        <mesh position={[side * 0.45, 0.98, -0.35]} material={psx("#dcbf84")}>
          <coneGeometry args={[0.15, 0.22, 6]} />
        </mesh>
      </group>
    ))}
  </group>
);

const Pasir: React.FC<SceneProps> = ({ f, t }) => {
  const split = ease(t, 30.5, 30.85);
  const flood = ease(t, 31.0, 31.5);
  const melt = ease(t, 31.2, 31.7);
  const place = ease(t, 29.4, 29.7) - ease(t, 29.9, 30.2);
  const flagH = t >= 29.7 ? 1.3 : 0;
  const pose: Pose = { ...KNEEL, z: -1.0, armR: [-1.1 - place * 0.5, -0.2, -0.4], armL: [-0.9, 0.2, -0.6], headPitch: 0.35 + melt * 0.15 };
  const close = t >= 31.95;
  const cam: Cam = close ? { position: [0.5, 1.55, 0.7], fov: 40, target: [0, 1.35, -1.0] } : wide({ position: [1.8, 1.6, 4.4], fov: 50, target: [0, 0.8, -0.4] });
  return (
    <PsxCanvas bg={sky(DAY)} camera={cam} fog={OUT} light={1.12} grade={LOOK} tint={SUNNY}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={psx("#f1dfb4", 0, "ground", 10)} receiveShadow>
        <planeGeometry args={[60, 30]} />
      </mesh>
      <Bay f={f} y={-0.05} />
      <Castle split={split} melt={melt} />
      {flagH && melt < 0.5 ? (
        <group position={[-split * 0.45, flagH * Math.max(0.12, 1 - melt), 0]}>
          <Cyl top={0.012} bot={0.012} h={0.4} p={[0, 0.2, 0]} c="#6b4a2a" />
          <Box s={[0.2, 0.12, 0.01]} p={[0.1, 0.33, 0]} c="#e86a5a" />
        </group>
      ) : null}
      {flood > 0 ? (
        <group position={[-6 + flood * 6.5, 0.03, 0.2]}>
          <Box s={[7, 0.05, 6]} c="#5fd0dc" e={0.2} />
          <Box s={[0.4, 0.09, 6]} p={[3.5, 0.02, 0]} c="#ffffff" e={0.4} />
        </group>
      ) : null}
      <Guy o={MURIA} pose={pose} />
      <Shards t={t} at={31.7} p={[0, 0.3, 0]} c="#e6cd94" n={16} seed={9} spread={3} />
      {t >= 31.7
        ? Array.from({ length: 8 }, (_, i) => {
            const hl = handPos(-1, pose.armL as V3, pose);
            const dt = (t - 31.7 + i * 0.06) % 0.5;
            return <Box key={i} s={[0.03, 0.03, 0.03]} p={[hl[0], hl[1] - dt * 1.6, hl[2]]} c="#e6cd94" />;
          })
        : null}
    </PsxCanvas>
  );
};

const CROWD: [number, number][] = [[-2.2, -1.6], [-0.9, -2.2], [0.8, -2.0], [2.2, -1.4], [-2.6, 0.2], [2.7, 0.3], [-1.4, -0.4], [1.5, -0.5]];
const Worry: React.FC = () => (
  <>
    <Box s={[0.09, 0.025, 0.03]} p={[-0.1, 1.885, 0.272]} r={[0, 0, 0.38]} c="#1a1514" />
    <Box s={[0.09, 0.025, 0.03]} p={[0.1, 1.885, 0.272]} r={[0, 0, -0.38]} c="#1a1514" />
  </>
);
const Tears: React.FC<{ t: number; at: number }> = ({ t, at }) => (
  <>
    {[-1, 1].map((s) =>
      [0, 0.25].map((o) => {
        const dt = (t - at + o) % 0.5;
        return t < at ? null : <Ball key={`${s}${o}`} rad={0.016} p={[s * 0.1, 1.8 - dt * 0.35, 0.28 - dt * 0.03]} c="#bfe8ff" e={0.6} />;
      }),
    )}
  </>
);

const Risau: React.FC<SceneProps> = ({ f, t }) => {
  const hang = ease(t, 32.7, 33.2);
  const turn = ease(t, 32.8, 33.4);
  const bg = sky(DAY, GREY, 0.3);
  const ME: V3 = [0, 0, 0.6];
  const close = t >= 33.7 && t < 34.4;
  const high = t >= 34.4;
    const cam: Cam = close
    ? { position: [0.6, 1.95, 3.1], fov: 46, target: [0, 1.55, -0.5] }
    : high
      ? { position: [0.5, 7.5, 6.5], fov: 50, target: [0, 1.4, -0.4] }
      : wide({ position: [1.0, 1.9, 6.0], fov: 50, target: [0, 1.4, -0.2] });
  const cy = 3.4 - hang * 0.9 + Math.sin(f * 0.1) * 0.05;
  const sw = Math.sin(f * 0.08) * 0.12 * hang;
  return (
    <PsxCanvas bg={bg} camera={cam} fog={OUT} light={1.06} grade={LOOK} tint="linear-gradient(rgba(200,215,230,0.25), rgba(130,145,160,0.2))">
      <Promenade f={f} />
      <Guy o={MURIA} pose={{ ...STAND, x: ME[0], z: ME[2], headPitch: 0.4, lean: 0.06, armL: [0, 0.05, 0], armR: [0, 0.05, 0] }}>
        <Tears t={t} at={33.0} />
      </Guy>
      {CROWD.map(([x, z], i) => {
        const face = Math.atan2(ME[0] - x, ME[2] - z);
        const yaw = face * turn;
        return (
          <Guy key={i} o={folk(i + 3)} pose={{ ...STAND, x, z, yaw, headPitch: 0.05, armL: [0, 0.08, 0], armR: [0, 0.08, 0] }}>
            {turn > 0.5 ? <Worry /> : null}
          </Guy>
        );
      })}
      <group position={[ME[0] + sw, cy, ME[2]]}>
        <Stick a={[0, 0.3, 0]} b={[0, 4, 0]} c="#d8d8d8" r={0.006} />
        <Cloud p={[0, 0, 0]} s={0.6} c="#7e858c" e={0} />
        {hang > 0.5
          ? [0, 1, 2, 3, 4].map((k) => {
              const dy = ((t * 3 + k * 0.2) % 1) * 1.1;
              return <Box key={k} s={[0.012, 0.1, 0.012]} p={[(k - 2) * 0.12, -0.3 - dy, 0]} c="#9fd0ff" e={0.4} />;
            })
          : null}
      </group>
    </PsxCanvas>
  );
};

const Layang: React.FC<SceneProps> = ({ f, t }) => {
  const slip = t >= 35.5;
  const away = ease(t, 35.5, 36.3);
  const reach = ease(t, 35.6, 35.85);
  const armR: V3 = [-2.0 - reach * 0.75, 0.15, -0.3 + reach * 0.2];
  const pose: Pose = { ...STAND, z: 0, yaw: Math.PI, armR, armL: [-0.3, 0.2, -0.2], headPitch: -0.55 };
  const hr = handPos(1, armR, pose);
  const kite: V3 = [1.2 + Math.sin(f * 0.05) * 0.4 - away * 3, 6.5 + Math.sin(f * 0.07) * 0.3 + away * 3, -6 - away * 6];
  const tail: V3 = slip ? [hr[0] + away * 1.5, hr[1] + away * 4, hr[2] - away * 4] : hr;
  const cam = wide({ position: [0.9, 0.9, 3.3], fov: 56, target: [0.3, 2.6, -1.8] });
  return (
    <PsxCanvas bg={sky(DAY)} camera={cam} fog={OUT} light={1.12} grade={LOOK} tint={SUNNY}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={psx("#f1dfb4", 0, "ground", 10)} receiveShadow>
        <planeGeometry args={[60, 30]} />
      </mesh>
      <Bay f={f} y={-0.05} />
      <Palm p={[-3.4, 0, -3]} f={f} s={1.2} />
      <Guy o={MURIA} pose={pose} />
      <Stick a={tail} b={kite} c="#f4f1ea" r={0.008} />
      <group position={kite} rotation={[0.3, 0, Math.PI / 4 + Math.sin(f * 0.1) * 0.15]}>
        <Box s={[0.9, 0.9, 0.02]} c="#e86a5a" />
        <Box s={[0.45, 0.45, 0.025]} p={[0.22, 0.22, 0]} c="#f2c14e" />
        <Box s={[0.45, 0.45, 0.025]} p={[-0.22, -0.22, 0]} c="#5fb6d9" />
      </group>
      {[0, 1, 2].map((i) => (
        <Box key={i} s={[0.12, 0.12, 0.02]} p={[kite[0], kite[1] - 0.8 - i * 0.3, kite[2] + Math.sin(f * 0.2 + i) * 0.1]} r={[0, 0, Math.PI / 4]} c={PAL[i * 3]} />
      ))}
    </PsxCanvas>
  );
};

const FLOWERS = (() => {
  const r = rnd(55);
  return Array.from({ length: 70 }, () => {
    const a = r() * Math.PI * 2;
    const d = 0.4 + r() * 6.5;
    return [Math.cos(a) * d, Math.sin(a) * d - 0.6, d, PAL[Math.floor(r() * PAL.length)]] as [number, number, number, string];
  });
})();

const Bunga: React.FC<SceneProps> = ({ f, t }) => {
  const plant = ease(t, 36.35, 36.65);
  const armR: V3 = [-1.0 - plant * 0.25, -0.1, -0.2];
  const pose: Pose = { ...KNEEL, z: 0, armR, armL: [-0.5, 0.25, -0.4], headPitch: 0.4 - ease(t, 37.7, 38.1) * 0.6 };
  const hr = handPos(1, armR, pose);
  const penP: V3 = t < 36.65 ? [hr[0], hr[1] - 0.1, hr[2]] : [hr[0], 0.1, hr[2]];
  const wideShot = t >= 37.7;
  const cam: Cam = wideShot ? wide({ position: [2.2 + (t - 37.7) * 0.5, 3.2, 5.6], fov: 52, target: [0, 0.6, -1] }) : wide({ position: [1.6, 1.3, 3.6], fov: 48, target: [0.1, 0.7, 0] });
  return (
    <PsxCanvas bg={sky(DAY)} camera={cam} fog={OUT} light={1.14} grade={LOOK} tint={SUNNY}>
      <PastureWorld f={f} />
      <Houses p={[3.5, -2.2, -11]} s={1.2} r={-0.2} t={t} bloom={37.7} />
      <Guy o={MURIA} pose={pose} />
      <Pen p={penP} r={[0, 0, 0]} s={1.3} />
      {t >= 36.7 ? (
        <group position={[penP[0], 0.02, penP[2] + 0.1]} scale={0.6 + pp(t, 36.7, 0.2) * 0.6}>
          <Cyl top={0.015} bot={0.02} h={0.2} p={[0, 0.1, 0]} c="#4f9a3a" />
          <Box s={[0.1, 0.02, 0.05]} p={[0.05, 0.15, 0]} r={[0, 0, 0.4]} c="#5fae44" />
        </group>
      ) : null}
      {FLOWERS.map(([x, z, d, c], i) => {
        const s = pp(t, 37.7 + d * 0.06, 0.18);
        return s <= 0 ? null : (
          <group key={i} position={[x, hillY(x, z), z]} scale={s}>
            <Cyl top={0.012} bot={0.015} h={0.28} p={[0, 0.14, 0]} c="#4f9a3a" />
            <Ball rad={0.09} p={[0, 0.3, 0]} c={c} e={0.2} />
            <Ball rad={0.035} p={[0, 0.3, 0.07]} c="#fff1a0" e={0.4} />
          </group>
        );
      })}
      <Burst t={t} at={37.7} p={[penP[0], 0.05, penP[2]]} c="#fff1a0" size={4} len={0.6} face={[-Math.PI / 2, 0, 0]} />
      {t >= 37.9
        ? Array.from({ length: 6 }, (_, i) => {
            const dt = t - 37.9 - i * 0.08;
            return dt < 0 ? null : <Page key={i} p={[Math.sin(i * 2) * 1.2, 3.5 - dt * 2.2 + i * 0.3, -0.4 + Math.cos(i * 2) * 0.8]} r={[dt * 3 + i, dt * 2, i]} />;
          })
        : null}
    </PsxCanvas>
  );
};

const Luz: React.FC<SceneProps> = ({ f, t }) => {
  const orb = ease(t, 39.0, 39.5);
  const inA = ease(t, 39.95, 40.35);
  const inB = ease(t, 40.95, 41.3);
  const armR: V3 = [-1.25, -0.05, -0.85];
  const me: Pose = { ...STAND, armR, headPitch: 0.15 };
  const hr = handPos(1, armR, me);
  const o: V3 = [hr[0], hr[1] + 0.15 + orb * 0.35 + Math.sin(f * 0.1) * 0.03, hr[2]];
  const cam = wide({ position: [0.8, 1.9, 6.4], fov: 52, target: [0, 1.4, 0] });
  return (
    <PsxCanvas bg={sky(GOLD, RED, 0.35)} camera={cam} fog={OUT} light={1.05} grade={LOOK} tint={DUSK}>
      <Box s={[9, 0.3, 7]} p={[0, -0.15, 0]} c="#d9cbb0" t="ground" />
      <Box s={[9, 0.6, 0.15]} p={[0, 0.3, -3.4]} c="#e86a5a" />
      <Houses p={[-6, -9, -14]} s={1.4} r={0.3} />
      <Houses p={[8, -9, -18]} s={1.4} r={-0.4} />
      <Bay f={f} y={-9} sea="#3a8aa0" />
      <Sun p={[-4, 3, -95]} r={7} c="#ffb070" />
      <Guy o={MURIA} pose={me} />
      {inA > 0 ? <Guy o={CREW_A} pose={{ ...walk(inA < 1 ? f * 0.22 : 0, 0.4 * (1 - inA)), x: -3.5 + inA * 2.1, z: -0.4, yaw: 0.35, headYaw: 0.3 }} /> : null}
      {inB > 0 ? <Guy o={CREW_B} pose={{ ...walk(inB < 1 ? f * 0.22 : 0, 0.4 * (1 - inB)), x: 3.6 - inB * 2.2, z: -0.5, yaw: -0.35, headYaw: -0.3 }} /> : null}
      {orb > 0 ? (
        <>
          <mesh position={o} scale={orb * (1 + Math.sin(f * 0.3) * 0.06)} material={psx("#fff6d0", 1)}>
            <sphereGeometry args={[0.16, 10, 8]} />
          </mesh>
          <pointLight position={o} color="#ffe8a0" intensity={4 * orb} distance={5} />
        </>
      ) : null}
      <Burst t={t} at={39.1} p={o} c="#fff6d0" size={1.2} />
      <Burst t={t} at={40.0} p={[-1.4, 1.2, -0.4]} c="#ffe8a0" size={1.4} />
      <Burst t={t} at={41.0} p={[1.4, 1.2, -0.5]} c="#ffe8a0" size={1.4} />
    </PsxCanvas>
  );
};

const Photo: React.FC<{ p: V3; r?: V3; s?: number; glow: number }> = ({ p, r = [0, 0, 0], s = 1, glow }) => (
  <group position={p} rotation={r} scale={s}>
    <Box s={[0.34, 0.26, 0.015]} c="#f4f1ea" />
    <Box s={[0.3, 0.08, 0.02]} p={[0, 0.07, 0]} c="#6ec0ee" e={glow} />
    <Box s={[0.3, 0.06, 0.02]} p={[0, 0.0, 0]} c="#22b4c6" e={glow} />
    {[0, 1, 2, 3, 4].map((i) => (
      <Box key={i} s={[0.055, 0.05, 0.022]} p={[-0.12 + i * 0.06, -0.06, 0]} c={PAL[i * 2]} e={glow} />
    ))}
    <Box s={[0.3, 0.02, 0.02]} p={[0, -0.1, 0]} c="#f1dfb4" e={glow} />
  </group>
);

const TOWERS = (() => {
  const r = rnd(91);
  return Array.from({ length: 12 }, (_, i) => [(i - 5.5) * 2.2 + (r() - 0.5), 6 + r() * 10, -12 - r() * 10, r()] as [number, number, number, number]);
})();

const Rindu: React.FC<SceneProps> = ({ f, t }) => {
  const warm = ease(t, 42.6, 43.0);
  const pose: Pose = { ...SIT_CHAIR, armL: [-0.8, -0.15, -1.1], armR: [-0.8, -0.15, -1.1], headPitch: 0.45 };
  const hl = handPos(-1, pose.armL as V3, pose);
  const hr = handPos(1, pose.armR as V3, pose);
  const ph: V3 = [(hl[0] + hr[0]) / 2, (hl[1] + hr[1]) / 2 + 0.12, (hl[2] + hr[2]) / 2];
  const win = t >= 43.3;
  const close = t >= 42.6 && !win;
  const wk = (t - 43.3) / 0.5;
  const cam: Cam = win ? { position: [0.6, 1.85, -0.7], fov: 55, target: [0, 1.9, -3] } : close ? { position: [ph[0] + 0.3, ph[1] + 0.7, ph[2] + 0.9], fov: 42, target: [ph[0], ph[1] + 0.25, ph[2]] } : wide({ position: [1.6, 1.8, 4.6], fov: 50, target: [0, 1.1, -0.2] });
  const outside = (
    <>
      {TOWERS.map(([x, h, z, k], i) => (
        <group key={i} position={[x, -2, z]}>
          <Box s={[1.8, h, 1.8]} p={[0, h / 2, 0]} c={k > 0.5 ? "#9aa3aa" : "#8a9198"} />
          {Array.from({ length: Math.floor(h / 1.2) }, (_, j) => (
            <Box key={j} s={[1.4, 0.18, 0.02]} p={[0, 0.8 + j * 1.2, 0.91]} c="#c9d2d8" />
          ))}
        </group>
      ))}
      {win && wk < 0.33
        ? Array.from({ length: 30 }, (_, i) => <Box key={i} s={[0.012, 0.3, 0.012]} p={[(i % 10) * 0.3 - 1.4, 3.2 - ((t * 9 + i * 0.37) % 2.6), -2.4 - Math.floor(i / 10) * 0.3]} c="#cfe8ff" e={0.5} />)
        : null}
      {win && wk >= 0.33 && wk < 0.66
        ? Array.from({ length: 30 }, (_, i) => <Ball key={i} rad={0.04} p={[(i % 10) * 0.3 - 1.4 + Math.sin(t * 4 + i) * 0.1, 3.2 - ((t * 2.5 + i * 0.37) % 2.6), -2.4 - Math.floor(i / 10) * 0.3]} c="#ffffff" e={0.6} />)
        : null}
      {win && wk >= 0.66 ? <Sun p={[2, 6, -40]} r={3} c="#fff3c0" /> : null}
    </>
  );
  const bg = win ? (wk < 0.33 ? sky(GREY) : wk < 0.66 ? sky(["#c9d2da", "#e4e9ee", "#f4f6f8"]) : sky(DAY)) : sky(GREY);
  return (
    <PsxCanvas bg={bg} camera={cam} fog={OUT} light={1.0 + warm * 0.1} grade={LOOK} tint={warm > 0.3 ? SUNNY : "linear-gradient(rgba(180,195,210,0.3), rgba(110,125,140,0.25))"}>
      <Room f={f} wall="#b9b4aa" outside={outside} />
      <Box s={[1.4, 0.4, 2.0]} p={[-1.2, 0.2, 0.3]} c="#e9e4da" />
      <Box s={[0.5, 0.45, 0.5]} p={[0, 0.225, 0]} c="#7a6a58" />
      <Guy o={MURIA} pose={pose} />
      <Photo p={ph} r={[-0.9, 0, 0]} glow={0.2 + warm * 0.6} />
      {warm > 0 ? <pointLight position={[ph[0], ph[1] + 0.2, ph[2] + 0.2]} color="#ffd9a0" intensity={3 * warm} distance={2.5} /> : null}
    </PsxCanvas>
  );
};

const Anchor: React.FC = () => (
  <group>
    <Cyl top={0.05} bot={0.05} h={1.1} p={[0, 0.55, 0]} c="#3a3f48" />
    <Box s={[0.5, 0.06, 0.06]} p={[0, 0.9, 0]} c="#3a3f48" />
    <mesh position={[0, 1.18, 0]} material={psx("#3a3f48")}>
      <torusGeometry args={[0.1, 0.03, 5, 10]} />
    </mesh>
    <mesh position={[0, 0.35, 0]} rotation={[0, 0, Math.PI]} material={psx("#3a3f48")}>
      <torusGeometry args={[0.4, 0.05, 5, 12, Math.PI]} />
    </mesh>
    <mesh position={[-0.4, 0.42, 0]} material={psx("#3a3f48")}>
      <coneGeometry args={[0.09, 0.2, 4]} />
    </mesh>
    <mesh position={[0.4, 0.42, 0]} material={psx("#3a3f48")}>
      <coneGeometry args={[0.09, 0.2, 4]} />
    </mesh>
  </group>
);

const FLY_H = 4.2;
const Jangkar: React.FC<SceneProps> = ({ f, t }) => {
  const w = (Math.min(t, 45.5) - 43.8) * 3.2;
  const swing = ease(t, 45.05, 45.3);
  const thrown = t >= 45.3;
  const armR: V3 = thrown ? [-1.6 + ease(t, 45.3, 45.5) * 0.9, 0.2, -0.2] : [0.25 + swing * 0.6, 0.35, -0.3];
  const spread = 1.35;
  const pose: Pose = { y: FLY_H + Math.sin(f * 0.1) * 0.08, z: 0, lean: 0.35, armL: [0, spread, 0], armR, legL: [0.45, 0.35], legR: [0.25, 0.5], headPitch: thrown ? 0.55 : -0.25, headYaw: t >= 45.7 ? 0.3 : 0 };
  const hand = handPos(1, armR, pose);
  const hang: V3 = [hand[0], hand[1] - 0.9, hand[2] - 0.15];
  const rel: V3 = [hand[0], hand[1] - 0.6, hand[2] + 0.2];
  const LAND: V3 = [0.6, 0, 1.6];
  const fall = ease(t, 45.3, 45.7);
  const k2 = fall * fall;
  const anchorP: V3 = thrown ? [rel[0] + (LAND[0] - rel[0]) * fall, rel[1] + (LAND[1] - rel[1]) * k2, rel[2] + (LAND[2] - rel[2]) * fall] : hang;
  const spin = thrown ? Math.sin(fall * Math.PI) * 2 + fall * 0.35 : Math.sin(f * 0.12) * 0.15;
  const ring: V3 = [anchorP[0], anchorP[1] + 1.18 * Math.cos(spin), anchorP[2] - 1.18 * Math.sin(spin)];
  const land = t >= 45.7;
  const cam: Cam = land ? { position: [LAND[0] + 2.4, 0.6, LAND[2] + 3.6], fov: 64, target: [0.3, FLY_H * 0.55, 0.8] } : wide({ position: [3.0, FLY_H + 1.2, 5.4], fov: 52, target: [0.2, FLY_H + 0.6, 0.2] });
  const links = 12;
  return (
    <PsxCanvas bg={sky(DAY)} camera={cam} fog={OUT} light={1.12} grade={LOOK} tint={SUNNY}>
      <group position={[0, 0, -w]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 6]} material={psx("#f1dfb4", 0, "ground", 14)} receiveShadow>
          <planeGeometry args={[60, 30]} />
        </mesh>
        <Houses p={[-5.5, 0, 9]} r={Math.PI} s={1.2} />
        <Houses p={[6.5, 0, 11]} r={Math.PI + 0.3} s={1.2} />
        <Houses p={[-4, 0, -4]} r={0.2} s={1.1} />
        <Palm p={[3, 0, 3]} f={f} />
        <Palm p={[-2.6, 0, 6]} f={f} k={2} />
      </group>
      <Bay f={f} y={-0.05} />
      <Guy o={MURIA} pose={pose} />
      {Array.from({ length: 5 }, (_, i) => {
        const gx = -1.6 + i * 0.6;
        return <Gull key={i} p={[gx + Math.sin(f * 0.05 + i) * 0.2, FLY_H + 1.4 + (i % 2) * 0.5, -1.2 - i * 0.5]} f={f} k={i} />;
      })}
      {Array.from({ length: links }, (_, i) => {
        const a = i / links;
        const b = (i + 1) / links;
        const P = (k: number): V3 => [hand[0] + (ring[0] - hand[0]) * k, hand[1] + (ring[1] - hand[1]) * k, hand[2] + (ring[2] - hand[2]) * k];
        return <Stick key={i} a={P(a)} b={P(b)} c={i % 2 ? "#5a606a" : "#3a3f48"} r={0.028} />;
      })}
      <group position={anchorP} rotation={[-spin, 0.5, 0]}>
        <Anchor />
      </group>
      <Burst t={t} at={44.3} p={[0, FLY_H + 1.2, 0]} c="#ffffff" size={2.2} len={0.5} face={[0, 0, 0]} />
      <Burst t={t} at={45.7} p={[LAND[0], 0.05, LAND[2]]} c="#fff1d0" size={2.6} face={[-Math.PI / 2, 0, 0]} />
      <Shards t={t} at={45.7} p={[LAND[0], 0.1, LAND[2]]} c="#e6d2a0" n={16} seed={3} spread={2.8} />
    </PsxCanvas>
  );
};

const BOUQUET = [[-0.06, 0.12, "#e86a5a"], [0.05, 0.14, "#f29bb5"], [0, 0.18, "#f2c14e"], [0.08, 0.09, "#b28ad9"], [-0.08, 0.08, "#fff1a0"]] as const;
const Bouquet: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <Cyl top={0.05} bot={0.02} h={0.22} p={[0, 0, 0]} c="#4f9a3a" />
    {BOUQUET.map(([x, y, c], i) => (
      <Ball key={i} rad={0.06} p={[x, y, 0.02]} c={c} e={0.2} />
    ))}
  </group>
);

const Classroom: React.FC<{ f: number }> = ({ f }) => (
  <>
    <Room
      f={f}
      wall="#d9a06a"
      outside={
        <>
          <Bay f={f} y={-4} />
          <Sun p={[4, 3, -90]} r={6} c="#ffd08a" />
        </>
      }
    />
    <Box s={[0.2, 3.2, 6]} p={[2.5, 1.6, 1]} c="#d9a06a" />
    <Box s={[0.1, 1.1, 1.8]} p={[-2.38, 1.7, 0.6]} c="#2f4a3a" />
    {[0, 1, 2, 3].map((i) => (
      <Box key={i} s={[0.01, 0.02, 0.9 - i * 0.12]} p={[-2.32, 2.0 - i * 0.2, 0.4 + Math.sin(i * 2) * 0.2]} c="#e8e8e0" />
    ))}
    <Box s={[1.1, 0.06, 0.6]} p={[-1.3, 0.76, 0.9]} c="#7a4e30" />
    <Box s={[0.06, 0.76, 0.06]} p={[-1.8, 0.38, 0.65]} c="#5a3a22" />
    <Box s={[0.06, 0.76, 0.06]} p={[-0.8, 0.38, 0.65]} c="#5a3a22" />
    <Box s={[0.06, 0.76, 0.06]} p={[-1.8, 0.38, 1.15]} c="#5a3a22" />
    <Box s={[0.06, 0.76, 0.06]} p={[-0.8, 0.38, 1.15]} c="#5a3a22" />
    <Box s={[0.45, 0.06, 0.45]} p={[-1.75, 0.45, 0.9]} c="#5a3a22" />
  </>
);

const Puisi: React.FC<SceneProps> = ({ f, t }) => {
  if (t < 48.8) {
    const inn = ease(t, 46.2, 47.1);
    const offer = ease(t, 47.3, 47.8);
    const bow = ease(t, 48.3, 48.7);
    const take = ease(t, 48.4, 48.75);
    const x = 2.0 - inn * 1.9;
    const give: V3 = [-1.0 - offer * 0.25, -0.15, -0.9];
    const me: Pose = inn < 1 ? { ...walk(f * 0.22, 0.45), x, z: 0.9, yaw: -Math.PI / 2 } : { x, z: 0.9, yaw: -Math.PI / 2, armL: give, armR: give, lean: bow * 0.4, headPitch: bow * 0.3 };
    const tGive: V3 = [-0.9 - take * 0.3, -0.1, -1.0];
    const teacher: Pose = { ...SIT_CHAIR, x: -1.75, z: 0.9, yaw: Math.PI / 2, armL: take > 0 ? tGive : [-0.85, 0.2, -1.1], armR: take > 0 ? tGive : [-0.85, 0.2, -1.1], headPitch: -0.15 };
    const hl = handPos(-1, give, me);
    const hr = handPos(1, give, me);
    const tl = handPos(-1, tGive, teacher);
    const tr = handPos(1, tGive, teacher);
    const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    const gm = mid(hl, hr);
    const tm = mid(tl, tr);
    const held: V3 = take >= 1 ? tm : inn < 1 ? [x - 0.3, 1.0, 0.9] : gm;
    const cam = wide({ position: [-0.3, 1.7, 4.8], fov: 50, target: [-0.8, 1.15, 0.9] });
    return (
      <PsxCanvas bg={sky(GOLD)} camera={cam} fog={OUT} light={1.1 + take * 0.08} grade={LOOK} tint={SUNNY}>
        <Classroom f={f} />
        <Guy o={TEACHER} pose={teacher} />
        <Guy o={MURIA} pose={me} />
        <Bouquet p={[held[0] - 0.08, held[1] + 0.08, held[2] + 0.06]} />
        <Book p={[held[0] + 0.1, held[1], held[2] - 0.06]} r={[0, 0, 1.2]} s={0.8} />
        <Burst t={t} at={48.4} p={[(gm[0] + tm[0]) / 2, 1.2, 0.9]} c="#ffe8b0" size={1.6} len={0.6} />
      </PsxCanvas>
    );
  }
  const k = ease(t, 48.8, END);
  const cam: Cam = { position: [2 + k * 8, 3 + k * 10, 8 + k * 24], fov: 50, target: [0, 1.5 - k * 0.5, -2 - k * 4] };
  return (
    <PsxCanvas bg={sky(GOLD, RED, k * 0.5)} camera={cam} fog={[40, 200]} light={1.1 - k * 0.08} grade={LOOK} tint={k > 0.5 ? DUSK : SUNNY}>
      <group position={[0, 0, 0]}>
        <Box s={[3.2, 2.4, 2.6]} p={[0, 1.2, 0]} c="#f2c14e" />
        <Box s={[1.0, 0.8, 0.05]} p={[0.4, 1.4, 1.31]} c="#ffd9a0" e={0.6} />
        <Box s={[3.4, 0.12, 2.8]} p={[0, 2.45, 0]} c="#d8392f" />
        <Box s={[2.2, 0.1, 1.0]} p={[0, 0.05, 1.8]} c="#d9cbb0" />
      </group>
      <Guy o={TEACHER} pose={{ ...STAND, x: -0.3, z: 1.7, yaw: 0.3 }} scale={0.7} />
      <Guy o={MURIA} pose={{ ...STAND, x: 0.35, z: 1.8, yaw: -0.2, armL: [-0.4, 0.4, -0.3] }} scale={0.7} />
      <Houses p={[-6, 0, -1]} s={1.3} r={0.3} />
      <Houses p={[6, 0, -2]} s={1.3} r={-0.3} />
      <Houses p={[0, -2, 6]} s={1.6} r={Math.PI} />
      <Bay f={f} y={-1.5} sea={mixC("#22b4c6", "#d07060", k * 0.5)} />
      <Sun p={[-6, 6 - k * 5, -110]} r={8} c={mixC("#ffe0a0", "#ff8a4a", k)} />
      {[0, 1, 2, 3].map((i) => (
        <Gull key={i} p={[-6 + k * 14 + i * 1.6, 5 + i * 0.6 + k * 3, -4 - i * 2]} f={f} k={i} s={1.4} yaw={-Math.PI / 2} />
      ))}
    </PsxCanvas>
  );
};

const STARTS = [7.0, 10.7, 13.2, 15.5, 18.0, 20.9, 23.1, 24.8, 29.3, 32.3, 34.8, 36.3, 38.8, 41.3, 43.8, 46.2];
const LYRIC_END = 48.8;
const SCENE_LIST = [Pastura, Angin, Rewind, Pena, Harapan, Mimpi, Puas, Jalanan, Pasir, Risau, Layang, Bunga, Luz, Rindu, Jangkar, Puisi];
const SCENES = [{ scene: Intro, from: 0, to: STARTS[0] }, ...SCENE_LIST.map((scene, i) => ({ scene, from: STARTS[i], to: STARTS[i + 1] ?? END }))];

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
  m(230, { dy: -40, drift: 0.25 }),
  m(1480, { dx: -60 }),
  m(230, { dx: 60, color: "#ffe2d0" }),
  m(1480, { dy: 40, color: "#ffd8c8" }),
  m(230, { dy: 40, color: "#fff2c8" }),
  m(1480, { dy: -30, drift: -0.2 }),
  m(230, { s0: 0.9 }),
  m(1480, { dx: 50 }),
  m(230, { dy: 50, drift: 0.3 }),
  m(1480, { dy: -30, color: "#e2eef8" }),
  m(230, { dy: -50 }),
  m(1480, { s0: 0.85, color: "#ffe6f0" }),
  m(230, { dy: 40, color: "#fff2c8" }),
  m(1480, { dx: -40 }),
  m(230, { dy: -60, drift: -0.3 }),
  m(1480, { dy: 30, color: "#fff2c8" }),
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

const Fades: React.FC = () => {
  const f = useCurrentFrame();
  const inA = interpolate(f, [0, 18], [1, 0], clamp);
  const outA = interpolate(f, [MURIA_FRAMES - 20, MURIA_FRAMES - 1], [0, 1], clamp);
  return (
    <>
      <AbsoluteFill style={{ background: "#fff4e0", opacity: inA }} />
      <AbsoluteFill style={{ background: "#000", opacity: outA }} />
    </>
  );
};

export const Muria: React.FC = () => {
  const lyrics = useLyrics("muria-lyrics.txt");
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
            const e = STARTS[i + 1] ?? LYRIC_END;
            const a = Math.round(s * FPS);
            const b = Math.round(e * FPS);
            return (
              <Sequence key={`l${i}`} from={a} durationInFrames={b - a}>
                <Lyric text={lyrics[i]} m={MOVES[i]} d={b - a} times={wordTimes(lyrics[i].split(/\s+/).length, s, e)} />
              </Sequence>
            );
          })
        : null}
      <div style={{ position: "absolute", bottom: 120, left: 0, right: 0, textAlign: "center", fontFamily: "'Apple Garamond', Garamond, Georgia, serif", fontSize: 34, letterSpacing: 1, color: "#ffffff", opacity: 0.4, textShadow: "1px 1px 0 rgba(0,0,0,0.6)" }}>@kamuslarik808</div>
      <Fades />
      <Audio src={staticFile("muria.m4a")} />
    </AbsoluteFill>
  );
};
