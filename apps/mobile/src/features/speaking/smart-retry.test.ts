import type { SpeakingAssessment } from "@ie307/contracts";

import { createRetryPlan, nextRetryStage } from "./smart-retry";

const sentence = "Could you say that again?";
const assessment: SpeakingAssessment = {
  provider: "openpronounce",
  reliable: true,
  scores: { overall: 72.7, accuracy: 75.1, fluency: 75.4, prosody: 70.3 },
  transcript: "COULD YOU SIGH THAT AGAIN",
  reasons: [],
  words: [
    {
      position: 1,
      word: "you",
      mispronounced: false,
      start: null,
      end: null,
      phonemes: [{ expected: "u", heard: " " }],
    },
    {
      position: 2,
      word: "say",
      mispronounced: false,
      start: null,
      end: null,
      phonemes: [{ expected: "eɪ", heard: "aɪ" }],
    },
  ],
};

it("prioritizes substitution over a missing sound", () => {
  expect(createRetryPlan(assessment, sentence)).toEqual({
    word: "say",
    chunk: "say that again?",
    sentence,
    position: 2,
  });
});

it("prioritizes an explicitly flagged word", () => {
  const words = assessment.words.map((word) => ({
    ...word,
    mispronounced: word.position === 1,
  }));
  expect(createRetryPlan({ ...assessment, words }, sentence)?.word).toBe("you");
});

it("rejects unreliable assessments", () => {
  expect(
    createRetryPlan({ ...assessment, reliable: false }, sentence),
  ).toBeNull();
});

it("rejects mismatched word positions", () => {
  expect(createRetryPlan(assessment, "I like this sentence.")).toBeNull();
});

it("does not recommend matched sounds", () => {
  const words = assessment.words.map((word) => ({
    ...word,
    phonemes: [{ expected: " k ", heard: "k" }],
  }));
  expect(createRetryPlan({ ...assessment, words }, sentence)).toBeNull();
});

it("advances from word to chunk to sentence and then ends", () => {
  expect(nextRetryStage("word")).toBe("chunk");
  expect(nextRetryStage("chunk")).toBe("sentence");
  expect(nextRetryStage("sentence")).toBeNull();
});
