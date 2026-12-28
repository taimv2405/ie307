import {
  hasJapanese,
  type Reading,
  type ReadTextResponse,
  readTextResponseSchema,
} from "@ie307/contracts";
import { Platform } from "react-native";

import {
  getSavedNames,
  readSavedData,
  removeSavedData,
  writeSavedData,
} from "@/lib/persisted-store";

import { getSavedReadings } from "./saved-readings";

export const MAX_CHARACTERS_WITH_WORDS = 40_000;

const PREFIX = "sentenceWords:";
const toName = (userId: string, sentenceId: number) =>
  `${PREFIX}${sentenceId}:${userId}`;

export function getSavedWords(
  userId: string | undefined,
  sentenceId: number | undefined,
) {
  if (userId === undefined || sentenceId === undefined) return undefined;
  const name = toName(userId, sentenceId);
  return readSavedData(name, readTextResponseSchema) ?? undefined;
}

export function saveWords(
  userId: string | undefined,
  sentenceId: number,
  { tokens }: ReadTextResponse,
) {
  if (Platform.OS === "web" || !userId || !getSavedReadings(userId)) return;
  writeSavedData(toName(userId, sentenceId), { tokens });
}

export function pickSentences(readings: readonly Reading[]): number[] {
  let left = MAX_CHARACTERS_WITH_WORDS;
  return readings.flatMap(({ sentences }) => {
    const japanese = sentences.filter(({ text }) => hasJapanese(text));
    const length = japanese.reduce((sum, { text }) => sum + text.length, 0);
    if (length > left) return [];
    left -= length;
    return japanese.map(({ id }) => id);
  });
}

export function forgetOtherWords(userId: string, sentenceIds: number[]) {
  const kept = new Set(sentenceIds.map((id) => toName(userId, id)));
  removeSavedData(
    (name) =>
      name.startsWith(PREFIX) && name.endsWith(`:${userId}`) && !kept.has(name),
  );
}

export function getMissingWords(userId: string, sentenceIds: number[]) {
  const names = new Set(getSavedNames());
  return sentenceIds.filter((id) => !names.has(toName(userId, id)));
}
