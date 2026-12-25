import * as Speech from "expo-speech";

import { hasVoice, LOCALES } from "@/hooks/use-pronunciation";
import { selectIsAuthenticated, useAuthStore } from "@/lib/auth";
import { getDueCards, getStreak, toLearningCards } from "@/lib/learning/cards";
import { useLearningLanguageStore } from "@/lib/learning/learning-language";
import { useLearningPreferencesStore } from "@/lib/learning/preferences";
import { queryClient } from "@/lib/query-client";
import { applyAction } from "@/lib/today/apply-action";
import { getTodayKey } from "@/lib/today/dates";
import {
  getAccountKey,
  selectAccount,
  selectPhrases,
  usePhraseStore,
  useTodayStore,
} from "@/lib/today/today-store";

import {
  answerCard,
  continueReview,
  getCurrentCard,
  type WidgetAnswer,
} from "./widget-review";
import { useWidgetStore } from "./widget-store";

function readReview() {
  const auth = useAuthStore.getState();
  if (!selectIsAuthenticated(auth)) {
    return null;
  }
  const accountKey = getAccountKey(
    auth.user?.id,
    useLearningLanguageStore.getState().language,
  );
  const { state, pending } = selectAccount(accountKey)(
    useTodayStore.getState(),
  );
  const phrases = selectPhrases(accountKey)(usePhraseStore.getState());
  if (state === null || phrases.length === 0) {
    return null;
  }

  const date = getTodayKey();
  const today = pending.reduce(applyAction, state);
  const cards = toLearningCards(today.cards, phrases);
  return {
    accountKey,
    date,
    hasCards: cards.length > 0,
    dueCards: getDueCards(cards, date),
    streak: getStreak(today.streak, date),
    review: continueReview(useWidgetStore.getState().review, accountKey, date),
  };
}

export type WidgetState = ReturnType<typeof getWidgetState>;

export function getWidgetState() {
  const current = readReview();
  if (!current) {
    return { status: "closed" } as const;
  }
  const { dueCards, hasCards, review, streak } = current;
  const streakDays = streak.pastDays + (streak.reviewedToday ? 1 : 0);
  const card = getCurrentCard(dueCards, review);
  if (!card) {
    return { status: hasCards ? "done" : "empty", streakDays } as const;
  }
  return {
    status: "card",
    card,
    dueCount: dueCards.length,
    revealed: review.revealedId === card.id,
    streakDays,
  } as const;
}

export function saveAnswer(cardId: unknown, answer: WidgetAnswer) {
  const current = readReview();
  if (!current) {
    return;
  }
  const { accountKey, date, dueCards } = current;
  const { review, rating } = answerCard(
    current.review,
    dueCards,
    cardId,
    answer,
  );
  useWidgetStore.getState().actions.save(review);
  if (rating && typeof cardId === "string") {
    useTodayStore.getState().actions.enqueue(accountKey, {
      type: "review",
      phraseId: cardId,
      rating,
      date,
    });
    void queryClient.invalidateQueries({ queryKey: ["today"] });
  }
}

async function speakHeadword(cardId: unknown, volume: number) {
  const card = readReview()?.dueCards.find(({ id }) => id === cardId);
  const { language } = useLearningLanguageStore.getState();
  if (!card || !(await hasVoice(language))) {
    return;
  }
  await Speech.stop();
  await new Promise<void>((resolve) => {
    Speech.speak(card.headword, {
      language: LOCALES[language],
      rate: useLearningPreferencesStore.getState().ttsSpeed,
      volume,
      onDone: () => resolve(),
      onStopped: () => resolve(),
      onError: () => resolve(),
    });
  });
}

export function pronounceCard(cardId: unknown) {
  return speakHeadword(cardId, 1);
}

export function preparePronunciation(cardId: unknown) {
  return speakHeadword(cardId, 0);
}
