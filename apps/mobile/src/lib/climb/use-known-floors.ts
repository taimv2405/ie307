import {
  CLIMB_FLOORS,
  type ClimbFloor,
  type ClimbSpot,
  getStation,
  isHiddenFloor,
} from "@ie307/contracts";
import { useTranslation } from "react-i18next";

import { getKnownFloors } from "./climb-steps";
import { useClimb } from "./use-climb";

const NO_SECRETS = CLIMB_FLOORS.filter((floor) => !isHiddenFloor(floor));

/** Without the climb of the learner every secret stays one. */
export function useKnownFloors(): readonly ClimbFloor[] {
  const climb = useClimb().data;
  return climb ? getKnownFloors(climb) : NO_SECRETS;
}

/**
 * Says where someone is on the climb. Of a floor that the learner has not
 * opened yet they only hear that there is one.
 */
export function usePlaceText() {
  const { t } = useTranslation();
  const known = useKnownFloors();

  return ({ floor, points }: ClimbSpot, { isMine = false } = {}) => {
    const isKnown = isMine || known.includes(floor);
    const text = isKnown
      ? t("climb.panel.place", {
          floor: t(`climb.floors.${floor}`),
          station: getStation(floor, points),
        })
      : t("climb.depths.place");
    return { isKnown, text };
  };
}
