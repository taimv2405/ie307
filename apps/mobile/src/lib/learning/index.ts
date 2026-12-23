import { create } from "zustand";

import { useLearningLanguage } from "./learning-language";
import { MOCK_CARDS, MOCK_READING_COUNT, MOCK_STREAK_DAYS } from "./mock-data";

type ReviewedCardsState = {
  reviewedIds: readonly string[];
  markReviewed: (cardId: string) => void;
};

// Kept in memory only: it stands in for `cards.due_at` until the API exists.
const useReviewedCardsStore = create<ReviewedCardsState>()((set) => ({
  reviewedIds: [],
  markReviewed: (cardId) =>
    set(({ reviewedIds }) =>
      reviewedIds.includes(cardId)
        ? { reviewedIds }
        : { reviewedIds: [...reviewedIds, cardId] },
    ),
}));

export function useLearningCards() {
  return MOCK_CARDS[useLearningLanguage()];
}

export function useDueCards() {
  const cards = useLearningCards();
  const reviewedIds = useReviewedCardsStore((state) => state.reviewedIds);
  return cards.filter((card) => card.isDue && !reviewedIds.includes(card.id));
}

export function useReadingCount() {
  return MOCK_READING_COUNT[useLearningLanguage()];
}

export function useMarkReviewed() {
  return useReviewedCardsStore((state) => state.markReviewed);
}

export function useStreak() {
  const reviewedToday = useReviewedCardsStore(
    (state) => state.reviewedIds.length > 0,
  );
  return {
    reviewedToday,
    pastDays: MOCK_STREAK_DAYS,
    days: MOCK_STREAK_DAYS + (reviewedToday ? 1 : 0),
  };
}
