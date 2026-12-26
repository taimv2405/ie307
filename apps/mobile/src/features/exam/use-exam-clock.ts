import { useEffect, useEffectEvent, useState } from "react";

type ExamClockOptions = {
  /** Time already spent before this screen opened. */
  startSec: number;
  limitSec: number | null;
  running: boolean;
  onTimeUp: () => void;
};

/**
 * Counts by the wall clock: timers stand still while the app is in the
 * background, but the exam goes on.
 */
export function useExamClock({
  startSec,
  limitSec,
  running,
  onTimeUp,
}: ExamClockOptions) {
  const [openedAt] = useState(() => Date.now());
  const [spentSec, setSpentSec] = useState(startSec);

  function getSpentSec() {
    // The clock of the phone can be set back during the exam.
    const sinceOpened = Math.max(0, Date.now() - openedAt);
    const spent = startSec + Math.floor(sinceOpened / 1000);
    return limitSec === null ? spent : Math.min(spent, limitSec);
  }

  const tick = useEffectEvent(() => {
    const spent = getSpentSec();
    setSpentSec(spent);
    if (spent === limitSec) {
      onTimeUp();
    }
  });

  useEffect(() => {
    if (!running || limitSec === null) return;
    const timer = setInterval(() => tick(), 1000);
    return () => clearInterval(timer);
  }, [running, limitSec]);

  return {
    remainingSec: limitSec === null ? null : limitSec - spentSec,
    getSpentSec,
  };
}
