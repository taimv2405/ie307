import { type ChatStreak, getDayKey, getStreakStatus } from "@ie307/contracts";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Illustration } from "@/components/illustration";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

/** Burns once both have written today. Shows nothing without a streak. */
export function StreakBadge({ streak }: { streak: ChatStreak }) {
  const { t } = useTranslation();
  const { days, waitsFor } = getStreakStatus(streak, getDayKey(new Date()));
  if (days === 0) return null;
  const isLit = waitsFor === "done";

  return (
    <View
      testID="streak-badge"
      aria-label={t("social.streak.days", { count: days })}
      className={cn(
        "flex-row items-center gap-0.5 rounded-full py-0.5 pl-1 pr-1.5",
        isLit ? "bg-warm-container" : "bg-muted",
      )}
    >
      <View style={{ opacity: isLit ? 1 : 0.45 }}>
        <Illustration name="fire" size={13} />
      </View>
      <Text
        className={cn(
          "text-[11px] font-black leading-[14px]",
          isLit ? "text-warm" : "text-muted-foreground",
        )}
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {days}
      </Text>
    </View>
  );
}
