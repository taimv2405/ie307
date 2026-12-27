import type { CreateReading } from "@ie307/contracts";
import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, count, desc, eq, sql } from "drizzle-orm";
import type { Database } from "../db/relations.js";
import { readings, sentences } from "../db/schema.js";
import { splitSentences } from "./split-sentences.js";

@Injectable()
export class ReadingsService {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  findAll(userId: number) {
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
      .where(eq(readings.userId, userId))
      .groupBy(readings.id)
      .orderBy(desc(readings.id));
  }

  findOne(userId: number, id: number) {
    return this.db.query.readings.findFirst({
      columns: { id: true, title: true, createdAt: true },
      where: { id, userId },
      with: {
        sentences: {
          columns: { id: true, sortOrder: true, text: true },
          orderBy: { sortOrder: "asc" },
        },
      },
    });
  }

  async create(userId: number, input: CreateReading) {
    const parts = splitSentences(input.text);
    if (parts.length === 0) {
      throw new BadRequestException(
        "Reading text must contain at least one sentence",
      );
    }

    return this.db.transaction(async (tx) => {
      const [reading] = await tx
        .insert(readings)
        .values({
          userId,
          title: input.title,
        })
        .returning({
          id: readings.id,
          title: readings.title,
          createdAt: readings.createdAt,
        });

      const insertedSentences = await tx
        .insert(sentences)
        .values(
          parts.map((text, sortOrder) => ({
            readingId: reading.id,
            sortOrder,
            text,
          })),
        )
        .returning({
          id: sentences.id,
          sortOrder: sentences.sortOrder,
          text: sentences.text,
        });

      return {
        ...reading,
        sentences: insertedSentences,
      };
    });
  }

  async remove(userId: number, id: number): Promise<boolean> {
    const deleted = await this.db
      .delete(readings)
      .where(and(eq(readings.id, id), eq(readings.userId, userId)))
      .returning({ id: readings.id });
    return deleted.length > 0;
  }
}
