import { hasJapanese, type TextToken } from "@ie307/contracts";

export type SentenceItem =
  | { kind: "word"; token: TextToken; /** Punctuation. */ tail: string }
  | { kind: "text"; start: number; text: string }
  | { kind: "break"; start: number };

/** What must not begin a line. */
const TAIL = /^[、。，．,.!?！？…‥：；:;・~〜」』）)\]】〉》”’"']+/;
const PARTS = /\n|[^\S\n]*\S+|[^\S\n]+/g;

export function getTokenText({ pieces }: TextToken): string {
  return pieces.map(({ text }) => text).join("");
}

export function isWord(token: TextToken): boolean {
  return hasJapanese(getTokenText(token));
}

/** Words that can be tapped, and what stands between them. */
export function toSentenceItems(tokens: TextToken[]): SentenceItem[] {
  const items: SentenceItem[] = [];
  for (const token of tokens) {
    if (isWord(token)) {
      items.push({ kind: "word", token, tail: "" });
      continue;
    }
    const text = getTokenText(token);
    const previous = items.at(-1);
    const tail = previous?.kind === "word" ? (TAIL.exec(text)?.[0] ?? "") : "";
    if (previous?.kind === "word") previous.tail = tail;

    for (const { 0: part, index } of text.slice(tail.length).matchAll(PARTS)) {
      const start = token.start + tail.length + index;
      items.push(
        part === "\n"
          ? { kind: "break", start }
          : { kind: "text", start, text: part },
      );
    }
  }
  return items;
}

/** The word at a character, or the next one that is in the dictionary. */
export function findToken(
  tokens: TextToken[],
  at: number,
): TextToken | undefined {
  const isAt = (token: TextToken) =>
    at >= token.start && at < token.start + getTokenText(token).length;
  const known = tokens.filter(({ words }) => words.length > 0);
  return (
    tokens.find((token) => isWord(token) && isAt(token)) ??
    known.find(({ start }) => start >= at) ??
    known.at(-1) ??
    tokens.find(isWord)
  );
}
