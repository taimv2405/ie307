import { randomUUID } from "node:crypto";
import {
  type ChatMessage,
  type ChatMessageKind,
  type ChatReaction,
  type ChatRoomDetailResponse,
  type ChatRoomsResponse,
  type ChatRoomSummary,
  type CityId,
  cityIdSchema,
  JLPT_LEVELS,
  type JlptLevel,
  type LeaderboardEntry,
  type LeaderboardResponse,
  type LeaderboardScope,
  type LearnerProfileResponse,
  clearMatchCondition,
  isMatchConditionSet,
  MATCH_CONDITIONS,
  type MatchFilters,
  type MatchPeopleResponse,
  type MatchPreviewResponse,
  type MatchRequest,
  type MatchStatusResponse,
  type SendChatMessageRequest,
  type SocialWsEvent,
  shownInterestsSchema,
} from "@ie307/contracts";
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  type OnModuleDestroy,
  type OnModuleInit,
} from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  inArray,
  isNull,
  lt,
  ne,
  or,
} from "drizzle-orm";
import type { Database } from "../db/relations.js";
import {
  chatMessageReactions,
  chatMessages,
  chatRooms,
  examAttempts,
  phraseCards,
  phraseReviews,
  users,
} from "../db/schema.js";
import { getLatestRun } from "../today/review-schedule.js";
import { pickConversationStarter } from "./conversation-starters.js";
import { accepts, getEasierLevel, type MatchLearner } from "./matching.js";
import { toShownPicture } from "./shown-picture.js";
import {
  generateVirtualReply,
  VIRTUAL_PARTNERS,
  type VirtualPartnerSeed,
} from "./virtual-partners.js";
import { type ClientWsMessage, SocialRealtimeHub } from "./ws-hub.js";

type QueueEntry = {
  userId: number;
  filters: MatchFilters;
  learner: MatchLearner;
  joinedAt: number;
};

type RoomRow = typeof chatRooms.$inferSelect;
type MessageRow = typeof chatMessages.$inferSelect;
type PartnerRow = Pick<
  typeof users.$inferSelect,
  "id" | "name" | "avatarUrl" | "jlptLevel" | "city" | "look"
>;

const PARTNER_COLUMNS = {
  id: users.id,
  name: users.name,
  avatarUrl: users.avatarUrl,
  jlptLevel: users.jlptLevel,
  city: users.city,
  look: users.look,
};

type RecentMatch = {
  room: ChatRoomSummary;
  matchedAt: number;
};

const MAX_LEADERBOARD_ENTRIES = 20;
const MAX_ROOM_MESSAGES = 100;
const MAX_MATCH_PEOPLE = 9;
const AUTO_MATCH_DELAY_MS = 950;
const RECENT_MATCH_TTL_MS = 30_000;
const VALID_JLPT_LEVELS = new Set<string>(JLPT_LEVELS);

function toJlptLevel(raw: string | null | undefined): JlptLevel {
  return raw && VALID_JLPT_LEVELS.has(raw) ? (raw as JlptLevel) : "N5";
}

/** Emoji only, so a reaction can't carry text. */
const EMOJI_PATTERN =
  /^(?=.*[\p{Extended_Pictographic}\p{Regional_Indicator}])[\p{Extended_Pictographic}\p{Emoji_Component}]+$/u;

function toCityId(raw: string | null): CityId | null {
  return cityIdSchema.safeParse(raw).data ?? null;
}

function groupBy<T, K>(items: T[], getKey: (item: T) => K): Map<K, T[]> {
  const groups = new Map<K, T[]>();
  for (const item of items) {
    const group = groups.get(getKey(item));
    if (group) {
      group.push(item);
    } else {
      groups.set(getKey(item), [item]);
    }
  }
  return groups;
}

function getPartnerId(room: RoomRow, viewerId: number): number {
  return room.userAId === viewerId ? room.userBId : room.userAId;
}

function getLastReadId(room: RoomRow, userId: number): number | null {
  return room.userAId === userId ? room.userALastReadId : room.userBLastReadId;
}

function toChatMessage(
  row: MessageRow,
  senderName: string,
  reactions: ChatReaction[] = [],
): ChatMessage {
  return {
    id: row.id,
    roomId: row.roomId,
    senderId: row.senderId,
    senderName,
    kind: row.kind,
    content: row.content,
    mediaId: row.mediaId,
    correction: row.correction,
    replyToMessageId: row.replyToMessageId,
    reactions,
    createdAt: row.createdAt.toISOString(),
  };
}

function isCompatible(a: QueueEntry, b: QueueEntry): boolean {
  return (
    a.userId !== b.userId &&
    accepts(a.filters, a.learner, b.learner) &&
    accepts(b.filters, b.learner, a.learner)
  );
}

