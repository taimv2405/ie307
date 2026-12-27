import { z } from "zod";

export const KARUTA_CARDS = 16;
export const KARUTA_PAIRS_EACH = 8;
export const KARUTA_GUESS_MS = 100;
export const KARUTA_HOME_MS = 80;
export const MAX_KARUTA_TAKE_MS = 5_000;
export const MAX_KARUTA_TAKE_BYTES = 256 * 1024;

const playerIdSchema = z.number().int().positive();
const cardIdSchema = z
  .number()
  .int()
  .min(0)
  .max(KARUTA_CARDS - 1);
const pairIdSchema = z.string().trim().min(1).max(80);
const turnSchema = z.number().int().positive();

export const karutaPairSchema = z.object({
  id: pairIdSchema,
  noun: z.string().min(1),
  nounReading: z.string().min(1),
  particle: z.string().min(1),
  verb: z.string().min(1),
  verbReading: z.string().min(1),
  vi: z.string().min(1),
  en: z.string().min(1),
});
export type KarutaPair = z.infer<typeof karutaPairSchema>;

export const karutaCardSchema = z.object({
  id: cardIdSchema,
  verb: z.string().min(1),
  verbReading: z.string().min(1),
  ownerId: playerIdSchema,
  slot: z.number().int().nonnegative(),
});
export type KarutaCard = z.infer<typeof karutaCardSchema>;

export const KARUTA_PHASES = [
  "study",
  "memorize",
  "calm",
  "listen",
  "result",
  "send",
  "shuffle",
] as const;
export type KarutaPhase = (typeof KARUTA_PHASES)[number];

export const KARUTA_VOICES = ["clip", "machine", "text"] as const;
export const karutaVoiceSchema = z.enum(KARUTA_VOICES);
export type KarutaVoice = z.infer<typeof karutaVoiceSchema>;

export const karutaCallSchema = z.object({
  lead: z
    .object({ text: z.string().min(1), reading: z.string().min(1) })
    .nullable(),
  text: z.string().min(1),
  reading: z.string().min(1),
  particle: z.string().min(1),
  clipId: z.string().min(1).nullable(),
});
export type KarutaCall = z.infer<typeof karutaCallSchema>;

export const karutaTouchSchema = z.object({
  playerId: playerIdSchema,
  cardId: cardIdSchema.nullable(),
  timeMs: z.number().int().nullable(),
  isRight: z.boolean(),
  isEarly: z.boolean(),
});
export type KarutaTouch = z.infer<typeof karutaTouchSchema>;

export const karutaOutcomeSchema = z.object({
  pair: karutaPairSchema,
  cardId: cardIdSchema.nullable(),
  situation: z
    .object({
      text: z.string().min(1),
      reading: z.string().min(1),
      vi: z.string().min(1),
      en: z.string().min(1),
    })
    .nullable(),
  touches: z.array(karutaTouchSchema).max(2),
  takenById: playerIdSchema.nullable(),
  aheadMs: z.number().int().nonnegative().nullable(),
  wonAtHome: z.boolean(),
  faultIds: z.array(playerIdSchema).max(2),
});
export type KarutaOutcome = z.infer<typeof karutaOutcomeSchema>;

export const karutaReviewSchema = karutaPairSchema.extend({
  takenById: playerIdSchema.nullable(),
  wasOnMat: z.boolean(),
  myMs: z.number().int().positive().nullable(),
  bestMs: z.number().int().positive().nullable(),
  isRecord: z.boolean(),
  isNew: z.boolean(),
});
export type KarutaReview = z.infer<typeof karutaReviewSchema>;

