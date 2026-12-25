import { splitWords } from "@ie307/contracts";
import { describe, expect, it } from "vitest";

describe("splitWords", () => {
  it.each([
    ['"Hello," she said.', ["Hello", "she", "said"]],
    [
      "I don't know; it’s six o'clock.",
      ["I", "don't", "know", "it’s", "six", "o'clock"],
    ],
    ["one word—word two -- three", ["one", "word", "word", "two", "three"]],
    ["a well-known café", ["a", "well-known", "café"]],
    [
      "At 6 a.m., 3.5 km on the 2nd of May 1968.",
      ["At", "a.m.", "km", "on", "the", "2nd", "of", "May"],
    ],
    ["... — !", []],
  ])("splits %j", (text, expected) => {
    const words = splitWords(text);
    expect(words.map(({ start, end }) => text.slice(start, end))).toEqual(
      expected,
    );
  });
});
