import type { ReviewRating } from "@ie307/contracts";

import {
  useActivityPhrases,
  useStreakState,
  useToday,
  useTodayDispatch,
} from "@/lib/today";
import { getNextDay, getTodayKey, useTodayKey } from "@/lib/today/dates";

import type { LearningCard } from "./types";

/** Newest first. */
export function useLearningCards(): LearningCard[] {
  const { cards } = useToday();
  const phrases = new Map(
    useActivityPhrases().map((phrase) => [phrase.id, phrase]),
  );

  return cards.flatMap(({ phraseId, status, dueOn }) => {
    const phrase = phrases.get(phraseId);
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
      },
    };
  });
}

/** The ones that have waited longest come first. */
export function useDueCards() {
  const today = useTodayKey();
  return useLearningCards()
    .filter((card) => card.dueOn <= today)
    .sort((a, b) => a.dueOn.localeCompare(b.dueOn));
}

export function useReviewCard() {
  const dispatch = useTodayDispatch();
  return (cardId: string, rating: ReviewRating) =>
    dispatch({
      type: "review",
      phraseId: cardId,
      rating,
      date: getTodayKey(),
    });
}

export function useStreak() {
  const { days, lastDate } = useStreakState();
  const today = useTodayKey();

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
