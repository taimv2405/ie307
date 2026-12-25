import { useTranslation } from "react-i18next";

import { useActivities } from "@/lib/activities";

import type { CardContext } from "./types";

export function useCardSource() {
  const { t } = useTranslation();
  const { getTitle } = useActivities();

  return ({ activityId, readingTitle }: CardContext) =>
    activityId
      ? t("review.from", { title: getTitle(activityId) })
      : t("review.fromReading", {
          title: readingTitle ?? t("readings.untitled"),
        });
}
