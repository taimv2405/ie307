import { eq } from "drizzle-orm";
import type { ConfigService } from "@nestjs/config";
import { beforeAll, describe, expect, it } from "vitest";
import { createDrizzleConfig } from "../config/database.config.js";
import type { Database } from "../db/relations.js";
import { readings, sentences, users } from "../db/schema.js";
import { ReadingsService } from "./readings.service.js";
import { BadRequestException } from "@nestjs/common";

let db: Database;
let service: ReadingsService;

async function addUser(email: string) {
  const [user] = await db
    .insert(users)
    .values({ email, name: "Learner" })
    .returning({ id: users.id });
  return user.id;
}

async function addReading(userId: number, title: string) {
  const [reading] = await db
    .insert(readings)
    .values({ userId, title })
    .returning({ id: readings.id });
  await db
    .insert(sentences)
    .values({ readingId: reading.id, sortOrder: 0, text: `${title}.` });
  return reading.id;
}

beforeAll(async () => {
  const config = {
    getOrThrow: () => "pglite://memory",
  } as unknown as ConfigService;
  const options = await createDrizzleConfig(config);
  if (!("db" in options)) throw new Error("Expected an embedded database");
  db = options.db as unknown as Database;
  service = new ReadingsService(db);
}, 60_000);

describe("readings", () => {
  it("only show up for the learner they belong to", async () => {
    const learner = await addUser("learner@example.com");
    const stranger = await addUser("stranger@example.com");
    const own = await addReading(learner, "Mine");
    const other = await addReading(stranger, "Theirs");

    const list = await service.findAll(learner);
    expect(list.map(({ id }) => id)).toEqual([own]);
    expect(await service.findOne(learner, own)).toMatchObject({
      title: "Mine",
      sentences: [{ text: "Mine." }],
    });
    expect(await service.findOne(learner, other)).toBeUndefined();
  });

  it("creates a reading with split sentences in order", async () => {
    const learner = await addUser("writer@example.com");

    const created = await service.create(learner, {
      title: "Chapter 1",
      text: "It was a bright day. Dr. Lee smiled!",
    });

    expect(created.title).toBe("Chapter 1");
    expect(created.sentences).toMatchObject([
      { sortOrder: 0, text: "It was a bright day." },
      { sortOrder: 1, text: "Dr. Lee smiled!" },
    ]);

    const loaded = await service.findOne(learner, created.id);
    expect(loaded?.sentences).toHaveLength(2);
  });

  it("rejects text with no sentences", async () => {
    const learner = await addUser("empty@example.com");

    await expect(
      service.create(learner, { title: null, text: "   \n  " }),
    ).rejects.toThrow(BadRequestException);
  });

  it("deletes only a reading belonging to the learner and cascades its sentences", async () => {
    const owner = await addUser("owner-del@example.com");
    const stranger = await addUser("stranger-del@example.com");
    const readingId = await addReading(owner, "To delete");

    expect(await service.remove(stranger, readingId)).toBe(false);
    expect(await service.findOne(owner, readingId)).toBeDefined();

    expect(await service.remove(owner, readingId)).toBe(true);
    expect(await service.remove(owner, readingId)).toBe(false);
    expect(await service.findOne(owner, readingId)).toBeUndefined();

    const remainingSentences = await db
      .select({ id: sentences.id })
      .from(sentences)
      .where(eq(sentences.readingId, readingId));
    expect(remainingSentences).toHaveLength(0);
  });
});
