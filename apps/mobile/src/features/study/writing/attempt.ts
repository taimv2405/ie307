import type { StrokeVerdict } from "@/lib/kanji/judge-stroke";

/** To follow the strokes, or to write them from memory. */
export const WRITING_MODES = ["trace", "recall"] as const;
export type WritingMode = (typeof WRITING_MODES)[number];

/** So many misses at one stroke, and it is shown. */
export const MISSES_BEFORE_HINT = 2;

export type Attempt = {
  /** How many strokes are on the paper. */
  done: number;
  misses: number;
  /** Since the last stroke that was right. */
  missesHere: number;
  /** A stroke had to be shown, so it was not all from memory. */
  wasHelped: boolean;
  /** What was wrong with the last stroke, if anything. */
  mistake: Exclude<StrokeVerdict, "right"> | null;
};

export const NEW_ATTEMPT: Attempt = {
  done: 0,
  misses: 0,
  missesHere: 0,
  wasHelped: false,
  mistake: null,
};

export function addStroke(attempt: Attempt, verdict: StrokeVerdict): Attempt {
  if (verdict === "right") {
    return {
      ...attempt,
      done: attempt.done + 1,
      missesHere: 0,
      mistake: null,
    };
  }
  const missesHere = attempt.missesHere + 1;
  return {
    ...attempt,
    misses: attempt.misses + 1,
    missesHere,
    wasHelped: attempt.wasHelped || missesHere >= MISSES_BEFORE_HINT,
    mistake: verdict,
  };
}

/** The next kanji that was never written from memory, or just the next one. */
export function findNextKanji(
  ids: readonly string[],
  currentId: string,
  writtenIds: ReadonlySet<string>,
): string {
  const place = ids.indexOf(currentId);
  const others = [...ids.slice(place + 1), ...ids.slice(0, place)];
  return others.find((id) => !writtenIds.has(id)) ?? others[0] ?? currentId;
}
