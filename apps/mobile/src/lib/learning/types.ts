import type { AnyActivityId, CardStatus, TextSpan } from "@ie307/contracts";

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
};

export type LearningCard = {
  id: string;
  headword: string;
  /** IPA for English. Kana for Japanese, or null when it is all kana. */
  pronunciation: string | null;
  translation: string;
  status: CardStatus;
  /** Local calendar day, YYYY-MM-DD. */
  dueOn: string;
  context: CardContext;
};
