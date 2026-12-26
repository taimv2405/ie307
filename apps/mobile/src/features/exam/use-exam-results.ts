import type { JlptLevel } from "@ie307/contracts";
import { useQuery } from "@tanstack/react-query";
import { sortBy } from "remeda";

import { fetchExamAttempts } from "@/lib/exam/exam-api";
import { useExamProgressStore } from "@/lib/exam/exam-store";

/**
 * The attempts of a level, newest first: the server's and those it does not
 * have yet, or this device's when the server has none.
 */
export function useExamResults(level: JlptLevel) {
  const { data } = useQuery({
    queryKey: ["examAttempts", level],
    queryFn: () => fetchExamAttempts(level),
    staleTime: 30 * 1000,
    retry: 1,
  });
  const allLocal = useExamProgressStore((s) => s.attempts);
  const unsent = useExamProgressStore((s) => s.unsent);

  const local = allLocal.filter((attempt) => attempt.level === level);
  const waiting = local.filter(({ id }) =>
    unsent.some(({ requestId }) => requestId === id),
  );

  return {
    attempts: data?.attempts.length
      ? sortBy(
          [...waiting, ...data.attempts],
          [({ completedAt }) => completedAt, "desc"],
        )
      : local,
    mistakeIds: data?.mistakeIds ?? [],
    skills: data?.skills ?? [],
  };
}
