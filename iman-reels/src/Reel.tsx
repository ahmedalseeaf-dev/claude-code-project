import React, { useEffect, useState } from "react";
import {
  AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, continueRender, delayRender,
  interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing,
} from "remotion";
import { C, FONT, FPS, TITLE_FONT, TRANSITION, scheme, Bg } from "./theme";
import { ReelProps, Scene, Word } from "./types";

const GAP = 0.45; // ثواني صمت بعد كل مشهد

// ---------- التوقيت ----------
export const reelLength = (p: ReelProps) => {
  const starts: number[] = [];
  const lens: number[] = [];
  let t = 0;
  for (const s of p.scenes) {
    const len = TRANSITION + Math.ceil((s.duration + GAP) * FPS);
    starts.push(t);
    lens.push(len);
    t += len;
  }
  const end = Math.round(p.endCardSeconds * FPS);
  return { starts, lens, endStart: t, total: t + end + TRANSITION };
};

// ---------- الخطوط ----------
export const useFonts = () => {
  const [handle] = useState(() => delayRender("fonts"));
  useEffect(() => {
    const faces = [400, 700, 800].map(
      (w) => new FontFace(FONT, `url(${staticFile(`fonts/almarai-arabic-${w}-normal.woff2`)})`, { weight: String(w) }),
    );
    faces.push(new FontFace(TITLE_FONT, `url(${staticFile("fonts/aref-ruqaa-ink-arabic-700-normal.woff2")})`, { weight: "700" }));
    for (const w of [700, 800]) {
      faces.push(new FontFace(FONT, `url(${staticFile(`fonts/almarai-latin-${w}-normal.woff2`)})`,
        { weight: String(w), unicodeRange: "U+0000-00FF" }));
    }
    Promise.all(faces.map((f) => f.load()))
      .then((loaded) => { loaded.forEach((f) => document.fonts.add(f)); continueRender(handle); })
      .catch((e) => { console.error(e); continueRender(handle); });
  }, [handle]);
};

// ---------- المكوّن الرئيسي ----------
export const Reel: React.FC<ReelProps> = (props) => {
  useFonts();
  const { starts, lens, endStart } = reelLength(props);
  const n = props.scenes.length;
  return (
    <AbsoluteFill style={{ backgroundColor: C.gray, fontFamily: FONT, direction: "rtl" }}>
      {props.scenes.map((s, i) => (
        <Sequence key={i} from={starts[i]} durationInFrames={lens[i] + TRANSITION}>
          <SceneView scene={s} index={i} count={n} />
          <Sequence from={TRANSITION} layout="none">
            <Audio src={staticFile(s.audio)} />
          </Sequence>
        </Sequence>
      ))}
      <Sequence from={endStart}>
        <EndCard info={props.info} />
      </Sequence>
    </AbsoluteFill>
  );
};

// دخول المشهد: ستارة تنكشف من اليمين لليسار
const Reveal: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, TRANSITION], [100, 0], {
    extrapolateRight: "clamp", easing: Easing.bezier(0.7, 0, 0.3, 1),
  });
  return <AbsoluteFill style={{ clipPath: `inset(0 0 0 ${p}%)` }}>{children}</AbsoluteFill>;
};

// ---------- مشهد ----------
const SceneView: React.FC<{ scene: Scene; index: number; count: number }> = ({ scene, index, count }) => {
  const sc = scheme(scene.bg);
  return (
    <Reveal>
      <AbsoluteFill style={{ backgroundColor: sc.bg }}>
        <Decor bg={scene.bg} />
        <Header bg={scene.bg} index={index} count={count} />
        {scene.layout === "hours" ? (
          <HoursBody scene={scene} />
        ) : scene.layout === "cta" ? (
          <CtaBody scene={scene} />
        ) : (
          <TitleBody scene={scene} big={scene.layout === "hook"} />
        )}
        {scene.media && scene.layout !== "hours" ? <MediaCard src={scene.media} /> : null}
        {!scene.media && (scene.layout === "hook" || scene.layout === "statement") ? <Capsule bg={scene.bg} /> : null}
        <Captions words={scene.words} bg={scene.bg} />
      </AbsoluteFill>
    </Reveal>
  );
};

