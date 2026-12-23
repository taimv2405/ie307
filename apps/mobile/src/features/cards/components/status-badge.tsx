import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Text } from "@/components/ui/text";
import type { CardStatus } from "@/lib/learning/types";
import { cn } from "@/lib/utils";

const STATUS_CLASSES: Record<CardStatus, { badge: string; text: string }> = {
  new: {
    badge: "bg-primary-container",
    text: "text-primary-container-foreground",
  },
  learning: { badge: "bg-warm-container", text: "text-warm" },
  known: { badge: "bg-success-container", text: "text-success" },
};

export function StatusBadge({ status }: { status: CardStatus }) {
  const { t } = useTranslation();

  return (
    <View
      className={cn("rounded-full px-2.5 py-1", STATUS_CLASSES[status].badge)}
    >
      <Text className={cn("text-xs font-bold", STATUS_CLASSES[status].text)}>
        {t(`cards.status.${status}`)}
      </Text>
    </View>
  );
}
