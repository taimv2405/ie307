import { z } from "zod";
import { COUNTRY_CODES, shownCitySchema } from "./cities.js";
import { JLPT_LEVELS, jlptLevelSchema } from "./exam.js";
import { gameStateSchema } from "./games.js";
import {
  INTERESTS,
  interestIdSchema,
  shownInterestsSchema,
} from "./interests.js";
import { shownLookSchema } from "./look.js";
import { cityStampSchema, shownStampsSchema } from "./stamps.js";

export const LEADERBOARD_SCOPES = ["friends", "world"] as const;
export const leaderboardScopeSchema = z.enum(LEADERBOARD_SCOPES);
export type LeaderboardScope = z.infer<typeof leaderboardScopeSchema>;

export const leaderboardEntrySchema = z.object({
  rank: z.number().int().positive(),
  userId: z.number().int().positive(),
  name: z.string().min(1),
  avatarUrl: z.string().nullable(),
  look: shownLookSchema,
  level: jlptLevelSchema,
  streakDays: z.number().int().nonnegative(),
  examsPassed: z.number().int().nonnegative(),
  totalPoints: z.number().int().nonnegative(),
  isOnline: z.boolean(),
  isMe: z.boolean(),
});
export type LeaderboardEntry = z.infer<typeof leaderboardEntrySchema>;

export const leaderboardResponseSchema = z.object({
  scope: leaderboardScopeSchema.default("world"),
  entries: z.array(leaderboardEntrySchema),
  myRank: leaderboardEntrySchema.nullable(),
  onlineCount: z.number().int().nonnegative(),
});
export type LeaderboardResponse = z.infer<typeof leaderboardResponseSchema>;

export const chatPartnerSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  avatarUrl: z.string().nullable(),
  look: shownLookSchema,
  level: jlptLevelSchema,
  isOnline: z.boolean(),
  city: shownCitySchema,
});
export type ChatPartner = z.infer<typeof chatPartnerSchema>;

/** How the learner who asks stands with someone else. */
export const FRIENDSHIPS = ["none", "sent", "received", "friends"] as const;
export const friendshipSchema = z.enum(FRIENDSHIPS);
export type Friendship = z.infer<typeof friendshipSchema>;

export const friendsResponseSchema = z.object({
  /** Whoever is online comes first. */
  friends: z.array(chatPartnerSchema),
  /** Learners who wait for an answer, the newest request first. */
  requests: z.array(chatPartnerSchema),
  /** Learners who have not answered yet. */
  sentIds: z.array(z.number().int().positive()),
});
export type FriendsResponse = z.infer<typeof friendsResponseSchema>;

export const friendshipResponseSchema = z.object({
  friendship: friendshipSchema,
});
export type FriendshipResponse = z.infer<typeof friendshipResponseSchema>;

export const learnerProfileResponseSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  avatarUrl: z.string().nullable(),
  look: shownLookSchema,
  level: jlptLevelSchema,
  isOnline: z.boolean(),
  city: shownCitySchema,
  bio: z.string(),
  interests: shownInterestsSchema,
  totalPoints: z.number().int().nonnegative(),
  rank: z.number().int().positive().nullable(),
  streakDays: z.number().int().nonnegative(),
  examsPassed: z.number().int().nonnegative(),
  messagesCount: z.number().int().nonnegative(),
  likesCount: z.number().int().nonnegative(),
  /** Whether the learner who asked likes this profile. */
  likedByMe: z.boolean(),
  stamps: shownStampsSchema,
  joinedAt: z.string(),
});
export type LearnerProfileResponse = z.infer<
  typeof learnerProfileResponseSchema
>;

export const likeProfileRequestSchema = z.object({ liked: z.boolean() });
export type LikeProfileRequest = z.infer<typeof likeProfileRequestSchema>;

export const profileLikesSchema = learnerProfileResponseSchema.pick({
  likesCount: true,
  likedByMe: true,
});
export type ProfileLikes = z.infer<typeof profileLikesSchema>;

