import type { ChatRoomSummary } from "@ie307/contracts";
import { getDayKey, getStreakStatus } from "@ie307/contracts";
import { ChevronRight } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, View } from "react-native";

import { Illustration } from "@/components/illustration";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

type StreakBarProps = { room: ChatRoomSummary; onPress: () => void };

/** Under the header of a chat, for as long as its streak can still be lost. */
export function StreakBar({ room, onPress }: StreakBarProps) {
  const { t } = useTranslation();
  const { days, waitsFor } = getStreakStatus(
    room.streak,
    getDayKey(new Date()),
  );
  if (room.status !== "active" || days === 0 || waitsFor === "done") {
    return null;
  }

  return (
    <Pressable
      role="button"
      testID="streak-bar"
      onPress={onPress}
      className={cn(
        "min-h-11 flex-row items-center gap-2.5 bg-warm-container px-4 py-2 active:opacity-80",
        Platform.select({
          web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
        }),
      )}
    >
      <Illustration name="fire" size={22} />
      <View className="min-w-0 flex-1">
        <Text className="text-[13px] font-extrabold leading-[18px] text-warm">
          {t(`social.streak.waits.${waitsFor}`, {
            count: days,
            name: room.partner.name,
          })}
        </Text>
      </View>
      <Icon as={ChevronRight} size={16} className="text-warm" />
    </Pressable>
  );
}
