import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Ball, Box, Cyl, Floor, Guy, Outfit, Pose, PsxCanvas } from "./Psx";
import { Lyric, Move, useLyrics } from "./SamaPanjang";
import { dance, ease, punch } from "./DiskoNeraka";
import { Glint } from "./MySwag";
import { Burst, Cam, handPos, pp, Shards, Stick, V3, wide } from "./ThreePoint";
import ENV from "./sletingEnv.json";
import WORDS from "./sletingWords.json";

export const SLETING_FRAMES = ENV.env.length;
const FPS = 30;
const END = SLETING_FRAMES / FPS;
const PI = Math.PI;

type SceneProps = { f: number; d: number; t: number };

const jit = (f: number, s: number, amt: number) => Math.sin(f * 2.3 + s * 7.1) * amt;
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixC = (a: string, b: string, k: number) => {
  const A = hex(a);
  const B = hex(b);
  return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * Math.min(1, Math.max(0, k))).toString(16).padStart(2, "0")).join("");
};
const sky = (c: string[]) => `linear-gradient(${c[0]}, ${c[1]} 46%, ${c[2]})`;

const ROOM_BG = ["#e8dcc4", "#d8c8a8", "#c8b490"];
const CLUB_BG = ["#1a0410", "#5a0c2a", "#a8204a"];
const NIGHT_BG = ["#0c1028", "#1c2448", "#3a3a66"];
const WARD_BG = ["#cfe6ee", "#e8f4f6", "#f6fbfb"];
const DUSK_BG = ["#3a2a5a", "#c0607a", "#f6b07a"];
const LOOK = "saturate(1.1) contrast(1.12) brightness(1.04)";
const CLUB_LOOK = "saturate(1.25) contrast(1.15) brightness(1.08)";

const TEE = "#141416";
const RISKI: Outfit = { hair: "fringe", glasses: "none", skin: "#dcae88", shaved: true, top: TEE, topTex: "noise", pants: "#121214", pantsTex: "noise", shoe: "#0e0e10", sole: "#e8e6e0", chain: "#d6d9de", baggy: true };
const RISKI_J: Outfit = { ...RISKI, top: "#2c2e34" };
const MATE: Outfit = { hair: "slick", glasses: "none", shaved: true, skin: "#d8ae8a", top: "#6b4a30", topTex: "noise", pants: "#8fa6c0", pantsTex: "denim", shoe: "#1a1a1c", sole: "#e8e6e0", baggy: true };
const RIVAL: Outfit = { hair: "mop", glasses: "shades", skin: "#d8a880", top: "#e84a9a", topTex: "plaid", pants: "#3fb04a", shoe: "#f2d020", sole: "#ffffff", earring: "#e8bf45" };
const DOC: Outfit = { hair: "slick", glasses: "rect", skin: "#c89878", top: "#f2f2ee", inner: "#7ab0c0", pants: "#5a7a8a", shoe: "#f2f2ee", sole: "#c8c8c8" };
const CROWD: Outfit = { hair: "slick", glasses: "none", top: "#2a2a30", pants: "#1a1a1e", shoe: "#0e0e10", sole: "#2a2a2c" };

const STAND: Pose = { armL: [0, 0.1, 0], armR: [0, 0.1, 0] };
const HAND_FACE: V3 = [-1.45, -0.5, -1.85];

const HeadOn: React.FC<{ pose: Pose; children: React.ReactNode }> = ({ pose, children }) => (
  <group position={[0, 1.84, 0]} rotation={[pose.headPitch ?? 0, pose.headYaw ?? 0, 0]} scale={0.82}>
    {children}
  </group>
);

const HAIR = "#141210";
const LongHair: React.FC = () => (
  <>
    <Box s={[0.1, 0.62, 0.48]} p={[-0.36, -0.14, -0.04]} r={[0, 0, 0.08]} c={HAIR} />
    <Box s={[0.1, 0.62, 0.48]} p={[0.36, -0.14, -0.04]} r={[0, 0, -0.08]} c={HAIR} />
    <Box s={[0.7, 0.66, 0.12]} p={[0, -0.12, -0.27]} c={HAIR} />
    {[-0.3, -0.15, 0, 0.15, 0.3].map((x, i) => (
      <Box key={i} s={[0.13, 0.16, 0.1]} p={[x, -0.48 - (i % 2) * 0.05, -0.24 + Math.abs(x) * 0.3]} r={[0.2, 0, x]} c={HAIR} />
    ))}
  </>
);

const TrapperHat: React.FC<{ c?: string }> = ({ c = "#8e8c90" }) => (
  <group position={[0, 0.08, -0.01]}>
    <mesh scale={[1.06, 0.95, 1.08]}>
      <sphereGeometry args={[0.37, 12, 6, 0, PI * 2, 0, PI / 2]} />
      <meshLambertMaterial color="#5a5a62" flatShading />
    </mesh>
    <Box s={[0.82, 0.16, 0.14]} p={[0, 0.08, 0.34]} r={[-0.25, 0, 0]} c={c} t="noise" />
    {[-1, 1].map((k) => (
      <Box key={k} s={[0.12, 0.44, 0.4]} p={[k * 0.4, -0.18, 0.02]} r={[0, 0, k * 0.08]} c={c} t="noise" />
    ))}
    <Box s={[0.8, 0.12, 0.12]} p={[0, -0.02, -0.38]} c={c} t="noise" />
  </group>
);

const Print: React.FC = () => (
  <group position={[0, 0, 0.27]}>
    <Box s={[0.05, 0.3, 0.01]} p={[0, 1.2, 0]} c="#e8e6e0" />
    <Box s={[0.3, 0.05, 0.01]} p={[0, 1.2, 0]} c="#e8e6e0" />
    <Cyl top={0.07} bot={0.07} h={0.012} p={[0, 1.2, 0.006]} r={[PI / 2, 0, 0]} c="#8a8a90" seg={10} />
    {[[0, 1.36], [0, 1.04], [-0.16, 1.2], [0.16, 1.2]].map(([x, y], i) => (
      <group key={i} position={[x, y, 0.008]} rotation={[PI / 2, 0, 0]}>
        <Cyl top={0.055} bot={0.055} h={0.012} c="#8a8a90" seg={10} />
        <Cyl top={0.025} bot={0.025} h={0.02} c="#2a2a30" seg={8} />
      </group>
    ))}
  </group>
);

const Riski: React.FC<{ pose: Pose; o?: Outfit; hat?: boolean; children?: React.ReactNode; print?: boolean; s?: number }> = ({ pose, o = RISKI, hat, children, print = true, s }) => (
  <Guy o={o} pose={pose} scale={s}>
    <HeadOn pose={pose}>
      <LongHair />
      {hat ? <TrapperHat /> : null}
    </HeadOn>
    {print ? <Print /> : null}
    {children}
  </Guy>
);

const Mouth: React.FC<{ grin?: number; braces?: number; fangs?: number }> = ({ grin = 0, braces = 0, fangs = 0 }) => (
  <group position={[0, -0.19, 0.335]}>
    {grin > 0 ? (
      <>
        <Box s={[0.08 + grin * 0.14, 0.02 + grin * 0.06, 0.02]} c="#3a1414" />
        <Box s={[0.07 + grin * 0.13, grin * 0.035, 0.022]} p={[0, grin * 0.012, 0.004]} c="#f4f0e6" />
        {braces > 0
          ? [-2, -1, 0, 1, 2].map((i) => <Box key={i} s={[0.018, 0.018, 0.012]} p={[i * 0.034 * grin, grin * 0.012, 0.018]} c="#dfe4ea" e={0.4} />)
          : null}
        {braces > 0 ? <Box s={[0.17 * grin, 0.006, 0.01]} p={[0, grin * 0.012, 0.02]} c="#c9ced6" e={0.3} /> : null}
      </>
    ) : null}
    {fangs > 0
      ? [-1, 1].map((k) => (
          <mesh key={k} position={[k * 0.05, -0.03 * fangs, 0.012]} rotation={[PI, 0, 0]} scale={fangs}>
            <coneGeometry args={[0.018, 0.06, 4]} />
            <meshLambertMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.3} flatShading />
          </mesh>
        ))
      : null}
  </group>
);

