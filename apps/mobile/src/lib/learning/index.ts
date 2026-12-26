import type { ReviewRating } from "@ie307/contracts";

import { useActivityPhrases, useToday, useTodayDispatch } from "@/lib/today";
import { getTodayKey, useTodayKey } from "@/lib/today/dates";

import {
  getDueCards,
  getStreak,
  getTodayCards,
  toLearningCards,
} from "./cards";
import type { LearningCard } from "./types";

/** Newest first. */
export function useLearningCards(): LearningCard[] {
  return toLearningCards(useToday().cards, useActivityPhrases());
}

/** Everything that can be reviewed now, all new words included. */
export function useDueCards() {
  return getDueCards(useLearningCards(), useTodayKey());
}

/** What is left to do today. */
export function useTodayCards(extraNewWords = 0) {
  return getTodayCards(useLearningCards(), useTodayKey(), extraNewWords);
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
