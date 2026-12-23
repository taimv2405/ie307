import { describe, expect, it } from "vitest";
import { normalizeAssessment } from "./openpronounce.provider.js";

const reference = "Could you say that again?";
const cases = [
  {
    name: "normal",
    transcript: "COULD YOU SAY THAT AGAIN",
    reliable: true,
    score: 85.9,
    wer: 0,
    mode: "full",
  },
  {
    name: "fast",
    transcript: "GOOD YOU STAD AGAIN",
    reliable: false,
    score: 86.1,
    wer: 0.6,
    mode: "partial",
  },
  {
    name: "slow",
    transcript: "COULD YOU SAY THAT OYAIN",
    reliable: true,
    score: 62.1,
    wer: 0.2,
    mode: "full",
  },
  {
    name: "accent",
    transcript: "GOOD YOU SAY THAT OGAIN",
    reliable: true,
    score: 78.5,
    wer: 0.4,
    mode: "full",
  },
  {
    name: "mispronounced",
    transcript: "COULD YOU SIGH AT AGAIN",
    reliable: true,
    score: 67,
    wer: 0.4,
    mode: "full",
  },
  {
    name: "missing",
    transcript: "GOOD YOU SAY OF THE N",
    reliable: true,
    score: 60.8,
    wer: 0.8,
    mode: "full",
  },
] as const;

// Reduced fixtures derived from the six pilot probe outputs, not raw audio tests.
describe("pilot assessment regression", () => {
  it.each(cases)("preserves policy for $name", (fixture) => {
    const result = normalizeAssessment(
      {
        reliable: fixture.reliable,
        reasons: fixture.reliable
          ? []
          : ["the recording does not match the sentence"],
        transcribe: fixture.transcript,
        audio_quality: { issues: [] },
        scores: {
          total: fixture.score,
          accuracy: 70,
          fluency: 70,
          prosodic: 70,
        },
        differences: {
          words:
            fixture.name === "missing"
              ? [
                  {
                    position: 3,
                    word: "that",
                    missing: true,
                    missing_confidence: 0.998,
                    mispronounced: true,
                    phones: [],
                  },
                ]
              : [],
        },
      },
      reference,
    );
    expect(result.assessmentMode).toBe(fixture.mode);
    expect(result.reliable).toBe(fixture.reliable);
    expect(result.content?.wordErrorRate).toBeCloseTo(fixture.wer);
    expect(result.scores?.overall ?? null).toBe(
      fixture.reliable ? fixture.score : null,
    );
    expect(result.missingWords).toEqual(
      fixture.name === "missing"
        ? [{ position: 3, word: "that", confidence: 0.998 }]
        : [],
    );
  });
});
