import type { ShadowedWord, ShadowingScores } from "@ie307/contracts";

export const CLEAR_SCORE = 75;
const LOWEST_WEIGHT = 0.6;
const OTHER_WEIGHT = 0.2;

export function toRelativeScore(accuracy: number, baseline?: number): number {
  return Math.min(100, Math.round((accuracy / (baseline || 100)) * 100));
}

export function scoreSentence(
  words: ShadowedWord[],
  fluency: number,
): ShadowingScores {
  const getLength = (counted: ShadowedWord[]) =>
    counted.reduce((sum, { start, end }) => sum + end - start, 0);
  const heard = words.filter(({ result }) => result !== "missed");
  const heardLength = getLength(heard);
  const squaredLoss =
    heard.reduce(
      (sum, { start, end, score }) => sum + (100 - score) ** 2 * (end - start),
      0,
    ) / heardLength;
  const accuracy = 100 - Math.sqrt(squaredLoss);
  const completeness = (heardLength / getLength(words)) * 100;

  const [lowest, ...others] = [accuracy, fluency, completeness].sort(
    (a, b) => a - b,
  );
  const total =
    lowest * LOWEST_WEIGHT +
    others.reduce((sum, score) => sum + score * OTHER_WEIGHT, 0);
  return {
    total: Math.round(total),
    accuracy: Math.round(accuracy),
    fluency: Math.round(fluency),
    completeness: Math.round(completeness),
  };
}
