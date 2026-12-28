import type { Climber, ClimbFloor, ClimbResponse } from "@ie307/contracts";
import { useFocusEffect, useScrollToTop } from "expo-router";
import { ArrowUpDown, LocateFixed } from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FlatList,
  type FlatListInstance,
  Pressable,
  useWindowDimensions,
  View,
} from "react-native";
import { useSharedValue } from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { getKnownFloors } from "@/lib/climb/climb-steps";
import { useCardFonts } from "@/lib/name-card/use-card-fonts";

import { FLOOR_BANDS, getBands, getBandTop, getSpotPoint } from "./bands";
import { FloorBand } from "./floor-band";
import { getSky, getSkyStops, type Ink } from "./sky";
import { SkyVeil } from "./sky-veil";
import { MAP_WIDTH } from "./trails";

const MAX_WIDTH = 560;
/** Where the learner is on screen at first, from the top. */
const MY_PLACE = 0.52;
/** Height of the name of a floor with the line below it. */
const LABEL_HEIGHT = 78;
/** From the middle of the title of the header down to its lower edge. */
const TITLE_ABOVE_EDGE = 30;
const BUTTON_SHADOW = "0px 6px 16px rgba(10, 20, 45, 0.3)";

type ClimbMapProps = {
  climb: ClimbResponse;
  /** Height of the header, which floats over the map. */
  topInset: number;
  /** Called when the header needs other letters to be read on the sky. */
  onInkChange: (ink: Ink) => void;
  onOpenFloor: (floor: ClimbFloor) => void;
  onOpenClimber: (climber: Climber) => void;
  onOpenMe: () => void;
  onPickFloor: () => void;
};

/** What the map showed, and where the learner was then. */
type Place = { floor: ClimbFloor; offset: number };

