import type { ClimbFloor } from "@ie307/contracts";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Text as RNText, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { CARD_FONT_FAMILY } from "@/components/name-card/papers";
import { Text } from "@/components/ui/text";
import { FLOOR_SIGNS } from "@/lib/climb/floor-names";
import { cn } from "@/lib/utils";

import { MAP_WIDTH } from "../map/trails";

const MAX_WIDTH = 576;
/** The back button floats over the picture. */
const TITLE_LEFT = 72;

export type SceneTitle = {
  floor: ClimbFloor;
  status: string;
  hasFont: boolean;
};

type SceneFrameProps = SceneTitle & {
  height: number;
  /** The sky, from the top down. Its first color also has white letters. */
  colors: readonly string[];
  art: ReactNode;
  /** What lies over the picture, for the same scale. */
  children?: (scale: number) => ReactNode;
};

/** The picture at the top of a floor; it reaches behind the status bar. */
export function SceneFrame({
  floor,
  status,
  hasFont,
  height,
  colors,
  art,
  children,
}: SceneFrameProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH);
  const scale = width / MAP_WIDTH;
  const above = insets.top / scale;
  const name = t(`climb.floors.${floor}`);
  const signs = FLOOR_SIGNS[floor];

  return (
    <View className="self-center" style={{ width }}>
      <Svg
        width={width}
        height={height * scale + insets.top}
        viewBox={`0 ${-above} ${MAP_WIDTH} ${height + above}`}
      >
        <Defs>
          <LinearGradient id="floor-sky" x1="0" y1="0" x2="0" y2="1">
            {colors.map((color, index) => (
              <Stop
                key={index}
                offset={index / (colors.length - 1)}
                stopColor={color}
              />
            ))}
          </LinearGradient>
        </Defs>
        <Rect
          y={-above}
          width={MAP_WIDTH}
          height={height + above}
          fill="url(#floor-sky)"
        />
        {art}
      </Svg>
      <View
        style={{
          position: "absolute",
          top: insets.top,
          left: 0,
          right: 0,
          pointerEvents: "box-none",
        }}
      >
        <View
          className="flex-row items-center justify-between gap-3 pr-4"
          style={{ paddingLeft: TITLE_LEFT, paddingTop: 8 }}
        >
          <View className="min-w-0 flex-1">
            <Text
              role="heading"
              numberOfLines={1}
              className={cn(
                "text-[22px] font-extrabold leading-7 text-white",
                name.length > 14 && "text-[19px]",
              )}
            >
              {name}
            </Text>
            <Text
              numberOfLines={1}
              className="text-[13px] font-bold leading-[18px] text-white"
            >
              {status}
            </Text>
          </View>
          <RNText
            aria-hidden
            allowFontScaling={false}
            style={{
              fontFamily: hasFont ? CARD_FONT_FAMILY.brush : undefined,
              // Four of them would leave too little room for the name.
              fontSize: signs.length > 3 ? 24 : 30,
              lineHeight: 40,
              color: "#ffffff",
            }}
          >
            {signs}
          </RNText>
        </View>
        {children?.(scale)}
      </View>
    </View>
  );
}
