import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill } from "remotion";
import { ClayHead, ClayLights } from "./ClayHead";

export const STICKER_SIZE = 512;

type Sticker = {
  id: string;
  json: [string, string][];
  prop: string;
  propAt: [number, number];
  pitch: number;
  yaw: number;
  roll: number;
  squash?: number;
};

export const STICKERS: Sticker[] = [
  { id: "gm", json: [["greeting", '"gm"'], ["coffee", "true"]], prop: "☕️", propAt: [365, 175], pitch: 0.05, yaw: -0.25, roll: 0.04 },
  { id: "lgtm", json: [["review", '"LGTM"'], ["approved", "true"]], prop: "👍", propAt: [375, 175], pitch: -0.12, yaw: 0.2, roll: -0.05 },
  { id: "ship-it", json: [["deploy", '"ship it"'], ["enable", "true"]], prop: "🚀", propAt: [365, 10], pitch: -0.2, yaw: 0.35, roll: 0.08 },
  { id: "hmm", json: [["status", '"hmm"'], ["thinking", "true"]], prop: "🤔", propAt: [375, 160], pitch: 0.15, yaw: -0.45, roll: 0.2 },
  { id: "on-it", json: [["task", '"on it"'], ["busy", "true"]], prop: "💻", propAt: [360, 185], pitch: 0.3, yaw: 0.15, roll: 0 },
  { id: "vibing", json: [["mood", '"vibing"'], ["volume", "11"]], prop: "🎧", propAt: [365, 15], pitch: 0, yaw: 0.3, roll: -0.25, squash: 0.04 },
  { id: "brb", json: [["status", '"brb"'], ["away", "true"]], prop: "💤", propAt: [370, 10], pitch: 0.35, yaw: -0.2, roll: 0.3 },
  { id: "it-works", json: [["build", '"it works?!"'], ["tests", "null"]], prop: "✨", propAt: [370, 10], pitch: -0.25, yaw: 0, roll: 0, squash: -0.05 },
];

const DIST = 40;
const UNITS_TALL = 4.4;
const FOV = (2 * Math.atan(UNITS_TALL / 2 / DIST) * 180) / Math.PI;

const JsonCard: React.FC<{ rows: [string, string][] }> = ({ rows }) => (
  <div
    style={{
      background: "#ffffff",
      border: "1.5px solid #9aa3ad",
      borderRadius: 6,
      padding: "8px 18px 10px 12px",
      fontFamily: "Menlo, Monaco, monospace",
      fontSize: 25,
      lineHeight: 1.3,
      color: "#111111",
      whiteSpace: "pre",
      boxShadow: "0 3px 10px rgba(0,0,0,0.12)",
    }}
  >
    {"{\n" + rows.map(([k, v], i) => `  "${k}": ${v}${i < rows.length - 1 ? "," : ""}`).join("\n") + "\n}"}
  </div>
);

export const StickerCard: React.FC<{ index: number }> = ({ index }) => {
  const s = STICKERS[index] ?? STICKERS[0];
  return (
    <AbsoluteFill>
      <ThreeCanvas width={STICKER_SIZE} height={STICKER_SIZE} flat camera={{ position: [0, 0, DIST], fov: FOV }}>
        <ClayLights />
        <ClayHead x={0} y={-0.78} pitch={s.pitch} yaw={s.yaw} roll={s.roll} squash={s.squash ?? 0} boil={index} size={0.78} />
      </ThreeCanvas>
      <div style={{ position: "absolute", left: s.propAt[0], top: s.propAt[1], fontSize: 84, lineHeight: 1, transform: "rotate(10deg)" }}>{s.prop}</div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 14, display: "flex", justifyContent: "center", transform: "rotate(-3deg)" }}>
        <JsonCard rows={s.json} />
      </div>
    </AbsoluteFill>
  );
};
