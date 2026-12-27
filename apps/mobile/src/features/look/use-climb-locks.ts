import { type ClimbReward, getFloorWith } from "@ie307/contracts";
import { useTranslation } from "react-i18next";

import { showInfoToast } from "@/components/toast";
import { isCleared } from "@/lib/climb/climb-steps";
import { useClimb } from "@/lib/climb/use-climb";
import { useKnownFloors } from "@/lib/climb/use-known-floors";

/** For everything in the studio that has to be won on the climb first. */
export function useClimbLocks() {
  const { t } = useTranslation();
  const climb = useClimb().data;
  const known = useKnownFloors();

  /** A floor that is still a secret does not give away its gifts either. */
  function isShown(kind: ClimbReward["kind"], id: string): boolean {
    const floor = getFloorWith(kind, id);
    return floor === null || known.includes(floor);
  }

  /** What a tile says and does; a locked one only tells how to win it. */
  function getTile(
    kind: ClimbReward["kind"],
    id: string,
    name: string,
    onPick: () => void,
  ) {
    const floor = getFloorWith(kind, id);
    if (!floor || (climb && isCleared(climb, floor))) {
      return { onPress: onPick };
    }
    const names = { name, floor: t(`climb.floors.${floor}`) };
    return {
      lockedLabel: t("climb.card.locked", names),
      onPress: () => showInfoToast(t("climb.card.lockedToast", names)),
    };
  }

  return { isShown, getTile };
}
