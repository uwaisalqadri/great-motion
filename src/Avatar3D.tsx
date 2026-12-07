import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill } from "remotion";
import { ClayHead, ClayLights } from "./ClayHead";

export const AVATAR_W = 789;
export const AVATAR_H = 803;
const UNITS_TALL = AVATAR_H / 290;
const DIST = 40;
const FOV = (2 * Math.atan(UNITS_TALL / 2 / DIST) * 180) / Math.PI;

export const Avatar3D: React.FC = () => (
  <AbsoluteFill>
    <ThreeCanvas width={AVATAR_W} height={AVATAR_H} flat camera={{ position: [0, 0, DIST], fov: FOV }}>
      <ClayLights />
      <ClayHead x={-0.03} y={-1.07 - 0.305} pitch={0} yaw={-0.234} roll={0.03} squash={0} boil={0} />
    </ThreeCanvas>
  </AbsoluteFill>
);
