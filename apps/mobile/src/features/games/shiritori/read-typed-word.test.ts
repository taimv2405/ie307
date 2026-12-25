import { isJapanese, readTypedWord } from "./read-typed-word";

it.each([
  ["neko", "ねこ"],
  ["Shashin", "しゃしん"],
  ["kitte", "きって"],
  ["  sakura ", "さくら"],
  ["ko-hi-", "こひ"],
  ["猫", "猫"],
  ["コーヒー", "コーヒー"],
])("reads %s as %s", (typed, word) => {
  expect(readTypedWord(typed)).toBe(word);
});

it("waits until the last syllable is complete", () => {
  expect(isJapanese(readTypedWord("nek"))).toBe(false);
  expect(isJapanese(readTypedWord("neko"))).toBe(true);
  expect(isJapanese(readTypedWord(""))).toBe(false);
});
