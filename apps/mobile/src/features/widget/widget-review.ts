import type { ReviewRating } from "@ie307/contracts";

import type { LearningCard } from "@/lib/learning/types";

export type WidgetReview = {
  accountKey: string;
  date: string;
  revealedId: string | null;
  forgottenIds: string[];
};

export type WidgetAnswer = "reveal" | ReviewRating;

export function continueReview(
  saved: WidgetReview | null,
  accountKey: string,
  date: string,
): WidgetReview {
  return saved?.accountKey === accountKey && saved.date === date
    ? saved
    : { accountKey, date, revealedId: null, forgottenIds: [] };
}

export function getCurrentCard(
  dueCards: LearningCard[],
  { forgottenIds }: WidgetReview,
) {
  return (
    dueCards.find(({ id }) => !forgottenIds.includes(id)) ??
    forgottenIds
      .map((forgottenId) => dueCards.find(({ id }) => id === forgottenId))
      .find((card) => card !== undefined)
  );
}

export function answerCard(
  review: WidgetReview,
  dueCards: LearningCard[],
  cardId: unknown,
  answer: WidgetAnswer,
): { review: WidgetReview; rating: ReviewRating | null } {
  const card = getCurrentCard(dueCards, review);
  if (!card || card.id !== cardId) {
    return { review, rating: null };
  }
  if (answer === "reveal") {
    return { review: { ...review, revealedId: card.id }, rating: null };
  }
  if (review.revealedId !== card.id) {
    return { review, rating: null };
  }

  const others = review.forgottenIds.filter((id) => id !== card.id);
  if (answer === "forgot") {
    return {
      review: {
        ...review,
        revealedId: null,
        forgottenIds: [...others, card.id],
      },
      rating: null,
    };
  }
  return {
    review: { ...review, revealedId: null, forgottenIds: others },
    rating: review.forgottenIds.includes(card.id) ? "forgot" : answer,
  };
}
