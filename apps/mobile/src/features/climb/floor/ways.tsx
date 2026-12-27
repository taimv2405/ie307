import type { ClimbFloor, ClimbResponse } from "@ie307/contracts";
import { ArrowDown, ArrowUp, Check, MapPin } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  Text as RNText,
  View,
} from "react-native";
import Svg from "react-native-svg";

import { CARD_FONT_FAMILY } from "@/components/name-card/papers";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { getFloorState } from "@/lib/climb/climb-steps";
import { FLOOR_SIGNS } from "@/lib/climb/floor-names";
import { cn } from "@/lib/utils";

import { getBandTop } from "../map/bands";
import { Scene, SceneFront } from "../map/scenes";
import { MAP_WIDTH } from "../map/trails";

/** The corner of the scenery that is on the card. */
const VIEW: Record<ClimbFloor, { x: number; y: number }> = {
  fuji: { x: 110, y: 40 },
  clouds: { x: 172, y: 196 },
  river: { x: 86, y: 190 },
  reef: { x: 0, y: 376 },
  palace: { x: 86, y: 400 },
  ship: { x: 160, y: 338 },
  ruins: { x: 88, y: 552 },
  deep: { x: 0, y: 416 },
  volcano: { x: 172, y: 336 },
  trench: { x: 88, y: 452 },
  dragon: { x: 110, y: 430 },
  catfish: { x: 88, y: 424 },
  roots: { x: 88, y: 590 },
  terminus: { x: 96, y: 520 },
};
const CARD_HEIGHT = 148;

type WaysProps = {
  climb: ClimbResponse;
  floors: readonly ClimbFloor[];
  goingTo: ClimbFloor | null;
  hasFont: boolean;
  onGo: (floor: ClimbFloor) => void;
};

/** The floors behind an open gate. */
export function Ways({ climb, floors, goingTo, hasFont, onGo }: WaysProps) {
  return (
    <View className="flex-row gap-3">
      {floors.map((floor) => (
        <WayCard
          key={floor}
          climb={climb}
          floor={floor}
          isWide={floors.length === 1}
          isGoing={goingTo === floor}
          isDisabled={goingTo !== null}
          hasFont={hasFont}
          onGo={() => onGo(floor)}
        />
      ))}
    </View>
  );
}

type WayCardProps = {
  climb: ClimbResponse;
  floor: ClimbFloor;
  isWide: boolean;
  isGoing: boolean;
  isDisabled: boolean;
  hasFont: boolean;
  onGo: () => void;
};

function WayCard({
  climb,
  floor,
  isWide,
  isGoing,
  isDisabled,
  hasFont,
  onGo,
}: WayCardProps) {
  const { t } = useTranslation();
  const state = getFloorState(climb, floor);
  const isHere = climb.floor === floor;
  const isUp = getBandTop(floor) < getBandTop("fuji");
  const canGo = !isHere && state !== "cleared";
  const action = isHere
    ? t("climb.floor.ways.here")
    : state === "cleared"
      ? t("climb.floor.ways.cleared")
      : state === "visited" || isWide
        ? t("climb.floor.ways.on")
        : t(isUp ? "climb.floor.ways.sky" : "climb.floor.ways.sea");
  const viewWidth = isWide ? MAP_WIDTH : MAP_WIDTH * 0.56;
  const view = VIEW[floor];

  return (
    <Pressable
      role="button"
      testID={`way-${floor}`}
      aria-label={`${t(`climb.floors.${floor}`)}, ${action}`}
      aria-disabled={!canGo || isDisabled}
      disabled={!canGo || isDisabled}
      onPress={onGo}
      className={cn(
        "flex-1 overflow-hidden rounded-3xl border-2 border-outline bg-card active:opacity-85",
        Platform.select({
          web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
        }),
      )}
    >
      <View style={{ height: CARD_HEIGHT }}>
        <Svg
          width="100%"
          height="100%"
          viewBox={`${isWide ? 0 : view.x} ${view.y} ${viewWidth} ${CARD_HEIGHT * 1.2}`}
          preserveAspectRatio="xMidYMid slice"
        >
          <Scene id={floor} />
          <SceneFront floor={floor} />
        </Svg>
        <View className="absolute left-2.5 top-2.5 rounded-xl bg-white/90 px-2.5 py-0.5">
          <RNText
            allowFontScaling={false}
            style={{
              fontFamily: hasFont ? CARD_FONT_FAMILY.brush : undefined,
              fontSize: 20,
              lineHeight: 28,
              color: "#172840",
            }}
          >
            {FLOOR_SIGNS[floor]}
          </RNText>
        </View>
      </View>
      <View className="gap-2 p-3">
        <Text numberOfLines={1} className="text-base font-extrabold leading-5">
          {t(`climb.floors.${floor}`)}
        </Text>
        <View
          className={cn(
            "h-10 flex-row items-center justify-center gap-1.5 rounded-xl",
            canGo ? "bg-primary" : "bg-muted",
          )}
        >
          {isGoing ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <>
              <Icon
                as={
                  isHere
                    ? MapPin
                    : state === "cleared"
                      ? Check
                      : isUp
                        ? ArrowUp
                        : ArrowDown
                }
                size={17}
                className={canGo ? "text-primary-foreground" : ""}
              />
              <Text
                numberOfLines={1}
                className={cn(
                  "text-[15px] font-extrabold",
                  canGo && "text-primary-foreground",
                )}
              >
                {action}
              </Text>
            </>
          )}
        </View>
      </View>
    </Pressable>
  );
}