const RedEyes: React.FC<{ k: number }> = ({ k }) =>
  k <= 0 ? null : (
    <>
      {[-1, 1].map((s) => (
        <Ball key={s} rad={0.045 * k} p={[s * 0.12, -0.02, 0.33]} c="#ff2030" e={1} />
      ))}
    </>
  );

const Pin: React.FC<{ p: V3; s?: number; f?: number }> = ({ p, s = 1, f = 0 }) => (
  <group position={p} scale={s} rotation={[0, f * 0.04, 0]}>
    <Ball rad={0.42} p={[0, 0.9, 0]} c="#e8302a" e={0.25} detail={1} />
    <mesh position={[0, 0.42, 0]} rotation={[PI, 0, 0]}>
      <coneGeometry args={[0.36, 0.86, 8]} />
      <meshLambertMaterial color="#e8302a" emissive="#e8302a" emissiveIntensity={0.25} flatShading />
    </mesh>
    <Ball rad={0.16} p={[0, 0.92, 0.32]} c="#ffffff" e={0.5} />
  </group>
);

const Lying: React.FC<{ p: V3; yaw?: number; children: React.ReactNode }> = ({ p, yaw = 0, children }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <group rotation={[-PI / 2, 0, 0]}>{children}</group>
  </group>
);

const TEETH = Array.from({ length: 22 }, (_, i) => i);
const Zipper: React.FC<{ len: number; slide: number; open: number; c?: string }> = ({ len, slide, open, c = "#c9ced6" }) => (
  <>
    {TEETH.map((i) => {
      const y = -(i / (TEETH.length - 1)) * len;
      const k = -y <= slide * len ? open : 0;
      return [-1, 1].map((s) => <Box key={`${i}${s}`} s={[0.16, 0.08, 0.06]} p={[s * (0.07 + k * 0.9 * (1 - -y / len * 0.6)), y + (s > 0 ? 0.04 : 0), 0]} c={c} e={0.2} />);
    })}
    <group position={[0, -slide * len, 0.08]}>
      <Box s={[0.34, 0.4, 0.1]} c="#dfe4ea" e={0.3} />
      <Box s={[0.12, 0.7, 0.05]} p={[0, -0.5, 0.06]} c="#c9ced6" e={0.3} />
    </group>
  </>
);

const RedGlow: React.FC<{ p: V3; s: [number, number] }> = ({ p, s }) => (
  <mesh position={p}>
    <planeGeometry args={s} />
    <meshBasicMaterial color="#ff2848" />
  </mesh>
);

const Room: React.FC<{ f: number; gap?: number; slide?: number; floor?: boolean; wallC?: string }> = ({ f, gap = 0, slide = 0, floor = true, wallC = "#d8c8a8" }) => (
  <>
    {floor ? <Floor c="#8a6a4a" size={30} t="noise" /> : null}
    <RedGlow p={[0, 3, -3.2]} s={[10, 8]} />
    {[-1, 1].map((s) => (
      <Box key={s} s={[7, 7, 0.2]} p={[s * (3.5 + gap * 1.6), 3.5, -3]} c={wallC} t="noise" />
    ))}
    <group position={[0, 5.6, -2.85]}>
      <Zipper len={5.4} slide={slide} open={Math.min(1, gap * 1.5)} />
    </group>
    {[-1, 1].map((s) => (
      <Box key={`w${s}`} s={[0.2, 7, 12]} p={[s * 5.5, 3.5, 2]} c="#cdbc9c" t="noise" />
    ))}
    <Box s={[11, 0.2, 12]} p={[0, 7, 2]} c="#e8dcc4" />
    {[-2.4, 0, 2.4].map((x, i) => (
      <group key={i} position={[x, 6.8, 0.5]}>
        <Box s={[0.12, 0.3, 0.12]} c="#1a1a1c" />
        <Cyl top={0.12} bot={0.16} h={0.3} p={[0, -0.25, 0]} c="#1a1a1c" />
        <Ball rad={0.08} p={[0, -0.42, 0]} c="#fff4d0" e={1} />
      </group>
    ))}
    <group position={[-3.4, 4.2, -2.84]}>
      <Cyl top={0.55} bot={0.55} h={0.08} r={[PI / 2, 0, 0]} c="#f2f0ea" seg={16} />
      <Box s={[0.05, 0.36, 0.03]} p={[0, 0.16, 0.06]} c="#1a1a1c" />
      <group rotation={[0, 0, -f * 0.1]} position={[0, 0, 0.07]}>
        <Box s={[0.04, 0.45, 0.02]} p={[0, 0.2, 0]} c="#c83030" />
      </group>
    </group>
    <Box s={[2.4, 0.1, 0.5]} p={[3.2, 3.2, -2.7]} c="#6a4a30" />
    {[0, 1, 2].map((i) => (
      <Box key={`b${i}`} s={[0.2, 0.5 + (i % 2) * 0.15, 0.35]} p={[2.4 + i * 0.35, 3.5 + (i % 2) * 0.07, -2.7]} c={["#c83030", "#3a6a9a", "#e8bf45"][i]} />
    ))}
  </>
);

const BEAMS = Array.from({ length: 6 }, (_, i) => ({ x: (i - 2.5) * 2.4, c: ["#ff3a6a", "#ff7a30", "#c030ff"][i % 3] }));
const Club: React.FC<{ f: number; crowd?: boolean }> = ({ f, crowd = true }) => (
  <>
    <Floor c="#2a1020" size={40} t="checker" />
    <Box s={[20, 9, 0.3]} p={[0, 4.5, -7]} c="#2a0a18" />
    {BEAMS.map((b, i) => (
      <mesh key={i} position={[b.x, 4.5, -5]} rotation={[0, 0, Math.sin(f * 0.05 + i) * 0.4]}>
        <coneGeometry args={[1.1, 9, 6, 1, true]} />
        <meshBasicMaterial color={b.c} transparent opacity={0.18} />
      </mesh>
    ))}
    <group position={[0, 7.2, -3]} rotation={[0, f * 0.05, 0]}>
      <Ball rad={0.7} c="#dfe4ea" e={0.5} detail={1} />
    </group>
    {crowd
      ? [-4.5, -3, 3.2, 4.6, -1.8, 2].map((x, i) => (
          <Guy key={i} o={CROWD} pose={{ x, z: -4.5 - (i % 2) * 1.2, ...dance(f, i * 1.3) }} />
        ))
      : null}
  </>
);

const Bar: React.FC = () => (
  <>
    <Box s={[6, 1.1, 0.9]} p={[0, 0.55, -1.2]} c="#3a1020" t="noise" />
    <Box s={[6.2, 0.08, 1.0]} p={[0, 1.12, -1.2]} c="#c9ced6" e={0.2} />
    {[-2.2, -1.2, 1.4, 2.4].map((x, i) => (
      <Cyl key={i} top={0.07} bot={0.09} h={0.4} p={[x, 1.36, -1.3]} c={["#e8bf45", "#30c0a0", "#ff6080", "#a0e0ff"][i]} />
    ))}
  </>
);

