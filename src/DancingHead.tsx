import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { BEAT_CODE } from "./beat";
import { ClayHead, ClayLights } from "./ClayHead";

const CPS = 140 / 60 / 4;
export const FPS = 30;
const FRAMES_PER_CYCLE = FPS / CPS;
export const CYCLES = 12;
export const DURATION = Math.round(CYCLES * FRAMES_PER_CYCLE);

type Section = "intro" | "groove" | "hook";
const sectionOf = (cycle: number): Section =>
  cycle < 4 ? "intro" : cycle < 8 ? "groove" : "hook";

const kickSteps = (c: number) =>
  sectionOf(c) === "intro" ? [] : sectionOf(c) === "groove" ? [0, 3, 10, ...(c % 2 ? [14] : [])] : [0, 3, 7, 10, ...(c % 2 ? [14] : [])];
const snareSteps = (c: number) => (sectionOf(c) === "intro" ? [] : [4, 12]);

const ageSince = (stepsAt: (c: number) => number[], frame: number) => {
  const now = (frame / FRAMES_PER_CYCLE) * 16;
  const c = Math.floor(now / 16);
  for (const cyc of [c, c - 1]) {
    const hits = stepsAt(cyc).map((s) => cyc * 16 + s).filter((t) => t <= now);
    if (hits.length) {
      const last = Math.max(...hits);
      return { age: ((now - last) / 16) * FRAMES_PER_CYCLE, index: Math.floor(last / 4) };
    }
  }
  return { age: Infinity, index: 0 };
};

const KEYWORDS = /^(const|function|return)$/;
const TOKEN = /(\/\/.*$)|("[^"]*"|`[^`]*`)|(\b\d*\.?\d+\b)|([A-Za-z_]\w*)|(\s+)|(.)/g;

const DARK = { comment: "#8a90aa", str: "#ffb57a", num: "#8ef0b0", kw: "#ff86e0", fn: "#9cc2ff", id: "#d6e4ff", other: "#e8ecf8", lineNo: "#6b7190", caret: "#ffd166" };
export const LIGHT = { comment: "#9aa0a8", str: "#c2541b", num: "#0a8a4a", kw: "#b3008f", fn: "#1f5fd1", id: "#2b3138", other: "#4a5058", lineNo: "#b8bcc4", caret: "#e0a000" };
type Palette = typeof DARK;

export const CodeLine: React.FC<{ line: string; p: Palette }> = ({ line, p }) => {
  const parts: React.ReactNode[] = [];
  let m: RegExpExecArray | null;
  let i = 0;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(line))) {
    const [t, comment, str, num, ident] = m;
    const next = line[TOKEN.lastIndex];
    const color = comment ? p.comment : str ? p.str : num ? p.num : ident ? (KEYWORDS.test(ident) ? p.kw : next === "(" ? p.fn : p.id) : p.other;
    parts.push(<span key={i++} style={{ color, fontWeight: ident && KEYWORDS.test(ident) ? 700 : 400 }}>{t}</span>);
  }
  return <>{parts}</>;
};

const LINE_H = 80;
const LINES = BEAT_CODE.split("\n");
const lineOf = (needle: string) => LINES.findIndex((l) => l.startsWith(needle));
const closeAfter = (start: number) => LINES.findIndex((l, i) => i > start && l === "}");

const BLOCKS = [
  { from: lineOf("function piano"), to: closeAfter(lineOf("function piano")), cycle: 0 },
  { from: lineOf("function kick()"), to: closeAfter(lineOf("function clap()")), cycle: 4 },
  { from: lineOf("function synthLead"), to: closeAfter(lineOf("function synthLead")), cycle: 8 },
].map((b) => {
  const lines = LINES.slice(b.from, b.to + 1);
  const total = lines.reduce((n, l) => n + l.trimStart().length + 1, 0);
  const start = b.cycle * FRAMES_PER_CYCLE + 4;
  return { ...b, total, start, end: start + 4 * FRAMES_PER_CYCLE - 30 };
});

