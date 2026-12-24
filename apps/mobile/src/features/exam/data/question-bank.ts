import {
  type ExamQuestion,
  JLPT_SECTIONS,
  type JlptLevel,
  type JlptSection,
} from "@ie307/contracts";

import { QUESTIONS_N1 } from "./questions-n1";
import { QUESTIONS_N2 } from "./questions-n2";
import { QUESTIONS_N3 } from "./questions-n3";
import { QUESTIONS_N4 } from "./questions-n4";
import { QUESTIONS_N5 } from "./questions-n5";

export const QUESTIONS_BY_LEVEL: Record<JlptLevel, ExamQuestion[]> = {
  N5: QUESTIONS_N5,
  N4: QUESTIONS_N4,
  N3: QUESTIONS_N3,
  N2: QUESTIONS_N2,
  N1: QUESTIONS_N1,
};

export const ALL_EXAM_QUESTIONS: ExamQuestion[] = [
  ...QUESTIONS_N5,
  ...QUESTIONS_N4,
  ...QUESTIONS_N3,
  ...QUESTIONS_N2,
  ...QUESTIONS_N1,
];

const QUESTION_MAP = new Map<string, ExamQuestion>(
  ALL_EXAM_QUESTIONS.map((q) => [q.id, q]),
);

export function getQuestionById(id: string): ExamQuestion | undefined {
  return QUESTION_MAP.get(id);
}

export function getQuestionsByLevel(level: JlptLevel): ExamQuestion[] {
  return QUESTIONS_BY_LEVEL[level];
}

export function getQuestionsBySection(
  level: JlptLevel,
  section: JlptSection,
): ExamQuestion[] {
  return QUESTIONS_BY_LEVEL[level].filter((q) => q.section === section);
}

export function getSectionCounts(
  level: JlptLevel,
): Record<JlptSection, number> {
  const list = QUESTIONS_BY_LEVEL[level];
  return {
    vocab: list.filter((q) => q.section === "vocab").length,
    grammar: list.filter((q) => q.section === "grammar").length,
    reading: list.filter((q) => q.section === "reading").length,
    listening: list.filter((q) => q.section === "listening").length,
  };
}

/**
 * Builds an ordered mock exam paper for a JLPT level, keeping official
 * section order: 文字・語彙 → 文法 → 読解 → 聴解.
 */
export function buildMockExamQuestions(level: JlptLevel): ExamQuestion[] {
  const bySection = JLPT_SECTIONS.flatMap((section) =>
    getQuestionsBySection(level, section),
  );
  return bySection;
}

/** Recommended timed mock test duration (seconds) per JLPT level. */
export function getMockTimeLimitSeconds(level: JlptLevel): number {
  const count = QUESTIONS_BY_LEVEL[level].length;
  // ~1 minute per question for brisk mobile mock practice
  return count * 60;
}

/** Distinct official-style paper labels available in this level. */
export function getPaperLabels(level: JlptLevel): string[] {
  return [...new Set(QUESTIONS_BY_LEVEL[level].map((q) => q.paperLabel))];
}
