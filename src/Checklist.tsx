import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Ball, Box, Cyl, Floor, Guy, Outfit, Pose, PsxCanvas } from "./Psx";
import { Lyric, Move, useLyrics } from "./SamaPanjang";
import { ease, punch, walk } from "./DiskoNeraka";
import { Glint } from "./MySwag";
import { Burst, Cam, handPos, pp, Shards, Stick, V3, wide } from "./ThreePoint";
import ENV from "./checklistEnv.json";
import RAW from "./checklistWords.json";

export const CHECKLIST_FRAMES = ENV.env.length;
const FPS = 30;
const END = CHECKLIST_FRAMES / FPS;
const PI = Math.PI;
const OFF = 0;
const W = (RAW as number[]).map((w) => w + OFF);
const COUNTS = [7, 7, 4, 3, 8, 5, 4, 9, 12];
const FIRST = COUNTS.map((_, i) => COUNTS.slice(0, i).reduce((a, b) => a + b, 0));
const LYRIC_END = W[W.length - 1] + 1.0;

type SceneProps = { f: number; d: number; t: number };

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixC = (a: string, b: string, k: number) => {
  const A = hex(a);
  const B = hex(b);
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * Math.min(1, Math.max(0, k))).toString(16).padStart(2, "0")).join("");
};
const sky = (c: string[]) => `linear-gradient(${c[0]}, ${c[1]} 46%, ${c[2]})`;
const mixSky = (a: string[], b: string[], k: number) => sky(a.map((c, i) => mixC(c, b[i], k)));
const jit = (f: number, s: number, amt: number) => Math.sin(f * 2.3 + s * 7.1) * amt;
const rnd = (s: number) => {
  let x = s;
  return () => ((x = (x * 16807) % 2147483647) / 2147483647);
};

const COVER = ["#5a64b0", "#9a9ad0", "#c4cce6"];
const NIGHT = ["#0c1230", "#1e2650", "#34386a"];
const DUSK = ["#3a3060", "#a0608a", "#e8a070"];
const LOOK = "saturate(1.08) contrast(1.1) brightness(1.04)";
const GRASS = "#4a9a4a";

const AMIR: Outfit = { hair: "fringe", glasses: "none", shaved: true, skin: "#d4a27c", top: "#ecebe6", topTex: "noise", pants: "#3a3a40", pantsTex: "noise", shoe: "#1a1a1c", sole: "#e8e6e0", baggy: true };
const GHOST: Outfit = { ...AMIR, skin: "#d8ecff", top: "#eef6ff", pants: "#c0d8f0", shoe: "#c0d8f0", sole: "#d8ecff" };
const BAPAK: Outfit = { hair: "slick", glasses: "rect", shaved: true, skin: "#b88660", top: "#6b4a2a", topTex: "plaid", placket: true, pants: "#2a2420", shoe: "#3a2a1e", sole: "#2a1e16" };
const IBU: Outfit = { hair: "long", glasses: "none", shaved: true, skin: "#c8946e", top: "#7a3f5c", topTex: "plaid", pants: "#3a2e4a", shoe: "#5a3a2a", sole: "#3a2a1e" };
const ADIK: Outfit = { hair: "mop", glasses: "none", shaved: true, skin: "#d0a07a", top: "#f0c040", pants: "#3a5a8a", shoe: "#e8e6e0", sole: "#c8c8c8" };
const KIN = ["#c84a3a", "#3a7ac8", "#8a5ac8", "#3aa07a", "#d08a30", "#c84a8a", "#5a8a3a", "#4a4a8a"].map((c, i): Outfit => ({ hair: i % 3 === 0 ? "long" : i % 3 === 1 ? "slick" : "mop", glasses: "none", shaved: true, skin: ["#c8946e", "#b88660", "#d4a27c"][i % 3], top: c, pants: "#2a2a30", shoe: "#1a1a1c", sole: "#c8c8c8" }));

const STAND: Pose = { armL: [0, 0.1, 0], armR: [0, 0.1, 0] };
const KNEEL: Pose = { y: -0.5, legL: [0.05, 1.6], legR: [0.05, 1.6] };

const HeadOn: React.FC<{ pose: Pose; children: React.ReactNode }> = ({ pose, children }) => (
  <group position={[0, 1.84, 0]} rotation={[pose.headPitch ?? 0, pose.headYaw ?? 0, 0]} scale={0.82}>
    {children}
  </group>
);

const CHAIN = Array.from({ length: 18 }, (_, i) => {
  const a = (i / 18) * PI * 2;
  return { p: [Math.sin(a) * 0.4, 1.5 - Math.max(0, Math.cos(a)) * 0.14 + Math.max(0, -Math.cos(a)) * 0.04, Math.cos(a) * 0.27] as V3, r: a };
});
const Chain: React.FC = () => (
  <>
    {CHAIN.map((c, i) => (
      <mesh key={i} position={c.p} rotation={[i % 2 ? PI / 2 : 0, c.r + PI / 2, 0]}>
        <torusGeometry args={[0.05, 0.016, 4, 8]} />
        <meshLambertMaterial color="#a0a6ae" emissive="#30343a" flatShading />
      </mesh>
    ))}
  </>
);

const Tears: React.FC<{ k: number }> = ({ k }) =>
  k <= 0 ? null : (
    <>
      {[-1, 1].map((s) => (
        <Box key={s} s={[0.035, 0.2 * k, 0.012]} p={[s * 0.13, -0.06 - 0.1 * k, 0.33]} c="#a8dcff" e={0.6} />
      ))}
    </>
  );

const Amir: React.FC<{ pose: Pose; o?: Outfit; cry?: number; watch?: boolean; children?: React.ReactNode; s?: number }> = ({ pose, o = AMIR, cry = 0, watch, children, s }) => (
  <Guy o={o} pose={pose} scale={s}>
    <mesh position={[0, 1.53, 0.02]} rotation={[PI / 2 + 0.25, 0, 0]}>
      <torusGeometry args={[0.13, 0.03, 4, 12]} />
      <meshLambertMaterial color="#d83030" flatShading />
    </mesh>
    <Chain />
    <HeadOn pose={pose}>
      <Tears k={cry} />
    </HeadOn>
    {watch ? (
      <group position={[-0.4, 1.44, 0]} rotation={[pose.armL![0], 0, -pose.armL![1]]}>
        <group position={[0, -0.42, 0]} rotation={[pose.armL![2], 0, 0]}>
          <Box s={[0.21, 0.08, 0.21]} p={[0, -0.33, 0.01]} c="#e8bf45" e={0.25} />
          <Box s={[0.13, 0.085, 0.15]} p={[0, -0.33, 0.04]} c="#f4f2ea" />
        </group>
      </group>
    ) : null}
    {children}
  </Guy>
);

