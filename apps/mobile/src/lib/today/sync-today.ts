import { type LearningLanguage, MAX_SYNC_ACTIONS } from "@ie307/contracts";

import { ApiError } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import { logger } from "@/lib/logger";

import { postSync } from "./today-api";
import { getAccountKey, selectAccount, useTodayStore } from "./today-store";

const running = new Map<string, Promise<void>>();

function getPending(key: string) {
  return selectAccount(key)(useTodayStore.getState()).pending;
}

async function run(userId: string, language: LearningLanguage) {
  const key = getAccountKey(userId, language);
  const { receive, discard } = useTodayStore.getState().actions;

  // Requests carry the token of whoever is signed in right now.
  while (useAuthStore.getState().user?.id === userId) {
    const actions = getPending(key).slice(0, MAX_SYNC_ACTIONS);
    try {
      receive(key, await postSync({ language, actions }), actions.length);
    } catch (error) {
      const isRefused = error instanceof ApiError && error.status === 400;
      if (!isRefused || actions.length === 0) {
        throw error;
      }
      // Sending them again would fail forever and block everything after them.
      logger.error("today: the server refused saved actions", error);
      discard(key, actions.length);
      continue;
    }
    if (getPending(key).length === 0) {
      return;
    }
  }
}

/** Sends what is pending and fetches the current state, one run at a time. */
export function syncToday(userId: string, language: LearningLanguage) {
  const key = getAccountKey(userId, language);
  const current = running.get(key);
  if (current) {
    return current;
  }
  const next = run(userId, language).finally(() => running.delete(key));
  running.set(key, next);
  return next;
}