const FIRE = 2.63;
const Pistol: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const kick = punch(t, FIRE, 0.3);
  const fl = t >= FIRE && t < FIRE + 0.12 ? 1 - (t - FIRE) / 0.12 : 0;
  const sh = t - FIRE;
  return (
    <group rotation={[-0.55 * kick, 0, 0]}>
      <Box s={[0.12, 0.15, 0.62]} p={[0, 0.07, 0.1 - kick * 0.1]} c="#2a2c30" />
      <Box s={[0.03, 0.04, 0.04]} p={[0, 0.16, 0.36 - kick * 0.1]} c="#2a2c30" />
      <Box s={[0.11, 0.08, 0.5]} p={[0, -0.03, 0.08]} c="#1c1d20" />
      <Box s={[0.11, 0.36, 0.17]} p={[0, -0.22, -0.13]} r={[-0.25, 0, 0]} c="#1c1d20" />
      <Box s={[0.03, 0.08, 0.14]} p={[0, -0.1, 0.06]} c="#1c1d20" />
      <Cyl top={0.035} bot={0.035} h={0.04} p={[0, 0.07, 0.41 - kick * 0.1]} r={[PI / 2, 0, 0]} c="#0a0a0a" seg={8} />
      <Box s={[0.17, 0.2, 0.2]} p={[0, -0.2, -0.13]} r={[-0.25, 0, 0]} c={RISKI.skin!} t="skin" />
      <Cyl top={0.11} bot={0.11} h={1.1} p={[0, -0.24, -0.75]} r={[PI / 2, 0, 0]} c={TEE} t="noise" />
      {fl > 0 ? (
        <group position={[0, 0.07, 0.55]} scale={0.4 + fl * 0.8} rotation={[0, 0, f * 0.4]}>
          {[0, 1, 2, 3].map((i) => <Box key={i} s={[0.7, 0.1, 0.05]} r={[0, 0, (i * PI) / 4]} c="#fff4a0" e={1} />)}
          <Ball rad={0.16} c="#ffb030" e={1} />
        </group>
      ) : null}
      <Burst t={t} at={FIRE} p={[0, 0.07, 0.6]} c="#ffd860" size={1.4} len={0.35} />
      {sh > 0 && sh < 0.7 ? (
        <group position={[0.15 + sh * 1.4, 0.2 + sh * 2.2 - 6 * sh * sh, 0.05]} rotation={[sh * 20, sh * 14, 0]}>
          <Cyl top={0.022} bot={0.022} h={0.07} c="#e8bf45" seg={6} />
        </group>
      ) : null}
      {[0, 1, 2].map((i) => {
        const k = (t - FIRE - 0.08 - i * 0.08) / 0.7;
        return k < 0 || k > 1 ? null : <Ball key={i} rad={0.05 + k * 0.1} p={[0, 0.1 + k * 0.4, 0.5 + k * 0.15]} c="#d8d8de" e={0.2} />;
      })}
    </group>
  );
};

const Hook: React.FC<SceneProps> = ({ f, t }) => {
  const slide = ease(t, 1.0, 2.2);
  const gap = ease(t, 1.9, 2.6);
  const bob = (k: number) => Math.abs(Math.sin(f * 0.24 + k)) * 0.08;
  const pr: Pose = { ...dance(f, 0), x: -0.95, y: bob(0), armR: [-1.2 - slide * 1.2, 0.2, -0.8 + slide * 0.6] };
  const pm: Pose = { ...dance(f, 1.6), x: 1.05, y: bob(1.6), yaw: -0.15 };
  const CUT = 0.98;
  const push = ease(t, 0, CUT);
  const sy = 5.6 - slide * 5.4;
  const back = ease(t, 2.95, 3.6);
  const out = ease(t, 2.32, 2.52) - ease(t, 2.95, 3.25);
  const shake = t >= FIRE && t < FIRE + 0.3 ? jit(f, 2, 0.06) : 0;
  const cy = Math.max(1.2, sy + 0.3);
  const close: V3 = [0.05 + shake, cy + shake, -0.9];
  const far: V3 = [0.1, 2.0, 6.8];
  const cam: Cam =
    t < CUT
      ? { position: [-0.6 - push * 0.3, 0.8 - push * 0.02, 2.3 - push * 1.6], fov: 45, target: [-0.95, 0.6 + push * 0.04, 0] }
      : {
          position: [close[0] + (far[0] - close[0]) * back, close[1] + (far[1] - close[1]) * back + Math.sin(back * PI) * 1.2, close[2] + (far[2] - close[2]) * back],
          fov: 58,
          target: [0, cy + (1.25 - cy) * back, -2.85 + 2.85 * back],
        };
  const pz = ease(t, 0.6, CUT) * 0.06;
  return (
    <PsxCanvas bg={sky(ROOM_BG)} light={1.0} grade={LOOK} fog={[14, 40]} camera={cam}>
      <Room f={f} slide={slide} gap={gap} wallC={t < CUT ? "#d8c8a8" : mixC("#1c1c20", "#d8c8a8", ease(t, 2.2, 2.8))} />
      {t < CUT ? (
        <group position={[-0.95, pr.y ?? 0, 0.205]}>
          {Array.from({ length: 10 }, (_, i) => [-1, 1].map((k) => <Box key={`${i}${k}`} s={[0.03, 0.018, 0.012]} p={[k * 0.017, 0.74 - i * 0.022 + (k > 0 ? 0.007 : 0), 0]} c="#c9ced6" e={0.2} />))}
          <Box s={[0.22, 0.3, 0.04]} p={[0, 0.64, -0.03]} c="#121214" t="noise" />
          <Box s={[0.05, 0.06, 0.025]} p={[0, 0.75 - pz, 0.012]} c="#dfe4ea" e={0.3} />
          <Box s={[0.022, 0.09, 0.012]} p={[0, 0.69 - pz, 0.03]} c="#c9ced6" e={0.3} />
        </group>
      ) : null}
      <Riski pose={pr} hat />
      <Guy o={MATE} pose={pm}>
        <HeadOn pose={pm}>
          <TrapperHat c="#a8a6aa" />
        </HeadOn>
      </Guy>
      {out > 0 ? (
        <group position={[0.05, 1.15, -3.4 + out * 0.9]} rotation={[0, 0.6, 0]}>
          <Pistol t={t} f={f} />
        </group>
      ) : null}
      <Burst t={t} at={2.2} p={[0, 0.4, -2.7]} c="#ff2848" size={3} />
      <Shards t={t} at={2.2} p={[0, 0.3, -2.7]} c="#ff6080" n={12} />
    </PsxCanvas>
  );
};

const Jaket: React.FC<SceneProps> = ({ f, t }) => {
  const z = ease(t, 4.48, 5.2);
  const open = ease(t, 5.05, 5.55);
  const pose: Pose = { ...STAND, y: Math.abs(Math.sin(f * 0.24)) * 0.05, armR: [-0.9 - (1 - z) * 0.4, 0.15, -0.9 + z * 0.4], armL: [-0.5, 0.2, -1.2], headPitch: 0.1 - z * 0.2 + open * 0.1 };
  const cam: Cam = t < 4.48 ? { position: [0.5, 1.7, 2.8], fov: 48, target: [0, 1.4, 0] } : { position: [0.3 - open * 0.2, 1.5, 2.3 + open * 0.4], fov: 50, target: [0, 1.25, 0] };
  return (
    <PsxCanvas bg={sky(ROOM_BG)} light={1.0} grade={LOOK} fog={[14, 40]} camera={cam}>
      <Room f={f} gap={1} slide={1} />
      <Riski pose={pose} o={RISKI_J}>
        <Box s={[0.46, 0.7, 0.01]} p={[0, 1.16, 0.252]} r={[-0.06, 0, 0]} c={TEE} />
        {[-1, 1].map((s) => (
          <group key={s} position={[s * (0.2 + open * 0.17), 1.16, 0.29]} rotation={[-0.06, s * open * 0.5, 0]}>
            <Box s={[0.4, 0.74, 0.05]} c="#2c2e34" t="noise" />
          </group>
        ))}
        <Box s={[0.07, 0.09, 0.04]} p={[0, 1.5 - z * 0.7, 0.32]} c="#dfe4ea" e={0.3} />
      </Riski>
      <Glint p={[0, 1.55 - z * 0.7, 0.35]} f={f} size={z > 0 && z < 1 ? 0.25 : 0} />
      <Glint p={[0.1, 1.33, 0.36]} f={f} seed={3} size={open > 0.9 ? 0.3 : 0} />
    </PsxCanvas>
  );
};

