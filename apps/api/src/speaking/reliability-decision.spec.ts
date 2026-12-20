import { describe, expect, it } from "vitest";
import { decideAssessment } from "./reliability-decision.js";

const reference = "Could you say that again?";
const base = {
  reliable: true,
  reasons: [],
  transcript: reference,
  audioIssues: [],
  words: [],
};

describe("reliability decision", () => {
  it("allows scores for reliable recordings", () => {
    expect(decideAssessment(reference, base).mode).toBe("full");
  });
  it("returns partial without scores for the fast pilot", () => {
    const result = decideAssessment(reference, {
      ...base,
      reliable: false,
      reasons: ["the recording does not match the sentence"],
      transcript: "GOOD YOU STAD AGAIN",
    });
    expect(result.mode).toBe("partial");
    expect(result.allowScores).toBe(false);
    expect(result.content?.wordErrorRate).toBe(0.6);
  });
  it("does not promote exact transcripts to full", () => {
    expect(
      decideAssessment(reference, {
        ...base,
        reliable: false,
        reasons: ["the recording does not match the sentence"],
      }).allowScores,
    ).toBe(false);
  });
  it("retries completely unrelated content", () => {
    expect(
      decideAssessment(reference, {
        ...base,
        reliable: false,
        reasons: ["not said: could"],
        transcript: "where is the store",
      }).mode,
    ).toBe("retry");
  });
  it("retries poor audio and unknown reasons", () => {
    for (const reasons of [["recording silent"], ["unknown"], []]) {
      expect(
        decideAssessment(reference, { ...base, reliable: false, reasons }).mode,
      ).toBe("retry");
    }
  });
  it("requires explicit clean audio evidence for partial", () => {
    expect(
      decideAssessment(reference, {
        ...base,
        reliable: false,
        reasons: ["the recording does not match the sentence"],
        audioIssues: undefined,
      }).mode,
    ).toBe("retry");
  });
  it("preserves confirmed missing words separately", () => {
    const result = decideAssessment(reference, {
      ...base,
      words: [
        {
          position: 3,
          word: "that",
          missing: true,
          missing_confidence: 0.998,
          mispronounced: true,
        },
      ],
    });
    expect(result.missingWords).toEqual([
      { position: 3, word: "that", confidence: 0.998 },
    ]);
  });
});
