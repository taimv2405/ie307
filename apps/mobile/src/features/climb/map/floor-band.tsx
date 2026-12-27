// Lucian UX/UI Prompt #318 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#318

import {
  type Climber,
  type ClimbFloor,
  type ClimbResponse,
  getFloorsAfter,
  getStation,
} from "@ie307/contracts";
import { ChevronRight, Lock } from "lucide-react-native";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  Platform,
  Pressable,
  Text as RNText,
  View,
  type ViewStyle,
} from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { Hanko } from "@/components/name-card/hanko";
import { CARD_FONT_FAMILY } from "@/components/name-card/papers";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { useAuthUser } from "@/lib/auth";
import { getFloorState } from "@/lib/climb/climb-steps";
import {
  CLEARED_SIGNS,
  FLOOR_SIGNS,
  MOON_SIGNS,
} from "@/lib/climb/floor-names";
import { THEMES } from "@/lib/theme";
import { useAppThemeStore } from "@/lib/theme/app-theme";
import { cn } from "@/lib/utils";

import {
  type Band,
  FLOOR_BANDS,
  getDarkWay,
  getFloorBelow,
  getSpotPoint,
} from "./bands";
import { getChipName } from "./chip-name";
import { type Placed, placeClimbers } from "./place-climbers";
import { DepthsScene, Scene, SceneFront } from "./scenes";
import { DARK_INK, LIGHT_FLOORS } from "./sky";
import { DottedTrail, LockedTrail, Stations, Trail } from "./trail";
import { MAP_WIDTH } from "./trails";

const CHIP_HEIGHT = 38;
const CHIP_WIDTH = 112;
const CHIP_INSET = 8;
const MY_SIZE = 42;
const UNKNOWN_SIGNS = "？？？";

type FloorBandProps = {
  band: Band;
  /** Pixels for each unit of the drawing. */
  scale: number;
  /** Pixels of sky behind the header, above the highest floor. */
  topInset: number;
  climb: ClimbResponse;
  /** Floors that are on the map; the others are still a secret. */
  known: readonly ClimbFloor[];
  hasFont: boolean;
  onOpenFloor: (floor: ClimbFloor) => void;
  onOpenClimber: (climber: Climber) => void;
  onOpenMe: () => void;
};

type BandProps = {
  band: Band;
  scale: number;
  /** Pixels of sky above the drawing. */
  inset?: number;
  art: ReactNode;
  children: ReactNode;
};

/**
 * A browser can cut a drawing in the middle of a pixel, and what lies below its
 * top layer then shows as a thin line. Not quite solid, the drawing is finished
 * first and cut as one picture.
 */
const AS_ONE_PICTURE: ViewStyle | undefined = Platform.select({
  web: { overflow: "visible", opacity: 0.999 },
});

/** Goes a pixel under the next band, so that no line shows between the two. */
function BandFrame({ band, scale, inset = 0, art, children }: BandProps) {
  const width = MAP_WIDTH * scale;
  const height = inset + band.height * scale + 1;
  return (
    <View style={{ height, marginBottom: -1 }}>
      <View style={{ height, overflow: "hidden" }}>
        <Svg
          width={width}
          height={height}
          viewBox={`0 ${-inset / scale} ${MAP_WIDTH} ${height / scale}`}
          style={AS_ONE_PICTURE}
        >
          {art}
        </Svg>
      </View>
      {children}
    </View>
  );
}

export function FloorBand(props: FloorBandProps) {
  const { band } = props;
  if (band.id === "depths") return <DarkBand {...props} under={band.under} />;
  return band.id === "secret" || band.id === "moon" ? (
    <LockedBand {...props} id={band.id} />
  ) : (
    <OpenBand {...props} floor={band.id} />
  );
}

function LockedBand({
  id,
  band,
  scale,
  topInset,
  hasFont,
}: FloorBandProps & { id: "secret" | "moon" }) {
  const { t } = useTranslation();
  const isMoon = id === "moon";
  const inset = isMoon ? 0 : topInset;
  return (
    <BandFrame
      band={band}
      scale={scale}
      inset={inset}
      art={
        <>
          <Scene id={id} above={inset / scale} />
          <LockedTrail id={id} />
        </>
      }
    >
      <View
        style={{
          position: "absolute",
          left: 20 * scale,
          top: inset + (isMoon ? 44 : 22) * scale,
        }}
      >
        <FloorName
          signs={isMoon ? MOON_SIGNS : UNKNOWN_SIGNS}
          name={isMoon ? t("climb.moon.name") : t("climb.secret.name")}
          status={isMoon ? t("climb.moon.status") : t("climb.secret.status")}
          ink="#ffffff"
          hasFont={hasFont && isMoon}
        />
      </View>
      <LockCircle
        x={isMoon ? 318 * scale + 18 : (MAP_WIDTH / 2) * scale}
        y={inset + (isMoon ? 172 : 62) * scale + 18}
      />
    </BandFrame>
  );
}

