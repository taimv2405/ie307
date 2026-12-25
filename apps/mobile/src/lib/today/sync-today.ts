import {
  LEARNING_LANGUAGES,
  type LearningLanguage,
  MAX_SYNC_ACTIONS,
} from "@ie307/contracts";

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
  let batchSize = MAX_SYNC_ACTIONS;

  // Requests carry the token of whoever is signed in right now.
  while (useAuthStore.getState().user?.id === userId) {
    const actions = getPending(key).slice(0, batchSize);
    try {
      receive(key, await postSync({ language, actions }), actions.length);
    } catch (error) {
      const isRefused = error instanceof ApiError && error.status === 400;
      if (!isRefused || actions.length === 0) {
        throw error;
      }
      if (actions.length > 1) {
        batchSize = Math.floor(actions.length / 2);
        continue;
      }
      // Sending it again would fail forever and block everything after it.
      logger.error("today: the server refused a saved action", error);
      discard(key, 1);
      batchSize = MAX_SYNC_ACTIONS;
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

export async function syncAllLanguages(
  userId: string,
  current: LearningLanguage,
) {
  await syncToday(userId, current);
  for (const language of LEARNING_LANGUAGES) {
    if (getPending(getAccountKey(userId, language)).length > 0) {
      await syncToday(userId, language);
    }
  }
}
