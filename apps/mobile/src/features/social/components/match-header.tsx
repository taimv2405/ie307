import { Globe } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

import { ChatsButton } from "./chats-button";

type MatchHeaderProps = {
  onlineCount: number;
  unreadCount: number;
  requestCount: number;
  /** Goes back from a map to the globe; left out on the globe itself. */
  onShowGlobe?: () => void;
  onOpenChats: () => void;
};

/** Lies on top of the map, so that the map can fill the screen. */
export function MatchHeader({
  onlineCount,
  unreadCount,
  requestCount,
  onShowGlobe,
  onOpenChats,
}: MatchHeaderProps) {
  const { t } = useTranslation();
  const { top } = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      className="absolute left-0 right-0 flex-row items-start gap-2.5 px-4"
      style={{ top: top + 12 }}
    >
      <View pointerEvents="none" className="min-w-0 flex-1 items-start">
        <View className="max-w-full rounded-[20px] bg-card/90 px-3.5 py-1.5">
          <Text
            role="heading"
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
            className="text-xl font-black leading-7 text-foreground"
          >
            {t("social.match.title")}
          </Text>
          <View className="flex-row items-center gap-1.5">
            <View className="h-2 w-2 rounded-full bg-success" />
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
              className="text-[13px] font-bold leading-[18px] text-success"
            >
              {t("social.onlineCount", { count: onlineCount })}
            </Text>
          </View>
        </View>
      </View>
      {onShowGlobe && (
        <Pressable
          role="button"
          testID="match-show-globe"
          aria-label={t("social.match.map.globe")}
          onPress={onShowGlobe}
          className={cn(
            "h-12 w-12 items-center justify-center rounded-full border-2 border-outline bg-card active:opacity-75",
            Platform.select({
              web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
            }),
          )}
        >
          <Icon as={Globe} size={22} className="text-primary" />
        </Pressable>
      )}
      <ChatsButton
        unreadCount={unreadCount}
        requestCount={requestCount}
        onPress={onOpenChats}
      />
    </View>
  );
}
