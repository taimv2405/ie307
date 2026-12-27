import { randomUUID } from "node:crypto";
import {
  type ClimbFloor,
  climbResponseSchema,
  climbWishesResponseSchema,
  type LanternCounts,
  NO_MATCH_FILTERS,
  type SocialWsEvent,
  weekBoardResponseSchema,
  wishTextSchema,
} from "@ie307/contracts";
import { ConflictException, ForbiddenException } from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import { and, eq, inArray } from "drizzle-orm";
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
import {
  chatMessages,
  chatRooms,
  climbers,
  climbFloors,
  climbPoints,
  examAttempts,
  gameResults,
  phraseCards,
  users,
} from "../db/schema.js";
import type { ExamService } from "../exam/exam.service.js";
import type { GamesService } from "../games/games.service.js";
import { PushService } from "../notifications/push.service.js";
import { FriendsService } from "../social/friends.service.js";
import { SafetyService } from "../social/safety.service.js";
import { SocialService } from "../social/social.service.js";
import { SocialRealtimeHub } from "../social/ws-hub.js";
import { addDays, getWeekStart } from "./climb-calendar.js";
import { ClimbService } from "./climb.service.js";

let db: Database;
let hub: SocialRealtimeHub;
let push: PushService;
let social: SocialService;
let friends: FriendsService;
let service: ClimbService;
let tellResult: (playerIds: number[]) => void;
let aliceId: number;
let bobId: number;
let roomId: string;
let userSeq = 0;

async function addUser(name: string) {
  userSeq += 1;
  const [user] = await db
    .insert(users)
    .values({ email: `climb${userSeq}@example.com`, name })
    .returning({ id: users.id });
  return user.id;
}

async function befriend(a = aliceId, b = bobId) {
  await friends.addFriend(a, b);
  await friends.addFriend(b, a);
}

type Result = "win" | "draw" | "loss" | "left";

/** A saved game of Alice against someone, from her side. */
async function play(result: Result, partnerId = bobId, createdAt = new Date()) {
  await db.insert(gameResults).values({
    id: randomUUID(),
    roomId,
    kind: "shiritori",
    playerAId: aliceId,
    playerBId: partnerId,
    winnerId: result === "draw" ? null : result === "win" ? aliceId : partnerId,
    endReason: result === "left" || result === "draw" ? result : "won",
    playerAScore: 0,
    playerBScore: 0,
    createdAt,
  });
}

async function passExam(completedAt = new Date(), passed = true) {
  await db.insert(examAttempts).values({
    userId: aliceId,
    paperId: null,
    level: "N5",
    mode: "mock",
    correct: 18,
    total: 20,
    percentage: 90,
    passed,
    durationSec: 420,
    wrongQuestionIds: [],
    correctQuestionIds: [],
    completedAt,
  });
}

/** Alice and someone she has no chat with yet write to each other. */
async function talkTo(partnerId: number, createdAt = new Date()) {
  const id = randomUUID();
  await db.insert(chatRooms).values({
    id,
    userAId: aliceId,
    userBId: partnerId,
    topicPromptJp: "",
    topicPromptVi: "",
    topicPromptEn: "",
  });
  await db.insert(chatMessages).values(
    [aliceId, partnerId].map((senderId) => ({
      roomId: id,
      senderId,
      content: "こんにちは",
      createdAt,
    })),
  );
}

const getClimb = async (userId = aliceId) =>
  climbResponseSchema.parse(await service.getClimb(userId));

/** Puts Alice on a floor with these points and lanterns lit there. */
async function putAt(
  floor: ClimbFloor,
  points: number,
  lanterns: Partial<LanternCounts> = {},
) {
  await getClimb();
  const enteredAt = addDays(new Date(), -30);
  await db.update(climbers).set({ floor }).where(eq(climbers.userId, aliceId));
  await db
    .insert(climbFloors)
    .values({ userId: aliceId, floor, points, enteredAt })
    .onConflictDoUpdate({
      target: [climbFloors.userId, climbFloors.floor],
      set: { points },
    });
  const { duel = 0, study = 0, bond = 0 } = lanterns;
  const rows = [
    ...Array.from({ length: duel }, () => "win" as const),
    ...Array.from({ length: study }, () => "exam" as const),
    ...Array.from({ length: bond }, () => "talk" as const),
  ];
  if (rows.length === 0) return;
  await db.insert(climbPoints).values(
    rows.map((source) => ({
      userId: aliceId,
      key: `test:${randomUUID()}`,
      source,
      points: 1,
      earnedAt: addDays(new Date(), -20),
    })),
  );
}

