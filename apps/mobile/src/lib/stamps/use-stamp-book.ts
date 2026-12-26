import type { QueryClient } from "@tanstack/react-query";
import { useQuery } from "@tanstack/react-query";

import { useAuthUser } from "@/lib/auth";
import { fetchStampBook } from "@/lib/social/social-api";

const STAMPS_KEY = "stampBook";

/** The learner's own stamps, newest first. */
export function useStampBook() {
  const userId = useAuthUser()?.id;
  return useQuery({
    queryKey: [STAMPS_KEY, userId],
    queryFn: fetchStampBook,
    enabled: userId !== undefined,
    staleTime: 30_000,
    retry: 1,
  });
}

/** The book, and the profile that shows some of it. */
export function refreshStamps(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: ["socialProfile"] });
  return queryClient.invalidateQueries({ queryKey: [STAMPS_KEY] });
}
