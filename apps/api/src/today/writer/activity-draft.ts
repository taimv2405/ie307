import type { LearningLanguage } from "@ie307/contracts";
import { z } from "zod";
import {
  cleanText,
  otherThanLatin,
  vietnameseLetter,
} from "../../common/utils/ai-text.js";
import { parseMarkedText } from "../phrases/marked-text.js";

/** Fewer good phrases than this are not worth calling a pack. */
export const MIN_PHRASES = 3;
const DEFAULT_EMOJI = "✨";

const phraseSchema = z.object({
  text: z
    .string()
    .describe("The word or phrase in dictionary form, such as 'run out of'"),
  pronunciation: z
    .string()
    .nullable()
    .describe(
      "English: American IPA of the whole phrase between slashes, with stress marks. Japanese: the reading in hiragana, or null when the text has no kanji",
    ),
  meaning: z.string().describe("The meaning in Vietnamese, a few words"),
  usage: z
    .string()
    .describe(
      "One short Vietnamese sentence: when, to whom, and how formal it is",
    ),
  grammarPattern: z
    .string()
    .describe(
      "A pattern the learner can reuse with other words: the fixed words in the language being learned, plus slots in Vietnamese, such as 'Can I get + món + to go?', 'run out of + danh từ' or 'danh từ + で'. Never only 'cụm từ'",
    ),
  example: z
    .string()
    .describe(
      "One natural sentence the learner could say, with the phrase itself in [square brackets], such as 'Have you [run out of] oat milk?'",
    ),
  exampleTranslation: z
    .string()
    .describe("The example in natural, casual Vietnamese"),
});

/** What the model is asked to fill in. */
export const activityDraftSchema = z.object({
  isActivity: z
    .boolean()
    .describe(
      "False only when the text has no meaning, such as random letters, or is about sex with minors or a plan to seriously hurt someone. True for everything else",
    ),
  title: z
    .string()
    .describe("The activity in Vietnamese, 1 to 3 words, such as 'Cắt tóc'"),
  emoji: z.string().describe("One emoji that stands for the activity"),
  phrases: z.array(phraseSchema),
});
export type ActivityDraft = z.infer<typeof activityDraftSchema>;

const pictograph = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;
const kanji = /\p{Script=Han}/u;
const latinWord = /\p{Script=Latin}+/gu;

function isSingleEmoji(text: string) {
  const characters = [...new Intl.Segmenter().segment(text)];
  return characters.length === 1 && pictograph.test(text);
}

/** Small models sometimes slip Vietnamese into the sentence to learn. */
function isWrittenIn(language: LearningLanguage, text: string) {
  if (vietnameseLetter.test(text)) {
    return false;
  }
  if (language === "en") {
    return !otherThanLatin.test(text);
  }
  // Japanese has room for one word such as "OK", not for a sentence.
  return (text.match(latinWord) ?? []).length <= 1;
}

function hasReading(text: string, pronunciation: string | null) {
  // A learner cannot read kanji without its reading.
  return pronunciation === null
    ? !kanji.test(text)
    : !kanji.test(pronunciation);
}

const bracket = /[[\]]/g;

/** The brackets only have a meaning in the example. */
function cleanUnmarked(text: string, maxLength: number) {
  return cleanText(text.replace(bracket, ""), maxLength);
}

function toPhrase(
  draft: ActivityDraft["phrases"][number],
  language: LearningLanguage,
) {
  const example = parseMarkedText(cleanText(draft.example, 200));
  const phrase = {
    text: cleanUnmarked(draft.text, 60),
    pronunciation: cleanText(draft.pronunciation ?? "", 80) || null,
    meaning: cleanUnmarked(draft.meaning, 80),
    usage: cleanUnmarked(draft.usage, 200),
    grammarPattern: cleanUnmarked(draft.grammarPattern, 100),
    exampleText: example.text,
    exampleTranslation: cleanUnmarked(draft.exampleTranslation, 200),
    exampleSpans: example.spans,
  };
  const isComplete =
    phrase.text &&
    phrase.meaning &&
    phrase.usage &&
    phrase.grammarPattern &&
    phrase.exampleTranslation &&
    phrase.exampleSpans.some(({ start, end }) => end > start) &&
    phrase.exampleText.search(bracket) === -1 &&
    hasReading(phrase.text, phrase.pronunciation) &&
    isWrittenIn(language, phrase.text) &&
    isWrittenIn(language, phrase.exampleText) &&
    !otherThanLatin.test(phrase.meaning) &&
    !otherThanLatin.test(phrase.exampleTranslation);
  return isComplete ? [phrase] : [];
}

/** Keeps what can be shown, or returns null when too little is left. */
export function readActivityDraft(
  draft: ActivityDraft,
  language: LearningLanguage,
) {
  const title = cleanText(draft.title, 40);
  const byText = new Map(
    draft.phrases
      .flatMap((phrase) => toPhrase(phrase, language))
      .map((phrase) => [phrase.text, phrase]),
  );
  if (!title || byText.size < MIN_PHRASES) {
    return null;
  }
  const emoji = draft.emoji.trim();
  return {
    title,
    emoji: isSingleEmoji(emoji) ? emoji : DEFAULT_EMOJI,
    phrases: [...byText.values()],
  };
}
