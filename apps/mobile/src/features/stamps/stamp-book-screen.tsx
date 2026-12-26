import {
  CITIES,
  type CityId,
  type CityStamp,
  COUNTRIES,
  type CountryCode,
} from "@ie307/contracts";
import { router, Stack } from "expo-router";
import { ChevronDown } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FlatList,
  Platform,
  Pressable,
  useWindowDimensions,
  View,
} from "react-native";

import { ErrorState } from "@/components/error-state";
import { LoadingState } from "@/components/loading-state";
import { ScreenContainer } from "@/components/screen-container";
import {
  CityStamp as StampArt,
  toStampDate,
} from "@/components/stamps/city-stamp";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { toAppLanguage } from "@/lib/i18n";
import { getCityName } from "@/lib/location/cities";
import { useCardFonts } from "@/lib/name-card/use-card-fonts";
import { useStampBook } from "@/lib/stamps/use-stamp-book";
import { cn } from "@/lib/utils";

import { type CountryPage, groupCities } from "./group-cities";
import { StampSheet } from "./stamp-sheet";

const COLUMNS = 3;
const MAX_WIDTH = 576;
/** The padding around a page and inside its card. */
const SIDES = 32 + 24;
const GAP = 8;
const MISSING = { light: "#8f879d", dark: "#8d86a0" };

/** Every city on the map, with a stamp where the learner knows someone. */
export function StampBookScreen() {
  const { t } = useTranslation();
  const query = useStampBook();
  const [openCity, setOpenCity] = useState<CityId | null>(null);
  const stamps = query.data?.stamps ?? [];
  const [toggled, setToggled] = useState<ReadonlySet<CountryCode>>(new Set());

  function toggle(country: CountryCode) {
    setToggled((current) => {
      const next = new Set(current);
      if (!next.delete(country)) next.add(country);
      return next;
    });
  }

  return (
    <ScreenContainer>
      <Stack.Title>{t("stamps.title")}</Stack.Title>
      {query.isPending ? (
        <LoadingState />
      ) : query.data === undefined ? (
        <ErrorState
          title={t("sync.error.title")}
          body={t("sync.error.body")}
          retryLabel={t("sync.error.retry")}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <FlatList
          data={groupCities(stamps)}
          keyExtractor={(page) => page.country}
          extraData={[stamps, toggled]}
          initialNumToRender={4}
          className="w-full max-w-xl flex-1 self-center"
          contentContainerClassName="gap-3 px-4 pb-10 pt-1"
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View className="gap-2 pb-1">
              <View className="flex-row items-baseline gap-2">
                <Text
                  testID="stamps-count"
                  style={{ fontVariant: ["tabular-nums"] }}
                  className="text-4xl font-black text-primary"
                >
                  {stamps.length}
                </Text>
                <Text className="text-base font-bold text-muted-foreground">
                  {t("stamps.of", { total: CITIES.length })}
                </Text>
              </View>
              <Text className="text-sm font-semibold leading-5 text-muted-foreground">
                {t("stamps.how")}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Page
              page={item}
              stamps={stamps}
              isOpen={item.isOpen !== toggled.has(item.country)}
              onToggle={() => toggle(item.country)}
              onOpenCity={setOpenCity}
            />
          )}
        />
      )}
      {openCity && (
        <StampSheet
          city={openCity}
          stamp={stamps.find((stamp) => stamp.city === openCity)}
          onClose={() => setOpenCity(null)}
          onFind={() => {
            setOpenCity(null);
            router.navigate("/match");
          }}
        />
      )}
    </ScreenContainer>
  );
}

type PageProps = {
  page: CountryPage;
  stamps: readonly CityStamp[];
  isOpen: boolean;
  onToggle: () => void;
  onOpenCity: (city: CityId) => void;
};

function Page({ page, stamps, isOpen, onToggle, onOpenCity }: PageProps) {
  const { t, i18n } = useTranslation();
  const language = toAppLanguage(i18n.resolvedLanguage);
  const { width } = useWindowDimensions();
  const isDark = useColorScheme().colorScheme === "dark";
  const hasFont = useCardFonts();
  const tile = Math.floor(
    (Math.min(width, MAX_WIDTH) - SIDES - GAP * (COLUMNS - 1)) / COLUMNS,
  );
  const country = COUNTRIES[page.country][language];

  return (
    <View className="rounded-3xl border-2 border-outline bg-card p-2.5">
      <Pressable
        role="button"
        testID={`stamps-country-${page.country}`}
        aria-expanded={isOpen}
        aria-label={`${country}, ${t("stamps.progress", { owned: page.owned, total: page.cities.length })}`}
        onPress={onToggle}
        className="min-h-11 flex-row items-center gap-2 rounded-2xl px-2 active:opacity-75 web:outline-none web:focus-visible:ring-[3px] web:focus-visible:ring-ring/60"
      >
        <Text className="min-w-0 flex-1 text-base font-black" numberOfLines={1}>
          {country}
        </Text>
        <Text
          style={{ fontVariant: ["tabular-nums"] }}
          className={cn(
            "text-sm font-extrabold",
            page.owned > 0 ? "text-primary" : "text-muted-foreground",
          )}
        >
          {page.owned}/{page.cities.length}
        </Text>
        <View style={{ transform: [{ rotate: isOpen ? "180deg" : "0deg" }] }}>
          <Icon as={ChevronDown} size={18} className="text-muted-foreground" />
        </View>
      </Pressable>
      {isOpen && (
        <View
          className="flex-row flex-wrap pt-1.5"
          style={{ gap: GAP, justifyContent: "flex-start" }}
        >
          {page.cities.map((city) => {
            const stamp = stamps.find((item) => item.city === city);
            const { name } = getCityName(city, language);
            return (
              <Pressable
                key={city}
                role="button"
                testID={`stamp-${city}`}
                aria-label={`${name}, ${t(stamp ? "stamps.owned" : "stamps.missing")}`}
                onPress={() => onOpenCity(city)}
                style={{ width: tile }}
                className={cn(
                  "items-center gap-1 rounded-2xl py-2 active:bg-muted",
                  Platform.select({
                    web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
                  }),
                )}
              >
                <StampArt
                  city={city}
                  size={Math.min(tile - 12, 108)}
                  date={stamp && toStampDate(stamp.stampedAt)}
                  isPaperDark={isDark}
                  missingColor={
                    stamp ? undefined : MISSING[isDark ? "dark" : "light"]
                  }
                  hasFont={hasFont}
                />
                <Text
                  numberOfLines={1}
                  className={cn(
                    "text-xs font-bold",
                    !stamp && "text-muted-foreground",
                  )}
                >
                  {name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}
