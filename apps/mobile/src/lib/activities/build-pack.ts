import type { ActivityPhrase } from "./types";

/** Few enough to remember on the way out of the door. */
export const PACK_SIZE = 4;

type PackHistory = {
  /** Phrases the learner already has a review card for. */
  learningPhraseIds: ReadonlySet<string>;
  usedPhraseIds: ReadonlySet<string>;
};

/**
 * Picks the phrases to take along: those being learned but never used in real
 * life come first, and those already used only fill the remaining places.
 */
export function buildPack(
  phrases: ActivityPhrase[],
  { learningPhraseIds, usedPhraseIds }: PackHistory,
): ActivityPhrase[] {
  function rank({ id }: ActivityPhrase) {
    if (usedPhraseIds.has(id)) return 2;
    return learningPhraseIds.has(id) ? 0 : 1;
  }

  return [...phrases].sort((a, b) => rank(a) - rank(b)).slice(0, PACK_SIZE);
}
