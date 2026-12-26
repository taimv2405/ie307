import type { MaryHaunting } from "@ie307/contracts";
import { View } from "react-native";

import { CallerPicture } from "./caller-picture";
import { NIGHT_COLORS } from "./night-theme";

const PICTURE_SHARE = { ghost: 1.06, cat: 0.72 } as const;

type CallerBadgeProps = { haunting: MaryHaunting; size: number };

export function CallerBadge({ haunting, size }: CallerBadgeProps) {
  return (
    <View
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: NIGHT_COLORS[haunting].moon,
        overflow: "hidden",
        alignItems: "center",
        justifyContent: haunting === "ghost" ? "flex-start" : "center",
        paddingTop: haunting === "ghost" ? size * 0.12 : 0,
      }}
    >
      <CallerPicture
        haunting={haunting}
        height={size * PICTURE_SHARE[haunting]}
      />
    </View>
  );
}
