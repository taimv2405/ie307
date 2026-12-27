import { getDueCards, getSpokenText, getTodayCards } from "./cards";
import { createTestCard } from "./test-card";
import type { LearningCard } from "./types";

const TODAY = "2026-12-27";
const names = (cards: LearningCard[]) => cards.map(({ headword }) => headword);

function review(headword: string, dueOn: string) {
  return createTestCard({ headword, status: "learning", dueOn });
}
/** Newest first, the way the cards arrive. */
function newWords(count: number, card?: Partial<LearningCard>) {
  return Array.from({ length: count }, (_, index) =>
    createTestCard({ headword: `new${count - index}`, ...card }),
  );
}

describe("getDueCards", () => {
  it("puts the longest waiting reviews first and new words last", () => {
    const cards = [
      ...newWords(2),
      review("today", TODAY),
      review("tomorrow", "2026-12-28"),
      review("late", "2026-12-20"),
    ];
    expect(names(getDueCards(cards, TODAY))).toEqual([
      "late",
      "today",
      "new1",
      "new2",
    ]);
  });
});

describe("getTodayCards", () => {
  it("takes every review but only ten new words", () => {
    const reviews = Array.from({ length: 12 }, (_, index) =>
      review(`review${index}`, TODAY),
    );
    const today = getTodayCards([...newWords(15), ...reviews], TODAY);
    expect(today).toHaveLength(22);
    expect(today.at(-1)?.headword).toBe("new10");
  });

  it("counts the new words learned earlier today", () => {
    const learned = newWords(10, {
      headword: undefined,
      status: "learning",
      stage: 1,
      dueOn: "2026-12-28",
      learnedOn: TODAY,
    });
    const cards = [...newWords(15), ...learned];
    expect(getTodayCards(cards, TODAY)).toEqual([]);
    expect(getTodayCards(cards, TODAY, 10)).toHaveLength(10);
  });
});

it("does not count a word learned again as one of the ten", () => {
  const again = createTestCard({ headword: "again", learnedOn: "2026-12-01" });
  expect(names(getTodayCards([again, ...newWords(12)], TODAY))).toEqual([
    ...Array.from({ length: 10 }, (_, index) => `new${index + 1}`),
    "again",
  ]);
});

it("reads kanji aloud by its kana", () => {
  const word = createTestCard({ headword: "話す", pronunciation: "はなす" });
  expect(getSpokenText(word)).toBe("はなす");
  expect(getSpokenText({ ...word, pronunciation: null })).toBe("話す");
});
