import { type ClimbFloor, type ClimbSpot, getStation } from "@ie307/contracts";
import type { PushContent } from "../notifications/push.service.js";

const FLOOR_NAMES: Record<ClimbFloor, PushContent["body"]> = {
  fuji: { en: "Mt. Fuji", vi: "núi Phú Sĩ" },
  clouds: { en: "the Sea of Clouds", vi: "Biển mây" },
  river: { en: "the Milky Way", vi: "Sông Ngân" },
  reef: { en: "the Coral Sea", vi: "Rạn san hô" },
  palace: { en: "the Dragon Palace", vi: "Long Cung" },
};

export function toOvertakenNotification(
  name: string,
  { floor, points }: ClimbSpot,
  isNextFloor: boolean,
): PushContent {
  const station = getStation(floor, points);
  return {
    kind: "climb",
    title: name,
    body: isNextFloor
      ? {
          en: `Passed you and reached ${FLOOR_NAMES[floor].en}`,
          vi: `Vừa vượt bạn, đã tới ${FLOOR_NAMES[floor].vi}`,
        }
      : {
          en: `Passed you at station ${station}`,
          vi: `Vừa vượt bạn ở trạm ${station}`,
        },
    data: { screen: "climb" },
  };
}

export function toBridgeNotification(name: string): PushContent {
  return {
    kind: "climb",
    title: name,
    body: {
      en: "Is building a bridge over the Milky Way with you",
      vi: "Đang xây cầu Sông Ngân cùng bạn",
    },
    data: { screen: "climb" },
  };
}
