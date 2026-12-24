import { splitWords } from "@ie307/contracts";
import { describe, expect, it } from "vitest";
import {
  type PhraseDraft,
  readPhraseDraft,
  toPhraseSpans,
} from "./phrase-draft.js";

const SENTENCE = "Linh picked one up at random.";
const words = splitWords(SENTENCE);

function draft(changes: Partial<PhraseDraft> = {}): PhraseDraft {
  return {
    headword: "pick up",
    wordNumbers: [3, 1],
    isName: false,
    pronunciation: "pɪk ʌp",
    meaning: "nhặt lên",
    translation: "Linh cầm đại một cuốn lên.",
    ...changes,
  };
}

function highlight(wordNumbers: number[]) {
  const phrase = readPhraseDraft(draft({ wordNumbers }), words.length, 1);
  return (
    phrase &&
    toPhraseSpans(SENTENCE, words, phrase.wordIndexes).map(({ start, end }) =>
      SENTENCE.slice(start, end),
    )
  );
}

describe("reading the answer of a model", () => {
  it.each([
    ["a split phrase", [3, 1], ["picked", "up"]],
    ["neighbouring words", [1, 2, 3], ["picked one up"]],
    ["a repeated number", [1, 1], ["picked"]],
    ["a phrase without the tapped word", [3], null],
    ["no words", [], null],
    ["a number outside the sentence", [1, 6], null],
    ["a negative number", [-1, 1], null],
  ])("highlights %s", (_, wordNumbers, expected) => {
    expect(highlight(wordNumbers)).toEqual(expected);
  });
});
