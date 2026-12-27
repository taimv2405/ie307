import {
  type ActivityPhrase,
  CLIMB_FLOORS,
  type TodayState,
} from "@ie307/contracts";

import { getStage } from "@/lib/today/apply-action";
import { getNextDay } from "@/lib/today/dates";

import type { LearningCard } from "./types";

/** More at once would come back as a pile of reviews a few days later. */
export const NEW_WORDS_PER_DAY = 10;

/** The id of a word from the climb is climb-<learner>-<floor>-<station>. */
function getClimbFloor(phraseId: string) {
  const [source, , floor] = phraseId.split("-");
  return source === "climb"
    ? CLIMB_FLOORS.find((known) => known === floor)
    : undefined;
}

/** Newest first. */
export function toLearningCards(
  cards: TodayState["cards"],
  phrases: ActivityPhrase[],
): LearningCard[] {
  const phraseById = new Map(phrases.map((phrase) => [phrase.id, phrase]));

  return cards.flatMap((card) => {
    const { phraseId, status, dueOn, learnedOn = null } = card;
    const phrase = phraseById.get(phraseId);
    if (!phrase) {
      return [];
    }
    return {
      id: phraseId,
      headword: phrase.text,
      pronunciation: phrase.pronunciation,
      translation: phrase.meaning,
      status,
      stage: getStage(card),
      dueOn,
      learnedOn,
      context: {
        ...phrase.example,
        activityId: phrase.activityId,
        readingTitle: phrase.readingTitle,
        isFromChat: phrase.isFromChat,
        isFromKaruta: phraseId.startsWith("karuta-"),
        climbFloor: getClimbFloor(phraseId),
      },
    };
  });
}

/**
 * Everything that can be reviewed now: first the words that are due, the longest
 * waiting ahead, then the new ones in the order they were saved.
 */
export function getDueCards(cards: LearningCard[], today: string) {
  const newCards = cards.filter(({ stage }) => stage === 0).reverse();
  const reviews = cards
    .filter(({ stage, dueOn }) => stage > 0 && dueOn <= today)
    .sort((a, b) => a.dueOn.localeCompare(b.dueOn));
  return [...reviews, ...newCards];
}

/** What the learner should do today: all reviews, but only a few new words. */
export function getTodayCards(
  cards: LearningCard[],
  today: string,
  extraNewWords = 0,
) {
  const learnedToday = cards.filter(
    ({ learnedOn }) => learnedOn === today,
  ).length;
  const newLimit =
    Math.max(0, NEW_WORDS_PER_DAY - learnedToday) + extraNewWords;
  const dueCards = getDueCards(cards, today);
  // A word the learner chose to learn again does not have to wait.
  const waiting = new Set(
    dueCards
      .filter(({ stage, learnedOn }) => stage === 0 && learnedOn === null)
      .slice(newLimit),
  );
  return dueCards.filter((card) => !waiting.has(card));
}

/** Kanji can be read in several ways, the kana only in one. */
export function getSpokenText({
  headword,
  pronunciation,
}: Pick<LearningCard, "headword" | "pronunciation">) {
  return pronunciation ?? headword;
}

export function getStreak(
  { days, lastDate }: TodayState["streak"],
  today: string,
) {
  if (lastDate === null) {
    return { reviewedToday: false, pastDays: 0 };
  }
  // A review synced from a time zone further ahead still counts as today.
  if (lastDate >= today) {
    return { reviewedToday: true, pastDays: days - 1 };
  }
  return {
    reviewedToday: false,
    pastDays: getNextDay(lastDate) === today ? days : 0,
  };
}
