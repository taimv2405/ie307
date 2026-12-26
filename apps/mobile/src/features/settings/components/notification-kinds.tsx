import { NOTIFICATION_KINDS, type NotificationKind } from "@ie307/contracts";
import {
  Flame,
  Gamepad2,
  type LucideIcon,
  MessageCircle,
  Trophy,
  UsersRound,
} from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Platform, View } from "react-native";
import Animated from "react-native-reanimated";

import { AppSwitch } from "@/components/app-switch";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { LUCIAN_EASE, LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { useNotificationSettings } from "@/lib/notifications/notification-store";

const ICONS: Record<NotificationKind, LucideIcon> = {
  messages: MessageCircle,
  streaks: Flame,
  games: Gamepad2,
  friends: UsersRound,
  climb: Trophy,
};

/** Browsers cannot show a notification at a later time. */
const KINDS = NOTIFICATION_KINDS.filter(
  (kind) => kind !== "streaks" || Platform.OS !== "web",
);

/** One switch for each kind, folded away while notifications are off. */
export function NotificationKinds({ isOpen }: { isOpen: boolean }) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const muted = useNotificationSettings((s) => s.muted);
  const { setMuted } = useNotificationSettings((s) => s.actions);
  const [height, setHeight] = useState(0);

  return (
    <Animated.View
      aria-hidden={!isOpen}
      style={{
        height: isOpen ? height : 0,
        overflow: "hidden",
        pointerEvents: isOpen ? "auto" : "none",
        transitionProperty: "height",
        transitionDuration: ms(550),
        transitionTimingFunction: LUCIAN_EASE,
      }}
    >
      <Animated.View
        onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height)}
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          opacity: isOpen ? 1 : 0,
          transform: [{ translateY: isOpen ? 0 : -8 }],
          transitionProperty: ["opacity", "transform"],
          transitionDuration: [ms(300), ms(500)],
          transitionTimingFunction: [LUCIAN_EASE, LUCIAN_SPRING],
        }}
      >
        <View className="ml-12 gap-3.5 pt-4">
          {KINDS.map((kind) => {
            const isOn = !muted.includes(kind);
            return (
              <View key={kind} className="flex-row items-center gap-3">
                <Animated.View
                  style={{
                    opacity: isOn ? 1 : 0.4,
                    transitionProperty: "opacity",
                    transitionDuration: ms(400),
                  }}
                >
                  <Icon
                    as={ICONS[kind]}
                    size={18}
                    className={isOn ? "text-primary" : "text-muted-foreground"}
                  />
                </Animated.View>
                <View className="min-w-0 flex-1">
                  <Text className="text-[15px] font-bold leading-5">
                    {t(`notifications.settings.kinds.${kind}`)}
                  </Text>
                  <Text className="text-xs text-muted-foreground">
                    {t(`notifications.settings.kindHints.${kind}`)}
                  </Text>
                </View>
                <AppSwitch
                  testID={`notifications-${kind}`}
                  label={t(`notifications.settings.kinds.${kind}`)}
                  checked={isOn}
                  onChange={(next) => setMuted(kind, !next)}
                />
              </View>
            );
          })}
        </View>
      </Animated.View>
    </Animated.View>
  );
}
