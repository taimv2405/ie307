import { useTranslation } from "react-i18next";

import { Text } from "@/components/ui/text";
import { useSecondsLeft } from "@/lib/games/use-seconds-left";
import { getTimeLeft } from "@/lib/mary/get-time-left";
import { cn } from "@/lib/utils";

const HURRY_SECONDS = 10;

type TimeLeftProps = { endsAt: number | null; className?: string };

export function TimeLeft({ endsAt, className }: TimeLeftProps) {
  const { t } = useTranslation();
  const seconds = useSecondsLeft(endsAt);
  if (seconds === null) return null;
  const left = getTimeLeft(seconds);

  return (
    <Text
      testID="mary-time-left"
      maxFontSizeMultiplier={1.4}
      style={{ fontVariant: ["tabular-nums"] }}
      className={cn(
        "text-sm font-black",
        className,
        seconds <= HURRY_SECONDS && "text-destructive",
      )}
    >
      {left.unit === "clock"
        ? left.text
        : t(`mary.time.${left.unit}`, { count: left.count })}
    </Text>
  );
}
