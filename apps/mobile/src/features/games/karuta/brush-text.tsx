import { View } from "react-native";

import { Text } from "@/components/ui/text";

import { useKarutaFont } from "./use-karuta-font";

type BrushTextProps = {
  text: string;
  size: number;
  color: string;
  numberOfLines?: number;
};

export function BrushText({
  text,
  size,
  color,
  numberOfLines,
}: BrushTextProps) {
  const fontFamily = useKarutaFont();
  return (
    <Text
      numberOfLines={numberOfLines}
      adjustsFontSizeToFit={numberOfLines === 1}
      allowFontScaling={false}
      style={{
        color,
        fontFamily,
        fontSize: size,
        lineHeight: Math.round(size * 1.3),
      }}
    >
      {text}
    </Text>
  );
}

const TURNED = new Set(["ー", "〜"]);

type VerticalTextProps = BrushTextProps & {
  accent?: { length: number; color: string };
};

export function VerticalText({ text, size, color, accent }: VerticalTextProps) {
  const fontFamily = useKarutaFont();
  return (
    <View className="items-center">
      {[...text].map((char, index, chars) => (
        <Text
          key={index}
          allowFontScaling={false}
          style={{
            color:
              accent && index >= chars.length - accent.length
                ? accent.color
                : color,
            fontFamily,
            fontSize: size,
            lineHeight: Math.round(size * 1.08),
            transform: TURNED.has(char) ? [{ rotate: "90deg" }] : undefined,
          }}
        >
          {char}
        </Text>
      ))}
    </View>
  );
}
