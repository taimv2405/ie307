import {
  ACTIVITY_IDS,
  LEARNING_LANGUAGES,
  type ActivityId,
  type LearningLanguage,
} from "@ie307/contracts";
import type { activityPhrases } from "../../db/schema.js";
import { parseMarkedText } from "./marked-text.js";
import type { ActivityPhraseRow } from "./phrase-row.js";
import { EN_PHRASES } from "./phrases-en.js";
import { JA_PHRASES } from "./phrases-ja.js";

const ROWS: Record<
  LearningLanguage,
  Record<ActivityId, ActivityPhraseRow[]>
> = {
  en: EN_PHRASES,
  ja: JA_PHRASES,
};

/** The ready-made phrases as table rows. */
export const PHRASE_DATASET: (typeof activityPhrases.$inferInsert)[] =
  LEARNING_LANGUAGES.flatMap((language) =>
    ACTIVITY_IDS.flatMap((activityId) =>
      ROWS[language][activityId].map(
        (
          [
            text,
            pronunciation,
            meaning,
            usage,
            grammarPattern,
            markedExample,
            exampleTranslation,
          ],
          sortOrder,
        ) => {
          const example = parseMarkedText(markedExample);
          return {
            // Plans and cards keep these ids, so they never follow the order.
            id: `${language}:${activityId}:${text}`,
            language,
            activityId,
            text,
            pronunciation,
            meaning,
            usage,
            grammarPattern,
            exampleText: example.text,
            exampleTranslation,
            exampleSpans: example.spans,
            sortOrder,
            isActive: true,
          };
        },
      ),
    ),
  );
