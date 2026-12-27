import { describe, expect, it } from "vitest";
import { locateWords } from "./locate-words.js";

const locate = (text: string, words: string[]) =>
  locateWords(
    text,
    words.map((word) => ({ text: word })),
  ).map(({ start, end }) => [start, end]);

describe("locateWords", () => {
  it("steps over spaces and punctuation, and finds repeated words in order", () => {
    expect(locate(" 「はい、はい」。", ["はい", "はい"])).toEqual([
      [2, 4],
      [5, 7],
    ]);
  });

  it("skips a word that is written differently and goes on", () => {
    expect(locate("3時に行く", ["三時", "に", "行く"])).toEqual([
      [2, 3],
      [3, 5],
    ]);
  });
});
