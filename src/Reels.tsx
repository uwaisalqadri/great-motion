import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ParkWalk } from "./ParkWalk";
import { CodeLine, FPS, LIGHT } from "./DancingHead";
import { ClayHead, ClayLights } from "./ClayHead";
import { TRIUMPHANT_CODE } from "./triumphant";
import { PABLO_CODE } from "./pablo";
import { JakartaStreet } from "./JakartaWalk";
import { JazzStage, Member, Sax } from "./JazzStage";
import { SWING_CODE } from "./swing";
import { MENACE_CODE } from "./menace";
import { BronxStreet } from "./BronxWalk";

export type Card = { bar: number; text: string };

const barFrames = (bpm: number) => (FPS * 60 * 4) / bpm;
export const framesFor = (bars: number, bpm: number) => Math.round(bars * barFrames(bpm));

const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const fadeOut = (end: number) => (f: number) => interpolate(f, [end - 20, end - 1], [1, 0], CLAMP);

const SAFE_LEFT = 60;
const SAFE_RIGHT = 230;
const INK = "-4px -4px 0 #000, 4px -4px 0 #000, -4px 4px 0 #000, 4px 4px 0 #000, 0 8px 0 #000";

const STRETCH = 1.83;
const SERIF_CARD = 88;
const SERIF: React.CSSProperties = {
  left: 40,
  width: 1000,
  color: "#000",
  fontFamily: "'Apple Garamond', Garamond, Georgia, serif",
  fontWeight: 400,
  letterSpacing: "-0.02em",
  lineHeight: 0.95,
  textShadow: "none",
};

export const Cards: React.FC<{ title?: string; cards: Card[]; bpm: number; serif?: boolean; cardTop?: number; cardH?: number }> = ({ title, cards, bpm, serif, cardTop = 1230, cardH }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const bar = frame / barFrames(bpm);
  const i = cards.filter((c) => c.bar <= bar).length - 1;
  const card = cards[i];
  const pop = card ? spring({ frame: frame - framesFor(card.bar, bpm), fps, config: { damping: 11, stiffness: 220 } }) : 0;
  const box: React.CSSProperties = {
    position: "absolute",
    left: SAFE_LEFT,
    width: width - SAFE_LEFT - SAFE_RIGHT,
    textAlign: "center",
    color: "#fff",
    fontFamily: "'Arial Black', 'Helvetica Neue', Arial, sans-serif",
    fontWeight: 900,
    lineHeight: 1.05,
    whiteSpace: "pre-line",
    textShadow: INK,
    ...(serif ? SERIF : {}),
  };
  return (
    <AbsoluteFill>
      {title && <div style={{ ...box, top: 250, fontSize: 64 }}>{title}</div>}
      {card && (
        <div
          key={i}
          style={{
            ...box,
            top: cardTop,
            ...(cardH ? { height: cardH, display: "flex", flexDirection: "column", justifyContent: "center" } : {}),
            fontSize: serif ? SERIF_CARD : 84,
            transform: `scale(${interpolate(pop, [0, 1], [0.6, 1])})${serif ? ` scaleY(${STRETCH})` : ""}`,
            opacity: Math.min(1, pop * 2),
          }}
        >
          {card.text}
        </div>
      )}
    </AbsoluteFill>
  );
};

const SEE_ME_AGAIN_BPM = 140;
const PARK_FROM_BAR = 22;
export const PARK_REEL_BARS = 16;
export const PARK_REEL_FRAMES = framesFor(PARK_REEL_BARS, SEE_ME_AGAIN_BPM);

const PARK_CARDS: Card[] = [
  { bar: 1.5, text: "snare roll." },
  { bar: 2, text: "hook. organ on." },
  { bar: 4, text: "16 clouds. 1 hall." },
  { bar: 6, text: "22 caps in the sky." },
  { bar: 8, text: "808 + 909 drums. sine 808." },
  { bar: 10, text: "choir chops in Ab major." },
  { bar: 12, text: "Strudel beat. three.js park." },
  { bar: 14, text: "comment PARK for the beat." },
  { bar: 15, text: "1 park. All code." },
];

export const ParkReel: React.FC = () => {
  const end = PARK_REEL_FRAMES;
  return (
    <AbsoluteFill>
      <ParkWalk front step={(FPS * 60) / SEE_ME_AGAIN_BPM} end={-110} />
      <Audio
        src={staticFile("see-me-again.wav")}
        trimBefore={framesFor(PARK_FROM_BAR, SEE_ME_AGAIN_BPM)}
        volume={fadeOut(end)}
      />
      <Cards title={"22 caps, 1 park,\nall code."} cards={PARK_CARDS} bpm={SEE_ME_AGAIN_BPM} />
    </AbsoluteFill>
  );
};

