import {
  chatRoomDetailResponseSchema,
  type Drawing,
  leaderboardResponseSchema,
  learnerProfileResponseSchema,
  type MatchFilters,
  matchPeopleResponseSchema,
  matchPreviewResponseSchema,
  matchStatusResponseSchema,
  NO_MATCH_FILTERS,
  type ProfileLook,
  sendChatMessageRequestSchema,
} from "@ie307/contracts";
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { eq } from "drizzle-orm";
import type { ConfigService } from "@nestjs/config";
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
import { examAttempts, users } from "../db/schema.js";
import { SocialService } from "./social.service.js";
import { VIRTUAL_PARTNERS } from "./virtual-partners.js";
import { SocialRealtimeHub } from "./ws-hub.js";

let db: Database;
let hub: SocialRealtimeHub;
let service: SocialService;
let aliceId: number;
let bobId: number;
let charlieId: number;
let userSeq = 0;

async function addUser(name: string) {
  userSeq += 1;
  const [u] = await db
    .insert(users)
    .values({ email: `social${userSeq}@example.com`, name })
    .returning({ id: users.id });
  return u.id;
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
  service = new SocialService(db, hub);
  service.onModuleInit();
}, 60_000);

afterAll(() => {
  service.onModuleDestroy();
});

beforeEach(async () => {
  aliceId = await addUser("Alice");
  bobId = await addUser("Bob");
  charlieId = await addUser("Charlie");
});

describe("1-on-1 matchmaking & chat", () => {
  it("matches two compatible learners into a Japanese chat room and delivers messages", async () => {
    const sendSpy = vi.spyOn(hub, "sendToUser");

    const waitRes = matchStatusResponseSchema.parse(
      await service.joinMatch(aliceId, {
        filters: { ...NO_MATCH_FILTERS, levels: ["N5"] },
        myLevel: "N5",
      }),
    );
    expect(waitRes.status).toBe("waiting");
    expect(waitRes.waitingCount).toBe(1);

    const matchRes = matchStatusResponseSchema.parse(
      await service.joinMatch(bobId, {
        filters: NO_MATCH_FILTERS,
        myLevel: "N5",
      }),
    );
    expect(matchRes.status).toBe("matched");
    expect(matchRes.room?.level).toBe("N5");
    expect(matchRes.room?.partner.id).toBe(aliceId);
    expect(sendSpy).toHaveBeenCalledWith(
      aliceId,
      expect.objectContaining({ type: "matched" }),
    );

    const roomId = matchRes.room!.id;

    // Alice sends Japanese message; Bob replies with a correction
    const m1 = await service.sendMessage(aliceId, roomId, {
      content: "はじめまして！日本語を勉強しています。",
    });
    const m2 = await service.sendMessage(bobId, roomId, {
      content: "よろしくね！",
      correction: "日本語を勉強しています（とても自然です！）",
      replyToMessageId: m1.id,
    });
    expect(m2.correction).toContain("自然");

    const detail = chatRoomDetailResponseSchema.parse(
      await service.getRoomDetail(aliceId, roomId),
    );
    expect(detail.messages).toHaveLength(2);
    expect(detail.room.partner.name).toBe("Bob");

    // Non-member cannot read the private 1-on-1 room
    await expect(service.getRoomDetail(charlieId, roomId)).rejects.toThrow(
      ForbiddenException,
    );

    // Friends leaderboard includes Alice and Bob, but excludes Charlie
    const friendsBoard = leaderboardResponseSchema.parse(
      await service.getLeaderboard(aliceId, "friends"),
    );
    expect(friendsBoard.scope).toBe("friends");
    expect(friendsBoard.entries.map((e) => e.userId)).toContain(aliceId);
    expect(friendsBoard.entries.map((e) => e.userId)).toContain(bobId);
    expect(friendsBoard.entries.map((e) => e.userId)).not.toContain(charlieId);
  });

  it("ranks learners on the world leaderboard from exam performance and chat activity", async () => {
    await db.insert(examAttempts).values({
      userId: bobId,
      paperId: null,
      level: "N4",
      mode: "mock",
      correct: 18,
      total: 20,
      percentage: 90,
      passed: true,
      durationSec: 420,
      wrongQuestionIds: [],
      correctQuestionIds: [],
    });

    const board = leaderboardResponseSchema.parse(
      await service.getLeaderboard(aliceId, "world"),
    );
    expect(board.scope).toBe("world");
    expect(board.myRank?.userId).toBe(aliceId);
    const bobEntry = board.entries.find((e) => e.userId === bobId);
    const aliceEntry = board.entries.find((e) => e.userId === aliceId);
    expect(bobEntry?.totalPoints).toBeGreaterThan(aliceEntry?.totalPoints ?? 0);
    expect(bobEntry?.examsPassed).toBe(1);
  });

  it("auto-matches randomly with an online partner and replies in Japanese", async () => {
    const waitRes = matchStatusResponseSchema.parse(
      await service.joinMatch(aliceId, {
        filters: NO_MATCH_FILTERS,
        myLevel: "N4",
      }),
    );
    expect(waitRes.status).toBe("waiting");

    // Wait for automatic random online match (~950ms)
    await new Promise((resolve) => setTimeout(resolve, 1150));

    const status = matchStatusResponseSchema.parse(
      service.getMatchStatus(aliceId),
    );
    expect(status.status).toBe("matched");
    expect(status.room).toBeDefined();

    const roomId = status.room!.id;
    const beforeDetail = chatRoomDetailResponseSchema.parse(
      await service.getRoomDetail(aliceId, roomId),
    );
    expect(beforeDetail.messages.length).toBe(1);

    const sendSpy = vi.spyOn(hub, "sendToUser");
    await service.sendMessage(aliceId, roomId, {
      content: "こんにちは！JLPT N4を勉強しています。",
    });

    expect(sendSpy).toHaveBeenCalledWith(
      aliceId,
      expect.objectContaining({
        type: "typing",
        roomId,
        isTyping: true,
      }),
    );

    await new Promise((resolve) => setTimeout(resolve, 1150));

    const afterDetail = chatRoomDetailResponseSchema.parse(
      await service.getRoomDetail(aliceId, roomId),
    );
    expect(afterDetail.messages.length).toBe(3);

    const profile = learnerProfileResponseSchema.parse(
      await service.getLearnerProfile(status.room!.partner.id),
    );
    expect(profile.id).toBe(status.room!.partner.id);
    expect(profile.bio.length).toBeGreaterThan(0);
    expect(profile.interests.length).toBeGreaterThan(0);
  });
});

