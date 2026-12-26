import { CITIES, type City, type CityId, COUNTRIES } from "@ie307/contracts";

import type { AppLanguage } from "@/lib/i18n";
import { toSearchText } from "@/lib/search-text";

const EARTH_RADIUS_KM = 6371;
/** Further than this, naming the nearest listed city would be misleading. */
const NEARBY_KM = 120;
/**
 * How far these cities stretch past their centre. Without it, a learner in
 * Thủ Đức would be placed in Biên Hòa, whose centre is closer.
 */
const CITY_REACH_KM: Partial<Record<CityId, number>> = {
  hanoi: 12,
  hochiminh: 12,
};

export type Coordinates = { lat: number; lon: number };

const CITY_BY_ID = new Map(CITIES.map((city) => [city.id, city]));

export function getCity(id: CityId): City {
  return CITY_BY_ID.get(id)!;
}

export function getCityName(id: CityId, language: AppLanguage) {
  const city = getCity(id);
  const country = COUNTRIES[city.country][language];
  const name = city.name[language];
  return {
    name,
    country,
    full: name === country ? name : `${name}, ${country}`,
  };
}

function getDistanceKm(a: Coordinates, b: Coordinates) {
  const toRadians = Math.PI / 180;
  const halfLat = ((b.lat - a.lat) * toRadians) / 2;
  const halfLon = ((b.lon - a.lon) * toRadians) / 2;
  const h =
    Math.sin(halfLat) ** 2 +
    Math.cos(a.lat * toRadians) *
      Math.cos(b.lat * toRadians) *
      Math.sin(halfLon) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** Rounded, because it is measured between city centres. */
export function getCityDistanceKm(a: CityId, b: CityId) {
  const km = getDistanceKm(getCity(a), getCity(b));
  return km < 100 ? Math.round(km) : Math.round(km / 10) * 10;
}

export function findNearestCity(position: Coordinates): CityId | null {
  let nearest: CityId | null = null;
  let nearestKm = NEARBY_KM;
  for (const city of CITIES) {
    const km = getDistanceKm(position, city) - (CITY_REACH_KM[city.id] ?? 0);
    if (km < nearestKm) {
      nearest = city.id;
      nearestKm = km;
    }
  }
  return nearest;
}

export function searchCities(query: string): readonly City[] {
  const wanted = toSearchText(query);
  if (!wanted) {
    return CITIES;
  }
  return CITIES.filter(({ name, country }) =>
    toSearchText(
      [name.vi, name.en, COUNTRIES[country].vi, COUNTRIES[country].en].join(
        " ",
      ),
    ).includes(wanted),
  );
}