const Bawah: React.FC<SceneProps> = ({ f, t }) => {
  const step = t < 8.78 ? 0 : t < 9.24 ? 1 : t < 9.48 ? 2 : 3;
  const fall = ease(t, 9.95, 10.85);
  const slide = ease(t, 9.48, 9.72);
  const gap = ease(t, 9.72, 9.95);
  const pose: Pose = { ...STAND, y: -fall * 6, headPitch: 0.4 * gap, armL: [-0.3 - gap * 2, 0.6 * gap, 0], armR: [-0.3 - gap * 2, 0.6 * gap, 0] };
  const ty = [1.75, 1.15, 0.45, 0.1][step];
  const cam: Cam =
    step < 3
      ? { position: [0.15, ty + 0.2, 2.3], fov: 50, target: [0, ty - 0.05, 0] }
      : { position: [0, 5.8, 1.4], fov: 60, target: [0, -fall * 5, 0] };
  return (
    <PsxCanvas bg={sky(ROOM_BG)} light={1.0} grade={LOOK} fog={[14, 40]} camera={cam}>
      <Room f={f} gap={1} slide={1} floor={step < 3} />
      {step === 3 ? (
        <>
          <mesh rotation={[-PI / 2, 0, 0]} position={[0, -12, 0]}>
            <planeGeometry args={[40, 40]} />
            <meshBasicMaterial color="#ff2848" />
          </mesh>
          {[-1, 1].map((s) => (
            <Box key={s} s={[12, 0.25, 14]} p={[s * (6 + gap * 1.2), -0.13, 0]} c="#8a6a4a" t="noise" />
          ))}
          <group position={[0, 0.06, -2]} rotation={[-PI / 2, 0, 0]}>
            <Zipper len={4} slide={slide} open={gap} />
          </group>
        </>
      ) : null}
      <Riski pose={pose} hat={false} />
      {[0, 1, 2].map((i) => (
        <Burst key={i} t={t} at={[8.78, 9.24, 9.48][i]} p={[0, [1.75, 1.15, 0.45][i], 0.4]} c="#ff2848" size={1.2} />
      ))}
    </PsxCanvas>
  );
};

const Minum: React.FC<SceneProps> = ({ f, t }) => {
  const sip = ease(t, 11.7, 12.0) - ease(t, 12.12, 12.3);
  const low = t >= 12.32;
  const blood = t >= 12.32 ? 1 : 0;
  const pose: Pose = { ...STAND, y: Math.abs(Math.sin(f * 0.24)) * 0.04, armL: low ? [-0.3, 0.15, -0.6] : [-0.9 - sip * 0.9, -0.3 * sip, -1.2 - sip * 0.6], armR: [0.05, 0.15, -0.3], headPitch: 0.15 - sip * 0.5 + blood * 0.1 };
  const cup = handPos(-1, pose.armL as V3, pose);
  const cam: Cam = t < 12.32 ? wide({ position: [1.6, 1.7, 4.0], fov: 50, target: [0, 1.3, 0] }) : { position: [0.4, 1.9, 2.0], fov: 46, target: [0, 1.72, 0] };
  return (
    <PsxCanvas bg={sky(CLUB_BG)} light={0.85} grade={CLUB_LOOK} fog={[10, 30]} camera={cam}>
      <Club f={f} />
      <group position={[0, 0, -0.6]}>
        <Bar />
      </group>
      <Riski pose={pose}>
        <HeadOn pose={pose}>
          <RedEyes k={blood * pp(t, 12.32, 0.15)} />
          <Mouth grin={blood} fangs={blood * pp(t, 12.37, 0.15)} />
        </HeadOn>
      </Riski>
      <group position={cup}>
        <Cyl top={0.08} bot={0.06} h={0.26} p={[0, 0.08, 0]} c="#f2f6ff" />
        <Cyl top={0.07} bot={0.055} h={0.18 - sip * 0.08} p={[0, 0.04, 0]} c="#e0102a" />
      </group>
      <Shards t={t} at={12.32} p={[cup[0], cup[1] + 0.2, cup[2]]} c="#e0102a" n={10} spread={1.5} />
      <Burst t={t} at={12.32} p={[0, 1.75, 0.1]} c="#ff2030" size={0.9} />
    </PsxCanvas>
  );
};

const FOOD = ["#e8bf45", "#c85a30", "#6aa040", "#f2f0ea", "#a83020"];
const Prasmanan: React.FC<SceneProps> = ({ f, t }) => {
  const pile = ease(t, 12.7, 13.4);
  const lift = ease(t, 13.5, 13.9);
  const pose: Pose = { ...STAND, armL: [-0.7 - lift * 1.6, 0.25, -1.1 + lift * 0.6], armR: [-0.8, -0.1, -1.0 + Math.sin(f * 0.6) * 0.3 * (1 - lift)], headPitch: -0.1 - lift * 0.15 };
  const plate = handPos(-1, pose.armL as V3, pose);
  const cam: Cam = wide({ position: [2.0, 1.9, 4.2], fov: 50, target: [0, 1.4, 0] });
  return (
    <PsxCanvas bg={sky(CLUB_BG)} light={0.9} grade={CLUB_LOOK} fog={[10, 30]} camera={cam}>
      <Club f={f} crowd={false} />
      <Box s={[5, 0.9, 1.0]} p={[0, 0.45, -1.4]} c="#f2f0ea" />
      {[-1.8, -0.6, 0.6, 1.8].map((x, i) => (
        <group key={i} position={[x, 0.9, -1.4]}>
          <Cyl top={0.35} bot={0.3} h={0.3} p={[0, 0.15, 0]} c="#c9ced6" seg={10} />
          <Ball rad={0.28} p={[0, 0.3, 0]} s={[1, 0.4, 1]} c={FOOD[i]} />
        </group>
      ))}
      <Riski pose={pose} />
      <group position={[plate[0], plate[1] + 0.05, plate[2] + 0.05]}>
        {Array.from({ length: 6 }, (_, i) => (
          <group key={i} scale={i === 0 ? 1 : pp(t, 14.1 + i * 0.07, 0.1)} position={[jit(f, i, 0.02) * (i > 0 ? 1 : 0), i * 0.14, 0]}>
            <Cyl top={0.32} bot={0.26} h={0.04} c="#f2f0ea" seg={12} />
            <Ball rad={0.14 * (i === 0 ? pile : 1)} p={[0.04, 0.06, 0]} s={[1.2, 0.6, 1]} c={FOOD[i % FOOD.length]} />
            <Ball rad={0.1 * (i === 0 ? pile : 1)} p={[-0.1, 0.06, 0.06]} s={[1, 0.6, 1]} c={FOOD[(i + 2) % FOOD.length]} />
          </group>
        ))}
      </group>
      <Burst t={t} at={14.14} p={[plate[0], plate[1] + 0.9, plate[2]]} c="#ffd860" size={1.6} />
    </PsxCanvas>
  );
};

