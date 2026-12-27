import type { ComponentProps, RefObject } from "react";
import { View } from "react-native";

import { Text } from "@/components/ui/text";
import type { DrawnText as Drawn } from "@/components/word-lookup/find-character";

export const NOT_DRAWN: Drawn = { element: null, lines: [] };

type DrawnTextProps = ComponentProps<typeof Text> & {
  drawnRef: RefObject<Drawn>;
};

/** Remembers where it is on the screen, for `findCharacter`. */
export function DrawnText({ drawnRef, ...props }: DrawnTextProps) {
  return (
    <View
      // Android leaves out views that draw nothing, and then has no position.
      collapsable={false}
      ref={(element) => {
        drawnRef.current = { ...drawnRef.current, element };
      }}
    >
      <Text
        {...props}
        onTextLayout={({ nativeEvent: { lines } }) => {
          drawnRef.current = { ...drawnRef.current, lines };
        }}
      />
    </View>
  );
}
