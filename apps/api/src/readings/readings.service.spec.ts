import type { ConfigService } from "@nestjs/config";
import { beforeAll, describe, expect, it } from "vitest";
import { createDrizzleConfig } from "../config/database.config.js";
import type { Database } from "../db/relations.js";
import { readings, sentences, users } from "../db/schema.js";
import { ReadingsService } from "./readings.service.js";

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
});
