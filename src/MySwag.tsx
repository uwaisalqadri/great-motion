import { AbsoluteFill, Audio, continueRender, delayRender, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { Ball, Box, Cyl, Floor, Guy, Outfit, Pose, PsxCanvas, psx, useRand } from "./Psx";
import { Lyric, Move, useLyrics } from "./SamaPanjang";
import ENV from "./swagEnv.json";

export const SWAG_FRAMES = ENV.env.length;
const FPS = 30;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = (v: number, a: number, b: number, from = 0, to = 1) => interpolate(v, [a, b], [from, to], { ...clamp, easing: Easing.inOut(Easing.cubic) });
const loud = (frame: number) => ENV.env[Math.min(ENV.env.length - 1, Math.max(0, frame))] ?? 0;
const punch = (t: number, at: number, len = 0.35) => (t >= at && t < at + len ? 1 - (t - at) / len : 0);

export const GOLD = "#e8bf45";
const SILVER = "#d6d9de";
const A: Outfit = { hair: "slick", glasses: "shades", goatee: true, chain: GOLD, earring: "#e6e6ea", top: "#ebe5d5", topTex: "noise", placket: true, pants: "#18181c", pantsTex: "noise", shoe: "#141416", sole: "#f0f0ec" };
const B: Outfit = { hair: "slick", cap: "#f29aa6", chain: SILVER, glasses: "none", earring: "#e6e6ea", top: "#19191c", topTex: "noise", inner: "#f1eee6", pants: "#2b3140", pantsTex: "denim", shoe: "#141416", sole: "#f0f0ec" };
const NPC: Outfit = { hair: "slick", glasses: "none", top: "#7b7d84", pants: "#55575e", shoe: "#55575e", sole: "#3a3a3e" };
const NONA: Outfit = { hair: "slick", glasses: "none", earring: "#e8bf45", top: "#d98aa0", pants: "#d98aa0", shoe: "#f2f2ee", sole: "#f2f2ee" };
const MOM: Outfit = { ...NPC, top: "#9a8c74", pants: "#6f6a5e" };
const BRUDDA: Outfit = { ...NPC, top: "#e46b2b", pants: "#2b3140", pantsTex: "denim" };

const MUTED = "sepia(0.16) saturate(0.88) contrast(1.14) brightness(1.04)";
const TEAL = "linear-gradient(rgba(40,90,90,0.55), rgba(20,60,70,0.55))";
const CREAM = "linear-gradient(rgba(255,240,205,0.55), rgba(230,215,180,0.4))";

const walk = (t: number, amp = 0.6): Pose => ({
  legL: [Math.sin(t) * amp, Math.max(0, -Math.sin(t)) * amp],
  legR: [-Math.sin(t) * amp, Math.max(0, Math.sin(t)) * amp],
  armL: [-Math.sin(t) * amp * 0.7, 0.1, -0.3],
  armR: [Math.sin(t) * amp * 0.7, 0.1, -0.3],
});
const SIT: Pose = { y: 0.13, legL: [-1.45, 1.45], legR: [-1.45, 1.45], armL: [-0.7, 0.15, -0.7], armR: [-0.7, 0.15, -0.7] };
const CROSS: Pose = { armL: [-0.35, -0.25, -1.55], armR: [-0.3, -0.25, -1.62] };

type SceneProps = { f: number; d: number; t: number };
type V3 = [number, number, number];
type Cam = { position: V3; fov: number; target: V3 };

export const orbit = (c: Cam, ang: number, push = 0, rise = 0): Cam => {
  const [x, y, z] = c.position;
  const [tx, ty, tz] = c.target;
  const cs = Math.cos(ang), sn = Math.sin(ang), k = 1 - push;
  return { ...c, position: [tx + ((x - tx) * cs - (z - tz) * sn) * k, ty + (y - ty) * k + rise, tz + ((x - tx) * sn + (z - tz) * cs) * k] };
};

const shinyCache = new Map<string, THREE.MeshPhongMaterial>();
const shiny = (c: string, e = 0.12) => {
  const key = `${c}:${e}`;
  let m = shinyCache.get(key);
  if (!m) {
    m = new THREE.MeshPhongMaterial({ color: c, emissive: c, emissiveIntensity: e, shininess: 90, specular: "#ffffff", flatShading: true });
    shinyCache.set(key, m);
  }
  return m;
};

export const Gold: React.FC<{ s: V3; p?: V3; r?: V3; c?: string; k?: "box" | "ball" | "cyl" | "gem" }> = ({ s, p = [0, 0, 0], r = [0, 0, 0], c = GOLD, k = "box" }) => (
  <mesh position={p} rotation={r} scale={s} material={shiny(c)} castShadow>
    {k === "box" ? <boxGeometry /> : k === "ball" ? <icosahedronGeometry args={[0.5, 0]} /> : k === "cyl" ? <cylinderGeometry args={[0.5, 0.5, 1, 10]} /> : <octahedronGeometry args={[0.5]} />}
  </mesh>
);

export const Glint: React.FC<{ p: V3; f: number; seed?: number; size?: number }> = ({ p, f, seed = 0, size = 0.3 }) => {
  const k = Math.max(0, Math.sin(f * 0.3 + seed * 2.3));
  const s = size * k * k;
  if (s < 0.02) return null;
  return (
    <group position={p} rotation={[0, 0, f * 0.05 + seed]}>
      <Box s={[s, s * 0.12, 0.01]} c="#ffffff" e={1} />
      <Box s={[s * 0.12, s, 0.01]} c="#ffffff" e={1} />
    </group>
  );
};

const Chain: React.FC<{ p: V3; c?: string; rad?: number }> = ({ p, c = GOLD, rad = 0.32 }) => (
  <group position={p}>
    {Array.from({ length: 16 }, (_, i) => (
      <Gold key={i} k="ball" s={[0.08, 0.08, 0.08]} p={[Math.cos((i / 16) * Math.PI * 2) * rad, 0, Math.sin((i / 16) * Math.PI * 2) * rad * 0.8]} c={c} />
    ))}
    <Gold k="gem" s={[0.16, 0.16, 0.16]} p={[0, 0.03, rad * 0.8 + 0.1]} c={c} />
  </group>
);

const Watch: React.FC<{ p: V3; r?: V3; c?: string }> = ({ p, r = [0, 0, 0], c = GOLD }) => (
  <group position={p} rotation={r}>
    <Gold s={[0.16, 0.03, 0.55]} c={c} />
    <Gold k="cyl" s={[0.26, 0.07, 0.26]} p={[0, 0.03, 0]} c={c} />
    <Gold k="cyl" s={[0.19, 0.075, 0.19]} p={[0, 0.035, 0]} c="#dff4ff" />
  </group>
);

const Cash: React.FC<{ p: V3; r?: V3 }> = ({ p, r = [0, 0, 0] }) => (
  <group position={p} rotation={r}>
    <Box s={[0.42, 0.11, 0.22]} c="#5f9a5a" />
    <Box s={[0.08, 0.115, 0.225]} c="#f4f1e8" />
  </group>
);

const Bag: React.FC<{ c: string }> = ({ c }) => (
  <group>
    <Box s={[0.45, 0.5, 0.2]} c={c} />
    <Gold s={[0.03, 0.18, 0.03]} p={[-0.1, 0.33, 0]} />
    <Gold s={[0.03, 0.18, 0.03]} p={[0.1, 0.33, 0]} />
    <Gold s={[0.23, 0.03, 0.03]} p={[0, 0.42, 0]} />
  </group>
);

let flagTex: THREE.Texture | null = null;
let flagWait: Promise<THREE.Texture> | null = null;
const loadFlag = () =>
  (flagWait ??= new Promise<THREE.Texture>((res) =>
    new THREE.TextureLoader().load(staticFile("flag-eagle.jpg"), (tx) => {
      tx.magFilter = THREE.NearestFilter;
      tx.minFilter = THREE.NearestFilter;
      tx.generateMipmaps = false;
      tx.repeat.set(1, 0.7);
      tx.offset.set(0, 0.15);
      flagTex = tx;
      res(tx);
    }),
  ));

const useFlag = () => {
  const [tex, setTex] = useState(flagTex);
  const [handle] = useState(() => (flagTex ? null : delayRender("flag texture")));
  useEffect(() => {
    if (handle === null) return;
    loadFlag().then((tx) => {
      setTex(tx);
      continueRender(handle);
    });
  }, [handle]);
  return tex;
};

const Flag: React.FC<{ f: number; p?: V3; r?: V3; w?: number; pole?: boolean; wind?: number }> = ({ f, p = [0, 0, 0], r = [0, 0, 0], w = 1.6, pole = true, wind = 1 }) => {
  const tex = flagTex;
  const geo = useMemo(() => new THREE.PlaneGeometry(w, w * 0.66, 14, 6), [w]);
  const mat = useMemo(() => (tex ? new THREE.MeshPhongMaterial({ map: tex, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.35, side: THREE.DoubleSide, flatShading: true, shininess: 4 }) : null), [tex]);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + w / 2;
    pos.setZ(i, Math.sin(x * 3 - f * 0.35 + pos.getY(i) * 0.8) * 0.13 * (pole ? x / w : 0.6) * wind);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  const poleH = p[1] + w * 0.4;
  return (
    <group position={p} rotation={r}>
      {pole ? <Gold k="cyl" s={[0.06, poleH, 0.06]} p={[-w / 2 - 0.03, w * 0.4 - poleH / 2, 0]} /> : null}
      {pole ? <Gold k="ball" s={[0.14, 0.14, 0.14]} p={[-w / 2 - 0.03, w * 0.4 + 0.05, 0]} /> : null}
      {mat ? <mesh geometry={geo} material={mat} castShadow /> : null}
    </group>
  );
};

const Suv: React.FC<{ door: number; p?: [number, number, number]; rims?: string }> = ({ door, p = [0, 0, -1.6], rims }) => (
  <group position={p}>
    <Box s={[4.2, 1.0, 2.0]} p={[0, 0.95, 0]} c="#141518" />
    <Box s={[3.0, 0.85, 1.9]} p={[-0.3, 1.85, 0]} c="#141518" />
    <Box s={[1.0, 0.55, 0.04]} p={[-1.25, 1.88, 0.96]} c="#3a4550" e={0.08} />
    <Box s={[0.9, 0.55, 0.04]} p={[0.75, 1.88, 0.96]} c="#3a4550" e={0.08} />
    <Box s={[0.05, 0.3, 1.6]} p={[2.1, 1.05, 0]} c="#1c1d20" />
    <Ball rad={0.13} p={[2.12, 1.2, 0.7]} s={[0.4, 1, 1]} c="#fff6d8" e={0.8} />
    <Ball rad={0.13} p={[2.12, 1.2, -0.7]} s={[0.4, 1, 1]} c="#fff6d8" e={0.8} />
    {[-1.4, 1.4].map((x) =>
      [-0.95, 0.95].map((z) => <Cyl key={`${x}${z}`} top={0.42} bot={0.42} h={0.32} p={[x, 0.42, z]} r={[Math.PI / 2, 0, 0]} c="#0b0b0c" seg={10} />),
    )}
    {rims ? [-1.4, 1.4].map((x) => [-1.12, 1.12].map((z) => <Gold key={`r${x}${z}`} k="cyl" s={[0.52, 0.04, 0.52]} p={[x, 0.42, z]} r={[Math.PI / 2, 0, 0]} c={rims} />)) : null}
    <group position={[0.15, 0, 1.0]} rotation={[0, -door * 1.2, 0]}>
      <Box s={[1.0, 1.6, 0.06]} p={[-0.5, 1.45, 0]} c="#17181b" />
      <Box s={[0.8, 0.5, 0.02]} p={[-0.5, 1.9, 0.04]} c="#3a4550" e={0.08} />
    </group>
  </group>
);

const Jersey: React.FC<{ p: [number, number, number]; c: string }> = ({ p, c }) => (
  <group position={p}>
    <Box s={[0.75, 0.95, 0.05]} c="#e8e4da" />
    <Box s={[0.55, 0.7, 0.04]} p={[0, 0, 0.03]} c={c} />
    <Box s={[0.08, 0.3, 0.02]} p={[-0.06, 0, 0.06]} c="#f4f1e8" />
    <Box s={[0.08, 0.3, 0.02]} p={[0.08, 0, 0.06]} c="#f4f1e8" />
  </group>
);

const Garage: React.FC<{ lit: number; party?: number; t: number }> = ({ lit, party = 0, t }) => (
  <>
    <Floor c="#55565a" />
    <Box s={[16, 4.2, 0.3]} p={[0, 2.1, -3.4]} c="#2c2d30" />
    <Box s={[16, 0.2, 9]} p={[0, 4.2, 0]} c="#1a1a1c" />
    <Box s={[5, 2.2, 0.1]} p={[3.6, 1.6, -3.2]} c="#dcd7c9" e={0.15} />
    <Jersey p={[2.3, 2.1, -3.1]} c="#2d4fa3" />
    <Jersey p={[3.4, 2.1, -3.1]} c="#b8352c" />
    <Jersey p={[4.5, 2.1, -3.1]} c="#2d4fa3" />
    {Array.from({ length: 6 }, (_, i) => {
      const on = i < lit;
      const x = -4 + i * 1.7;
      const col = party ? ["#ff3d7f", "#3df2ff", "#f5d33a"][(i + Math.floor(t * 4)) % 3] : "#fff1cf";
      return (
        <group key={i}>
          <Box s={[0.3, 0.15, 0.3]} p={[x, 4.0, 0]} c={on ? col : "#2a2a2c"} e={on ? 1 : 0} />
          {on ? (
            <mesh position={[x, 0.012, 0.4]} rotation={[-Math.PI / 2, 0, 0]} material={psx(party ? col : "#8a8068", party ? 0.55 : 0.5)}>
              <circleGeometry args={[1.0, 8]} />
            </mesh>
          ) : null}
          {on ? <pointLight position={[x, 3.4, 0.6]} intensity={party ? 6 : 4} distance={5.5} color={col} /> : null}
        </group>
      );
    })}
  </>
);

const WhiteRoom: React.FC<{ tub?: boolean }> = ({ tub = true }) => (
  <>
    <Floor c="#efede6" t="checker" size={24} />
    <Box s={[14, 5, 0.3]} p={[0, 2.5, -3.2]} c="#ece9df" />
    <Box s={[0.3, 5, 10]} p={[-4.2, 2.5, 0]} c="#e4e1d6" />
    {Array.from({ length: 9 }, (_, i) => (
      <Box key={i} s={[0.16, 3.6, 0.22]} p={[-2.6 + i * 0.17 + (i > 4 ? 2.6 : 0), 1.8, -2.9 + (i % 2) * 0.06]} c="#8d867b" />
    ))}
    {tub ? (
      <group position={[0.4, 0, -2.3]}>
        <Box s={[1.6, 0.6, 0.8]} p={[0, 0.5, 0]} c="#f6f4ee" />
        <Box s={[1.4, 0.1, 0.6]} p={[0, 0.78, 0]} c="#c9ccc8" />
        {[-0.65, 0.65].map((x) => [-0.3, 0.3].map((z) => <Ball key={`${x}${z}`} rad={0.08} p={[x, 0.12, z]} c="#cfc6b2" />))}
      </group>
    ) : null}
  </>
);

const Armchair: React.FC<{ p: [number, number, number]; yaw?: number }> = ({ p, yaw = 0 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <Box s={[1.3, 0.5, 1.0]} p={[0, 0.3, 0]} c="#f1ede2" />
    <Box s={[1.3, 0.9, 0.3]} p={[0, 0.85, -0.4]} c="#f1ede2" />
    <Box s={[0.3, 0.75, 1.0]} p={[-0.62, 0.55, 0]} c="#ece7da" />
    <Box s={[0.3, 0.75, 1.0]} p={[0.62, 0.55, 0]} c="#ece7da" />
  </group>
);

const Stairwell: React.FC<{ steps?: number }> = ({ steps = 9 }) => (
  <>
    <Floor c="#4c6670" />
    <Box s={[14, 7, 0.3]} p={[0, 3.5, -4]} c="#8d908c" />
    <Box s={[0.3, 7, 12]} p={[4.6, 3.5, 0]} c="#7e817d" />
    {Array.from({ length: steps }, (_, i) => (
      <Box key={i} s={[1.6, 0.27, 0.4]} p={[1.8, 0.135 + i * 0.27, 1.2 - i * 0.4]} c="#9a9c98" />
    ))}
    <Box s={[3.4, 0.25, 2.2]} p={[1.3, steps * 0.27 - 0.12, 1.2 - steps * 0.4 - 0.9]} c="#9a9c98" />
    {Array.from({ length: 6 }, (_, i) => (
      <Box key={i} s={[0.05, 1.0, 0.05]} p={[0.95, 0.5 + i * 0.45, 1.2 - i * 0.66]} c="#121214" />
    ))}
    <Box s={[0.05, 0.05, 4.3]} p={[0.95, 1.0 + 1.1, -0.45]} r={[0.6, 0, 0]} c="#121214" />
    <Box s={[0.25, 7, 0.25]} p={[-3, 3.5, -2]} c="#121214" />
    <Box s={[0.25, 7, 0.25]} p={[-1.6, 3.5, -3]} c="#121214" />
  </>
);

const TOP_Y = 9 * 0.27 + 0.01;
const TOP_Z = 1.2 - 9 * 0.4 - 0.9;

const FlagOpen: React.FC<SceneProps> = ({ f, t }) => (
  <PsxCanvas bg="#0b0d10" light={0.8} grade={MUTED} fog={[6, 20]} camera={orbit({ position: [0.3, 1.8, 4.6], fov: 48, target: [0, 1.8, 0] }, ease(t, 0, 3, 0.6, -0.35), ease(t, 0, 3, 0, 0.3), ease(t, 0, 3, -0.6, 0.4))}>
    <Garage lit={Math.min(6, Math.floor(t * 2.5))} t={t} />
    <Suv door={0} rims={GOLD} p={[2.2, 0, -2.0]} />
    <Flag f={f} p={[0.1, 2.1, 0]} w={1.8} />
    <pointLight position={[0, 3.4, 1.6]} intensity={10} distance={6} color="#fff3d6" />
  </PsxCanvas>
);

const BlingTable: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(5, 40);
  const glints: V3[] = [[-0.6, 1.0, 0.45], [0.55, 1.0, 0.05], [0, 1.05, 0.35], [-0.2, 1.3, -0.35], [0.7, 1.0, 0.4], [-0.85, 1.2, -0.3], [0.3, 1.0, -0.1], [-0.35, 1.0, 0.1]];
  return (
    <PsxCanvas bg="#0b0d10" light={0.9} grade={MUTED} fog={[5, 16]} camera={orbit({ position: [0, 1.9, 2.5], fov: 46, target: [0, 0.95, 0] }, ease(t, 3, 6.5, -1.0, 0.9), ease(t, 3, 6.5, 0, 0.3), ease(t, 3, 6.5, 0.4, -0.3))}>
      <Garage lit={6} t={t} />
      <Box s={[2.4, 0.1, 1.3]} p={[0, 0.8, 0]} c="#18141a" />
      {[-1.05, 1.05].map((x) => [-0.55, 0.55].map((z) => <Box key={`${x}${z}`} s={[0.08, 0.8, 0.08]} p={[x, 0.4, z]} c="#121214" />))}
      <Chain p={[-0.6, 0.89, 0.15]} />
      <Chain p={[0.55, 0.89, -0.25]} c={SILVER} rad={0.26} />
      <Watch p={[0.0, 0.87, 0.35]} r={[0, 0.5, 0]} />
      <Watch p={[0.75, 0.87, 0.35]} r={[0, -0.4, 0]} c={SILVER} />
      {[[0, 0], [0.42, 0], [0.21, 1]].map(([dx, row], i) => (
        <Gold key={i} s={[0.4, 0.12, 0.18]} p={[-0.4 + dx, 0.91 + row * 0.12, -0.35]} />
      ))}
      {Array.from({ length: 4 }, (_, i) => <Cash key={i} p={[-0.9, 0.91 + i * 0.115, -0.3]} r={[0, i * 0.15, 0]} />)}
      {Array.from({ length: 5 }, (_, i) => <Gold key={i} k="gem" c="#cfefff" s={[0.12, 0.16, 0.12]} p={[-0.3 + r[i] * 1.0, 0.93, -0.1 + r[i + 5] * 0.5]} r={[0, r[i + 10] * 3, 0]} />)}
      {glints.map((g, i) => <Glint key={i} p={g} f={f} seed={i} />)}
      <pointLight position={[0, 2.2, 1.2]} intensity={8} distance={5} color="#fff3d6" />
    </PsxCanvas>
  );
};

const Intro: React.FC<SceneProps> = ({ f, t }) => {
  const beats = ENV.onsets.filter((o, i, a) => i === 0 || o - a[i - 1] > 9).map((o) => o / FPS);
  const lit = beats.filter((b) => b <= t).length;
  const aX = interpolate(t, [6.5, 10.5], [5, 1.6], clamp);
  const walking = t > 6.5 && t < 10.5;
  const door = ease(t, 10.4, 11.8);
  const cam = orbit({ position: [0.6, 0.9, 7.0], fov: 52, target: [0.8, 1.3, -0.5] }, ease(t, 6.5, 12.5, 0.45, -0.3), ease(t, 6.5, 12.5, 0, 0.35), ease(t, 6.5, 12.5, -0.2, 0.6));
  return (
    <PsxCanvas bg="#0b0d10" light={0.7 + Math.min(lit, 12) * 0.04} grade={MUTED} tint={TEAL} fog={[7, 22]} camera={cam}>
      <Garage lit={Math.min(6, Math.floor(lit / 2))} t={t} />
      <Flag f={f} p={[-2.6, 2.5, -3.15]} w={1.8} pole={false} wind={0.3} />
      <Suv door={door} rims={GOLD} />
      <Guy o={B} pose={{ ...SIT, x: -0.4, z: -0.45, headYaw: Math.sin(f / 20) * 0.2, armR: [-1.1, 0.2, -1.2] }} />
      <Guy o={A} pose={{ ...(walking ? walk(f * 0.3) : CROSS), x: aX, z: 0.6, yaw: walking ? -Math.PI / 2 : -0.3 }} />
    </PsxCanvas>
  );
};

const TopBoys: React.FC<SceneProps> = ({ f, t }) => {
  const npcZ = interpolate(t, [12.5, 14.0], [2.6, 0.2], clamp);
  const bounce = ease(t, 14.0, 14.6);
  const npcStep = Math.min(8, Math.max(0, (1.2 - npcZ) / 0.4));
  const bIn = ease(t, 14.2, 14.8);
  return (
    <PsxCanvas bg="#9fb1b4" grade={MUTED} tint={CREAM} camera={orbit({ position: [-1.2, 0.6, 6.5], fov: 55, target: [1.2, 2.2, -1.5] }, ease(t, 12.5, 15.4, -0.3, 0.25), ease(t, 12.5, 15.4, 0, 0.2))}>
      <Stairwell />
      <Flag f={f} p={[1.3, TOP_Y + 2.3, -3.8]} w={1.7} pole={false} wind={0.3} />
      {[0.5, 2.1].map((x) => (
        <group key={x} position={[x, TOP_Y, TOP_Z + 1]}>
          <Cyl top={0.05} bot={0.08} h={0.9} p={[0, 0.45, 0]} c="#e8bf45" />
          <Ball rad={0.08} p={[0, 0.95, 0]} c="#e8bf45" e={0.2} />
        </group>
      ))}
      <Box s={[1.6, 0.07, 0.07]} p={[1.3, TOP_Y + 0.7, TOP_Z + 1]} c="#8a1222" />
      <Guy o={A} pose={{ ...CROSS, x: 1.6, y: TOP_Y, z: TOP_Z + 0.2, headPitch: 0.25 }} />
      <Guy o={B} pose={{ ...CROSS, x: 0.6 - (1 - bIn) * 2.5, y: TOP_Y, z: TOP_Z + 0.1, headPitch: 0.2 }} />
      <Guy o={NPC} pose={{ ...walk(f * 0.35, 0.5), x: 1.8, y: npcStep * 0.27 - bounce * 1.0, z: npcZ + bounce * 2.2, yaw: Math.PI, lean: bounce * -0.5 }} />
    </PsxCanvas>
  );
};

const Teeth: React.FC<{ p: [number, number, number]; chatter: number; squash: number }> = ({ p, chatter, squash }) => (
  <group position={p} scale={[1 + squash * 0.6, 1 - squash * 0.85, 1 + squash * 0.6]}>
    <Box s={[0.5, 0.14, 0.4]} p={[0, 0.07, 0]} c="#d9475a" />
    <Box s={[0.42, 0.08, 0.06]} p={[0, 0.18, 0.15]} c="#f6f4ee" />
    <group position={[0, 0.16, -0.18]} rotation={[-chatter * 0.6, 0, 0]}>
      <Box s={[0.5, 0.14, 0.4]} p={[0, 0.08, 0.18]} c="#d9475a" />
      <Box s={[0.42, 0.08, 0.06]} p={[0, 0.0, 0.34]} c="#f6f4ee" />
    </group>
    <Ball rad={0.06} p={[0, 0.05, 0.3]} s={[1, 0.6, 1]} c="#78c6e8" e={0.3} />
  </group>
);

const Kotor: React.FC<SceneProps> = ({ f, t }) => {
  const aX = interpolate(t, [15.4, 16.9], [-1.2, 1.0], clamp);
  const walking = t < 16.9;
  const turn = ease(t, 16.9, 17.2);
  const stomp = ease(t, 17.35, 17.55);
  const teethX = Math.min(aX - 0.9, interpolate(t, [15.4, 17.3], [-2.4, 0.15], clamp));
  return (
    <PsxCanvas bg="#e6e2d6" grade={MUTED} tint={CREAM} camera={orbit({ position: [0, 2.2, 6.2], fov: 50, target: [0, 1.0, 0] }, ease(t, 15.4, 18, 0.35, -0.3), ease(t, 17.2, 17.6, 0, 0.3))}>
      <WhiteRoom />
      {[[-2, 0.8], [-1.2, 1.6], [2.2, 1.2]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.01, z]} rotation={[-Math.PI / 2, 0, i]} material={psx("#5b4630", 0, "ground")}>
          <circleGeometry args={[0.45 + i * 0.1, 7]} />
        </mesh>
      ))}
      <Teeth p={[teethX, Math.abs(Math.sin(f * 0.6)) * 0.12 * (1 - stomp), 0.3]} chatter={Math.abs(Math.sin(f * 0.9)) * (1 - stomp)} squash={stomp} />
      {Array.from({ length: 5 }, (_, i) => (
        <Ball key={i} rad={0.04} p={[teethX + 0.2 - ((f * 0.03 + i * 0.25) % 1.2), 0.02, 0.45]} c="#78c6e8" e={0.3} />
      ))}
      <Guy o={A} pose={{ ...(walking ? walk(f * 0.3, 0.5) : { armL: [0, 0.1, 0], armR: [0, 0.1, 0] }), x: aX, z: 0.3, yaw: Math.PI / 2 - turn * Math.PI, legR: stomp > 0 && stomp < 1 ? [-0.8 * (1 - stomp), 0.6] : undefined, headPitch: turn * 0.35 }} />
    </PsxCanvas>
  );
};

