import {
  type ChatRoomSummary,
  DAY_OFFSET_MS,
  getDayKey,
  getStreakStatus,
} from "@ie307/contracts";

/** In Vietnam, four hours before the day ends there. */
const REMIND_AT_MS = 20 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export type StreakReminder = {
  at: Date;
  /** The chats in which the learner still has to write by then. */
  rooms: ChatRoomSummary[];
};

const toReminderTime = (day: string) =>
  new Date(Date.parse(day) - DAY_OFFSET_MS + REMIND_AT_MS);

/**
 * For tonight and tomorrow, as far as the phone can know. Opening the app
 * before then plans them again.
 */
export function planStreakReminders(
  rooms: ChatRoomSummary[],
  now: Date,
): StreakReminder[] {
  const today = getDayKey(now);
  const tomorrow = getDayKey(new Date(now.getTime() + DAY_MS));
  const active = rooms.filter(({ status }) => status === "active");

  return [
    {
      at: toReminderTime(today),
      rooms: active.filter(({ streak }) => {
        const { days, waitsFor } = getStreakStatus(streak, today);
        return days > 0 && (waitsFor === "me" || waitsFor === "both");
      }),
    },
    {
      at: toReminderTime(tomorrow),
      rooms: active.filter(({ streak }) => streak.lastDay === today),
    },
  ].filter(({ at, rooms: waiting }) => at > now && waiting.length > 0);
}
