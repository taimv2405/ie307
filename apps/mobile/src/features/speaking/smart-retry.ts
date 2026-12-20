import type { SpeakingAssessment } from "@ie307/contracts";

export type RetryStage = "word" | "chunk" | "sentence";
type Word = SpeakingAssessment["words"][number];

export type RetryPlan = {
  word: string;
  chunk: string;
  sentence: string;
  position: number;
};

function priority(word: Word): number {
  if (word.mispronounced) return 3;
  let missing = false;
  for (const phone of word.phonemes) {
    const expected = phone.expected.trim();
    const heard = phone.heard.trim();
    if (expected === heard) continue;
    if (expected && heard) return 2;
    missing = true;
  }
  return missing ? 1 : 0;
}

export function createRetryPlan(
  assessment: SpeakingAssessment,
  sentence: string,
): RetryPlan | null {
  if (!assessment.reliable || !assessment.scores) return null;
  const tokens = sentence.trim().split(/\s+/);
  const normalize = (value: string) =>
    value.toLowerCase().replace(/[^a-z0-9']/g, "");
  const candidates = assessment.words
    .filter(
      (word) =>
        priority(word) > 0 &&
        normalize(word.word) !== "" &&
        normalize(tokens[word.position] ?? "") === normalize(word.word),
    )
    .sort((a, b) => priority(b) - priority(a) || a.position - b.position);
  const target = candidates[0];
  if (!target) return null;
  const start = Math.min(target.position, Math.max(0, tokens.length - 3));
  return {
    word: target.word,
    chunk: tokens.slice(start, start + 3).join(" "),
    sentence,
    position: target.position,
  };
}

export function nextRetryStage(stage: RetryStage): RetryStage | null {
  if (stage === "word") return "chunk";
  if (stage === "chunk") return "sentence";
  return null;
}
