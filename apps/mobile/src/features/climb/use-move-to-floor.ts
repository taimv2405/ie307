import {
  CLIMB_RULES,
  type ClimbFloor,
  type ClimbResponse,
  getFloorBefore,
} from "@ie307/contracts";
import { useTranslation } from "react-i18next";

import { showErrorToast, showInfoToast } from "@/components/toast";
import { isCleared } from "@/lib/climb/climb-steps";
import { useGoToFloor } from "@/lib/climb/use-climb";

import { useRewardName } from "./floor/reward-list";

/** Takes the learner to another floor, and tells what they won on the way. */
export function useMoveToFloor(climb: ClimbResponse, onMoved: () => void) {
  const { t } = useTranslation();
  const go = useGoToFloor();
  const getRewardName = useRewardName();

  function moveTo(target: ClimbFloor) {
    const behind = getFloorBefore(target);
    const isFirstTime = behind !== null && !isCleared(climb, behind);
    go.mutate(target, {
      onSuccess: () => {
        if (isFirstTime) {
          const names = CLIMB_RULES[behind].rewards.map(getRewardName);
          showInfoToast(
            t("climb.floor.reward.won", { names: names.join(", ") }),
          );
        }
        onMoved();
      },
      onError: () => showErrorToast(t("climb.floor.moveFailed")),
    });
  }

  return { moveTo, goingTo: go.isPending ? go.variables : null };
}
