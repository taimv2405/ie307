import { useTranslation } from "react-i18next";

import { useActivityTitle } from "@/lib/activities";

import type { CardContext } from "./types";

export function useCardSource() {
  const { t } = useTranslation();
  const getActivityTitle = useActivityTitle();

  return (context: CardContext) => {
    const { activityId, climbFloor, isFromChat, isFromKaruta, readingTitle } =
      context;
    if (activityId) {
      return t("review.from", { title: getActivityTitle(activityId) });
    }
    if (isFromChat) return t("review.fromChat");
    if (isFromKaruta) return t("review.fromKaruta");
    if (climbFloor) {
      return t("review.fromClimb", { floor: t(`climb.floors.${climbFloor}`) });
    }
    return t("review.fromReading", {
      title: readingTitle ?? t("readings.untitled"),
    });
  };
}
