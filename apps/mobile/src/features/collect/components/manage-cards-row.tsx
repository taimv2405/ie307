import { ChevronRight, Layers } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text, TextClassContext } from "@/components/ui/text";

type ManageCardsRowProps = {
  totalCards: number;
  onPress?: () => void;
};

export function ManageCardsRow({ totalCards, onPress }: ManageCardsRowProps) {
  const { t } = useTranslation();
  const title = t("collect.manageCards.title");
  const count = t("collect.manageCards.count", { count: totalCards });

  return (
    <Pressable
      role="button"
      aria-label={`${title}, ${count}`}
      className="flex-row items-center gap-4 rounded-3xl border-2 border-outline bg-card px-5 py-4 active:opacity-80"
      onPress={onPress}
    >
      <TextClassContext.Provider value="text-card-foreground">
        <View className="h-12 w-12 items-center justify-center rounded-full border-2 border-outline bg-primary-container">
          <Icon
            as={Layers}
            size={22}
            className="text-primary-container-foreground"
          />
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="text-xl font-extrabold">{title}</Text>
          <Text className="text-sm text-muted-foreground">{count}</Text>
        </View>
        <Icon as={ChevronRight} size={22} />
      </TextClassContext.Provider>
    </Pressable>
  );
}
