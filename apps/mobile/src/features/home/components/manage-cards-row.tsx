import { ChevronRight } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

type ManageCardsRowProps = {
  totalCards: number;
  onPress?: () => void;
};

export function ManageCardsRow({ totalCards, onPress }: ManageCardsRowProps) {
  const { t } = useTranslation();

  return (
    <Button
      variant="secondary"
      size="lg"
      className="h-auto min-h-14 justify-between gap-3 rounded-full py-3 pl-6 pr-4"
      onPress={onPress}
    >
      <Text className="shrink text-base font-bold">
        {t("home.manageCards.title")}
      </Text>
      <View className="flex-row items-center gap-1">
        <Text className="text-base text-muted-foreground">
          {t("home.manageCards.count", { count: totalCards })}
        </Text>
        <Icon as={ChevronRight} size={20} className="text-muted-foreground" />
      </View>
    </Button>
  );
}