const Rats: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(31, 24);
  const shrug = punch(t, 18.2, 1.0);
  const scatter = ease(t, 20.2, 20.9);
  return (
    <PsxCanvas bg="#0b0d10" light={1.05} grade={MUTED} tint={TEAL} fog={[7, 22]} camera={orbit({ position: [-0.5, 1.0, 5.2], fov: 54, target: [0, 0.75, 0] }, ease(t, 18, 21.3, -0.6, 0.6), ease(t, 19.0, 20.2, 0, 0.25), ease(t, 18, 21.3, 0, 1.0))}>
      <Garage lit={6} t={t} />
      <Guy o={A} pose={{ ...(t < 19.2 ? { armL: [-0.2 * shrug, 0.15 + shrug * 0.6, -0.5 * shrug], armR: [-0.2 * shrug, 0.15 + shrug * 0.6, -0.5 * shrug], headPitch: -0.15 * shrug } : CROSS), x: -0.2, z: 0.2, headYaw: t > 20.4 ? -0.6 : 0, legL: t > 20.0 && t < 20.4 ? [-0.6, 0.4] : [0, 0] }} />
      {t > 19.1
        ? Array.from({ length: 6 }, (_, i) => {
            const a = r[i] * Math.PI * 2 + f * 0.08 * (i % 2 ? 1 : -1);
            const rad = 0.75 + r[i + 6] * 0.4 + scatter * (2 + r[i + 12] * 2);
            const x = -0.2 + Math.cos(a) * rad;
            const z = 0.2 + Math.sin(a) * rad;
            return (
              <group key={i} position={[x, Math.abs(Math.sin(f * 0.8 + i)) * 0.04, z]} rotation={[0, -a + (i % 2 ? 0 : Math.PI), 0]} scale={1.7}>
                <Ball rad={0.13} s={[0.8, 0.65, 1.4]} p={[0, 0.1, 0]} c="#6c6a68" />
                <Ball rad={0.07} p={[0, 0.13, 0.19]} c="#7a7774" />
                <Ball rad={0.03} p={[0.04, 0.2, 0.17]} c="#d8a4a0" />
                <Box s={[0.02, 0.02, 0.3]} p={[0, 0.06, -0.3]} c="#c79f99" />
              </group>
            );
          })
        : null}
    </PsxCanvas>
  );
};