// زخرفة هادئة: أقواس رفيعة تدور ببطء
const Decor: React.FC<{ bg: Bg }> = ({ bg }) => {
  const f = useCurrentFrame();
  const stroke = bg === "burgundy" ? C.cream : C.burgundy;
  const fill = bg === "burgundy" ? C.cream : bg === "cream" ? C.gray : C.cream;
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <circle cx={1010} cy={1180} r={430} fill={bg === "burgundy" ? "none" : fill} />
        <g transform={`rotate(${f * 0.25} 1010 1180)`}>
          <circle cx={1010} cy={1180} r={500} fill="none" stroke={stroke} strokeWidth={2} strokeDasharray="6 18" />
        </g>
        <line x1={70} y1={1830} x2={1010} y2={1830} stroke={stroke} strokeWidth={2} />
      </svg>
    </AbsoluteFill>
  );
};

const Header: React.FC<{ bg: Bg; index: number; count: number }> = ({ bg, index, count }) => {
  const sc = scheme(bg);
  const num = (k: number) => String(k).padStart(2, "0");
  return (
    <>
      <Img src={staticFile(sc.logo)} style={{ position: "absolute", left: 70, top: 90, width: 270 }} />
      <div style={{
        position: "absolute", right: 80, top: 110, color: sc.ink, fontSize: 34, fontWeight: 700,
        direction: "ltr", letterSpacing: 2,
      }}>
        {num(index + 1)}/{num(count)}
      </div>
    </>
  );
};

// حبة مميزة (ألوان معكوسة)
const Pill: React.FC<{ bg: Bg; children: React.ReactNode; style?: React.CSSProperties }> = ({ bg, children, style }) => {
  const sc = scheme(bg);
  return (
    <span style={{
      background: sc.pillBg, color: sc.pillInk, borderRadius: 22, padding: "0 0.22em 0.06em",
      display: "inline-block", ...style,
    }}>{children}</span>
  );
};

