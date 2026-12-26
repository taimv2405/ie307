import { Text, View } from "react-native";

type VerticalTextProps = {
  text: string;
  size: number;
  /** How many signs fit below each other; the rest goes on to the left. */
  rows: number;
  color: string;
};

const LINE = 1.12;
/** These are drawn lying down when they stand in a column. */
const LYING = new Set([..."ー〜～~「」『』"]);
const POINTS = new Set([..."、。"]);

/** "N3" and other short numbers share one place in the column. */
export function toSigns(text: string): string[] {
  return text.match(/N\d|(?<!\d)\d\d(?!\d)|./gu) ?? [];
}

/** Japanese from top to bottom, then right to left. */
export function VerticalText({ text, size, rows, color }: VerticalTextProps) {
  const signs = toSigns(text);
  const columns = Array.from(
    { length: Math.ceil(signs.length / rows) },
    (_, index) => signs.slice(index * rows, (index + 1) * rows),
  );
  return (
    <View
      accessible
      aria-label={text}
      style={{ flexDirection: "row-reverse", gap: size * 0.22 }}
    >
      {columns.map((column, index) => (
        <View key={index} style={{ width: size * 1.25, alignItems: "center" }}>
          {column.map((sign, row) => (
            <Text
              key={row}
              allowFontScaling={false}
              style={{
                fontSize: sign.length > 1 ? size * 0.86 : size,
                lineHeight: size * LINE,
                height: size * LINE,
                fontWeight: "600",
                color,
                transform: LYING.has(sign)
                  ? [{ rotate: "90deg" }]
                  : POINTS.has(sign)
                    ? [{ translateX: size * 0.55 }, { translateY: -size * 0.5 }]
                    : undefined,
              }}
            >
              {sign}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}
