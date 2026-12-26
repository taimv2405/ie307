import type { ActivityPhrase, AnyActivityId } from "@ie307/contracts";
import type { activityPhrases } from "../../db/schema.js";

export function toActivityPhrase(
  row: typeof activityPhrases.$inferSelect,
): ActivityPhrase {
  return {
    id: row.id,
    activityId: row.activityId as AnyActivityId | null,
    readingTitle: row.readingTitle,
    isFromChat: row.isFromChat,
    text: row.text,
    pronunciation: row.pronunciation,
    meaning: row.meaning,
    usage: row.usage,
    grammarPattern: row.grammarPattern,
    example: {
      text: row.exampleText,
      translation: row.exampleTranslation,
      spans: row.exampleSpans,
    },
  };
}
