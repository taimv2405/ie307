import { useTranslation } from "react-i18next";

import { useToday } from "@/lib/today";

import { isReadyMade } from "./activity-id";
import type { AnyActivityId } from "./types";

/** Names the activity that a saved word came from. */
export function useActivityTitle() {
  const { t } = useTranslation();
  const { activities } = useToday();

  return (id: AnyActivityId) =>
    isReadyMade(id)
      ? t(`activities.${id}`)
      : (activities.find((activity) => activity.id === id)?.title ??
        t("activities.custom"));
}
