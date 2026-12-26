import {
  chatRoomDetailResponseSchema,
  type Drawing,
  learnerProfileResponseSchema,
  type MatchFilters,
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
import sharp from "sharp";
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
import { SocialService } from "./social.service.js";
import { VIRTUAL_PARTNERS } from "./virtual-partners.js";
import { SocialRealtimeHub } from "./ws-hub.js";

let db: Database;
let hub: SocialRealtimeHub;
let push: PushService;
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
  push = new PushService(db);
  service = new SocialService(db, hub, push, SILENT_AI);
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
      }),
    );
    expect(waitRes.status).toBe("waiting");
    expect(waitRes.waitingCount).toBe(1);

    const matchRes = matchStatusResponseSchema.parse(
      await service.joinMatch(bobId, {
        filters: NO_MATCH_FILTERS,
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
    // Both have written today.
    expect(detail.room.streak.days).toBe(1);

    // Non-member cannot read the private 1-on-1 room
    await expect(service.getRoomDetail(charlieId, roomId)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it("auto-matches randomly with an online partner and replies in Japanese", async () => {
    const waitRes = matchStatusResponseSchema.parse(
      await service.joinMatch(aliceId, {
        filters: NO_MATCH_FILTERS,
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
      await service.getLearnerProfile(aliceId, status.room!.partner.id),
    );
    expect(profile.id).toBe(status.room!.partner.id);
    expect(profile.bio.length).toBeGreaterThan(0);
    expect(profile.interests.length).toBeGreaterThan(0);
  });
});

describe("liking a profile", () => {
  const readLikes = async (viewerId: number, userId: number) => {
    const { likesCount, likedByMe } = learnerProfileResponseSchema.parse(
      await service.getLearnerProfile(viewerId, userId),
    );
    return { likesCount, likedByMe };
  };

  it("counts each learner once and tells everyone only about themselves", async () => {
    expect(await readLikes(aliceId, bobId)).toEqual({
      likesCount: 0,
      likedByMe: false,
    });

    await service.likeProfile(aliceId, bobId, true);
    expect(await service.likeProfile(aliceId, bobId, true)).toEqual({
      likesCount: 1,
      likedByMe: true,
    });
    await service.likeProfile(charlieId, bobId, true);

    expect(await readLikes(aliceId, bobId)).toEqual({
      likesCount: 2,
      likedByMe: true,
    });
    expect(await readLikes(bobId, bobId)).toEqual({
      likesCount: 2,
      likedByMe: false,
    });
    expect((await readLikes(bobId, aliceId)).likesCount).toBe(0);
  });

  it("takes back only the learner's own like", async () => {
    await service.likeProfile(aliceId, bobId, true);
    await service.likeProfile(charlieId, bobId, true);

    expect(await service.likeProfile(aliceId, bobId, false)).toEqual({
      likesCount: 1,
      likedByMe: false,
    });
    expect(await service.likeProfile(aliceId, bobId, false)).toEqual({
      likesCount: 1,
      likedByMe: false,
    });
  });

  it("refuses one's own profile and profiles that do not exist", async () => {
    await expect(service.likeProfile(aliceId, aliceId, true)).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.likeProfile(aliceId, 9_999_999, true)).rejects.toThrow(
      NotFoundException,
    );
  });
});

describe("stickers, GIFs, reactions, read state and places", () => {
  let roomId: string;

  beforeEach(async () => {
    await service.joinMatch(aliceId, {
      filters: { ...NO_MATCH_FILTERS, levels: ["N5"] },
    });
    const match = await service.joinMatch(bobId, {
      filters: { ...NO_MATCH_FILTERS, levels: ["N5"] },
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
    expect((await service.getLearnerProfile(aliceId, bobId)).city).toBe(
      "danang",
    );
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
      card: null,
      season: null,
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

      const profile = await service.getLearnerProfile(aliceId, bobId);
      expect(profile).toMatchObject({ avatarUrl: null, look });
      const [partner] = await service.getChatPartners([bobId]);
      expect(partner).toMatchObject({ avatarUrl: null, look });
    });

    it("shows a photo without the unused drawing", async () => {
      await setPicture("photo");

      const profile = await service.getLearnerProfile(aliceId, bobId);
      expect(profile.avatarUrl).toBe(photo);
      expect(profile.look).toEqual({
        ...look,
        picture: "photo",
        drawing: null,
      });
    });

    it("gives every simulated learner a look", async () => {
      const ids = [...(await service.getVirtualPartners()).keys()];
      const simulated = await service.getChatPartners(ids);
      expect(simulated).toHaveLength(VIRTUAL_PARTNERS.length);
      for (const entry of simulated) {
        expect(entry.look?.drawing).toBeTruthy();
        expect(entry.look?.frame).toBeTruthy();
      }
    });
  });
});

describe("learners who meet again", () => {
  async function match(firstId: number, secondId: number) {
    await service.joinMatch(firstId, { filters: NO_MATCH_FILTERS });
    const { room } = await service.joinMatch(secondId, {
      filters: NO_MATCH_FILTERS,
    });
    return room!;
  }

  it("go on in the chat they had, whoever searched first", async () => {
    const { id } = await match(aliceId, bobId);
    await service.sendMessage(aliceId, id, { content: "またね！" });

    const again = await match(bobId, aliceId);
    expect(again).toMatchObject({
      id,
      partner: { id: bobId },
      lastMessage: { content: "またね！" },
    });
    expect((await service.getRooms(aliceId)).rooms).toHaveLength(1);
    expect((await match(aliceId, charlieId)).id).not.toBe(id);
  });

  it("open a chat again that had ended", async () => {
    const { id } = await match(aliceId, bobId);
    await service.sendMessage(aliceId, id, { content: "またね！" });
    await service.closeRoom(bobId, id);

    expect(await match(aliceId, bobId)).toMatchObject({ id, status: "active" });
    await service.sendMessage(bobId, id, { content: "久しぶり！" });
    const { messages } = await service.getRoomDetail(aliceId, id);
    expect(messages.map(({ content }) => content)).toEqual([
      "またね！",
      "久しぶり！",
    ]);
  });

  it("are not greeted as strangers by a simulated learner", async () => {
    async function matchSimulated() {
      // Only one simulated learner is that good.
      await service.joinMatch(aliceId, {
        filters: { ...NO_MATCH_FILTERS, levels: ["N1"] },
      });
      return vi.waitFor(
        () => {
          const { room } = service.getMatchStatus(aliceId);
          expect(room).toBeDefined();
          return room!;
        },
        { timeout: 5_000 },
      );
    }

    const { id } = await matchSimulated();
    expect((await matchSimulated()).id).toBe(id);
    const { messages } = await service.getRoomDetail(aliceId, id);
    expect(messages).toHaveLength(1);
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

  it("previews who fits and which condition to drop when nobody does", async () => {
    goOnline(aliceId);
    expect((await preview({ place: "city" })).fitCount).toBe(1);

    const nobody = await preview({ place: "city", levels: ["N5"] });
    expect(nobody.fitCount).toBe(0);
    expect(nobody.fitCountWithout.levels).toBe(1);
    expect(nobody.fitCountWithout.place).toBeGreaterThan(0);
    expect(nobody.fitCountWithout).not.toHaveProperty("goal");
  });

  it("lists the countries where learners are online, the busiest first", async () => {
    await db.update(users).set({ city: "seoul" }).where(eq(users.id, aliceId));
    goOnline(aliceId, bobId);
    const { countries } = await preview({});
    expect(countries.slice(0, 2)).toEqual(["JP", "VN"]);
    expect(countries).toContain("KR");
  });

  it("leaves out someone who is waiting for other people", async () => {
    goOnline(aliceId);
    await service.joinMatch(aliceId, {
      filters: { ...NO_MATCH_FILTERS, levels: ["N1"], place: "city" },
    });
    expect((await preview({ place: "city" })).fitCount).toBe(0);
  });

  it("only matches when both sides accept each other", async () => {
    // Nobody simulated lives in Cần Thơ, so Alice keeps waiting.
    const place = { ...NO_MATCH_FILTERS, place: "city" as const };
    await service.joinMatch(aliceId, {
      filters: { ...place, interests: ["fashion"] },
    });
    const refused = await service.joinMatch(bobId, {
      filters: place,
    });
    expect(refused.status).toBe("waiting");
    service.leaveMatch(bobId);

    await db
      .update(users)
      .set({ interests: ["fashion", "food"] })
      .where(eq(users.id, bobId));
    const matched = await service.joinMatch(bobId, {
      filters: place,
    });
    expect(matched.status).toBe("matched");
    expect(matched.room?.partner.id).toBe(aliceId);
    expect(matched.room?.level).toBe("N5");
  });

  it("goes by the level in the profile", async () => {
    await service.joinMatch(aliceId, {
      filters: { ...NO_MATCH_FILTERS, place: "city" },
    });
    const wrongLevel = await service.joinMatch(bobId, {
      filters: { ...NO_MATCH_FILTERS, place: "city", levels: ["N5"] },
    });
    expect(wrongLevel.status).toBe("waiting");

    const rightLevel = await service.joinMatch(bobId, {
      filters: { ...NO_MATCH_FILTERS, place: "city", levels: ["N1"] },
    });
    expect(rightLevel.room?.partner).toMatchObject({
      id: aliceId,
      level: "N1",
    });
  });

  describe("when nobody meets every condition", () => {
    const TIMEOUT_MS = 20_000;

    async function wait(userId: number, filters: Partial<MatchFilters>) {
      const { status } = await service.joinMatch(userId, {
        filters: { ...NO_MATCH_FILTERS, ...filters },
      });
      expect(status).toBe("waiting");
    }

    /** Resolves with the next offer, which is not from one of these people. */
    function getOffer(userId: number, ...except: number[]) {
      return vi.waitFor(
        () => {
          const status = matchStatusResponseSchema.parse(
            service.getMatchStatus(userId),
          );
          expect(status.status).toBe("waiting");
          if (!status.offer || except.includes(status.offer.partner.id)) {
            throw new Error("No offer yet");
          }
          return status.offer;
        },
        { timeout: 8_000, interval: 50 },
      );
    }

    const answer = (userId: number, partnerId: number, accept: boolean) =>
      service.answerOffer(userId, { partnerId, accept });

    it(
      "asks about the closest level first, and opens no room unasked",
      async () => {
        // Nobody in Japan who corrects others is N5: Haruka is N4, Aoi is N1.
        await wait(bobId, {
          levels: ["N5"],
          place: "japan",
          goal: "correction",
        });
        const haruka = await getOffer(bobId);
        expect(haruka).toMatchObject({
          partner: { level: "N4", city: "kyoto" },
          missed: ["levels"],
          confirmed: false,
        });
        expect((await service.getRooms(bobId)).rooms).toEqual([]);

        const declined = await answer(bobId, haruka.partner.id, false);
        expect(declined).toMatchObject({ status: "waiting", offer: undefined });
        const aoi = await getOffer(bobId, haruka.partner.id);
        expect(aoi).toMatchObject({ partner: { level: "N1" } });

        const accepted = await answer(bobId, aoi.partner.id, true);
        expect(accepted.status).toBe("matched");
        expect(accepted.room?.partner.id).toBe(aoi.partner.id);
        expect((await service.getRooms(bobId)).rooms).toHaveLength(1);
        expect(service.getMatchStatus(bobId).status).toBe("idle");
      },
      TIMEOUT_MS,
    );

    it(
      "asks both learners when neither meets the other's conditions",
      async () => {
        await wait(aliceId, { place: "city", levels: ["N1"] });
        await wait(bobId, { place: "city", levels: ["N5"] });
        expect((await getOffer(aliceId)).partner.id).toBe(bobId);
        expect((await getOffer(bobId)).partner.id).toBe(aliceId);

        const first = await answer(aliceId, bobId, true);
        expect(first).toMatchObject({
          status: "waiting",
          offer: { confirmed: true },
        });
        expect((await service.getRooms(aliceId)).rooms).toEqual([]);

        const sendSpy = vi.spyOn(hub, "sendToUser");
        const second = await answer(bobId, aliceId, true);
        expect(second.status).toBe("matched");
        expect(sendSpy).toHaveBeenCalledWith(
          aliceId,
          expect.objectContaining({ type: "matched" }),
        );
      },
      TIMEOUT_MS,
    );

    it(
      "lets the other one go when a learner says no",
      async () => {
        await wait(aliceId, { place: "city", levels: ["N1"] });
        await wait(bobId, { place: "city", levels: ["N5"] });
        await getOffer(aliceId);
        await getOffer(bobId);
        await answer(aliceId, bobId, true);
        await answer(bobId, aliceId, false);
        expect(service.getMatchStatus(aliceId).offer).toBeUndefined();
        expect((await getOffer(aliceId)).partner.id).not.toBe(bobId);
      },
      TIMEOUT_MS,
    );

    it(
      "asks only the learner whose conditions are not met",
      async () => {
        await wait(aliceId, { place: "city", levels: ["N3"] });
        await wait(bobId, { place: "city" });
        expect((await getOffer(aliceId)).partner.id).toBe(bobId);
        expect((await answer(aliceId, bobId, true)).status).toBe("matched");
      },
      TIMEOUT_MS,
    );

    it(
      "keeps searching when the partner has left in the meantime",
      async () => {
        await wait(aliceId, { place: "city", levels: ["N3"] });
        await wait(bobId, { place: "city" });
        await getOffer(aliceId);
        service.leaveMatch(bobId);
        expect(await answer(aliceId, bobId, true)).toMatchObject({
          status: "waiting",
          offer: undefined,
        });
      },
      TIMEOUT_MS,
    );
  });
});

describe("voice messages and notifications", () => {
  const M4A = Buffer.concat([
    Buffer.from([0, 0, 0, 24]),
    Buffer.from("ftypM4A "),
    Buffer.alloc(200, 7),
  ]);
  const voice = { durationMs: 4_200, levels: [10, 80, 35] };

  async function openRoom() {
    await service.joinMatch(aliceId, { filters: NO_MATCH_FILTERS });
    const { room } = await service.joinMatch(bobId, {
      filters: NO_MATCH_FILTERS,
    });
    return room!.id;
  }

  it("keeps a recording that only the two learners can play", async () => {
    const roomId = await openRoom();
    const sent = await service.sendVoiceMessage(aliceId, roomId, M4A, voice);
    expect(sent).toMatchObject({ kind: "voice", voice, mediaId: null });

    const { room, messages } = chatRoomDetailResponseSchema.parse(
      await service.getRoomDetail(bobId, roomId),
    );
    expect(messages.at(-1)).toMatchObject({ id: sent.id, voice });
    expect(room.lastMessage?.kind).toBe("voice");

    const played = await service.getVoiceAudio(bobId, roomId, sent.id);
    expect(played.mimeType).toBe("audio/mp4");
    expect(Buffer.compare(Buffer.from(played.audio), M4A)).toBe(0);
    await expect(
      service.getVoiceAudio(charlieId, roomId, sent.id),
    ).rejects.toThrow(ForbiddenException);
  });

  it("refuses files that are not recordings, and closed chats", async () => {
    const roomId = await openRoom();
    await expect(
      service.sendVoiceMessage(
        aliceId,
        roomId,
        Buffer.from("<html>not a sound</html>"),
        voice,
      ),
    ).rejects.toThrow(BadRequestException);

    await service.closeRoom(bobId, roomId);
    await expect(
      service.sendVoiceMessage(aliceId, roomId, M4A, voice),
    ).rejects.toThrow(BadRequestException);
  });

  it("keeps a photo that only the two learners can see", async () => {
    const roomId = await openRoom();
    const upload = await sharp({
      create: { width: 40, height: 20, channels: 3, background: "#3366cc" },
    })
      .jpeg()
      .toBuffer();
    const sent = await service.sendImageMessage(aliceId, roomId, upload);
    expect(sent).toMatchObject({
      kind: "image",
      image: { width: 40, height: 20 },
      voice: null,
    });

    const { messages } = chatRoomDetailResponseSchema.parse(
      await service.getRoomDetail(bobId, roomId),
    );
    expect(messages.at(-1)).toMatchObject({ id: sent.id, image: sent.image });

    const picture = await service.getPhoto(bobId, roomId, sent.id);
    expect((await sharp(picture).metadata()).format).toBe("webp");
    await expect(service.getPhoto(charlieId, roomId, sent.id)).rejects.toThrow(
      ForbiddenException,
    );

    await service.closeRoom(bobId, roomId);
    await expect(
      service.sendImageMessage(aliceId, roomId, upload),
    ).rejects.toThrow(BadRequestException);
  });

  it("notifies a partner who is not looking at the app", async () => {
    const roomId = await openRoom();
    const sendPush = vi.spyOn(push, "send").mockResolvedValue();
    const isLooking = vi.spyOn(hub, "isUserLooking").mockReturnValue(true);

    await service.sendMessage(aliceId, roomId, { content: "こんにちは" });
    expect(sendPush).not.toHaveBeenCalled();

    isLooking.mockReturnValue(false);
    await service.sendMessage(aliceId, roomId, { content: "元気？" });
    expect(sendPush).toHaveBeenLastCalledWith(bobId, {
      kind: "messages",
      title: "Alice",
      body: { en: "元気？", vi: "元気？" },
      data: { roomId },
    });
    await service.sendVoiceMessage(aliceId, roomId, M4A, voice);
    expect(sendPush).toHaveBeenLastCalledWith(
      bobId,
      expect.objectContaining({
        body: expect.objectContaining({ vi: "Đã gửi một tin nhắn thoại" }),
      }),
    );
  });

  it("calls an AI partner an AI and lets it answer the last message once", async () => {
    const reply = vi
      .spyOn(SILENT_AI, "reply")
      .mockResolvedValue({ content: "私はラーメンです！", correction: null });
    try {
      const partners = await service.getVirtualPartners();
      const [partnerId] = [...partners.keys()];
      const room = await service.openRoomWith(aliceId, partnerId);
      expect(room.partner.isAi).toBe(true);

      await service.sendMessage(aliceId, room.id, { content: "こんばんは" });
      await service.sendMessage(aliceId, room.id, {
        content: "好きな食べ物は何ですか？",
      });
      await vi.waitFor(
        async () => {
          const { messages, room: now } = await service.getRoomDetail(
            aliceId,
            room.id,
          );
          expect(messages.map(({ content }) => content)).toEqual([
            "こんばんは",
            "好きな食べ物は何ですか？",
            "私はラーメンです！",
          ]);
          expect(now.streak.days).toBe(1);
        },
        { timeout: 5000 },
      );
      expect(reply).toHaveBeenCalledOnce();
      expect(reply.mock.calls[0][0]).toMatchObject({
        learnerId: aliceId,
        history: [
          { isLearner: true, content: "こんばんは" },
          { isLearner: true, content: "好きな食べ物は何ですか？" },
        ],
      });
    } finally {
      reply.mockRestore();
    }
  });
});
