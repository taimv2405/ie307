import type { ClimbFloor } from "@ie307/contracts";

/** In the brush font, which only has these and a few hundred other signs. */
export const FLOOR_SIGNS: Record<ClimbFloor, string> = {
  fuji: "富士山",
  clouds: "雲海",
  river: "天の川",
  reef: "珊瑚の海",
  palace: "竜宮城",
};

export const MOON_SIGNS = "月の都";

/** What is stamped on a floor that is behind the learner. */
export const CLEARED_SIGNS: Record<ClimbFloor, string> = {
  fuji: "登頂",
  clouds: "踏破",
  river: "踏破",
  reef: "踏破",
  palace: "踏破",
};
