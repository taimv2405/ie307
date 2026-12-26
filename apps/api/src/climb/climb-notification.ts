import { type ClimbFloor, type ClimbSpot, getStation } from "@ie307/contracts";
import type { PushContent } from "../notifications/push.service.js";

const FLOOR_NAMES: Record<ClimbFloor, PushContent["body"]> = {
  fuji: { en: "Mt. Fuji", vi: "núi Phú Sĩ" },
  clouds: { en: "the Sea of Clouds", vi: "Biển mây" },
  river: { en: "the Milky Way", vi: "Sông Ngân" },
  reef: { en: "the Coral Sea", vi: "Rạn san hô" },
  palace: { en: "the Dragon Palace", vi: "Long Cung" },
  ship: { en: "the Sunken Ship", vi: "Tàu đắm" },
  ruins: { en: "the Sunken City", vi: "Thành cổ dưới nước" },
  deep: { en: "the Deep Sea", vi: "Biển sâu" },
  volcano: { en: "the Undersea Volcano", vi: "Núi lửa đáy biển" },
  trench: { en: "the Japan Trench", vi: "Rãnh Nhật Bản" },
  dragon: { en: "the Dragon God's Pool", vi: "Vực Long Thần" },
  catfish: { en: "the Earthquake Catfish", vi: "Cá trê động đất" },
  roots: { en: "the Land of Roots", vi: "Cõi Rễ" },
  terminus: { en: "the Undersea Station", vi: "Ga đáy biển" },
};

const UNKNOWN_FLOOR: PushContent["body"] = {
  en: "a floor you have not opened yet",
  vi: "một tầng bạn chưa mở",
};

type Passed = {
  /** They are a floor ahead instead of a few stations. */
  isNextFloor: boolean;
  /** Whether the one behind has opened the way to that floor. */
  knowsFloor: boolean;
};

export function toOvertakenNotification(
  name: string,
  { floor, points }: ClimbSpot,
  { isNextFloor, knowsFloor }: Passed,
): PushContent {
  const station = getStation(floor, points);
  const place = knowsFloor ? FLOOR_NAMES[floor] : UNKNOWN_FLOOR;
  return {
    kind: "climb",
    title: name,
    body: isNextFloor
      ? {
          en: `Passed you and reached ${place.en}`,
          vi: `Vừa vượt bạn, đã tới ${place.vi}`,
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
