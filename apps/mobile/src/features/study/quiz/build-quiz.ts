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

/** Asks for meanings and for words in turn, with wrong options from the deck. */
export function buildQuiz(
  deck: readonly StudyItem[],
  language: AppLanguage,
): QuizQuestion[] {
  return shuffle(sample(deck, MAX_QUESTIONS)).map((item, index) => {
    const asks = index % 2 === 0 ? "meaning" : "word";
    const getOption = (other: StudyItem) =>
      asks === "meaning"
        ? getItemMeaning(other, language)
        : getItemText(other).title;
    const answer = getOption(item);
    const others = uniqueBy(
      deck.filter((other) => getOption(other) !== answer),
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