describe("stickers, GIFs, reactions, read state and places", () => {
  let roomId: string;

  beforeEach(async () => {
    await service.joinMatch(aliceId, {
      filters: { ...NO_MATCH_FILTERS, levels: ["N5"] },
      myLevel: "N5",
    });
    const match = await service.joinMatch(bobId, {
      filters: { ...NO_MATCH_FILTERS, levels: ["N5"] },
      myLevel: "N5",
    });
    roomId = match.room!.id;
  });

  async function getRoom(userId: number) {
    const { rooms } = await service.getRooms(userId);
    return rooms.find((room) => room.id === roomId)!;
  }

  it("keeps a sticker and a GIF by their id", async () => {
    await service.sendMessage(aliceId, roomId, {
      kind: "sticker",
      content: "🎉",
      mediaId: "1f389",
    });
    await service.sendMessage(aliceId, roomId, {
      kind: "gif",
      content: "GIF",
      mediaId: "xT4uQulxzV39haRFjG",
    });

    const { messages } = chatRoomDetailResponseSchema.parse(
      await service.getRoomDetail(bobId, roomId),
    );
    expect(messages.map(({ kind, mediaId }) => [kind, mediaId])).toEqual([
      ["sticker", "1f389"],
      ["gif", "xT4uQulxzV39haRFjG"],
    ]);
    expect((await getRoom(bobId)).lastMessage?.kind).toBe("gif");
  });

  it.each([
    { kind: "gif", content: "GIF", mediaId: "https://example.com/a.gif" },
    { kind: "sticker", content: "🎉", mediaId: "../../secret" },
    { kind: "gif", content: "GIF" },
    { content: "hi", mediaId: "1f389" },
  ])("rejects media that is not a known id: %o", (body) => {
    expect(sendChatMessageRequestSchema.safeParse(body).success).toBe(false);
  });

  it("shares one reaction per learner with both sides", async () => {
    const message = await service.sendMessage(aliceId, roomId, {
      content: "こんにちは",
    });
    const sendSpy = vi.spyOn(hub, "sendToUser");

    await service.reactToMessage(bobId, roomId, message.id, "❤️");
    await service.reactToMessage(bobId, roomId, message.id, "🇯🇵");
    const reactions = [{ userId: bobId, emoji: "🇯🇵" }];
    expect(sendSpy).toHaveBeenCalledWith(aliceId, {
      type: "reaction",
      roomId,
      messageId: message.id,
      reactions,
    });
    const detail = await service.getRoomDetail(aliceId, roomId);
    expect(detail.messages[0].reactions).toEqual(reactions);

    expect(
      await service.reactToMessage(bobId, roomId, message.id, null),
    ).toEqual([]);
  });

  it("refuses reactions from outsiders, on other rooms, or with text", async () => {
    const message = await service.sendMessage(aliceId, roomId, {
      content: "こんにちは",
    });
    await expect(
      service.reactToMessage(charlieId, roomId, message.id, "❤️"),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.reactToMessage(bobId, roomId, message.id + 999, "❤️"),
    ).rejects.toThrow(NotFoundException);
    for (const emoji of ["hello", "12", "❤️ hi"]) {
      await expect(
        service.reactToMessage(bobId, roomId, message.id, emoji),
      ).rejects.toThrow(BadRequestException);
    }
  });

  it("counts unread messages until the room is read", async () => {
    await service.sendMessage(aliceId, roomId, { content: "一" });
    const second = await service.sendMessage(aliceId, roomId, {
      content: "二",
    });
    expect((await getRoom(bobId)).unreadCount).toBe(2);
    expect((await getRoom(aliceId)).unreadCount).toBe(0);
    expect((await getRoom(aliceId)).partnerReadMessageId).toBeNull();

    const sendSpy = vi.spyOn(hub, "sendToUser");
    await service.markRoomRead(bobId, roomId);
    expect((await getRoom(bobId)).unreadCount).toBe(0);
    expect((await getRoom(aliceId)).partnerReadMessageId).toBe(second.id);
    expect(sendSpy).toHaveBeenCalledWith(aliceId, {
      type: "read",
      roomId,
      userId: bobId,
      messageId: second.id,
    });

    sendSpy.mockClear();
    await service.markRoomRead(bobId, roomId);
    expect(sendSpy).not.toHaveBeenCalled();
  });

  it("shows where the partner is, and nothing for an unknown place", async () => {
    await db.update(users).set({ city: "danang" }).where(eq(users.id, bobId));
    await db
      .update(users)
      .set({ city: "atlantis" })
      .where(eq(users.id, aliceId));

    expect((await getRoom(aliceId)).partner.city).toBe("danang");
    expect((await getRoom(bobId)).partner.city).toBeNull();
    expect((await service.getLearnerProfile(bobId)).city).toBe("danang");
  });

  describe("profile looks", () => {
    const drawing: Drawing = {
      style: "bears",
      seed: "honey",
      parts: { glasses: null },
      colors: { fur: "#aa7744" },
    };
    const look: ProfileLook = {
      picture: "drawing",
      drawing,
      frame: "sakura",
      cover: { ...drawing, style: "waves" },
    };
    const photo = "https://example.com/bob.jpg";

    async function setPicture(picture: ProfileLook["picture"]) {
      await db
        .update(users)
        .set({ avatarUrl: photo, look: { ...look, picture } })
        .where(eq(users.id, bobId));
    }

    it("shows a drawing without giving away the photo", async () => {
      await setPicture("drawing");

      const profile = await service.getLearnerProfile(bobId);
      expect(profile).toMatchObject({ avatarUrl: null, look });
      const { myRank } = await service.getLeaderboard(bobId, "world");
      expect(myRank).toMatchObject({ avatarUrl: null, look });
    });

    it("shows a photo without the unused drawing", async () => {
      await setPicture("photo");

      const profile = await service.getLearnerProfile(bobId);
      expect(profile.avatarUrl).toBe(photo);
      expect(profile.look).toEqual({
        ...look,
        picture: "photo",
        drawing: null,
      });
    });

    it("gives every simulated learner a look", async () => {
      const { entries } = await service.getLeaderboard(aliceId, "world");
      const names = new Set(VIRTUAL_PARTNERS.map(({ name }) => name));
      const simulated = entries.filter(({ name }) => names.has(name));
      expect(simulated).toHaveLength(VIRTUAL_PARTNERS.length);
      for (const entry of simulated) {
        expect(entry.look?.drawing).toBeTruthy();
        expect(entry.look?.frame).toBeTruthy();
      }
    });
  });
});

