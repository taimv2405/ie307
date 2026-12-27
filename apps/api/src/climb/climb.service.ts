import {
  BRIDGE_SPANS,
  type ClimbBridge,
  type Climber,
  type ClimbFloor,
  type ClimbResponse,
  type ClimbSpot,
  type ClimbWish,
  type ClimbWishesResponse,
  getStation,
  type HangWishRequest,
  type LeaderboardScope,
  type WeekBoardResponse,
  type WeekEntry,
} from "@ie307/contracts";
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleInit,
} from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, asc, eq, gte, isNull, notInArray, sql } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import type { Database } from "../db/relations.js";
import {
  climbers,
  climbFloors,
  climbPoints,
  gameResults,
  users,
} from "../db/schema.js";
import { ExamService } from "../exam/exam.service.js";
import { GamesService } from "../games/games.service.js";
import {
  type PushContent,
  PushService,
} from "../notifications/push.service.js";
import { getHiddenIds } from "../social/blocks.js";
import { getFriendIds, getFriendship } from "../social/friendships.js";
import { SocialService } from "../social/social.service.js";
import { SocialRealtimeHub } from "../social/ws-hub.js";
import { getBridge, pickBridgePartner } from "./climb-bridge.js";
import { addDays, getWeekStart } from "./climb-calendar.js";
import {
  type ClimbStep,
  clearLastFloor,
  collectPoints,
  countLanterns,
  type FloorRow,
  goToFloor,
  hasTalked,
} from "./climb-ledger.js";
import {
  toBridgeNotification,
  toOvertakenNotification,
} from "./climb-notification.js";
import { hasPassed } from "./climb-order.js";
import {
  getSpots,
  getTotal,
  getWeekPlaces,
  getWhoKnows,
  type WeekPlace,
} from "./climb-week.js";
import {
  getWishes,
  hangWish,
  reportWish,
  takeWishDown,
  type Wish,
} from "./climb-wishes.js";

const MAX_FRIENDS = 30;
const MAX_NEIGHBOURS = 6;
const MAX_WEEK_ENTRIES = 30;
const MAX_WINNERS = 3;
/** Simulated learners fill the river up to this many wishes. */
const ENOUGH_WISHES = 8;
/** Points from longer ago are no news. */
const NEWS_MS = 10 * 60_000;
/** Two friends who keep passing each other hear about it once in a while. */
const OVERTAKEN_PAUSE_MS = 12 * 60 * 60_000;
const SWEEP_PAUSE_MS = 60_000;

