import { randomUUID } from "node:crypto";
import {
  type ChatMessage,
  type ChatMessageKind,
  type ChatPartner,
  type ChatReaction,
  type ChatRoomDetailResponse,
  type ChatRoomsResponse,
  type ChatRoomSummary,
  type CityId,
  cityIdSchema,
  type CountryCode,
  JLPT_LEVELS,
  type JlptLevel,
  type LeaderboardEntry,
  type LeaderboardResponse,
  type LeaderboardScope,
  type LearnerProfileResponse,
  clearMatchCondition,
  isMatchConditionSet,
  MATCH_CONDITIONS,
  MAX_MATCH_COUNTRIES,
  type MatchFilters,
  type MatchOffer,
  type MatchOfferAnswer,
  type MatchPreviewResponse,
  type MatchRequest,
  type MatchStatusResponse,
  type ProfileLikes,
  type SendChatMessageRequest,
  type SocialWsEvent,
  type StampBookResponse,
  type VoiceClip,
  shownInterestsSchema,
} from "@ie307/contracts";
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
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
  chatPhotos,
  chatRooms,
  chatVoiceAudio,
  examAttempts,
  phraseCards,
  phraseReviews,
  profileLikes,
  users,
} from "../db/schema.js";
import { PushService } from "../notifications/push.service.js";
import { getLatestRun } from "../today/review-schedule.js";
import { toChatPhoto } from "./chat-photo.js";
import { collectStamps, getStampBook, pickShownStamps } from "./city-stamps.js";
import { pickConversationStarter } from "./conversation-starters.js";
import { getFriendIds } from "./friendships.js";
import {
  accepts,
  getCountry,
  getEasierLevel,
  getMissed,
  type MatchLearner,
  type NearMiss,
  pickNearMiss,
} from "./matching.js";
import { toMessageNotification } from "./message-notification.js";
import { toShownPicture } from "./shown-picture.js";
import {
  generateVirtualReply,
  VIRTUAL_PARTNERS,
  type VirtualPartnerSeed,
} from "./virtual-partners.js";
import { detectAudioType } from "./voice-audio.js";
import { type ClientWsMessage, SocialRealtimeHub } from "./ws-hub.js";

type QueueEntry = {
  userId: number;
  filters: MatchFilters;
  learner: MatchLearner;
  joinedAt: number;
  /** Who was offered in this search and turned down, by either side. */
  declined: Set<number>;
  offer: MatchOffer | null;
};

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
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

export type RoomPlayer = { id: number; name: string; level: JlptLevel };

type NewMessage = Pick<
  typeof chatMessages.$inferInsert,
  "content" | "mediaId" | "correction" | "replyToMessageId" | "voice" | "image"
> & { kind: ChatMessageKind };

type RecentMatch = {
  room: ChatRoomSummary;
  matchedAt: number;
};

const MAX_LEADERBOARD_ENTRIES = 20;
const MAX_ROOM_MESSAGES = 100;
const AUTO_MATCH_DELAY_MS = 950;
/** How long someone who fits has to turn up before anyone else is offered. */
const OFFER_DELAY_MS = 2_500;
const NEXT_OFFER_DELAY_MS = 600;
const LOOK_AGAIN_MS = 3_000;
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
    voice: row.voice,
    image: row.image,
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

function hasConfirmed({ offer }: QueueEntry, partnerId: number): boolean {
  return offer?.partner.id === partnerId && offer.confirmed;
}

function getBusiestCountries(learners: MatchLearner[]): CountryCode[] {
  const countries = learners.flatMap(({ city }) => getCountry(city) ?? []);
  return [...groupBy(countries, (country) => country).entries()]
    .sort(([, a], [, b]) => b.length - a.length)
    .slice(0, MAX_MATCH_COUNTRIES)
    .map(([country]) => country);
}