export const CHAT_MESSAGE_KINDS = [
  "text",
  "sticker",
  "gif",
  "voice",
  "image",
] as const;
export const chatMessageKindSchema = z.enum(CHAT_MESSAGE_KINDS);
export type ChatMessageKind = z.infer<typeof chatMessageKindSchema>;

export const MAX_VOICE_MS = 60_000;
export const MAX_VOICE_BYTES = 2 * 1024 * 1024;
/** How many bars draw the sound of a voice message. */
export const VOICE_LEVELS = 32;

export const voiceClipSchema = z.object({
  durationMs: z
    .number()
    .int()
    .positive()
    .max(MAX_VOICE_MS + 2_000),
  /** Loudness over time, from 0 to 100. */
  levels: z.array(z.number().int().min(0).max(100)).max(VOICE_LEVELS),
});
export type VoiceClip = z.infer<typeof voiceClipSchema>;

export const MAX_CHAT_IMAGE_BYTES = 8 * 1024 * 1024;
/** Longer sides are scaled down to this many pixels. */
export const MAX_CHAT_IMAGE_SIDE = 1280;

export const chatImageSchema = z.object({
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});
export type ChatImage = z.infer<typeof chatImageSchema>;

/** Each learner has at most one reaction on a message. */
export const chatReactionSchema = z.object({
  userId: z.number().int().positive(),
  emoji: z.string().min(1),
});
export type ChatReaction = z.infer<typeof chatReactionSchema>;

export const chatMessageSchema = z.object({
  id: z.number().int().positive(),
  roomId: z.string().min(1),
  senderId: z.number().int().positive(),
  senderName: z.string().min(1),
  kind: chatMessageKindSchema,
  /** The text, or a plain stand-in for a sticker, GIF, recording or photo. */
  content: z.string().min(1),
  /** A Noto emoji codepoint for a sticker, a GIPHY or OtakuGIFs id for a GIF. */
  mediaId: z.string().nullable(),
  /** The sound itself is loaded separately. */
  voice: voiceClipSchema.nullable(),
  /** The size of a photo, which is loaded separately too. */
  image: chatImageSchema.nullable(),
  correction: z.string().nullable(),
  replyToMessageId: z.number().int().positive().nullable(),
  reactions: z.array(chatReactionSchema),
  createdAt: z.string(),
});
export type ChatMessage = z.infer<typeof chatMessageSchema>;

export const chatRoomSummarySchema = z.object({
  id: z.string().min(1),
  level: jlptLevelSchema,
  topicPromptJp: z.string().min(1),
  topicPromptVi: z.string().min(1),
  topicPromptEn: z.string().min(1),
  partner: chatPartnerSchema,
  lastMessage: z
    .object({
      kind: chatMessageKindSchema,
      content: z.string(),
      senderId: z.number().int().positive(),
      createdAt: z.string(),
    })
    .nullable(),
  unreadCount: z.number().int().nonnegative(),
  /** The newest message the partner has seen. */
  partnerReadMessageId: z.number().int().positive().nullable(),
  status: z.enum(["active", "closed"]),
  updatedAt: z.string(),
});
export type ChatRoomSummary = z.infer<typeof chatRoomSummarySchema>;

export const chatRoomsResponseSchema = z.object({
  rooms: z.array(chatRoomSummarySchema),
  onlineCount: z.number().int().nonnegative(),
});
export type ChatRoomsResponse = z.infer<typeof chatRoomsResponseSchema>;

export const chatRoomDetailResponseSchema = z.object({
  room: chatRoomSummarySchema,
  messages: z.array(chatMessageSchema),
});
export type ChatRoomDetailResponse = z.infer<
  typeof chatRoomDetailResponseSchema
>;

/** "country" and "city" mean the learner's own. */
export const MATCH_PLACES = ["anywhere", "country", "city", "japan"] as const;
/** One of the above, or a country picked on the map. */
export const matchPlaceSchema = z.enum([...MATCH_PLACES, ...COUNTRY_CODES]);
export type MatchPlace = z.infer<typeof matchPlaceSchema>;