function spyOnEvents() {
  const events: { userId: number; event: SocialWsEvent }[] = [];
  vi.spyOn(hub, "sendToUser").mockImplementation((userId, event) => {
    events.push({ userId, event });
  });
  return (type: SocialWsEvent["type"], userId: number) =>
    events
      .filter((sent) => sent.event.type === type && sent.userId === userId)
      .map(({ event }) => event);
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
  social = new SocialService(db, hub, push, SILENT_AI);
  social.onModuleInit();
  friends = new FriendsService(db, hub, push, social);
  service = new ClimbService(
    db,
    hub,
    push,
    social,
    {
      onResult: (listener: typeof tellResult) => {
        tellResult = listener;
      },
    } as unknown as GamesService,
    { onPass: () => undefined } as unknown as ExamService,
  );
  service.onModuleInit();
}, 60_000);

afterAll(() => {
  friends.onModuleDestroy();
  social.onModuleDestroy();
});

beforeEach(async () => {
  aliceId = await addUser("Alice");
  bobId = await addUser("Bob");
  await social.joinMatch(aliceId, { filters: NO_MATCH_FILTERS });
  const { room } = await social.joinMatch(bobId, { filters: NO_MATCH_FILTERS });
  roomId = room!.id;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("points", () => {
  it("start at the foot of Mt. Fuji", async () => {
    expect(await getClimb()).toMatchObject({
      floor: "fuji",
      points: 0,
      total: 0,
      lanterns: { duel: 0, study: 0, bond: 0 },
      week: { points: 0, rank: null },
      bridge: null,
    });
  });

  it("come from games, each counted once", async () => {
    await play("win");
    await play("draw");
    await play("loss");
    expect((await getClimb()).points).toBe(10 + 5 + 3);
    expect((await getClimb()).points).toBe(10 + 5 + 3);
    expect((await getClimb(bobId)).points).toBe(3 + 5 + 10);
  });

  it("stop after three games with one learner a day", async () => {
    for (let i = 0; i < 4; i++) await play("win");
    expect(await getClimb()).toMatchObject({
      points: 30,
      lanterns: { duel: 3 },
    });
    await play("win", await addUser("Carol"));
    expect((await getClimb()).points).toBe(40);
  });

  it("are not given to someone who left", async () => {
    await play("left");
    expect((await getClimb()).points).toBe(0);
    expect((await getClimb(bobId)).points).toBe(10);
  });

  it("come from each passed mock exam once a week", async () => {
    await getClimb();
    await passExam();
    await passExam();
    await passExam(new Date(), false);
    expect(await getClimb()).toMatchObject({
      points: 15,
      lanterns: { study: 1 },
    });
  });

  it("come from a chat once both have written", async () => {
    await getClimb();
    const sent = spyOnEvents();
    await social.sendMessage(aliceId, roomId, { content: "こんにちは" });
    await vi.waitFor(async () => {
      expect((await getClimb()).points).toBe(0);
    });
    await social.sendMessage(bobId, roomId, { content: "はじめまして" });
    await vi.waitFor(async () => {
      expect(sent("climb", aliceId)).toHaveLength(1);
      expect(sent("climb", bobId)).toHaveLength(1);
      expect((await getClimb()).points).toBe(5);
    });
    expect((await getClimb()).lanterns.bond).toBe(1);
  });

  it("include what was done before the climb, without news about it", async () => {
    await play("win", bobId, addDays(new Date(), -40));
    await passExam(addDays(new Date(), -39));
    const sent = spyOnEvents();
    expect(await getClimb()).toMatchObject({
      points: 25,
      week: { points: 0, rank: null },
    });
    expect(sent("climb", aliceId)).toEqual([]);
  });

  it("are announced as soon as a game is saved", async () => {
    await getClimb();
    const sent = spyOnEvents();
    await play("win");
    tellResult([aliceId, bobId]);
    await vi.waitFor(() => {
      expect(sent("climb", aliceId)).toEqual([
        {
          type: "climb",
          source: "win",
          earned: 10,
          spot: { floor: "fuji", points: 10 },
          isNewStation: false,
          wordStations: [],
        },
      ]);
    });
  });
});

describe("gates", () => {
  it("stay closed below the top or without every lantern", async () => {
    await putAt("fuji", 119, { duel: 3, study: 1, bond: 2 });
    await expect(service.goToFloor(aliceId, "clouds")).rejects.toThrow(
      ForbiddenException,
    );
    await expect(service.goToFloor(bobId, "clouds")).rejects.toThrow(
      ForbiddenException,
    );
    await putAt("fuji", 130);
    await db
      .delete(climbPoints)
      .where(
        and(eq(climbPoints.userId, aliceId), eq(climbPoints.source, "talk")),
      );
    await expect(service.goToFloor(aliceId, "clouds")).rejects.toThrow(
      ForbiddenException,
    );
  });

  it("let the points over the top come along, with the words there", async () => {
    await putAt("fuji", 170, { duel: 3, study: 1, bond: 2 });
    const climb = climbResponseSchema.parse(
      await service.goToFloor(aliceId, "clouds"),
    );
    expect(climb).toMatchObject({
      floor: "clouds",
      points: 50,
      floors: [
        { floor: "fuji", points: 120, isCleared: true },
        { floor: "clouds", points: 50, isCleared: false },
      ],
      lanterns: { duel: 0, study: 0, bond: 0 },
    });
    const cards = await db
      .select({ id: phraseCards.phraseId })
      .from(phraseCards)
      .where(eq(phraseCards.userId, aliceId));
    expect(cards.map(({ id }) => id).sort()).toEqual([
      `climb-${aliceId}-clouds-1`,
      `climb-${aliceId}-clouds-2`,
    ]);
  });

  it("lead to the sky or the sea, and keep both places", async () => {
    await putAt("fuji", 140, { duel: 3, study: 1, bond: 2 });
    await service.goToFloor(aliceId, "clouds");
    await expect(service.goToFloor(aliceId, "river")).rejects.toThrow(
      ForbiddenException,
    );
    expect(await service.goToFloor(aliceId, "reef")).toMatchObject({
      floor: "reef",
      points: 0,
    });
    await play("win");
    expect(await getClimb()).toMatchObject({ floor: "reef", points: 10 });
    expect(await service.goToFloor(aliceId, "clouds")).toMatchObject({
      floor: "clouds",
      points: 20,
    });
  });

  it("clear the last floor without another step", async () => {
    await putAt("terminus", 810, { duel: 12, study: 6 });
    for (let i = 0; i < 5; i++) await talkTo(await addUser("Friend"));
    const isCleared = async () =>
      (await getClimb()).floors.find(({ floor }) => floor === "terminus")
        ?.isCleared;
    expect(await isCleared()).toBe(false);
    await talkTo(await addUser("Friend"));
    expect(await isCleared()).toBe(true);
  });

  it("let points come along that were waiting on a cleared floor", async () => {
    await putAt("palace", 430);
    const clearedAt = addDays(new Date(), -3);
    await db
      .update(climbFloors)
      .set({ clearedAt })
      .where(eq(climbFloors.floor, "palace"));
    expect(await service.goToFloor(aliceId, "ship")).toMatchObject({
      floor: "ship",
      points: 30,
      floors: expect.arrayContaining([
        { floor: "palace", points: 400, isCleared: true },
      ]),
    });
  });

  it("lead back to a cleared floor without losing any points", async () => {
    await befriend();
    await getClimb(bobId);
    await putAt("fuji", 120, { duel: 3, study: 1, bond: 2 });
    await service.goToFloor(aliceId, "clouds");
    await service.goToFloor(aliceId, "reef");
    const sent = spyOnEvents();
    expect(await service.goToFloor(aliceId, "fuji")).toMatchObject({
      floor: "fuji",
      points: 120,
      floors: expect.arrayContaining([
        { floor: "fuji", points: 120, isCleared: true },
      ]),
    });

    await play("win");
    await play("win");
    await play("win");
    expect(await getClimb()).toMatchObject({ floor: "fuji", points: 150 });
    const climb = await service.goToFloor(aliceId, "clouds");
    expect(climb).toMatchObject({ floor: "clouds", points: 30 });
    expect(climb.floors).toContainEqual({
      floor: "fuji",
      points: 120,
      isCleared: true,
    });
    // The first station of the clouds has a word.
    const cards = await db
      .select({ id: phraseCards.phraseId })
      .from(phraseCards)
      .where(eq(phraseCards.userId, aliceId));
    expect(cards).toEqual([{ id: `climb-${aliceId}-clouds-1` }]);
    expect(sent("overtaken", bobId)).toEqual([]);
  });

  it("count people met before again below the palace", async () => {
    const [oldFriend, sameFriend] = [
      await addUser("Friend"),
      await addUser("Friend"),
    ];
    await talkTo(oldFriend, addDays(new Date(), -40));
    await talkTo(sameFriend, addDays(new Date(), -40));
    await putAt("ship", 0);
    expect((await getClimb()).lanterns.bond).toBe(0);

    const [room] = await db
      .select({ id: chatRooms.id })
      .from(chatRooms)
      .where(eq(chatRooms.userBId, oldFriend));
    await social.sendMessage(aliceId, room.id, { content: "元気？" });
    expect((await getClimb()).lanterns.bond).toBe(0);
    await social.sendMessage(oldFriend, room.id, { content: "元気です" });
    expect((await getClimb()).lanterns.bond).toBe(1);
  });
});

describe("the bridge", () => {
  it("is built with a friend, one span for each active day", async () => {
    await putAt("river", 0);
    await expect(service.buildBridge(aliceId, bobId)).rejects.toThrow(
      ForbiddenException,
    );
    await befriend();
    await getClimb(bobId);
    const sent = spyOnEvents();
    await service.buildBridge(aliceId, bobId);
    expect(sent("bridge", bobId)).toHaveLength(1);

    await play("win");
    expect((await getClimb()).bridge).toMatchObject({
      partner: { id: bobId },
      mine: 1,
      theirs: 0,
    });
    await getClimb(bobId);
    expect(await getClimb()).toMatchObject({
      bridge: { mine: 1, theirs: 1 },
      lanterns: { bond: 2 },
    });
  });

  it("is only for those at the river", async () => {
    await befriend();
    await expect(service.buildBridge(aliceId, bobId)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it("stays as it is once it is finished", async () => {
    await putAt("river", 0);
    await befriend();
    await service.buildBridge(aliceId, bobId);
    const earned = (userId: number) =>
      Array.from({ length: 4 }, (_, day) => ({
        userId,
        key: `test:${day}`,
        source: "win" as const,
        points: 10,
        earnedAt: addDays(new Date(), day),
      }));
    await db.insert(climbPoints).values([...earned(aliceId), ...earned(bobId)]);
    expect((await getClimb()).bridge).toMatchObject({ mine: 4, theirs: 3 });

    const carolId = await addUser("Carol");
    await befriend(aliceId, carolId);
    await expect(service.buildBridge(aliceId, carolId)).rejects.toThrow(
      ConflictException,
    );
  });
});

describe("friends who pass", () => {
  it("are announced to the one behind, once in a while", async () => {
    await befriend();
    await getClimb();
    await db
      .update(climbFloors)
      .set({ points: 15 })
      .where(eq(climbFloors.userId, bobId));
    await getClimb(bobId);
    await db
      .update(climbFloors)
      .set({ points: 15 })
      .where(eq(climbFloors.userId, bobId));
    const sent = spyOnEvents();
    const pushed = vi.spyOn(push, "send").mockResolvedValue();
    const carolId = await addUser("Carol");

    await play("win", carolId);
    await getClimb();
    expect(sent("overtaken", bobId)).toEqual([]);
    await play("win", carolId);
    await getClimb();
    expect(sent("overtaken", bobId)).toMatchObject([
      {
        partner: { id: aliceId },
        spot: { floor: "fuji", points: 20 },
        isNextFloor: false,
        knowsFloor: true,
      },
    ]);
    expect(pushed).toHaveBeenCalledWith(bobId, {
      kind: "climb",
      title: "Alice",
      body: {
        en: "Passed you at station 1",
        vi: "Vừa vượt bạn ở trạm 1",
      },
      data: { screen: "climb" },
    });

    await db
      .update(climbFloors)
      .set({ points: 25 })
      .where(eq(climbFloors.userId, bobId));
    await play("win", carolId);
    await getClimb();
    expect(sent("overtaken", bobId)).toHaveLength(1);
  });

  it.each([
    ["without its name", false, "một tầng bạn chưa mở"],
    ["by name once it is open", true, "Tàu đắm"],
  ])("tell of a hidden floor %s", async (_, hasCleared, place) => {
    await befriend();
    await putAt("palace", 400, { duel: 7, study: 3, bond: 4 });
    await getClimb(bobId);
    await db
      .update(climbers)
      .set({ floor: "palace" })
      .where(eq(climbers.userId, bobId));
    await db.insert(climbFloors).values({
      userId: bobId,
      floor: "palace",
      points: 400,
      enteredAt: new Date(),
      clearedAt: hasCleared ? new Date() : null,
    });
    const sent = spyOnEvents();
    const pushed = vi.spyOn(push, "send").mockResolvedValue();

    await service.goToFloor(aliceId, "ship");
    await vi.waitFor(() => {
      expect(pushed).toHaveBeenCalledWith(
        bobId,
        expect.objectContaining({
          body: expect.objectContaining({
            vi: `Vừa vượt bạn, đã tới ${place}`,
          }),
        }),
      );
    });
    expect(sent("overtaken", bobId)).toMatchObject([
      { isNextFloor: true, knowsFloor: hasCleared },
    ]);
  });
});

describe("the map", () => {
  it("shows friends anywhere and others only on the same floor", async () => {
    await befriend();
    await putAt("reef", 10);
    const { climbers: shown } = await getClimb();
    expect(shown.find(({ partner }) => partner.id === bobId)).toMatchObject({
      floor: "fuji",
      isFriend: true,
    });
    const others = shown.filter(({ isFriend }) => !isFriend);
    expect(others.length).toBeGreaterThan(0);
    expect(new Set(others.map(({ floor }) => floor))).toEqual(
      new Set(["reef"]),
    );
  });
});

describe("the week", () => {
  const getWeek = async (scope: "friends" | "world") =>
    weekBoardResponseSchema.parse(await service.getWeek(aliceId, scope));

  it("ranks by the points since Monday, without simulated learners", async () => {
    await befriend();
    const lastWeek = addDays(getWeekStart(new Date()), -2);
    await play("loss", bobId, lastWeek);
    await play("win");
    await getClimb(bobId);

    const board = await getWeek("friends");
    expect(
      board.entries.map(({ partner, points, rank }) => [
        partner.id,
        points,
        rank,
      ]),
    ).toEqual([
      [aliceId, 10, 1],
      [bobId, 3, 2],
    ]);
    expect(board.me).toMatchObject({ rank: 1, spot: { floor: "fuji" } });
    expect(board.lastWeek).toMatchObject({
      winners: [{ partner: { id: bobId } }, { partner: { id: aliceId } }],
      myRank: 2,
      climberCount: 2,
    });

    const world = await getWeek("world");
    expect(
      world.entries.some(({ partner }) => social.isVirtualPartner(partner.id)),
    ).toBe(false);
  });

  it("counts games of someone who has not opened the app since", async () => {
    await play("win");
    vi.spyOn(Date, "now").mockReturnValue(Date.now() + 61_000);
    const board = await getWeek("world");
    expect(board.entries.some(({ partner }) => partner.id === bobId)).toBe(
      true,
    );
  });

  it("shows up on the profile", async () => {
    await play("win");
    await getClimb();
    const profile = await social.getLearnerProfile(bobId, aliceId);
    expect(profile).toMatchObject({
      totalPoints: 10,
      climb: { floor: "fuji", points: 10 },
    });
    expect(profile.rank).toBeGreaterThan(0);
  });
});

describe("wishes", () => {
  const getWishes = async (userId = aliceId) =>
    climbWishesResponseSchema.parse(await service.getWishes(userId));

  it("hang by the river, one each", async () => {
    await expect(
      service.hangWish(aliceId, { text: "日本へ行きたい", color: "pink" }),
    ).rejects.toThrow(ForbiddenException);

    await putAt("river", 0);
    await service.hangWish(aliceId, { text: "日本へ行きたい", color: "pink" });
    await service.hangWish(aliceId, { text: "N3に合格したい", color: "blue" });
    const { mine, wishes } = await getWishes();
    expect(mine).toMatchObject({ text: "N3に合格したい", color: "blue" });
    // Simulated learners have hung some as well.
    expect(wishes.length).toBeGreaterThan(3);
    expect((await service.takeWishDown(aliceId)).mine).toBeNull();
  });

  it("disappear for whoever reports them, and for all after three", async () => {
    const authorId = aliceId;
    await putAt("river", 0);
    await service.hangWish(authorId, {
      text: "友だちがほしい",
      color: "green",
    });
    const wishId = (await getWishes(authorId)).mine!.id;

    async function sees(userId: number) {
      const { wishes } = await getWishes(userId);
      return wishes.some(({ id }) => id === wishId);
    }
    const readers: number[] = [];
    for (const name of ["Carol", "Dan", "Erin", "Finn"]) {
      aliceId = await addUser(name);
      await putAt("river", 0);
      readers.push(aliceId);
    }
    const [carol, dan, erin, finn] = readers;
    await service.reportWish(carol, wishId);
    expect(await sees(carol)).toBe(false);
    expect(await sees(finn)).toBe(true);
    await service.reportWish(dan, wishId);
    await service.reportWish(erin, wishId);
    expect(await sees(finn)).toBe(false);
  });

  it("are Japanese and hold no phone number", () => {
    for (const text of ["N3に合格したい！", "毎日がんばります。"]) {
      expect(wishTextSchema.safeParse(text).success).toBe(true);
    }
    for (const text of [
      "call me",
      "0901234567です",
      "合格",
      "日本へ行きたいhttp",
    ]) {
      expect(wishTextSchema.safeParse(text).success).toBe(false);
    }
  });
});

describe("blocked learners", () => {
  let safety: SafetyService;
  beforeAll(() => {
    safety = new SafetyService(db, social);
  });

  async function seenBy(userId: number) {
    const { climbers: onMap } = await getClimb(userId);
    const { entries } = weekBoardResponseSchema.parse(
      await service.getWeek(userId, "world"),
    );
    return {
      onMap: onMap.map(({ partner }) => partner.id),
      ranks: new Map(entries.map(({ partner, rank }) => [partner.id, rank])),
    };
  }

  it("leave the map and the week of both, who keep their real places", async () => {
    await play("win");
    await getClimb();
    await getClimb(bobId);
    // Next to each other, so nobody from another test is closer.
    await db
      .update(climbFloors)
      .set({ points: 97 })
      .where(inArray(climbFloors.userId, [aliceId, bobId]));
    const before = await seenBy(bobId);
    expect(before.onMap).toContain(aliceId);
    expect(before.ranks.has(aliceId)).toBe(true);

    await safety.block(aliceId, bobId);
    const forBob = await seenBy(bobId);
    expect(forBob.onMap).not.toContain(aliceId);
    expect(forBob.ranks.has(aliceId)).toBe(false);
    expect(forBob.ranks.get(bobId)).toBe(before.ranks.get(bobId));
    const forAlice = await seenBy(aliceId);
    expect(forAlice.onMap).not.toContain(bobId);
    expect(forAlice.ranks.has(bobId)).toBe(false);
  });

  it("leave no wish at the river, simulated ones neither", async () => {
    const [virtualId] = [...(await social.getVirtualPartners()).keys()];
    for (const userId of [aliceId, bobId]) {
      await getClimb(userId);
      await db
        .insert(climbFloors)
        .values({ userId, floor: "river", points: 0, enteredAt: new Date() });
    }
    await service.hangWish(aliceId, { text: "日本へ行きたい", color: "pink" });
    const getAuthors = async () =>
      climbWishesResponseSchema
        .parse(await service.getWishes(bobId))
        .wishes.map(({ author }) => author.id);
    expect(await getAuthors()).toEqual(
      expect.arrayContaining([aliceId, virtualId]),
    );

    await safety.block(bobId, aliceId);
    await safety.block(bobId, virtualId);
    const authors = await getAuthors();
    expect(authors).not.toContain(aliceId);
    expect(authors).not.toContain(virtualId);
  });
});
