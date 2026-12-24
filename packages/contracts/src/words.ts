import type { TextSpan } from "./today.js";

const WORD =
  /(?:\p{L}\.){2,}|[\p{L}\p{M}\p{N}]+(?:['’‑-][\p{L}\p{M}\p{N}]+)*/gu;
const LETTER = /\p{L}/u;

export function splitWords(text: string): TextSpan[] {
  return [...text.matchAll(WORD)]
    .filter(([word]) => LETTER.test(word))
    .map(({ 0: word, index }) => ({ start: index, end: index + word.length }));
}