export function ClimbMap({
  onInkChange,
  onPickFloor,
  ...props
}: ClimbMapProps) {
  const { climb, topInset } = props;
  const { t } = useTranslation();
  const hasFont = useCardFonts();
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH);
  const scale = width / MAP_WIDTH;
  const listRef = useRef<FlatListInstance>(null);
  const [viewHeight, setViewHeight] = useState(0);
  const [isAway, setIsAway] = useState(false);
  const hasMovedRef = useRef(false);
  const [hasScrolled, setHasScrolled] = useState(false);
  const placeRef = useRef<Place | null>(null);
  const [leftAt, setLeftAt] = useState<Place | null>(null);
  const known = useMemo(() => getKnownFloors(climb), [climb]);
  const { bands, tops, mapHeight } = useMemo(() => {
    const bands = getBands(known);
    const tops: number[] = [];
    let mapHeight = 0;
    for (const { height } of bands) {
      tops.push(mapHeight);
      mapHeight += height;
    }
    return { bands, tops, mapHeight };
  }, [known]);

  // The highest sky also fills the room behind the header.
  const floorY = topInset + getBandTop(climb.floor) * scale;
  const myY = floorY + getSpotPoint(climb).y * scale;
  const furthest = Math.max(0, topInset + mapHeight * scale - viewHeight);
  const myPlace = topInset + (viewHeight - topInset) * MY_PLACE;
  const wanted = Math.min(furthest, Math.max(0, myY - myPlace));
  // The name of the floor is shown as a whole, not cut by the header.
  const labelY =
    floorY + FLOOR_BANDS[climb.floor].labelTop * scale - 12 - topInset;
  const cutsLabel = wanted > labelY && wanted < labelY + LABEL_HEIGHT;
  const home = cutsLabel ? labelY : wanted;
  // The map opens where it was left, unless the learner has moved on.
  const start = leftAt?.floor === climb.floor ? leftAt.offset : home;
  const above = tops.filter((top) => topInset + top * scale <= start);

  const skyStops = useMemo(
    () => getSkyStops(bands, scale, topInset),
    [bands, scale, topInset],
  );
  const scrollY = useSharedValue(0);
  const skyColor = useSharedValue(getSky(skyStops, 0).color);

  function matchHeader(offset: number) {
    const sky = getSky(skyStops, offset + topInset - TITLE_ABOVE_EDGE);
    scrollY.set(offset);
    skyColor.set(sky.color);
    onInkChange(sky.ink);
  }

  function goHome(animated: boolean) {
    listRef.current?.scrollToOffset({ offset: home, animated });
  }

  function measure(height: number) {
    setViewHeight(height);
    if (height > 0) return;
    // On the web a covered screen has no height, and its list is gone.
    hasMovedRef.current = false;
    setHasScrolled(false);
    setLeftAt(placeRef.current);
  }

  // Tapping the tab again leads back to the learner, not to the top.
  const tabRef = useRef({ scrollToTop: () => {} });
  useScrollToTop(tabRef);
  useEffect(() => {
    tabRef.current.scrollToTop = () => goHome(true);
  });

  // The way through a gate starts on another screen. Back here, or once a floor
  // was picked from the list, the map follows the learner.
  const shownFloorRef = useRef(climb.floor);
  useFocusEffect(
    useCallback(() => {
      if (shownFloorRef.current === climb.floor) return;
      shownFloorRef.current = climb.floor;
      const frame = requestAnimationFrame(() => tabRef.current.scrollToTop());
      return () => cancelAnimationFrame(frame);
    }, [climb.floor]),
  );

  return (
    <View
      className="flex-1 items-center"
      style={{ backgroundColor: getSky(skyStops, myY).color }}
      onLayout={({ nativeEvent }) => measure(nativeEvent.layout.height)}
    >
      {viewHeight > 0 && topInset > 0 && (
        <FlatList
          ref={listRef}
          testID="climb-map"
          data={bands}
          keyExtractor={({ id }) => id}
          renderItem={({ item }) => (
            <FloorBand
              band={item}
              scale={scale}
              known={known}
              hasFont={hasFont}
              {...props}
            />
          )}
          getItemLayout={(_, index) => ({
            index,
            length: bands[index].height * scale + (index === 0 ? topInset : 0),
            offset: tops[index] * scale + (index === 0 ? 0 : topInset),
          })}
          // Only for the start: with an index set, the list draws nothing new
          // at the very top, which left the highest floors blank.
          initialScrollIndex={
            hasScrolled ? undefined : Math.max(0, above.length - 1)
          }
          initialNumToRender={3}
          windowSize={5}
          showsVerticalScrollIndicator={false}
          bounces={false}
          overScrollMode="never"
          style={{ width }}
          onContentSizeChange={(_, height) => {
            if (hasMovedRef.current || height === 0) return;
            hasMovedRef.current = true;
            // The list has just moved to the top of the band by itself.
            requestAnimationFrame(() => {
              listRef.current?.scrollToOffset({
                offset: start,
                animated: false,
              });
              matchHeader(start);
            });
          }}
          scrollEventThrottle={16}
          onScroll={({ nativeEvent }) => {
            const offset = nativeEvent.contentOffset.y;
            placeRef.current = { floor: climb.floor, offset };
            setHasScrolled(true);
            matchHeader(offset);
            setIsAway(Math.abs(offset - home) > viewHeight * 0.6);
          }}
        />
      )}
      <SkyVeil
        width={width}
        height={topInset}
        color={skyColor}
        scrollY={scrollY}
      />
      <View
        className="absolute bottom-10 right-4 items-end gap-2.5"
        style={{ pointerEvents: "box-none" }}
      >
        {isAway && (
          <Pressable
            role="button"
            testID="climb-go-home"
            aria-label={t("climb.map.goHome")}
            onPress={() => goHome(true)}
            className="h-12 w-12 items-center justify-center rounded-full border-2 border-outline bg-card active:opacity-80"
            style={{ boxShadow: BUTTON_SHADOW }}
          >
            <Icon as={LocateFixed} size={21} className="text-primary" />
          </Pressable>
        )}
        <Pressable
          role="button"
          testID="climb-pick-floor"
          onPress={onPickFloor}
          className="h-12 flex-row items-center gap-1.5 rounded-full border-2 border-outline bg-card pl-3.5 pr-4 active:opacity-80"
          style={{ boxShadow: BUTTON_SHADOW }}
        >
          <Icon as={ArrowUpDown} size={19} className="text-primary" />
          <Text className="text-sm font-extrabold">
            {t("climb.picker.open")}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