// عنوان يدخل كلمة بكلمة، والكلمة المميزة داخل حبة
const Title: React.FC<{ text: string; highlight?: string; bg: Bg; size: number; delay?: number }> = ({
  text, highlight, bg, size, delay = TRANSITION,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sc = scheme(bg);
  const hl = (highlight ?? "").trim();
  let k = 0;
  return (
    <div style={{ color: sc.ink, fontFamily: TITLE_FONT, fontSize: size * 1.12, fontWeight: 700, lineHeight: 1.45 }}>
      {text.split("\n").map((line, li) => {
        // نجعل العبارة المميزة (حتى لو أكثر من كلمة) قطعة واحدة
        const parts: string[] = [];
        if (hl && line.includes(hl)) {
          const [a, b] = line.split(hl);
          parts.push(...a.trim().split(/\s+/).filter(Boolean), `§${hl}`, ...b.trim().split(/\s+/).filter(Boolean));
        } else parts.push(...line.split(/\s+/).filter(Boolean));
        return (
          <div key={li}>
            {parts.map((w, wi) => {
              const d = delay + k++ * 3;
              const s = spring({ frame: f - d, fps, config: { damping: 14, stiffness: 140 } });
              const isHl = w.startsWith("§");
              const st: React.CSSProperties = {
                display: "inline-block", marginLeft: "0.25em",
                transform: `translateY(${(1 - s) * 50}px) scale(${isHl ? 0.6 + 0.4 * s : 1})`,
                opacity: Math.min(1, s * 1.5),
              };
              return isHl ? (
                <Pill key={wi} bg={bg} style={{ ...st, rotate: "-2deg" }}>{w.slice(1)}</Pill>
              ) : (
                <span key={wi} style={st}>{w}</span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};

// خط منحني يُرسم تحت النص (مثل منشوراتكم)
const Swoosh: React.FC<{ color: string; delay: number; width?: number }> = ({ color, delay, width = 620 }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [delay, delay + 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <svg width={width} height={40} viewBox="0 0 620 40" style={{ display: "block", marginTop: 10 }}>
      <path d="M612 22 C 440 4, 220 6, 8 30" fill="none" stroke={color} strokeWidth={7} strokeLinecap="round"
        pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} />
    </svg>
  );
};

const Subtitle: React.FC<{ text: string; bg: Bg; delay: number }> = ({ text, bg, delay }) => {
  const f = useCurrentFrame();
  const sc = scheme(bg);
  const o = interpolate(f, [delay, delay + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ marginTop: 34, opacity: o, transform: `translateY(${(1 - o) * 20}px)` }}>
      <div style={{ color: sc.ink, fontSize: 50, fontWeight: 700 }}>{text}</div>
      <Swoosh color={sc.line === C.gray ? C.cream : C.burgundy} delay={delay + 6} />
    </div>
  );
};

const TitleBody: React.FC<{ scene: Scene; big?: boolean }> = ({ scene, big }) => (
  <div style={{ position: "absolute", right: 80, left: 80, top: 360 }}>
    <Title text={scene.title} highlight={scene.highlight} bg={scene.bg} size={big ? 138 : 124} />
    {scene.subtitle ? <Subtitle text={scene.subtitle} bg={scene.bg} delay={TRANSITION + 22} /> : null}
  </div>
);

// ---------- مشهد الدوام: ساعة تلفّ من ٢ إلى ١٠ مع الكلام ----------
const findWord = (words: Word[], needle?: string) =>
  needle ? words.findIndex((w) => w.display.includes(needle)) : -1;

const HoursBody: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sc = scheme(scene.bg);
  const t = (f - TRANSITION) / fps;
  const a = findWord(scene.words, scene.from);
  const b = findWord(scene.words, scene.to);
  const t0 = a >= 0 ? scene.words[a].start : 1;
  const t1 = b >= 0 ? scene.words[b].end : scene.duration - 1;
  const p = interpolate(t, [t0, t1], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic),
  });
  // ٢ = 60°، ١٠ = 300° (اتجاه عقارب الساعة)
  const ang = 60 + 240 * p;
  const R = 230, cx = 540, cy = 1000;
  const pt = (deg: number, r: number) => [cx + r * Math.sin((deg * Math.PI) / 180), cy - r * Math.cos((deg * Math.PI) / 180)];
  const W = R - 72; // نصف قطر شريحة ساعات الدوام
  const [sx, sy] = pt(60, W);
  const [ex, ey] = pt(ang, W);
  const large = ang - 60 > 180 ? 1 : 0;
  const pop = (start: number) => spring({ frame: f - TRANSITION - Math.round(start * fps), fps, config: { damping: 12 } });
  const ar = ["١٢", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩", "١٠", "١١"];
  return (
    <>
      <div style={{ position: "absolute", right: 80, left: 80, top: 360 }}>
        <Title text={scene.title} highlight={scene.highlight} bg={scene.bg} size={124} />
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <circle cx={cx} cy={cy} r={R} fill={C.burgundy} />
        <circle cx={cx} cy={cy} r={R - 14} fill="none" stroke={C.cream} strokeWidth={3} />
        {p > 0 ? (
          <path d={`M ${cx} ${cy} L ${sx} ${sy} A ${W} ${W} 0 ${large} 1 ${ex} ${ey} Z`} fill={C.cream} />
        ) : null}
        {ar.map((d, i) => {
          const [x, y] = pt(i * 30, R - 40);
          const on = i === 2 || i === 10;
          return (
            <text key={i} x={x} y={y + 14} textAnchor="middle" fontFamily={FONT} fontWeight={800}
              fontSize={on ? 42 : 30} fill={on ? C.gray : C.cream}
              stroke={on ? C.burgundy : "none"} strokeWidth={on ? 8 : 0} paintOrder="stroke">{d}</text>
          );
        })}
        <line x1={cx} y1={cy} x2={pt(ang, W - 10)[0]} y2={pt(ang, W - 10)[1]} stroke={C.gray} strokeWidth={14} strokeLinecap="round" />
        <circle cx={cx} cy={cy} r={20} fill={C.gray} />
      </svg>
      {/* بطاقتا الوقت */}
      <div style={{ position: "absolute", top: 1270, left: 80, right: 80, display: "flex", justifyContent: "center", gap: 40, alignItems: "center" }}>
        <TimeCard big={scene.from ?? ""} label={scene.fromLabel ?? ""} s={pop(t0)} />
        <div style={{ color: sc.ink, fontSize: 90, fontWeight: 800, opacity: pop(t0 + 0.4) }}>←</div>
        <TimeCard big={scene.to ?? ""} label={scene.toLabel ?? ""} s={pop(b >= 0 ? scene.words[b].start : t1)} />
      </div>
    </>
  );
};

const TimeCard: React.FC<{ big: string; label: string; s: number }> = ({ big, label, s }) => (
  <div style={{
    background: C.burgundy, color: C.cream, borderRadius: 36, width: 330, padding: "8px 0 18px",
    textAlign: "center", transform: `scale(${s})`, opacity: Math.min(1, s * 1.5),
  }}>
    <div style={{ fontSize: 120, fontWeight: 800, lineHeight: 1.15 }}>{big}</div>
    <div style={{ fontSize: 48, fontWeight: 700, background: C.cream, color: C.burgundy, margin: "0 40px", borderRadius: 18 }}>{label}</div>
  </div>
);

// ---------- مشهد الدعوة ----------
const CtaBody: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sc = scheme(scene.bg);
  const s = spring({ frame: f - TRANSITION - 4, fps, config: { damping: 10 } });
  const bob = Math.sin((f / fps) * 3) * 8;
  return (
    <>
      <svg width={260} height={340} viewBox="0 0 260 340" style={{
        position: "absolute", left: 410, top: 360, transform: `translateY(${bob}px) scale(${s})`, transformOrigin: "50% 100%",
      }}>
        <path d="M130 330 C 60 230, 10 170, 10 120 A 120 120 0 0 1 250 120 C 250 170, 200 230, 130 330 Z" fill={C.burgundy} />
        <circle cx={130} cy={120} r={55} fill={C.cream} />
        <rect x={118} y={92} width={24} height={56} rx={4} fill={C.burgundy} />
        <rect x={102} y={108} width={56} height={24} rx={4} fill={C.burgundy} />
      </svg>
      <div style={{ position: "absolute", right: 80, left: 80, top: 760, textAlign: "center" }}>
        <Title text={scene.title} highlight={scene.highlight} bg={scene.bg} size={150} delay={TRANSITION + 8} />
        {scene.subtitle ? (
          <div style={{ display: "flex", justifyContent: "center" }}>
            <Subtitle text={scene.subtitle} bg={scene.bg} delay={TRANSITION + 20} />
          </div>
        ) : null}
      </div>
      <div style={{ display: "none", color: sc.ink }} />
    </>
  );
};

// كبسولة دواء تطفو (من روح الشعار) لملء وسط المشهد
const Capsule: React.FC<{ bg: Bg }> = ({ bg }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - TRANSITION - 12, fps, config: { damping: 12 } });
  const y = Math.sin((f / fps) * 2) * 14;
  const rot = -28 + Math.sin((f / fps) * 1.3) * 4;
  const a = bg === "burgundy" ? C.cream : C.burgundy;
  const b = bg === "burgundy" ? C.gray : C.cream;
  return (
    <svg width={520} height={300} viewBox="0 0 520 300" style={{
      position: "absolute", left: 120, top: 1080, transform: `translateY(${y}px) rotate(${rot}deg) scale(${s})`,
    }}>
      <rect x={20} y={60} width={480} height={180} rx={90} fill={b} stroke={a} strokeWidth={10} />
      <path d="M260 60 H 410 A 90 90 0 0 1 410 240 H 260 Z" fill={a} />
      <rect x={70} y={95} width={120} height={22} rx={11} fill={a} />
    </svg>
  );
};

// ---------- لقطة حقيقية بفلتر عنابي/كريمي ----------
const MediaCard: React.FC<{ src: string }> = ({ src }) => {
  const f = useCurrentFrame();
  const isVideo = /\.(mp4|mov|webm)$/i.test(src);
  const zoom = 1.05 + f * 0.0015;
  const st: React.CSSProperties = {
    width: "100%", height: "100%", objectFit: "cover", filter: "url(#duo)", transform: `scale(${zoom})`,
  };
  return (
    <div style={{
      position: "absolute", left: 80, right: 80, top: 860, height: 560, borderRadius: 40, overflow: "hidden",
      border: `6px solid ${C.burgundy}`,
    }}>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <filter id="duo" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0 0 0 1 0" />
          <feComponentTransfer>
            <feFuncR type="table" tableValues={`${0x66 / 255} ${0xfa / 255}`} />
            <feFuncG type="table" tableValues={`${0x04 / 255} ${0xe4 / 255}`} />
            <feFuncB type="table" tableValues={`${0x18 / 255} ${0xb4 / 255}`} />
          </feComponentTransfer>
        </filter>
      </svg>
      {isVideo ? <OffthreadVideo src={staticFile(src)} muted style={st} /> : <Img src={staticFile(src)} style={st} />}
    </div>
  );
};

// ---------- الترجمة كلمة بكلمة ----------
const chunkWords = (words: Word[]) => {
  const chunks: Word[][] = [];
  let cur: Word[] = [];
  let chars = 0;
  for (const w of words) {
    cur.push(w);
    chars += w.display.length;
    if (cur.length >= 3 || chars >= 16 || /[،,.؟?!:]$/.test(w.display)) {
      chunks.push(cur); cur = []; chars = 0;
    }
  }
  if (cur.length) chunks.push(cur);
  return chunks;
};

const Captions: React.FC<{ words: Word[]; bg: Bg }> = ({ words, bg }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = (f - TRANSITION) / fps;
  if (t < 0 || !words.length) return null;
  const chunks = chunkWords(words);
  let ci = chunks.findIndex((c) => t < c[c.length - 1].end + 0.05);
  if (ci === -1) ci = chunks.length - 1;
  // انتظر حتى بداية أول كلمة في المقطع
  if (t < chunks[ci][0].start - 0.08 && ci > 0) ci -= 1;
  const chunk = chunks[ci];
  const sc = scheme(bg);
  return (
    <div style={{
      position: "absolute", left: 60, right: 60, top: 1560, height: 230, display: "flex",
      flexWrap: "wrap", justifyContent: "center", alignContent: "center", gap: "8px 22px",
    }}>
      {chunk.map((w, i) => {
        const shown = t >= w.start - 0.04;
        // كلمة واحدة فقط مميزة: آخر كلمة بدأت ولم ينتهِ وقتها بعد
        const next = chunk[i + 1];
        const active = shown && (next ? t < next.start - 0.04 : t < w.end + 0.15);
        const s = spring({ frame: f - TRANSITION - Math.round(w.start * fps), fps, config: { damping: 13, stiffness: 180 } });
        const clean = w.display.replace(/[،,.:]+$/, "");
        return (
          <span key={i} style={{
            fontSize: 96, fontWeight: 800, lineHeight: 1.3, borderRadius: 24, padding: "0 18px 6px",
            visibility: shown ? "visible" : "hidden",
            color: active ? sc.pillInk : sc.ink, background: active ? sc.pillBg : "transparent",
            transform: `translateY(${(1 - s) * 26}px) scale(${active ? 1 + 0.06 * s : 1})`,
          }}>{clean}</span>
        );
      })}
    </div>
  );
};

// ---------- خاتمة ثابتة ----------
export const EndCard: React.FC<{ info: ReelProps["info"] }> = ({ info }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - TRANSITION, fps, config: { damping: 14 } });
  const row = (d: number) => {
    const o = interpolate(f, [TRANSITION + d, TRANSITION + d + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return { opacity: o, transform: `translateY(${(1 - o) * 24}px)` };
  };
  return (
    <Reveal>
      <AbsoluteFill style={{ backgroundColor: C.burgundy, alignItems: "center", justifyContent: "center", color: C.cream }}>
        <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
          <rect x={50} y={50} width={980} height={1820} rx={40} fill="none" stroke={C.cream} strokeWidth={3} />
        </svg>
        <Img src={staticFile("brand/logo-cream.png")} style={{ width: 760, transform: `scale(${0.85 + 0.15 * s})`, opacity: Math.min(1, s * 1.4) }} />
        <div style={{ marginTop: 90, textAlign: "center" }}>
          <div style={{ ...row(8), display: "inline-block", background: C.cream, color: C.burgundy, fontSize: 64, fontWeight: 800, borderRadius: 26, padding: "6px 36px 14px" }}>
            {info.hours}
          </div>
          <div style={{ ...row(14), fontSize: 46, fontWeight: 700, marginTop: 44 }}>{info.address}</div>
          <div style={{ ...row(20), fontSize: 72, fontWeight: 800, marginTop: 36, direction: "ltr", letterSpacing: 4, color: C.gray }}>
            {info.phone}
          </div>
        </div>
      </AbsoluteFill>
    </Reveal>
  );
};
