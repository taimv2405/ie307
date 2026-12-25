// Lucian UX/UI Prompt #305 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#305

import {
  isMatchConditionSet,
  JLPT_LEVELS,
  MATCH_CONDITIONS,
  MATCH_GOALS,
  MATCH_PLACES,
  type MatchCondition,
  type MatchFilters,
  type MatchPlace,
} from "@ie307/contracts";
import { MapPin, X } from "lucide-react-native";
import { type ReactNode, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  View,
} from "react-native";
import Animated from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { CitySheet } from "@/components/city-sheet";
import { InterestChips } from "@/components/interest-chips";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useAuthStore, useAuthUser } from "@/lib/auth";
import { toAppLanguage } from "@/lib/i18n";
import { getCityName } from "@/lib/location/cities";
import { useMotionMs } from "@/lib/motion";
import { isNearMe, useMatchFiltersActions } from "@/lib/social/match-filters";
import { cn } from "@/lib/utils";

import { useFilterLabels } from "../use-filter-labels";
import { CONDITION_ICONS } from "./match-filter-tiles";

const WEB_FOCUS_RING = Platform.select({
  web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
});

const rollIn = {
  from: { opacity: 0, transform: [{ translateY: 12 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }] },
};

type MatchFilterSheetProps = {
  /** The condition to start at, or null while the sheet is closed. */
  openAt: MatchCondition | null;
  filters: MatchFilters;
  /** How many learners fit, or null while that is unknown. */
  fitCount: number | null;
  onClose: () => void;
};

export function MatchFilterSheet({
  openAt,
  onClose,
  ...props
}: MatchFilterSheetProps) {
  const { t } = useTranslation();

  return (
    <Modal
      visible={openAt !== null}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/50">
        <Pressable
          aria-label={t("social.match.filters.close")}
          onPress={onClose}
          className="min-h-[10%] flex-1"
        />
        <View className="max-h-[90%] w-full max-w-xl self-center rounded-t-[30px] border-t-2 border-outline bg-card">
          <SafeAreaView edges={["bottom"]} style={{ flexShrink: 1 }}>
            {openAt && (
              <FilterForm openAt={openAt} onClose={onClose} {...props} />
            )}
          </SafeAreaView>
        </View>
      </View>
    </Modal>
  );
}

