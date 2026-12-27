import type { CardStatus, ReviewRating } from "./today.js";

/** Days until a word is asked again, by the stage it has reached. */
export const REVIEW_INTERVAL_DAYS = [1, 3, 7, 14, 30, 60] as const;
export const LAST_REVIEW_STAGE = REVIEW_INTERVAL_DAYS.length;
/** From this stage on, a word counts as known. */
export const KNOWN_STAGE = 4;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Works on calendar days, YYYY-MM-DD, so no time zone can shift them. */
export function addDays(dateKey: string, days: number): string {
  return new Date(Date.parse(dateKey) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/** A new word starts at the first stage, so knowing it already skips a step. */
function getNextStage(stage: number, rating: ReviewRating): number {
  const current = Math.max(stage, 1);
  if (rating === "forgot") return 1;
  if (rating === "hard") return current;
  return Math.min(current + 1, LAST_REVIEW_STAGE);
}

export function getCardStatus(stage: number): CardStatus {
  if (stage === 0) return "new";
  return stage < KNOWN_STAGE ? "learning" : "known";
}

/** Where a word stands once it reached this stage on this day. */
export function scheduleStage(stage: number, dateKey: string) {
  return { stage, dueOn: addDays(dateKey, REVIEW_INTERVAL_DAYS[stage - 1]) };
}

export function scheduleReview(
  stage: number,
  rating: ReviewRating,
  dateKey: string,
) {
  return scheduleStage(getNextStage(stage, rating), dateKey);
}