const Womb: React.FC<SceneProps> = ({ f, t }) => {
  const baby = t >= 22.75;
  const stand = ease(t, 23.95, 24.4);
  const poow = punch(t, 25.07, 0.4);
  if (!baby)
    return (
      <PsxCanvas bg="#141412" light={0.6} grade={MUTED} tint={CREAM} camera={{ position: [0, 0.4, 4.2 - (t - 21.3) * 0.5], fov: 50, target: [0, 1.6, 0] }}>
        <Floor c="#efede6" t="checker" size={24} />
        <pointLight position={[0, 4, 1]} intensity={14} distance={7} color="#fff3d6" />
        <Guy o={A} pose={{ armL: [0, 0.05, 0], armR: [0, 0.05, 0], headPitch: -0.1 }} />
      </PsxCanvas>
    );
  return (
    <PsxCanvas bg="#141412" light={0.6} grade={MUTED} tint={CREAM} camera={{ position: [0, 1.25 + poow * 0.1, 2.7 - poow * 0.9], fov: 46, target: [0, 0.85, 0] }}>
      <Floor c="#efede6" t="checker" size={24} />
      <pointLight position={[0, 3.5, 1]} intensity={12 + poow * 30} distance={7} color="#fff3d6" />
      <Box s={[1.4, 0.08, 0.8]} p={[0, 0.5, 0]} c="#f4f1e8" />
      {Array.from({ length: 8 }, (_, i) => (
        <Box key={i} s={[0.04, 0.6, 0.04]} p={[-0.66 + (i % 4) * 0.44, 0.75, i < 4 ? 0.38 : -0.38]} c="#d9c7a6" />
      ))}
      <Box s={[1.4, 0.05, 0.05]} p={[0, 1.05, 0.38]} c="#d9c7a6" />
      <Box s={[1.4, 0.05, 0.05]} p={[0, 1.05, -0.38]} c="#d9c7a6" />
      <Guy o={{ ...A, placket: false }} scale={0.42} pose={{ y: 0.26 + stand * 0.3, legL: [-1.45 * (1 - stand), 1.45 * (1 - stand)], legR: [-1.45 * (1 - stand), 1.45 * (1 - stand)], headYaw: Math.sin(f / 8) * 0.2, armL: [-0.3 * stand, 0.2 + stand * 0.4, -1.6 * stand], armR: [-1.4 * stand, 0.1, -0.2 * stand] }} />
    </PsxCanvas>
  );
};