function shuffle<T>(items: readonly T[]): T[] {
  return items
    .map((item) => ({ item, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);
}

@Injectable()
export class SocialService implements OnModuleInit, OnModuleDestroy {
  private readonly queue = new Map<number, QueueEntry>();
  private readonly userLevels = new Map<number, JlptLevel>();
  private readonly virtualPartners = new Map<number, VirtualPartnerSeed>();
  private readonly pendingMatchTimers = new Map<
    number,
    ReturnType<typeof setTimeout>
  >();
  private readonly pendingReplyTimers = new Set<
    ReturnType<typeof setTimeout>
  >();
  private readonly recentMatches = new Map<number, RecentMatch>();
  private ensureVirtualPromise: Promise<void> | null = null;
  private virtualSeeded = false;

  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly hub: SocialRealtimeHub,
  ) {}

  onModuleInit() {
    this.hub.onUserDisconnected((userId) => {
      this.cancelPendingMatch(userId);
      this.queue.delete(userId);
    });
    this.hub.onClientMessage((userId, payload) => {
      void this.handleClientWsMessage(userId, payload);
    });
    void this.ensureVirtualPartners().catch(() => {
      // lazily retried on request if DB is not ready yet
    });
  }

  onModuleDestroy() {
    for (const timer of this.pendingMatchTimers.values()) {
      clearTimeout(timer);
    }
    this.pendingMatchTimers.clear();
    for (const timer of this.pendingReplyTimers) {
      clearTimeout(timer);
    }
    this.pendingReplyTimers.clear();
  }

  private cancelPendingMatch(userId: number) {
    const timer = this.pendingMatchTimers.get(userId);
    if (timer) {
      clearTimeout(timer);
      this.pendingMatchTimers.delete(userId);
    }
  }

  private async ensureVirtualPartners(): Promise<void> {
    if (this.virtualSeeded) return;
    if (!this.ensureVirtualPromise) {
      this.ensureVirtualPromise = this.seedVirtualPartners().finally(() => {
        if (!this.virtualSeeded) {
          this.ensureVirtualPromise = null;
        }
      });
    }
    await this.ensureVirtualPromise;
  }

  private async seedVirtualPartners(): Promise<void> {
    for (const partner of VIRTUAL_PARTNERS) {
      const [existing] = await this.db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, partner.email))
        .limit(1);

      let partnerId = existing?.id;
      if (!partnerId) {
        const [inserted] = await this.db
          .insert(users)
          .values({
            email: partner.email,
            name: partner.name,
            bio: partner.bio,
            jlptLevel: partner.level,
            role: "learner",
            provider: "email",
          })
          .onConflictDoNothing({ target: users.email })
          .returning({ id: users.id });
        if (inserted) {
          partnerId = inserted.id;
        } else {
          const [refetched] = await this.db
            .select({ id: users.id })
            .from(users)
            .where(eq(users.email, partner.email))
            .limit(1);
          partnerId = refetched?.id;
        }
      }

      if (!partnerId) continue;

      this.virtualPartners.set(partnerId, partner);
      this.userLevels.set(partnerId, partner.level);

      const [existingAttempt] = await this.db
        .select({ id: examAttempts.id })
        .from(examAttempts)
        .where(eq(examAttempts.userId, partnerId))
        .limit(1);

      if (!existingAttempt && partner.seedExams.length > 0) {
        await this.db.insert(examAttempts).values(
          partner.seedExams.map((exam) => ({
            userId: partnerId,
            paperId: null,
            level: exam.level,
            mode: "mock" as const,
            correct: exam.correct,
            total: exam.total,
            percentage: Math.round((exam.correct / exam.total) * 100),
            passed: exam.passed,
            durationSec: 600,
            wrongQuestionIds: [],
            correctQuestionIds: [],
          })),
        );
      }
    }
    this.virtualSeeded = this.virtualPartners.size > 0;
  }

  private isPartnerOnline(userId: number): boolean {
    if (this.hub.isUserOnline(userId)) return true;
    return this.virtualPartners.get(userId)?.isOnline ?? false;
  }

  private getEffectiveOnlineCount(): number {
    let virtualOnline = 0;
    for (const p of this.virtualPartners.values()) {
      if (p.isOnline) virtualOnline += 1;
    }
    return this.hub.getOnlineCount() + virtualOnline;
  }

  private getLevelForUser(userId: number): JlptLevel {
    return this.userLevels.get(userId) ?? "N5";
  }

  async getLeaderboard(
    currentUserId: number,
    scope: LeaderboardScope = "world",
  ): Promise<LeaderboardResponse> {
    await this.ensureVirtualPartners();

    let allowedUserIds: Set<number> | null = null;
    if (scope === "friends") {
      const myRooms = await this.db
        .select({ userAId: chatRooms.userAId, userBId: chatRooms.userBId })
        .from(chatRooms)
        .where(
          or(
            eq(chatRooms.userAId, currentUserId),
            eq(chatRooms.userBId, currentUserId),
          ),
        );
      allowedUserIds = new Set<number>([currentUserId]);
      for (const room of myRooms) {
        allowedUserIds.add(room.userAId);
        allowedUserIds.add(room.userBId);
      }
    }

    const [allUsers, allExams, allReviews, allChatCounts] = await Promise.all([
      allowedUserIds
        ? this.db
            .select({
              id: users.id,
              name: users.name,
              avatarUrl: users.avatarUrl,
              jlptLevel: users.jlptLevel,
              look: users.look,
            })
            .from(users)
            .where(inArray(users.id, [...allowedUserIds]))
        : this.db
            .select({
              id: users.id,
              name: users.name,
              avatarUrl: users.avatarUrl,
              jlptLevel: users.jlptLevel,
              look: users.look,
            })
            .from(users),
      this.db
        .select({
          userId: examAttempts.userId,
          level: examAttempts.level,
          correct: examAttempts.correct,
          passed: examAttempts.passed,
        })
        .from(examAttempts),
      this.db
        .select({
          userId: phraseCards.userId,
          reviewedOn: phraseReviews.reviewedOn,
        })
        .from(phraseReviews)
        .innerJoin(phraseCards, eq(phraseReviews.cardId, phraseCards.id)),
      this.db
        .select({
          senderId: chatMessages.senderId,
        })
        .from(chatMessages),
    ]);

    const reviewDatesByUser = new Map<number, Set<string>>();
    for (const row of allReviews) {
      let dates = reviewDatesByUser.get(row.userId);
      if (!dates) {
        dates = new Set();
        reviewDatesByUser.set(row.userId, dates);
      }
      dates.add(row.reviewedOn);
    }

    const examStatsByUser = new Map<
      number,
      { correct: number; passed: number; lastLevel?: JlptLevel }
    >();
    for (const row of allExams) {
      const stat = examStatsByUser.get(row.userId) ?? {
        correct: 0,
        passed: 0,
      };
      stat.correct += row.correct;
      if (row.passed) stat.passed += 1;
      stat.lastLevel = row.level;
      examStatsByUser.set(row.userId, stat);
    }

    const chatCountByUser = new Map<number, number>();
    for (const row of allChatCounts) {
      chatCountByUser.set(
        row.senderId,
        (chatCountByUser.get(row.senderId) ?? 0) + 1,
      );
    }

    const scored = allUsers.map((u) => {
      const reviewDates = [...(reviewDatesByUser.get(u.id) ?? [])];
      const streak = getLatestRun(reviewDates);
      const examStat = examStatsByUser.get(u.id) ?? { correct: 0, passed: 0 };
      const chats = Math.min(chatCountByUser.get(u.id) ?? 0, 50);

      const totalPoints =
        streak.days * 25 +
        examStat.correct * 5 +
        examStat.passed * 30 +
        chats * 3;

      const level =
        this.virtualPartners.get(u.id)?.level ??
        (u.jlptLevel && VALID_JLPT_LEVELS.has(u.jlptLevel)
          ? (u.jlptLevel as JlptLevel)
          : (this.userLevels.get(u.id) ??
            examStat.lastLevel ??
            ("N5" as JlptLevel)));

      return {
        userId: u.id,
        name: u.name,
        ...toShownPicture(
          u.avatarUrl,
          u.look ?? this.virtualPartners.get(u.id)?.look,
        ),
        level,
        streakDays: streak.days,
        examsPassed: examStat.passed,
        totalPoints,
        isOnline: this.isPartnerOnline(u.id),
        isMe: u.id === currentUserId,
      };
    });

    scored.sort(
      (a, b) =>
        b.totalPoints - a.totalPoints ||
        b.streakDays - a.streakDays ||
        a.userId - b.userId,
    );

    const ranked: LeaderboardEntry[] = scored.map((entry, idx) => ({
      rank: idx + 1,
      ...entry,
    }));

    const myRank = ranked.find((r) => r.userId === currentUserId) ?? null;

    return {
      scope,
      entries: ranked.slice(0, MAX_LEADERBOARD_ENTRIES),
      myRank,
      onlineCount: this.getEffectiveOnlineCount(),
    };
  }

  async getLearnerProfile(
    targetUserId: number,
  ): Promise<LearnerProfileResponse> {
    await this.ensureVirtualPartners();

    const [target] = await this.db
      .select({
        id: users.id,
        name: users.name,
        avatarUrl: users.avatarUrl,
        bio: users.bio,
        jlptLevel: users.jlptLevel,
        city: users.city,
        look: users.look,
        interests: users.interests,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, targetUserId))
      .limit(1);

    if (!target) {
      throw new NotFoundException("Learner profile not found");
    }

    const [board, msgRows] = await Promise.all([
      this.getLeaderboard(targetUserId, "world"),
      this.db
        .select({ id: chatMessages.id })
        .from(chatMessages)
        .where(eq(chatMessages.senderId, targetUserId)),
    ]);

    const ranked = board.myRank;
    const virtualSeed = this.virtualPartners.get(target.id);
    const level =
      virtualSeed?.level ??
      toJlptLevel(target.jlptLevel) ??
      ranked?.level ??
      this.getLevelForUser(target.id);

    return {
      id: target.id,
      name: target.name,
      ...toShownPicture(target.avatarUrl, target.look ?? virtualSeed?.look),
      level,
      isOnline: this.isPartnerOnline(target.id),
      city: virtualSeed?.city ?? toCityId(target.city),
      bio:
        target.bio?.trim() ||
        virtualSeed?.bio ||
        `Đang luyện tiếng Nhật mục tiêu JLPT ${level} và kết bạn giao lưu mỗi ngày.`,
      interests: virtualSeed
        ? [...virtualSeed.interests]
        : shownInterestsSchema.parse(target.interests),
      totalPoints: ranked?.totalPoints ?? 0,
      rank: ranked?.rank ?? null,
      streakDays: ranked?.streakDays ?? 0,
      examsPassed: ranked?.examsPassed ?? 0,
      messagesCount: msgRows.length,
      joinedAt: target.createdAt.toISOString(),
    };
  }

  getMatchStatus(userId: number): MatchStatusResponse {
    const recent = this.recentMatches.get(userId);
    if (recent) {
      this.recentMatches.delete(userId);
      if (Date.now() - recent.matchedAt <= RECENT_MATCH_TTL_MS) {
        return {
          status: "matched",
          waitingCount: this.queue.size,
          onlineCount: this.getEffectiveOnlineCount(),
          room: recent.room,
        };
      }
    }

    return {
      status: this.queue.has(userId) ? "waiting" : "idle",
      waitingCount: this.queue.size,
      onlineCount: this.getEffectiveOnlineCount(),
    };
  }

  /** A few of the learners who are online, real ones first. */
  async getMatchPeople(userId: number): Promise<MatchPeopleResponse> {
    await this.ensureVirtualPartners();
    const realIds = this.hub
      .getOnlineUserIds()
      .filter((id) => id !== userId && !this.virtualPartners.has(id));
    const virtualIds = [...this.virtualPartners.entries()]
      .filter(([, { isOnline }]) => isOnline)
      .map(([id]) => id);
    const ids = [...shuffle(realIds), ...shuffle(virtualIds)].slice(
      0,
      MAX_MATCH_PEOPLE,
    );
    if (ids.length === 0) return { people: [] };

    const rows = await this.db
      .select(PARTNER_COLUMNS)
      .from(users)
      .where(inArray(users.id, ids));
    return {
      people: rows.map(({ id, name, avatarUrl, look }) => ({
        id,
        name,
        ...toShownPicture(
          avatarUrl,
          look ?? this.virtualPartners.get(id)?.look,
        ),
      })),
    };
  }

  /** Who online would fit, so the filters can show it before searching. */
  async previewMatch(
    userId: number,
    { filters, myLevel }: MatchRequest,
  ): Promise<MatchPreviewResponse> {
    await this.ensureVirtualPartners();
    const [me, others] = await Promise.all([
      this.getMatchLearner(userId, myLevel),
      this.getOnlineLearners(userId),
    ]);

    const findFits = (wanted: MatchFilters) =>
      [...others]
        .filter(([id, other]) => {
          const waiting = this.queue.get(id);
          return (
            accepts(wanted, me, waiting?.learner ?? other) &&
            (!waiting || accepts(waiting.filters, waiting.learner, me))
          );
        })
        .map(([id]) => id);

    return {
      fitIds: findFits(filters),
      fitCountWithout: Object.fromEntries(
        MATCH_CONDITIONS.filter((condition) =>
          isMatchConditionSet(filters, condition),
        ).map((condition) => [
          condition,
          findFits(clearMatchCondition(filters, condition)).length,
        ]),
      ),
    };
  }

  private async getMatchLearner(
    userId: number,
    level: JlptLevel,
    goal: MatchFilters["goal"] = "any",
  ): Promise<MatchLearner> {
    const [row] = await this.db
      .select({ city: users.city, interests: users.interests })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    return {
      level,
      city: toCityId(row?.city ?? null),
      interests: shownInterestsSchema.parse(row?.interests),
      goals: goal === "any" ? null : [goal],
    };
  }

  private async getOnlineLearners(
    exceptId: number,
  ): Promise<Map<number, MatchLearner>> {
    const online = new Map<number, MatchLearner>();
    for (const [id, seed] of this.virtualPartners) {
      if (seed.isOnline && id !== exceptId) online.set(id, seed);
    }

    const realIds = this.hub
      .getOnlineUserIds()
      .filter((id) => id !== exceptId && !this.virtualPartners.has(id));
    if (realIds.length > 0) {
      const rows = await this.db
        .select({
          id: users.id,
          jlptLevel: users.jlptLevel,
          city: users.city,
          interests: users.interests,
        })
        .from(users)
        .where(inArray(users.id, realIds));
      for (const { id, jlptLevel, city, interests } of rows) {
        online.set(id, {
          level: toJlptLevel(jlptLevel),
          city: toCityId(city),
          interests: shownInterestsSchema.parse(interests),
          goals: null,
        });
      }
    }
    return online;
  }

  async joinMatch(
    userId: number,
    { filters, myLevel }: MatchRequest,
  ): Promise<MatchStatusResponse> {
    await this.ensureVirtualPartners();
    const learner = await this.getMatchLearner(userId, myLevel, filters.goal);
    this.recentMatches.delete(userId);
    this.cancelPendingMatch(userId);
    this.userLevels.set(userId, myLevel);

    const selfEntry: QueueEntry = {
      userId,
      filters,
      learner,
      joinedAt: Date.now(),
    };

    // 1. Randomly pick among already-waiting compatible real learners first
    const compatibleHumans: QueueEntry[] = [];
    for (const candidate of this.queue.values()) {
      if (isCompatible(selfEntry, candidate)) {
        compatibleHumans.push(candidate);
      }
    }

    if (compatibleHumans.length > 0) {
      const partnerEntry =
        compatibleHumans[Math.floor(Math.random() * compatibleHumans.length)];
      this.cancelPendingMatch(partnerEntry.userId);
      this.queue.delete(userId);
      this.queue.delete(partnerEntry.userId);

      const summaryForSelf = await this.createMatchedRoom(
        partnerEntry.userId,
        userId,
        getEasierLevel(myLevel, partnerEntry.learner.level),
      );

      return {
        status: "matched",
        waitingCount: this.queue.size,
        onlineCount: this.getEffectiveOnlineCount(),
        room: summaryForSelf ?? undefined,
      };
    }

    // 2. Otherwise enter waiting queue and schedule random auto-match with an online partner
    this.queue.set(userId, selfEntry);
    this.scheduleRandomOnlineMatch(selfEntry);

    return {
      status: "waiting",
      waitingCount: this.queue.size,
      onlineCount: this.getEffectiveOnlineCount(),
    };
  }

  leaveMatch(userId: number): MatchStatusResponse {
    this.cancelPendingMatch(userId);
    this.recentMatches.delete(userId);
    this.queue.delete(userId);
    return {
      status: "idle",
      waitingCount: this.queue.size,
      onlineCount: this.getEffectiveOnlineCount(),
    };
  }

  private scheduleRandomOnlineMatch(entry: QueueEntry) {
    this.cancelPendingMatch(entry.userId);
    const timer = setTimeout(() => {
      this.pendingMatchTimers.delete(entry.userId);
      void this.completeRandomOnlineMatch(entry);
    }, AUTO_MATCH_DELAY_MS);
    this.pendingMatchTimers.set(entry.userId, timer);
  }

  private async completeRandomOnlineMatch(entry: QueueEntry) {
    // Only proceed if the learner is still waiting in the queue
    const current = this.queue.get(entry.userId);
    if (!current || current.joinedAt !== entry.joinedAt) return;

    const onlineCandidates: Array<{ id: number; seed: VirtualPartnerSeed }> =
      [];
    for (const [id, seed] of this.virtualPartners.entries()) {
      if (!seed.isOnline || id === entry.userId) continue;
      if (accepts(entry.filters, entry.learner, seed)) {
        onlineCandidates.push({ id, seed });
      }
    }

    if (onlineCandidates.length === 0) return;

    // Avoid repeating the exact same partner twice in a row when multiple are online
    let pool = onlineCandidates;
    if (onlineCandidates.length > 1) {
      const [latestRoom] = await this.db
        .select({ userAId: chatRooms.userAId, userBId: chatRooms.userBId })
        .from(chatRooms)
        .where(
          or(
            eq(chatRooms.userAId, entry.userId),
            eq(chatRooms.userBId, entry.userId),
          ),
        )
        .orderBy(desc(chatRooms.updatedAt))
        .limit(1);

      if (latestRoom) {
        const lastPartnerId =
          latestRoom.userAId === entry.userId
            ? latestRoom.userBId
            : latestRoom.userAId;
        const filtered = onlineCandidates.filter((c) => c.id !== lastPartnerId);
        if (filtered.length > 0) pool = filtered;
      }
    }

    const picked = pool[Math.floor(Math.random() * pool.length)];

    // Re-check queue membership after async DB read
    if (!this.queue.has(entry.userId)) return;
    this.queue.delete(entry.userId);

    const summary = await this.createMatchedRoom(
      picked.id,
      entry.userId,
      getEasierLevel(entry.learner.level, picked.seed.level),
      picked.seed.greetingJp,
    );

    if (summary) {
      this.recentMatches.set(entry.userId, {
        room: summary,
        matchedAt: Date.now(),
      });
    }
  }

  private async createMatchedRoom(
    userAId: number,
    userBId: number,
    roomLevel: JlptLevel,
    initialPartnerGreeting?: string,
  ): Promise<ChatRoomSummary | null> {
    const starter = pickConversationStarter(roomLevel);
    const roomId = randomUUID();
    const now = new Date();

    await this.db.insert(chatRooms).values({
      id: roomId,
      userAId,
      userBId,
      level: roomLevel,
      topicPromptJp: starter.jp,
      topicPromptVi: starter.vi,
      topicPromptEn: starter.en,
      status: "active",
      createdAt: now,
      updatedAt: now,
    });

    if (initialPartnerGreeting) {
      await this.db.insert(chatMessages).values({
        roomId,
        senderId: userAId,
        content: initialPartnerGreeting,
        correction: null,
        replyToMessageId: null,
        createdAt: now,
      });
    }

    const [summaryForA, summaryForB] = await Promise.all([
      this.buildRoomSummary(roomId, userAId),
      this.buildRoomSummary(roomId, userBId),
    ]);

    if (summaryForA) {
      this.hub.sendToUser(userAId, {
        type: "matched",
        room: summaryForA,
      });
    }
    if (summaryForB) {
      this.hub.sendToUser(userBId, {
        type: "matched",
        room: summaryForB,
      });
    }

    return summaryForB;
  }

  async getRooms(userId: number): Promise<ChatRoomsResponse> {
    await this.ensureVirtualPartners();

    const roomRows = await this.db
      .select()
      .from(chatRooms)
      .where(or(eq(chatRooms.userAId, userId), eq(chatRooms.userBId, userId)))
      .orderBy(desc(chatRooms.updatedAt));

    if (roomRows.length === 0) {
      return { rooms: [], onlineCount: this.getEffectiveOnlineCount() };
    }

    const partnerIds = [
      ...new Set(roomRows.map((room) => getPartnerId(room, userId))),
    ];
    const roomIds = roomRows.map((r) => r.id);

    const [partnerRows, recentMessages] = await Promise.all([
      this.db
        .select(PARTNER_COLUMNS)
        .from(users)
        .where(inArray(users.id, partnerIds)),
      this.db
        .select()
        .from(chatMessages)
        .where(inArray(chatMessages.roomId, roomIds))
        .orderBy(desc(chatMessages.id)),
    ]);

    const partnerMap = new Map(partnerRows.map((u) => [u.id, u]));
    const messagesByRoom = groupBy(recentMessages, (msg) => msg.roomId);

    const rooms = roomRows.flatMap((room) => {
      const partner = partnerMap.get(getPartnerId(room, userId));
      if (!partner) return [];
      const messages = messagesByRoom.get(room.id) ?? [];
      const lastReadId = getLastReadId(room, userId) ?? 0;
      const unreadCount = messages.filter(
        (msg) => msg.id > lastReadId && msg.senderId !== userId,
      ).length;
      return [this.toRoomSummary(room, partner, messages[0], unreadCount)];
    });

    return {
      rooms,
      onlineCount: this.getEffectiveOnlineCount(),
    };
  }

  async getRoomDetail(
    userId: number,
    roomId: string,
  ): Promise<ChatRoomDetailResponse> {
    const room = await this.assertRoomMember(userId, roomId);
    const summary = await this.buildRoomSummary(room.id, userId);
    if (!summary) {
      throw new NotFoundException("Chat room not found");
    }

    const msgRows = await this.db
      .select({ message: chatMessages, senderName: users.name })
      .from(chatMessages)
      .innerJoin(users, eq(chatMessages.senderId, users.id))
      .where(eq(chatMessages.roomId, room.id))
      .orderBy(desc(chatMessages.id))
      .limit(MAX_ROOM_MESSAGES);
    msgRows.reverse();

    const reactionRows = await this.db
      .select()
      .from(chatMessageReactions)
      .where(
        inArray(
          chatMessageReactions.messageId,
          msgRows.map((row) => row.message.id),
        ),
      )
      .orderBy(asc(chatMessageReactions.userId));
    const reactionsByMessage = groupBy(reactionRows, (r) => r.messageId);

    const messages = msgRows.map(({ message, senderName }) =>
      toChatMessage(
        message,
        senderName,
        reactionsByMessage
          .get(message.id)
          ?.map(({ userId: reactorId, emoji }) => ({
            userId: reactorId,
            emoji,
          })),
      ),
    );

    return { room: summary, messages };
  }

  async sendMessage(
    userId: number,
    roomId: string,
    body: SendChatMessageRequest,
  ): Promise<ChatMessage> {
    const room = await this.assertRoomMember(userId, roomId);
    if (room.status === "closed") {
      throw new BadRequestException("This chat room has been closed");
    }

    const [sender] = await this.db
      .select({ name: users.name })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    const now = new Date();
    const kind = body.kind ?? "text";
    const [inserted] = await this.db
      .insert(chatMessages)
      .values({
        roomId: room.id,
        senderId: userId,
        kind,
        content: body.content,
        mediaId: body.mediaId ?? null,
        correction: body.correction?.trim() || null,
        replyToMessageId: body.replyToMessageId ?? null,
        createdAt: now,
      })
      .returning();

    await this.db
      .update(chatRooms)
      .set({ updatedAt: now })
      .where(eq(chatRooms.id, room.id));

    const message = toChatMessage(inserted, sender?.name ?? "Learner");

    const partnerId = getPartnerId(room, userId);
    this.hub.sendToUser(partnerId, {
      type: "message",
      roomId: room.id,
      message,
    });
    this.hub.sendToUser(userId, {
      type: "message",
      roomId: room.id,
      message,
    });

    await this.markReadUpTo(room, userId, message.id);

    if (this.virtualPartners.has(partnerId)) {
      await this.markReadUpTo(room, partnerId, message.id);
      this.scheduleVirtualPartnerReply(
        room.id,
        partnerId,
        userId,
        body.content,
        kind,
      );
    }

    return message;
  }

  async reactToMessage(
    userId: number,
    roomId: string,
    messageId: number,
    emoji: string | null,
  ): Promise<ChatReaction[]> {
    const room = await this.assertRoomMember(userId, roomId);
    if (room.status === "closed") {
      throw new BadRequestException("This chat room has been closed");
    }
    if (emoji !== null && !EMOJI_PATTERN.test(emoji)) {
      throw new BadRequestException("A reaction must be an emoji");
    }

    const [message] = await this.db
      .select({ id: chatMessages.id })
      .from(chatMessages)
      .where(
        and(eq(chatMessages.id, messageId), eq(chatMessages.roomId, room.id)),
      )
      .limit(1);
    if (!message) {
      throw new NotFoundException("Message not found");
    }

    if (emoji === null) {
      await this.db
        .delete(chatMessageReactions)
        .where(
          and(
            eq(chatMessageReactions.messageId, message.id),
            eq(chatMessageReactions.userId, userId),
          ),
        );
    } else {
      await this.db
        .insert(chatMessageReactions)
        .values({ messageId: message.id, userId, emoji })
        .onConflictDoUpdate({
          target: [chatMessageReactions.messageId, chatMessageReactions.userId],
          set: { emoji },
        });
    }

    const reactions = await this.db
      .select({
        userId: chatMessageReactions.userId,
        emoji: chatMessageReactions.emoji,
      })
      .from(chatMessageReactions)
      .where(eq(chatMessageReactions.messageId, message.id))
      .orderBy(asc(chatMessageReactions.userId));

    this.sendToRoom(room, {
      type: "reaction",
      roomId: room.id,
      messageId: message.id,
      reactions,
    });
    return reactions;
  }

  /** Marks everything in the room as seen by this learner. */
  async markRoomRead(userId: number, roomId: string) {
    const room = await this.assertRoomMember(userId, roomId);
    const [latest] = await this.db
      .select({ id: chatMessages.id })
      .from(chatMessages)
      .where(eq(chatMessages.roomId, room.id))
      .orderBy(desc(chatMessages.id))
      .limit(1);
    if (latest) {
      await this.markReadUpTo(room, userId, latest.id);
    }
    return { ok: true };
  }

  private async markReadUpTo(room: RoomRow, userId: number, messageId: number) {
    const isUserA = room.userAId === userId;
    const column = isUserA
      ? chatRooms.userALastReadId
      : chatRooms.userBLastReadId;
    const moved = await this.db
      .update(chatRooms)
      .set(
        isUserA
          ? { userALastReadId: messageId }
          : { userBLastReadId: messageId },
      )
      .where(
        and(
          eq(chatRooms.id, room.id),
          or(isNull(column), lt(column, messageId)),
        ),
      )
      .returning({ id: chatRooms.id });
    if (moved.length > 0) {
      this.sendToRoom(room, {
        type: "read",
        roomId: room.id,
        userId,
        messageId,
      });
    }
  }

  private sendToRoom(room: RoomRow, event: SocialWsEvent) {
    this.hub.sendToUser(room.userAId, event);
    this.hub.sendToUser(room.userBId, event);
  }

  private scheduleVirtualPartnerReply(
    roomId: string,
    partnerId: number,
    learnerId: number,
    learnerContent: string,
    learnerKind: ChatMessageKind,
  ) {
    this.hub.sendToUser(learnerId, {
      type: "typing",
      roomId,
      userId: partnerId,
      isTyping: true,
    });

    const timer = setTimeout(() => {
      this.pendingReplyTimers.delete(timer);
      void this.deliverVirtualPartnerReply(
        roomId,
        partnerId,
        learnerId,
        learnerContent,
        learnerKind,
      );
    }, 950);
    this.pendingReplyTimers.add(timer);
  }

  private async deliverVirtualPartnerReply(
    roomId: string,
    partnerId: number,
    learnerId: number,
    learnerContent: string,
    learnerKind: ChatMessageKind,
  ) {
    try {
      const [room] = await this.db
        .select()
        .from(chatRooms)
        .where(eq(chatRooms.id, roomId))
        .limit(1);
      if (!room || room.status === "closed") return;

      const existing = await this.db
        .select({ id: chatMessages.id })
        .from(chatMessages)
        .where(eq(chatMessages.roomId, roomId));

      const partnerSeed = this.virtualPartners.get(partnerId);
      const reply = generateVirtualReply(
        learnerContent,
        existing.length,
        partnerSeed?.shortJpName ?? "ユキ",
        learnerKind,
      );
      const partnerName = partnerSeed?.name ?? "Yuki Tanaka (ユキ)";
      const now = new Date();

      const [inserted] = await this.db
        .insert(chatMessages)
        .values({
          roomId,
          senderId: partnerId,
          content: reply.content,
          correction: reply.correction,
          replyToMessageId: null,
          createdAt: now,
        })
        .returning();

      await this.db
        .update(chatRooms)
        .set({ updatedAt: now })
        .where(eq(chatRooms.id, roomId));

      const message = toChatMessage(inserted, partnerName);
      await this.markReadUpTo(room, partnerId, message.id);

      this.hub.sendToUser(learnerId, {
        type: "typing",
        roomId,
        userId: partnerId,
        isTyping: false,
      });
      this.hub.sendToUser(learnerId, {
        type: "message",
        roomId,
        message,
      });
    } catch {
      this.hub.sendToUser(learnerId, {
        type: "typing",
        roomId,
        userId: partnerId,
        isTyping: false,
      });
    }
  }

  async rotateTopic(userId: number, roomId: string) {
    const room = await this.assertRoomMember(userId, roomId);
    const next = pickConversationStarter(room.level, room.topicPromptJp);

    await this.db
      .update(chatRooms)
      .set({
        topicPromptJp: next.jp,
        topicPromptVi: next.vi,
        topicPromptEn: next.en,
        updatedAt: new Date(),
      })
      .where(eq(chatRooms.id, room.id));

    const payload = {
      type: "topicUpdated" as const,
      roomId: room.id,
      topicPromptJp: next.jp,
      topicPromptVi: next.vi,
      topicPromptEn: next.en,
    };
    this.hub.sendToUser(room.userAId, payload);
    this.hub.sendToUser(room.userBId, payload);

    return {
      topicPromptJp: next.jp,
      topicPromptVi: next.vi,
      topicPromptEn: next.en,
    };
  }

  async closeRoom(userId: number, roomId: string) {
    const room = await this.assertRoomMember(userId, roomId);
    await this.db
      .update(chatRooms)
      .set({ status: "closed", updatedAt: new Date() })
      .where(eq(chatRooms.id, room.id));

    this.hub.sendToUser(room.userAId, { type: "roomClosed", roomId: room.id });
    this.hub.sendToUser(room.userBId, { type: "roomClosed", roomId: room.id });
    return { ok: true };
  }

  private async handleClientWsMessage(
    userId: number,
    payload: ClientWsMessage,
  ) {
    if (payload.type !== "typing" || typeof payload.roomId !== "string") return;
    try {
      const room = await this.assertRoomMember(userId, payload.roomId);
      const partnerId = room.userAId === userId ? room.userBId : room.userAId;
      this.hub.sendToUser(partnerId, {
        type: "typing",
        roomId: room.id,
        userId,
        isTyping: Boolean(payload.isTyping),
      });
    } catch {
      // ignore invalid typing events
    }
  }

  private async assertRoomMember(userId: number, roomId: string) {
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(roomId)) {
      throw new NotFoundException("Chat room not found");
    }

    const [room] = await this.db
      .select()
      .from(chatRooms)
      .where(eq(chatRooms.id, roomId))
      .limit(1);

    if (!room) {
      throw new NotFoundException("Chat room not found");
    }
    if (room.userAId !== userId && room.userBId !== userId) {
      throw new ForbiddenException("You do not belong to this chat room");
    }
    return room;
  }

  private async buildRoomSummary(
    roomId: string,
    viewerId: number,
  ): Promise<ChatRoomSummary | null> {
    const [room] = await this.db
      .select()
      .from(chatRooms)
      .where(eq(chatRooms.id, roomId))
      .limit(1);
    if (!room) return null;

    const partnerId = getPartnerId(room, viewerId);
    const [[partner], [lastMsg], [unread]] = await Promise.all([
      this.db
        .select(PARTNER_COLUMNS)
        .from(users)
        .where(eq(users.id, partnerId))
        .limit(1),
      this.db
        .select()
        .from(chatMessages)
        .where(eq(chatMessages.roomId, room.id))
        .orderBy(desc(chatMessages.id))
        .limit(1),
      this.db
        .select({ total: count() })
        .from(chatMessages)
        .where(
          and(
            eq(chatMessages.roomId, room.id),
            ne(chatMessages.senderId, viewerId),
            gt(chatMessages.id, getLastReadId(room, viewerId) ?? 0),
          ),
        ),
    ]);

    if (!partner) return null;
    return this.toRoomSummary(room, partner, lastMsg, unread.total);
  }

  private toRoomSummary(
    room: RoomRow,
    partner: PartnerRow,
    lastMessage: MessageRow | undefined,
    unreadCount: number,
  ): ChatRoomSummary {
    const virtualSeed = this.virtualPartners.get(partner.id);
    return {
      id: room.id,
      level: room.level,
      topicPromptJp: room.topicPromptJp,
      topicPromptVi: room.topicPromptVi,
      topicPromptEn: room.topicPromptEn,
      partner: {
        id: partner.id,
        name: partner.name,
        ...toShownPicture(partner.avatarUrl, partner.look ?? virtualSeed?.look),
        level: virtualSeed?.level ?? toJlptLevel(partner.jlptLevel),
        isOnline: this.isPartnerOnline(partner.id),
        city: virtualSeed?.city ?? toCityId(partner.city),
      },
      lastMessage: lastMessage
        ? {
            kind: lastMessage.kind,
            content: lastMessage.content,
            senderId: lastMessage.senderId,
            createdAt: lastMessage.createdAt.toISOString(),
          }
        : null,
      unreadCount,
      partnerReadMessageId: getLastReadId(room, partner.id),
      status: room.status === "closed" ? "closed" : "active",
      updatedAt: room.updatedAt.toISOString(),
    };
  }
}
