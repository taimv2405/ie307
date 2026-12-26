import { createTestCard } from "@/lib/learning/test-card";

import { getNextReview, groupWords } from "./group-words";

const TODAY = "2026-12-27";
const word = (headword: string, dueOn: string) =>
  createTestCard({ headword, dueOn, status: "learning" });

const cards = [
  createTestCard({ headword: "saved last" }),
  word("in 8 days", "2027-01-04"),
  word("today", TODAY),
  word("in 7 days", "2027-01-03"),
  word("late", "2026-12-20"),
  word("in 2 days", "2026-12-29"),
  word("tomorrow", "2026-12-28"),
  createTestCard({ headword: "saved first" }),
];

it("groups words by when they come back", () => {
  const groups = groupWords(cards, TODAY).map((entry) => [
    entry.group,
    ...entry.cards.map(({ headword }) => headword),
  ]);
  expect(groups).toEqual([
    ["due", "late", "today"],
    ["new", "saved last", "saved first"],
    ["tomorrow", "tomorrow"],
    ["week", "in 2 days", "in 7 days"],
    ["later", "in 8 days"],
  ]);
  expect(groupWords([], TODAY)).toEqual([]);
});

it("finds the next day with reviews", () => {
  expect(getNextReview(cards, TODAY)).toEqual({ date: "2026-12-28", count: 1 });
  expect(getNextReview([createTestCard()], TODAY)).toBeNull();
});
