import type { ComponentProps } from "react";
import { Text as RNText } from "react-native";

import { Text } from "@/components/ui/text";
import { toSegments } from "@/lib/learning/text-spans";
import type { TextSpan } from "@/lib/learning/types";

type HighlightedTextProps = Omit<ComponentProps<typeof Text>, "children"> & {
  text: string;
  spans: TextSpan[];
};

export function HighlightedText({
  text,
  spans,
  ...props
}: HighlightedTextProps) {
  return (
    <Text {...props}>
      {toSegments(text, spans).map((segment) =>
        segment.highlighted ? (
          // The plain Text inherits the size and color of the sentence.
          <RNText
            key={segment.start}
            className="bg-word-unknown font-extrabold"
          >
            {segment.text}
          </RNText>
        ) : (
          segment.text
        ),
      )}
    </Text>
  );
}