const Muak: React.FC<SceneProps> = ({ f, t }) => {
  const turn = ease(t, 14.9, 15.2);
  const x = pp(t, 15.86, 0.15);
  const rv: Pose = { x: 1.3, z: -0.3, yaw: -0.5, lean: -0.1, armL: [-2.6, 0.4, -0.4], armR: [-0.2, 0.9, -1.6], legL: [-0.3, 0.2], headPitch: -0.2 + Math.sin(f * 0.3) * 0.05 };
  const pose: Pose = { ...STAND, x: -1.0, yaw: 0.5 - turn * 1.6, headYaw: -turn * 0.4, armR: [-0.6 * turn, 0.5, -1.4 * turn], armL: [0, 0.15, 0] };
  const cam: Cam = wide({ position: [0, 1.8, 5], fov: 52, target: [0.1, 1.2, 0] });
  return (
    <PsxCanvas bg={sky(CLUB_BG)} light={0.9} grade={CLUB_LOOK} fog={[10, 30]} camera={cam}>
      <Club f={f} />
      <Guy o={RIVAL} pose={rv} />
      <Riski pose={pose} />
      {x > 0 ? (
        <group position={[1.3, 1.3, 0.4]} scale={x}>
          {[-1, 1].map((s) => (
            <Box key={s} s={[2.4, 0.32, 0.1]} r={[0, 0, s * PI / 4]} c="#ff1a2a" e={0.8} />
          ))}
        </group>
      ) : null}
      <Burst t={t} at={15.86} p={[1.3, 1.3, 0.5]} c="#ff1a2a" size={2.4} />
    </PsxCanvas>
  );
};

const Gila: React.FC<SceneProps> = ({ f, t }) => {
  const hard = t >= 17.56 ? 1 : 0.5;
  const tilt = Math.sin(t * 9) * 8 * hard + (t >= 17.56 ? (t - 17.56) * 60 : 0);
  const hue = Math.floor(f / 2) % 2 ? 90 * hard : -40 * hard;
  const pose: Pose = { ...dance(f * 1.4, 0), yaw: Math.sin(f * 0.15) * 0.8, headYaw: Math.sin(f * 0.5) * 0.3 };
  const cam: Cam = wide({ position: [Math.sin(t * 2) * 1.5, 1.9, 4.6], fov: 52, target: [0, 1.2, 0] });
  return (
    <AbsoluteFill style={{ transform: `rotate(${tilt}deg) scale(1.25)`, filter: `hue-rotate(${hue}deg)` }}>
      <PsxCanvas bg={sky(CLUB_BG)} light={0.95} grade={CLUB_LOOK} fog={[10, 30]} camera={cam}>
        <Club f={f} />
        {[-1, 1].map((s) => (
          <Guy key={s} o={{ ...RISKI, top: s < 0 ? "#20c0e0" : "#e020a0", pants: s < 0 ? "#108090" : "#901070", skin: s < 0 ? "#60e0f0" : "#f060c0" }} pose={{ ...pose, x: s * (0.6 + jit(f, s, 0.25)), z: -0.4 }} />
        ))}
        <Riski pose={pose} />
        <Burst t={t} at={16.74} p={[0, 1.8, 0.3]} c="#ffffff" size={1.6} />
        <Burst t={t} at={17.56} p={[0, 1.8, 0.3]} c="#ffffff" size={2.4} />
      </PsxCanvas>
    </AbsoluteFill>
  );
};

const Kawat: React.FC<SceneProps> = ({ f, t }) => {
  const wince = ease(t, 18.4, 18.55) - ease(t, 18.95, 19.1);
  const grin = ease(t, 19.15, 19.3);
  const pose: Pose = { ...STAND, armR: [HAND_FACE[0] * wince, HAND_FACE[1] * wince, HAND_FACE[2] * wince], headPitch: 0.05 + wince * 0.15 - grin * 0.1, headYaw: wince * 0.25 };
  const cam: Cam = { position: [0.25, 1.88, 1.75], fov: 44, target: [0, 1.7, 0] };
  return (
    <PsxCanvas bg={sky(CLUB_BG)} light={1.0} grade={CLUB_LOOK} fog={[10, 30]} camera={cam}>
      <Club f={f} crowd={false} />
      <Riski pose={pose}>
        <HeadOn pose={pose}>
          <Mouth grin={wince > 0.2 ? 0.25 : grin} braces={grin} />
        </HeadOn>
      </Riski>
      <Glint p={[0.1, 1.72, 0.36]} f={f} size={grin > 0.5 ? 0.12 : 0} />
    </PsxCanvas>
  );
};

const Monitor: React.FC<{ f: number; flat: boolean }> = ({ f, flat }) => (
  <group position={[1.9, 1.7, -1.3]} rotation={[0, -0.4, 0]}>
    <Box s={[0.9, 0.7, 0.2]} c="#2a2e34" />
    <Box s={[0.8, 0.58, 0.02]} p={[0, 0, 0.11]} c="#0a1a10" />
    {Array.from({ length: 12 }, (_, i) => {
      const ph = (i + Math.floor(f / 2)) % 12;
      const y = flat ? 0 : ph === 5 ? 0.18 : ph === 6 ? -0.12 : 0;
      return <Box key={i} s={[0.06, 0.025 + Math.abs(y), 0.01]} p={[-0.33 + i * 0.06, y / 2, 0.125]} c="#40ff70" e={1} />;
    })}
  </group>
);

const Rawat: React.FC<SceneProps> = ({ f, t }) => {
  const band = pp(t, 21.0, 0.15);
  const cam: Cam = t < 20.7 ? wide({ position: [2.6, 2.6, 3.6], fov: 52, target: [0, 0.9, 0] }) : { position: [1.0, 2.0, -0.2], fov: 48, target: [0, 1.25, -1.3] };
  const doc: Pose = { ...STAND, x: -1.4, z: 0.4, yaw: 0.9, armR: [-1.0, 0.1, -0.6], headPitch: 0.2 };
  return (
    <PsxCanvas bg={sky(WARD_BG)} light={1.0} grade={LOOK} fog={[14, 40]} camera={cam}>
      <Floor c="#b8ccd0" size={30} t="checker" />
      <Box s={[12, 6, 0.2]} p={[0, 3, -2.5]} c="#dfeef0" />
      <Box s={[1.3, 0.5, 2.6]} p={[0, 0.5, -0.3]} c="#e8ecee" />
      <Box s={[1.3, 0.16, 2.6]} p={[0, 0.83, -0.3]} c="#ffffff" />
      <Box s={[0.7, 0.14, 0.45]} p={[0, 0.98, -1.3]} c="#ffffff" />
      <Box s={[1.3, 0.8, 0.1]} p={[0, 0.9, -1.6]} c="#a8b8c0" />
      <Lying p={[0, 1.12, 0.55]}>
        <Riski pose={{ armL: [0, 0.25, 0], armR: [0, 0.25, 0], headPitch: -0.2 }}>
          <HeadOn pose={{ headPitch: -0.2 }}>
            <group scale={band}>
              <mesh position={[0, 0.12, 0]} rotation={[PI / 2 - 0.25, 0, 0]}>
                <torusGeometry args={[0.36, 0.06, 4, 16]} />
                <meshLambertMaterial color="#f6f6f2" flatShading />
              </mesh>
              {[-1, 1].map((s) => (
                <Box key={s} s={[0.14, 0.04, 0.02]} p={[0.18, -0.08, 0.33]} r={[0, 0, s * PI / 4]} c="#f0d8b8" />
              ))}
            </group>
          </HeadOn>
        </Riski>
      </Lying>
      <Box s={[1.0, 0.08, 0.9]} p={[0, 1.36, 0.2]} c="#9ac0d8" t="noise" />
      <Stick a={[1.0, 0, -0.9]} b={[1.0, 2.4, -0.9]} c="#c9ced6" r={0.03} />
      <Box s={[0.25, 0.35, 0.08]} p={[1.0, 2.2, -0.9]} c="#e8f4ff" e={0.3} />
      <Stick a={[1.0, 2.0, -0.9]} b={[0.4, 1.1, 0.2]} c="#e8f4ff" r={0.01} />
      <Monitor f={f} flat={false} />
      <Guy o={DOC} pose={doc}>
        <Box s={[0.3, 0.4, 0.04]} p={[0.3, 1.1, 0.4]} c="#f2e6c0" />
      </Guy>
    </PsxCanvas>
  );
};

