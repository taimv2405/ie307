export const LEARNING_LANGUAGES = ["en", "ja"] as const;
export type LearningLanguage = (typeof LEARNING_LANGUAGES)[number];

export const CARD_STATUSES = ["new", "learning", "known"] as const;
export type CardStatus = (typeof CARD_STATUSES)[number];

export type PartOfSpeech =
  "noun" | "verb" | "adjective" | "phrasal_verb" | "idiom";

/** Half-open [start, end) character range, like `sense_annotation_spans`. */
export type TextSpan = {
  start: number;
  end: number;
};

export type CardContext = {
  text: string;
  translation: string;
  spans: TextSpan[];
  readingTitle: string;
};

export type LearningCard = {
  id: string;
  headword: string;
  /** IPA for English, kana for Japanese. */
  pronunciation: string;
  partOfSpeech: PartOfSpeech;
  translation: string;
  status: CardStatus;
  isDue: boolean;
  context: CardContext;
};
