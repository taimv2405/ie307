import { addDays, type TodayState } from "@ie307/contracts";

/** Counts the days in a row that end at the latest one. Newest date first. */
export function getLatestRun(dates: string[]): TodayState["streak"] {
  const [lastDate] = dates;
  if (!lastDate) {
    return { days: 0, lastDate: null };
  }
  const gap = dates.findIndex(
    (date, index) => date !== addDays(lastDate, -index),
  );
  return { days: gap === -1 ? dates.length : gap, lastDate };
}
