import {
  CITIES,
  type CityId,
  COUNTRIES,
  type CountryCode,
  type MatchPlace,
} from "@ie307/contracts";

import { getCity } from "@/lib/location/cities";

import {
  type Camera,
  fitCamera,
  getMiddle,
  type Place,
  type Size,
} from "./projection";

/** Room for the avatars around the outermost places. */
const PADDING = 44;
/** Any closer, and the coast turns into blocks. */
const CLOSEST = 2200;
/** Too far from the rest of their country to always have them on its map. */
const REMOTE_CITIES: readonly CityId[] = ["naha", "honolulu"];
/** The globe looks best from a little north, but not from the pole. */
const MAX_TILT = 26;
/** Where most learners of this app are. */
const DEFAULT_MIDDLE: Place = { lat: 20, lon: 118 };

/** The map of one area. The key changes whenever it has to be drawn anew. */
export type MapView = {
  key: string;
  camera: Camera;
  highlight: CountryCode | null;
};

/** The part of the screen that the world has for itself. */
export type Stage = Size & {
  /** Below the title and the round buttons. */
  top: number;
  bottom: number;
  /** Where the camera looks: everything is measured from here. */
  middle: number;
};

const TITLE_HEIGHT = 74;
/** The panel below has round corners that lie on top of the map. */
export const PANEL_OVERLAP = 26;
const EDGE = 8;

export function getStage(
  { width, height }: Size,
  /** The part under the status bar. */
  inset: number,
): Stage {
  const top = inset + TITLE_HEIGHT;
  const bottom = Math.max(top + 1, height - PANEL_OVERLAP - EDGE);
  return { width, height, top, bottom, middle: (top + bottom) / 2 };
}

const getRoom = ({ width, top, bottom }: Stage): Size => ({
  width,
  height: bottom - top,
});

export function getGlobeRadius(stage: Stage) {
  const { width, height } = getRoom(stage);
  return Math.min(width * 0.44, height * 0.52, 260);
}

export function getGlobeCamera(stage: Stage, places: readonly Place[]): Camera {
  const { lat, lon } = places.length > 0 ? getMiddle(places) : DEFAULT_MIDDLE;
  return {
    lat: Math.min(MAX_TILT, Math.max(-MAX_TILT, lat)),
    lon,
    radius: getGlobeRadius(stage),
  };
}

function isCountry(place: MatchPlace): place is CountryCode {
  return place in COUNTRIES;
}

/** The country that a place filter is about, or null for the whole world. */
export function getPlaceCountry(
  place: MatchPlace,
  myCity: CityId | null,
): CountryCode | null {
  if (isCountry(place)) return place;
  if (place === "japan") return "JP";
  if (place === "anywhere" || !myCity) return null;
  return getCity(myCity).country;
}

/** The filter for a country, by the name the learner knows it under. */
export function toMatchPlace(
  country: CountryCode,
  myCity: CityId | null,
): MatchPlace {
  if (country === "JP") return "japan";
  if (myCity && getCity(myCity).country === country) return "country";
  return country;
}

const getLimits = (stage: Stage, padding = PADDING) => ({
  // On a small phone, room for the avatars would leave none for the map.
  padding: Math.min(padding, getRoom(stage).height * 0.26),
  minRadius: getGlobeRadius(stage),
  maxRadius: CLOSEST,
});

const toSizeKey = ({ width, height }: Stage) =>
  `${Math.round(width)}x${Math.round(height)}`;

export function getPlaceView(
  place: MatchPlace,
  myCity: CityId | null,
  /** Where someone is, so that nobody is left out of the map. */
  peopleCities: readonly CityId[],
  stage: Stage,
): MapView | null {
  const country = getPlaceCountry(place, myCity);
  if (!country) return null;
  const isMyCity = place === "city" && myCity !== null;
  const remote = REMOTE_CITIES.filter(
    (id) => peopleCities.includes(id) && getCity(id).country === country,
  );
  const places = isMyCity
    ? [getCity(myCity)]
    : CITIES.filter(
        ({ id, country: home }) =>
          home === country &&
          (!REMOTE_CITIES.includes(id) || remote.includes(id)),
      );
  return {
    key: `${[isMyCity ? myCity : country, ...remote].join("+")}:${toSizeKey(stage)}`,
    camera: fitCamera(places, getRoom(stage), getLimits(stage)),
    highlight: country,
  };
}

/** Both learners on one map. */
export function getPairView(
  mine: CityId,
  theirs: CityId,
  stage: Stage,
): MapView {
  return {
    key: `${mine}-${theirs}:${toSizeKey(stage)}`,
    camera: fitCamera(
      [getCity(mine), getCity(theirs)],
      getRoom(stage),
      // These two avatars are larger.
      getLimits(stage, PADDING + 16),
    ),
    highlight: null,
  };
}
