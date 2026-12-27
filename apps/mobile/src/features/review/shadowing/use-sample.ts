import { hasJapanese, MAX_SHADOWING_LENGTH } from "@ie307/contracts";
import { queryOptions, skipToken, useQuery } from "@tanstack/react-query";
import { Platform } from "react-native";

import { fetchSample } from "./shadowing-api";

const KEEP_MS = 10 * 60 * 1000;

function getSampleOptions(text: string | undefined) {
  const canShadow =
    Platform.OS !== "web" &&
    text !== undefined &&
    text.length <= MAX_SHADOWING_LENGTH &&
    hasJapanese(text);
  return queryOptions({
    queryKey: ["shadowingSample", text],
    queryFn: canShadow ? ({ signal }) => fetchSample(text, signal) : skipToken,
    staleTime: Infinity,
    gcTime: KEEP_MS,
    retry: 1,
    structuralSharing: false,
  });
}

export function useSample(text: string) {
  return useQuery(getSampleOptions(text)).data;
}

export function usePreloadSample(text: string | undefined) {
  useQuery({ ...getSampleOptions(text), notifyOnChangeProps: [] });
}
