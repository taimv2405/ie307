import type { LearningLanguage, TextSpan } from "@/lib/learning/types";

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
export type ActivityId = (typeof ACTIVITY_IDS)[number];

export type ActivityPhrase = {
  id: string;
  /** Dictionary form, matched against the headwords the learner collected. */
  text: string;
  /** IPA for English. Kana for Japanese, or null when the text is all kana. */
  pronunciation: string | null;
  meaning: string;
  usage: string;
  grammarPattern: string;
  example: {
    text: string;
    translation: string;
    spans: TextSpan[];
  };
};

/** How the ready-made phrases are written down, "[...]" marks the phrase. */
export type ActivityPhraseRow = [
  text: string,
  pronunciation: string | null,
  meaning: string,
  usage: string,
  grammarPattern: string,
  markedExample: string,
  exampleTranslation: string,
];

/** One thing the learner said they would do on a given day. */
export type DayPlan = {
  /** Local calendar day, YYYY-MM-DD. */
  date: string;
  language: LearningLanguage;
  activityId: ActivityId;
  phraseIds: string[];
  /** The learner answered, or skipped, "which of these did you use?". */
  followedUp: boolean;
};