/** Nobody learns from the map what comes after a gate that is still shut. */
function DarkBand({
  under,
  band,
  scale,
  climb,
  known,
}: FloorBandProps & { under: ClimbFloor }) {
  const { t } = useTranslation();
  const { path, lock } = getDarkWay(under);
  const deeper = climb.climbers.filter(({ floor }) => !known.includes(floor));
  return (
    <BandFrame
      band={band}
      scale={scale}
      art={
        <>
          <DepthsScene under={under} />
          <DottedTrail d={path} opacity={0.7} />
        </>
      }
    >
      <LockCircle x={lock.x * scale} y={lock.y * scale} />
      <View
        testID="climb-depths"
        style={{
          position: "absolute",
          left: 20 * scale,
          right: 20 * scale,
          top: 126 * scale,
        }}
      >
        <FloorName
          signs={UNKNOWN_SIGNS}
          name={t("climb.depths.name")}
          status={t("climb.depths.status", {
            floor: t(`climb.floors.${under}`),
          })}
          ink="#ffffff"
          hasFont={false}
          isWide
        />
        {deeper.length > 0 && (
          <Text className="mt-1 text-[12.5px] font-bold leading-[17px] text-white">
            {t("climb.depths.deeper", { count: deeper.length })}
          </Text>
        )}
      </View>
    </BandFrame>
  );
}

function LockCircle({ x, y }: { x: number; y: number }) {
  return (
    <View
      className="absolute h-9 w-9 items-center justify-center rounded-full bg-white"
      style={{ left: x - 18, top: y - 18 }}
    >
      <Icon as={Lock} size={17} color={DARK_INK} />
    </View>
  );
}

function OpenBand({
  floor,
  band,
  scale,
  climb,
  known,
  hasFont,
  onOpenFloor,
  onOpenClimber,
  onOpenMe,
}: FloorBandProps & { floor: ClimbFloor }) {
  const { t } = useTranslation();
  // It is always day on the map, so it takes the color for light mode.
  const myColor = useAppThemeStore(({ theme }) => THEMES[theme].light.primary);
  const user = useAuthUser();
  const { labelTop } = FLOOR_BANDS[floor];
  // The names stand on the sky, which does not follow the theme.
  const ink = LIGHT_FLOORS.includes(floor) ? DARK_INK : "#ffffff";
  const below = getFloorBelow(floor);
  const state = getFloorState(climb, floor);
  const mine = climb.floors.find((visited) => visited.floor === floor);
  const isHere = state === "current" || climb.floor === floor;
  const { placed, hiddenCount } = placeClimbers(
    floor,
    climb.climbers.filter((climber) => climber.floor === floor),
    isHere ? climb.points : null,
  );

  const mySpot = mine && getSpotPoint(mine);
  const status = t(`climb.state.${state}`, {
    station: mine ? getStation(floor, mine.points) : 0,
  });

  return (
    <BandFrame
      band={band}
      scale={scale}
      art={
        <>
          <Scene id={floor} hasNext={below !== null && known.includes(below)} />
          <Trail
            floor={floor}
            spot={mine}
            onward={getFloorsAfter(floor).filter((next) =>
              climb.floors.some((visited) => visited.floor === next),
            )}
            color={myColor}
          />
          <SceneFront floor={floor} />
          <Stations floor={floor} />
          {placed.map((entry) => (
            <Connector key={entry.climber.partner.id} {...entry} />
          ))}
        </>
      }
    >
      <Pressable
        role="button"
        testID={`climb-floor-${floor}`}
        aria-label={`${t(`climb.floors.${floor}`)}, ${status}`}
        onPress={() => onOpenFloor(floor)}
        className="absolute active:opacity-70"
        style={{ left: 20 * scale, top: labelTop * scale }}
      >
        <FloorName
          signs={FLOOR_SIGNS[floor]}
          name={t(`climb.floors.${floor}`)}
          status={status}
          ink={ink}
          hasFont={hasFont}
          isLink
        />
        {hiddenCount > 0 && (
          <Text className="text-[12.5px] font-bold" style={{ color: ink }}>
            {t("climb.map.more", { count: hiddenCount })}
          </Text>
        )}
        {state === "cleared" && (
          <View
            style={{ position: "absolute", left: "100%", top: 0 }}
            className="ml-1"
          >
            <Hanko
              text={CLEARED_SIGNS[floor]}
              shape="square"
              filled
              font="brush"
              hasFont={hasFont}
              color="#c8321f"
              size={40}
            />
          </View>
        )}
      </Pressable>

      {placed.map((entry) => (
        <ClimberChip
          key={entry.climber.partner.id}
          entry={entry}
          scale={scale}
          onPress={() => onOpenClimber(entry.climber)}
        />
      ))}

      {isHere && mySpot && user && (
        <Pressable
          role="button"
          testID="climb-me"
          aria-label={t("climb.map.me", {
            floor: t(`climb.floors.${floor}`),
            station: getStation(floor, climb.points),
          })}
          onPress={onOpenMe}
          className="absolute w-20 items-center active:opacity-80"
          style={{
            left: mySpot.x * scale - 40,
            top: mySpot.y * scale - MY_SIZE / 2 - 4,
          }}
        >
          <View
            className="rounded-full p-1"
            style={{
              backgroundColor: myColor,
              boxShadow: "0px 4px 12px rgba(10, 20, 45, 0.35)",
            }}
          >
            <UserAvatar
              name={user.name}
              avatarUrl={user.avatarUrl}
              look={user.look}
              size={MY_SIZE}
            />
          </View>
          <View
            className="-mt-1.5 rounded-full px-2.5 py-0.5"
            style={{ backgroundColor: myColor }}
          >
            <Text className="text-xs font-extrabold text-white">
              {t("climb.map.you")}
            </Text>
          </View>
        </Pressable>
      )}
    </BandFrame>
  );
}

