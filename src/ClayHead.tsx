import { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const SY_LOW = 1.07;
const SY_TOP = 1.0;
const SZ = 1;
const CHIN = SY_LOW;

const syAt = (y: number) => (y < 0 ? SY_LOW : SY_TOP);

const surface = (x: number, y: number, lift = 0.012) => {
  const yy = y / syAt(y);
  const z = SZ * Math.sqrt(Math.max(0, 1 - x * x - yy * yy));
  return new THREE.Vector3(x, y, z + lift);
};

const normalAt = (p: THREE.Vector3) =>
  new THREE.Vector3(p.x, p.y / (syAt(p.y) * syAt(p.y)), p.z / (SZ * SZ)).normalize();

const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const skullify = (g: THREE.BufferGeometry, grow = 1) => {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = grow * (1 + 0.004 * Math.sin(3 * x + 1) * Math.sin(2.5 * y + 2) * Math.sin(3 * z));
    p.setXYZ(i, x * k, y * syAt(y) * k, z * SZ * k);
  }
  g.computeVertexNormals();
  return g;
};

const sideHair = () => {
  const ROWS = 60;
  const COLS = 180;
  const pos: number[] = [];
  const index: number[] = [];
  for (let r = 0; r <= ROWS; r++) {
    const y = -0.01 + (1.0 - -0.01) * (r / ROWS);
    const ring = Math.sqrt(Math.max(0, 1 - y * y));
    const edge = 0.9 + 0.15 * Math.min(1, Math.max(0, (0.5 - y) / 0.5));
    for (let c = 0; c <= COLS; c++) {
      const ang = edge + (Math.PI * 2 - 2 * edge) * (c / COLS);
      pos.push(Math.sin(ang) * ring, y, Math.cos(ang) * ring);
    }
  }
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const a = r * (COLS + 1) + c;
      const b = a + COLS + 1;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  return skullify(g, 1.014);
};

const HX = 1.36;
const HZ = HX;
const HZ0 = 0;
const hairTop = (s: number) => 0.76 + 0.83 * Math.sqrt(Math.max(0, 1 - s * s));
const hairBot = (s: number) => 1.0 - 0.5 * Math.sqrt(Math.max(0, 1 - s * s)) - 0.25 * s * s;

const insideSkull = (v: THREE.Vector3) => v.x * v.x + (v.y / syAt(v.y)) ** 2 + (v.z / SZ) ** 2 < 1.02;

const coil = (rand: () => number, pos: THREE.Vector3, n: THREE.Vector3, shrink: number) => {
  const up = new THREE.Vector3(0, 1, 0);
  const tilt = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.7);
  const nn = n.clone().add(tilt).normalize();
  const u = new THREE.Vector3().crossVectors(nn, Math.abs(nn.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : up).normalize();
  const v = new THREE.Vector3().crossVectors(nn, u);
  const r0 = (0.13 + rand() * 0.09) * shrink;
  const aspect = 1 + rand() * 0.35;
  const [p1, p2, p3, spin] = [rand() * 6.28, rand() * 6.28, rand() * 6.28, rand() * 6.28];
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 40; i++) {
    const t = (i / 40) * Math.PI * 2;
    const rr = r0 * (1 + 0.1 * Math.sin(2 * t + p1) + 0.05 * Math.sin(3 * t + p2));
    const lx = rr * Math.cos(t) * aspect;
    const ly = rr * Math.sin(t);
    const cx = lx * Math.cos(spin) - ly * Math.sin(spin);
    const cy = lx * Math.sin(spin) + ly * Math.cos(spin);
    pts.push(pos.clone().addScaledVector(u, cx).addScaledVector(v, cy).addScaledVector(nn, r0 * 0.14 * Math.sin(t + p3)));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 64, 0.029, 10, true);
};

const hairCoils = () => {
  const rand = rng(11);
  const tubes: THREE.BufferGeometry[] = [];
  while (tubes.length < 320) {
    const a = rand() * Math.PI * 2;
    const under = rand() < 0.25;
    const s = under ? 0.55 + 0.45 * Math.sqrt(rand()) : Math.sqrt(rand());
    const y = under ? hairBot(s) : hairTop(s);
    const pos = new THREE.Vector3(HX * s * Math.cos(a), y, HZ * s * Math.sin(a) + HZ0);
    if (under && insideSkull(pos)) continue;
    const n = new THREE.Vector3(pos.x / HX, (y - 1) / 0.6, (pos.z - HZ0) / HZ).normalize();
    pos.addScaledVector(n, -rand() * 0.12);
    tubes.push(coil(rand, pos, n, 1 - 0.25 * s * s));
  }
  return mergeGeometries(tubes);
};

