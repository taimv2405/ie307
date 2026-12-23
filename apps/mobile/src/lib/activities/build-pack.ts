import type { ActivityPhrase } from "./types";

/** Few enough to remember on the way out of the door. */
export const PACK_SIZE = 4;

type PackHistory = {
  /** Headwords the learner already has a card for. */
  collectedHeadwords: ReadonlySet<string>;
  usedPhraseIds: ReadonlySet<string>;
};

/**
 * Picks the phrases to take along: words the learner collected come first, and
 * phrases they already used in real life only fill the remaining places.
 */
export function buildPack(
  phrases: ActivityPhrase[],
  { collectedHeadwords, usedPhraseIds }: PackHistory,
): ActivityPhrase[] {
  function rank(phrase: ActivityPhrase) {
    if (usedPhraseIds.has(phrase.id)) return 2;
    return collectedHeadwords.has(phrase.text) ? 0 : 1;
  }

  return [...phrases].sort((a, b) => rank(a) - rank(b)).slice(0, PACK_SIZE);
}