const Lying: React.FC<{ p: V3; yaw?: number; children: React.ReactNode }> = ({ p, yaw = 0, children }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <group rotation={[-PI / 2, 0, 0]}>{children}</group>
  </group>
);

const Hills: React.FC<{ c?: string }> = ({ c = GRASS }) => (
  <>
    <Floor c={c} size={80} t="noise" />
    {[[-14, -26, 12], [8, -32, 16], [26, -22, 10], [-30, -18, 9]].map(([x, z, r], i) => (
      <Ball key={i} rad={r} p={[x, -r * 0.55, z]} s={[1.4, 1, 1]} c={mixC(c, "#2a6a3a", i * 0.2)} detail={1} />
    ))}
    {[[-4, -6], [5, -8], [-7, -10], [3.5, -4.5], [-2.5, -9]].map(([x, z], i) => (
      <group key={`b${i}`} position={[x, 0, z]}>
        {[0, 1, 2].map((j) => (
          <Box key={j} s={[0.06, 0.5, 0.06]} p={[j * 0.12 - 0.12, 0.25, 0]} r={[0, 0, (j - 1) * 0.4]} c="#2a6a2a" />
        ))}
      </group>
    ))}
  </>
);

const Note: React.FC<{ p: V3; r?: V3; s?: number }> = ({ p, r = [0, 0, 0], s = 1 }) => (
  <group position={p} rotation={r} scale={s}>
    <Box s={[0.56, 0.012, 0.27]} c="#f2a0b4" />
    <Box s={[0.4, 0.016, 0.16]} c="#e07890" />
    <Ball rad={0.05} p={[0.18, 0.01, 0]} s={[1, 0.3, 1]} c="#f8d0da" />
  </group>
);

const Plane: React.FC<{ p: V3; r?: V3; s?: number }> = ({ p, r = [0, 0, 0], s = 1 }) => (
  <group position={p} rotation={r} scale={s}>
    <Cyl top={0.55} bot={0.55} h={7} r={[0, 0, PI / 2]} c="#e8e8ec" seg={10} />
    <mesh position={[3.9, 0, 0]} rotation={[0, 0, -PI / 2]}>
      <coneGeometry args={[0.55, 0.9, 10]} />
      <meshLambertMaterial color="#e8e8ec" flatShading />
    </mesh>
    <Box s={[1.6, 0.1, 7]} p={[0.2, -0.2, 0]} r={[0, 0.25, 0]} c="#d8d8de" />
    <Box s={[0.9, 1.6, 0.1]} p={[-3.1, 0.9, 0]} r={[0, 0, -0.3]} c="#e03050" />
    <Box s={[0.8, 0.08, 2.4]} p={[-3.1, 0.1, 0]} c="#d8d8de" />
    {[-1.8, 1.8].map((z) => (
      <Cyl key={z} top={0.25} bot={0.25} h={1} p={[0.6, -0.55, z]} r={[0, 0, PI / 2]} c="#b8b8c0" seg={8} />
    ))}
    {Array.from({ length: 9 }, (_, i) => (
      <Box key={i} s={[0.2, 0.14, 0.02]} p={[2.6 - i * 0.6, 0.18, 0.54]} c="#3a3e48" />
    ))}
  </group>
);

const Car: React.FC<{ p: V3; yaw?: number; c?: string }> = ({ p, yaw = 0, c = "#f2f2f2" }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <Box s={[1.8, 0.6, 4.2]} p={[0, 0.55, 0]} c={c} />
    <Box s={[1.6, 0.55, 2.1]} p={[0, 1.1, -0.2]} c={c} />
    <Box s={[1.5, 0.45, 0.05]} p={[0, 1.1, 0.86]} r={[-0.5, 0, 0]} c="#2a2e38" />
    <Box s={[1.62, 0.4, 1.7]} p={[0, 1.12, -0.25]} c="#2a2e38" />
    {[-0.6, 0.6].map((x) => (
      <Box key={x} s={[0.4, 0.12, 0.04]} p={[x, 0.65, 2.11]} c="#eaf6ff" e={0.8} />
    ))}
    {[[-0.9, 1.3], [0.9, 1.3], [-0.9, -1.3], [0.9, -1.3]].map(([x, z], i) => (
      <Cyl key={i} top={0.36} bot={0.36} h={0.24} p={[x, 0.36, z]} r={[0, 0, PI / 2]} c="#141416" seg={10} />
    ))}
  </group>
);

const BigWatch: React.FC<{ p: V3; r?: V3; s?: number; ang?: number; ang2?: number }> = ({ p, r = [0, 0, 0], s = 1, ang = 0.4, ang2 = -1.2 }) => (
  <group position={p} rotation={r} scale={s}>
    <Box s={[3.2, 2.6, 0.35]} c="#d8a050" />
    <Box s={[2.6, 2.0, 0.37]} c="#eef2f4" />
    <Box s={[2.3, 1.7, 0.38]} c="#eef2f4" />
    {Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * PI * 2;
      return <Box key={i} s={[0.06, 0.22, 0.02]} p={[Math.sin(a) * 1.05, Math.cos(a) * 0.8, 0.2]} r={[0, 0, -a]} c="#1a1a1c" />;
    })}
    <group position={[0, 0, 0.21]} rotation={[0, 0, -ang]}>
      <Box s={[0.08, 0.72, 0.02]} p={[0, 0.34, 0]} c="#1a1a1c" />
    </group>
    <group position={[0, 0, 0.22]} rotation={[0, 0, -ang2]}>
      <Box s={[0.1, 0.5, 0.02]} p={[0, 0.24, 0]} c="#1a1a1c" />
    </group>
    <Ball rad={0.1} p={[0, 0, 0.23]} c="#1a1a1c" />
    <Cyl top={0.22} bot={0.22} h={0.3} p={[1.75, 0, 0]} r={[0, 0, PI / 2]} c="#d8a050" seg={8} />
    <Ball rad={0.1} p={[1.95, 0, 0]} c="#3a4a8a" />
  </group>
);

