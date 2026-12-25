import { useEffect, useEffectEvent } from "react";

export function useTimeUp(endsAt: number | null, onTimeUp: () => void) {
  const run = useEffectEvent(onTimeUp);

  useEffect(() => {
    if (endsAt === null) return;
    const timer = setTimeout(run, Math.max(0, endsAt - Date.now()));
    return () => clearTimeout(timer);
  }, [endsAt]);
}
