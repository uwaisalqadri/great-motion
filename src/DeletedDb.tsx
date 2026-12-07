import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  Sequence,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { ClayHead } from "./ClayHead";

const SKIN = "#f2b48a";
const HOODIE = "#6b5bd6";
const GLOW = "#ff8a3d";

const TERMINAL = [
  "> Running migration 0042_cleanup",
  "> DROP TABLE users CASCADE",
  "> Done in 0.4s",
];

const Terminal: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        padding: "220px 70px",
        filter: "blur(7px)",
        opacity: 0.55,
        fontFamily: "Menlo, monospace",
        fontSize: 46,
        fontWeight: 700,
        color: "#c9cfe8",
        lineHeight: 1.6,
      }}
    >
      {TERMINAL.map((line, i) => {
        const start = i * 22;
        const chars = Math.floor(interpolate(frame, [start, start + 18], [0, line.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
        return (
          <div key={line} style={{ color: i === 1 ? "#ff6b6b" : undefined }}>
            {line.slice(0, chars)}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

const Mat: React.FC<{ color: string; emissive?: string; intensity?: number }> = ({ color, emissive, intensity = 0 }) => (
  <meshStandardMaterial color={color} flatShading roughness={0.85} emissive={emissive ?? "#000"} emissiveIntensity={intensity} />
);

const Character: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const slump = interpolate(frame, [40, 90], [0, 0.32], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  const lookUp = spring({ frame: frame - 140, fps, config: { damping: 14 } }) * 0.28;
  const dropAgain = spring({ frame: frame - 205, fps, config: { damping: 200 } }) * 0.3;
  const headTilt = slump - lookUp + dropAgain;

  const breathe = Math.sin(frame / 18) * 0.03;
  const push = interpolate(frame, [0, 330], [0, 2.2], { easing: Easing.out(Easing.quad) });

  return (
    <group position={[0, -1.6 + breathe, push]}>
      <mesh position={[0, -1.2, 0]}>
        <boxGeometry args={[2.6, 2.2, 1.3]} />
        <Mat color={HOODIE} />
      </mesh>
      <mesh position={[0, -0.2, 0.66]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.5, 0.5, 0.05]} />
        <Mat color="#e8e4f5" />
      </mesh>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.35, 0.4, 0.5, 6]} />
        <Mat color={SKIN} />
      </mesh>

      <ClayHead x={0} y={0.25} pitch={headTilt} yaw={0} roll={Math.sin(frame / 40) * 0.04} squash={0} boil={frame / 2} size={0.95} />

      <mesh position={[0, -2.4, 1.2]}>
        <boxGeometry args={[6, 0.3, 2]} />
        <Mat color="#2b2a44" />
      </mesh>
    </group>
  );
};

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const flicker = 9 + Math.sin(frame * 0.7) * 0.8 + Math.sin(frame * 2.3) * 0.5;
  const alarm = frame >= 25 && frame < 60 && Math.floor(frame / 4) % 2 === 0 ? 6 : 0;

  return (
    <ThreeCanvas width={width} height={height} camera={{ position: [0, 0.5, 11], fov: 38 }}>
      <ambientLight intensity={0.7} color="#6a5fc0" />
      <directionalLight position={[4, 3, 2]} intensity={1.4} color="#8f7cff" />
      <pointLight position={[-1.6, 0.2, 3.2]} intensity={flicker} distance={8} color={GLOW} />
      <pointLight position={[1.5, 0.2, 3.2]} intensity={alarm} distance={6} color="#ff3b3b" />
      <Character />
    </ThreeCanvas>
  );
};

const Caption: React.FC<{ text: string; color?: string }> = ({ text, color = "white" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 18 } });
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 1480 }}>
      <div
        style={{
          maxWidth: 820,
          textAlign: "center",
          fontFamily: "system-ui, -apple-system, sans-serif",
          fontSize: 78,
          fontWeight: 700,
          lineHeight: 1.15,
          color,
          textShadow: "0 4px 24px rgba(0,0,0,0.7)",
          opacity: pop,
          transform: `translateY(${(1 - pop) * 20}px)`,
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};

export const DeletedDb: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 30% 70%, #2a2350 0%, #12121f 60%, #0b0b14 100%)" }}>
      <Terminal />
      <Scene />
      <Sequence from={70} durationInFrames={65} layout="none">
        <Caption text="Claude. I deleted the database." />
      </Sequence>
      <Sequence from={140} durationInFrames={60} layout="none">
        <Caption text="Which one?" color={GLOW} />
      </Sequence>
      <Sequence from={205} durationInFrames={50} layout="none">
        <Caption text="…the one with users in it." />
      </Sequence>
      <Sequence from={258} layout="none">
        <Caption text="Restoring from last night's backup." color={GLOW} />
      </Sequence>
    </AbsoluteFill>
  );
};
