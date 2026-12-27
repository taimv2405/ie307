import { useEffect, useRef, useState } from "react";

const BUMPS_TO_DIZZY = 10;
export const DIZZY_MS = 4400;

/** Ten bumps and pats on the head and the dragon sees stars for a while. */
export function useDizzySpell() {
  const bumps = useRef(0);
  const [dizzy, setDizzy] = useState(false);

  useEffect(() => {
    if (!dizzy) return;
    const recovery = setTimeout(() => setDizzy(false), DIZZY_MS);
    return () => clearTimeout(recovery);
  }, [dizzy]);

  /** Returns whether this is the one that did it. */
  function countBump() {
    if (dizzy) return false;
    bumps.current += 1;
    if (bumps.current < BUMPS_TO_DIZZY) return false;
    bumps.current = 0;
    setDizzy(true);
    return true;
  }

  return { dizzy, countBump };
}
