import { skipToken, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { z } from "zod";

import { ApiError } from "@/lib/api";
import { useAuthUser } from "@/lib/auth";
import { toAppLanguage } from "@/lib/i18n";

import { fetchWords, postLookup } from "./lookup-api";
import { getSavedWords, saveWords } from "./saved-words";

const MAX_WAIT_MS = 10_000;

class LookupTimeoutError extends Error {}

export type LookupErrorReason =
  "offline" | "busy" | "timeout" | "limit" | "unknown";

const REASON_BY_STATUS: Partial<Record<number, LookupErrorReason>> = {
  429: "limit",
  503: "busy",
  504: "timeout",
};

function getReason(error: Error): LookupErrorReason {
  if (error instanceof ApiError) {
    return REASON_BY_STATUS[error.status] ?? "unknown";
  }
  if (error instanceof LookupTimeoutError) {
    return "timeout";
  }
  return error instanceof z.ZodError ? "unknown" : "offline";
}

async function withTimeout<T>(promise: Promise<T>) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new LookupTimeoutError()), MAX_WAIT_MS);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

export function useSentenceWords(sentenceId: number | undefined) {
  const userId = useAuthUser()?.id;
  const { data, error, refetch } = useQuery({
    queryKey: ["sentenceWords", userId, sentenceId],
    queryFn:
      sentenceId === undefined
        ? skipToken
        : async ({ signal }) => {
            const words = await withTimeout(fetchWords(sentenceId, signal));
            saveWords(userId, sentenceId, words);
            return words;
          },
    initialData: () => getSavedWords(userId, sentenceId),
    initialDataUpdatedAt: 0,
    staleTime: ({ state }) => (state.dataUpdatedAt === 0 ? 0 : Infinity),
    retry: false,
    networkMode: "always",
  });

  return {
    tokens: data?.tokens,
    errorReason: error && getReason(error),
    retry: () => void refetch(),
  };
}

export function useWordLookup(
  sentenceId: number | undefined,
  start: number | undefined,
) {
  const meaningIn = toAppLanguage(useTranslation().i18n.resolvedLanguage);
  const userId = useAuthUser()?.id;
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: ["wordLookup", userId, sentenceId, start, meaningIn],
    queryFn:
      sentenceId === undefined || start === undefined
        ? skipToken
        : ({ signal }) =>
            withTimeout(postLookup(sentenceId, { start, meaningIn }, signal)),
    staleTime: Infinity,
    retry: false,
    networkMode: "always",
  });

  return {
    lookup: data,
    isPending: isFetching,
    errorReason: isFetching ? null : error && getReason(error),
    retry: () => void refetch(),
  };
}
