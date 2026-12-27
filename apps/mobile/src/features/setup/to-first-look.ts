import type { Drawing, ProfileLook } from "@ie307/contracts";

/** Only the picture; the rest is for the look studio. */
export function toFirstLook(drawing: Drawing): ProfileLook {
  return {
    picture: "drawing",
    drawing,
    frame: null,
    cover: null,
    card: null,
    season: null,
  };
}
