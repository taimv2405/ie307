import { z } from "zod";
import { jlptLevelSchema } from "./exam.js";
import { CHAT_MESSAGE_MAX_LENGTH } from "./social.js";
import { textSpanSchema } from "./today.js";

/** What was done to a dictionary word to get the one in the text. */
export const WORD_FORMS = [
  "polite",
  "past",
  "negative",
  "te",
  "stem",
  "progressive",
  "want",
  "volitional",
  "conditional",
  "potential",
  "passive",
  /** 食べられる is both, and only the sentence tells which. */
  "potentialOrPassive",
  "causative",
  "imperative",
  "must",
  "seems",
  "tooMuch",
  "easy",
  "hard",
  "completely",
  "prepare",
  "try",
  "while",
  "suchAs",
  "wayTo",
  "adverb",
  "noun",
] as const;
export const wordFormSchema = z.enum(WORD_FORMS);
export type WordForm = z.infer<typeof wordFormSchema>;

export const WORD_KINDS = [
  "noun",
  "suruNoun",
  "pronoun",
  "verb",
  "transitive",
  "intransitive",
  "iAdjective",
  "naAdjective",
  "beforeNoun",
  "adverb",
  "particle",
  "conjunction",
  "interjection",
  "expression",
  "auxiliary",
  "number",
  "counter",
  "prefix",
  "suffix",
] as const;
export const wordKindSchema = z.enum(WORD_KINDS);
export type WordKind = z.infer<typeof wordKindSchema>;

export const dictionaryWordSchema = z.object({
  /** The card this word gets when the learner saves it. */
  phraseId: z.string().min(1),
  headword: z.string().min(1),
  /** Null when the headword is all kana. */
  reading: z.string().min(1).nullable(),
  kinds: z.array(wordKindSchema),
  level: jlptLevelSchema.nullable(),
  /** Only the most used words have one. */
  vietnamese: z.string().min(1).nullable(),
  /** One for each sense. */
  english: z.array(z.string().min(1)),
  /** From the inside out: 食べました is polite, then past. */
  forms: z.array(wordFormSchema),
});
export type DictionaryWord = z.infer<typeof dictionaryWordSchema>;

export const furiganaPieceSchema = z.object({
  text: z.string().min(1),
  /** Null for kana and everything else that is read as it is written. */
  reading: z.string().min(1).nullable(),
});
export type FuriganaPiece = z.infer<typeof furiganaPieceSchema>;

export const textTokenSchema = z.object({
  /** Where it starts in the text. */
  start: z.number().int().nonnegative(),
  pieces: z.array(furiganaPieceSchema).min(1),
  /** The most likely word first. Empty when it is not in the dictionary. */
  words: z.array(dictionaryWordSchema),
});
export type TextToken = z.infer<typeof textTokenSchema>;

export const readTextRequestSchema = z.object({
  text: z.string().min(1).max(CHAT_MESSAGE_MAX_LENGTH),
});
export type ReadTextRequest = z.infer<typeof readTextRequestSchema>;

/** Every character of the text, in order. */
export const readTextResponseSchema = z.object({
  tokens: z.array(textTokenSchema),
});
export type ReadTextResponse = z.infer<typeof readTextResponseSchema>;

export const MAX_SENTENCES_PER_REQUEST = 50;

export const sentenceWordsRequestSchema = z.object({
  ids: z
    .array(z.number().int().positive())
    .min(1)
    .max(MAX_SENTENCES_PER_REQUEST),
});
export type SentenceWordsRequest = z.infer<typeof sentenceWordsRequestSchema>;

export const sentenceWordsResponseSchema = z.object({
  sentences: z.array(readTextResponseSchema.extend({ id: z.number() })),
});
export type SentenceWordsResponse = z.infer<typeof sentenceWordsResponseSchema>;

export const saveDictionaryWordRequestSchema = z.object({
  phraseId: z.string().min(1).max(200),
  headword: z.string().min(1).max(40),
  /** The language to keep the meaning in. */
  meaningIn: z.enum(["vi", "en"]),
  /** The message, with the place of the word in it. */
  text: z.string().min(1).max(CHAT_MESSAGE_MAX_LENGTH),
  span: textSpanSchema,
});
export type SaveDictionaryWordRequest = z.infer<
  typeof saveDictionaryWordRequestSchema
>;

const JAPANESE = /[ぁ-ゖァ-ヺー々〆ヶ\u3400-\u4dbf\u4e00-\u9fff]/;

export function hasJapanese(text: string): boolean {
  return JAPANESE.test(text);
}
