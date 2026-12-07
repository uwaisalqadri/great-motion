import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { useCurrentFrame } from "remotion";
import { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const LOW_W = 360;
export const LOW_H = 640;

export type Tex = "noise" | "plaid" | "denim" | "skin" | "ground" | "checker" | "ink";

const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const shade = (c: THREE.Color, k: number) => `rgb(${Math.min(255, c.r * 255 * k) | 0},${Math.min(255, c.g * 255 * k) | 0},${Math.min(255, c.b * 255 * k) | 0})`;

const texCache = new Map<string, THREE.Texture>();
const texture = (color: string, kind: Tex, repeat: number) => {
  const key = `${color}:${kind}:${repeat}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const N = kind === "plaid" ? 32 : 16;
  const cv = document.createElement("canvas");
  cv.width = cv.height = N;
  const ctx = cv.getContext("2d")!;
  const base = new THREE.Color(color);
  const r = rng(color.length * 977 + N + kind.length * 31);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let k = 1 + (r() - 0.5) * (kind === "ground" ? 0.2 : kind === "skin" ? 0.1 : 0.18);
      if (kind === "plaid") {
        const bx = x % 16 < 5, by = y % 16 < 5;
        k *= bx && by ? 0.45 : bx || by ? 0.7 : 1;
        if (x % 16 === 9 || y % 16 === 9) k *= 1.45;
      }
      if (kind === "denim") k *= (x + y) % 3 === 0 ? 0.82 : 1.04;
      if (kind === "checker") k *= ((x >> 3) + (y >> 3)) % 2 ? 0.16 : 1.02;
      if (kind === "skin" && y > N * 0.7) k *= 0.92;
      if (kind === "ink" && ((x * 7 + y * 3) % 11 < 3 || (x - y + 16) % 9 === 0) && r() > 0.25) k *= 0.38;
      ctx.fillStyle = shade(base, k);
      ctx.fillRect(x, y, 1, 1);
    }
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  texCache.set(key, t);
  return t;
};

const cache = new Map<string, THREE.MeshPhongMaterial>();

export const psx = (color: string, emissive = 0, kind: Tex = "noise", repeat = 1) => {
  const key = `${color}:${emissive}:${kind}:${repeat}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const m = new THREE.MeshPhongMaterial({ map: texture(color, kind, repeat), emissive: color, emissiveIntensity: emissive, shininess: 6, specular: "#141414", flatShading: true });
  cache.set(key, m);
  return m;
};

const grain = (() => {
  if (typeof document === "undefined") return "";
  const N = 64;
  const cv = document.createElement("canvas");
  cv.width = cv.height = N;
  const ctx = cv.getContext("2d")!;
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const r = rng(4242);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const v = 128 + (bayer[(y % 4) * 4 + (x % 4)] - 7.5) * 6 + (r() - 0.5) * 50;
      ctx.fillStyle = `rgb(${v | 0},${v | 0},${v | 0})`;
      ctx.fillRect(x, y, 1, 1);
    }
  return cv.toDataURL();
})();

const boxes = new Map<string, THREE.BufferGeometry>();
const roundBox = (s: [number, number, number]) => {
  const key = s.join(",");
  let g = boxes.get(key);
  if (!g) {
    g = new RoundedBoxGeometry(s[0], s[1], s[2], 1, Math.min(...s) * 0.2);
    boxes.set(key, g);
  }
  return g;
};