const Stacking: React.FC<SceneProps> = ({ f, t }) => {
  const n = Math.floor(interpolate(t, [25.6, 27.1], [1, 9], clamp));
  const wag = t > 27.15 ? Math.sin(f * 0.9) * 0.35 : 0;
  return (
    <PsxCanvas bg="#e6e2d6" grade={MUTED} tint={CREAM} camera={orbit({ position: [1.6, 2.6, 5.4], fov: 50, target: [0.4, 0.9, 0] }, ease(t, 25.6, 28.5, 0.5, -0.25), ease(t, 25.6, 27.2, 0, 0.3))}>
      <WhiteRoom />
      <Armchair p={[0, 0, -0.4]} />
      <Box s={[0.7, 0.55, 0.6]} p={[1.3, 0.28, 0.1]} c="#f4f1e8" />
      {Array.from({ length: n }, (_, i) =>
        i % 3 === 2 ? <Gold key={i} s={[0.4, 0.11, 0.2]} p={[1.3, 0.62 + i * 0.115, 0.1]} r={[0, (i % 3) * 0.08, 0]} /> : <Cash key={i} p={[1.3 + (i % 2) * 0.02, 0.62 + i * 0.115, 0.1]} r={[0, (i % 3) * 0.08, 0]} />,
      )}
      <Watch p={[1.0, 0.58, 0.3]} r={[0, 0.6, 0]} />
      <Gold k="gem" c="#cfefff" s={[0.14, 0.18, 0.14]} p={[1.55, 0.62, 0.3]} />
      {[0, 1, 2].map((i) => <Glint key={i} p={[1.3 + (i - 1) * 0.3, 0.7 + n * 0.115 * (i / 2), 0.35]} f={f} seed={i * 2} />)}
      <Guy o={B} pose={{ ...SIT, z: -0.25, y: 0.13, armR: t > 27.15 ? [-1.5, 0.1 + wag, -0.4] : [-0.6, 0.6 + Math.abs(Math.sin(f * 0.5)) * 0.3, -0.9], headYaw: t > 27.15 ? 0 : 0.5 }} />
      <Guy o={NONA} pose={{ x: -1.35, z: 0.3, yaw: 0.6, armL: [-0.4, 0.3, -1.2], armR: [0, 0.1, 0], headPitch: 0.1 }} />
    </PsxCanvas>
  );
};

