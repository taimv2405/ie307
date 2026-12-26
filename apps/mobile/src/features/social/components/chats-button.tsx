// Lucian UX/UI Prompt #074 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#074

import { MessageCircle } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, View } from "react-native";
import Animated from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { usePressed } from "@/hooks/use-pressed";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

type ChatsButtonProps = {
  /** Both are counted on the badge. */
  unreadCount: number;
  requestCount: number;
  onPress: () => void;
};

export function ChatsButton({
  unreadCount,
  requestCount,
  onPress,
}: ChatsButtonProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const { pressed, pressHandlers } = usePressed();
  const count = unreadCount + requestCount;

  return (
    <Pressable
      role="button"
      testID="open-my-chats-button"
      aria-label={[
        t("social.rooms.title"),
        unreadCount > 0 && t("social.rooms.unread", { count: unreadCount }),
        requestCount > 0 &&
          t("social.friends.requestCount", { count: requestCount }),
      ]
        .filter(Boolean)
        .join(", ")}
      onPress={onPress}
      {...pressHandlers}
      className={cn(
        "rounded-full",
        Platform.select({
          web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
        }),
      )}
    >
      <Animated.View
        style={{
          transform: [{ scale: pressed ? 0.9 : 1 }],
          transitionProperty: "transform",
          transitionDuration: ms(300),
          transitionTimingFunction: LUCIAN_SPRING,
        }}
      >
        <View className="h-12 w-12 items-center justify-center rounded-full border-2 border-outline bg-card">
          <Icon as={MessageCircle} size={22} className="text-foreground" />
        </View>
        <Animated.View
          style={{
            position: "absolute",
            top: -4,
            right: -4,
            transform: [{ scale: count > 0 ? 1 : 0 }],
            transitionProperty: "transform",
            transitionDuration: ms(400),
            transitionTimingFunction: LUCIAN_SPRING,
          }}
        >
          <View className="h-6 min-w-6 items-center justify-center rounded-full border-2 border-background bg-primary px-1">
            <Text
              maxFontSizeMultiplier={1.1}
              style={{ fontVariant: ["tabular-nums"] }}
              className="text-[11px] font-black leading-[14px] text-primary-foreground"
            >
              {count > 99 ? "99+" : count}
            </Text>
          </View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}
