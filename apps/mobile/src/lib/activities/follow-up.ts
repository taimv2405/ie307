import type { DayPlan } from "./types";

/** Every plan of the most recent past day, missed days before it are skipped. */
export function getPlansToFollowUp(plans: DayPlan[], today: string) {
  const past = plans.filter((plan) => plan.date < today);
  const latest = past.reduce(
    (date, plan) => (plan.date > date ? plan.date : date),
    "",
  );
  return past.filter((plan) => plan.date === latest);
}
