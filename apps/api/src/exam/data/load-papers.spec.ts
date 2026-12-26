import { JLPT_LEVELS, JLPT_SECTIONS } from "@ie307/contracts";
import { describe, expect, it } from "vitest";
import { loadExamSeedPapers } from "./load-papers.js";

/** What the quick mock of the app takes from each skill. */
const QUICK_MOCK = { vocab: 6, grammar: 6, reading: 4, listening: 4 };

const papers = loadExamSeedPapers();
const questions = papers.flatMap((paper) => paper.questions);

function findRepeated(values: string[]) {
  const seen = new Set<string>();
  return values.filter((value) => seen.size === seen.add(value).size);
}

describe("exam papers", () => {
  it("has enough questions of every skill for a quick mock at each level", () => {
    for (const level of JLPT_LEVELS) {
      for (const section of JLPT_SECTIONS) {
        const count = questions.filter(
          (q) => q.level === level && q.section === section,
        ).length;
        expect(count, `${level} ${section}`).toBeGreaterThanOrEqual(
          QUICK_MOCK[section],
        );
      }
    }
  });

  it("gives every paper and question its own id", () => {
    expect(findRepeated(papers.map(({ id }) => id))).toEqual([]);
    expect(findRepeated(questions.map(({ id }) => id))).toEqual([]);
    for (const paper of papers) {
      const numbers = paper.questions.map((q) => String(q.questionNumber));
      expect(findRepeated(numbers), paper.id).toEqual([]);
      for (const { paperId, level } of paper.questions) {
        expect({ paperId, level }).toEqual({
          paperId: paper.id,
          level: paper.level,
        });
      }
    }
  });

  it("has one answer among different options", () => {
    for (const { id, options, correctIndex } of questions) {
      expect(findRepeated(options), id).toEqual([]);
      expect(options[correctIndex], id).toBeDefined();
    }
  });

  it("has the text or the audio that a question is about", () => {
    for (const { id, section, passage, audioText } of questions) {
      if (section === "listening") expect(audioText, id).toBeTruthy();
      if (section === "reading") expect(passage, id).toBeTruthy();
    }
  });
});
