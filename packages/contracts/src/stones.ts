import { z } from "zod";

export const STONES_COLUMNS = 3;
export const STONES_PER_COLUMN = 5;
export const STONES_TILES = 10;
export const STONES_FINAL_WORDS = 3;
export const STONES_WRONG_POINTS = 2;
export const STONES_FINAL_POINTS = 2;
export const STONES_MAX_ANSWERS = 5;

const playerIdSchema = z.number().int().positive();
const columnIndexSchema = z
  .number()
  .int()
  .min(0)
  .max(STONES_COLUMNS - 1);
const stoneIndexSchema = z
  .number()
  .int()
  .min(0)
  .max(STONES_PER_COLUMN - 1);

export const KANA_MARKS = ["", "゛", "゜"] as const;
export const kanaMarkSchema = z.enum(KANA_MARKS);
export type KanaMark = z.infer<typeof kanaMarkSchema>;

export const stonesPuzzleSchema = z.object({
  word: z.string().length(2),
  syllables: z.array(z.string().min(1)).length(2),
  slots: z.array(z.array(kanaMarkSchema).min(1)).length(2),
  tiles: z.array(z.string().min(1).max(2)).length(STONES_TILES),
});
export type StonesPuzzle = z.infer<typeof stonesPuzzleSchema>;

export const stonesAnswerSchema = z.object({
  readings: z.array(z.string().min(1)).length(2),
  vi: z.string().min(1),
  en: z.string().min(1),
  falseFriend: z.string().min(1).nullable(),
});
export type StonesAnswer = z.infer<typeof stonesAnswerSchema>;

export const stonesLawSchema = z.object({
  stone: stoneIndexSchema,
  part: z.enum(["initial", "rime"]),
  viet: z.string(),
  sound: z.string(),
  hits: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
});
export type StonesLaw = z.infer<typeof stonesLawSchema>;

export const stonesFalseLawSchema = stonesLawSchema.extend({
  expected: z.string(),
});
export type StonesFalseLaw = z.infer<typeof stonesFalseLawSchema>;

export const stoneSchema = z.object({
  kanji: z.string().length(1),
  syllable: z.string().min(1),
  reading: z.string().min(1).nullable(),
});
export type Stone = z.infer<typeof stoneSchema>;

export const stonesColumnSchema = stonesPuzzleSchema.extend({
  stones: z.array(stoneSchema).length(STONES_PER_COLUMN),
  blockedIds: z.array(playerIdSchema),
  opened: stonesAnswerSchema
    .extend({
      byId: playerIdSchema.nullable(),
      points: z.number().int().nonnegative(),
      laws: z.array(stonesLawSchema).length(4),
      falseLaw: stonesFalseLawSchema,
    })
    .nullable(),
});
export type StonesColumn = z.infer<typeof stonesColumnSchema>;

export const stonesMoveSchema = z.object({
  playerId: playerIdSchema,
  turned: z
    .object({ column: columnIndexSchema, stone: stoneIndexSchema })
    .nullable(),
  guess: z
    .object({
      column: columnIndexSchema,
      reading: z.string().min(1),
      isRight: z.boolean(),
      points: z.number().int().positive(),
    })
    .nullable(),
  timedOut: z.boolean(),
});
export type StonesMove = z.infer<typeof stonesMoveSchema>;

export const stonesFinalWordSchema = stonesPuzzleSchema.extend({
  result: stonesAnswerSchema
    .extend({ given: z.string().nullable(), isRight: z.boolean() })
    .nullable(),
});
export type StonesFinalWord = z.infer<typeof stonesFinalWordSchema>;

export const stonesReviewWordSchema = stonesAnswerSchema.extend({
  word: z.string().length(2),
  syllables: z.array(z.string().min(1)).length(2),
  playerId: playerIdSchema.nullable(),
  isRight: z.boolean(),
});
export type StonesReviewWord = z.infer<typeof stonesReviewWordSchema>;

export const stonesStateSchema = z.object({
  phase: z.enum(["dig", "reveal", "final", "closing"]),
  turn: z.number().int().positive(),
  turnId: playerIdSchema.nullable(),
  hasTurned: z.boolean(),
  lastTurnsLeft: z.number().int().nonnegative().nullable(),
  columns: z.array(stonesColumnSchema).length(STONES_COLUMNS),
  lastMove: stonesMoveSchema.nullable(),
  revealed: z.array(columnIndexSchema),
  readyIds: z.array(playerIdSchema),
  finalWords: z.array(stonesFinalWordSchema),
  partnerAnswered: z.number().int().nonnegative(),
  review: z
    .object({
      columns: z.array(stonesReviewWordSchema),
      finals: z.array(stonesReviewWordSchema),
    })
    .nullable(),
});
export type StonesState = z.infer<typeof stonesStateSchema>;

const turnSchema = z.number().int().positive();
const answersSchema = z
  .array(z.string().trim().min(1).max(20))
  .min(1)
  .max(STONES_MAX_ANSWERS);

export const turnStoneRequestSchema = z.object({
  turn: turnSchema,
  column: columnIndexSchema,
  stone: stoneIndexSchema,
});
export type TurnStoneRequest = z.infer<typeof turnStoneRequestSchema>;

export const openColumnRequestSchema = z.object({
  turn: turnSchema,
  column: columnIndexSchema,
  answers: answersSchema,
});
export type OpenColumnRequest = z.infer<typeof openColumnRequestSchema>;

export const stonesTurnRequestSchema = z.object({ turn: turnSchema });
export type StonesTurnRequest = z.infer<typeof stonesTurnRequestSchema>;

export const answerFinalWordRequestSchema = z.object({
  index: z
    .number()
    .int()
    .min(0)
    .max(STONES_FINAL_WORDS - 1),
  answers: answersSchema,
});
export type AnswerFinalWordRequest = z.infer<
  typeof answerFinalWordRequestSchema
>;

export const readHeardRequestSchema = z.object({
  candidates: z.array(z.string().trim().min(1).max(40)).min(1).max(8),
});
export type ReadHeardRequest = z.infer<typeof readHeardRequestSchema>;

export const readHeardResponseSchema = z.object({
  readings: z.array(z.string().min(1)).max(STONES_MAX_ANSWERS),
});
export type ReadHeardResponse = z.infer<typeof readHeardResponseSchema>;

const VOICED = "\u3099";
const HALF_VOICED = "\u309a";

export function splitKana(reading: string): string[] {
  return reading.match(/.[ゃゅょ]?/g) ?? [];
}

export function getKanaMark(kana: string): KanaMark {
  const parts = kana.normalize("NFD");
  if (parts.includes(VOICED)) return "゛";
  return parts.includes(HALF_VOICED) ? "゜" : "";
}

export function removeKanaMark(kana: string): string {
  return kana
    .normalize("NFD")
    .replace(/[\u3099\u309a]/g, "")
    .normalize("NFC");
}

export function addKanaMark(tile: string, mark: KanaMark): string {
  if (mark === "") return tile;
  const [first, ...rest] = tile;
  const marked = (first + (mark === "゛" ? VOICED : HALF_VOICED)).normalize(
    "NFC",
  );
  return marked.length === 1 ? marked + rest.join("") : tile;
}
