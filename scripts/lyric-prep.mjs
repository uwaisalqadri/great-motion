import { transcribe } from "@remotion/install-whisper-cpp";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [input, slug] = process.argv.slice(2);
if (!input || !slug) {
  console.error("usage: node scripts/lyric-prep.mjs <audio file> <slug>");
  process.exit(1);
}

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const cache = path.join(os.homedir(), ".cache/whisper-cpp");
const ext = path.extname(input) || ".m4a";
const pub = path.join(root, "public", `${slug}${ext}`);
const wav = path.join(cache, `${slug}.wav`);
const FPS = 30;

fs.copyFileSync(input, pub);
execFileSync("npx", ["remotion", "ffmpeg", "-y", "-loglevel", "error", "-i", pub, "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", wav], { cwd: root, stdio: "inherit" });

const buf = fs.readFileSync(wav);
const data = buf.indexOf("data");
const pcm = new Int16Array(buf.buffer.slice(buf.byteOffset + data + 8, buf.byteOffset + buf.length - ((buf.length - data - 8) % 2)));
const hop = Math.floor(16000 / FPS);
const env = [];
for (let i = 0; i < pcm.length; i += hop) {
  let s = 0;
  const end = Math.min(pcm.length, i + hop);
  for (let k = i; k < end; k++) s += pcm[k] * pcm[k];
  env.push(Math.sqrt(s / Math.max(1, end - i)));
}
const max = Math.max(...env);
const norm = env.map((e) => Math.round((e / max) * 1000) / 1000);
const onsets = norm.flatMap((e, i) => (i && e - norm[i - 1] > 0.12 ? [i] : []));
fs.writeFileSync(path.join(root, "src", `${slug}Env.json`), JSON.stringify({ env: norm, onsets }));

const r = await transcribe({ inputPath: wav, whisperPath: path.join(cache, "whisper.cpp"), whisperCppVersion: "1.5.5", model: "small", language: "id", tokenLevelTimestamps: true });
fs.writeFileSync(path.join(cache, `${slug}.json`), JSON.stringify(r));

const words = r.transcription.map((s) => (s.text.startsWith(" ") ? ` [${(s.offsets.from / 1000).toFixed(1)}]${s.text.trim()}` : s.text)).join("");
console.log(`public/${slug}${ext}  src/${slug}Env.json  ${norm.length} frames (${(norm.length / FPS).toFixed(2)}s)`);
console.log(words);