const Atm: React.FC<{ p: V3; yaw?: number; zero?: number }> = ({ p, yaw = 0, zero = 1 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <Box s={[1.6, 2.6, 1.0]} p={[0, 1.3, 0]} c="#9aa0a8" t="noise" />
    <Box s={[1.2, 0.9, 0.05]} p={[0, 1.85, 0.51]} c="#1a2ed0" e={0.5} />
    <group position={[0, 1.85, 0.55]} scale={zero}>
      <mesh scale={[0.75, 1, 1]}>
        <torusGeometry args={[0.24, 0.05, 4, 14]} />
        <meshBasicMaterial color="#f2f6ff" />
      </mesh>
    </group>
    <Box s={[1.2, 0.3, 0.3]} p={[0, 1.1, 0.6]} r={[0.5, 0, 0]} c="#7a8088" />
    <Box s={[0.5, 0.04, 0.05]} p={[0, 0.9, 0.52]} c="#1a1a1c" />
  </group>
);

const Calendar: React.FC<{ p: V3; flip: number; s?: number; red?: boolean }> = ({ p, flip, s = 1, red }) => {
  const k = flip % 1;
  return (
    <group position={p} scale={s}>
      <Box s={[1.2, 1.3, 0.06]} p={[0, -0.65, -0.03]} c="#f2f0ea" />
      <Box s={[1.2, 0.3, 0.07]} p={[0, -0.15, -0.02]} c={red ? "#e03030" : "#3a6ac8"} />
      {Array.from({ length: 12 }, (_, i) => <Box key={i} s={[0.16, 0.12, 0.02]} p={[-0.42 + (i % 4) * 0.28, -0.55 - Math.floor(i / 4) * 0.25, 0.01]} c="#c8c4bc" />)}
      <group rotation={[k * PI * 0.9, 0, 0]}>
        <Box s={[1.2, 1.3, 0.03]} p={[0, -0.65, 0.04]} c="#fbfaf6" />
      </group>
      <Box s={[0.9, 0.08, 0.1]} p={[0, 0.02, 0]} c="#8a8a90" />
    </group>
  );
};

const Moon: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s} rotation={[0, 0, -0.6]}>
    <mesh>
      <torusGeometry args={[1, 0.32, 6, 18, PI * 1.15]} />
      <meshBasicMaterial color="#fff2b0" />
    </mesh>
  </group>
);

const NOTES = (() => {
  const r = rnd(7);
  return Array.from({ length: 40 }, () => ({ x: (r() - 0.5) * 7, z: (r() - 0.5) * 5, ph: r(), sp: 0.5 + r() * 0.5, rot: r() * 6 }));
})();
const Rain: React.FC<{ t: number; on: number; h?: number; cx?: number }> = ({ t, on, h = 6, cx = 0 }) =>
  on <= 0 ? null : (
    <>
      {NOTES.map((n, i) => {
        const y = h - (((t * n.sp + n.ph) % 1) * h);
        return <Note key={i} p={[cx + n.x, y, n.z]} r={[Math.sin(t * 3 + i) * 0.6, n.rot + t, Math.cos(t * 2.5 + i) * 0.5]} s={on} />;
      })}
    </>
  );

const Kirim: React.FC<SceneProps> = ({ f, t }) => {
  const tap = punch(t, W[2], 0.3);
  const wide2 = t >= W[4] - 0.05;
  const pose: Pose = { ...STAND, armL: [-1.0, -0.2, -1.2], armR: [-0.9 - tap * 0.2, 0.3, -1.4 + tap * 0.3], headPitch: 0.35 };
  const phone = handPos(-1, pose.armL as V3, pose);
  const moon = ease(t, W[5] - 0.1, W[5] + 0.3);
  const cam: Cam = wide2 ? { position: [4, 3.2, 7], fov: 58, target: [-1.5, 3.2, -6] } : wide({ position: [1.2, 1.9, 3.4], fov: 50, target: [0, 1.4, 0] });
  const go = t - W[2];
  return (
    <PsxCanvas bg={sky(COVER)} light={1.05} grade={LOOK} fog={[20, 70]} camera={cam}>
      <Hills />
      <Amir pose={pose} />
      <group position={[phone[0], phone[1] + 0.05, phone[2] + 0.05]} rotation={[-0.6, 0, 0]}>
        <Box s={[0.14, 0.26, 0.02]} c="#141416" />
        <Box s={[0.12, 0.22, 0.022]} c="#f2a0b4" e={0.6} />
      </group>
      {go > 0
        ? Array.from({ length: 24 }, (_, i) => {
            const k = (go * 0.55 - i * 0.05) % 1.2;
            if (k < 0 || k > 1) return null;
            const burst = t >= W[4] ? 1.6 : 1;
            return <Note key={i} p={[phone[0] - k * 9 + Math.sin(i * 2.1) * k * burst, phone[1] + Math.sin(k * PI) * 5 + k * 2, phone[2] - k * 14 + Math.cos(i * 1.7) * k * burst]} r={[k * 6 + i, k * 4, i]} s={1 + k} />;
          })
        : null}
      <group position={[-9, 0, -24]}>
        <Box s={[3, 2, 2.4]} p={[0, 1, 0]} c="#d8a070" />
        <mesh position={[0, 2.6, 0]} rotation={[0, PI / 4, 0]}>
          <coneGeometry args={[2.4, 1.4, 4]} />
          <meshLambertMaterial color="#b84a30" flatShading />
        </mesh>
      </group>
      <Burst t={t} at={W[4]} p={[-4, 5, -10]} c="#f2a0b4" size={5} />
      {moon > 0 ? <Moon p={[-7, 3 + moon * 7, -20]} s={2.2 * moon} /> : null}
      {t >= W[6] - 0.1 ? <Calendar p={[0.2, 5.0, -3]} flip={(t - W[6]) * 4} s={1.4} /> : null}
      <Glint p={[phone[0], phone[1] + 0.15, phone[2] + 0.1]} f={f} size={tap > 0 ? 0.3 : 0} />
    </PsxCanvas>
  );
};

