import { toHiragana } from "wanakana";

/** Lets learners without a Japanese keyboard write "neko" for ねこ. */
export function readTypedWord(text: string): string {
  const word = text.trim();
  // Japanese input also shows latin letters while a kana is half written.
  return /^[a-zA-Z' -]+$/.test(word)
    ? toHiragana(word.toLowerCase().replace(/[\s-]/g, ""))
    : word;
}

/** Whether nothing of it is still in latin letters. */
export function isJapanese(word: string): boolean {
  return word.length > 0 && !/[a-zA-Z]/.test(word);
}