const Dart: React.FC<{ p: V3; r?: V3 }> = ({ p, r = [0, 0, 0] }) => (
  <group position={p} rotation={r}>
    <Box s={[0.04, 0.04, 0.4]} c="#2a2a30" />
    <Box s={[0.14, 0.01, 0.1]} p={[0, 0, -0.2]} c="#ff3050" />
    <Box s={[0.01, 0.14, 0.1]} p={[0, 0, -0.2]} c="#ff3050" />
    <mesh position={[0, 0, 0.26]} rotation={[PI / 2, 0, 0]}>
      <coneGeometry args={[0.015, 0.12, 4]} />
      <meshLambertMaterial color="#dfe4ea" />
    </mesh>
  </group>
);

const Salah: React.FC<SceneProps> = ({ f, t }) => {
  const wind = ease(t, 21.4, 21.65);
  const throwK = ease(t, 21.65, 21.75);
  const fly = Math.min(1, Math.max(0, (t - 21.75) / 0.2));
  const deflate = ease(t, 22.36, 22.95);
  const pose: Pose = { ...STAND, x: 0.6, yaw: PI, armR: [-1.4 + wind * 1.0 - throwK * 1.5, 0.1, -1.6 * wind + throwK * 1.5], headPitch: 0.1 - deflate * 0.4, lean: deflate * 0.2 };
  const hand = handPos(1, [-1.4, 0.1, -0.1], pose);
  const hit: V3 = [-1.6, 1.9, -3.88];
  const dp: V3 = fly <= 0 ? hand : [hand[0] + (hit[0] - hand[0]) * fly, hand[1] + (hit[1] - hand[1]) * fly + Math.sin(fly * PI) * 0.3, hand[2] + (hit[2] - hand[2]) * fly];
  const cam: Cam = t < 22.0 ? wide({ position: [2.4, 2.0, 2.6], fov: 52, target: [-0.2, 1.6, -2] }) : { position: [2.6, 1.9, -1.2], fov: 60, target: [-0.2, 1.9, -3.8] };
  return (
    <PsxCanvas bg={sky(CLUB_BG)} light={1.15} grade={CLUB_LOOK} fog={[10, 30]} camera={cam}>
      <Floor c="#2a1020" size={30} t="checker" />
      <Box s={[12, 6, 0.2]} p={[0, 3, -4]} c="#6a2838" t="noise" />
      <group position={[0, 1.9, -3.86]} rotation={[PI / 2, 0, 0]}>
        {[0.7, 0.55, 0.4, 0.25, 0.1].map((r, i) => (
          <Cyl key={i} top={r} bot={r} h={0.04 + i * 0.01} p={[0, i * 0.01, 0]} c={i % 2 ? "#f2e6c0" : i === 4 ? "#e0102a" : "#1a1a1c"} seg={16} />
        ))}
      </group>
      <Riski pose={pose} />
      {t >= 21.75 ? <Dart p={dp} r={[0, PI, 0]} /> : null}
      <Shards t={t} at={21.95} p={hit} c="#c9a080" n={8} spread={1.5} />
      <Stick a={[0.9, 1.0, -3.85]} b={[0.9, 1.9 - deflate * 0.6, -3.7]} c="#f2f0ea" r={0.008} />
      <group position={[0.9, 2.25 - deflate * 1.1, -3.6]} rotation={[0, 0, deflate * 0.8 + Math.sin(f * 0.7) * 0.4 * deflate]}>
        <Ball rad={0.36} s={[1 - deflate * 0.55, 1.15 - deflate * 0.7, 1 - deflate * 0.55]} c="#ff3a6a" e={0.2} detail={1} />
      </group>
      <Glint p={[1.0, 2.4, -3.3]} f={f} size={deflate < 0.1 ? 0.25 : 0} />
    </PsxCanvas>
  );
};

const Mosque: React.FC = () => (
  <group position={[-10, 0, -26]}>
    <Box s={[7, 3, 4]} p={[0, 1.5, 0]} c="#2a1a3a" />
    <mesh position={[0, 3, 0]}>
      <sphereGeometry args={[2.2, 12, 6, 0, PI * 2, 0, PI / 2]} />
      <meshBasicMaterial color="#2a1a3a" />
    </mesh>
    {[-1, 1].map((s) => (
      <group key={s}>
        <Cyl top={0.3} bot={0.35} h={7} p={[s * 4.2, 3.5, 0]} c="#2a1a3a" />
        <mesh position={[s * 4.2, 7.4, 0]}>
          <coneGeometry args={[0.45, 1, 6]} />
          <meshBasicMaterial color="#2a1a3a" />
        </mesh>
      </group>
    ))}
    <group position={[0, 5.9, 0]}>
      <Cyl top={0.04} bot={0.04} h={0.8} c="#ffd860" />
      <mesh position={[0, 0.7, 0]}>
        <torusGeometry args={[0.28, 0.06, 4, 12, PI * 1.3]} />
        <meshBasicMaterial color="#ffd860" />
      </mesh>
    </group>
  </group>
);

const Tobat: React.FC<SceneProps> = ({ f, t }) => {
  const point = ease(t, 23.25, 23.55);
  const ring = t > 23.3 ? jit(f, 3, 0.08) : 0;
  const pose: Pose = { ...STAND, x: 0.9, yaw: 0.2 + point * 2.7, armR: [-1.45 * point, 0.15 * point, 0], headYaw: -0.2 * (1 - point) };
  const cam: Cam = wide({ position: [2.6, 1.9, 4.2], fov: 52, target: [-0.6, 1.3, -1] });
  return (
    <PsxCanvas bg={sky(DUSK_BG)} light={0.95} grade={LOOK} fog={[18, 60]} camera={cam}>
      <Floor c="#6a4a3a" size={30} t="noise" />
      <Box s={[3.8, 3.8, 0.2]} p={[-4.1, 1.9, -3]} c="#a89070" t="noise" />
      <Box s={[3.8, 3.8, 0.2]} p={[4.6, 1.9, -3]} c="#a89070" t="noise" />
      <Box s={[12, 1.1, 0.2]} p={[0, 0.55, -3]} c="#a89070" t="noise" />
      <Box s={[12, 1.2, 0.2]} p={[0, 4.4, -3]} c="#a89070" t="noise" />
      <Box s={[0.12, 2.7, 0.24]} p={[0.25, 2.45, -3]} c="#5a3a2a" />
      <Mosque />
      <Box s={[2.6, 0.5, 1.0]} p={[-1.8, 0.4, -1.6]} c="#3a5a7a" t="noise" />
      <Box s={[2.6, 0.7, 0.3]} p={[-1.8, 0.85, -2.05]} c="#3a5a7a" t="noise" />
      <Lying p={[-3.0, 0.9, -1.55]} yaw={-PI / 2}>
        <Guy o={RIVAL} pose={{ armL: [0, 0.4, 0], armR: [-0.4, 0.6, -1.2], legL: [0.2, 0.3] }} />
      </Lying>
      {[0, 1, 2].map((i) => {
        const k = ((t * 1.2 + i / 3) % 1);
        return <Box key={i} s={[0.16 + k * 0.1, 0.16 + k * 0.1, 0.03]} p={[-1.1 + k * 0.3, 1.5 + k * 1.2, -1.3]} r={[0, 0, 0.3]} c="#f2f0ea" e={0.4} />;
      })}
      <group position={[-0.2, 0.2 + Math.abs(ring), -1.0]} rotation={[0, 0, ring * 3]}>
        <Cyl top={0.18} bot={0.18} h={0.12} r={[PI / 2, 0, 0]} c="#e8302a" seg={12} />
        {[-1, 1].map((s) => <Ball key={s} rad={0.07} p={[s * 0.12, 0.18, 0]} c="#e8bf45" e={0.3} />)}
      </group>
      <Burst t={t} at={23.3} p={[-0.2, 0.3, -1.0]} c="#ffd860" size={0.8} />
      <Burst t={t} at={23.7} p={[-0.2, 0.3, -1.0]} c="#ffd860" size={0.8} />
      <Riski pose={pose} />
    </PsxCanvas>
  );
};

