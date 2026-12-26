import { KNOWN_STAGE } from "@ie307/contracts";
import { View } from "react-native";

import { cn } from "@/lib/utils";

const LEVELS = Array.from({ length: KNOWN_STAGE }, (_, index) => index + 1);

/** One bar for each step towards knowing a word. */
export function LevelBars({
  stage,
  large,
}: {
  stage: number;
  large?: boolean;
}) {
  return (
    <View
      aria-hidden
      className={cn("flex-row items-end", large ? "gap-1.5" : "gap-[3px]")}
    >
      {LEVELS.map((level) => (
        <View
          key={level}
          style={
            large
              ? { width: 10, height: 12 + level * 6 }
              : { width: 5, height: 6 + level * 3 }
          }
          className={cn(
            "rounded-full",
            level > stage
              ? "bg-outline"
              : stage < KNOWN_STAGE
                ? "bg-warm"
                : "bg-success",
          )}
        />
      ))}
    </View>
  );
}
