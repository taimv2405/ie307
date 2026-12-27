import type { KanjiStroke } from "@/lib/kanji/strokes";

export type PlayedTiming = { delay: number; duration: number };

const START_MS = 250;
const PAUSE_MS = 180;
/** How long the whole kanji stays before the paper comes back. */
const REST_MS = 900;

/** When each stroke is drawn, one after the other. A long one takes longer. */
export function getPlayTiming(strokes: readonly KanjiStroke[]): {
  strokes: PlayedTiming[];
  total: number;
} {
  let at = START_MS;
  const timing = strokes.map(({ length }) => {
    const duration = Math.round(180 + length * 5);
    const played = { delay: at, duration };
    at += duration + PAUSE_MS;
    return played;
  });
  return { strokes: timing, total: at + REST_MS };
}
