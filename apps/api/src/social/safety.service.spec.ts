import {
  blockedLearnersResponseSchema,
  type CityId,
  learnerProfileResponseSchema,
  matchPreviewResponseSchema,
  NO_MATCH_FILTERS,
  type SocialWsEvent,
  stampBookResponseSchema,
} from "@ie307/contracts";
import { BadRequestException, NotFoundException } from "@nestjs/common";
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
import { climbBridges, users } from "../db/schema.js";
import { PushService } from "../notifications/push.service.js";
import { FriendsService } from "./friends.service.js";
import { SafetyService } from "./safety.service.js";
import { SocialService } from "./social.service.js";
import { SocialRealtimeHub } from "./ws-hub.js";

let db: Database;
let hub: SocialRealtimeHub;
let social: SocialService;
let friends: FriendsService;
let service: SafetyService;
let aliceId: number;
let bobId: number;
let userSeq = 0;

async function addUser(name: string, city: CityId | null = null) {
  userSeq += 1;
  const [user] = await db
    .insert(users)
    .values({ email: `safety${userSeq}@example.com`, name, city })
    .returning({ id: users.id });
  return user.id;
}

/** Friends with an open chat, the closest two learners get. */
async function openChat() {
  await friends.addFriend(aliceId, bobId);
  await friends.addFriend(bobId, aliceId);
  return (await friends.openChat(aliceId, bobId)).id;
}

function spyOnEvents() {
  const events: { userId: number; event: SocialWsEvent }[] = [];
  vi.spyOn(hub, "sendToUser").mockImplementation((userId, event) => {
    events.push({ userId, event });
  });
  return events;
}

const getProfile = async (viewerId: number, id: number) =>
  learnerProfileResponseSchema.parse(
    await social.getLearnerProfile(viewerId, id),
  );

const getRoomIds = async (userId: number) =>
  (await social.getRooms(userId)).rooms.map(({ id }) => id);

const preview = async (userId: number, filters = NO_MATCH_FILTERS) =>
  matchPreviewResponseSchema.parse(
    await social.previewMatch(userId, { filters }),
  );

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
  service = new SafetyService(db, social);
}, 60_000);

afterAll(() => {
  friends.onModuleDestroy();
  social.onModuleDestroy();
});

beforeEach(async () => {
  aliceId = await addUser("Alice", "hanoi");
  bobId = await addUser("Bob", "osaka");
});

afterEach(() => {
  social.leaveMatch(aliceId);
  social.leaveMatch(bobId);
  vi.restoreAllMocks();
});

