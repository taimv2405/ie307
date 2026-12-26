import type { ProfileLook } from "@ie307/contracts";

import { getSeasonOf, getShownSeason } from "./season";

const LOOK: ProfileLook = {
  picture: "photo",
  drawing: null,
  frame: null,
  cover: null,
  card: null,
  season: null,
};

describe("getSeasonOf", () => {
  it.each([
    [1, "yuki"],
    [2, "yuki"],
    [3, "sakura"],
    [5, "sakura"],
    [6, "hotaru"],
    [8, "hotaru"],
    [9, "momiji"],
    [11, "momiji"],
    [12, "yuki"],
  ])("knows month %i as %s", (month, season) => {
    expect(getSeasonOf(new Date(2026, month - 1, 15))).toBe(season);
  });
});

describe("getShownSeason", () => {
  const spring = new Date(2026, 3, 1);

  it("shows nothing until the learner picks a season", () => {
    expect(getShownSeason(null, spring)).toBeNull();
    expect(getShownSeason(LOOK, spring)).toBeNull();
  });

  it("follows the calendar only when asked to", () => {
    expect(getShownSeason({ ...LOOK, season: "auto" }, spring)).toBe("sakura");
    expect(getShownSeason({ ...LOOK, season: "yuki" }, spring)).toBe("yuki");
  });
});
