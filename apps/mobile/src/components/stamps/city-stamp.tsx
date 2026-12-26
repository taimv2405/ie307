import type { CityId } from "@ie307/contracts";
import { Text, View } from "react-native";
import Svg, { G, Path } from "react-native-svg";

import { CITY_STAMP_ART } from "@/lib/stamps/city-names";
import { STAMP_MOTIFS } from "@/lib/stamps/motifs";

import { getStampDesign, STAMP_OUTLINES } from "./stamp-design";

/** Room for the name between the inner lines, on a square of 100. */
const NAME_WIDTH = 70;
const MAX_NAME_SIZE = 17;

type CityStampProps = {
  city: CityId;
  size: number;
  isPaperDark: boolean;
  /** Written small at the bottom, like on a real station stamp. */
  date?: string;
  /** Draws an empty place in this color for a stamp still to be earned. */
  missingColor?: string;
  hasFont: boolean;
};

export function toStampDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}`;
}

export function CityStamp({
  city,
  size,
  isPaperDark,
  date = "",
  missingColor,
  hasFont,
}: CityStampProps) {
  const [name, motif] = CITY_STAMP_ART[city];
  const { ink, shape, angle } = getStampDesign(city, isPaperDark);
  const [outer, inner] = STAMP_OUTLINES[shape];
  const color = missingColor ?? ink;
  const isMissing = missingColor !== undefined;
  const unit = size / 100;
  const nameSize = Math.min(MAX_NAME_SIZE, NAME_WIDTH / name.length) * unit;

  return (
    <View
      aria-hidden
      style={{
        width: size,
        height: size,
        opacity: isMissing ? 1 : 0.94,
        transform: isMissing ? undefined : [{ rotate: `${angle}deg` }],
      }}
    >
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Path
          d={outer}
          fill="none"
          stroke={color}
          strokeWidth={isMissing ? 1.6 : 3.2}
          strokeDasharray={isMissing ? "4 4" : undefined}
        />
        {!isMissing && (
          <Path d={inner} fill="none" stroke={color} strokeWidth={1} />
        )}
        <G
          transform="translate(32.4 15) scale(1.1)"
          opacity={isMissing ? 0.45 : 1}
        >
          <Path d={STAMP_MOTIFS[motif]} fill={color} fillRule="evenodd" />
        </G>
      </Svg>
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 53 * unit,
          height: 20 * unit,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text
          allowFontScaling={false}
          numberOfLines={1}
          style={{
            fontFamily: hasFont ? "CardMincho" : undefined,
            fontSize: nameSize,
            lineHeight: nameSize * 1.2,
            color,
          }}
        >
          {name}
        </Text>
      </View>
      {date.length > 0 && !isMissing && (
        <Text
          allowFontScaling={false}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 73 * unit,
            textAlign: "center",
            fontFamily: "Nunito",
            fontWeight: "800",
            fontSize: 8.6 * unit,
            lineHeight: 11 * unit,
            color,
          }}
        >
          {date}
        </Text>
      )}
    </View>
  );
}
