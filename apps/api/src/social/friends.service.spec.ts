import {
  friendsResponseSchema,
  leaderboardResponseSchema,
  matchPreviewResponseSchema,
  NO_MATCH_FILTERS,
  socialWsEventSchema,
} from "@ie307/contracts";
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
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
import { createDrizzleConfig } from "../config/database.config.js";
import type { Database } from "../db/relations.js";
import { users } from "../db/schema.js";
import { PushService } from "../notifications/push.service.js";
import { FriendsService } from "./friends.service.js";
import { SocialService } from "./social.service.js";
import { VIRTUAL_PARTNERS } from "./virtual-partners.js";
import { SocialRealtimeHub } from "./ws-hub.js";

let db: Database;
let hub: SocialRealtimeHub;
let push: PushService;
let social: SocialService;
let service: FriendsService;
let aliceId: number;
let bobId: number;
let userSeq = 0;

async function addUser(name: string) {
  userSeq += 1;
  const [user] = await db
    .insert(users)
    .values({ email: `friend${userSeq}@example.com`, name })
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
  push = new PushService(db);
  social = new SocialService(db, hub, push);
  social.onModuleInit();
  service = new FriendsService(db, hub, push, social);
}, 60_000);

afterAll(() => {
  service.onModuleDestroy();
  social.onModuleDestroy();
});

beforeEach(async () => {
  aliceId = await addUser("Alice");
  bobId = await addUser("Bob");
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function befriend() {
  await service.addFriend(aliceId, bobId);
  await service.addFriend(bobId, aliceId);
}

/** As the app works it out from the lists. */
async function getFriendship(viewerId: number, otherId: number) {
  const { friends, requests, sentIds } = await getLists(viewerId);
  if (friends.includes(otherId)) return "friends";
  if (requests.includes(otherId)) return "received";
  return sentIds.includes(otherId) ? "sent" : "none";
}

async function getLists(userId: number) {
  const lists = friendsResponseSchema.parse(await service.getFriends(userId));
  return {
    friends: lists.friends.map(({ id }) => id),
    requests: lists.requests.map(({ id }) => id),
    sentIds: lists.sentIds,
  };
}

function spyOnEvents() {
  const send = vi.spyOn(hub, "sendToUser");
  return () =>
    send.mock.calls.map(([userId, event]) => {
      const parsed = socialWsEventSchema.parse(event);
      return parsed.type === "friend"
        ? { to: userId, about: parsed.partner.id, now: parsed.friendship }
        : null;
    });
}

describe("becoming friends", () => {
  it("asks first, and is friends once the other accepts", async () => {
    const getEvents = spyOnEvents();
    expect(await service.addFriend(aliceId, bobId)).toEqual({
      friendship: "sent",
    });
    expect(await getFriendship(bobId, aliceId)).toBe("received");
    expect(await getLists(bobId)).toEqual({
      friends: [],
      requests: [aliceId],
      sentIds: [],
    });
    expect(await getLists(aliceId)).toEqual({
      friends: [],
      requests: [],
      sentIds: [bobId],
    });

    expect(await service.addFriend(bobId, aliceId)).toEqual({
      friendship: "friends",
    });
    expect((await getLists(aliceId)).friends).toEqual([bobId]);
    expect(await getLists(bobId)).toEqual({
      friends: [aliceId],
      requests: [],
      sentIds: [],
    });
    expect(getEvents()).toEqual([
      { to: bobId, about: aliceId, now: "received" },
      { to: aliceId, about: bobId, now: "friends" },
    ]);
  });

  it("tells the other learner only once, however often it is tapped", async () => {
    const getEvents = spyOnEvents();
    await Promise.all([
      service.addFriend(aliceId, bobId),
      service.addFriend(aliceId, bobId),
    ]);
    await service.addFriend(aliceId, bobId);
    expect(getEvents()).toHaveLength(1);
  });

  it("notifies a phone only when its owner is not looking at the app", async () => {
    const sendPush = vi.spyOn(push, "send").mockResolvedValue();
    vi.spyOn(hub, "isUserLooking").mockImplementation((id) => id === aliceId);
    await befriend();
    expect(sendPush).toHaveBeenCalledTimes(1);
    expect(sendPush).toHaveBeenCalledWith(
      bobId,
      expect.objectContaining({ title: "Alice", data: { screen: "friends" } }),
    );
  });

  it("refuses oneself and learners who do not exist", async () => {
    await expect(service.addFriend(aliceId, aliceId)).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.addFriend(aliceId, 9_999_999)).rejects.toThrow(
      NotFoundException,
    );
  });

  it("makes friends with a simulated learner, unless the request is taken back", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const virtualIds = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, VIRTUAL_PARTNERS[0].email));
      const virtualId = virtualIds[0].id;
      await service.addFriend(aliceId, virtualId);
      await service.addFriend(bobId, virtualId);
      await service.removeFriend(bobId, virtualId);
      vi.runAllTimers();
    } finally {
      vi.useRealTimers();
    }
    await vi.waitFor(async () => {
      expect((await getLists(aliceId)).friends).toHaveLength(1);
    });
    expect((await getLists(bobId)).friends).toHaveLength(0);
  });
});