/** What the learner wants to do in the chat. */
export const MATCH_GOALS = ["any", "chat", "exam", "correction"] as const;
export type MatchGoal = (typeof MATCH_GOALS)[number];

/** Who the learner wants to meet. An empty list accepts everyone. */
export const matchFiltersSchema = z.object({
  levels: z.array(jlptLevelSchema).max(JLPT_LEVELS.length),
  place: matchPlaceSchema,
  goal: z.enum(MATCH_GOALS),
  /** Sharing one of these is enough. */
  interests: z.array(interestIdSchema).max(INTERESTS.length),
});
export type MatchFilters = z.infer<typeof matchFiltersSchema>;

export const MATCH_CONDITIONS = [
  "levels",
  "place",
  "goal",
  "interests",
] as const satisfies readonly (keyof MatchFilters)[];
export type MatchCondition = (typeof MATCH_CONDITIONS)[number];

export const NO_MATCH_FILTERS: MatchFilters = {
  levels: [],
  place: "anywhere",
  goal: "any",
  interests: [],
};

export function isMatchConditionSet(
  filters: MatchFilters,
  condition: MatchCondition,
): boolean {
  const value = filters[condition];
  return typeof value === "string"
    ? value !== NO_MATCH_FILTERS[condition]
    : value.length > 0;
}

export function clearMatchCondition(
  filters: MatchFilters,
  condition: MatchCondition,
): MatchFilters {
  return { ...filters, [condition]: NO_MATCH_FILTERS[condition] };
}

export const matchRequestSchema = z.object({
  filters: matchFiltersSchema,
});
export type MatchRequest = z.infer<typeof matchRequestSchema>;

/** Someone who does not meet every condition, for the learner to decide on. */
export const matchOfferSchema = z.object({
  partner: chatPartnerSchema,
  /** The conditions this partner does not meet. */
  missed: z.array(z.enum(MATCH_CONDITIONS)).min(1),
  /** The learner said yes, and the partner still has to. */
  confirmed: z.boolean(),
});
export type MatchOffer = z.infer<typeof matchOfferSchema>;

export const matchOfferAnswerSchema = z.object({
  partnerId: z.number().int().positive(),
  accept: z.boolean(),
});
export type MatchOfferAnswer = z.infer<typeof matchOfferAnswerSchema>;

/** The countries that the filters offer, so the list stays short. */
export const MAX_MATCH_COUNTRIES = 6;

export const matchPreviewResponseSchema = z.object({
  /** Everyone online who fits. */
  fitCount: z.number().int().nonnegative(),
  /** The friends among them, as only friends are on the map. */
  friendIds: z.array(z.number().int().positive()),
  /** Where learners are online, the busiest country first. */
  countries: z.array(z.enum(COUNTRY_CODES)).max(MAX_MATCH_COUNTRIES),
  /** How many would fit without each of the conditions that are set. */
  fitCountWithout: z.partialRecord(
    z.enum(MATCH_CONDITIONS),
    z.number().int().nonnegative(),
  ),
});
export type MatchPreviewResponse = z.infer<typeof matchPreviewResponseSchema>;

export const matchStatusResponseSchema = z.object({
  status: z.enum(["idle", "waiting", "matched"]),
  waitingCount: z.number().int().nonnegative(),
  onlineCount: z.number().int().nonnegative(),
  room: chatRoomSummarySchema.optional(),
  /** Only while waiting, when nobody meets every condition. */
  offer: matchOfferSchema.optional(),
});
export type MatchStatusResponse = z.infer<typeof matchStatusResponseSchema>;

/** Voice messages and photos are uploaded instead. */
const SENDABLE_KINDS = ["text", "sticker", "gif"] as const;

const MEDIA_ID_PATTERNS: Record<
  (typeof SENDABLE_KINDS)[number],
  RegExp | null