const Hustle: React.FC<SceneProps> = ({ f, t }) => {
  const pawpaw = punch(t, 32.5, 0.2) + punch(t, 32.72, 0.2);
  const phase = t < 30.05 ? 0 : t < 30.8 ? 1 : 2;
  return (
    <PsxCanvas bg="#e6e2d6" grade={MUTED} tint={CREAM} camera={orbit({ position: [0, 2.4 + pawpaw * 0.2, 6.4 - pawpaw * 1.4], fov: 52, target: [0, 1.0, 0] }, ease(t, 28.5, 32.85, -0.4, 0.4), 0, ease(t, 28.5, 32.85, 0.4, -0.6))}>
      <WhiteRoom tub={false} />
      {phase === 0 ? (
        <>
          <Box s={[1.2, 0.35, 2.0]} p={[-2.0, 0.25, -0.6]} c="#f4f1e8" />
          <Box s={[1.1, 0.12, 1.4]} p={[-2.0, 0.48, -0.3]} c="#c7c9cc" />
          <Ball rad={0.22} p={[-2.0, 0.6, -1.25]} c="#7b7d84" />
          {[0, 1, 2].map((i) => {
            const k = ((f * 0.02 + i / 3) % 1);
            return <Box key={i} s={[0.14 + k * 0.1, 0.14 + k * 0.1, 0.02]} p={[-1.8 + k * 0.6, 1.0 + k * 1.3, -1.2]} r={[0, 0, 0.6]} c="#b9bcc4" />;
          })}
          {[0, 1, 2, 3].map((i) => (
            <Box key={i} s={[0.4, 0.4, 0.4]} p={[1.9, 0.2 + i * 0.41, -0.6]} c="#b08a5c" />
          ))}
          <Guy o={A} pose={{ ...walk(f * 0.6, 0.8), x: interpolate((f * 0.05) % 2, [0, 1, 2], [-0.4, 1.4, -0.4]), z: 0.6, yaw: (f * 0.05) % 2 < 1 ? Math.PI / 2 : -Math.PI / 2, armL: [-1.2, 0.2, -0.6], armR: [-1.2, 0.2, -0.6] }}>
            <Box s={[0.45, 0.4, 0.45]} p={[0, 1.15, 0.5]} c="#b08a5c" />
          </Guy>
        </>
      ) : phase === 1 ? (
        <>
          <Box s={[1.6, 0.08, 0.8]} p={[0, 0.8, 0.2]} c="#6e4428" />
          {[-0.7, 0.7].map((x) => <Box key={x} s={[0.08, 0.8, 0.7]} p={[x, 0.4, 0.2]} c="#5a371f" />)}
          <Box s={[0.6, 0.03, 0.4]} p={[0, 0.86, 0.3]} r={[0, 0, 0]} c="#2a2b2e" />
          <Box s={[0.6, 0.4, 0.03]} p={[0, 1.07, 0.1]} r={[-0.15, 0, 0]} c="#2a2b2e" />
          <Box s={[0.52, 0.32, 0.01]} p={[0, 1.07, 0.125]} r={[-0.15, 0, 0]} c="#7ec8d8" e={0.8} />
          <Guy o={A} pose={{ ...SIT, z: 0.95, yaw: Math.PI, y: 0.13, armL: [-1.1 + Math.sin(f * 2) * 0.08, 0.1, -0.4], armR: [-1.1 - Math.sin(f * 2) * 0.08, 0.1, -0.4] }} />
          <Box s={[0.6, 0.45, 0.6]} p={[0, 0.25, 1.0]} c="#2a2b2e" />
        </>
      ) : (
        <>
          <Guy o={MOM} pose={{ x: -1.5, z: 0.2, yaw: 0.9, armR: [-1.4, 0.1, -0.1] }}>
            <Box s={[0.3, 0.02, 0.16]} p={[0.4, 1.4, 0.75]} c="#5f9a5a" />
          </Guy>
          <Guy o={{ ...MOM, top: "#5d6b7a" }} pose={{ x: -2.2, z: -0.4, yaw: 0.7, armL: [-1.4, -0.1, -0.1] }}>
            <Box s={[0.3, 0.02, 0.16]} p={[-0.4, 1.4, 0.75]} c="#5f9a5a" />
          </Guy>
          <Guy o={A} pose={{ x: 0.9, z: 0.3, yaw: -0.9, armR: [-1.5, 0.05 + Math.sin(f * 0.7) * 0.25, -0.1], headYaw: t > 31.6 ? 0.7 : 0 }} />
        </>
      )}
    </PsxCanvas>
  );
};