const backCoils = () => {
  const rand = rng(29);
  const tubes: THREE.BufferGeometry[] = [];
  while (tubes.length < 540) {
    const side = rand() - 0.5;
    const ang = Math.PI + side * 2.7;
    const y = -0.38 + 1.33 * Math.sqrt(rand());
    const ring = Math.sqrt(Math.max(0, 1 - y * y));
    const p = new THREE.Vector3(Math.sin(ang) * ring, y * syAt(y), Math.cos(ang) * ring * SZ);
    const n = normalAt(p);
    const edge = Math.min(1, (0.5 - Math.abs(side)) / 0.18, (y + 0.38) / 0.35);
    const rise = Math.min(1, Math.max(0, (y - 0.3) / 0.55));
    const depth = (0.35 + 0.25 * rise * rise * (3 - 2 * rise)) * Math.sqrt(Math.max(0, edge));
    const under = rand() < 0.25;
    p.addScaledVector(n, under ? 0.06 + rand() * depth * 0.7 : depth + 0.04 - rand() * 0.12);
    tubes.push(coil(rand, p, n, 1 - 0.25 * (1 - edge)));
  }
  return mergeGeometries(tubes);
};

const line = (pts: [number, number][], radius: number, closed = false, lift = 0.012) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y]) => surface(x, y, lift)), closed), pts.length * 8, radius, 8, closed);

const steps = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n);
const mirror = (pts: [number, number][], side: number) => pts.map(([x, y]): [number, number] => [x * side, y]);

const BROW = { inner: 0.17, outer: 0.69, cy: 0.245, hh: 0.078, slope: 0.022 };
const browParts = (side: number) => {
  const cx = (BROW.inner + BROW.outer) / 2;
  const hw = (BROW.outer - BROW.inner) / 2;
  const at = (u: number, f: number): [number, number] => [cx + hw * u, BROW.cy + BROW.hh * (1 - 0.12 * u) * f + BROW.slope * u + 0.012 * (1 - u * u)];
  const outline = steps(56).slice(0, -1).map((k) => {
    const t = k * Math.PI * 2;
    return at(0.98 * Math.cos(t), Math.sin(t) * (1 - 0.15 * Math.cos(t)));
  });
  const scribble = steps(120).map((k) => {
    const t = k * Math.PI * 2 * 4.5 + 0.6 * Math.sin(k * 9);
    const f = (0.6 + 0.18 * Math.sin(k * 13)) * Math.sin(t);
    return at(-0.74 + 1.42 * k + 0.12 * Math.cos(t) + 0.42 * f, f);
  });
  return [line(mirror(outline, side), 0.012, true), line(mirror(scribble, side), 0.0105)];
};

const EYE = { inner: 0.214, outer: 0.64, cy: 0.005 };
const eu = (u: number, y: number): [number, number] => [EYE.inner + (EYE.outer - EYE.inner) * u, EYE.cy + y];

const EYE_STROKES: Record<number, [number, number][][]> = {
  1: [
    [[0.12, 0.06], [0.45, 0.075], [0.8, 0.065], [0.97, 0.042], [1.03, 0.012], [1.0, -0.012]],
    [[0.14, 0.055], [0.03, 0.035], [0.0, 0.002], [0.05, -0.034], [0.3, -0.055], [0.6, -0.05]],
    [[0.68, -0.066], [0.86, -0.052], [0.99, -0.022]],
  ],
  [-1]: [
    [[0.86, 0.056], [0.5, 0.075], [0.15, 0.066], [0.02, 0.036], [0.03, -0.008], [0.12, -0.04]],
    [[0.97, 0.034], [1.03, -0.006], [0.9, -0.045], [0.55, -0.058], [0.3, -0.055]],
  ],
};

const PUPIL_U: Record<number, number> = { 1: 0.5, [-1]: 0.45 };

