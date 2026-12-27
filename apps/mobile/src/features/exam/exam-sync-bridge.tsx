import { useEffect } from "react";
import { AppState } from "react-native";

import { useAuthUser, useCanEnterApp } from "@/lib/auth";
import { useExamProgressStore } from "@/lib/exam/exam-store";
import { sendUnsentAttempts } from "@/lib/exam/send-attempts";

const RETRY_MS = 30_000;

/** Sends finished exams, and tries again while there is no connection. */
export function ExamSyncBridge() {
  const canEnterApp = useCanEnterApp();
  const userId = useAuthUser()?.id;
  const unsentCount = useExamProgressStore((s) => s.unsent.length);

  useEffect(() => {
    if (!canEnterApp || unsentCount === 0) return;
    const send = () => void sendUnsentAttempts();
    send();
    const timer = setInterval(send, RETRY_MS);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") send();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [canEnterApp, userId, unsentCount]);

  return null;
}