const STREET_TREES: [number, number][] = [[-5, -6], [5.5, -8], [-6, -14], [6, -16], [-4.5, -22]];
const Street: React.FC = () => (
  <>
    <Floor c="#2a2c34" size={60} t="noise" />
    <Box s={[3, 0.15, 60]} p={[-4.5, 0.07, 0]} c="#4a4c54" />
    <Box s={[3, 0.15, 60]} p={[4.5, 0.07, 0]} c="#4a4c54" />
    {STREET_TREES.map(([x, z], i) => (
      <group key={i} position={[x, 0, z]}>
        <Cyl top={0.15} bot={0.2} h={2.4} p={[0, 1.2, 0]} c="#3a2a1e" />
        <Ball rad={1.4} p={[0, 3.2, 0]} c="#1e3a2a" detail={0} />
      </group>
    ))}
    {[[-2.6, -5, "#8a1a1a"], [2.4, -9, "#d8d8dc"], [-2.4, -13, "#2a3a6a"]].map(([x, z, c], i) => (
      <group key={`c${i}`} position={[x as number, 0, z as number]}>
        <Box s={[1.7, 0.6, 3.6]} p={[0, 0.5, 0]} c={c as string} />
        <Box s={[1.5, 0.5, 1.8]} p={[0, 1.05, -0.2]} c="#1a1e28" />
        <Box s={[0.3, 0.12, 0.04]} p={[-0.6, 0.6, 1.81]} c="#fff4d0" e={1} />
        <Box s={[0.3, 0.12, 0.04]} p={[0.6, 0.6, 1.81]} c="#fff4d0" e={1} />
      </group>
    ))}
    <Box s={[3, 1.0, 0.2]} p={[5.5, 3.2, -10]} c="#ff3a6a" e={1} />
    <Box s={[2.2, 0.7, 0.2]} p={[-6, 3.6, -18]} c="#30d0ff" e={1} />
    {[-4.2, 4.2].map((x, i) => (
      <group key={`l${i}`} position={[x, 0, -3 - i * 9]}>
        <Stick a={[0, 0, 0]} b={[0, 4.2, 0]} c="#3a3a40" r={0.06} />
        <Ball rad={0.22} p={[0, 4.2, 0]} c="#ffe8a0" e={1} />
      </group>
    ))}
  </>
);

const Dog: React.FC<{ p: V3; yaw: number; up: number; tongue: number; f: number }> = ({ p, yaw, up, tongue, f }) => {
  const c = "#a8743c";
  return (
    <group position={p} rotation={[0, yaw, 0]}>
      <group position={[0, 0.55, -0.45]} rotation={[-up * 1.15, 0, 0]}>
        <group position={[0, 0, 0.45]}>
          <Box s={[0.42, 0.42, 1.0]} c={c} t="noise" />
          {[[-0.14, 0.4], [0.14, 0.4]].map(([x, z], i) => (
            <Box key={i} s={[0.12, 0.5 - up * 0.1, 0.12]} p={[x, -0.4 + up * 0.15, z]} r={[up * 1.2, 0, 0]} c={c} />
          ))}
          <group position={[0, 0.3, 0.6]}>
            <Box s={[0.38, 0.36, 0.4]} c={c} t="noise" />
            <Box s={[0.22, 0.18, 0.22]} p={[0, -0.06, 0.28]} c="#c89a60" />
            <Box s={[0.08, 0.06, 0.04]} p={[0, -0.0, 0.4]} c="#141414" />
            {[-1, 1].map((s) => (
              <Box key={s} s={[0.1, 0.24, 0.06]} p={[s * 0.18, 0.1, -0.05]} r={[0, 0, s * 0.3]} c="#7a4a24" />
            ))}
            {[-1, 1].map((s) => <Ball key={`e${s}`} rad={0.03} p={[s * 0.09, 0.07, 0.2]} c="#141414" />)}
            {tongue > 0 ? <Box s={[0.1, 0.03, 0.14 + tongue * 0.12]} p={[0, -0.15, 0.36 + tongue * 0.06]} r={[0.3 - tongue * 0.9, 0, 0]} c="#ff7a9a" /> : null}
          </group>
          <Box s={[0.06, 0.06, 0.4]} p={[0, 0.2, -0.65]} r={[0.6 + Math.sin(f * 0.9) * 0.4, Math.sin(f * 1.1) * 0.5, 0]} c={c} />
        </group>
      </group>
      {[-0.14, 0.14].map((x, i) => (
        <Box key={i} s={[0.12, 0.5, 0.12]} p={[x, 0.25, -0.45]} c={c} />
      ))}
    </group>
  );
};

const DRIPS = Array.from({ length: 7 }, (_, i) => ({ x: (i - 3) * 0.08, at: 25.3 + i * 0.07, v: 0.5 + (i % 3) * 0.2 }));
const Drip: React.FC<SceneProps> = ({ f, t }) => {
  const jump = ease(t, 25.75, 26.0);
  const lick = t >= 25.96 && t < 26.75 ? Math.abs(Math.sin((t - 25.96) * 14)) : 0;
  const pose: Pose = { ...STAND, y: Math.abs(Math.sin(f * 0.24)) * 0.04 * (1 - jump), armL: [-0.3, 0.5, -0.4], armR: [-0.3 - jump * 0.8, 0.5, -0.6 - jump], headPitch: -0.15 * jump, headYaw: lick * 0.15, lean: -jump * 0.1 };
  const cam: Cam = t < 25.7 ? wide({ position: [1.2, 1.7, 3.6], fov: 50, target: [0, 1.3, 0] }) : wide({ position: [2.8, 1.8, 1.8], fov: 50, target: [0, 1.4, 0.4] });
  return (
    <PsxCanvas bg={sky(NIGHT_BG)} light={0.85} grade={LOOK} fog={[14, 50]} camera={cam}>
      <Street />
      <Riski pose={pose}>
        {DRIPS.map((d, i) => {
          const k = Math.max(0, t - d.at);
          return k <= 0 ? null : <Ball key={i} rad={0.035} p={[d.x, Math.max(0.82, 1.5 - k * d.v), 0.27 - Math.min(1, k) * 0.02]} s={[1, 1.6, 1]} c="#e8eef6" e={0.6} />;
        })}
        {DRIPS.map((d, i) => {
          const k = Math.max(0, t - d.at);
          return k <= 0 ? null : <Box key={`s${i}`} s={[0.022, Math.min(0.68, k * d.v), 0.01]} p={[d.x, 1.5 - Math.min(0.68, k * d.v) / 2, 0.272]} c="#c9d2dc" e={0.4} />;
        })}
      </Riski>
      <Glint p={[0.05, 1.36, 0.3]} f={f} size={t > 24.6 ? 0.35 : 0} />
      <Glint p={[-0.12, 1.1, 0.3]} f={f} seed={2} size={t > 24.6 ? 0.25 : 0} />
      <Dog p={[0.05, 0, 1.5 - jump * 1.2]} yaw={PI} up={jump} tongue={lick} f={f} />
      <Burst t={t} at={26.32} p={[0, 1.8, 0.4]} c="#ff7a9a" size={0.8} />
    </PsxCanvas>
  );
};

