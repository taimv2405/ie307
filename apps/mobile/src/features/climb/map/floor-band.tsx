// Lucian UX/UI Prompt #318 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#318

import {
  CLIMB_STATIONS,
  type Climber,
  type ClimbFloor,
  type ClimbResponse,
  getStation,
} from "@ie307/contracts";
import { ChevronRight, Lock } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, Text as RNText, View } from "react-native";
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

import {
  type Band,
  type BandId,
  FLOOR_BANDS,
  getSpotPoint,
  getStationPoint,
  getTrailPath,
  MAP_WIDTH,
} from "./bands";
import { getChipName } from "./chip-name";
import { type Placed, placeClimbers } from "./place-climbers";
import { Scene } from "./scenes";
import { DARK_INK, SKIES } from "./sky";

const CHIP_HEIGHT = 38;
const CHIP_WIDTH = 112;
const CHIP_INSET = 8;
const MY_SIZE = 42;

/** The names stand on the sky, which does not follow the theme. */
const LABEL_INK: Record<BandId, string> = {
  secret: "#ffffff",
  moon: "#ffffff",
  river: "#ffffff",
  clouds: DARK_INK,
  fuji: DARK_INK,
  reef: DARK_INK,
  palace: "#ffffff",
};

type FloorBandProps = {
  band: Band;
  /** Pixels for each unit of the drawing. */
  scale: number;
  /** Pixels of sky behind the header, above the highest floor. */
  topInset: number;
  climb: ClimbResponse;
  hasFont: boolean;
  onOpenFloor: (floor: ClimbFloor) => void;
  onOpenClimber: (climber: Climber) => void;
  onOpenMe: () => void;
};

/** Goes a pixel under the next band, so that no line shows between the two. */
function getBandStyle({ id, height }: Band, scale: number, above = 0) {
  return {
    height: height * scale + above + 1,
    marginBottom: -1,
    // Fuji ends in the sea, all others in the last color of their sky.
    backgroundColor: id === "fuji" ? SKIES.reef[0] : SKIES[id].at(-1),
  };
}

export function FloorBand(props: FloorBandProps) {
  const { band } = props;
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
  const above = inset / scale;
  return (
    <View style={getBandStyle(band, scale, inset)}>
      <Svg
        width={MAP_WIDTH * scale}
        height={band.height * scale + inset}
        viewBox={`0 ${-above} ${MAP_WIDTH} ${band.height + above}`}
      >
        <Scene id={id} above={above} />
        <DottedTrail
          d={getTrailPath(id, isMoon ? 0 : 96, band.height)}
          opacity={0.7}
        />
      </Svg>
      <View
        style={{
          position: "absolute",
          left: 20 * scale,
          top: inset + (isMoon ? 44 : 22) * scale,
        }}
      >
        <FloorName
          signs={isMoon ? MOON_SIGNS : "？？？"}
          name={isMoon ? t("climb.moon.name") : t("climb.secret.name")}
          status={isMoon ? t("climb.moon.status") : t("climb.secret.status")}
          ink={LABEL_INK[id]}
          hasFont={hasFont && isMoon}
        />
      </View>
      <View
        className="absolute h-9 w-9 items-center justify-center rounded-full bg-white"
        style={
          isMoon
            ? { left: 318 * scale, top: 172 * scale }
            : { left: (MAP_WIDTH / 2) * scale - 18, top: inset + 62 * scale }
        }
      >
        <Icon as={Lock} size={17} color={DARK_INK} />
      </View>
    </View>
  );
}

function OpenBand({
  floor,
  band,
  scale,
  climb,
  hasFont,
  onOpenFloor,
  onOpenClimber,
  onOpenMe,
}: FloorBandProps & { floor: ClimbFloor }) {
  const { t } = useTranslation();
  // It is always day on the map, so it takes the color for light mode.
  const myColor = useAppThemeStore(({ theme }) => THEMES[theme].light.primary);
  const user = useAuthUser();
  const { labelTop, stations } = FLOOR_BANDS[floor];
  const state = getFloorState(climb, floor);
  const mine = climb.floors.find((visited) => visited.floor === floor);
  const isHere = state === "current" || climb.floor === floor;
  const { placed, hiddenCount } = placeClimbers(
    floor,
    climb.climbers.filter((climber) => climber.floor === floor),
    isHere ? climb.points : null,
  );

  // Fuji is left at its top for the sky and at its foot for the sea, so its
  // way in is the way up from the beach.
  const goesDown = stations[0] < stations[1];
  const start = goesDown ? 0 : band.height;
  // At the palace there is nowhere to go on to.
  const end = floor === "palace" ? stations[1] : goesDown ? band.height : 0;
  const mySpot = mine && getSpotPoint(mine);
  const isBehind = state === "cleared" && !isHere;
  const status = t(`climb.state.${state}`, {
    station: mine ? getStation(floor, mine.points) : 0,
  });

  return (
    <View style={getBandStyle(band, scale)}>
      <Svg
        width={MAP_WIDTH * scale}
        height={band.height * scale}
        viewBox={`0 0 ${MAP_WIDTH} ${band.height}`}
      >
        <Scene id={floor} />
        <Path
          d={getTrailPath(floor, start, end)}
          stroke={DARK_INK}
          strokeWidth={9}
          strokeLinecap="round"
          fill="none"
          opacity={0.16}
        />
        <DottedTrail d={getTrailPath(floor, start, end)} opacity={0.95} />
        {mySpot && (
          <>
            <Path
              d={getTrailPath(
                floor,
                floor === "fuji" ? stations[0] : start,
                isBehind && floor !== "fuji" ? end : mySpot.y,
              )}
              stroke="#ffffff"
              strokeWidth={9}
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d={getTrailPath(
                floor,
                floor === "fuji" ? stations[0] : start,
                isBehind && floor !== "fuji" ? end : mySpot.y,
              )}
              stroke={myColor}
              strokeWidth={5.5}
              strokeLinecap="round"
              fill="none"
            />
          </>
        )}
        {Array.from({ length: CLIMB_STATIONS }, (_, index) => {
          const { x, y } = getStationPoint(floor, index + 1);
          return (
            <Circle
              key={index}
              cx={x}
              cy={y}
              r={index + 1 === CLIMB_STATIONS ? 6.5 : 4.5}
              fill="#ffd36b"
              stroke="#ffffff"
              strokeWidth={1.8}
            />
          );
        })}
        {placed.map((entry) => (
          <Connector key={entry.climber.partner.id} {...entry} />
        ))}
      </Svg>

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
          ink={LABEL_INK[floor]}
          hasFont={hasFont}
          isLink
        />
        {hiddenCount > 0 && (
          <Text
            className="text-[12.5px] font-bold"
            style={{ color: LABEL_INK[floor] }}
          >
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
    </View>
  );
}

function DottedTrail({ d, opacity }: { d: string; opacity: number }) {
  return (
    <Path
      d={d}
      stroke="#ffffff"
      strokeWidth={4.5}
      strokeLinecap="round"
      strokeDasharray="0.5 11"
      fill="none"
      opacity={opacity}
    />
  );
}

type FloorNameProps = {
  signs: string;
  name: string;
  status: string;
  ink: string;
  hasFont: boolean;
  isLink?: boolean;
};

function FloorName({
  signs,
  name,
  status,
  ink,
  hasFont,
  isLink = false,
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
        className="max-w-[136px] text-[12.5px] font-bold leading-[17px]"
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
