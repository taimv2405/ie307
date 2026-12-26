import {
  type ChatRoomSummary,
  getDayBefore,
  getDayKey,
  getStreakStatus,
} from "@ie307/contracts";
import { Check, Hourglass } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { BottomSheet } from "@/components/bottom-sheet";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

import { StreakFlame } from "./streak-flame";

const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;

/** The last seven days, today at the end. */
function getLastWeek(today: string): string[] {
  const days = [today];
  while (days.length < 7) days.unshift(getDayBefore(days[0]));
  return days;
}

type StreakSheetProps = { room: ChatRoomSummary; onClose: () => void };

/** How a streak grows, and what it still needs today. */
export function StreakSheet({ room, onClose }: StreakSheetProps) {
  const { t } = useTranslation();
  const { partner, streak } = room;
  const today = getDayKey(new Date());
  const { days } = getStreakStatus(streak, today);

  let firstDay = streak.lastDay ?? "";
  for (let i = 1; i < days; i += 1) firstDay = getDayBefore(firstDay);
  const isInStreak = (day: string) =>
    days > 0 && day >= firstDay && day <= (streak.lastDay ?? "");

  return (
    <BottomSheet
      title={t("social.streak.title")}
      closeLabel={t("social.streak.close")}
      onClose={onClose}
    >
      <View className="items-center gap-1 pt-2">
        <View style={{ opacity: days > 0 ? 1 : 0.4 }}>
          <StreakFlame size={72} />
        </View>
        <Text className="text-center text-2xl font-black">
          {days > 0
            ? t("social.streak.days", { count: days })
            : t("social.streak.none")}
        </Text>
        <Text className="text-center text-sm text-muted-foreground">
          {t("social.streak.with", { name: partner.name })}
        </Text>
      </View>

      <View className="flex-row justify-between" aria-hidden>
        {getLastWeek(today).map((day) => {
          const isLit = isInStreak(day);
          return (
            <View key={day} className="items-center gap-1.5">
              <Text
                allowFontScaling={false}
                className={cn(
                  "text-xs font-bold",
                  day === today ? "text-warm" : "text-muted-foreground",
                )}
              >
                {t(
                  `today.streak.weekdays.${WEEKDAYS[new Date(day).getUTCDay()]}`,
                )}
              </Text>
              <View
                className={cn(
                  "h-9 w-9 items-center justify-center rounded-full",
                  isLit ? "bg-warm-container" : "bg-muted",
                  day === today && "border-2 border-warm",
                )}
              >
                {isLit && (
                  <Icon
                    as={Check}
                    size={18}
                    strokeWidth={3}
                    className="text-warm"
                  />
                )}
              </View>
            </View>
          );
        })}
      </View>

      <View className="gap-2">
        <Writer
          name={t("social.chat.you")}
          hasWritten={streak.myDay === today}
        />
        <Writer name={partner.name} hasWritten={streak.partnerDay === today} />
      </View>

      <Text className="text-sm leading-6 text-muted-foreground">
        {t("social.streak.rules")}
      </Text>
    </BottomSheet>
  );
}

function Writer({ name, hasWritten }: { name: string; hasWritten: boolean }) {
  const { t } = useTranslation();

  return (
    <View className="flex-row items-center gap-3 rounded-2xl bg-muted px-4 py-3">
      <Text numberOfLines={1} className="flex-1 font-bold">
        {name}
      </Text>
      <Icon
        as={hasWritten ? Check : Hourglass}
        size={16}
        strokeWidth={hasWritten ? 3 : 2}
        className={hasWritten ? "text-success" : "text-muted-foreground"}
      />
      <Text
        className={cn(
          "text-sm font-bold",
          hasWritten ? "text-success" : "text-muted-foreground",
        )}
      >
        {t(hasWritten ? "social.streak.wrote" : "social.streak.notYet")}
      </Text>
    </View>
  );
}
