const MAX_HEARD = 8;

export function joinHeard(segments: readonly string[][]): string[] {
  const spoken = segments.filter((texts) => texts.length > 0);
  if (spoken.length === 0) return [];
  return spoken
    .reduce<string[]>(
      (joined, texts) =>
        joined
          .flatMap((start) => texts.map((text) => ({ start, text })))
          .sort(
            (a, b) =>
              joined.indexOf(a.start) +
              texts.indexOf(a.text) -
              (joined.indexOf(b.start) + texts.indexOf(b.text)),
          )
          .slice(0, MAX_HEARD)
          .map(({ start, text }) => `${start} ${text}`.trim()),
      [""],
    )
    .map((text) => text.slice(0, 200));
}
