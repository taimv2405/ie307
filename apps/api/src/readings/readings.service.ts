import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { count, desc, eq, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { readings, sentences } from "../db/schema.js";

@Injectable()
export class ReadingsService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  // TODO: list only the signed-in user's readings once sign-in exists.
  findAll() {
    const firstSentence = this.db
      .select({ text: sentences.text })
      .from(sentences)
      .where(eq(sentences.readingId, readings.id))
      .orderBy(sentences.sortOrder)
      .limit(1);

    return this.db
      .select({
        id: readings.id,
        title: readings.title,
        createdAt: readings.createdAt,
        sentenceCount: count(sentences.id),
        preview: sql<string | null>`(${firstSentence})`,
      })
      .from(readings)
      .leftJoin(sentences, eq(sentences.readingId, readings.id))
      .groupBy(readings.id)
      .orderBy(desc(readings.id));
  }
}
