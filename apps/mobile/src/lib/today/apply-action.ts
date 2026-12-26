import {
  getCardStatus,
  LAST_REVIEW_STAGE,
  type PhraseCard,
  scheduleReview,
  scheduleStage,
  type TodayAction,
  type TodayState,
} from "@ie307/contracts";

import { getNextDay } from "./dates";

export const EMPTY_TODAY: TodayState = {
  activities: [],
  plans: [],
  usedPhraseIds: [],
  cards: [],
  streak: { days: 0, lastDate: null },
};

function extendStreak(
  streak: TodayState["streak"],
  date: string,
): TodayState["streak"] {
  const { days, lastDate } = streak;
  if (lastDate !== null && date <= lastDate) {
    return streak;
  }
  const isNextDay = lastDate !== null && getNextDay(lastDate) === date;
  return { days: isNextDay ? days + 1 : 1, lastDate: date };
}

/** The stage is missing in what an older version of the app saved. */
export function getStage({ stage, status }: PhraseCard) {
  return stage ?? { new: 0, learning: 1, known: 4 }[status];
}

function addCards(
  cards: PhraseCard[],
  phraseIds: string[],
  date: string,
): PhraseCard[] {
  const newCards = phraseIds
    .filter((id) => !cards.some(({ phraseId }) => phraseId === id))
    .map((phraseId) => ({
      phraseId,
      status: "new" as const,
      stage: 0,
      dueOn: date,
      learnedOn: null,
    }))
    // The last one added is the newest, and the newest comes first.
    .reverse();
  return newCards.length > 0 ? [...newCards, ...cards] : cards;
}

function changeCard(
  state: TodayState,
  phraseId: string,
  change: (card: PhraseCard) => Partial<PhraseCard> & { stage: number },
): TodayState {
  return {
    ...state,
    cards: state.cards.map((card) => {
      if (card.phraseId !== phraseId) return card;
      const changed = change(card);
      return { ...card, ...changed, status: getCardStatus(changed.stage) };
    }),
  };
}

/**
 * Shows what the learner just did without waiting for the server, which
 * follows the same rules. Its answer replaces this one.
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
      return {
        ...state,
        plans: [...state.plans, { date, activityId, phraseIds }],
        cards: addCards(state.cards, phraseIds, date),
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
        ...changeCard(state, action.phraseId, (card) => ({
          ...scheduleReview(getStage(card), action.rating, action.date),
          learnedOn: card.learnedOn ?? action.date,
        })),
        streak: extendStreak(state.streak, action.date),
      };
    case "saveWord":
      return {
        ...state,
        cards: addCards(state.cards, [action.phraseId], action.date),
      };
    case "unsaveWord":
      return {
        ...state,
        cards: state.cards.filter(
          ({ phraseId }) => phraseId !== action.phraseId,
        ),
      };
    case "markKnown":
      return changeCard(state, action.phraseId, () =>
        scheduleStage(LAST_REVIEW_STAGE, action.date),
      );
    case "relearn":
      return changeCard(state, action.phraseId, () => ({
        stage: 0,
        dueOn: action.date,
      }));
  }
}
