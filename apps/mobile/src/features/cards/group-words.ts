import type { LearningCard } from "@/lib/learning/types";
import { getDaysUntil } from "@/lib/today/dates";

const WORD_GROUPS = ["due", "new", "tomorrow", "week", "later"] as const;
export type WordGroup = (typeof WORD_GROUPS)[number];

function getGroup({ stage, dueOn }: LearningCard, today: string): WordGroup {
  if (stage === 0) return "new";
  const days = getDaysUntil(dueOn, today);
  if (days <= 0) return "due";
  if (days === 1) return "tomorrow";
  return days <= 7 ? "week" : "later";
}

/** By when the words come back, the soonest first. Skips empty groups. */
export function groupWords(cards: LearningCard[], today: string) {
  return WORD_GROUPS.map((group) => {
    const words = cards.filter((card) => getGroup(card, today) === group);
    return {
      group,
      // New words have no date yet, so the latest one saved stays on top.
      cards:
        group === "new"
          ? words
          : words.sort((a, b) => a.dueOn.localeCompare(b.dueOn)),
    };
  }).filter((entry) => entry.cards.length > 0);
}

/** The next day that has reviews, and how many. */
export function getNextReview(cards: LearningCard[], today: string) {
  const days = cards
    .filter(({ stage, dueOn }) => stage > 0 && dueOn > today)
    .map(({ dueOn }) => dueOn)
    .sort();
  const [date] = days;
  return date
    ? { date, count: days.filter((day) => day === date).length }
    : null;
}
