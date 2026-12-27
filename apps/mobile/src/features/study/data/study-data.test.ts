import { isKana } from "wanakana";

import { getKanjiStrokes } from "@/lib/kanji/strokes";

import { STUDY_BY_LEVEL } from "./index";

const packs = Object.values(STUDY_BY_LEVEL);

function findRepeated(values: string[]) {
  return values.filter((value, index) => values.indexOf(value) !== index);
}

describe("study cards", () => {
  it("has no card twice", () => {
    expect(
      findRepeated(
        packs.flatMap(({ kanji, vocab, grammar }) =>
          [...kanji, ...vocab, ...grammar].map(({ id }) => id),
        ),
      ),
    ).toEqual([]);
    for (const { kanji, vocab, grammar } of packs) {
      expect(findRepeated(kanji.map((item) => item.character))).toEqual([]);
      expect(findRepeated(vocab.map((item) => item.word))).toEqual([]);
      expect(findRepeated(grammar.map((item) => item.pattern))).toEqual([]);
    }
  });

  it("can show how every kanji is written", () => {
    // When this fails: scripts/build-kanji-strokes.mjs
    expect(
      packs
        .flatMap(({ kanji }) => kanji.map(({ character }) => character))
        .filter((character) => getKanjiStrokes(character).length === 0),
    ).toEqual([]);
  });

  it("reads words in kana and uses each kanji in its examples", () => {
    for (const { kanji, vocab } of packs) {
      for (const { character, examples } of kanji) {
        for (const { word, reading } of examples) {
          expect(word).toContain(character);
          expect(isKana(reading)).toBe(true);
        }
      }
      for (const { reading } of vocab) {
        expect(isKana(reading)).toBe(true);
      }
    }
  });
});
