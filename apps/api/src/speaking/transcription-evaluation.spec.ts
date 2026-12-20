import { describe, expect, it } from "vitest";
import { evaluateTranscription, tokenize } from "./transcription-evaluation.js";

describe("transcription evaluation", () => {
  it("normalizes case, punctuation and curly apostrophes", () => {
    expect(tokenize("I’d like water!")).toEqual(["i'd", "like", "water"]);
    expect(
      evaluateTranscription(
        "Could you say that again?",
        "COULD YOU SAY THAT AGAIN",
      ).wordErrorRate,
    ).toBe(0);
  });
  it("identifies deletion", () => {
    const result = evaluateTranscription(
      "could you say that again",
      "could you say again",
    );
    expect(result.deletions).toBe(1);
    expect(result.edits).toContainEqual({
      kind: "deletion",
      expected: "that",
      heard: null,
    });
    expect(result.wordErrorRate).toBe(0.2);
  });
  it("identifies substitutions in pilot data", () => {
    const result = evaluateTranscription(
      "could you say that again",
      "could you sigh at again",
    );
    expect(result.substitutions).toBe(2);
    expect(result.wordErrorRate).toBe(0.4);
  });
  it("identifies insertion and allows WER above one", () => {
    expect(
      evaluateTranscription("hello", "hello there friend").wordErrorRate,
    ).toBe(2);
  });
  it("handles empty transcript and undefined WER for empty reference", () => {
    expect(evaluateTranscription("hello world", "").wordErrorRate).toBe(1);
    expect(evaluateTranscription("", "hello").wordErrorRate).toBeNull();
  });
  it("preserves repeated words", () => {
    expect(evaluateTranscription("go go now", "go now").deletions).toBe(1);
  });
});
