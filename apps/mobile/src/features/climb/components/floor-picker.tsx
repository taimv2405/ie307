import {
  type ClimbFloor,
  type ClimbResponse,
  getFloorBefore,
  getStation,
} from "@ie307/contracts";
import { ArrowDown, ArrowUp, Lock } from "lucide-react-native";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  Text as RNText,
  View,
} from "react-native";

import { BottomSheet } from "@/components/bottom-sheet";
import { CARD_FONT_FAMILY } from "@/components/name-card/papers";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import {
  canGoTo,
  getFloorState,
  getKnownFloors,
} from "@/lib/climb/climb-steps";
import { FLOOR_SIGNS } from "@/lib/climb/floor-names";
import { useCardFonts } from "@/lib/name-card/use-card-fonts";
import { cn } from "@/lib/utils";

import { FLOORS_DOWN } from "../map/bands";
import { DARK_INK, LIGHT_FLOORS, SKIES } from "../map/sky";
import { useMoveToFloor } from "../use-move-to-floor";

/** Rows are about this high, and a few stay in sight above the learner. */
const ROW_HEIGHT = 56;
const ROWS_ABOVE = 5;

type FloorPickerProps = {
  climb: ClimbResponse;
  onClose: () => void;
};

/** Every floor in the order of the map, to go up or down to in one step. */
export function FloorPicker({ climb, onClose }: FloorPickerProps) {
  const { t } = useTranslation();
  const hasFont = useCardFonts();
  const { moveTo, goingTo } = useMoveToFloor(climb, onClose);
  const known = getKnownFloors(climb);
  const floors = FLOORS_DOWN.filter((floor) => known.includes(floor));
  const hasSecrets = floors.length < FLOORS_DOWN.length;
  const deepest = floors[floors.length - 1];
  const myPlace = floors.indexOf(climb.floor);
  const isUnlocked = (floor: ClimbFloor) =>
    floor === climb.floor || canGoTo(climb, floor);

  function getStatus(floor: ClimbFloor): string {
    const visit = climb.floors.find((visited) => visited.floor === floor);
    const station = getStation(floor, visit?.points ?? 0);
    if (floor === climb.floor) return t("climb.state.current", { station });
    const state = getFloorState(climb, floor);
    return state === "next" || state === "locked"
      ? t("climb.floor.locked", {
          floor: t(`climb.floors.${getFloorBefore(floor) ?? "fuji"}`),
        })
      : t(`climb.state.${state}`, { station });
  }

  return (
    <BottomSheet
      title={t("climb.picker.title")}
      closeLabel={t("climb.picker.close")}
      onClose={onClose}
      startY={Math.max(0, myPlace - ROWS_ABOVE) * ROW_HEIGHT}
    >
      <Text className="text-sm font-semibold leading-5 text-muted-foreground">
        {t("climb.picker.hint")}
      </Text>
      <View>
        {floors.map((floor, index) => {
          const isHere = floor === climb.floor;
          const canGo = canGoTo(climb, floor);
          return (
            <FloorRow
              key={floor}
              testID={`pick-${floor}`}
              name={t(`climb.floors.${floor}`)}
              status={getStatus(floor)}
              isHere={isHere}
              onPress={
                canGo && goingTo === null ? () => moveTo(floor) : undefined
              }
              isLocked={!isHere && !canGo}
              lineAbove={
                index === 0
                  ? "none"
                  : isUnlocked(floor) && isUnlocked(floors[index - 1])
                    ? "open"
                    : "shut"
              }
              lineBelow={
                index === floors.length - 1
                  ? hasSecrets
                    ? "shut"
                    : "none"
                  : isUnlocked(floor) && isUnlocked(floors[index + 1])
                    ? "open"
                    : "shut"
              }
              sign={<Sign floor={floor} hasFont={hasFont} />}
              action={
                goingTo === floor ? (
                  <ActivityIndicator size="small" />
                ) : isHere ? (
                  <View className="rounded-full bg-primary px-3 py-1">
                    <Text className="text-xs font-extrabold text-primary-foreground">
                      {t("climb.map.you")}
                    </Text>
                  </View>
                ) : canGo ? (
                  <View className="h-9 w-9 items-center justify-center rounded-full bg-primary-container">
                    <Icon
                      as={index < myPlace ? ArrowUp : ArrowDown}
                      size={18}
                      className="text-primary-container-foreground"
                    />
                  </View>
                ) : null
              }
            />
          );
        })}
        {hasSecrets && (
          <FloorRow
            testID="pick-secret"
            name={t("climb.depths.name")}
            status={t("climb.depths.status", {
              floor: t(`climb.floors.${deepest}`),
            })}
            isHere={false}
            isLocked
            lineAbove="shut"
            lineBelow="none"
          />
        )}
      </View>
    </BottomSheet>
  );
}

function Sign({ floor, hasFont }: { floor: ClimbFloor; hasFont: boolean }) {
  const colors = SKIES[floor];
  return (
    <View
      className="h-10 w-10 items-center justify-center rounded-full"
      style={{ backgroundColor: colors[Math.floor((colors.length - 1) / 2)] }}
    >
      <RNText
        aria-hidden
        allowFontScaling={false}
        style={{
          fontFamily: hasFont ? CARD_FONT_FAMILY.brush : undefined,
          fontSize: 21,
          lineHeight: 28,
          color: LIGHT_FLOORS.includes(floor) ? DARK_INK : "#ffffff",
        }}
      >
        {FLOOR_SIGNS[floor][0]}
      </RNText>
    </View>
  );
}

/** The way to the next floor on the list: walked, still shut or not there. */
type Line = "open" | "shut" | "none";

const LINES: Record<Line, string> = {
  open: "bg-primary",
  shut: "bg-outline",
  none: "bg-transparent",
};

type FloorRowProps = {
  testID: string;
  name: string;
  status: string;
  isHere: boolean;
  isLocked: boolean;
  lineAbove: Line;
  lineBelow: Line;
  /** A lock without one. */
  sign?: ReactNode;
  action?: ReactNode;
  onPress?: () => void;
};

function FloorRow({
  testID,
  name,
  status,
  isHere,
  isLocked,
  lineAbove,
  lineBelow,
  sign,
  action,
  onPress,
}: FloorRowProps) {
  return (
    <Pressable
      role="button"
      testID={testID}
      aria-label={`${name}, ${status}`}
      aria-disabled={!onPress}
      aria-current={isHere || undefined}
      disabled={!onPress}
      onPress={onPress}
      className={cn(
        "min-h-14 flex-row items-center gap-3 rounded-2xl pr-2 active:bg-muted",
        isHere && "bg-muted",
        Platform.select({
          web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
        }),
      )}
    >
      <View className="w-14 items-center self-stretch">
        <View className={cn("w-1 flex-1", LINES[lineAbove])} />
        {isLocked ? (
          <View className="h-10 w-10 items-center justify-center rounded-full border-2 border-outline bg-card">
            <Icon as={Lock} size={16} className="text-muted-foreground" />
          </View>
        ) : (
          sign
        )}
        <View className={cn("w-1 flex-1", LINES[lineBelow])} />
      </View>
      <View className="min-w-0 flex-1 py-1.5">
        <Text
          numberOfLines={1}
          className={cn(
            "text-base font-extrabold leading-5",
            isLocked && "text-muted-foreground",
          )}
        >
          {name}
        </Text>
        <Text className="text-[13px] font-semibold leading-[18px] text-muted-foreground">
          {status}
        </Text>
      </View>
      {action}
    </Pressable>
  );
}
