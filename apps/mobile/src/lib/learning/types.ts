import type {
  AnyActivityId,
  CardStatus,
  ClimbFloor,
  TextSpan,
} from "@ie307/contracts";

export {
  CARD_STATUSES,
  type CardStatus,
  LEARNING_LANGUAGES,
  type LearningLanguage,
  type TextSpan,
} from "@ie307/contracts";

export type CardContext = {
  text: string;
  /** Null for a sentence nobody translated, like one from a chat. */
  translation: string | null;
  spans: TextSpan[];
  activityId: AnyActivityId | null;
  readingTitle?: string | null;
  isFromChat?: boolean;
  isFromKaruta?: boolean;
  /** Where on the climb the word was found. */
  climbFloor?: ClimbFloor;
};

export type LearningCard = {
  id: string;
  headword: string;
  /** IPA for English. Kana for Japanese, or null when it is all kana. */
  pronunciation: string | null;
  translation: string;
  status: CardStatus;
  /** 0 until the first review, then the step of the review schedule. */
  stage: number;
  /** Local calendar day, YYYY-MM-DD. */
  dueOn: string;
  /** The day of the first review. */
  learnedOn: string | null;
  context: CardContext;
};
