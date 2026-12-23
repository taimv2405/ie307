import type { TFunction } from "i18next";

import { toDateKey } from "@/lib/today/dates";

/** Days scheduled ahead. Opening the app on a new day moves the window on. */
export const REMINDER_DAYS = 7;
export const REMINDER_ID_PREFIX = "study-reminder:";
const MAX_WORDS = 3;

/** The only screens a reminder may open. */
export type ReminderUrl = "/review" | "/";

export function isReminderUrl(value: unknown): value is ReminderUrl {
  return value === "/review" || value === "/";
}

export type ReminderCard = { headword: string; dueOn: string };

export type PlannedReminder = {
  id: string;
  at: Date;
  dueCount: number;
  /** The cards that have waited longest, to name in the text. */
  words: string[];
  url: ReminderUrl;
};

type PlanInput = {
  now: Date;
  /** Minutes after local midnight. */
  minutes: number;
  cards: ReminderCard[];
  days?: number;
};

/**
 * One reminder a day at the chosen time, starting with the next one to come.
 * A day with cards due on or before it opens the review, any other day opens
 * the plan for today.
 */
export function planReminders({
  now,
  minutes,
  cards,
  days = REMINDER_DAYS,
}: PlanInput): PlannedReminder[] {
  const byDueDate = [...cards].sort((a, b) => a.dueOn.localeCompare(b.dueOn));
  const plan: PlannedReminder[] = [];

  for (let offset = 0; plan.length < days; offset++) {
    const at = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + offset,
      Math.floor(minutes / 60),
      minutes % 60,
    );
    if (at <= now) {
      continue;
    }
    const dateKey = toDateKey(at);
    const due = byDueDate.filter((card) => card.dueOn <= dateKey);
    plan.push({
      id: `${REMINDER_ID_PREFIX}${dateKey}`,
      at,
      dueCount: due.length,
      words: due.slice(0, MAX_WORDS).map((card) => card.headword),
      url: due.length > 0 ? "/review" : "/",
    });
  }
  return plan;
}

export type ReminderRequest = {
  id: string;
  at: Date;
  title: string;
  body: string;
  url: ReminderUrl;
};

/** The text is fixed when it is scheduled, in the app's language then. */
export function describeReminder(
  reminder: PlannedReminder,
  t: TFunction,
): ReminderRequest {
  const { id, at, url, dueCount, words } = reminder;
  if (dueCount === 0) {
    return {
      id,
      at,
      url,
      title: t("reminders.idle.title"),
      body: t("reminders.idle.body"),
    };
  }
  return {
    id,
    at,
    url,
    title: t("reminders.due.title", { count: dueCount }),
    body: t("reminders.due.body", { words: words.join(", ") }),
  };
}

/** Whole minutes, rounded up, until the next reminder at `minutes` past midnight. */
export function minutesUntilReminder(now: Date, minutes: number) {
  const [next] = planReminders({ now, minutes, cards: [], days: 1 });
  return next ? Math.ceil((next.at.getTime() - now.getTime()) / 60_000) : 0;
}
