import { useEffect, useRef, useState } from "react";
import { Keyboard } from "react-native";

import { ACT_MS, type IdleAct } from "./components/idle-acts";

/** How long nothing has to happen until the dragon gets bored. */
export const BORED_AFTER_MS = 10_000;

/** At random, but mostly not the same one as last time. */
function actAfter(last: IdleAct | null): IdleAct {
  if (!last) return Math.random() < 0.5 ? "grooming" : "reading";
  const other = last === "grooming" ? "reading" : "grooming";
  return Math.random() < 0.3 ? last : other;
}

/** What the dragon passes its time with while nobody does anything. */
export function useIdleAct(enabled: boolean) {
  const [act, setAct] = useState<IdleAct | null>(null);
  // Counts what people do, because the wait starts over every time.
  const [stirs, setStirs] = useState(0);
  const last = useRef<IdleAct>(null);
  if (!enabled && act) setAct(null);

  useEffect(() => {
    if (!enabled) return;
    const timer = setTimeout(
      () => {
        if (act) return setAct(null);
        // Someone may be typing, which only the keyboard knows.
        if (Keyboard.isVisible()) return setStirs((n) => n + 1);
        last.current = actAfter(last.current);
        setAct(last.current);
      },
      act ? ACT_MS[act] : BORED_AFTER_MS,
    );
    return () => clearTimeout(timer);
  }, [enabled, act, stirs]);

  /** For everything that anyone does. */
  function stir() {
    setAct(null);
    setStirs((n) => n + 1);
  }

  return { act: enabled ? act : null, stir };
}
