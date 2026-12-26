/** One pass through a deck. */
export type Round = {
  /** Also goes through what is already learned. */
  all: boolean;
  /** The cards answered so far, and whether each was known. */
  answers: Readonly<Record<string, boolean>>;
  /** The card on top. Without one, the first that remains. */
  openId?: string;
  /** The cards in another order than the deck has them. */
  order?: readonly string[];
};

export const NEW_ROUND: Round = { all: false, answers: {} };

/** The cards the round still has to show. None left means it is finished. */
export function getRemaining(
  ids: readonly string[],
  { all, answers }: Round,
  learned: ReadonlySet<string>,
): string[] {
  return ids.filter((id) => !(id in answers) && (all || !learned.has(id)));
}

/**
 * The remaining card after the current one, going back to the start of the
 * deck when needed.
 */
export function findNextId(
  ids: readonly string[],
  currentId: string,
  remaining: readonly string[],
): string | undefined {
  const others = remaining.filter((id) => id !== currentId);
  const current = ids.indexOf(currentId);
  return others.find((id) => ids.indexOf(id) > current) ?? others[0];
}

/** Which card of the round this is, such as "3 / 10". */
export function getPosition(
  { answers }: Round,
  currentId: string,
  remaining: readonly string[],
): string {
  const index =
    Object.keys(answers).filter((id) => id !== currentId).length + 1;
  const after = remaining.filter((id) => id !== currentId).length;
  return `${index} / ${index + after}`;
}
