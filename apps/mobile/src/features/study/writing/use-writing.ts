import { useEffect, useRef, useState } from "react";

import { judgeStroke, type StrokeVerdict } from "@/lib/kanji/judge-stroke";
import { getKanjiStrokes, type Point } from "@/lib/kanji/strokes";
import { useStudyProgressStore } from "@/lib/study/study-store";

import type { KanjiItem } from "../data";
import {
  addStroke,
  findNextKanji,
  MISSES_BEFORE_HINT,
  NEW_ATTEMPT,
  type WritingMode,
} from "./attempt";
import { getPlayTiming } from "./play-timing";

/** Goes through the kanji of a deck, one paper after the other. */
export function useWriting(deck: readonly KanjiItem[], startId?: string) {
  const writtenIds = useStudyProgressStore((s) => s.writtenIds);
  const { addWritten } = useStudyProgressStore((s) => s.actions);
  const written = new Set(writtenIds);

  // A kanji that was written before does not have to be traced again.
  const getMode = (id: string): WritingMode =>
    written.has(id) ? "recall" : "trace";

  const [paper, setPaper] = useState(() => {
    const id =
      deck.find((item) => item.id === startId)?.id ??
      deck.find((item) => !written.has(item.id))?.id ??
      deck[0].id;
    return { id, mode: getMode(id), round: 0 };
  });
  const [attempt, setAttempt] = useState(NEW_ATTEMPT);
  /** Two quick strokes can come before the screen has changed. */
  const latest = useRef(NEW_ATTEMPT);
  const [isPlaying, setIsPlaying] = useState(false);
  /** The round that made the deck complete. */
  const [lastRound, setLastRound] = useState<number | null>(null);

  const { mode, round } = paper;
  const item = deck.find(({ id }) => id === paper.id) ?? deck[0];
  const strokes = getKanjiStrokes(item.character);
  const isFinished = attempt.done === strokes.length;
  const timing = getPlayTiming(strokes);
  const playMs = timing.total;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setTimeout(() => setIsPlaying(false), playMs);
    return () => clearTimeout(timer);
  }, [isPlaying, playMs]);

  function change(next: typeof NEW_ATTEMPT) {
    latest.current = next;
    setAttempt(next);
  }

  function open(id: string, nextMode = getMode(id)) {
    change(NEW_ATTEMPT);
    setIsPlaying(false);
    setPaper({ id, mode: nextMode, round: round + 1 });
  }

  function write(points: readonly Point[]): StrokeVerdict {
    const verdict = judgeStroke(points, strokes, latest.current.done);
    const next = addStroke(latest.current, verdict);
    change(next);
    if (mode === "recall" && next.done === strokes.length && !next.wasHelped) {
      const missing = deck.filter(({ id }) => !written.has(id));
      if (missing.length === 1 && missing[0] === item) setLastRound(round);
      addWritten(item.id);
    }
    return verdict;
  }

  function togglePlaying() {
    // Whoever looks at it does not write it from memory.
    if (!isPlaying) change({ ...latest.current, wasHelped: true });
    setIsPlaying(!isPlaying);
  }

  return {
    item,
    mode,
    /** Changes with every new sheet of paper. */
    round,
    attempt,
    strokes,
    isFinished,
    isPlaying,
    played: isPlaying ? timing.strokes : null,
    isGuided: mode === "trace" || attempt.missesHere >= MISSES_BEFORE_HINT,
    written,
    writtenCount: deck.filter(({ id }) => written.has(id)).length,
    /** All others were written before, and this one just now. */
    hasCompletedDeck: lastRound === round,
    write,
    togglePlaying,
    open,
    restart: () => open(item.id, mode),
    setMode: (next: WritingMode) => open(item.id, next),
    goOn: () =>
      mode === "trace"
        ? open(item.id, "recall")
        : open(
            findNextKanji(
              deck.map(({ id }) => id),
              item.id,
              written,
            ),
          ),
  };
}
