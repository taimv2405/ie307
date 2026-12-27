import {
  type ExamAttemptRecord,
  type ExamSkillScore,
  JLPT_SECTIONS,
  type JlptSection,
} from "@ie307/contracts";

/** Fewer answers than this say little about a skill. */
const MIN_ANSWERS = 3;

export function toPercent({ correct, total }: ExamSkillScore) {
  return Math.round((correct / total) * 100);
}

/** Leaves out rounds of old mistakes, which say little about the level. */
export function findBestScore(
  attempts: readonly Pick<ExamAttemptRecord, "mode" | "percentage">[],
): number | null {
  const scores = attempts
    .filter(({ mode }) => mode !== "mistakes")
    .map(({ percentage }) => percentage);
  return scores.length > 0 ? Math.max(...scores) : null;
}

/** Scores the questions this device knows, as the server does with its own. */
export function scoreSkills(
  correctIds: readonly string[],
  mistakeIds: readonly string[],
  getSection: (id: string) => JlptSection | undefined,
): ExamSkillScore[] {
  return JLPT_SECTIONS.map((section) => {
    const count = (ids: readonly string[]) =>
      ids.filter((id) => getSection(id) === section).length;
    const correct = count(correctIds);
    return { section, correct, total: correct + count(mistakeIds) };
  }).filter(({ total }) => total > 0);
}

/** The skill with the lowest score, once there is another one to compare. */
export function findWeakestSkill(
  skills: readonly ExamSkillScore[],
): JlptSection | undefined {
  const [weakest, ...others] = skills
    .filter(({ total }) => total >= MIN_ANSWERS)
    .sort((a, b) => toPercent(a) - toPercent(b));
  const best = others.at(-1);
  return weakest && best && toPercent(weakest) < toPercent(best)
    ? weakest.section
    : undefined;
}
