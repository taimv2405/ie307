import {
  examQuestionSchema,
  JLPT_LEVELS,
  JLPT_SECTIONS,
} from "@ie307/contracts";

import { useExamProgressStore } from "@/lib/exam/exam-store";

import {
  ALL_EXAM_QUESTIONS,
  buildMockExamQuestions,
  getQuestionsBySection,
} from "./question-bank";

describe("JLPT question bank", () => {
  it("validates every built-in question against the shared contract", () => {
    const ids = new Set<string>();
    for (const q of ALL_EXAM_QUESTIONS) {
      expect(() => examQuestionSchema.parse(q)).not.toThrow();
      expect(ids.has(q.id)).toBe(false);
      ids.add(q.id);
      if (q.section === "reading") {
        expect(q.passage?.trim().length).toBeGreaterThan(10);
      }
      if (q.section === "listening") {
        expect(q.audioText?.trim().length).toBeGreaterThan(10);
      }
    }
  });

  it("provides all 4 official sections for every JLPT level N5 through N1", () => {
    for (const level of JLPT_LEVELS) {
      for (const section of JLPT_SECTIONS) {
        expect(getQuestionsBySection(level, section).length).toBeGreaterThan(0);
      }
      const mock = buildMockExamQuestions(level);
      expect(mock.length).toBeGreaterThanOrEqual(12);
    }
  });
});

describe("exam progress store", () => {
  beforeEach(() => {
    useExamProgressStore.setState({ attempts: [], mistakeIds: [] });
  });

  it("records attempts and clears mistakes once answered right", () => {
    const { recordResult } = useExamProgressStore.getState().actions;

    const first = recordResult({
      level: "N5",
      mode: "mock",
      correct: 8,
      total: 10,
      durationSec: 240,
      wrongIds: ["n5-v-01", "n5-g-02"],
      correctIds: ["n5-v-02"],
    });
    expect(first.passed).toBe(true);
    expect(first.percentage).toBe(80);
    expect(useExamProgressStore.getState().mistakeIds).toEqual([
      "n5-v-01",
      "n5-g-02",
    ]);

    recordResult({
      level: "N5",
      mode: "mistakes",
      correct: 1,
      total: 2,
      durationSec: 45,
      wrongIds: ["n5-g-02"],
      correctIds: ["n5-v-01"],
    });
    expect(useExamProgressStore.getState().mistakeIds).toEqual(["n5-g-02"]);
    expect(useExamProgressStore.getState().attempts).toHaveLength(2);
  });
});
