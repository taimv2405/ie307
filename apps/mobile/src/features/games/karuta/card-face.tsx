import { View } from "react-native";

import { Text } from "@/components/ui/text";

import { BrushText, VerticalText } from "./brush-text";
import { useKarutaColors } from "./karuta-colors";

const FRAME = 3;
const KANA_ONLY = /^[ぁ-ゖァ-ヺー]+$/;

type CardFaceProps = {
  verb: string;
  verbReading: string;
  width: number;
  height: number;
  back: string;
  edge?: string;
  accent?: { length: number; color: string };
};

export function CardFace({
  verb,
  verbReading,
  width,
  height,
  back,
  edge,
  accent,
}: CardFaceProps) {
  const colors = useKarutaColors();
  const reading = KANA_ONLY.test(verb) ? null : verbReading;
  const isTall = height > width * 0.95;
  const room = height - FRAME * 2 - 8;
  const size = isTall
    ? Math.min(width * 0.42, room / verb.length / 1.08)
    : Math.min(height * 0.38, (width - FRAME * 2 - 8) / verb.length);
  const readingSize = reading
    ? isTall
      ? Math.min(12, room / reading.length / 1.08)
      : Math.min(11, (width - FRAME * 2 - 6) / reading.length)
    : 0;

  return (
    <View
      className="flex-1 rounded-[6px]"
      style={{
        backgroundColor: edge ?? back,
        padding: FRAME,
        borderBottomWidth: 2,
        borderBottomColor: colors.cardShade,
      }}
    >
      <View
        className={
          isTall
            ? "flex-1 flex-row items-center justify-center gap-0.5 rounded-[3px]"
            : "flex-1 flex-col-reverse items-center justify-center rounded-[3px]"
        }
        style={{ backgroundColor: colors.card }}
      >
        {isTall ? (
          <VerticalText
            text={verb}
            size={size}
            color={colors.ink}
            accent={accent}
          />
        ) : (
          <BrushText text={verb} size={size} color={colors.ink} />
        )}
        {reading &&
          (isTall ? (
            <View>
              {[...reading].map((char, index) => (
                <Text
                  key={index}
                  allowFontScaling={false}
                  className="font-bold"
                  style={{
                    color: colors.inkSoft,
                    fontSize: readingSize,
                    lineHeight: Math.round(readingSize * 1.12),
                  }}
                >
                  {char}
                </Text>
              ))}
            </View>
          ) : (
            <Text
              allowFontScaling={false}
              className="font-bold"
              style={{
                color: colors.inkSoft,
                fontSize: readingSize,
                lineHeight: Math.round(readingSize * 1.2),
              }}
            >
              {reading}
            </Text>
          ))}
      </View>
    </View>
  );
}
