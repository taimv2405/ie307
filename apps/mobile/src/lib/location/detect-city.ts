import type { CityId } from "@ie307/contracts";

import { findNearestCity } from "./cities";

const TIMEOUT_MS = 12_000;
const LAST_KNOWN_MAX_AGE_MS = 6 * 60 * 60 * 1000;

export type DetectCityFailure = "denied" | "unavailable" | "unknownPlace";

export type DetectCityResult =
  { city: CityId } | { city: null; reason: DetectCityFailure };

function rejectAfter(ms: number) {
  return new Promise<never>((_resolve, reject) => {
    setTimeout(() => reject(new Error("Timed out")), ms);
  });
}

/** Turns the device's rough position into a city, without sending it anywhere. */
export async function detectCity(): Promise<DetectCityResult> {
  try {
    // Loaded on demand: importing it throws in an app that was built before
    // expo-location was added.
    const Location = await import("expo-location");

    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) {
      return { city: null, reason: "denied" };
    }

    const position =
      (await Location.getLastKnownPositionAsync({
        maxAge: LAST_KNOWN_MAX_AGE_MS,
      }).catch(() => null)) ??
      (await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }),
        rejectAfter(TIMEOUT_MS),
      ]));

    const city = findNearestCity({
      lat: position.coords.latitude,
      lon: position.coords.longitude,
    });
    return city ? { city } : { city: null, reason: "unknownPlace" };
  } catch {
    return { city: null, reason: "unavailable" };
  }
}
