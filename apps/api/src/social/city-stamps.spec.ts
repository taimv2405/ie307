import {
  type CityId,
  type CityStamp,
  DEFAULT_NAME_CARD,
  type SocialWsEvent,
  stampBookResponseSchema,
} from "@ie307/contracts";
import type { ConfigService } from "@nestjs/config";
import { eq } from "drizzle-orm";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { SILENT_AI } from "../../test/silent-ai.js";
import { createDrizzleConfig } from "../config/database.config.js";
import type { Database } from "../db/relations.js";
import { users } from "../db/schema.js";
import { PushService } from "../notifications/push.service.js";
import { pickShownStamps } from "./city-stamps.js";
import { FriendsService } from "./friends.service.js";
import { SocialService } from "./social.service.js";
import { VIRTUAL_PARTNERS } from "./virtual-partners.js";
import { SocialRealtimeHub } from "./ws-hub.js";

let db: Database;
let hub: SocialRealtimeHub;
let social: SocialService;
let friends: FriendsService;
let aliceId: number;
let userSeq = 0;

async function addUser(name: string, city: CityId | null = null) {
  userSeq += 1;
  const [user] = await db
    .insert(users)
    .values({ email: `stamp${userSeq}@example.com`, name, city })
    .returning({ id: users.id });
  return user.id;
}

/** Friends can open a chat without being matched first. */
async function openChat(userId: number, otherId: number) {
  await friends.addFriend(userId, otherId);
  await friends.addFriend(otherId, userId);
  return (await friends.openChat(userId, otherId)).id;
}

async function getCities(userId: number) {
  const book = stampBookResponseSchema.parse(await social.getStamps(userId));
  return book.stamps.map((stamp) => stamp.city);
}

function watchStamps() {
  const got: { userId: number; stamp: CityStamp }[] = [];
  vi.spyOn(hub, "sendToUser").mockImplementation(
    (userId: number, event: SocialWsEvent) => {
      if (event.type === "stamp") got.push({ userId, stamp: event.stamp });
    },
  );
  return got;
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
}, 60_000);

afterAll(() => {
  friends.onModuleDestroy();
  social.onModuleDestroy();
});

beforeEach(async () => {
  aliceId = await addUser("Alice", "hanoi");
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("city stamps", () => {
  it("come once both have written, to both of them", async () => {
    const got = watchStamps();
    const bobId = await addUser("Bob", "osaka");
    const roomId = await openChat(aliceId, bobId);

    await social.sendMessage(aliceId, roomId, { content: "こんにちは" });
    expect(await getCities(aliceId)).toEqual([]);

    await social.sendMessage(bobId, roomId, { content: "はじめまして" });
    await vi.waitFor(() => expect(got).toHaveLength(2));
    expect(got).toContainEqual({
      userId: aliceId,
      stamp: {
        city: "osaka",
        stampedAt: expect.any(String),
        partner: { id: bobId, name: "Bob" },
      },
    });
    expect(got).toContainEqual({
      userId: bobId,
      stamp: {
        city: "hanoi",
        stampedAt: expect.any(String),
        partner: { id: aliceId, name: "Alice" },
      },
    });
    expect(await getCities(aliceId)).toEqual(["osaka"]);

    await social.sendMessage(aliceId, roomId, { content: "元気？" });
    expect(await getCities(aliceId)).toEqual(["osaka"]);
    expect(got).toHaveLength(2);
  });

  it("need a city, and come later when it is added", async () => {
    const bobId = await addUser("Bob");
    const roomId = await openChat(aliceId, bobId);
    await social.sendMessage(aliceId, roomId, { content: "やあ" });
    await social.sendMessage(bobId, roomId, { content: "やあ" });
    expect(await getCities(aliceId)).toEqual([]);

    await db.update(users).set({ city: "nara" }).where(eq(users.id, bobId));
    expect(await getCities(aliceId)).toEqual(["nara"]);
  });

  it("are given once by each learner, however often they move", async () => {
    const bobId = await addUser("Bob", "kobe");
    const roomId = await openChat(aliceId, bobId);
    await social.sendMessage(aliceId, roomId, { content: "やあ" });
    await social.sendMessage(bobId, roomId, { content: "やあ" });
    expect(await getCities(aliceId)).toEqual(["kobe"]);

    await db.update(users).set({ city: "paris" }).where(eq(users.id, bobId));
    await social.sendMessage(bobId, roomId, { content: "引っ越しました" });
    expect(await getCities(aliceId)).toEqual(["kobe"]);
  });

  it("stay without a name when the other account is gone", async () => {
    const bobId = await addUser("Bob", "kyoto");
    const roomId = await openChat(aliceId, bobId);
    await social.sendMessage(aliceId, roomId, { content: "やあ" });
    await social.sendMessage(bobId, roomId, { content: "やあ" });
    await getCities(aliceId);

    await db.delete(users).where(eq(users.id, bobId));
    expect((await social.getStamps(aliceId)).stamps).toEqual([
      { city: "kyoto", stampedAt: expect.any(String), partner: null },
    ]);
  });

  it("show on a profile without telling who they came from", async () => {
    const bobId = await addUser("Bob", "sapporo");
    const roomId = await openChat(aliceId, bobId);
    await social.sendMessage(aliceId, roomId, { content: "やあ" });
    await social.sendMessage(bobId, roomId, { content: "やあ" });
    await getCities(aliceId);

    const { stamps } = await social.getLearnerProfile(bobId, aliceId);
    expect(stamps).toEqual({
      count: 1,
      shown: [{ city: "sapporo", stampedAt: expect.any(String) }],
    });
  });

  it("show for simulated learners, with a card of their own", async () => {
    const seed = VIRTUAL_PARTNERS[0];
    await social.getStamps(aliceId);
    const [row] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, seed.email));

    const profile = await social.getLearnerProfile(aliceId, row.id);
    expect(profile.look?.card).toEqual(seed.look.card);
    expect(profile.look?.season).toBe(seed.look.season);
    expect(profile.stamps.count).toBe(seed.stamps.length);
  });
});

describe("pickShownStamps", () => {
  const book = (["hue", "nara", "kobe", "lima"] as const).map((city) => ({
    city,
    stampedAt: "2026-12-26T00:00:00.000Z",
  }));
  const getShown = (picked?: CityId[]) =>
    pickShownStamps(book, picked).shown.map((stamp) => stamp.city);

  it("shows the newest until the learner picks some", () => {
    expect(getShown()).toEqual(["hue", "nara", "kobe"]);
    expect(getShown(DEFAULT_NAME_CARD.stamps)).toEqual(["hue", "nara", "kobe"]);
  });

  it("keeps the learner's order and skips what they don't have", () => {
    expect(getShown(["lima", "tokyo", "hue"])).toEqual(["lima", "hue"]);
  });
});
