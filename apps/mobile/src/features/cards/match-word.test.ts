import { createTestCard } from "@/lib/learning/test-card";

import { createWordMatcher } from "./match-word";

const words = [
  createTestCard({
    headword: "切符",
    pronunciation: "きっぷ",
    translation: "vé",
  }),
  createTestCard({
    headword: "出口",
    pronunciation: "でぐち",
    translation: "lối ra",
  }),
  createTestCard({
    headword: "コーヒー",
    pronunciation: null,
    translation: "cà phê",
  }),
  createTestCard({
    headword: "話す",
    pronunciation: "はなす",
    translation: "nói",
  }),
];
const find = (query: string) =>
  words.filter(createWordMatcher(query)).map(({ headword }) => headword);

it.each([
  ["kanji", "切符", ["切符"]],
  ["kana", "きっぷ", ["切符"]],
  ["katakana for a hiragana reading", "デグチ", ["出口"]],
  ["hiragana for a katakana word", "こーひー", ["コーヒー"]],
  ["romaji", "kippu", ["切符"]],
  ["romaji still being typed", "hanas", ["話す"]],
  ["long vowels in romaji", "koohii", ["コーヒー"]],
  ["short vowels in romaji", "kohi", ["コーヒー"]],
  ["the meaning", " LỐI RA ", ["出口"]],
  ["the meaning without accents", "loi ra", ["出口"]],
  ["nothing", "xyz", []],
])("finds a word by %s", (_, query, expected) => {
  expect(find(query)).toEqual(expected);
});
