// usage: npm run reel -- scripts/<name>.json
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const scriptPath = path.resolve(process.argv[2] ?? "");
if (!existsSync(scriptPath)) { console.error("اكتب مسار السكربت: npm run reel -- scripts/x.json"); process.exit(1); }
const brand = JSON.parse(readFileSync(path.join(root, "brand.json"), "utf8"));
const script = JSON.parse(readFileSync(scriptPath, "utf8"));
const slug = script.slug ?? path.basename(scriptPath, ".json");
const build = path.join(root, "public", "build", slug);
mkdirSync(build, { recursive: true });
script.voice ??= brand.voice;
writeFileSync(path.join(build, "script.json"), JSON.stringify(script, null, 1));

const FPS = 30, TRANSITION = 10, GAP = 0.45;
const total = (t) => t.scenes.reduce((a, s) => a + (TRANSITION + Math.ceil((s.duration + GAP) * FPS)) / FPS, 0)
  + (brand.endCardSeconds * FPS + TRANSITION) / FPS;

// 1) الصوت + توقيت الكلمات (مع ضبط السرعة لتبقى المدة بين 20 و40 ثانية)
let rate = script.rate ?? "+0%", timings;
for (let attempt = 0; attempt < 4; attempt++) {
  console.log(`🎙️  توليد الصوت (سرعة ${rate})...`);
  execFileSync("python3", [path.join(root, "tools/tts.py"), path.join(build, "script.json"), build, rate], { stdio: "inherit" });
  timings = JSON.parse(readFileSync(path.join(build, "timings.json"), "utf8"));
  const secs = total(timings);
  console.log(`⏱️  المدة: ${secs.toFixed(1)} ثانية`);
  const pct = parseInt(rate);
  if (secs > brand.maxSeconds && pct < 30) rate = `+${pct + 10}%`;
  else if (secs < brand.minSeconds && pct > -20) rate = `${pct - 10}%`;
  else break;
}
const endCardSeconds = Math.max(brand.endCardSeconds, brand.minSeconds - (total(timings) - brand.endCardSeconds) + 0.1);
if (total(timings) > brand.maxSeconds) console.warn("⚠️  الريل أطول من الحد حتى بعد التسريع — قصّر السكربت.");

// 2) خصائص القالب
const scenes = script.scenes.map((s, i) => {
  const t = timings.scenes[i];
  const cap = (s.caption ?? "").split(/\s+/).filter(Boolean);
  const useCap = cap.length === t.words.length;
  if (s.caption && !useCap) console.warn(`⚠️  مشهد ${i + 1}: عدد كلمات caption لا يطابق الصوت، سأعرض النص المنطوق.`);
  let media;
  if (s.media) {
    const src = path.join(root, "assets", s.media);
    const dst = path.join(build, path.basename(s.media));
    copyFileSync(src, dst);
    media = `build/${slug}/${path.basename(s.media)}`;
  }
  return {
    ...s, media, audio: `build/${slug}/${t.audio}`, duration: t.duration,
    words: t.words.map((w, k) => ({ ...w, display: useCap ? cap[k] : w.text })),
  };
});
const props = { scenes, info: { ...brand.info, ...(script.info ?? {}) }, endCardSeconds };
const propsPath = path.join(build, "props.json");
writeFileSync(propsPath, JSON.stringify(props, null, 1));

// 3) التركيب
const stamp = new Date().toISOString().slice(0, 10);
mkdirSync(path.join(root, "output"), { recursive: true });
const raw = path.join(build, "raw.mp4");
const out = path.join(root, "output", `${stamp}-${slug}.mp4`);
console.log("🎬 تركيب الفيديو...");
execFileSync("npx", ["remotion", "render", "src/index.ts", "Reel", raw, `--props=${propsPath}`, "--crf=18", "--log=warn"],
  { stdio: "inherit", cwd: root });

// 4) ضبط مستوى الصوت + غلاف
console.log("🔊 ضبط الصوت...");
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", raw, "-c:v", "copy", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
  "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out], { stdio: "inherit" });
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", "1.2", "-i", out, "-frames:v", "1", "-q:v", "2",
  out.replace(/\.mp4$/, "-cover.jpg")], { stdio: "inherit" });
writeFileSync(out.replace(/\.mp4$/, "-script.txt"),
  script.scenes.map((s, i) => `${i + 1}) ${s.caption ?? s.say}`).join("\n") + "\n");
console.log(`✅ جاهز: ${path.relative(root, out)}`);