describe("match filters", () => {
  const photo = "https://example.com/alice.jpg";

  function goOnline(...ids: number[]) {
    vi.spyOn(hub, "getOnlineUserIds").mockReturnValue(ids);
  }

  async function preview(filters: Partial<MatchFilters>) {
    return matchPreviewResponseSchema.parse(
      await service.previewMatch(bobId, {
        filters: { ...NO_MATCH_FILTERS, ...filters },
        myLevel: "N5",
      }),
    );
  }

  beforeEach(async () => {
    await db
      .update(users)
      .set({
        jlptLevel: "N1",
        city: "cantho",
        interests: ["fashion"],
        avatarUrl: photo,
      })
      .where(eq(users.id, aliceId));
    await db
      .update(users)
      .set({ city: "cantho", interests: [] })
      .where(eq(users.id, bobId));
  });

  afterEach(() => {
    service.leaveMatch(aliceId);
    service.leaveMatch(bobId);
    vi.restoreAllMocks();
  });

  it("shows learners who are online, but never oneself", async () => {
    goOnline(aliceId, bobId);
    const { people } = matchPeopleResponseSchema.parse(
      await service.getMatchPeople(bobId),
    );
    const ids = people.map(({ id }) => id);
    expect(ids).toContain(aliceId);
    expect(ids).not.toContain(bobId);
    expect(ids).not.toContain(charlieId);
  });

  it("does not give away a photo that is hidden behind a drawing", async () => {
    goOnline(aliceId);
    await db
      .update(users)
      .set({
        look: {
          picture: "drawing",
          drawing: { style: "bears", seed: "a", parts: {}, colors: {} },
          frame: null,
          cover: null,
        },
      })
      .where(eq(users.id, aliceId));

    const { people } = await service.getMatchPeople(bobId);
    const alice = people.find(({ id }) => id === aliceId);
    expect(alice?.look?.drawing).toBeTruthy();
    expect(alice?.avatarUrl).toBeNull();
  });

  it("previews who fits and which condition to drop when nobody does", async () => {
    goOnline(aliceId);
    expect((await preview({ place: "city" })).fitIds).toEqual([aliceId]);

    const nobody = await preview({ place: "city", levels: ["N5"] });
    expect(nobody.fitIds).toEqual([]);
    expect(nobody.fitCountWithout.levels).toBe(1);
    expect(nobody.fitCountWithout.place).toBeGreaterThan(0);
    expect(nobody.fitCountWithout).not.toHaveProperty("goal");
  });

  it("leaves out someone who is waiting for other people", async () => {
    goOnline(aliceId);
    await service.joinMatch(aliceId, {
      filters: { ...NO_MATCH_FILTERS, levels: ["N1"], place: "city" },
      myLevel: "N1",
    });
    expect((await preview({ place: "city" })).fitIds).toEqual([]);
  });

  it("only matches when both sides accept each other", async () => {
    // Nobody simulated lives in Cần Thơ, so Alice keeps waiting.
    const place = { ...NO_MATCH_FILTERS, place: "city" as const };
    await service.joinMatch(aliceId, {
      filters: { ...place, interests: ["fashion"] },
      myLevel: "N1",
    });
    const refused = await service.joinMatch(bobId, {
      filters: place,
      myLevel: "N5",
    });
    expect(refused.status).toBe("waiting");
    service.leaveMatch(bobId);

    await db
      .update(users)
      .set({ interests: ["fashion", "food"] })
      .where(eq(users.id, bobId));
    const matched = await service.joinMatch(bobId, {
      filters: place,
      myLevel: "N5",
    });
    expect(matched.status).toBe("matched");
    expect(matched.room?.partner.id).toBe(aliceId);
    expect(matched.room?.level).toBe("N5");
  });

  it("does not settle for a simulated learner who does not fit", async () => {
    await service.joinMatch(bobId, {
      filters: { ...NO_MATCH_FILTERS, place: "city" },
      myLevel: "N5",
    });
    await new Promise((resolve) => setTimeout(resolve, 1150));
    expect(service.getMatchStatus(bobId).status).toBe("waiting");
  });
});