describe("blocking", () => {
  it("lists who the learner blocked, and never who blocked them", async () => {
    const mine = blockedLearnersResponseSchema.parse(
      await service.block(aliceId, bobId),
    );
    expect(mine.blocked).toMatchObject([{ id: bobId, name: "Bob" }]);
    expect(await service.getBlocked(bobId)).toEqual({ blocked: [] });
    // A second time changes nothing.
    expect((await service.block(aliceId, bobId)).blocked).toHaveLength(1);
  });

  it("rejects the learner themselves and someone who does not exist", async () => {
    await expect(service.block(aliceId, aliceId)).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.block(aliceId, 999_999)).rejects.toThrow(
      NotFoundException,
    );
  });

  it("ends the friendship and the chat, and tells the app of the other", async () => {
    const roomId = await openChat();
    await db.insert(climbBridges).values({
      userId: bobId,
      partnerId: aliceId,
      startedAt: new Date(),
      partnerSince: new Date(),
    });
    const closed = vi.fn();
    social.onRoomClosed(closed);
    const events = spyOnEvents();

    await service.block(aliceId, bobId);

    expect(closed).toHaveBeenCalledWith(roomId, aliceId);
    expect(
      events
        .filter(({ userId }) => userId === bobId)
        .map(({ event }) => event.type),
    ).toEqual(["roomClosed", "friend"]);
    for (const id of [aliceId, bobId]) {
      expect((await friends.getFriends(id)).friends).toEqual([]);
    }
    const [bridge] = await db
      .select()
      .from(climbBridges)
      .where(eq(climbBridges.userId, bobId));
    expect(bridge.partnerId).toBeNull();
  });

  it("hides each from the other everywhere", async () => {
    const roomId = await openChat();
    await service.block(aliceId, bobId);

    for (const [viewer, other] of [
      [aliceId, bobId],
      [bobId, aliceId],
    ]) {
      expect(await getRoomIds(viewer)).toEqual([]);
      for (const attempt of [
        social.getRoomDetail(viewer, roomId),
        social.sendMessage(viewer, roomId, { content: "もしもし" }),
        social.getLearnerProfile(viewer, other),
        social.likeProfile(viewer, other, true),
        friends.addFriend(viewer, other),
      ]) {
        await expect(attempt).rejects.toThrow(NotFoundException);
      }
    }
  });

  it("gives the learners back to each other after an unblock, not as friends", async () => {
    const roomId = await openChat();
    await service.block(aliceId, bobId);
    // Only whoever blocked can take it back.
    await service.unblock(bobId, aliceId);
    expect(await getRoomIds(aliceId)).toEqual([]);

    expect(await service.unblock(aliceId, bobId)).toEqual({ blocked: [] });
    expect(await getRoomIds(aliceId)).toEqual([roomId]);
    const { room } = await social.getRoomDetail(bobId, roomId);
    expect(room.status).toBe("closed");
    expect((await friends.getFriends(aliceId)).friends).toEqual([]);
    expect(await friends.addFriend(bobId, aliceId)).toEqual({
      friendship: "sent",
    });
  });

  it("never matches the two, nor counts one for the other", async () => {
    vi.spyOn(hub, "getOnlineUserIds").mockReturnValue([aliceId, bobId]);
    const before = await preview(bobId);
    await service.block(aliceId, bobId);
    expect((await preview(bobId)).fitCount).toBe(before.fitCount - 1);

    expect(
      (await social.joinMatch(aliceId, { filters: NO_MATCH_FILTERS })).status,
    ).toBe("waiting");
    expect(
      (await social.joinMatch(bobId, { filters: NO_MATCH_FILTERS })).status,
    ).toBe("waiting");
  });

  it("also counts for a search that was already going on", async () => {
    const filters = { ...NO_MATCH_FILTERS, place: "city" as const };
    // Nobody lives in the same city, so they would be offered to each other.
    await social.joinMatch(aliceId, { filters });
    await service.block(bobId, aliceId);
    expect(
      (await social.joinMatch(bobId, { filters: NO_MATCH_FILTERS })).status,
    ).toBe("waiting");
  });

  it("works on simulated learners too", async () => {
    const [virtualId] = [...(await social.getVirtualPartners()).keys()];
    const before = await preview(aliceId);
    await service.block(aliceId, virtualId);
    expect((await preview(aliceId)).fitCount).toBeLessThanOrEqual(
      before.fitCount,
    );
    await expect(social.getLearnerProfile(aliceId, virtualId)).rejects.toThrow(
      NotFoundException,
    );
  });
});

describe("reporting", () => {
  const listFor = async (id: number) =>
    (await service.listReports()).filter(({ reportedId }) => reportedId === id);

  it("keeps the reason, the note, and the chat the two share", async () => {
    const roomId = await openChat();
    await service.block(aliceId, bobId);
    await service.report(aliceId, bobId, {
      reason: "spam",
      note: "Same link again",
      roomId,
    });
    expect(await listFor(bobId)).toMatchObject([
      {
        reason: "spam",
        note: "Same link again",
        roomId,
        reporterId: aliceId,
        reporterName: "Alice",
      },
    ]);
  });

  it("drops a chat that is not theirs", async () => {
    const roomId = await openChat();
    const carolId = await addUser("Carol");
    await service.report(aliceId, carolId, { reason: "other", roomId });
    expect(await listFor(carolId)).toMatchObject([
      { reason: "other", note: null, roomId: null },
    ]);
  });

  it("rejects the learner themselves and someone who does not exist", async () => {
    await expect(
      service.report(aliceId, aliceId, { reason: "other" }),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.report(aliceId, 999_999, { reason: "other" }),
    ).rejects.toThrow(NotFoundException);
  });
});

