import { describe, expect, it } from "vitest";
import { normalizeAssessment } from "./openpronounce.provider.js";

const sample = {
  reliable: true,
  reasons: [],
  transcribe: "COULD",
  scores: { total: 78, accuracy: 85.4, fluency: 84.1, prosodic: 81 },
  differences: {
    words: [
      {
        position: 0,
        word: "could",
        mispronounced: false,
        start: 0.12,
        end: 0.3,
        phones: [{ expected: "k", heard: "k", confidence: 0.006 }],
      },
    ],
  },
};

describe("normalizeAssessment", () => {
  it("maps scores and phonemes without inventing confidence scores", () => {
    const result = normalizeAssessment(sample);
    expect(result.scores?.overall).toBe(78);
    expect(result.words[0]?.phonemes).toEqual([
      { expected: "k", heard: "k", confidence: 0.006 },
    ]);
  });

  it("normalizes whitespace in matched, missing and substituted phones", () => {
    const result = normalizeAssessment({
      ...sample,
      differences: {
        words: [
          {
            ...sample.differences.words[0],
            phones: [
              { expected: " k ", heard: "k" },
              { expected: "u", heard: "  " },
              { expected: "eɪ", heard: " aɪ " },
            ],
          },
        ],
      },
    });
    expect(result.words[0]?.phonemes).toEqual([
      { expected: "k", heard: "k" },
      { expected: "u", heard: "" },
      { expected: "eɪ", heard: "aɪ" },
    ]);
  });

  it("suppresses scores and words for unreliable recordings", () => {
    const result = normalizeAssessment({
      ...sample,
      reliable: false,
      reasons: ["recording silent"],
    });
    expect(result.scores).toBeNull();
    expect(result.words).toEqual([]);
    expect(result.reasons).toEqual(["recording silent"]);
  });

  it("rejects malformed upstream responses", () => {
    expect(() => normalizeAssessment({})).toThrow();
  });
});
