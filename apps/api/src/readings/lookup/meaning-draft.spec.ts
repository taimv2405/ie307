import type { DictionaryWord } from "@ie307/contracts";
import { expect, it } from "vitest";
import { type MeaningDraft, readMeaningDraft } from "./meaning-draft.js";

const words = [{ phraseId: "bridge" }, { phraseId: "chopsticks" }].map(
  (word) => word as DictionaryWord,
);

const read = (changes: Partial<MeaningDraft>) =>
  readMeaningDraft(
    {
      entry: 1,
      meaning: "đũa",
      translation: "Tôi ăn bằng đũa.",
      ...changes,
    },
    words,
  );

it.each([
  ["the entry it chose", 1, "chopsticks"],
  ["no entry", null, null],
  ["an entry that is not there", 5, null],
])("takes %s", (_, entry, phraseId) => {
  expect(read({ entry })).toEqual({
    phraseId,
    meaning: "đũa",
    translation: "Tôi ăn bằng đũa.",
  });
});

it.each([
  ["no meaning", { meaning: " " }],
  ["a meaning in Japanese", { meaning: "箸" }],
  ["no translation", { translation: "" }],
  ["a sentence that was not translated", { translation: "箸で食べます。" }],
])("refuses %s", (_, changes) => {
  expect(read(changes)).toBeNull();
});
