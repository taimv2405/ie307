import type { JlptLevel } from "@ie307/contracts";

import { useAuthUser } from "@/lib/auth";

/** The level in the learner's profile, which is what exams and lessons open with. */
export function useLearningLevel(): JlptLevel {
  return useAuthUser()?.jlptLevel ?? "N5";
}
