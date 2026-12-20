import {
  speakingAssessmentSchema,
  type SpeakingAssessment,
} from "@ie307/contracts";
import { fetch } from "expo/fetch";
import { File } from "expo-file-system";
import { useCallback, useEffect, useRef, useState } from "react";

import { API_URL } from "@/lib/api";

export function useSpeakingAssessment() {
  const [result, setResult] = useState<SpeakingAssessment | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const active = useRef<AbortController | null>(null);

  const reset = useCallback(() => {
    active.current?.abort();
    active.current = null;
    setResult(null);
    setLoading(false);
    setError(false);
  }, []);

  useEffect(
    () => () => {
      active.current?.abort();
      active.current = null;
    },
    [],
  );

  async function assess(
    uri: string,
    referenceText: string,
    onResult?: (result: SpeakingAssessment) => void,
  ) {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setLoading(true);
    setError(false);
    setResult(null);
    const timeout = setTimeout(() => controller.abort(), 75000);
    try {
      const body = new FormData();
      const file = new File(uri);
      if (!file.exists || file.size === 0) {
        throw new Error("Recording file is missing or empty");
      }
      body.append("audio", file);
      body.append("referenceText", referenceText);
      const response = await fetch(`${API_URL}/speaking/assess`, {
        method: "POST",
        body,
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`Assessment HTTP ${response.status}`);
      const data = speakingAssessmentSchema.parse(await response.json());
      if (active.current === controller && !controller.signal.aborted) {
        setResult(data);
        onResult?.(data);
      }
    } catch (cause) {
      if (active.current === controller) {
        if (__DEV__) {
          console.warn(
            "[Speaking assessment]",
            API_URL,
            controller.signal.aborted
              ? "Request timed out"
              : cause instanceof Error
                ? cause.message
                : "Unknown error",
          );
        }
        setError(true);
      }
    } finally {
      clearTimeout(timeout);
      if (active.current === controller) {
        active.current = null;
        setLoading(false);
      }
    }
  }

  return { assess, reset, result, loading, error };
}
