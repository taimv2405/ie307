import { defineRelations } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "./schema.js";

export const relations = defineRelations(schema, (r) => ({
  users: {
    readings: r.many.readings(),
    speakingAttempts: r.many.speakingAttempts(),
  },
  speakingGroups: {
    topics: r.many.speakingTopics(),
  },
  speakingTopics: {
    group: r.one.speakingGroups({
      from: r.speakingTopics.groupId,
      to: r.speakingGroups.id,
    }),
    phrases: r.many.speakingPhrases(),
  },
  speakingPhrases: {
    topic: r.one.speakingTopics({
      from: r.speakingPhrases.topicId,
      to: r.speakingTopics.id,
    }),
    attempts: r.many.speakingAttempts(),
  },
  speakingAttempts: {
    user: r.one.users({
      from: r.speakingAttempts.userId,
      to: r.users.id,
    }),
    phrase: r.one.speakingPhrases({
      from: r.speakingAttempts.phraseId,
      to: r.speakingPhrases.id,
    }),
  },
  readings: {
    user: r.one.users({ from: r.readings.userId, to: r.users.id }),
    sentences: r.many.sentences(),
  },
  sentences: {
    reading: r.one.readings({ from: r.sentences.readingId, to: r.readings.id }),
  },
}));

export type Database = NodePgDatabase<typeof relations>;
