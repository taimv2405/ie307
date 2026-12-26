import { router } from "expo-router";
import { BookMarked } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useTodayCards } from "@/lib/learning";

/** Opens the saved words. The number is how many are left for today. */
export function NotebookButton() {
  const { t } = useTranslation();
  const dueCount = useTodayCards().length;

  return (
    <Pressable
      role="link"
      testID="chats-notebook"
      aria-label={[
        t("social.lookup.openNotebook"),
        ...(dueCount > 0 ? [t("cards.review", { count: dueCount })] : []),
      ].join(", ")}
      onPress={() => router.push("/cards")}
      className="h-11 w-11 items-center justify-center rounded-2xl bg-muted active:opacity-75"
    >
      <Icon as={BookMarked} size={20} />
      {dueCount > 0 && (
        <View className="absolute -right-1.5 -top-1.5 h-5 min-w-5 items-center justify-center rounded-full border-2 border-background bg-primary px-1">
          <Text
            style={{ fontVariant: ["tabular-nums"] }}
            className="text-[10px] font-black leading-[13px] text-primary-foreground"
            maxFontSizeMultiplier={1.2}
          >
            {dueCount > 99 ? "99+" : dueCount}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
