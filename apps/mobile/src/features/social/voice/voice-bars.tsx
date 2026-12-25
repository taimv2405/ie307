import { View } from "react-native";

import { cn } from "@/lib/utils";

const MIN_HEIGHT = 4;

type VoiceBarsProps = {
  levels: number[];
  height: number;
  /** How much has been played, from 0 to 1. */
  progress?: number;
  onPrimary?: boolean;
};

/** The sound as it was measured, one bar after the other. */
export function VoiceBars({
  levels,
  height,
  progress = 1,
  onPrimary = false,
}: VoiceBarsProps) {
  return (
    <View style={{ height }} className="flex-row items-center gap-[2px]">
      {levels.map((level, index) => (
        <View
          key={index}
          style={{
            height: MIN_HEIGHT + ((height - MIN_HEIGHT) * level) / 100,
          }}
          className={cn(
            "w-[3px] rounded-full",
            onPrimary ? "bg-primary-foreground" : "bg-primary",
            (index + 1) / levels.length > progress && "opacity-35",
          )}
        />
      ))}
    </View>
  );
}
