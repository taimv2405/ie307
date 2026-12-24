import { parseArgs } from "node:util";
import { ConfigService } from "@nestjs/config";
import { eq } from "drizzle-orm";
import { createDrizzleConfig } from "../config/database.config.js";
import type { Database } from "./relations.js";
import { readings, sentences, users } from "./schema.js";
import { SEED_READINGS } from "./seed-readings-data.js";

async function connect(): Promise<{
  db: Database;
  close: () => Promise<void>;
}> {
  const options = await createDrizzleConfig(new ConfigService());
  if (options.db) {
    const { db } = options;
    return {
      db: db as unknown as Database,
      close: () => db.$client.close(),
    };
  }
  const { drizzle, connection, relations } = options;
  const db = drizzle({ connection, relations });
  return { db, close: () => db.$client.end() };
}

async function seedReadings(db: Database, email: string) {
  return db.transaction(async (tx) => {
    const [user] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email));
    if (!user) {
      throw new Error(`No account uses ${email}. Sign up in the app first.`);
    }

    const existing = await tx
      .select({ title: readings.title })
      .from(readings)
      .where(eq(readings.userId, user.id));
    const titles = new Set(existing.map(({ title }) => title));
    const missing = SEED_READINGS.filter(({ title }) => !titles.has(title));

    for (const { title, createdAt, sentences: texts } of missing.toReversed()) {
      const [reading] = await tx
        .insert(readings)
        .values({ userId: user.id, title, createdAt })
        .returning({ id: readings.id });
      await tx.insert(sentences).values(
        texts.map((text, sortOrder) => ({
          readingId: reading.id,
          sortOrder,
          text,
        })),
      );
    }
    return missing.length;
  });
}

async function main() {
  const { values } = parseArgs({ options: { email: { type: "string" } } });
  const email = values.email?.trim().toLowerCase();
  if (!email) {
    throw new Error("Usage: pnpm -F api db:seed:readings --email <email>");
  }

  const { db, close } = await connect();
  try {
    const added = await seedReadings(db, email);
    console.log(
      `Added ${added} readings, ${SEED_READINGS.length - added} were already there.`,
    );
  } finally {
    await close();
  }
}

main().catch((error: unknown) => {
  console.error(
    "Readings seed failed:",
    error instanceof Error ? error.message : "Unknown error",
  );
  process.exitCode = 1;
});