const fogColor = (bg: string) => {
  const hex = bg.match(/#[0-9a-f]{6}/gi);
  return hex ? hex[hex.length - 1] : "#000000";
};

export const PsxCanvas: React.FC<{ bg: string; children: React.ReactNode; camera: { position: [number, number, number]; fov: number; target?: [number, number, number] }; light?: number; grade?: string; tint?: string; fog?: [number, number] }> = ({ bg, children, camera, light = 1, grade = "sepia(0.18) saturate(0.95) contrast(1.12) brightness(1.03)", tint, fog = [9, 30] }) => (
  <div style={{ position: "absolute", inset: 0, background: bg }}>
    <style>{`.psx canvas { image-rendering: pixelated; filter: ${grade}; }`}</style>
    <div className="psx" style={{ width: LOW_W, height: LOW_H, transform: `scale(${1080 / LOW_W})`, transformOrigin: "0 0" }}>
      <ThreeCanvas width={LOW_W} height={LOW_H} flat shadows="basic" dpr={1} gl={{ antialias: false }} camera={{ position: camera.position, fov: camera.fov }}>
        <CamAim target={camera.target ?? [0, 1, 0]} position={camera.position} />
        <fog attach="fog" args={[fogColor(bg), fog[0], fog[1]]} />
        <hemisphereLight args={["#ffffff", "#5a5560", 1.25 * light]} />
        <directionalLight position={[-3, 6, 4]} intensity={2.1 * light} castShadow shadow-mapSize={[512, 512]} shadow-bias={-0.002} shadow-normalBias={0.03}>
          <orthographicCamera attach="shadow-camera" args={[-14, 14, 14, -14, 0.5, 40]} />
        </directionalLight>
        <directionalLight position={[3, 2.5, -4]} intensity={0.9 * light} color="#ffe2c4" />
        {children}
      </ThreeCanvas>
    </div>
    <div style={{ position: "absolute", inset: 0, backgroundImage: `url(${grain})`, backgroundSize: "128px 128px", imageRendering: "pixelated", mixBlendMode: "overlay", opacity: 0.5 }} />
    <div style={{ position: "absolute", inset: 0, backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.09) 0px, rgba(0,0,0,0.09) 3px, transparent 3px, transparent 6px)", mixBlendMode: "multiply" }} />
    {tint ? <div style={{ position: "absolute", inset: 0, background: tint, mixBlendMode: "soft-light" }} /> : null}
    <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at center, transparent 60%, rgba(0,0,0,0.28) 100%)" }} />
  </div>
);

const CamAim: React.FC<{ target: [number, number, number]; position: [number, number, number] }> = ({ target, position }) => {
  const { camera } = useThree();
  camera.position.set(...position);
  camera.lookAt(...target);
  return null;
};

export const Box: React.FC<{ s: [number, number, number]; p?: [number, number, number]; r?: [number, number, number]; c: string; e?: number; t?: Tex }> = ({ s, p = [0, 0, 0], r = [0, 0, 0], c, e, t }) => (
  <mesh position={p} rotation={r} material={psx(c, e, t)} geometry={roundBox(s)} castShadow receiveShadow />
);

export const Ball: React.FC<{ rad: number; p?: [number, number, number]; s?: [number, number, number]; c: string; detail?: number; e?: number; t?: Tex }> = ({ rad, p = [0, 0, 0], s = [1, 1, 1], c, detail = 1, e, t }) => (
  <mesh position={p} scale={s} material={psx(c, e, t)} castShadow>
    <icosahedronGeometry args={[rad, detail]} />
  </mesh>
);

const Ring: React.FC<{ rad: number; tube: number; p: [number, number, number]; r?: [number, number, number]; c: string; e?: number }> = ({ rad, tube, p, r = [0, 0, 0], c, e }) => (
  <mesh position={p} rotation={r} material={psx(c, e)}>
    <torusGeometry args={[rad, tube, 6, 20]} />
  </mesh>
);

const SKIN = "#b47e5e";
const HAIR = "#1a1514";
const JACKET = "#b8352c";
const PANTS = "#4a5a72";
const CAP = "#151518";
const GOLD = "#e8bf45";
const FRAME = "#d8d0c0";

export type Pose = {
  x?: number;
  y?: number;
  z?: number;
  yaw?: number;
  lean?: number;
  headYaw?: number;
  headPitch?: number;
  armL?: [number, number, number];
  armR?: [number, number, number];
  legL?: [number, number];
  legR?: [number, number];
};

const curls = (() => {
  let seed = 11;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: 26 }, () => {
    const a = -Math.PI * 0.12 + r() * Math.PI * 1.24;
    const y = -0.04 + r() * 0.14;
    return { p: [Math.cos(a) * 0.335, y, -Math.sin(a) * 0.335] as [number, number, number], s: 0.055 + r() * 0.03 };
  });
})();

const PINS: { x: number; c: string; dot: string }[] = [
  { x: -0.13, c: "#e8392f", dot: "#f6e7d0" },
  { x: 0.0, c: "#f3efe4", dot: "#e8392f" },
  { x: 0.13, c: "#3fae4a", dot: "#f3efe4" },
];

export type Outfit = {
  hair: "curls" | "slick" | "mop" | "long" | "fringe";
  cap?: string;
  pins?: boolean;
  glasses: "round" | "shades" | "rect" | "none";
  goatee?: boolean;
  shaved?: boolean;
  earring?: string;
  top: string;
  topTex?: Tex;
  inner?: string;
  placket?: boolean;
  cuff?: string;
  pants: string;
  pantsTex?: Tex;
  shoe: string;
  sole: string;
  chain?: boolean | string;
  bling?: string;
  skin?: string;
  baggy?: boolean;
  snapback?: boolean;
  chinBeard?: boolean;
  short?: boolean;
};

