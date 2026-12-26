import {
  CLIMB_RULES,
  CLIMB_STATIONS,
  type ClimbFloor,
  type ClimbResponse,
  getFloorsAfter,
  getStation,
} from "@ie307/contracts";
import { router } from "expo-router";
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Trophy,
} from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, View } from "react-native";
import Animated from "react-native-reanimated";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { getStationProgress } from "@/lib/climb/climb-steps";
import { useClimbPanelStore } from "@/lib/climb/panel-store";
import { LUCIAN_EASE, useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { useNextStep } from "../use-next-step";
import { ProgressBar } from "./progress-bar";

/** How far the button to hide the panel stands out above it. */
const HANDLE_ABOVE = 20;

const FOCUS_RING = Platform.select({
  web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
});

const slideUp = {
  from: { opacity: 0, transform: [{ translateY: 48 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }] },
};

type ClimbPanelProps = {
  climb: ClimbResponse;
  onOpenFloor: (floor: ClimbFloor) => void;
};

/** The panel below the map, or a small button to bring it back. */
export function ClimbPanel(props: ClimbPanelProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const isHidden = useClimbPanelStore((store) => store.isHidden);
  const { setHidden } = useClimbPanelStore((store) => store.actions);
  const { floor, points } = props.climb;
  const slide = {
    animationName: slideUp,
    animationDuration: ms(260),
    animationTimingFunction: LUCIAN_EASE,
  };

  if (isHidden) {
    const place = t("climb.panel.place", {
      floor: t(`climb.floors.${floor}`),
      station: getStation(floor, points),
    });
    return (
      <Animated.View
        style={[
          slide,
          { position: "absolute", bottom: 12, alignSelf: "center" },
        ]}
      >
        <Pressable
          role="button"
          testID="climb-show-panel"
          aria-label={`${t("climb.panel.show")}, ${place}`}
          aria-expanded={false}
          onPress={() => setHidden(false)}
          className={cn(
            "h-11 flex-row items-center gap-2 rounded-full border-2 border-outline bg-card px-4 active:opacity-80",
            FOCUS_RING,
          )}
          style={{ boxShadow: "0px 6px 16px rgba(10, 20, 45, 0.3)" }}
        >
          <Text numberOfLines={1} className="text-sm font-extrabold">
            {place}
          </Text>
          <Icon as={ChevronUp} size={18} className="text-primary" />
        </Pressable>
      </Animated.View>
    );
  }
  return (
    // Tall enough for the button that stands out above the panel; Android does
    // not pass on touches outside of a view.
    <Animated.View
      style={[
        slide,
        { marginTop: -28 - HANDLE_ABOVE, paddingTop: HANDLE_ABOVE },
        { pointerEvents: "box-none" },
      ]}
    >
      <Panel {...props} />
      <Pressable
        role="button"
        testID="climb-hide-panel"
        aria-label={t("climb.panel.hide")}
        aria-expanded
        hitSlop={8}
        onPress={() => setHidden(true)}
        className={cn(
          "absolute top-0 h-8 w-14 items-center justify-center self-center rounded-full border-2 border-outline bg-card active:opacity-80",
          FOCUS_RING,
        )}
      >
        <Icon as={ChevronDown} size={18} className="text-primary" />
      </Pressable>
    </Animated.View>
  );
}

/** Where the learner is, how far the next station is and how to get there. */
function Panel({ climb, onOpenFloor }: ClimbPanelProps) {
  const { t } = useTranslation();
  const next = useNextStep(climb, onOpenFloor);
  const { floor, points, week } = climb;
  const { station, part } = getStationProgress(floor, points);
  const floorName = t(`climb.floors.${floor}`);
  const progress = t("climb.panel.progress", {
    points,
    max: CLIMB_RULES[floor].points,
  });

  return (
    <View className="w-full max-w-xl gap-2.5 self-center rounded-t-[28px] bg-card px-5 pb-11 pt-4">
      <Pressable
        role="button"
        testID="climb-open-floor"
        aria-label={t("climb.panel.open", { floor: floorName })}
        onPress={() => onOpenFloor(floor)}
        className={cn(
          "flex-row items-center gap-1 rounded-xl active:opacity-70",
          FOCUS_RING,
        )}
      >
        <Text
          numberOfLines={1}
          className="shrink text-lg font-extrabold leading-6"
        >
          {t("climb.panel.place", { floor: floorName, station })}
        </Text>
        <Icon as={ChevronRight} size={19} className="text-muted-foreground" />
        <Text
          className="ml-auto text-sm font-extrabold text-primary"
          style={{ fontVariant: ["tabular-nums"] }}
        >
          {progress}
        </Text>
      </Pressable>

      <View className="flex-row items-center gap-2.5">
        <Text className="text-[13px] font-bold text-muted-foreground">
          {t("climb.panel.station", { station })}
        </Text>
        <ProgressBar part={part} label={progress} />
        <Text className="text-[13px] font-bold text-muted-foreground">
          {station + 1 >= CLIMB_STATIONS
            ? t(
                getFloorsAfter(floor).length > 0
                  ? "climb.panel.gate"
                  : "climb.panel.end",
              )
            : t("climb.panel.station", { station: station + 1 })}
        </Text>
      </View>

      <Text testID="climb-hint" className="text-[14.5px] font-bold leading-5">
        {next.hint}
      </Text>

      <View className="mt-0.5 flex-row gap-2.5">
        <Button
          testID="climb-next"
          size="lg"
          className="h-14 shrink grow sm:h-14"
          onPress={next.onPress}
        >
          <Icon as={next.icon} size={20} className="text-primary-foreground" />
          <Text className="text-[17px] font-extrabold">{next.label}</Text>
        </Button>
        <Pressable
          role="button"
          testID="climb-open-week"
          aria-label={
            week.rank === null
              ? t("climb.panel.weekLabel")
              : `${t("climb.panel.weekLabel")}, ${t("climb.panel.weekRank", { rank: week.rank })}`
          }
          onPress={() => router.push("/climb/week")}
          className={cn(
            "h-14 flex-row items-center gap-2 rounded-2xl border-2 border-outline bg-card px-4 active:opacity-75",
            FOCUS_RING,
          )}
        >
          <Icon as={Trophy} size={19} className="text-warm" />
          <Text className="text-base font-extrabold">
            {week.rank === null
              ? t("climb.panel.week")
              : t("climb.panel.weekRank", { rank: week.rank })}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