describe("saying no", () => {
  it("lets the one who asked take it back", async () => {
    await service.addFriend(aliceId, bobId);
    const getEvents = spyOnEvents();
    await service.removeFriend(aliceId, bobId);
    expect(await getFriendship(bobId, aliceId)).toBe("none");
    expect(getEvents()).toEqual([{ to: bobId, about: aliceId, now: "none" }]);
  });

  it("turns a request down quietly, and for good", async () => {
    await service.addFriend(aliceId, bobId);
    const getEvents = spyOnEvents();
    await service.removeFriend(bobId, aliceId);
    expect(await getFriendship(bobId, aliceId)).toBe("none");
    expect(await getFriendship(aliceId, bobId)).toBe("sent");

    await service.removeFriend(aliceId, bobId);
    expect(await getFriendship(aliceId, bobId)).toBe("none");
    expect(await service.addFriend(aliceId, bobId)).toEqual({
      friendship: "sent",
    });
    expect(await getFriendship(bobId, aliceId)).toBe("none");
    expect(getEvents()).toEqual([]);
  });

  it("still lets the one who said no change their mind", async () => {
    await service.addFriend(aliceId, bobId);
    await service.removeFriend(bobId, aliceId);
    expect((await service.addFriend(bobId, aliceId)).friendship).toBe(
      "friends",
    );
  });

  it("asks anew when the other request was already taken back", async () => {
    await service.addFriend(aliceId, bobId);
    await service.removeFriend(bobId, aliceId);
    await service.removeFriend(aliceId, bobId);
    expect((await service.addFriend(bobId, aliceId)).friendship).toBe("sent");
    expect(await getFriendship(aliceId, bobId)).toBe("received");
  });

  it("ends a friendship on both sides", async () => {
    await befriend();
    await service.removeFriend(bobId, aliceId);
    expect(await getFriendship(aliceId, bobId)).toBe("none");
    expect(await getFriendship(bobId, aliceId)).toBe("none");
  });
});

describe("what friends can do", () => {
  it("opens the same chat again, and a new one after it ended", async () => {
    await befriend();
    const room = await service.openChat(aliceId, bobId);
    expect(room.partner.id).toBe(bobId);
    expect((await service.openChat(bobId, aliceId)).id).toBe(room.id);

    await social.closeRoom(aliceId, room.id);
    expect((await service.openChat(aliceId, bobId)).id).not.toBe(room.id);
  });

  it("does not open a chat for anyone else", async () => {
    await service.addFriend(aliceId, bobId);
    await expect(service.openChat(aliceId, bobId)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it("ranks friends among themselves", async () => {
    const strangerId = await addUser("Stranger");
    await befriend();
    await service.addFriend(aliceId, strangerId);
    const board = leaderboardResponseSchema.parse(
      await social.getLeaderboard(aliceId, "friends"),
    );
    expect(new Set(board.entries.map(({ userId }) => userId))).toEqual(
      new Set([aliceId, bobId]),
    );
  });

  it("names only the friends among those who fit", async () => {
    const strangerId = await addUser("Stranger");
    await befriend();
    vi.spyOn(hub, "getOnlineUserIds").mockReturnValue([bobId, strangerId]);
    const preview = matchPreviewResponseSchema.parse(
      await social.previewMatch(aliceId, { filters: NO_MATCH_FILTERS }),
    );
    expect(preview.friendIds).toEqual([bobId]);
    expect(preview.fitCount).toBeGreaterThan(2);
  });
});