const FAM: { o: Outfit; x: number; z: number; s: number; k: number }[] = [
  { o: BAPAK, x: -1.4, z: -0.4, s: 1, k: 0 },
  { o: IBU, x: 1.3, z: -0.5, s: 0.95, k: 1.3 },
  { o: ADIK, x: 0.6, z: 0.6, s: 0.65, k: 2.1 },
];
const Keluarga: React.FC<SceneProps> = ({ f, t }) => {
  const lift = ease(t, W[12] - 0.3, W[13] + 0.2);
  const cheer = (k: number): Pose => ({ y: Math.abs(Math.sin(f * 0.3 + k)) * 0.15, armL: [-2.6 + Math.sin(f * 0.3 + k) * 0.3, 0.3, -0.3], armR: [-2.6 - Math.sin(f * 0.3 + k) * 0.3, 0.3, -0.3], headPitch: -0.3 });
  const give = Math.abs(Math.sin(f * 0.2));
  const amir: Pose = { ...STAND, z: 0.2, armR: [-1.2 - give * 0.3, 0.2, -0.3], armL: [-0.4, 0.1, -0.5] };
  const cam: Cam = wide({ position: [0.8 + lift * 1.5, 1.9 + lift * 3.5, 4.6 + lift * 3], fov: 52, target: [0, 1.2 - lift * 0.3, 0] });
  return (
    <PsxCanvas bg={sky(COVER)} light={1.05} grade={LOOK} fog={[20, 70]} camera={cam}>
      <Hills />
      <Amir pose={amir} />
      {FAM.map((m, i) => (
        <Guy key={i} o={m.o} pose={{ ...cheer(m.k), x: m.x, z: m.z, yaw: -m.x * 0.25 }} scale={m.s} />
      ))}
      {KIN.map((o, i) => {
        const a = PI / 2 + (i / (KIN.length - 1)) * PI;
        const k = pp(t, W[12] + i * 0.05, 0.15);
        return k <= 0 ? null : <Guy key={`k${i}`} o={o} pose={{ ...cheer(i), x: Math.sin(a) * 3.4, z: Math.cos(a) * 2.6 - 0.8, yaw: a + PI }} scale={k} />;
      })}
      <Rain t={t} on={ease(t, STARTS_[1], STARTS_[1] + 0.3)} h={7} />
      <Burst t={t} at={W[12]} p={[0, 0.2, 0]} c="#f2a0b4" size={4} face={[-PI / 2, 0, 0]} />
    </PsxCanvas>
  );
};

const Dice: React.FC<{ p: V3; r: V3; s?: number }> = ({ p, r, s = 1 }) => (
  <group position={p} rotation={r} scale={s}>
    <Box s={[1, 1, 1]} c="#f4f2ec" />
    {[[0, 0]].map(([x, y], i) => <Ball key={`a${i}`} rad={0.1} p={[x, y, 0.5]} s={[1, 1, 0.3]} c="#d02a2a" />)}
    {[[-0.25, -0.25], [0.25, 0.25]].map(([x, y], i) => <Ball key={`b${i}`} rad={0.09} p={[x, 0.5, y]} s={[1, 0.3, 1]} c="#141416" />)}
    {[[-0.25, -0.25], [0, 0], [0.25, 0.25]].map(([x, y], i) => <Ball key={`c${i}`} rad={0.09} p={[0.5, x, y]} s={[0.3, 1, 1]} c="#141416" />)}
  </group>
);
const Banting: React.FC<SceneProps> = ({ f, t }) => {
  const up = ease(t, STARTS_[2], W[15] - 0.12);
  const slam = ease(t, W[15] - 0.12, W[15]);
  const lift = up * (1 - slam);
  const pose: Pose = { ...STAND, armL: [-PI * 0.9 * lift - 1.0 * slam, 0.2, -0.3 * lift], armR: [-PI * 0.9 * lift - 1.0 * slam, 0.2, -0.3 * lift], lean: slam * 0.35, headPitch: -0.2 * lift + 0.3 * slam, legL: [-0.2 * slam, 0.3 * slam], legR: [0.2 * slam, 0.1 * slam] };
  const crateY = t < W[15] ? 0.9 + lift * 1.9 : 0.4;
  const crateZ = t < W[15] ? 0.55 - lift * 0.3 : 0.9;
  const dice = (i: number): { p: V3; r: V3 } => {
    const t0 = W[16] + i * 0.08;
    const land = t0 + 0.22;
    if (t < t0) return { p: [-2 + i * 4, 9, -1], r: [0, 0, 0] };
    if (t < land) {
      const k = (t - t0) / 0.22;
      return { p: [(-2 + i * 4) * (1 - k * 0.3), 9 - k * 8.5, -1 + k], r: [k * 2, k * 1.5, 0] };
    }
    const roll = Math.min(1, (t - land) / (W[17] - land + 0.15));
    const e = 1 - (1 - roll) * (1 - roll);
    return { p: [(-2 + i * 4) * 0.7 + (i ? 1 : -1) * e * 1.2, 0.5 + Math.abs(Math.sin(e * PI * 2)) * 0.6 * (1 - e), 0 + e * 1.4], r: [2 + e * PI * 1.5, 1.5 + e * 0.5 * (i ? 1 : -1), 0] };
  };
  const cam: Cam = t < W[16] ? wide({ position: [2.2, 1.6, 4.0], fov: 52, target: [0, 1.4, 0.3] }) : wide({ position: [0.5, 3.2, 6.5], fov: 54, target: [0, 0.8, 0.4] });
  return (
    <PsxCanvas bg={sky(DUSK)} light={1.0} grade={LOOK} fog={[20, 70]} camera={cam}>
      <Hills c="#5a8a3a" />
      <Amir pose={pose} />
      <group position={[0, crateY, crateZ]}>
        <Box s={[1.1, 0.8, 0.8]} c="#a07040" t="noise" />
        <Box s={[1.14, 0.1, 0.84]} p={[0, 0.25, 0]} c="#7a5030" />
        <Box s={[1.14, 0.1, 0.84]} p={[0, -0.25, 0]} c="#7a5030" />
      </group>
      <Burst t={t} at={W[15]} p={[0, 0.05, 0.9]} c="#d8c8a0" size={2.5} face={[-PI / 2, 0, 0]} />
      <Shards t={t} at={W[15]} p={[0, 0.3, 0.9]} c="#c8b080" n={12} />
      {[0, 1].map((i) => {
        const d = dice(i);
        return <Dice key={i} p={d.p} r={d.r} s={1.1} />;
      })}
      <Burst t={t} at={W[16] + 0.22} p={[-1.4, 0.05, 0]} c="#ffffff" size={2.2} face={[-PI / 2, 0, 0]} />
      <Burst t={t} at={W[16] + 0.3} p={[2.8, 0.05, 0]} c="#ffffff" size={2.2} face={[-PI / 2, 0, 0]} />
      {t > W[15] && t < W[16] ? [-1, 1].map((s) => <Ball key={s} rad={0.05} p={[s * 0.25, 1.9 - (t - W[15]) * 2, 0.35]} c="#a8dcff" e={0.6} />) : null}
    </PsxCanvas>
  );
};