export const karutaStateSchema = z.object({
  phase: z.enum(KARUTA_PHASES),
  half: z.union([z.literal(1), z.literal(2)]),
  turn: z.number().int().nonnegative(),
  turnsLeft: z.number().int().nonnegative(),
  cards: z.array(karutaCardSchema).max(KARUTA_CARDS),
  sides: z
    .array(
      z.object({
        playerId: playerIdSchema,
        start: z.number().int().positive(),
        isReady: z.boolean(),
        clips: z.number().int().nonnegative(),
      }),
    )
    .length(2),
  study: z
    .array(karutaPairSchema.extend({ isRecorded: z.boolean() }))
    .nullable(),
  open: z.array(karutaPairSchema.extend({ cardId: cardIdSchema })).nullable(),
  clipIds: z.array(z.string().min(1)),
  call: karutaCallSchema.nullable(),
  myTouch: z.object({ cardId: cardIdSchema.nullable() }).nullable(),
  nearIds: z.array(cardIdSchema),
  outcome: karutaOutcomeSchema.nullable(),
  sending: z
    .object({ playerId: playerIdSchema, count: z.number().int().positive() })
    .nullable(),
  arrivedIds: z.array(cardIdSchema),
  review: z.array(karutaReviewSchema).nullable(),
});
export type KarutaState = z.infer<typeof karutaStateSchema>;

export const karutaReadyRequestSchema = z.object({
  phase: z.enum(["study", "memorize", "shuffle"]),
});
export type KarutaReadyRequest = z.infer<typeof karutaReadyRequestSchema>;

const heardSchema = z.array(z.string().trim().min(1).max(60)).min(1).max(8);

export const karutaCheckRequestSchema = z.object({
  pairId: pairIdSchema,
  heard: heardSchema,
});
export type KarutaCheckRequest = z.infer<typeof karutaCheckRequestSchema>;

export const KARUTA_VERDICTS = [
  "fits",
  "wrongWord",
  "wrongParticle",
  "tooSlow",
  "tooQuiet",
] as const;
export const karutaVerdictSchema = z.enum(KARUTA_VERDICTS);
export type KarutaVerdict = z.infer<typeof karutaVerdictSchema>;

export const karutaCheckResponseSchema = z.object({
  verdict: karutaVerdictSchema,
});
export type KarutaCheckResponse = z.infer<typeof karutaCheckResponseSchema>;

export const karutaTakeFieldsSchema = z.object({
  pairId: pairIdSchema,
  heard: z
    .string()
    .max(1_000)
    .transform((text, context) => {
      try {
        return JSON.parse(text) as unknown;
      } catch {
        context.addIssue({ code: "custom", message: "Not JSON" });
        return z.NEVER;
      }
    })
    .pipe(heardSchema),
});
export type KarutaTakeFields = z.infer<typeof karutaTakeFieldsSchema>;

export const karutaTouchRequestSchema = z.object({
  turn: turnSchema,
  cardId: cardIdSchema.nullable(),
  reactionMs: z.number().int().min(-60_000).max(60_000),
  voice: karutaVoiceSchema,
});
export type KarutaTouchRequest = z.infer<typeof karutaTouchRequestSchema>;

export const karutaSendRequestSchema = z.object({
  turn: turnSchema,
  cardId: cardIdSchema,
});
export type KarutaSendRequest = z.infer<typeof karutaSendRequestSchema>;

export const karutaKeepRequestSchema = z.object({
  pairId: pairIdSchema,
  meaningIn: z.enum(["vi", "en"]),
});
export type KarutaKeepRequest = z.infer<typeof karutaKeepRequestSchema>;

const MORA = /[^ゃゅょぁぃぅぇぉャュョァィゥェォ\s、。？！?!]/g;
const PAUSE = /[、。？！?!]/g;
const VOICE_START_MS = 170;
const MORA_MS = 120;
const PAUSE_MS = 220;
const LEAD_END_MS = 700;

export function getSpeechMs(reading: string): number {
  const moras = reading.match(MORA)?.length ?? 0;
  const pauses = reading.match(PAUSE)?.length ?? 0;
  return VOICE_START_MS + moras * MORA_MS + pauses * PAUSE_MS;
}

export function getLeadMs({ lead }: Pick<KarutaCall, "lead">): number {
  return lead ? getSpeechMs(lead.reading) + LEAD_END_MS : 0;
}
