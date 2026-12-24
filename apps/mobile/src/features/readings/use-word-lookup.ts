import { splitWords, type WordLookup } from "@ie307/contracts";
import { skipToken, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { ApiError } from "@/lib/api";
import { useAuthUser } from "@/lib/auth";

import type { SelectedWord } from "./components/reading-block";
import { postLookup } from "./lookup-api";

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

function getWordIndexes(text: string, { spans }: WordLookup) {
  return splitWords(text).flatMap((word, index) =>
    spans.some((span) => word.start >= span.start && word.end <= span.end)
      ? index
      : [],
  );
}

export function useWordLookup(selected: SelectedWord | null) {
  const queryClient = useQueryClient();
  const userId = useAuthUser()?.id;
  const sentenceId = selected?.sentence.id;
  const getKey = (wordIndex?: number) => [
    "lookup",
    userId,
    sentenceId,
    wordIndex,
  ];

  const { data, error, refetch } = useQuery({
    queryKey: getKey(selected?.wordIndex),
    queryFn: selected
      ? async ({ signal }) => {
          const { sentence, wordIndex } = selected;
          const lookup = await withTimeout(
            postLookup(sentence.id, { wordIndex }, signal),
          );
          for (const index of getWordIndexes(sentence.text, lookup)) {
            if (index !== wordIndex) {
              queryClient.setQueryData(getKey(index), lookup);
            }
          }
          return lookup;
        }
      : skipToken,
    staleTime: Infinity,
    retry: false,
    networkMode: "always",
  });

  return {
    lookup: data,
    errorReason: error && getReason(error),
    retry: () => void refetch(),
  };
}
