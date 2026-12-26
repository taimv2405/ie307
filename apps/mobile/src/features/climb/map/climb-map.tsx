import type { Climber, ClimbFloor, ClimbResponse } from "@ie307/contracts";
import { useScrollToTop } from "expo-router";
import { LocateFixed } from "lucide-react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FlatList,
  type FlatListInstance,
  Pressable,
  useWindowDimensions,
  View,
} from "react-native";

import { Icon } from "@/components/ui/icon";
import { getKnownFloors } from "@/lib/climb/climb-steps";
import { useCardFonts } from "@/lib/name-card/use-card-fonts";

import { FLOOR_BANDS, getBands, getBandTop, getSpotPoint } from "./bands";
import { FloorBand } from "./floor-band";
import { MAP_WIDTH } from "./trails";

const MAX_WIDTH = 560;
/** Where the learner is on screen at first, from the top. */
const MY_PLACE = 0.52;
/** Height of the name of a floor with the line below it. */
const LABEL_HEIGHT = 78;

type ClimbMapProps = {
  climb: ClimbResponse;
  onOpenFloor: (floor: ClimbFloor) => void;
  onOpenClimber: (climber: Climber) => void;
  onOpenMe: () => void;
};

export function ClimbMap(props: ClimbMapProps) {
  const { climb } = props;
  const { t } = useTranslation();
  const hasFont = useCardFonts();
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH);
  const scale = width / MAP_WIDTH;
  const listRef = useRef<FlatListInstance>(null);
  const [viewHeight, setViewHeight] = useState(0);
  const [isAway, setIsAway] = useState(false);
  const hasMovedRef = useRef(false);
  const [hasScrolled, setHasScrolled] = useState(false);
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

  const myY = (getBandTop(climb.floor) + getSpotPoint(climb).y) * scale;
  const furthest = Math.max(0, mapHeight * scale - viewHeight);
  const wanted = Math.min(furthest, Math.max(0, myY - viewHeight * MY_PLACE));
  // The name of the floor is shown as a whole, not cut by the edge.
  const labelY =
    (getBandTop(climb.floor) + FLOOR_BANDS[climb.floor].labelTop) * scale - 12;
  const cutsLabel = wanted > labelY && wanted < labelY + LABEL_HEIGHT;
  const home = cutsLabel ? labelY : wanted;

  function goHome(animated: boolean) {
    listRef.current?.scrollToOffset({ offset: home, animated });
  }

  // Tapping the tab again leads back to the learner, not to the top.
  const tabRef = useRef({ scrollToTop: () => {} });
  useScrollToTop(tabRef);
  useEffect(() => {
    tabRef.current.scrollToTop = () => goHome(true);
  });

  return (
    <View
      className="flex-1 items-center"
      style={{ backgroundColor: "#a9676a" }}
      onLayout={(event) => setViewHeight(event.nativeEvent.layout.height)}
    >
      {viewHeight > 0 && (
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
            length: bands[index].height * scale,
            offset: tops[index] * scale,
          })}
          // Only for the start: with an index set, the list draws nothing new
          // at the very top, which left the highest floors blank.
          initialScrollIndex={
            hasScrolled
              ? undefined
              : bands.findIndex(({ id }) => id === climb.floor)
          }
          initialNumToRender={3}
          windowSize={5}
          showsVerticalScrollIndicator={false}
          bounces={false}
          overScrollMode="never"
          style={{ width }}
          onContentSizeChange={() => {
            if (hasMovedRef.current) return;
            hasMovedRef.current = true;
            // The list has just moved to the top of the band by itself.
            requestAnimationFrame(() => goHome(false));
          }}
          scrollEventThrottle={64}
          onScroll={({ nativeEvent }) => {
            setHasScrolled(true);
            const distance = Math.abs(nativeEvent.contentOffset.y - home);
            setIsAway(distance > viewHeight * 0.6);
          }}
        />
      )}
      {isAway && (
        <Pressable
          role="button"
          testID="climb-go-home"
          aria-label={t("climb.map.goHome")}
          onPress={() => goHome(true)}
          className="absolute bottom-10 right-4 h-12 w-12 items-center justify-center rounded-full border-2 border-outline bg-card active:opacity-80"
          style={{ boxShadow: "0px 6px 16px rgba(10, 20, 45, 0.3)" }}
        >
          <Icon as={LocateFixed} size={21} className="text-primary" />
        </Pressable>
      )}
    </View>
  );
}
