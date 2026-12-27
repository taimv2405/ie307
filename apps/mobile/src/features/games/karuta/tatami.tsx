import { StyleSheet, View } from "react-native";
import Svg, { Defs, Path, Pattern, Rect } from "react-native-svg";

import { useKarutaColors } from "./karuta-colors";

export const BORDER_WIDTH = 11;

export function Tatami() {
  const colors = useKarutaColors();
  return (
    <View
      aria-hidden
      style={[StyleSheet.absoluteFill, { pointerEvents: "none" }]}
    >
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern
            id="karuta-weave"
            width="22"
            height="6"
            patternUnits="userSpaceOnUse"
          >
            <Rect width="22" height="6" fill={colors.mat} />
            <Path
              d="M0 1.5 H10 M12 4.5 H22"
              stroke={colors.weave}
              strokeWidth={1.1}
            />
            <Path
              d="M12 1.5 H22 M0 4.5 H10"
              stroke={colors.weaveSoft}
              strokeWidth={0.9}
            />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#karuta-weave)" />
      </Svg>
      <Brocade side="left" />
      <Brocade side="right" />
    </View>
  );
}

function Brocade({ side }: { side: "left" | "right" }) {
  const colors = useKarutaColors();
  const id = `karuta-brocade-${side}`;
  return (
    <View
      style={{
        position: "absolute",
        top: 0,
        bottom: 0,
        [side]: 0,
        width: BORDER_WIDTH,
      }}
    >
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern
            id={id}
            width={BORDER_WIDTH}
            height="19"
            patternUnits="userSpaceOnUse"
          >
            <Rect width={BORDER_WIDTH} height="19" fill={colors.border} />
            <Path
              d="M5.5 2 L9 4.5 V9.5 L5.5 12 L2 9.5 V4.5 Z M5.5 12 V19 M5.5 5.5 V8.5"
              stroke={colors.gold}
              strokeWidth={0.9}
              fill="none"
            />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