type FloorNameProps = {
  signs: string;
  name: string;
  status: string;
  ink: string;
  hasFont: boolean;
  isLink?: boolean;
  /** Nothing is beside it, so its second line need not break early. */
  isWide?: boolean;
};

function FloorName({
  signs,
  name,
  status,
  ink,
  hasFont,
  isLink = false,
  isWide = false,
}: FloorNameProps) {
  return (
    <>
      <RNText
        aria-hidden
        allowFontScaling={false}
        style={{
          fontFamily: hasFont ? CARD_FONT_FAMILY.brush : undefined,
          fontSize: 27,
          lineHeight: 34,
          color: ink,
        }}
      >
        {signs}
      </RNText>
      <View className="flex-row items-center gap-0.5">
        <Text
          className="text-[15px] font-extrabold leading-5"
          style={{ color: ink }}
        >
          {name}
        </Text>
        {isLink && <Icon as={ChevronRight} size={16} color={ink} />}
      </View>
      <Text
        className={cn(
          "text-[12.5px] font-bold leading-[17px]",
          !isWide && "max-w-[136px]",
        )}
        style={{ color: ink }}
      >
        {status}
      </Text>
    </>
  );
}

function Connector({ side, y, spot }: Placed<Climber>) {
  const edge =
    side === "left"
      ? CHIP_INSET + CHIP_WIDTH
      : MAP_WIDTH - CHIP_INSET - CHIP_WIDTH;
  return (
    <>
      <Path
        d={`M${edge} ${y}L${spot.x} ${spot.y}`}
        stroke="#ffffff"
        strokeWidth={2.4}
        opacity={0.9}
      />
      <Circle
        cx={spot.x}
        cy={spot.y}
        r={5.5}
        fill="#ffffff"
        stroke="#2c5188"
        strokeWidth={2.4}
      />
    </>
  );
}

type ClimberChipProps = {
  entry: Placed<Climber>;
  scale: number;
  onPress: () => void;
};

function ClimberChip({ entry, scale, onPress }: ClimberChipProps) {
  const { t } = useTranslation();
  const { partner, points, isFriend } = entry.climber;
  return (
    <Pressable
      role="button"
      testID={`climber-${partner.id}`}
      aria-label={[
        t("climb.map.climber", { name: partner.name, count: points }),
        ...(partner.isAi ? [t("social.ai.name")] : []),
      ].join(". ")}
      onPress={onPress}
      className="absolute flex-row items-center gap-2.5 rounded-full pl-2 pr-2.5 active:opacity-75"
      style={{
        [entry.side]: CHIP_INSET * scale,
        top: entry.y * scale - CHIP_HEIGHT / 2,
        width: CHIP_WIDTH * scale,
        height: CHIP_HEIGHT,
        backgroundColor: isFriend ? "#ffffff" : "rgba(255, 255, 255, 0.78)",
        boxShadow: "0px 3px 10px rgba(10, 20, 45, 0.22)",
      }}
    >
      <View>
        <UserAvatar
          name={partner.name}
          avatarUrl={partner.avatarUrl}
          look={partner.look}
          size={25}
        />
        {partner.isAi ? (
          <View className="absolute -bottom-1 -right-1.5 rounded-full border border-white bg-[#33415f] px-1">
            <Text className="text-[8px] font-black leading-[11px] text-white">
              AI
            </Text>
          </View>
        ) : (
          partner.isOnline && (
            <View className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#17a06d]" />
          )
        )}
      </View>
      <Text
        numberOfLines={1}
        className="shrink text-[13px] font-extrabold"
        style={{ color: DARK_INK }}
      >
        {getChipName(partner.name)}
      </Text>
    </Pressable>
  );
}
