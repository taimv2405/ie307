// Lucian UX/UI Prompt #435 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#435

import type { ChatPartner } from "@ie307/contracts";
import { MessageCircle, X } from "lucide-react-native";
import { useEffect, useEffectEvent } from "react";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";

const SHOWN_MS = 5_000;

const dropIn = {
  from: { opacity: 0, transform: [{ translateY: -80 }, { scale: 0.94 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};
const runOut = {
  from: { transform: [{ scaleX: 1 }] },
  to: { transform: [{ scaleX: 0 }] },
};

type NotificationBannerProps = {
  title: string;
  body: string;
  partner: ChatPartner | undefined;
  onPress: () => void;
  onClose: () => void;
};

export function NotificationBanner({
  title,
  body,
  partner,
  onPress,
  onClose,
}: NotificationBannerProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const insets = useSafeAreaInsets();
  const close = useEffectEvent(onClose);

  useEffect(() => {
    const timer = setTimeout(() => close(), SHOWN_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View
      style={{
        position: Platform.OS === "web" ? "fixed" : "absolute",
        top: insets.top + 8,
        left: 0,
        right: 0,
        zIndex: 50,
        pointerEvents: "box-none",
      }}
      className="items-center px-3"
    >
      <Animated.View
        style={{
          width: "100%",
          maxWidth: 440,
          animationName: dropIn,
          animationDuration: ms(520),
          animationTimingFunction: LUCIAN_SPRING,
          animationFillMode: "both",
        }}
      >
        <View className="overflow-hidden rounded-3xl border-2 border-outline bg-card">
          <View className="flex-row items-center pr-1.5">
            <Pressable
              role="button"
              testID="notification-banner"
              accessibilityLiveRegion="polite"
              onPress={onPress}
              className="min-w-0 flex-1 flex-row items-center gap-3 py-3 pl-3 active:opacity-75"
            >
              {partner ? (
                <UserAvatar
                  name={partner.name}
                  avatarUrl={partner.avatarUrl}
                  look={partner.look}
                  size={42}
                />
              ) : (
                <View className="h-[42px] w-[42px] items-center justify-center rounded-full bg-primary-container">
                  <Icon
                    as={MessageCircle}
                    size={20}
                    className="text-primary-container-foreground"
                  />
                </View>
              )}
              <View className="min-w-0 flex-1">
                <Text numberOfLines={1} className="text-sm font-black">
                  {title}
                </Text>
                <Text
                  numberOfLines={2}
                  className="text-[13px] leading-[18px] text-muted-foreground"
                >
                  {body}
                </Text>
              </View>
            </Pressable>
            <Pressable
              role="button"
              testID="notification-banner-close"
              aria-label={t("notifications.close")}
              onPress={onClose}
              className="h-11 w-11 items-center justify-center rounded-full active:bg-muted"
            >
              <Icon as={X} size={18} className="text-muted-foreground" />
            </Pressable>
          </View>
          <Animated.View
            style={{
              transformOrigin: "left",
              animationName: runOut,
              animationDuration: SHOWN_MS,
              animationTimingFunction: "linear",
              animationFillMode: "both",
            }}
          >
            <View className="h-[3px] bg-primary" />
          </Animated.View>
        </View>
      </Animated.View>
    </View>
  );
}
