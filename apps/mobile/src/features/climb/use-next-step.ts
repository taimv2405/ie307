import {
  type ClimbFloor,
  type ClimbResponse,
  getFloorsAfter,
} from "@ie307/contracts";
import { router } from "expo-router";
import { ArrowRight, type LucideIcon, Swords } from "lucide-react-native";
import { useTranslation } from "react-i18next";

import { getNextStep, getOpenFloors, isCleared } from "@/lib/climb/climb-steps";
import { getLanternTask, TASK_ICONS, TASK_ROUTES } from "@/lib/climb/lanterns";

type NextAction = {
  /** What is missing. */
  hint: string;
  label: string;
  icon: LucideIcon;
  onPress: () => void;
};

/** The one thing that gets the learner further from where they are. */
export function useNextStep(
  climb: ClimbResponse,
  onOpenFloor: (floor: ClimbFloor) => void,
): NextAction {
  const { t } = useTranslation();
  const step = getNextStep(climb);

  if (step.kind === "lantern") {
    const task = getLanternTask(climb.floor, step.lantern);
    return {
      hint: t(`climb.hint.${task}`, { count: step.missing }),
      label: t(`climb.action.${task}`),
      icon: TASK_ICONS[task],
      onPress: () => {
        if (task === "bridge") onOpenFloor(climb.floor);
        else router.navigate(TASK_ROUTES[task]);
      },
    };
  }
  if (step.kind === "points") {
    return {
      hint: t("climb.hint.points", { count: step.missing }),
      label: t("climb.action.points"),
      icon: Swords,
      onPress: () => router.navigate(TASK_ROUTES.duel),
    };
  }
  // They came back to a floor behind them.
  const after = getFloorsAfter(climb.floor);
  if (after.length > 0 && after.every((floor) => isCleared(climb, floor))) {
    return {
      hint: t("climb.hint.behind"),
      label: t("climb.action.points"),
      icon: Swords,
      onPress: () => router.navigate(TASK_ROUTES.duel),
    };
  }
  const kind = getOpenFloors(climb).length > 0 ? "gate" : "end";
  return {
    hint: t(`climb.hint.${kind}`),
    label: t(`climb.action.${kind}`),
    icon: ArrowRight,
    onPress: () => onOpenFloor(climb.floor),
  };
}
