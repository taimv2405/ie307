import { randomUUID } from "node:crypto";
import {
  type ChatMessage,
  type ChatMessageKind,
  type ChatPartner,
  type ChatReaction,
  type ChatRoomDetailResponse,
  type ChatRoomsResponse,
  type ChatRoomSummary,
  type CountryCode,
  JLPT_LEVELS,
  type JlptLevel,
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
  STRICT_MATCH_MS,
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
  sql,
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
import { getPointsUpTo } from "../climb/climb-order.js";
import { getStanding } from "../climb/climb-week.js";
import { PushService } from "../notifications/push.service.js";
import { getLatestRun } from "../today/review-schedule.js";
import {
  blockLearner,
  getHiddenIds,
  isBetween,
  isBlockedBetween,
  isVisibleTo,
} from "./blocks.js";
import { AiPartnerService } from "./ai-partner.service.js";
import { recordWriting, toChatStreak } from "./chat-streak.js";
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
import { toMatchNotification } from "./match-notification.js";
import { toMessageNotification } from "./message-notification.js";
import { SHOWN_CITY, toCityId } from "./shown-city.js";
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
  /** Who blocked the learner, or was blocked by them. */
  hidden: Set<number>;
  joinedAt: number;
  /** When their app last asked how the search is going. */
  lastSeenAt: number;
  /** Matched, while the chat is still being opened. */
  isTaken: boolean;
  /** Who was offered in this search and turned down, by either side. */
  declined: Set<number>;
  offer: MatchOffer | null;
};

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
type RoomRow = typeof chatRooms.$inferSelect;
type MessageRow = typeof chatMessages.$inferSelect;
type PartnerRow = Pick<
  typeof users.$inferSelect,
  "id" | "name" | "avatarUrl" | "jlptLevel" | "city" | "hideOnline" | "look"
>;
type OnlineLearner = MatchLearner & { hidesOnline?: boolean };

const PARTNER_COLUMNS = {
  id: users.id,
  name: users.name,
  avatarUrl: users.avatarUrl,
  jlptLevel: users.jlptLevel,
  city: SHOWN_CITY,
  hideOnline: users.hideOnline,
  look: users.look,
};

export type RoomPlayer = { id: number; name: string; level: JlptLevel };

type NewMessage = Pick<
  typeof chatMessages.$inferInsert,
  "content" | "mediaId" | "correction" | "replyToMessageId" | "voice" | "image"
> & { kind: ChatMessageKind };

type RoomMembers = Pick<RoomRow, "id" | "userAId" | "userBId">;

type RecentMatch = {
  room: ChatRoomSummary;
  matchedAt: number;
};

const MAX_ROOM_MESSAGES = 100;
const REPLY_DELAY_MS = 950;
/** What an AI partner reads of a chat before it answers. */
const AI_HISTORY_LENGTH = 16;
const NEXT_OFFER_DELAY_MS = 600;
const LOOK_AGAIN_MS = 3_000;
/** Without a connection, whoever is silent for this long has left. */
const ABSENT_AFTER_MS = 15_000;
const RECENT_MATCH_TTL_MS = 30_000;
const VALID_JLPT_LEVELS = new Set<string>(JLPT_LEVELS);

function toJlptLevel(raw: string | null | undefined): JlptLevel {
  return raw && VALID_JLPT_LEVELS.has(raw) ? (raw as JlptLevel) : "N5";
}

