import { useTranslation } from "react-i18next";

import { getDaysUntil, useTodayKey } from "@/lib/today/dates";

/** Says when a word comes back, as in "tomorrow" or "in 3 days". */
export function useWhen() {
  const { t } = useTranslation();
  const today = useTodayKey();

  return (dateKey: string) => {
    const days = getDaysUntil(dateKey, today);
    if (days <= 0) return t("cards.when.today");
    if (days === 1) return t("cards.when.tomorrow");
    return t("cards.when.days", { count: days });
  };
}