type Shot = Card & { from: number; to: number; focus: number };
type Hits = { kick: number[]; snare: number[] };
type Track = {
  name: string;
  wav: string;
  bpm: number;
  bars: number;
  lines: string[];
  shots: Shot[];
  hits: (c: number) => Hits;
  energy: (now: number) => number;
  hopRate: (c: number) => number;
  spots?: [number, Member][];
  from?: number;
};

const shotsFor = (lines: string[], defs: [number, string, string, string, string?][]): Shot[] =>
  defs.map(([bar, text, fn, focusOn, toFn]) => {
    const from = lines.findIndex((l) => l.startsWith(fn));
    const block = /[({]\s*$/.test(lines[from] ?? "");
    const to = toFn ? lines.findIndex((l) => l.startsWith(toFn)) : block ? lines.findIndex((l, i) => i > from && (l === "}" || l === ")")) : from;
    const focus = lines.findIndex((l, i) => i >= from && l.includes(focusOn));
    if (from < 0 || to < 0 || focus < 0) throw new Error(`no code for ${fn} / ${focusOn}`);
    return { bar, text, from, to, focus };
  });

const roll = Array.from({ length: 12 }, (_, k) => 0.5 + k / 32);
const strutKick = (c: number) => [0, 3, 6, 10, ...(c % 2 ? [15] : [])].map((s) => s / 16 + (s % 4 >= 2 ? 1 / 48 : 0));
const TRI_LINES = TRIUMPHANT_CODE.split("\n");

const TRIUMPHANT: Track = {
  name: "TRIUMPHANT",
  wav: "triumphant.wav",
  bpm: 96,
  bars: 24,
  lines: TRI_LINES,
  shots: shotsFor(TRI_LINES, [
    [0, "piano. Eb major.", "function piano()", '.scale("Eb4:major")'],
    [1, "drawbar organ.", "function organ()", "gm_drawbar_organ"],
    [2, "choir chops.", "function choirChops()", "gm_choir_aahs"],
    [3, "choir pad.", "function choirPad()", "gm_choir_aahs"],
    [4, "drums in. 808 + 909.", "function kick()", "const pattern"],
    [5, "clap + tom fill.", "function clap()", "lt mt ht"],
    [7, "white noise riser.", "function riser()", 's("white")'],
    [8, "8 hats a bar, swung.", "function hats()", "hh*8"],
    [10, "sine 808 bass.", "function bass808()", '.s("sine")'],
    [12, "4 chords. IV V iii vi.", "const prog", "const prog"],
    [14, "piano swung too.", "function piano()", ".swingBy"],
    [16, "1 line arranges the drums.", "const grooveA", "const grooveA"],
    [18, "anthem: 20 bars off, then on.", "const halfB", "const halfB"],
    [19.5, "snare roll.", "function snareRoll()", "sd*32"],
    [20, "now triplets.", "function kickB()", "const pattern"],
    [21, "12 hats a bar.", "function hatsB()", "hh*12"],
    [22, "2 claps, 20ms apart.", "function clapB()", ".late(.008)"],
    [23, "comment CODE\nfor the beat.", "stack(", "// triplet anthem"],
  ]),
  hits: (c) =>
    c < 4
      ? { kick: [], snare: [] }
      : c < 19
        ? { kick: strutKick(c), snare: [0.25, 0.75] }
        : c === 19
          ? { kick: strutKick(c).filter((x) => x < 0.5), snare: [0.25, ...roll] }
          : { kick: [0, 5 / 12, 6 / 12, 10 / 12], snare: [0.25, 0.75, ...(c % 2 ? [11 / 12] : [])] },
  energy: (now) => interpolate(now, [19.9, 20], [0, 1], CLAMP),
  hopRate: () => 1,
};

const PABLO_LINES = PABLO_CODE.split("\n");

const PABLO: Track = {
  name: "PABLO PICASSO",
  wav: "pablo-picasso.wav",
  bpm: 72,
  bars: 18,
  lines: PABLO_LINES,
  shots: shotsFor(PABLO_LINES, [
    [0, "choir chops. Db major.", "function choirChops()", '.scale("Db4:major")'],
    [1, "drawbar organ + piano.", "function organ()", "gm_drawbar_organ"],
    [2, "slow drums. 808 + 909.", "function kick()", '"bd ~ ~ ~'],
    [3, "4 hats a bar.", "function hats()", "hh*4"],
    [4, "sine 808, 1.6s decay.", "function bass808()", ".decay(1.6)"],
    [5, "white noise riser.", "function riser()", 's("white")'],
    [5.5, "snare roll.", "function snareRoll()", "sd*32"],
    [6, "double-time drums.", "function kickFast()", "]*2"],
    [7, "16 hats a bar.", "function hatsFast()", "hh*16"],
    [8, "saw lead, 4-bar melody.", "function synthLead()", "sawtooth"],
    [10, "808 jumps an octave.", "function bass808Fast()", 'n("[0'],
    [12, "6 lines arrange the song.", "const silence", "const fastOn", "const finalOn"],
    [14, "still 72 bpm. drums doubled.", "setcps", "setcps"],
    [16, "comment CODE\nfor the beat.", "stack(", "kickFast()"],
  ]),
  hits: (c) =>
    c >= 2 && c <= 4
      ? { kick: [0, 10 / 16, ...(c % 2 ? [14 / 16] : [])], snare: [0.25, 0.75] }
      : c === 5
        ? { kick: [0], snare: [0.25, ...roll] }
        : c >= 6 && c <= 15
          ? { kick: [0, 3, 10, 13, 16, 19, 26, 29].map((s) => s / 32), snare: [0.125, 0.375, 0.625, 0.875] }
          : { kick: [], snare: [] },
  energy: (now) => interpolate(now, [5.9, 6, 15.9, 16], [0, 1, 1, 0], CLAMP),
  hopRate: (c) => (c >= 6 && c <= 15 ? 2 : 1),
};

const SWING_LINES = SWING_CODE.split("\n");
const swingKick = (c: number) => [0, 7, 10, ...(c % 2 ? [15] : [])].map((s) => s / 16 + (s % 4 >= 2 ? 1 / 48 : 0));

const SWING: Track = {
  name: "SWING GIBBS",
  wav: "swing-gibbs.wav",
  bpm: 85,
  bars: 20,
  lines: SWING_LINES,
  shots: shotsFor(SWING_LINES, [
    [0, "alto sax, tenor an octave down.", "function sax()", "gm_alto_sax"],
    [2, "upright bass + sine sub.", "function bass()", "gm_acoustic_bass"],
    [4, "spang-a-lang ride, 909.", "function ride()", "rd [rd@2 rd]"],
    [6, "ghost notes on the snare.", "function snare()", "sd?"],
    [8, "4-note piano run.", "function piano()", 'note("<[g5'],
    [10, "brass section stabs.", "function horns()", "gm_brass_section"],
    [11, "electric bass fill, every 4th bar.", "function bass()", "gm_electric_bass_finger"],
    [13, "rhodes on the one.", "function rhodes()", "gm_epiano1"],
    [15, "8 parts, up to 11ms late.", "function kick()", ".late("],
    [17, "hi-hat foot on 2 and 4.", "function hihatFoot()", '"~ hh ~ hh"'],
    [18, "comment CODE\nfor the beat.", "stack(", "sax(),"],
  ]),
  hits: (c) => ({ kick: swingKick(c), snare: [0.25, 0.75] }),
  energy: () => 0.5,
  hopRate: () => 1,
  spots: [[0, "hero"], [2, "bass"], [4, "drums"], [8, "piano"], [10, "horn"], [11, "bass"], [13, "piano"], [15, "drums"], [18, "all"]],
};

const MENACE_LINES = MENACE_CODE.split("\n");
const MENACE_KICKS = [[0, 3, 6, 10], [0, 3, 6, 9, 12], [0, 2, 5, 9, 11, 14], [0, 3, 6, 10, 12]].map((k) => k.map((s) => s / 16));

const MENACE: Track = {
  name: "MENACE",
  wav: "menace.wav",
  bpm: 145,
  bars: 36,
  from: 4,
  lines: MENACE_LINES,
  shots: shotsFor(MENACE_LINES, [
    [0, "string stabs, cello under.", "function strings()", "gm_string_ensemble_1"],
    [2, "choir adlibs through a long delay.", "function adlibs()", ".delay(.6)"],
    [3, "drums: 3 beats, then a gap.", "const drums", "const drums"],
    [4, "808 + 909 kick. 145 bpm.", "function kick()", "const pattern"],
    [6, "4 layers on beat 3.", "function snare()", '"~ ~ ~ ~ ~ ~ ~ ~ sd'],
    [8, "808 in Eb harmonic minor.", "function bass808()", "harmonic:minor"],
    [10, "808 slides, 35% of hits.", "function bass808()", ".sometimesBy(.35"],
    [12, "hats in 16ths, with rolls.", "function hats()", "[hh hh hh hh hh hh hh [hh hh]"],
    [14, "909 stomp at half speed.", "function stomp()", ".speed(.55)"],
    [16, "second clap, 10ms late.", "function snare()", ".late(.006)"],
    [18, "rolling snare, random velocity.", "function snare()", "rand.range(.55"],
    [20, "triangle arp enters.", "function highLoop()", '"triangle"'],
    [22, "5 lines arrange the song.", "const drums", "const highLoopOn", "const brassOn"],
    [24, "open hat, every other bar.", "function openHat()", "<~ oh>"],
    [26, "4 kick patterns, 1 per bar.", "function kick()", "const pattern"],
    [28, "choir stacked in 3 octaves.", "function adlibs()", "add(note(12))"],
    [32, "comment CODE\nfor the beat.", "stack(", "kick(),"],
  ]),
  hits: (c) =>
    c < 7 ? { kick: [], snare: [] } : c === 7 ? { kick: MENACE_KICKS[3].filter((x) => x < 0.75), snare: [0.5] } : { kick: MENACE_KICKS[c % 4], snare: [0.5] },
  energy: (now) => interpolate(now, [7.9, 8], [0, 1], CLAMP),
  hopRate: () => 0.5,
};

const trackFrames = (t: Track) => framesFor(t.bars, t.bpm);
export const TRI_REEL_FRAMES = trackFrames(TRIUMPHANT);
export const PABLO_FRAMES = trackFrames(PABLO);
export const SWING_FRAMES = trackFrames(SWING);
export const MENACE_FRAMES = trackFrames(MENACE);

const LINE_H = 52;
const FOCUS_Y = 1123;

const TrackCode: React.FC<{ track: Track }> = ({ track }) => {
  const frame = useCurrentFrame();
  const { shots, lines, bpm } = track;
  const i = Math.max(0, shots.filter((s) => s.bar <= frame / barFrames(bpm)).length - 1);
  const cur = shots[i];
  const prev = shots[Math.max(0, i - 1)];
  const t = interpolate(frame - framesFor(cur.bar, bpm), [0, 12], [0, 1], { ...CLAMP, easing: Easing.inOut(Easing.cubic) });
  const focus = prev.focus + (cur.focus - prev.focus) * t;
  return (
    <AbsoluteFill style={{ display: "block", transform: `translateY(${FOCUS_Y - focus * LINE_H}px)`, fontFamily: "Menlo, monospace", fontSize: 35, whiteSpace: "pre" }}>
      {lines.map((l, n) => (
        <div
          key={n}
          style={{
            height: LINE_H,
            lineHeight: `${LINE_H}px`,
            paddingLeft: 40,
            opacity: n >= cur.from && n <= cur.to ? 1 : 0.22,
            background: n === cur.focus ? `rgba(245,197,66,${0.4 * t})` : undefined,
          }}
        >
          <CodeLine line={l} p={LIGHT} />
        </div>
      ))}
    </AbsoluteFill>
  );
};

const lastHit = (track: Track, now: number, pick: (h: Hits) => number[]) => {
  for (const c of [Math.floor(now), Math.floor(now) - 1]) {
    const past = pick(track.hits(c)).map((f) => c + f).filter((x) => x <= now);
    if (past.length) return { at: Math.max(...past), age: (now - Math.max(...past)) * barFrames(track.bpm) };
  }
  return { at: 0, age: Infinity };
};

const absBar = (track: Track, frame: number) => (track.from ?? 0) + frame / barFrames(track.bpm);

const walkPhase = (track: Track, frame: number) => (frame / ((FPS * 60) / track.bpm)) * Math.PI * track.hopRate(Math.floor(absBar(track, frame)));

const NightLights: React.FC = () => (
  <>
    <hemisphereLight args={["#8a9ad8", "#2a1d18", 0.75]} />
    <directionalLight position={[-4.5, 1.2, 4.5]} intensity={1.7} color="#ffb06a" />
    <directionalLight position={[4.5, 1.5, -3]} intensity={1.1} color="#7f9cff" />
    <directionalLight position={[0, 3, 5]} intensity={0.35} color="#ffffff" />
  </>
);

const CHIN_Y = 884;
const STREET_FADE = "linear-gradient(transparent 0px, #000 80px, #000 630px, transparent 720px)";
const HEAD_SIZE = 0.55;

const TrackHead: React.FC<{ track: Track; walk?: boolean; sax?: boolean; night?: boolean }> = ({ track, walk, sax, night }) => {
  const frame = Math.floor(useCurrentFrame() / 2) * 2;
  const phase = walkPhase(track, frame);
  const hop = walk ? Math.abs(Math.sin(phase)) : 0;
  const land = walk ? Math.pow(1 - hop, 6) : 0;
  const { width, height } = useVideoConfig();
  const PX = height / (2 * 10 * Math.tan((15 * Math.PI) / 180));
  const now = absBar(track, frame);
  const anthem = track.energy(now);
  const kick = lastHit(track, now, (h) => h.kick);
  const snare = lastHit(track, now, (h) => h.snare);
  const k = Math.exp(-kick.age / 4);
  const s = Math.exp(-snare.age / 5);
  const side = Math.floor(snare.at * 2) % 2 ? 1 : -1;
  const sway = Math.sin(now * 2 * Math.PI);
  const read = Math.sin(frame / 37) * 0.08 + Math.sin(frame / 13) * 0.025;
  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height} flat camera={{ position: [0, 0, 10], fov: 30 }}>
        {night ? <NightLights /> : <ClayLights />}
        <ClayHead
          x={(sway * (10 + anthem * 30)) / PX}
          y={(height / 2 - CHIN_Y - (14 * k + 4 * s + anthem * 6 * k) + hop * 55) / PX}
          pitch={0.05 + 0.14 * k + 0.04 * s + anthem * 0.04 * k - hop * 0.04}
          yaw={read + sway * (0.1 + anthem * 0.1)}
          roll={-sway * (0.04 + anthem * 0.04) - side * 0.06 * s + (walk ? Math.cos(phase) * 0.08 : 0)}
          squash={0.03 * k + anthem * 0.02 * k + land * 0.06}
          boil={frame / 2}
          size={HEAD_SIZE}
        >
          {sax && <Sax />}
        </ClayHead>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

type ReelProps = { jakarta?: boolean; jazz?: boolean; bronx?: boolean; music?: boolean };

const BeatReel: React.FC<ReelProps & { track: Track }> = ({ track, jakarta = false, jazz = false, bronx = false, music = true }) => {
  const frame = Math.floor(useCurrentFrame() / 2) * 2;
  const now = frame / barFrames(track.bpm);
  const spot = (track.spots ?? []).filter(([bar]) => bar <= now).pop()?.[1] ?? "all";
  return (
    <AbsoluteFill style={{ backgroundColor: "#ffffff", overflow: "hidden" }}>
      <TrackCode track={track} />
      <AbsoluteFill style={{ background: "linear-gradient(#fff 0px, #fff 975px, rgba(255,255,255,0) 1015px, rgba(255,255,255,0) 1360px, #fff 1450px)" }} />
      {jakarta && (
        <div style={{ position: "absolute", top: 270, left: 0, WebkitMaskImage: STREET_FADE, maskImage: STREET_FADE }}>
          <JakartaStreet hop={Math.abs(Math.sin(walkPhase(track, frame)))} width={1080} height={720} />
        </div>
      )}
      {jazz && (
        <div style={{ position: "absolute", top: 270, left: 0, WebkitMaskImage: STREET_FADE, maskImage: STREET_FADE }}>
          <JazzStage
            now={now}
            k={Math.exp(-lastHit(track, absBar(track, frame), (h) => h.kick).age / 4)}
            s={Math.exp(-lastHit(track, absBar(track, frame), (h) => h.snare).age / 5)}
            spot={spot}
            width={1080}
            height={720}
          />
        </div>
      )}
      {bronx && (
        <div style={{ position: "absolute", top: 270, left: 0, WebkitMaskImage: STREET_FADE, maskImage: STREET_FADE }}>
          <BronxStreet hop={Math.abs(Math.sin(walkPhase(track, frame)))} width={1080} height={720} />
        </div>
      )}
      <TrackHead track={track} walk={jakarta || bronx} sax={jazz} night={bronx} />
      {music && <Audio src={staticFile(track.wav)} trimBefore={framesFor(track.from ?? 0, track.bpm)} volume={fadeOut(trackFrames(track))} />}
      <div style={{ position: "absolute", top: 195, width: "100%", textAlign: "center", fontFamily: "Menlo, monospace", fontSize: 35, lineHeight: `${LINE_H}px`, color: LIGHT.id }}>{track.name}.strudel</div>
      <Cards serif cardTop={1533} cardH={160} cards={track.shots} bpm={track.bpm} />
    </AbsoluteFill>
  );
};

export const TriumphantReel: React.FC<ReelProps> = (p) => <BeatReel track={TRIUMPHANT} {...p} />;
export const PabloReel: React.FC<ReelProps> = (p) => <BeatReel track={PABLO} {...p} />;
export const SwingReel: React.FC<ReelProps> = (p) => <BeatReel track={SWING} {...p} />;
export const MenaceReel: React.FC<ReelProps> = (p) => <BeatReel track={MENACE} {...p} />;
