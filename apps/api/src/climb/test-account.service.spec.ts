import { CITIES, CLIMB_FLOORS, CLIMB_RULES } from "@ie307/contracts";
import type { ConfigService } from "@nestjs/config";
import { eq } from "drizzle-orm";
import { beforeAll, expect, it } from "vitest";
import { createDrizzleConfig } from "../config/database.config.js";
import type { Database } from "../db/relations.js";
import { cityStamps, climbFloors, users } from "../db/schema.js";
import { verifyPassword } from "../modules/auth/utils/auth.crypto.js";
import {
  TEST_ACCOUNT_EMAIL,
  TestAccountService,
} from "./test-account.service.js";

let db: Database;

const configOf = (values: Record<string, string>) =>
  ({
    get: (name: string) => values[name],
    getOrThrow: (name: string) => values[name],
  }) as unknown as ConfigService;

const start = (values: Record<string, string>) =>
  new TestAccountService(db, configOf(values)).onApplicationBootstrap();

const getAccount = async () =>
  (await db.select().from(users).where(eq(users.email, TEST_ACCOUNT_EMAIL))).at(
    0,
  );

beforeAll(async () => {
  const options = await createDrizzleConfig(
    configOf({ DATABASE_URL: "pglite://memory" }),
  );
  if (!("db" in options)) throw new Error("Expected embedded PGlite DB");
  db = options.db as unknown as Database;
}, 60_000);

it("is only made with a password", async () => {
  await start({ DATABASE_URL: "pglite://memory" });
  await start({ DATABASE_URL: "pglite://memory", TEST_ACCOUNT_PASSWORD: " " });
  expect(await getAccount()).toBeUndefined();
});

it("is made on the server too", async () => {
  await start({
    DATABASE_URL: "postgres://db.example.com/ie307",
    TEST_ACCOUNT_PASSWORD: "open-sesame",
  });
  expect(await getAccount()).toBeDefined();
});

it("owns everything, also after another start with a new password", async () => {
  const local = { DATABASE_URL: "pglite://memory" };
  await start({ ...local, TEST_ACCOUNT_PASSWORD: "open-sesame" });
  await start({ ...local, TEST_ACCOUNT_PASSWORD: "another-one" });

  const account = (await getAccount())!;
  expect(await verifyPassword("another-one", account.passwordHash!)).toBe(true);
  expect(account.setUpAt).not.toBeNull();

  const floors = await db
    .select()
    .from(climbFloors)
    .where(eq(climbFloors.userId, account.id));
  expect(floors).toHaveLength(CLIMB_FLOORS.length);
  for (const { floor, points, clearedAt } of floors) {
    expect(points).toBe(CLIMB_RULES[floor].points);
    expect(clearedAt).not.toBeNull();
  }
  const stamps = await db
    .select()
    .from(cityStamps)
    .where(eq(cityStamps.userId, account.id));
  expect(stamps).toHaveLength(CITIES.length);
});
