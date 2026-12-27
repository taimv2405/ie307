import { z } from "zod";
import { JLPT_LEVELS, jlptLevelSchema } from "./exam.js";

export const LEARNING_LANGUAGES = ["ja"] as const;
export const learningLanguageSchema = z.enum(LEARNING_LANGUAGES);
export type LearningLanguage = z.infer<typeof learningLanguageSchema>;

export const ACTIVITY_IDS = [
  "coffee",
  "movie",
  "drinks",
  "eatOut",
  "groceries",
  "hangout",
  "teamwork",
  "travel",
  "gym",
  "gaming",
] as const;
export const activityIdSchema = z.enum(ACTIVITY_IDS);
export type ActivityId = z.infer<typeof activityIdSchema>;

/** An activity the learner typed, with phrases written for it. */
export const customActivityIdSchema = z.templateLiteral(["custom-", z.uuid()]);
export type CustomActivityId = z.infer<typeof customActivityIdSchema>;

export const anyActivityIdSchema = z.union([
  activityIdSchema,
  customActivityIdSchema,
]);
export type AnyActivityId = z.infer<typeof anyActivityIdSchema>;

export const customActivitySchema = z.object({
  id: customActivityIdSchema,
  title: z.string().min(1),
  emoji: z.string().min(1),
});
export type CustomActivity = z.infer<typeof customActivitySchema>;

/** The learner's own calendar day, YYYY-MM-DD. */
export const dateKeySchema = z.iso.date();

/** Half-open [start, end) character range. */
export const textSpanSchema = z.object({
  start: z.number().int().nonnegative(),
  end: z.number().int().positive(),
});
export type TextSpan = z.infer<typeof textSpanSchema>;

export const activityPhraseSchema = z.object({
  id: z.string().min(1),
  activityId: anyActivityIdSchema.nullable(),
  readingTitle: z.string().nullable().optional(),
  /** The example is a message then. */
  isFromChat: z.boolean().optional(),
  /** Dictionary form of the word or phrase. */
  text: z.string().min(1),
  /** IPA for English. Kana for Japanese, or null when the text is all kana. */
  pronunciation: z.string().nullable(),
  meaning: z.string().min(1),
  usage: z.string().min(1).nullable(),
  grammarPattern: z.string().min(1).nullable(),
  example: z.object({
    text: z.string().min(1),
    translation: z.string().min(1).nullable(),
    spans: z.array(textSpanSchema),
  }),
});
export type ActivityPhrase = z.infer<typeof activityPhraseSchema>;
export const activityPhrasesSchema = z.array(activityPhraseSchema);

/** One thing the learner said they would do on a given day. */
export const dayPlanSchema = z.object({
  date: dateKeySchema,
  activityId: anyActivityIdSchema,
  phraseIds: z.array(z.string()),
});
export type DayPlan = z.infer<typeof dayPlanSchema>;

export const CARD_STATUSES = ["new", "learning", "known"] as const;
export const cardStatusSchema = z.enum(CARD_STATUSES);
export type CardStatus = z.infer<typeof cardStatusSchema>;

export const phraseCardSchema = z.object({
  phraseId: z.string(),
  status: cardStatusSchema,
  /** Missing in what an older version of the app or the API saved. */
  stage: z.number().int().nonnegative().optional(),
  dueOn: dateKeySchema,
  /** The day of the first review. */
  learnedOn: dateKeySchema.nullable().optional(),
});
export type PhraseCard = z.infer<typeof phraseCardSchema>;

export const todayStateSchema = z.object({
  /** What the learner typed before in this language, newest first. */
  activities: z.array(customActivitySchema),
  /** Plans the learner has not been asked about yet, today's included. */
  plans: z.array(dayPlanSchema),
  usedPhraseIds: z.array(z.string()),
  /** Newest first. */
  cards: z.array(phraseCardSchema),
  /** The latest run of days in a row with a review, in any language. */
  streak: z.object({
    days: z.number().int().nonnegative(),
    lastDate: dateKeySchema.nullable(),
  }),
});
export type TodayState = z.infer<typeof todayStateSchema>;

export const REVIEW_RATINGS = ["forgot", "hard", "good"] as const;
export const reviewRatingSchema = z.enum(REVIEW_RATINGS);
export type ReviewRating = z.infer<typeof reviewRatingSchema>;

/**
 * Something the learner did. Sending the same action twice changes nothing, so
 * the app may keep actions while offline and send them again after a failure.
 */
export const todayActionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("addPlan"),
    date: dateKeySchema,
    activityId: anyActivityIdSchema,
    phraseIds: z.array(z.string().max(200)).min(1).max(10),
  }),
  z.object({
    type: z.literal("removePlan"),
    date: dateKeySchema,
    activityId: anyActivityIdSchema,
  }),
  z.object({
    /** The learner answered, or skipped, "which of these did you use?". */
    type: z.literal("closePlans"),
    before: dateKeySchema,
  }),
  z.object({
    type: z.literal("setUsed"),
    phraseId: z.string().max(200),
    used: z.boolean(),
    date: dateKeySchema,
  }),
  z.object({
    type: z.literal("review"),
    phraseId: z.string().max(200),
    rating: reviewRatingSchema,
    date: dateKeySchema,
  }),
  z.object({
    type: z.literal("saveWord"),
    phraseId: z.string().max(200),
    date: dateKeySchema,
  }),
  z.object({
    type: z.literal("unsaveWord"),
    phraseId: z.string().max(200),
  }),
  z.object({
    /** Asked once more, after the longest wait there is. */
    type: z.literal("markKnown"),
    phraseId: z.string().max(200),
    date: dateKeySchema,
  }),
  z.object({
    /** Makes it a new word again. */
    type: z.literal("relearn"),
    phraseId: z.string().max(200),
    date: dateKeySchema,
  }),
]);
export type TodayAction = z.infer<typeof todayActionSchema>;

export const MAX_SYNC_ACTIONS = 100;

export const todaySyncRequestSchema = z.object({
  language: learningLanguageSchema,
  /** In the order they happened. */
  actions: z.array(todayActionSchema).max(MAX_SYNC_ACTIONS),
});
export type TodaySyncRequest = z.infer<typeof todaySyncRequestSchema>;

export const LEARNER_LEVELS = JLPT_LEVELS;
export const learnerLevelSchema = jlptLevelSchema;
export type LearnerLevel = z.infer<typeof learnerLevelSchema>;

export const createActivityRequestSchema = z.object({
  language: learningLanguageSchema,
  level: learnerLevelSchema,
  /** What the learner will do, in their own words. */
  text: z.string().trim().min(2).max(120),
});
export type CreateActivityRequest = z.infer<typeof createActivityRequestSchema>;

export const createdActivitySchema = z.object({
  activity: customActivitySchema,
  phrases: activityPhrasesSchema,
});
export type CreatedActivity = z.infer<typeof createdActivitySchema>;
