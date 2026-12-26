import type { ProfileLook, Season } from "@ie307/contracts";

/** Seasons as people in Japan speak of them: March brings the blossoms. */
export function getSeasonOf(date: Date): Season {
  const month = date.getMonth() + 1;
  if (month >= 3 && month <= 5) return "sakura";
  if (month >= 6 && month <= 8) return "hotaru";
  if (month >= 9 && month <= 11) return "momiji";
  return "yuki";
}

export function getShownSeason(
  look: ProfileLook | null,
  today = new Date(),
): Season | null {
  const season = look?.season ?? null;
  return season === "auto" ? getSeasonOf(today) : season;
}
