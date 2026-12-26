import type { CardFont, SealShape } from "@ie307/contracts";
import { Text, View } from "react-native";

import { CARD_FONT_FAMILY } from "./papers";

/** Size of the signs against the seal, by how many are stacked. */
const SIGN_SIZE = [0.64, 0.42, 0.29] as const;
const PAPER_WHITE = "#fff8ee";

type HankoProps = {
  text: string;
  shape: SealShape;
  filled: boolean;
  font: CardFont;
  hasFont: boolean;
  color: string;
  size: number;
};

/** A name seal, pressed on a little askew like a real one. */
export function Hanko({
  text,
  shape,
  filled,
  font,
  hasFont,
  color,
  size,
}: HankoProps) {
  const signs = [...text];
  const width = shape === "oval" ? size * 0.72 : size;
  const height = shape === "oval" ? size * 1.06 : size;
  const signSize = size * SIGN_SIZE[signs.length - 1];

  return (
    <View
      aria-hidden
      style={{
        width,
        height,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: shape === "square" ? size * 0.13 : size,
        borderWidth: size * 0.06,
        borderColor: color,
        backgroundColor: filled ? color : "transparent",
        opacity: 0.92,
        transform: [{ rotate: "-5deg" }],
      }}
    >
      {signs.map((sign, index) => (
        <Text
          key={index}
          allowFontScaling={false}
          style={{
            fontFamily: hasFont ? CARD_FONT_FAMILY[font] : undefined,
            fontSize: signSize,
            lineHeight: signSize * (signs.length === 1 ? 1.15 : 1.04),
            color: filled ? PAPER_WHITE : color,
          }}
        >
          {sign}
        </Text>
      ))}
    </View>
  );
}
