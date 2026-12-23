import type { LearningLanguage } from "@/lib/learning/types";

import type { ActivityId, DayPlan } from "./types";

/** The local calendar day, so a late night still counts as the same evening. */
export function toDateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function isPreviousDay(dateKey: string, todayKey: string) {
  const [year, month, day] = todayKey.split("-").map(Number);
  return dateKey === toDateKey(new Date(year, month - 1, day - 1));
}

export function getPlansOn(
  plans: DayPlan[],
  date: string,
  language: LearningLanguage,
) {
  return plans.filter(
    (plan) => plan.date === date && plan.language === language,
  );
}

/** The most recent past day the learner has not been asked about yet. */
export function getPlansToFollowUp(
  plans: DayPlan[],
  today: string,
  language: LearningLanguage,
) {
  const open = plans.filter(
    (plan) =>
      plan.language === language && plan.date < today && !plan.followedUp,
  );
  const latest = open.reduce(
    (date, plan) => (plan.date > date ? plan.date : date),
    "",
  );
  return open.filter((plan) => plan.date === latest);
}

/** Adds a plan once per day and drops the ones nothing will ask about again. */
export function addPlan(plans: DayPlan[], plan: DayPlan): DayPlan[] {
  const isPlanned = getPlansOn(plans, plan.date, plan.language).some(
    ({ activityId }) => activityId === plan.activityId,
  );
  if (isPlanned) {
    return plans;
  }
  const toFollowUp = getPlansToFollowUp(plans, plan.date, plan.language);
  return [
    ...plans.filter(
      (item) =>
        item.language !== plan.language ||
        item.date === plan.date ||
        toFollowUp.includes(item),
    ),
    plan,
  ];
}

export function removePlan(
  plans: DayPlan[],
  {
    date,
    language,
    activityId,
  }: { date: string; language: LearningLanguage; activityId: ActivityId },
) {
  return plans.filter(
    (plan) =>
      plan.date !== date ||
      plan.language !== language ||
      plan.activityId !== activityId,
  );
}

/** Closes every past day at once: missed days are never asked about later. */
export function closePastPlans(
  plans: DayPlan[],
  today: string,
  language: LearningLanguage,
) {
  return plans.map((plan) =>
    plan.language === language && plan.date < today
      ? { ...plan, followedUp: true }
      : plan,
  );
}
