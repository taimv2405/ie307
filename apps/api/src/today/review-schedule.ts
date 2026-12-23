import type { CardStatus, ReviewRating, TodayState } from "@ie307/contracts";

/** Days until the next review, by the stage the card has reached. */
const INTERVAL_DAYS = [1, 3, 7, 14, 30, 60];
const KNOWN_STAGE = 4;

const DAY_MS = 24 * 60 * 60 * 1000;

export function addDays(date: string, days: number) {
  return new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);
}

function nextStage(stage: number, rating: ReviewRating) {
  if (rating === "forgot") return 1;
  if (rating === "hard") return Math.max(stage, 1);
  return Math.min(stage + 1, INTERVAL_DAYS.length);
}

export function scheduleReview(
  stage: number,
  rating: ReviewRating,
  date: string,
) {
  const next = nextStage(stage, rating);
  return { stage: next, dueOn: addDays(date, INTERVAL_DAYS[next - 1]) };
}

export function getCardStatus(stage: number): CardStatus {
  if (stage === 0) return "new";
  return stage < KNOWN_STAGE ? "learning" : "known";
}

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
