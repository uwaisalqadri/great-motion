import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Ball, Floor, Guy, Outfit, PsxCanvas } from "./Psx";
import { Grill } from "./Rockstar";

const HAIR = "#141010";
const YE: Outfit = { hair: "slick", glasses: "none", goatee: true, skin: "#7a4a32", top: "#18181a", topTex: "noise", inner: "#2a2a2e", pants: "#18181a", shoe: "#0e0e10", sole: "#2a2a2c", chain: "#d6d9de", bling: "#e4e8ee" };

const STUBBLE = Array.from({ length: 23 }, (_, i) => {
  const a = -1.35 + (i / 22) * 2.7;
  const y = -0.04 - 0.29 * Math.cos(a * 0.85);
  const k = Math.sqrt(Math.max(0, 1 - (y / 0.381) ** 2)) * 1.03;
  return [Math.sin(a) * 0.333 * k, y, Math.cos(a) * 0.34 * k] as [number, number, number];
});

const Beard: React.FC = () => (
  <group position={[0, 1.84, 0]} scale={0.82}>
    {STUBBLE.map((p, i) => <Ball key={i} rad={0.05} p={p} s={[1, 1, 0.6]} c={HAIR} detail={0} />)}
  </group>
);

export const Pfp: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <PsxCanvas bg="#14101e" light={1} grade="saturate(1.05) contrast(1.2) brightness(1.04)" tint="linear-gradient(rgba(200,160,255,0.35), rgba(40,20,70,0.45))" fog={[6, 26]} camera={{ position: [0.2, 1.7, 2.5], fov: 44, target: [0, 1.6, 0] }}>
        <Floor c="#0e0a16" />
        <Ball rad={1.4} p={[0, 1.8, -2.2]} s={[1, 1, 0.1]} c="#3a2a5a" e={0.5} />
        <pointLight position={[0.6, 2.2, 2.0]} intensity={9} distance={5} color="#ffffff" />
        <pointLight position={[-1.2, 2.0, -0.6]} intensity={8} distance={4} color="#b48aff" />
        <Guy o={YE} pose={{ armL: [0, 0.15, 0], armR: [0, 0.15, 0] }}>
          <Beard />
          <Grill f={f} open={1} />
        </Guy>
      </PsxCanvas>
    </AbsoluteFill>
  );
};
