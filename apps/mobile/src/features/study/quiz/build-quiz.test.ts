import { STUDY_BY_LEVEL, STUDY_CATEGORIES } from "../data";
import { getItemMeaning, getItemText } from "../item-text";
import { buildQuiz } from "./build-quiz";

describe("buildQuiz", () => {
  it("offers different options with one right answer, for every deck", () => {
    for (const pack of Object.values(STUDY_BY_LEVEL)) {
      for (const category of STUDY_CATEGORIES) {
        const deck = pack[category];
        const quiz = buildQuiz(deck, "vi");
        expect(quiz).toHaveLength(Math.min(10, deck.length));
        expect(new Set(quiz.map(({ item }) => item.id)).size).toBe(quiz.length);

        for (const { item, asks, prompt, options, correctIndex } of quiz) {
          const meaning = getItemMeaning(item, "vi");
          const { title } = getItemText(item);
          expect(prompt).toBe(asks === "meaning" ? title : meaning);
          expect(options[correctIndex]).toBe(
            asks === "meaning" ? meaning : title,
          );
          expect(options).toHaveLength(4);
          expect(new Set(options).size).toBe(4);
        }
      }
    }
  });

  it("leaves out words that share a meaning with the answer", () => {
    const { kanji } = STUDY_BY_LEVEL.N4;
    // Both are "plan" in English.
    const same = kanji.filter(({ character }) => "予案".includes(character));
    const others = kanji.filter((item) => !same.includes(item)).slice(0, 3);
    expect(same).toHaveLength(2);

    for (const { item, asks, options } of buildQuiz(
      [...same, ...others],
      "en",
    )) {
      const other = same.find(({ id }) => id !== item.id);
      if (!other || !same.some(({ id }) => id === item.id)) continue;
      expect(options).not.toContain(
        asks === "meaning" ? other.meaningEn : other.character,
      );
    }
  });
});
