import type { MaryLine, RubyPart } from "@ie307/contracts";
import { type ComponentProps, Fragment } from "react";
import { View } from "react-native";

import { Text } from "@/components/ui/text";
import { NIGHT_FONT_FAMILY } from "@/lib/theme/fonts";
import { cn } from "@/lib/utils";

export function NightText({ style, ...props }: ComponentProps<typeof Text>) {
  return (
    <Text
      style={[{ fontFamily: NIGHT_FONT_FAMILY, fontWeight: "700" }, style]}
      {...props}
    />
  );
}

type RubyTextProps = {
  parts: readonly RubyPart[];
  size: number;
  className?: string;
  isCentered?: boolean;
  highlighted?: readonly RubyPart[];
};

const MAX_SCALE = 1.3;

export function RubyText({
  parts,
  size,
  className,
  isCentered = false,
  highlighted = [],
}: RubyTextProps) {
  const label = parts.map(({ text }) => text).join("");
  return (
    <View
      accessible
      aria-label={label}
      className={cn("flex-row flex-wrap", isCentered && "justify-center")}
    >
      {parts.map((part, index) => {
        const tone = highlighted.includes(part) ? "text-warm" : className;
        const chunks = part.ruby ? [part.text] : [...part.text];
        return (
          <Fragment key={index}>
            {chunks.map((chunk, at) => (
              <View key={at} className="items-center">
                <Text
                  maxFontSizeMultiplier={MAX_SCALE}
                  style={{ fontSize: size * 0.42, lineHeight: size * 0.56 }}
                  className={cn("font-semibold", tone)}
                >
                  {part.ruby ?? " "}
                </Text>
                <NightText
                  maxFontSizeMultiplier={MAX_SCALE}
                  style={{ fontSize: size, lineHeight: size * 1.32 }}
                  className={tone}
                >
                  {chunk}
                </NightText>
              </View>
            ))}
          </Fragment>
        );
      })}
    </View>
  );
}

type LineTextProps = Pick<RubyTextProps, "size" | "highlighted"> & {
  line: MaryLine;
};

export function LineText({ line, ...props }: LineTextProps) {
  const pauseAt = line.parts.findIndex(({ text }) => text === "今");
  return (
    <View className="gap-1">
      <RubyText parts={line.parts.slice(0, pauseAt)} isCentered {...props} />
      <RubyText parts={line.parts.slice(pauseAt)} isCentered {...props} />
    </View>
  );
}