const Europe: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(77, 30);
  if (t < 34.0) {
    return (
      <PsxCanvas bg="#e6e2d6" grade={MUTED} tint={CREAM} camera={orbit({ position: [0, 2.0, 6.0], fov: 52, target: [0, 1.1, 0] }, ease(t, 32.85, 34, -0.5, 0.45), ease(t, 32.85, 34, 0, 0.25), ease(t, 32.85, 34, 1.2, -0.4))}>
        <WhiteRoom />
        <Guy o={B} pose={{ armL: [0, 0.9, -0.3], armR: [0, 0.9, -0.3], headPitch: -0.2 - Math.sin(f / 6) * 0.05 }} />
        {[0, 1, 2, 3].map((i) => <Glint key={`g${i}`} p={[-1.5 + i, 0.6 + (i % 2) * 0.5, 0.8]} f={f} seed={i} />)}
        {Array.from({ length: 10 }, (_, i) => {
          const fall = Math.min(1, Math.max(0, (t - 32.9 - r[i] * 0.7) / 0.5));
          const x = (r[i + 10] - 0.5) * 3.6;
          const c = ["#e46b2b", "#d98aa0", "#f2f2ee", "#19191c", "#5f9a5a"][i % 5];
          return (
            <group key={i} position={[x, 4 - fall * (4 - 0.3), 0.3 + (r[i + 20] - 0.5) * 1.5]} rotation={[0, r[i] * 3, (1 - fall) * 2]}>
              {i % 3 === 2 ? <Gold s={[0.4, 0.3, 0.4]} c={i % 2 ? GOLD : SILVER} /> : i % 5 === 3 ? <Watch p={[0, 0, 0]} r={[1.2, 0, 0]} /> : <Bag c={c} />}
            </group>
          );
        })}
      </PsxCanvas>
    );
  }
  if (t < 34.8) {
    const px = interpolate(t, [34.0, 34.8], [-4, 4], clamp);
    return (
      <PsxCanvas bg="linear-gradient(#6aa0d8, #cfe4f2)" grade={MUTED} fog={[14, 40]} camera={{ position: [0, 0, 7], fov: 50, target: [0, 0, 0] }}>
        {Array.from({ length: 6 }, (_, i) => (
          <Ball key={i} rad={0.7 + r[i] * 0.5} p={[(r[i + 6] - 0.5) * 9 - (t - 34) * 2, -1.8 + r[i + 12] * 0.6, -2 - r[i + 18] * 3]} s={[1.6, 0.7, 1]} c="#f4f6f8" />
        ))}
        <group position={[px, 0.3 + Math.sin(f / 5) * 0.08, 0]} rotation={[0, 0, 0.08]}>
          <Cyl top={0.25} bot={0.25} h={2.6} r={[0, 0, Math.PI / 2]} c="#f2f2ee" seg={8} />
          <Ball rad={0.25} p={[1.3, 0, 0]} s={[1.2, 1, 1]} c="#f2f2ee" />
          <Box s={[0.7, 0.06, 2.8]} p={[0.1, -0.05, 0]} c="#dcdde2" />
          <Box s={[0.4, 0.6, 0.05]} p={[-1.15, 0.35, 0]} c="#2d4fa3" />
          <Box s={[0.6, 0.12, 0.02]} p={[0.2, 0.08, 0.25]} c="#3a4550" />
        </group>
      </PsxCanvas>
    );
  }
  const bump = punch(t, 35.6, 0.5);
  return (
    <PsxCanvas bg="linear-gradient(#7fb0e0, #e6eef2)" grade={MUTED} fog={[12, 34]} camera={orbit({ position: [0.5, 1.6, 7.0], fov: 52, target: [0, 1.9, 0] }, ease(t, 34.8, 36.15, 0.35, -0.3), ease(t, 34.8, 36.15, 0, 0.15), ease(t, 34.8, 36.15, -0.6, 0.3))}>
      <Floor c="#5c8a3e" />
      {Array.from({ length: 5 }, (_, row) =>
        Array.from({ length: 12 }, (_, i) => (
          <Ball key={`${row}-${i}`} rad={0.1} p={[-5.5 + i * 1.0, 0.25, 2.2 - row * 0.5]} c={["#e23b3b", "#f2c230", "#e86fa0", "#f2f2ee", "#e23b3b"][row]} />
        )),
      )}
      <group position={[-2.6, 0, -3]}>
        <Cyl top={0.6} bot={1.0} h={3.4} p={[0, 1.7, 0]} c="#6e4428" seg={8} />
        <Cyl top={0.1} bot={0.75} h={0.9} p={[0, 3.85, 0]} c="#3a2a1e" seg={8} />
        <group position={[0, 3.3, 0.85]} rotation={[0, 0, f * 0.06]}>
          {[0, 1, 2, 3].map((k) => (
            <Box key={k} s={[0.3, 2.4, 0.05]} p={[Math.sin((k * Math.PI) / 2) * 1.2, Math.cos((k * Math.PI) / 2) * 1.2, 0]} r={[0, 0, (-k * Math.PI) / 2]} c="#efe6d2" />
          ))}
        </group>
      </group>
      <Guy o={A} pose={{ x: -0.5, z: 0.4, yaw: 0.5, armR: [-1.3 - bump * 0.2, -0.3, -0.2] }} />
      <Guy o={B} pose={{ x: 0.5, z: 0.4, yaw: -0.5, armL: [-1.3 - bump * 0.2, -0.3, -0.2] }} />
      <Flag f={f} p={[0, 3.0, -0.75]} w={2.9} pole={false} wind={0.7} />
      <Guy o={{ ...BRUDDA, chain: GOLD }} pose={{ x: 1.4, z: -0.5, yaw: -0.3, armL: [-2.9, 0, 0], armR: [-2.9, 0, 0] }} />
      <Guy o={{ ...BRUDDA, top: "#2d4fa3", chain: GOLD }} pose={{ x: -1.4, z: -0.5, yaw: 0.3, armL: [-2.9, 0, 0], armR: [-2.9, 0, 0] }} />
    </PsxCanvas>
  );
};

const Party: React.FC<SceneProps> = ({ f, t }) => {
  const khalas = t >= 38.2;
  const best = ease(t, 37.25, 37.6);
  return (
    <PsxCanvas bg="#07070a" light={khalas ? 0.15 : 0.7} grade={MUTED} fog={[6, 18]} camera={orbit({ position: [0, 1.6, 5.6 - best * 1.2], fov: 52, target: [0, 1.5, 0] }, khalas ? 0 : Math.sin(f / 14) * 0.6, 0, khalas ? 0 : Math.cos(f / 14) * 0.5)}>
      <Garage lit={khalas ? 0 : 6} party={1} t={t} />
      {!khalas ? <Flag f={f} p={[0, 2.7, -3.15]} w={2.0} pole={false} wind={0.3} /> : null}
      {!khalas ? (
        <>
          <group position={[0, 3.4, 0]} rotation={[0, f * 0.05, 0]}>
            <Ball rad={0.35} detail={1} c="#d8dde6" e={0.4} />
          </group>
          {[-2, -1.1, 1.2, 2.1].map((x, i) => (
            <Guy key={i} o={{ ...(i % 2 ? BRUDDA : NPC), chain: i % 2 ? GOLD : SILVER }} pose={{ x, z: -1 + (i % 2) * 0.5, y: Math.abs(Math.sin(f * 0.25 + i)) * 0.15, armL: [0, 1.2 + Math.sin(f * 0.3 + i) * 0.5, -0.5], armR: [0, 1.2 + Math.cos(f * 0.3 + i) * 0.5, -0.5], headYaw: Math.sin(f * 0.2 + i) * 0.4 }} />
          ))}
        </>
      ) : (
        <pointLight position={[0, 3.6, 1]} intensity={16} distance={6} color="#fff3d6" />
      )}
      <Guy o={A} pose={{ y: khalas ? 0 : Math.abs(Math.sin(f * 0.25)) * 0.1 * (1 - best), armL: [0, 0.3 + best * 1.1, 0], armR: [0, 0.3 + best * 1.1, 0], headPitch: -best * 0.3 }} />
    </PsxCanvas>
  );
};

const SportsCar: React.FC<{ p: V3; r?: V3 }> = ({ p, r = [0, 0, 0] }) => (
  <group position={p} rotation={r}>
    <Gold s={[3.2, 0.45, 1.5]} p={[0, 0.5, 0]} />
    <Gold s={[1.4, 0.36, 1.25]} p={[-0.25, 0.9, 0]} c="#1c2228" />
    <Gold s={[0.6, 0.2, 1.4]} p={[-1.35, 0.82, 0]} />
    {[-1.05, 1.05].map((x) =>
      [-0.78, 0.78].map((z) => (
        <group key={`${x}${z}`}>
          <Cyl top={0.32} bot={0.32} h={0.22} p={[x, 0.32, z]} r={[Math.PI / 2, 0, 0]} c="#0b0b0c" seg={10} />
          <Gold k="cyl" s={[0.4, 0.04, 0.4]} p={[x, 0.32, z + Math.sign(z) * 0.12]} r={[Math.PI / 2, 0, 0]} c={SILVER} />
        </group>
      )),
    )}
    <Ball rad={0.1} p={[1.6, 0.55, 0.5]} s={[0.4, 1, 1.4]} c="#fff6d8" e={0.9} />
    <Ball rad={0.1} p={[1.6, 0.55, -0.5]} s={[0.4, 1, 1.4]} c="#fff6d8" e={0.9} />
  </group>
);

