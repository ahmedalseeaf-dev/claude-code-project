import { Bg } from "./theme";
export type Word = { text: string; display: string; start: number; end: number };
export type Scene = {
  layout: "hook" | "statement" | "hours" | "cta" | "media";
  bg: Bg;
  title: string;
  highlight?: string;
  subtitle?: string;
  from?: string; fromLabel?: string; to?: string; toLabel?: string;
  media?: string; // path under public/
  audio: string;  // path under public/
  duration: number; // seconds of speech
  words: Word[];
};
export type ReelProps = {
  scenes: Scene[];
  info: { hours: string; address: string; phone: string };
  endCardSeconds: number;
};
