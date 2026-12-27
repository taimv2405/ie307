import type { DictionaryWord } from "@ie307/contracts";
import { z } from "zod";
import { cleanText, otherThanLatin } from "../../common/utils/ai-text.js";

export const meaningDraftSchema = z.object({
  entry: z.number().int().nullable(),
  meaning: z.string(),
  translation: z.string(),
});
export type MeaningDraft = z.infer<typeof meaningDraftSchema>;

export type FoundMeaning = {
  phraseId: string | null;
  meaning: string;
  translation: string;
};

export function readMeaningDraft(
  draft: MeaningDraft,
  words: DictionaryWord[],
): FoundMeaning | null {
  const meaning = cleanText(draft.meaning, 80);
  const translation = cleanText(draft.translation, 1000);
  const isUsable =
    meaning &&
    translation &&
    ![meaning, translation].some((text) => otherThanLatin.test(text));
  if (!isUsable) {
    return null;
  }
  const word = draft.entry === null ? undefined : words[draft.entry];
  return { phraseId: word?.phraseId ?? null, meaning, translation };
}
