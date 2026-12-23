import type { ReviewRating } from "@ie307/contracts";

import type { LearningCard } from "@/lib/learning/types";

export type ReviewSession = {
  queue: LearningCard[];
  total: number;
  revealed: boolean;
  /** First rating of each card, the one that decides when it comes back. */
  outcomes: Record<string, ReviewRating>;
};

export type ReviewAction =
  { type: "reveal" } | { type: "rate"; rating: ReviewRating };

export function createReviewSession(cards: LearningCard[]): ReviewSession {
  return { queue: cards, total: cards.length, revealed: false, outcomes: {} };
}

/** A forgotten card goes to the back of the queue until it is remembered. */
export function reviewReducer(
  session: ReviewSession,
  action: ReviewAction,
): ReviewSession {
  if (action.type === "reveal") {
    return { ...session, revealed: true };
  }

  const [current, ...rest] = session.queue;
  if (!current) {
    return session;
  }

  return {
    ...session,
    queue: action.rating === "forgot" ? [...rest, current] : rest,
    revealed: false,
    outcomes: {
      ...session.outcomes,
      [current.id]: session.outcomes[current.id] ?? action.rating,
    },
  };
}

export function countOutcomes({ outcomes }: ReviewSession) {
  const counts: Record<ReviewRating, number> = { forgot: 0, hard: 0, good: 0 };
  for (const rating of Object.values(outcomes)) {
    counts[rating] += 1;
  }
  return counts;
}
