import { z } from "zod";
import { jlptLevelSchema } from "./exam.js";
import { maryPlaceIdSchema } from "./mary-places.js";
import { MARY_HAUNTINGS } from "./mary-whisper.js";

export const MARY_ROUNDS = 8;
export const MARY_EXTRA_ROUNDS = 2;
export const MARY_LISTENS = 3;
export const MARY_LOOK_MS = 8_000;
export const MARY_LOOK_TOLERANCE = 40;
export const MAX_WHISPER_MS = 12_000;
export const MAX_WHISPER_BYTES = 600 * 1024;

export const MARY_PACES = ["live", "slow"] as const;
export const maryPaceSchema = z.enum(MARY_PACES);
export type MaryPace = z.infer<typeof maryPaceSchema>;

export const maryHauntingSchema = z.enum(MARY_HAUNTINGS);

export const MARY_PHASES = [
  "placing",
  "answering",
  "looking",
  "result",
] as const;
export type MaryPhase = (typeof MARY_PHASES)[number];

export const MARY_END_REASONS = ["caught", "farther", "draw", "left"] as const;
export type MaryEndReason = (typeof MARY_END_REASONS)[number];

const playerIdSchema = z.number().int().positive();
const countSchema = z.number().int().nonnegative();

export const MARY_LOOK_STATUSES = [
  "called",
  "searching",
  "saved",
  "failed",
] as const;
export const maryLookStatusSchema = z.enum(MARY_LOOK_STATUSES);

export const maryCallRecordSchema = z.object({
  round: z.number().int().positive(),
  placeId: maryPlaceIdSchema,
  answerId: maryPlaceIdSchema.nullable(),
  isRight: z.boolean(),
  isRecording: z.boolean(),
  look: maryLookStatusSchema.nullable(),
});
export type MaryCallRecord = z.infer<typeof maryCallRecordSchema>;

export const maryMapSchema = z.array(
  z.object({
    ring: z.number().int().positive(),
    places: z.array(z.object({ id: maryPlaceIdSchema, isKnown: z.boolean() })),
  }),
);
export type MaryMap = z.infer<typeof maryMapSchema>;

const sideShape = {
  id: playerIdSchema,
  level: jlptLevelSchema,
  haunting: maryHauntingSchema,
  distance: countSchema,
  score: countSchema,
  hasRescue: z.boolean(),
  isCaught: z.boolean(),
  map: maryMapSchema,
  calls: z.array(maryCallRecordSchema),
};

export const maryMeSchema = z.object({
  ...sideShape,
  hand: z.array(maryPlaceIdSchema).nullable(),
  placed: z
    .object({ placeId: maryPlaceIdSchema, isRecording: z.boolean() })
    .nullable(),
  call: z
    .object({
      candidateIds: z.array(maryPlaceIdSchema),
      isRecording: z.boolean(),
      listensLeft: countSchema,
    })
    .nullable(),
  look: z
    .object({
      status: maryLookStatusSchema,
      angle: z.number().nullable(),
      endsInMs: countSchema.nullable(),
    })
    .nullable(),
  seenRound: countSchema,
  hasSeenEnd: z.boolean(),
});
export type MaryMe = z.infer<typeof maryMeSchema>;

export const maryPartnerSchema = z.object({
  ...sideShape,
  isReady: z.boolean(),
  look: maryLookStatusSchema.nullable(),
});
export type MaryPartner = z.infer<typeof maryPartnerSchema>;

export const maryStateSchema = z.object({
  id: z.string().min(1),
  roomId: z.string().min(1),
  pace: maryPaceSchema,
  revision: countSchema,
  status: z.enum(["invited", "playing", "finished", "cancelled"]),
  invitedById: playerIdSchema,
  round: countSchema,
  phase: z.enum(MARY_PHASES).nullable(),
  endsInMs: countSchema.nullable(),
  phaseMs: z.number().int().positive().nullable(),
  me: maryMeSchema,
  partner: maryPartnerSchema,
  winnerId: playerIdSchema.nullable(),
  endReason: z.enum(MARY_END_REASONS).nullable(),
});
export type MaryState = z.infer<typeof maryStateSchema>;

export const roomMaryResponseSchema = z.object({
  game: maryStateSchema.nullable(),
});
export type RoomMaryResponse = z.infer<typeof roomMaryResponseSchema>;

export const maryGamesResponseSchema = z.object({
  games: z.array(maryStateSchema),
});
export type MaryGamesResponse = z.infer<typeof maryGamesResponseSchema>;

export const inviteToMaryRequestSchema = z.object({
  pace: maryPaceSchema,
  haunting: maryHauntingSchema,
});
export type InviteToMaryRequest = z.infer<typeof inviteToMaryRequestSchema>;

export const answerMaryInviteRequestSchema = z.discriminatedUnion("accept", [
  z.object({ accept: z.literal(true), haunting: maryHauntingSchema }),
  z.object({ accept: z.literal(false) }),
]);
export type AnswerMaryInviteRequest = z.infer<
  typeof answerMaryInviteRequestSchema
>;

export const maryHauntingRequestSchema = z.object({
  haunting: maryHauntingSchema,
});
export type MaryHauntingRequest = z.infer<typeof maryHauntingRequestSchema>;

export const maryRoundRequestSchema = z.object({
  gameId: z.uuid(),
  round: z.coerce.number().int().min(0),
});
export type MaryRoundRequest = z.infer<typeof maryRoundRequestSchema>;

export const maryPlaceRequestSchema = maryRoundRequestSchema.extend({
  placeId: maryPlaceIdSchema,
});
export type MaryPlaceRequest = z.infer<typeof maryPlaceRequestSchema>;

export const marySeenRequestSchema = maryRoundRequestSchema.extend({
  isEnd: z.boolean(),
});
export type MarySeenRequest = z.infer<typeof marySeenRequestSchema>;

const MAX_HEARD = 8;

export const maryWhisperFieldsSchema = maryPlaceRequestSchema.extend({
  durationMs: z.coerce
    .number()
    .int()
    .positive()
    .max(MAX_WHISPER_MS + 500),
  heard: z
    .string()
    .max(1_500)
    .transform((text) => text.split("\n").filter(Boolean))
    .pipe(z.array(z.string().max(200)).min(1).max(MAX_HEARD)),
});
export type MaryWhisperFields = z.infer<typeof maryWhisperFieldsSchema>;

export const maryLookRequestSchema = maryRoundRequestSchema.extend({
  heading: z.number().min(0).max(360).nullable(),
});
export type MaryLookRequest = z.infer<typeof maryLookRequestSchema>;

export const maryLineResponseSchema = z.object({
  text: z.string().min(1),
  reading: z.string().min(1),
});
export type MaryLineResponse = z.infer<typeof maryLineResponseSchema>;
