const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
/** Days and weeks change at midnight in Vietnam, which has no summer time. */
const OFFSET_MS = 7 * HOUR_MS;
/** 1970 began on a Thursday. */
const FIRST_MONDAY_MS = 4 * DAY_MS;

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

export function getDayStart(date: Date): Date {
  const local = date.getTime() + OFFSET_MS;
  return new Date(Math.floor(local / DAY_MS) * DAY_MS - OFFSET_MS);
}

/** Midnight before the Monday of that week. */
export function getWeekStart(date: Date): Date {
  const local = date.getTime() + OFFSET_MS - FIRST_MONDAY_MS;
  const week = Math.floor(local / (7 * DAY_MS));
  return new Date(week * 7 * DAY_MS + FIRST_MONDAY_MS - OFFSET_MS);
}

/** Like 2026-12-26. */
export function getDayKey(date: Date): string {
  return new Date(date.getTime() + OFFSET_MS).toISOString().slice(0, 10);
}
