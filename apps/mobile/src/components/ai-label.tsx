import { Bot } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

/** Says that a practice partner is not a person. */
export function AiBadge() {
  const { t } = useTranslation();
  return (
    <View
      testID="ai-badge"
      className="flex-row items-center gap-1.5 rounded-full bg-muted px-3 py-1"
    >
      <Icon as={Bot} size={14} strokeWidth={2.5} />
      <Text className="text-xs font-extrabold">{t("social.ai.name")}</Text>
    </View>
  );
}

/** The same for a line of small text, in the style of `CityLabel`. */
export function AiLabel() {
  const { t } = useTranslation();
  return (
    <View
      testID="ai-label"
      className="min-w-0 shrink flex-row items-center gap-1"
    >
      <Icon as={Bot} size={13} strokeWidth={2.5} className="text-foreground" />
      <Text
        numberOfLines={1}
        className="shrink text-xs font-bold text-foreground"
      >
        {t("social.ai.name")}
      </Text>
    </View>
  );
}