const Hantu: React.FC<SceneProps> = ({ f, t }) => {
  const bob = Math.sin(t * 4) * 0.15;
  const drift = (t - STARTS_[3]) * 1.4;
  const pose: Pose = { ...STAND, x: drift - 1, y: 1.0 + bob, armL: [-1.5, 0.1, 0], armR: [-1.5, 0.1, 0], legL: [0.3, 0.6], legR: [0.2, 0.7], headPitch: 0.15, yaw: 0.5 };
  const flare = pp(t, W[20], 0.15);
  const cam: Cam = wide({ position: [pose.x! + 0.4, 2.2, 4.6], fov: 52, target: [pose.x! - 0.9, 1.8, 0] });
  return (
    <PsxCanvas bg={sky(NIGHT)} light={0.9} grade={LOOK} fog={[14, 50]} camera={cam}>
      <Hills c="#1e3a2a" />
      <Moon p={[6, 12, -30]} s={2.5} />
      {[0.7, 1.4, 2.1].map((dx, i) => (
        <Guy key={i} o={{ ...GHOST, top: ["#8fb0e0", "#6a8ac0", "#4a6aa0"][i], skin: ["#8fb0e0", "#6a8ac0", "#4a6aa0"][i], pants: ["#7a9ad0", "#5a7ab0", "#3a5a90"][i] }} pose={{ ...pose, x: pose.x! - dx, y: pose.y! - Math.sin((t - i * 0.15) * 4) * 0.1 }} scale={1 - i * 0.08} />
      ))}
      <Amir pose={pose} o={GHOST} />
      <mesh position={[pose.x!, 0.02, 0]} rotation={[-PI / 2, 0, 0]}>
        <circleGeometry args={[0.7, 12]} />
        <meshBasicMaterial color="#8fd0ff" transparent opacity={0.25} />
      </mesh>
      <Burst t={t} at={W[20]} p={[pose.x!, 2.0, 0.3]} c="#cfe6ff" size={2.4} />
      <Glint p={[pose.x! + 0.1, 2.0, 0.4]} f={f} size={flare > 0 ? 0.4 : 0} />
      {[-3, 2, 6, 10].map((x, i) => (
        <group key={i} position={[x, 0, -6 - i]}>
          <Box s={[0.5, 1.0, 0.15]} p={[0, 0.5, 0]} c="#6a6e7a" />
          <Box s={[0.7, 0.14, 0.16]} p={[0, 0.75, 0]} c="#6a6e7a" />
        </group>
      ))}
    </PsxCanvas>
  );
};

const STALL_CLOCKS = [-1.2, -0.6, 0, 0.6, 1.2];
const Jual: React.FC<SceneProps> = ({ f, t }) => {
  const market = t >= W[25] - 0.05;
  if (!market) {
    const cyc = (t - STARTS_[4]) / (W[24] - STARTS_[4]);
    const night = (1 - Math.cos(cyc * PI * 4)) / 2;
    const sw = Math.sin(f * 0.5);
    const pose: Pose = { ...STAND, armR: [-2.4 - sw * 0.9, 0.2, -0.4], armL: [-0.6, 0.2, -0.8], lean: Math.max(0, -sw) * 0.2, headPitch: 0.3 };
    const ha = handPos(1, pose.armR as V3, pose);
    const sunA = cyc * PI * 4;
    return (
      <PsxCanvas bg={mixSky(COVER, NIGHT, night)} light={1.05 - night * 0.3} grade={LOOK} fog={[20, 70]} camera={wide({ position: [2.6, 2.4, 4.6], fov: 54, target: [0, 1.6, -0.5] })}>
        <Hills c={mixC(GRASS, "#1e3a2a", night)} />
        <Ball rad={1.4} p={[-Math.cos(sunA) * 14, 4 + Math.sin(sunA) * 9, -25]} c="#ffd860" e={1} />
        <Moon p={[Math.cos(sunA) * 14, 4 - Math.sin(sunA) * 9, -26]} s={1.6} />
        <Amir pose={pose} />
        <Stick a={ha} b={[ha[0] + 0.1, ha[1] + 0.5, ha[2] + 0.2]} c="#7a5030" r={0.03} />
        <Box s={[0.4, 0.2, 0.2]} p={[ha[0] + 0.1, ha[1] + 0.55, ha[2] + 0.2]} c="#6a6e78" />
        <Box s={[0.8, 0.3, 0.8]} p={[0.1, 0.15, 0.9]} c="#8a8a90" t="noise" />
        <Calendar p={[-2.2, 3.6, -1.5]} flip={cyc * 7} s={1.4} red={cyc < 0.08 || cyc > 0.92} />
        <Burst t={t} at={W[22]} p={[-2.2, 2.9, -1.4]} c="#e03030" size={1.6} />
        <Burst t={t} at={W[24]} p={[-2.2, 2.9, -1.4]} c="#e03030" size={1.6} />
        <Shards t={t} at={W[23]} p={[ha[0], 0.3, 0.9]} c="#ffd860" n={6} spread={1.5} />
      </PsxCanvas>
    );
  }
  const self = ease(t, W[26] - 0.15, W[26] + 0.1) - ease(t, W[27] - 0.1, W[27] + 0.1);
  const pose: Pose = { ...STAND, z: -0.6, armR: self > 0.01 ? [-1.2 * self, -0.5 * self, -1.6 * self] : [-1.1, 0.2, -0.6], armL: [-1.1, -0.1, -0.7], headPitch: 0.1 };
  const taken = (i: number) => (i === 1 ? W[25] : i === 3 ? W[27] : i === 4 ? W[28] : 99);
  const cam: Cam = wide({ position: [1.2, 3.4, 4.4], fov: 52, target: [0, 1.2, -0.3] });
  return (
    <PsxCanvas bg={sky(COVER)} light={1.05} grade={LOOK} fog={[20, 70]} camera={cam}>
      <Hills />
      <Box s={[3.4, 0.9, 1.0]} p={[0, 0.45, 0.3]} c="#a07040" t="noise" />
      {[-1.6, 1.6].map((x) => <Stick key={x} a={[x, 0, 0.75]} b={[x, 2.8, 0.75]} c="#7a5030" r={0.05} />)}
      {Array.from({ length: 8 }, (_, i) => (
        <Box key={i} s={[0.44, 0.08, 1.4]} p={[-1.54 + i * 0.44, 2.85, 0.2]} r={[-0.25, 0, 0]} c={i % 2 ? "#f2f0ea" : "#d83a3a"} />
      ))}
      <Amir pose={pose}>
        <Stick a={[0, 1.38, 0.24]} b={[0.1, 1.18, 0.3]} c="#c8c8c8" r={0.006} />
        <group position={[0.12, 1.1, 0.3]} scale={1 + pp(t, W[26], 0.12) * 0.4} rotation={[0, 0, Math.sin(f * 0.4) * 0.2]}>
          <Box s={[0.16, 0.1, 0.01]} c="#f2e8c8" />
          <Ball rad={0.015} p={[-0.05, 0, 0.01]} c="#c83030" />
        </group>
      </Amir>
      {STALL_CLOCKS.map((x, i) => {
        const tk = taken(i);
        const k = Math.min(1, Math.max(0, (t - tk) / 0.35));
        return (
          <group key={i} position={[x + k * 0.4, 1.12 + k * 0.6, 0.45 + k * 1.6]} rotation={[-0.3, 0, 0]} scale={1 - k * 0.3}>
            <Cyl top={0.2} bot={0.2} h={0.08} r={[PI / 2, 0, 0]} c="#f4f2ec" seg={12} />
            <Box s={[0.02, 0.15, 0.02]} p={[0, 0.06, 0.05]} r={[0, 0, -f * 0.05 - i]} c="#141416" />
            <Ball rad={0.06} p={[0, 0.22, 0]} c={["#e03030", "#3a6ac8", "#e8bf45", "#3aa07a", "#8a5ac8"][i]} />
          </group>
        );
      })}
      {[0, 1, 2].map((i) => {
        const at = [W[25], W[27], W[28]][i];
        const x = [-0.6, 0.6, 1.2][i];
        const k = ease(t, at - 0.4, at);
        const g = ease(t, at + 0.1, at + 0.8);
        return <Guy key={i} o={KIN[i + 2]} pose={{ ...walk(f * 0.4, 0.4 * (1 - k + g)), x: x + 2.5 * (1 - k) + g * 2, z: 1.7, yaw: PI - 0.4 + g * 1.8, armR: k > 0.9 && g < 0.5 ? [-1.3, 0, -0.3] : [0, 0.1, 0] }} />;
      })}
      <Burst t={t} at={W[26]} p={[0.12, 1.1, 0.4]} c="#ffd860" size={1} />
    </PsxCanvas>
  );
};