const eyeParts = (side: number) => [
  ...EYE_STROKES[side].map((st) => line(mirror(st.map(([u, y]) => eu(u, y)), side), 0.0115)),
  line(
    mirror(
      steps(28).slice(0, -1).map((k) => {
        const t = k * Math.PI * 2;
        const [x, y] = eu(PUPIL_U[side], 0.036);
        return [x + 0.022 * Math.sin(t), y + 0.036 * Math.cos(t)] as [number, number];
      }),
      side,
    ),
    0.0105,
    true,
  ),
];

const pupils = () =>
  [-1, 1].map((side) => {
    const [x, y] = eu(PUPIL_U[side], 0.034);
    const p = surface(side * x, y, 0.004);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normalAt(p));
    return { p, q };
  });

export const SKIN = "#c99283";
export const HAIR = "#171413";

export type ClayPose = { pitch: number; yaw: number; roll: number; squash: number; x: number; y: number; boil: number; size?: number };

export const ClayLights: React.FC = () => (
  <>
    <hemisphereLight args={["#ffffff", "#cdbcb0", 1.05]} />
    <directionalLight position={[-4.5, 1.2, 4.5]} intensity={2.1} color="#fff4ea" />
    <directionalLight position={[4, 0.5, 4]} intensity={0.2} />
    <directionalLight position={[0, 3, -5]} intensity={0.6} />
  </>
);

export const ClayHead: React.FC<ClayPose & { children?: React.ReactNode }> = ({ pitch, yaw, roll, squash, x, y, boil, size = 1, children }) => {
  const parts = useMemo(
    () => ({
      skull: skullify(new THREE.SphereGeometry(1, 160, 120)),
      sides: sideHair(),
      coils: hairCoils(),
      back: backCoils(),
      ink: mergeGeometries([
        ...browParts(1),
        ...browParts(-1),
        ...eyeParts(1),
        ...eyeParts(-1),
        line([[-0.02, -0.17], [-0.022, -0.25], [-0.022, -0.32], [-0.005, -0.343], [0.035, -0.345]], 0.013),
        line([[-0.18, -0.572], [0, -0.578], [0.18, -0.572]], 0.016),
      ]),
      pupils: pupils(),
    }),
    [],
  );

  const jitter = rng(Math.floor(boil) + 1);
  const j = () => (jitter() - 0.5) * 0.006;

  return (
    <group position={[x, y, 0]} rotation={[pitch, yaw, roll]} scale={[size * (1 + squash * 0.6), size * (1 - squash), size * (1 + squash * 0.6)]}>
      <group position={[0, CHIN, 0]} scale={[1 + j(), 1 + j(), 1 + j()]}>
        <mesh geometry={parts.skull}>
          <meshStandardMaterial color={SKIN} roughness={0.85} />
        </mesh>
        <mesh geometry={parts.sides}>
          <meshStandardMaterial color="#1f1b19" roughness={0.5} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 1.0, 0.07, -0.03]} rotation={[0, s * 0.75, s * -0.08]} scale={[0.1, 0.2, 0.15]}>
            <sphereGeometry args={[1, 32, 24]} />
            <meshStandardMaterial color={SKIN} roughness={0.85} />
          </mesh>
        ))}
        <mesh position={surface(-0.01, -0.22, -0.02)} scale={[0.045, 0.1, 0.035]}>
          <sphereGeometry args={[1, 24, 16]} />
          <meshStandardMaterial color={SKIN} roughness={0.85} />
        </mesh>
        <group position={[j(), j(), 0]}>
          <mesh geometry={parts.ink}>
            <meshStandardMaterial color={HAIR} roughness={0.5} />
          </mesh>
          {parts.pupils.map(({ p, q }, i) => (
            <mesh key={i} position={p} quaternion={q} scale={[0.018, 0.03, 0.012]}>
              <sphereGeometry args={[1, 20, 14]} />
              <meshStandardMaterial color={HAIR} roughness={0.5} />
            </mesh>
          ))}
        </group>
        <mesh position={[0, 1.0, HZ0]} scale={[1.0, 0.4, 1.0]}>
          <sphereGeometry args={[1, 48, 32]} />
          <meshStandardMaterial color={HAIR} roughness={0.7} />
        </mesh>
        <group rotation={[j() * 2, j() * 2, j() * 2]}>
          <mesh geometry={parts.coils}>
            <meshStandardMaterial color="#1b1817" roughness={0.32} />
          </mesh>
          <mesh geometry={parts.back}>
            <meshStandardMaterial color="#1b1817" roughness={0.32} />
          </mesh>
        </group>
      </group>
      {children}
    </group>
  );
};
