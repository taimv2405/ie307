import type { CreateExamAttemptRequest } from "@ie307/contracts";

import { ApiError } from "@/lib/api";
import { logger } from "@/lib/logger";
import { queryClient } from "@/lib/query-client";

import { postExamAttempt } from "./exam-api";
import { useExamProgressStore } from "./exam-store";

const TIMEOUT_MS = 20_000;

let sending: Promise<void> | undefined;

/**
 * Sends the attempts the server does not have yet. Stops at the first one that
 * does not get through and leaves the rest for the next time.
 */
export function sendUnsentAttempts(): Promise<void> {
  sending ??= sendAll().finally(() => {
    sending = undefined;
  });
  return sending;
}

async function sendAll() {
  const { getState } = useExamProgressStore;
  for (;;) {
    const [attempt] = getState().unsent;
    if (!attempt) return;
    try {
      await send(attempt);
    } catch (error) {
      // Only one the server will never take is given up on.
      if (!(error instanceof ApiError && error.status === 400)) return;
      logger.error("exam: the server refused an attempt", error);
    }
    getState().actions.removeUnsent(attempt.requestId);
    void queryClient.invalidateQueries({ queryKey: ["examAttempts"] });
  }
}

/**
 * A request can wait forever when the connection drops halfway. It may still
 * arrive after the time is up, but the server counts each attempt once.
 */
async function send(attempt: CreateExamAttemptRequest) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error("The exam was not sent in time")),
      TIMEOUT_MS,
    );
  });
  try {
    await Promise.race([postExamAttempt(attempt), timeout]);
  } finally {
    clearTimeout(timer);
  }
}