type Row = { num: number; text: string; cursor: boolean };

const layout = (frame: number) => {
  const rows: Row[] = [];
  let cursorRow = 0;
  let typing = false;
  LINES.forEach((line, i) => {
    const block = BLOCKS.find((b) => i >= b.from && i <= b.to);
    if (!block) {
      rows.push({ num: i + 1, text: line, cursor: false });
      return;
    }
    if (frame < block.start) return;
    const typed = Math.floor(interpolate(frame, [block.start, block.end], [0, block.total], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
    let before = 0;
    for (let k = block.from; k < i; k++) before += LINES[k].trimStart().length + 1;
    const left = typed - before;
    if (left < 0) return;
    const indent = line.length - line.trimStart().length;
    const done = left >= line.trimStart().length + 1 || (i === block.to && left >= line.trimStart().length);
    const isCursor = !done || (i === block.to && frame < block.end + 1);
    if (frame >= block.start && frame <= block.end + 40 && (isCursor || (done && i === block.to))) {
      cursorRow = rows.length;
      typing = frame <= block.end;
    }
    rows.push({ num: i + 1, text: line.slice(0, indent + Math.min(left, line.trimStart().length)), cursor: !done && frame <= block.end });
  });
  return { rows, cursorRow, typing };
};

const scrollFor = (frame: number, cursorY: number) => cursorY - layout(frame).cursorRow * LINE_H;

const Code: React.FC<{ light?: boolean }> = ({ light }) => {
  const p = light ? LIGHT : DARK;
  const frame = useCurrentFrame();
  const { height } = useVideoConfig();
  const cursorY = height > 1200 ? 420 : 330;
  const { rows } = layout(frame);
  const blockStart = BLOCKS.map((b) => b.start).filter((s) => s > 0 && frame >= s && frame < s + 16)[0];
  const y = blockStart
    ? interpolate(frame, [blockStart, blockStart + 16], [scrollFor(blockStart - 1, cursorY), scrollFor(blockStart + 16, cursorY)], { easing: Easing.inOut(Easing.cubic) })
    : scrollFor(frame, cursorY);
  const caretOn = Math.floor(frame / 8) % 2 === 0;
  return (
    <AbsoluteFill style={{ transform: `translateY(${y}px)`, padding: "0 0 0 26px", fontFamily: "Menlo, monospace", fontSize: 46, whiteSpace: "pre", textShadow: light ? "none" : "0 0 10px rgba(150,180,255,0.55), 0 0 2px rgba(255,255,255,0.35)" }}>
      {rows.map((r) => (
        <div key={r.num} style={{ height: LINE_H, lineHeight: `${LINE_H}px`, display: "flex" }}>
          <span style={{ width: 92, color: p.lineNo, textAlign: "right", marginRight: 30 }}>{r.num}</span>
          <CodeLine line={r.text} p={p} />
          {r.cursor ? <span style={{ width: 6, height: 54, marginTop: 13, background: caretOn ? p.caret : "transparent", boxShadow: caretOn && !light ? `0 0 12px ${p.caret}` : "none" }} /> : null}
        </div>
      ))}
    </AbsoluteFill>
  );
};

const HEAD_SIZE = 0.86;

const Head: React.FC<{ light?: boolean }> = ({ light }) => {
  const frame = Math.floor(useCurrentFrame() / 2) * 2;
  const { width, height } = useVideoConfig();
  const PX = height / (2 * 10 * Math.tan((30 / 2) * (Math.PI / 180)));
  const S = height / 1920;
  const wide = width > height;
  const CHIN_Y = height * (wide ? 0.78 : 0.71);
  const cycle = frame / FRAMES_PER_CYCLE;
  const sec = sectionOf(Math.floor(cycle));
  const beat = cycle * 4;

  const kick = ageSince(kickSteps, frame);
  const snare = ageSince(snareSteps, frame);
  const k = Math.exp(-kick.age / 4);
  const s = Math.exp(-snare.age / 5);
  const side = snare.index % 2 ? 1 : -1;

  const hookIn = interpolate(cycle, [7.6, 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const grooveIn = interpolate(cycle, [3.8, 4], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const sway = Math.sin((beat * Math.PI) / 2);
  const read = Math.sin(frame / 37) * 0.08 + Math.sin(frame / 13) * 0.025;
  const introNod = sec === "intro" ? Math.abs(Math.sin(beat * Math.PI)) : 0;
  const pitch = 0.05 + 0.06 * introNod + grooveIn * (0.14 * k + 0.04 * s) + hookIn * 0.06 * k;
  const yaw = read + sway * (sec === "intro" ? 0.05 : 0.1 + hookIn * 0.12);
  const roll = -sway * (sec === "intro" ? 0.02 : 0.04 + hookIn * 0.05) - grooveIn * side * 0.06 * s;
  const x = S * sway * (sec === "intro" ? 0 : 10 + hookIn * 40);
  const drop = S * (grooveIn * (14 * k + 4 * s) + hookIn * 8 * k + 5 * introNod);
  const squash = grooveIn * 0.03 * k + hookIn * 0.02 * k;
  const glow = 2.5 + 0.15 * Math.sin(frame * 0.9) + 0.3 * k;

  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height} flat camera={{ position: [0, 0, 10], fov: 30 }}>
        {light ? (
          <ClayLights />
        ) : (
          <>
            <ambientLight intensity={0.6} color="#a8b4d6" />
            <directionalLight position={[0, 0.3, 6]} intensity={glow} color="#d6e2ff" />
            <directionalLight position={[-4, 1.5, 3]} intensity={0.45} color="#fff0e0" />
            <directionalLight position={[3.5, 3, -5]} intensity={1.6} color="#ffad66" />
            <directionalLight position={[-3, 2, -5]} intensity={0.7} color="#9f7bff" />
          </>
        )}
        <ClayHead
          x={x / PX}
          y={(height / 2 - CHIN_Y - drop) / PX}
          pitch={pitch}
          yaw={yaw}
          roll={roll}
          squash={squash}
          boil={frame / 2}
          size={HEAD_SIZE * (wide ? 1.05 : 0.81)}
        />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

const Room: React.FC = () => (
  <AbsoluteFill
    style={{
      background:
        "radial-gradient(ellipse 70% 40% at 50% 62%, #3b2c3f 0%, #1d1726 45%, #0d0b12 100%)",
    }}
  >
    <div style={{ position: "absolute", left: "70%", top: "20%", width: 360, height: 360, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(255,170,90,0.35), rgba(255,170,90,0))", filter: "blur(10px)" }} />
    <div style={{ position: "absolute", left: "-11%", top: "47%", width: 420, height: 420, borderRadius: "50%", background: "radial-gradient(closest-side, rgba(150,110,255,0.22), rgba(150,110,255,0))", filter: "blur(12px)" }} />
  </AbsoluteFill>
);

const Screen: React.FC = () => (
  <AbsoluteFill style={{ transform: "perspective(2200px) rotateY(-7deg) rotateX(2deg) scaleX(-1)", transformOrigin: "50% 45%" }}>
    <AbsoluteFill style={{ background: "rgba(40,60,120,0.10)" }} />
    <Code />
  </AbsoluteFill>
);

const Glass: React.FC = () => (
  <AbsoluteFill
    style={{
      background:
        "linear-gradient(115deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0) 32%, rgba(255,255,255,0) 70%, rgba(255,255,255,0.04) 100%), radial-gradient(ellipse 85% 70% at 50% 50%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.55) 100%)",
    }}
  />
);

export const DancingHeadWhite: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#ffffff", overflow: "hidden" }}>
    <AbsoluteFill style={{ opacity: 0.6 }}>
      <Code light />
    </AbsoluteFill>
    <Head light />
  </AbsoluteFill>
);

export const DancingHead: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#0d0b12", overflow: "hidden" }}>
      <Room />
      <Head />
      <Screen />
      <Glass />
    </AbsoluteFill>
  );
};
