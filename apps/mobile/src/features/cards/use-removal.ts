import { useEffect, useEffectEvent, useRef, useState } from "react";

import type { LearningCard } from "@/lib/learning/types";
import { useUnsaveWord } from "@/lib/today";

export const UNDO_MS = 5000;

type Removal = { card: LearningCard; endsAt: number };

/** Hides a word at once, but removes it only when there is no way back. */
export function useRemoval() {
  const unsaveWord = useUnsaveWord();
  const [removal, setRemoval] = useState<Removal | null>(null);
  /** Undone or already removed, so leaving must not remove it again. */
  const settledRef = useRef<Removal | null>(null);

  function settle(current: Removal, isRemoved: boolean) {
    if (settledRef.current === current) return;
    settledRef.current = current;
    if (isRemoved) unsaveWord(current.card.id);
  }
  const finish = useEffectEvent((current: Removal) => settle(current, true));

  useEffect(() => {
    if (!removal) return;
    const timer = setTimeout(() => {
      finish(removal);
      setRemoval(null);
    }, UNDO_MS);
    return () => {
      clearTimeout(timer);
      finish(removal);
    };
  }, [removal]);

  return {
    removal,
    remove: (card: LearningCard) => {
      if (removal) settle(removal, true);
      setRemoval({ card, endsAt: Date.now() + UNDO_MS });
    },
    undo: () => {
      if (removal) settle(removal, false);
      setRemoval(null);
    },
  };
}
