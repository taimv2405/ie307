import { parseMarkedText } from "@/lib/learning/text-spans";
import type { LearningLanguage } from "@/lib/learning/types";

import { EN_PHRASES } from "./phrases-en";
import { JA_PHRASES } from "./phrases-ja";
import {
  ACTIVITY_IDS,
  type ActivityId,
  type ActivityPhrase,
  type ActivityPhraseRow,
} from "./types";

const ROWS: Record<
  LearningLanguage,
  Record<ActivityId, ActivityPhraseRow[]>
> = {
  en: EN_PHRASES,
  ja: JA_PHRASES,
};

function toPhrases(
  language: LearningLanguage,
  activityId: ActivityId,
): ActivityPhrase[] {
  return ROWS[language][activityId].map(
    ([
      text,
      pronunciation,
      meaning,
      usage,
      grammarPattern,
      markedExample,
      exampleTranslation,
    ]) => ({
      // Saved plans keep these ids, so they must not depend on the row order.
      id: `${language}:${activityId}:${text}`,
      text,
      pronunciation,
      meaning,
      usage,
      grammarPattern,
      example: {
        ...parseMarkedText(markedExample),
        translation: exampleTranslation,
      },
    }),
  );
}

const PHRASES_BY_ID = new Map(
  (["en", "ja"] as const).flatMap((language) =>
    ACTIVITY_IDS.flatMap((activityId) =>
      toPhrases(language, activityId).map(
        (phrase) => [phrase.id, phrase] as const,
      ),
    ),
  ),
);

export function getActivityPhrases(
  language: LearningLanguage,
  activityId: ActivityId,
) {
  return toPhrases(language, activityId);
}

/** Ids from an older app version that no longer exist are dropped. */
export function getPhrasesByIds(ids: readonly string[]): ActivityPhrase[] {
  return ids.flatMap((id) => PHRASES_BY_ID.get(id) ?? []);
}
