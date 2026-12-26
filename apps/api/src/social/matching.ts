import {
  CITIES,
  type CityId,
  type InterestId,
  JLPT_LEVELS,
  type JlptLevel,
  MATCH_CONDITIONS,
  type MatchCondition,
  type MatchFilters,
  type MatchGoal,
} from "@ie307/contracts";

/** What the filters of others are checked against. */
export type MatchLearner = {
  level: JlptLevel;
  city: CityId | null;
  /** Counts for their own filters, but not for the filters of others. */
  hidesCity?: boolean;
  interests: readonly InterestId[];
  /** Null while it is unknown what they want to do, which fits any goal. */
  goals: readonly MatchGoal[] | null;
};

const COUNTRY_BY_CITY = new Map(CITIES.map(({ id, country }) => [id, country]));

export function getCountry(city: CityId | null) {
  return city && COUNTRY_BY_CITY.get(city);
}

function fitsPlace(
  place: MatchFilters["place"],
  me: MatchLearner,
  other: MatchLearner,
): boolean {
  if (place === "anywhere") return true;
  // Someone who hides where they live can't be promised to be nearby.
  if (other.city === null || other.hidesCity) return false;
  if (place === "japan") return getCountry(other.city) === "JP";
  if (place === "city") return other.city === me.city;
  if (place === "country") {
    return getCountry(other.city) === getCountry(me.city);
  }
  return getCountry(other.city) === place;
}

/** The conditions that the other learner does not meet. */
export function getMissed(
  filters: MatchFilters,
  me: MatchLearner,
  other: MatchLearner,
): MatchCondition[] {
  const fits: Record<MatchCondition, boolean> = {
    levels: filters.levels.length === 0 || filters.levels.includes(other.level),
    place: fitsPlace(filters.place, me, other),
    goal:
      filters.goal === "any" ||
      other.goals === null ||
      other.goals.includes(filters.goal),
    interests:
      filters.interests.length === 0 ||
      filters.interests.some((id) => other.interests.includes(id)),
  };
  return MATCH_CONDITIONS.filter((condition) => !fits[condition]);
}

/** One side only: a match needs both learners to accept each other. */
export function accepts(
  filters: MatchFilters,
  me: MatchLearner,
  other: MatchLearner,
): boolean {
  return getMissed(filters, me, other).length === 0;
}

/** How many levels away the nearest of the wanted ones is. */
function getLevelGap(wanted: readonly JlptLevel[], level: JlptLevel): number {
  if (wanted.length === 0) return 0;
  const index = JLPT_LEVELS.indexOf(level);
  return Math.min(
    ...wanted.map((other) => Math.abs(JLPT_LEVELS.indexOf(other) - index)),
  );
}

export type NearMiss = {
  id: number;
  learner: MatchLearner;
  missed: MatchCondition[];
  isSimulated: boolean;
  /** They have already said yes to this learner. */
  hasAgreed: boolean;
};

/**
 * Who to offer when nobody meets every condition. Another level is the first
 * thing to give in on, so anyone who only differs in that comes first.
 */
export function pickNearMiss(
  filters: MatchFilters,
  candidates: readonly NearMiss[],
): NearMiss | undefined {
  const getCosts = ({
    learner,
    missed,
    isSimulated,
    hasAgreed,
  }: NearMiss): number[] => [
    hasAgreed ? 0 : 1,
    missed.filter((condition) => condition !== "levels").length,
    isSimulated ? 1 : 0,
    getLevelGap(filters.levels, learner.level),
    Math.random(),
  ];

  return candidates
    .map((candidate) => ({ candidate, costs: getCosts(candidate) }))
    .sort((a, b) => {
      const differing = a.costs.findIndex((cost, i) => cost !== b.costs[i]);
      return differing < 0 ? 0 : a.costs[differing] - b.costs[differing];
    })[0]?.candidate;
}

/** The level that both can talk at. */
export function getEasierLevel(a: JlptLevel, b: JlptLevel): JlptLevel {
  return JLPT_LEVELS[Math.min(JLPT_LEVELS.indexOf(a), JLPT_LEVELS.indexOf(b))];
}
