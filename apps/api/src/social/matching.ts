import {
  CITIES,
  type CityId,
  type InterestId,
  JLPT_LEVELS,
  type JlptLevel,
  type MatchFilters,
  type MatchGoal,
} from "@ie307/contracts";

/** What the filters of others are checked against. */
export type MatchLearner = {
  level: JlptLevel;
  city: CityId | null;
  interests: readonly InterestId[];
  /** Null while it is unknown what they want to do, which fits any goal. */
  goals: readonly MatchGoal[] | null;
};

const COUNTRY_BY_CITY = new Map(CITIES.map(({ id, country }) => [id, country]));

function getCountry(city: CityId | null) {
  return city && COUNTRY_BY_CITY.get(city);
}

function fitsPlace(
  place: MatchFilters["place"],
  me: MatchLearner,
  other: MatchLearner,
): boolean {
  if (place === "anywhere") return true;
  // Someone who hides where they live can't be promised to be nearby.
  if (other.city === null) return false;
  if (place === "japan") return getCountry(other.city) === "JP";
  if (place === "city") return other.city === me.city;
  return getCountry(other.city) === getCountry(me.city);
}

/** One side only: a match needs both learners to accept each other. */
export function accepts(
  filters: MatchFilters,
  me: MatchLearner,
  other: MatchLearner,
): boolean {
  return (
    (filters.levels.length === 0 || filters.levels.includes(other.level)) &&
    fitsPlace(filters.place, me, other) &&
    (filters.goal === "any" ||
      other.goals === null ||
      other.goals.includes(filters.goal)) &&
    (filters.interests.length === 0 ||
      filters.interests.some((id) => other.interests.includes(id)))
  );
}

/** The level that both can talk at. */
export function getEasierLevel(a: JlptLevel, b: JlptLevel): JlptLevel {
  return JLPT_LEVELS[Math.min(JLPT_LEVELS.indexOf(a), JLPT_LEVELS.indexOf(b))];
}
