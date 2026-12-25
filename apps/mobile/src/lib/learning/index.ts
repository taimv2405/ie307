import type { ReviewRating } from "@ie307/contracts";

import { useActivityPhrases, useToday, useTodayDispatch } from "@/lib/today";
import { getTodayKey, useTodayKey } from "@/lib/today/dates";

import { getDueCards, getStreak, toLearningCards } from "./cards";
import type { LearningCard } from "./types";

/** Newest first. */
export function useLearningCards(): LearningCard[] {
  return toLearningCards(useToday().cards, useActivityPhrases());
}

/** The ones that have waited longest come first. */
export function useDueCards() {
  return getDueCards(useLearningCards(), useTodayKey());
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
  return getStreak(useToday().streak, useTodayKey());
}
