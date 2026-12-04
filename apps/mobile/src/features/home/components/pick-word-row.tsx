import { Camera, ChevronRight } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

type PickWordRowProps = {
  onPress?: () => void;
};

export function PickWordRow({ onPress }: PickWordRowProps) {
  const { t } = useTranslation();

  return (
    <Button
      variant="secondary"
      className="h-auto justify-start gap-4 rounded-3xl px-5 py-4"
      onPress={onPress}
    >
      <View className="h-13 w-13 items-center justify-center rounded-2xl bg-background">
        <Icon as={Camera} size={28} />
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="text-2xl font-extrabold">
          {t("home.pickWord.title")}
        </Text>
        <Text className="text-base text-muted-foreground">
          {t("home.pickWord.subtitle")}
        </Text>
      </View>
      <Icon as={ChevronRight} size={22} className="text-muted-foreground" />
    </Button>
  );
}
