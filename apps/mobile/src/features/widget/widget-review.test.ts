import { createTestCard } from "@/lib/learning/test-card";

import {
  answerCard,
  continueReview,
  getCurrentCard,
  type WidgetAnswer,
  type WidgetReview,
} from "./widget-review";

const refill = createTestCard({ headword: "refill" });
const toGo = createTestCard({ headword: "to go" });
const start = continueReview(null, "1:en", "2026-12-25");

function answerAll(
  answers: [cardId: string, answer: WidgetAnswer][],
  dueCards = [refill, toGo],
) {
  return answers.reduce(
    ({ review }, [cardId, answer]) =>
      answerCard(review, dueCards, cardId, answer),
    { review: start, rating: null } as ReturnType<typeof answerCard>,
  );
}

describe("widget review", () => {
  test("rates a card remembered at once as good", () => {
    const { rating } = answerAll([
      ["refill", "reveal"],
      ["refill", "good"],
    ]);

    expect(rating).toBe("good");
  });

  test("shows a forgotten card again after the others", () => {
    const { review, rating } = answerAll([
      ["refill", "reveal"],
      ["refill", "forgot"],
    ]);

    expect(rating).toBeNull();
    expect(getCurrentCard([refill, toGo], review)).toBe(toGo);
    expect(getCurrentCard([refill], review)).toBe(refill);
  });

  test("keeps the first rating of a card that was forgotten", () => {
    const { rating } = answerAll(
      [
        ["refill", "reveal"],
        ["refill", "forgot"],
        ["refill", "reveal"],
        ["refill", "good"],
      ],
      [refill],
    );

    expect(rating).toBe("forgot");
  });

  test("keeps a card that was hard to remember apart from an easy one", () => {
    const { rating } = answerAll([
      ["refill", "reveal"],
      ["refill", "hard"],
    ]);

    expect(rating).toBe("hard");
  });

  test("ignores a second tap and a tap on an older card", () => {
    const forgotten = answerAll([
      ["refill", "reveal"],
      ["refill", "forgot"],
    ]).review;

    for (const cardId of ["refill", "to go"]) {
      expect(answerCard(forgotten, [refill, toGo], cardId, "good")).toEqual({
        review: forgotten,
        rating: null,
      });
    }
  });

  test("starts over on a new day and for another account", () => {
    const saved: WidgetReview = {
      accountKey: "1:en",
      date: "2026-12-25",
      revealedId: "refill",
      forgottenIds: ["to go"],
    };

    expect(continueReview(saved, "1:en", "2026-12-25")).toBe(saved);
    expect(continueReview(saved, "1:en", "2026-12-26").revealedId).toBeNull();
    expect(continueReview(saved, "2:en", "2026-12-25").forgottenIds).toEqual(
      [],
    );
  });

  test("has nothing to show once no card is due", () => {
    expect(getCurrentCard([], start)).toBeUndefined();
  });
});
