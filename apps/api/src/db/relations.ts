import { defineRelations } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "./schema.js";

export const relations = defineRelations(schema, (r) => ({
  users: {
    readings: r.many.readings(),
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