/** Changes apply right away, so the count and the orbit always agree. */
function FilterForm({
  openAt,
  filters,
  fitCount,
  onClose,
}: MatchFilterSheetProps & { openAt: MatchCondition }) {
  const { t, i18n } = useTranslation();
  const ms = useMotionMs();
  const { change, reset } = useMatchFiltersActions();
  const { getName } = useFilterLabels();
  const city = useAuthUser()?.city ?? null;
  const scrollRef = useRef<ScrollViewInstance>(null);
  /** The place picked before the learner's city is known, or null. */
  const [wantedPlace, setWantedPlace] = useState<MatchPlace | null>(null);
  const [choosingCity, setChoosingCity] = useState(false);

  const hasFilters = MATCH_CONDITIONS.some((condition) =>
    isMatchConditionSet(filters, condition),
  );

  function pickPlace(place: MatchPlace) {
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

  const showLabel =
    fitCount === null
      ? t("social.match.filters.done")
      : fitCount === 0
        ? t("social.match.filters.showNobody")
        : t("social.match.filters.show", { count: fitCount });

  const renderSection = (
    condition: MatchCondition,
    children: ReactNode,
    hint?: string,
  ) => (
    <View
      className="gap-2.5"
      onLayout={({ nativeEvent: { layout } }) => {
        if (condition === openAt) {
          scrollRef.current?.scrollTo({ y: layout.y - 8, animated: false });
        }
      }}
    >
      <View>
        <View className="flex-row items-center gap-2">
          <Icon
            as={CONDITION_ICONS[condition]}
            size={16}
            strokeWidth={2.5}
            className="text-primary"
          />
          <Text role="heading" className="text-[15px] font-black">
            {getName(condition)}
          </Text>
        </View>
        {hint && (
          <Text className="text-xs font-semibold text-muted-foreground">
            {hint}
          </Text>
        )}
      </View>
      {children}
    </View>
  );

  return (
    <>
      <View className="flex-row items-center gap-2 px-5 pb-3 pt-4">
        <Text role="heading" className="flex-1 text-xl font-black">
          {t("social.match.filters.title")}
        </Text>
        {hasFilters && (
          <Button
            testID="match-filter-reset"
            variant="ghost"
            size="sm"
            onPress={reset}
          >
            <Text className="text-primary">
              {t("social.match.filters.reset")}
            </Text>
          </Button>
        )}
        <Pressable
          role="button"
          testID="match-filter-close"
          aria-label={t("social.match.filters.close")}
          onPress={onClose}
          className={cn(
            "h-10 w-10 items-center justify-center rounded-full bg-muted active:opacity-75",
            WEB_FOCUS_RING,
          )}
        >
          <Icon as={X} size={18} />
        </Pressable>
      </View>

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        style={{ flexShrink: 1 }}
        contentContainerClassName="gap-6 px-5 pb-5"
      >
        {renderSection(
          "levels",
          <View
            role="group"
            aria-label={getName("levels")}
            className="flex-row gap-2"
          >
            {JLPT_LEVELS.map((level) => (
              <Option
                key={level}
                kind="checkbox"
                testID={`match-level-${level}`}
                label={level}
                isPicked={filters.levels.includes(level)}
                onPress={() =>
                  change({
                    // Kept in order, however they were picked.
                    levels: JLPT_LEVELS.filter(
                      (item) =>
                        filters.levels.includes(item) !== (item === level),
                    ),
                  })
                }
              />
            ))}
          </View>,
          t("social.match.filters.levels.hint"),
        )}

        {renderSection(
          "place",
          <>
            <OptionGrid
              label={getName("place")}
              prefix="match-place"
              options={MATCH_PLACES}
              value={filters.place}
              getLabel={(place) => t(`social.match.filters.place.${place}`)}
              onPick={pickPlace}
            />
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
                      place: getCityName(
                        city,
                        toAppLanguage(i18n.resolvedLanguage),
                      ).full,
                    })
                  : t("social.place.add")}
              </Text>
              {city && (
                <Text className="text-[13px] font-extrabold text-primary">
                  {t("social.match.filters.changeCity")}
                </Text>
              )}
            </Pressable>
          </>,
        )}

        {renderSection(
          "goal",
          <OptionGrid
            label={getName("goal")}
            prefix="match-goal"
            options={MATCH_GOALS}
            value={filters.goal}
            getLabel={(goal) => t(`social.match.filters.goal.${goal}`)}
            onPick={(goal) => change({ goal })}
          />,
        )}

        {renderSection(
          "interests",
          <InterestChips
            label={getName("interests")}
            value={filters.interests}
            onChange={(interests) => change({ interests })}
          />,
          t("social.match.filters.interests.hint"),
        )}
      </ScrollView>

      <View className="border-t-2 border-outline px-5 pb-4 pt-3">
        <Button
          testID="match-filter-show"
          variant={fitCount === 0 ? "secondary" : "default"}
          onPress={onClose}
          className="h-[52px] sm:h-[52px]"
        >
          <Animated.View
            key={showLabel}
            style={{
              animationName: rollIn,
              animationDuration: ms(300),
              animationTimingFunction: "ease-out",
            }}
          >
            <Text accessibilityLiveRegion="polite">{showLabel}</Text>
          </Animated.View>
        </Button>
      </View>

      <CitySheet visible={choosingCity} onClose={closeCitySheet} />
    </>
  );
}

type OptionGridProps<T extends string> = {
  label: string;
  prefix: string;
  options: readonly T[];
  value: T;
  getLabel: (option: T) => string;
  onPick: (option: T) => void;
};

function OptionGrid<T extends string>({
  label,
  prefix,
  options,
  value,
  getLabel,
  onPick,
}: OptionGridProps<T>) {
  return (
    <View role="radiogroup" aria-label={label} className="gap-2">
      {[options.slice(0, 2), options.slice(2)].map((row) => (
        <View key={row[0]} className="flex-row gap-2">
          {row.map((option) => (
            <Option
              key={option}
              kind="radio"
              testID={`${prefix}-${option}`}
              label={getLabel(option)}
              isPicked={option === value}
              onPress={() => onPick(option)}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

type OptionProps = {
  kind: "radio" | "checkbox";
  testID: string;
  label: string;
  isPicked: boolean;
  onPress: () => void;
};

function Option({ kind, testID, label, isPicked, onPress }: OptionProps) {
  return (
    <Pressable
      role={kind}
      testID={testID}
      aria-checked={isPicked}
      onPress={onPress}
      className={cn(
        "h-11 min-w-0 flex-1 items-center justify-center rounded-2xl border-2 px-2 active:opacity-75",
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
        {label}
      </Text>
    </Pressable>
  );
}
