import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill } from "remotion";
import { ClayHead, ClayLights } from "./ClayHead";

export const PORTRAIT_W = 1600;
export const PORTRAIT_H = 2000;
const DIST = 40;
const UNITS_TALL = 7.4;
const FOV = (2 * Math.atan(UNITS_TALL / 2 / DIST) * 180) / Math.PI;

export const ClayPortrait: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#ffffff" }}>
    <ThreeCanvas width={PORTRAIT_W} height={PORTRAIT_H} flat camera={{ position: [0, 0, DIST], fov: FOV }}>
      <ClayLights />
      <ClayHead x={0} y={-1.44} pitch={0.1} yaw={-0.234} roll={0.03} squash={0} boil={0} />
    </ThreeCanvas>
  </AbsoluteFill>
);
