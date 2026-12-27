import type { TextSpan } from "@ie307/contracts";

const SENTENCE_END = /[。！？!?\n]/;

/** The sentence around a word, which is all a review card has room for. */
export function cutSentence(
  text: string,
  { start, end }: TextSpan,
): { text: string; span: TextSpan } {
  let from = start;
  while (from > 0 && !SENTENCE_END.test(text[from - 1])) from -= 1;
  while (from < start && /\s/.test(text[from])) from += 1;

  let until = end;
  while (until < text.length && !SENTENCE_END.test(text[until])) until += 1;
  while (until < text.length && /[。！？!?]/.test(text[until])) until += 1;

  return {
    text: text.slice(from, until).trimEnd(),
    span: { start: start - from, end: end - from },
  };
}
