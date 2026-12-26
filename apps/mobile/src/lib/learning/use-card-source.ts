import { useTranslation } from "react-i18next";

import { useActivities } from "@/lib/activities";

import type { CardContext } from "./types";

export function useCardSource() {
  const { t } = useTranslation();
  const { getTitle } = useActivities();

  return ({ activityId, readingTitle, isFromChat }: CardContext) => {
    if (activityId) return t("review.from", { title: getTitle(activityId) });
    if (isFromChat) return t("review.fromChat");
    return t("review.fromReading", {
      title: readingTitle ?? t("readings.untitled"),
    });
  };
}
