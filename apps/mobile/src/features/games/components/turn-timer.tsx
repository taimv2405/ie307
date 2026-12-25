// Lucian UX/UI Prompt #067 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#067

import { useColorScheme } from "nativewind";
import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { Text } from "@/components/ui/text";
import { useSecondsLeft } from "@/lib/games/use-seconds-left";
import { THEME } from "@/lib/theme";
import { cn } from "@/lib/utils";

const SIZE = 58;
const STROKE = 5;
const RADIUS = (SIZE - STROKE) / 2;
const LENGTH = 2 * Math.PI * RADIUS;
const HURRY_SECONDS = 10;

type TurnTimerProps = { endsAt: number | null; totalMs: number | null };

/** A ring that runs out together with the turn. */
export function TurnTimer({ endsAt, totalMs }: TurnTimerProps) {
  const { colorScheme } = useColorScheme();
  const colors = THEME[colorScheme ?? "light"];
  const secondsLeft = useSecondsLeft(endsAt);
  const share =
    secondsLeft === null || !totalMs
      ? 1
      : Math.min(1, (secondsLeft * 1000) / totalMs);
  const isHurry = secondsLeft !== null && secondsLeft <= HURRY_SECONDS;

  return (
    <View
      testID="turn-timer"
      style={{ width: SIZE, height: SIZE }}
      className="items-center justify-center"
    >
      <Svg
        width={SIZE}
        height={SIZE}
        style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}
      >
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          strokeWidth={STROKE}
          stroke={colors.muted}
          fill="none"
        />
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={LENGTH}
          strokeDashoffset={LENGTH * (1 - share)}
          stroke={isHurry ? colors.destructive : colors.primary}
          fill="none"
        />
      </Svg>
      <Text
        style={{ fontVariant: ["tabular-nums"] }}
        className={cn("text-lg font-black", isHurry && "text-destructive")}
      >
        {secondsLeft ?? "–"}
      </Text>
    </View>
  );
}
