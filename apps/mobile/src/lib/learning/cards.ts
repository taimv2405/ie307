import type { ActivityPhrase, TodayState } from "@ie307/contracts";

import { getNextDay } from "@/lib/today/dates";

import type { LearningCard } from "./types";

/** Newest first. */
export function toLearningCards(
  cards: TodayState["cards"],
  phrases: ActivityPhrase[],
): LearningCard[] {
  const phraseById = new Map(phrases.map((phrase) => [phrase.id, phrase]));

  return cards.flatMap(({ phraseId, status, dueOn }) => {
    const phrase = phraseById.get(phraseId);
    if (!phrase) {
      return [];
    }
    return {
      id: phraseId,
      headword: phrase.text,
      pronunciation: phrase.pronunciation,
      translation: phrase.meaning,
      status,
      dueOn,
      context: {
        ...phrase.example,
        activityId: phrase.activityId,
        readingTitle: phrase.readingTitle,
        isFromChat: phrase.isFromChat,
      },
    };
  });
}

/** The ones that have waited longest come first. */
export function getDueCards(cards: LearningCard[], today: string) {
  return cards
    .filter((card) => card.dueOn <= today)
    .sort((a, b) => a.dueOn.localeCompare(b.dueOn));
}

export function getStreak(
  { days, lastDate }: TodayState["streak"],
  today: string,
) {
  if (lastDate === null) {
    return { reviewedToday: false, pastDays: 0 };
  }
  // A review synced from a time zone further ahead still counts as today.
  if (lastDate >= today) {
    return { reviewedToday: true, pastDays: days - 1 };
  }
  return {
    reviewedToday: false,
    pastDays: getNextDay(lastDate) === today ? days : 0,
  };
}
