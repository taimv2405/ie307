import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { ApiError } from "@/lib/api";
import { useAuthUser } from "@/lib/auth";

import { readText } from "./lookup-api";

const KEEP_MS = 60 * 60 * 1000;

function getReason(error: Error): "limit" | "unknown" | "offline" {
  if (error instanceof ApiError) {
    return error.status === 429 ? "limit" : "unknown";
  }
  return error instanceof z.ZodError ? "unknown" : "offline";
}

export function useReadText(text: string) {
  // The cards that words get differ between the learners on one device.
  const userId = useAuthUser()?.id;
  const { data, error, refetch } = useQuery({
    queryKey: ["readText", userId, text],
    queryFn: ({ signal }) => readText(text, signal),
    staleTime: Infinity,
    gcTime: KEEP_MS,
    retry: false,
    networkMode: "always",
  });

  return {
    tokens: data?.tokens,
    errorReason: error && getReason(error),
    retry: () => void refetch(),
  };
}
