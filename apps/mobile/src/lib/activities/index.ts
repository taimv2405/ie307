import { useSyncExternalStore } from "react";
import { AppState } from "react-native";
import { z } from "zod";

import { useLearningCards } from "@/lib/learning";
import { useLearningLanguage } from "@/lib/learning/learning-language";
import { LEARNING_LANGUAGES } from "@/lib/learning/types";
import { createPersistedStore } from "@/lib/persisted-store";

import { buildPack } from "./build-pack";
import {
  addPlan,
  closePastPlans,
  getPlansOn,
  getPlansToFollowUp,
  isPreviousDay,
  removePlan,
  toDateKey,
} from "./day-plans";
import { getActivityPhrases, getPhrasesByIds } from "./phrases";
import { ACTIVITY_IDS, type ActivityId, type DayPlan } from "./types";

const dayPlanSchema = z.object({
  date: z.string(),
  language: z.enum(LEARNING_LANGUAGES),
  activityId: z.enum(ACTIVITY_IDS),
  phraseIds: z.array(z.string()),
  followedUp: z.boolean(),
});

const useDayPlanStore = createPersistedStore({
  name: "dayPlans",
  version: 1,
  schema: z.object({
    plans: z.array(dayPlanSchema),
    usedPhraseIds: z.array(z.string()),
  }),
  initialState: {
    plans: [] as DayPlan[],
    usedPhraseIds: [] as string[],
  },
  actions: (set, get) => ({
    setPlans(update: (plans: DayPlan[]) => DayPlan[]) {
      set({ plans: update(get().plans) });
    },
    toggleUsed(phraseId: string) {
      const { usedPhraseIds } = get();
      set({
        usedPhraseIds: usedPhraseIds.includes(phraseId)
          ? usedPhraseIds.filter((id) => id !== phraseId)
          : [...usedPhraseIds, phraseId],
      });
    },
  }),
});

const getToday = () => toDateKey(new Date());

function subscribeToAppState(onChange: () => void) {
  const subscription = AppState.addEventListener("change", onChange);
  return () => subscription.remove();
}

/** Moves on when the app comes back to the front after midnight. */
function useToday() {
  return useSyncExternalStore(subscribeToAppState, getToday, getToday);
}

export function useTodayPlans() {
  const plans = useDayPlanStore((state) => state.plans);
  return getPlansOn(plans, useToday(), useLearningLanguage());
}

export function useUsedPhraseIds() {
  return useDayPlanStore((state) => state.usedPhraseIds);
}

/** How many phrases of the current language were used outside the app. */
export function useUsedPhraseCount() {
  const prefix = `${useLearningLanguage()}:`;
  return useUsedPhraseIds().filter((id) => id.startsWith(prefix)).length;
}

export function useToggleUsedPhrase() {
  return useDayPlanStore((state) => state.actions.toggleUsed);
}

/** The phrases for an activity: today's saved pack, or a fresh one. */
export function useActivityPack(activityId: ActivityId) {
  const language = useLearningLanguage();
  const cards = useLearningCards();
  const usedPhraseIds = useUsedPhraseIds();
  const plan = useTodayPlans().find((item) => item.activityId === activityId);
  const collectedHeadwords = new Set(cards.map((card) => card.headword));

  return {
    isPlanned: plan !== undefined,
    collectedHeadwords,
    phrases: plan
      ? getPhrasesByIds(plan.phraseIds)
      : buildPack(getActivityPhrases(language, activityId), {
          collectedHeadwords,
          usedPhraseIds: new Set(usedPhraseIds),
        }),
  };
}

export function useStartPlan() {
  const language = useLearningLanguage();
  const cards = useLearningCards();
  const setPlans = useDayPlanStore((state) => state.actions.setPlans);

  return (activityId: ActivityId) => {
    const pack = buildPack(getActivityPhrases(language, activityId), {
      collectedHeadwords: new Set(cards.map((card) => card.headword)),
      usedPhraseIds: new Set(useDayPlanStore.getState().usedPhraseIds),
    });
    setPlans((plans) =>
      addPlan(plans, {
        date: getToday(),
        language,
        activityId,
        phraseIds: pack.map((phrase) => phrase.id),
        followedUp: false,
      }),
    );
  };
}

export function useRemoveTodayPlan() {
  const language = useLearningLanguage();
  const setPlans = useDayPlanStore((state) => state.actions.setPlans);

  return (activityId: ActivityId) =>
    setPlans((plans) =>
      removePlan(plans, { date: getToday(), language, activityId }),
    );
}

/** What to ask about from the last planned day, or null when nothing is open. */
export function useFollowUp() {
  const language = useLearningLanguage();
  const today = useToday();
  const plans = getPlansToFollowUp(
    useDayPlanStore((state) => state.plans),
    today,
    language,
  );
  const setPlans = useDayPlanStore((state) => state.actions.setPlans);

  if (plans.length === 0) {
    return null;
  }
  return {
    isYesterday: isPreviousDay(plans[0].date, today),
    activityIds: plans.map((plan) => plan.activityId),
    phrases: getPhrasesByIds(plans.flatMap((plan) => plan.phraseIds)),
    close: () => setPlans((items) => closePastPlans(items, today, language)),
  };
}