export const RAMA: Outfit = { hair: "curls", cap: CAP, pins: true, glasses: "round", earring: GOLD, top: JACKET, topTex: "plaid", inner: "#f1eee6", cuff: "#f1eee6", pants: PANTS, pantsTex: "denim", shoe: "#f2f2ee", sole: "#c9a66b", chain: true };

const FRINGE: { p: [number, number, number]; r: [number, number, number]; s: [number, number, number] }[] = [
  ...[-0.22, -0.13, -0.04, 0.05, 0.14, 0.22].map((x, i) => ({ p: [x, 0.18 - Math.abs(x) * 0.2, 0.29 - Math.abs(x) * 0.28] as [number, number, number], r: [-0.4, x * 1.3, x * 0.5 + (i % 2 ? 0.18 : -0.12)] as [number, number, number], s: [0.11, 0.2, 0.06] as [number, number, number] })),
  ...[[-0.13, 0.35, 0.1], [0.05, 0.38, 0.02], [0.17, 0.32, 0.12], [-0.03, 0.36, -0.13], [0.2, 0.3, -0.08]].map(([x, y, z], i) => ({ p: [x, y, z] as [number, number, number], r: [0.5 - i * 0.25, i, 0.4 - i * 0.2] as [number, number, number], s: [0.1, 0.12, 0.1] as [number, number, number] })),
  { p: [-0.32, 0.05, 0.08], r: [0, 0, 0.1], s: [0.05, 0.2, 0.18] },
  { p: [0.32, 0.05, 0.08], r: [0, 0, -0.1], s: [0.05, 0.2, 0.18] },
];

