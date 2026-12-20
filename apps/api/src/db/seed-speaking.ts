import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { speakingDataset } from "../speaking/speaking-dataset.js";
import { speakingGroups, speakingTopics, speakingPhrases } from "./schema.js";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required");

  const pool = new Pool({ connectionString: url });
  try {
    const db = drizzle({ client: pool });
    await db.transaction(async (tx) => {
      for (const { topics, ...group } of speakingDataset) {
        await tx.insert(speakingGroups).values(group).onConflictDoNothing({
          target: speakingGroups.id,
        });
        for (const { phrases, ...topic } of topics) {
          await tx
            .insert(speakingTopics)
            .values({
              ...topic,
              groupId: group.id,
            })
            .onConflictDoNothing({ target: speakingTopics.id });
          for (const phrase of phrases) {
            await tx
              .insert(speakingPhrases)
              .values({
                ...phrase,
                topicId: topic.id,
              })
              .onConflictDoNothing({ target: speakingPhrases.id });
          }
        }
      }
    });
    console.log("Speaking dataset seed completed (existing IDs preserved).");
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(
    "Speaking seed failed:",
    error instanceof Error ? error.message : "Unknown error",
  );
  process.exitCode = 1;
});
