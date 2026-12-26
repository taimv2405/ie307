import { z } from "zod";
import { dateKeySchema } from "./today.js";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Days change at midnight in Vietnam, wherever the two learners are. */
export const DAY_OFFSET_MS = 7 * 60 * 60 * 1000;

/** Like 2026-12-26. */
export function getDayKey(date: Date): string {
  return new Date(date.getTime() + DAY_OFFSET_MS).toISOString().slice(0, 10);
}

export function getDayBefore(day: string): string {
  return new Date(Date.parse(day) - DAY_MS).toISOString().slice(0, 10);
}

/** The days in a row on which both wrote in a chat. */
export const chatStreakSchema = z.object({
  days: z.number().int().nonnegative(),
  /** The last of those days. */
  lastDay: dateKeySchema.nullable(),
  /** The last day on which the learner, and the partner, wrote at all. */
  myDay: dateKeySchema.nullable(),
  partnerDay: dateKeySchema.nullable(),
});
export type ChatStreak = z.infer<typeof chatStreakSchema>;

export const NO_STREAK: ChatStreak = {
  days: 0,
  lastDay: null,
  myDay: null,
  partnerDay: null,
};

/** The streak after one of them wrote. */
export function addToStreak(
  streak: ChatStreak,
  writer: "me" | "partner",
  day: string,
): ChatStreak {
  const next =
    writer === "me"
      ? { ...streak, myDay: day }
      : { ...streak, partnerDay: day };
  if (next.myDay !== day || next.partnerDay !== day || next.lastDay === day) {
    return next;
  }
  const goesOn = next.lastDay === getDayBefore(day);
  return { ...next, days: goesOn ? next.days + 1 : 1, lastDay: day };
}

export type StreakStatus = {
  /** 0 once a day was missed. */
  days: number;
  /**
   * "done" for today, or who still has to write. "both" also when there is no
   * streak to lose yet.
   */
  waitsFor: "done" | "me" | "partner" | "both";
};

export function getStreakStatus(
  { days, lastDay, myDay, partnerDay }: ChatStreak,
  today: string,
): StreakStatus {
  if (lastDay === today) return { days, waitsFor: "done" };
  const isAlive = lastDay === getDayBefore(today);
  const iWrote = myDay === today;
  const partnerWrote = partnerDay === today;
  return {
    days: isAlive ? days : 0,
    waitsFor: iWrote ? "partner" : partnerWrote ? "me" : "both",
  };
}