@Injectable()
export class ClimbService implements OnModuleInit {
  private readonly logger = new Logger(ClimbService.name);
  private readonly overtakenAt = new Map<string, number>();
  private sweptAt = 0;

  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly hub: SocialRealtimeHub,
    private readonly push: PushService,
    private readonly social: SocialService,
    private readonly games: GamesService,
    private readonly exams: ExamService,
  ) {}

  onModuleInit() {
    this.games.onResult((playerIds) => {
      for (const id of playerIds) this.collectLater(id);
    });
    this.exams.onPass((userId) => this.collectLater(userId));
    this.social.onMessage(({ id: roomId, userAId, userBId }) => {
      this.collectLater(userAId, { roomId, partnerId: userBId });
      this.collectLater(userBId, { roomId, partnerId: userAId });
    });
    void this.addEveryone().catch((error: unknown) => {
      this.logger.error("Could not count what was done before", error);
    });
  }

  async getClimb(userId: number): Promise<ClimbResponse> {
    const virtual = await this.social.getVirtualPartners();
    await this.collect(userId);

    const [[climber], rows, friendIds, total, places] = await Promise.all([
      this.db.select().from(climbers).where(eq(climbers.userId, userId)),
      this.db
        .select()
        .from(climbFloors)
        .where(eq(climbFloors.userId, userId))
        .orderBy(asc(climbFloors.enteredAt)),
      getFriendIds(this.db, userId),
      getTotal(this.db, userId),
      getWeekPlaces(this.db, getWeekStart(new Date())),
    ]);
    const current = rows.find(({ floor }) => floor === climber.floor)!;
    const lanterns = await countLanterns(this.db, current, this.isVirtual);
    if (await clearLastFloor(this.db, current, lanterns)) {
      current.clearedAt = new Date();
    }

    const shownFriendIds = friendIds.slice(0, MAX_FRIENDS);
    const spots = await getSpots(this.db, shownFriendIds);
    for (const id of shownFriendIds) {
      const seed = virtual.get(id);
      if (seed) spots.set(id, seed.climb);
      // Someone who has not earned anything yet waits at the foot.
      else if (!spots.has(id)) spots.set(id, { floor: "fuji", points: 0 });
    }
    const neighbours = await this.getNeighbours(current, friendIds);
    const mine = places.find((place) => place.userId === userId);

    return {
      floor: current.floor,
      points: current.points,
      total,
      floors: rows.map(({ floor, points, clearedAt }) => ({
        floor,
        points,
        isCleared: clearedAt !== null,
      })),
      lanterns,
      week: {
        points: mine?.points ?? 0,
        rank: mine?.rank ?? null,
        endsAt: addDays(getWeekStart(new Date()), 7).toISOString(),
      },
      climbers: [
        ...(await this.toClimbers(spots, true)),
        ...(await this.toClimbers(neighbours, false)),
      ],
      bridge: await this.describeBridge(userId),
    };
  }

  async goToFloor(userId: number, floor: ClimbFloor): Promise<ClimbResponse> {
    await this.social.getVirtualPartners();
    const result = await goToFloor(this.db, userId, floor, this.isVirtual);
    if (result.status === "locked") {
      throw new ForbiddenException("The gate to this floor is still closed");
    }
    // Going back and forth between known floors passes nobody again.
    if (result.status === "moved" && result.isFirstTime) {
      void this.tellPassedFriends(userId, result.before, result.after);
    }
    return this.getClimb(userId);
  }

  async getWeek(
    userId: number,
    scope: LeaderboardScope,
  ): Promise<WeekBoardResponse> {
    await this.collect(userId);
    await this.collectForOthers();

    const startsAt = getWeekStart(new Date());
    const among =
      scope === "friends"
        ? [userId, ...(await getFriendIds(this.db, userId))]
        : undefined;
    const [places, lastPlaces, hidden] = await Promise.all([
      getWeekPlaces(this.db, startsAt, among),
      getWeekPlaces(this.db, addDays(startsAt, -7), among),
      getHiddenIds(this.db, userId),
    ]);
    const mine = places.find((place) => place.userId === userId);
    // The others keep the place they really have.
    const isShown = (place: WeekPlace) => !hidden.has(place.userId);
    const shown = places.filter(isShown).slice(0, MAX_WEEK_ENTRIES);
    const [entries, me, winners] = await Promise.all([
      this.toWeekEntries(shown, userId),
      this.toWeekEntries(mine ? [mine] : [], userId),
      this.toWeekEntries(
        lastPlaces.slice(0, MAX_WINNERS).filter(isShown),
        userId,
      ),
    ]);
    return {
      scope,
      startsAt: startsAt.toISOString(),
      endsAt: addDays(startsAt, 7).toISOString(),
      entries,
      me: me[0] ?? null,
      climberCount: places.length,
      lastWeek:
        lastPlaces.length > 0
          ? {
              winners,
              myRank:
                lastPlaces.find((place) => place.userId === userId)?.rank ??
                null,
              climberCount: lastPlaces.length,
            }
          : null,
    };
  }

  /** Picks the friend who builds the bridge from the other side. */
  async buildBridge(userId: number, partnerId: number): Promise<ClimbResponse> {
    await this.assertAtRiver(userId);
    if ((await getFriendship(this.db, userId, partnerId)) !== "friends") {
      throw new ForbiddenException("Only friends can build a bridge");
    }
    const bridge = await getBridge(this.db, userId, this.isVirtual);
    if (bridge && bridge.mine + bridge.theirs >= BRIDGE_SPANS) {
      throw new ConflictException("The bridge is finished");
    }
    if (bridge?.partnerId !== partnerId) {
      await pickBridgePartner(this.db, userId, partnerId);
      const [me] = await this.social.getChatPartners([userId]);
      this.hub.sendToUser(partnerId, { type: "bridge", partner: me });
      this.pushUnlessLooking(partnerId, toBridgeNotification(me.name));
    }
    return this.getClimb(userId);
  }

  async getWishes(userId: number): Promise<ClimbWishesResponse> {
    await this.assertAtRiver(userId);
    const virtual = await this.social.getVirtualPartners();
    const [{ mine, others }, hidden] = await Promise.all([
      getWishes(this.db, userId),
      getHiddenIds(this.db, userId),
    ]);
    const simulated = [...virtual]
      .filter(([id]) => !hidden.has(id))
      .map(([id, { wish }]): Wish => ({
        ...wish,
        // Not in the database, and never the id of one that is.
        id: -id,
        userId: id,
      }));
    const wishes = await this.toWishes([
      ...others,
      ...simulated.slice(0, Math.max(0, ENOUGH_WISHES - others.length)),
    ]);
    const [myWish] = await this.toWishes(mine ? [mine] : []);
    return { mine: myWish ?? null, wishes };
  }

  async hangWish(
    userId: number,
    wish: HangWishRequest,
  ): Promise<ClimbWishesResponse> {
    await this.assertAtRiver(userId);
    await hangWish(this.db, userId, wish);
    return this.getWishes(userId);
  }

  async takeWishDown(userId: number): Promise<ClimbWishesResponse> {
    await takeWishDown(this.db, userId);
    return this.getWishes(userId);
  }

  async reportWish(
    userId: number,
    wishId: number,
  ): Promise<ClimbWishesResponse> {
    if (wishId <= 0) throw new BadRequestException("Invalid wish");
    if (!(await reportWish(this.db, userId, wishId))) {
      throw new NotFoundException("Wish not found");
    }
    return this.getWishes(userId);
  }

  private readonly isVirtual = (userId: number) =>
    this.social.isVirtualPartner(userId);

  private async assertAtRiver(userId: number) {
    const reached = await this.db.$count(
      climbFloors,
      and(eq(climbFloors.userId, userId), eq(climbFloors.floor, "river")),
    );
    if (reached === 0) {
      throw new ForbiddenException("The learner has not reached the river yet");
    }
  }

  /** Everyone who has an account from before the climb. */
  private async addEveryone() {
    const virtual = await this.social.getVirtualPartners();
    const rows = await this.db
      .select({ id: users.id })
      .from(users)
      .leftJoin(climbers, eq(climbers.userId, users.id))
      .where(
        and(
          isNull(climbers.userId),
          virtual.size > 0
            ? notInArray(users.id, [...virtual.keys()])
            : undefined,
        ),
      );
    for (const { id } of rows) await collectPoints(this.db, id);
  }

  private collectLater(
    userId: number,
    chat?: { roomId: string; partnerId: number },
  ) {
    if (this.isVirtual(userId)) return;
    void this.collect(userId, chat).catch((error: unknown) => {
      this.logger.error("Could not count points", error);
    });
  }

  private async collect(
    userId: number,
    chat?: { roomId: string; partnerId: number },
  ) {
    // Most messages belong to a chat that has been counted long ago.
    if (chat && (await hasTalked(this.db, userId, chat.partnerId))) return;
    const steps = await collectPoints(this.db, userId, chat);
    const news = steps.filter(
      ({ earnedAt }) => Date.now() - earnedAt.getTime() < NEWS_MS,
    );
    for (const step of news) {
      const { source, earned, before, after, wordStations } = step;
      this.hub.sendToUser(userId, {
        type: "climb",
        source,
        earned,
        spot: after,
        isNewStation:
          getStation(after.floor, after.points) >
          getStation(before.floor, before.points),
        wordStations,
      });
    }
    if (news.length > 0) await this.tellPassed(userId, news);
  }

  /** Counts games that somebody else has not opened the app since. */
  private async collectForOthers() {
    if (Date.now() - this.sweptAt < SWEEP_PAUSE_MS) return;
    this.sweptAt = Date.now();
    const isCountedFor = (player: AnyPgColumn) =>
      sql<boolean>`exists (select 1 from ${climbPoints} where ${climbPoints.userId} = ${player} and ${climbPoints.key} = 'game:' || ${gameResults.id}::text)`;
    const rows = await this.db
      .select({
        a: gameResults.playerAId,
        b: gameResults.playerBId,
        hasA: isCountedFor(gameResults.playerAId),
        hasB: isCountedFor(gameResults.playerBId),
      })
      .from(gameResults)
      .where(gte(gameResults.createdAt, getWeekStart(new Date())));
    const missing = new Set(
      rows.flatMap(({ a, b, hasA, hasB }) => [
        ...(hasA ? [] : [a]),
        ...(hasB ? [] : [b]),
      ]),
    );
    for (const id of missing) {
      if (!this.isVirtual(id)) await this.collect(id);
    }
  }

  private async tellPassed(userId: number, steps: ClimbStep[]) {
    const { before } = steps[0];
    const { after } = steps.at(-1)!;
    await this.tellPassedFriends(userId, before, after);
  }

  private async tellPassedFriends(
    userId: number,
    before: ClimbSpot,
    after: ClimbSpot,
  ) {
    try {
      const friendIds = (await getFriendIds(this.db, userId)).filter(
        (id) => !this.isVirtual(id),
      );
      const spots = await getSpots(this.db, friendIds);
      const passed = [...spots].filter(
        ([friendId, spot]) =>
          hasPassed(before, after, spot) &&
          (spot.floor !== after.floor ||
            getStation(after.floor, after.points) > 0) &&
          this.canTellAgain(userId, friendId),
      );
      if (passed.length === 0) return;

      const [[me], whoKnows] = await Promise.all([
        this.social.getChatPartners([userId]),
        getWhoKnows(
          this.db,
          passed.map(([friendId]) => friendId),
          after.floor,
        ),
      ]);
      for (const [friendId, spot] of passed) {
        const passing = {
          isNextFloor: spot.floor !== after.floor,
          knowsFloor: whoKnows.has(friendId),
        };
        this.hub.sendToUser(friendId, {
          type: "overtaken",
          partner: me,
          spot: after,
          ...passing,
        });
        this.pushUnlessLooking(
          friendId,
          toOvertakenNotification(me.name, after, passing),
        );
      }
    } catch (error) {
      this.logger.error("Could not tell who was passed", error);
    }
  }

  private canTellAgain(userId: number, friendId: number): boolean {
    const now = Date.now();
    for (const [pair, toldAt] of this.overtakenAt) {
      if (now - toldAt >= OVERTAKEN_PAUSE_MS) this.overtakenAt.delete(pair);
    }
    const pair = `${userId}:${friendId}`;
    if (this.overtakenAt.has(pair)) return false;
    this.overtakenAt.set(pair, now);
    return true;
  }

  private pushUnlessLooking(userId: number, content: PushContent) {
    if (this.isVirtual(userId) || this.hub.isUserLooking(userId)) return;
    void this.push.send(userId, content);
  }

  /** The learners who are closest on the same floor, friends left out. */
  private async getNeighbours(
    { userId, floor, points }: FloorRow,
    friendIds: number[],
  ): Promise<Map<number, ClimbSpot>> {
    const hidden = await getHiddenIds(this.db, userId);
    const leftOut = new Set([userId, ...friendIds, ...hidden]);
    const rows = await this.db
      .select({ id: climbers.userId, points: climbFloors.points })
      .from(climbers)
      .innerJoin(
        climbFloors,
        and(
          eq(climbFloors.userId, climbers.userId),
          eq(climbFloors.floor, climbers.floor),
        ),
      )
      .where(
        and(
          eq(climbers.floor, floor),
          notInArray(climbers.userId, [...leftOut]),
          // Someone who never earned anything is not climbing.
          sql`${climbFloors.points} > 0`,
        ),
      )
      .orderBy(sql`abs(${climbFloors.points} - ${points})`)
      .limit(MAX_NEIGHBOURS);
    const virtual = await this.social.getVirtualPartners();
    const simulated = [...virtual]
      .filter(([id, seed]) => seed.climb.floor === floor && !leftOut.has(id))
      .map(([id, seed]) => ({ id, points: seed.climb.points }));
    return new Map(
      [...rows, ...simulated]
        .slice(0, MAX_NEIGHBOURS)
        .map((row) => [row.id, { floor, points: row.points }]),
    );
  }

  private async toClimbers(
    spots: ReadonlyMap<number, ClimbSpot>,
    isFriend: boolean,
  ): Promise<Climber[]> {
    const partners = await this.social.getChatPartners([...spots.keys()]);
    return partners.map((partner) => ({
      ...spots.get(partner.id)!,
      partner,
      isFriend,
    }));
  }

  private async toWeekEntries(
    places: WeekPlace[],
    myId: number,
  ): Promise<WeekEntry[]> {
    const ids = places.map(({ userId }) => userId);
    const [partners, spots] = await Promise.all([
      this.social.getChatPartners(ids),
      getSpots(this.db, ids),
    ]);
    return partners.map((partner) => {
      const { rank, points } = places.find(
        ({ userId }) => userId === partner.id,
      )!;
      return {
        rank,
        points,
        partner,
        spot: spots.get(partner.id) ?? null,
        isMe: partner.id === myId,
      };
    });
  }

  private async describeBridge(userId: number): Promise<ClimbBridge | null> {
    const bridge = await getBridge(this.db, userId, this.isVirtual);
    if (!bridge?.partnerId) return null;
    const [partner] = await this.social.getChatPartners([bridge.partnerId]);
    return partner
      ? { partner, mine: bridge.mine, theirs: bridge.theirs }
      : null;
  }

  private async toWishes(wishes: Wish[]): Promise<ClimbWish[]> {
    const authors = await this.social.getChatPartners(
      wishes.map(({ userId }) => userId),
    );
    return wishes.flatMap(({ id, userId, text, color }) => {
      const author = authors.find((candidate) => candidate.id === userId);
      return author ? [{ id, text, color, author }] : [];
    });
  }
}