const Hourglass: React.FC<{ p: V3; sand: number; s?: number }> = ({ p, sand, s = 1 }) => (
  <group position={p} scale={s}>
    {[0, 3].map((y) => <Cyl key={y} top={1.0} bot={1.0} h={0.2} p={[0, y, 0]} c="#7a5030" seg={10} />)}
    {[0, 1, 2].map((i) => {
      const a = (i / 3) * PI * 2;
      return <Stick key={i} a={[Math.sin(a) * 0.9, 0, Math.cos(a) * 0.9]} b={[Math.sin(a) * 0.9, 3, Math.cos(a) * 0.9]} c="#7a5030" r={0.06} />;
    })}
    {[0.8, 2.2].map((y, i) => (
      <mesh key={i} position={[0, y, 0]} rotation={[i ? 0 : PI, 0, 0]}>
        <coneGeometry args={[0.75, 1.4, 10, 1, true]} />
        <meshLambertMaterial color="#cfe6ee" transparent opacity={0.35} side={2} />
      </mesh>
    ))}
    {sand > 0.02 ? (
      <mesh position={[0, 1.5 + 0.7 * sand * 0.5, 0]} rotation={[PI, 0, 0]} scale={[sand, sand, sand]}>
        <coneGeometry args={[0.7, 1.3, 10]} />
        <meshLambertMaterial color="#e8c070" flatShading />
      </mesh>
    ) : null}
    <mesh position={[0, 0.1 + (1 - sand) * 0.55, 0]} scale={[Math.max(0.05, 1 - sand), Math.max(0.05, 1 - sand), Math.max(0.05, 1 - sand)]}>
      <coneGeometry args={[0.72, 1.1, 10]} />
      <meshLambertMaterial color="#e8c070" flatShading />
    </mesh>
    {sand > 0.02 ? <Box s={[0.03, 1.2, 0.03]} p={[0, 0.9, 0]} c="#e8c070" /> : null}
  </group>
);
const Habis: React.FC<SceneProps> = ({ f, t }) => {
  const sand = 1 - ease(t, STARTS_[5], W[33]);
  const done = t >= W[33];
  const fall = ease(t, W[33], W[33] + 0.35);
  const pose: Pose = done
    ? { ...KNEEL, y: -0.5 * fall, legL: [0.05, 1.6 * fall], legR: [0.05, 1.6 * fall], armL: [-0.8, 0.1, -1.6], armR: [-0.8, 0.1, -1.6], headPitch: 0.4 }
    : { ...STAND, yaw: -0.5 + ease(t, W[31] - 0.2, W[31]) * 0.4, armL: [-0.3, 0.3, -0.4], armR: [-0.2, 0.2, -0.3], headYaw: -0.4, headPitch: -0.2 + ease(t, W[32], W[33]) * 0.3 };
  const cam: Cam = done ? wide({ position: [1.0, 1.5, 3.6], fov: 50, target: [-0.3, 1.0, 0] }) : wide({ position: [1.8, 2.1, 5.2], fov: 54, target: [-0.8, 1.7, 0] });
  return (
    <PsxCanvas bg={mixSky(COVER, DUSK, ease(t, W[32], W[33]))} light={1.05 - fall * 0.3} grade={LOOK} fog={[20, 70]} camera={cam}>
      <Hills />
      <Hourglass p={[-2.2, 0, -0.8]} sand={sand} s={1.1} />
      <Amir pose={pose} cry={done ? ease(t, W[33], W[33] + 0.5) : 0} />
      <Burst t={t} at={W[33]} p={[-2.2, 0.4, -0.8]} c="#e8c070" size={2.4} face={[-PI / 2, 0, 0]} />
      <Shards t={t} at={W[33]} p={[0, 0.2, 0.3]} c="#c8d8e8" n={8} spread={1.6} />
    </PsxCanvas>
  );
};

