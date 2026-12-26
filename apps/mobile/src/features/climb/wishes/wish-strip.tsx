import type { WishColor } from "@ie307/contracts";
import { View } from "react-native";

import { VerticalText } from "./vertical-text";

export const WISH_PAPER: Record<WishColor, string> = {
  pink: "#ffd3e2",
  yellow: "#fff0b8",
  green: "#cdeedd",
  blue: "#d5e4ff",
  white: "#fffaf2",
};
const INK = "#2b1a2e";
const ROWS = 8;

type WishStripProps = {
  text: string;
  color: WishColor;
  /** Size of the letters. */
  size: number;
};

/** A strip of paper with a wish, as they hang from bamboo at Tanabata. */
export function WishStrip({ text, color, size }: WishStripProps) {
  return (
    <View className="items-center">
      <View
        style={{ width: 2, height: size * 1.1, backgroundColor: "#ffffffb3" }}
      />
      <View
        style={{
          minWidth: size * 2.3,
          height: size * (ROWS * 1.12 + 1.3),
          paddingHorizontal: size * 0.45,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 4,
          backgroundColor: WISH_PAPER[color],
          boxShadow: "0px 4px 10px rgba(5, 10, 35, 0.35)",
        }}
      >
        <VerticalText text={text} size={size} rows={ROWS} color={INK} />
      </View>
    </View>
  );
}
