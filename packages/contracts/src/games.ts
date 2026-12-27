import { z } from "zod";
import { jlptLevelSchema } from "./exam.js";
import { huntObjectIdSchema } from "./hunt-objects.js";
import { karutaStateSchema } from "./karuta.js";
import { rallyStateSchema } from "./rally.js";
import { stonesStateSchema } from "./stones.js";

export const GAME_KINDS = [
  "shiritori",
  "hunt",
  "karuta",
  "rally",
  "stones",
] as const;
export const gameKindSchema = z.enum(GAME_KINDS);
export type GameKind = z.infer<typeof gameKindSchema>;

export const GAME_END_REASONS = [
  /** Someone ran out of lives, or lost too many rounds to catch up. */
  "won",
  "draw",
  "left",
] as const;

const playerIdSchema = z.number().int().positive();

export const SHIRITORI_LIVES = 3;
export const SHIRITORI_HINTS = 3;

export const shiritoriWordSchema = z.object({
  playerId: playerIdSchema,
  word: z.string().min(1),
  reading: z.string().min(1),
  /** In English, the only language the dictionary has. */
  meaning: z.string(),
});
export type ShiritoriWord = z.infer<typeof shiritoriWordSchema>;

/** Why the player whose turn it was lost a life. */
export const SHIRITORI_MISSES = ["timeout", "endsWithN", "passed"] as const;
export type ShiritoriMiss = (typeof SHIRITORI_MISSES)[number];

export const shiritoriStateSchema = z.object({
  turnId: playerIdSchema,
  /** The hiragana the next word has to start with. */
  nextKana: z.string().length(1),
  words: z.array(shiritoriWordSchema),
  lastMiss: z
    .object({
      playerId: playerIdSchema,
      reason: z.enum(SHIRITORI_MISSES),
      word: z.string().nullable(),
    })
    .nullable(),
});
export type ShiritoriState = z.infer<typeof shiritoriStateSchema>;

export const HUNT_ROUNDS = 5;

export const huntStateSchema = z.object({
  round: z.number().int().positive(),
  phase: z.enum(["searching", "reveal"]),
  targetId: huntObjectIdSchema,
  foundById: playerIdSchema.nullable(),
  /** The round ends without a point once both want another object. */
  skippedByIds: z.array(playerIdSchema),
  /** The rounds so far, to look at again after the game. */
  past: z.array(
    z.object({
      targetId: huntObjectIdSchema,
      foundById: playerIdSchema.nullable(),
    }),
  ),
});
export type HuntState = z.infer<typeof huntStateSchema>;

export const gamePlayerSchema = z.object({
  id: playerIdSchema,
  level: jlptLevelSchema,
  /** Words said, or objects found. */
  score: z.number().int().nonnegative(),
  /** Only in shiritori. */
  lives: z.number().int().nonnegative(),
  hints: z.number().int().nonnegative(),
});
export type GamePlayer = z.infer<typeof gamePlayerSchema>;

export const gameStateSchema = z.object({
  id: z.string().min(1),
  roomId: z.string().min(1),
  kind: gameKindSchema,
  /** Goes up with every change, as answers and events can overtake each other. */
  revision: z.number().int().nonnegative(),
  status: z.enum(["invited", "playing", "finished", "cancelled"]),
  invitedById: playerIdSchema,
  players: z.array(gamePlayerSchema).length(2),
  /** What is left of the current turn or round. Clocks can differ, so no date. */
  endsInMs: z.number().int().nonnegative().nullable(),
  turnMs: z.number().int().positive().nullable(),
  winnerId: playerIdSchema.nullable(),
  endReason: z.enum(GAME_END_REASONS).nullable(),
  shiritori: shiritoriStateSchema.nullable(),
  hunt: huntStateSchema.nullable(),
  karuta: karutaStateSchema.nullable(),
  stones: stonesStateSchema.nullable(),
  rally: rallyStateSchema.nullable(),
});
export type GameState = z.infer<typeof gameStateSchema>;

export const roomGamesResponseSchema = z.object({
  game: gameStateSchema.nullable(),
  /** Finished games against this partner, from the learner's side. */
  record: z.object({
    wins: z.number().int().nonnegative(),
    losses: z.number().int().nonnegative(),
    draws: z.number().int().nonnegative(),
  }),
});
export type RoomGamesResponse = z.infer<typeof roomGamesResponseSchema>;

export const inviteToGameRequestSchema = z.object({ kind: gameKindSchema });
export type InviteToGameRequest = z.infer<typeof inviteToGameRequestSchema>;

export const answerGameInviteRequestSchema = z.object({ accept: z.boolean() });
export type AnswerGameInviteRequest = z.infer<
  typeof answerGameInviteRequestSchema
>;

export const sayWordRequestSchema = z.object({
  /** Speech recognition is unsure, so it can send what else it may have heard. */
  candidates: z.array(z.string().trim().min(1).max(40)).min(1).max(8),
});
export type SayWordRequest = z.infer<typeof sayWordRequestSchema>;

export const SHIRITORI_PROBLEMS = [
  "unknown",
  "wrongStart",
  "used",
  "tooShort",
  "notYourTurn",
] as const;
export type ShiritoriProblem = (typeof SHIRITORI_PROBLEMS)[number];

export const sayWordResponseSchema = z.object({
  problem: z.enum(SHIRITORI_PROBLEMS).nullable(),
  /** What the problem is about, as the server understood it. */
  word: z.string().nullable(),
  game: gameStateSchema,
});
export type SayWordResponse = z.infer<typeof sayWordResponseSchema>;

export const shiritoriHintResponseSchema = z.object({
  /** The first kana and a circle for each one that is hidden. */
  pattern: z.string().min(1),
  meaning: z.string(),
  game: gameStateSchema,
});
export type ShiritoriHintResponse = z.infer<typeof shiritoriHintResponseSchema>;

/** Comes along with the uploaded photo. */
export const huntPhotoFieldsSchema = z.object({
  round: z.coerce.number().int().positive(),
});

export const huntPhotoResponseSchema = z.object({
  found: z.boolean(),
  /** Other things in the photo that the game has a word for. */
  seenIds: z.array(huntObjectIdSchema),
  game: gameStateSchema,
});
export type HuntPhotoResponse = z.infer<typeof huntPhotoResponseSchema>;

const SMALL_KANA: Record<string, string> = {
  ぁ: "あ",
  ぃ: "い",
  ぅ: "う",
  ぇ: "え",
  ぉ: "お",
  っ: "つ",
  ゃ: "や",
  ゅ: "ゆ",
  ょ: "よ",
  ゎ: "わ",
  ゕ: "か",
  ゖ: "け",
};
/** Sound the same, and almost no word starts with the second one. */
const SAME_SOUND: Record<string, string> = { ぢ: "じ", づ: "ず", を: "お" };

export function toHiragana(kana: string): string {
  return kana.replace(/[ァ-ヶ]/g, (char) =>
    String.fromCharCode(char.charCodeAt(0) - 0x60),
  );
}

/** The kana the next word starts with: しゃ gives や, コーヒー gives ひ. */
export function getShiritoriEnd(reading: string): string {
  const last = toHiragana(reading).replace(/ー+$/, "").at(-1) ?? "";
  const full = SMALL_KANA[last] ?? last;
  return SAME_SOUND[full] ?? full;
}

export function getShiritoriStart(reading: string): string {
  const first = toHiragana(reading).at(0) ?? "";
  return SAME_SOUND[first] ?? first;
}
