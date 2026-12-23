import { MOCK_CARDS } from "@/lib/learning/mock-data";

import { filterCards } from "./filter-cards";

describe("filterCards", () => {
  test("returns every card by default", () => {
    expect(filterCards(MOCK_CARDS.en, "all", "")).toEqual(MOCK_CARDS.en);
  });

  test("filters by status", () => {
    const known = filterCards(MOCK_CARDS.ja, "known", "");

    expect(known.map((card) => card.headword)).toEqual([
      "出口",
      "辛い",
      "予約",
    ]);
  });

  test("searches the word, its reading and its meaning", () => {
    const search = (query: string) =>
      filterCards(MOCK_CARDS.ja, "all", query).map((card) => card.headword);

    expect(search("切符")).toEqual(["切符"]);
    expect(search("きっぷ")).toEqual(["切符"]);
    expect(search(" LỐI RA ")).toEqual(["出口"]);
  });
});
