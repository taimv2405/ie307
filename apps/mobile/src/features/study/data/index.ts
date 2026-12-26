import type { JlptLevel } from "@ie307/contracts";

import { STUDY_N1 } from "./study-n1";
import { STUDY_N2 } from "./study-n2";
import { STUDY_N3 } from "./study-n3";
import { STUDY_N4 } from "./study-n4";
import { STUDY_N5 } from "./study-n5";
import type { LevelStudyPack } from "./types";

export const STUDY_BY_LEVEL: Record<JlptLevel, LevelStudyPack> = {
  N5: STUDY_N5,
  N4: STUDY_N4,
  N3: STUDY_N3,
  N2: STUDY_N2,
  N1: STUDY_N1,
};

export function getLevelStudyItemIds(level: JlptLevel): string[] {
  const pack = STUDY_BY_LEVEL[level];
  return [
    ...pack.kanji.map((k) => k.id),
    ...pack.vocab.map((v) => v.id),
    ...pack.grammar.map((g) => g.id),
  ];
}

export * from "./types";