const Showroom: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(91, 60);
  const wow = punch(t, 38.6, 0.6);
  return (
    <PsxCanvas bg="#e6e2d6" grade={MUTED} tint={CREAM} fog={[9, 26]} camera={orbit({ position: [0, 1.5, 6.2], fov: 52, target: [0, 1.0, 0] }, ease(t, 38.5, 40.4, -1.1, 0.5), ease(t, 38.5, 40.4, 0, 0.25) + wow * 0.15, ease(t, 38.5, 40.4, 0.8, -0.3))}>
      <WhiteRoom tub={false} />
      <SportsCar p={[0, 0, -0.6]} r={[0, 0.35, 0]} />
      <Guy o={A} pose={{ x: 0.9, z: 0.9, yaw: -0.3, armL: [0, 0.9 + wow, -0.3], armR: [0, 0.9 + wow, -0.3], headPitch: -0.2 }} />
      {Array.from({ length: 22 }, (_, i) => {
        const k = ((t - 38.5) * (0.5 + r[i] * 0.4) + r[i + 22]) % 1;
        return <Box key={i} s={[0.3, 0.02, 0.15]} p={[(r[i + 44] - 0.5) * 5, 4.2 - k * 4.2, -1.5 + r[i] * 3]} r={[f * 0.2 + i, i, f * 0.15]} c="#6fae68" />;
      })}
      {[[-1.2, 0.9, 0.2], [0.6, 1.1, 0.1], [1.4, 0.7, 0.5], [-0.3, 0.75, 0.3]].map((g, i) => <Glint key={i} p={g as V3} f={f} seed={i} size={0.4} />)}
    </PsxCanvas>
  );
};

const Arena: React.FC<SceneProps> = ({ f, t }) => {
  const r = useRand(47, 90);
  const wow = punch(t, 41.9, 0.8);
  return (
    <PsxCanvas bg="#0a0a12" light={0.85} grade={MUTED} fog={[8, 24]} camera={orbit({ position: [0, 1.3, 5.6], fov: 56, target: [0, 2.1, -1] }, ease(t, 41.9, 43.7, -0.45, 0.4), ease(t, 41.9, 43.7, 0, 0.2) + wow * 0.1, ease(t, 41.9, 43.7, -0.3, 1.3))}>
      <Floor c="#2a2a30" />
      {Array.from({ length: 4 }, (_, row) =>
        Array.from({ length: 11 }, (_, i) => {
          const x = -5 + i + (row % 2) * 0.5;
          const z = -2.2 - row * 0.9;
          const y = row * 0.35 + Math.abs(Math.sin(f * 0.3 + r[row * 11 + i] * 6)) * 0.15;
          return (
            <group key={`${row}-${i}`} position={[x, y, z]}>
              <Box s={[0.55, 1.1, 0.35]} p={[0, 0.9, 0]} c={["#7b7d84", "#e46b2b", "#2d4fa3", "#19191c"][(i + row) % 4]} />
              <Ball rad={0.22} p={[0, 1.65, 0]} c="#a06d50" />
              {(i + row) % 3 === 0 ? <Box s={[0.1, 0.6, 0.1]} p={[0.3, 1.9, 0]} r={[0, 0, -0.3]} c="#a06d50" /> : null}
            </group>
          );
        }),
      )}
      <Flag f={f} p={[0, 3.1, -1.4]} w={3.4} pole={false} wind={0.8} />
      <Guy o={{ ...NPC, chain: GOLD }} pose={{ x: -1.6, z: -1.1, armL: [-2.9, 0, 0], armR: [-2.9, 0, 0] }} />
      <Guy o={{ ...BRUDDA, chain: GOLD }} pose={{ x: 1.6, z: -1.1, armL: [-2.9, 0, 0], armR: [-2.9, 0, 0] }} />
      <Guy o={A} pose={{ x: 0, z: 0.6, y: Math.abs(Math.sin(f * 0.3)) * 0.1, armL: [0, 1.1 + wow, -0.2], armR: [0, 1.1 + wow, -0.2], headPitch: -0.15 }} />
      {Array.from({ length: 16 }, (_, i) => {
        const k = ((t - 41.9) * (0.6 + r[i] * 0.4) + r[i + 20]) % 1;
        return <Gold key={i} s={[0.08, 0.08, 0.01]} p={[(r[i + 40] - 0.5) * 4, 4.5 - k * 4.5, -0.5 + r[i + 60] * 2]} r={[f * 0.3 + i, i, 0]} />;
      })}
      <pointLight position={[-2, 4, 1]} intensity={10} distance={9} color="#ff5a5a" />
      <pointLight position={[2, 4, 1]} intensity={10} distance={9} color="#fff3d6" />
    </PsxCanvas>
  );
};

const BestLife: React.FC<SceneProps> = ({ f, t }) => {
  const point = true;
  return (
    <PsxCanvas bg="#0b0d10" light={1.05} grade={MUTED} tint={TEAL} fog={[7, 22]} camera={orbit({ position: [1.0, 1.2, 5.2], fov: 50, target: [-0.3, 1.5, -0.6] }, ease(t, 40.4, 41.9, 0.4, -0.2), ease(t, 40.4, 41.3, 0, 0.35))}>
      <Garage lit={6} t={t} />
      <Suv door={1} rims={GOLD} />
      <Guy o={B} pose={{ ...SIT, x: -0.4, z: -0.45, lean: point ? 0.25 : 0, armR: point ? [-1.55, 0.05, 0] : [-0.9, 0.3, -1.1 + Math.sin(f / 4) * 0.2], headYaw: point ? 0 : Math.sin(f / 15) * 0.3 }} />
      <Guy o={A} pose={{ ...CROSS, x: 1.4, z: 0.4, yaw: -0.4, headYaw: Math.sin(f / 18) * 0.15 }} />
    </PsxCanvas>
  );
};

const Stress: React.FC<SceneProps> = ({ f, t }) => {
  const calm = ease(t, 45.6, 46.1);
  return (
    <PsxCanvas bg="#e6e2d6" grade={MUTED} tint={CREAM} camera={orbit({ position: [1.4, 2.0, 4.8], fov: 50, target: [0, 1.0, 0] }, ease(t, 43.7, 46.9, -0.4, 0.3), ease(t, 43.7, 45.6, 0.25, 0), ease(t, 45.6, 46.2, 0, 0.6))}>
      <WhiteRoom />
      <Armchair p={[-0.3, 0, -0.4]} yaw={0.3} />
      <Guy o={NPC} pose={{ ...SIT, x: -0.3, z: -0.25, yaw: 0.3, armL: [-2.6 + calm * 2.0, 0.4 - calm * 0.3, -1.6 * (1 - calm)], armR: [-2.6 + calm * 2.0, 0.4 - calm * 0.3, -1.6 * (1 - calm)], headYaw: (1 - calm) * Math.sin(f * 0.9) * 0.2 }} />
      {Array.from({ length: 4 }, (_, i) => {
        const k = (f * 0.03 + i / 4) % 1;
        return <Ball key={i} rad={0.12 + k * 0.2} p={[-0.3 + Math.sin(i * 2) * 0.2, 2.2 + k * 1.3, -0.25]} c="#f4f4f2" detail={1} s={[1 - calm, 1 - calm, 1 - calm]} />;
      })}
      <Guy o={A} pose={{ x: 1.0, z: 0.5, yaw: -0.8, armR: t >= 45.6 ? [-1.4, 0.2, -1.2] : [0, 0.1, 0], headYaw: 0.4 }} />
    </PsxCanvas>
  );
};

const Card: React.FC<{ p: [number, number, number]; flip: number; c: string }> = ({ p, flip, c }) => (
  <group position={p} rotation={[0, flip * Math.PI, 0]}>
    <Box s={[0.45, 0.32, 0.03]} c="#f4f1e8" />
    <Box s={[0.3, 0.06, 0.02]} p={[0, 0.04, 0.02]} c={c} />
    <Box s={[0.3, 0.06, 0.02]} p={[0, -0.06, -0.02]} c="#3df2ff" e={0.6} />
  </group>
);

