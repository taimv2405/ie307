import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { useActivityPhrases, useToday, useTodayDispatch } from "@/lib/today";
import { getNextDay, getTodayKey, useTodayKey } from "@/lib/today/dates";

import { isReadyMade } from "./activity-id";
import { buildPack } from "./build-pack";
import { getPlansToFollowUp } from "./follow-up";
import type { ActivityPhrase, AnyActivityId } from "./types";

export { useCreateActivity } from "@/lib/today";

function getPhrasesByIds(phrases: ActivityPhrase[], ids: readonly string[]) {
  return ids.flatMap((id) => phrases.find((phrase) => phrase.id === id) ?? []);
}

/** Names and pictures, and what the learner typed before, newest first. */
export function useActivities() {
  const { t } = useTranslation();
  const { activities } = useToday();

  function find(id: AnyActivityId) {
    return activities.find((activity) => activity.id === id);
  }

  return {
    customIds: activities.map((activity) => activity.id),
    getTitle: (id: AnyActivityId) =>
      isReadyMade(id)
        ? t(`activities.${id}`)
        : (find(id)?.title ?? t("activities.custom")),
    getEmoji: (id: AnyActivityId) => find(id)?.emoji ?? "✨",
  };
}

export function useTodayPlans() {
  const { plans } = useToday();
  const today = useTodayKey();
  return plans.filter((plan) => plan.date === today);
}

export function useUsedPhraseIds() {
  return useToday().usedPhraseIds;
}

export function useToggleUsedPhrase() {
  const dispatch = useTodayDispatch();
  const usedPhraseIds = useUsedPhraseIds();

  return (phraseId: string) =>
    dispatch({
      type: "setUsed",
      phraseId,
      used: !usedPhraseIds.includes(phraseId),
      date: getTodayKey(),
    });
}

function useNewPack() {
  const { cards, usedPhraseIds } = useToday();
  const savedPhrases = useActivityPhrases();

  return (activityId: AnyActivityId, phrases = savedPhrases) =>
    buildPack(
      phrases.filter((phrase) => phrase.activityId === activityId),
      {
        learningPhraseIds: new Set(cards.map((card) => card.phraseId)),
        usedPhraseIds: new Set(usedPhraseIds),
      },
    );
}

/** The phrases for an activity: today's saved pack, or a fresh one. */
export function useActivityPack(activityId: AnyActivityId) {
  const phrases = useActivityPhrases();
  const getNewPack = useNewPack();
  const plan = useTodayPlans().find((item) => item.activityId === activityId);

  return {
    isPlanned: plan !== undefined,
    phrases: plan
      ? getPhrasesByIds(phrases, plan.phraseIds)
      : getNewPack(activityId),
  };
}

export function useStartPlan() {
  const queryClient = useQueryClient();
  const dispatch = useTodayDispatch();
  const getNewPack = useNewPack();

  /** Phrases that were only just written have to be passed in. */
  return (activityId: AnyActivityId, phrases?: ActivityPhrase[]) => {
    const phraseIds = getNewPack(activityId, phrases).map(({ id }) => id);
    if (phraseIds.length === 0) {
      void queryClient.invalidateQueries({ queryKey: ["activityPhrases"] });
      return false;
    }
    dispatch({ type: "addPlan", date: getTodayKey(), activityId, phraseIds });
    return true;
  };
}

export function useRemoveTodayPlan() {
  const dispatch = useTodayDispatch();
  return (activityId: AnyActivityId) =>
    dispatch({ type: "removePlan", date: getTodayKey(), activityId });
}

/** What to ask about from the last planned day, or null when nothing is open. */
export function useFollowUp() {
  const { plans } = useToday();
  const today = useTodayKey();
  const phrases = useActivityPhrases();
  const dispatch = useTodayDispatch();
  const open = getPlansToFollowUp(plans, today);

  if (open.length === 0) {
    return null;
  }
  return {
    isYesterday: getNextDay(open[0].date) === today,
    activityIds: open.map((plan) => plan.activityId),
    phrases: getPhrasesByIds(
      phrases,
      open.flatMap((plan) => plan.phraseIds),
    ),
    close: () => dispatch({ type: "closePlans", before: today }),
  };
}
