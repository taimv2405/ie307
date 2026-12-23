import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { Logger } from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { relations } from "../db/relations.js";

const logger = new Logger("DatabaseConfig");

function resolveApiRoot(): string {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(currentDir, "..", ".."),
    path.resolve(currentDir, "..", "..", ".."),
    process.cwd(),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, "drizzle"))) {
      return dir;
    }
  }
  return process.cwd();
}

export async function createDrizzleConfig(config: ConfigService) {
  const databaseUrl = config.getOrThrow<string>("DATABASE_URL").trim();

  if (databaseUrl.startsWith("pglite://")) {
    const apiRoot = resolveApiRoot();
    const rawTarget = databaseUrl.slice("pglite://".length);
    const dataDir =
      rawTarget === "memory" || rawTarget === ":memory:"
        ? undefined
        : path.resolve(apiRoot, rawTarget || ".pgdata");

    const client = dataDir ? new PGlite(dataDir) : new PGlite();
    await client.waitReady;
    const db = drizzlePglite({ client, relations });

    const migrationsFolder = path.join(apiRoot, "drizzle");
    await migratePglite(db, { migrationsFolder });
    logger.log(
      `PostgreSQL (PGlite) ready at ${dataDir ?? "in-memory"} with Drizzle migrations applied`,
    );

    return { db };
  }

  return {
    drizzle: drizzlePg,
    connection: databaseUrl,
    relations,
  };
}
