import { createTestCard } from "@/lib/learning/test-card";

import { filterCards } from "./filter-cards";

const ticket = createTestCard({
  headword: "切符",
  pronunciation: "きっぷ",
  translation: "vé",
  status: "learning",
});
const exit = createTestCard({
  headword: "出口",
  pronunciation: "でぐち",
  translation: "lối ra",
  status: "known",
});
const counter = createTestCard({
  headword: "カウンター",
  pronunciation: null,
  translation: "quầy",
});
const cards = [ticket, exit, counter];

describe("filterCards", () => {
  test("returns every card by default", () => {
    expect(filterCards(cards, "all", "")).toEqual(cards);
  });

  test("filters by status", () => {
    expect(filterCards(cards, "known", "")).toEqual([exit]);
  });

  test("searches the word, its reading and its meaning", () => {
    expect(filterCards(cards, "all", "切符")).toEqual([ticket]);
    expect(filterCards(cards, "all", "きっぷ")).toEqual([ticket]);
    expect(filterCards(cards, "all", " LỐI RA ")).toEqual([exit]);
    expect(filterCards(cards, "all", "カウンター")).toEqual([counter]);
  });
});
