import type { JlptLevel } from "@ie307/contracts";
import { useQuery } from "@tanstack/react-query";

import { fetchExamAttempts } from "@/lib/exam/exam-api";
import { useExamProgressStore } from "@/lib/exam/exam-store";

/** The attempts of a level: the server's, or this device's when it has none. */
export function useExamResults(level: JlptLevel) {
  const { data } = useQuery({
    queryKey: ["examAttempts", level],
    queryFn: () => fetchExamAttempts(level),
    staleTime: 30 * 1000,
    retry: 1,
  });
  const localAttempts = useExamProgressStore((s) => s.attempts);

  return {
    attempts: data?.attempts.length
      ? data.attempts
      : localAttempts.filter((attempt) => attempt.level === level),
    mistakeIds: data?.mistakeIds ?? [],
    skills: data?.skills ?? [],
  };
}
