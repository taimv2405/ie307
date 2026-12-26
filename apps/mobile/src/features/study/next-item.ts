/** Where a deck opens: the first item still to learn, or simply the first. */
export function findStartId(
  ids: readonly string[],
  learned: ReadonlySet<string>,
): string | undefined {
  return ids.find((id) => !learned.has(id)) ?? ids[0];
}

/**
 * The item after the current one that is still to learn, going back to the
 * start of the deck when needed. Once all are learned, simply the next one.
 */
export function findNextId(
  ids: readonly string[],
  currentId: string,
  learned: ReadonlySet<string>,
): string {
  const after = ids.indexOf(currentId) + 1;
  const others = [...ids.slice(after), ...ids.slice(0, after)].filter(
    (id) => id !== currentId,
  );
  return others.find((id) => !learned.has(id)) ?? others[0] ?? currentId;
}