const Class: React.FC<SceneProps> = ({ f, t }) => {
  const flip = ease(t, 48.3, 48.8);
  const climb = interpolate(t, [49.5, 50.8], [0, 9], clamp);
  const slide = ease(t, 50.0, 50.7);
  const judgesGone = t > 49.4;
  return (
    <PsxCanvas bg="#9fb1b4" grade={MUTED} tint={CREAM} camera={orbit({ position: [-1.6 + (judgesGone ? 0.6 : 0), judgesGone ? 0.7 : 1.6, 6.6], fov: 55, target: judgesGone ? [1.2, 2.0, -1.2] : [-1.0, 1.0, 0.5] }, judgesGone ? ease(t, 49.4, 51, -0.3, 0.2) : ease(t, 46.9, 49.4, 0.3, -0.2), judgesGone ? 0 : ease(t, 48.2, 48.8, 0, 0.25))}>
      <Stairwell />
      {!judgesGone ? (
        <>
          <Box s={[2.6, 0.08, 0.7]} p={[-1.3, 0.8, 0.9]} c="#6e4428" />
          <Box s={[2.6, 0.75, 0.06]} p={[-1.3, 0.4, 1.22]} c="#5a371f" />
          {[-2.2, -1.3, -0.4].map((x, i) => (
            <Guy key={i} o={NPC} pose={{ ...SIT, x, z: 0.25, y: 0.13, armR: [-1.3 - Math.sin(f * 0.4 + i) * 0.15, -0.1, -1.0] }}>
              <Card p={[-0.4, 1.95, 0.6]} flip={flip} c="#7b7d84" />
            </Guy>
          ))}
        </>
      ) : null}
      <Guy o={A} pose={{ ...walk(f * 0.4, 0.6), x: 1.6, y: Math.min(climb, 9) * 0.27, z: 1.2 - Math.min(climb, 9) * 0.4 - (climb >= 9 ? 0.4 : 0), yaw: Math.PI }} />
      {judgesGone ? <Guy o={NPC} pose={{ ...walk(f * 0.5, 0.5), x: 2.1, y: Math.max(0, 3 * 0.27 - slide * 0.8), z: 1.2 - 3 * 0.4 + slide * 1.6, yaw: Math.PI, lean: -slide * 0.4 }} /> : null}
    </PsxCanvas>
  );
};

const Outro: React.FC<SceneProps> = ({ f, t }) => {
  const flash = interpolate(t, [52.3, 52.9], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <PsxCanvas bg="#9fb1b4" grade={MUTED} tint={CREAM} camera={orbit({ position: [-0.6, 1.0 + (t - 51) * 0.3, 6.5 + (t - 51) * 1.2], fov: 55, target: [1.3, TOP_Y + 1.4, TOP_Z] }, ease(t, 51, 52.9, 0.35, -0.2))}>
        <Stairwell />
        <Flag f={f} p={[1.5, TOP_Y + 2.2, TOP_Z - 0.5]} w={1.8} />
        <Guy o={A} pose={{ ...CROSS, x: 1.8, y: TOP_Y, z: TOP_Z + 0.2, yaw: 0.2 }} />
        <Guy o={B} pose={{ x: 0.8, y: TOP_Y, z: TOP_Z + 0.1, yaw: -0.2, armR: [-1.5, 0.1, -0.2] }} />
      </PsxCanvas>
      <AbsoluteFill style={{ background: "#fff8ea", opacity: flash }} />
    </AbsoluteFill>
  );
};

const SCENES = [
  { scene: FlagOpen, from: 0, to: 3.0 },
  { scene: BlingTable, from: 3.0, to: 6.5 },
  { scene: Intro, from: 6.5, to: 12.5 },
  { scene: TopBoys, from: 12.5, to: 15.4 },
  { scene: Kotor, from: 15.4, to: 18.0 },
  { scene: Rats, from: 18.0, to: 21.3 },
  { scene: Womb, from: 21.3, to: 25.6 },
  { scene: Stacking, from: 25.6, to: 28.5 },
  { scene: Hustle, from: 28.5, to: 32.85 },
  { scene: Europe, from: 32.85, to: 36.15 },
  { scene: Party, from: 36.15, to: 38.5 },
  { scene: Showroom, from: 38.5, to: 40.4 },
  { scene: BestLife, from: 40.4, to: 41.9 },
  { scene: Arena, from: 41.9, to: 43.7 },
  { scene: Stress, from: 43.7, to: 46.9 },
  { scene: Class, from: 46.9, to: 51.0 },
  { scene: Outro, from: 51.0, to: SWAG_FRAMES / FPS },
];

const STARTS = [12.6, 14.3, 15.5, 16.7, 18.1, 19.2, 21.4, 22.8, 24.0, 25.07, 25.7, 27.2, 28.6, 29.6, 30.1, 30.8, 32.5, 32.9, 34.0, 34.8, 36.2, 37.25, 38.2, 38.6, 40.4, 41.9, 43.8, 45.6, 47.0, 48.3, 49.6];
const LYRIC_END = 51.0;

const m = (top: number, o: Partial<Move> = {}): Move => ({ top, dx: 0, dy: 0, s0: 1, rot: 0, color: "#ffffff", drift: 0, ...o });
const MOVES: Move[] = [
  m(250, { dy: 90 }),
  m(170, { dy: 130 }),
  m(1500, { dy: -100 }),
  m(1500, { dx: -180, drift: 1 }),
  m(260, { s0: 1.6, rot: 0.2 }),
  m(1560, { hop: true }),
  m(220, { dy: 140 }),
  m(1450, { s0: 0.2 }),
  m(260, { s0: 2.2, rot: -0.2 }),
  m(820, { s0: 3, shake: true }),
  m(1500, { dy: 120 }),
  m(260, { dx: 180, shake: true }),
  m(240, { dx: -180 }),
  m(240, { dx: 180, drift: 1 }),
  m(1500, { dy: -100 }),
  m(1500, { dx: 180 }),
  m(820, { s0: 3, shake: true }),
  m(260, { dy: -140 }),
  m(220, { dx: -300, drift: 3 }),
  m(1500, { s0: 0.3 }),
  m(260, { s0: 1.8, shake: true }),
  m(220, { s0: 0.2, drift: -0.5 }),
  m(820, { s0: 2.5 }),
  m(300, { s0: 1.5, rot: 0.3 }),
  m(1480, { s0: 0.05 }),
  m(300, { dy: 90 }),
  m(240, { shake: true }),
  m(1500, { s0: 0.3 }),
  m(240, { dy: -140 }),
  m(240, { dx: 180 }),
  m(160, { dy: 200, drift: -1 }),
];

const KICKS = ENV.onsets.filter((o, i, a) => i === 0 || o - a[i - 1] > 9);

const Shot: React.FC<{ scene: React.FC<SceneProps>; d: number; from: number }> = ({ scene: Scene, d, from }) => {
  const f = useCurrentFrame();
  const g = from + f;
  const bump = loud(g) * 0.035;
  const cut = Math.max(0, 1 - f / 7) ** 2;
  const kick = KICKS.reduce((s, o, i) => s + (g >= o && g < o + 8 ? (1 - (g - o) / 8) * (i % 2 ? 1 : -1) : 0), 0);
  const ft = Math.floor(f / 2) * 2;
  return (
    <AbsoluteFill style={{ transform: `scale(${1.07 + bump + cut * 0.28}) rotate(${kick * 1.6 + cut * (from % 2 ? 4 : -4)}deg)` }}>
      <Scene f={ft} d={d} t={(from + ft) / FPS} />
    </AbsoluteFill>
  );
};

export const MySwag: React.FC = () => {
  const lyrics = useLyrics("swag-lyrics.txt");
  const show = lyrics.length === STARTS.length;
  if (!useFlag()) return <AbsoluteFill style={{ background: "#000" }} />;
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
      <Audio src={staticFile("my-swag.m4a")} />
    </AbsoluteFill>
  );
};