const ITEMS = ["car", "plane", "watch", "money"] as const;
const Icon: React.FC<{ k: (typeof ITEMS)[number] }> = ({ k }) =>
  k === "car" ? (
    <group scale={0.22}>
      <Car p={[0, -1.2, 0]} yaw={PI / 2} />
    </group>
  ) : k === "plane" ? (
    <Plane p={[0, 0, 0]} s={0.25} />
  ) : k === "watch" ? (
    <BigWatch p={[0, 0, 0]} s={0.28} />
  ) : (
    <>
      {[0, 1, 2].map((i) => <Note key={i} p={[i * 0.05, i * 0.03, 0]} r={[PI / 2, 0, i * 0.2]} s={1.2} />)}
    </>
  );
const Checklist_: React.FC<SceneProps> = ({ f, t }) => {
  const at = [W[34], W[35], W[36], W[37]];
  const nod = Math.abs(Math.sin(f * 0.25));
  const pose: Pose = { ...STAND, x: 1.3, z: 1.0, yaw: -2.6, armR: [-2.2, 0.3, -0.3 - nod * 0.3], armL: [-0.3, 0.2, -0.6], headPitch: -0.35 };
  const cam: Cam = wide({ position: [2.0, 2.4, 6.4], fov: 56, target: [-0.2, 2.5, -1] });
  return (
    <PsxCanvas bg={sky(COVER)} light={1.05} grade={LOOK} fog={[20, 70]} camera={cam}>
      <Hills />
      <group position={[-0.6, 3.0, -1.2]} rotation={[0, 0.15, 0]}>
        <Box s={[3.6, 4.6, 0.2]} c="#a07040" t="noise" />
        <Box s={[3.3, 4.2, 0.22]} p={[0, -0.1, 0.02]} c="#f6f4ee" />
        <Box s={[1.2, 0.4, 0.3]} p={[0, 2.25, 0.05]} c="#b8bcc4" />
        {ITEMS.map((it, i) => {
          const y = 1.4 - i * 0.95;
          const k = pp(t, at[i], 0.12);
          const big = i === 3 ? 1.5 : 1;
          return (
            <group key={it} position={[0, y, 0.14]}>
              <Box s={[0.5, 0.5, 0.04]} p={[-1.1, 0, 0]} c="#2a2a30" />
              <Box s={[0.4, 0.4, 0.05]} p={[-1.1, 0, 0]} c="#f6f4ee" />
              <group position={[0.5, 0, 0.2]} scale={0.8}>
                <Icon k={it} />
              </group>
              {k > 0 ? (
                <group position={[-1.05, 0.05, 0.08]} scale={k * big}>
                  <Box s={[0.12, 0.3, 0.05]} p={[-0.1, -0.06, 0]} r={[0, 0, 0.6]} c="#2aa040" />
                  <Box s={[0.12, 0.6, 0.05]} p={[0.1, 0.08, 0]} r={[0, 0, -0.5]} c="#2aa040" />
                </group>
              ) : null}
            </group>
          );
        })}
      </group>
      <Amir pose={pose} />
      {t >= at[0] ? <group scale={pp(t, at[0], 0.15)}><Car p={[3.6, 0, -3.5]} yaw={-0.6} /></group> : null}
      {t >= at[1] ? <Plane p={[-12 + (t - at[1]) * 9, 8.5, -12]} r={[0, 0, 0.08]} s={0.9} /> : null}
      {t >= at[2] ? <BigWatch p={[3.2, 6.2, -5]} r={[0.1, -0.3, 0.25]} s={0.75 * pp(t, at[2], 0.15)} ang={f * 0.05} /> : null}
      {t >= at[3]
        ? Array.from({ length: 8 }, (_, i) => <Note key={i} p={[-3.4 + (i % 3) * 0.2, 0.05 + i * 0.03, 0.6 + (i % 2) * 0.2]} r={[0, i * 0.4, 0]} s={1.2 * pp(t, at[3] + i * 0.02, 0.1)} />)
        : null}
      {at.map((a, i) => <Burst key={i} t={t} at={a} p={[-1.7, 4.4 - i * 0.95, -1.0]} c="#2aa040" size={i === 3 ? 2 : 1} />)}
    </PsxCanvas>
  );
};

const Time: React.FC<SceneProps> = ({ f, t }) => {
  const lie = t >= W[44];
  const push = Math.sin(f * 0.4);
  const ang = (t - STARTS_[7]) * 6 + (t > W[41] ? (t - W[41]) * 10 : 0);
  const ring = t >= W[45] ? jit(f, 4, 0.12) : 0;
  const pose: Pose = { ...STAND, z: -1.2, y: Math.max(0, Math.sin(f * 0.35)) * 0.3, armL: [-2.9 - push * 0.15, 0.25, -0.2], armR: [-2.9 + push * 0.15, -0.1, -0.2], headPitch: -0.5, yaw: PI };
  const cam: Cam = lie ? { position: [0.3, 5.0, 1.8], fov: 54, target: [0, 0.4, -0.6] } : wide({ position: [1.8, 2.2, 3.4], fov: 56, target: [0, 3.0, -2.5] });
  return (
    <PsxCanvas bg={sky(COVER)} light={1.05} grade={LOOK} fog={[20, 70]} camera={cam}>
      <Hills />
      <BigWatch p={[ring, 5.0 + Math.abs(ring), -3.6]} r={[0.15, 0, ring * 2]} s={1.3} ang={ang} ang2={ang / 12 - 1} />
      {lie ? (
        <Lying p={[0, 0.25, 0.4]}>
          <Amir pose={{ armL: [-2.6, 0.5, -1.2], armR: [-2.6, 0.5, -1.2], headPitch: 0.2 }} cry={ease(t, W[46], W[46] + 0.3)} />
        </Lying>
      ) : (
        <Amir pose={pose} />
      )}
      <Burst t={t} at={W[41]} p={[0, 4.0, -3.2]} c="#ffd860" size={2} />
      <Burst t={t} at={W[45]} p={[0, 5.0, -3.4]} c="#ffffff" size={3.5} />
      <Burst t={t} at={W[46]} p={[0, 5.0, -3.4]} c="#ffffff" size={3.5} />
      <Glint p={[0.4, 5.5, -3.2]} f={f} size={0.4} />
    </PsxCanvas>
  );
};