export const Head: React.FC<{ o?: Outfit }> = ({ o = RAMA }) => (
  <group>
    <Ball rad={0.34} s={[0.98, 1.12, 1]} c={o.skin ?? SKIN} detail={2} t="skin" />
    {o.hair === "curls" || o.hair === "mop" ? curls.map((c, i) => <Ball key={i} rad={c.s} p={c.p} c={HAIR} detail={1} />) : null}
    {o.hair === "curls"
      ? null
      : (
        <mesh position={[0, 0.03, -0.02]} rotation={[-0.35, 0, 0]} scale={[1.04, 1.1, 1.06]} material={psx(HAIR)}>
          <sphereGeometry args={[0.34, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.46]} />
        </mesh>
      )}
    {o.hair === "fringe" ? FRINGE.map((h, i) => <Box key={`fr${i}`} s={h.s} p={h.p} r={h.r} c={HAIR} />) : null}
    {o.hair === "long" ? (
      <>
        <Box s={[0.1, 0.85, 0.5]} p={[-0.37, -0.22, -0.02]} r={[0, 0, 0.05]} c={HAIR} />
        <Box s={[0.1, 0.85, 0.5]} p={[0.37, -0.22, -0.02]} r={[0, 0, -0.05]} c={HAIR} />
        <Box s={[0.72, 0.95, 0.12]} p={[0, -0.2, -0.27]} c={HAIR} />
      </>
    ) : null}
    {o.cap ? (
      <group position={[0, 0.07, -0.01]} rotation={[-0.1, 0, 0]}>
        <mesh scale={[1, 0.92, 1.03]} material={psx(o.cap)}>
          <sphereGeometry args={[0.365, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        {o.snapback ? (
          <>
            <Box s={[0.5, 0.025, 0.36]} p={[0, 0.03, 0.5]} c={o.cap} />
            <Box s={[0.4, 0.2, 0.06]} p={[0, 0.16, 0.31]} r={[-0.25, 0, 0]} c={o.cap} />
            <Ball rad={0.03} p={[0, 0.34, 0]} c={o.cap} />
          </>
        ) : (
          <Box s={[0.44, 0.03, 0.36]} p={[0, 0.02, 0.5]} r={[0.12, 0, 0]} c={o.cap} />
        )}
        {o.pins
          ? PINS.map((pin, i) => {
              const el = 0.62 - Math.abs(pin.x) * 0.6;
              const z = Math.cos(el) * 0.365 * Math.cos(pin.x * 2.6);
              const y = Math.sin(el) * 0.335;
              return (
                <group key={i} position={[pin.x, y, z]} rotation={[Math.PI / 2 - el, pin.x * 2.6, 0]}>
                  <mesh material={psx(pin.c, 0.15)}>
                    <cylinderGeometry args={[0.045, 0.045, 0.02, 14]} />
                  </mesh>
                  <mesh position={[0, 0.012, 0]} material={psx(pin.dot, 0.15)}>
                    <cylinderGeometry args={[0.018, 0.018, 0.01, 10]} />
                  </mesh>
                </group>
              );
            })
          : null}
      </group>
    ) : null}
    <Box s={[0.1, 0.025, 0.03]} p={[-0.12, 0.045, 0.315]} r={[0, 0, 0.08]} c={HAIR} />
    <Box s={[0.1, 0.025, 0.03]} p={[0.12, 0.045, 0.315]} r={[0, 0, -0.08]} c={HAIR} />
    <Ball rad={0.034} p={[-0.12, -0.02, 0.318]} s={[1.3, 0.85, 0.5]} c="#0e0c0c" />
    <Ball rad={0.034} p={[0.12, -0.02, 0.318]} s={[1.3, 0.85, 0.5]} c="#0e0c0c" />
    {o.glasses === "round" ? (
      <>
        <Ring rad={0.072} tube={0.009} p={[-0.125, -0.02, 0.345]} c={FRAME} />
        <Ring rad={0.072} tube={0.009} p={[0.125, -0.02, 0.345]} c={FRAME} />
        <Box s={[0.06, 0.012, 0.012]} p={[0, 0.0, 0.35]} c={FRAME} />
        <Box s={[0.15, 0.012, 0.012]} p={[-0.27, 0.0, 0.2]} r={[0, 1.2, 0]} c={FRAME} />
        <Box s={[0.15, 0.012, 0.012]} p={[0.27, 0.0, 0.2]} r={[0, -1.2, 0]} c={FRAME} />
      </>
    ) : o.glasses === "rect" ? (
      <>
        {[-0.125, 0.125].map((x) => (
          <group key={x} position={[x, -0.02, 0.348]}>
            <Box s={[0.15, 0.012, 0.012]} p={[0, 0.038, 0]} c="#151517" />
            <Box s={[0.15, 0.012, 0.012]} p={[0, -0.038, 0]} c="#151517" />
            <Box s={[0.012, 0.076, 0.012]} p={[-0.07, 0, 0]} c="#151517" />
            <Box s={[0.012, 0.076, 0.012]} p={[0.07, 0, 0]} c="#151517" />
          </group>
        ))}
        <Box s={[0.05, 0.01, 0.01]} p={[0, 0.0, 0.35]} c="#151517" />
        <Box s={[0.15, 0.01, 0.01]} p={[-0.27, 0.0, 0.2]} r={[0, 1.2, 0]} c="#151517" />
        <Box s={[0.15, 0.01, 0.01]} p={[0.27, 0.0, 0.2]} r={[0, -1.2, 0]} c="#151517" />
      </>
    ) : o.glasses === "shades" ? (
      <>
        <Box s={[0.15, 0.07, 0.02]} p={[-0.12, -0.02, 0.345]} c="#0b0b0d" e={0.05} />
        <Box s={[0.15, 0.07, 0.02]} p={[0.12, -0.02, 0.345]} c="#0b0b0d" e={0.05} />
        <Box s={[0.05, 0.01, 0.01]} p={[0, 0.0, 0.35]} c="#dcdce2" />
        <Box s={[0.15, 0.01, 0.01]} p={[-0.27, 0.0, 0.2]} r={[0, 1.2, 0]} c="#dcdce2" />
        <Box s={[0.15, 0.01, 0.01]} p={[0.27, 0.0, 0.2]} r={[0, -1.2, 0]} c="#dcdce2" />
      </>
    ) : null}
    <Ball rad={0.055} p={[0, -0.09, 0.345]} s={[0.85, 1, 0.9]} c={o.skin ?? "#a06d50"} />
    {o.shaved ? null : <Box s={[0.14, 0.02, 0.02]} p={[0, -0.165, 0.322]} c={HAIR} />}
    <Box s={[0.12, 0.022, 0.02]} p={[0, -0.215, 0.305]} c="#6a3229" />
    {o.goatee ? <Box s={[0.07, 0.06, 0.03]} p={[0, -0.27, 0.28]} c={HAIR} /> : null}
    {o.chinBeard ? <Box s={[0.17, 0.07, 0.12]} p={[0, -0.345, 0.21]} r={[0.35, 0, 0]} c={HAIR} /> : null}
    <Ball rad={0.07} p={[-0.33, -0.02, 0]} s={[0.6, 1, 0.8]} c={o.skin ?? SKIN} />
    <Ball rad={0.07} p={[0.33, -0.02, 0]} s={[0.6, 1, 0.8]} c={o.skin ?? SKIN} />
    {o.earring ? (
      <>
        <Ball rad={0.022} p={[-0.355, -0.085, 0.02]} c={o.earring} e={0.2} />
        <Ball rad={0.022} p={[0.355, -0.085, 0.02]} c={o.earring} e={0.2} />
      </>
    ) : null}
  </group>
);

export const Cyl: React.FC<{ top: number; bot: number; h: number; p?: [number, number, number]; r?: [number, number, number]; s?: [number, number, number]; c: string; t?: Tex; seg?: number }> = ({ top, bot, h, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], c, t, seg = 7 }) => (
  <mesh position={p} rotation={r} scale={s} material={psx(c, 0, t)} castShadow receiveShadow>
    <cylinderGeometry args={[top, bot, h, seg]} />
  </mesh>
);

const Arm: React.FC<{ side: number; a: [number, number, number]; o: Outfit }> = ({ side, a, o }) => (
  <group position={[side * 0.4, 1.44, 0]} rotation={[a[0], 0, side * a[1]]}>
    <Ball rad={0.13} p={[0, -0.02, 0]} s={[1, 0.9, 0.95]} c={o.top} t={o.topTex} />
    {o.short ? (
      <>
        <Cyl top={0.135} bot={0.125} h={0.22} p={[0, -0.1, 0]} c={o.top} t={o.topTex} />
        <Cyl top={0.085} bot={0.075} h={0.26} p={[0, -0.3, 0]} c={o.skin ?? SKIN} t="ink" />
      </>
    ) : (
      <Cyl top={0.12} bot={0.095} h={0.44} p={[0, -0.21, 0]} c={o.top} t={o.topTex} />
    )}
    <group position={[0, -0.42, 0]} rotation={[a[2], 0, 0]}>
      {o.short ? (
        <>
          <Ball rad={0.075} c={o.skin ?? SKIN} t="ink" />
          <Cyl top={0.072} bot={0.058} h={0.4} p={[0, -0.2, 0]} c={o.skin ?? SKIN} t="ink" />
        </>
      ) : (
        <>
          <Cyl top={0.095} bot={0.08} h={0.34} p={[0, -0.17, 0]} c={o.top} t={o.topTex} />
          <Cyl top={0.075} bot={0.07} h={0.06} p={[0, -0.36, 0]} c={o.cuff ?? o.top} t={o.cuff ? undefined : o.topTex} />
        </>
      )}
      <Cyl top={0.055} bot={0.05} h={0.06} p={[0, -0.4, 0]} c={o.skin ?? SKIN} t="skin" />
      <Box s={[0.1, 0.15, 0.13]} p={[0, -0.48, 0.01]} c={o.skin ?? SKIN} t="skin" />
    </group>
  </group>
);

const Leg: React.FC<{ side: number; a: [number, number]; o: Outfit }> = ({ side, a, o }) => (
  <group position={[side * 0.15, 0.82, 0]} rotation={[a[0], 0, 0]}>
    <Cyl top={o.baggy ? 0.18 : 0.15} bot={o.baggy ? 0.17 : 0.13} h={0.44} p={[0, -0.21, 0]} c={o.pants} t={o.pantsTex} />
    <group position={[0, -0.42, 0]} rotation={[a[1], 0, 0]}>
      <Cyl top={o.baggy ? 0.17 : 0.13} bot={o.baggy ? 0.2 : 0.145} h={o.baggy ? 0.38 : 0.34} p={[0, o.baggy ? -0.19 : -0.17, 0]} c={o.pants} t={o.pantsTex} />
      <Box s={[0.2, 0.13, 0.38]} p={[0, -0.39, 0.06]} c={o.shoe} />
      <Box s={[0.21, 0.04, 0.39]} p={[0, -0.46, 0.06]} c={o.sole} />
    </group>
  </group>
);

const Glint: React.FC<{ p: [number, number, number]; k: number }> = ({ p, k }) => {
  const f = useCurrentFrame();
  const g = Math.max(0, Math.sin(f * 0.21 + k * 2.3)) ** 6;
  return g < 0.05 ? null : (
    <group position={p} scale={g}>
      <Box s={[0.16, 0.014, 0.014]} c="#ffffff" e={1} />
      <Box s={[0.014, 0.16, 0.014]} c="#ffffff" e={1} />
    </group>
  );
};

const Bling: React.FC<{ c: string }> = ({ c }) => (
  <>
    <Ring rad={0.19} tube={0.024} p={[0, 1.44, 0.06]} r={[Math.PI / 2 + 0.6, 0, 0]} c={c} e={0.45} />
    <Ring rad={0.25} tube={0.011} p={[0, 1.38, 0.08]} r={[Math.PI / 2 + 0.5, 0, 0]} c={c} e={0.45} />
    <Box s={[0.11, 0.13, 0.03]} p={[0, 1.2, 0.235]} r={[0, 0, Math.PI / 4]} c="#eaf6ff" e={0.7} />
    <Glint p={[0.03, 1.24, 0.27]} k={0} />
    <Glint p={[0.17, 1.42, 0.2]} k={1} />
    <Glint p={[-0.15, 1.36, 0.22]} k={2} />
  </>
);

export const Guy: React.FC<{ pose: Pose; o?: Outfit; scale?: number; children?: React.ReactNode }> = ({ pose, o = RAMA, scale = 1, children }) => {
  const { x = 0, y = 0, z = 0, yaw = 0, lean = 0, headYaw = 0, headPitch = 0 } = pose;
  return (
    <group position={[x, y, z]} rotation={[0, yaw, 0]} scale={scale}>
      <group position={[0, 0.82, 0]} rotation={[lean, 0, 0]}>
        <group position={[0, -0.82, 0]}>
          {o.baggy ? (
            <Cyl top={0.43} bot={0.38} h={0.74} p={[0, 1.15, 0]} s={[1, 1, 0.6]} c={o.top} t={o.topTex} seg={8} />
          ) : (
            <Cyl top={0.42} bot={0.3} h={0.64} p={[0, 1.2, 0]} s={[1, 1, 0.52]} c={o.top} t={o.topTex} seg={8} />
          )}
          {o.inner ? <Box s={[0.2, 0.6, 0.03]} p={[0, 1.2, 0.185]} r={[-0.09, 0, 0]} c={o.inner} /> : null}
          {o.placket ? <Box s={[0.07, 0.2, 0.02]} p={[0, 1.42, 0.2]} r={[-0.12, 0, 0]} c="#cfc7b4" /> : null}
          <Cyl top={0.29} bot={0.27} h={0.16} p={[0, 0.84, 0]} s={[1, 1, 0.62]} c={o.pants} t={o.pantsTex} seg={8} />
          <Cyl top={0.08} bot={0.095} h={0.16} p={[0, 1.58, 0]} c={o.skin ?? SKIN} t="skin" />
          {o.chain ? (
            <>
              <Ring rad={0.15} tube={0.012} p={[0, 1.47, 0.05]} r={[Math.PI / 2 + 0.65, 0, 0]} c={typeof o.chain === "string" ? o.chain : GOLD} e={0.2} />
              <Box s={[0.05, 0.08, 0.02]} p={[0, 1.33, 0.215]} c={typeof o.chain === "string" ? o.chain : GOLD} e={0.2} />
            </>
          ) : null}
          {o.bling ? <Bling c={o.bling} /> : null}
          <group position={[0, 1.84, 0]} rotation={[headPitch, headYaw, 0]} scale={0.82}>
            <Head o={o} />
          </group>
          <Arm side={-1} a={pose.armL ?? [0, 0.1, 0]} o={o} />
          <Arm side={1} a={pose.armR ?? [0, 0.1, 0]} o={o} />
          {children}
        </group>
      </group>
      <Leg side={-1} a={pose.legL ?? [0, 0]} o={o} />
      <Leg side={1} a={pose.legR ?? [0, 0]} o={o} />
    </group>
  );
};

export const Floor: React.FC<{ c: string; size?: number; y?: number; t?: Tex }> = ({ c, size = 40, y = 0, t = "ground" }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} material={psx(c, 0, t, size / 2)} receiveShadow>
    <planeGeometry args={[size, size, 8, 8]} />
  </mesh>
);

export const useRand = (seed: number, n: number) =>
  useMemo(() => {
    let s = seed;
    return Array.from({ length: n }, () => ((s = (s * 16807) % 2147483647) / 2147483647));
  }, [seed, n]);
