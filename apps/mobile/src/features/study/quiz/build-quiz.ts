import { sample, shuffle, uniqueBy } from "remeda";

import type { AppLanguage } from "@/lib/i18n";

import type { StudyItem } from "../data";
import { getItemMeaning, getItemText } from "../item-text";

const MAX_QUESTIONS = 10;
const OPTIONS = 4;

export type QuizQuestion = {
  item: StudyItem;
  /** Whether the options are meanings or Japanese. */
  asks: "meaning" | "word";
  prompt: string;
  options: string[];
  correctIndex: number;
};

/** Each meaning of an item: "In advance, plan" has two. */
function getMeanings(item: StudyItem, language: AppLanguage) {
  return getItemMeaning(item, language)
    .toLowerCase()
    .split(/[,;/]/)
    .map((meaning) => meaning.trim());
}

/** Asks for meanings and for words in turn, with wrong options from the deck. */
export function buildQuiz(
  deck: readonly StudyItem[],
  language: AppLanguage,
  targets: readonly StudyItem[] = deck,
): QuizQuestion[] {
  // A retry can target one word while still drawing distractors from its full deck.
  return shuffle(sample(targets, MAX_QUESTIONS)).map((item, index) => {
    const asks = index % 2 === 0 ? "meaning" : "word";
    const getOption = (other: StudyItem) =>
      asks === "meaning"
        ? getItemMeaning(other, language)
        : getItemText(other).title;
    const answer = getOption(item);
    const meanings = getMeanings(item, language);
    // One that shares a meaning would be a right answer too.
    const others = uniqueBy(
      deck.filter(
        (other) =>
          getOption(other) !== answer &&
          !getMeanings(other, language).some((m) => meanings.includes(m)),
      ),
      getOption,
    );
    const options = shuffle([
      answer,
      ...sample(others, OPTIONS - 1).map(getOption),
    ]);
    return {
      item,
      asks,
      prompt:
        asks === "meaning"
          ? getItemText(item).title
          : getItemMeaning(item, language),
      options,
      correctIndex: options.indexOf(answer),
    };
  });
}