const Tableau: React.FC<{ f: number; t: number; notesOff?: number }> = ({ f, t, notesOff = 0 }) => (
  <>
    <Hills />
    <Plane p={[-5.5 + t * 0.2, 7.5, -12]} r={[0.05, -0.35, 0.1]} s={1.1} />
    <Car p={[-2.6, 0, -3.8]} yaw={0.5} />
    <BigWatch p={[3.8, 6.2, -6]} r={[0.2, -0.3, 0.45]} s={1.1} ang={f * 0.02 + 0.2} ang2={-1.3} />
    <Atm p={[2.4, 0, -3.6]} yaw={-0.35} />
    {Array.from({ length: 6 }, (_, i) => {
      const k = Math.max(0, notesOff - i * 0.08);
      return <Note key={i} p={[2.2 + (i % 2) * 0.6 + k * 3, 1.1 + i * 0.35 + k * 6, -2.2 + k * 2]} r={[PI / 2 - 0.2 + k * 4, 0.3 * i + k * 3, 0.4 - i * 0.15]} s={1.7} />;
    })}
  </>
);

const Wrist: React.FC<SceneProps> = ({ f, t }) => {
  const shot = t < W[53] - 0.1 ? 0 : t < 26.4 ? 1 : 2;
  const look = ease(t, W[53] - 0.3, W[53]);
  const pose: Pose =
    shot === 1
      ? { ...STAND, armL: [-1.4 * look, -0.4 * look, -1.55 * look], armR: [0, 0.1, 0], headPitch: 0.25 * look, headYaw: 0.25 * look }
      : { ...STAND, armL: [0.05, 0.12, -0.1], armR: [0.05, 0.12, -0.1], headPitch: -0.05 + Math.sin(f * 0.3) * 0.04 };
  const wr = handPos(-1, pose.armL as V3, pose);
  const pull = ease(t, 26.4, 29.6);
  const fade = ease(t, 29.7, 30.3);
  const cam: Cam =
    shot === 0
      ? wide({ position: [0.4, 1.9, 4.2], fov: 52, target: [0, 1.55, 0] })
      : shot === 1
        ? { position: [wr[0] + 0.45, wr[1] + 0.05, wr[2] + 1.9], fov: 50, target: [wr[0] + 0.3, wr[1] + 0.05, wr[2]] }
        : { position: [0.5 + pull * 1.0, 1.8 + pull * 1.8, 3.2 + pull * 7], fov: 52, target: [0, 1.6 + pull * 1.6, -1 - pull * 2] };
  return (
    <AbsoluteFill>
      <PsxCanvas bg={sky(COVER)} light={1.05} grade={LOOK} fog={[20, 70]} camera={cam}>
        <Tableau f={f} t={t - STARTS_[8]} notesOff={shot === 2 ? (t - 27.2) * 0.6 : 0} />
        <Amir pose={pose} cry={shot === 1 ? 0.6 : 1} watch />
        <Glint p={[wr[0] + 0.05, wr[1] + 0.2, wr[2] + 0.12]} f={f} size={shot === 1 && t >= W[55] - 0.05 ? 0.35 : 0} />
        <Burst t={t} at={W[55]} p={[wr[0], wr[1] + 0.15, wr[2] + 0.1]} c="#e8bf45" size={0.3} />
        <Burst t={t} at={W[58]} p={[0, 1.8, 0.3]} c="#a8dcff" size={1.4} />
      </PsxCanvas>
      <AbsoluteFill style={{ background: "#000", opacity: fade }} />
    </AbsoluteFill>
  );
};

const STARTS_ = FIRST.map((j, i) => (i === 0 ? 0 : W[j] - 0.1));
const SCENE_LIST = [Kirim, Keluarga, Banting, Hantu, Jual, Habis, Checklist_, Time, Wrist];
const SCENES = SCENE_LIST.map((scene, i) => ({ scene, from: STARTS_[i], to: STARTS_[i + 1] ?? END }));
const FLASHES = [W[4], W[12], W[15], W[16] + 0.22, W[20], W[26], W[33], W[37], W[45], W[55]];

const m = (top: number, o: Partial<Move> = {}): Move => ({ top, dx: 0, dy: 0, s0: 1, rot: 0, color: "#ffffff", drift: 0, ...o });
const MOVES: Move[] = [
  m(240, { dy: -140, color: "#ffd0dc" }),
  m(1500, { dy: 140, color: "#fff3b0" }),
  m(240, { dy: 160, shake: true }),
  m(1500, { dx: -220, color: "#d8ecff" }),
  m(240, { dx: 200 }),
  m(1500, { dy: -120, color: "#ffe0b0" }),
  m(1500, { s0: 1.6, color: "#c8f0c8" }),
  m(240, { dy: -140 }),
  m(240, { dy: 120, color: "#fff3b0" }),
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
  return <AbsoluteFill style={{ background: "#ffffff", opacity: Math.min(1, k) * 0.2 }} />;
};

export const Checklist: React.FC = () => {
  const lyrics = useLyrics("checklist-lyrics.txt");
  const show = lyrics.length === COUNTS.length;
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
        ? COUNTS.map((n, i) => {
            const s = STARTS_[i];
            const e = STARTS_[i + 1] ?? LYRIC_END;
            const a = Math.round(s * FPS);
            const b = Math.round(e * FPS);
            const ws = W.slice(FIRST[i], FIRST[i] + n);
            const words = lyrics[i].split(/\s+/).length;
            const times = Array.from({ length: words }, (_, k) => Math.max(0, (ws[Math.min(ws.length - 1, Math.floor((k * n) / words))] - s) * FPS));
            return (
              <Sequence key={`l${i}`} from={a} durationInFrames={b - a}>
                <Lyric text={lyrics[i]} m={MOVES[i]} d={b - a} times={times} />
              </Sequence>
            );
          })
        : null}
      <div style={{ position: "absolute", bottom: 120, left: 0, right: 0, textAlign: "center", fontFamily: "'Apple Garamond', Garamond, Georgia, serif", fontSize: 34, letterSpacing: 1, color: "#ffffff", opacity: 0.4, textShadow: "1px 1px 0 rgba(0,0,0,0.6)" }}>@kamuslarik808</div>
      <Audio src={staticFile("checklist.m4a")} />
    </AbsoluteFill>
  );
};
