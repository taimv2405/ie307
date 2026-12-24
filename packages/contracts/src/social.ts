import { z } from "zod";
import { shownCitySchema } from "./cities.js";
import { JLPT_LEVELS, jlptLevelSchema } from "./exam.js";

export const MATCH_LEVEL_FILTERS = ["ANY", ...JLPT_LEVELS] as const;
export const matchLevelFilterSchema = z.enum(MATCH_LEVEL_FILTERS);
export type MatchLevelFilter = z.infer<typeof matchLevelFilterSchema>;

export const LEADERBOARD_SCOPES = ["friends", "world"] as const;
export const leaderboardScopeSchema = z.enum(LEADERBOARD_SCOPES);
export type LeaderboardScope = z.infer<typeof leaderboardScopeSchema>;

export const leaderboardEntrySchema = z.object({
  rank: z.number().int().positive(),
  userId: z.number().int().positive(),
  name: z.string().min(1),
  avatarUrl: z.string().nullable(),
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
  level: jlptLevelSchema,
  isOnline: z.boolean(),
  city: shownCitySchema,
});
export type ChatPartner = z.infer<typeof chatPartnerSchema>;

export const learnerProfileResponseSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  avatarUrl: z.string().nullable(),
  level: jlptLevelSchema,
  isOnline: z.boolean(),
  city: shownCitySchema,
  bio: z.string(),
  interests: z.array(z.string()),
  totalPoints: z.number().int().nonnegative(),
  rank: z.number().int().positive().nullable(),
  streakDays: z.number().int().nonnegative(),
  examsPassed: z.number().int().nonnegative(),
  messagesCount: z.number().int().nonnegative(),
  joinedAt: z.string(),
});
export type LearnerProfileResponse = z.infer<
  typeof learnerProfileResponseSchema
>;

export const CHAT_MESSAGE_KINDS = ["text", "sticker", "gif"] as const;
export const chatMessageKindSchema = z.enum(CHAT_MESSAGE_KINDS);
export type ChatMessageKind = z.infer<typeof chatMessageKindSchema>;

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
  /** The text, or a plain stand-in for a sticker or GIF. */
  content: z.string().min(1),
  /** A Noto emoji codepoint for a sticker, a GIPHY id for a GIF. */
  mediaId: z.string().nullable(),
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

export const joinMatchRequestSchema = z.object({
  filterLevel: matchLevelFilterSchema.default("ANY"),
  myLevel: jlptLevelSchema.default("N5"),
});
export type JoinMatchRequest = z.infer<typeof joinMatchRequestSchema>;

export const matchStatusResponseSchema = z.object({
  status: z.enum(["idle", "waiting", "matched"]),
  filterLevel: matchLevelFilterSchema.optional(),
  waitingCount: z.number().int().nonnegative(),
  onlineCount: z.number().int().nonnegative(),
  room: chatRoomSummarySchema.optional(),
});
export type MatchStatusResponse = z.infer<typeof matchStatusResponseSchema>;

const MEDIA_ID_PATTERNS: Record<ChatMessageKind, RegExp | null> = {
  text: null,
  sticker: /^[0-9a-f]{2,6}(_[0-9a-f]{2,6}){0,9}$/,
  gif: /^[A-Za-z0-9]{1,64}$/,
};

export const sendChatMessageRequestSchema = z
  .object({
    kind: chatMessageKindSchema.optional(),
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
]);
export type SocialWsEvent = z.infer<typeof socialWsEventSchema>;