/** Emoji only, so a reaction can't carry text. */
const EMOJI_PATTERN =
  /^(?=.*[\p{Extended_Pictographic}\p{Regional_Indicator}])[\p{Extended_Pictographic}\p{Emoji_Component}]+$/u;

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
    !a.isTaken &&
    !b.isTaken &&
    !a.hidden.has(b.userId) &&
    !b.hidden.has(a.userId) &&
    !a.declined.has(b.userId) &&
    !b.declined.has(a.userId) &&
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
  /** The answers AI partners are about to give, by chat. */
  private readonly pendingReplies = new Map<
    string,
    ReturnType<typeof setTimeout>
  >();
  private readonly recentMatches = new Map<number, RecentMatch>();
  private readonly roomClosedListeners = new Set<
    (roomId: string, closedById: number) => void
  >();
  private readonly messageListeners = new Set<(room: RoomMembers) => void>();
  private ensureVirtualPromise: Promise<void> | null = null;
  private virtualSeeded = false;

  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly hub: SocialRealtimeHub,
    private readonly pushService: PushService,
    private readonly aiPartner: AiPartnerService,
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
    for (const timer of this.pendingReplies.values()) {
      clearTimeout(timer);
    }
    this.pendingReplies.clear();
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

  private isShownOnline({
    id,
    hideOnline,
  }: Pick<PartnerRow, "id" | "hideOnline">): boolean {
    if (hideOnline) return false;
    if (this.hub.isUserOnline(id)) return true;
    return this.virtualPartners.get(id)?.isOnline ?? false;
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
        // Learners still see their own.
        city: viewerId === targetUserId ? users.city : SHOWN_CITY,
        hideOnline: users.hideOnline,
        look: users.look,
        interests: users.interests,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(
        and(
          eq(users.id, targetUserId),
          isVisibleTo(this.db, viewerId, users.id),
        ),
      )
      .limit(1);

    if (!target) {
      throw new NotFoundException("Learner profile not found");
    }

    const virtualSeed = this.virtualPartners.get(target.id);
    const [standing, likes, messagesCount, examsPassed, reviewDays] =
      await Promise.all([
        getStanding(this.db, targetUserId),
        this.getProfileLikes(viewerId, targetUserId),
        this.db.$count(chatMessages, eq(chatMessages.senderId, targetUserId)),
        this.db.$count(
          examAttempts,
          and(
            eq(examAttempts.userId, targetUserId),
            eq(examAttempts.passed, true),
          ),
        ),
        this.db
          .selectDistinct({ day: phraseReviews.reviewedOn })
          .from(phraseReviews)
          .innerJoin(phraseCards, eq(phraseReviews.cardId, phraseCards.id))
          .where(eq(phraseCards.userId, targetUserId))
          .orderBy(desc(phraseReviews.reviewedOn)),
      ]);
    const climb = virtualSeed ? virtualSeed.climb : standing.spot;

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
      isOnline: this.isShownOnline(target),
      city: this.getPartnerCity(target.id, target.city),
      isAi: virtualSeed !== undefined,
      bio:
        target.bio?.trim() ||
        virtualSeed?.bio ||
        `Đang luyện tiếng Nhật mục tiêu JLPT ${level} và kết bạn giao lưu mỗi ngày.`,
      bioEn:
        virtualSeed?.bioEn ??
        (target.bio?.trim()
          ? null
          : `Learning Japanese for JLPT ${level} and making new friends every day.`),
      interests: virtualSeed
        ? [...virtualSeed.interests]
        : shownInterestsSchema.parse(target.interests),
      totalPoints: virtualSeed
        ? getPointsUpTo(virtualSeed.climb)
        : standing.total,
      rank: standing.rank,
      climb,
      streakDays: getLatestRun(reviewDays.map(({ day }) => day)).days,
      examsPassed,
      messagesCount,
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

  /** What a new message can earn the two in the chat. */
  private rewardMessage(room: RoomRow) {
    for (const listener of this.messageListeners) listener(room);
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
      .where(
        and(
          eq(users.id, targetUserId),
          isVisibleTo(this.db, viewerId, users.id),
        ),
      )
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
    const entry = this.queue.get(userId);
    if (entry) entry.lastSeenAt = Date.now();

    const recent = this.recentMatches.get(userId);
    if (recent) {
      this.recentMatches.delete(userId);
      if (Date.now() - recent.matchedAt <= RECENT_MATCH_TTL_MS) {
        return {
          status: "matched",
          waitingCount: this.queue.size,
          onlineCount: this.hub.getOnlineCount(),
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
    this.dropAbsent();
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

    // AI partners are never searching, but can be friends on the map.
    const countPeople = (ids: number[]) =>
      ids.filter((id) => !this.virtualPartners.has(id)).length;

    const fitIds = findFits(filters);
    return {
      fitCount: countPeople(fitIds),
      searchingCount: fitIds.filter((id) => this.queue.has(id)).length,
      friendIds: fitIds.filter(
        (id) => friendIds.includes(id) && !others.get(id)?.hidesOnline,
      ),
      countries: getBusiestCountries([...others.values()]),
      fitCountWithout: Object.fromEntries(
        MATCH_CONDITIONS.filter((condition) =>
          isMatchConditionSet(filters, condition),
        ).map((condition) => [
          condition,
          countPeople(findFits(clearMatchCondition(filters, condition))),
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
        hideCity: users.hideCity,
        interests: users.interests,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    return {
      level: toJlptLevel(row?.jlptLevel),
      city: toCityId(row?.city ?? null),
      hidesCity: row?.hideCity,
      interests: shownInterestsSchema.parse(row?.interests),
      goals: goal === "any" ? null : [goal],
    };
  }

  /** Everyone else online whom the learner may meet. */
  private async getOnlineLearners(
    learnerId: number,
  ): Promise<Map<number, OnlineLearner>> {
    const hidden = await getHiddenIds(this.db, learnerId);
    const online = new Map<number, OnlineLearner>();
    for (const [id, seed] of this.virtualPartners) {
      if (seed.isOnline && !hidden.has(id)) online.set(id, seed);
    }

    const realIds = this.hub
      .getOnlineUserIds()
      .filter(
        (id) =>
          id !== learnerId && !hidden.has(id) && !this.virtualPartners.has(id),
      );
    if (realIds.length > 0) {
      const rows = await this.db
        .select({
          id: users.id,
          jlptLevel: users.jlptLevel,
          city: SHOWN_CITY,
          hideOnline: users.hideOnline,
          interests: users.interests,
        })
        .from(users)
        .where(inArray(users.id, realIds));
      for (const { id, jlptLevel, city, hideOnline, interests } of rows) {
        // Whoever searches can be met, even if they hide that they are here.
        if (hideOnline && !this.queue.has(id)) continue;
        online.set(id, {
          hidesOnline: hideOnline,
          level: toJlptLevel(jlptLevel),
          city: toCityId(city),
          interests: shownInterestsSchema.parse(interests),
          goals: null,
        });
      }
    }
    return online;
  }

  /** Only matches people who are both searching. */
  async joinMatch(
    userId: number,
    { filters }: MatchRequest,
  ): Promise<MatchStatusResponse> {
    const [learner, hidden] = await Promise.all([
      this.getMatchLearner(userId, filters.goal),
      getHiddenIds(this.db, userId),
    ]);
    this.dropAbsent();
    const previous = this.queue.get(userId);
    if (previous?.isTaken) return this.getWaitingStatus(userId);
    this.recentMatches.delete(userId);
    this.cancelPendingMatch(userId);

    const now = Date.now();
    const entry: QueueEntry = {
      userId,
      filters,
      learner,
      hidden,
      // Changing the filters is still the same search.
      joinedAt: previous?.joinedAt ?? now,
      lastSeenAt: now,
      isTaken: false,
      declined: previous?.declined ?? new Set(),
      offer: null,
    };
    this.queue.set(userId, entry);
    const partner = this.findPartner(entry);
    if (partner) return this.startRoom(entry, partner);

    this.scheduleLook(entry);
    return this.getWaitingStatus(userId);
  }

  /** Whoever fits and has been searching the longest. */
  private findPartner(entry: QueueEntry): QueueEntry | undefined {
    return [...this.queue.values()]
      .filter((other) => isCompatible(entry, other))
      .sort((a, b) => a.joinedAt - b.joinedAt)[0];
  }

  /** So that nobody is matched with someone who has closed the app. */
  private dropAbsent() {
    const limit = Date.now() - ABSENT_AFTER_MS;
    for (const { userId, lastSeenAt, isTaken } of this.queue.values()) {
      if (isTaken || lastSeenAt >= limit || this.hub.isUserOnline(userId)) {
        continue;
      }
      this.cancelPendingMatch(userId);
      this.queue.delete(userId);
    }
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
    const partnerEntry = this.queue.get(partnerId);
    const offer = entry && this.getLiveOffer(entry);
    // Either of them can be gone by the time the learner decides.
    if (
      !entry ||
      entry.isTaken ||
      !partnerEntry ||
      offer?.partner.id !== partnerId
    ) {
      return this.getMatchStatus(userId);
    }

    if (!accept) {
      this.declineOffer(entry, partnerId);
      this.declineOffer(partnerEntry, userId);
      return this.getWaitingStatus(userId);
    }

    const partnerAgrees =
      accepts(partnerEntry.filters, partnerEntry.learner, entry.learner) ||
      hasConfirmed(partnerEntry, userId);
    if (partnerAgrees) return this.startRoom(entry, partnerEntry);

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
    return this.queue.get(entry.userId) === entry && !entry.isTaken;
  }

  /** The offer, unless the partner has found someone else or has left. */
  private getLiveOffer({ offer }: QueueEntry): MatchOffer | undefined {
    const partner = offer && this.queue.get(offer.partner.id);
    return partner && !partner.isTaken ? offer : undefined;
  }

  private getWaitingStatus(userId: number): MatchStatusResponse {
    const entry = this.queue.get(userId);
    return {
      status: entry ? "waiting" : "idle",
      waitingCount: this.queue.size,
      waitedMs: entry && Date.now() - entry.joinedAt,
      onlineCount: this.hub.getOnlineCount(),
      offer: entry && this.getLiveOffer(entry),
    };
  }

  /** Takes both learners out of the queue and into their chat. */
  private async startRoom(
    entry: QueueEntry,
    partner: QueueEntry,
  ): Promise<MatchStatusResponse> {
    const pair = [entry, partner];
    // They stay in the queue until then, or their apps would search again.
    for (const one of pair) {
      one.isTaken = true;
      this.cancelPendingMatch(one.userId);
    }

    try {
      const { id } = await this.openRoom(
        partner.userId,
        entry.userId,
        getEasierLevel(entry.learner.level, partner.learner.level),
      );
      const rooms = await Promise.all(
        pair.map(({ userId }) => this.buildRoomSummary(id, userId)),
      );
      pair.forEach(({ userId }, index) => {
        this.queue.delete(userId);
        const room = rooms[index];
        if (room) this.announceMatch(userId, room);
      });
      return {
        status: "matched",
        waitingCount: this.queue.size,
        onlineCount: this.hub.getOnlineCount(),
        room: rooms[0] ?? undefined,
      };
    } catch (error) {
      for (const one of pair) {
        one.isTaken = false;
        if (this.isWaiting(one)) this.scheduleLook(one);
      }
      throw error;
    }
  }

  private announceMatch(userId: number, room: ChatRoomSummary) {
    // For whoever's connection is down right now.
    this.recentMatches.set(userId, { room, matchedAt: Date.now() });
    this.hub.sendToUser(userId, { type: "matched", room });
    if (!this.hub.isUserLooking(userId)) {
      void this.pushService.send(userId, toMatchNotification(room));
    }
  }

  /** Looks again and again until the learner is matched or stops waiting. */
  private scheduleLook(entry: QueueEntry, delayMs = this.getLookDelay(entry)) {
    this.cancelPendingMatch(entry.userId);
    const timer = setTimeout(() => {
      this.pendingMatchTimers.delete(entry.userId);
      void this.look(entry)
        .catch((error: unknown) => this.logger.error("Matching failed", error))
        .finally(() => {
          if (
            this.isWaiting(entry) &&
            !this.pendingMatchTimers.has(entry.userId)
          ) {
            this.scheduleLook(entry);
          }
        });
    }, delayMs);
    this.pendingMatchTimers.set(entry.userId, timer);
  }

  private getLookDelay({ joinedAt }: QueueEntry): number {
    const strictMsLeft = joinedAt + STRICT_MATCH_MS - Date.now();
    return strictMsLeft > 0 ? strictMsLeft : LOOK_AGAIN_MS;
  }

  private async look(entry: QueueEntry) {
    this.dropAbsent();
    if (!this.isWaiting(entry)) return;
    // Whoever joins looks first, but a block can be lifted during a search.
    const partner = this.findPartner(entry);
    if (partner) {
      await this.startRoom(entry, partner);
      return;
    }

    const isAsked = [...this.queue.values()].some((other) =>
      hasConfirmed(other, entry.userId),
    );
    if (isAsked || Date.now() - entry.joinedAt >= STRICT_MATCH_MS) {
      await this.makeOffer(entry);
    }
  }

  /** Nobody meets every condition, so asks about the closest one instead. */
  private async makeOffer(entry: QueueEntry) {
    if (this.getLiveOffer(entry)) return;
    entry.offer = null;

    const candidates: NearMiss[] = [...this.queue.values()]
      .filter(
        ({ userId, isTaken }) =>
          userId !== entry.userId &&
          !isTaken &&
          !entry.hidden.has(userId) &&
          !entry.declined.has(userId),
      )
      .map((other) => ({
        id: other.userId,
        learner: other.learner,
        missed: getMissed(entry.filters, entry.learner, other.learner),
        hasAgreed: hasConfirmed(other, entry.userId),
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

  /** The chat of two learners, opened again if it had ended. */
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
          isBetween(chatRooms.userAId, chatRooms.userBId, userId, partnerId),
        ),
      );
    const [me, partner] = await this.getChatPartners([userId, partnerId]);
    if (!me || !partner) throw new NotFoundException("Learner not found");

    const { id } =
      open ??
      (await this.openRoom(
        partnerId,
        userId,
        getEasierLevel(me.level, partner.level),
      ));
    const summary = await this.buildRoomSummary(id, userId);
    if (!summary) throw new NotFoundException("Chat room not found");
    return summary;
  }

  /** Learners who have met before go on in the chat they already have. */
  private async openRoom(
    userAId: number,
    userBId: number,
    level: JlptLevel,
  ): Promise<{ id: string }> {
    const starter = pickConversationStarter(level);
    const now = new Date();
    const [created] = await this.db
      .insert(chatRooms)
      .values({
        id: randomUUID(),
        userAId,
        userBId,
        level,
        topicPromptJp: starter.jp,
        topicPromptVi: starter.vi,
        topicPromptEn: starter.en,
        status: "active",
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing()
      .returning({ id: chatRooms.id });
    if (created) return created;

    const [known] = await this.db
      .update(chatRooms)
      .set({ status: "active", level, updatedAt: now })
      .where(isBetween(chatRooms.userAId, chatRooms.userBId, userAId, userBId))
      .returning({ id: chatRooms.id });
    if (!known) throw new NotFoundException("Chat room not found");
    return known;
  }

  async getRooms(userId: number): Promise<ChatRoomsResponse> {
    await this.ensureVirtualPartners();

    const roomRows = await this.db
      .select()
      .from(chatRooms)
      .where(or(eq(chatRooms.userAId, userId), eq(chatRooms.userBId, userId)))
      .orderBy(desc(chatRooms.updatedAt));

    if (roomRows.length === 0) {
      return { rooms: [], onlineCount: this.hub.getOnlineCount() };
    }

    const partnerIds = [
      ...new Set(roomRows.map((room) => getPartnerId(room, userId))),
    ];
    const roomIds = roomRows.map((r) => r.id);

    // Per room, so an index finds both without reading whole conversations.
    const newest = this.db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.roomId, chatRooms.id))
      .orderBy(desc(chatMessages.id))
      .limit(1)
      .as("newest");
    const unread = this.db
      .select({ total: count().as("total") })
      .from(chatMessages)
      .where(
        and(
          eq(chatMessages.roomId, chatRooms.id),
          ne(chatMessages.senderId, userId),
          sql`${chatMessages.id} > coalesce(case when ${chatRooms.userAId} = ${userId} then ${chatRooms.userALastReadId} else ${chatRooms.userBLastReadId} end, 0)`,
        ),
      )
      .as("unread");

    const [partnerRows, messageRows] = await Promise.all([
      this.db
        .select(PARTNER_COLUMNS)
        .from(users)
        .where(
          and(
            inArray(users.id, partnerIds),
            isVisibleTo(this.db, userId, users.id),
          ),
        ),
      this.db
        .select({
          roomId: chatRooms.id,
          kind: newest.kind,
          content: newest.content,
          senderId: newest.senderId,
          createdAt: newest.createdAt,
          unreadCount: unread.total,
        })
        .from(chatRooms)
        .innerJoinLateral(newest, sql`true`)
        .innerJoinLateral(unread, sql`true`)
        .where(inArray(chatRooms.id, roomIds)),
    ]);

    const partnerMap = new Map(partnerRows.map((u) => [u.id, u]));
    const messageMap = new Map(messageRows.map((row) => [row.roomId, row]));

    const rooms = roomRows.flatMap((room) => {
      const partner = partnerMap.get(getPartnerId(room, userId));
      if (!partner) return [];
      const newestMessage = messageMap.get(room.id);
      return [
        this.toRoomSummary(
          room,
          partner,
          newestMessage,
          newestMessage?.unreadCount ?? 0,
        ),
      ];
    });

    return {
      rooms,
      onlineCount: this.hub.getOnlineCount(),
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
      await recordWriting(tx, room.id, userId, now);
      return row;
    });

    const message = toChatMessage(inserted, sender?.name ?? "Learner");
    this.sendToRoom(room, { type: "message", roomId: room.id, message });
    this.rewardMessage(room);

    await this.markReadUpTo(room, userId, message.id);

    const partnerId = getPartnerId(room, userId);
    if (this.virtualPartners.has(partnerId)) {
      await this.markReadUpTo(room, partnerId, message.id);
      this.scheduleVirtualPartnerReply(room.id, partnerId, userId);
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

  /** Someone who writes several messages in a row gets one answer to them. */
  private scheduleVirtualPartnerReply(
    roomId: string,
    partnerId: number,
    learnerId: number,
  ) {
    clearTimeout(this.pendingReplies.get(roomId));
    const timer = setTimeout(() => {
      const isLatest = () => this.pendingReplies.get(roomId) === timer;
      void this.replyAsVirtualPartner(roomId, partnerId, learnerId, isLatest)
        .catch((error: unknown) =>
          this.logger.error("An AI partner could not answer", error),
        )
        .finally(() => {
          if (!isLatest()) return;
          this.pendingReplies.delete(roomId);
          this.sendTyping(learnerId, roomId, partnerId, false);
        });
    }, REPLY_DELAY_MS);
    this.pendingReplies.set(roomId, timer);
    this.sendTyping(learnerId, roomId, partnerId, true);
  }

  private sendTyping(
    toId: number,
    roomId: string,
    userId: number,
    isTyping: boolean,
  ) {
    this.hub.sendToUser(toId, { type: "typing", roomId, userId, isTyping });
  }

  private async replyAsVirtualPartner(
    roomId: string,
    partnerId: number,
    learnerId: number,
    isLatest: () => boolean,
  ) {
    const partner = this.virtualPartners.get(partnerId);
    const [[room], rows, [learner]] = await Promise.all([
      this.db.select().from(chatRooms).where(eq(chatRooms.id, roomId)),
      this.db
        .select({
          id: chatMessages.id,
          senderId: chatMessages.senderId,
          kind: chatMessages.kind,
          content: chatMessages.content,
        })
        .from(chatMessages)
        .where(eq(chatMessages.roomId, roomId))
        .orderBy(desc(chatMessages.id))
        .limit(AI_HISTORY_LENGTH),
      this.getChatPartners([learnerId]),
    ]);
    const [newest] = rows;
    if (!partner || !learner || !newest || room?.status !== "active") return;

    const answer =
      newest.kind === "text"
        ? await this.aiPartner.reply({
            partner,
            learnerId,
            learnerLevel: learner.level,
            topic: room.topicPromptJp,
            history: rows.reverse().map(({ senderId, kind, content }) => ({
              isLearner: senderId === learnerId,
              kind,
              content,
            })),
          })
        : null;
    if (!isLatest()) return;

    const { content, correction } =
      answer ??
      generateVirtualReply(
        newest.content,
        newest.id,
        partner.shortJpName,
        newest.kind,
      );
    const now = new Date();
    const inserted = await this.db.transaction(async (tx) => {
      const [row] = await tx
        .insert(chatMessages)
        .values({
          roomId,
          senderId: partnerId,
          content,
          correction,
          createdAt: now,
        })
        .returning();
      await recordWriting(tx, roomId, partnerId, now);
      return row;
    });

    const message = toChatMessage(inserted, partner.name);
    await this.markReadUpTo(room, partnerId, message.id);
    this.hub.sendToUser(learnerId, { type: "message", roomId, message });
    this.rewardMessage(room);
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

    this.announceClosed(room, userId);
    return { ok: true };
  }

  private announceClosed(room: RoomRow, closedById: number) {
    this.sendToRoom(room, { type: "roomClosed", roomId: room.id });
    for (const listener of this.roomClosedListeners) {
      listener(room.id, closedById);
    }
  }

  /** From here on neither of the two sees the other anywhere. */
  async blockLearner(userId: number, otherId: number) {
    const [me, other] = await this.getChatPartners([userId, otherId]);
    if (!me || !other) throw new NotFoundException("Learner not found");

    const { closedRooms, hadFriendship } = await blockLearner(
      this.db,
      userId,
      otherId,
    );
    this.stopMatching(userId, otherId);
    this.stopMatching(otherId, userId);
    for (const room of closedRooms) this.announceClosed(room, userId);
    if (hadFriendship) {
      this.hub.sendToUser(otherId, {
        type: "friend",
        partner: me,
        friendship: "none",
      });
    }
  }

  /** For a search that was already going on. */
  private stopMatching(userId: number, otherId: number) {
    if (this.recentMatches.get(userId)?.room.partner.id === otherId) {
      this.recentMatches.delete(userId);
    }
    const entry = this.queue.get(userId);
    if (!entry) return;
    entry.hidden.add(otherId);
    this.declineOffer(entry, otherId);
  }

  /** Before an account is deleted, while its chats are still known. */
  async leaveEverything(userId: number) {
    this.leaveMatch(userId);
    const rooms = await this.db
      .update(chatRooms)
      .set({ status: "closed" })
      .where(
        and(
          eq(chatRooms.status, "active"),
          or(eq(chatRooms.userAId, userId), eq(chatRooms.userBId, userId)),
        ),
      )
      .returning();
    for (const room of rooms) this.announceClosed(room, userId);
  }

  onRoomClosed(listener: (roomId: string, closedById: number) => void) {
    this.roomClosedListeners.add(listener);
  }

  onMessage(listener: (room: RoomMembers) => void) {
    this.messageListeners.add(listener);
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

  async getVirtualPartners(): Promise<ReadonlyMap<number, VirtualPartnerSeed>> {
    await this.ensureVirtualPartners();
    return this.virtualPartners;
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
    if (await isBlockedBetween(this.db, userId, getPartnerId(room, userId))) {
      throw new NotFoundException("Chat room not found");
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
      isOnline: this.isShownOnline(row),
      city: this.getPartnerCity(row.id, row.city),
      isAi: virtualSeed !== undefined,
    };
  }

  private toRoomSummary(
    room: RoomRow,
    partner: PartnerRow,
    lastMessage:
      | Pick<MessageRow, "kind" | "content" | "senderId" | "createdAt">
      | undefined,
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
      streak: toChatStreak(room, getPartnerId(room, partner.id)),
      status: room.status === "closed" ? "closed" : "active",
      updatedAt: room.updatedAt.toISOString(),
    };
  }
}
