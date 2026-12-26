import type { ClimbFloor } from "@ie307/contracts";

/** In the brush font, which only has these and a few hundred other signs. */
export const FLOOR_SIGNS: Record<ClimbFloor, string> = {
  fuji: "富士山",
  clouds: "雲海",
  river: "天の川",
  reef: "珊瑚の海",
  palace: "竜宮城",
  ship: "沈没船",
  ruins: "海底遺跡",
  deep: "深海",
  volcano: "海底火山",
  trench: "日本海溝",
  dragon: "竜神の淵",
  catfish: "大鯰",
  roots: "根の国",
  terminus: "海底駅",
};

export const MOON_SIGNS = "月の都";

/** What is stamped on a floor that is behind the learner. */
export const CLEARED_SIGNS: Record<ClimbFloor, string> = {
  fuji: "登頂",
  clouds: "踏破",
  river: "踏破",
  reef: "踏破",
  palace: "踏破",
  ship: "踏破",
  ruins: "踏破",
  deep: "踏破",
  volcano: "踏破",
  trench: "踏破",
  dragon: "踏破",
  catfish: "踏破",
  roots: "踏破",
  // There is nowhere left to go.
  terminus: "制覇",
};
