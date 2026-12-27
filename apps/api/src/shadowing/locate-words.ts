import type { TextSpan } from "@ie307/contracts";

export function locateWords<T extends { text: string }>(
  text: string,
  words: T[],
): (T & TextSpan)[] {
  let cursor = 0;
  return words.flatMap((word) => {
    const start = text.indexOf(word.text, cursor);
    if (start === -1 || word.text === "") return [];
    cursor = start + word.text.length;
    return [{ ...word, start, end: cursor }];
  });
}
