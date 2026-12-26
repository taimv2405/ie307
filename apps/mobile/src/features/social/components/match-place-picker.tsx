import {
  type CountryCode,
  MATCH_PLACES,
  type MatchPlace,
} from "@ie307/contracts";
import { MapPin } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, View } from "react-native";
import { unique } from "remeda";

import { CitySheet } from "@/components/city-sheet";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useAuthStore, useAuthUser } from "@/lib/auth";
import { toAppLanguage } from "@/lib/i18n";
import { getCity, getCityName } from "@/lib/location/cities";
import { isNearMe, useMatchFiltersActions } from "@/lib/social/match-filters";
import { cn } from "@/lib/utils";

import { useFilterLabels } from "../use-filter-labels";

const WEB_FOCUS_RING = Platform.select({
  web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
});

type MatchPlacePickerProps = {
  value: MatchPlace;
  /** Where learners are online right now. */
  countries: readonly CountryCode[];
};

/** Applies right away, so that the map goes there while one is choosing. */
export function MatchPlacePicker({ value, countries }: MatchPlacePickerProps) {
  const { t, i18n } = useTranslation();
  const { change } = useMatchFiltersActions();
  const { getName, getPlace } = useFilterLabels();
  const city = useAuthUser()?.city ?? null;
  /** The place picked before the learner's city is known, or null. */
  const [wantedPlace, setWantedPlace] = useState<MatchPlace | null>(null);
  const [choosingCity, setChoosingCity] = useState(false);

  const places = unique<MatchPlace[]>([
    ...MATCH_PLACES,
    ...countries.filter(
      (country) =>
        // These two already have a name of their own.
        country !== "JP" && country !== (city && getCity(city).country),
    ),
    value,
  ]);

  function pick(place: MatchPlace) {
    if (isNearMe(place) && city === null) {
      setWantedPlace(place);
      setChoosingCity(true);
    } else {
      change({ place });
    }
  }

  function closeCitySheet() {
    setChoosingCity(false);
    setWantedPlace(null);
    if (wantedPlace && useAuthStore.getState().user?.city) {
      change({ place: wantedPlace });
    }
  }

  return (
    <>
      <View
        role="radiogroup"
        aria-label={getName("place")}
        className="flex-row flex-wrap gap-2"
      >
        {places.map((place) => {
          const isPicked = place === value;
          return (
            <Pressable
              key={place}
              role="radio"
              testID={`match-place-${place}`}
              aria-checked={isPicked}
              onPress={() => pick(place)}
              className={cn(
                "h-11 items-center justify-center rounded-full border-2 px-3.5 active:opacity-75",
                isPicked
                  ? "border-primary bg-primary-container"
                  : "border-outline bg-background",
                WEB_FOCUS_RING,
              )}
            >
              <Text
                numberOfLines={1}
                className={cn(
                  "text-[13px] font-bold",
                  isPicked && "font-black text-primary-container-foreground",
                )}
              >
                {getPlace(place)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Pressable
        role="button"
        testID="match-my-city"
        onPress={() => setChoosingCity(true)}
        className={cn(
          "min-h-11 flex-row items-center gap-2 rounded-2xl bg-muted px-3.5 active:opacity-75",
          WEB_FOCUS_RING,
        )}
      >
        <Icon as={MapPin} size={15} className="text-primary" />
        <Text
          numberOfLines={1}
          className="min-w-0 flex-1 text-[13px] font-semibold"
        >
          {city
            ? t("social.match.filters.myCity", {
                place: getCityName(city, toAppLanguage(i18n.resolvedLanguage))
                  .full,
              })
            : t("social.place.add")}
        </Text>
        {city && (
          <Text className="text-[13px] font-extrabold text-primary">
            {t("social.match.filters.changeCity")}
          </Text>
        )}
      </Pressable>
      <CitySheet visible={choosingCity} onClose={closeCitySheet} />
    </>
  );
}
