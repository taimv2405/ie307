import { evaluateTranscription } from "./transcription-evaluation.js";

type Evidence = {
  reliable: boolean;
  reasons: string[];
  transcript: string;
  audioIssues?: string[];
  words: {
    position: number;
    word: string;
    missing?: boolean;
    missing_confidence?: number | null;
    mispronounced: boolean;
  }[];
};

export function decideAssessment(reference: string, evidence: Evidence) {
  const content = evaluateTranscription(reference, evidence.transcript);
  const alignmentOnly =
    evidence.reasons.length > 0 &&
    evidence.reasons.every(
      (reason) =>
        reason === "the recording does not match the sentence" ||
        reason.startsWith("not said: "),
    );
  const hasMatch = content.edits.some((edit) => edit.kind === "match");
  const cleanAudio = evidence.audioIssues?.length === 0;
  const mode =
    evidence.reliable && evidence.reasons.length === 0
      ? "full"
      : !evidence.reliable && alignmentOnly && cleanAudio && hasMatch
        ? "partial"
        : "retry";
  return {
    mode,
    content: mode === "retry" ? null : content,
    missingWords:
      mode === "full"
        ? evidence.words
            .filter((word) => word.missing === true)
            .map((word) => ({
              position: word.position,
              word: word.word,
              confidence: word.missing_confidence ?? null,
            }))
        : [],
    allowScores: mode === "full",
  } as const;
}
