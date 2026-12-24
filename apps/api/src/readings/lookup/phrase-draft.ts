import type { TextSpan } from "@ie307/contracts";
import { z } from "zod";
import {
  cleanText,
  otherThanLatin,
  vietnameseLetter,
} from "../../common/utils/ai-text.js";

export const phraseDraftSchema = z.object({
  headword: z.string(),
  wordNumbers: z.array(z.number().int()),
  isName: z.boolean(),
  pronunciation: z.string(),
  meaning: z.string(),
  translation: z.string(),
});
export type PhraseDraft = z.infer<typeof phraseDraftSchema>;

export type FoundPhrase = {
  headword: string;
  wordIndexes: number[];
  pronunciation: string | null;
  meaning: string | null;
  translation: string;
};

function readPronunciation(text: string) {
  const ipa = cleanText(text.replace(/[/[\]]/g, ""), 80);
  return ipa ? `/${ipa}/` : null;
}

export function readPhraseDraft(
  draft: PhraseDraft,
  wordCount: number,
  wordIndex: number,
): FoundPhrase | null {
  const wordIndexes = [...new Set(draft.wordNumbers)].sort((a, b) => a - b);
  const headword = cleanText(draft.headword, 60);
  const meaning = cleanText(draft.meaning, 80);
  const translation = cleanText(draft.translation, 1000);

  const isUsable =
    wordIndexes.includes(wordIndex) &&
    wordIndexes.every((index) => index >= 0 && index < wordCount) &&
    headword &&
    translation &&
    (draft.isName || (meaning && !vietnameseLetter.test(headword))) &&
    ![headword, meaning, translation].some((text) => otherThanLatin.test(text));
  if (!isUsable) {
    return null;
  }
  return {
    headword,
    wordIndexes,
    pronunciation: readPronunciation(draft.pronunciation),
    meaning: draft.isName ? null : meaning,
    translation,
  };
}

export function toPhraseSpans(
  sentence: string,
  words: TextSpan[],
  wordIndexes: number[],
): TextSpan[] {
  const spans: TextSpan[] = [];
  for (const { start, end } of wordIndexes.map((index) => words[index])) {
    const last = spans.at(-1);
    if (last && !sentence.slice(last.end, start).trim()) {
      last.end = end;
    } else {
      spans.push({ start, end });
    }
  }
  return spans;
}
