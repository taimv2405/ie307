import type { LearningCard } from "./types";

/** A card for tests, only spell out what the test is about. */
export function createTestCard(card: Partial<LearningCard> = {}): LearningCard {
  return {
    id: card.headword ?? "card",
    headword: "refill",
    pronunciation: "/ˈriːfɪl/",
    translation: "rót thêm",
    status: "new",
    dueOn: "2026-12-23",
    context: {
      text: "Free refills until noon.",
      translation: "Rót thêm miễn phí đến trưa.",
      spans: [{ start: 5, end: 12 }],
      activityId: "coffee",
    },
    ...card,
  };
}