@Injectable()
export class SocialService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SocialService.name);
  private readonly queue = new Map<number, QueueEntry>();
  private readonly virtualPartners = new Map<number, VirtualPartnerSeed>();
  private readonly pendingMatchTimers = new Map<
    number,
    ReturnType<typeof setTimeout>
  >();
  private readonly pendingReplyTimers = new Set<
    ReturnType<typeof setTimeout>
  >();
  private readonly recentMatches = new Map<number, RecentMatch>();
  private readonly roomClosedListeners = new Set<
    (roomId: string, closedById: number) => void
  >();
  private ensureVirtualPromise: Promise<void> | null = null;
  private virtualSeeded = false;

  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly hub: SocialRealtimeHub,
    private readonly pushService: PushService,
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
    this.queue.clear();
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

  async getLeaderboard(
    currentUserId: number,
    scope: LeaderboardScope = "world",
  ): Promise<LeaderboardResponse> {
    await this.ensureVirtualPartners();

    let allowedUserIds: Set<number> | null = null;
    if (scope === "friends") {
      const friendIds = await getFriendIds(this.db, currentUserId);
      allowedUserIds = new Set([currentUserId, ...friendIds]);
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
          : (examStat.lastLevel ?? ("N5" as JlptLevel)));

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
    viewerId: number,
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

    const [board, likes, msgRows] = await Promise.all([
      this.getLeaderboard(targetUserId, "world"),
      this.getProfileLikes(viewerId, targetUserId),
      this.db
        .select({ id: chatMessages.id })
        .from(chatMessages)
        .where(eq(chatMessages.senderId, targetUserId)),
    ]);

    const ranked = board.myRank;
    const virtualSeed = this.virtualPartners.get(target.id);
    const level = virtualSeed?.level ?? toJlptLevel(target.jlptLevel);
    const picture = toShownPicture(
      target.avatarUrl,
      target.look ?? virtualSeed?.look,
    );
    const stamps = virtualSeed
      ? virtualSeed.stamps.map((city) => ({
          city,
          stampedAt: target.createdAt.toISOString(),
        }))
      : viewerId === targetUserId
        ? (await this.getStamps(targetUserId)).stamps
        : await getStampBook(this.db, targetUserId);

    return {
      id: target.id,
      name: target.name,
      ...picture,
      level,
      isOnline: this.isPartnerOnline(target.id),
      city: this.getPartnerCity(target.id, target.city),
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
      ...likes,
      stamps: pickShownStamps(stamps, picture.look?.card?.stamps),
      joinedAt: target.createdAt.toISOString(),
    };
  }

  /** Includes what was earned before there were stamps. */
  async getStamps(userId: number): Promise<StampBookResponse> {
    await this.ensureVirtualPartners();
    await collectStamps(this.db, userId, { getCity: this.getPartnerCity });
    return { stamps: await getStampBook(this.db, userId) };
  }

  /** Stamps both books when this message made the chat a conversation. */
  private async giveStamps(room: RoomRow): Promise<void> {
    for (const userId of [room.userAId, room.userBId]) {
      if (this.virtualPartners.has(userId)) continue;
      const stamps = await collectStamps(this.db, userId, {
        getCity: this.getPartnerCity,
        only: { roomId: room.id, partnerId: getPartnerId(room, userId) },
      });
      for (const stamp of stamps) {
        this.hub.sendToUser(userId, { type: "stamp", stamp });
      }
    }
  }

  private giveStampsLater(room: RoomRow) {
    void this.giveStamps(room).catch((error: unknown) => {
      this.logger.error("Could not give a city stamp", error);
    });
  }

  private readonly getPartnerCity = (
    partnerId: number,
    storedCity: string | null,
  ) => this.virtualPartners.get(partnerId)?.city ?? toCityId(storedCity);

  /** Sets whether the viewer likes a profile, so repeating it is harmless. */
  async likeProfile(
    viewerId: number,
    targetUserId: number,
    liked: boolean,
  ): Promise<ProfileLikes> {
    if (viewerId === targetUserId) {
      throw new BadRequestException("You cannot like your own profile");
    }
    const [target] = await this.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, targetUserId))
      .limit(1);
    if (!target) {
      throw new NotFoundException("Learner profile not found");
    }

    if (liked) {
      await this.db
        .insert(profileLikes)
        .values({ userId: target.id, likedById: viewerId })
        .onConflictDoNothing();
    } else {
      await this.db
        .delete(profileLikes)
        .where(
          and(
            eq(profileLikes.userId, target.id),
            eq(profileLikes.likedById, viewerId),
          ),
        );
    }
    return this.getProfileLikes(viewerId, target.id);
  }

  private async getProfileLikes(
    viewerId: number,
    targetUserId: number,
  ): Promise<ProfileLikes> {
    const isTarget = eq(profileLikes.userId, targetUserId);
    const [likesCount, mine] = await Promise.all([
      this.db.$count(profileLikes, isTarget),
      this.db.$count(
        profileLikes,
        and(isTarget, eq(profileLikes.likedById, viewerId)),
      ),
    ]);
    return { likesCount, likedByMe: mine > 0 };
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

    return this.getWaitingStatus(userId);
  }

  /** Who online would fit, so the filters can show it before searching. */
  async previewMatch(
    userId: number,
    { filters }: MatchRequest,
  ): Promise<MatchPreviewResponse> {
    await this.ensureVirtualPartners();
    const [me, others, friendIds] = await Promise.all([
      this.getMatchLearner(userId),
      this.getOnlineLearners(userId),
      getFriendIds(this.db, userId),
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

    const fitIds = findFits(filters);
    return {
      fitCount: fitIds.length,
      friendIds: fitIds.filter((id) => friendIds.includes(id)),
      countries: getBusiestCountries([...others.values()]),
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
    goal: MatchFilters["goal"] = "any",
  ): Promise<MatchLearner> {
    const [row] = await this.db
      .select({
        jlptLevel: users.jlptLevel,
        city: users.city,
        interests: users.interests,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    return {
      level: toJlptLevel(row?.jlptLevel),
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
    { filters }: MatchRequest,
  ): Promise<MatchStatusResponse> {
    await this.ensureVirtualPartners();
    const learner = await this.getMatchLearner(userId, filters.goal);
    this.recentMatches.delete(userId);
    this.cancelPendingMatch(userId);

    const selfEntry: QueueEntry = {
      userId,
      filters,
      learner,
      joinedAt: Date.now(),
      declined: new Set(),
      offer: null,
    };

    // 1. Randomly pick among already-waiting compatible real learners first
    const compatibleHumans = [...this.queue.values()].filter((candidate) =>
      isCompatible(selfEntry, candidate),
    );
    if (compatibleHumans.length > 0) {
      const partnerEntry =
        compatibleHumans[Math.floor(Math.random() * compatibleHumans.length)];
      return this.startRoom(selfEntry, partnerEntry.userId);
    }

    // 2. Otherwise wait, and keep looking among everyone who is online
    this.queue.set(userId, selfEntry);
    this.scheduleLook(selfEntry, AUTO_MATCH_DELAY_MS);
    return this.getWaitingStatus(userId);
  }

  leaveMatch(userId: number): MatchStatusResponse {
    this.cancelPendingMatch(userId);
    this.recentMatches.delete(userId);
    this.queue.delete(userId);
    return this.getWaitingStatus(userId);
  }

  /** What the learner decided about someone who misses some conditions. */
  async answerOffer(
    userId: number,
    { partnerId, accept }: MatchOfferAnswer,
  ): Promise<MatchStatusResponse> {
    const entry = this.queue.get(userId);
    const offer = entry && this.getLiveOffer(entry);
    // The partner can be gone by the time the learner decides.
    if (!entry || offer?.partner.id !== partnerId) {
      return this.getMatchStatus(userId);
    }
    const partnerEntry = this.queue.get(partnerId);

    if (!accept) {
      this.declineOffer(entry, partnerId);
      if (partnerEntry) this.declineOffer(partnerEntry, userId);
      return this.getWaitingStatus(userId);
    }

    const partnerAgrees =
      !partnerEntry ||
      accepts(partnerEntry.filters, partnerEntry.learner, entry.learner) ||
      hasConfirmed(partnerEntry, userId);
    if (partnerAgrees) return this.startRoom(entry, partnerId);

    offer.confirmed = true;
    if (!this.getLiveOffer(partnerEntry)) this.scheduleLook(partnerEntry, 0);
    return this.getWaitingStatus(userId);
  }

  private declineOffer(entry: QueueEntry, partnerId: number) {
    entry.declined.add(partnerId);
    if (entry.offer?.partner.id !== partnerId) return;
    entry.offer = null;
    this.scheduleLook(entry, NEXT_OFFER_DELAY_MS);
  }

  private isWaiting(entry: QueueEntry): boolean {
    return this.queue.get(entry.userId) === entry;
  }

  /** The offer, unless the partner has found someone else or has left. */
  private getLiveOffer({ offer }: QueueEntry): MatchOffer | undefined {
    if (!offer) return undefined;
    const partnerId = offer.partner.id;
    return this.virtualPartners.has(partnerId) || this.queue.has(partnerId)
      ? offer
      : undefined;
  }

  private getWaitingStatus(userId: number): MatchStatusResponse {
    const entry = this.queue.get(userId);
    return {
      status: entry ? "waiting" : "idle",
      waitingCount: this.queue.size,
      onlineCount: this.getEffectiveOnlineCount(),
      offer: entry && this.getLiveOffer(entry),
    };
  }

  /** Takes both learners out of the queue and into a room of their own. */
  private async startRoom(
    { userId, learner }: QueueEntry,
    partnerId: number,
  ): Promise<MatchStatusResponse> {
    const seed = this.virtualPartners.get(partnerId);
    const partnerLevel = (seed ?? this.queue.get(partnerId)?.learner)?.level;
    for (const id of [userId, partnerId]) {
      this.cancelPendingMatch(id);
      this.queue.delete(id);
    }

    const room = await this.createMatchedRoom(
      partnerId,
      userId,
      getEasierLevel(learner.level, partnerLevel ?? learner.level),
      seed?.greetingJp,
    );
    return {
      status: "matched",
      waitingCount: this.queue.size,
      onlineCount: this.getEffectiveOnlineCount(),
      room: room ?? undefined,
    };
  }

  /** Looks again and again until the learner is matched or stops waiting. */
  private scheduleLook(entry: QueueEntry, delayMs: number) {
    this.cancelPendingMatch(entry.userId);
    const timer = setTimeout(() => {
      this.pendingMatchTimers.delete(entry.userId);
      void this.look(entry)
        .catch((error: unknown) => this.logger.error("Matching failed", error))
        .finally(() => {
          if (
            !this.isWaiting(entry) ||
            this.pendingMatchTimers.has(entry.userId)
          ) {
            return;
          }
          const untilOffer = entry.joinedAt + OFFER_DELAY_MS - Date.now();
          this.scheduleLook(entry, untilOffer > 0 ? untilOffer : LOOK_AGAIN_MS);
        });
    }, delayMs);
    this.pendingMatchTimers.set(entry.userId, timer);
  }

  private async look(entry: QueueEntry) {
    if (!this.isWaiting(entry)) return;
    await this.matchWithVirtualPartner(entry);
    if (Date.now() - entry.joinedAt >= OFFER_DELAY_MS) {
      await this.makeOffer(entry);
    }
  }

  private async matchWithVirtualPartner(entry: QueueEntry) {
    const fitting = [...this.virtualPartners]
      .filter(
        ([id, seed]) =>
          seed.isOnline &&
          id !== entry.userId &&
          accepts(entry.filters, entry.learner, seed),
      )
      .map(([id]) => id);
    if (fitting.length === 0) return;

    // Avoid repeating the exact same partner twice in a row when multiple are online
    let pool = fitting;
    if (fitting.length > 1) {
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
        pool = fitting.filter(
          (id) => id !== latestRoom.userAId && id !== latestRoom.userBId,
        );
      }
    }

    // Someone else can have matched with them during that read.
    if (!this.isWaiting(entry)) return;
    const { room } = await this.startRoom(
      entry,
      pool[Math.floor(Math.random() * pool.length)],
    );
    if (room) {
      this.recentMatches.set(entry.userId, { room, matchedAt: Date.now() });
    }
  }

  /** Nobody meets every condition, so asks about the closest one instead. */
  private async makeOffer(entry: QueueEntry) {
    if (!this.isWaiting(entry) || this.getLiveOffer(entry)) return;
    entry.offer = null;

    const candidates: NearMiss[] = [
      ...[...this.queue.values()].map((other) => ({
        id: other.userId,
        learner: other.learner,
        isSimulated: false,
        hasAgreed: hasConfirmed(other, entry.userId),
      })),
      ...[...this.virtualPartners]
        .filter(([, { isOnline }]) => isOnline)
        .map(([id, seed]) => ({
          id,
          learner: seed,
          isSimulated: true,
          hasAgreed: false,
        })),
    ]
      .filter(({ id }) => id !== entry.userId && !entry.declined.has(id))
      .map((other) => ({
        ...other,
        missed: getMissed(entry.filters, entry.learner, other.learner),
      }))
      // Whoever does fit is being asked about this learner.
      .filter(({ missed }) => missed.length > 0);
    const picked = pickNearMiss(entry.filters, candidates);
    if (!picked) return;

    const [row] = await this.db
      .select(PARTNER_COLUMNS)
      .from(users)
      .where(eq(users.id, picked.id))
      .limit(1);
    if (row && this.isWaiting(entry)) {
      entry.offer = {
        partner: this.toChatPartner(row),
        missed: picked.missed,
        confirmed: false,
      };
    }
  }

  /** The chat that two learners have open, or a new one. */
  async openRoomWith(
    userId: number,
    partnerId: number,
  ): Promise<ChatRoomSummary> {
    const [open] = await this.db
      .select({ id: chatRooms.id })
      .from(chatRooms)
      .where(
        and(
          eq(chatRooms.status, "active"),
          or(
            and(
              eq(chatRooms.userAId, userId),
              eq(chatRooms.userBId, partnerId),
            ),
            and(
              eq(chatRooms.userAId, partnerId),
              eq(chatRooms.userBId, userId),
            ),
          ),
        ),
      )
      .orderBy(desc(chatRooms.updatedAt))
      .limit(1);
    const [me, partner] = await this.getChatPartners([userId, partnerId]);
    if (!me || !partner) throw new NotFoundException("Learner not found");

    const roomId =
      open?.id ??
      (await this.insertRoom(
        partnerId,
        userId,
        getEasierLevel(me.level, partner.level),
      ));
    const summary = await this.buildRoomSummary(roomId, userId);
    if (!summary) throw new NotFoundException("Chat room not found");
    return summary;
  }

  private async insertRoom(
    userAId: number,
    userBId: number,
    level: JlptLevel,
  ): Promise<string> {
    const starter = pickConversationStarter(level);
    const id = randomUUID();
    const now = new Date();
    await this.db.insert(chatRooms).values({
      id,
      userAId,
      userBId,
      level,
      topicPromptJp: starter.jp,
      topicPromptVi: starter.vi,
      topicPromptEn: starter.en,
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
    return id;
  }

  private async createMatchedRoom(
    userAId: number,
    userBId: number,
    roomLevel: JlptLevel,
    initialPartnerGreeting?: string,
  ): Promise<ChatRoomSummary | null> {
    const roomId = await this.insertRoom(userAId, userBId, roomLevel);

    if (initialPartnerGreeting) {
      await this.db.insert(chatMessages).values({
        roomId,
        senderId: userAId,
        content: initialPartnerGreeting,
        correction: null,
        replyToMessageId: null,
        createdAt: new Date(),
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
    const room = await this.assertOpenRoom(userId, roomId);
    return this.postMessage(room, userId, {
      kind: body.kind ?? "text",
      content: body.content,
      mediaId: body.mediaId ?? null,
      correction: body.correction?.trim() || null,
      replyToMessageId: body.replyToMessageId ?? null,
    });
  }

  async sendVoiceMessage(
    userId: number,
    roomId: string,
    audio: Buffer,
    voice: VoiceClip,
    replyToMessageId?: number,
  ): Promise<ChatMessage> {
    const mimeType = detectAudioType(audio);
    if (!mimeType) {
      throw new BadRequestException("This recording format is not supported");
    }
    const room = await this.assertOpenRoom(userId, roomId);
    return this.postMessage(
      room,
      userId,
      { kind: "voice", content: "🎤", voice, replyToMessageId },
      (tx, messageId) =>
        tx.insert(chatVoiceAudio).values({ messageId, mimeType, audio }),
    );
  }

  async getVoiceAudio(userId: number, roomId: string, messageId: number) {
    const room = await this.assertRoomMember(userId, roomId);
    const [found] = await this.db
      .select({
        mimeType: chatVoiceAudio.mimeType,
        audio: chatVoiceAudio.audio,
      })
      .from(chatVoiceAudio)
      .innerJoin(chatMessages, eq(chatMessages.id, chatVoiceAudio.messageId))
      .where(
        and(eq(chatMessages.id, messageId), eq(chatMessages.roomId, room.id)),
      )
      .limit(1);
    if (!found) {
      throw new NotFoundException("Recording not found");
    }
    return found;
  }

  async sendImageMessage(
    userId: number,
    roomId: string,
    upload: Buffer,
    replyToMessageId?: number,
  ): Promise<ChatMessage> {
    // Before the work of drawing the picture again.
    const room = await this.assertOpenRoom(userId, roomId);
    const { picture, image } = await toChatPhoto(upload);
    return this.postMessage(
      room,
      userId,
      { kind: "image", content: "📷", image, replyToMessageId },
      (tx, messageId) => tx.insert(chatPhotos).values({ messageId, picture }),
    );
  }

  async getPhoto(
    userId: number,
    roomId: string,
    messageId: number,
  ): Promise<Buffer> {
    const room = await this.assertRoomMember(userId, roomId);
    const [found] = await this.db
      .select({ picture: chatPhotos.picture })
      .from(chatPhotos)
      .innerJoin(chatMessages, eq(chatMessages.id, chatPhotos.messageId))
      .where(
        and(eq(chatMessages.id, messageId), eq(chatMessages.roomId, room.id)),
      )
      .limit(1);
    if (!found) {
      throw new NotFoundException("Photo not found");
    }
    return found.picture;
  }

  private async postMessage(
    room: RoomRow,
    userId: number,
    values: NewMessage,
    /** Saves the sound or picture that belongs to the message. */
    saveFile?: (tx: Transaction, messageId: number) => Promise<unknown>,
  ): Promise<ChatMessage> {
    const [sender] = await this.db
      .select({ name: users.name })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    const now = new Date();
    const inserted = await this.db.transaction(async (tx) => {
      const [row] = await tx
        .insert(chatMessages)
        .values({
          ...values,
          roomId: room.id,
          senderId: userId,
          createdAt: now,
        })
        .returning();
      await saveFile?.(tx, row.id);
      await tx
        .update(chatRooms)
        .set({ updatedAt: now })
        .where(eq(chatRooms.id, room.id));
      return row;
    });

    const message = toChatMessage(inserted, sender?.name ?? "Learner");
    this.sendToRoom(room, { type: "message", roomId: room.id, message });
    this.giveStampsLater(room);

    await this.markReadUpTo(room, userId, message.id);

    const partnerId = getPartnerId(room, userId);
    if (this.virtualPartners.has(partnerId)) {
      await this.markReadUpTo(room, partnerId, message.id);
      this.scheduleVirtualPartnerReply(
        room.id,
        partnerId,
        userId,
        message.content,
        message.kind,
      );
    } else if (!this.hub.isUserLooking(partnerId)) {
      void this.pushService.send(partnerId, toMessageNotification(message));
    }

    return message;
  }

  async reactToMessage(
    userId: number,
    roomId: string,
    messageId: number,
    emoji: string | null,
  ): Promise<ChatReaction[]> {
    const room = await this.assertOpenRoom(userId, roomId);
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
      this.giveStampsLater(room);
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

    this.sendToRoom(room, { type: "roomClosed", roomId: room.id });
    for (const listener of this.roomClosedListeners) {
      listener(room.id, userId);
    }
    return { ok: true };
  }

  onRoomClosed(listener: (roomId: string, closedById: number) => void) {
    this.roomClosedListeners.add(listener);
  }

  /** The two learners of an open chat, the one who asks first. */
  async getRoomPlayers(
    userId: number,
    roomId: string,
  ): Promise<[RoomPlayer, RoomPlayer]> {
    const room = await this.assertOpenRoom(userId, roomId);
    const partnerId = getPartnerId(room, userId);
    const rows = await this.db
      .select(PARTNER_COLUMNS)
      .from(users)
      .where(inArray(users.id, [userId, partnerId]));
    const [player, partner] = [userId, partnerId].map((id) => {
      const { name, level } = this.toChatPartner(
        rows.find((row) => row.id === id)!,
      );
      return { id, name, level };
    });
    return [player, partner];
  }

  /** In the order of the ids; ids that do not exist are left out. */
  async getChatPartners(userIds: number[]): Promise<ChatPartner[]> {
    await this.ensureVirtualPartners();
    if (userIds.length === 0) return [];
    const rows = await this.db
      .select(PARTNER_COLUMNS)
      .from(users)
      .where(inArray(users.id, userIds));
    return userIds.flatMap((id) => {
      const row = rows.find((candidate) => candidate.id === id);
      return row ? [this.toChatPartner(row)] : [];
    });
  }

  isVirtualPartner(userId: number): boolean {
    return this.virtualPartners.has(userId);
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

  private async assertOpenRoom(userId: number, roomId: string) {
    const room = await this.assertRoomMember(userId, roomId);
    if (room.status === "closed") {
      throw new BadRequestException("This chat room has been closed");
    }
    return room;
  }

  async assertRoomMember(userId: number, roomId: string) {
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

  private toChatPartner(row: PartnerRow): ChatPartner {
    const virtualSeed = this.virtualPartners.get(row.id);
    return {
      id: row.id,
      name: row.name,
      ...toShownPicture(row.avatarUrl, row.look ?? virtualSeed?.look),
      level: virtualSeed?.level ?? toJlptLevel(row.jlptLevel),
      isOnline: this.isPartnerOnline(row.id),
      city: this.getPartnerCity(row.id, row.city),
    };
  }

  private toRoomSummary(
    room: RoomRow,
    partner: PartnerRow,
    lastMessage: MessageRow | undefined,
    unreadCount: number,
  ): ChatRoomSummary {
    return {
      id: room.id,
      level: room.level,
      topicPromptJp: room.topicPromptJp,
      topicPromptVi: room.topicPromptVi,
      topicPromptEn: room.topicPromptEn,
      partner: this.toChatPartner(partner),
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
