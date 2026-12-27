import type { Sentence, TextSpan } from "@ie307/contracts";
import type { ComponentProps } from "react";
import { Text as RNText, View } from "react-native";

import { Text } from "@/components/ui/text";
import { toSegments } from "@/lib/learning/text-spans";

type ReadingBlockProps = Pick<ComponentProps<typeof View>, "ref"> &
  Pick<ComponentProps<typeof RNText>, "onPress" | "onTextLayout"> & {
    sentences: Sentence[];
    selectedId: number | undefined;
    highlights: TextSpan[];
  };

const NO_HIGHLIGHTS: TextSpan[] = [];

export function ReadingBlock({
  sentences,
  selectedId,
  highlights,
  ref,
  onPress,
  onTextLayout,
}: ReadingBlockProps) {
  return (
    <View ref={ref} collapsable={false}>
      <Text
        suppressHighlighting
        className="text-lg leading-9"
        onPress={onPress}
        onTextLayout={onTextLayout}
      >
        {sentences.map(({ id, text }, index) => [
          index > 0 && " ",
          toSegments(text, id === selectedId ? highlights : NO_HIGHLIGHTS).map(
            (segment) =>
              segment.highlighted ? (
                <RNText key={segment.start} className="bg-word-unknown">
                  {segment.text}
                </RNText>
              ) : (
                segment.text
              ),
          ),
        ])}
      </Text>
    </View>
  );
}
