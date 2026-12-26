import { randomUUID } from "node:crypto";
import type { SocialWsEvent } from "@ie307/contracts";
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { SILENT_AI } from "../../test/silent-ai.js";
import { createDrizzleConfig } from "../config/database.config.js";
import type { Database } from "../db/relations.js";
import {
  examAttempts,
  feedback,
  refreshTokens,
  userReports,
  users,
} from "../db/schema.js";
import { hashPassword } from "../modules/auth/utils/auth.crypto.js";
import { PushService } from "../notifications/push.service.js";
import { FriendsService } from "../social/friends.service.js";
import { SocialService } from "../social/social.service.js";
import { SocialRealtimeHub } from "../social/ws-hub.js";
import { AccountService } from "./account.service.js";

let db: Database;
let hub: SocialRealtimeHub;
let social: SocialService;
let friends: FriendsService;
let service: AccountService;
let userSeq = 0;

async function addUser(name: string, password?: string) {
  userSeq += 1;
  const [user] = await db
    .insert(users)
    .values({
      email: `account${userSeq}@example.com`,
      name,
      passwordHash: password ? await hashPassword(password) : null,
    })
    .returning({ id: users.id });
  return user.id;
}

beforeAll(async () => {
  const config = {
    get: () => undefined,
    getOrThrow: () => "pglite://memory",
  } as unknown as ConfigService;
  const options = await createDrizzleConfig(config);
  if (!("db" in options)) throw new Error("Expected embedded PGlite DB");
  db = options.db as unknown as Database;
  hub = new SocialRealtimeHub(config);
  const push = new PushService(db);
  social = new SocialService(db, hub, push, SILENT_AI);
  social.onModuleInit();
  friends = new FriendsService(db, hub, push, social);
  service = new AccountService(db, social, hub);
}, 60_000);

afterAll(() => {
  friends.onModuleDestroy();
  social.onModuleDestroy();
});

it("can remove an account whatever belongs to it", async () => {
  // A table that keeps its rows would make the deletion fail.
  const { rows } = (await db.execute(sql`
    select conrelid::regclass::text as "table" from pg_constraint
    where contype = 'f' and confrelid = 'users'::regclass
      and confdeltype not in ('c', 'n')
  `)) as unknown as { rows: unknown[] };
  expect(rows).toEqual([]);
});

it("needs the right password when the account has one", async () => {
  const id = await addUser("Alice", "sakura-2026");
  await expect(service.deleteAccount(id, {})).rejects.toThrow(
    BadRequestException,
  );
  await expect(
    service.deleteAccount(id, { password: "sakura-2025" }),
  ).rejects.toThrow(ForbiddenException);
  expect(await db.$count(users, eq(users.id, id))).toBe(1);

  await service.deleteAccount(id, { password: "sakura-2026" });
  expect(await db.$count(users, eq(users.id, id))).toBe(0);
  await expect(service.deleteAccount(id, {})).rejects.toThrow(
    NotFoundException,
  );
});

it("takes everything along and tells the people it was talking to", async () => {
  const aliceId = await addUser("Alice");
  const bobId = await addUser("Bob");
  await friends.addFriend(aliceId, bobId);
  await friends.addFriend(bobId, aliceId);
  const { id: roomId } = await friends.openChat(aliceId, bobId);
  await social.sendMessage(aliceId, roomId, { content: "じゃあね" });
  await db.insert(refreshTokens).values({
    userId: aliceId,
    tokenHash: randomUUID(),
    familyId: "family",
    expiresAt: new Date(),
  });
  await db.insert(examAttempts).values({
    userId: aliceId,
    paperId: null,
    level: "N5",
    mode: "mock",
    correct: 1,
    total: 1,
    percentage: 100,
    passed: true,
    durationSec: 1,
    wrongQuestionIds: [],
    correctQuestionIds: [],
  });
  await db
    .insert(userReports)
    .values({ reporterId: aliceId, reportedId: bobId, reason: "spam" });
  await db.insert(feedback).values({
    userId: aliceId,
    kind: "idea",
    text: "More kanji",
    appVersion: "1.0.0",
    platform: "web",
  });
  const events: { userId: number; event: SocialWsEvent }[] = [];
  vi.spyOn(hub, "sendToUser").mockImplementation((userId, event) => {
    events.push({ userId, event });
  });
  const disconnect = vi.spyOn(hub, "disconnectUser");

  await service.deleteAccount(aliceId, {});

  expect(events).toContainEqual({
    userId: bobId,
    event: { type: "roomClosed", roomId },
  });
  expect(disconnect).toHaveBeenCalledWith(aliceId);
  expect((await social.getRooms(bobId)).rooms).toEqual([]);
  expect((await friends.getFriends(bobId)).friends).toEqual([]);
  expect(
    await db.$count(refreshTokens, eq(refreshTokens.userId, aliceId)),
  ).toBe(0);
  // What the team was told stays, without a name.
  expect(
    await db
      .select({ reporterId: userReports.reporterId })
      .from(userReports)
      .where(eq(userReports.reportedId, bobId)),
  ).toEqual([{ reporterId: null }]);
  expect(await db.select({ userId: feedback.userId }).from(feedback)).toEqual([
    { userId: null },
  ]);
});