> = {
  text: null,
  sticker: /^[0-9a-f]{2,6}(_[0-9a-f]{2,6}){0,9}$/,
  // From GIPHY, or from OtakuGIFs as "otaku:<reaction>:<file>".
  gif: /^([A-Za-z0-9]{1,64}|otaku:[a-z]{2,20}:[A-Za-z0-9_-]{4,40})$/,
};

export const sendChatMessageRequestSchema = z
  .object({
    kind: z.enum(SENDABLE_KINDS).optional(),
    content: z.string().trim().min(1).max(1000),
    mediaId: z.string().nullable().optional(),
    correction: z.string().trim().max(500).nullable().optional(),
    replyToMessageId: z.number().int().positive().nullable().optional(),
  })
  .refine(
    ({ kind = "text", mediaId }) => {
      const pattern = MEDIA_ID_PATTERNS[kind];
      return pattern ? pattern.test(mediaId ?? "") : mediaId == null;
    },
    { path: ["mediaId"], message: "mediaId does not fit the message kind" },
  );
export type SendChatMessageRequest = z.infer<
  typeof sendChatMessageRequestSchema
>;

/** The text fields that come along with an uploaded recording. */
export const sendVoiceMessageFieldsSchema = z.object({
  durationMs: z.coerce.number().pipe(voiceClipSchema.shape.durationMs),
  /** Separated by commas. */
  levels: z
    .string()
    .transform((text) => (text === "" ? [] : text.split(",").map(Number)))
    .pipe(voiceClipSchema.shape.levels),
  replyToMessageId: z.coerce.number().int().positive().optional(),
});

/** The text fields that come along with an uploaded photo. */
export const sendImageMessageFieldsSchema = sendVoiceMessageFieldsSchema.pick({
  replyToMessageId: true,
});

export const pushTokenRequestSchema = z.object({
  token: z.string().regex(/^Expo(nent)?PushToken\[[^\]]+\]$/),
  /** Notifications are written on the server. */
  language: z.enum(["en", "vi"]),
});
export type PushTokenRequest = z.infer<typeof pushTokenRequestSchema>;

export const reactToMessageRequestSchema = z.object({
  /** Null takes the learner's reaction back. */
  emoji: z.string().trim().min(1).max(32).nullable(),
});
export type ReactToMessageRequest = z.infer<typeof reactToMessageRequestSchema>;

export const socialWsEventSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("connected"),
    userId: z.number().int().positive(),
    onlineCount: z.number().int().nonnegative(),
  }),
  z.object({
    type: z.literal("presence"),
    onlineCount: z.number().int().nonnegative(),
  }),
  z.object({
    type: z.literal("matched"),
    room: chatRoomSummarySchema,
  }),
  z.object({
    type: z.literal("message"),
    roomId: z.string().min(1),
    message: chatMessageSchema,
  }),
  z.object({
    type: z.literal("reaction"),
    roomId: z.string().min(1),
    messageId: z.number().int().positive(),
    reactions: z.array(chatReactionSchema),
  }),
  z.object({
    type: z.literal("read"),
    roomId: z.string().min(1),
    userId: z.number().int().positive(),
    messageId: z.number().int().positive(),
  }),
  z.object({
    type: z.literal("typing"),
    roomId: z.string().min(1),
    userId: z.number().int().positive(),
    isTyping: z.boolean(),
  }),
  z.object({
    type: z.literal("topicUpdated"),
    roomId: z.string().min(1),
    topicPromptJp: z.string().min(1),
    topicPromptVi: z.string().min(1),
    topicPromptEn: z.string().min(1),
  }),
  z.object({
    type: z.literal("roomClosed"),
    roomId: z.string().min(1),
  }),
  z.object({
    type: z.literal("game"),
    roomId: z.string().min(1),
    game: gameStateSchema,
  }),
  z.object({
    /** Someone else asked, accepted, or is no longer a friend. */
    type: z.literal("friend"),
    partner: chatPartnerSchema,
    friendship: friendshipSchema,
  }),
  z.object({
    type: z.literal("stamp"),
    stamp: cityStampSchema,
  }),
]);
export type SocialWsEvent = z.infer<typeof socialWsEventSchema>;
