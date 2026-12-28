import {
  MAX_SENTENCES_PER_REQUEST,
  readingSchema,
  sentenceWordsResponseSchema,
} from "@ie307/contracts";
import { Platform } from "react-native";
import { chunk } from "remeda";
import { ZodError } from "zod";

import { ApiError } from "@/lib/api";
import { authorizedRequest } from "@/lib/auth/authorized-request";
import { logger } from "@/lib/logger";

import { getSavedReadings, MAX_SAVED_READINGS } from "./saved-readings";
import {
  forgetOtherWords,
  getMissingWords,
  pickSentences,
  saveWords,
} from "./saved-words";

const running = new Map<string, Promise<void>>();

async function preloadTexts(userId: string) {
  for (const { id } of getSavedReadings(userId)?.list ?? []) {
    const saved = getSavedReadings(userId);
    if (!saved || saved.opened.length >= MAX_SAVED_READINGS) return;
    if (saved.opened.some((reading) => reading.id === id)) continue;
    const reading = await authorizedRequest(`/readings/${id}`, readingSchema);
    getSavedReadings(userId)?.actions.saveAhead(reading);
  }
}

async function preloadWords(userId: string) {
  const saved = getSavedReadings(userId);
  if (!saved || Platform.OS === "web") return;
  const picked = pickSentences(saved.opened);
  forgetOtherWords(userId, picked);
  const missing = getMissingWords(userId, picked);
  for (const ids of chunk(missing, MAX_SENTENCES_PER_REQUEST)) {
    if (!getSavedReadings(userId)) return;
    const { sentences } = await authorizedRequest(
      "/sentences/words",
      sentenceWordsResponseSchema,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      },
    );
    for (const { id, tokens } of sentences) saveWords(userId, id, { tokens });
  }
}

async function run(userId: string) {
  try {
    await preloadTexts(userId);
    await preloadWords(userId);
  } catch (error) {
    if (error instanceof ApiError || error instanceof ZodError) {
      logger.error("readings: could not load them ahead", error);
    }
  }
}

export function preloadReadings(userId: string): Promise<void> {
  const current = running.get(userId);
  if (current) return current;
  const next = run(userId).finally(() => running.delete(userId));
  running.set(userId, next);
  return next;
}
