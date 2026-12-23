import type { ReviewRating } from "@ie307/contracts";

import { createTestCard } from "@/lib/learning/test-card";

import {
  countOutcomes,
  createReviewSession,
  reviewReducer,
} from "./review-session";

const cards = [
  createTestCard({ headword: "refill" }),
  createTestCard({ headword: "to go" }),
];

function rateAll(ratings: ReviewRating[]) {
  return ratings.reduce(
    (session, rating) => reviewReducer(session, { type: "rate", rating }),
    createReviewSession(cards),
  );
}

describe("review session", () => {
  test("finishes once every card is remembered", () => {
    const session = rateAll(["good", "hard"]);

    expect(session.queue).toEqual([]);
    expect(countOutcomes(session)).toEqual({ forgot: 0, hard: 1, good: 1 });
  });

  test("asks a forgotten card again at the end", () => {
    const session = rateAll(["forgot"]);

    expect(session.queue.map((card) => card.id)).toEqual([
      cards[1].id,
      cards[0].id,
    ]);
  });

  test("keeps the first rating in the summary", () => {
    const session = rateAll(["forgot", "good", "good"]);

    expect(session.queue).toEqual([]);
    expect(countOutcomes(session)).toEqual({ forgot: 1, hard: 0, good: 1 });
  });

  test("hides the answer again for the next card", () => {
    const revealed = reviewReducer(createReviewSession(cards), {
      type: "reveal",
    });

    expect(revealed.revealed).toBe(true);
    expect(
      reviewReducer(revealed, { type: "rate", rating: "good" }).revealed,
    ).toBe(false);
  });
});
