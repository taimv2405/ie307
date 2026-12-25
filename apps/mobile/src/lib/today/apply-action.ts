import type { TodayAction, TodayState } from "@ie307/contracts";

import { getNextDay } from "./dates";

export const EMPTY_TODAY: TodayState = {
  activities: [],
  plans: [],
  usedPhraseIds: [],
  cards: [],
  streak: { days: 0, lastDate: null },
};

type Streak = TodayState["streak"];

function extendStreak(streak: Streak, date: string): Streak {
  const { days, lastDate } = streak;
  if (lastDate !== null && date <= lastDate) {
    return streak;
  }
  const isNextDay = lastDate !== null && getNextDay(lastDate) === date;
  return { days: isNextDay ? days + 1 : 1, lastDate: date };
}

function pickNewer(a: Streak, b: Streak) {
  const order = (a.lastDate ?? "").localeCompare(b.lastDate ?? "");
  return order > 0 || (order === 0 && a.days >= b.days) ? a : b;
}

export function combineStreaks(
  accounts: { state: TodayState | null; pending: TodayAction[] }[],
): Streak {
  const answered = accounts
    .map(({ state }) => state?.streak ?? EMPTY_TODAY.streak)
    .reduce(pickNewer, EMPTY_TODAY.streak);
  return accounts
    .flatMap(({ pending }) => pending)
    .flatMap((action) => (action.type === "review" ? action.date : []))
    .sort()
    .reduce(extendStreak, answered);
}

/**
 * Shows what the learner just did without waiting for the server. The server
 * decides the real review dates, its answer replaces this one.
 */
export function applyAction(
  state: TodayState,
  action: TodayAction,
): TodayState {
  switch (action.type) {
    case "addPlan": {
      const { date, activityId, phraseIds } = action;
      const isPlanned = state.plans.some(
        (plan) => plan.date === date && plan.activityId === activityId,
      );
      if (isPlanned) {
        return state;
      }
      const newCards = phraseIds
        .filter((id) => !state.cards.some((card) => card.phraseId === id))
        .map((phraseId) => ({ phraseId, status: "new", dueOn: date }) as const);
      return {
        ...state,
        plans: [...state.plans, { date, activityId, phraseIds }],
        cards: [...newCards, ...state.cards],
      };
    }
    case "removePlan": {
      const removed = state.plans.find(
        (plan) =>
          plan.date === action.date && plan.activityId === action.activityId,
      );
      if (!removed) {
        return state;
      }
      const plans = state.plans.filter((plan) => plan !== removed);
      return {
        ...state,
        plans,
        cards: state.cards.filter(
          ({ phraseId, status }) =>
            status !== "new" ||
            !removed.phraseIds.includes(phraseId) ||
            plans.some((plan) => plan.phraseIds.includes(phraseId)),
        ),
      };
    }
    case "closePlans":
      return {
        ...state,
        plans: state.plans.filter((plan) => plan.date >= action.before),
      };
    case "setUsed": {
      const others = state.usedPhraseIds.filter((id) => id !== action.phraseId);
      return {
        ...state,
        usedPhraseIds: action.used ? [...others, action.phraseId] : others,
      };
    }
    case "review":
      return {
        ...state,
        cards: state.cards.map((card) =>
          card.phraseId === action.phraseId
            ? {
                ...card,
                status: card.status === "new" ? "learning" : card.status,
                dueOn: getNextDay(action.date),
              }
            : card,
        ),
        streak: extendStreak(state.streak, action.date),
      };
    case "saveWord": {
      const { phraseId, date } = action;
      if (state.cards.some((card) => card.phraseId === phraseId)) {
        return state;
      }
      return {
        ...state,
        cards: [{ phraseId, status: "new", dueOn: date }, ...state.cards],
      };
    }
    case "unsaveWord":
      return {
        ...state,
        cards: state.cards.filter(
          ({ phraseId, status }) =>
            phraseId !== action.phraseId || status !== "new",
        ),
      };
  }
}
