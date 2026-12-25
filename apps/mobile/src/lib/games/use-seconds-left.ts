import { useEffect, useState } from "react";

const TICK_MS = 250;

/** Counts down to a moment, or null when there is none. */
export function useSecondsLeft(endsAt: number | null): number | null {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (endsAt === null) return;
    const update = () => setNow(Date.now());
    const first = setTimeout(update, 0);
    const timer = setInterval(update, TICK_MS);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [endsAt]);

  return endsAt === null ? null : Math.max(0, Math.ceil((endsAt - now) / 1000));
}
