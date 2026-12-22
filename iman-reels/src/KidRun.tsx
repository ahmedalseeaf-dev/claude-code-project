import React from "react";
import {
  AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile,
  useCurrentFrame, useVideoConfig, Easing,
} from "remotion";
import { C, FONT, FPS } from "./theme";
import { EndCard, useFonts } from "./Reel";
import { Word } from "./types";

export type KidRunProps = {
  clip: string;            // فيديو الصيدلية الحقيقي (داخل public)
  clipRate: number;        // سرعة تشغيل الفيديو (أقل من 1 = تصوير بطيء)
  clipSeconds: number;     // كم ثانية نأخذ من الفيديو الأصلي
  sprites: string[];       // وضعيات الركض المقصوصة
  kidHeight: number;       // طول الطفل على الشاشة بالبكسل
  enterAt: number;         // ثواني (زمن الريل)
  exitAt: number;
  hops: number[];          // لحظات القفز (زمن الريل)
  voice: { audio: string; start: number; words: Word[] }[];
  info: { hours: string; address: string; phone: string };
  endCardSeconds: number;
};

export const kidRunLength = (p: KidRunProps) => {
  const clipFrames = Math.round((p.clipSeconds / p.clipRate) * FPS);
  return { clipFrames, total: clipFrames + Math.round(p.endCardSeconds * FPS) };
};

export const KidRun: React.FC<KidRunProps> = (p) => {
  useFonts();
  const { clipFrames } = kidRunLength(p);
  return (
    <AbsoluteFill style={{ backgroundColor: C.burgundy, fontFamily: FONT, direction: "rtl" }}>
      <Sequence durationInFrames={clipFrames + 12}>
        <OffthreadVideo src={staticFile(p.clip)} playbackRate={p.clipRate} volume={0.35}
          style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        <Kid {...p} />
        <Logo />
        <FootageCaptions voice={p.voice} />
      </Sequence>
      {p.voice.map((v, i) => (
        <Sequence key={i} from={Math.round(v.start * FPS)} layout="none">
          <Audio src={staticFile(v.audio)} />
        </Sequence>
      ))}
      <Sequence from={clipFrames}>
        <EndCard info={p.info} />
      </Sequence>
    </AbsoluteFill>
  );
};

const Logo = () => (
  <div style={{
    position: "absolute", left: 50, top: 70, background: C.cream, borderRadius: 28, padding: "18px 26px",
  }}>
    <Img src={staticFile("brand/logo-burgundy.png")} style={{ width: 230, display: "block" }} />
  </div>
);

// الطفل: دورة ركض من 4 وضعيات + ارتداد + قفزات + ظل ناعم
const Kid: React.FC<KidRunProps> = (p) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  if (t < p.enterAt - 0.1 || t > p.exitAt + 1.2) return null;

  const step = Math.floor(t * 9) % p.sprites.length; // 9 وضعيات بالثانية
  const bob = Math.abs(Math.sin(t * 9 * Math.PI / 2)) * 16;
  let hop = 0;
  for (const h of p.hops) {
    const k = (t - h) / 0.55;
    if (k > 0 && k < 1) hop = Math.max(hop, Math.sin(k * Math.PI) * 150);
  }
  // يدخل من اليمين، يبقى بالوسط والكاميرا تلاحقه، ثم يطلع من اليسار
  const xIn = interpolate(t, [p.enterAt - 0.1, p.enterAt + 0.9], [1150, 470], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic),
  });
  const xOut = interpolate(t, [p.exitAt, p.exitAt + 1.1], [0, -760], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.quad),
  });
  const sway = Math.sin(t * 1.3) * 26;
  const x = xIn + xOut + sway;
  const ground = 1640;
  const y = ground - bob - hop;
  const shadowScale = 1 - (bob + hop) / 400;

  return (
    <AbsoluteFill>
      <div style={{
        position: "absolute", left: x - 150, top: ground - 22, width: 300 * shadowScale, height: 44,
        marginLeft: (300 - 300 * shadowScale) / 2, borderRadius: "50%",
        background: "radial-gradient(ellipse at center, rgba(0,0,0,0.38), rgba(0,0,0,0) 70%)",
        filter: "blur(4px)",
      }} />
      <Img src={staticFile(p.sprites[step])} style={{
        position: "absolute", left: x - p.kidHeight * 0.33, top: y - p.kidHeight, height: p.kidHeight,
        filter: "brightness(1.04) contrast(1.02) drop-shadow(0 6px 8px rgba(0,0,0,0.18))",
      }} />
    </AbsoluteFill>
  );
};

// ترجمة فوق اللقطة: شريط كريمي، والكلمة المنطوقة عنابية
const FootageCaptions: React.FC<{ voice: KidRunProps["voice"] }> = ({ voice }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  const all = voice.flatMap((v) => v.words.map((w) => ({ ...w, start: w.start + v.start, end: w.end + v.start })));
  if (!all.length || t < all[0].start - 0.05) return null;
  const chunks: typeof all[] = [];
  let cur: typeof all = [];
  for (const w of all) {
    if (cur.length && w.start - cur[cur.length - 1].end > 0.35) { chunks.push(cur); cur = []; }
    cur.push(w);
    if (cur.length >= 3 || /[،,.؟?!]$/.test(w.display)) { chunks.push(cur); cur = []; }
  }
  if (cur.length) chunks.push(cur);
  const ci = chunks.findIndex((c) => t < c[c.length - 1].end + 0.25);
  if (ci === -1) return null;
  const chunk = chunks[ci];
  if (t < chunk[0].start - 0.05) return null;
  const s = spring({ frame: f - Math.round(chunk[0].start * fps), fps, config: { damping: 14 } });
  return (
    <div style={{
      position: "absolute", left: 60, right: 60, top: 330, display: "flex", justifyContent: "center",
      transform: `scale(${0.9 + 0.1 * s})`, opacity: Math.min(1, s * 1.4),
    }}>
      <div style={{
        background: C.cream, borderRadius: 34, padding: "10px 26px 18px", display: "flex", flexWrap: "wrap",
        justifyContent: "center", gap: "4px 14px", boxShadow: "0 10px 30px rgba(0,0,0,0.18)",
      }}>
        {chunk.map((w, i) => {
          const shown = t >= w.start - 0.04;
          const next = chunk[i + 1];
          const active = shown && (next ? t < next.start - 0.04 : t < w.end + 0.15);
          return (
            <span key={i} style={{
              fontSize: 88, fontWeight: 800, lineHeight: 1.3, borderRadius: 22, padding: "0 14px 6px",
              display: shown ? "inline-block" : "none",
              color: active ? C.cream : C.burgundy, background: active ? C.burgundy : "transparent",
            }}>{w.display.replace(/[،,.:]+$/, "")}</span>
          );
        })}
      </div>
    </div>
  );
};