const STREETS: [number, number, number, number][] = [[0, 0.05, 0.03, 0.7], [0.1, -0.15, 0.36, 0.03], [-0.08, 0.2, 0.36, 0.02], [-0.1, -0.05, 0.02, 0.7]];
const Phone: React.FC<{ t: number }> = ({ t }) => {
  const drop = t < 26.9 ? 0 : Math.min(1, (t - 26.9) / 0.25);
  const bounce = drop >= 1 ? Math.max(0, Math.sin((t - 27.15) * 14)) * Math.max(0, 1 - (t - 27.15) * 2) * 0.04 : 0;
  return (
    <>
      <Box s={[0.46, 0.86, 0.05]} c="#141416" />
      <mesh position={[0, 0, 0.027]}>
        <planeGeometry args={[0.4, 0.78]} />
        <meshBasicMaterial color="#cfe0c8" />
      </mesh>
      {STREETS.map(([x, y, w, h], i) => (
        <Box key={i} s={[w, h, 0.005]} p={[x, y, 0.03]} c="#ffffff" e={1} />
      ))}
      <Box s={[0.12, 0.1, 0.005]} p={[0.12, 0.22, 0.03]} c="#9ad0a0" e={1} />
      <Box s={[0.1, 0.16, 0.005]} p={[-0.12, -0.25, 0.03]} c="#a0c8e8" e={1} />
      {t >= 26.7 ? (
        <group position={[0.02, 0.03 + (1 - drop) * 0.5 + bounce, 0.05]} scale={0.11}>
          <Pin p={[0, 0, 0]} />
        </group>
      ) : null}
    </>
  );
};

const Dor: React.FC<SceneProps> = ({ f, t }) => {
  const gun = ease(t, 27.4, 27.6);
  const blow = ease(t, 28.55, 28.8) - ease(t, 29.4, 29.7);
  const recoil = punch(t, 28.0, 0.35);
  const pull = ease(t, 29.3, 30.8);
  const close = t < 27.4;
  const pose: Pose = close
    ? { ...STAND, armL: [-1.1, -0.45, -1.0], armR: [-1.1, -0.45, -1.0], headPitch: 0.35 }
    : { ...STAND, yaw: PI, armR: blow > 0.01 ? [-1.55 + blow * 0.2, -0.5 * blow, -1.7 * blow] : [-1.55 * gun - recoil * 0.5, 0.05, -recoil * 0.4], armL: [0, 0.12, 0], headPitch: -0.05 + blow * 0.2 };
  const tip = handPos(1, [-1.55, 0.05, 0], pose);
  const tipF: V3 = [tip[0], tip[1], tip[2] - 0.24];
  const hand = handPos(1, pose.armR as V3, pose);
  const pinS = t < 28.0 ? pp(t, 27.5, 0.2) * 2.2 : 0;
  const shake = t >= 28.0 && t < 28.45 ? jit(f, 1, 0.18) : 0;
  const cam: Cam = close
    ? { position: [0.1, 1.55, 2.1], fov: 50, target: [0, 1.45, 0.8] }
    : t < 28.5
      ? { position: [8 + shake, 2.0, -1.5], fov: 50, target: [0.2, 1.6, -1.5] }
      : { position: [0.7 + pull * 3, 1.8 + pull * 4, -2.4 - pull * 6], fov: 52, target: [0, 1.6 - pull * 0.6, 0] };
  const fade = ease(t, 30.3, 30.85);
  return (
    <AbsoluteFill>
      <PsxCanvas bg={sky(NIGHT_BG)} light={1.0} grade={LOOK} fog={[14, 55]} camera={cam}>
        <Street />
        <Riski pose={pose}>
          {!close ? (
            <group position={[0.4, 1.44, 0]} rotation={[pose.armR![0], 0, pose.armR![1]]}>
              <group position={[0, -0.42, 0]} rotation={[pose.armR![2], 0, 0]}>
                <Box s={[0.035, 0.2, 0.035]} p={[0, -0.62, 0.02]} c={RISKI.skin!} />
                <Box s={[0.03, 0.03, 0.12]} p={[0, -0.47, 0.1]} c={RISKI.skin!} />
              </group>
            </group>
          ) : null}
        </Riski>
        {close ? (
          <group position={[0, 1.4, 0.85]} rotation={[-0.15, 0, 0]}>
            <Phone t={t} />
          </group>
        ) : (
          <>
            {pinS > 0 ? <Pin p={[0.2, 0.8 + Math.sin(f * 0.1) * 0.1, -3]} s={pinS * 0.65} f={f} /> : null}
            <Shards t={t} at={28.0} p={[0.2, 2.1, -3]} c="#e8302a" n={14} spread={5} seed={2} />
            <Shards t={t} at={28.0} p={[0.2, 2.1, -3]} c="#ffd860" n={14} spread={5} seed={5} />
            <Shards t={t} at={28.0} p={[0.2, 2.1, -3]} c="#30d0ff" n={12} spread={5} seed={9} />
            <Burst t={t} at={28.0} p={[0.2, 2.1, -3]} c="#ffffff" size={6} />
            <Burst t={t} at={28.0} p={tipF} c="#ffd860" size={0.6} len={0.3} />
            {t >= 28.0 && t < 28.25 ? (
              <group position={tipF} rotation={[0, 0, f * 0.3]} scale={1 - (t - 28.0) / 0.25}>
                {[0, 1, 2, 3].map((i) => <Box key={i} s={[0.9, 0.12, 0.05]} r={[0, 0, (i * PI) / 4]} c="#fff4a0" e={1} />)}
              </group>
            ) : null}
            {[0, 1, 2].map((i) => {
              const k = (t - 28.6 - i * 0.15) / 0.9;
              return k < 0 || k > 1 ? null : <Ball key={i} rad={0.05 + k * 0.08} p={[hand[0], hand[1] + 0.15 + k * 0.6, hand[2] - 0.1]} c="#c8c8d0" e={0.3} />;
            })}
          </>
        )}
      </PsxCanvas>
      <AbsoluteFill style={{ background: "#ffffff", opacity: punch(t, 28.0, 0.25) * 0.7 }} />
      <AbsoluteFill style={{ background: "#000", opacity: fade }} />
    </AbsoluteFill>
  );
};

const STARTS = [0.0, 3.5, 7.0, 10.9, 12.5, 14.4, 16.15, 17.95, 19.65, 21.4, 23.2, 24.85, 26.7];
const LYRIC_END = 29.4;
const SCENE_LIST = [Hook, Jaket, Bawah, Minum, Prasmanan, Muak, Gila, Kawat, Rawat, Salah, Tobat, Drip, Dor];
const CUTS = STARTS.map((s, i) => (i === 1 ? 4.25 : i === 2 ? 6.6 : s));
const SCENES = SCENE_LIST.map((scene, i) => ({ scene, from: CUTS[i], to: CUTS[i + 1] ?? END }));
const FLASHES = [2.2, FIRE, 5.2, 9.72, 12.32, 14.14, 15.86, 17.56, 19.2, 21.0, 22.66, 26.32];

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
  m(240, { dy: -140, color: "#ffd0d8" }),
  m(1500, { dy: -140 }),
  m(240, { dy: -200, shake: true, color: "#ffd0d8" }),
  m(240, { dy: 120, color: "#ffb0b8" }),
  m(1500, { dy: 140, color: "#fff3b0" }),
  m(240, { dx: 220, shake: true }),
  m(240, { s0: 2.0, rot: 0.3, shake: true, color: "#d0f0ff" }),
  m(240, { shake: true, color: "#e8eef6" }),
  m(240, { dy: 120 }),
  m(1500, { dx: -200, dy: 120 }),
  m(1500, { dx: 200, color: "#ffe0b0" }),
  m(240, { dy: 160, color: "#e8eef6" }),
  m(240, { s0: 1.8, shake: true, color: "#ffd0d0" }),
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

export const Sleting: React.FC = () => {
  const lyrics = useLyrics("sleting-lyrics.txt");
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
      <Audio src={staticFile("sleting.m4a")} />
    </AbsoluteFill>
  );
};
