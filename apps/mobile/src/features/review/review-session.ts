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
  | { type: "start"; cards: LearningCard[] }
  | { type: "reveal" }
  | { type: "rate"; rating: ReviewRating }
  | { type: "open"; card: LearningCard }
  | { type: "dropReviewed"; dueCards: LearningCard[] };

export function createReviewSession(cards: LearningCard[]): ReviewSession {
  return { queue: cards, total: cards.length, revealed: false, outcomes: {} };
}

export function hasReviewedElsewhere(
  { queue }: ReviewSession,
  dueCards: LearningCard[],
) {
  const dueIds = new Set(dueCards.map(({ id }) => id));
  return queue.some(({ id }) => !dueIds.has(id));
}

/** A forgotten card goes to the back of the queue until it is remembered. */
export function reviewReducer(
  session: ReviewSession,
  action: ReviewAction,
): ReviewSession {
  if (action.type === "start") {
    return createReviewSession(action.cards);
  }
  if (action.type === "reveal") {
    return { ...session, revealed: true };
  }

  const [current, ...rest] = session.queue;
  if (action.type === "open") {
    if (current?.id === action.card.id) {
      return session;
    }
    const others = session.queue.filter(({ id }) => id !== action.card.id);
    const queue = [action.card, ...others];
    return {
      ...session,
      queue,
      total: session.total + queue.length - session.queue.length,
      revealed: false,
    };
  }
  if (action.type === "dropReviewed") {
    const dueIds = new Set(action.dueCards.map(({ id }) => id));
    const queue = session.queue.filter(({ id }) => dueIds.has(id));
    return {
      ...session,
      queue,
      total: session.total + queue.length - session.queue.length,
      revealed: session.revealed && queue.at(0)?.id === current?.id,
    };
  }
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
