import {
  CITIES,
  type CityId,
  type CityStamp,
  type CountryCode,
} from "@ie307/contracts";

/** Always open: where the app's learners are and where Japanese is spoken. */
const HOME_COUNTRIES: readonly CountryCode[] = ["JP", "VN"];

export type CountryPage = {
  country: CountryCode;
  cities: readonly CityId[];
  owned: number;
  isOpen: boolean;
};

/**
 * One page for each country. Those with stamps come first, then Japan and
 * Vietnam, then the rest of the world.
 */
export function groupCities(stamps: readonly CityStamp[]): CountryPage[] {
  const ownedCities = new Set(stamps.map((stamp) => stamp.city));
  const byCountry = new Map<CountryCode, CityId[]>();
  for (const { id, country } of CITIES) {
    byCountry.set(country, [...(byCountry.get(country) ?? []), id]);
  }

  const pages = [...byCountry].map(([country, ids]) => {
    const owned = ids.filter((id) => ownedCities.has(id));
    return {
      country,
      cities: [...owned, ...ids.filter((id) => !ownedCities.has(id))],
      owned: owned.length,
      isOpen: owned.length > 0 || HOME_COUNTRIES.includes(country),
    };
  });
  const getHomeRank = (country: CountryCode) => {
    const rank = HOME_COUNTRIES.indexOf(country);
    return rank === -1 ? HOME_COUNTRIES.length : rank;
  };
  return pages.sort(
    (a, b) =>
      b.owned - a.owned || getHomeRank(a.country) - getHomeRank(b.country),
  );
}
