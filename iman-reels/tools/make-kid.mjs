// يبني ريل "الطفل يركض بالصيدلية" من الصوت الجاهز في public/build/kid-run
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const brand = JSON.parse(readFileSync("brand.json", "utf8"));
const script = JSON.parse(readFileSync("scripts/kid-run.json", "utf8"));
const tm = JSON.parse(readFileSync("public/build/kid-run/timings.json", "utf8"));
const rate = 0.72, src = 11.2, out = src / rate;
let t = 0.5;
const voice = tm.scenes.map((s, i) => {
  const cap = (script.scenes[i].caption ?? "").split(/\s+/).filter(Boolean);
  const useCap = cap.length === s.words.length;
  const v = { audio: `build/kid-run/${s.audio}`, start: t,
    words: s.words.map((w, k) => ({ ...w, display: useCap ? cap[k] : w.text })) };
  t += s.duration + 0.45;
  return v;
});
const props = {
  clip: "kid/pharmacy.mp4", clipRate: rate, clipSeconds: src,
  sprites: [0, 1, 2, 3].map((i) => `kid/run-${i}.png`), kidHeight: 500,
  enterAt: 0.4, exitAt: 8.6 / rate, hops: [2.5 / rate, 4.7 / rate],
  voice, info: brand.info, endCardSeconds: Math.max(4, 20.2 - out),
};
writeFileSync("public/build/kid-run/props.json", JSON.stringify(props, null, 1));
const stamp = new Date().toISOString().slice(0, 10);
const raw = "public/build/kid-run/raw.mp4", final = `output/${stamp}-kid-run.mp4`;
execFileSync("npx", ["remotion", "render", "src/index.ts", "KidRun", raw, "--props=public/build/kid-run/props.json", "--crf=18", "--log=error"], { stdio: "inherit" });
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", raw, "-c:v", "copy", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
  "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", final], { stdio: "inherit" });
console.log("✅", final);