describe("hiding the city", () => {
  beforeEach(async () => {
    await db.update(users).set({ hideCity: true }).where(eq(users.id, bobId));
  });

  it("leaves it out for others, but not for the learner", async () => {
    const roomId = await openChat();
    expect((await getProfile(aliceId, bobId)).city).toBeNull();
    expect((await getProfile(bobId, bobId)).city).toBe("osaka");
    expect((await friends.getFriends(aliceId)).friends[0].city).toBeNull();
    const { room } = await social.getRoomDetail(aliceId, roomId);
    expect(room.partner.city).toBeNull();
  });

  it("gives no stamp, and takes the name off one given before", async () => {
    const roomId = await openChat();
    const getStamps = async () =>
      stampBookResponseSchema.parse(await social.getStamps(aliceId)).stamps;
    await social.sendMessage(aliceId, roomId, { content: "はじめまして" });
    await social.sendMessage(bobId, roomId, { content: "よろしく" });
    expect(await getStamps()).toEqual([]);

    await db.update(users).set({ hideCity: false }).where(eq(users.id, bobId));
    expect(await getStamps()).toMatchObject([
      { city: "osaka", partner: { id: bobId } },
    ]);
    await db.update(users).set({ hideCity: true }).where(eq(users.id, bobId));
    expect(await getStamps()).toMatchObject([{ city: "osaka", partner: null }]);
  });

  it("fits no filter on places, while their own filters still work", async () => {
    vi.spyOn(hub, "getOnlineUserIds").mockReturnValue([aliceId, bobId]);
    const inJapan = { ...NO_MATCH_FILTERS, place: "japan" as const };
    const hidden = (await preview(aliceId, inJapan)).fitCount;
    await db.update(users).set({ hideCity: false }).where(eq(users.id, bobId));
    expect((await preview(aliceId, inJapan)).fitCount).toBe(hidden + 1);

    await db.update(users).set({ hideCity: true }).where(eq(users.id, bobId));
    const nearby = { ...NO_MATCH_FILTERS, place: "city" as const };
    const neighbourId = await addUser("Neighbour", "osaka");
    await social.joinMatch(neighbourId, { filters: NO_MATCH_FILTERS });
    const { status, room } = await social.joinMatch(bobId, { filters: nearby });
    expect(status).toBe("matched");
    expect(room?.partner.id).toBe(neighbourId);
  });
});

describe("hiding being online", () => {
  beforeEach(async () => {
    vi.spyOn(hub, "getOnlineUserIds").mockReturnValue([aliceId, bobId]);
    vi.spyOn(hub, "isUserOnline").mockReturnValue(true);
    await db.update(users).set({ hideOnline: true }).where(eq(users.id, bobId));
  });

  it("looks offline to others", async () => {
    await openChat();
    expect((await getProfile(aliceId, bobId)).isOnline).toBe(false);
    expect((await getProfile(bobId, aliceId)).isOnline).toBe(true);
    expect((await friends.getFriends(aliceId)).friends[0].isOnline).toBe(false);
    expect((await preview(aliceId)).friendIds).toEqual([]);
  });

  it("is only counted while they search, and still not as a friend", async () => {
    await openChat();
    const { fitCount } = await preview(aliceId);
    await social.joinMatch(bobId, { filters: NO_MATCH_FILTERS });
    const searching = await preview(aliceId);
    expect(searching.fitCount).toBe(fitCount + 1);
    expect(searching.friendIds).toEqual([]);
  });
});
