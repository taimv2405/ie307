import { MOCK_CARDS } from "@/lib/learning/mock-data";

import {
  countOutcomes,
  createReviewSession,
  reviewReducer,
  type ReviewRating,
} from "./review-session";

const cards = MOCK_CARDS.en.slice(0, 2);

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
