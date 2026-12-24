// الألوان المسموحة فقط — لا تضف لوناً آخر هنا أبداً
export const C = {
  burgundy: "#660418",
  cream: "#FAE4B4",
  gray: "#E9E6E3",
} as const;

export type Bg = "burgundy" | "cream" | "gray";

// لكل خلفية: لون النص الأساسي، ولون "الحبة" المميزة (خلفيتها ونصها)
export const scheme = (bg: Bg) =>
  bg === "burgundy"
    ? { bg: C.burgundy, ink: C.cream, pillBg: C.cream, pillInk: C.burgundy, line: C.gray, logo: "brand/logo-cream.png" }
    : { bg: bg === "cream" ? C.cream : C.gray, ink: C.burgundy, pillBg: C.burgundy, pillInk: C.cream,
        line: C.burgundy, logo: "brand/logo-burgundy.png" };

export const FONT = "Almarai";
// خط العناوين: رقعة يدوية مجانية (أقرب بديل لأسلوب الكتابة اليدوية)
export const TITLE_FONT = "ArefRuqaaInk";
export const FPS = 30;
export const TRANSITION = 10; // frames
